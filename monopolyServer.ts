import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  DEFAULT_MONOPOLY_SETTINGS,
  MONOPOLY_GROUP_INDICES,
  MONOPOLY_MAPS,
  MONOPOLY_PLAYER_COLORS,
  MONOPOLY_PLAYER_TOKENS,
  MONOPOLY_QUICK_REACTIONS,
  MONOPOLY_RAILROAD_INDICES,
  MONOPOLY_UTILITY_INDICES,
  MonopolyCardDef,
  MonopolyClientMessage,
  MonopolyColorGroup,
  MonopolyLogEntry,
  MonopolyMapId,
  MonopolyPlayerState,
  MonopolyRoomState,
  MonopolyRoomSummary,
  MonopolyServerMessage,
  MonopolySettings,
  canBuildHouseOnSpace,
  canMortgageSpace,
  canSellHouseOnSpace,
  computeMonopolyNetWorth,
  formatMoney,
  getMonopolyRentForSpace,
  getUnmortgageCost,
  playerOwnsFullGroup,
} from './shared/monopolyTypes.ts';

const BOT_NAMES = [
  'Kasia (Bot)',
  'Tomek (Bot)',
  'Zofia (Bot)',
  'Marek (Bot)',
  'Ania (Bot)',
  'Piotr (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface MonopolyClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalMonopolyRoom {
  state: MonopolyRoomState;
  chanceDeck: MonopolyCardDef[];
  chestDeck: MonopolyCardDef[];
  chanceDiscard: MonopolyCardDef[];
  chestDiscard: MonopolyCardDef[];
  rollSeq: number;
  logSeq: number;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
}

export const monopolyRooms = new Map<string, InternalMonopolyRoom>();
const monopolyClients = new Set<MonopolyClientConn>();

function makeId(prefix = 'mon'): string {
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
    let code = 'M';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!monopolyRooms.has(code) && !isTaken(code)) return code;
  }
  return `M${crypto.randomInt(1000, 9999)}`;
}

const VALID_MAPS: MonopolyMapId[] = ['polska', 'europa', 'rick_and_morty'];

export function sanitizeMonopolySettings(
  partial?: Partial<MonopolySettings>,
  fallback = DEFAULT_MONOPOLY_SETTINGS,
): MonopolySettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 4, 2, 6);
  const rawMap = partial?.mapId ?? fallback.mapId;
  const mapId: MonopolyMapId = VALID_MAPS.includes(rawMap) ? rawMap : fallback.mapId;
  const rawCash = Number(partial?.startCash ?? fallback.startCash);
  const allowedCash = [1000, 1500, 2000, 2500];
  const startCash = allowedCash.includes(rawCash) ? rawCash : fallback.startCash;
  const allowedTimers = [0, 60, 90, 120];
  const rawTimer = Number(partial?.turnTimerSeconds ?? fallback.turnTimerSeconds);
  const turnTimerSeconds = allowedTimers.includes(rawTimer) ? rawTimer : fallback.turnTimerSeconds;
  return {
    maxPlayers,
    mapId,
    startCash,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
    turnTimerSeconds,
  };
}

function getMap(room: InternalMonopolyRoom) {
  return MONOPOLY_MAPS[room.state.settings.mapId];
}

function fmt(room: InternalMonopolyRoom, amount: number): string {
  return formatMoney(amount, getMap(room).currency);
}

function pushLog(
  room: InternalMonopolyRoom,
  tone: MonopolyLogEntry['tone'],
  text: string,
) {
  room.logSeq += 1;
  room.state.log.push({
    id: room.logSeq,
    ts: Date.now(),
    tone,
    text,
  });
  if (room.state.log.length > 140) room.state.log = room.state.log.slice(-140);
}

function sendJson(ws: WebSocket, msg: MonopolyServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: InternalMonopolyRoom) {
  room.state.chanceDeckCount = room.chanceDeck.length;
  room.state.chestDeckCount = room.chestDeck.length;
  room.state.updatedAt = Date.now();
  room.lastActivityAt = Date.now();
  for (const c of monopolyClients) {
    if (c.roomCode === room.state.code && c.sessionId) {
      sendJson(c.ws, {
        type: 'mon:state',
        state: room.state,
        youId: c.sessionId,
        isSpectator: c.isSpectator,
      });
    }
  }
}

function broadcastReaction(
  room: InternalMonopolyRoom,
  player: MonopolyPlayerState,
  reactionId: string,
) {
  const def = MONOPOLY_QUICK_REACTIONS.find((r) => r.id === reactionId);
  if (!def) return;
  const msg: MonopolyServerMessage = {
    type: 'mon:reaction',
    id: makeId('rx'),
    playerId: player.id,
    playerName: player.name,
    emoji: def.emoji,
    label: def.label,
  };
  for (const c of monopolyClients) {
    if (c.roomCode === room.state.code) sendJson(c.ws, msg);
  }
}

function clearBotTimer(room: InternalMonopolyRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function activePlayers(room: InternalMonopolyRoom): MonopolyPlayerState[] {
  return room.state.players.filter((p) => !p.bankrupt);
}

function getCurrentPlayer(room: InternalMonopolyRoom): MonopolyPlayerState | null {
  return room.state.players[room.state.currentPlayerIndex] ?? null;
}

function initProperties(room: InternalMonopolyRoom) {
  const map = getMap(room);
  const props: Record<number, { ownerId: string | null; houses: number; mortgaged: boolean }> = {};
  for (const s of map.spaces) {
    if (s.kind === 'street' || s.kind === 'railroad' || s.kind === 'utility') {
      props[s.index] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  room.state.properties = props;
}

function initDecks(room: InternalMonopolyRoom) {
  const map = getMap(room);
  room.chanceDeck = shuffle(map.chanceCards);
  room.chestDeck = shuffle(map.chestCards);
  room.chanceDiscard = [];
  room.chestDiscard = [];
}

function pickUnusedToken(room: InternalMonopolyRoom) {
  const usedEmojis = new Set(room.state.players.map((p) => p.tokenEmoji));
  const usedColors = new Set(room.state.players.map((p) => p.color));
  const tok =
    MONOPOLY_PLAYER_TOKENS.find((t) => !usedEmojis.has(t.emoji)) ??
    MONOPOLY_PLAYER_TOKENS[room.state.players.length % MONOPOLY_PLAYER_TOKENS.length];
  const color =
    !usedColors.has(tok.color)
      ? tok.color
      : MONOPOLY_PLAYER_COLORS.find((c) => !usedColors.has(c.hex))?.hex ?? tok.color;
  return { ...tok, color };
}

function setTurnDeadline(room: InternalMonopolyRoom) {
  if (room.state.status !== 'playing' || room.state.settings.turnTimerSeconds <= 0) {
    room.state.turnDeadline = null;
    return;
  }
  room.state.turnDeadline = Date.now() + room.state.settings.turnTimerSeconds * 1000;
}

export function createMonopolyRoom(
  partialSettings: Partial<MonopolySettings> | undefined,
  isCodeTaken: (code: string) => boolean,
): InternalMonopolyRoom {
  const settings = sanitizeMonopolySettings(partialSettings);
  const code = generateRoomCode(isCodeTaken);
  const state: MonopolyRoomState = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    properties: {},
    currentPlayerIndex: 0,
    phase: 'roll',
    turnNumber: 1,
    hasRolledThisTurn: false,
    canRollAgain: false,
    lastRoll: null,
    lastCard: null,
    pendingBuyIndex: null,
    auction: null,
    debt: null,
    trades: [],
    chanceDeckCount: 16,
    chestDeckCount: 16,
    winnerId: null,
    turnDeadline: null,
    log: [],
    chat: [],
    updatedAt: Date.now(),
  };
  const room: InternalMonopolyRoom = {
    state,
    chanceDeck: [],
    chestDeck: [],
    chanceDiscard: [],
    chestDiscard: [],
    rollSeq: 0,
    logSeq: 0,
    lastActivityAt: Date.now(),
    botTimer: null,
  };
  initProperties(room);
  initDecks(room);
  monopolyRooms.set(code, room);
  return room;
}

export function getPublicMonopolyRooms(): MonopolyRoomSummary[] {
  const out: MonopolyRoomSummary[] = [];
  for (const room of monopolyRooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    out.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      maxPlayers: room.state.settings.maxPlayers,
      mapId: room.state.settings.mapId,
      status: room.state.status,
    });
  }
  return out;
}

export function attachMonopolyClient(conn: MonopolyClientConn) {
  monopolyClients.add(conn);
}

export function detachMonopolyClient(conn: MonopolyClientConn) {
  if (conn.roomCode) {
    const room = monopolyRooms.get(conn.roomCode);
    if (room && conn.sessionId) {
      const p = room.state.players.find((x) => x.id === conn.sessionId);
      if (p) {
        p.connected = false;
        broadcastRoom(room);
      } else {
        room.state.spectators = room.state.spectators.filter((s) => s.id !== conn.sessionId);
      }
    }
  }
  monopolyClients.delete(conn);
}

function addBot(room: InternalMonopolyRoom): boolean {
  if (room.state.players.length >= room.state.settings.maxPlayers) return false;
  const usedNames = new Set(room.state.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Bot ${room.state.players.length + 1}`;
  const tok = pickUnusedToken(room);
  room.state.players.push({
    id: `bot-${makeId('b')}`,
    name,
    isBot: true,
    isHost: false,
    connected: true,
    color: tok.color,
    tokenEmoji: tok.emoji,
    tokenLabel: tok.label,
    position: 0,
    cash: room.state.settings.startCash,
    inJail: false,
    jailTurns: 0,
    goojfChance: 0,
    goojfChest: 0,
    bankrupt: false,
    doublesCount: 0,
  });
  return true;
}

function startGame(room: InternalMonopolyRoom) {
  if (room.state.players.length < 2) return;
  initProperties(room);
  initDecks(room);
  room.state.status = 'playing';
  room.state.winnerId = null;
  room.state.turnNumber = 1;
  room.state.currentPlayerIndex = 0;
  room.state.phase = 'roll';
  room.state.hasRolledThisTurn = false;
  room.state.canRollAgain = false;
  room.state.lastRoll = null;
  room.state.lastCard = null;
  room.state.pendingBuyIndex = null;
  room.state.auction = null;
  room.state.debt = null;
  room.state.trades = [];
  room.state.log = [];

  for (const p of room.state.players) {
    p.position = 0;
    p.cash = room.state.settings.startCash;
    p.inJail = false;
    p.jailTurns = 0;
    p.goojfChance = 0;
    p.goojfChest = 0;
    p.bankrupt = false;
    p.doublesCount = 0;
  }

  const map = getMap(room);
  pushLog(
    room,
    'good',
    `Start gry Monopoly (${map.name})! Każdy gracz otrzymuje ${fmt(room, room.state.settings.startCash)}.`,
  );
  setTurnDeadline(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function checkWinner(room: InternalMonopolyRoom): boolean {
  const alive = activePlayers(room);
  if (alive.length <= 1) {
    clearBotTimer(room);
    room.state.status = 'finished';
    room.state.winnerId = alive[0]?.id ?? null;
    room.state.turnDeadline = null;
    if (alive[0]) {
      pushLog(
        room,
        'good',
        `🏆 ${alive[0].name} wygrywa partię Monopoly! Majątek netto: ${fmt(room, computeMonopolyNetWorth(room.state, alive[0].id))}.`,
      );
    }
    broadcastRoom(room);
    return true;
  }
  return false;
}

function chargePlayer(
  room: InternalMonopolyRoom,
  player: MonopolyPlayerState,
  creditorId: string | null,
  amount: number,
  reason: string,
): boolean {
  if (amount <= 0) return true;
  if (player.cash >= amount) {
    player.cash -= amount;
    if (creditorId) {
      const cred = room.state.players.find((p) => p.id === creditorId);
      if (cred) cred.cash += amount;
    }
    return true;
  }
  // Open debt phase so player can liquidate houses/mortgages or declare bankruptcy
  room.state.debt = {
    debtorId: player.id,
    creditorId,
    amount,
    reason,
  };
  room.state.phase = 'debt';
  const credName = creditorId
    ? room.state.players.find((p) => p.id === creditorId)?.name ?? 'gracz'
    : 'Bank';
  pushLog(
    room,
    'bad',
    `${player.name} musi zapłacić ${fmt(room, amount)} (${reason}) → ${credName}, ale ma tylko ${fmt(room, player.cash)}!`,
  );
  return false;
}

function sendToJail(room: InternalMonopolyRoom, player: MonopolyPlayerState, reason: string) {
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  player.doublesCount = 0;
  room.state.canRollAgain = false;
  room.state.pendingBuyIndex = null;
  room.state.phase = 'end_turn';
  pushLog(room, 'warn', `🔒 ${player.name} trafia do Więzienia (${reason}).`);
}

function drawCard(room: InternalMonopolyRoom, deck: 'chance' | 'chest'): MonopolyCardDef {
  const list = deck === 'chance' ? room.chanceDeck : room.chestDeck;
  const discard = deck === 'chance' ? room.chanceDiscard : room.chestDiscard;
  if (list.length === 0) {
    const map = getMap(room);
    const refill = discard.length > 0 ? discard : deck === 'chance' ? map.chanceCards : map.chestCards;
    if (deck === 'chance') {
      room.chanceDeck = shuffle(refill);
      room.chanceDiscard = [];
    } else {
      room.chestDeck = shuffle(refill);
      room.chestDiscard = [];
    }
  }
  const activeList = deck === 'chance' ? room.chanceDeck : room.chestDeck;
  return activeList.shift()!;
}

function movePlayerTo(
  room: InternalMonopolyRoom,
  player: MonopolyPlayerState,
  target: number,
  passGoBonus: boolean,
): boolean {
  const map = getMap(room);
  const oldPos = player.position;
  player.position = ((target % 40) + 40) % 40;
  if (passGoBonus && target < oldPos && target !== 10) {
    player.cash += map.goBonus;
    pushLog(room, 'good', `${player.name} mija START i pobiera ${fmt(room, map.goBonus)}.`);
    return true;
  }
  return false;
}

function startAuction(room: InternalMonopolyRoom, propertyIndex: number) {
  const alive = activePlayers(room);
  if (alive.length === 0) return;
  const startIdx = alive.findIndex((p) => p.id === getCurrentPlayer(room)?.id);
  const ordered =
    startIdx >= 0
      ? [...alive.slice(startIdx), ...alive.slice(0, startIdx)]
      : alive;
  const space = getMap(room).spaces[propertyIndex];
  room.state.pendingBuyIndex = null;
  room.state.auction = {
    propertyIndex,
    highestBid: 0,
    highestBidderId: null,
    activeBidderIds: ordered.map((p) => p.id),
    currentBidderId: ordered[0].id,
    minIncrement: 10,
    endsAt: Date.now() + 25000,
  };
  room.state.phase = 'auction';
  pushLog(room, 'warn', `🔨 Licytacja pola: ${space.name}!`);
}

function finalizeAuction(room: InternalMonopolyRoom) {
  const auc = room.state.auction;
  if (!auc) return;
  const map = getMap(room);
  const space = map.spaces[auc.propertyIndex];
  if (auc.highestBidderId && auc.highestBid > 0) {
    const winner = room.state.players.find((p) => p.id === auc.highestBidderId);
    if (winner && winner.cash >= auc.highestBid) {
      winner.cash -= auc.highestBid;
      room.state.properties[auc.propertyIndex].ownerId = winner.id;
      pushLog(
        room,
        'good',
        `🔨 ${winner.name} wygrywa licytację pola ${space.name} za ${fmt(room, auc.highestBid)}!`,
      );
    }
  } else {
    pushLog(room, 'info', `Nikt nie zalicytował pola ${space.name} — zostaje w Banku.`);
  }
  room.state.auction = null;
  room.state.phase = room.state.canRollAgain ? 'roll' : 'end_turn';
  if (room.state.canRollAgain) {
    room.state.hasRolledThisTurn = false;
  }
  setTurnDeadline(room);
}

function finishLandingPhase(room: InternalMonopolyRoom) {
  if (room.state.phase === 'decide_buy' || room.state.phase === 'auction' || room.state.phase === 'debt') {
    return;
  }
  if (room.state.canRollAgain && !getCurrentPlayer(room)?.inJail) {
    room.state.phase = 'roll';
    room.state.hasRolledThisTurn = false;
  } else {
    room.state.phase = 'end_turn';
  }
}

function resolveCardEffect(
  room: InternalMonopolyRoom,
  player: MonopolyPlayerState,
  card: MonopolyCardDef,
  diceSum: number,
) {
  const map = getMap(room);
  const eff = card.effect;
  let keepCard = false;

  if (eff.type === 'cash') {
    if (eff.delta >= 0) {
      player.cash += eff.delta;
      pushLog(room, 'good', `${player.name}: +${fmt(room, eff.delta)} (${card.title}).`);
    } else {
      chargePlayer(room, player, null, Math.abs(eff.delta), card.title);
    }
  } else if (eff.type === 'move') {
    movePlayerTo(room, player, eff.target, eff.passGo);
    resolveLanding(room, player, diceSum, false);
  } else if (eff.type === 'moveBack') {
    const newPos = (player.position - eff.steps + 40) % 40;
    player.position = newPos;
    pushLog(room, 'info', `${player.name} cofa się na: ${map.spaces[newPos].name}.`);
    resolveLanding(room, player, diceSum, false);
  } else if (eff.type === 'nearestRailroad') {
    const next =
      MONOPOLY_RAILROAD_INDICES.find((i) => i > player.position) ??
      MONOPOLY_RAILROAD_INDICES[0];
    movePlayerTo(room, player, next, true);
    resolveLanding(room, player, diceSum, false, { railroadDouble: eff.doubleRent });
  } else if (eff.type === 'nearestUtility') {
    const next =
      MONOPOLY_UTILITY_INDICES.find((i) => i > player.position) ??
      MONOPOLY_UTILITY_INDICES[0];
    movePlayerTo(room, player, next, true);
    const specialRoll = crypto.randomInt(1, 7) + crypto.randomInt(1, 7);
    resolveLanding(room, player, specialRoll, false, { utilityMult: eff.mult });
  } else if (eff.type === 'goToJail') {
    sendToJail(room, player, card.title);
  } else if (eff.type === 'getOutOfJail') {
    keepCard = true;
    if (card.deck === 'chance') player.goojfChance += 1;
    else player.goojfChest += 1;
    pushLog(room, 'good', `🎫 ${player.name} otrzymuje kartę „Wyjście z więzienia”!`);
  } else if (eff.type === 'repairs') {
    let houses = 0;
    let hotels = 0;
    for (const prop of Object.values(room.state.properties)) {
      if (prop.ownerId === player.id) {
        if (prop.houses === 5) hotels += 1;
        else houses += prop.houses;
      }
    }
    const cost = houses * eff.perHouse + hotels * eff.perHotel;
    if (cost > 0) {
      chargePlayer(
        room,
        player,
        null,
        cost,
        `${card.title} (${houses} dom., ${hotels} hot.)`,
      );
    } else {
      pushLog(room, 'info', `${player.name} nie ma budynków do remontu — 0 ${map.currency}.`);
    }
  } else if (eff.type === 'payEachPlayer') {
    const others = activePlayers(room).filter((p) => p.id !== player.id);
    const total = others.length * eff.amount;
    if (player.cash >= total) {
      player.cash -= total;
      for (const o of others) o.cash += eff.amount;
      pushLog(
        room,
        'warn',
        `${player.name} płaci po ${fmt(room, eff.amount)} każdemu graczowi (łącznie ${fmt(room, total)}).`,
      );
    } else {
      chargePlayer(room, player, null, total, card.title);
      for (const o of others) o.cash += eff.amount;
    }
  } else if (eff.type === 'collectFromEachPlayer') {
    const others = activePlayers(room).filter((p) => p.id !== player.id);
    let collected = 0;
    for (const o of others) {
      const paid = Math.min(o.cash, eff.amount);
      o.cash -= paid;
      collected += paid;
    }
    player.cash += collected;
    pushLog(room, 'good', `${player.name} zbiera ${fmt(room, collected)} od pozostałych graczy!`);
  }

  if (!keepCard) {
    if (card.deck === 'chance') room.chanceDiscard.push(card);
    else room.chestDiscard.push(card);
  }
}

function resolveLanding(
  room: InternalMonopolyRoom,
  player: MonopolyPlayerState,
  diceSum: number,
  allowCard = true,
  opts?: { railroadDouble?: boolean; utilityMult?: number },
) {
  const map = getMap(room);
  const space = map.spaces[player.position];

  if (space.kind === 'go') {
    finishLandingPhase(room);
    return;
  }
  if (space.kind === 'jail') {
    pushLog(room, 'info', `${player.name} odwiedza więzienie.`);
    finishLandingPhase(room);
    return;
  }
  if (space.kind === 'parking') {
    pushLog(room, 'info', `${player.name} odpoczywa na Bezpłatnym Parkingu.`);
    finishLandingPhase(room);
    return;
  }
  if (space.kind === 'gotojail') {
    sendToJail(room, player, 'pole Idź do więzienia');
    return;
  }
  if (space.kind === 'tax') {
    const amt = space.taxAmount ?? 100;
    if (chargePlayer(room, player, null, amt, space.name)) {
      pushLog(room, 'warn', `${player.name} płaci ${space.name}: ${fmt(room, amt)}.`);
      finishLandingPhase(room);
    }
    return;
  }
  if (space.kind === 'chance' || space.kind === 'chest') {
    if (!allowCard) {
      finishLandingPhase(room);
      return;
    }
    const card = drawCard(room, space.kind);
    room.state.lastCard = {
      id: makeId('crd'),
      playerId: player.id,
      deck: card.deck,
      title: card.title,
      text: card.text,
    };
    pushLog(
      room,
      'info',
      `${card.deck === 'chance' ? '❓ Szansa' : '💰 Kasa'}: ${player.name} ciągnie „${card.title}” — ${card.text}`,
    );
    resolveCardEffect(room, player, card, diceSum);
    finishLandingPhase(room);
    return;
  }

  // Ownable space: street / railroad / utility
  const prop = room.state.properties[space.index];
  if (!prop) {
    finishLandingPhase(room);
    return;
  }
  if (!prop.ownerId) {
    room.state.pendingBuyIndex = space.index;
    room.state.phase = 'decide_buy';
    pushLog(
      room,
      'info',
      `${player.name} staje na wolnym polu ${space.name} (cena: ${fmt(room, space.price ?? 0)}).`,
    );
    return;
  }
  if (prop.ownerId === player.id) {
    pushLog(room, 'info', `${player.name} staje na własnym polu ${space.name}.`);
    finishLandingPhase(room);
    return;
  }
  if (prop.mortgaged) {
    pushLog(room, 'info', `${space.name} jest w hipotece — brak czynszu!`);
    finishLandingPhase(room);
    return;
  }
  const owner = room.state.players.find((p) => p.id === prop.ownerId);
  const rent = getMonopolyRentForSpace(room.state, space.index, diceSum, opts);
  if (owner && rent > 0) {
    if (chargePlayer(room, player, owner.id, rent, `czynsz: ${space.name}`)) {
      pushLog(
        room,
        'warn',
        `${player.name} płaci czynsz ${fmt(room, rent)} → ${owner.name} (${space.name}).`,
      );
      finishLandingPhase(room);
    }
  } else {
    finishLandingPhase(room);
  }
}

function handleRoll(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  if (room.state.phase !== 'roll') return;
  const map = getMap(room);
  const d1 = crypto.randomInt(1, 7);
  const d2 = crypto.randomInt(1, 7);
  const sum = d1 + d2;
  const isDouble = d1 === d2;
  room.rollSeq += 1;
  room.state.lastRoll = {
    id: room.rollSeq,
    playerId: player.id,
    d1,
    d2,
    sum,
    isDouble,
  };
  room.state.hasRolledThisTurn = true;
  room.state.lastCard = null;

  if (player.inJail) {
    if (isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      player.doublesCount = 0;
      room.state.canRollAgain = false;
      pushLog(
        room,
        'good',
        `🎲 ${player.name} wyrzuca dublet (${d1}+${d2}) i wychodzi z Więzienia!`,
      );
      const target = (player.position + sum) % 40;
      movePlayerTo(room, player, target, false);
      resolveLanding(room, player, sum);
    } else {
      player.jailTurns += 1;
      pushLog(
        room,
        'info',
        `🎲 ${player.name} w Więzieniu rzuca ${d1}+${d2} (próba ${player.jailTurns}/3).`,
      );
      if (player.jailTurns >= 3) {
        if (chargePlayer(room, player, null, map.bailAmount, 'kaucja (3. próba)')) {
          player.inJail = false;
          player.jailTurns = 0;
          room.state.canRollAgain = false;
          pushLog(
            room,
            'warn',
            `${player.name} płaci przymusową kaucję ${fmt(room, map.bailAmount)} i rusza o ${sum}.`,
          );
          const target = (player.position + sum) % 40;
          movePlayerTo(room, player, target, false);
          resolveLanding(room, player, sum);
        }
      } else {
        room.state.canRollAgain = false;
        room.state.phase = 'end_turn';
      }
    }
    setTurnDeadline(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  // Normal roll
  if (isDouble) {
    player.doublesCount += 1;
    if (player.doublesCount >= 3) {
      pushLog(room, 'bad', `🎲 ${player.name} wyrzuca 3. dublet z rzędu (${d1}+${d2})!`);
      sendToJail(room, player, '3 dublety z rzędu');
      setTurnDeadline(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    room.state.canRollAgain = true;
    pushLog(room, 'good', `🎲 ${player.name} wyrzuca dublet ${d1}+${d2} = ${sum} (dodatkowy rzut)!`);
  } else {
    player.doublesCount = 0;
    room.state.canRollAgain = false;
    pushLog(room, 'info', `🎲 ${player.name} wyrzuca ${d1}+${d2} = ${sum}.`);
  }

  const target = (player.position + sum) % 40;
  movePlayerTo(room, player, target, target < player.position);
  resolveLanding(room, player, sum);
  setTurnDeadline(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function advanceToNextPlayer(room: InternalMonopolyRoom) {
  const n = room.state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (room.state.currentPlayerIndex + i) % n;
    if (!room.state.players[idx].bankrupt) {
      room.state.currentPlayerIndex = idx;
      break;
    }
  }
  const next = getCurrentPlayer(room);
  if (next) next.doublesCount = 0;
  room.state.turnNumber += 1;
  room.state.phase = 'roll';
  room.state.hasRolledThisTurn = false;
  room.state.canRollAgain = false;
  room.state.pendingBuyIndex = null;
  room.state.auction = null;
  room.state.debt = null;
  setTurnDeadline(room);
}

function handleBankruptcy(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  const debt = room.state.debt;
  const creditor =
    debt?.creditorId
      ? room.state.players.find((p) => p.id === debt.creditorId) ?? null
      : null;
  const map = getMap(room);

  // Liquidate houses first to creditor / bank
  let buildingCash = 0;
  for (const space of map.spaces) {
    const prop = room.state.properties[space.index];
    if (!prop || prop.ownerId !== player.id) continue;
    if (prop.houses > 0 && space.houseCost) {
      buildingCash += Math.floor((prop.houses * space.houseCost) / 2);
      prop.houses = 0;
    }
  }
  player.cash += buildingCash;

  if (creditor) {
    creditor.cash += Math.max(0, player.cash);
    creditor.goojfChance += player.goojfChance;
    creditor.goojfChest += player.goojfChest;
    for (const prop of Object.values(room.state.properties)) {
      if (prop.ownerId === player.id) prop.ownerId = creditor.id;
    }
    pushLog(
      room,
      'bad',
      `💀 ${player.name} bankrutuje! Cały majątek przejmuje ${creditor.name}.`,
    );
  } else {
    for (const prop of Object.values(room.state.properties)) {
      if (prop.ownerId === player.id) {
        prop.ownerId = null;
        prop.houses = 0;
        prop.mortgaged = false;
      }
    }
    pushLog(
      room,
      'bad',
      `💀 ${player.name} bankrutuje na rzecz Banku! Jego pola wracają do sprzedaży.`,
    );
  }

  player.cash = 0;
  player.goojfChance = 0;
  player.goojfChest = 0;
  player.bankrupt = true;
  room.state.debt = null;
  // Cancel any pending trades involving this player
  room.state.trades = room.state.trades.filter(
    (t) => t.fromId !== player.id && t.toId !== player.id,
  );

  if (checkWinner(room)) return;
  advanceToNextPlayer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function handlePayDebt(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  const debt = room.state.debt;
  if (!debt || debt.debtorId !== player.id) return;
  if (player.cash < debt.amount) return;
  player.cash -= debt.amount;
  if (debt.creditorId) {
    const cred = room.state.players.find((p) => p.id === debt.creditorId);
    if (cred) cred.cash += debt.amount;
  }
  pushLog(room, 'good', `${player.name} spłaca dług ${fmt(room, debt.amount)} (${debt.reason}).`);
  room.state.debt = null;
  if (player.inJail && debt.reason.includes('kaucja')) {
    player.inJail = false;
    player.jailTurns = 0;
    const rollSum = room.state.lastRoll?.sum ?? 2;
    const target = (player.position + rollSum) % 40;
    movePlayerTo(room, player, target, false);
    room.state.phase = 'end_turn';
    resolveLanding(room, player, rollSum);
  } else {
    finishLandingPhase(room);
    if (room.state.phase === 'debt') room.state.phase = 'end_turn';
  }
  setTurnDeadline(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function botShouldBuy(room: InternalMonopolyRoom, bot: MonopolyPlayerState, spaceIdx: number): boolean {
  const space = getMap(room).spaces[spaceIdx];
  const price = space.price ?? 0;
  if (bot.cash < price) return false;
  // Keep a small buffer unless completing a group
  const completesGroup =
    space.group &&
    MONOPOLY_GROUP_INDICES[space.group].filter(
      (i) => i !== spaceIdx && room.state.properties[i]?.ownerId === bot.id,
    ).length ===
      MONOPOLY_GROUP_INDICES[space.group].length - 1;
  if (completesGroup) return true;
  if (space.kind === 'railroad' && bot.cash >= price + 50) return true;
  return bot.cash >= price + 120;
}

function botRaiseLiquidCash(room: InternalMonopolyRoom, bot: MonopolyPlayerState, needed: number) {
  const map = getMap(room);
  // 1) Sell houses evenly
  let safety = 0;
  while (bot.cash < needed && safety++ < 40) {
    const sellable = map.spaces.filter((s) => canSellHouseOnSpace(room.state, bot.id, s.index));
    if (sellable.length === 0) break;
    const pick = sellable[0];
    room.state.properties[pick.index].houses -= 1;
    const gain = Math.floor((pick.houseCost ?? 50) / 2);
    bot.cash += gain;
    pushLog(room, 'info', `${bot.name} sprzedaje domek na ${pick.name} (+${fmt(room, gain)}).`);
  }
  // 2) Mortgage properties
  safety = 0;
  while (bot.cash < needed && safety++ < 30) {
    const mortgagable = map.spaces
      .filter((s) => canMortgageSpace(room.state, bot.id, s.index))
      .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (mortgagable.length === 0) break;
    const pick = mortgagable[0];
    room.state.properties[pick.index].mortgaged = true;
    const gain = pick.mortgage ?? Math.floor((pick.price ?? 0) / 2);
    bot.cash += gain;
    pushLog(room, 'info', `${bot.name} zastawia ${pick.name} (+${fmt(room, gain)}).`);
  }
}

function botManageEconomy(room: InternalMonopolyRoom, bot: MonopolyPlayerState) {
  const map = getMap(room);
  // Unmortgage if plenty of cash
  for (const space of map.spaces) {
    const prop = room.state.properties[space.index];
    if (!prop || prop.ownerId !== bot.id || !prop.mortgaged) continue;
    const cost = getUnmortgageCost(space);
    if (bot.cash >= cost + 250) {
      bot.cash -= cost;
      prop.mortgaged = false;
      pushLog(room, 'good', `${bot.name} wykupuje z hipoteki: ${space.name} (-${fmt(room, cost)}).`);
    }
  }
  // Build houses evenly if cash buffer > 220
  let built = 0;
  while (built < 4) {
    const candidates = map.spaces
      .filter(
        (s) =>
          canBuildHouseOnSpace(room.state, bot.id, s.index) &&
          bot.cash - (s.houseCost ?? 0) >= 220,
      )
      .sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    if (candidates.length === 0) break;
    const pick = candidates[0];
    bot.cash -= pick.houseCost ?? 50;
    room.state.properties[pick.index].houses += 1;
    built += 1;
    pushLog(
      room,
      'good',
      `🏠 ${bot.name} buduje ${room.state.properties[pick.index].houses === 5 ? 'HOTEL' : 'domek'} na: ${pick.name}.`,
    );
  }
}

function scheduleBotIfNeeded(room: InternalMonopolyRoom) {
  clearBotTimer(room);
  if (room.state.status !== 'playing') return;

  // Handle pending bot trade replies
  const botTrade = room.state.trades.find((t) => {
    const target = room.state.players.find((p) => p.id === t.toId);
    return target?.isBot;
  });
  if (botTrade) {
    room.botTimer = setTimeout(() => {
      if (room.state.status !== 'playing') return;
      const map = getMap(room);
      const calcVal = (cash: number, props: number[], goojf: number) =>
        cash +
        goojf * 50 +
        props.reduce((s, idx) => s + (map.spaces[idx]?.price ?? 0), 0);
      const offered = calcVal(botTrade.offerCash, botTrade.offerProps, botTrade.offerGoojf);
      const requested = calcVal(botTrade.requestCash, botTrade.requestProps, botTrade.requestGoojf);
      const accept = offered >= requested * 1.15;
      executeRespondTrade(room, botTrade.toId, botTrade.id, accept);
    }, 900);
    return;
  }

  let actor: MonopolyPlayerState | null = null;
  if (room.state.phase === 'auction' && room.state.auction?.currentBidderId) {
    actor =
      room.state.players.find((p) => p.id === room.state.auction?.currentBidderId) ?? null;
  } else if (room.state.phase === 'debt' && room.state.debt) {
    actor = room.state.players.find((p) => p.id === room.state.debt?.debtorId) ?? null;
  } else {
    actor = getCurrentPlayer(room);
  }
  if (!actor || !actor.isBot || actor.bankrupt) return;

  room.botTimer = setTimeout(() => {
    if (room.state.status !== 'playing') return;
    runBotStep(room, actor!);
  }, 850);
}

function runBotStep(room: InternalMonopolyRoom, bot: MonopolyPlayerState) {
  const map = getMap(room);

  if (room.state.phase === 'debt' && room.state.debt?.debtorId === bot.id) {
    botRaiseLiquidCash(room, bot, room.state.debt.amount);
    if (bot.cash >= room.state.debt.amount) {
      handlePayDebt(room, bot);
    } else {
      handleBankruptcy(room, bot);
    }
    return;
  }

  if (room.state.phase === 'auction' && room.state.auction?.currentBidderId === bot.id) {
    const auc = room.state.auction;
    const space = map.spaces[auc.propertyIndex];
    const baseVal = space.price ?? 100;
    const groupBonus =
      space.group &&
      MONOPOLY_GROUP_INDICES[space.group].some(
        (i) => i !== space.index && room.state.properties[i]?.ownerId === bot.id,
      )
        ? 1.25
        : 0.9;
    const maxBid = Math.min(bot.cash - 40, Math.floor(baseVal * groupBonus));
    const nextBid = auc.highestBid + auc.minIncrement;
    if (nextBid <= maxBid && auc.highestBidderId !== bot.id) {
      executeBid(room, bot, nextBid);
    } else {
      executeBidPass(room, bot);
    }
    return;
  }

  if (getCurrentPlayer(room)?.id !== bot.id) return;

  if (room.state.phase === 'roll') {
    if (bot.inJail) {
      if (bot.goojfChance + bot.goojfChest > 0) {
        executeUseJailCard(room, bot);
      } else if (bot.cash >= map.bailAmount + 200 && bot.jailTurns >= 1) {
        executePayJailBail(room, bot);
      } else {
        handleRoll(room, bot);
      }
      return;
    }
    botManageEconomy(room, bot);
    handleRoll(room, bot);
    return;
  }

  if (room.state.phase === 'decide_buy' && room.state.pendingBuyIndex !== null) {
    const idx = room.state.pendingBuyIndex;
    if (botShouldBuy(room, bot, idx)) {
      executeBuy(room, bot);
    } else {
      startAuction(room, idx);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
    }
    return;
  }

  if (room.state.phase === 'end_turn') {
    botManageEconomy(room, bot);
    advanceToNextPlayer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  }
}

function executeBuy(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  if (room.state.phase !== 'decide_buy' || room.state.pendingBuyIndex === null) return;
  const idx = room.state.pendingBuyIndex;
  const space = getMap(room).spaces[idx];
  const price = space.price ?? 0;
  if (player.cash < price) return;
  player.cash -= price;
  room.state.properties[idx].ownerId = player.id;
  room.state.pendingBuyIndex = null;
  pushLog(room, 'good', `🏷️ ${player.name} kupuje ${space.name} za ${fmt(room, price)}.`);
  if (space.group && playerOwnsFullGroup(room.state, player.id, space.group)) {
    pushLog(room, 'good', `✨ ${player.name} ma pełny monopol kolorowy — może budować domki!`);
  }
  room.state.phase = room.state.canRollAgain ? 'roll' : 'end_turn';
  if (room.state.canRollAgain) room.state.hasRolledThisTurn = false;
  setTurnDeadline(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeBid(room: InternalMonopolyRoom, player: MonopolyPlayerState, amount: number) {
  const auc = room.state.auction;
  if (!auc || room.state.phase !== 'auction') return;
  if (auc.currentBidderId !== player.id) return;
  const bid = Math.floor(Number(amount));
  const minAllowed = auc.highestBid + auc.minIncrement;
  if (bid < minAllowed || bid > player.cash) return;
  auc.highestBid = bid;
  auc.highestBidderId = player.id;
  auc.endsAt = Date.now() + 25000;
  pushLog(room, 'info', `🔨 ${player.name} licytuje ${fmt(room, bid)}.`);
  // Advance to next active bidder
  if (auc.activeBidderIds.length <= 1) {
    finalizeAuction(room);
  } else {
    const i = auc.activeBidderIds.indexOf(player.id);
    auc.currentBidderId = auc.activeBidderIds[(i + 1) % auc.activeBidderIds.length];
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeBidPass(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  const auc = room.state.auction;
  if (!auc || room.state.phase !== 'auction') return;
  if (auc.currentBidderId !== player.id) return;
  pushLog(room, 'info', `🔨 ${player.name} pasuje w licytacji.`);
  const i = auc.activeBidderIds.indexOf(player.id);
  auc.activeBidderIds = auc.activeBidderIds.filter((id) => id !== player.id);
  if (
    auc.activeBidderIds.length === 0 ||
    (auc.activeBidderIds.length === 1 && auc.highestBidderId === auc.activeBidderIds[0])
  ) {
    finalizeAuction(room);
  } else {
    auc.currentBidderId = auc.activeBidderIds[i % auc.activeBidderIds.length];
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executePayJailBail(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  if (!player.inJail || room.state.phase !== 'roll') return;
  const bail = getMap(room).bailAmount;
  if (player.cash < bail) return;
  player.cash -= bail;
  player.inJail = false;
  player.jailTurns = 0;
  pushLog(room, 'good', `${player.name} płaci kaucję ${fmt(room, bail)} i wychodzi z Więzienia.`);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeUseJailCard(room: InternalMonopolyRoom, player: MonopolyPlayerState) {
  if (!player.inJail || room.state.phase !== 'roll') return;
  if (player.goojfChance > 0) {
    player.goojfChance -= 1;
    const card = getMap(room).chanceCards.find((c) => c.effect.type === 'getOutOfJail');
    if (card) room.chanceDiscard.push(card);
  } else if (player.goojfChest > 0) {
    player.goojfChest -= 1;
    const card = getMap(room).chestCards.find((c) => c.effect.type === 'getOutOfJail');
    if (card) room.chestDiscard.push(card);
  } else {
    return;
  }
  player.inJail = false;
  player.jailTurns = 0;
  pushLog(room, 'good', `🎫 ${player.name} używa karty „Wyjście z więzienia”!`);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeRespondTrade(
  room: InternalMonopolyRoom,
  playerId: string,
  tradeId: string,
  accept: boolean,
) {
  const idx = room.state.trades.findIndex((t) => t.id === tradeId && t.toId === playerId);
  if (idx < 0) return;
  const trade = room.state.trades[idx];
  const from = room.state.players.find((p) => p.id === trade.fromId);
  const to = room.state.players.find((p) => p.id === trade.toId);
  room.state.trades.splice(idx, 1);
  if (!from || !to || from.bankrupt || to.bankrupt) {
    broadcastRoom(room);
    return;
  }
  if (!accept) {
    pushLog(room, 'info', `${to.name} odrzuca ofertę wymiany od ${from.name}.`);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }
  // Re-validate ownership & cash
  if (from.cash < trade.offerCash || to.cash < trade.requestCash) {
    pushLog(room, 'warn', `Wymiana nieudana — za mało gotówki.`);
    broadcastRoom(room);
    return;
  }
  const map = getMap(room);
  const hasNoHouses = (propIdx: number) => {
    const sp = map.spaces[propIdx];
    if (!sp?.group) return true;
    return MONOPOLY_GROUP_INDICES[sp.group].every(
      (i) => (room.state.properties[i]?.houses ?? 0) === 0,
    );
  };
  const validOffer = trade.offerProps.every(
    (p) => room.state.properties[p]?.ownerId === from.id && hasNoHouses(p),
  );
  const validReq = trade.requestProps.every(
    (p) => room.state.properties[p]?.ownerId === to.id && hasNoHouses(p),
  );
  if (!validOffer || !validReq) {
    pushLog(room, 'warn', `Wymiana nieudana — nieaktualna własność lub stoją domki.`);
    broadcastRoom(room);
    return;
  }
  const fromGoojf = from.goojfChance + from.goojfChest;
  const toGoojf = to.goojfChance + to.goojfChest;
  if (fromGoojf < trade.offerGoojf || toGoojf < trade.requestGoojf) {
    broadcastRoom(room);
    return;
  }

  from.cash = from.cash - trade.offerCash + trade.requestCash;
  to.cash = to.cash - trade.requestCash + trade.offerCash;
  for (const p of trade.offerProps) room.state.properties[p].ownerId = to.id;
  for (const p of trade.requestProps) room.state.properties[p].ownerId = from.id;
  for (let i = 0; i < trade.offerGoojf; i++) {
    if (from.goojfChance > 0) {
      from.goojfChance--;
      to.goojfChance++;
    } else if (from.goojfChest > 0) {
      from.goojfChest--;
      to.goojfChest++;
    }
  }
  for (let i = 0; i < trade.requestGoojf; i++) {
    if (to.goojfChance > 0) {
      to.goojfChance--;
      from.goojfChance++;
    } else if (to.goojfChest > 0) {
      to.goojfChest--;
      from.goojfChest++;
    }
  }
  pushLog(room, 'trade', `🤝 ${from.name} i ${to.name} sfinalizowali wymianę!`);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

export function handleMonopolyMessage(conn: MonopolyClientConn, msg: MonopolyClientMessage) {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = monopolyRooms.get(code);
    if (!room) {
      sendJson(conn.ws, { type: 'room:error', message: `Pokój „${code}” nie istnieje.` });
      return;
    }
    const sid = String(msg.sessionId || '').trim().slice(0, 64) || makeId('p');
    const cleanName = String(msg.playerName || 'Gracz').trim().slice(0, 22) || 'Gracz';

    let player = room.state.players.find((p) => p.id === sid);
    let isSpectator = false;
    if (player) {
      player.connected = true;
      if (room.state.status === 'lobby') player.name = cleanName;
    } else if (
      room.state.status === 'lobby' &&
      room.state.players.length < room.state.settings.maxPlayers
    ) {
      const tok = pickUnusedToken(room);
      player = {
        id: sid,
        name: cleanName,
        isBot: false,
        isHost: room.state.players.length === 0,
        connected: true,
        color: tok.color,
        tokenEmoji: tok.emoji,
        tokenLabel: tok.label,
        position: 0,
        cash: room.state.settings.startCash,
        inJail: false,
        jailTurns: 0,
        goojfChance: 0,
        goojfChest: 0,
        bankrupt: false,
        doublesCount: 0,
      };
      room.state.players.push(player);
    } else {
      isSpectator = true;
      if (!room.state.spectators.some((s) => s.id === sid)) {
        room.state.spectators.push({ id: sid, name: cleanName });
      }
    }

    conn.sessionId = sid;
    conn.roomCode = code;
    conn.isSpectator = isSpectator;
    broadcastRoom(room);
    return;
  }

  if (!conn.roomCode || !conn.sessionId) return;
  const room = monopolyRooms.get(conn.roomCode);
  if (!room) return;
  const player = room.state.players.find((p) => p.id === conn.sessionId) ?? null;

  switch (msg.type) {
    case 'room:leave': {
      if (player && room.state.status === 'lobby') {
        room.state.players = room.state.players.filter((p) => p.id !== conn.sessionId);
        if (player.isHost) {
          const next = room.state.players.find((p) => !p.isBot);
          if (next) next.isHost = true;
        }
      } else if (player) {
        player.connected = false;
      } else {
        room.state.spectators = room.state.spectators.filter((s) => s.id !== conn.sessionId);
      }
      conn.roomCode = null;
      conn.isSpectator = false;
      broadcastRoom(room);
      return;
    }
    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.settings = sanitizeMonopolySettings(msg.settings, room.state.settings);
      initProperties(room);
      initDecks(room);
      broadcastRoom(room);
      return;
    }
    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      if (addBot(room)) broadcastRoom(room);
      return;
    }
    case 'room:removeBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
      broadcastRoom(room);
      return;
    }
    case 'room:kickPlayer': {
      if (!player?.isHost || room.state.status !== 'lobby' || msg.playerId === conn.sessionId) return;
      room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
      broadcastRoom(room);
      return;
    }
    case 'room:transferHost': {
      if (!player?.isHost) return;
      const target = room.state.players.find((p) => p.id === msg.playerId && !p.isBot);
      if (!target) return;
      room.state.players.forEach((p) => {
        p.isHost = p.id === target.id;
      });
      broadcastRoom(room);
      return;
    }
    case 'mon:customize': {
      if (!player || room.state.status !== 'lobby') return;
      if (msg.tokenId) {
        const tok = MONOPOLY_PLAYER_TOKENS.find((t) => t.id === msg.tokenId);
        if (
          tok &&
          !room.state.players.some((p) => p.id !== player.id && p.tokenEmoji === tok.emoji)
        ) {
          player.tokenEmoji = tok.emoji;
          player.tokenLabel = tok.label;
        }
      }
      if (msg.color) {
        const col = MONOPOLY_PLAYER_COLORS.find((c) => c.hex === msg.color);
        if (
          col &&
          !room.state.players.some((p) => p.id !== player.id && p.color === col.hex)
        ) {
          player.color = col.hex;
        }
      }
      broadcastRoom(room);
      return;
    }
    case 'game:start':
    case 'game:restart': {
      if (!player?.isHost) return;
      if (room.state.status === 'lobby' && room.state.players.length < 2) {
        sendJson(conn.ws, { type: 'room:error', message: 'Potrzeba co najmniej 2 graczy!' });
        return;
      }
      startGame(room);
      return;
    }
    case 'chat:send': {
      const sender = player ?? room.state.spectators.find((s) => s.id === conn.sessionId);
      if (!sender) return;
      const text = String(msg.text || '').trim().slice(0, 220);
      if (!text) return;
      room.state.chat.push({
        id: makeId('ch'),
        playerId: conn.sessionId,
        playerName: sender.name,
        color: player?.color ?? '#94a3b8',
        text,
        ts: Date.now(),
      });
      if (room.state.chat.length > 60) room.state.chat = room.state.chat.slice(-60);
      broadcastRoom(room);
      return;
    }
    case 'chat:react': {
      if (!player) return;
      broadcastReaction(room, player, msg.reactionId);
      return;
    }
    default:
      break;
  }

  if (!player || player.bankrupt || room.state.status !== 'playing') return;

  // Property management (can be done anytime on your turn, or anytime during debt!)
  const isMyTurn = getCurrentPlayer(room)?.id === player.id;
  const map = getMap(room);

  switch (msg.type) {
    case 'mon:roll': {
      if (!isMyTurn) return;
      handleRoll(room, player);
      return;
    }
    case 'mon:buy': {
      if (!isMyTurn) return;
      executeBuy(room, player);
      return;
    }
    case 'mon:declineToAuction': {
      if (!isMyTurn || room.state.phase !== 'decide_buy' || room.state.pendingBuyIndex === null) {
        return;
      }
      startAuction(room, room.state.pendingBuyIndex);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    case 'mon:bid': {
      executeBid(room, player, msg.amount);
      return;
    }
    case 'mon:bidPass': {
      executeBidPass(room, player);
      return;
    }
    case 'mon:buildHouse': {
      if (!canBuildHouseOnSpace(room.state, player.id, msg.spaceIndex)) return;
      const space = map.spaces[msg.spaceIndex];
      const cost = space.houseCost ?? 50;
      player.cash -= cost;
      const prop = room.state.properties[msg.spaceIndex];
      prop.houses += 1;
      pushLog(
        room,
        'good',
        `🏠 ${player.name} buduje ${prop.houses === 5 ? 'HOTEL' : `domek (${prop.houses})`} na: ${space.name} (-${fmt(room, cost)}).`,
      );
      broadcastRoom(room);
      return;
    }
    case 'mon:sellHouse': {
      if (!canSellHouseOnSpace(room.state, player.id, msg.spaceIndex)) return;
      const space = map.spaces[msg.spaceIndex];
      const gain = Math.floor((space.houseCost ?? 50) / 2);
      room.state.properties[msg.spaceIndex].houses -= 1;
      player.cash += gain;
      pushLog(room, 'info', `${player.name} sprzedaje domek na ${space.name} (+${fmt(room, gain)}).`);
      broadcastRoom(room);
      return;
    }
    case 'mon:mortgage': {
      if (!canMortgageSpace(room.state, player.id, msg.spaceIndex)) return;
      const space = map.spaces[msg.spaceIndex];
      const gain = space.mortgage ?? Math.floor((space.price ?? 0) / 2);
      room.state.properties[msg.spaceIndex].mortgaged = true;
      player.cash += gain;
      pushLog(room, 'warn', `📄 ${player.name} zastawia ${space.name} (+${fmt(room, gain)}).`);
      broadcastRoom(room);
      return;
    }
    case 'mon:unmortgage': {
      const space = map.spaces[msg.spaceIndex];
      const prop = room.state.properties[msg.spaceIndex];
      if (!space || !prop || prop.ownerId !== player.id || !prop.mortgaged) return;
      const cost = getUnmortgageCost(space);
      if (player.cash < cost) return;
      player.cash -= cost;
      prop.mortgaged = false;
      pushLog(room, 'good', `📄 ${player.name} wykupuje ${space.name} z hipoteki (-${fmt(room, cost)}).`);
      broadcastRoom(room);
      return;
    }
    case 'mon:payJailBail': {
      if (!isMyTurn) return;
      executePayJailBail(room, player);
      return;
    }
    case 'mon:useJailCard': {
      if (!isMyTurn) return;
      executeUseJailCard(room, player);
      return;
    }
    case 'mon:proposeTrade': {
      const target = room.state.players.find((p) => p.id === msg.toId && !p.bankrupt);
      if (!target || target.id === player.id) return;
      const offerCash = clamp(Math.floor(Number(msg.offerCash) || 0), 0, player.cash);
      const requestCash = clamp(Math.floor(Number(msg.requestCash) || 0), 0, target.cash);
      const offerProps = (Array.isArray(msg.offerProps) ? msg.offerProps : []).filter(
        (idx) => room.state.properties[idx]?.ownerId === player.id,
      );
      const requestProps = (Array.isArray(msg.requestProps) ? msg.requestProps : []).filter(
        (idx) => room.state.properties[idx]?.ownerId === target.id,
      );
      const offerGoojf = clamp(
        Math.floor(Number(msg.offerGoojf) || 0),
        0,
        player.goojfChance + player.goojfChest,
      );
      const requestGoojf = clamp(
        Math.floor(Number(msg.requestGoojf) || 0),
        0,
        target.goojfChance + target.goojfChest,
      );
      if (
        offerCash === 0 &&
        requestCash === 0 &&
        offerProps.length === 0 &&
        requestProps.length === 0 &&
        offerGoojf === 0 &&
        requestGoojf === 0
      ) {
        return;
      }
      room.state.trades.push({
        id: makeId('tr'),
        fromId: player.id,
        toId: target.id,
        offerCash,
        requestCash,
        offerProps,
        requestProps,
        offerGoojf,
        requestGoojf,
        createdAt: Date.now(),
      });
      pushLog(room, 'trade', `🤝 ${player.name} wysyła ofertę wymiany do ${target.name}.`);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    case 'mon:respondTrade': {
      executeRespondTrade(room, player.id, msg.tradeId, msg.accept);
      return;
    }
    case 'mon:cancelTrade': {
      room.state.trades = room.state.trades.filter(
        (t) => !(t.id === msg.tradeId && t.fromId === player.id),
      );
      broadcastRoom(room);
      return;
    }
    case 'mon:payDebt': {
      handlePayDebt(room, player);
      return;
    }
    case 'mon:declareBankruptcy': {
      if (room.state.phase !== 'debt' || room.state.debt?.debtorId !== player.id) return;
      handleBankruptcy(room, player);
      return;
    }
    case 'mon:endTurn': {
      if (!isMyTurn || room.state.phase !== 'end_turn') return;
      advanceToNextPlayer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
  }
}

export function tickMonopolyRooms(now: number) {
  for (const [code, room] of monopolyRooms.entries()) {
    // Cleanup idle empty rooms after 3 hours
    if (
      room.state.players.every((p) => p.isBot || !p.connected) &&
      now - room.lastActivityAt > 3 * 60 * 60 * 1000
    ) {
      clearBotTimer(room);
      monopolyRooms.delete(code);
      continue;
    }
    if (room.state.status !== 'playing') continue;

    // Auction timeout auto-pass
    if (room.state.phase === 'auction' && room.state.auction && now >= room.state.auction.endsAt) {
      const bidder = room.state.players.find((p) => p.id === room.state.auction?.currentBidderId);
      if (bidder) executeBidPass(room, bidder);
      else finalizeAuction(room);
      continue;
    }

    // Turn timer auto-action
    if (room.state.turnDeadline && now >= room.state.turnDeadline) {
      const cur = getCurrentPlayer(room);
      if (!cur || cur.isBot) continue;
      if (room.state.phase === 'roll') {
        handleRoll(room, cur);
      } else if (room.state.phase === 'decide_buy' && room.state.pendingBuyIndex !== null) {
        startAuction(room, room.state.pendingBuyIndex);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
      } else if (room.state.phase === 'end_turn') {
        advanceToNextPlayer(room);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
      }
    }
  }
}

// Unused import guard for type-check clarity
export const _monopolyGroupsRef: MonopolyColorGroup[] = Object.keys(
  MONOPOLY_GROUP_INDICES,
) as MonopolyColorGroup[];
