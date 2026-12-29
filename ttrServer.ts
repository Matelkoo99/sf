import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  DEFAULT_TTR_SETTINGS,
  TTR_CARD_COLORS,
  TTR_COLOR_META,
  TTR_INITIAL_STATIONS,
  TTR_INITIAL_TRAINS,
  TTR_LONGEST_PATH_BONUS,
  TTR_PLAYER_COLORS,
  TTR_QUICK_REACTIONS,
  TTR_ROUTE_POINTS,
  TTR_STATION_BONUS,
  TTR_TRAIN_COLORS,
  TtrCardColor,
  TtrClientMessage,
  TtrHand,
  TtrLogEntry,
  TtrPlayerState,
  TtrRoomState,
  TtrRoomSummary,
  TtrServerMessage,
  TtrSettings,
  TtrTicket,
  TtrTrainColor,
  createEmptyTtrHand,
  totalHandCards,
} from './shared/ttrTypes.ts';
import { TTR_ALL_TICKETS, TTR_CITY_BY_ID, TTR_ROUTE_BY_ID, TTR_ROUTES } from './shared/ttrMapData.ts';
import {
  areCitiesConnected,
  canClaimRouteLocation,
  computeEuropeanExpressLength,
  computeRoutePoints,
  evaluatePlayerTicketsWithStations,
  findBestPathForTicket,
  getStationPaymentOptions,
  getValidPaymentOptions,
} from './shared/ttrEngine.ts';

const TTR_BOT_NAMES = [
  'Zuzia (Bot)',
  'Michał (Bot)',
  'Karolina (Bot)',
  'Dawid (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface TtrClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalTtrRoom {
  state: TtrRoomState;
  drawDeck: TtrCardColor[];
  discardPile: TtrCardColor[];
  regularTicketDeck: TtrTicket[];
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
}

export const ttrRooms = new Map<string, InternalTtrRoom>();
const ttrClients = new Set<TtrClientConn>();

function makeId(prefix = 'ttr'): string {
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

function sendJson(ws: WebSocket, msg: TtrServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function generateTtrRoomCode(otherExists: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'E';
    for (let j = 0; j < 4; j++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!ttrRooms.has(code) && !otherExists(code)) return code;
  }
  return `E${crypto.randomInt(1000, 9999)}`;
}

export function sanitizeTtrSettings(
  partial?: Partial<TtrSettings>,
  fallback: TtrSettings = DEFAULT_TTR_SETTINGS,
): TtrSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 4, 2, 5);
  const allowedTurns = [0, 60, 90, 120];
  const rawTurn = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTurns.includes(rawTurn) ? rawTurn : fallback.turnTimeSeconds;
  return {
    maxPlayers,
    turnTimeSeconds,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

function buildTrainDeck(): TtrCardColor[] {
  const deck: TtrCardColor[] = [];
  for (const col of TTR_TRAIN_COLORS) {
    for (let i = 0; i < 12; i++) deck.push(col);
  }
  for (let i = 0; i < 14; i++) deck.push('locomotive');
  return shuffle(deck);
}

export function createTtrRoom(
  settings: TtrSettings,
  otherExists: (code: string) => boolean,
): InternalTtrRoom {
  const code = generateTtrRoomCode(otherExists);
  const state: TtrRoomState = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    claimedRoutes: {},
    stations: {},
    faceUpCards: [],
    drawDeckCount: 110,
    discardCount: 0,
    regularTicketsCount: 40,
    currentTurnIndex: 0,
    phase: 'initial_tickets',
    drawsRemaining: 2,
    pendingTunnel: null,
    finalRoundTriggeredBy: null,
    finalTurnsRemaining: null,
    turnNumber: 0,
    turnDeadline: null,
    paused: false,
    pausedAt: null,
    winnerId: null,
    seriesScores: [],
    gamesPlayedInRoom: 0,
    log: [
      {
        id: makeId('log'),
        type: 'info',
        message: 'Stół „Wsiąść do Pociągu: Europa” utworzony. Zaproś graczy lub dodaj boty!',
        timestamp: Date.now(),
      },
    ],
    serverTime: Date.now(),
  };
  const room: InternalTtrRoom = {
    state,
    drawDeck: [],
    discardPile: [],
    regularTicketDeck: [],
    lastActivityAt: Date.now(),
    botTimer: null,
  };
  ttrRooms.set(code, room);
  return room;
}

function clearTimers(room: InternalTtrRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function pushLog(room: InternalTtrRoom, entry: Omit<TtrLogEntry, 'id' | 'timestamp'>) {
  room.state.log.unshift({ ...entry, id: makeId('log'), timestamp: Date.now() });
  if (room.state.log.length > 90) room.state.log.length = 90;
}

function sendToast(room: InternalTtrRoom, message: string, tone: 'info' | 'good' | 'warn' | 'bad' = 'info') {
  for (const c of ttrClients) {
    if (c.roomCode === room.state.code) {
      sendJson(c.ws, { type: 'game:toast', message, tone });
    }
  }
}

function drawTopTrainCard(room: InternalTtrRoom): TtrCardColor | null {
  if (room.drawDeck.length === 0) {
    if (room.discardPile.length === 0) return null;
    room.drawDeck = shuffle(room.discardPile);
    room.discardPile = [];
    pushLog(room, { type: 'info', message: 'Przetasowano stos kart odrzuconych na nową talię.' });
  }
  return room.drawDeck.pop() ?? null;
}

/** Ensures 5 face-up cards (or fewer if deck exhausted) and enforces the official >=3 Locomotives wipe rule. */
function maintainFaceUpCards(room: InternalTtrRoom) {
  for (let guard = 0; guard < 10; guard++) {
    while (room.state.faceUpCards.length < 5) {
      const next = drawTopTrainCard(room);
      if (!next) break;
      room.state.faceUpCards.push(next);
    }
    const locos = room.state.faceUpCards.filter((c) => c === 'locomotive').length;
    if (locos < 3) break;

    // Count non-locos left in entire supply to avoid infinite loop when only locos exist
    const nonLocoSupply =
      room.drawDeck.filter((c) => c !== 'locomotive').length +
      room.discardPile.filter((c) => c !== 'locomotive').length;
    if (nonLocoSupply < 3) break;

    pushLog(room, {
      type: 'draw',
      message: 'Na stole odkryto 3 lokomotywy — wymieniamy wszystkie 5 odkrytych kart!',
    });
    room.discardPile.push(...room.state.faceUpCards);
    room.state.faceUpCards = [];
  }
}

function syncRoomCounts(room: InternalTtrRoom) {
  room.state.drawDeckCount = room.drawDeck.length;
  room.state.discardCount = room.discardPile.length;
  room.state.regularTicketsCount = room.regularTicketDeck.length;
  for (const p of room.state.players) {
    p.cardCount = totalHandCards(p.hand);
    p.ticketCount = p.tickets.length;
    p.routePoints = computeRoutePoints(room.state.claimedRoutes, p.id);
    p.longestPathLength = computeEuropeanExpressLength(room.state.claimedRoutes, p.id);
  }
}

function maskStateFor(room: InternalTtrRoom, viewerId: string): TtrRoomState {
  const finished = room.state.status === 'finished';
  return {
    ...room.state,
    serverTime: Date.now(),
    players: room.state.players.map((p) => {
      const isSelf = p.id === viewerId;
      return {
        ...p,
        hand: isSelf || finished ? { ...p.hand } : createEmptyTtrHand(),
        tickets: isSelf || finished ? p.tickets.map((t) => ({ ...t })) : [],
        pendingTickets: isSelf ? p.pendingTickets.map((t) => ({ ...t })) : [],
      };
    }),
  };
}

export function broadcastTtrRoom(room: InternalTtrRoom) {
  room.lastActivityAt = Date.now();
  syncRoomCounts(room);
  for (const c of ttrClients) {
    if (c.roomCode === room.state.code && c.sessionId) {
      sendJson(c.ws, {
        type: 'ttr:state',
        state: maskStateFor(room, c.sessionId),
        youId: c.sessionId,
        isSpectator: c.isSpectator,
      });
    }
  }
}

function startTurnTimer(room: InternalTtrRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function finishTtrGame(room: InternalTtrRoom) {
  clearTimers(room);
  room.state.status = 'finished';
  room.state.phase = 'finished';
  room.state.turnDeadline = null;
  room.state.pendingTunnel = null;
  syncRoomCounts(room);

  // European Express bonus (+10 pts, ties award to all tied leaders)
  const maxLen = Math.max(0, ...room.state.players.map((p) => p.longestPathLength));
  for (const p of room.state.players) {
    p.hasEuropeanExpress = maxLen > 0 && p.longestPathLength === maxLen;
    p.expressBonus = p.hasEuropeanExpress ? TTR_LONGEST_PATH_BONUS : 0;
    p.stationBonus = p.stationsRemaining * TTR_STATION_BONUS;

    const evalRes = evaluatePlayerTicketsWithStations(
      room.state.claimedRoutes,
      room.state.stations,
      p.id,
      p.tickets,
    );
    p.ticketScores = evalRes.details;
    p.finalScore = p.routePoints + evalRes.ticketPointsNet + p.stationBonus + p.expressBonus;
  }

  const ranked = [...room.state.players].sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    const compA = a.ticketScores.filter((t) => t.completed).length;
    const compB = b.ticketScores.filter((t) => t.completed).length;
    if (compB !== compA) return compB - compA;
    if (b.hasEuropeanExpress !== a.hasEuropeanExpress) return b.hasEuropeanExpress ? 1 : -1;
    return b.stationsRemaining - a.stationsRemaining;
  });

  const winner = ranked[0];
  room.state.winnerId = winner?.id ?? null;
  room.state.gamesPlayedInRoom += 1;

  for (const p of room.state.players) {
    let sc = room.state.seriesScores.find((s) => s.playerId === p.id);
    if (!sc) {
      sc = { playerId: p.id, name: p.name, color: p.color, wins: 0, games: 0 };
      room.state.seriesScores.push(sc);
    }
    sc.name = p.name;
    sc.color = p.color;
    sc.games += 1;
    if (winner && p.id === winner.id) sc.wins += 1;
  }
  room.state.seriesScores.sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));

  if (winner) {
    pushLog(room, {
      type: 'win',
      playerName: winner.name,
      playerColor: winner.color,
      message: `${winner.name} wygrywa „Wsiąść do Pociągu: Europa” z wynikiem ${winner.finalScore} pkt!`,
    });
    sendToast(room, `${winner.name} wygrywa (${winner.finalScore} pkt)!`, 'good');
  }
  broadcastTtrRoom(room);
}

function advanceTurn(room: InternalTtrRoom) {
  if (room.state.status !== 'playing') return;
  const active = room.state.players[room.state.currentTurnIndex];

  // Check end-game trigger (<= 2 trains remaining)
  if (room.state.finalTurnsRemaining === null && active && active.trainsRemaining <= 2) {
    room.state.finalRoundTriggeredBy = active.name;
    // Every player including trigger gets 1 more turn -> N turns total
    room.state.finalTurnsRemaining = room.state.players.length;
    pushLog(room, {
      type: 'info',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} ma tylko ${active.trainsRemaining} wagoniki! Rozpoczyna się ostatnia runda!`,
    });
    sendToast(room, `Ostatnia runda! ${active.name} ma ≤2 wagoniki.`, 'warn');
  } else if (room.state.finalTurnsRemaining !== null) {
    room.state.finalTurnsRemaining -= 1;
    if (room.state.finalTurnsRemaining <= 0) {
      finishTtrGame(room);
      return;
    }
  }

  room.state.currentTurnIndex = (room.state.currentTurnIndex + 1) % room.state.players.length;
  room.state.turnNumber += 1;
  room.state.phase = 'action';
  room.state.drawsRemaining = 2;
  room.state.pendingTunnel = null;
  startTurnTimer(room);
  broadcastCastsAndBots(room);
}

function broadcastCastsAndBots(room: InternalTtrRoom) {
  broadcastTtrRoom(room);
  scheduleTtrBot(room);
}

function startTtrGame(room: InternalTtrRoom): { ok: boolean; error?: string } {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy, aby wyruszyć w trasę.' };
  }
  clearTimers(room);

  room.drawDeck = buildTrainDeck();
  room.discardPile = [];
  const longTickets = shuffle(TTR_ALL_TICKETS.filter((t) => t.isLong));
  room.regularTicketDeck = shuffle(TTR_ALL_TICKETS.filter((t) => !t.isLong));

  // Shuffle player turn order
  for (let i = room.state.players.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [room.state.players[i], room.state.players[j]] = [room.state.players[j], room.state.players[i]];
  }

  room.state.claimedRoutes = {};
  room.state.stations = {};
  room.state.faceUpCards = [];
  room.state.finalRoundTriggeredBy = null;
  room.state.finalTurnsRemaining = null;
  room.state.winnerId = null;
  room.state.pendingTunnel = null;
  room.state.paused = false;
  room.state.pausedAt = null;
  room.state.turnNumber = 1;
  room.state.currentTurnIndex = 0;
  room.state.drawsRemaining = 2;
  room.state.phase = 'initial_tickets';

  room.state.players.forEach((p, idx) => {
    p.color = TTR_PLAYER_COLORS[idx % TTR_PLAYER_COLORS.length].hex;
    p.trainsRemaining = TTR_INITIAL_TRAINS;
    p.stationsRemaining = TTR_INITIAL_STATIONS;
    p.routePoints = 0;
    p.hand = createEmptyTtrHand();
    for (let c = 0; c < 4; c++) {
      const card = drawTopTrainCard(room);
      if (card) p.hand[card] += 1;
    }
    p.tickets = [];
    const pending: TtrTicket[] = [];
    const longT = longTickets.pop();
    if (longT) pending.push(longT);
    for (let k = 0; k < 3; k++) {
      const reg = room.regularTicketDeck.pop();
      if (reg) pending.push(reg);
    }
    p.pendingTickets = pending;
    p.initialTicketsDone = false;
    p.longestPathLength = 0;
    p.hasEuropeanExpress = false;
    p.ticketScores = [];
    p.stationBonus = 0;
    p.expressBonus = 0;
    p.finalScore = 0;
  });

  maintainFaceUpCards(room);
  room.state.status = 'playing';
  startTurnTimer(room);

  pushLog(room, {
    type: 'info',
    message: 'Rozpoczęto partię „Wsiąść do Pociągu: Europa”! Każdy wybiera co najmniej 2 z 4 początkowych biletów.',
  });

  // Immediately run initial ticket selection for bots
  for (const p of room.state.players) {
    if (p.isBot) botPickInitialTickets(room, p);
  }

  if (room.state.players.every((p) => p.initialTicketsDone)) {
    room.state.phase = 'action';
    startTurnTimer(room);
  }

  broadcastCastsAndBots(room);
  return { ok: true };
}

function executeKeepInitialTickets(
  room: InternalTtrRoom,
  playerId: string,
  ticketIds: string[],
): { ok: boolean; error?: string } {
  if (room.state.phase !== 'initial_tickets') {
    return { ok: false, error: 'Faza początkowych biletów została zakończona.' };
  }
  const p = room.state.players.find((pl) => pl.id === playerId);
  if (!p || p.initialTicketsDone) return { ok: false, error: 'Już wybrałeś bilety.' };

  const selected = p.pendingTickets.filter((t) => ticketIds.includes(t.id));
  if (selected.length < 2) {
    return { ok: false, error: 'Musisz zostawić co najmniej 2 początkowe bilety.' };
  }
  p.tickets = selected;
  p.pendingTickets = [];
  p.initialTicketsDone = true;

  pushLog(room, {
    type: 'ticket',
    playerName: p.name,
    playerColor: p.color,
    message: `${p.name} zatrzymuje ${selected.length} początkowe bilety tras.`,
  });

  if (room.state.players.every((pl) => pl.initialTicketsDone)) {
    room.state.phase = 'action';
    room.state.drawsRemaining = 2;
    startTurnTimer(room);
    pushLog(room, {
      type: 'info',
      message: `Wszyscy gotowi! Tura 1: zaczyna ${room.state.players[0].name}.`,
    });
  }
  broadcastCastsAndBots(room);
  return { ok: true };
}

function executeDrawFaceUp(
  room: InternalTtrRoom,
  playerId: string,
  slotIndex: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  if (room.state.phase !== 'action' && room.state.phase !== 'drawing_second_card') {
    return { ok: false, error: 'Nie możesz teraz dobierać kart.' };
  }
  const card = room.state.faceUpCards[slotIndex];
  if (!card) return { ok: false, error: 'Brak karty w tym polu.' };
  if (card === 'locomotive' && room.state.drawsRemaining < 2) {
    return { ok: false, error: 'Nie można wziąć odkrytej lokomotywy jako drugiej karty!' };
  }

  active.hand[card] += 1;
  const replacement = drawTopTrainCard(room);
  if (replacement) {
    room.state.faceUpCards[slotIndex] = replacement;
  } else {
    room.state.faceUpCards.splice(slotIndex, 1);
  }
  maintainFaceUpCards(room);

  const colorLabel = TTR_COLOR_META[card]?.label.toLowerCase() ?? card;
  const label = card === 'locomotive' ? 'lokomotywę' : `wagon (${colorLabel})`;
  pushLog(room, {
    type: 'draw',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} bierze odkrytą kartę: ${label}.`,
  });

  if (card === 'locomotive' || room.state.drawsRemaining === 1) {
    advanceTurn(room);
  } else {
    room.state.drawsRemaining = 1;
    room.state.phase = 'drawing_second_card';
    // Check if any card remains to be drawn
    if (room.state.faceUpCards.length === 0 && room.drawDeck.length === 0 && room.discardPile.length === 0) {
      advanceTurn(room);
    } else {
      broadcastCastsAndBots(room);
    }
  }
  return { ok: true };
}

function executeDrawBlind(room: InternalTtrRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie Twoja tura.' };
  if (room.state.phase !== 'action' && room.state.phase !== 'drawing_second_card') {
    return { ok: false, error: 'Nie możesz teraz dobierać kart.' };
  }
  const card = drawTopTrainCard(room);
  if (!card) return { ok: false, error: 'Brak kart wagonów w talii i na stosie odrzuconych.' };

  active.hand[card] += 1;
  maintainFaceUpCards(room);

  pushLog(room, {
    type: 'draw',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} dobiera zakrytą kartę wagonu z talii.`,
  });

  if (room.state.drawsRemaining === 1) {
    advanceTurn(room);
  } else {
    room.state.drawsRemaining = 1;
    room.state.phase = 'drawing_second_card';
    if (room.state.faceUpCards.length === 0 && room.drawDeck.length === 0 && room.discardPile.length === 0) {
      advanceTurn(room);
    } else {
      broadcastCastsAndBots(room);
    }
  }
  return { ok: true };
}

function spendPayment(
  room: InternalTtrRoom,
  player: TtrPlayerState,
  payColor: TtrTrainColor | null,
  colorCount: number,
  locoCount: number,
) {
  if (payColor && colorCount > 0) {
    player.hand[payColor] -= colorCount;
    for (let i = 0; i < colorCount; i++) room.discardPile.push(payColor);
  }
  if (locoCount > 0) {
    player.hand.locomotive -= locoCount;
    for (let i = 0; i < locoCount; i++) room.discardPile.push('locomotive');
  }
}

function executeClaimRoute(
  room: InternalTtrRoom,
  playerId: string,
  routeId: string,
  payColor: TtrTrainColor | null,
  locoCount: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz zająć trasy.' };
  }
  const route = TTR_ROUTE_BY_ID[routeId];
  if (!route) return { ok: false, error: 'Nieznana trasa.' };
  if (!canClaimRouteLocation(route, room.state.claimedRoutes, active.id, room.state.players.length)) {
    return { ok: false, error: 'Ta trasa lub równoległy tor jest już zablokowany.' };
  }
  if (active.trainsRemaining < route.length) {
    return { ok: false, error: `Potrzebujesz ${route.length} wagoników (masz ${active.trainsRemaining}).` };
  }

  const validOpts = getValidPaymentOptions(route, active.hand);
  const chosen = validOpts.find((o) => o.payColor === payColor && o.locoCount === locoCount);
  if (!chosen) {
    return { ok: false, error: 'Wybrany zestaw kart nie wystarcza na tę trasę (lub prom wymaga lokomotyw).' };
  }

  const c1 = TTR_CITY_BY_ID[route.from]?.name ?? route.from;
  const c2 = TTR_CITY_BY_ID[route.to]?.name ?? route.to;

  // Tunnel check: reveal 3 cards from deck!
  if (route.isTunnel) {
    const revealed: TtrCardColor[] = [];
    for (let i = 0; i < 3; i++) {
      const card = drawTopTrainCard(room);
      if (card) revealed.push(card);
    }
    const extraNeeded = revealed.filter(
      (c) => c === 'locomotive' || (payColor !== null && c === payColor),
    ).length;

    // Discard revealed tunnel cards
    room.discardPile.push(...revealed);
    maintainFaceUpCards(room);

    if (extraNeeded === 0) {
      spendPayment(room, active, payColor, chosen.colorCount, chosen.locoCount);
      active.trainsRemaining -= route.length;
      room.state.claimedRoutes[route.id] = active.id;
      const pts = TTR_ROUTE_POINTS[route.length] ?? route.length;
      pushLog(room, {
        type: 'tunnel',
        playerName: active.name,
        playerColor: active.color,
        message: `${active.name} buduje tunel ${c1} – ${c2} (+${pts} pkt, brak dopłaty).`,
      });
      advanceTurn(room);
      return { ok: true };
    }

    const extraAvailColor = payColor ? active.hand[payColor] - chosen.colorCount : 0;
    const extraAvailLoco = active.hand.locomotive - chosen.locoCount;
    const canAffordExtra = extraAvailColor + extraAvailLoco >= extraNeeded;

    if (!canAffordExtra) {
      pushLog(room, {
        type: 'tunnel',
        playerName: active.name,
        playerColor: active.color,
        message: `${active.name} próbuje zbudować tunel ${c1} – ${c2}, ale brakuje ${extraNeeded} dodatkowych kart — próba nieudana!`,
      });
      sendToast(room, `Tunel wymaga +${extraNeeded} kart — próba nieudana!`, 'bad');
      advanceTurn(room);
      return { ok: true };
    }

    room.state.pendingTunnel = {
      routeId: route.id,
      payColor,
      baseColorCards: chosen.colorCount,
      baseLocomotives: chosen.locoCount,
      revealedCards: revealed,
      extraNeeded,
      canAffordExtra,
    };
    room.state.phase = 'tunnel_confirm';
    pushLog(room, {
      type: 'tunnel',
      playerName: active.name,
      playerColor: active.color,
      message: `Tunel ${c1} – ${c2}: odkryto 3 karty, dopłata wynosi +${extraNeeded}.`,
    });
    broadcastCastsAndBots(room);
    return { ok: true };
  }

  // Normal or Ferry route
  spendPayment(room, active, payColor, chosen.colorCount, chosen.locoCount);
  active.trainsRemaining -= route.length;
  room.state.claimedRoutes[route.id] = active.id;
  const pts = TTR_ROUTE_POINTS[route.length] ?? route.length;

  pushLog(room, {
    type: 'claim',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} buduje połączenie ${c1} – ${c2} (dł. ${route.length}, +${pts} pkt).`,
  });
  advanceTurn(room);
  return { ok: true };
}

function executeResolveTunnel(
  room: InternalTtrRoom,
  playerId: string,
  payExtra: boolean,
): { ok: boolean; error?: string } {
  const active = room.state.players[room.state.currentTurnIndex];
  const pending = room.state.pendingTunnel;
  if (!active || active.id !== playerId || room.state.phase !== 'tunnel_confirm' || !pending) {
    return { ok: false, error: 'Brak aktywnego tunelu do rozstrzygnięcia.' };
  }
  const route = TTR_ROUTE_BY_ID[pending.routeId];
  if (!route) return { ok: false, error: 'Błąd trasy.' };

  const c1 = TTR_CITY_BY_ID[route.from]?.name ?? route.from;
  const c2 = TTR_CITY_BY_ID[route.to]?.name ?? route.to;

  if (!payExtra || !pending.canAffordExtra) {
    pushLog(room, {
      type: 'tunnel',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} rezygnuje z budowy tunelu ${c1} – ${c2} i zachowuje swoje karty.`,
    });
    room.state.pendingTunnel = null;
    advanceTurn(room);
    return { ok: true };
  }

  // Spend base + extra (color cards first, then locomotives)
  spendPayment(room, active, pending.payColor, pending.baseColorCards, pending.baseLocomotives);
  let remaining = pending.extraNeeded;
  if (pending.payColor && remaining > 0) {
    const takeCol = Math.min(remaining, active.hand[pending.payColor]);
    spendPayment(room, active, pending.payColor, takeCol, 0);
    remaining -= takeCol;
  }
  if (remaining > 0) {
    spendPayment(room, active, null, 0, remaining);
  }

  active.trainsRemaining -= route.length;
  room.state.claimedRoutes[route.id] = active.id;
  room.state.pendingTunnel = null;
  const pts = TTR_ROUTE_POINTS[route.length] ?? route.length;

  pushLog(room, {
    type: 'tunnel',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} dopłaca +${pending.extraNeeded} kart i kończy tunel ${c1} – ${c2} (+${pts} pkt)!`,
  });
  advanceTurn(room);
  return { ok: true };
}

function executeDrawTickets(room: InternalTtrRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz dobrać biletów.' };
  }
  if (room.regularTicketDeck.length === 0) {
    return { ok: false, error: 'Talia biletów tras jest pusta.' };
  }
  const drawn: TtrTicket[] = [];
  for (let i = 0; i < 3; i++) {
    const t = room.regularTicketDeck.pop();
    if (t) drawn.push(t);
  }
  active.pendingTickets = drawn;
  room.state.phase = 'choosing_tickets';
  broadcastCastsAndBots(room);
  return { ok: true };
}

function executeKeepTickets(
  room: InternalTtrRoom,
  playerId: string,
  ticketIds: string[],
): { ok: boolean; error?: string } {
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId || room.state.phase !== 'choosing_tickets') {
    return { ok: false, error: 'Nie wybierasz teraz biletów.' };
  }
  const kept = active.pendingTickets.filter((t) => ticketIds.includes(t.id));
  if (kept.length < 1) {
    return { ok: false, error: 'Musisz zatrzymać co najmniej 1 bilet!' };
  }
  const rejected = active.pendingTickets.filter((t) => !ticketIds.includes(t.id));
  active.tickets.push(...kept);
  active.pendingTickets = [];
  // Official rule: rejected tickets go to the bottom of the ticket deck
  room.regularTicketDeck.unshift(...rejected);

  pushLog(room, {
    type: 'ticket',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} dobiera ${kept.length} ${kept.length === 1 ? 'nowy bilet' : 'nowe bilety'} trasy.`,
  });
  advanceTurn(room);
  return { ok: true };
}

function executeBuildStation(
  room: InternalTtrRoom,
  playerId: string,
  cityId: string,
  payColor: TtrTrainColor | null,
  locoCount: number,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || active.id !== playerId || room.state.phase !== 'action') {
    return { ok: false, error: 'Nie możesz teraz zbudować dworca.' };
  }
  if (!TTR_CITY_BY_ID[cityId]) return { ok: false, error: 'Nieznane miasto.' };
  if (room.state.stations[cityId]) return { ok: false, error: 'W tym mieście stoi już dworzec.' };
  if (active.stationsRemaining <= 0) return { ok: false, error: 'Wykorzystałeś już wszystkie 3 dworce.' };

  const builtCount = TTR_INITIAL_STATIONS - active.stationsRemaining;
  const opts = getStationPaymentOptions(builtCount, active.hand);
  const chosen = opts.find((o) => o.payColor === payColor && o.locoCount === locoCount);
  if (!chosen) return { ok: false, error: 'Brak odpowiednich kart na budowę dworca.' };

  spendPayment(room, active, payColor, chosen.colorCount, chosen.locoCount);
  active.stationsRemaining -= 1;
  room.state.stations[cityId] = active.id;

  pushLog(room, {
    type: 'station',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} buduje dworzec w mieście ${TTR_CITY_BY_ID[cityId].name}.`,
  });
  advanceTurn(room);
  return { ok: true };
}

/* ==================== SMART BOT AI ==================== */

function botPickInitialTickets(room: InternalTtrRoom, bot: TtrPlayerState) {
  // Keep 2 or 3 tickets that share common endpoints or aren't super conflicting
  const sorted = [...bot.pendingTickets].sort((a, b) => a.points - b.points);
  const kept = sorted.slice(0, 2).map((t) => t.id);
  executeKeepInitialTickets(room, bot.id, kept);
}

function runTtrBotStep(room: InternalTtrRoom) {
  if (room.state.paused || room.state.status !== 'playing') return;

  if (room.state.phase === 'initial_tickets') {
    for (const p of room.state.players) {
      if (p.isBot && !p.initialTicketsDone) {
        botPickInitialTickets(room, p);
      }
    }
    return;
  }

  const bot = room.state.players[room.state.currentTurnIndex];
  if (!bot || !bot.isBot) return;

  if (room.state.phase === 'tunnel_confirm' && room.state.pendingTunnel) {
    executeResolveTunnel(room, bot.id, room.state.pendingTunnel.canAffordExtra);
    return;
  }

  if (room.state.phase === 'choosing_tickets') {
    const best = [...bot.pendingTickets].sort((a, b) => a.points - b.points)[0];
    if (best) executeKeepTickets(room, bot.id, [best.id]);
    return;
  }

  if (room.state.phase === 'drawing_second_card') {
    const nonLocos = room.state.faceUpCards
      .map((c, idx) => ({ c, idx }))
      .filter((x) => x.c !== 'locomotive');
    if (nonLocos.length > 0 && crypto.randomInt(100) < 60) {
      const pick = nonLocos[crypto.randomInt(nonLocos.length)];
      executeDrawFaceUp(room, bot.id, pick.idx);
    } else if (room.drawDeck.length > 0 || room.discardPile.length > 0) {
      executeDrawBlind(room, bot.id);
    } else if (nonLocos.length > 0) {
      executeDrawFaceUp(room, bot.id, nonLocos[0].idx);
    } else {
      advanceTurn(room);
    }
    return;
  }

  if (room.state.phase === 'action') {
    // 1. Collect target routes needed for uncompleted tickets
    const ownRoutes = Object.entries(room.state.claimedRoutes)
      .filter(([, owner]) => owner === bot.id)
      .map(([id]) => id);
    const neededRouteIds = new Set<string>();
    const neededColors = new Set<TtrCardColor>();

    for (const t of bot.tickets) {
      if (areCitiesConnected(ownRoutes, t.from, t.to)) continue;
      const path = findBestPathForTicket(room.state.claimedRoutes, bot.id, room.state.players.length, t.from, t.to);
      if (path) {
        for (const rId of path.routeIds) {
          neededRouteIds.add(rId);
          const r = TTR_ROUTE_BY_ID[rId];
          if (r && r.color !== 'gray') neededColors.add(r.color);
        }
      }
    }

    // 2. Try claiming a needed route first
    const candidateIds = [
      ...Array.from(neededRouteIds),
      ...TTR_ROUTES.map((r) => r.id),
    ];
    for (const rId of candidateIds) {
      const r = TTR_ROUTE_BY_ID[rId];
      if (!r) continue;
      if (!canClaimRouteLocation(r, room.state.claimedRoutes, bot.id, room.state.players.length)) continue;
      if (bot.trainsRemaining < r.length) continue;

      const isNeeded = neededRouteIds.has(rId);
      // Only claim random non-ticket routes when hand has >= 7 cards or route length >= 4
      if (!isNeeded && totalHandCards(bot.hand) < 7 && r.length < 4 && bot.trainsRemaining > 12) continue;

      const opts = getValidPaymentOptions(r, bot.hand);
      if (opts.length > 0) {
        // Pick option using minimal locomotives
        opts.sort((a, b) => a.locoCount - b.locoCount);
        executeClaimRoute(room, bot.id, r.id, opts[0].payColor, opts[0].locoCount);
        return;
      }
    }

    // 3. Draw tickets if all current tickets are already done and plenty of trains left
    const allDone = bot.tickets.every((t) => areCitiesConnected(ownRoutes, t.from, t.to));
    if (allDone && bot.trainsRemaining >= 16 && room.regularTicketDeck.length >= 3 && crypto.randomInt(100) < 45) {
      executeDrawTickets(room, bot.id);
      return;
    }

    // 4. Draw cards (prefer matching face-up needed color or loco)
    const wantedSlot = room.state.faceUpCards.findIndex((c) => neededColors.has(c));
    if (wantedSlot >= 0) {
      executeDrawFaceUp(room, bot.id, wantedSlot);
      return;
    }
    const locoSlot = room.state.faceUpCards.findIndex((c) => c === 'locomotive');
    if (locoSlot >= 0 && crypto.randomInt(100) < 35) {
      executeDrawFaceUp(room, bot.id, locoSlot);
      return;
    }
    if (room.drawDeck.length > 0 || room.discardPile.length > 0) {
      executeDrawBlind(room, bot.id);
      return;
    }
    if (room.state.faceUpCards.length > 0) {
      executeDrawFaceUp(room, bot.id, 0);
      return;
    }
    advanceTurn(room);
  }
}

function scheduleTtrBot(room: InternalTtrRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.paused || room.state.status !== 'playing' || room.state.phase === 'initial_tickets') return;
  const active = room.state.players[room.state.currentTurnIndex];
  if (!active || !active.isBot) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    runTtrBotStep(room);
  }, 700);
}

/* ==================== PUBLIC API / WS HANDLERS ==================== */

export function getPublicTtrRooms(): TtrRoomSummary[] {
  const list: TtrRoomSummary[] = [];
  for (const room of ttrRooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    list.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.filter((s) => s.connected).length,
      maxPlayers: room.state.settings.maxPlayers,
      status: room.state.status,
    });
  }
  return list;
}

export function attachTtrClient(conn: TtrClientConn) {
  ttrClients.add(conn);
}

export function detachTtrClient(conn: TtrClientConn) {
  ttrClients.delete(conn);
  if (conn.roomCode && conn.sessionId) {
    const room = ttrRooms.get(conn.roomCode);
    if (room) {
      const p = room.state.players.find((pl) => pl.id === conn.sessionId);
      const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
      if (p) p.connected = false;
      if (s) s.connected = false;
      broadcastTtrRoom(room);
    }
  }
}

export function handleTtrMessage(conn: TtrClientConn, msg: TtrClientMessage): boolean {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = ttrRooms.get(code);
    if (!room) return false;
    const sessionId = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
    const cleanName = String(msg.playerName || 'Kolejarz').trim().slice(0, 22) || 'Kolejarz';

    const existing = room.state.players.find((p) => p.id === sessionId);
    if (existing) {
      existing.connected = true;
      existing.name = cleanName;
      conn.isSpectator = false;
    } else if (room.state.status === 'lobby' && room.state.players.length < room.state.settings.maxPlayers) {
      const isHost = room.state.players.length === 0 || !room.state.players.some((p) => p.isHost && !p.isBot);
      const color = TTR_PLAYER_COLORS[room.state.players.length % TTR_PLAYER_COLORS.length].hex;
      room.state.players.push({
        id: sessionId,
        name: cleanName,
        color,
        isBot: false,
        isHost,
        connected: true,
        trainsRemaining: TTR_INITIAL_TRAINS,
        stationsRemaining: TTR_INITIAL_STATIONS,
        routePoints: 0,
        hand: createEmptyTtrHand(),
        cardCount: 0,
        tickets: [],
        ticketCount: 0,
        pendingTickets: [],
        initialTicketsDone: false,
        longestPathLength: 0,
        hasEuropeanExpress: false,
        ticketScores: [],
        stationBonus: 0,
        expressBonus: 0,
        finalScore: 0,
        joinedAt: Date.now(),
      });
      conn.isSpectator = false;
      pushLog(room, { type: 'info', playerName: cleanName, playerColor: color, message: `${cleanName} wsiada do pociągu.` });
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
    broadcastTtrRoom(room);
    return true;
  }

  if (!conn.roomCode || !conn.sessionId) return false;
  const room = ttrRooms.get(conn.roomCode);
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
      broadcastTtrRoom(room);
      return true;
    }
    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      room.state.settings = sanitizeTtrSettings(msg.settings, room.state.settings);
      broadcastTtrRoom(room);
      return true;
    }
    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      if (room.state.players.length >= room.state.settings.maxPlayers) {
        sendJson(conn.ws, { type: 'game:toast', message: 'Stół jest pełny.', tone: 'warn' });
        return true;
      }
      const used = new Set(room.state.players.map((p) => p.name));
      const botName = TTR_BOT_NAMES.find((n) => !used.has(n)) ?? `Bot ${room.state.players.length + 1}`;
      const color = TTR_PLAYER_COLORS[room.state.players.length % TTR_PLAYER_COLORS.length].hex;
      room.state.players.push({
        id: makeId('tbot'),
        name: botName,
        color,
        isBot: true,
        isHost: false,
        connected: true,
        trainsRemaining: TTR_INITIAL_TRAINS,
        stationsRemaining: TTR_INITIAL_STATIONS,
        routePoints: 0,
        hand: createEmptyTtrHand(),
        cardCount: 0,
        tickets: [],
        ticketCount: 0,
        pendingTickets: [],
        initialTicketsDone: false,
        longestPathLength: 0,
        hasEuropeanExpress: false,
        ticketScores: [],
        stationBonus: 0,
        expressBonus: 0,
        finalScore: 0,
        joinedAt: Date.now(),
      });
      broadcastTtrRoom(room);
      return true;
    }
    case 'room:removeBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return true;
      room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastTtrRoom(room);
      return true;
    }
    case 'room:kickPlayer': {
      if (!player?.isHost || room.state.status !== 'lobby' || msg.playerId === conn.sessionId) return true;
      room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
      for (const c of ttrClients) {
        if (c.roomCode === room.state.code && c.sessionId === msg.playerId) {
          c.roomCode = null;
          sendJson(c.ws, { type: 'room:kicked' });
        }
      }
      broadcastTtrRoom(room);
      return true;
    }
    case 'room:transferHost': {
      if (!player?.isHost) return true;
      const target = room.state.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return true;
      room.state.players.forEach((p) => {
        p.isHost = p.id === target.id;
      });
      broadcastTtrRoom(room);
      return true;
    }
    case 'game:start':
    case 'game:restart': {
      if (!player?.isHost) return true;
      const res = startTtrGame(room);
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
        scheduleTtrBot(room);
      }
      broadcastTtrRoom(room);
      return true;
    }
    case 'ttr:keepInitialTickets': {
      if (conn.isSpectator) return true;
      const res = executeKeepInitialTickets(room, conn.sessionId, msg.ticketIds ?? []);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd wyboru.', tone: 'warn' });
      return true;
    }
    case 'ttr:drawFaceUp': {
      if (conn.isSpectator) return true;
      const res = executeDrawFaceUp(room, conn.sessionId, msg.slotIndex);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd dobierania.', tone: 'warn' });
      return true;
    }
    case 'ttr:drawBlind': {
      if (conn.isSpectator) return true;
      const res = executeDrawBlind(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd dobierania.', tone: 'warn' });
      return true;
    }
    case 'ttr:claimRoute': {
      if (conn.isSpectator) return true;
      const res = executeClaimRoute(room, conn.sessionId, msg.routeId, msg.payColor, msg.locoCount);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można zająć trasy.', tone: 'warn' });
      return true;
    }
    case 'ttr:resolveTunnel': {
      if (conn.isSpectator) return true;
      const res = executeResolveTunnel(room, conn.sessionId, Boolean(msg.payExtra));
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd tunelu.', tone: 'warn' });
      return true;
    }
    case 'ttr:drawTickets': {
      if (conn.isSpectator) return true;
      const res = executeDrawTickets(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd dobierania biletów.', tone: 'warn' });
      return true;
    }
    case 'ttr:keepTickets': {
      if (conn.isSpectator) return true;
      const res = executeKeepTickets(room, conn.sessionId, msg.ticketIds ?? []);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd wyboru biletów.', tone: 'warn' });
      return true;
    }
    case 'ttr:buildStation': {
      if (conn.isSpectator) return true;
      const res = executeBuildStation(room, conn.sessionId, msg.cityId, msg.payColor, msg.locoCount);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można zbudować dworca.', tone: 'warn' });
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
      broadcastTtrRoom(room);
      return true;
    }
    case 'chat:react': {
      const senderName = player?.name ?? spectator?.name;
      if (!senderName) return true;
      const rx = TTR_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx) return true;
      for (const c of ttrClients) {
        if (c.roomCode === room.state.code) {
          sendJson(c.ws, {
            type: 'ttr:reaction',
            reaction: {
              id: makeId('trx'),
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

export function tickTtrRooms(now: number) {
  for (const [code, room] of ttrRooms.entries()) {
    const hasHuman =
      room.state.players.some((p) => !p.isBot && p.connected) ||
      room.state.spectators.some((s) => s.connected);
    if (!hasHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
      clearTimers(room);
      ttrRooms.delete(code);
      continue;
    }

    if (room.state.status !== 'playing' || room.state.paused) continue;
    if (room.state.turnDeadline && now >= room.state.turnDeadline) {
      const active = room.state.players[room.state.currentTurnIndex];
      if (active && !active.isBot && room.state.phase === 'action') {
        if (room.drawDeck.length > 0 || room.discardPile.length > 0) {
          executeDrawBlind(room, active.id);
        } else {
          advanceTurn(room);
        }
      }
    }
  }
}
