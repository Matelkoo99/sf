import type { WebSocket } from 'ws';
import {
  DEFAULT_SHERIFF_SETTINGS,
  SHERIFF_GOODS,
  SHERIFF_LEGAL_GOODS,
  SHERIFF_PLAYER_COLORS,
  SHERIFF_QUICK_REACTIONS,
  SheriffBagState,
  SheriffCard,
  SheriffClientMessage,
  SheriffLegalGoodId,
  SheriffLogEntry,
  SheriffPlayerState,
  SheriffReactionBroadcast,
  SheriffRoomState,
  SheriffRoomSummary,
  SheriffServerMessage,
  SheriffSettings,
  buildSheriffDeck,
} from './shared/sheriffTypes.ts';

interface SheriffClientConnection {
  ws: WebSocket;
  roomCode: string | null;
  sessionId: string | null;
  playerName?: string | null;
  isSpectator: boolean;
}

interface InternalSheriffPlayer extends SheriffPlayerState {
  sessionId: string;
}

interface InternalSheriffRoom {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: SheriffSettings;
  players: InternalSheriffPlayer[];
  spectators: { id: string; sessionId: string; name: string; connected: boolean }[];
  phase: 'market' | 'load_bag' | 'inspect' | 'finished';
  roundNumber: number;
  totalRounds: number;
  sheriffIndex: number;
  deck: SheriffCard[];
  discardLeft: SheriffCard[];
  discardRight: SheriffCard[];
  bags: SheriffBagState[];
  inspectQueueIndex: number;
  lastInspectionBanner: SheriffRoomState['lastInspectionBanner'];
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  log: SheriffLogEntry[];
  clients: Map<string, SheriffClientConnection>;
  botActionAt: number | null;
  createdAt: number;
  lastActivityAt: number;
}

export const sheriffRooms = new Map<string, InternalSheriffRoom>();

const BOT_NAMES = ['Robin', 'Marian', 'Mały John', 'Braciszek Tuck', 'Gisborne', 'Alandale'];
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSheriffCode(isTaken: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'N';
    for (let j = 0; j < 4; j++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    if (!isTaken(code) && !sheriffRooms.has(code)) return code;
  }
  return `N${Date.now().toString(36).slice(-4).toUpperCase()}`;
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

function makeId(prefix = 's'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function sanitizeSheriffSettings(
  partial: Partial<SheriffSettings> | undefined,
  fallback: SheriffSettings = DEFAULT_SHERIFF_SETTINGS,
): SheriffSettings {
  const maxPlayers = clamp(Math.round(partial?.maxPlayers ?? fallback.maxPlayers), 3, 6);
  const roundsPerPlayer = (partial?.roundsPerPlayer ?? fallback.roundsPerPlayer) === 1 ? 1 : 2;
  const turnRaw = partial?.turnTimeSeconds ?? fallback.turnTimeSeconds;
  const turnTimeSeconds = [0, 60, 90, 120].includes(turnRaw) ? turnRaw : 90;
  const isPublic = typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic;
  return { maxPlayers, roundsPerPlayer, turnTimeSeconds, isPublic };
}

function emptyLegalStall(): Record<SheriffLegalGoodId, number> {
  return { apples: 0, cheese: 0, bread: 0, chicken: 0 };
}

function pushLog(
  room: InternalSheriffRoom,
  entry: Omit<SheriffLogEntry, 'id' | 'timestamp'>,
) {
  room.log.push({
    ...entry,
    id: makeId('sl'),
    timestamp: Date.now(),
  });
  if (room.log.length > 140) room.log.splice(0, room.log.length - 140);
}

function sendJson(ws: WebSocket, payload: SheriffServerMessage) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function toastRoom(
  room: InternalSheriffRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad' = 'info',
) {
  for (const conn of room.clients.values()) {
    sendJson(conn.ws, { type: 'game:toast', message, tone });
  }
}

function drawFromDeck(room: InternalSheriffRoom): SheriffCard | null {
  if (room.deck.length === 0) {
    const recycled: SheriffCard[] = [];
    if (room.discardLeft.length > 1) recycled.push(...room.discardLeft.splice(0, room.discardLeft.length - 1));
    if (room.discardRight.length > 1) recycled.push(...room.discardRight.splice(0, room.discardRight.length - 1));
    if (recycled.length === 0) return null;
    room.deck = shuffle(recycled);
  }
  return room.deck.pop() ?? null;
}

function serializeForViewer(
  room: InternalSheriffRoom,
  viewerSessionId: string,
  isSpectator: boolean,
): { state: SheriffRoomState; youId: string } {
  const viewer = isSpectator
    ? undefined
    : room.players.find((p) => p.sessionId === viewerSessionId);
  const viewerId = viewer?.id ?? `spec-${viewerSessionId}`;
  const isFinished = room.status === 'finished';

  const players: SheriffPlayerState[] = room.players.map((p) => {
    const revealSelf = isFinished || p.id === viewerId;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: p.isBot,
      isHost: p.isHost,
      connected: p.connected,
      gold: p.gold,
      hand: revealSelf ? p.hand : [],
      handCount: p.hand.length,
      legalStall: { ...p.legalStall },
      contrabandStall: isFinished || p.id === viewerId ? p.contrabandStall : [],
      contrabandCount: p.contrabandStall.length,
      marketDone: p.marketDone,
      bagReady: p.bagReady,
      score: p.score,
      scoreBreakdown: p.scoreBreakdown,
    };
  });

  const bags: SheriffBagState[] = room.bags.map((b) => {
    const showCards = isFinished || b.resolved || b.ownerId === viewerId;
    return {
      ...b,
      cards: showCards ? b.cards : [],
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
      phase: room.phase,
      roundNumber: room.roundNumber,
      totalRounds: room.totalRounds,
      sheriffIndex: room.sheriffIndex,
      deckCount: room.deck.length,
      discardLeft: room.discardLeft.slice(-4),
      discardRight: room.discardRight.slice(-4),
      bags,
      inspectQueueIndex: room.inspectQueueIndex,
      lastInspectionBanner: room.lastInspectionBanner,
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

function broadcastRoom(room: InternalSheriffRoom) {
  room.lastActivityAt = Date.now();
  for (const conn of room.clients.values()) {
    const { state, youId } = serializeForViewer(room, conn.sessionId ?? '', conn.isSpectator);
    sendJson(conn.ws, {
      type: 'shf:state',
      state,
      youId,
      isSpectator: conn.isSpectator,
    });
  }
}

function refreshDeadline(room: InternalSheriffRoom) {
  if (room.status !== 'playing' || room.paused || room.settings.turnTimeSeconds <= 0) {
    room.turnDeadline = null;
  } else {
    room.turnDeadline = Date.now() + room.settings.turnTimeSeconds * 1000;
  }
}

function scheduleBotIfNeeded(room: InternalSheriffRoom) {
  if (room.status !== 'playing' || room.paused) {
    room.botActionAt = null;
    return;
  }
  const sheriff = room.players[room.sheriffIndex];
  let needsBot = false;
  if (room.phase === 'market') {
    needsBot = room.players.some((p, i) => i !== room.sheriffIndex && p.isBot && !p.marketDone);
  } else if (room.phase === 'load_bag') {
    needsBot = room.players.some((p, i) => i !== room.sheriffIndex && p.isBot && !p.bagReady);
  } else if (room.phase === 'inspect') {
    needsBot = Boolean(sheriff?.isBot);
  }
  room.botActionAt = needsBot ? Date.now() + 900 : null;
}

export function createSheriffRoom(
  partial: Partial<SheriffSettings> | undefined,
  isTaken: (code: string) => boolean,
): InternalSheriffRoom {
  const code = generateSheriffCode(isTaken);
  const settings = sanitizeSheriffSettings(partial);
  const room: InternalSheriffRoom = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    phase: 'market',
    roundNumber: 0,
    totalRounds: 0,
    sheriffIndex: 0,
    deck: [],
    discardLeft: [],
    discardRight: [],
    bags: [],
    inspectQueueIndex: 0,
    lastInspectionBanner: null,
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
  sheriffRooms.set(code, room);
  return room;
}

export function getPublicSheriffRooms(): SheriffRoomSummary[] {
  const list: SheriffRoomSummary[] = [];
  for (const room of sheriffRooms.values()) {
    if (!room.settings.isPublic) continue;
    const host = room.players.find((p) => p.isHost) ?? room.players[0];
    list.push({
      code: room.code,
      hostName: host?.name ?? 'Kupiec',
      playerCount: room.players.length,
      spectatorCount: room.spectators.length,
      maxPlayers: room.settings.maxPlayers,
      roundsPerPlayer: room.settings.roundsPerPlayer,
      status: room.status,
    });
  }
  return list;
}

function addBot(room: InternalSheriffRoom): boolean {
  if (room.status !== 'lobby') return false;
  if (room.players.length >= room.settings.maxPlayers) return false;
  const usedNames = new Set(room.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Kupiec ${room.players.length + 1}`;
  const bot: InternalSheriffPlayer = {
    id: makeId('sb'),
    sessionId: makeId('sbs'),
    name,
    color: SHERIFF_PLAYER_COLORS[room.players.length % SHERIFF_PLAYER_COLORS.length],
    isBot: true,
    isHost: false,
    connected: true,
    gold: 50,
    hand: [],
    handCount: 0,
    legalStall: emptyLegalStall(),
    contrabandStall: [],
    contrabandCount: 0,
    marketDone: false,
    bagReady: false,
    score: 50,
  };
  room.players.push(bot);
  return true;
}

function startRound(room: InternalSheriffRoom) {
  room.roundNumber += 1;
  room.phase = 'market';
  room.bags = [];
  room.inspectQueueIndex = 0;

  for (let i = 0; i < room.players.length; i++) {
    const p = room.players[i];
    p.marketDone = i === room.sheriffIndex;
    p.bagReady = i === room.sheriffIndex;
    // Ensure everyone starts the round with 6 cards
    while (p.hand.length < 6) {
      const drawn = drawFromDeck(room);
      if (!drawn) break;
      p.hand.push(drawn);
    }
  }

  const sheriff = room.players[room.sheriffIndex];
  pushLog(room, {
    type: 'info',
    message: `Runda ${room.roundNumber}/${room.totalRounds}: Szeryfem jest ${sheriff?.name ?? '?'}. Kupcy odwiedzają targ!`,
  });
  refreshDeadline(room);
  scheduleBotIfNeeded(room);
}

function startGame(room: InternalSheriffRoom) {
  if (room.players.length < 3) return;
  room.status = 'playing';
  room.deck = shuffle(buildSheriffDeck());
  room.discardLeft = [];
  room.discardRight = [];
  room.roundNumber = 0;
  room.totalRounds = room.players.length * room.settings.roundsPerPlayer;
  room.sheriffIndex = Math.floor(Math.random() * room.players.length);
  room.winnerId = null;
  room.winReason = null;
  room.lastInspectionBanner = null;
  room.paused = false;
  room.pausedAt = null;
  room.log = [];

  for (let i = 0; i < 5; i++) {
    const c1 = drawFromDeck(room);
    if (c1) room.discardLeft.push(c1);
    const c2 = drawFromDeck(room);
    if (c2) room.discardRight.push(c2);
  }

  for (const p of room.players) {
    p.gold = 50;
    p.hand = [];
    p.legalStall = emptyLegalStall();
    p.contrabandStall = [];
    p.score = 50;
    p.scoreBreakdown = undefined;
    for (let i = 0; i < 6; i++) {
      const c = drawFromDeck(room);
      if (c) p.hand.push(c);
    }
  }

  pushLog(room, {
    type: 'info',
    message: `Targ w Nottingham otwarty! ${room.players.length} kupców, po 50 sztuk złota i 6 kart na start.`,
  });
  startRound(room);
  broadcastRoom(room);
}

function finishGame(room: InternalSheriffRoom) {
  room.status = 'finished';
  room.phase = 'finished';
  room.turnDeadline = null;
  room.botActionAt = null;

  const bonusMap = new Map<string, { total: number; labels: string[] }>();
  for (const p of room.players) bonusMap.set(p.id, { total: 0, labels: [] });

  // King & Queen bonuses with official tie-splitting
  for (const goodId of SHERIFF_LEGAL_GOODS) {
    const meta = SHERIFF_GOODS[goodId];
    const kingBonus = meta.kingBonus ?? 0;
    const queenBonus = meta.queenBonus ?? 0;
    const ranked = [...room.players]
      .map((p) => ({ id: p.id, count: p.legalStall[goodId] }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);

    if (ranked.length === 0) continue;
    const topCount = ranked[0].count;
    const kings = ranked.filter((r) => r.count === topCount);
    if (kings.length > 1) {
      const split = Math.floor((kingBonus + queenBonus) / kings.length);
      for (const k of kings) {
        const b = bonusMap.get(k.id)!;
        b.total += split;
        b.labels.push(`Król/Królowa ${meta.pluralName} (remis) +${split}g`);
      }
    } else {
      const kb = bonusMap.get(kings[0].id)!;
      kb.total += kingBonus;
      kb.labels.push(`Król ${meta.pluralName} +${kingBonus}g`);

      const rest = ranked.filter((r) => r.count < topCount);
      if (rest.length > 0) {
        const qCount = rest[0].count;
        const queens = rest.filter((r) => r.count === qCount);
        const splitQ = Math.floor(queenBonus / queens.length);
        for (const q of queens) {
          const qb = bonusMap.get(q.id)!;
          qb.total += splitQ;
          qb.labels.push(`Królowa ${meta.pluralName}${queens.length > 1 ? ' (remis)' : ''} +${splitQ}g`);
        }
      }
    }
  }

  for (const p of room.players) {
    let legalValue = 0;
    for (const goodId of SHERIFF_LEGAL_GOODS) {
      legalValue += p.legalStall[goodId] * SHERIFF_GOODS[goodId].value;
    }
    const contrabandValue = p.contrabandStall.reduce(
      (acc, c) => acc + SHERIFF_GOODS[c.goodId].value,
      0,
    );
    const bonus = bonusMap.get(p.id)!;
    const total = p.gold + legalValue + contrabandValue + bonus.total;
    p.score = total;
    p.scoreBreakdown = {
      cash: p.gold,
      legalValue,
      contrabandValue,
      kingQueenBonus: bonus.total,
      bonusLabels: bonus.labels,
      total,
    };
  }

  const sorted = [...room.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aLegal = Object.values(a.legalStall).reduce((s, n) => s + n, 0);
    const bLegal = Object.values(b.legalStall).reduce((s, n) => s + n, 0);
    if (bLegal !== aLegal) return bLegal - aLegal;
    return b.contrabandStall.length - a.contrabandStall.length;
  });

  const winner = sorted[0];
  room.winnerId = winner.id;
  room.winReason = `${winner.name} kończy handel z fortuną ${winner.score} szt. złota!`;
  pushLog(room, { type: 'win', message: room.winReason });
  toastRoom(room, room.winReason, 'good');
  broadcastRoom(room);
}

function advanceAfterInspect(room: InternalSheriffRoom) {
  room.inspectQueueIndex += 1;
  if (room.inspectQueueIndex >= room.bags.length) {
    if (room.roundNumber >= room.totalRounds) {
      finishGame(room);
      return;
    }
    room.sheriffIndex = (room.sheriffIndex + 1) % room.players.length;
    startRound(room);
  } else {
    refreshDeadline(room);
    scheduleBotIfNeeded(room);
  }
}

function deliverGoodsToStall(player: InternalSheriffPlayer, cards: SheriffCard[]) {
  for (const c of cards) {
    const meta = SHERIFF_GOODS[c.goodId];
    if (meta.legal) {
      player.legalStall[c.goodId as SheriffLegalGoodId] += 1;
    } else {
      player.contrabandStall.push(c);
    }
  }
}

function resolveBagPass(room: InternalSheriffRoom, acceptedBribe: boolean) {
  const bag = room.bags[room.inspectQueueIndex];
  if (!bag || bag.resolved) return;
  const merchant = room.players.find((p) => p.id === bag.ownerId);
  const sheriff = room.players[room.sheriffIndex];
  if (!merchant || !sheriff) return;

  let paidBribe = 0;
  if (acceptedBribe && bag.bribeGold > 0) {
    paidBribe = Math.min(merchant.gold, bag.bribeGold);
    merchant.gold -= paidBribe;
    sheriff.gold += paidBribe;
  }

  deliverGoodsToStall(merchant, bag.cards);
  bag.resolved = true;
  bag.wasInspected = false;
  bag.bribeAccepted = acceptedBribe && paidBribe > 0;
  room.lastInspectionBanner = {
    merchantName: merchant.name,
    declaredGood: bag.declaredGood,
    cardCount: bag.cardCount,
    outcome: bag.bribeAccepted ? 'bribe' : 'pass',
    penaltyPaid: 0,
    bribeGold: paidBribe,
    timestamp: Date.now(),
  };

  if (bag.bribeAccepted) {
    pushLog(room, {
      type: 'bribe',
      playerName: sheriff.name,
      playerColor: sheriff.color,
      message: `przyjął łapówkę ${paidBribe}g i przepuścił worek ${merchant.name} bez kontroli!`,
    });
  } else {
    pushLog(room, {
      type: 'pass',
      playerName: sheriff.name,
      playerColor: sheriff.color,
      message: `przepuścił worek ${merchant.name} (${bag.cardCount}× ${SHERIFF_GOODS[bag.declaredGood].pluralName}).`,
    });
  }
  advanceAfterInspect(room);
}

function resolveBagInspect(room: InternalSheriffRoom) {
  const bag = room.bags[room.inspectQueueIndex];
  if (!bag || bag.resolved) return;
  const merchant = room.players.find((p) => p.id === bag.ownerId);
  const sheriff = room.players[room.sheriffIndex];
  if (!merchant || !sheriff) return;

  const honestCards = bag.cards.filter((c) => c.goodId === bag.declaredGood);
  const lyingCards = bag.cards.filter((c) => c.goodId !== bag.declaredGood);

  bag.resolved = true;
  bag.wasInspected = true;

  if (lyingCards.length === 0) {
    // Merchant was 100% honest! Sheriff pays penalty for every card in the bag.
    const rawPenalty = honestCards.reduce((sum, c) => sum + SHERIFF_GOODS[c.goodId].penalty, 0);
    const paid = Math.min(sheriff.gold, rawPenalty);
    sheriff.gold -= paid;
    merchant.gold += paid;
    deliverGoodsToStall(merchant, honestCards);
    bag.wasHonest = true;
    bag.penaltyPaid = paid;
    room.lastInspectionBanner = {
      merchantName: merchant.name,
      declaredGood: bag.declaredGood,
      cardCount: bag.cardCount,
      outcome: 'honest',
      penaltyPaid: paid,
      bribeGold: 0,
      timestamp: Date.now(),
    };
    pushLog(room, {
      type: 'inspect_honest',
      playerName: merchant.name,
      playerColor: merchant.color,
      message: `był UCZCIWY (${bag.cardCount}× ${SHERIFF_GOODS[bag.declaredGood].pluralName})! Szeryf ${sheriff.name} płaci karę ${paid}g!`,
    });
    toastRoom(room, `${merchant.name} był uczciwy! Szeryf płaci ${paid}g!`, 'good');
  } else {
    // Caught lying! Honest matching goods go to stall; lying goods confiscated + merchant pays penalty.
    const rawPenalty = lyingCards.reduce((sum, c) => sum + SHERIFF_GOODS[c.goodId].penalty, 0);
    const paid = Math.min(merchant.gold, rawPenalty);
    merchant.gold -= paid;
    sheriff.gold += paid;
    deliverGoodsToStall(merchant, honestCards);
    for (let i = 0; i < lyingCards.length; i++) {
      if (i % 2 === 0) room.discardLeft.push(lyingCards[i]);
      else room.discardRight.push(lyingCards[i]);
    }
    bag.wasHonest = false;
    bag.penaltyPaid = paid;
    bag.confiscatedCards = lyingCards;
    room.lastInspectionBanner = {
      merchantName: merchant.name,
      declaredGood: bag.declaredGood,
      cardCount: bag.cardCount,
      outcome: 'caught',
      penaltyPaid: paid,
      bribeGold: 0,
      timestamp: Date.now(),
    };
    pushLog(room, {
      type: 'inspect_caught',
      playerName: merchant.name,
      playerColor: merchant.color,
      message: `PRZYŁAPANY na kłamstwie! Konfiskata ${lyingCards.length} kart (${lyingCards.map((c) => SHERIFF_GOODS[c.goodId].name).join(', ')}) i kara ${paid}g dla Szeryfa!`,
    });
    toastRoom(room, `${merchant.name} przyłapany! Kara ${paid}g dla Szeryfa!`, 'bad');
  }
  advanceAfterInspect(room);
}

function maybeAdvanceMarketOrBag(room: InternalSheriffRoom) {
  if (room.phase === 'market') {
    const allMarketDone = room.players.every((p, i) => i === room.sheriffIndex || p.marketDone);
    if (allMarketDone) {
      room.phase = 'load_bag';
      pushLog(room, { type: 'info', message: 'Wszyscy kupcy skończyli wymianę — pora zapakować worki i złożyć deklaracje!' });
      refreshDeadline(room);
      scheduleBotIfNeeded(room);
    }
  } else if (room.phase === 'load_bag') {
    const allReady = room.players.every((p, i) => i === room.sheriffIndex || p.bagReady);
    if (allReady) {
      room.phase = 'inspect';
      room.inspectQueueIndex = 0;
      const sheriff = room.players[room.sheriffIndex];
      pushLog(room, {
        type: 'info',
        message: `Wszystkie worki na bramce! Szeryf ${sheriff?.name ?? '?'} rozpoczyna kontrolę.`,
      });
      refreshDeadline(room);
      scheduleBotIfNeeded(room);
    }
  }
}

function runBotMarket(room: InternalSheriffRoom, bot: InternalSheriffPlayer) {
  // Discard up to 2 lowest value non-contraband mismatched cards and refill from deck
  const legalCounts: Record<SheriffLegalGoodId, number> = { apples: 0, cheese: 0, bread: 0, chicken: 0 };
  for (const c of bot.hand) {
    if (SHERIFF_GOODS[c.goodId].legal) legalCounts[c.goodId as SheriffLegalGoodId] += 1;
  }
  const topLegal = SHERIFF_LEGAL_GOODS.sort((a, b) => legalCounts[b] - legalCounts[a])[0];
  let swapped = 0;
  for (const c of [...bot.hand]) {
    if (swapped >= 2) break;
    if (SHERIFF_GOODS[c.goodId].legal && c.goodId !== topLegal && Math.random() < 0.55) {
      bot.hand = bot.hand.filter((x) => x.id !== c.id);
      room.discardLeft.push(c);
      swapped += 1;
    }
  }
  while (bot.hand.length < 6) {
    const c = drawFromDeck(room);
    if (!c) break;
    bot.hand.push(c);
  }
  bot.marketDone = true;
}

function runBotSealBag(room: InternalSheriffRoom, bot: InternalSheriffPlayer) {
  const byLegal: Record<SheriffLegalGoodId, SheriffCard[]> = {
    apples: [],
    cheese: [],
    bread: [],
    chicken: [],
  };
  const contra: SheriffCard[] = [];
  for (const c of bot.hand) {
    if (SHERIFF_GOODS[c.goodId].legal) byLegal[c.goodId as SheriffLegalGoodId].push(c);
    else contra.push(c);
  }
  const bestLegal = [...SHERIFF_LEGAL_GOODS].sort((a, b) => byLegal[b].length - byLegal[a].length)[0];
  const bluff = contra.length > 0 && Math.random() < 0.55;
  let chosen: SheriffCard[] = [];
  let bribe = 0;

  if (bluff) {
    chosen.push(contra[0]);
    if (contra.length > 1 && Math.random() < 0.35) chosen.push(contra[1]);
    if (byLegal[bestLegal].length > 0 && chosen.length < 4 && Math.random() < 0.6) {
      chosen.push(byLegal[bestLegal][0]);
    }
    bribe = Math.min(bot.gold, chosen.length >= 2 ? 5 : 3);
  } else if (byLegal[bestLegal].length > 0) {
    chosen = byLegal[bestLegal].slice(0, Math.min(4, byLegal[bestLegal].length));
  } else {
    chosen = [bot.hand[0]];
    bribe = Math.min(bot.gold, 2);
  }

  const chosenIds = new Set(chosen.map((c) => c.id));
  bot.hand = bot.hand.filter((c) => !chosenIds.has(c.id));
  bot.bagReady = true;
  room.bags.push({
    ownerId: bot.id,
    cardCount: chosen.length,
    cards: chosen,
    declaredGood: bestLegal,
    declaredCount: chosen.length,
    bribeGold: bribe,
    resolved: false,
    wasInspected: false,
  });
  pushLog(room, {
    type: 'bag',
    playerName: bot.name,
    playerColor: bot.color,
    message: `zadeklarował ${chosen.length}× ${SHERIFF_GOODS[bestLegal].pluralName}${bribe > 0 ? ` (+łapówka ${bribe}g)` : ''}.`,
  });
}

function stepBots(room: InternalSheriffRoom) {
  if (room.phase === 'market') {
    const bot = room.players.find((p, i) => i !== room.sheriffIndex && p.isBot && !p.marketDone);
    if (bot) {
      runBotMarket(room, bot);
      maybeAdvanceMarketOrBag(room);
      scheduleBotIfNeeded(room);
      broadcastRoom(room);
    }
  } else if (room.phase === 'load_bag') {
    const bot = room.players.find((p, i) => i !== room.sheriffIndex && p.isBot && !p.bagReady);
    if (bot) {
      runBotSealBag(room, bot);
      maybeAdvanceMarketOrBag(room);
      scheduleBotIfNeeded(room);
      broadcastRoom(room);
    }
  } else if (room.phase === 'inspect') {
    const sheriff = room.players[room.sheriffIndex];
    const bag = room.bags[room.inspectQueueIndex];
    if (!sheriff?.isBot || !bag) return;
    if (bag.bribeGold >= 5 && Math.random() < 0.55) {
      resolveBagPass(room, true);
    } else if (bag.cardCount >= 4 && Math.random() < 0.6) {
      resolveBagInspect(room);
    } else if (Math.random() < 0.35) {
      resolveBagInspect(room);
    } else {
      resolveBagPass(room, bag.bribeGold > 0 && Math.random() < 0.5);
    }
    broadcastRoom(room);
  }
}

export function attachSheriffClient(conn: SheriffClientConnection, roomCode: string, sessionId: string, playerName: string) {
  const room = sheriffRooms.get(roomCode);
  if (!room) {
    sendJson(conn.ws, { type: 'room:error', message: `Pokój ${roomCode} nie istnieje.` });
    return;
  }
  const cleanName = playerName.trim().slice(0, 22) || 'Kupiec';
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
      id: makeId('sp'),
      sessionId,
      name: cleanName,
      color: SHERIFF_PLAYER_COLORS[room.players.length % SHERIFF_PLAYER_COLORS.length],
      isBot: false,
      isHost: room.players.length === 0,
      connected: true,
      gold: 50,
      hand: [],
      handCount: 0,
      legalStall: emptyLegalStall(),
      contrabandStall: [],
      contrabandCount: 0,
      marketDone: false,
      bagReady: false,
      score: 50,
    };
    room.players.push(existing);
    conn.isSpectator = false;
  } else {
    conn.isSpectator = true;
    let spec = room.spectators.find((s) => s.sessionId === sessionId);
    if (!spec) {
      spec = { id: makeId('ss'), sessionId, name: cleanName, connected: true };
      room.spectators.push(spec);
    } else {
      spec.connected = true;
    }
  }

  room.clients.set(sessionId, conn);
  broadcastRoom(room);
}

export function detachSheriffClient(conn: SheriffClientConnection) {
  if (!conn.roomCode || !conn.sessionId) return;
  const room = sheriffRooms.get(conn.roomCode);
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

export function handleSheriffMessage(conn: SheriffClientConnection, msg: SheriffClientMessage) {
  if (!conn.roomCode || !conn.sessionId) return;
  const room = sheriffRooms.get(conn.roomCode);
  if (!room) return;

  const player = conn.isSpectator ? undefined : room.players.find((p) => p.sessionId === conn.sessionId);
  const isHost = Boolean(player?.isHost);

  switch (msg.type) {
    case 'room:leave':
      detachSheriffClient(conn);
      return;

    case 'room:updateSettings':
      if (!isHost || room.status !== 'lobby') return;
      room.settings = sanitizeSheriffSettings(msg.settings, room.settings);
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
        detachSheriffClient(tConn);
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
      if (room.players.length < 3) {
        sendJson(conn.ws, { type: 'room:error', message: 'Szeryf z Nottingham wymaga min. 3 graczy.' });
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
      const def = SHERIFF_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!def) return;
      const reaction: SheriffReactionBroadcast = {
        id: makeId('sr'),
        reactionId: def.id,
        emoji: def.emoji,
        label: def.label,
        senderName: player?.name ?? conn.playerName ?? 'Widz',
        senderColor: player?.color ?? '#cbd5e1',
        timestamp: Date.now(),
      };
      for (const c of room.clients.values()) sendJson(c.ws, { type: 'shf:reaction', reaction });
      return;
    }
  }

  if (!player || room.status !== 'playing' || room.paused) return;
  const pIndex = room.players.findIndex((p) => p.id === player.id);
  const isSheriff = pIndex === room.sheriffIndex;

  switch (msg.type) {
    case 'shf:discardCard': {
      if (room.phase !== 'market' || isSheriff || player.marketDone) return;
      if (player.hand.length <= 1) return;
      const idx = player.hand.findIndex((c) => c.id === msg.cardId);
      if (idx === -1) return;
      const [removed] = player.hand.splice(idx, 1);
      if (msg.pile === 'left') room.discardLeft.push(removed);
      else room.discardRight.push(removed);
      broadcastRoom(room);
      return;
    }

    case 'shf:drawCard': {
      if (room.phase !== 'market' || isSheriff || player.marketDone) return;
      if (player.hand.length >= 6) return;
      let drawn: SheriffCard | null = null;
      if (msg.source === 'deck') drawn = drawFromDeck(room);
      else if (msg.source === 'left') drawn = room.discardLeft.pop() ?? null;
      else drawn = room.discardRight.pop() ?? null;
      if (!drawn) return;
      player.hand.push(drawn);
      broadcastRoom(room);
      return;
    }

    case 'shf:finishMarket': {
      if (room.phase !== 'market' || isSheriff || player.marketDone) return;
      while (player.hand.length < 6) {
        const c = drawFromDeck(room);
        if (!c) break;
        player.hand.push(c);
      }
      player.marketDone = true;
      pushLog(room, {
        type: 'market',
        playerName: player.name,
        playerColor: player.color,
        message: 'zakończył wymianę na targu.',
      });
      maybeAdvanceMarketOrBag(room);
      scheduleBotIfNeeded(room);
      broadcastRoom(room);
      return;
    }

    case 'shf:sealBag': {
      if (room.phase !== 'load_bag' || isSheriff || player.bagReady) return;
      if (!SHERIFF_LEGAL_GOODS.includes(msg.declaredGood)) return;
      const ids = [...new Set(msg.cardIds)];
      if (ids.length < 1 || ids.length > 5) return;
      const chosen: SheriffCard[] = [];
      for (const id of ids) {
        const c = player.hand.find((h) => h.id === id);
        if (!c) return;
        chosen.push(c);
      }
      const chosenSet = new Set(ids);
      player.hand = player.hand.filter((c) => !chosenSet.has(c.id));
      const bribe = clamp(Math.floor(msg.bribeGold || 0), 0, player.gold);
      player.bagReady = true;
      room.bags.push({
        ownerId: player.id,
        cardCount: chosen.length,
        cards: chosen,
        declaredGood: msg.declaredGood,
        declaredCount: chosen.length,
        bribeGold: bribe,
        resolved: false,
        wasInspected: false,
      });
      pushLog(room, {
        type: 'bag',
        playerName: player.name,
        playerColor: player.color,
        message: `zadeklarował ${chosen.length}× ${SHERIFF_GOODS[msg.declaredGood].pluralName}${bribe > 0 ? ` (+łapówka ${bribe}g)` : ''}.`,
      });
      maybeAdvanceMarketOrBag(room);
      scheduleBotIfNeeded(room);
      broadcastRoom(room);
      return;
    }

    case 'shf:updateBribe': {
      if (room.phase !== 'inspect') return;
      const bag = room.bags[room.inspectQueueIndex];
      if (!bag || bag.ownerId !== player.id || bag.resolved) return;
      bag.bribeGold = clamp(Math.floor(msg.bribeGold || 0), 0, player.gold);
      pushLog(room, {
        type: 'bribe',
        playerName: player.name,
        playerColor: player.color,
        message: `zmienił ofertę łapówki na ${bag.bribeGold}g!`,
      });
      broadcastRoom(room);
      return;
    }

    case 'shf:sheriffPass':
      if (room.phase !== 'inspect' || !isSheriff) return;
      resolveBagPass(room, false);
      broadcastRoom(room);
      return;

    case 'shf:sheriffAcceptBribe': {
      if (room.phase !== 'inspect' || !isSheriff) return;
      const bag = room.bags[room.inspectQueueIndex];
      if (!bag || bag.bribeGold <= 0) return;
      resolveBagPass(room, true);
      broadcastRoom(room);
      return;
    }

    case 'shf:sheriffInspect':
      if (room.phase !== 'inspect' || !isSheriff) return;
      resolveBagInspect(room);
      broadcastRoom(room);
      return;
  }
}

export function tickSheriffRooms(now: number) {
  for (const [code, room] of sheriffRooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActivityAt > 30 * 60 * 1000) {
      sheriffRooms.delete(code);
      continue;
    }
    if (room.status !== 'playing' || room.paused) continue;
    if (room.botActionAt && now >= room.botActionAt) {
      room.botActionAt = null;
      stepBots(room);
    }
    if (room.turnDeadline && now >= room.turnDeadline) {
      if (room.phase === 'market') {
        for (let i = 0; i < room.players.length; i++) {
          if (i !== room.sheriffIndex && !room.players[i].marketDone) {
            runBotMarket(room, room.players[i]);
          }
        }
        maybeAdvanceMarketOrBag(room);
        broadcastRoom(room);
      } else if (room.phase === 'load_bag') {
        for (let i = 0; i < room.players.length; i++) {
          if (i !== room.sheriffIndex && !room.players[i].bagReady) {
            runBotSealBag(room, room.players[i]);
          }
        }
        maybeAdvanceMarketOrBag(room);
        broadcastRoom(room);
      } else if (room.phase === 'inspect') {
        resolveBagPass(room, false);
        broadcastRoom(room);
      }
    }
  }
}
