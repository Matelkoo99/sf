import crypto from 'crypto';
import { WebSocket } from 'ws';
import {
  DEFAULT_EK_SETTINGS,
  EK_CARD_META,
  EK_PLAYER_COLORS,
  EK_QUICK_REACTIONS,
  EK_STEALABLE_TYPES,
  EkCardInstance,
  EkCardType,
  EkClientMessage,
  EkLogEntry,
  EkPlayerState,
  EkRoomState,
  EkRoomSummary,
  EkServerMessage,
  EkSettings,
} from './shared/ekTypes.ts';

const EK_BOT_NAMES = [
  'Mruczek (Bot)',
  'Klara (Bot)',
  'Rysiek (Bot)',
  'Luna (Bot)',
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface EkClientConn {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
}

interface InternalEkRoom {
  state: EkRoomState;
  drawDeck: EkCardInstance[];
  futurePeekPlayerId: string | null;
  futurePeekCards: EkCardType[] | null;
  eliminationCounter: number;
  nopeBotsDecided: boolean;
  nopeWindowOpenedAt: number;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
  botNopeTimer: NodeJS.Timeout | null;
}

export const ekRooms = new Map<string, InternalEkRoom>();
const ekClients = new Set<EkClientConn>();

function makeId(prefix = 'ek'): string {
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

function sendJson(ws: WebSocket, msg: EkServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function generateEkRoomCode(otherExists: (code: string) => boolean): string {
  for (let i = 0; i < 60; i++) {
    let code = 'K';
    for (let j = 0; j < 4; j++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (!ekRooms.has(code) && !otherExists(code)) return code;
  }
  return `K${crypto.randomInt(1000, 9999)}`;
}

export function sanitizeEkSettings(
  partial?: Partial<EkSettings>,
  fallback: EkSettings = DEFAULT_EK_SETTINGS,
): EkSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 4, 2, 5);
  const allowedTurns = [0, 45, 60, 90];
  const rawTurn = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTurns.includes(rawTurn) ? rawTurn : fallback.turnTimeSeconds;
  return {
    maxPlayers,
    turnTimeSeconds,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

export function createEkRoom(
  settings: EkSettings,
  otherExists: (code: string) => boolean,
): InternalEkRoom {
  const code = generateEkRoomCode(otherExists);
  const state: EkRoomState = {
    code,
    status: 'lobby',
    settings,
    players: [],
    spectators: [],
    currentTurnIndex: 0,
    turnsRemaining: 1,
    phase: 'action',
    drawDeckCount: 0,
    kittensInDeck: 0,
    discardPile: [],
    pendingAction: null,
    pendingDefuse: null,
    pendingFavor: null,
    privateFutureCards: null,
    lastEvent: null,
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
        message: 'Stół „Wybuchające Kotki” utworzony. Zaproś znajomych lub dodaj boty!',
        timestamp: Date.now(),
      },
    ],
    serverTime: Date.now(),
  };

  const room: InternalEkRoom = {
    state,
    drawDeck: [],
    futurePeekPlayerId: null,
    futurePeekCards: null,
    eliminationCounter: 0,
    nopeBotsDecided: false,
    nopeWindowOpenedAt: 0,
    lastActivityAt: Date.now(),
    botTimer: null,
    botNopeTimer: null,
  };
  ekRooms.set(code, room);
  return room;
}

function clearTimers(room: InternalEkRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.botNopeTimer) {
    clearTimeout(room.botNopeTimer);
    room.botNopeTimer = null;
  }
}

function pushLog(room: InternalEkRoom, entry: Omit<EkLogEntry, 'id' | 'timestamp'>) {
  room.state.log.unshift({ ...entry, id: makeId('log'), timestamp: Date.now() });
  if (room.state.log.length > 90) room.state.log.length = 90;
}

function sendToast(
  room: InternalEkRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad' = 'info',
  onlySessionId?: string,
) {
  for (const c of ekClients) {
    if (c.roomCode === room.state.code && (!onlySessionId || c.sessionId === onlySessionId)) {
      sendJson(c.ws, { type: 'game:toast', message, tone });
    }
  }
}

function syncDeckCounts(room: InternalEkRoom) {
  room.state.drawDeckCount = room.drawDeck.length;
  room.state.kittensInDeck = room.drawDeck.filter((c) => c.type === 'exploding_kitten').length;
  for (const p of room.state.players) {
    p.handCount = p.hand.length;
  }
}

function getMaskedState(room: InternalEkRoom, viewerId: string): EkRoomState {
  syncDeckCounts(room);
  return {
    ...room.state,
    players: room.state.players.map((p) => ({
      ...p,
      hand: p.id === viewerId ? p.hand : [],
      handCount: p.hand.length,
    })),
    privateFutureCards:
      room.futurePeekPlayerId === viewerId && room.futurePeekCards
        ? [...room.futurePeekCards]
        : null,
    serverTime: Date.now(),
  };
}

function broadcastRoom(room: InternalEkRoom) {
  room.lastActivityAt = Date.now();
  syncDeckCounts(room);
  for (const c of ekClients) {
    if (c.roomCode === room.state.code && c.sessionId) {
      sendJson(c.ws, {
        type: 'ek:state',
        state: getMaskedState(room, c.sessionId),
        youId: c.sessionId,
        isSpectator: c.isSpectator,
      });
    }
  }
}

function getActivePlayer(room: InternalEkRoom): EkPlayerState | null {
  if (room.state.players.length === 0) return null;
  const idx = clamp(room.state.currentTurnIndex, 0, room.state.players.length - 1);
  return room.state.players[idx] ?? null;
}

function findNextAliveIndex(room: InternalEkRoom, fromIndex: number): number {
  const n = room.state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIndex + step) % n;
    if (room.state.players[idx]?.alive) return idx;
  }
  return fromIndex;
}

function startTurnTimer(room: InternalEkRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function clearFuturePeek(room: InternalEkRoom) {
  room.futurePeekPlayerId = null;
  room.futurePeekCards = null;
}

function buildStarterDeckPool(): EkCardInstance[] {
  const counts: Partial<Record<EkCardType, number>> = {
    nope: 5,
    attack: 4,
    skip: 4,
    favor: 4,
    shuffle: 4,
    see_future: 5,
    cat_potato: 4,
    cat_taco: 4,
    cat_melon: 4,
    cat_rainbow: 4,
    cat_beard: 4,
  };
  const cards: EkCardInstance[] = [];
  for (const [t, count] of Object.entries(counts)) {
    for (let i = 0; i < (count ?? 0); i++) {
      cards.push({ id: makeId(t), type: t as EkCardType });
    }
  }
  return shuffle(cards);
}

function finishGame(room: InternalEkRoom, winner: EkPlayerState) {
  clearTimers(room);
  room.state.status = 'finished';
  room.state.phase = 'finished';
  room.state.winnerId = winner.id;
  room.state.turnDeadline = null;
  room.state.pendingAction = null;
  room.state.pendingDefuse = null;
  room.state.pendingFavor = null;
  clearFuturePeek(room);
  room.state.gamesPlayedInRoom += 1;

  for (const p of room.state.players) {
    let s = room.state.seriesScores.find((x) => x.playerId === p.id);
    if (!s) {
      s = { playerId: p.id, name: p.name, color: p.color, wins: 0, games: 0 };
      room.state.seriesScores.push(s);
    }
    s.name = p.name;
    s.color = p.color;
    s.games += 1;
    if (p.id === winner.id) s.wins += 1;
  }
  room.state.seriesScores.sort((a, b) => b.wins - a.wins);

  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'win',
    title: `${winner.name} przetrwał(a) jako jedyny(a)!`,
    subtitle: 'Wszystkie pozostałe kotki wybuchły — wielkie zwycięstwo przy stole.',
    timestamp: Date.now(),
  };

  pushLog(room, {
    type: 'win',
    playerName: winner.name,
    playerColor: winner.color,
    message: `${winner.name} wygrywa partię Wybuchających Kotków jako ostatni ocalały gracz!`,
  });
  sendToast(room, `${winner.name} wygrywa partię!`, 'good');
  broadcastRoom(room);
}

function startEkGame(room: InternalEkRoom): { ok: boolean; error?: string } {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy przy stole.' };
  }
  clearTimers(room);

  const pool = buildStarterDeckPool();
  const n = room.state.players.length;
  room.eliminationCounter = 0;

  for (const p of room.state.players) {
    const hand: EkCardInstance[] = [{ id: makeId('defuse'), type: 'defuse' }];
    for (let i = 0; i < 7; i++) {
      const c = pool.pop();
      if (c) hand.push(c);
    }
    p.hand = hand;
    p.handCount = hand.length;
    p.alive = true;
    p.defusedCount = 0;
    p.actionsPlayed = 0;
    p.nopesPlayed = 0;
    p.eliminatedOrder = null;
  }

  // Official rule: put remaining Defuses in deck (for 2-3p max 2 extra, for 4-5p remaining 2 or 1)
  const extraDefuses = Math.min(2, 6 - n);
  for (let i = 0; i < extraDefuses; i++) {
    pool.push({ id: makeId('defuse'), type: 'defuse' });
  }
  // Exactly (playerCount - 1) Exploding Kittens in the draw deck
  for (let i = 0; i < n - 1; i++) {
    pool.push({ id: makeId('exploding_kitten'), type: 'exploding_kitten' });
  }

  room.drawDeck = shuffle(pool);
  room.state.discardPile = [];
  room.state.status = 'playing';
  room.state.currentTurnIndex = 0;
  room.state.turnsRemaining = 1;
  room.state.phase = 'action';
  room.state.pendingAction = null;
  room.state.pendingDefuse = null;
  room.state.pendingFavor = null;
  clearFuturePeek(room);
  room.state.turnNumber = 1;
  room.state.winnerId = null;
  room.state.paused = false;
  room.state.pausedAt = null;
  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'action',
    title: 'Rozdano po 8 kart (w tym 1 Rozbrojenie)',
    subtitle: `W talii ukryto ${n - 1} ${n - 1 === 1 ? 'Wybuchającego Kotka' : 'Wybuchające Kotki'}.`,
    timestamp: Date.now(),
  };

  startTurnTimer(room);
  const first = getActivePlayer(room);
  pushLog(room, {
    type: 'info',
    message: `Partia #${room.state.gamesPlayedInRoom + 1} rozpoczęta (${n} graczy, ${n - 1} kotków w talii). Zaczyna ${first?.name ?? ''}!`,
  });

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return { ok: true };
}

function advanceTurn(room: InternalEkRoom, customTurns = 1) {
  if (room.state.status !== 'playing') return;
  clearFuturePeek(room);
  const nextIdx = findNextAliveIndex(room, room.state.currentTurnIndex);
  room.state.currentTurnIndex = nextIdx;
  room.state.turnsRemaining = customTurns;
  room.state.phase = 'action';
  room.state.turnNumber += 1;
  startTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function setTurnCompleteOrContinue(room: InternalEkRoom) {
  clearFuturePeek(room);
  if (room.state.turnsRemaining > 1) {
    room.state.turnsRemaining -= 1;
    room.state.phase = 'action';
    startTurnTimer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  } else {
    advanceTurn(room, 1);
  }
}

function resolvePendingAction(room: InternalEkRoom) {
  const pending = room.state.pendingAction;
  if (!pending) return;

  clearTimers(room);
  room.state.pendingAction = null;
  const actor = room.state.players.find((p) => p.id === pending.actorId);
  const isCanceled = pending.nopeCount % 2 === 1;

  if (isCanceled || !actor || !actor.alive) {
    room.state.phase = 'action';
    room.state.lastEvent = {
      id: makeId('ev'),
      type: 'nope',
      title: `Anulowano akcję gracza ${pending.actorName}!`,
      subtitle: `${pending.lastActorName} powstrzymał(a) zagranie kartą „Nie, nie, nie!”.`,
      cardType: 'nope',
      timestamp: Date.now(),
    };
    pushLog(room, {
      type: 'nope',
      playerName: pending.lastActorName,
      message: `${pending.lastActorName} anulował(a) kartę (${EK_CARD_META[pending.playedTypes[0]].label}) gracza ${pending.actorName}!`,
    });
    startTurnTimer(room);
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  // Action succeeds!
  switch (pending.kind) {
    case 'attack': {
      clearFuturePeek(room);
      const carried = room.state.turnsRemaining > 1 ? room.state.turnsRemaining : 0;
      const nextTurns = carried + 2;
      const nextIdx = findNextAliveIndex(room, room.state.currentTurnIndex);
      const victim = room.state.players[nextIdx];
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'action',
        title: `${actor.name} zagrywa ATAK!`,
        subtitle: `${victim?.name ?? 'Następny gracz'} musi rozegrać ${nextTurns} tury pod rząd.`,
        cardType: 'attack',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'action',
        playerName: actor.name,
        playerColor: actor.color,
        message: `${actor.name} zagrywa Atak! ${victim?.name ?? ''} otrzymuje ${nextTurns} tury do rozegrania.`,
      });
      advanceTurn(room, nextTurns);
      return;
    }

    case 'skip': {
      clearFuturePeek(room);
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'action',
        title: `${actor.name} pomija dobieranie`,
        subtitle:
          room.state.turnsRemaining > 1
            ? `Pozostała jeszcze ${room.state.turnsRemaining - 1} tura z Ataku.`
            : 'Bezpieczne zakończenie tury bez ryzyka.',
        cardType: 'skip',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'action',
        playerName: actor.name,
        playerColor: actor.color,
        message: `${actor.name} zagrywa Pomiń i kończy bieżącą turę bez dobierania karty.`,
      });
      setTurnCompleteOrContinue(room);
      return;
    }

    case 'shuffle': {
      clearFuturePeek(room);
      room.drawDeck = shuffle(room.drawDeck);
      room.state.phase = 'action';
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'action',
        title: `${actor.name} potasował(a) talię`,
        subtitle: 'Kolejność kart i ukrytych Kotków uległa całkowitej zmianie.',
        cardType: 'shuffle',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'action',
        playerName: actor.name,
        playerColor: actor.color,
        message: `${actor.name} dokładnie potasował(a) talię dobierania.`,
      });
      startTurnTimer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    case 'see_future': {
      room.futurePeekPlayerId = actor.id;
      room.futurePeekCards = room.drawDeck.slice(0, 3).map((c) => c.type);
      room.state.phase = 'action';
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'action',
        title: `${actor.name} sprawdza przyszłość`,
        subtitle: `Podejrzano w tajemnicy ${room.futurePeekCards.length} wierzchnie karty talii.`,
        cardType: 'see_future',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'action',
        playerName: actor.name,
        playerColor: actor.color,
        message: `${actor.name} podejrzał(a) 3 wierzchnie karty z talii.`,
      });
      startTurnTimer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    case 'favor': {
      const target = room.state.players.find((p) => p.id === pending.targetPlayerId && p.alive);
      if (!target || target.hand.length === 0) {
        room.state.phase = 'action';
        pushLog(room, {
          type: 'info',
          message: `Przysługa nie przyniosła karty — ${target?.name ?? 'cel'} ma pustą rękę.`,
        });
        startTurnTimer(room);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
        return;
      }
      room.state.phase = 'favor_give';
      room.state.pendingFavor = {
        fromId: actor.id,
        fromName: actor.name,
        fromColor: actor.color,
        toId: target.id,
        toName: target.name,
        deadline: room.state.settings.turnTimeSeconds > 0 ? Date.now() + 30000 : null,
      };
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'action',
        title: `${actor.name} żąda Przysługi`,
        subtitle: `${target.name} musi wybrać i oddać 1 kartę ze swojej ręki.`,
        cardType: 'favor',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'action',
        playerName: actor.name,
        playerColor: actor.color,
        message: `${actor.name} zagrywa Przysługę na graczu ${target.name}.`,
      });
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    case 'combo_pair': {
      const target = room.state.players.find((p) => p.id === pending.targetPlayerId && p.alive);
      room.state.phase = 'action';
      if (!target || target.hand.length === 0) {
        pushLog(room, { type: 'info', message: `Para gracza ${actor.name} trafiła w pustą rękę.` });
      } else {
        const idx = crypto.randomInt(target.hand.length);
        const [stolen] = target.hand.splice(idx, 1);
        actor.hand.push(stolen);
        const cardLabel = EK_CARD_META[stolen.type].label;
        sendToast(room, `Ukradłeś kartę: ${cardLabel} od gracza ${target.name}!`, 'good', actor.id);
        sendToast(room, `${actor.name} ukradł(a) Ci kartę: ${cardLabel}.`, 'warn', target.id);
        room.state.lastEvent = {
          id: makeId('ev'),
          type: 'steal',
          title: `${actor.name} kradnie kartę w parze!`,
          subtitle: `Losowa karta powędrowała z ręki gracza ${target.name}.`,
          cardType: pending.playedTypes[0],
          timestamp: Date.now(),
        };
        pushLog(room, {
          type: 'action',
          playerName: actor.name,
          playerColor: actor.color,
          message: `${actor.name} zagrał(a) Parę (2×) i ukradł(a) 1 losową kartę graczowi ${target.name}.`,
        });
      }
      startTurnTimer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    case 'combo_triple': {
      const target = room.state.players.find((p) => p.id === pending.targetPlayerId && p.alive);
      const wanted = pending.namedCardType;
      room.state.phase = 'action';
      if (target && wanted) {
        const idx = target.hand.findIndex((c) => c.type === wanted);
        const wantedLabel = EK_CARD_META[wanted].label;
        if (idx >= 0) {
          const [stolen] = target.hand.splice(idx, 1);
          actor.hand.push(stolen);
          room.state.lastEvent = {
            id: makeId('ev'),
            type: 'steal',
            title: `${actor.name} trafia Trójką!`,
            subtitle: `${target.name} musiał(a) oddać kartę „${wantedLabel}”.`,
            cardType: wanted,
            timestamp: Date.now(),
          };
          sendToast(room, `Trafiony! Przejmujesz ${wantedLabel} od ${target.name}.`, 'good', actor.id);
          sendToast(room, `${actor.name} zażądał(a) ${wantedLabel} — oddajesz tę kartę!`, 'bad', target.id);
          pushLog(room, {
            type: 'action',
            playerName: actor.name,
            playerColor: actor.color,
            message: `${actor.name} zagrał(a) Trójkę i zabrał(a) „${wantedLabel}” od gracza ${target.name}!`,
          });
        } else {
          room.state.lastEvent = {
            id: makeId('ev'),
            type: 'action',
            title: `${actor.name} pudłuje Trójką`,
            subtitle: `${target.name} nie posiada karty „${wantedLabel}”.`,
            timestamp: Date.now(),
          };
          pushLog(room, {
            type: 'info',
            playerName: actor.name,
            playerColor: actor.color,
            message: `${actor.name} zagrał(a) Trójkę żądając „${wantedLabel}”, ale ${target.name} nie ma tej karty.`,
          });
        }
      }
      startTurnTimer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    case 'combo_five': {
      room.state.phase = 'action';
      const wantedId = pending.wantedDiscardId;
      const idx = wantedId ? room.state.discardPile.findIndex((c) => c.id === wantedId) : -1;
      if (idx >= 0) {
        const [picked] = room.state.discardPile.splice(idx, 1);
        actor.hand.push(picked);
        const pickedLabel = EK_CARD_META[picked.type].label;
        room.state.lastEvent = {
          id: makeId('ev'),
          type: 'steal',
          title: `${actor.name} odbiera ze stosu (5 różnych)!`,
          subtitle: `Karta „${pickedLabel}” wraca na rękę.`,
          cardType: picked.type,
          timestamp: Date.now(),
        };
        pushLog(room, {
          type: 'action',
          playerName: actor.name,
          playerColor: actor.color,
          message: `${actor.name} zagrał(a) 5 różnych kart i zabrał(a) ze stosu kartę „${pickedLabel}”.`,
        });
      }
      startTurnTimer(room);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
  }
}

function openNopeWindow(
  room: InternalEkRoom,
  pending: Omit<InternalEkRoom['state']['pendingAction'] & {}, 'nopeCount' | 'lastActorId' | 'lastActorName' | 'deadline' | 'passedPlayerIds'>,
) {
  const now = Date.now();
  room.state.phase = 'nope_window';
  room.state.turnDeadline = null;
  room.nopeBotsDecided = false;
  room.nopeWindowOpenedAt = now;
  room.state.pendingAction = {
    ...pending,
    nopeCount: 0,
    lastActorId: pending.actorId,
    lastActorName: pending.actorName,
    deadline: now + 4200,
    passedPlayerIds: [pending.actorId],
  };
  broadcastRoom(room);
  scheduleBotNopeReaction(room);
}

function checkNopeEarlyResolve(room: InternalEkRoom) {
  const pending = room.state.pendingAction;
  if (!pending || room.state.phase !== 'nope_window') return;
  if (!room.nopeBotsDecided) return;
  if (Date.now() - room.nopeWindowOpenedAt < 950) return;

  const opponents = room.state.players.filter((p) => p.alive && p.id !== pending.lastActorId);
  const allReady = opponents.every((p) => {
    if (p.isBot) return pending.passedPlayerIds.includes(p.id);
    if (pending.passedPlayerIds.includes(p.id)) return true;
    // If human has no Nope card, allow clean resolution once bots finished deciding
    return !p.hand.some((c) => c.type === 'nope');
  });

  if (allReady) {
    resolvePendingAction(room);
  }
}

function executePlaySingleCard(
  room: InternalEkRoom,
  playerId: string,
  cardId: string,
  targetPlayerId?: string,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Teraz nie możesz zagrać tej karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || !active.alive) {
    return { ok: false, error: 'To nie jest Twoja tura.' };
  }

  const cardIdx = active.hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) return { ok: false, error: 'Nie masz tej karty w ręce.' };
  const card = active.hand[cardIdx];
  const meta = EK_CARD_META[card.type];
  if (!meta.playableSingle) {
    return { ok: false, error: `Karta „${meta.label}” nie działa jako pojedyncza akcja.` };
  }

  let target: EkPlayerState | undefined;
  if (meta.requiresTarget) {
    target = room.state.players.find(
      (p) => p.id === targetPlayerId && p.id !== active.id && p.alive && p.hand.length > 0,
    );
    if (!target) {
      return { ok: false, error: 'Wybierz żywego przeciwnika z kartami na ręce.' };
    }
  }

  active.hand.splice(cardIdx, 1);
  room.state.discardPile.push(card);
  active.actionsPlayed += 1;

  const kind = card.type as 'attack' | 'skip' | 'shuffle' | 'see_future' | 'favor';
  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'action',
    title: `${active.name}: ${meta.label}`,
    subtitle: target ? `Cel: ${target.name} · okno na „Nie, nie, nie!”` : 'Okno na kontrę „Nie, nie, nie!”',
    cardType: card.type,
    timestamp: Date.now(),
  };

  openNopeWindow(room, {
    playId: makeId('play'),
    kind,
    actorId: active.id,
    actorName: active.name,
    actorColor: active.color,
    playedTypes: [card.type],
    targetPlayerId: target?.id,
    targetPlayerName: target?.name,
  });
  return { ok: true };
}

function executePlayCombo(
  room: InternalEkRoom,
  playerId: string,
  cardIds: string[],
  targetPlayerId?: string,
  namedCardType?: EkCardType,
  wantedDiscardId?: string,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Teraz nie możesz zagrać kombinacji.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || !active.alive) {
    return { ok: false, error: 'To nie jest Twoja tura.' };
  }

  const uniqueIds = Array.from(new Set(cardIds));
  if (uniqueIds.length !== cardIds.length) {
    return { ok: false, error: 'Duplikat karty w kombinacji.' };
  }

  const selected: EkCardInstance[] = [];
  for (const id of uniqueIds) {
    const found = active.hand.find((c) => c.id === id);
    if (!found) return { ok: false, error: 'Nie wszystkie wybrane karty są w ręce.' };
    if (found.type === 'exploding_kitten') {
      return { ok: false, error: 'Nie można użyć Kotka w kombinacji.' };
    }
    selected.push(found);
  }

  if (selected.length === 2 || selected.length === 3) {
    const allSame = selected.every((c) => c.type === selected[0].type);
    if (!allSame) {
      return { ok: false, error: `Aby zagrać ${selected.length === 2 ? 'Parę' : 'Trójkę'}, wszystkie karty muszą być tego samego rodzaju.` };
    }
    const target = room.state.players.find(
      (p) => p.id === targetPlayerId && p.id !== active.id && p.alive && p.hand.length > 0,
    );
    if (!target) {
      return { ok: false, error: 'Wybierz przeciwnika, który ma co najmniej 1 kartę.' };
    }
    if (selected.length === 3 && (!namedCardType || !EK_STEALABLE_TYPES.includes(namedCardType))) {
      return { ok: false, error: 'Dla Trójki wskaż dokładnie nazwę karty, której żądasz.' };
    }

    for (const c of selected) {
      const idx = active.hand.findIndex((x) => x.id === c.id);
      if (idx >= 0) active.hand.splice(idx, 1);
      room.state.discardPile.push(c);
    }
    active.actionsPlayed += 1;

    const kind = selected.length === 2 ? 'combo_pair' : 'combo_triple';
    room.state.lastEvent = {
      id: makeId('ev'),
      type: 'action',
      title: `${active.name}: ${selected.length === 2 ? 'Para (2×)' : 'Trójka (3×)'} ${EK_CARD_META[selected[0].type].shortLabel}`,
      subtitle:
        selected.length === 3 && namedCardType
          ? `Żądanie karty „${EK_CARD_META[namedCardType].label}” od ${target.name}`
          : `Losowa kradzież od ${target.name}`,
      cardType: selected[0].type,
      timestamp: Date.now(),
    };

    openNopeWindow(room, {
      playId: makeId('play'),
      kind,
      actorId: active.id,
      actorName: active.name,
      actorColor: active.color,
      playedTypes: selected.map((c) => c.type),
      targetPlayerId: target.id,
      targetPlayerName: target.name,
      namedCardType: selected.length === 3 ? namedCardType : undefined,
    });
    return { ok: true };
  }

  if (selected.length === 5) {
    const distinctTypes = new Set(selected.map((c) => c.type));
    if (distinctTypes.size !== 5) {
      return { ok: false, error: 'Kombinacja 5 kart wymaga 5 różnych rodzajów kart.' };
    }
    const discardTarget = room.state.discardPile.find(
      (c) => c.id === wantedDiscardId && c.type !== 'exploding_kitten',
    );
    if (!discardTarget) {
      return { ok: false, error: 'Wybierz kartę ze stosu odrzuconych, którą chcesz odzyskać.' };
    }

    for (const c of selected) {
      const idx = active.hand.findIndex((x) => x.id === c.id);
      if (idx >= 0) active.hand.splice(idx, 1);
      room.state.discardPile.push(c);
    }
    active.actionsPlayed += 1;

    room.state.lastEvent = {
      id: makeId('ev'),
      type: 'action',
      title: `${active.name}: 5 różnych kart!`,
      subtitle: `Odbiór „${EK_CARD_META[discardTarget.type].label}” ze stosu odrzuconych.`,
      cardType: discardTarget.type,
      timestamp: Date.now(),
    };

    openNopeWindow(room, {
      playId: makeId('play'),
      kind: 'combo_five',
      actorId: active.id,
      actorName: active.name,
      actorColor: active.color,
      playedTypes: selected.map((c) => c.type),
      wantedDiscardId: discardTarget.id,
      wantedDiscardType: discardTarget.type,
    });
    return { ok: true };
  }

  return { ok: false, error: 'Kombinacja musi składać się z 2 jednakowych, 3 jednakowych lub 5 różnych kart.' };
}

function executePlayNope(room: InternalEkRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const pending = room.state.pendingAction;
  if (room.state.status !== 'playing' || room.state.phase !== 'nope_window' || !pending) {
    return { ok: false, error: 'Brak aktywnej akcji do skontrowania.' };
  }
  const player = room.state.players.find((p) => p.id === playerId && p.alive);
  if (!player) return { ok: false, error: 'Nie możesz zagrać tej karty.' };
  if (pending.lastActorId === player.id) {
    return { ok: false, error: 'Poczekaj na reakcję przeciwnika.' };
  }

  const nopeIdx = player.hand.findIndex((c) => c.type === 'nope');
  if (nopeIdx < 0) return { ok: false, error: 'Nie masz karty „Nie, nie, nie!” na ręce.' };

  const [nopeCard] = player.hand.splice(nopeIdx, 1);
  room.state.discardPile.push(nopeCard);
  player.nopesPlayed += 1;

  const now = Date.now();
  pending.nopeCount += 1;
  pending.lastActorId = player.id;
  pending.lastActorName = player.name;
  pending.passedPlayerIds = [player.id];
  pending.deadline = now + 4000;
  room.nopeBotsDecided = false;
  room.nopeWindowOpenedAt = now;

  const isCounterBack = pending.nopeCount % 2 === 0;
  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'nope',
    title: isCounterBack ? `${player.name}: JEDNAK TAK!` : `${player.name}: NIE, NIE, NIE!`,
    subtitle: isCounterBack
      ? `Kontra anuluje poprzednie „Nie!” — akcja znów wchodzi w życie!`
      : `Karta „Nie, nie, nie!” blokuje zagranie — ktoś jeszcze przebije?`,
    cardType: 'nope',
    timestamp: now,
  };
  pushLog(room, {
    type: 'nope',
    playerName: player.name,
    playerColor: player.color,
    message: `${player.name} rzuca „Nie, nie, nie!” (${isCounterBack ? 'akcja przywrócona!' : 'akcja zablokowana!'}).`,
  });

  broadcastRoom(room);
  scheduleBotNopeReaction(room);
  return { ok: true };
}

function executePassNope(room: InternalEkRoom, playerId: string) {
  const pending = room.state.pendingAction;
  if (room.state.status !== 'playing' || room.state.phase !== 'nope_window' || !pending) return;
  if (!pending.passedPlayerIds.includes(playerId)) {
    pending.passedPlayerIds.push(playerId);
    checkNopeEarlyResolve(room);
  }
}

function executeDrawCard(room: InternalEkRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  if (room.state.status !== 'playing' || room.state.phase !== 'action') {
    return { ok: false, error: 'Teraz nie można dobrać karty.' };
  }
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId || !active.alive) {
    return { ok: false, error: 'To nie jest Twoja tura.' };
  }

  clearFuturePeek(room);
  const top = room.drawDeck.shift();
  if (!top) {
    // Safety fallback if deck somehow empties
    setTurnCompleteOrContinue(room);
    return { ok: true };
  }

  if (top.type === 'exploding_kitten') {
    const defuseIdx = active.hand.findIndex((c) => c.type === 'defuse');
    if (defuseIdx >= 0) {
      const [defuseCard] = active.hand.splice(defuseIdx, 1);
      room.state.discardPile.push(defuseCard);
      active.defusedCount += 1;
      room.state.phase = 'defuse_insert';
      room.state.turnDeadline = null;
      room.state.pendingDefuse = {
        playerId: active.id,
        playerName: active.name,
        playerColor: active.color,
        deckCount: room.drawDeck.length,
        deadline: room.state.settings.turnTimeSeconds > 0 ? Date.now() + 30000 : null,
      };
      room.state.lastEvent = {
        id: makeId('ev'),
        type: 'defuse',
        title: `${active.name} trafia na WYBUCHAJĄCEGO KOTKA — ROZBROJENIE!`,
        subtitle: `${active.name} zużywa Rozbrojenie i wsuwa Kotka z powrotem w tajne miejsce w talii.`,
        cardType: 'defuse',
        timestamp: Date.now(),
      };
      pushLog(room, {
        type: 'defuse',
        playerName: active.name,
        playerColor: active.color,
        message: `${active.name} dobrał(a) Wybuchającego Kotka i rozbroił(a) go! Teraz wsuwa Kotka w talię.`,
      });
      sendToast(room, `${active.name} rozbroił(a) Wybuchającego Kotka!`, 'warn');
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return { ok: true };
    }

    // BOOM! Eliminated!
    active.alive = false;
    room.eliminationCounter += 1;
    active.eliminatedOrder = room.eliminationCounter;
    room.state.discardPile.push(top);
    for (const leftover of active.hand) {
      room.state.discardPile.push(leftover);
    }
    active.hand = [];
    active.handCount = 0;

    room.state.lastEvent = {
      id: makeId('ev'),
      type: 'explosion',
      title: `KABUUM! ${active.name} WYBUCHA!`,
      subtitle: 'Brak karty Rozbrojenia — gracz odpada z gry.',
      cardType: 'exploding_kitten',
      timestamp: Date.now(),
    };
    pushLog(room, {
      type: 'danger',
      playerName: active.name,
      playerColor: active.color,
      message: `KABUUM! ${active.name} dobrał(a) Wybuchającego Kotka bez Rozbrojenia i odpada z gry!`,
    });
    sendToast(room, `KABUUM! ${active.name} wybucha!`, 'bad');

    const survivors = room.state.players.filter((p) => p.alive);
    if (survivors.length <= 1 && survivors[0]) {
      finishGame(room, survivors[0]);
      return { ok: true };
    }

    advanceTurn(room, 1);
    return { ok: true };
  }

  // Safe card drawn!
  active.hand.push(top);
  const drawnLabel = EK_CARD_META[top.type].label;
  sendToast(room, `Dobrałeś bezpieczną kartę: ${drawnLabel}`, 'good', active.id);
  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'draw',
    title: `${active.name} dobiera bezpieczną kartę`,
    subtitle:
      room.state.turnsRemaining > 1
        ? `Pozostaje jeszcze ${room.state.turnsRemaining - 1} tura do rozegrania.`
        : 'Tura zakończona bezpiecznie.',
    timestamp: Date.now(),
  };
  pushLog(room, {
    type: 'info',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} dobrał(a) bezpiecznie 1 kartę i zakończył(a) turę.`,
  });

  setTurnCompleteOrContinue(room);
  return { ok: true };
}

function executeInsertKitten(
  room: InternalEkRoom,
  playerId: string,
  rawIndex: number,
): { ok: boolean; error?: string } {
  const pending = room.state.pendingDefuse;
  if (room.state.status !== 'playing' || room.state.phase !== 'defuse_insert' || !pending) {
    return { ok: false, error: 'Brak kotka do ukrycia.' };
  }
  if (pending.playerId !== playerId) {
    return { ok: false, error: 'Tylko rozbrajający gracz wybiera pozycję kotka.' };
  }

  const index = clamp(Math.floor(Number(rawIndex) || 0), 0, room.drawDeck.length);
  room.drawDeck.splice(index, 0, { id: makeId('exploding_kitten'), type: 'exploding_kitten' });
  room.state.pendingDefuse = null;

  pushLog(room, {
    type: 'defuse',
    playerName: pending.playerName,
    playerColor: pending.playerColor,
    message: `${pending.playerName} ukrył(a) Wybuchającego Kotka z powrotem w talii.`,
  });

  setTurnCompleteOrContinue(room);
  return { ok: true };
}

function executeGiveFavorCard(
  room: InternalEkRoom,
  playerId: string,
  cardId: string,
): { ok: boolean; error?: string } {
  const favor = room.state.pendingFavor;
  if (room.state.status !== 'playing' || room.state.phase !== 'favor_give' || !favor) {
    return { ok: false, error: 'Brak aktywnej Przysługi.' };
  }
  if (favor.toId !== playerId) {
    return { ok: false, error: 'Nie Ty oddajesz kartę w tej Przysłudze.' };
  }

  const giver = room.state.players.find((p) => p.id === favor.toId && p.alive);
  const receiver = room.state.players.find((p) => p.id === favor.fromId && p.alive);
  if (!giver || !receiver) {
    room.state.pendingFavor = null;
    room.state.phase = 'action';
    startTurnTimer(room);
    broadcastRoom(room);
    return { ok: false, error: 'Gracz nieaktywny.' };
  }

  const idx = giver.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return { ok: false, error: 'Nie masz tej karty na ręce.' };

  const [givenCard] = giver.hand.splice(idx, 1);
  receiver.hand.push(givenCard);
  room.state.pendingFavor = null;
  room.state.phase = 'action';

  const cardLabel = EK_CARD_META[givenCard.type].label;
  sendToast(room, `Otrzymałeś w Przysłudze: ${cardLabel} od ${giver.name}!`, 'good', receiver.id);
  room.state.lastEvent = {
    id: makeId('ev'),
    type: 'steal',
    title: `${giver.name} oddaje kartę ${receiver.name}`,
    subtitle: 'Przysługa została spłacona.',
    cardType: 'favor',
    timestamp: Date.now(),
  };
  pushLog(room, {
    type: 'action',
    playerName: giver.name,
    playerColor: giver.color,
    message: `${giver.name} przekazał(a) 1 kartę graczowi ${receiver.name} w ramach Przysługi.`,
  });

  startTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return { ok: true };
}

function scheduleBotNopeReaction(room: InternalEkRoom) {
  if (room.botNopeTimer) {
    clearTimeout(room.botNopeTimer);
    room.botNopeTimer = null;
  }
  if (room.state.paused || room.state.status !== 'playing' || room.state.phase !== 'nope_window') return;

  room.botNopeTimer = setTimeout(() => {
    room.botNopeTimer = null;
    const pending = room.state.pendingAction;
    if (!pending || room.state.paused || room.state.phase !== 'nope_window') return;

    const aliveOpponents = room.state.players.filter(
      (p) => p.alive && p.id !== pending.lastActorId,
    );

    // Check if any bot wants to Nope!
    for (const bot of aliveOpponents) {
      if (!bot.isBot) continue;
      const hasNope = bot.hand.some((c) => c.type === 'nope');
      if (!hasNope) {
        if (!pending.passedPlayerIds.includes(bot.id)) pending.passedPlayerIds.push(bot.id);
        continue;
      }

      const nextAlive = room.state.players[findNextAliveIndex(room, room.state.currentTurnIndex)];
      const isTargeted = pending.targetPlayerId === bot.id;
      const isNextVictimOfAttack = pending.kind === 'attack' && nextAlive?.id === bot.id;
      const isOwnBlockedAction =
        pending.nopeCount % 2 === 1 && pending.actorId === bot.id &&
        (pending.kind === 'attack' || pending.kind === 'skip' || pending.kind === 'combo_triple');

      let nopeChance = 0;
      if (isOwnBlockedAction) nopeChance = 0.55;
      else if (pending.nopeCount % 2 === 0 && (isTargeted || isNextVictimOfAttack)) {
        nopeChance = pending.kind === 'attack' || pending.kind === 'combo_triple' ? 0.65 : 0.45;
      }

      if (Math.random() < nopeChance) {
        executePlayNope(room, bot.id);
        return;
      }

      if (!pending.passedPlayerIds.includes(bot.id)) {
        pending.passedPlayerIds.push(bot.id);
      }
    }

    room.nopeBotsDecided = true;
    checkNopeEarlyResolve(room);
  }, 950);
}

function chooseBotFavorCard(bot: EkPlayerState): EkCardInstance | undefined {
  const priority: EkCardType[] = [
    'cat_potato',
    'cat_taco',
    'cat_melon',
    'cat_rainbow',
    'cat_beard',
    'shuffle',
    'see_future',
    'favor',
    'skip',
    'attack',
    'nope',
    'defuse',
  ];
  for (const type of priority) {
    const found = bot.hand.find((c) => c.type === type);
    if (found) return found;
  }
  return bot.hand[0];
}

function chooseBotMove(room: InternalEkRoom) {
  if (room.state.paused || room.state.status !== 'playing') return;

  if (room.state.phase === 'defuse_insert' && room.state.pendingDefuse) {
    const bot = room.state.players.find((p) => p.id === room.state.pendingDefuse?.playerId && p.isBot);
    if (!bot) return;
    // Trap next player near top! (index 0 or 1)
    const idx = room.drawDeck.length > 1 && Math.random() < 0.35 ? 1 : 0;
    executeInsertKitten(room, bot.id, idx);
    return;
  }

  if (room.state.phase === 'favor_give' && room.state.pendingFavor) {
    const bot = room.state.players.find((p) => p.id === room.state.pendingFavor?.toId && p.isBot);
    if (!bot) return;
    const card = chooseBotFavorCard(bot);
    if (card) executeGiveFavorCard(room, bot.id, card.id);
    return;
  }

  if (room.state.phase !== 'action') return;
  const bot = getActivePlayer(room);
  if (!bot || !bot.isBot || !bot.alive) return;

  const opponents = room.state.players.filter((p) => p.alive && p.id !== bot.id && p.hand.length > 0);
  const richestOpponent = [...opponents].sort((a, b) => b.hand.length - a.hand.length)[0];

  const knowTopIsKitten =
    room.futurePeekPlayerId === bot.id &&
    room.futurePeekCards &&
    room.futurePeekCards[0] === 'exploding_kitten';

  // 1. If bot knows top card is Exploding Kitten, escape!
  if (knowTopIsKitten) {
    const attack = bot.hand.find((c) => c.type === 'attack');
    if (attack) {
      executePlaySingleCard(room, bot.id, attack.id);
      return;
    }
    const skip = bot.hand.find((c) => c.type === 'skip');
    if (skip) {
      executePlaySingleCard(room, bot.id, skip.id);
      return;
    }
    const shuf = bot.hand.find((c) => c.type === 'shuffle');
    if (shuf) {
      executePlaySingleCard(room, bot.id, shuf.id);
      return;
    }
  }

  // 2. Peek future if haven't yet
  const seeFuture = bot.hand.find((c) => c.type === 'see_future');
  if (seeFuture && room.futurePeekPlayerId !== bot.id && Math.random() < 0.72) {
    executePlaySingleCard(room, bot.id, seeFuture.id);
    return;
  }

  // 3. Play 3-of-a-kind if holding 3 identical non-defuse/non-nope cards
  const byType = new Map<EkCardType, EkCardInstance[]>();
  for (const c of bot.hand) {
    const arr = byType.get(c.type) ?? [];
    arr.push(c);
    byType.set(c.type, arr);
  }
  if (richestOpponent) {
    for (const [type, list] of byType.entries()) {
      if (type !== 'defuse' && type !== 'nope' && list.length >= 3) {
        executePlayCombo(
          room,
          bot.id,
          list.slice(0, 3).map((c) => c.id),
          richestOpponent.id,
          'defuse',
        );
        return;
      }
    }
    // 4. Play Pair on Cat Cards
    for (const [type, list] of byType.entries()) {
      if (type.startsWith('cat_') && list.length >= 2) {
        executePlayCombo(
          room,
          bot.id,
          list.slice(0, 2).map((c) => c.id),
          richestOpponent.id,
        );
        return;
      }
    }
  }

  // 5. Play Favor occasionally
  const favor = bot.hand.find((c) => c.type === 'favor');
  if (favor && richestOpponent && Math.random() < 0.45) {
    executePlaySingleCard(room, bot.id, favor.id, richestOpponent.id);
    return;
  }

  // 6. Attack or Skip when under attack or high kitten probability
  const kittenProb = room.drawDeck.length > 0 ? room.state.kittensInDeck / room.drawDeck.length : 0;
  if (room.state.turnsRemaining > 1 || kittenProb >= 0.34) {
    const attack = bot.hand.find((c) => c.type === 'attack');
    if (attack && Math.random() < 0.6) {
      executePlaySingleCard(room, bot.id, attack.id);
      return;
    }
    const skip = bot.hand.find((c) => c.type === 'skip');
    if (skip && Math.random() < 0.55) {
      executePlaySingleCard(room, bot.id, skip.id);
      return;
    }
  }

  // 7. Otherwise draw card to end turn!
  executeDrawCard(room, bot.id);
}

function scheduleBotIfNeeded(room: InternalEkRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.paused || room.state.status !== 'playing') return;

  if (room.state.phase === 'defuse_insert' && room.state.pendingDefuse) {
    const p = room.state.players.find((pl) => pl.id === room.state.pendingDefuse?.playerId);
    if (!p?.isBot) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      chooseBotMove(room);
    }, 900);
    return;
  }

  if (room.state.phase === 'favor_give' && room.state.pendingFavor) {
    const p = room.state.players.find((pl) => pl.id === room.state.pendingFavor?.toId);
    if (!p?.isBot) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      chooseBotMove(room);
    }, 850);
    return;
  }

  if (room.state.phase === 'action') {
    const active = getActivePlayer(room);
    if (!active || !active.isBot) return;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      chooseBotMove(room);
    }, 1050);
  }
}

export function attachEkClient(conn: EkClientConn) {
  ekClients.add(conn);
}

export function detachEkClient(conn: EkClientConn) {
  ekClients.delete(conn);
  if (conn.roomCode && conn.sessionId) {
    const room = ekRooms.get(conn.roomCode);
    if (room) {
      const p = room.state.players.find((pl) => pl.id === conn.sessionId);
      const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
      if (p) p.connected = false;
      if (s) s.connected = false;
      broadcastRoom(room);
    }
  }
}

export function getPublicEkRooms(): EkRoomSummary[] {
  const list: EkRoomSummary[] = [];
  for (const room of ekRooms.values()) {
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

export function tickEkRooms(now: number) {
  for (const [code, room] of ekRooms.entries()) {
    const hasConnectedHuman =
      room.state.players.some((p) => !p.isBot && p.connected) ||
      room.state.spectators.some((s) => s.connected);
    if (!hasConnectedHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
      clearTimers(room);
      ekRooms.delete(code);
      continue;
    }

    if (room.state.status !== 'playing' || room.state.paused) continue;

    // 1. Resolve Nope window when deadline expires
    if (room.state.phase === 'nope_window' && room.state.pendingAction && now >= room.state.pendingAction.deadline) {
      resolvePendingAction(room);
      continue;
    }

    // 2. Auto-handle Defuse reinsertion timeout
    if (
      room.state.phase === 'defuse_insert' &&
      room.state.pendingDefuse?.deadline &&
      now >= room.state.pendingDefuse.deadline
    ) {
      executeInsertKitten(room, room.state.pendingDefuse.playerId, crypto.randomInt(room.drawDeck.length + 1));
      continue;
    }

    // 3. Auto-handle Favor give timeout
    if (
      room.state.phase === 'favor_give' &&
      room.state.pendingFavor?.deadline &&
      now >= room.state.pendingFavor.deadline
    ) {
      const giver = room.state.players.find((p) => p.id === room.state.pendingFavor?.toId);
      const card = giver ? chooseBotFavorCard(giver) : undefined;
      if (giver && card) {
        executeGiveFavorCard(room, giver.id, card.id);
      }
      continue;
    }

    // 4. Auto-draw when active turn deadline expires
    if (room.state.phase === 'action' && room.state.turnDeadline && now >= room.state.turnDeadline) {
      const active = getActivePlayer(room);
      if (active && !active.isBot) {
        pushLog(room, {
          type: 'info',
          playerName: active.name,
          playerColor: active.color,
          message: `Czas tury minął — automatyczne dobranie karty przez ${active.name}.`,
        });
        executeDrawCard(room, active.id);
      }
    }
  }
}

export function handleEkMessage(conn: EkClientConn, msg: EkClientMessage) {
  if (msg.type === 'room:join') {
    const code = String(msg.roomCode || '').trim().toUpperCase();
    const room = ekRooms.get(code);
    if (!room) {
      sendJson(conn.ws, { type: 'room:error', message: `Pokój „${code}” nie istnieje.` });
      return;
    }
    const sessionId = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
    const name = String(msg.playerName || 'Kot').trim().slice(0, 22) || 'Kot';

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
          EK_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
          EK_PLAYER_COLORS[room.state.players.length % EK_PLAYER_COLORS.length];
        const isHost = room.state.players.every((p) => p.isBot);
        room.state.players.push({
          id: sessionId,
          name,
          color,
          isBot: false,
          isHost,
          connected: true,
          alive: true,
          handCount: 0,
          hand: [],
          defusedCount: 0,
          actionsPlayed: 0,
          nopesPlayed: 0,
          eliminatedOrder: null,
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
    ekClients.add(conn);
    broadcastRoom(room);
    return;
  }

  if (!conn.roomCode || !conn.sessionId) return;
  const room = ekRooms.get(conn.roomCode);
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
      ekClients.delete(conn);
      broadcastRoom(room);
      break;
    }

    case 'room:updateSettings': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      room.state.settings = sanitizeEkSettings(msg.settings, room.state.settings);
      broadcastRoom(room);
      break;
    }

    case 'room:addBot': {
      if (!player?.isHost || room.state.status !== 'lobby') return;
      if (room.state.players.length >= room.state.settings.maxPlayers) {
        sendJson(conn.ws, { type: 'game:toast', message: 'Pokój jest już pełny (maks. 5 graczy).', tone: 'warn' });
        return;
      }
      const usedNames = new Set(room.state.players.map((p) => p.name));
      const name = EK_BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Kocur Bot ${room.state.players.length + 1}`;
      const usedColors = new Set(room.state.players.map((p) => p.color));
      const color =
        EK_PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
        EK_PLAYER_COLORS[room.state.players.length % EK_PLAYER_COLORS.length];
      room.state.players.push({
        id: `bot-${crypto.randomBytes(4).toString('hex')}`,
        name,
        color,
        isBot: true,
        isHost: false,
        connected: true,
        alive: true,
        handCount: 0,
        hand: [],
        defusedCount: 0,
        actionsPlayed: 0,
        nopesPlayed: 0,
        eliminatedOrder: null,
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
      for (const c of ekClients) {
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
      const res = startEkGame(room);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd startu.', tone: 'warn' });
      break;
    }

    case 'game:restart': {
      if (!player?.isHost) return;
      startEkGame(room);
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
        if (room.state.pendingAction) room.state.pendingAction.deadline += delta;
        if (room.state.pendingDefuse?.deadline) room.state.pendingDefuse.deadline += delta;
        if (room.state.pendingFavor?.deadline) room.state.pendingFavor.deadline += delta;
        pushLog(room, { type: 'info', message: `${player.name} wznowił(a) grę.` });
        scheduleBotIfNeeded(room);
        scheduleBotNopeReaction(room);
      }
      broadcastRoom(room);
      break;
    }

    case 'ek:playCard': {
      if (conn.isSpectator) return;
      const res = executePlaySingleCard(room, conn.sessionId, msg.cardId, msg.targetPlayerId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd zagrania karty.', tone: 'warn' });
      break;
    }

    case 'ek:playCombo': {
      if (conn.isSpectator) return;
      const res = executePlayCombo(
        room,
        conn.sessionId,
        msg.cardIds ?? [],
        msg.targetPlayerId,
        msg.namedCardType,
        msg.wantedDiscardId,
      );
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd kombinacji.', tone: 'warn' });
      break;
    }

    case 'ek:nope': {
      if (conn.isSpectator) return;
      const res = executePlayNope(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Nie można skontrować.', tone: 'warn' });
      break;
    }

    case 'ek:passNope': {
      if (conn.isSpectator) return;
      executePassNope(room, conn.sessionId);
      break;
    }

    case 'ek:drawCard': {
      if (conn.isSpectator) return;
      const res = executeDrawCard(room, conn.sessionId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd dobierania.', tone: 'warn' });
      break;
    }

    case 'ek:insertKitten': {
      if (conn.isSpectator) return;
      const res = executeInsertKitten(room, conn.sessionId, msg.index);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd ukrycia kotka.', tone: 'warn' });
      break;
    }

    case 'ek:giveFavorCard': {
      if (conn.isSpectator) return;
      const res = executeGiveFavorCard(room, conn.sessionId, msg.cardId);
      if (!res.ok) sendJson(conn.ws, { type: 'game:toast', message: res.error ?? 'Błąd przekazania karty.', tone: 'warn' });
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
      const rx = EK_QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
      if (!rx) return;
      for (const c of ekClients) {
        if (c.roomCode === room.state.code) {
          sendJson(c.ws, {
            type: 'ek:reaction',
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
