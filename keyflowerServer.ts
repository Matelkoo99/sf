import type { WebSocket } from 'ws';
import {
  DEFAULT_KEYFLOWER_SETTINGS,
  HOME_TILE_DEF,
  KEYFLOWER_COLORS,
  KEYFLOWER_PLAYER_COLORS,
  KEYFLOWER_QUICK_REACTIONS,
  KEYFLOWER_RESOURCES,
  KEYFLOWER_SEASONS,
  KEYFLOWER_SEASON_META,
  KEYFLOWER_TILE_DEFS,
  KeyflowerBoat,
  KeyflowerClientMessage,
  KeyflowerColor,
  KeyflowerLogEntry,
  KeyflowerMarketTile,
  KeyflowerPlacedTile,
  KeyflowerPlayerState,
  KeyflowerReactionBroadcast,
  KeyflowerResource,
  KeyflowerRoomState,
  KeyflowerRoomSummary,
  KeyflowerSeason,
  KeyflowerServerMessage,
  KeyflowerSettings,
  getKeyflowerTileDef,
} from './shared/keyflowerTypes.ts';

interface KeyflowerClientConnection {
  ws: WebSocket;
  roomCode: string | null;
  sessionId: string | null;
  playerName?: string | null;
  isSpectator: boolean;
}

interface InternalKeyflowerPlayer extends KeyflowerPlayerState {
  sessionId: string;
}

interface InternalKeyflowerRoom {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: KeyflowerSettings;
  players: InternalKeyflowerPlayer[];
  spectators: { id: string; sessionId: string; name: string; connected: boolean }[];
  seasonIndex: number;
  currentPlayerIndex: number;
  consecutivePasses: number;
  marketTiles: KeyflowerMarketTile[];
  boats: KeyflowerBoat[];
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  log: KeyflowerLogEntry[];
  clients: Map<string, KeyflowerClientConnection>;
  botActionAt: number | null;
  createdAt: number;
  lastActivityAt: number;
}

export const keyflowerRooms = new Map<string, InternalKeyflowerRoom>();

const BOT_NAMES = ['Młynarz', 'Stolarz', 'Górnik', 'Szkutnik', 'Zielarka', 'Wójt'];
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Axial hex ring coordinates for neat village auto-placement
const HEX_SLOTS: { q: number; r: number }[] = [
  { q: 0, r: 0 },
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
  { q: 2, r: 0 },
  { q: 1, r: 1 },
  { q: -1, r: 2 },
  { q: -2, r: 1 },
  { q: -2, r: 0 },
  { q: -1, r: -1 },
  { q: 1, r: -2 },
  { q: 2, r: -1 },
];

function generateKeyflowerCode(isTaken: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'H';
    for (let j = 0; j < 4; j++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!isTaken(code) && !keyflowerRooms.has(code)) return code;
  }
  return `H${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function emptyKeyples(): Record<KeyflowerColor, number> {
  return { red: 0, blue: 0, yellow: 0, green: 0 };
}

function emptyResources(): Record<KeyflowerResource, number> {
  return { wood: 0, brick: 0, stone: 0, iron: 0, gold: 0 };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function makeId(prefix = 'k'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function totalKeyplesOf(k: Record<KeyflowerColor, number>): number {
  return k.red + k.blue + k.yellow + k.green;
}

function randomBaseColor(): KeyflowerColor {
  const base: KeyflowerColor[] = ['red', 'blue', 'yellow'];
  return base[Math.floor(Math.random() * base.length)];
}

export function sanitizeKeyflowerSettings(
  partial: Partial<KeyflowerSettings> | undefined,
  fallback: KeyflowerSettings = DEFAULT_KEYFLOWER_SETTINGS,
): KeyflowerSettings {
  const maxPlayers = clamp(Math.round(partial?.maxPlayers ?? fallback.maxPlayers), 2, 6);
  const turnRaw = partial?.turnTimeSeconds ?? fallback.turnTimeSeconds;
  const turnTimeSeconds = [0, 60, 90, 120].includes(turnRaw) ? turnRaw : 90;
  const isPublic = typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic;
  return { maxPlayers, turnTimeSeconds, isPublic };
}

function pushLog(
  room: InternalKeyflowerRoom,
  entry: Omit<KeyflowerLogEntry, 'id' | 'timestamp'>,
) {
  room.log.push({ ...entry, id: makeId('kl'), timestamp: Date.now() });
  if (room.log.length > 140) room.log.splice(0, room.log.length - 140);
}

function sendJson(ws: WebSocket, payload: KeyflowerServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(payload));
}

function toastRoom(
  room: InternalKeyflowerRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad' = 'info',
) {
  for (const conn of room.clients.values()) {
    sendJson(conn.ws, { type: 'game:toast', message, tone });
  }
}

function serializeForViewer(
  room: InternalKeyflowerRoom,
  viewerSessionId: string,
  isSpectator: boolean,
): { state: KeyflowerRoomState; youId: string } {
  const viewer = isSpectator
    ? undefined
    : room.players.find((p) => p.sessionId === viewerSessionId);
  const viewerId = viewer?.id ?? `spec-${viewerSessionId}`;
  const isFinished = room.status === 'finished';

  const players: KeyflowerPlayerState[] = room.players.map((p) => {
    const showKeyples = isFinished || p.id === viewerId;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: p.isBot,
      isHost: p.isHost,
      connected: p.connected,
      keyples: showKeyples ? { ...p.keyples } : emptyKeyples(),
      totalKeyples: totalKeyplesOf(p.keyples),
      resources: { ...p.resources },
      village: p.village.map((t) => ({ ...t, workersByColor: { ...t.workersByColor } })),
      passed: p.passed,
      score: p.score,
      scoreBreakdown: p.scoreBreakdown,
    };
  });

  return {
    youId: viewerId,
    state: {
      code: room.code,
      status: room.status,
      settings: room.settings,
      players,
      spectators: room.spectators.map((s) => ({
        id: s.id,
        name: s.name,
        connected: s.connected,
      })),
      season: KEYFLOWER_SEASONS[room.seasonIndex] ?? 'winter',
      seasonIndex: room.seasonIndex,
      currentPlayerIndex: room.currentPlayerIndex,
      marketTiles: room.marketTiles.map((m) => ({ ...m, workersByColor: { ...m.workersByColor } })),
      boats: room.boats.map((b) => ({ ...b, keyples: { ...b.keyples } })),
      turnDeadline: room.turnDeadline,
      paused: room.paused,
      pausedAt: room.pausedAt,
      winnerId: room.winnerId,
      winReason: room.winReason,
      log: room.log.slice(-80),
      serverTime: Date.now(),
    },
  };
}

function broadcastRoom(room: InternalKeyflowerRoom) {
  room.lastActivityAt = Date.now();
  for (const conn of room.clients.values()) {
    const { state, youId } = serializeForViewer(room, conn.sessionId ?? '', conn.isSpectator);
    sendJson(conn.ws, {
      type: 'kf:state',
      state,
      youId,
      isSpectator: conn.isSpectator,
    });
  }
}

function refreshDeadline(room: InternalKeyflowerRoom) {
  if (room.status !== 'playing' || room.paused || room.settings.turnTimeSeconds <= 0) {
    room.turnDeadline = null;
  } else {
    room.turnDeadline = Date.now() + room.settings.turnTimeSeconds * 1000;
  }
}

function scheduleBotIfNeeded(room: InternalKeyflowerRoom) {
  if (room.status !== 'playing' || room.paused) {
    room.botActionAt = null;
    return;
  }
  const active = room.players[room.currentPlayerIndex];
  room.botActionAt = active?.isBot ? Date.now() + 800 : null;
}

function nextHexSlot(village: KeyflowerPlacedTile[]): { q: number; r: number } {
  const occupied = new Set(village.map((t) => `${t.q},${t.r}`));
  for (const slot of HEX_SLOTS) {
    if (!occupied.has(`${slot.q},${slot.r}`)) return slot;
  }
  return { q: village.length, r: 0 };
}

function buildBoats(season: KeyflowerSeason, playerCount: number): KeyflowerBoat[] {
  if (season === 'winter') return [];
  const boatCount = Math.min(3, Math.max(2, Math.ceil(playerCount / 2)));
  const boats: KeyflowerBoat[] = [];
  for (let i = 0; i < boatCount; i++) {
    const keyples = emptyKeyples();
    const total = Math.max(3, playerCount);
    for (let k = 0; k < total; k++) {
      if (i === boatCount - 1 && k === 0 && (season === 'summer' || season === 'autumn')) {
        keyples.green += 1;
      } else {
        keyples[randomBaseColor()] += 1;
      }
    }
    boats.push({ id: makeId('boat'), label: `Łódź ${i + 1}`, keyples });
  }
  return boats;
}

function buildMarketForSeason(season: KeyflowerSeason, playerCount: number): KeyflowerMarketTile[] {
  const pool = shuffle(KEYFLOWER_TILE_DEFS.filter((d) => d.season === season));
  const count = Math.min(pool.length, Math.max(5, playerCount + 2));
  return pool.slice(0, count).map((def) => ({
    id: makeId('mt'),
    defId: def.defId,
    bidColor: null,
    highestBidCount: 0,
    highestBidderId: null,
    actColor: null,
    lastActivationCount: 0,
    totalWorkers: 0,
    workersByColor: emptyKeyples(),
  }));
}

function setupSeason(room: InternalKeyflowerRoom) {
  const season = KEYFLOWER_SEASONS[room.seasonIndex];
  room.marketTiles = buildMarketForSeason(season, room.players.length);
  room.boats = buildBoats(season, room.players.length);
  room.consecutivePasses = 0;

  for (const p of room.players) {
    p.passed = false;
    for (const tile of p.village) {
      tile.lockedColor = null;
      tile.lastActivationCount = 0;
      tile.totalWorkers = 0;
      tile.workersByColor = emptyKeyples();
    }
  }

  pushLog(room, {
    type: 'season',
    message: `Rozpoczyna się ${KEYFLOWER_SEASON_META[season].label}! Na targu pojawiło się ${room.marketTiles.length} kafelków.`,
  });
  refreshDeadline(room);
  scheduleBotIfNeeded(room);
}

function applyTileEffect(player: InternalKeyflowerPlayer, defId: string, upgraded: boolean) {
  const def = getKeyflowerTileDef(defId);
  const eff = upgraded ? def.upgradedEffect : def.baseEffect;
  if (eff.resources) {
    for (const res of KEYFLOWER_RESOURCES) {
      const amt = eff.resources[res];
      if (amt) player.resources[res] += amt;
    }
  }
  if (eff.keyples && eff.keyples > 0) {
    for (let i = 0; i < eff.keyples; i++) {
      const color = eff.greenKeyples ? 'green' : randomBaseColor();
      player.keyples[color] += 1;
    }
  }
}

function computePlayerScore(player: InternalKeyflowerPlayer) {
  let tileVp = 0;
  let upgradedCount = 0;
  for (const t of player.village) {
    const def = getKeyflowerTileDef(t.defId);
    tileVp += t.upgraded ? def.upgradedVp : def.baseVp;
    if (t.upgraded) upgradedCount += 1;
  }
  const goldVp = player.resources.gold;
  let winterVp = 0;
  for (const t of player.village) {
    const def = getKeyflowerTileDef(t.defId);
    if (!def.scoringRule) continue;
    const factor = (def.scoringFactor ?? 2) + (t.upgraded ? 1 : 0);
    switch (def.scoringRule) {
      case 'per_wood':
        winterVp += player.resources.wood * factor;
        break;
      case 'per_brick':
        winterVp += player.resources.brick * factor;
        break;
      case 'per_stone':
        winterVp += player.resources.stone * factor;
        break;
      case 'per_iron':
        winterVp += player.resources.iron * factor;
        break;
      case 'per_gold':
        winterVp += player.resources.gold * factor;
        break;
      case 'per_green_keyple':
        winterVp += player.keyples.green * factor;
        break;
      case 'per_upgraded_tile':
        winterVp += upgradedCount * factor;
        break;
      case 'per_village_tile':
        winterVp += player.village.length * factor;
        break;
    }
  }
  return {
    tileVp,
    goldVp,
    winterVp,
    total: tileVp + goldVp + winterVp,
  };
}

function resolveEndOfSeason(room: InternalKeyflowerRoom) {
  // 1. Move workers on village tiles to each tile's owner
  for (const p of room.players) {
    for (const tile of p.village) {
      for (const col of KEYFLOWER_COLORS) {
        p.keyples[col] += tile.workersByColor[col];
      }
      tile.workersByColor = emptyKeyples();
      tile.totalWorkers = 0;
      tile.lockedColor = null;
      tile.lastActivationCount = 0;
    }
  }

  // 2. Award won market tiles & return market activation workers to tile winners (or random if unwon)
  for (const mt of room.marketTiles) {
    const winner = mt.highestBidderId
      ? room.players.find((p) => p.id === mt.highestBidderId)
      : null;
    if (winner) {
      const slot = nextHexSlot(winner.village);
      winner.village.push({
        id: makeId('vt'),
        defId: mt.defId,
        q: slot.q,
        r: slot.r,
        upgraded: false,
        lockedColor: null,
        lastActivationCount: 0,
        totalWorkers: 0,
        workersByColor: emptyKeyples(),
      });
      // Workers that activated this market tile go to the tile's new owner!
      for (const col of KEYFLOWER_COLORS) {
        winner.keyples[col] += mt.workersByColor[col];
      }
      pushLog(room, {
        type: 'bid',
        playerName: winner.name,
        playerColor: winner.color,
        message: `zdobył kafel ${getKeyflowerTileDef(mt.defId).name} do swojej wioski!`,
      });
    }
  }

  // 3. Distribute arriving boat keyples evenly among players
  const arrivalPool: KeyflowerColor[] = [];
  for (const boat of room.boats) {
    for (const col of KEYFLOWER_COLORS) {
      for (let i = 0; i < boat.keyples[col]; i++) arrivalPool.push(col);
    }
  }
  const shuffledArrivals = shuffle(arrivalPool);
  let idx = 0;
  for (const col of shuffledArrivals) {
    room.players[idx % room.players.length].keyples[col] += 1;
    idx += 1;
  }

  // 4. Advance season or finish game
  if (room.seasonIndex >= KEYFLOWER_SEASONS.length - 1) {
    room.status = 'finished';
    room.turnDeadline = null;
    room.botActionAt = null;
    for (const p of room.players) {
      p.scoreBreakdown = computePlayerScore(p);
      p.score = p.scoreBreakdown.total;
    }
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const champion = sorted[0];
    room.winnerId = champion.id;
    room.winReason = `${champion.name} buduje najwspanialszą wioskę z wynikiem ${champion.score} pkt!`;
    pushLog(room, { type: 'win', message: room.winReason });
    toastRoom(room, room.winReason, 'good');
    broadcastRoom(room);
    return;
  }

  room.seasonIndex += 1;
  room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
  setupSeason(room);
  broadcastRoom(room);
}

function advanceTurn(room: InternalKeyflowerRoom, didPass: boolean) {
  if (didPass) {
    room.consecutivePasses += 1;
  } else {
    room.consecutivePasses = 0;
  }
  if (room.consecutivePasses >= room.players.length) {
    resolveEndOfSeason(room);
    return;
  }
  room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
  // Refresh live score estimates
  for (const p of room.players) {
    p.score = computePlayerScore(p).total;
  }
  refreshDeadline(room);
  scheduleBotIfNeeded(room);
}

function canAffordUpgrade(
  resources: Record<KeyflowerResource, number>,
  cost: Partial<Record<KeyflowerResource, number>>,
): boolean {
  for (const res of KEYFLOWER_RESOURCES) {
    const req = cost[res] ?? 0;
    if (resources[res] < req) return false;
  }
  return true;
}

export function createKeyflowerRoom(
  partial: Partial<KeyflowerSettings> | undefined,
  isTaken: (code: string) => boolean,
): InternalKeyflowerRoom {
  const code = generateKeyflowerCode(isTaken);
  const settings = sanitizeKeyflowerSettings(partial);
  const room: InternalKeyflowerRoom = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    seasonIndex: 0,
    currentPlayerIndex: 0,
    consecutivePasses: 0,
    marketTiles: [],
    boats: [],
    turnDeadline: null,
    paused: false,
    pausedAt: null,
    winnerId: null,
    winReason: null,
    log: [],
    clients: new Map(),
    botActionAt: null,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
  };
  keyflowerRooms.set(code, room);
  return room;
}

export function getPublicKeyflowerRooms(): KeyflowerRoomSummary[] {
  const list: KeyflowerRoomSummary[] = [];
  for (const room of keyflowerRooms.values()) {
    if (!room.settings.isPublic) continue;
    const host = room.players.find((p) => p.isHost) ?? room.players[0];
    list.push({
      code: room.code,
      hostName: host?.name ?? 'Osadnik',
      playerCount: room.players.length,
      spectatorCount: room.spectators.length,
      maxPlayers: room.settings.maxPlayers,
      status: room.status,
    });
  }
  return list;
}

function addBot(room: InternalKeyflowerRoom): boolean {
  if (room.status !== 'lobby' || room.players.length >= room.settings.maxPlayers) return false;
  const used = new Set(room.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !used.has(n)) ?? `Osadnik ${room.players.length + 1}`;
  room.players.push({
    id: makeId('kb'),
    sessionId: makeId('kbs'),
    name,
    color: KEYFLOWER_PLAYER_COLORS[room.players.length % KEYFLOWER_PLAYER_COLORS.length],
    isBot: true,
    isHost: false,
    connected: true,
    keyples: emptyKeyples(),
    totalKeyples: 0,
    resources: emptyResources(),
    village: [],
    passed: false,
    score: 2,
  });
  return true;
}

function startGame(room: InternalKeyflowerRoom) {
  if (room.players.length < 2) return;
  room.status = 'playing';
  room.seasonIndex = 0;
  room.currentPlayerIndex = Math.floor(Math.random() * room.players.length);
  room.consecutivePasses = 0;
  room.winnerId = null;
  room.winReason = null;
  room.paused = false;
  room.pausedAt = null;
  room.log = [];

  for (const p of room.players) {
    const k = emptyKeyples();
    for (let i = 0; i < 8; i++) k[randomBaseColor()] += 1;
    p.keyples = k;
    p.resources = emptyResources();
    p.village = [
      {
        id: makeId('home'),
        defId: HOME_TILE_DEF.defId,
        q: 0,
        r: 0,
        upgraded: false,
        lockedColor: null,
        lastActivationCount: 0,
        totalWorkers: 0,
        workersByColor: emptyKeyples(),
      },
    ];
    p.passed = false;
    p.scoreBreakdown = undefined;
    p.score = 2;
  }

  pushLog(room, {
    type: 'info',
    message: `Nowa osada Keyflower! ${room.players.length} graczy zaczyna Wiosnę z 8 ukrytymi ludzikami.`,
  });
  setupSeason(room);
  broadcastRoom(room);
}

function executeBid(
  room: InternalKeyflowerRoom,
  player: InternalKeyflowerPlayer,
  tileId: string,
  color: KeyflowerColor,
  count: number,
): boolean {
  const mt = room.marketTiles.find((m) => m.id === tileId);
  if (!mt) return false;
  if (count < 1 || player.keyples[color] < count) return false;
  if (mt.bidColor && mt.bidColor !== color) return false;
  if (count <= mt.highestBidCount) return false;

  // Return previous bidder's workers
  if (mt.highestBidderId && mt.bidColor && mt.highestBidCount > 0) {
    const prev = room.players.find((p) => p.id === mt.highestBidderId);
    if (prev) prev.keyples[mt.bidColor] += mt.highestBidCount;
  }

  player.keyples[color] -= count;
  player.passed = false;
  mt.bidColor = color;
  mt.highestBidCount = count;
  mt.highestBidderId = player.id;

  pushLog(room, {
    type: 'bid',
    playerName: player.name,
    playerColor: player.color,
    message: `zalicytował ${count}× (${color}) na kafel ${getKeyflowerTileDef(mt.defId).name}!`,
  });
  return true;
}

function executeActivateVillage(
  room: InternalKeyflowerRoom,
  player: InternalKeyflowerPlayer,
  ownerId: string,
  tileId: string,
  color: KeyflowerColor,
  count: number,
): boolean {
  const owner = room.players.find((p) => p.id === ownerId);
  const tile = owner?.village.find((t) => t.id === tileId);
  if (!owner || !tile) return false;
  if (count < 1 || player.keyples[color] < count) return false;
  if (tile.lockedColor && tile.lockedColor !== color) return false;
  if (count <= tile.lastActivationCount || tile.totalWorkers + count > 6) return false;
  const def = getKeyflowerTileDef(tile.defId);
  if (def.category === 'scoring') return false;

  player.keyples[color] -= count;
  player.passed = false;
  tile.lockedColor = color;
  tile.lastActivationCount = count;
  tile.totalWorkers += count;
  tile.workersByColor[color] += count;

  applyTileEffect(player, tile.defId, tile.upgraded);
  pushLog(room, {
    type: 'activate',
    playerName: player.name,
    playerColor: player.color,
    message: `aktywował ${def.name} (${owner.name}) za ${count} ludzika → ${tile.upgraded ? def.upgradedEffectText : def.effectText}!`,
  });
  return true;
}

function executeActivateMarket(
  room: InternalKeyflowerRoom,
  player: InternalKeyflowerPlayer,
  tileId: string,
  color: KeyflowerColor,
  count: number,
): boolean {
  const mt = room.marketTiles.find((m) => m.id === tileId);
  if (!mt) return false;
  if (count < 1 || player.keyples[color] < count) return false;
  if (mt.actColor && mt.actColor !== color) return false;
  if (count <= mt.lastActivationCount || mt.totalWorkers + count > 6) return false;
  const def = getKeyflowerTileDef(mt.defId);
  if (def.category === 'scoring') return false;

  player.keyples[color] -= count;
  player.passed = false;
  mt.actColor = color;
  mt.lastActivationCount = count;
  mt.totalWorkers += count;
  mt.workersByColor[color] += count;

  applyTileEffect(player, mt.defId, false);
  pushLog(room, {
    type: 'activate',
    playerName: player.name,
    playerColor: player.color,
    message: `aktywował kafel targowy ${def.name} za ${count} ludzika → ${def.effectText}!`,
  });
  return true;
}

function runBotTurn(room: InternalKeyflowerRoom) {
  const bot = room.players[room.currentPlayerIndex];
  if (!bot?.isBot) return;

  // 1. Upgrade any affordable village tile first!
  const upgradable = bot.village.find(
    (t) => !t.upgraded && canAffordUpgrade(bot.resources, getKeyflowerTileDef(t.defId).upgradeCost),
  );
  if (upgradable) {
    const def = getKeyflowerTileDef(upgradable.defId);
    for (const res of KEYFLOWER_RESOURCES) {
      bot.resources[res] -= def.upgradeCost[res] ?? 0;
    }
    upgradable.upgraded = true;
    bot.passed = false;
    pushLog(room, {
      type: 'upgrade',
      playerName: bot.name,
      playerColor: bot.color,
      message: `ulepszył ${def.name} na poziom II!`,
    });
    advanceTurn(room, false);
    broadcastRoom(room);
    return;
  }

  // 2. Try bidding on an unbid market tile with a color we have >= 1
  const availColors = KEYFLOWER_COLORS.filter((c) => bot.keyples[c] > 0);
  if (availColors.length > 0) {
    const unbid = room.marketTiles.filter((m) => m.highestBidderId === null);
    if (unbid.length > 0 && Math.random() < 0.55) {
      const target = unbid[Math.floor(Math.random() * unbid.length)];
      const col = availColors[Math.floor(Math.random() * availColors.length)];
      if (executeBid(room, bot, target.id, col, 1)) {
        advanceTurn(room, false);
        broadcastRoom(room);
        return;
      }
    }

    // 3. Try activating own village tile
    for (const t of bot.village) {
      const def = getKeyflowerTileDef(t.defId);
      if (def.category === 'scoring') continue;
      const req = t.lastActivationCount + 1;
      if (t.totalWorkers + req > 6) continue;
      const col = t.lockedColor
        ? bot.keyples[t.lockedColor] >= req
          ? t.lockedColor
          : null
        : availColors.find((c) => bot.keyples[c] >= req) ?? null;
      if (col && executeActivateVillage(room, bot, bot.id, t.id, col, req)) {
        advanceTurn(room, false);
        broadcastRoom(room);
        return;
      }
    }

    // 4. Try activating a market tile
    for (const mt of room.marketTiles) {
      const def = getKeyflowerTileDef(mt.defId);
      if (def.category === 'scoring') continue;
      const req = mt.lastActivationCount + 1;
      if (mt.totalWorkers + req > 6) continue;
      const col = mt.actColor
        ? bot.keyples[mt.actColor] >= req
          ? mt.actColor
          : null
        : availColors.find((c) => bot.keyples[c] >= req) ?? null;
      if (col && executeActivateMarket(room, bot, mt.id, col, req)) {
        advanceTurn(room, false);
        broadcastRoom(room);
        return;
      }
    }
  }

  // Otherwise pass
  bot.passed = true;
  pushLog(room, {
    type: 'info',
    playerName: bot.name,
    playerColor: bot.color,
    message: 'spasował.',
  });
  advanceTurn(room, true);
  broadcastRoom(room);
}

export function attachKeyflowerClient(
  conn: KeyflowerClientConnection,
  roomCode: string,
  sessionId: string,
  playerName: string,
) {
  const room = keyflowerRooms.get(roomCode);
  if (!room) {
    sendJson(conn.ws, { type: 'room:error', message: `Pokój ${roomCode} nie istnieje.` });
    return;
  }
  const cleanName = playerName.trim().slice(0, 22) || 'Osadnik';
  conn.roomCode = roomCode;
  conn.sessionId = sessionId;
  conn.playerName = cleanName;

  let existing = room.players.find((p) => p.sessionId === sessionId);
  if (existing) {
    existing.connected = true;
    existing.name = cleanName;
    conn.isSpectator = false;
  } else if (room.status === 'lobby' && room.players.length < room.settings.maxPlayers) {
    existing = {
      id: makeId('kp'),
      sessionId,
      name: cleanName,
      color: KEYFLOWER_PLAYER_COLORS[room.players.length % KEYFLOWER_PLAYER_COLORS.length],
      isBot: false,
      isHost: room.players.length === 0,
      connected: true,
      keyples: emptyKeyples(),
      totalKeyples: 0,
      resources: emptyResources(),
      village: [],
      passed: false,
      score: 2,
    };
    room.players.push(existing);
    conn.isSpectator = false;
  } else {
    conn.isSpectator = true;
    let spec = room.spectators.find((s) => s.sessionId === sessionId);
    if (!spec) {
      spec = { id: makeId('ks'), sessionId, name: cleanName, connected: true };
      room.spectators.push(spec);
    } else {
      spec.connected = true;
    }
  }

  room.clients.set(sessionId, conn);
  broadcastRoom(room);
}

export function detachKeyflowerClient(conn: KeyflowerClientConnection) {
  if (!conn.roomCode || !conn.sessionId) return;
  const room = keyflowerRooms.get(conn.roomCode);
  if (room) {
    room.clients.delete(conn.sessionId);
    const p = room.players.find((x) => x.sessionId === conn.sessionId);
    if (p) p.connected = false;
    const s = room.spectators.find((x) => x.sessionId === conn.sessionId);
    if (s) s.connected = false;
    broadcastRoom(room);
  }
  conn.roomCode = null;
}

export function handleKeyflowerMessage(conn: KeyflowerClientConnection, msg: KeyflowerClientMessage) {
  if (!conn.roomCode || !conn.sessionId) return;
  const room = keyflowerRooms.get(conn.roomCode);
  if (!room) return;

  const player = conn.isSpectator ? undefined : room.players.find((p) => p.sessionId === conn.sessionId);
  const isHost = Boolean(player?.isHost);

  switch (msg.type) {
    case 'room:leave':
      detachKeyflowerClient(conn);
      return;

    case 'room:updateSettings':
      if (!isHost || room.status !== 'lobby') return;
      room.settings = sanitizeKeyflowerSettings(msg.settings, room.settings);
      broadcastRoom(room);
      return;

    case 'room:addBot':
      if (!isHost || room.status !== 'lobby') return;
      if (addBot(room)) broadcastRoom(room);
      return;

    case 'room:removeBot':
      if (!isHost || room.status !== 'lobby') return;
      room.players = room.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastRoom(room);
      return;

    case 'room:kickPlayer': {
      if (!isHost || room.status !== 'lobby') return;
      const target = room.players.find((p) => p.id === msg.playerId && p.id !== player?.id);
      if (!target) return;
      room.players = room.players.filter((p) => p.id !== target.id);
      const tConn = room.clients.get(target.sessionId);
      if (tConn) {
        sendJson(tConn.ws, { type: 'room:kicked' });
        detachKeyflowerClient(tConn);
      }
      broadcastRoom(room);
      return;
    }

    case 'room:transferHost': {
      if (!isHost) return;
      const target = room.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return;
      for (const p of room.players) p.isHost = p.id === target.id;
      broadcastRoom(room);
      return;
    }

    case 'game:start':
    case 'game:restart':
      if (!isHost) return;
      if (room.players.length < 2) {
        sendJson(conn.ws, { type: 'room:error', message: 'Keyflower wymaga min. 2 graczy.' });
        return;
      }
      startGame(room);
      return;

    case 'game:togglePause':
      if (!isHost || room.status !== 'playing') return;
      room.paused = !room.paused;
      room.pausedAt = room.paused ? Date.now() : null;
      refreshDeadline(room);
      scheduleBotIfNeeded(room);
      broadcastRoom(room);
      return;

    case 'chat:send': {
      const text = msg.text.trim().slice(0, 140);
      if (!text) return;
      pushLog(room, {
        type: 'chat',
        playerName: player?.name ?? conn.playerName ?? 'Widz',
        playerColor: player?.color ?? '#cbd5e1',
        message: text,
      });
      broadcastRoom(room);
      return;
    }

    case 'chat:react': {
      const def = KEYFLOWER_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!def) return;
      const reaction: KeyflowerReactionBroadcast = {
        id: makeId('kr'),
        reactionId: def.id,
        emoji: def.emoji,
        label: def.label,
        senderName: player?.name ?? conn.playerName ?? 'Widz',
        senderColor: player?.color ?? '#cbd5e1',
        timestamp: Date.now(),
      };
      for (const c of room.clients.values()) sendJson(c.ws, { type: 'kf:reaction', reaction });
      return;
    }
  }

  if (!player || room.status !== 'playing' || room.paused) return;
  const active = room.players[room.currentPlayerIndex];
  if (active?.id !== player.id) return;

  switch (msg.type) {
    case 'kf:bid':
      if (executeBid(room, player, msg.tileId, msg.color, Math.floor(msg.count))) {
        advanceTurn(room, false);
        broadcastRoom(room);
      } else {
        sendJson(conn.ws, {
          type: 'game:toast',
          message: 'Nieprawidłowa licytacja — sprawdź kolor i liczbę ludzików!',
          tone: 'warn',
        });
      }
      return;

    case 'kf:activateMarket':
      if (executeActivateMarket(room, player, msg.tileId, msg.color, Math.floor(msg.count))) {
        advanceTurn(room, false);
        broadcastRoom(room);
      } else {
        sendJson(conn.ws, {
          type: 'game:toast',
          message: 'Nie możesz aktywować tego kafelka (sprawdź blokadę koloru i liczbę ludzików).',
          tone: 'warn',
        });
      }
      return;

    case 'kf:activateVillage':
      if (
        executeActivateVillage(
          room,
          player,
          msg.ownerId,
          msg.tileId,
          msg.color,
          Math.floor(msg.count),
        )
      ) {
        advanceTurn(room, false);
        broadcastRoom(room);
      } else {
        sendJson(conn.ws, {
          type: 'game:toast',
          message: 'Nie możesz aktywować tego kafelka wioski.',
          tone: 'warn',
        });
      }
      return;

    case 'kf:upgradeTile': {
      const tile = player.village.find((t) => t.id === msg.tileId);
      if (!tile || tile.upgraded) return;
      const def = getKeyflowerTileDef(tile.defId);
      if (!canAffordUpgrade(player.resources, def.upgradeCost)) {
        sendJson(conn.ws, { type: 'game:toast', message: 'Za mało surowców na ulepszenie.', tone: 'warn' });
        return;
      }
      for (const res of KEYFLOWER_RESOURCES) {
        player.resources[res] -= def.upgradeCost[res] ?? 0;
      }
      tile.upgraded = true;
      player.passed = false;
      pushLog(room, {
        type: 'upgrade',
        playerName: player.name,
        playerColor: player.color,
        message: `ulepszył ${def.name} na poziom II (${def.upgradedVp} pkt)!`,
      });
      advanceTurn(room, false);
      broadcastRoom(room);
      return;
    }

    case 'kf:pass':
      player.passed = true;
      pushLog(room, {
        type: 'info',
        playerName: player.name,
        playerColor: player.color,
        message: 'spasował.',
      });
      advanceTurn(room, true);
      broadcastRoom(room);
      return;
  }
}

export function tickKeyflowerRooms(now: number) {
  for (const [code, room] of keyflowerRooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActivityAt > 30 * 60 * 1000) {
      keyflowerRooms.delete(code);
      continue;
    }
    if (room.status !== 'playing' || room.paused) continue;
    if (room.botActionAt && now >= room.botActionAt) {
      room.botActionAt = null;
      runBotTurn(room);
    }
    if (room.turnDeadline && now >= room.turnDeadline) {
      const active = room.players[room.currentPlayerIndex];
      if (active) {
        active.passed = true;
        pushLog(room, {
          type: 'info',
          playerName: active.name,
          playerColor: active.color,
          message: 'przekroczył czas i spasował.',
        });
      }
      advanceTurn(room, true);
      broadcastRoom(room);
    }
  }
}
