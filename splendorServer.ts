import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  DEFAULT_SPLENDOR_SETTINGS,
  SPLENDOR_ALL_NOBLES,
  SPLENDOR_GEM_COLORS,
  SPLENDOR_GEM_META,
  SPLENDOR_PLAYER_COLORS,
  SPLENDOR_QUICK_REACTIONS,
  SPLENDOR_TOKEN_COLORS,
  SplendorCard,
  SplendorClientMessage,
  SplendorGemColor,
  SplendorLogEntry,
  SplendorPlayerState,
  SplendorRoomState,
  SplendorRoomSummary,
  SplendorServerMessage,
  SplendorSettings,
  SplendorTokenBag,
  buildSplendorDeck,
  computeCardPayment,
  createEmptyBonuses,
  createEmptyTokens,
  getInitialBankTokens,
  meetsNobleReq,
  totalTokens,
} from './shared/splendorTypes.ts';

const SPLENDOR_BOT_NAMES = [
  'Lorenzo (Bot)',
  'Beatrice (Bot)',
  'Marco (Bot)',
  'Lucrezia (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface SplendorClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalSplendorRoom {
  state: SplendorRoomState;
  decks: {
    1: SplendorCard[];
    2: SplendorCard[];
    3: SplendorCard[];
  };
  blindReservedIds: Set<string>;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
}

export const splendorRooms = new Map<string, InternalSplendorRoom>();
const splendorClients = new Set<SplendorClientConn>();

function makeId(prefix = 'sp'): string {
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

function sendJson(ws: WebSocket, msg: SplendorServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function generateSplendorRoomCode(otherExists: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'S';
    for (let j = 0; j < 4; j++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!splendorRooms.has(code) && !otherExists(code)) return code;
  }
  return `S${crypto.randomInt(1000, 9999)}`;
}

export function sanitizeSplendorSettings(
  partial?: Partial<SplendorSettings>,
  fallback: SplendorSettings = DEFAULT_SPLENDOR_SETTINGS,
): SplendorSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 4, 2, 4);
  const allowedTargets = [12, 15, 18];
  const rawTarget = Number(partial?.targetPoints ?? fallback.targetPoints);
  const targetPoints = allowedTargets.includes(rawTarget) ? rawTarget : fallback.targetPoints;
  const allowedTurns = [0, 60, 90, 120];
  const rawTurn = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTurns.includes(rawTurn) ? rawTurn : fallback.turnTimeSeconds;
  return {
    maxPlayers,
    targetPoints,
    turnTimeSeconds,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

export function createSplendorRoom(
  settings: SplendorSettings,
  otherExists: (code: string) => boolean,
): InternalSplendorRoom {
  const code = generateSplendorRoomCode(otherExists);
  const state: SplendorRoomState = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    bank: getInitialBankTokens(settings.maxPlayers),
    board: { 1: [], 2: [], 3: [] },
    deckCounts: { 1: 40, 2: 30, 3: 20 },
    nobles: [],
    currentTurnIndex: 0,
    phase: 'action',
    eligibleNobleIds: [],
    finalRoundTriggeredBy: null,
    turnNumber: 0,
    turnDeadline: null,
    paused: false,
    pausedAt: null,
    winnerId: null,
    winReason: null,
    seriesScores: [],
    gamesPlayedInRoom: 0,
    log: [
      {
        id: makeId('log'),
        type: 'info',
        message: 'Stół „Splendor” utworzony. Zaproś kupców lub dodaj boty!',
        timestamp: Date.now(),
      },
    ],
    serverTime: Date.now(),
  };

  const room: InternalSplendorRoom = {
    state,
    decks: { 1: [], 2: [], 3: [] },
    blindReservedIds: new Set(),
    lastActivityAt: Date.now(),
    botTimer: null,
  };
  splendorRooms.set(code, room);
  return room;
}

function clearTimers(room: InternalSplendorRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function pushLog(room: InternalSplendorRoom, entry: Omit<SplendorLogEntry, 'id' | 'timestamp'>) {
  room.state.log.unshift({ ...entry, id: makeId('log'), timestamp: Date.now() });
  if (room.state.log.length > 90) room.state.log.length = 90;
}

function sendToast(
  room: InternalSplendorRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad' = 'info',
  onlySessionId?: string,
) {
  for (const c of splendorClients) {
    if (c.roomCode === room.state.code && (!onlySessionId || c.sessionId === onlySessionId)) {
      sendJson(c.ws, { type: 'game:toast', message, tone });
    }
  }
}

function syncCountsAndPoints(room: InternalSplendorRoom) {
  room.state.deckCounts = {
    1: room.decks[1].length,
    2: room.decks[2].length,
    3: room.decks[3].length,
  };
  for (const p of room.state.players) {
    const bonuses = createEmptyBonuses();
    let pts = 0;
    for (const c of p.purchasedCards) {
      bonuses[c.bonus] += 1;
      pts += c.points;
    }
    for (const n of p.nobles) {
      pts += n.points;
    }
    p.bonuses = bonuses;
    p.points = pts;
    p.reservedCount = p.reservedCards.length;
  }
}

function getMaskedState(room: InternalSplendorRoom, viewerId: string): SplendorRoomState {
  syncCountsAndPoints(room);
  return {
    ...room.state,
    players: room.state.players.map((p) => ({
      ...p,
      // Keep face-up reserved cards visible to everyone; hide blind-reserved card details from opponents
      reservedCards:
        p.id === viewerId
          ? p.reservedCards
          : p.reservedCards.filter((c) => !room.blindReservedIds.has(c.id)),
      reservedCount: p.reservedCards.length,
    })),
    serverTime: Date.now(),
  };
}

function broadcastRoom(room: InternalSplendorRoom) {
  room.lastActivityAt = Date.now();
  syncCountsAndPoints(room);
  for (const c of splendorClients) {
    if (c.roomCode === room.state.code && c.sessionId) {
      sendJson(c.ws, {
        type: 'sp:state',
        state: getMaskedState(room, c.sessionId),
        youId: c.sessionId,
        isSpectator: c.isSpectator,
      });
    }
  }
}

function getActivePlayer(room: InternalSplendorRoom): SplendorPlayerState | null {
  if (room.state.players.length === 0) return null;
  const idx = clamp(room.state.currentTurnIndex, 0, room.state.players.length - 1);
  return room.state.players[idx] ?? null;
}

function startTurnTimer(room: InternalSplendorRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function refillMarketSlot(room: InternalSplendorRoom, level: 1 | 2 | 3) {
  if (room.state.board[level].length < 4 && room.decks[level].length > 0) {
    const next = room.decks[level].shift();
    if (next) room.state.board[level].push(next);
  }
}

function finishGame(room: InternalSplendorRoom) {
  clearTimers(room);
  syncCountsAndPoints(room);

  // Official tie-breaker: highest prestige points, then FEWEST purchased development cards, then most nobles
  const sorted = [...room.state.players].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.purchasedCards.length !== b.purchasedCards.length) {
      return a.purchasedCards.length - b.purchasedCards.length;
    }
    return b.nobles.length - a.nobles.length;
  });
  const winner = sorted[0];
  if (!winner) return;

  room.state.status = 'finished';
  room.state.phase = 'finished';
  room.state.winnerId = winner.id;
  room.state.turnDeadline = null;
  room.state.eligibleNobleIds = [];
  room.state.gamesPlayedInRoom += 1;

  const runnerUp = sorted[1];
  const wonByTie =
    Boolean(runnerUp && runnerUp.points === winner.points);
  room.state.winReason = wonByTie
    ? `Remis ${winner.points} pkt rozstrzygnięty mniejszą liczbą kupionych kart (${winner.purchasedCards.length} vs ${runnerUp?.purchasedCards.length}).`
    : `Najwyższy prestiż przy stole: ${winner.points} pkt (${winner.purchasedCards.length} kart rozwoju, ${winner.nobles.length} arystokratów).`;

  for (const p of room.state.players) {
    let s = room.state.seriesScores.find((x) => x.playerId === p.id);
    if (!s) {
      s = { playerId: p.id, name: p.name, color: p.color, wins: 0, games: 0, bestPoints: 0 };
      room.state.seriesScores.push(s);
    }
    s.name = p.name;
    s.color = p.color;
    s.games += 1;
    if (p.id === winner.id) s.wins += 1;
    if (p.points > s.bestPoints) s.bestPoints = p.points;
  }
  room.state.seriesScores.sort((a, b) => b.wins - a.wins || b.bestPoints - a.bestPoints);

  pushLog(room, {
    type: 'win',
    playerName: winner.name,
    playerColor: winner.color,
    message: `${winner.name} wygrywa Splendor! ${room.state.winReason}`,
  });
  sendToast(room, `${winner.name} wygrywa Splendor (${winner.points} pkt)!`, 'good');
  broadcastRoom(room);
}

function startSplendorGame(room: InternalSplendorRoom): { ok: boolean; error?: string } {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy przy stole.' };
  }
  clearTimers(room);

  const n = room.state.players.length;
  const built = buildSplendorDeck();
  room.decks = {
    1: shuffle(built.level1),
    2: shuffle(built.level2),
    3: shuffle(built.level3),
  };
  room.blindReservedIds.clear();
  room.state.board = { 1: [], 2: [], 3: [] };
  for (const lvl of [1, 2, 3] as const) {
    for (let i = 0; i < 4; i++) {
      refillMarketSlot(room, lvl);
    }
  }

  room.state.bank = getInitialBankTokens(n);
  room.state.nobles = shuffle(SPLENDOR_ALL_NOBLES).slice(0, n + 1);

  for (const p of room.state.players) {
    p.tokens = createEmptyTokens();
    p.bonuses = createEmptyBonuses();
    p.purchasedCards = [];
    p.reservedCards = [];
    p.reservedCount = 0;
    p.nobles = [];
    p.points = 0;
  }

  room.state.status = 'playing';
  room.state.currentTurnIndex = 0;
  room.state.phase = 'action';
  room.state.eligibleNobleIds = [];
  room.state.finalRoundTriggeredBy = null;
  room.state.turnNumber = 1;
  room.state.winnerId = null;
  room.state.winReason = null;
  room.state.paused = false;
  room.state.pausedAt = null;
  startTurnTimer(room);

  const first = getActivePlayer(room);
  pushLog(room, {
    type: 'info',
    message: `Partia #${room.state.gamesPlayedInRoom + 1} rozpoczęta (${n} graczy, cel: ${room.state.settings.targetPoints} pkt, ${n + 1} arystokratów). Zaczyna ${first?.name ?? ''}!`,
  });

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return { ok: true };
}

function finalizeTurnAfterNobleAndDiscard(room: InternalSplendorRoom) {
  syncCountsAndPoints(room);
  const active = getActivePlayer(room);
  if (!active) return;

  if (
    !room.state.finalRoundTriggeredBy &&
    active.points >= room.state.settings.targetPoints
  ) {
    room.state.finalRoundTriggeredBy = active.name;
    pushLog(room, {
      type: 'info',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} osiągnął(ęła) ${active.points} pkt prestiżu! Trwa ostatnia runda dla wyrównania liczby tur.`,
    });
    sendToast(
      room,
      `${active.name} ma ${active.points} pkt — finałowa runda!`,
      'warn',
    );
  }

  const n = room.state.players.length;
  const nextIndex = (room.state.currentTurnIndex + 1) % n;

  // If the final round was triggered and we wrapped back to player 0 -> end game!
  if (room.state.finalRoundTriggeredBy && nextIndex === 0) {
    finishGame(room);
    return;
  }

  room.state.currentTurnIndex = nextIndex;
  room.state.phase = 'action';
  room.state.eligibleNobleIds = [];
  room.state.turnNumber += 1;
  startTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function checkNoblesOrFinishTurn(room: InternalSplendorRoom) {
  syncCountsAndPoints(room);
  const active = getActivePlayer(room);
  if (!active) return;

  const eligible = room.state.nobles.filter((noble) => meetsNobleReq(active.bonuses, noble));
  if (eligible.length === 1) {
    const noble = eligible[0];
    room.state.nobles = room.state.nobles.filter((n) => n.id !== noble.id);
    active.nobles.push(noble);
    pushLog(room, {
      type: 'noble',
      playerName: active.name,
      playerColor: active.color,
      message: `${noble.name} (+3 pkt prestiżu) odwiedza kupca ${active.name}!`,
    });
    sendToast(room, `Arystokrata ${noble.name} odwiedza ${active.name} (+3 pkt)!`, 'good');
    finalizeTurnAfterNobleAndDiscard(room);
    return;
  }

  if (eligible.length >= 2) {
    room.state.phase = 'choose_noble';
    room.state.eligibleNobleIds = eligible.map((n) => n.id);
    startTurnTimer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  finalizeTurnAfterNobleAndDiscard(room);
}

function checkDiscardOrAdvance(room: InternalSplendorRoom) {
  const active = getActivePlayer(room);
  if (!active) return;

  if (totalTokens(active.tokens) > 10) {
    room.state.phase = 'discard_tokens';
    startTurnTimer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  checkNoblesOrFinishTurn(room);
}

function formatTokenList(bag: Partial<SplendorTokenBag>): string {
  const parts: string[] = [];
  for (const col of SPLENDOR_TOKEN_COLORS) {
    const amt = bag[col] ?? 0;
    if (amt > 0) parts.push(`${amt}× ${SPLENDOR_GEM_META[col].label.toLowerCase()}`);
  }
  return parts.join(', ');
}

function executeTakeThree(
  room: InternalSplendorRoom,
  playerId: string,
  colors: SplendorGemColor[],
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz pobierać żetonów.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };

  const unique = Array.from(new Set(colors)).filter((c) => SPLENDOR_GEM_COLORS.includes(c));
  const availableColors = SPLENDOR_GEM_COLORS.filter((c) => room.state.bank[c] > 0);
  if (unique.length !== colors.length || unique.length === 0 || unique.length > 3) {
    return { ok: false, error: 'Wybierz od 1 do 3 różnych kolorów klejnotów.' };
  }
  if (availableColors.length >= 3 && unique.length < 3) {
    return { ok: false, error: 'W banku są dostępne co najmniej 3 kolory — wybierz dokładnie 3 różne.' };
  }
  if (availableColors.length < 3 && unique.length !== availableColors.length) {
    return { ok: false, error: `W banku zostało mniej kolorów — pobierz wszystkie dostępne (${availableColors.length}).` };
  }
  for (const c of unique) {
    if (room.state.bank[c] < 1) {
      return { ok: false, error: `Brak żetonów: ${SPLENDOR_GEM_META[c].plural.toLowerCase()}.` };
    }
  }

  const gained: Partial<SplendorTokenBag> = {};
  for (const c of unique) {
    room.state.bank[c] -= 1;
    active.tokens[c] += 1;
    gained[c] = 1;
  }

  pushLog(room, {
    type: 'tokens',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} pobiera żetony: ${formatTokenList(gained)}.`,
  });

  checkDiscardOrAdvance(room);
  return { ok: true };
}

function executeTakeTwo(
  room: InternalSplendorRoom,
  playerId: string,
  color: SplendorGemColor,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz pobierać żetonów.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (!SPLENDOR_GEM_COLORS.includes(color)) return { ok: false, error: 'Nie można pobrać 2 żetonów złota.' };
  if (room.state.bank[color] < 4) {
    return { ok: false, error: `Aby wziąć 2 jednakowe ${SPLENDOR_GEM_META[color].plural.toLowerCase()}, w banku muszą być co najmniej 4.` };
  }

  room.state.bank[color] -= 2;
  active.tokens[color] += 2;

  pushLog(room, {
    type: 'tokens',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} pobiera 2× ${SPLENDOR_GEM_META[color].label.toLowerCase()}.`,
  });

  checkDiscardOrAdvance(room);
  return { ok: true };
}

function executeReserveBoard(
  room: InternalSplendorRoom,
  playerId: string,
  level: 1 | 2 | 3,
  cardId: string,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz rezerwować karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (active.reservedCards.length >= 3) {
    return { ok: false, error: 'Możesz mieć maksymalnie 3 zarezerwowane karty na ręce.' };
  }

  const idx = room.state.board[level]?.findIndex((c) => c.id === cardId) ?? -1;
  if (idx < 0) return { ok: false, error: 'Tej karty nie ma już na stole.' };

  const [card] = room.state.board[level].splice(idx, 1);
  active.reservedCards.push(card);
  refillMarketSlot(room, level);

  let gotGold = false;
  if (room.state.bank.gold > 0) {
    room.state.bank.gold -= 1;
    active.tokens.gold += 1;
    gotGold = true;
  }

  pushLog(room, {
    type: 'reserve',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} rezerwuje kartę poziomu ${level} (${card.points} pkt, ${SPLENDOR_GEM_META[card.bonus].label.toLowerCase()})${gotGold ? ' i bierze 1× złoto.' : '.'}`,
  });

  checkDiscardOrAdvance(room);
  return { ok: true };
}

function executeReserveDeck(
  room: InternalSplendorRoom,
  playerId: string,
  level: 1 | 2 | 3,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz rezerwować karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (active.reservedCards.length >= 3) {
    return { ok: false, error: 'Możesz mieć maksymalnie 3 zarezerwowane karty na ręce.' };
  }
  if (!room.decks[level] || room.decks[level].length === 0) {
    return { ok: false, error: `Talia poziomu ${level} jest już pusta.` };
  }

  const card = room.decks[level].shift()!;
  room.blindReservedIds.add(card.id);
  active.reservedCards.push(card);

  let gotGold = false;
  if (room.state.bank.gold > 0) {
    room.state.bank.gold -= 1;
    active.tokens.gold += 1;
    gotGold = true;
  }

  pushLog(room, {
    type: 'reserve',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} rezerwuje w ciemno kartę z talii poziomu ${level}${gotGold ? ' i bierze 1× złoto.' : '.'}`,
  });

  checkDiscardOrAdvance(room);
  return { ok: true };
}

function applyCardPurchase(
  room: InternalSplendorRoom,
  player: SplendorPlayerState,
  card: SplendorCard,
  pay: SplendorTokenBag,
) {
  for (const col of SPLENDOR_TOKEN_COLORS) {
    player.tokens[col] -= pay[col];
    room.state.bank[col] += pay[col];
  }
  room.blindReservedIds.delete(card.id);
  player.purchasedCards.push(card);

  const paidStr = formatTokenList(pay);
  pushLog(room, {
    type: 'buy',
    playerName: player.name,
    playerColor: player.color,
    message: `${player.name} kupuje kartę poz. ${card.level} (+1 ${SPLENDOR_GEM_META[card.bonus].label.toLowerCase()}, ${card.points} pkt)${paidStr ? ` za ${paidStr}` : ' (za darmo dzięki zniżkom!)'}.`,
  });
}

function executeBuyBoard(
  room: InternalSplendorRoom,
  playerId: string,
  level: 1 | 2 | 3,
  cardId: string,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz kupić karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };

  const idx = room.state.board[level]?.findIndex((c) => c.id === cardId) ?? -1;
  if (idx < 0) return { ok: false, error: 'Tej karty nie ma na stole.' };

  syncCountsAndPoints(room);
  const card = room.state.board[level][idx];
  const { canAfford, pay, missing } = computeCardPayment(card, active.tokens, active.bonuses);
  if (!canAfford) {
    return { ok: false, error: `Brakuje Ci jeszcze ${missing} żetonów (lub złota), aby kupić tę kartę.` };
  }

  room.state.board[level].splice(idx, 1);
  applyCardPurchase(room, active, card, pay);
  refillMarketSlot(room, level);

  checkNoblesOrFinishTurn(room);
  return { ok: true };
}

function executeBuyReserved(
  room: InternalSplendorRoom,
  playerId: string,
  cardId: string,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz kupić karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };

  const idx = active.reservedCards.findIndex((c) => c.id === cardId);
  if (idx < 0) return { ok: false, error: 'Nie masz tej karty wśród zarezerwowanych.' };

  syncCountsAndPoints(room);
  const card = active.reservedCards[idx];
  const { canAfford, pay, missing } = computeCardPayment(card, active.tokens, active.bonuses);
  if (!canAfford) {
    return { ok: false, error: `Brakuje Ci jeszcze ${missing} żetonów do kupienia zarezerwowanej karty.` };
  }

  active.reservedCards.splice(idx, 1);
  applyCardPurchase(room, active, card, pay);

  checkNoblesOrFinishTurn(room);
  return { ok: true };
}

function executeDiscardTokens(
  room: InternalSplendorRoom,
  playerId: string,
  tokens: Partial<SplendorTokenBag>,
): { ok: boolean; error?: string } {
  if (room.state.status !== 'playing' || room.state.phase !== 'discard_tokens') {
    return { ok: false, error: 'Nie musisz teraz odrzucać żetonów.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };

  const excess = totalTokens(active.tokens) - 10;
  let discardSum = 0;
  const clean: Partial<SplendorTokenBag> = {};
  for (const col of SPLENDOR_TOKEN_COLORS) {
    const amt = Math.floor(Number(tokens[col] ?? 0));
    if (amt < 0 || !Number.isFinite(amt)) return { ok: false, error: 'Nieprawidłowa liczba żetonów.' };
    if (amt > active.tokens[col]) {
      return { ok: false, error: `Nie masz tylu żetonów: ${SPLENDOR_GEM_META[col].label.toLowerCase()}.` };
    }
    if (amt > 0) {
      clean[col] = amt;
      discardSum += amt;
    }
  }

  if (discardSum !== excess) {
    return { ok: false, error: `Odrzuć dokładnie ${excess} ${excess === 1 ? 'żeton' : 'żetony'}, aby mieć 10.` };
  }

  for (const col of SPLENDOR_TOKEN_COLORS) {
    const amt = clean[col] ?? 0;
    if (amt > 0) {
      active.tokens[col] -= amt;
      room.state.bank[col] += amt;
    }
  }

  pushLog(room, {
    type: 'tokens',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} odrzuca nadmiarowe żetony: ${formatTokenList(clean)}.`,
  });

  checkNoblesOrFinishTurn(room);
  return { ok: true };
}

function executeChooseNoble(
  room: InternalSplendorRoom,
  playerId: string,
  nobleId: string,
): { ok: boolean; error?: string } {
  if (room.state.status !== 'playing' || room.state.phase !== 'choose_noble') {
    return { ok: false, error: 'Nie wybierasz teraz arystokraty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (!room.state.eligibleNobleIds.includes(nobleId)) {
    return { ok: false, error: 'Nie spełniasz wymagań dla tego arystokraty.' };
  }

  const idx = room.state.nobles.findIndex((n) => n.id === nobleId);
  if (idx < 0) return { ok: false, error: 'Arystokrata nie jest już dostępny.' };

  const [noble] = room.state.nobles.splice(idx, 1);
  active.nobles.push(noble);
  pushLog(room, {
    type: 'noble',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} wybiera wizytę: ${noble.name} (+3 pkt prestiżu)!`,
  });
  sendToast(room, `${noble.name} odwiedza ${active.name} (+3 pkt)!`, 'good');

  finalizeTurnAfterNobleAndDiscard(room);
  return { ok: true };
}

function chooseBotMove(room: InternalSplendorRoom) {
  if (room.state.paused || room.state.status !== 'playing') return;
  const bot = getActivePlayer(room);
  if (!bot || !bot.isBot) return;

  syncCountsAndPoints(room);

  if (room.state.phase === 'discard_tokens') {
    const excess = totalTokens(bot.tokens) - 10;
    const discard: Partial<SplendorTokenBag> = {};
    let left = excess;
    // Return regular gems we have most of first (preserve gold jokers)
    const order = [...SPLENDOR_GEM_COLORS].sort((a, b) => bot.tokens[b] - bot.tokens[a]);
    for (const c of order) {
      if (left <= 0) break;
      const take = Math.min(bot.tokens[c], left);
      if (take > 0) {
        discard[c] = take;
        left -= take;
      }
    }
    if (left > 0) discard.gold = Math.min(bot.tokens.gold, left);
    executeDiscardTokens(room, bot.id, discard);
    return;
  }

  if (room.state.phase === 'choose_noble') {
    const chosenId = room.state.eligibleNobleIds[0];
    if (chosenId) executeChooseNoble(room, bot.id, chosenId);
    return;
  }

  // 1. Check affordable cards (prefer highest prestige points, then cards helping nobles/bonuses)
  interface Candidate {
    source: 'reserved' | 'board';
    level?: 1 | 2 | 3;
    card: SplendorCard;
    score: number;
  }
  const affordable: Candidate[] = [];
  for (const card of bot.reservedCards) {
    if (computeCardPayment(card, bot.tokens, bot.bonuses).canAfford) {
      affordable.push({ source: 'reserved', card, score: card.points * 10 + 4 });
    }
  }
  for (const lvl of [3, 2, 1] as const) {
    for (const card of room.state.board[lvl]) {
      if (computeCardPayment(card, bot.tokens, bot.bonuses).canAfford) {
        const nobleHelp = room.state.nobles.some((n) => (n.req[card.bonus] ?? 0) > bot.bonuses[card.bonus]);
        affordable.push({
          source: 'board',
          level: lvl,
          card,
          score: card.points * 10 + (nobleHelp ? 3 : 0) + (lvl === 1 ? 2 : 0),
        });
      }
    }
  }

  if (affordable.length > 0) {
    affordable.sort((a, b) => b.score - a.score);
    const best = affordable[0];
    if (best.source === 'reserved') {
      executeBuyReserved(room, bot.id, best.card.id);
    } else if (best.level) {
      executeBuyBoard(room, bot.id, best.level, best.card.id);
    }
    return;
  }

  // 2. Pick a target card we're close to affording (or high-value level 2/3) to guide gem taking
  const desiredNeeds: Record<SplendorGemColor, number> = {
    diamond: 0,
    sapphire: 0,
    emerald: 0,
    ruby: 0,
    onyx: 0,
  };
  let bestTarget: { level: 1 | 2 | 3; card: SplendorCard; missing: number } | null = null;
  for (const lvl of [1, 2, 3] as const) {
    for (const card of room.state.board[lvl]) {
      const check = computeCardPayment(card, bot.tokens, bot.bonuses);
      const priority = check.missing - card.points * 0.9;
      if (!bestTarget || priority < bestTarget.missing - bestTarget.card.points * 0.9) {
        bestTarget = { level: lvl, card, missing: check.missing };
      }
    }
  }
  if (bestTarget) {
    for (const g of SPLENDOR_GEM_COLORS) {
      const need = Math.max(0, (bestTarget.card.cost[g] ?? 0) - bot.bonuses[g] - bot.tokens[g]);
      desiredNeeds[g] += need * 3;
    }
  }
  for (const lvl of [1, 2] as const) {
    for (const card of room.state.board[lvl]) {
      for (const g of SPLENDOR_GEM_COLORS) {
        const need = Math.max(0, (card.cost[g] ?? 0) - bot.bonuses[g] - bot.tokens[g]);
        desiredNeeds[g] += need > 0 ? 1 : 0;
      }
    }
  }

  // 3. Reserve a high-value card if holding < 3 reserved and gold is available and close to 10 tokens is safe
  if (
    bot.reservedCards.length < 2 &&
    room.state.bank.gold > 0 &&
    totalTokens(bot.tokens) < 9 &&
    bestTarget &&
    bestTarget.card.points >= 2 &&
    Math.random() < 0.25
  ) {
    executeReserveBoard(room, bot.id, bestTarget.level, bestTarget.card.id);
    return;
  }

  // 4. Take 3 different colors needed most
  const availColors = SPLENDOR_GEM_COLORS.filter((c) => room.state.bank[c] > 0)
    .sort((a, b) => desiredNeeds[b] - desiredNeeds[a] || room.state.bank[b] - room.state.bank[a]);

  if (availColors.length > 0 && totalTokens(bot.tokens) <= 9) {
    const takeTwoColor = availColors.find((c) => desiredNeeds[c] >= 5 && room.state.bank[c] >= 4);
    if (takeTwoColor && Math.random() < 0.45) {
      executeTakeTwo(room, bot.id, takeTwoColor);
      return;
    }
    const pickCount = Math.min(3, availColors.length);
    executeTakeThree(room, bot.id, availColors.slice(0, pickCount));
    return;
  }

  // 5. Fallback: reserve top deck card
  for (const lvl of [2, 1, 3] as const) {
    if (room.decks[lvl].length > 0 && bot.reservedCards.length < 3) {
      executeReserveDeck(room, bot.id, lvl);
      return;
    }
  }
  if (availColors.length > 0) {
    executeTakeThree(room, bot.id, availColors.slice(0, Math.min(3, availColors.length)));
  }
}

function scheduleBotIfNeeded(room: InternalSplendorRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.paused || room.state.status !== 'playing') return;
  const active = getActivePlayer(room);
  if (!active || !active.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    chooseBotMove(room);
  }, 950);
}

export function attachSplendorClient(conn: SplendorClientConn) {
  splendorClients.add(conn);
}

export function detachSplendorClient(conn: SplendorClientConn) {
  splendorClients.delete(conn);
  if (conn.roomCode && conn.sessionId) {
    const room = splendorRooms.get(conn.roomCode);
    if (room) {
      const p = room.state.players.find((pl) => pl.id === conn.sessionId);
      const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
      if (p) p.connected = false;
      if (s) s.connected = false;
      broadcastRoom(room);
    }
  }
}

export function getPublicSplendorRooms(): SplendorRoomSummary[] {
  const list: SplendorRoomSummary[] = [];
  for (const room of splendorRooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    list.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.filter((s) => s.connected).length,
      maxPlayers: room.state.settings.maxPlayers,
      targetPoints: room.state.settings.targetPoints,
      status: room.state.status,
    });
  }
  return list;
}

export function tickSplendorRooms(now: number) {
  for (const [code, room] of splendorRooms.entries()) {
    const hasConnectedHuman =
      room.state.players.some((p) => !p.isBot && p.connected) ||
      room.state.spectators.some((s) => s.connected);
    if (!hasConnectedHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
      clearTimers(room);
      splendorRooms.delete(code);
      continue;
    }

    if (room.state.status !== 'playing' || room.state.paused) continue;
    if (room.state.turnDeadline && now >= room.state.turnDeadline) {
      const active = getActivePlayer(room);
      if (active && !active.isBot) {
        if (room.state.phase === 'discard_tokens') {
          const excess = totalTokens(active.tokens) - 10;
          const discard: Partial<SplendorTokenBag> = {};
          let left = excess;
          for (const c of SPLENDOR_TOKEN_COLORS) {
            if (left <= 0) break;
            const t = Math.min(active.tokens[c], left);
            if (t > 0) {
              discard[c] = t;
              left -= t;
            }
          }
          executeDiscardTokens(room, active.id, discard);
        } else if (room.state.phase === 'choose_noble' && room.state.eligibleNobleIds[0]) {
          executeChooseNoble(room, active.id, room.state.eligibleNobleIds[0]);
        } else {
          const avail = SPLENDOR_GEM_COLORS.filter((c) => room.state.bank[c] > 0);
          if (avail.length > 0) {
            executeTakeThree(room, active.id, avail.slice(0, Math.min(3, avail.length)));
          }
        }
      }
    }
  }
}

export function handleSplendorMessage(conn: SplendorClientConn, msg: SplendorClientMessage) {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = splendorRooms.get(code);
    if (!room) {
      sendJson(conn.ws, { type: 'room:error', message: `Pokój „${code}” nie istnieje.` });
      return;
    }
    const sessionId = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
    const name = String(msg.playerName || 'Kupiec').trim().slice(0, 22) || 'Kupiec';

    const existing = room.state.players.find((p) => p.id === sessionId);
    let isSpectator = false;
    if (existing) {
      existing.connected = true;
      existing.name = name;
    } else {
      const existingSpec = room.state.spectators.find((s) => s.id === sessionId);
      if (existingSpec) {
        existingSpec.connected = true;
        existingSpec.name = name;
        isSpectator = true;
      } else if (room.state.status !== 'lobby' || room.state.players.length >= room.state.settings.maxPlayers) {
        room.state.spectators.push({ id: sessionId, name, connected: true });
        isSpectator = true;
        pushLog(room, { type: 'info', message: `${name} dołączył(a) jako obserwator.` });
      } else {
        const usedColors = new Set(room.state.players.map((p) => p.color));
        const color =
          SPLENDOR_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
          SPLENDOR_PLAYER_COLORS[room.state.players.length % SPLENDOR_PLAYER_COLORS.length];
        const isHost = room.state.players.every((p) => p.isBot);
        room.state.players.push({
          id: sessionId,
          name,
          color,
          isBot: false,
          isHost,
          connected: true,
          tokens: createEmptyTokens(),
          bonuses: createEmptyBonuses(),
          purchasedCards: [],
          reservedCards: [],
          reservedCount: 0,
          nobles: [],
          points: 0,
        });
        if (isHost) {
          room.state.players.forEach((p) => {
            if (p.id !== sessionId) p.isHost = false;
          });
        }
        pushLog(room, {
          type: 'info',
          playerName: name,
          playerColor: color,
          message: `${name} dołączył(a) do stołu.`,
        });
      }
    }

    conn.sessionId = sessionId;
    conn.roomCode = code;
    conn.isSpectator = isSpectator;
    splendorClients.add(conn);
    broadcastRoom(room);
    return;
  }

  if (!conn.roomCode || !conn.sessionId) return;
  const room = splendorRooms.get(conn.roomCode);
  if (!room) return;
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
          pushLog(room, { type: 'info', message: `${player.name} opuścił(a) pokój.` });
        } else {
          player.connected = false;
        }
      } else if (spectator) {
        room.state.spectators = room.state.spectators.filter((s) => s.id !== conn.sessionId);
      }
      conn.roomCode = null;
      conn.isSpectator = false;
      splendorClients.delete(conn);
      broadcastRoom(room);
      break;
    }

    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.settings = sanitizeSplendorSettings(msg.settings, room.state.settings);
      room.state.bank = getInitialBankTokens(room.state.settings.maxPlayers);
      broadcastRoom(room);
      break;
    }

    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      if (room.state.players.length >= room.state.settings.maxPlayers) {
        sendJson(conn.ws, { type: 'game:toast', message: 'Stół jest już pełny (maks. 4 graczy).', tone: 'warn' });
        return;
      }
      const usedNames = new Set(room.state.players.map((p) => p.name));
      const name = SPLENDOR_BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Kupiec Bot ${room.state.players.length + 1}`;
      const usedColors = new Set(room.state.players.map((p) => p.color));
      const color =
        SPLENDOR_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        SPLENDOR_PLAYER_COLORS[room.state.players.length % SPLENDOR_PLAYER_COLORS.length];
      room.state.players.push({
        id: `bot-${crypto.randomBytes(4).toString('hex')}`,
        name,
        color,
        isBot: true,
        isHost: false,
        connected: true,
        tokens: createEmptyTokens(),
        bonuses: createEmptyBonuses(),
        purchasedCards: [],
        reservedCards: [],
        reservedCount: 0,
        nobles: [],
        points: 0,
      });
      pushLog(room, { type: 'info', playerName: name, playerColor: color, message: `Dodano bota: ${name}.` });
      broadcastRoom(room);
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
      const target = room.state.players.find((p) => p.id === msg.playerId);
      room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
      for (const c of splendorClients) {
        if (c.roomCode === room.state.code && c.sessionId === msg.playerId) {
          c.roomCode = null;
          sendJson(c.ws, { type: 'room:kicked' });
        }
      }
      if (target) pushLog(room, { type: 'info', message: `${target.name} został(a) usunięty(a) z pokoju.` });
      broadcastRoom(room);
      break;
    }

    case 'room:transferHost': {
      if (!player?.isHost) return;
      const target = room.state.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return;
      room.state.players.forEach((p) => {
        p.isHost = p.id === target.id;
      });
      sendToast(room, `${target.name} jest teraz gospodarzem stołu.`, 'info');
      broadcastRoom(room);
      break;
    }

    case 'game:start': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      const res = startSplendorGame(room);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd startu.', tone: 'warn' });
      break;
    }

    case 'game:restart': {
      if (!player?.isHost) return;
      startSplendorGame(room);
      break;
    }

    case 'game:togglePause': {
      if (!player?.isHost || room.state.status !== 'playing') return;
      const now = Date.now();
      if (!room.state.paused) {
        room.state.paused = true;
        room.state.pausedAt = now;
        clearTimers(room);
        pushLog(room, { type: 'info', message: `${player.name} wstrzymał(a) grę.` });
      } else {
        const delta = room.state.pausedAt ? now - room.state.pausedAt : 0;
        room.state.paused = false;
        room.state.pausedAt = null;
        if (room.state.turnDeadline) room.state.turnDeadline += delta;
        pushLog(room, { type: 'info', message: `${player.name} wznowił(a) grę.` });
        scheduleBotIfNeeded(room);
      }
      broadcastRoom(room);
      break;
    }

    case 'sp:takeThree': {
      if (conn.isSpectator) return;
      const res = executeTakeThree(room, conn.sessionId, msg.colors ?? []);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd pobierania.', tone: 'warn' });
      break;
    }

    case 'sp:takeTwo': {
      if (conn.isSpectator) return;
      const res = executeTakeTwo(room, conn.sessionId, msg.color);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd pobierania.', tone: 'warn' });
      break;
    }

    case 'sp:reserveBoard': {
      if (conn.isSpectator) return;
      const res = executeReserveBoard(room, conn.sessionId, msg.level, msg.cardId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd rezerwacji.', tone: 'warn' });
      break;
    }

    case 'sp:reserveDeck': {
      if (conn.isSpectator) return;
      const res = executeReserveDeck(room, conn.sessionId, msg.level);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd rezerwacji.', tone: 'warn' });
      break;
    }

    case 'sp:buyBoard': {
      if (conn.isSpectator) return;
      const res = executeBuyBoard(room, conn.sessionId, msg.level, msg.cardId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można kupić karty.', tone: 'warn' });
      break;
    }

    case 'sp:buyReserved': {
      if (conn.isSpectator) return;
      const res = executeBuyReserved(room, conn.sessionId, msg.cardId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można kupić karty.', tone: 'warn' });
      break;
    }

    case 'sp:discardTokens': {
      if (conn.isSpectator) return;
      const res = executeDiscardTokens(room, conn.sessionId, msg.tokens ?? {});
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd odrzucania.', tone: 'warn' });
      break;
    }

    case 'sp:chooseNoble': {
      if (conn.isSpectator) return;
      const res = executeChooseNoble(room, conn.sessionId, msg.nobleId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd wyboru arystokraty.', tone: 'warn' });
      break;
    }

    case 'chat:send': {
      const senderName = player?.name ?? spectator?.name;
      if (!senderName) return;
      const text = String(msg.text || '').trim().slice(0, 180);
      if (!text) return;
      pushLog(room, {
        type: 'chat',
        playerName: player ? senderName : `${senderName} (obserwator)`,
        playerColor: player?.color ?? '#a9b5a9',
        message: text,
      });
      broadcastRoom(room);
      break;
    }

    case 'chat:react': {
      const senderName = player?.name ?? spectator?.name;
      if (!senderName) return;
      const rx = SPLENDOR_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx) return;
      for (const c of splendorClients) {
        if (c.roomCode === room.state.code) {
          sendJson(c.ws, {
            type: 'sp:reaction',
            reaction: {
              id: makeId('rx'),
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
      break;
    }
  }
}
