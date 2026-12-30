import express from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ALL_ANIMAL_KEYS,
  ANIMAL_META,
  DEFAULT_ROOM_SETTINGS,
  GREEN_DIE_FACES,
  HERD_KEYS,
  HerdAnimalKey,
  HerdInventory,
  LeaderboardEntry,
  MAX_PASTURES_PER_TIER,
  MatchHighlights,
  PASTURE_TIERS,
  PLAYER_COLORS,
  QUICK_REACTIONS,
  RANCHO_K6_FACES,
  RED_DIE_FACES,
  RoomSettings,
  RoomState,
  RoomSummary,
  WsClientMessage,
  WsServerMessage,
  createEmptyHerd,
  createEmptyStats,
  getDistinctSpeciesCount,
  getHerdRabbitValue,
  getInitialBank,
  hasFullWinningHerd,
} from './shared/gameTypes.ts';
import {
  attachCatanClient,
  catanRooms,
  createCatanRoom,
  detachCatanClient,
  getPublicCatanRooms,
  handleCatanMessage,
  sanitizeCatanSettings,
  tickCatanRooms,
} from './catanServer.ts';
import type { CatanClientMessage } from './shared/catanTypes.ts';
import {
  attachTtrClient,
  createTtrRoom,
  detachTtrClient,
  getPublicTtrRooms,
  handleTtrMessage,
  sanitizeTtrSettings,
  tickTtrRooms,
  ttrRooms,
} from './ttrServer.ts';
import type { TtrClientMessage } from './shared/ttrTypes.ts';
import {
  attachEkClient,
  createEkRoom,
  detachEkClient,
  ekRooms,
  getPublicEkRooms,
  handleEkMessage,
  sanitizeEkSettings,
  tickEkRooms,
} from './ekServer.ts';
import type { EkClientMessage } from './shared/ekTypes.ts';
import {
  attachSplendorClient,
  createSplendorRoom,
  detachSplendorClient,
  getPublicSplendorRooms,
  handleSplendorMessage,
  sanitizeSplendorSettings,
  splendorRooms,
  tickSplendorRooms,
} from './splendorServer.ts';
import type { SplendorClientMessage } from './shared/splendorTypes.ts';
import {
  attachCitadelsClient,
  citadelsRooms,
  createCitadelsRoom,
  detachCitadelsClient,
  getPublicCitadelsRooms,
  handleCitadelsMessage,
  sanitizeCitadelsSettings,
  tickCitadelsRooms,
} from './citadelsServer.ts';
import type { CitadelsClientMessage } from './shared/citadelsTypes.ts';
import {
  attachSheriffClient,
  createSheriffRoom,
  detachSheriffClient,
  getPublicSheriffRooms,
  handleSheriffMessage,
  sanitizeSheriffSettings,
  sheriffRooms,
  tickSheriffRooms,
} from './sheriffServer.ts';
import type { SheriffClientMessage } from './shared/sheriffTypes.ts';
import {
  attachKeyflowerClient,
  createKeyflowerRoom,
  detachKeyflowerClient,
  getPublicKeyflowerRooms,
  handleKeyflowerMessage,
  keyflowerRooms,
  sanitizeKeyflowerSettings,
  tickKeyflowerRooms,
} from './keyflowerServer.ts';
import type { KeyflowerClientMessage } from './shared/keyflowerTypes.ts';
import {
  attachMonopolyClient,
  createMonopolyRoom,
  detachMonopolyClient,
  getPublicMonopolyRooms,
  handleMonopolyMessage,
  monopolyRooms,
  sanitizeMonopolySettings,
  tickMonopolyRooms,
} from './monopolyServer.ts';
import type { MonopolyClientMessage } from './shared/monopolyTypes.ts';
import {
  attachPokerClient,
  createPokerRoom,
  detachPokerClient,
  getPublicPokerRooms,
  handlePokerMessage,
  pokerRooms,
  sanitizePokerSettings,
  tickPokerRooms,
} from './pokerServer.ts';
import type { PokerClientMessage } from './shared/pokerTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const BOT_NAMES = [
  'Kasia (Bot)',
  'Tomek (Bot)',
  'Zofia (Bot)',
  'Marek (Bot)',
  'Ania (Bot)',
  'Piotr (Bot)',
  'Ola (Bot)',
];

// Lightweight persistent leaderboard (persists across restarts when filesystem allows)
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
let leaderboard: LeaderboardEntry[] = [];

function loadLeaderboard() {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf8'));
      if (Array.isArray(raw)) {
        leaderboard = raw.slice(0, 100);
      }
    }
  } catch {
    leaderboard = [];
  }
}

function saveLeaderboard() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(leaderboard.slice(0, 100), null, 2));
  } catch {
    // ignore read-only container fs errors
  }
}

function recordLeaderboardGame(room: InternalRoom, winnerId: string) {
  const now = Date.now();
  for (const p of room.state.players) {
    if (p.isBot) continue;
    const key = p.name.trim();
    if (!key) continue;
    const val = getHerdRabbitValue(p.herd);
    let entry = leaderboard.find((e) => e.name.toLowerCase() === key.toLowerCase());
    if (!entry) {
      entry = { name: key, wins: 0, games: 0, bestValue: 0, lastPlayedAt: now };
      leaderboard.push(entry);
    }
    entry.games += 1;
    if (p.id === winnerId) entry.wins += 1;
    if (val > entry.bestValue) entry.bestValue = val;
    entry.lastPlayedAt = now;
  }
  leaderboard.sort((a, b) => b.wins - a.wins || b.bestValue - a.bestValue || b.games - a.games);
  saveLeaderboard();
}

loadLeaderboard();

interface ClientConnection {
  ws: WebSocket;
  sessionId: string | null;
  roomCode: string | null;
  isSpectator: boolean;
  isAlive: boolean;
}

interface InternalRoom {
  state: RoomState;
  rollCounter: number;
  lastActivityAt: number;
  botTimer: NodeJS.Timeout | null;
  botTradeTimer: NodeJS.Timeout | null;
  rollResolveTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, InternalRoom>();
const clients = new Set<ClientConnection>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    }
    if (
      !rooms.has(code) &&
      !catanRooms.has(code) &&
      !ttrRooms.has(code) &&
      !ekRooms.has(code) &&
      !splendorRooms.has(code) &&
      !citadelsRooms.has(code) &&
      !sheriffRooms.has(code) &&
      !keyflowerRooms.has(code) &&
      !monopolyRooms.has(code)
    )
      return code;
  }
  return `F${crypto.randomInt(1000, 9999)}`;
}

function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomInt(100000).toString(36)}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function sanitizeSettings(partial?: Partial<RoomSettings>, fallback = DEFAULT_ROOM_SETTINGS): RoomSettings {
  const maxPlayers = clamp(Number(partial?.maxPlayers ?? fallback.maxPlayers) || 6, 2, 8);
  const mode = partial?.mode === 'rancho' ? 'rancho' : partial?.mode === 'classic_extended' ? 'classic_extended' : fallback.mode;
  const foxRule = partial?.foxRule === 'lose_all' ? 'lose_all' : partial?.foxRule === 'keep_one' ? 'keep_one' : fallback.foxRule;
  const bankScaling =
    partial?.bankScaling === 'fixed_128'
      ? 'fixed_128'
      : partial?.bankScaling === 'scaled'
      ? 'scaled'
      : fallback.bankScaling;
  const allowedDurations = [0, 5, 10, 15, 20, 30, 45];
  const rawDuration = Number(partial?.gameDurationMinutes ?? fallback.gameDurationMinutes);
  const gameDurationMinutes = allowedDurations.includes(rawDuration) ? rawDuration : fallback.gameDurationMinutes;
  const allowedTurnTimes = [0, 30, 60, 90, 120];
  const rawTurnTime = Number(partial?.turnTimeSeconds ?? fallback.turnTimeSeconds);
  const turnTimeSeconds = allowedTurnTimes.includes(rawTurnTime) ? rawTurnTime : fallback.turnTimeSeconds;

  return {
    maxPlayers,
    mode,
    useBadger: typeof partial?.useBadger === 'boolean' ? partial.useBadger : fallback.useBadger,
    foxRule,
    bankScaling,
    gameDurationMinutes,
    turnTimeSeconds,
    allowPlayerTrades:
      typeof partial?.allowPlayerTrades === 'boolean' ? partial.allowPlayerTrades : fallback.allowPlayerTrades,
    finishFullRoundOnTimeout:
      typeof partial?.finishFullRoundOnTimeout === 'boolean'
        ? partial.finishFullRoundOnTimeout
        : fallback.finishFullRoundOnTimeout,
    lastChanceRound:
      typeof partial?.lastChanceRound === 'boolean' ? partial.lastChanceRound : fallback.lastChanceRound,
    isPublic: typeof partial?.isPublic === 'boolean' ? partial.isPublic : fallback.isPublic,
  };
}

function createRoom(initialSettings?: Partial<RoomSettings>): InternalRoom {
  const code = generateRoomCode();
  const settings = sanitizeSettings(initialSettings);
  const bank = getInitialBank(settings.maxPlayers, settings.bankScaling);
  const room: InternalRoom = {
    state: {
      code,
      status: 'lobby',
      settings,
      players: [],
      spectators: [],
      bank,
      badgerInPool: settings.useBadger,
      currentTurnIndex: 0,
      turnPhase: 'trade',
      hasTradedThisTurn: false,
      pendingBadgerAnimal: null,
      pendingTradeOffer: null,
      paused: false,
      pausedAt: null,
      timeoutPendingEnd: false,
      lastChanceActive: false,
      lastChanceTriggeredBy: null,
      turnNumber: 1,
      roundNumber: 1,
      turnDeadline: null,
      gameDeadline: null,
      startedAt: null,
      lastRoll: null,
      winnerId: null,
      winReason: null,
      rankings: [],
      highlights: {},
      seriesScores: [],
      gamesPlayedInRoom: 0,
      log: [
        {
          id: makeId('log'),
          type: 'info',
          message: `Pokój ${code} został utworzony. Zaproś znajomych lub dodaj boty!`,
          timestamp: Date.now(),
        },
      ],
      serverTime: Date.now(),
    },
    rollCounter: 0,
    lastActivityAt: Date.now(),
    botTimer: null,
    botTradeTimer: null,
    rollResolveTimer: null,
  };
  rooms.set(code, room);
  return room;
}

function clearRoomTimers(room: InternalRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.botTradeTimer) {
    clearTimeout(room.botTradeTimer);
    room.botTradeTimer = null;
  }
  if (room.rollResolveTimer) {
    clearTimeout(room.rollResolveTimer);
    room.rollResolveTimer = null;
  }
}

function pushLog(
  room: InternalRoom,
  entry: Omit<RoomState['log'][number], 'id' | 'timestamp'>,
) {
  room.state.log.push({
    ...entry,
    id: makeId('log'),
    timestamp: Date.now(),
  });
  if (room.state.log.length > 100) {
    room.state.log = room.state.log.slice(-100);
  }
}

function sendJson(ws: WebSocket, payload: WsServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: InternalRoom) {
  room.state.serverTime = Date.now();
  room.lastActivityAt = Date.now();
  for (const conn of clients) {
    if (conn.roomCode === room.state.code && conn.sessionId) {
      sendJson(conn.ws, {
        type: 'room:state',
        state: room.state,
        youId: conn.sessionId,
        isSpectator: conn.isSpectator,
      });
    }
  }
}

function broadcastRaw(room: InternalRoom, payload: WsServerMessage) {
  for (const conn of clients) {
    if (conn.roomCode === room.state.code) {
      sendJson(conn.ws, payload);
    }
  }
}

function sendToastToRoom(
  room: InternalRoom,
  message: string,
  tone: 'info' | 'good' | 'warn' | 'bad',
) {
  broadcastRaw(room, { type: 'game:toast', message, tone });
}

function getActivePlayer(room: InternalRoom) {
  if (room.state.players.length === 0) return null;
  const idx = clamp(room.state.currentTurnIndex, 0, room.state.players.length - 1);
  return room.state.players[idx] ?? null;
}

function computeHighlights(room: InternalRoom): MatchHighlights {
  const h: MatchHighlights = {};
  for (const p of room.state.players) {
    if (p.stats.animalsLost > 0 && (!h.mostUnlucky || p.stats.animalsLost > h.mostUnlucky.lost)) {
      h.mostUnlucky = { name: p.name, lost: p.stats.animalsLost };
    }
    if (p.stats.trades > 0 && (!h.bestTrader || p.stats.trades > h.bestTrader.trades)) {
      h.bestTrader = { name: p.name, trades: p.stats.trades };
    }
    if (p.stats.dogsUsed > 0 && (!h.bestDefender || p.stats.dogsUsed > h.bestDefender.dogs)) {
      h.bestDefender = { name: p.name, dogs: p.stats.dogsUsed };
    }
    if (p.stats.bestGainValue > 0 && (!h.bestRoll || p.stats.bestGainValue > h.bestRoll.value)) {
      h.bestRoll = { name: p.name, summary: p.stats.bestRollSummary, value: p.stats.bestGainValue };
    }
  }
  return h;
}

function computeRankings(room: InternalRoom, winnerId: string | null) {
  return [...room.state.players]
    .sort((a, b) => {
      if (winnerId && a.id === winnerId) return -1;
      if (winnerId && b.id === winnerId) return 1;
      const aFull = hasFullWinningHerd(a.herd) ? 1 : 0;
      const bFull = hasFullWinningHerd(b.herd) ? 1 : 0;
      if (bFull !== aFull) return bFull - aFull;
      const valDiff = getHerdRabbitValue(b.herd) - getHerdRabbitValue(a.herd);
      if (valDiff !== 0) return valDiff;
      const specDiff = getDistinctSpeciesCount(b.herd) - getDistinctSpeciesCount(a.herd);
      if (specDiff !== 0) return specDiff;
      for (const k of ['horse', 'cow', 'pig', 'sheep', 'rabbit'] as HerdAnimalKey[]) {
        if (b.herd[k] !== a.herd[k]) return b.herd[k] - a.herd[k];
      }
      return 0;
    })
    .map((p) => ({
      playerId: p.id,
      name: p.name,
      color: p.color,
      rabbitValue: getHerdRabbitValue(p.herd),
      speciesCount: getDistinctSpeciesCount(p.herd),
      isWinner: p.id === winnerId,
      stats: { ...p.stats },
    }));
}

function updateSeriesScores(room: InternalRoom, winnerId: string) {
  room.state.gamesPlayedInRoom += 1;
  for (const p of room.state.players) {
    const val = getHerdRabbitValue(p.herd);
    let s = room.state.seriesScores.find((x) => x.playerId === p.id);
    if (!s) {
      s = { playerId: p.id, name: p.name, color: p.color, wins: 0, games: 0, bestValue: 0 };
      room.state.seriesScores.push(s);
    }
    s.name = p.name;
    s.color = p.color;
    s.games += 1;
    if (p.id === winnerId) s.wins += 1;
    if (val > s.bestValue) s.bestValue = val;
  }
  room.state.seriesScores.sort((a, b) => b.wins - a.wins || b.bestValue - a.bestValue);
}

function finishGame(room: InternalRoom, winnerId: string, reason: 'full_herd' | 'time_up' | 'last_chance') {
  clearRoomTimers(room);
  room.state.status = 'finished';
  room.state.turnPhase = 'finished';
  room.state.winnerId = winnerId;
  room.state.winReason = reason;
  room.state.turnDeadline = null;
  room.state.pendingTradeOffer = null;
  room.state.paused = false;
  room.state.pausedAt = null;
  room.state.timeoutPendingEnd = false;
  room.state.lastChanceActive = false;
  room.state.highlights = computeHighlights(room);
  room.state.rankings = computeRankings(room, winnerId);
  updateSeriesScores(room, winnerId);
  recordLeaderboardGame(room, winnerId);

  const winner = room.state.players.find((p) => p.id === winnerId);
  if (winner) {
    const reasonText =
      reason === 'full_herd'
        ? 'zgromadził komplet wszystkich 5 gatunków'
        : reason === 'last_chance'
        ? 'wygrał po rundzie ostatniej szansy'
        : 'osiągnął najwyższą wartość stada po upływie czasu';
    pushLog(room, {
      type: 'win',
      playerName: winner.name,
      playerColor: winner.color,
      message: `${winner.name} zostaje Superfarmerem — ${reasonText}!`,
    });
    sendToastToRoom(room, `${winner.name} wygrywa partię!`, 'good');
  }
  broadcastRoom(room);
}

function startTurnTimer(room: InternalRoom) {
  if (room.state.settings.turnTimeSeconds > 0 && room.state.status === 'playing' && !room.state.paused) {
    room.state.turnDeadline = Date.now() + room.state.settings.turnTimeSeconds * 1000;
  } else {
    room.state.turnDeadline = null;
  }
}

function formatAnimalList(counts: Partial<HerdInventory>): string {
  const parts: string[] = [];
  for (const key of ALL_ANIMAL_KEYS) {
    const val = counts[key] ?? 0;
    if (val > 0) {
      const meta = ANIMAL_META[key];
      const name = val === 1 ? meta.label.toLowerCase() : meta.plural.toLowerCase();
      parts.push(`${val}× ${name}`);
    }
  }
  return parts.join(', ');
}

function handleWinCheck(room: InternalRoom, playerId: string): boolean {
  const player = room.state.players.find((p) => p.id === playerId);
  if (!player || !hasFullWinningHerd(player.herd)) return false;

  const isLastInRound = room.state.currentTurnIndex === room.state.players.length - 1;
  if (room.state.settings.lastChanceRound && !isLastInRound && !room.state.lastChanceActive) {
    room.state.lastChanceActive = true;
    room.state.lastChanceTriggeredBy = player.name;
    pushLog(room, {
      type: 'info',
      playerName: player.name,
      playerColor: player.color,
      message: `${player.name} zebrał(a) komplet 5 gatunków! Runda ostatniej szansy dla pozostałych graczy.`,
    });
    sendToastToRoom(room, `${player.name} ma komplet! Ostatnia szansa do końca rundy.`, 'warn');
    return false;
  }

  if (!room.state.lastChanceActive) {
    finishGame(room, player.id, 'full_herd');
    return true;
  }
  return false;
}

function addPlayerOrSpectator(
  room: InternalRoom,
  sessionId: string,
  rawName: string,
): { ok: boolean; isSpectator: boolean; error?: string } {
  const name = (rawName || 'Farmer').trim().slice(0, 22) || 'Farmer';

  // Returning player reconnect
  const existing = room.state.players.find((p) => p.id === sessionId);
  if (existing) {
    existing.connected = true;
    existing.name = name;
    return { ok: true, isSpectator: false };
  }

  // Already a spectator
  const existingSpec = room.state.spectators.find((s) => s.id === sessionId);
  if (existingSpec) {
    existingSpec.connected = true;
    existingSpec.name = name;
    return { ok: true, isSpectator: true };
  }

  // If game already started or room full -> join cleanly as Spectator!
  if (room.state.status !== 'lobby' || room.state.players.length >= room.state.settings.maxPlayers) {
    room.state.spectators.push({ id: sessionId, name, connected: true });
    pushLog(room, {
      type: 'info',
      message: `${name} dołączył(a) jako obserwator.`,
    });
    return { ok: true, isSpectator: true };
  }

  const usedColors = new Set(room.state.players.map((p) => p.color));
  const color = PLAYER_COLORS.find((c) => !usedColors.has(c)) ?? PLAYER_COLORS[room.state.players.length % PLAYER_COLORS.length];
  const isHost = room.state.players.every((p) => p.isBot);

  room.state.players.push({
    id: sessionId,
    name,
    color,
    isBot: false,
    isHost,
    connected: true,
    herd: createEmptyHerd(),
    pastures: { 1: 0, 2: 0, 4: 0 },
    hasBadger: false,
    stats: createEmptyStats(),
    joinedAt: Date.now(),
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
    message: `${name} dołączył(a) do pokoju.`,
  });

  return { ok: true, isSpectator: false };
}

function addBot(room: InternalRoom): boolean {
  if (room.state.status !== 'lobby') return false;
  if (room.state.players.length >= room.state.settings.maxPlayers) return false;
  const usedNames = new Set(room.state.players.map((p) => p.name));
  const name =
    BOT_NAMES.find((n) => !usedNames.has(n)) ??
    `Farmer Bot ${room.state.players.length + 1}`;
  const usedColors = new Set(room.state.players.map((p) => p.color));
  const color =
    PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
    PLAYER_COLORS[room.state.players.length % PLAYER_COLORS.length];

  room.state.players.push({
    id: `bot-${crypto.randomBytes(4).toString('hex')}`,
    name,
    color,
    isBot: true,
    isHost: false,
    connected: true,
    herd: createEmptyHerd(),
    pastures: { 1: 0, 2: 0, 4: 0 },
    hasBadger: false,
    stats: createEmptyStats(),
    joinedAt: Date.now(),
  });

  pushLog(room, {
    type: 'info',
    playerName: name,
    playerColor: color,
    message: `Dodano bota: ${name}.`,
  });
  return true;
}

function startGame(room: InternalRoom): { ok: boolean; error?: string } {
  if (room.state.players.length < 2) {
    return { ok: false, error: 'Potrzeba co najmniej 2 graczy (możesz dodać bota!).' };
  }
  clearRoomTimers(room);

  const bank = getInitialBank(room.state.players.length, room.state.settings.bankScaling);

  for (const p of room.state.players) {
    p.herd = createEmptyHerd();
    p.pastures = { 1: 0, 2: 0, 4: 0 };
    p.hasBadger = false;
    p.stats = createEmptyStats();
    if (bank.rabbit > 0) {
      p.herd.rabbit = 1;
      bank.rabbit -= 1;
    }
    if (room.state.settings.mode === 'rancho') {
      p.pastures[1] = 1;
    }
  }

  room.state.bank = bank;
  room.state.badgerInPool = room.state.settings.useBadger;
  room.state.status = 'playing';
  room.state.currentTurnIndex = 0;
  room.state.turnPhase = 'trade';
  room.state.hasTradedThisTurn = false;
  room.state.pendingBadgerAnimal = null;
  room.state.pendingTradeOffer = null;
  room.state.paused = false;
  room.state.pausedAt = null;
  room.state.timeoutPendingEnd = false;
  room.state.lastChanceActive = false;
  room.state.lastChanceTriggeredBy = null;
  room.state.turnNumber = 1;
  room.state.roundNumber = 1;
  room.state.lastRoll = null;
  room.state.winnerId = null;
  room.state.winReason = null;
  room.state.rankings = [];
  room.state.highlights = {};
  room.state.startedAt = Date.now();
  room.state.gameDeadline =
    room.state.settings.gameDurationMinutes > 0
      ? Date.now() + room.state.settings.gameDurationMinutes * 60 * 1000
      : null;

  startTurnTimer(room);

  const first = getActivePlayer(room);
  const modeLabel =
    room.state.settings.mode === 'rancho'
      ? 'Rancho (z kostką K6 i pastwiskami)'
      : 'Klasyczny Rozszerzony';
  pushLog(room, {
    type: 'info',
    message: `Rozpoczęto partię #${room.state.gamesPlayedInRoom + 1} (${room.state.players.length} os., ${modeLabel}). Zaczyna ${first?.name ?? ''}!`,
  });

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return { ok: true };
}

function validateParityTrade(
  giveHerd: HerdInventory,
  recvHerd: HerdInventory,
  give: Partial<HerdInventory>,
  receive: Partial<HerdInventory>,
  targetLabel: string,
): { ok: boolean; error?: string; cleanGive: Partial<HerdInventory>; cleanReceive: Partial<HerdInventory> } {
  let giveValue = 0;
  let receiveValue = 0;
  let giveTotal = 0;
  let receiveTotal = 0;
  const cleanGive: Partial<HerdInventory> = {};
  const cleanReceive: Partial<HerdInventory> = {};

  for (const key of ALL_ANIMAL_KEYS) {
    const g = Math.floor(Number(give[key] ?? 0));
    const r = Math.floor(Number(receive[key] ?? 0));
    if (g < 0 || r < 0 || !Number.isFinite(g) || !Number.isFinite(r)) {
      return { ok: false, error: 'Nieprawidłowa liczba zwierząt.', cleanGive, cleanReceive };
    }
    if (g > 0 && r > 0) {
      return { ok: false, error: 'Nie możesz oddawać i odbierać tego samego gatunku.', cleanGive, cleanReceive };
    }
    if (g > 0) {
      if (giveHerd[key] < g) {
        return { ok: false, error: `Brakuje Ci: ${ANIMAL_META[key].plural.toLowerCase()}.`, cleanGive, cleanReceive };
      }
      cleanGive[key] = g;
      giveValue += g * ANIMAL_META[key].rabbitValue;
      giveTotal += g;
    }
    if (r > 0) {
      if (recvHerd[key] < r) {
        return { ok: false, error: `${targetLabel} nie ma: ${ANIMAL_META[key].plural.toLowerCase()}.`, cleanGive, cleanReceive };
      }
      cleanReceive[key] = r;
      receiveValue += r * ANIMAL_META[key].rabbitValue;
      receiveTotal += r;
    }
  }

  if (giveTotal === 0 || receiveTotal === 0) {
    return { ok: false, error: 'Wybierz zwierzęta do oddania i otrzymania.', cleanGive, cleanReceive };
  }
  if (giveValue !== receiveValue) {
    return {
      ok: false,
      error: `Nierówna wymiana: oddajesz wartość ${giveValue}, otrzymujesz ${receiveValue} kr.`,
      cleanGive,
      cleanReceive,
    };
  }
  return { ok: true, cleanGive, cleanReceive };
}

function executeTrade(
  room: InternalRoom,
  playerId: string,
  give: Partial<HerdInventory>,
  receive: Partial<HerdInventory>,
): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (room.state.status !== 'playing') return { ok: false, error: 'Gra nie jest aktywna.' };
  if (room.state.turnPhase !== 'trade') return { ok: false, error: 'Wymiana jest możliwa tylko przed rzutem.' };
  if (room.state.hasTradedThisTurn) return { ok: false, error: 'W tej turze wykonano już wymianę.' };
  if (room.state.pendingTradeOffer) return { ok: false, error: 'Najpierw anuluj lub dokończ ofertę dla gracza.' };

  const v = validateParityTrade(active.herd, room.state.bank, give, receive, 'Stado główne');
  if (!v.ok) return { ok: false, error: v.error };

  for (const key of ALL_ANIMAL_KEYS) {
    const g = v.cleanGive[key] ?? 0;
    const r = v.cleanReceive[key] ?? 0;
    if (g > 0) {
      active.herd[key] -= g;
      room.state.bank[key] += g;
    }
    if (r > 0) {
      room.state.bank[key] -= r;
      active.herd[key] += r;
    }
  }

  room.state.hasTradedThisTurn = true;
  active.stats.trades += 1;
  pushLog(room, {
    type: 'trade',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} wymienił(a) ${formatAnimalList(v.cleanGive)} na ${formatAnimalList(v.cleanReceive)} (z bankiem).`,
  });

  if (handleWinCheck(room, active.id)) return { ok: true };
  broadcastRoom(room);
  return { ok: true };
}

function proposePlayerTrade(
  room: InternalRoom,
  fromId: string,
  toPlayerId: string,
  give: Partial<HerdInventory>,
  receive: Partial<HerdInventory>,
): { ok: boolean; error?: string } {
  if (!room.state.settings.allowPlayerTrades) {
    return { ok: false, error: 'Wymiana między graczami jest wyłączona w tym pokoju.' };
  }
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== fromId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (room.state.turnPhase !== 'trade' || room.state.hasTradedThisTurn) {
    return { ok: false, error: 'Nie możesz teraz zaproponować wymiany.' };
  }
  if (toPlayerId === fromId) return { ok: false, error: 'Nie możesz handlować sam ze sobą.' };
  const target = room.state.players.find((p) => p.id === toPlayerId);
  if (!target) return { ok: false, error: 'Nie znaleziono wybranego gracza.' };

  const v = validateParityTrade(active.herd, target.herd, give, receive, target.name);
  if (!v.ok) return { ok: false, error: v.error };

  const offerId = makeId('offer');
  room.state.pendingTradeOffer = {
    id: offerId,
    fromId: active.id,
    fromName: active.name,
    fromColor: active.color,
    toId: target.id,
    toName: target.name,
    give: v.cleanGive,
    receive: v.cleanReceive,
    createdAt: Date.now(),
  };

  pushLog(room, {
    type: 'trade',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} proponuje graczowi ${target.name}: ${formatAnimalList(v.cleanGive)} za ${formatAnimalList(v.cleanReceive)}.`,
  });
  broadcastRoom(room);

  // If recipient is a Bot, decide smartly after ~900ms
  if (target.isBot) {
    if (room.botTradeTimer) clearTimeout(room.botTradeTimer);
    room.botTradeTimer = setTimeout(() => {
      room.botTradeTimer = null;
      const offer = room.state.pendingTradeOffer;
      if (!offer || offer.id !== offerId) return;

      // Bot accepts if it doesn't lose its ONLY winning species copy, and gains a species it lacks or a dog
      let losesLastGoal = false;
      let gainsUseful = false;
      for (const k of ALL_ANIMAL_KEYS) {
        const giveOut = offer.receive[k] ?? 0; // bot gives 'receive'
        const getIn = offer.give[k] ?? 0; // bot gets 'give'
        if (giveOut > 0 && ANIMAL_META[k].isVictoryGoal && target.herd[k] - giveOut === 0) {
          losesLastGoal = true;
        }
        if (getIn > 0 && target.herd[k] === 0) {
          gainsUseful = true;
        }
      }
      const accept = !losesLastGoal && (gainsUseful || Math.random() < 0.35);
      respondPlayerTrade(room, target.id, offerId, accept);
    }, 900);
  }

  return { ok: true };
}

function respondPlayerTrade(
  room: InternalRoom,
  responderId: string,
  offerId: string,
  accept: boolean,
): { ok: boolean; error?: string } {
  const offer = room.state.pendingTradeOffer;
  if (!offer || offer.id !== offerId) return { ok: false, error: 'Oferta wygasła.' };
  if (offer.toId !== responderId) return { ok: false, error: 'Ta oferta nie jest skierowana do Ciebie.' };

  const from = room.state.players.find((p) => p.id === offer.fromId);
  const to = room.state.players.find((p) => p.id === offer.toId);
  room.state.pendingTradeOffer = null;

  if (!accept || !from || !to) {
    pushLog(room, {
      type: 'info',
      message: `${to?.name ?? 'Gracz'} odrzucił(a) ofertę wymiany od ${from?.name ?? 'gracza'}.`,
    });
    sendToastToRoom(room, `${to?.name ?? 'Gracz'} odrzucił(a) wymianę.`, 'info');
    broadcastRoom(room);
    return { ok: true };
  }

  const v = validateParityTrade(from.herd, to.herd, offer.give, offer.receive, to.name);
  if (!v.ok) {
    sendToastToRoom(room, 'Wymiana nie doszła do skutku (zmiana stanu stada).', 'warn');
    broadcastRoom(room);
    return { ok: false, error: v.error };
  }

  for (const key of ALL_ANIMAL_KEYS) {
    const g = v.cleanGive[key] ?? 0;
    const r = v.cleanReceive[key] ?? 0;
    if (g > 0) {
      from.herd[key] -= g;
      to.herd[key] += g;
    }
    if (r > 0) {
      to.herd[key] -= r;
      from.herd[key] += r;
    }
  }

  room.state.hasTradedThisTurn = true;
  from.stats.trades += 1;
  from.stats.playerTrades += 1;
  to.stats.trades += 1;
  to.stats.playerTrades += 1;

  pushLog(room, {
    type: 'trade',
    playerName: from.name,
    playerColor: from.color,
    message: `Wymiana zaakceptowana! ${from.name} oddał(a) ${formatAnimalList(v.cleanGive)}, a ${to.name} oddał(a) ${formatAnimalList(v.cleanReceive)}.`,
  });
  sendToastToRoom(room, `${from.name} i ${to.name} wymienili się zwierzętami!`, 'good');

  if (handleWinCheck(room, from.id)) return { ok: true };
  if (hasFullWinningHerd(to.herd) && !room.state.settings.lastChanceRound) {
    finishGame(room, to.id, 'full_herd');
    return { ok: true };
  }
  broadcastRoom(room);
  return { ok: true };
}

function executeBuyPasture(
  room: InternalRoom,
  playerId: string,
  tier: 1 | 2 | 4,
): { ok: boolean; error?: string } {
  if (room.state.settings.mode !== 'rancho') {
    return { ok: false, error: 'Pastwiska są dostępne tylko w trybie Rancho.' };
  }
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (room.state.turnPhase !== 'trade') return { ok: false, error: 'Pastwisko kupisz tylko przed rzutem.' };
  if (room.state.hasTradedThisTurn) return { ok: false, error: 'W tej turze wykonano już akcję wymiany.' };
  if (![1, 2, 4].includes(tier)) return { ok: false, error: 'Nieprawidłowe pastwisko.' };

  if (active.pastures[tier] >= MAX_PASTURES_PER_TIER) {
    return { ok: false, error: 'Masz już maksymalną liczbę tych pastwisk.' };
  }
  if (active.herd.rabbit < tier) {
    return { ok: false, error: `Potrzebujesz ${tier} ${tier === 1 ? 'królika' : 'królików'}.` };
  }

  const info = PASTURE_TIERS.find((p) => p.tier === tier)!;
  active.herd.rabbit -= tier;
  room.state.bank.rabbit += tier;
  active.pastures[tier] += 1;
  room.state.hasTradedThisTurn = true;
  active.stats.trades += 1;

  pushLog(room, {
    type: 'trade',
    playerName: active.name,
    playerColor: active.color,
    message: `${active.name} kupił(a) ${info.label.toLowerCase()} (poziom ${tier}) za ${tier} ${tier === 1 ? 'królika' : 'królików'}.`,
  });
  broadcastRoom(room);
  return { ok: true };
}

function advanceTurn(room: InternalRoom) {
  if (room.state.status !== 'playing') return;
  const n = room.state.players.length;
  if (n === 0) return;

  const wasLastInRound = room.state.currentTurnIndex === n - 1;

  // Check end-of-round conditions for Last Chance or Finish-Full-Round-On-Timeout!
  if (wasLastInRound) {
    if (room.state.lastChanceActive) {
      const rankings = computeRankings(room, null);
      if (rankings[0]) {
        finishGame(room, rankings[0].playerId, 'last_chance');
        return;
      }
    }
    if (room.state.timeoutPendingEnd) {
      const rankings = computeRankings(room, null);
      if (rankings[0]) {
        finishGame(room, rankings[0].playerId, 'time_up');
        return;
      }
    }
  }

  room.state.currentTurnIndex = (room.state.currentTurnIndex + 1) % n;
  room.state.turnNumber += 1;
  if (room.state.currentTurnIndex === 0) {
    room.state.roundNumber += 1;
  }
  room.state.turnPhase = 'trade';
  room.state.hasTradedThisTurn = false;
  room.state.pendingBadgerAnimal = null;
  room.state.pendingTradeOffer = null;
  startTurnTimer(room);
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeRoll(room: InternalRoom, playerId: string): { ok: boolean; error?: string } {
  if (room.state.paused) return { ok: false, error: 'Gra jest wstrzymana.' };
  const active = getActivePlayer(room);
  if (!active || active.id !== playerId) return { ok: false, error: 'To nie jest Twoja tura.' };
  if (room.state.status !== 'playing') return { ok: false, error: 'Gra nie jest aktywna.' };
  if (room.state.turnPhase !== 'trade' && room.state.turnPhase !== 'roll') {
    return { ok: false, error: 'Nie możesz teraz rzucić kostkami.' };
  }

  room.state.pendingTradeOffer = null;
  active.stats.rolls += 1;

  const greenIndex = crypto.randomInt(GREEN_DIE_FACES.length);
  const redIndex = crypto.randomInt(RED_DIE_FACES.length);
  const greenFace = GREEN_DIE_FACES[greenIndex];
  const redFace = RED_DIE_FACES[redIndex];
  const isRancho = room.state.settings.mode === 'rancho';
  const ranchoK6Index = isRancho ? crypto.randomInt(RANCHO_K6_FACES.length) : undefined;
  const ranchoK6Value = ranchoK6Index !== undefined ? RANCHO_K6_FACES[ranchoK6Index] : undefined;

  const badgerUsedAs: HerdAnimalKey | null =
    room.state.settings.useBadger && active.hasBadger && room.state.pendingBadgerAnimal
      ? room.state.pendingBadgerAnimal
      : null;

  const losses: Partial<HerdInventory> = {};
  const gains: Partial<HerdInventory> = {};
  const shortage: Partial<HerdInventory> = {};

  let foxStruck = false;
  let wolfStruck = false;
  let blockedFox = false;
  let blockedWolf = false;
  let sufferedUnblockedPredator = false;
  let badgerTransferredTo: string | null = null;
  let ranchoClearedTier: 1 | 2 | 4 | null = null;
  let ranchoProtectedTier = false;

  const rolledFox = greenFace === 'fox' || redFace === 'fox';
  const rolledWolf = greenFace === 'wolf' || redFace === 'wolf';

  if (rolledFox || rolledWolf) {
    if (isRancho && ranchoK6Value !== undefined) {
      ranchoClearedTier = ranchoK6Value;
      ranchoProtectedTier = active.pastures[ranchoK6Value] > 0;
    }
  }

  if (rolledFox) {
    active.stats.foxAttacks += 1;
    if (active.herd.smallDog > 0) {
      active.herd.smallDog -= 1;
      room.state.bank.smallDog += 1;
      losses.smallDog = (losses.smallDog ?? 0) + 1;
      active.stats.dogsUsed += 1;
      blockedFox = true;
    } else {
      const keep =
        room.state.settings.foxRule === 'lose_all'
          ? 0
          : ranchoProtectedTier && active.herd.rabbit > 2
          ? Math.ceil(active.herd.rabbit / 2)
          : active.herd.rabbit > 0
          ? 1
          : 0;
      const lostRabbits = Math.max(0, active.herd.rabbit - keep);
      if (lostRabbits > 0) {
        active.herd.rabbit -= lostRabbits;
        room.state.bank.rabbit += lostRabbits;
        losses.rabbit = lostRabbits;
        active.stats.animalsLost += lostRabbits;
        sufferedUnblockedPredator = true;
      }
      foxStruck = true;
    }
  }

  if (rolledWolf) {
    active.stats.wolfAttacks += 1;
    if (active.herd.bigDog > 0) {
      active.herd.bigDog -= 1;
      room.state.bank.bigDog += 1;
      losses.bigDog = (losses.bigDog ?? 0) + 1;
      active.stats.dogsUsed += 1;
      blockedWolf = true;
    } else {
      for (const target of ['sheep', 'pig', 'cow'] as HerdAnimalKey[]) {
        const current = active.herd[target];
        if (current <= 0) continue;
        const lost = ranchoProtectedTier && current > 1 ? current - 1 : current;
        if (lost > 0) {
          active.herd[target] -= lost;
          room.state.bank[target] += lost;
          losses[target] = lost;
          active.stats.animalsLost += lost;
          sufferedUnblockedPredator = true;
        }
      }
      wolfStruck = true;
    }
  }

  if (badgerUsedAs) {
    active.hasBadger = false;
    room.state.badgerInPool = true;
    room.state.pendingBadgerAnimal = null;
  }

  const rolledCounts: Partial<Record<HerdAnimalKey, number>> = {};
  for (const face of [greenFace, redFace]) {
    if (face !== 'fox' && face !== 'wolf') {
      rolledCounts[face] = (rolledCounts[face] ?? 0) + 1;
    }
  }
  if (badgerUsedAs) {
    rolledCounts[badgerUsedAs] = (rolledCounts[badgerUsedAs] ?? 0) + 1;
  }

  if (foxStruck && !blockedFox) delete rolledCounts.rabbit;
  if (wolfStruck && !blockedWolf) {
    delete rolledCounts.sheep;
    delete rolledCounts.pig;
    delete rolledCounts.cow;
  }

  let totalGainValue = 0;
  for (const key of HERD_KEYS) {
    const rCount = rolledCounts[key] ?? 0;
    if (rCount <= 0) continue;
    const owned = active.herd[key];
    const desired = Math.floor((owned + rCount) / 2);
    if (desired <= 0) continue;
    const available = room.state.bank[key];
    const actual = Math.min(desired, available);
    if (actual > 0) {
      active.herd[key] += actual;
      room.state.bank[key] -= actual;
      gains[key] = actual;
      totalGainValue += actual * ANIMAL_META[key].rabbitValue;
    }
    if (desired > actual) {
      shortage[key] = desired - actual;
    }
  }

  if (totalGainValue > active.stats.bestGainValue) {
    active.stats.bestGainValue = totalGainValue;
    active.stats.bestRollSummary = formatAnimalList(gains);
  }

  if (room.state.settings.useBadger && sufferedUnblockedPredator) {
    room.state.players.forEach((p) => {
      p.hasBadger = false;
    });
    active.hasBadger = true;
    room.state.badgerInPool = false;
    badgerTransferredTo = active.name;
  }

  room.rollCounter += 1;
  room.state.lastRoll = {
    rollId: room.rollCounter,
    playerId: active.id,
    playerName: active.name,
    greenIndex,
    redIndex,
    greenFace,
    redFace,
    ranchoK6Index,
    ranchoK6Value,
    ranchoClearedTier,
    ranchoProtectedTier,
    badgerUsedAs,
    gains,
    losses,
    blockedFox,
    blockedWolf,
    foxStruck,
    wolfStruck,
    shortage,
    badgerTransferredTo,
    timestamp: Date.now(),
  };

  room.state.turnPhase = 'rolling';
  room.state.turnDeadline = null;

  const faceNames: Record<string, string> = {
    rabbit: 'królik',
    sheep: 'owca',
    pig: 'świnia',
    cow: 'krowa',
    horse: 'koń',
    fox: 'LIS',
    wolf: 'WILK',
  };
  const diceSummary = `Kostki: [${faceNames[greenFace]}, ${faceNames[redFace]}]${
    ranchoK6Value !== undefined ? ` + K6: ${ranchoK6Value}` : ''
  }${badgerUsedAs ? ` + Borsuk (${ANIMAL_META[badgerUsedAs].label.toLowerCase()})` : ''}`;

  if (foxStruck || wolfStruck) {
    const lossStr = formatAnimalList(losses);
    pushLog(room, {
      type: 'predator',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} — ${diceSummary}. Atak drapieżnika! Straty: ${lossStr || 'brak'}${
        ranchoProtectedTier ? ' · Pastwisko Rancho ocaliło część stada.' : ''
      }${badgerTransferredTo ? ' · Borsuk trafia do tego gracza.' : ''}`,
    });
  } else if (blockedFox || blockedWolf) {
    const gainStr = formatAnimalList(gains);
    pushLog(room, {
      type: 'predator',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} — ${diceSummary}. Pies obronił stado!${gainStr ? ` Przyrost: ${gainStr}.` : ''}`,
    });
  } else {
    const gainStr = formatAnimalList(gains);
    const shortStr = formatAnimalList(shortage);
    pushLog(room, {
      type: 'roll',
      playerName: active.name,
      playerColor: active.color,
      message: `${active.name} — ${diceSummary}. ${
        gainStr ? `Zyskuje: ${gainStr}.` : 'Brak nowych par.'
      }${shortStr ? ` (Brak w banku: ${shortStr})` : ''}`,
    });
  }

  broadcastRoom(room);

  if (room.rollResolveTimer) clearTimeout(room.rollResolveTimer);
  room.rollResolveTimer = setTimeout(() => {
    room.rollResolveTimer = null;
    if (room.state.status !== 'playing') return;

    if (handleWinCheck(room, active.id)) return;
    advanceTurn(room);
  }, 1550);

  return { ok: true };
}

function chooseBotMove(room: InternalRoom) {
  if (room.state.paused) return;
  const bot = getActivePlayer(room);
  if (!bot || !bot.isBot || room.state.status !== 'playing' || room.state.turnPhase !== 'trade') {
    return;
  }

  const h = bot.herd;
  const b = room.state.bank;

  const tryTrade = (give: Partial<HerdInventory>, receive: Partial<HerdInventory>): boolean =>
    executeTrade(room, bot.id, give, receive).ok;

  if (h.horse === 0 && h.cow >= 2 && b.horse > 0 && h.rabbit >= 1 && h.sheep >= 1 && h.pig >= 1) {
    if (tryTrade({ cow: 2 }, { horse: 1 })) {
      if (room.state.status !== 'playing') return;
    }
  } else if (h.cow === 0 && h.pig >= 3 && b.cow > 0 && h.horse >= 1 && h.rabbit >= 1 && h.sheep >= 1) {
    if (tryTrade({ pig: 3 }, { cow: 1 })) {
      if (room.state.status !== 'playing') return;
    }
  }

  if (!room.state.hasTradedThisTurn) {
    if (h.horse === 0 && h.cow >= 2 && b.horse > 0) tryTrade({ cow: 2 }, { horse: 1 });
    else if (h.bigDog === 0 && h.cow >= 1 && b.bigDog > 0 && (h.cow >= 2 || h.horse >= 1 || (h.pig >= 2 && h.sheep >= 1))) {
      tryTrade({ cow: 1 }, { bigDog: 1 });
    } else if (h.pig >= 4 && b.cow > 0) tryTrade({ pig: 3 }, { cow: 1 });
    else if (h.cow === 0 && h.pig >= 3 && b.cow > 0) tryTrade({ pig: 3 }, { cow: 1 });
    else if (h.smallDog === 0 && h.sheep >= 1 && b.smallDog > 0 && (h.rabbit >= 5 || h.sheep >= 2)) {
      tryTrade({ sheep: 1 }, { smallDog: 1 });
    } else if (room.state.settings.mode === 'rancho' && bot.pastures[1] < 2 && h.rabbit >= 3) {
      executeBuyPasture(room, bot.id, 1);
    } else if (h.sheep >= 3 && b.pig > 0) tryTrade({ sheep: 2 }, { pig: 1 });
    else if (h.pig === 0 && h.sheep >= 2 && b.pig > 0) tryTrade({ sheep: 2 }, { pig: 1 });
    else if (h.rabbit >= 7 && b.sheep > 0) tryTrade({ rabbit: 6 }, { sheep: 1 });
    else if (h.sheep === 0 && h.rabbit >= 6 && b.sheep > 0) tryTrade({ rabbit: 6 }, { sheep: 1 });
    else if (h.horse >= 2 && b.cow >= 2) tryTrade({ horse: 1 }, { cow: 2 });
  }

  if (room.state.settings.useBadger && bot.hasBadger) {
    if (h.cow >= 1 && h.cow % 2 === 1) room.state.pendingBadgerAnimal = 'cow';
    else if (h.pig >= 1 && h.pig % 2 === 1) room.state.pendingBadgerAnimal = 'pig';
    else if (h.sheep >= 1 && h.sheep % 2 === 1) room.state.pendingBadgerAnimal = 'sheep';
    else room.state.pendingBadgerAnimal = 'rabbit';
  }

  if (room.state.status === 'playing') {
    setTimeout(() => {
      if (room.state.status === 'playing' && !room.state.paused && getActivePlayer(room)?.id === bot.id) {
        executeRoll(room, bot.id);
      }
    }, 620);
  }
}

function scheduleBotIfNeeded(room: InternalRoom) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.paused) return;
  const active = getActivePlayer(room);
  if (!active || !active.isBot || room.state.status !== 'playing' || room.state.turnPhase !== 'trade') {
    return;
  }
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    chooseBotMove(room);
  }, 1100);
}

// Express App
const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    rooms: rooms.size,
    catanRooms: catanRooms.size,
    ttrRooms: ttrRooms.size,
    ekRooms: ekRooms.size,
    splendorRooms: splendorRooms.size,
    citadelsRooms: citadelsRooms.size,
    sheriffRooms: sheriffRooms.size,
    keyflowerRooms: keyflowerRooms.size,
    monopolyRooms: monopolyRooms.size,
    clients: clients.size,
    uptime: Math.floor(process.uptime()),
  });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json({ leaderboard: leaderboard.slice(0, 25) });
});

app.get('/api/rooms', (_req, res) => {
  const list: RoomSummary[] = [];
  for (const room of rooms.values()) {
    if (!room.state.settings.isPublic) continue;
    const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
    list.push({
      code: room.state.code,
      hostName: host?.name ?? 'Oczekuje',
      playerCount: room.state.players.length,
      spectatorCount: room.state.spectators.filter((s) => s.connected).length,
      maxPlayers: room.state.settings.maxPlayers,
      status: room.state.status,
      mode: room.state.settings.mode,
      useBadger: room.state.settings.useBadger,
      allowPlayerTrades: room.state.settings.allowPlayerTrades,
      gameDurationMinutes: room.state.settings.gameDurationMinutes,
    });
  }
  res.json({ rooms: list });
});

app.post('/api/rooms', (req, res) => {
  const settings = sanitizeSettings(req.body?.settings);
  const room = createRoom(settings);
  res.json({ code: room.state.code });
});

app.get('/api/catan/rooms', (_req, res) => {
  res.json({ rooms: getPublicCatanRooms() });
});

app.post('/api/catan/rooms', (req, res) => {
  const settings = sanitizeCatanSettings(req.body?.settings);
  const room = createCatanRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/ttr/rooms', (_req, res) => {
  res.json({ rooms: getPublicTtrRooms() });
});

app.post('/api/ttr/rooms', (req, res) => {
  const settings = sanitizeTtrSettings(req.body?.settings);
  const room = createTtrRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/ek/rooms', (_req, res) => {
  res.json({ rooms: getPublicEkRooms() });
});

app.post('/api/ek/rooms', (req, res) => {
  const settings = sanitizeEkSettings(req.body?.settings);
  const room = createEkRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/splendor/rooms', (_req, res) => {
  res.json({ rooms: getPublicSplendorRooms() });
});

app.post('/api/splendor/rooms', (req, res) => {
  const settings = sanitizeSplendorSettings(req.body?.settings);
  const room = createSplendorRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/citadels/rooms', (_req, res) => {
  res.json({ rooms: getPublicCitadelsRooms() });
});

app.post('/api/citadels/rooms', (req, res) => {
  const settings = sanitizeCitadelsSettings(req.body?.settings);
  const room = createCitadelsRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/sheriff/rooms', (_req, res) => {
  res.json({ rooms: getPublicSheriffRooms() });
});

app.post('/api/sheriff/rooms', (req, res) => {
  const settings = sanitizeSheriffSettings(req.body?.settings);
  const room = createSheriffRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.code });
});

app.get('/api/keyflower/rooms', (_req, res) => {
  res.json({ rooms: getPublicKeyflowerRooms() });
});

app.post('/api/keyflower/rooms', (req, res) => {
  const settings = sanitizeKeyflowerSettings(req.body?.settings);
  const room = createKeyflowerRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      monopolyRooms.has(code),
  );
  res.json({ code: room.code });
});

app.get('/api/monopoly/rooms', (_req, res) => {
  res.json({ rooms: getPublicMonopolyRooms() });
});

app.post('/api/monopoly/rooms', (req, res) => {
  const settings = sanitizeMonopolySettings(req.body?.settings);
  const room = createMonopolyRoom(
    settings,
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      pokerRooms.has(code),
  );
  res.json({ code: room.state.code });
});

app.get('/api/poker/rooms', (_req, res) => {
  res.json({ rooms: getPublicPokerRooms() });
});

app.post('/api/poker/rooms', (req, res) => {
  const settings = sanitizePokerSettings(req.body?.settings);
  const room = createPokerRoom(
    (code) =>
      rooms.has(code) ||
      catanRooms.has(code) ||
      ttrRooms.has(code) ||
      ekRooms.has(code) ||
      splendorRooms.has(code) ||
      citadelsRooms.has(code) ||
      sheriffRooms.has(code) ||
      keyflowerRooms.has(code) ||
      monopolyRooms.has(code),
    settings,
  );
  res.json({ code: room.code });
});

app.get('/api/room-info/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  if (catanRooms.has(code)) {
    res.json({ exists: true, game: 'catan', code });
  } else if (ttrRooms.has(code)) {
    res.json({ exists: true, game: 'ttr', code });
  } else if (ekRooms.has(code)) {
    res.json({ exists: true, game: 'ek', code });
  } else if (splendorRooms.has(code)) {
    res.json({ exists: true, game: 'splendor', code });
  } else if (citadelsRooms.has(code)) {
    res.json({ exists: true, game: 'citadels', code });
  } else if (sheriffRooms.has(code)) {
    res.json({ exists: true, game: 'sheriff', code });
  } else if (keyflowerRooms.has(code)) {
    res.json({ exists: true, game: 'keyflower', code });
  } else if (monopolyRooms.has(code)) {
    res.json({ exists: true, game: 'monopoly', code });
  } else if (pokerRooms.has(code)) {
    res.json({ exists: true, game: 'poker', code });
  } else if (rooms.has(code)) {
    res.json({ exists: true, game: 'superfarmer', code });
  } else {
    res.json({ exists: false, game: null, code });
  }
});

const distPath = path.resolve(__dirname, 'dist');
const isRunningFromDist = path.basename(__dirname) === 'dist';
const staticRoot = isRunningFromDist ? __dirname : distPath;

async function setupServer() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const conn: ClientConnection = {
      ws,
      sessionId: null,
      roomCode: null,
      isSpectator: false,
      isAlive: true,
    };
    clients.add(conn);

    ws.on('pong', () => {
      conn.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg: WsClientMessage;
      try {
        msg = JSON.parse(String(raw)) as WsClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong', serverTime: Date.now() });
        return;
      }

      if (msg.type === 'room:join') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const sid = String(msg.sessionId || '').trim().slice(0, 64) || crypto.randomUUID();
        const detachOthers = () => {
          detachCatanClient(conn);
          detachTtrClient(conn);
          detachEkClient(conn);
          detachSplendorClient(conn);
          detachCitadelsClient(conn);
          detachSheriffClient(conn);
          detachKeyflowerClient(conn);
          detachMonopolyClient(conn);
          detachPokerClient(conn);
        };
        if (catanRooms.has(code)) {
          detachOthers();
          attachCatanClient(conn);
          handleCatanMessage(conn, msg as unknown as CatanClientMessage);
          return;
        }
        if (ttrRooms.has(code)) {
          detachOthers();
          attachTtrClient(conn);
          handleTtrMessage(conn, msg as unknown as TtrClientMessage);
          return;
        }
        if (ekRooms.has(code)) {
          detachOthers();
          attachEkClient(conn);
          handleEkMessage(conn, msg as unknown as EkClientMessage);
          return;
        }
        if (splendorRooms.has(code)) {
          detachOthers();
          attachSplendorClient(conn);
          handleSplendorMessage(conn, msg as unknown as SplendorClientMessage);
          return;
        }
        if (citadelsRooms.has(code)) {
          detachOthers();
          attachCitadelsClient(conn);
          handleCitadelsMessage(conn, msg as unknown as CitadelsClientMessage);
          return;
        }
        if (sheriffRooms.has(code)) {
          detachOthers();
          attachSheriffClient(conn, code, sid, String(msg.playerName || 'Kupiec'));
          return;
        }
        if (keyflowerRooms.has(code)) {
          detachOthers();
          attachKeyflowerClient(conn, code, sid, String(msg.playerName || 'Osadnik'));
          return;
        }
        if (monopolyRooms.has(code)) {
          detachOthers();
          attachMonopolyClient(conn);
          handleMonopolyMessage(conn, msg as unknown as MonopolyClientMessage);
          return;
        }
        if (pokerRooms.has(code)) {
          detachOthers();
          attachPokerClient(conn);
          handlePokerMessage(conn, msg as unknown as PokerClientMessage);
          return;
        }
        const sessionId = sid;
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Pokój „${code}” nie istnieje.` });
          return;
        }
        detachOthers();
        const joined = addPlayerOrSpectator(room, sessionId, msg.playerName);
        if (!joined.ok) {
          sendJson(ws, { type: 'room:error', message: joined.error ?? 'Nie udało się dołączyć.' });
          return;
        }
        conn.sessionId = sessionId;
        conn.roomCode = code;
        conn.isSpectator = joined.isSpectator;
        broadcastRoom(room);
        return;
      }

      if (!conn.roomCode || !conn.sessionId) return;
      if (catanRooms.has(conn.roomCode)) {
        handleCatanMessage(conn, msg as unknown as CatanClientMessage);
        return;
      }
      if (ttrRooms.has(conn.roomCode)) {
        handleTtrMessage(conn, msg as unknown as TtrClientMessage);
        return;
      }
      if (ekRooms.has(conn.roomCode)) {
        handleEkMessage(conn, msg as unknown as EkClientMessage);
        return;
      }
      if (splendorRooms.has(conn.roomCode)) {
        handleSplendorMessage(conn, msg as unknown as SplendorClientMessage);
        return;
      }
      if (citadelsRooms.has(conn.roomCode)) {
        handleCitadelsMessage(conn, msg as unknown as CitadelsClientMessage);
        return;
      }
      if (sheriffRooms.has(conn.roomCode)) {
        handleSheriffMessage(conn, msg as unknown as SheriffClientMessage);
        return;
      }
      if (keyflowerRooms.has(conn.roomCode)) {
        handleKeyflowerMessage(conn, msg as unknown as KeyflowerClientMessage);
        return;
      }
      if (monopolyRooms.has(conn.roomCode)) {
        handleMonopolyMessage(conn, msg as unknown as MonopolyClientMessage);
        return;
      }
      if (pokerRooms.has(conn.roomCode)) {
        handlePokerMessage(conn, msg as unknown as PokerClientMessage);
        return;
      }
      const room = rooms.get(conn.roomCode);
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
          broadcastRoom(room);
          break;
        }
        case 'room:updateSettings': {
          if (!player?.isHost || room.state.status !== 'lobby') return;
          room.state.settings = sanitizeSettings(msg.settings, room.state.settings);
          room.state.bank = getInitialBank(room.state.settings.maxPlayers, room.state.settings.bankScaling);
          room.state.badgerInPool = room.state.settings.useBadger;
          broadcastRoom(room);
          break;
        }
        case 'room:addBot': {
          if (!player?.isHost || room.state.status !== 'lobby') return;
          if (!addBot(room)) {
            sendJson(ws, { type: 'game:toast', message: 'Pokój jest już pełny.', tone: 'warn' });
          } else {
            broadcastRoom(room);
          }
          break;
        }
        case 'room:removeBot': {
          if (!player?.isHost || room.state.status !== 'lobby') return;
          room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
          broadcastRoom(room);
          break;
        }
        case 'room:kickPlayer': {
          if (!player?.isHost || room.state.status !== 'lobby') return;
          if (msg.playerId === conn.sessionId) return;
          const target = room.state.players.find((p) => p.id === msg.playerId);
          room.state.players = room.state.players.filter((p) => p.id !== msg.playerId);
          for (const c of clients) {
            if (c.roomCode === room.state.code && c.sessionId === msg.playerId) {
              c.roomCode = null;
              sendJson(c.ws, { type: 'room:kicked' });
            }
          }
          if (target) {
            pushLog(room, { type: 'info', message: `${target.name} został(a) usunięty(a) z pokoju.` });
          }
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
          pushLog(room, {
            type: 'info',
            playerName: target.name,
            playerColor: target.color,
            message: `${player.name} przekazał(a) rolę gospodarza graczowi ${target.name}.`,
          });
          sendToastToRoom(room, `${target.name} jest teraz gospodarzem stołu.`, 'info');
          broadcastRoom(room);
          break;
        }
        case 'game:start': {
          if (!player?.isHost || room.state.status !== 'lobby') return;
          const res = startGame(room);
          if (!res.ok) {
            sendJson(ws, { type: 'game:toast', message: res.error ?? 'Nie można wystartować.', tone: 'warn' });
          }
          break;
        }
        case 'game:restart': {
          if (!player?.isHost) return;
          startGame(room);
          break;
        }
        case 'game:togglePause': {
          if (!player?.isHost || room.state.status !== 'playing') return;
          const now = Date.now();
          if (!room.state.paused) {
            room.state.paused = true;
            room.state.pausedAt = now;
            if (room.botTimer) {
              clearTimeout(room.botTimer);
              room.botTimer = null;
            }
            pushLog(room, { type: 'info', message: `${player.name} wstrzymał(a) grę.` });
          } else {
            const delta = room.state.pausedAt ? now - room.state.pausedAt : 0;
            room.state.paused = false;
            room.state.pausedAt = null;
            if (room.state.gameDeadline) room.state.gameDeadline += delta;
            if (room.state.turnDeadline) room.state.turnDeadline += delta;
            pushLog(room, { type: 'info', message: `${player.name} wznowił(a) grę.` });
            scheduleBotIfNeeded(room);
          }
          broadcastRoom(room);
          break;
        }
        case 'game:trade': {
          if (conn.isSpectator) return;
          const res = executeTrade(room, conn.sessionId, msg.give ?? {}, msg.receive ?? {});
          if (!res.ok) {
            sendJson(ws, { type: 'game:toast', message: res.error ?? 'Wymiana odrzucona.', tone: 'warn' });
          }
          break;
        }
        case 'game:proposeTrade': {
          if (conn.isSpectator) return;
          const res = proposePlayerTrade(
            room,
            conn.sessionId,
            msg.toPlayerId,
            msg.give ?? {},
            msg.receive ?? {},
          );
          if (!res.ok) {
            sendJson(ws, { type: 'game:toast', message: res.error ?? 'Oferta odrzucona.', tone: 'warn' });
          }
          break;
        }
        case 'game:respondTrade': {
          if (conn.isSpectator) return;
          respondPlayerTrade(room, conn.sessionId, msg.offerId, Boolean(msg.accept));
          break;
        }
        case 'game:cancelTrade': {
          if (room.state.pendingTradeOffer?.fromId === conn.sessionId) {
            room.state.pendingTradeOffer = null;
            broadcastRoom(room);
          }
          break;
        }
        case 'game:buyPasture': {
          if (conn.isSpectator) return;
          const res = executeBuyPasture(room, conn.sessionId, msg.tier);
          if (!res.ok) {
            sendJson(ws, { type: 'game:toast', message: res.error ?? 'Nie można kupić pastwiska.', tone: 'warn' });
          }
          break;
        }
        case 'game:selectBadger': {
          if (conn.isSpectator) return;
          const active = getActivePlayer(room);
          if (!active || active.id !== conn.sessionId || !active.hasBadger || room.state.turnPhase !== 'trade') return;
          if (msg.animal === null || HERD_KEYS.includes(msg.animal)) {
            room.state.pendingBadgerAnimal = msg.animal;
            broadcastRoom(room);
          }
          break;
        }
        case 'game:roll': {
          if (conn.isSpectator) return;
          const res = executeRoll(room, conn.sessionId);
          if (!res.ok) {
            sendJson(ws, { type: 'game:toast', message: res.error ?? 'Nie można rzucić.', tone: 'warn' });
          }
          break;
        }
        case 'game:endTurn': {
          if (conn.isSpectator) return;
          const active = getActivePlayer(room);
          if (!active || active.id !== conn.sessionId || room.state.turnPhase !== 'roll') return;
          advanceTurn(room);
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
          const rx = QUICK_REACTIONS.find((r) => r.id === msg.reactionId);
          if (!rx) return;
          broadcastRaw(room, {
            type: 'game:reaction',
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
          break;
        }
      }
    });

    ws.on('close', () => {
      clients.delete(conn);
      detachCatanClient(conn);
      detachTtrClient(conn);
      detachEkClient(conn);
      detachSplendorClient(conn);
      detachCitadelsClient(conn);
      detachSheriffClient(conn);
      detachKeyflowerClient(conn);
      detachMonopolyClient(conn);
      detachPokerClient(conn);
      if (conn.roomCode && conn.sessionId) {
        const room = rooms.get(conn.roomCode);
        if (room) {
          const p = room.state.players.find((pl) => pl.id === conn.sessionId);
          const s = room.state.spectators.find((sp) => sp.id === conn.sessionId);
          if (p) p.connected = false;
          if (s) s.connected = false;
          broadcastRoom(room);
        }
      }
    });
  });

  setInterval(() => {
    const now = Date.now();
    for (const conn of clients) {
      if (!conn.isAlive) {
        conn.ws.terminate();
        clients.delete(conn);
        continue;
      }
      conn.isAlive = false;
      if (conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.ping();
      }
    }

    for (const [code, room] of rooms.entries()) {
      const hasConnectedHuman =
        room.state.players.some((p) => !p.isBot && p.connected) ||
        room.state.spectators.some((s) => s.connected);
      if (!hasConnectedHuman && now - room.lastActivityAt > 45 * 60 * 1000) {
        clearRoomTimers(room);
        rooms.delete(code);
        continue;
      }

      if (room.state.status !== 'playing' || room.state.paused) continue;

      if (room.state.gameDeadline && now >= room.state.gameDeadline) {
        if (room.state.settings.finishFullRoundOnTimeout && room.state.currentTurnIndex < room.state.players.length - 1) {
          if (!room.state.timeoutPendingEnd) {
            room.state.timeoutPendingEnd = true;
            pushLog(room, {
              type: 'info',
              message: 'Czas minął! Dokańczamy bieżącą rundę, aby każdy miał tyle samo kolejek.',
            });
            sendToastToRoom(room, 'Koniec czasu — dokańczamy bieżącą rundę!', 'warn');
            broadcastRoom(room);
          }
        } else {
          const rankings = computeRankings(room, null);
          if (rankings[0]) {
            finishGame(room, rankings[0].playerId, 'time_up');
          }
          continue;
        }
      }

      if (room.state.turnDeadline && now >= room.state.turnDeadline && room.state.turnPhase === 'trade') {
        const active = getActivePlayer(room);
        if (active && !active.isBot) {
          pushLog(room, {
            type: 'info',
            playerName: active.name,
            playerColor: active.color,
            message: `Czas tury minął — automatyczny rzut dla gracza ${active.name}.`,
          });
          executeRoll(room, active.id);
        }
      }
    }
    tickCatanRooms(now);
    tickTtrRooms(now);
    tickEkRooms(now);
    tickSplendorRooms(now);
    tickCitadelsRooms(now);
    tickSheriffRooms(now);
    tickKeyflowerRooms(now);
    tickMonopolyRooms(now);
    tickPokerRooms(now);
  }, 1000);

  if (!IS_PROD && !isRunningFromDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(staticRoot)) {
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Superfarmer Online server running on http://localhost:${PORT}`);
  });
}

void setupServer();
