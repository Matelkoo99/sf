import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  CITADELS_CHARACTERS,
  CITADELS_PLAYER_COLORS,
  CITADELS_QUICK_REACTIONS,
  CitadelsClientMessage,
  CitadelsDistrictCard,
  CitadelsLogEntry,
  CitadelsPlayerState,
  CitadelsRoomState,
  CitadelsRoomSummary,
  CitadelsServerMessage,
  CitadelsSettings,
  DEFAULT_CITADELS_SETTINGS,
  buildCitadelsDeck,
  computeCitadelsScore,
} from './shared/citadelsTypes.ts';

const BOT_NAMES = [
  'Kardynał (Bot)',
  'Hrabina (Bot)',
  'Mistrz (Bot)',
  'Baron (Bot)',
  'Błazen (Bot)',
  'Kupczyk (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface CitadelsClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalCitadelsRoom {
  state: CitadelsRoomState;
  deck: CitadelsDistrictCard[];
  discard: CitadelsDistrictCard[];
  faceDownDiscardRank: number | null;
  draftRemaining: number[];
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
}

export const citadelsRooms = new Map<string, InternalCitadelsRoom>();
const citadelsClients = new Set<CitadelsClientConn>();

function makeId(prefix = 'cit'): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomInt(100000).toString(36)}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(isTaken: (code: string) => boolean): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = 'C';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!citadelsRooms.has(code) && !isTaken(code)) return code;
  }
  return `C${crypto.randomInt(1000, 9999)}`;
}

export function sanitizeCitadelsSettings(
  partial?: Partial<CitadelsSettings>,
  fallback = DEFAULT_CITADELS_SETTINGS,
): CitadelsSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 5, 2, 7);
  const targetDistricts = Number(partial?.targetDistricts ?? fallback.targetDistricts) === 7 ? 7 : 8;
  const allowedTimes = [0, 60, 90, 120];
  const rawTime = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTimes.includes(rawTime) ? rawTime : fallback.turnTimeSeconds;
  return {
    maxPlayers,
    targetDistricts,
    turnTimeSeconds,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

function pushLog(room: InternalCitadelsRoom, entry: Omit<CitadelsLogEntry, 'id' | 'timestamp'>) {
  room.state.log.push({ ...entry, id: makeId('log'), timestamp: Date.now() });
  if (room.state.log.length > 120) room.state.log = room.state.log.slice(-120);
}

function sendJson(ws: WebSocket, payload: CitadelsServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function sendToast(
  room: InternalCitadelsRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad',
  onlyToId?: string,
) {
  for (const conn of citadelsClients) {
    if (conn.roomCode === room.state.code && (!onlyToId || conn.sessionId === onlyToId)) {
      sendJson(conn.ws, { type: 'game:toast', message, tone });
    }
  }
}

function buildViewForClient(room: InternalCitadelsRoom, viewerId: string): CitadelsRoomState {
  const isFinished = room.state.status === 'finished';
  const currentDrafter =
    room.state.phase === 'draft' ? room.state.players[room.state.draftTurnIndex] : null;
  const canSeeDraftPool = currentDrafter?.id === viewerId;
  const canSeeDrawn = room.state.activePlayerId === viewerId && room.state.phase === 'turn_draw_pick';

  return {
    ...room.state,
    deckCount: room.deck.length,
    draftPool: canSeeDraftPool ? [...room.draftRemaining] : [],
    draftPoolCount: room.draftRemaining.length,
    drawnChoices: canSeeDrawn ? [...room.state.drawnChoices] : [],
    players: room.state.players.map((p) => {
      const isSelf = p.id === viewerId;
      const revealRole = isFinished || isSelf || p.roleRevealed;
      return {
        ...p,
        hand: isSelf || isFinished ? p.hand : [],
        handCount: p.hand.length,
        selectedRoleRank: revealRole ? p.selectedRoleRank : null,
      };
    }),
  };
}

function broadcastRoom(room: InternalCitadelsRoom) {
  room.state.serverTime = Date.now();
  room.lastActivityAt = Date.now();
  for (const conn of citadelsClients) {
    if (conn.roomCode === room.state.code && conn.sessionId) {
      sendJson(conn.ws, {
        type: 'cit:state',
        state: buildViewForClient(room, conn.sessionId),
        youId: conn.sessionId,
        isSpectator: conn.isSpectator,
      });
    }
  }
}

function clearTimers(room: InternalCitadelsRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function startTimer(room: InternalCitadelsRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function drawFromDeck(room: InternalCitadelsRoom, count: number): CitadelsDistrictCard[] {
  const out: CitadelsDistrictCard[] = [];
  for (let i = 0; i < count; i++) {
    if (room.deck.length === 0 && room.discard.length > 0) {
      room.deck = shuffle(room.discard);
      room.discard = [];
    }
    const card = room.deck.shift();
    if (card) out.push(card);
  }
  return out;
}

function getCharDef(rank: number | null) {
  if (!rank) return null;
  return CITADELS_CHARACTERS.find((c) => c.rank === rank) ?? null;
}

function hasDistrict(player: CitadelsPlayerState, uniqueKey: string): boolean {
  return player.city.some((c) => c.uniqueKey === uniqueKey);
}

function updateLiveScores(room: InternalCitadelsRoom) {
  for (const p of room.state.players) {
    const bd = computeCitadelsScore(p, room.state.firstCompleterId, room.state.settings.targetDistricts);
    p.score = bd.total;
    p.scoreBreakdown = bd;
  }
}

export function createCitadelsRoom(
  settings: CitadelsSettings,
  isTaken: (code: string) => boolean,
): InternalCitadelsRoom {
  const code = generateRoomCode(isTaken);
  const room: InternalCitadelsRoom = {
    state: {
      code,
      status: 'lobby',
      settings: sanitizeCitadelsSettings(settings),
      players: [],
      spectators: [],
      roundNumber: 1,
      phase: 'draft',
      crownIndex: 0,
      draftPool: [],
      draftPoolCount: 0,
      faceUpDiscards: [],
      hasFaceDownDiscard: false,
      draftTurnIndex: 0,
      activeRank: 1,
      activePlayerId: null,
      killedRank: null,
      robbedRank: null,
      drawnChoices: [],
      buildsRemaining: 1,
      incomeTaken: false,
      abilityUsed: false,
      incomeBonusCollected: false,
      labUsed: false,
      smithyUsed: false,
      deckCount: 65,
      firstCompleterId: null,
      finalRound: false,
      turnDeadline: null,
      paused: false,
      pausedAt: null,
      winnerId: null,
      winReason: null,
      log: [
        {
          id: makeId('log'),
          type: 'info',
          message: `Stół „Cytadela” utworzony (${code}). Zaproś intrygantów lub dodaj boty!`,
          timestamp: Date.now(),
        },
      ],
      serverTime: Date.now(),
    },
    deck: [],
    discard: [],
    faceDownDiscardRank: null,
    draftRemaining: [],
    lastActivityAt: Date.now(),
    botTimer: null,
  };
  citadelsRooms.set(code, room);
  return room;
}

export function getPublicCitadelsRooms(): CitadelsRoomSummary[] {
  const list: CitadelsRoomSummary[] = [];
  for (const room of citadelsRooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    list.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.filter((s) => s.connected).length,
      maxPlayers: room.state.settings.maxPlayers,
      targetDistricts: room.state.settings.targetDistricts,
      status: room.state.status,
    });
  }
  return list;
}

export function attachCitadelsClient(conn: CitadelsClientConn) {
  citadelsClients.add(conn);
}

export function detachCitadelsClient(conn: CitadelsClientConn) {
  citadelsClients.delete(conn);
  if (conn.roomCode && conn.sessionId) {
    const room = citadelsRooms.get(conn.roomCode);
    if (room) {
      const p = room.state.players.find((pl) => pl.id === conn.sessionId);
      const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
      if (p) p.connected = false;
      if (s) s.connected = false;
      broadcastRoom(room);
    }
  }
}

function addBot(room: InternalCitadelsRoom): boolean {
  if (room.state.status !== 'lobby') return false;
  if (room.state.players.length >= room.state.settings.maxPlayers) return false;
  const used = new Set(room.state.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !used.has(n)) ?? `Dwórzanin ${room.state.players.length + 1} (Bot)`;
  const usedColors = new Set(room.state.players.map((p) => p.color));
  const color =
    CITADELS_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
    CITADELS_PLAYER_COLORS[room.state.players.length % CITADELS_PLAYER_COLORS.length];
  room.state.players.push({
    id: `cbot-${crypto.randomBytes(4).toString('hex')}`,
    name,
    color,
    isBot: true,
    isHost: false,
    connected: true,
    gold: 2,
    hand: [],
    handCount: 0,
    city: [],
    hasCrown: false,
    selectedRoleRank: null,
    roleRevealed: false,
    isKilled: false,
    score: 0,
  });
  pushLog(room, { type: 'info', playerName: name, playerColor: color, message: `Dodano bota: ${name}.` });
  return true;
}

function beginRound(room: InternalCitadelsRoom) {
  const n = room.state.players.length;
  for (const p of room.state.players) {
    p.selectedRoleRank = null;
    p.roleRevealed = false;
    p.isKilled = false;
    p.hasCrown = room.state.players[room.state.crownIndex]?.id === p.id;
  }

  let pool = shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
  // 1 face-down discard
  room.faceDownDiscardRank = pool.shift() ?? null;
  room.state.hasFaceDownDiscard = room.faceDownDiscardRank !== null;

  // Face-up discards (official: 4p->2, 5p->1, 6-7p->0, 2-3p->2) — King (4) can never be face-up!
  const faceUpCount = n === 5 ? 1 : n >= 6 ? 0 : 2;
  const faceUp: number[] = [];
  for (let i = 0; i < faceUpCount; i++) {
    const idx = pool.findIndex((r) => r !== 4);
    if (idx >= 0) {
      faceUp.push(pool.splice(idx, 1)[0]);
    }
  }
  room.state.faceUpDiscards = faceUp.sort((a, b) => a - b);
  room.draftRemaining = pool.sort((a, b) => a - b);
  room.state.draftTurnIndex = room.state.crownIndex;
  room.state.phase = 'draft';
  room.state.activeRank = 0;
  room.state.activePlayerId = null;
  room.state.killedRank = null;
  room.state.robbedRank = null;
  room.state.drawnChoices = [];

  pushLog(room, {
    type: 'draft',
    message: `Runda ${room.state.roundNumber} — tajny wybór postaci! Zaczyna ${room.state.players[room.state.crownIndex]?.name ?? 'gracz'} (Korona).`,
  });
  startTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function startGame(room: InternalCitadelsRoom) {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy!' };
  }
  clearTimers(room);
  room.deck = shuffle(buildCitadelsDeck());
  room.discard = [];
  room.state.status = 'playing';
  room.state.roundNumber = 1;
  room.state.crownIndex = crypto.randomInt(room.state.players.length);
  room.state.firstCompleterId = null;
  room.state.finalRound = false;
  room.state.winnerId = null;
  room.state.winReason = null;
  room.state.paused = false;

  for (const p of room.state.players) {
    p.gold = 2;
    p.hand = drawFromDeck(room, 4);
    p.handCount = p.hand.length;
    p.city = [];
    p.selectedRoleRank = null;
    p.roleRevealed = false;
    p.isKilled = false;
    p.score = 0;
    p.scoreBreakdown = undefined;
  }

  pushLog(room, {
    type: 'info',
    message: `Rozpoczęto partię Cytadeli (${room.state.players.length} graczy, cel: ${room.state.settings.targetDistricts} dzielnic)!`,
  });
  beginRound(room);
  return { ok: true };
}

function finishGame(room: InternalCitadelsRoom) {
  clearTimers(room);
  updateLiveScores(room);
  const ranked = [...room.state.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.gold !== a.gold) return b.gold - a.gold;
    return (b.selectedRoleRank ?? 0) - (a.selectedRoleRank ?? 0);
  });
  const winner = ranked[0];
  room.state.status = 'finished';
  room.state.phase = 'finished';
  room.state.winnerId = winner?.id ?? null;
  room.state.winReason = winner
    ? `${winner.name} zwyciężył(a) z wynikiem ${winner.score} pkt (${winner.city.length} dzielnic)!`
    : 'Koniec gry.';
  room.state.turnDeadline = null;
  pushLog(room, { type: 'win', message: room.state.winReason });
  broadcastRoom(room);
}

function advanceRankCall(room: InternalCitadelsRoom, fromRank: number) {
  for (let rank = fromRank; rank <= 8; rank++) {
    const holder = room.state.players.find((p) => p.selectedRoleRank === rank);
    if (!holder) continue;

    // King ALWAYS gets the crown, even if killed!
    if (rank === 4) {
      room.state.crownIndex = room.state.players.findIndex((p) => p.id === holder.id);
      room.state.players.forEach((p) => {
        p.hasCrown = p.id === holder.id;
      });
    }

    if (room.state.killedRank === rank) {
      holder.isKilled = true;
      holder.roleRevealed = true;
      const charDef = getCharDef(rank);
      pushLog(room, {
        type: 'kill',
        message: `Wywołano postać ${rank}. ${charDef?.name ?? ''} — zamordowana przez Zabójcę! Tura przepadła.`,
      });
      continue;
    }

    holder.roleRevealed = true;
    const charDef = getCharDef(rank)!;

    // Thief steals gold immediately when robbed character reveals!
    if (room.state.robbedRank === rank) {
      const thief = room.state.players.find((p) => p.selectedRoleRank === 2);
      if (thief && holder.gold > 0) {
        const stolen = holder.gold;
        holder.gold = 0;
        thief.gold += stolen;
        pushLog(room, {
          type: 'steal',
          message: `Złodziej okrada ${charDef.name} (${holder.name}) i zabiera ${stolen} złota!`,
        });
      }
    }

    // Automatic character passive perks
    if (rank === 6) {
      holder.gold += 1;
      pushLog(room, { type: 'info', message: `${holder.name} (Kupiec) dostaje +1 bonusowe złoto.` });
    }
    if (rank === 7) {
      const bonusCards = drawFromDeck(room, 2);
      holder.hand.push(...bonusCards);
      holder.handCount = holder.hand.length;
      pushLog(room, { type: 'info', message: `${holder.name} (Architekt) dobiera +2 dodatkowe karty.` });
    }

    room.state.activeRank = rank;
    room.state.activePlayerId = holder.id;
    room.state.phase = 'turn_income';
    room.state.buildsRemaining = rank === 7 ? 3 : 1;
    room.state.incomeTaken = false;
    room.state.abilityUsed = false;
    room.state.incomeBonusCollected = false;
    room.state.labUsed = false;
    room.state.smithyUsed = false;
    room.state.drawnChoices = [];

    pushLog(room, {
      type: 'info',
      playerName: holder.name,
      playerColor: holder.color,
      message: `Tura: ${rank}. ${charDef.name} (${holder.name}).`,
    });
    startTimer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  // Round completed!
  if (room.state.finalRound) {
    finishGame(room);
    return;
  }
  room.state.roundNumber += 1;
  beginRound(room);
}

function handlePickRole(room: InternalCitadelsRoom, playerId: string, rank: number) {
  if (room.state.phase !== 'draft') return { ok: false, error: 'To nie jest faza wyboru postaci.' };
  const drafter = room.state.players[room.state.draftTurnIndex];
  if (!drafter || drafter.id !== playerId) return { ok: false, error: 'Nie Twoja kolej na wybór.' };
  if (!room.draftRemaining.includes(rank)) return { ok: false, error: 'Ta postać jest niedostępna.' };

  drafter.selectedRoleRank = rank;
  room.draftRemaining = room.draftRemaining.filter((r) => r !== rank);

  const pickedCount = room.state.players.filter((p) => p.selectedRoleRank !== null).length;
  if (pickedCount >= room.state.players.length) {
    advanceRankCall(room, 1);
    return { ok: true };
  }

  room.state.draftTurnIndex = (room.state.draftTurnIndex + 1) % room.state.players.length;
  // Special official 7-player rule: last player also gets the face-down discarded card back into pool!
  if (
    room.state.players.length === 7 &&
    pickedCount === 6 &&
    room.faceDownDiscardRank !== null
  ) {
    room.draftRemaining.push(room.faceDownDiscardRank);
    room.draftRemaining.sort((a, b) => a - b);
    room.faceDownDiscardRank = null;
    room.state.hasFaceDownDiscard = false;
  }

  startTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return { ok: true };
}

function getActivePlayer(room: InternalCitadelsRoom): CitadelsPlayerState | null {
  return room.state.players.find((p) => p.id === room.state.activePlayerId) ?? null;
}

function handleTakeGold(room: InternalCitadelsRoom, playerId: string) {
  if (room.state.phase !== 'turn_income') return { ok: false, error: 'Dochód już pobrany.' };
  const p = getActivePlayer(room);
  if (!p || p.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  p.gold += 2;
  room.state.incomeTaken = true;
  room.state.phase = 'turn_action';
  pushLog(room, { type: 'info', playerName: p.name, playerColor: p.color, message: `${p.name} bierze 2 sztuki złota.` });
  broadcastRoom(room);
  return { ok: true };
}

function handleTakeCards(room: InternalCitadelsRoom, playerId: string) {
  if (room.state.phase !== 'turn_income') return { ok: false, error: 'Dochód już pobrany.' };
  const p = getActivePlayer(room);
  if (!p || p.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  const drawCount = hasDistrict(p, 'observatory') ? 3 : 2;
  const drawn = drawFromDeck(room, drawCount);
  if (drawn.length === 0) return { ok: false, error: 'Talia jest pusta — weź złoto.' };
  if (hasDistrict(p, 'library')) {
    p.hand.push(...drawn);
    p.handCount = p.hand.length;
    room.state.incomeTaken = true;
    room.state.phase = 'turn_action';
    pushLog(room, { type: 'info', message: `${p.name} (Biblioteka) zatrzymuje wszystkie ${drawn.length} dobrane karty.` });
    broadcastRoom(room);
    return { ok: true };
  }
  room.state.drawnChoices = drawn;
  room.state.phase = 'turn_draw_pick';
  broadcastRoom(room);
  return { ok: true };
}

function handlePickDrawnCard(room: InternalCitadelsRoom, playerId: string, cardId: string) {
  if (room.state.phase !== 'turn_draw_pick') return { ok: false, error: 'Nie wybierasz teraz karty.' };
  const p = getActivePlayer(room);
  if (!p || p.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  const idx = room.state.drawnChoices.findIndex((c) => c.id === cardId);
  if (idx < 0) return { ok: false, error: 'Nie ma takiej karty.' };
  const picked = room.state.drawnChoices[idx];
  const rest = room.state.drawnChoices.filter((_, i) => i !== idx);
  p.hand.push(picked);
  p.handCount = p.hand.length;
  room.discard.push(...rest);
  room.state.drawnChoices = [];
  room.state.incomeTaken = true;
  room.state.phase = 'turn_action';
  pushLog(room, { type: 'info', message: `${p.name} dobiera 1 kartę dzielnicy.` });
  broadcastRoom(room);
  return { ok: true };
}

function handleBuild(room: InternalCitadelsRoom, playerId: string, cardId: string) {
  if (room.state.phase !== 'turn_action') return { ok: false, error: 'Najpierw pobierz dochód.' };
  const p = getActivePlayer(room);
  if (!p || p.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  if (room.state.buildsRemaining <= 0) return { ok: false, error: 'Wykorzystałeś już limit budowy w tej turze.' };
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return { ok: false, error: 'Nie masz tej karty na ręce.' };
  const card = p.hand[idx];
  if (p.city.some((c) => c.name === card.name)) {
    return { ok: false, error: 'Nie możesz zbudować drugiej dzielnicy o tej samej nazwie!' };
  }
  if (p.gold < card.cost) return { ok: false, error: `Za mało złota (koszt: ${card.cost}).` };

  p.gold -= card.cost;
  p.hand.splice(idx, 1);
  p.handCount = p.hand.length;
  p.city.push(card);
  room.state.buildsRemaining -= 1;

  if (p.city.length >= room.state.settings.targetDistricts && !room.state.firstCompleterId) {
    room.state.firstCompleterId = p.id;
    room.state.finalRound = true;
    pushLog(room, {
      type: 'win',
      message: `${p.name} ukończył(a) Cytadelę (${p.city.length} dzielnic)! Ostatnia runda gry!`,
    });
  }

  updateLiveScores(room);
  pushLog(room, {
    type: 'build',
    playerName: p.name,
    playerColor: p.color,
    message: `${p.name} buduje „${card.name}” (koszt ${card.cost}).`,
  });
  broadcastRoom(room);
  return { ok: true };
}

function handleCollectIncomeBonus(room: InternalCitadelsRoom, playerId: string) {
  if (room.state.phase !== 'turn_action' && room.state.phase !== 'turn_income') {
    return { ok: false, error: 'Nie możesz teraz pobrać podatków.' };
  }
  const p = getActivePlayer(room);
  if (!p || p.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  if (room.state.incomeBonusCollected) return { ok: false, error: 'Już pobrałeś złoto za kolor dzielnic.' };
  const charDef = getCharDef(room.state.activeRank);
  if (!charDef || !charDef.color) return { ok: false, error: 'Ta postać nie pobiera podatków za kolor.' };

  const matchCount = p.city.filter(
    (c) => c.color === charDef.color || c.uniqueKey === 'school_of_magic',
  ).length;
  room.state.incomeBonusCollected = true;
  if (matchCount > 0) {
    p.gold += matchCount;
    pushLog(room, {
      type: 'info',
      message: `${p.name} (${charDef.name}) pobiera +${matchCount} złota za swoje dzielnice.`,
    });
  }
  broadcastRoom(room);
  return { ok: true };
}

function executeEndTurn(room: InternalCitadelsRoom) {
  room.state.drawnChoices = [];
  advanceRankCall(room, room.state.activeRank + 1);
}

function scheduleBotIfNeeded(room: InternalCitadelsRoom) {
  clearTimers(room);
  if (room.state.paused || room.state.status !== 'playing') return;
  if (room.state.phase === 'draft') {
    const drafter = room.state.players[room.state.draftTurnIndex];
    if (!drafter?.isBot) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      const pool = [...room.draftRemaining];
      if (pool.length === 0) return;
      // Smart priority: Architect when rich, Merchant/King/Bishop for colors, Assassin/Thief occasionally
      let pick = pool[crypto.randomInt(pool.length)];
      if (pool.includes(6) && drafter.gold < 4) pick = 6;
      else if (pool.includes(7) && drafter.gold >= 5) pick = 7;
      else if (pool.includes(4) && !drafter.hasCrown) pick = 4;
      handlePickRole(room, drafter.id, pick);
    }, 650);
    return;
  }

  const active = getActivePlayer(room);
  if (!active?.isBot) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (room.state.status !== 'playing' || room.state.paused) return;

    if (room.state.phase === 'turn_income') {
      if (active.hand.length <= 1 || active.gold >= 5) {
        handleTakeCards(room, active.id);
      } else {
        handleTakeGold(room, active.id);
      }
      scheduleBotIfNeeded(room);
      return;
    }

    if (room.state.phase === 'turn_draw_pick') {
      const sorted = [...room.state.drawnChoices].sort((a, b) => b.points - a.points);
      if (sorted[0]) handlePickDrawnCard(room, active.id, sorted[0].id);
      scheduleBotIfNeeded(room);
      return;
    }

    if (room.state.phase === 'turn_action') {
      if (!room.state.incomeBonusCollected && [4, 5, 6, 8].includes(room.state.activeRank)) {
        handleCollectIncomeBonus(room, active.id);
      }
      if (!room.state.abilityUsed) {
        if (room.state.activeRank === 1) {
          const candidates = [2, 3, 4, 5, 6, 7, 8].filter(
            (r) => !room.state.faceUpDiscards.includes(r),
          );
          if (candidates.length) {
            room.state.killedRank = candidates[crypto.randomInt(candidates.length)];
            room.state.abilityUsed = true;
            pushLog(room, {
              type: 'kill',
              message: `Zabójca wyznaczył cel na tę rundę...`,
            });
          }
        } else if (room.state.activeRank === 2) {
          const candidates = [3, 4, 5, 6, 7, 8].filter(
            (r) => !room.state.faceUpDiscards.includes(r) && r !== room.state.killedRank,
          );
          if (candidates.length) {
            room.state.robbedRank = candidates[crypto.randomInt(candidates.length)];
            room.state.abilityUsed = true;
            pushLog(room, { type: 'steal', message: `Złodziej przygotował zasadzkę...` });
          }
        }
      }
      // Try to build affordable district(s)
      while (room.state.buildsRemaining > 0) {
        const buildable = active.hand
          .filter((c) => c.cost <= active.gold && !active.city.some((b) => b.name === c.name))
          .sort((a, b) => b.points - a.points);
        if (buildable.length === 0) break;
        handleBuild(room, active.id, buildable[0].id);
      }
      executeEndTurn(room);
    }
  }, 800);
}

export function handleCitadelsMessage(conn: CitadelsClientConn, msg: CitadelsClientMessage) {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = citadelsRooms.get(code);
    if (!room) {
      sendJson(conn.ws, { type: 'room:error', message: `Pokój „${code}” nie istnieje.` });
      return;
    }
    const sessionId = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
    const name = String(msg.playerName || 'Dwórzanin').trim().slice(0, 22) || 'Dwórzanin';
    const existing = room.state.players.find((p) => p.id === sessionId);
    let isSpec = false;
    if (existing) {
      existing.connected = true;
      existing.name = name;
    } else if (room.state.status !== 'lobby' || room.state.players.length >= room.state.settings.maxPlayers) {
      isSpec = true;
      const spec = room.state.spectators.find((s) => s.id === sessionId);
      if (spec) spec.connected = true;
      else room.state.spectators.push({ id: sessionId, name, connected: true });
    } else {
      const usedColors = new Set(room.state.players.map((p) => p.color));
      const color =
        CITADELS_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        CITADELS_PLAYER_COLORS[room.state.players.length % CITADELS_PLAYER_COLORS.length];
      const isHost = room.state.players.every((p) => p.isBot);
      room.state.players.push({
        id: sessionId,
        name,
        color,
        isBot: false,
        isHost,
        connected: true,
        gold: 2,
        hand: [],
        handCount: 0,
        city: [],
        hasCrown: false,
        selectedRoleRank: null,
        roleRevealed: false,
        isKilled: false,
        score: 0,
      });
      pushLog(room, { type: 'info', playerName: name, playerColor: color, message: `${name} dołączył(a) do stołu.` });
    }
    conn.sessionId = sessionId;
    conn.roomCode = code;
    conn.isSpectator = isSpec;
    broadcastRoom(room);
    return;
  }

  if (!conn.roomCode || !conn.sessionId) return;
  const room = citadelsRooms.get(conn.roomCode);
  if (!room) return;
  const player = room.state.players.find((p) => p.id === conn.sessionId);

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
      } else {
        room.state.spectators = room.state.spectators.filter((s) => s.id !== conn.sessionId);
      }
      conn.roomCode = null;
      conn.isSpectator = false;
      broadcastRoom(room);
      break;
    }
    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.settings = sanitizeCitadelsSettings(msg.settings, room.state.settings);
      broadcastRoom(room);
      break;
    }
    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      if (addBot(room)) broadcastRoom(room);
      break;
    }
    case 'room:removeBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastRoom(room);
      break;
    }
    case 'room:kickPlayer': {
      if (!player?.isHost || room.state.status !== 'lobby' || msg.playerId === conn.sessionId) return;
      room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
      for (const c of citadelsClients) {
        if (c.roomCode === room.state.code && c.sessionId === msg.playerId) {
          c.roomCode = null;
          sendJson(c.ws, { type: 'room:kicked' });
        }
      }
      broadcastRoom(room);
      break;
    }
    case 'room:transferHost': {
      if (!player?.isHost) return;
      const target = room.state.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return;
      room.state.players.forEach((p) => (p.isHost = p.id === target.id));
      broadcastRoom(room);
      break;
    }
    case 'game:start':
    case 'game:restart': {
      if (!player?.isHost) return;
      const res = startGame(room);
      if (!res.ok) sendToast(room, res.error ?? 'Nie można rozpocząć.', 'warn', conn.sessionId);
      break;
    }
    case 'game:togglePause': {
      if (!player?.isHost || room.state.status !== 'playing') return;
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
        scheduleBotIfNeeded(room);
      }
      broadcastRoom(room);
      break;
    }
    case 'cit:pickRole': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handlePickRole(room, conn.sessionId, msg.rank);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd wyboru.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:takeGold': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handleTakeGold(room, conn.sessionId);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:takeCards': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handleTakeCards(room, conn.sessionId);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:pickDrawnCard': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handlePickDrawnCard(room, conn.sessionId, msg.cardId);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:build': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handleBuild(room, conn.sessionId, msg.cardId);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd budowy.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:collectIncomeBonus': {
      if (conn.isSpectator || room.state.paused) return;
      const res = handleCollectIncomeBonus(room, conn.sessionId);
      if (!res.ok) sendToast(room, res.error ?? 'Błąd.', 'warn', conn.sessionId);
      break;
    }
    case 'cit:abilityKill': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.activeRank !== 1 || room.state.abilityUsed) return;
      if (msg.targetRank < 2 || msg.targetRank > 8) return;
      room.state.killedRank = msg.targetRank;
      room.state.abilityUsed = true;
      pushLog(room, { type: 'kill', message: `Zabójca wyznaczył cel: ${getCharDef(msg.targetRank)?.name ?? msg.targetRank}.` });
      broadcastRoom(room);
      break;
    }
    case 'cit:abilitySteal': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.activeRank !== 2 || room.state.abilityUsed) return;
      if (msg.targetRank < 3 || msg.targetRank > 8 || msg.targetRank === room.state.killedRank) return;
      room.state.robbedRank = msg.targetRank;
      room.state.abilityUsed = true;
      pushLog(room, { type: 'steal', message: `Złodziej okradnie postać: ${getCharDef(msg.targetRank)?.name ?? msg.targetRank}.` });
      broadcastRoom(room);
      break;
    }
    case 'cit:abilityMagicianSwap': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.activeRank !== 3 || room.state.abilityUsed || !player) return;
      const target = room.state.players.find((p) => p.id === msg.targetPlayerId && p.id !== player.id);
      if (!target) return;
      const tmp = player.hand;
      player.hand = target.hand;
      target.hand = tmp;
      player.handCount = player.hand.length;
      target.handCount = target.hand.length;
      room.state.abilityUsed = true;
      pushLog(room, { type: 'info', message: `${player.name} (Magik) wymienił(a) całą rękę kart z ${target.name}!` });
      broadcastRoom(room);
      break;
    }
    case 'cit:abilityMagicianDiscard': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.activeRank !== 3 || room.state.abilityUsed || !player) return;
      const ids = Array.isArray(msg.cardIds) ? msg.cardIds : [];
      const toRemove = player.hand.filter((c) => ids.includes(c.id));
      if (toRemove.length === 0) return;
      player.hand = player.hand.filter((c) => !ids.includes(c.id));
      room.discard.push(...toRemove);
      player.hand.push(...drawFromDeck(room, toRemove.length));
      player.handCount = player.hand.length;
      room.state.abilityUsed = true;
      pushLog(room, { type: 'info', message: `${player.name} (Magik) wymienił(a) ${toRemove.length} kart z talią.` });
      broadcastRoom(room);
      break;
    }
    case 'cit:abilityDestroy': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.activeRank !== 8 || room.state.abilityUsed || !player) return;
      const target = room.state.players.find((p) => p.id === msg.targetPlayerId);
      if (!target) return;
      if (target.selectedRoleRank === 5 && !target.isKilled) {
        sendToast(room, 'Nie można niszczyć dzielnic Biskupa!', 'warn', conn.sessionId);
        return;
      }
      if (target.city.length >= room.state.settings.targetDistricts) {
        sendToast(room, 'Nie można niszczyć dzielnic ukończonego miasta!', 'warn', conn.sessionId);
        return;
      }
      const dIdx = target.city.findIndex((c) => c.id === msg.cardId);
      if (dIdx < 0) return;
      const d = target.city[dIdx];
      if (d.uniqueKey === 'keep') {
        sendToast(room, 'Twierdza jest niezniszczalna!', 'warn', conn.sessionId);
        return;
      }
      const destroyCost = Math.max(0, d.cost - 1);
      if (player.gold < destroyCost) {
        sendToast(room, `Za mało złota (koszt zburzenia: ${destroyCost}).`, 'warn', conn.sessionId);
        return;
      }
      player.gold -= destroyCost;
      target.city.splice(dIdx, 1);
      room.discard.push(d);
      room.state.abilityUsed = true;
      updateLiveScores(room);
      pushLog(room, {
        type: 'destroy',
        message: `${player.name} (Kondotier) zburzył(a) „${d.name}” w mieście ${target.name} za ${destroyCost} złota!`,
      });
      broadcastRoom(room);
      break;
    }
    case 'cit:useLaboratory': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId || !player) return;
      if (!hasDistrict(player, 'laboratory') || room.state.labUsed) return;
      const idx = player.hand.findIndex((c) => c.id === msg.cardId);
      if (idx < 0) return;
      const [removed] = player.hand.splice(idx, 1);
      room.discard.push(removed);
      player.handCount = player.hand.length;
      player.gold += 2;
      room.state.labUsed = true;
      pushLog(room, { type: 'info', message: `${player.name} używa Laboratorium (+2 złota).` });
      broadcastRoom(room);
      break;
    }
    case 'cit:useSmithy': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId || !player) return;
      if (!hasDistrict(player, 'smithy') || room.state.smithyUsed || player.gold < 2) return;
      player.gold -= 2;
      player.hand.push(...drawFromDeck(room, 3));
      player.handCount = player.hand.length;
      room.state.smithyUsed = true;
      pushLog(room, { type: 'info', message: `${player.name} używa Kuźni (-2 złota, +3 karty).` });
      broadcastRoom(room);
      break;
    }
    case 'cit:endTurn': {
      if (conn.isSpectator || room.state.paused || room.state.activePlayerId !== conn.sessionId) return;
      if (room.state.phase !== 'turn_action') {
        sendToast(room, 'Najpierw pobierz dochód (złoto lub karty).', 'warn', conn.sessionId);
        return;
      }
      executeEndTurn(room);
      break;
    }
    case 'chat:send': {
      const text = String(msg.text || '').trim().slice(0, 180);
      if (!text) return;
      const sender = player ?? room.state.spectators.find((s) => s.id === conn.sessionId);
      if (!sender) return;
      pushLog(room, {
        type: 'chat',
        playerName: sender.name,
        playerColor: player?.color ?? '#c8bfd2',
        message: text,
      });
      broadcastRoom(room);
      break;
    }
    case 'chat:react': {
      const rx = CITADELS_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx) return;
      const sender = player ?? room.state.spectators.find((s) => s.id === conn.sessionId);
      if (!sender) return;
      for (const c of citadelsClients) {
        if (c.roomCode === room.state.code) {
          sendJson(c.ws, {
            type: 'cit:reaction',
            reaction: {
              id: makeId('rx'),
              reactionId: rx.id,
              emoji: rx.emoji,
              label: rx.label,
              senderName: sender.name,
              senderColor: player?.color ?? '#c8bfd2',
              timestamp: Date.now(),
            },
          });
        }
      }
      break;
    }
  }
}

export function tickCitadelsRooms(now: number) {
  for (const [code, room] of citadelsRooms.entries()) {
    const hasHuman =
      room.state.players.some((p) => !p.isBot && p.connected) ||
      room.state.spectators.some((s) => s.connected);
    if (!hasHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
      clearTimers(room);
      citadelsRooms.delete(code);
      continue;
    }
    if (room.state.status !== 'playing' || room.state.paused || !room.state.turnDeadline) continue;
    if (now >= room.state.turnDeadline) {
      if (room.state.phase === 'draft') {
        const d = room.state.players[room.state.draftTurnIndex];
        if (d && !d.isBot && room.draftRemaining.length > 0) {
          handlePickRole(room, d.id, room.draftRemaining[0]);
        }
      } else {
        const a = getActivePlayer(room);
        if (a && !a.isBot) {
          if (room.state.phase === 'turn_income') handleTakeGold(room, a.id);
          else if (room.state.phase === 'turn_draw_pick' && room.state.drawnChoices[0]) {
            handlePickDrawnCard(room, a.id, room.state.drawnChoices[0].id);
          }
          executeEndTurn(room);
        }
      }
    }
  }
}
