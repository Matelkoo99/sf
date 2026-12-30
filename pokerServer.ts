import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  DEFAULT_POKER_SETTINGS,
  POKER_AVATARS,
  POKER_QUICK_REACTIONS,
  POKER_RANK_LABEL,
  PokerActionType,
  PokerCard,
  PokerHandEval,
  PokerPlayerState,
  PokerRank,
  PokerRoomState,
  PokerRoomSummary,
  PokerServerMessage,
  PokerClientMessage,
  PokerSettings,
  PokerSidePot,
  PokerSuit,
  PokerTableTheme,
  compareHandScores,
  evaluateBestHand,
  formatChipsShort,
} from './shared/pokerTypes.ts';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = [
  'Kasia VIP',
  'Marek Bluff',
  'Zofia Ace',
  'Tomek Shark',
  'Ania Royal',
  'Piotr All-In',
  'Ewa Lucky',
];

const SUITS: PokerSuit[] = ['s', 'h', 'd', 'c'];
const RANKS: PokerRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const VALID_THEMES: PokerTableTheme[] = ['emerald', 'crimson', 'navy'];
const SHOWDOWN_DURATION_MS = 6800;

export interface PokerClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalPokerPlayer {
  id: string;
  name: string;
  avatarEmoji: string;
  color: string;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
  seatIndex: number;
  chips: number;
  bet: number;
  totalContributed: number;
  folded: boolean;
  allIn: boolean;
  busted: boolean;
  sittingOut: boolean;
  actedThisRound: boolean;
  lastAction: PokerActionType | null;
  lastActionAmount: number;
  holeCards: PokerCard[];
  revealedHand: PokerHandEval | null;
  wonAmount: number;
  isWinner: boolean;
}

interface InternalPokerRoom {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: PokerSettings;
  handNumber: number;
  phase: PokerRoomState['phase'];
  deck: PokerCard[];
  communityCards: PokerCard[];
  dealerIndex: number;
  sbPlayerId: string | null;
  bbPlayerId: string | null;
  currentPlayerId: string | null;
  currentBet: number;
  minRaise: number;
  lastAggressorId: string | null;
  players: InternalPokerPlayer[];
  dealerMessage: string;
  dealerMood: PokerRoomState['dealerMood'];
  lastAction: PokerRoomState['lastAction'];
  winnerIds: string[];
  showdownUntil: number | null;
  turnDeadline: number | null;
  actionSeq: number;
  logSeq: number;
  log: PokerRoomState['log'];
  chat: PokerRoomState['chat'];
  botTimer: NodeJS.Timeout | null;
  lastActivityAt: number;
}

export const pokerRooms = new Map<string, InternalPokerRoom>();
const pokerClients = new Set<PokerClientConn>();

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function makeId(prefix = 'pk'): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomInt(100000).toString(36)}`;
}

function generateRoomCode(isTaken: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'P';
    for (let j = 0; j < 4; j++) code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    if (!pokerRooms.has(code) && !isTaken(code)) return code;
  }
  return `P${crypto.randomInt(1000, 9999)}`;
}

function makeDeck(): PokerCard[] {
  const deck: PokerCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sanitizePokerSettings(
  partial?: Partial<PokerSettings>,
  fallback = DEFAULT_POKER_SETTINGS,
): PokerSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 6, 2, 8);
  const allowedStacks = [1000, 2000, 5000, 10000];
  const rawStack = Number(partial?.startingStack ?? fallback.startingStack);
  const startingStack = allowedStacks.includes(rawStack) ? rawStack : fallback.startingStack;
  const allowedBlinds = [10, 25, 50, 100];
  const rawBlind = Number(partial?.smallBlind ?? fallback.smallBlind);
  const smallBlind = allowedBlinds.includes(rawBlind) ? rawBlind : fallback.smallBlind;
  const allowedTimers = [0, 20, 30, 45, 60];
  const rawTimer = Number(partial?.turnTimerSeconds ?? fallback.turnTimerSeconds);
  const turnTimerSeconds = allowedTimers.includes(rawTimer) ? rawTimer : fallback.turnTimerSeconds;
  const rawTheme = partial?.tableTheme ?? fallback.tableTheme;
  const tableTheme: PokerTableTheme = VALID_THEMES.includes(rawTheme) ? rawTheme : fallback.tableTheme;
  return {
    maxPlayers,
    startingStack,
    smallBlind,
    turnTimerSeconds,
    tableTheme,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

function pushLog(
  room: InternalPokerRoom,
  tone: PokerRoomState['log'][number]['tone'],
  text: string,
) {
  room.logSeq += 1;
  room.log.push({ id: room.logSeq, tone, text });
  if (room.log.length > 60) room.log.shift();
}

function pickAvatar(room: InternalPokerRoom): { emoji: string; color: string } {
  const used = new Set(room.players.map((p) => p.avatarEmoji));
  return POKER_AVATARS.find((a) => !used.has(a.emoji)) ?? POKER_AVATARS[room.players.length % POKER_AVATARS.length];
}

function pickSeatIndex(room: InternalPokerRoom): number {
  const used = new Set(room.players.map((p) => p.seatIndex));
  for (let i = 0; i < room.settings.maxPlayers; i++) {
    if (!used.has(i)) return i;
  }
  return room.players.length;
}

function bigBlindOf(room: InternalPokerRoom): number {
  return room.settings.smallBlind * 2;
}

function computeSidePots(players: InternalPokerPlayer[]): { total: number; sidePots: PokerSidePot[] } {
  const contributors = players.filter((p) => p.totalContributed > 0);
  const total = contributors.reduce((acc, p) => acc + p.totalContributed, 0);
  if (contributors.length === 0) return { total: 0, sidePots: [] };

  const levels = Array.from(new Set(contributors.map((p) => p.totalContributed))).sort((a, b) => a - b);
  const sidePots: PokerSidePot[] = [];
  let prev = 0;
  for (const level of levels) {
    const slice = level - prev;
    if (slice <= 0) continue;
    const inTier = contributors.filter((p) => p.totalContributed >= level);
    const amount = slice * inTier.length;
    const eligibleIds = inTier.filter((p) => !p.folded).map((p) => p.id);
    if (amount > 0) {
      sidePots.push({ amount, eligibleIds });
    }
    prev = level;
  }
  return { total, sidePots };
}

function sendJson(ws: WebSocket, msg: PokerServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function buildStateForViewer(room: InternalPokerRoom, viewerId: string): PokerRoomState {
  const { total, sidePots } = computeSidePots(room.players);
  const revealAll = room.phase === 'showdown' || room.status === 'finished';

  const players: PokerPlayerState[] = room.players.map((p) => {
    const isSelf = p.id === viewerId;
    const showCards = isSelf || (revealAll && !p.folded && p.holeCards.length > 0 && room.players.filter((x) => !x.folded && x.holeCards.length > 0).length > 1);
    return {
      id: p.id,
      name: p.name,
      avatarEmoji: p.avatarEmoji,
      color: p.color,
      isHost: p.isHost,
      isBot: p.isBot,
      connected: p.connected,
      seatIndex: p.seatIndex,
      chips: p.chips,
      bet: p.bet,
      totalContributed: p.totalContributed,
      folded: p.folded,
      allIn: p.allIn,
      busted: p.busted,
      sittingOut: p.sittingOut,
      actedThisRound: p.actedThisRound,
      lastAction: p.lastAction,
      lastActionAmount: p.lastActionAmount,
      holeCards: showCards && p.holeCards.length > 0 ? p.holeCards : null,
      cardCount: p.holeCards.length,
      revealedHand: p.revealedHand,
      wonAmount: p.wonAmount,
      isWinner: p.isWinner,
    };
  });

  return {
    code: room.code,
    status: room.status,
    settings: room.settings,
    handNumber: room.handNumber,
    phase: room.phase,
    dealerIndex: room.dealerIndex,
    sbPlayerId: room.sbPlayerId,
    bbPlayerId: room.bbPlayerId,
    currentPlayerId: room.currentPlayerId,
    communityCards: room.communityCards,
    pot: total,
    sidePots,
    currentBet: room.currentBet,
    minRaise: room.minRaise,
    players,
    dealerName: 'Liam',
    dealerMessage: room.dealerMessage,
    dealerMood: room.dealerMood,
    lastAction: room.lastAction,
    winnerIds: room.winnerIds,
    showdownUntil: room.showdownUntil,
    turnDeadline: room.turnDeadline,
    log: room.log,
    chat: room.chat,
  };
}

function broadcastRoom(room: InternalPokerRoom) {
  room.lastActivityAt = Date.now();
  for (const conn of pokerClients) {
    if (conn.roomCode !== room.code) continue;
    const youId = conn.sessionId ?? '';
    sendJson(conn.ws, {
      type: 'poker:state',
      state: buildStateForViewer(room, youId),
      youId,
      isSpectator: conn.isSpectator,
    });
  }
}

function clearBotTimer(room: InternalPokerRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function activeInHand(room: InternalPokerRoom): InternalPokerPlayer[] {
  return room.players.filter((p) => !p.folded && !p.busted && !p.sittingOut && p.holeCards.length === 2);
}

function canStillAct(room: InternalPokerRoom): InternalPokerPlayer[] {
  return activeInHand(room).filter((p) => !p.allIn && p.chips > 0);
}

function nextIndexWhere(
  players: InternalPokerPlayer[],
  startIdx: number,
  pred: (p: InternalPokerPlayer) => boolean,
): number {
  const n = players.length;
  if (n === 0) return -1;
  for (let step = 1; step <= n; step++) {
    const idx = (startIdx + step) % n;
    if (pred(players[idx])) return idx;
  }
  return -1;
}

function setTurnTimer(room: InternalPokerRoom) {
  if (room.settings.turnTimerSeconds > 0 && room.currentPlayerId && room.phase !== 'showdown') {
    room.turnDeadline = Date.now() + room.settings.turnTimerSeconds * 1000;
  } else {
    room.turnDeadline = null;
  }
}

function postForcedBet(
  room: InternalPokerRoom,
  player: InternalPokerPlayer,
  amount: number,
  type: 'sb' | 'bb',
) {
  const actual = Math.min(player.chips, amount);
  player.chips -= actual;
  player.bet += actual;
  player.totalContributed += actual;
  if (player.chips === 0) player.allIn = true;
  player.lastAction = type;
  player.lastActionAmount = actual;
  room.actionSeq += 1;
  room.lastAction = {
    id: room.actionSeq,
    playerId: player.id,
    playerName: player.name,
    type,
    amount: actual,
    street: 'preflop',
  };
}

function startNewHand(room: InternalPokerRoom) {
  clearBotTimer(room);
  const eligible = room.players.filter((p) => !p.busted && p.chips > 0);
  if (eligible.length < 2) {
    room.status = 'finished';
    room.phase = 'showdown';
    room.currentPlayerId = null;
    room.showdownUntil = null;
    room.turnDeadline = null;
    const champ = eligible[0];
    room.dealerMessage = champ
      ? `Koniec turnieju! ${champ.name} zgarnia wszystkie żetony przy stole!`
      : 'Koniec gry!';
    room.dealerMood = 'win';
    broadcastRoom(room);
    return;
  }

  room.status = 'playing';
  room.handNumber += 1;
  room.deck = makeDeck();
  room.communityCards = [];
  room.winnerIds = [];
  room.showdownUntil = null;
  room.lastAggressorId = null;

  for (const p of room.players) {
    p.bet = 0;
    p.totalContributed = 0;
    p.folded = false;
    p.allIn = false;
    p.actedThisRound = false;
    p.lastAction = null;
    p.lastActionAmount = 0;
    p.holeCards = [];
    p.revealedHand = null;
    p.wonAmount = 0;
    p.isWinner = false;
    p.sittingOut = p.busted || p.chips <= 0;
  }

  // Advance dealer button
  const nextDealerIdx = nextIndexWhere(room.players, room.dealerIndex, (p) => !p.sittingOut);
  room.dealerIndex = nextDealerIdx >= 0 ? nextDealerIdx : 0;

  const activeCount = eligible.length;
  const sbIdx =
    activeCount === 2
      ? room.dealerIndex
      : nextIndexWhere(room.players, room.dealerIndex, (p) => !p.sittingOut);
  const bbIdx = nextIndexWhere(room.players, sbIdx, (p) => !p.sittingOut);

  const sbPlayer = room.players[sbIdx];
  const bbPlayer = room.players[bbIdx];
  room.sbPlayerId = sbPlayer?.id ?? null;
  room.bbPlayerId = bbPlayer?.id ?? null;

  // Deal 2 hole cards to each active player
  for (let r = 0; r < 2; r++) {
    for (const p of room.players) {
      if (!p.sittingOut) {
        const card = room.deck.pop();
        if (card) p.holeCards.push(card);
      }
    }
  }

  room.phase = 'preflop';
  const bb = bigBlindOf(room);
  room.currentBet = bb;
  room.minRaise = bb;

  if (sbPlayer) postForcedBet(room, sbPlayer, room.settings.smallBlind, 'sb');
  if (bbPlayer) postForcedBet(room, bbPlayer, bb, 'bb');

  const firstToActIdx = nextIndexWhere(room.players, bbIdx, (p) => !p.sittingOut && !p.allIn);
  room.currentPlayerId = firstToActIdx >= 0 ? room.players[firstToActIdx].id : null;
  room.dealerMood = 'deal';
  room.dealerMessage =
    room.handNumber === 1
      ? 'Witamy przy stole VIP! Karty rozdane — powodzenia!'
      : `Rozdanie #${room.handNumber}. Karty na stole, blindy ${room.settings.smallBlind}/${bb}!`;
  pushLog(
    room,
    'info',
    `— Rozdanie #${room.handNumber} · Blindy ${room.settings.smallBlind}/${bb} (D: ${room.players[room.dealerIndex]?.name})`,
  );

  setTurnTimer(room);
  broadcastRoom(room);

  if (!room.currentPlayerId || canStillAct(room).length <= 1) {
    advanceStreetOrShowdown(room);
  } else {
    scheduleBotIfNeeded(room);
  }
}

function finishByFold(room: InternalPokerRoom, winner: InternalPokerPlayer) {
  clearBotTimer(room);
  const { total } = computeSidePots(room.players);
  winner.chips += total;
  winner.wonAmount = total;
  winner.isWinner = true;
  room.winnerIds = [winner.id];
  room.phase = 'showdown';
  room.currentPlayerId = null;
  room.turnDeadline = null;
  room.showdownUntil = Date.now() + 4200;
  room.dealerMood = 'win';
  room.dealerMessage = `Wszyscy spasowali — ${winner.name} zgarnia pulę ${formatChipsShort(total)}!`;
  room.actionSeq += 1;
  room.lastAction = {
    id: room.actionSeq,
    playerId: winner.id,
    playerName: winner.name,
    type: 'win',
    amount: total,
    street: 'showdown',
  };
  pushLog(room, 'good', `${winner.name} wygrywa pulę ${formatChipsShort(total)} (pozostali spasowali).`);

  for (const p of room.players) {
    if (p.chips <= 0) p.busted = true;
  }
  broadcastRoom(room);
}

function resolveShowdown(room: InternalPokerRoom) {
  clearBotTimer(room);
  room.phase = 'showdown';
  room.currentPlayerId = null;
  room.turnDeadline = null;

  // Complete remaining board cards if someone went all-in early
  while (room.communityCards.length < 5) {
    const card = room.deck.pop();
    if (card) room.communityCards.push(card);
  }

  const contenders = activeInHand(room);
  for (const p of contenders) {
    p.revealedHand = evaluateBestHand([...p.holeCards, ...room.communityCards]);
  }

  const { sidePots } = computeSidePots(room.players);
  const winnerSet = new Set<string>();
  const winMessages: string[] = [];

  for (const sp of sidePots) {
    const eligible = contenders.filter((p) => sp.eligibleIds.includes(p.id) && p.revealedHand);
    if (eligible.length === 0) continue;

    let best = eligible[0].revealedHand!;
    for (const p of eligible) {
      if (compareHandScores(p.revealedHand!, best) > 0) best = p.revealedHand!;
    }
    const winners = eligible.filter((p) => compareHandScores(p.revealedHand!, best) === 0);
    const share = Math.floor(sp.amount / winners.length);
    let rem = sp.amount - share * winners.length;

    for (const w of winners) {
      const gain = share + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      w.chips += gain;
      w.wonAmount += gain;
      w.isWinner = true;
      winnerSet.add(w.id);
    }

    if (winners.length === 1) {
      winMessages.push(
        `${winners[0].name} (${winners[0].revealedHand?.label}) zgarnia ${formatChipsShort(sp.amount)}!`,
      );
    } else {
      winMessages.push(
        `Remis! ${winners.map((w) => w.name).join(' i ')} dzielą ${formatChipsShort(sp.amount)} (${best.label}).`,
      );
    }
  }

  room.winnerIds = Array.from(winnerSet);
  room.showdownUntil = Date.now() + SHOWDOWN_DURATION_MS;
  room.dealerMood = 'win';
  room.dealerMessage = winMessages[0] ?? 'Odkrycie kart!';

  const topWinner = contenders.find((p) => p.isWinner);
  if (topWinner) {
    room.actionSeq += 1;
    room.lastAction = {
      id: room.actionSeq,
      playerId: topWinner.id,
      playerName: topWinner.name,
      type: 'win',
      amount: topWinner.wonAmount,
      street: 'showdown',
    };
  }

  for (const m of winMessages) pushLog(room, 'good', m);
  for (const p of room.players) {
    if (p.chips <= 0) {
      p.busted = true;
      pushLog(room, 'warn', `${p.name} stracił wszystkie żetony.`);
    }
  }

  broadcastRoom(room);
}

function advanceStreetOrShowdown(room: InternalPokerRoom) {
  const alive = activeInHand(room);
  if (alive.length === 1) {
    finishByFold(room, alive[0]);
    return;
  }

  // Reset street bets
  for (const p of room.players) {
    p.bet = 0;
    p.actedThisRound = false;
    if (!p.folded && !p.allIn && !p.busted) p.lastAction = null;
  }
  room.currentBet = 0;
  room.minRaise = bigBlindOf(room);
  room.lastAggressorId = null;

  const dealCommunity = (count: number) => {
    room.deck.pop(); // burn card like a real casino!
    for (let i = 0; i < count; i++) {
      const c = room.deck.pop();
      if (c) room.communityCards.push(c);
    }
  };

  if (room.phase === 'preflop') {
    room.phase = 'flop';
    dealCommunity(3);
    room.dealerMood = 'deal';
    room.dealerMessage = 'Flop na stole! Zobaczmy pierwsze trzy karty wspólne.';
    pushLog(
      room,
      'info',
      `Flop: ${room.communityCards.map((c) => `${POKER_RANK_LABEL[c.rank]}${c.suit === 'h' ? '♥' : c.suit === 'd' ? '♦' : c.suit === 'c' ? '♣' : '♠'}`).join(' ')}`,
    );
  } else if (room.phase === 'flop') {
    room.phase = 'turn';
    dealCommunity(1);
    const c = room.communityCards[3];
    room.dealerMood = 'deal';
    room.dealerMessage = 'Czwarta karta — Turn! Stawka może wzrosnąć.';
    pushLog(
      room,
      'info',
      `Turn: ${POKER_RANK_LABEL[c.rank]}${c.suit === 'h' ? '♥' : c.suit === 'd' ? '♦' : c.suit === 'c' ? '♣' : '♠'}`,
    );
  } else if (room.phase === 'turn') {
    room.phase = 'river';
    dealCommunity(1);
    const c = room.communityCards[4];
    room.dealerMood = 'hype';
    room.dealerMessage = 'Ostatnia karta — River! Czas na decydujące zagrania!';
    pushLog(
      room,
      'info',
      `River: ${POKER_RANK_LABEL[c.rank]}${c.suit === 'h' ? '♥' : c.suit === 'd' ? '♦' : c.suit === 'c' ? '♣' : '♠'}`,
    );
  } else {
    resolveShowdown(room);
    return;
  }

  // If fewer than 2 players can still make decisions (all-in runout!), run straight to showdown
  const actionable = canStillAct(room);
  if (actionable.length <= 1) {
    room.currentPlayerId = null;
    room.turnDeadline = null;
    broadcastRoom(room);
    room.botTimer = setTimeout(() => {
      advanceStreetOrShowdown(room);
    }, 1150);
    return;
  }

  const firstIdx = nextIndexWhere(room.players, room.dealerIndex, (p) => !p.folded && !p.allIn && !p.busted && !p.sittingOut);
  room.currentPlayerId = firstIdx >= 0 ? room.players[firstIdx].id : null;
  setTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function isBettingRoundComplete(room: InternalPokerRoom): boolean {
  const alive = activeInHand(room);
  if (alive.length <= 1) return true;
  const pending = alive.filter((p) => !p.allIn && (!p.actedThisRound || p.bet < room.currentBet));
  return pending.length === 0;
}

function applyPlayerAction(
  room: InternalPokerRoom,
  player: InternalPokerPlayer,
  action: 'fold' | 'check' | 'call' | 'raise' | 'all_in',
  raiseTotal?: number,
): boolean {
  if (room.status !== 'playing' || room.phase === 'showdown') return false;
  if (room.currentPlayerId !== player.id) return false;
  if (player.folded || player.allIn || player.busted) return false;

  clearBotTimer(room);
  const toCall = Math.max(0, room.currentBet - player.bet);

  if (action === 'fold') {
    player.folded = true;
    player.actedThisRound = true;
    player.lastAction = 'fold';
    player.lastActionAmount = 0;
    room.dealerMood = 'calm';
    room.dealerMessage = `${player.name} pasuje karty.`;
    pushLog(room, 'info', `${player.name} pasuje.`);
    room.actionSeq += 1;
    room.lastAction = {
      id: room.actionSeq,
      playerId: player.id,
      playerName: player.name,
      type: 'fold',
      amount: 0,
      street: room.phase,
    };
  } else if (action === 'check') {
    if (toCall > 0) return false;
    player.actedThisRound = true;
    player.lastAction = 'check';
    player.lastActionAmount = 0;
    room.dealerMood = 'calm';
    room.dealerMessage = `${player.name} czeka.`;
    pushLog(room, 'info', `${player.name} czeka (check).`);
    room.actionSeq += 1;
    room.lastAction = {
      id: room.actionSeq,
      playerId: player.id,
      playerName: player.name,
      type: 'check',
      amount: 0,
      street: room.phase,
    };
  } else if (action === 'call') {
    const pay = Math.min(player.chips, toCall);
    player.chips -= pay;
    player.bet += pay;
    player.totalContributed += pay;
    player.actedThisRound = true;
    if (player.chips === 0) player.allIn = true;
    player.lastAction = player.allIn && pay < toCall ? 'all_in' : 'call';
    player.lastActionAmount = pay;
    room.dealerMood = pay > 0 ? 'calm' : 'calm';
    room.dealerMessage =
      pay === 0
        ? `${player.name} czeka.`
        : `${player.name} sprawdza ${formatChipsShort(pay)}.`;
    pushLog(
      room,
      'info',
      pay === 0 ? `${player.name} czeka.` : `${player.name} sprawdza (${formatChipsShort(pay)}).`,
    );
    room.actionSeq += 1;
    room.lastAction = {
      id: room.actionSeq,
      playerId: player.id,
      playerName: player.name,
      type: player.lastAction,
      amount: pay,
      street: room.phase,
    };
  } else if (action === 'raise' || action === 'all_in') {
    const maxTotal = player.bet + player.chips;
    let targetTotal = action === 'all_in' ? maxTotal : Math.floor(Number(raiseTotal ?? 0));
    const minLegalTotal = room.currentBet + room.minRaise;

    if (action === 'raise') {
      if (targetTotal < minLegalTotal && targetTotal < maxTotal) return false;
      targetTotal = Math.min(targetTotal, maxTotal);
    }

    const pay = Math.max(0, targetTotal - player.bet);
    if (pay === 0) return false;

    const raiseDelta = targetTotal - room.currentBet;
    player.chips -= pay;
    player.bet += pay;
    player.totalContributed += pay;
    player.actedThisRound = true;
    if (player.chips === 0) player.allIn = true;

    const isFullRaise = raiseDelta >= room.minRaise;
    if (targetTotal > room.currentBet) {
      if (isFullRaise) {
        room.minRaise = raiseDelta;
        // Re-open action for everyone else
        for (const p of room.players) {
          if (p.id !== player.id && !p.folded && !p.allIn && !p.busted) {
            p.actedThisRound = false;
          }
        }
      }
      room.currentBet = targetTotal;
      room.lastAggressorId = player.id;
    }

    const labelType: PokerActionType = player.allIn ? 'all_in' : 'raise';
    player.lastAction = labelType;
    player.lastActionAmount = targetTotal;
    room.dealerMood = player.allIn ? 'hype' : 'deal';
    room.dealerMessage = player.allIn
      ? `ALL-IN! ${player.name} wrzuca wszystko — ${formatChipsShort(targetTotal)}! 🔥`
      : `${player.name} podbija do ${formatChipsShort(targetTotal)}!`;
    pushLog(
      room,
      player.allIn ? 'warn' : 'info',
      player.allIn
        ? `ALL-IN! ${player.name} zagrywa za wszystko (${formatChipsShort(targetTotal)})!`
        : `${player.name} podbija do ${formatChipsShort(targetTotal)}.`,
    );
    room.actionSeq += 1;
    room.lastAction = {
      id: room.actionSeq,
      playerId: player.id,
      playerName: player.name,
      type: labelType,
      amount: pay,
      street: room.phase,
    };
  }

  const alive = activeInHand(room);
  if (alive.length === 1) {
    finishByFold(room, alive[0]);
    return true;
  }

  if (isBettingRoundComplete(room)) {
    advanceStreetOrShowdown(room);
    return true;
  }

  const curIdx = room.players.findIndex((p) => p.id === player.id);
  const nextIdx = nextIndexWhere(
    room.players,
    curIdx,
    (p) => !p.folded && !p.allIn && !p.busted && !p.sittingOut,
  );
  room.currentPlayerId = nextIdx >= 0 ? room.players[nextIdx].id : null;
  setTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return true;
}

function scorePreflopStrength(cards: PokerCard[]): number {
  if (cards.length < 2) return 0.3;
  const [a, b] = [...cards].sort((x, y) => y.rank - x.rank);
  const suited = a.suit === b.suit;
  const gap = a.rank - b.rank;
  if (a.rank === b.rank) return 0.55 + (a.rank / 14) * 0.45;
  let score = (a.rank * 1.4 + b.rank * 0.8) / 31;
  if (suited) score += 0.1;
  if (gap === 1) score += 0.08;
  else if (gap === 2) score += 0.04;
  return clamp(score, 0.08, 0.92);
}

function runBotTurn(room: InternalPokerRoom) {
  if (room.status !== 'playing' || room.phase === 'showdown') return;
  const bot = room.players.find((p) => p.id === room.currentPlayerId && p.isBot);
  if (!bot) return;

  const toCall = Math.max(0, room.currentBet - bot.bet);
  const { total: potTotal } = computeSidePots(room.players);
  const bb = bigBlindOf(room);
  const bluffRoll = crypto.randomInt(100) / 100;

  let strength = scorePreflopStrength(bot.holeCards);
  if (room.communityCards.length >= 3) {
    const evalHand = evaluateBestHand([...bot.holeCards, ...room.communityCards]);
    if (evalHand) {
      strength = clamp(0.28 + evalHand.category * 0.14 + ((evalHand.tiebreak[0] ?? 7) / 14) * 0.12, 0.12, 0.99);
    }
  }

  const potOdds = toCall > 0 ? toCall / Math.max(1, potTotal + toCall) : 0;

  // Decide action
  if (toCall === 0) {
    if (strength > 0.72 || (bluffRoll < 0.14 && strength > 0.35)) {
      const target = Math.min(
        bot.bet + bot.chips,
        Math.max(bb, Math.round((potTotal * (0.45 + bluffRoll * 0.4)) / bb) * bb),
      );
      if (target >= room.currentBet + room.minRaise) {
        applyPlayerAction(room, bot, 'raise', target);
        return;
      }
    }
    applyPlayerAction(room, bot, 'check');
    return;
  }

  if (strength > 0.85 && bot.chips > toCall) {
    const raiseTo = Math.min(
      bot.bet + bot.chips,
      Math.max(room.currentBet + room.minRaise, room.currentBet + bb * (2 + crypto.randomInt(3))),
    );
    if (raiseTo >= bot.bet + bot.chips) {
      applyPlayerAction(room, bot, 'all_in');
    } else {
      applyPlayerAction(room, bot, 'raise', raiseTo);
    }
    return;
  }

  if (toCall >= bot.chips) {
    if (strength >= 0.62 || (toCall < bb * 4 && strength >= 0.45)) {
      applyPlayerAction(room, bot, 'call');
    } else {
      applyPlayerAction(room, bot, 'fold');
    }
    return;
  }

  if (strength >= potOdds + 0.12 || (toCall <= bb * 2 && strength >= 0.34) || bluffRoll < 0.1) {
    applyPlayerAction(room, bot, 'call');
  } else {
    applyPlayerAction(room, bot, 'fold');
  }
}

function scheduleBotIfNeeded(room: InternalPokerRoom) {
  clearBotTimer(room);
  if (room.status !== 'playing' || room.phase === 'showdown') return;
  const current = room.players.find((p) => p.id === room.currentPlayerId);
  if (!current || !current.isBot) return;
  const delay = 1450 + crypto.randomInt(700);
  room.botTimer = setTimeout(() => runBotTurn(room), delay);
}

export function createPokerRoom(
  isCodeTaken: (code: string) => boolean,
  settings: PokerSettings,
): InternalPokerRoom {
  const code = generateRoomCode(isCodeTaken);
  const room: InternalPokerRoom = {
    code,
    status: 'lobby',
    settings: sanitizePokerSettings(settings),
    handNumber: 0,
    phase: 'waiting',
    deck: [],
    communityCards: [],
    dealerIndex: -1,
    sbPlayerId: null,
    bbPlayerId: null,
    currentPlayerId: null,
    currentBet: 0,
    minRaise: settings.smallBlind * 2,
    lastAggressorId: null,
    players: [],
    dealerMessage: 'Cześć! Zajmijcie miejsca — zaczynamy, gdy wszyscy będą gotowi.',
    dealerMood: 'calm',
    lastAction: null,
    winnerIds: [],
    showdownUntil: null,
    turnDeadline: null,
    actionSeq: 0,
    logSeq: 0,
    log: [],
    chat: [],
    botTimer: null,
    lastActivityAt: Date.now(),
  };
  pokerRooms.set(code, room);
  return room;
}

export function getPublicPokerRooms(): PokerRoomSummary[] {
  const out: PokerRoomSummary[] = [];
  for (const room of pokerRooms.values()) {
    if (!room.settings.isPublic) continue;
    const host = room.players.find((p) => p.isHost) ?? room.players[0];
    out.push({
      code: room.code,
      hostName: host?.name ?? 'Stół VIP',
      playerCount: room.players.length,
      maxPlayers: room.settings.maxPlayers,
      smallBlind: room.settings.smallBlind,
      startingStack: room.settings.startingStack,
      tableTheme: room.settings.tableTheme,
      status: room.status,
    });
  }
  return out;
}

export function attachPokerClient(conn: PokerClientConn) {
  pokerClients.add(conn);
}

export function detachPokerClient(conn: PokerClientConn) {
  pokerClients.delete(conn);
  if (!conn.roomCode || !conn.sessionId) return;
  const room = pokerRooms.get(conn.roomCode);
  if (!room) return;
  const player = room.players.find((p) => p.id === conn.sessionId);
  if (player) {
    player.connected = false;
    broadcastRoom(room);
  }
}

function addBot(room: InternalPokerRoom) {
  if (room.players.length >= room.settings.maxPlayers) return;
  const usedNames = new Set(room.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${room.players.length + 1}`;
  const av = pickAvatar(room);
  room.players.push({
    id: makeId('bot'),
    name,
    avatarEmoji: av.emoji,
    color: av.color,
    isHost: false,
    isBot: true,
    connected: true,
    seatIndex: pickSeatIndex(room),
    chips: room.settings.startingStack,
    bet: 0,
    totalContributed: 0,
    folded: false,
    allIn: false,
    busted: false,
    sittingOut: false,
    actedThisRound: false,
    lastAction: null,
    lastActionAmount: 0,
    holeCards: [],
    revealedHand: null,
    wonAmount: 0,
    isWinner: false,
  });
}

export function handlePokerMessage(conn: PokerClientConn, msg: PokerClientMessage) {
  if (msg.type === 'room:join') {
    const code = (msg.roomCode ?? '').trim().toUpperCase();
    const room = pokerRooms.get(code);
    if (!room) {
      sendJson(conn.ws, { type: 'error', message: 'Nie znaleziono pokoju Poker.' });
      return;
    }

    const sessionId = msg.sessionId || conn.sessionId || makeId('p');
    conn.sessionId = sessionId;
    conn.roomCode = code;

    const existing = room.players.find((p) => p.id === sessionId);
    if (existing) {
      existing.connected = true;
      conn.isSpectator = false;
      broadcastRoom(room);
      return;
    }

    if (room.status !== 'lobby' || room.players.length >= room.settings.maxPlayers) {
      conn.isSpectator = true;
      sendJson(conn.ws, {
        type: 'poker:state',
        state: buildStateForViewer(room, sessionId),
        youId: sessionId,
        isSpectator: true,
      });
      return;
    }

    const name = (msg.playerName ?? 'Gracz').trim().slice(0, 22) || 'Gracz';
    const av = pickAvatar(room);
    const isHost = room.players.length === 0;
    room.players.push({
      id: sessionId,
      name,
      avatarEmoji: av.emoji,
      color: av.color,
      isHost,
      isBot: false,
      connected: true,
      seatIndex: pickSeatIndex(room),
      chips: room.settings.startingStack,
      bet: 0,
      totalContributed: 0,
      folded: false,
      allIn: false,
      busted: false,
      sittingOut: false,
      actedThisRound: false,
      lastAction: null,
      lastActionAmount: 0,
      holeCards: [],
      revealedHand: null,
      wonAmount: 0,
      isWinner: false,
    });
    conn.isSpectator = false;
    broadcastRoom(room);
    return;
  }

  if (!conn.roomCode || !conn.sessionId) return;
  const room = pokerRooms.get(conn.roomCode);
  if (!room) return;
  const me = room.players.find((p) => p.id === conn.sessionId);

  switch (msg.type) {
    case 'room:updateSettings': {
      if (!me?.isHost || room.status !== 'lobby') return;
      room.settings = sanitizePokerSettings(msg.settings, room.settings);
      for (const p of room.players) p.chips = room.settings.startingStack;
      broadcastRoom(room);
      break;
    }
    case 'room:addBot': {
      if (!me?.isHost || room.status !== 'lobby') return;
      addBot(room);
      broadcastRoom(room);
      break;
    }
    case 'room:removeBot': {
      if (!me?.isHost || room.status !== 'lobby') return;
      room.players = room.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastRoom(room);
      break;
    }
    case 'room:kickPlayer': {
      if (!me?.isHost || room.status !== 'lobby') return;
      if (msg.playerId === me.id) return;
      room.players = room.players.filter((p) => p.id !== msg.playerId);
      broadcastRoom(room);
      break;
    }
    case 'room:transferHost': {
      if (!me?.isHost) return;
      const target = room.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return;
      for (const p of room.players) p.isHost = p.id === target.id;
      broadcastRoom(room);
      break;
    }
    case 'game:start': {
      if (!me?.isHost || room.status !== 'lobby' || room.players.length < 2) return;
      for (const p of room.players) {
        p.chips = room.settings.startingStack;
        p.busted = false;
      }
      room.handNumber = 0;
      room.dealerIndex = crypto.randomInt(room.players.length);
      startNewHand(room);
      break;
    }
    case 'game:restart': {
      if (!me?.isHost) return;
      for (const p of room.players) {
        p.chips = room.settings.startingStack;
        p.busted = false;
        p.sittingOut = false;
      }
      room.handNumber = 0;
      room.log = [];
      room.dealerIndex = crypto.randomInt(room.players.length);
      startNewHand(room);
      break;
    }
    case 'poker:fold':
      if (me && !conn.isSpectator) applyPlayerAction(room, me, 'fold');
      break;
    case 'poker:check':
      if (me && !conn.isSpectator) applyPlayerAction(room, me, 'check');
      break;
    case 'poker:call':
      if (me && !conn.isSpectator) applyPlayerAction(room, me, 'call');
      break;
    case 'poker:raise':
      if (me && !conn.isSpectator) applyPlayerAction(room, me, 'raise', msg.amount);
      break;
    case 'poker:allIn':
      if (me && !conn.isSpectator) applyPlayerAction(room, me, 'all_in');
      break;
    case 'poker:nextHand':
      if (room.phase === 'showdown' && room.status === 'playing') {
        startNewHand(room);
      }
      break;
    case 'poker:rebuy': {
      if (me && !conn.isSpectator && (me.busted || me.chips === 0)) {
        me.chips = room.settings.startingStack;
        me.busted = false;
        pushLog(room, 'good', `${me.name} dokupuje żetony (${formatChipsShort(me.chips)}).`);
        room.dealerMessage = `${me.name} wraca do gry z nowym stackiem!`;
        room.dealerMood = 'calm';
        broadcastRoom(room);
      }
      break;
    }
    case 'chat:send': {
      const text = (msg.text ?? '').trim().slice(0, 180);
      if (!text || !me) return;
      room.logSeq += 1;
      room.chat.push({ id: room.logSeq, playerName: me.name, color: me.color, text });
      if (room.chat.length > 50) room.chat.shift();
      broadcastRoom(room);
      break;
    }
    case 'chat:react': {
      const rx = POKER_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx || !me) return;
      const payload: PokerServerMessage = {
        type: 'chat:reaction',
        id: makeId('rx'),
        playerId: me.id,
        playerName: me.name,
        emoji: rx.emoji,
        label: rx.label,
      };
      for (const c of pokerClients) {
        if (c.roomCode === room.code) sendJson(c.ws, payload);
      }
      break;
    }
    case 'room:leave': {
      detachPokerClient(conn);
      break;
    }
  }
}

export function tickPokerRooms(now: number) {
  for (const [code, room] of pokerRooms.entries()) {
    // Cleanup idle empty rooms after 30 min
    const hasConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
    if (!hasConnectedHuman && now - room.lastActivityAt > 30 * 60 * 1000) {
      clearBotTimer(room);
      pokerRooms.delete(code);
      continue;
    }

    // Auto-start next hand after showdown pause
    if (room.status === 'playing' && room.phase === 'showdown' && room.showdownUntil && now >= room.showdownUntil) {
      startNewHand(room);
      continue;
    }

    // Enforce turn timer for human players
    if (
      room.status === 'playing' &&
      room.phase !== 'showdown' &&
      room.turnDeadline &&
      now >= room.turnDeadline
    ) {
      const current = room.players.find((p) => p.id === room.currentPlayerId);
      if (current && !current.isBot) {
        const toCall = Math.max(0, room.currentBet - current.bet);
        applyPlayerAction(room, current, toCall === 0 ? 'check' : 'fold');
      }
    }
  }
}
