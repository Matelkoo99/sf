import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  CATAN_BUILD_COSTS,
  CATAN_DEV_META,
  CATAN_PIECE_LIMITS,
  CATAN_PLAYER_COLORS,
  CATAN_QUICK_REACTIONS,
  CATAN_RESOURCES,
  CATAN_RESOURCE_META,
  CatanClientMessage,
  CatanDevCardType,
  CatanLogEntry,
  CatanPlayerState,
  CatanResource,
  CatanResources,
  CatanRoomState,
  CatanRoomSummary,
  CatanServerMessage,
  CatanSettings,
  DEFAULT_CATAN_SETTINGS,
  canAfford,
  createEmptyCatanResources,
  getBestTradeRate,
  getNumberPips,
  totalResources,
} from './shared/catanTypes.ts';
import {
  computeLongestRoad,
  generateCatanBoard,
  getPlayerHarbors,
  getValidCityVertices,
  getValidRoadEdges,
  getValidSettlementVertices,
  isValidRoadEdge,
  isValidSettlementVertex,
} from './shared/catanEngine.ts';

const CATAN_BOT_NAMES = [
  'Helena (Bot)',
  'Karol (Bot)',
  'Marta (Bot)',
  'Jakub (Bot)',
  'Nadia (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface CatanClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalCatanRoom {
  state: CatanRoomState;
  devDeck: CatanDevCardType[];
  rollCounter: number;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
  pendingBotTradeTimers: NodeJS.Timeout[];
}

export const catanRooms = new Map<string, InternalCatanRoom>();
const catanClients = new Set<CatanClientConn>();

function makeId(prefix = 'ct'): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomInt(100000).toString(36)}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function sendJson(ws: WebSocket, msg: CatanServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function generateCatanRoomCode(otherExists: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'C';
    for (let j = 0; j < 4; j++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!catanRooms.has(code) && !otherExists(code)) return code;
  }
  return `C${crypto.randomInt(1000, 9999)}`;
}

export function sanitizeCatanSettings(
  partial?: Partial<CatanSettings>,
  fallback: CatanSettings = DEFAULT_CATAN_SETTINGS,
): CatanSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 4, 2, 6);
  const allowedVP = [8, 10, 12];
  const rawVP = Number(partial?.targetVP ?? fallback.targetVP);
  const targetVP = allowedVP.includes(rawVP) ? rawVP : fallback.targetVP;
  const mapLayout =
    partial?.mapLayout === 'random'
      ? 'random'
      : partial?.mapLayout === 'balanced'
      ? 'balanced'
      : fallback.mapLayout;
  const allowedTurns = [0, 60, 90, 120];
  const rawTurn = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTurns.includes(rawTurn) ? rawTurn : fallback.turnTimeSeconds;
  return {
    maxPlayers,
    targetVP,
    mapLayout,
    friendlyRobber:
      typeof partial?.friendlyRobber === 'boolean' ? partial.friendlyRobber : fallback.friendlyRobber,
    turnTimeSeconds,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

function createInitialBank(isExpanded: boolean): CatanResources {
  const amt = isExpanded ? 24 : 19;
  return { wood: amt, brick: amt, sheep: amt, wheat: amt, ore: amt };
}

function buildDevDeck(isExpanded: boolean): CatanDevCardType[] {
  const deck: CatanDevCardType[] = [];
  const counts: Record<CatanDevCardType, number> = isExpanded
    ? { knight: 20, victory_point: 5, road_building: 3, year_of_plenty: 3, monopoly: 3 }
    : { knight: 14, victory_point: 5, road_building: 2, year_of_plenty: 2, monopoly: 2 };
  for (const [type, cnt] of Object.entries(counts) as [CatanDevCardType, number][]) {
    for (let i = 0; i < cnt; i++) deck.push(type);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function findInitialRobberHex(board: CatanRoomState['board']): number {
  const desert = board.hexes.find((h) => h.terrain === 'desert');
  return desert ? desert.id : 0;
}

export function createCatanRoom(
  settings: CatanSettings,
  otherExists: (code: string) => boolean,
): InternalCatanRoom {
  const code = generateCatanRoomCode(otherExists);
  const isExpanded = settings.maxPlayers > 4;
  const board = generateCatanBoard(isExpanded, settings.mapLayout);
  const devDeck = buildDevDeck(isExpanded);
  const state: CatanRoomState = {
    code,
    status: 'lobby',
    settings,
    board,
    players: [],
    spectators: [],
    buildings: {},
    roads: {},
    robberHexId: findInitialRobberHex(board),
    bank: createInitialBank(isExpanded),
    devDeckCount: devDeck.length,
    currentTurnIndex: 0,
    setupStep: 0,
    phase: 'setup_1_settlement',
    hasRolledThisTurn: false,
    devCardPlayedThisTurn: false,
    roadBuildingRemaining: 0,
    stealCandidates: [],
    lastPlacedVertexId: null,
    longestRoadHolderId: null,
    longestRoadLength: 0,
    largestArmyHolderId: null,
    largestArmySize: 0,
    pendingTradeOffers: [],
    turnNumber: 0,
    turnDeadline: null,
    paused: false,
    pausedAt: null,
    lastRoll: null,
    winnerId: null,
    seriesScores: [],
    gamesPlayedInRoom: 0,
    log: [
      {
        id: makeId('log'),
        type: 'info',
        message: 'Stół Catan utworzony. Zaproś graczy lub dodaj boty!',
        timestamp: Date.now(),
      },
    ],
    serverTime: Date.now(),
  };

  const room: InternalCatanRoom = {
    state,
    devDeck,
    rollCounter: 0,
    lastActivityAt: Date.now(),
    botTimer: null,
    pendingBotTradeTimers: [],
  };
  catanRooms.set(code, room);
  return room;
}

function clearTimers(room: InternalCatanRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  for (const t of room.pendingBotTradeTimers) clearTimeout(t);
  room.pendingBotTradeTimers = [];
}

function pushLog(room: InternalCatanRoom, entry: Omit<CatanLogEntry, 'id' | 'timestamp'>) {
  room.state.log.unshift({ ...entry, id: makeId('log'), timestamp: Date.now() });
  if (room.state.log.length > 90) room.state.log.length = 90;
}

function sendToast(room: InternalCatanRoom, message: string, tone: 'info' | 'good' | 'warn' | 'bad' = 'info') {
  for (const c of catanClients) {
    if (c.roomCode === room.state.code) {
      sendJson(c.ws, { type: 'game:toast', message, tone });
    }
  }
}

function formatResList(res: Partial<CatanResources>): string {
  const parts: string[] = [];
  for (const k of CATAN_RESOURCES) {
    const v = res[k] ?? 0;
    if (v > 0) parts.push(`${v}× ${CATAN_RESOURCE_META[k].label.toLowerCase()}`);
  }
  return parts.join(', ');
}

function getActivePlayer(room: InternalCatanRoom): CatanPlayerState | undefined {
  return room.state.players[room.state.currentTurnIndex];
}

function recomputePlayerMetrics(room: InternalCatanRoom) {
  for (const p of room.state.players) {
    let settlements = 0;
    let cities = 0;
    for (const b of Object.values(room.state.buildings)) {
      if (b.ownerId !== p.id) continue;
      if (b.type === 'settlement') settlements++;
      else cities++;
    }
    const roadsUsed = Object.values(room.state.roads).filter((r) => r.ownerId === p.id).length;

    p.settlementsRemaining = CATAN_PIECE_LIMITS.settlements - settlements;
    p.citiesRemaining = CATAN_PIECE_LIMITS.cities - cities;
    p.roadsRemaining = CATAN_PIECE_LIMITS.roads - roadsUsed;
    p.resourceCount = totalResources(p.resources);
    p.devCardCount = p.devCards.filter((c) => !c.played && c.type !== 'victory_point').length + p.devCards.filter((c) => c.type === 'victory_point').length;
    p.vpCardsCount = p.devCards.filter((c) => c.type === 'victory_point').length;
    p.harbors = getPlayerHarbors(room.state.board, room.state.buildings, p.id);
    p.longestRoadLength = computeLongestRoad(room.state.board, room.state.buildings, room.state.roads, p.id);

    const lrBonus = room.state.longestRoadHolderId === p.id ? 2 : 0;
    const laBonus = room.state.largestArmyHolderId === p.id ? 2 : 0;
    p.publicVP = settlements + cities * 2 + lrBonus + laBonus;
    p.totalVP = p.publicVP + p.vpCardsCount;
  }
}

function updateLongestRoad(room: InternalCatanRoom) {
  recomputePlayerMetrics(room);
  const prevHolder = room.state.longestRoadHolderId;
  let bestLen = 4;
  let leaders: CatanPlayerState[] = [];

  for (const p of room.state.players) {
    if (p.longestRoadLength >= 5) {
      if (p.longestRoadLength > bestLen) {
        bestLen = p.longestRoadLength;
        leaders = [p];
      } else if (p.longestRoadLength === bestLen) {
        leaders.push(p);
      }
    }
  }

  let newHolder: string | null = null;
  if (leaders.length === 1) {
    newHolder = leaders[0].id;
  } else if (leaders.length > 1 && prevHolder && leaders.some((p) => p.id === prevHolder)) {
    newHolder = prevHolder;
  }

  room.state.longestRoadHolderId = newHolder;
  room.state.longestRoadLength = newHolder ? bestLen : 0;

  if (newHolder && newHolder !== prevHolder) {
    const p = room.state.players.find((pl) => pl.id === newHolder);
    if (p) {
      pushLog(room, {
        type: 'award',
        playerName: p.name,
        playerColor: p.color,
        message: `${p.name} zdobywa kartę „Najdłuższa Droga” (${bestLen} dróg, +2 PZ)!`,
      });
      sendToast(room, `${p.name} przejmuje Najdłuższą Drogę (+2 PZ)!`, 'good');
    }
  }
  recomputePlayerMetrics(room);
}

function updateLargestArmy(room: InternalCatanRoom, player: CatanPlayerState) {
  if (player.knightsPlayed < 3) return;
  const prev = room.state.largestArmyHolderId;
  if (!prev || player.knightsPlayed > room.state.largestArmySize) {
    if (prev !== player.id) {
      room.state.largestArmyHolderId = player.id;
      room.state.largestArmySize = player.knightsPlayed;
      pushLog(room, {
        type: 'award',
        playerName: player.name,
        playerColor: player.color,
        message: `${player.name} zdobywa kartę „Największa Armia” (${player.knightsPlayed} rycerzy, +2 PZ)!`,
      });
      sendToast(room, `${player.name} przejmuje Największą Armię (+2 PZ)!`, 'good');
    } else {
      room.state.largestArmySize = player.knightsPlayed;
    }
  }
  recomputePlayerMetrics(room);
}

function checkVictory(room: InternalCatanRoom, player: CatanPlayerState): boolean {
  if (room.state.status !== 'playing') return false;
  // Official rule: a player may only win on their own turn
  if (getActivePlayer(room)?.id !== player.id) return false;
  recomputePlayerMetrics(room);
  if (player.totalVP >= room.state.settings.targetVP) {
    clearTimers(room);
    room.state.status = 'finished';
    room.state.phase = 'finished';
    room.state.winnerId = player.id;
    room.state.turnDeadline = null;
    room.state.pendingTradeOffers = [];
    room.state.gamesPlayedInRoom += 1;

    for (const p of room.state.players) {
      let s = room.state.seriesScores.find((sc) => sc.playerId === p.id);
      if (!s) {
        s = { playerId: p.id, name: p.name, color: p.color, wins: 0, games: 0 };
        room.state.seriesScores.push(s);
      }
      s.name = p.name;
      s.color = p.color;
      s.games += 1;
      if (p.id === player.id) s.wins += 1;
    }
    room.state.seriesScores.sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));

    pushLog(room, {
      type: 'win',
      playerName: player.name,
      playerColor: player.color,
      message: `${player.name} wygrywa w Catan z wynikiem ${player.totalVP} pkt. zwycięstwa!`,
    });
    sendToast(room, `${player.name} wygrywa (${player.totalVP} PZ)!`, 'good');
    broadcastCatanRoom(room);
    return true;
  }
  return false;
}

function maskStateFor(room: InternalCatanRoom, viewerId: string): CatanRoomState {
  const revealed = room.state.status === 'finished';
  return {
    ...room.state,
    devDeckCount: room.devDeck.length,
    serverTime: Date.now(),
    players: room.state.players.map((p) => {
      const isSelf = p.id === viewerId;
      return {
        ...p,
        resources: isSelf || revealed ? { ...p.resources } : createEmptyCatanResources(),
        devCards: isSelf || revealed ? p.devCards.map((c) => ({ ...c })) : [],
        vpCardsCount: isSelf || revealed ? p.vpCardsCount : 0,
        totalVP: isSelf || revealed ? p.totalVP : p.publicVP,
      };
    }),
  };
}

export function broadcastCatanRoom(room: InternalCatanRoom) {
  room.lastActivityAt = Date.now();
  recomputePlayerMetrics(room);
  for (const c of catanClients) {
    if (c.roomCode === room.state.code && c.sessionId) {
      sendJson(c.ws, {
        type: 'catan:state',
        state: maskStateFor(room, c.sessionId),
        youId: c.sessionId,
        isSpectator: c.isSpectator,
      });
    }
  }
}

function startTurnTimer(room: InternalCatanRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function resetTurnAndAdvance(room: InternalCatanRoom) {
  const n = room.state.players.length;
  if (n === 0 || room.state.status !== 'playing') return;
  room.state.currentTurnIndex = (room.state.currentTurnIndex + 1) % n;
  room.state.turnNumber += 1;
  room.state.phase = 'roll';
  room.state.hasRolledThisTurn = false;
  room.state.devCardPlayedThisTurn = false;
  room.state.roadBuildingRemaining = 0;
  room.state.stealCandidates = [];
  room.state.pendingTradeOffers = [];
  startTurnTimer(room);
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
}

function startCatanGame(room: InternalCatanRoom): { ok: boolean; error?: string } {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy, aby rozpocząć.' };
  }
  clearTimers(room);
  const isExpanded = room.state.players.length > 4 || room.state.settings.maxPlayers > 4;
  const board = generateCatanBoard(isExpanded, room.state.settings.mapLayout);
  room.state.board = board;
  room.state.robberHexId = findInitialRobberHex(board);
  room.state.buildings = {};
  room.state.roads = {};
  room.state.bank = createInitialBank(isExpanded);
  room.devDeck = buildDevDeck(isExpanded);
  room.state.devDeckCount = room.devDeck.length;
  room.state.longestRoadHolderId = null;
  room.state.longestRoadLength = 0;
  room.state.largestArmyHolderId = null;
  room.state.largestArmySize = 0;
  room.state.pendingTradeOffers = [];
  room.state.stealCandidates = [];
  room.state.roadBuildingRemaining = 0;
  room.state.hasRolledThisTurn = false;
  room.state.devCardPlayedThisTurn = false;
  room.state.lastPlacedVertexId = null;
  room.state.lastRoll = null;
  room.state.winnerId = null;
  room.state.paused = false;
  room.state.pausedAt = null;

  // Shuffle turn order
  for (let i = room.state.players.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [room.state.players[i], room.state.players[j]] = [room.state.players[j], room.state.players[i]];
  }
  room.state.players.forEach((p, idx) => {
    p.color = CATAN_PLAYER_COLORS[idx % CATAN_PLAYER_COLORS.length];
    p.resources = createEmptyCatanResources();
    p.devCards = [];
    p.knightsPlayed = 0;
    p.pendingDiscard = 0;
    p.longestRoadLength = 0;
    p.publicVP = 0;
    p.totalVP = 0;
  });

  room.state.status = 'playing';
  room.state.setupStep = 0;
  room.state.currentTurnIndex = 0;
  room.state.turnNumber = 0;
  room.state.phase = 'setup_1_settlement';
  startTurnTimer(room);

  pushLog(room, {
    type: 'info',
    message: `Nowa partia Catan! Rozstawianie początkowe (cel: ${room.state.settings.targetVP} PZ). Zaczyna ${room.state.players[0].name}.`,
  });
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function advanceSetup(room: InternalCatanRoom) {
  const n = room.state.players.length;
  room.state.setupStep += 1;
  if (room.state.setupStep >= n * 2) {
    room.state.currentTurnIndex = 0;
    room.state.turnNumber = 1;
    room.state.phase = 'roll';
    room.state.lastPlacedVertexId = null;
    startTurnTimer(room);
    pushLog(room, {
      type: 'info',
      message: `Rozstawianie zakończone! Tura 1: ${room.state.players[0].name} rzuca kostkami.`,
    });
    broadcastCatanRoom(room);
    scheduleCatanBot(room);
    return;
  }

  if (room.state.setupStep < n) {
    room.state.currentTurnIndex = room.state.setupStep;
    room.state.phase = 'setup_1_settlement';
  } else {
    room.state.currentTurnIndex = n * 2 - 1 - room.state.setupStep;
    room.state.phase = 'setup_2_settlement';
  }
  room.state.lastPlacedVertexId = null;
  startTurnTimer(room);
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
}

function grantStartingResources(room: InternalCatanRoom, player: CatanPlayerState, vertexId: number) {
  const v = room.state.board.vertices[vertexId];
  if (!v) return;
  const gained: Partial<CatanResources> = {};
  for (const hId of v.hexIds) {
    const h = room.state.board.hexes[hId];
    if (!h || h.terrain === 'desert') continue;
    if (room.state.bank[h.terrain] > 0) {
      room.state.bank[h.terrain] -= 1;
      player.resources[h.terrain] += 1;
      gained[h.terrain] = (gained[h.terrain] ?? 0) + 1;
    }
  }
  const summary = formatResList(gained);
  if (summary) {
    pushLog(room, {
      type: 'build',
      playerName: player.name,
      playerColor: player.color,
      message: `${player.name} otrzymuje zasoby startowe: ${summary}.`,
    });
  }
}

function getRobberStealCandidates(room: InternalCatanRoom, activeId: string, hexId: number): string[] {
  const hex = room.state.board.hexes[hexId];
  if (!hex) return [];
  const candidates = new Set<string>();
  for (const vId of hex.vertexIds) {
    const b = room.state.buildings[vId];
    if (!b || b.ownerId === activeId) continue;
    const owner = room.state.players.find((p) => p.id === b.ownerId);
    if (!owner) continue;
    if (totalResources(owner.resources) <= 0) continue;
    if (room.state.settings.friendlyRobber && owner.publicVP <= 2) continue;
    candidates.add(owner.id);
  }
  return Array.from(candidates);
}

function executeSteal(room: InternalCatanRoom, active: CatanPlayerState, targetId: string): { ok: boolean; error?: string } {
  if (room.state.phase !== 'robber_steal') return { ok: false, error: 'Nie można teraz kraść.' };
  if (!room.state.stealCandidates.includes(targetId)) return { ok: false, error: 'Nieprawidłowy cel.' };
  const target = room.state.players.find((p) => p.id === targetId);
  if (!target) return { ok: false, error: 'Gracz nie istnieje.' };

  const pool: CatanResource[] = [];
  for (const k of CATAN_RESOURCES) {
    for (let i = 0; i < target.resources[k]; i++) pool.push(k);
  }
  if (pool.length > 0) {
    const stolen = pool[crypto.randomInt(pool.length)];
    target.resources[stolen] -= 1;
    active.resources[stolen] += 1;
    pushLog(room, {
      type: 'robber',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} kradnie 1 losową kartę surowca od gracza ${target.name}.`,
    });
    // Notify the two players privately
    for (const c of catanClients) {
      if (c.roomCode !== room.state.code) continue;
      if (c.sessionId === active.id) {
        sendJson(c.ws, {
          type: 'game:toast',
          message: `Ukradłeś 1× ${CATAN_RESOURCE_META[stolen].label.toLowerCase()} od ${target.name}.`,
          tone: 'good',
        });
      } else if (c.sessionId === target.id) {
        sendJson(c.ws, {
          type: 'game:toast',
          message: `${active.name} ukradł(a) Ci 1× ${CATAN_RESOURCE_META[stolen].label.toLowerCase()}!`,
          tone: 'bad',
        });
      }
    }
  }
  room.state.stealCandidates = [];
  room.state.phase = room.state.hasRolledThisTurn ? 'action' : 'roll';
  startTurnTimer(room);
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function executeMoveRobber(room: InternalCatanRoom, playerId: string, hexId: number): { ok: boolean; error?: string } {
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'robber_move') {
    return { ok: false, error: 'To nie jest ruch złodzieja.' };
  }
  if (hexId === room.state.robberHexId) {
    return { ok: false, error: 'Złodziej musi przejść na inne pole.' };
  }
  const hex = room.state.board.hexes[hexId];
  if (!hex) return { ok: false, error: 'Nieprawidłowe pole.' };

  room.state.robberHexId = hexId;
  const label =
    hex.terrain === 'desert'
      ? 'Pustynia'
      : `${CATAN_RESOURCE_META[hex.terrain].terrainLabel} (${hex.numberToken})`;
  pushLog(room, {
    type: 'robber',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} przestawia złodzieja na pole: ${label}.`,
  });

  const candidates = getRobberStealCandidates(room, active.id, hexId);
  if (candidates.length === 1) {
    room.state.stealCandidates = candidates;
    room.state.phase = 'robber_steal';
    executeSteal(room, active, candidates[0]);
    return { ok: true };
  }
  if (candidates.length > 1) {
    room.state.stealCandidates = candidates;
    room.state.phase = 'robber_steal';
    broadcastCatanRoom(room);
    scheduleCatanBot(room);
    return { ok: true };
  }

  room.state.stealCandidates = [];
  room.state.phase = room.state.hasRolledThisTurn ? 'action' : 'roll';
  startTurnTimer(room);
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function executeRoll(room: InternalCatanRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'roll') {
    return { ok: false, error: 'Nie możesz teraz rzucić kostkami.' };
  }

  const die1 = crypto.randomInt(1, 7);
  const die2 = crypto.randomInt(1, 7);
  const total = die1 + die2;
  room.state.hasRolledThisTurn = true;
  room.rollCounter += 1;

  const produced: Record<string, Partial<CatanResources>> = {};

  if (total === 7) {
    room.state.lastRoll = {
      rollId: room.rollCounter,
      playerId: active.id,
      playerName: active.name,
      die1,
      die2,
      total,
      produced: {},
      timestamp: Date.now(),
    };
    pushLog(room, {
      type: 'robber',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} wyrzuca 7 (${die1}+${die2})! Gracze z ponad 7 kartami odrzucają połowę, a złodziej się przenosi.`,
    });

    let anyHumanDiscard = false;
    for (const p of room.state.players) {
      const cnt = totalResources(p.resources);
      if (cnt > 7) {
        const drop = Math.floor(cnt / 2);
        if (p.isBot) {
          botAutoDiscard(room, p, drop);
        } else {
          p.pendingDiscard = drop;
          anyHumanDiscard = true;
        }
      } else {
        p.pendingDiscard = 0;
      }
    }

    if (anyHumanDiscard) {
      room.state.phase = 'discard';
      room.state.turnDeadline = null;
    } else {
      room.state.phase = 'robber_move';
      startTurnTimer(room);
    }
    broadcastCatanRoom(room);
    scheduleCatanBot(room);
    return { ok: true };
  }

  // Official production with bank shortage rule
  const demand: Record<CatanResource, Record<string, number>> = {
    wood: {},
    brick: {},
    sheep: {},
    wheat: {},
    ore: {},
  };

  for (const h of room.state.board.hexes) {
    if (h.terrain === 'desert' || h.numberToken !== total || h.id === room.state.robberHexId) continue;
    for (const vId of h.vertexIds) {
      const b = room.state.buildings[vId];
      if (!b) continue;
      const amt = b.type === 'city' ? 2 : 1;
      demand[h.terrain][b.ownerId] = (demand[h.terrain][b.ownerId] ?? 0) + amt;
    }
  }

  const shortageNotes: string[] = [];
  for (const res of CATAN_RESOURCES) {
    const entries = Object.entries(demand[res]);
    if (entries.length === 0) continue;
    const sum = entries.reduce((s, [, v]) => s + v, 0);
    if (sum <= room.state.bank[res]) {
      for (const [pId, amt] of entries) {
        const p = room.state.players.find((pl) => pl.id === pId);
        if (!p) continue;
        p.resources[res] += amt;
        room.state.bank[res] -= amt;
        if (!produced[pId]) produced[pId] = {};
        produced[pId][res] = (produced[pId][res] ?? 0) + amt;
      }
    } else if (entries.length === 1 && room.state.bank[res] > 0) {
      const [pId] = entries[0];
      const p = room.state.players.find((pl) => pl.id === pId);
      const give = room.state.bank[res];
      if (p && give > 0) {
        p.resources[res] += give;
        room.state.bank[res] = 0;
        if (!produced[pId]) produced[pId] = {};
        produced[pId][res] = (produced[pId][res] ?? 0) + give;
      }
    } else {
      shortageNotes.push(CATAN_RESOURCE_META[res].genitive);
    }
  }

  room.state.lastRoll = {
    rollId: room.rollCounter,
    playerId: active.id,
    playerName: active.name,
    die1,
    die2,
    total,
    produced,
    timestamp: Date.now(),
  };

  const parts: string[] = [];
  for (const [pId, gain] of Object.entries(produced)) {
    const p = room.state.players.find((pl) => pl.id === pId);
    if (p) parts.push(`${p.name}: ${formatResList(gain)}`);
  }

  pushLog(room, {
    type: 'roll',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} wyrzuca ${total} (${die1}+${die2}). ${
      parts.length > 0 ? parts.join(' · ') : 'Brak zbiorów.'
    }${shortageNotes.length > 0 ? ` (Brak w banku: ${shortageNotes.join(', ')})` : ''}`,
  });

  room.state.phase = 'action';
  startTurnTimer(room);
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function executeDiscard(
  room: InternalCatanRoom,
  playerId: string,
  drop: Partial<CatanResources>,
): { ok: boolean; error?: string } {
  if (room.state.phase !== 'discard') return { ok: false, error: 'Nie ma fazy odrzucania.' };
  const p = room.state.players.find((pl) => pl.id === playerId);
  if (!p || p.pendingDiscard <= 0) return { ok: false, error: 'Nie musisz odrzucać kart.' };

  let sum = 0;
  for (const k of CATAN_RESOURCES) {
    const v = Math.floor(Number(drop[k] ?? 0));
    if (v < 0 || v > p.resources[k]) return { ok: false, error: 'Nieprawidłowa liczba kart.' };
    sum += v;
  }
  if (sum !== p.pendingDiscard) {
    return { ok: false, error: `Musisz odrzucić dokładnie ${p.pendingDiscard} kart.` };
  }

  for (const k of CATAN_RESOURCES) {
    const v = Math.floor(Number(drop[k] ?? 0));
    if (v > 0) {
      p.resources[k] -= v;
      room.state.bank[k] += v;
    }
  }
  p.pendingDiscard = 0;
  pushLog(room, {
    type: 'robber',
    playerName: p.name,
    playerColor: p.color,
    message: `${p.name} odrzuca ${sum} kart.`,
  });

  const stillPending = room.state.players.some((pl) => pl.pendingDiscard > 0);
  if (!stillPending) {
    room.state.phase = 'robber_move';
    startTurnTimer(room);
  }
  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function executePlaceSettlement(
  room: InternalCatanRoom,
  playerId: string,
  vertexId: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  const isSetup = room.state.phase === 'setup_1_settlement' || room.state.phase === 'setup_2_settlement';
  if (!isSetup && room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz postawić osady.' };
  }
  if (active.settlementsRemaining <= 0) {
    return { ok: false, error: 'Nie masz już wolnych osad (maks. 5).' };
  }
  if (!isSetup && !canAfford(active.resources, CATAN_BUILD_COSTS.settlement)) {
    return { ok: false, error: 'Brak surowców na osadę (1 drewno, 1 glina, 1 wełna, 1 zboże).' };
  }
  if (!isValidSettlementVertex(room.state.board, room.state.buildings, room.state.roads, vertexId, active.id, isSetup)) {
    return { ok: false, error: 'To miejsce narusza zasadę odległości lub nie styka się z Twoją drogą.' };
  }

  if (!isSetup) {
    for (const k of CATAN_RESOURCES) {
      const cost = CATAN_BUILD_COSTS.settlement[k];
      active.resources[k] -= cost;
      room.state.bank[k] += cost;
    }
  }

  room.state.buildings[vertexId] = { ownerId: active.id, type: 'settlement' };
  room.state.lastPlacedVertexId = vertexId;

  pushLog(room, {
    type: 'build',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} buduje osadę.`,
  });

  if (room.state.phase === 'setup_1_settlement') {
    room.state.phase = 'setup_1_road';
    broadcastCatanRoom(room);
    scheduleCatanBot(room);
    return { ok: true };
  }
  if (room.state.phase === 'setup_2_settlement') {
    grantStartingResources(room, active, vertexId);
    room.state.phase = 'setup_2_road';
    broadcastCatanRoom(room);
    scheduleCatanBot(room);
    return { ok: true };
  }

  // Building a settlement mid-game can split an opponent's Longest Road!
  updateLongestRoad(room);
  if (checkVictory(room, active)) return { ok: true };
  broadcastCatanRoom(room);
  return { ok: true };
}

function executePlaceRoad(
  room: InternalCatanRoom,
  playerId: string,
  edgeId: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  const isSetup = room.state.phase === 'setup_1_road' || room.state.phase === 'setup_2_road';
  const isRoadBuildCard = room.state.phase === 'road_building';

  if (!isSetup && !isRoadBuildCard && room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz postawić drogi.' };
  }
  if (active.roadsRemaining <= 0) {
    return { ok: false, error: 'Nie masz już wolnych dróg (maks. 15).' };
  }
  if (!isSetup && !isRoadBuildCard && !canAfford(active.resources, CATAN_BUILD_COSTS.road)) {
    return { ok: false, error: 'Brak surowców na drogę (1 drewno, 1 glina).' };
  }

  const mustTouch = isSetup ? room.state.lastPlacedVertexId : null;
  if (!isValidRoadEdge(room.state.board, room.state.buildings, room.state.roads, edgeId, active.id, mustTouch)) {
    return { ok: false, error: 'Droga musi łączyć się z Twoją siecią.' };
  }

  if (!isSetup && !isRoadBuildCard) {
    active.resources.wood -= 1;
    active.resources.brick -= 1;
    room.state.bank.wood += 1;
    room.state.bank.brick += 1;
  }

  room.state.roads[edgeId] = { ownerId: active.id };
  pushLog(room, {
    type: 'build',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} buduje drogę${isRoadBuildCard ? ' (karta Budowa dróg)' : ''}.`,
  });

  if (isSetup) {
    advanceSetup(room);
    return { ok: true };
  }

  updateLongestRoad(room);
  if (checkVictory(room, active)) return { ok: true };

  if (isRoadBuildCard) {
    room.state.roadBuildingRemaining -= 1;
    const moreSpots = getValidRoadEdges(room.state.board, room.state.buildings, room.state.roads, active.id).length > 0;
    if (room.state.roadBuildingRemaining <= 0 || active.roadsRemaining <= 0 || !moreSpots) {
      room.state.roadBuildingRemaining = 0;
      room.state.phase = room.state.hasRolledThisTurn ? 'action' : 'roll';
    }
  }

  broadcastCatanRoom(room);
  scheduleCatanBot(room);
  return { ok: true };
}

function executeUpgradeCity(
  room: InternalCatanRoom,
  playerId: string,
  vertexId: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz rozbudować miasta.' };
  }
  const b = room.state.buildings[vertexId];
  if (!b || b.ownerId !== active.id || b.type !== 'settlement') {
    return { ok: false, error: 'Możesz ulepszyć tylko własną osadę.' };
  }
  if (active.citiesRemaining <= 0) {
    return { ok: false, error: 'Nie masz już wolnych miast (maks. 4).' };
  }
  if (!canAfford(active.resources, CATAN_BUILD_COSTS.city)) {
    return { ok: false, error: 'Brak surowców na miasto (2 zboża, 3 rudy).' };
  }

  active.resources.wheat -= 2;
  active.resources.ore -= 3;
  room.state.bank.wheat += 2;
  room.state.bank.ore += 3;
  room.state.buildings[vertexId] = { ownerId: active.id, type: 'city' };

  pushLog(room, {
    type: 'build',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} rozbudowuje osadę do miasta!`,
  });

  if (checkVictory(room, active)) return { ok: true };
  broadcastCatanRoom(room);
  return { ok: true };
}

function executeBuyDevCard(room: InternalCatanRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz kupić karty rozwoju.' };
  }
  if (room.devDeck.length === 0) {
    return { ok: false, error: 'Talia kart rozwoju jest pusta.' };
  }
  if (!canAfford(active.resources, CATAN_BUILD_COSTS.dev_card)) {
    return { ok: false, error: 'Brak surowców (1 wełna, 1 zboże, 1 ruda).' };
  }

  active.resources.sheep -= 1;
  active.resources.wheat -= 1;
  active.resources.ore -= 1;
  room.state.bank.sheep += 1;
  room.state.bank.wheat += 1;
  room.state.bank.ore += 1;

  const cardType = room.devDeck.pop()!;
  active.devCards.push({
    id: makeId('dev'),
    type: cardType,
    boughtOnTurn: room.state.turnNumber,
    played: false,
  });
  room.state.devDeckCount = room.devDeck.length;

  pushLog(room, {
    type: 'dev',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} kupuje kartę rozwoju.`,
  });

  for (const c of catanClients) {
    if (c.roomCode === room.state.code && c.sessionId === active.id) {
      sendJson(c.ws, {
        type: 'game:toast',
        message: `Wylosowano kartę: ${CATAN_DEV_META[cardType].label}.`,
        tone: 'good',
      });
    }
  }

  if (checkVictory(room, active)) return { ok: true };
  broadcastCatanRoom(room);
  return { ok: true };
}

function validatePlayableDevCard(
  room: InternalCatanRoom,
  playerId: string,
  cardId: string,
  expectedType: CatanDevCardType,
) {
  if (room.state.paused) return { ok: false as const, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false as const, error: 'To nie Twoja tura.' };
  if (room.state.phase !== 'roll' && room.state.phase !== 'action') {
    return { ok: false as const, error: 'Nie możesz teraz zagrać karty rozwoju.' };
  }
  if (room.state.devCardPlayedThisTurn) {
    return { ok: false as const, error: 'W jednej turze możesz zagrać maksymalnie 1 kartę rozwoju.' };
  }
  const card = active.devCards.find((c) => c.id === cardId && c.type === expectedType && !c.played);
  if (!card) return { ok: false as const, error: 'Nie posiadasz tej karty.' };
  if (card.boughtOnTurn === room.state.turnNumber) {
    return { ok: false as const, error: 'Nie możesz zagrać karty kupionej w tej samej turze.' };
  }
  return { ok: true as const, active, card };
}

function executeBankTrade(
  room: InternalCatanRoom,
  playerId: string,
  give: CatanResource,
  receive: CatanResource,
): { ok: boolean; error?: string } {
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Handel możliwy tylko w fazie akcji.' };
  }
  if (give === receive) return { ok: false, error: 'Wybierz różne surowce.' };
  const rate = getBestTradeRate(active.harbors, give);
  if (active.resources[give] < rate) {
    return { ok: false, error: `Potrzebujesz ${rate}× ${CATAN_RESOURCE_META[give].genitive}.` };
  }
  if (room.state.bank[receive] < 1) {
    return { ok: false, error: `W banku brakuje ${CATAN_RESOURCE_META[receive].genitive}.` };
  }
  active.resources[give] -= rate;
  room.state.bank[give] += rate;
  active.resources[receive] += 1;
  room.state.bank[receive] -= 1;

  pushLog(room, {
    type: 'trade',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} wymienia ${rate}× ${CATAN_RESOURCE_META[give].label.toLowerCase()} → 1× ${CATAN_RESOURCE_META[receive].label.toLowerCase()} (bank${rate < 4 ? ` / port ${rate}:1` : ''}).`,
  });
  broadcastCatanRoom(room);
  return { ok: true };
}

function executeProposeTrade(
  room: InternalCatanRoom,
  playerId: string,
  toId: string | 'all',
  rawGive: Partial<CatanResources>,
  rawReceive: Partial<CatanResources>,
): { ok: boolean; error?: string } {
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Handel między graczami możliwy tylko w fazie akcji.' };
  }
  const give = createEmptyCatanResources();
  const receive = createEmptyCatanResources();
  let giveSum = 0;
  let recSum = 0;
  for (const k of CATAN_RESOURCES) {
    give[k] = Math.max(0, Math.floor(Number(rawGive[k] ?? 0)));
    receive[k] = Math.max(0, Math.floor(Number(rawReceive[k] ?? 0)));
    if (give[k] > 0 && receive[k] > 0) {
      return { ok: false, error: 'Nie oferuj i nie żądaj tego samego surowca naraz.' };
    }
    giveSum += give[k];
    recSum += receive[k];
  }
  if (giveSum === 0 || recSum === 0) return { ok: false, error: 'Obie strony wymiany muszą zawierać surowce.' };
  if (!canAfford(active.resources, give)) return { ok: false, error: 'Nie masz wystarczających surowców na tę ofertę.' };

  let toName = 'Wszyscy gracze';
  if (toId !== 'all') {
    const target = room.state.players.find((p) => p.id === toId && p.id !== active.id);
    if (!target) return { ok: false, error: 'Nieprawidłowy odbiorca.' };
    toName = target.name;
  }

  const offer = {
    id: makeId('tr'),
    fromId: active.id,
    fromName: active.name,
    fromColor: active.color,
    toId,
    toName,
    give,
    receive,
    rejectedBy: [] as string[],
    createdAt: Date.now(),
  };
  room.state.pendingTradeOffers = [offer, ...room.state.pendingTradeOffers].slice(0, 3);
  pushLog(room, {
    type: 'trade',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} proponuje wymianę (${toName}): daje ${formatResList(give)} za ${formatResList(receive)}.`,
  });
  broadcastCatanRoom(room);

  // Schedule smart bot evaluations
  const targets =
    toId === 'all'
      ? room.state.players.filter((p) => p.isBot && p.id !== active.id)
      : room.state.players.filter((p) => p.isBot && p.id === toId);

  for (const bot of targets) {
    const t = setTimeout(() => {
      if (room.state.status !== 'playing') return;
      const stillOpen = room.state.pendingTradeOffers.find((o) => o.id === offer.id);
      if (!stillOpen) return;
      const canPay = canAfford(bot.resources, stillOpen.receive);
      const giveTotal = totalResources(stillOpen.give);
      const recTotal = totalResources(stillOpen.receive);
      // Bots accept trades where they get at least as many cards, or if it gives them a resource they have 0 of
      const fillsZero = CATAN_RESOURCES.some((k) => stillOpen.give[k] > 0 && bot.resources[k] === 0);
      const accept = canPay && (giveTotal > recTotal || (giveTotal === recTotal && fillsZero));
      executeRespondTrade(room, bot.id, stillOpen.id, accept);
    }, 900 + crypto.randomInt(700));
    room.pendingBotTradeTimers.push(t);
  }

  return { ok: true };
}

function executeRespondTrade(room: InternalCatanRoom, responderId: string, offerId: string, accept: boolean) {
  const offer = room.state.pendingTradeOffers.find((o) => o.id === offerId);
  if (!offer) return;
  if (offer.fromId === responderId) return;
  if (offer.toId !== 'all' && offer.toId !== responderId) return;
  const sender = room.state.players.find((p) => p.id === offer.fromId);
  const responder = room.state.players.find((p) => p.id === responderId);
  if (!sender || !responder) return;

  if (!accept) {
    if (!offer.rejectedBy.includes(responderId)) offer.rejectedBy.push(responderId);
    if (offer.toId !== 'all' || offer.rejectedBy.length >= room.state.players.length - 1) {
      room.state.pendingTradeOffers = room.state.pendingTradeOffers.filter((o) => o.id !== offerId);
    }
    broadcastCatanRoom(room);
    return;
  }

  if (!canAfford(sender.resources, offer.give) || !canAfford(responder.resources, offer.receive)) {
    sendToast(room, 'Któraś ze stron nie ma już wymaganych surowców.', 'warn');
    room.state.pendingTradeOffers = room.state.pendingTradeOffers.filter((o) => o.id !== offerId);
    broadcastCatanRoom(room);
    return;
  }

  for (const k of CATAN_RESOURCES) {
    sender.resources[k] = sender.resources[k] - offer.give[k] + offer.receive[k];
    responder.resources[k] = responder.resources[k] - offer.receive[k] + offer.give[k];
  }
  room.state.pendingTradeOffers = room.state.pendingTradeOffers.filter((o) => o.id !== offerId);
  pushLog(room, {
    type: 'trade',
    playerName: responder.name,
    playerColor: responder.color,
    message: `${responder.name} przyjmuje wymianę od ${sender.name}: ${formatResList(offer.give)} ↔ ${formatResList(offer.receive)}.`,
  });
  sendToast(room, `Wymiana zakończona: ${sender.name} ↔ ${responder.name}`, 'good');
  broadcastCatanRoom(room);
}

/* ==================== SMART BOT AI ==================== */

function scoreVertex(room: InternalCatanRoom, vertexId: number, bot: CatanPlayerState): number {
  const v = room.state.board.vertices[vertexId];
  if (!v) return -1;
  let score = 0;
  const seen = new Set<string>();
  for (const hId of v.hexIds) {
    const h = room.state.board.hexes[hId];
    if (!h || h.terrain === 'desert') continue;
    score += getNumberPips(h.numberToken) * 2.2;
    if (!seen.has(h.terrain)) {
      seen.add(h.terrain);
      score += 3;
    }
  }
  if (v.harbor) {
    score += v.harbor === 'generic' ? 2.5 : 2;
  }
  // Slightly prefer resource types bot currently lacks in buildings
  const existingTerrains = new Set<string>();
  for (const [vid, b] of Object.entries(room.state.buildings)) {
    if (b.ownerId !== bot.id) continue;
    const bv = room.state.board.vertices[Number(vid)];
    bv?.hexIds.forEach((hi) => {
      const hh = room.state.board.hexes[hi];
      if (hh && hh.terrain !== 'desert') existingTerrains.add(hh.terrain);
    });
  }
  for (const t of seen) {
    if (!existingTerrains.has(t)) score += 2.5;
  }
  return score;
}

function botAutoDiscard(room: InternalCatanRoom, bot: CatanPlayerState, dropCount: number) {
  let dropped = 0;
  while (dropped < dropCount) {
    let bestKey: CatanResource = 'wood';
    let bestAmt = -1;
    for (const k of CATAN_RESOURCES) {
      if (bot.resources[k] > bestAmt) {
        bestAmt = bot.resources[k];
        bestKey = k;
      }
    }
    if (bestAmt <= 0) break;
    bot.resources[bestKey] -= 1;
    room.state.bank[bestKey] += 1;
    dropped += 1;
  }
  bot.pendingDiscard = 0;
  pushLog(room, {
    type: 'robber',
    playerName: bot.name,
    playerColor: bot.color,
    message: `${bot.name} odrzuca ${dropped} kart.`,
  });
}

function chooseBestRobberHex(room: InternalCatanRoom, bot: CatanPlayerState): number {
  let bestHex = room.state.robberHexId === 0 ? 1 : 0;
  let bestScore = -999;
  for (const h of room.state.board.hexes) {
    if (h.id === room.state.robberHexId) continue;
    let score = getNumberPips(h.numberToken);
    let touchesSelf = false;
    let enemyStrength = 0;
    for (const vId of h.vertexIds) {
      const b = room.state.buildings[vId];
      if (!b) continue;
      if (b.ownerId === bot.id) {
        touchesSelf = true;
      } else {
        const owner = room.state.players.find((p) => p.id === b.ownerId);
        if (owner && (!room.state.settings.friendlyRobber || owner.publicVP > 2)) {
          enemyStrength += (b.type === 'city' ? 2 : 1) * (1 + owner.publicVP * 0.4);
        }
      }
    }
    if (touchesSelf) score -= 25;
    score += enemyStrength * 4;
    if (score > bestScore) {
      bestScore = score;
      bestHex = h.id;
    }
  }
  return bestHex;
}

function runCatanBotStep(room: InternalCatanRoom) {
  if (room.state.paused || room.state.status !== 'playing') return;
  const bot = getActivePlayer(room);
  if (!bot || !bot.isBot) return;

  const phase = room.state.phase;

  if (phase === 'setup_1_settlement' || phase === 'setup_2_settlement') {
    const valid = getValidSettlementVertices(room.state.board, room.state.buildings, room.state.roads, bot.id, true);
    if (valid.length === 0) return;
    valid.sort((a, b) => scoreVertex(room, b, bot) - scoreVertex(room, a, bot));
    executePlaceSettlement(room, bot.id, valid[0]);
    return;
  }

  if (phase === 'setup_1_road' || phase === 'setup_2_road') {
    const valid = getValidRoadEdges(
      room.state.board,
      room.state.buildings,
      room.state.roads,
      bot.id,
      room.state.lastPlacedVertexId,
    );
    if (valid.length === 0) return;
    executePlaceRoad(room, bot.id, valid[crypto.randomInt(valid.length)]);
    return;
  }

  if (phase === 'roll') {
    // Optionally play knight before rolling if robber is blocking own hex
    const robberHex = room.state.board.hexes[room.state.robberHexId];
    const blockingOwn = robberHex?.vertexIds.some((vId) => room.state.buildings[vId]?.ownerId === bot.id);
    if (blockingOwn && !room.state.devCardPlayedThisTurn) {
      const kCard = bot.devCards.find((c) => c.type === 'knight' && !c.played && c.boughtOnTurn !== room.state.turnNumber);
      if (kCard) {
        kCard.played = true;
        bot.knightsPlayed += 1;
        room.state.devCardPlayedThisTurn = true;
        updateLargestArmy(room, bot);
        pushLog(room, {
          type: 'dev',
          playerName: bot.name,
          playerColor: bot.color,
          message: `${bot.name} zagrywa kartę Rycerz!`,
        });
        room.state.phase = 'robber_move';
        broadcastCatanRoom(room);
        scheduleCatanBot(room);
        return;
      }
    }
    executeRoll(room, bot.id);
    return;
  }

  if (phase === 'robber_move') {
    executeMoveRobber(room, bot.id, chooseBestRobberHex(room, bot));
    return;
  }

  if (phase === 'robber_steal') {
    const cands = room.state.stealCandidates
      .map((id) => room.state.players.find((p) => p.id === id))
      .filter((p): p is CatanPlayerState => Boolean(p))
      .sort((a, b) => b.publicVP - a.publicVP || b.resourceCount - a.resourceCount);
    if (cands[0]) executeSteal(room, bot, cands[0].id);
    return;
  }

  if (phase === 'road_building') {
    const valid = getValidRoadEdges(room.state.board, room.state.buildings, room.state.roads, bot.id);
    if (valid.length === 0) {
      room.state.roadBuildingRemaining = 0;
      room.state.phase = room.state.hasRolledThisTurn ? 'action' : 'roll';
      broadcastCatanRoom(room);
      scheduleCatanBot(room);
      return;
    }
    executePlaceRoad(room, bot.id, valid[crypto.randomInt(valid.length)]);
    return;
  }

  if (phase === 'action') {
    // 1. Upgrade city if possible
    const citySpots = getValidCityVertices(room.state.buildings, bot.id);
    if (citySpots.length > 0 && bot.citiesRemaining > 0 && canAfford(bot.resources, CATAN_BUILD_COSTS.city)) {
      citySpots.sort((a, b) => scoreVertex(room, b, bot) - scoreVertex(room, a, bot));
      executeUpgradeCity(room, bot.id, citySpots[0]);
      if (room.state.status === 'playing') scheduleCatanBot(room);
      return;
    }

    // 2. Build settlement if possible
    const settleSpots = getValidSettlementVertices(room.state.board, room.state.buildings, room.state.roads, bot.id, false);
    if (settleSpots.length > 0 && bot.settlementsRemaining > 0 && canAfford(bot.resources, CATAN_BUILD_COSTS.settlement)) {
      settleSpots.sort((a, b) => scoreVertex(room, b, bot) - scoreVertex(room, a, bot));
      executePlaceSettlement(room, bot.id, settleSpots[0]);
      if (room.state.status === 'playing') scheduleCatanBot(room);
      return;
    }

    // 3. Build road if no settlement spots open or plenty of wood/brick
    const roadSpots = getValidRoadEdges(room.state.board, room.state.buildings, room.state.roads, bot.id);
    if (
      roadSpots.length > 0 &&
      bot.roadsRemaining > 0 &&
      canAfford(bot.resources, CATAN_BUILD_COSTS.road) &&
      (settleSpots.length === 0 || (bot.resources.wood >= 2 && bot.resources.brick >= 2) || bot.longestRoadLength >= 4)
    ) {
      executePlaceRoad(room, bot.id, roadSpots[crypto.randomInt(roadSpots.length)]);
      if (room.state.status === 'playing') scheduleCatanBot(room);
      return;
    }

    // 4. Buy dev card if affordable
    if (room.devDeck.length > 0 && canAfford(bot.resources, CATAN_BUILD_COSTS.dev_card)) {
      executeBuyDevCard(room, bot.id);
      if (room.state.status === 'playing') scheduleCatanBot(room);
      return;
    }

    // 5. Smart bank/harbor trade when holding excess of one resource
    for (const give of CATAN_RESOURCES) {
      const rate = getBestTradeRate(bot.harbors, give);
      if (bot.resources[give] >= rate + 1) {
        const needed = [...CATAN_RESOURCES]
          .filter((r) => r !== give && room.state.bank[r] > 0)
          .sort((a, b) => bot.resources[a] - bot.resources[b])[0];
        if (needed) {
          executeBankTrade(room, bot.id, give, needed);
          if (room.state.status === 'playing') scheduleCatanBot(room);
          return;
        }
      }
    }

    // 6. End turn
    resetTurnAndAdvance(room);
  }
}

function scheduleCatanBot(room: InternalCatanRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.paused || room.state.status !== 'playing') return;
  if (room.state.phase === 'discard') return; // bots discard immediately on 7
  const active = getActivePlayer(room);
  if (!active || !active.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    runCatanBotStep(room);
  }, 680);
}

/* ==================== PUBLIC API / WS HANDLERS ==================== */

export function getPublicCatanRooms(): CatanRoomSummary[] {
  const list: CatanRoomSummary[] = [];
  for (const room of catanRooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    list.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.filter((s) => s.connected).length,
      maxPlayers: room.state.settings.maxPlayers,
      status: room.state.status,
      targetVP: room.state.settings.targetVP,
      mapLayout: room.state.settings.mapLayout,
    });
  }
  return list;
}

export function attachCatanClient(conn: CatanClientConn) {
  catanClients.add(conn);
}

export function detachCatanClient(conn: CatanClientConn) {
  catanClients.delete(conn);
  if (conn.roomCode && conn.sessionId) {
    const room = catanRooms.get(conn.roomCode);
    if (room) {
      const p = room.state.players.find((pl) => pl.id === conn.sessionId);
      const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
      if (p) p.connected = false;
      if (s) s.connected = false;
      broadcastCatanRoom(room);
    }
  }
}

export function handleCatanMessage(conn: CatanClientConn, msg: CatanClientMessage): boolean {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = catanRooms.get(code);
    if (!room) return false;
    const sessionId = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
    const cleanName = String(msg.playerName || 'Osadnik').trim().slice(0, 22) || 'Osadnik';

    const existing = room.state.players.find((p) => p.id === sessionId);
    if (existing) {
      existing.connected = true;
      existing.name = cleanName;
      conn.isSpectator = false;
    } else if (room.state.status === 'lobby' && room.state.players.length < room.state.settings.maxPlayers) {
      const isHost = room.state.players.length === 0 || !room.state.players.some((p) => p.isHost && !p.isBot);
      const color = CATAN_PLAYER_COLORS[room.state.players.length % CATAN_PLAYER_COLORS.length];
      room.state.players.push({
        id: sessionId,
        name: cleanName,
        color,
        isBot: false,
        isHost,
        connected: true,
        resources: createEmptyCatanResources(),
        resourceCount: 0,
        devCards: [],
        devCardCount: 0,
        vpCardsCount: 0,
        knightsPlayed: 0,
        longestRoadLength: 0,
        roadsRemaining: CATAN_PIECE_LIMITS.roads,
        settlementsRemaining: CATAN_PIECE_LIMITS.settlements,
        citiesRemaining: CATAN_PIECE_LIMITS.cities,
        publicVP: 0,
        totalVP: 0,
        harbors: [],
        pendingDiscard: 0,
        joinedAt: Date.now(),
      });
      conn.isSpectator = false;
      pushLog(room, { type: 'info', playerName: cleanName, playerColor: color, message: `${cleanName} dołącza do stołu.` });
    } else {
      const sp = room.state.spectators.find((s) => s.id === sessionId);
      if (sp) {
        sp.connected = true;
        sp.name = cleanName;
      } else {
        room.state.spectators.push({ id: sessionId, name: cleanName, connected: true });
      }
      conn.isSpectator = true;
    }

    conn.sessionId = sessionId;
    conn.roomCode = code;
    broadcastCatanRoom(room);
    return true;
  }

  if (!conn.roomCode || !conn.sessionId) return false;
  const room = catanRooms.get(conn.roomCode);
  if (!room) return false;

  const player = room.state.players.find((p) => p.id === conn.sessionId);
  const spectator = room.state.spectators.find((s) => s.id === conn.sessionId);

  switch (msg.type) {
    case 'room:leave': {
      if (player) {
        if (room.state.status === 'lobby') {
          room.state.players = room.state.players.filter((p) => p.id !== conn.sessionId);
          if (player.isHost) {
            const nextHost = room.state.players.find((p) => !p.isBot);
            if (nextHost) nextHost.isHost = true;
          }
        } else {
          player.connected = false;
        }
      } else if (spectator) {
        room.state.spectators = room.state.spectators.filter((s) => s.id !== conn.sessionId);
      }
      conn.roomCode = null;
      conn.isSpectator = false;
      broadcastCatanRoom(room);
      return true;
    }
    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      room.state.settings = sanitizeCatanSettings(msg.settings, room.state.settings);
      const isExpanded = room.state.settings.maxPlayers > 4;
      room.state.board = generateCatanBoard(isExpanded, room.state.settings.mapLayout);
      room.state.robberHexId = findInitialRobberHex(room.state.board);
      room.state.bank = createInitialBank(isExpanded);
      broadcastCatanRoom(room);
      return true;
    }
    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      if (room.state.players.length >= room.state.settings.maxPlayers) {
        sendJson(conn.ws, { type: 'game:toast', message: 'Stół jest pełny.', tone: 'warn' });
        return true;
      }
      const used = new Set(room.state.players.map((p) => p.name));
      const botName = CATAN_BOT_NAMES.find((n) => !used.has(n)) ?? `Bot ${room.state.players.length + 1}`;
      const color = CATAN_PLAYER_COLORS[room.state.players.length % CATAN_PLAYER_COLORS.length];
      room.state.players.push({
        id: makeId('cbot'),
        name: botName,
        color,
        isBot: true,
        isHost: false,
        connected: true,
        resources: createEmptyCatanResources(),
        resourceCount: 0,
        devCards: [],
        devCardCount: 0,
        vpCardsCount: 0,
        knightsPlayed: 0,
        longestRoadLength: 0,
        roadsRemaining: CATAN_PIECE_LIMITS.roads,
        settlementsRemaining: CATAN_PIECE_LIMITS.settlements,
        citiesRemaining: CATAN_PIECE_LIMITS.cities,
        publicVP: 0,
        totalVP: 0,
        harbors: [],
        pendingDiscard: 0,
        joinedAt: Date.now(),
      });
      broadcastCatanRoom(room);
      return true;
    }
    case 'room:removeBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastCatanRoom(room);
      return true;
    }
    case 'room:kickPlayer': {
      if (!player?.isHost || room.state.status !== 'lobby' || msg.playerId === conn.sessionId) return true;
      room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
      for (const c of catanClients) {
        if (c.roomCode === room.state.code && c.sessionId === msg.playerId) {
          c.roomCode = null;
          sendJson(c.ws, { type: 'room:kicked' });
        }
      }
      broadcastCatanRoom(room);
      return true;
    }
    case 'room:transferHost': {
      if (!player?.isHost) return true;
      const target = room.state.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return true;
      room.state.players.forEach((p) => {
        p.isHost = p.id === target.id;
      });
      broadcastCatanRoom(room);
      return true;
    }
    case 'game:start':
    case 'game:restart': {
      if (!player?.isHost) return true;
      const res = startCatanGame(room);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można rozpocząć.', tone: 'warn' });
      return true;
    }
    case 'game:togglePause': {
      if (!player?.isHost || room.state.status !== 'playing') return true;
      const now = Date.now();
      if (!room.state.paused) {
        room.state.paused = true;
        room.state.pausedAt = now;
        clearTimers(room);
      } else {
        const delta = room.state.pausedAt ? now - room.state.pausedAt : 0;
        room.state.paused = false;
        room.state.pausedAt = null;
        if (room.state.turnDeadline) room.state.turnDeadline += delta;
        scheduleCatanBot(room);
      }
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:roll': {
      if (conn.isSpectator) return true;
      const res = executeRoll(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd rzutu.', tone: 'warn' });
      return true;
    }
    case 'catan:placeSettlement': {
      if (conn.isSpectator) return true;
      const res = executePlaceSettlement(room, conn.sessionId, msg.vertexId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można postawić osady.', tone: 'warn' });
      return true;
    }
    case 'catan:placeRoad': {
      if (conn.isSpectator) return true;
      const res = executePlaceRoad(room, conn.sessionId, msg.edgeId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można postawić drogi.', tone: 'warn' });
      return true;
    }
    case 'catan:upgradeCity': {
      if (conn.isSpectator) return true;
      const res = executeUpgradeCity(room, conn.sessionId, msg.vertexId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można ulepszyć miasta.', tone: 'warn' });
      return true;
    }
    case 'catan:buyDevCard': {
      if (conn.isSpectator) return true;
      const res = executeBuyDevCard(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można kupić karty.', tone: 'warn' });
      return true;
    }
    case 'catan:playKnight': {
      if (conn.isSpectator) return true;
      const v = validatePlayableDevCard(room, conn.sessionId, msg.cardId, 'knight');
      if (!v.ok) {
        sendJson(conn.ws, { type: 'game:toast', message: v.error, tone: 'warn' });
        return true;
      }
      v.card.played = true;
      v.active.knightsPlayed += 1;
      room.state.devCardPlayedThisTurn = true;
      updateLargestArmy(room, v.active);
      pushLog(room, {
        type: 'dev',
        playerName: v.active.name,
        playerColor: v.active.color,
        message: `${v.active.name} zagrywa kartę Rycerz!`,
      });
      if (checkVictory(room, v.active)) return true;
      room.state.phase = 'robber_move';
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:playRoadBuilding': {
      if (conn.isSpectator) return true;
      const v = validatePlayableDevCard(room, conn.sessionId, msg.cardId, 'road_building');
      if (!v.ok) {
        sendJson(conn.ws, { type: 'game:toast', message: v.error, tone: 'warn' });
        return true;
      }
      v.card.played = true;
      room.state.devCardPlayedThisTurn = true;
      const canBuild = Math.min(2, v.active.roadsRemaining);
      pushLog(room, {
        type: 'dev',
        playerName: v.active.name,
        playerColor: v.active.color,
        message: `${v.active.name} zagrywa „Budowa dróg” (${canBuild} darmowe drogi)!`,
      });
      if (canBuild > 0) {
        room.state.roadBuildingRemaining = canBuild;
        room.state.phase = 'road_building';
      }
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:playYearOfPlenty': {
      if (conn.isSpectator) return true;
      const v = validatePlayableDevCard(room, conn.sessionId, msg.cardId, 'year_of_plenty');
      if (!v.ok) {
        sendJson(conn.ws, { type: 'game:toast', message: v.error, tone: 'warn' });
        return true;
      }
      if (!CATAN_RESOURCES.includes(msg.res1) || !CATAN_RESOURCES.includes(msg.res2)) return true;
      const given: Partial<CatanResources> = {};
      for (const r of [msg.res1, msg.res2]) {
        if (room.state.bank[r] > 0) {
          room.state.bank[r] -= 1;
          v.active.resources[r] += 1;
          given[r] = (given[r] ?? 0) + 1;
        }
      }
      v.card.played = true;
      room.state.devCardPlayedThisTurn = true;
      pushLog(room, {
        type: 'dev',
        playerName: v.active.name,
        playerColor: v.active.color,
        message: `${v.active.name} zagrywa „Wynalazek” i bierze: ${formatResList(given) || 'brak w banku'}.`,
      });
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:playMonopoly': {
      if (conn.isSpectator) return true;
      const v = validatePlayableDevCard(room, conn.sessionId, msg.cardId, 'monopoly');
      if (!v.ok) {
        sendJson(conn.ws, { type: 'game:toast', message: v.error, tone: 'warn' });
        return true;
      }
      if (!CATAN_RESOURCES.includes(msg.resource)) return true;
      let totalTaken = 0;
      for (const other of room.state.players) {
        if (other.id === v.active.id) continue;
        const amt = other.resources[msg.resource];
        if (amt > 0) {
          other.resources[msg.resource] = 0;
          v.active.resources[msg.resource] += amt;
          totalTaken += amt;
        }
      }
      v.card.played = true;
      room.state.devCardPlayedThisTurn = true;
      pushLog(room, {
        type: 'dev',
        playerName: v.active.name,
        playerColor: v.active.color,
        message: `${v.active.name} zagrywa „Monopol” na ${CATAN_RESOURCE_META[msg.resource].label.toLowerCase()} i zgarnia ${totalTaken} szt.!`,
      });
      sendToast(room, `Monopol! ${v.active.name} zabiera ${totalTaken}× ${CATAN_RESOURCE_META[msg.resource].genitive}.`, 'warn');
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:discard': {
      if (conn.isSpectator) return true;
      const res = executeDiscard(room, conn.sessionId, msg.resources ?? {});
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd odrzucania.', tone: 'warn' });
      return true;
    }
    case 'catan:moveRobber': {
      if (conn.isSpectator) return true;
      const res = executeMoveRobber(room, conn.sessionId, msg.hexId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd ruchu złodzieja.', tone: 'warn' });
      return true;
    }
    case 'catan:steal': {
      if (conn.isSpectator) return true;
      const active = getActivePlayer(room);
      if (!active || active.id !== conn.sessionId) return true;
      const res = executeSteal(room, active, msg.targetPlayerId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można ukraść.', tone: 'warn' });
      return true;
    }
    case 'catan:bankTrade': {
      if (conn.isSpectator) return true;
      const res = executeBankTrade(room, conn.sessionId, msg.give, msg.receive);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Wymiana odrzucona.', tone: 'warn' });
      return true;
    }
    case 'catan:proposeTrade': {
      if (conn.isSpectator) return true;
      const res = executeProposeTrade(room, conn.sessionId, msg.toId, msg.give ?? {}, msg.receive ?? {});
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Oferta odrzucona.', tone: 'warn' });
      return true;
    }
    case 'catan:respondTrade': {
      if (conn.isSpectator) return true;
      executeRespondTrade(room, conn.sessionId, msg.offerId, Boolean(msg.accept));
      return true;
    }
    case 'catan:cancelTrade': {
      room.state.pendingTradeOffers = room.state.pendingTradeOffers.filter(
        (o) => !(o.id === msg.offerId && o.fromId === conn.sessionId),
      );
      broadcastCatanRoom(room);
      return true;
    }
    case 'catan:endTurn': {
      if (conn.isSpectator) return true;
      const active = getActivePlayer(room);
      if (!active || active.id !== conn.sessionId || room.state.phase !== 'action') return true;
      resetTurnAndAdvance(room);
      return true;
    }
    case 'chat:send': {
      const senderName = player?.name ?? spectator?.name;
      if (!senderName) return true;
      const text = String(msg.text || '').trim().slice(0, 180);
      if (!text) return true;
      pushLog(room, {
        type: 'chat',
        playerName: player ? senderName : `${senderName} (obserwator)`,
        playerColor: player?.color ?? '#a9b5a9',
        message: text,
      });
      broadcastCatanRoom(room);
      return true;
    }
    case 'chat:react': {
      const senderName = player?.name ?? spectator?.name;
      if (!senderName) return true;
      const rx = CATAN_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx) return true;
      for (const c of catanClients) {
        if (c.roomCode === room.state.code) {
          sendJson(c.ws, {
            type: 'catan:reaction',
            reaction: {
              id: makeId('crx'),
              reactionId: rx.id,
              emoji: rx.emoji,
              label: rx.label,
              senderName,
              senderColor: player?.color ?? '#a9b5a9',
              timestamp: Date.now(),
            },
          });
        }
      }
      return true;
    }
    default:
      return true;
  }
}

export function tickCatanRooms(now: number) {
  for (const [code, room] of catanRooms.entries()) {
    const hasHuman =
      room.state.players.some((p) => !p.isBot && p.connected) ||
      room.state.spectators.some((s) => s.connected);
    if (!hasHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
      clearTimers(room);
      catanRooms.delete(code);
      continue;
    }

    if (room.state.status !== 'playing' || room.state.paused) continue;
    if (room.state.turnDeadline && now >= room.state.turnDeadline) {
      const active = getActivePlayer(room);
      if (active && !active.isBot) {
        if (room.state.phase === 'roll') {
          executeRoll(room, active.id);
        } else if (room.state.phase === 'robber_move') {
          executeMoveRobber(room, active.id, chooseBestRobberHex(room, active));
        } else if (room.state.phase === 'action') {
          resetTurnAndAdvance(room);
        }
      }
    }
  }
}
