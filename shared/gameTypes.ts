export type AnimalKey =
  | 'rabbit'
  | 'sheep'
  | 'pig'
  | 'cow'
  | 'horse'
  | 'smallDog'
  | 'bigDog';

export type HerdAnimalKey = 'rabbit' | 'sheep' | 'pig' | 'cow' | 'horse';

export type DieFace = HerdAnimalKey | 'fox' | 'wolf';

export type CreatureIconKey = AnimalKey | 'fox' | 'wolf' | 'badger';

export type GameMode = 'classic_extended' | 'rancho';
export type FoxRule = 'keep_one' | 'lose_all';
export type BankScaling = 'scaled' | 'fixed_128';
export type TurnPhase = 'trade' | 'roll' | 'rolling' | 'finished';

export type HerdInventory = Record<AnimalKey, number>;

export interface AnimalMeta {
  key: AnimalKey;
  label: string;
  plural: string;
  genitive: string;
  rabbitValue: number;
  color: string;
  accent: string;
  isVictoryGoal: boolean;
  description: string;
}

export const HERD_KEYS: HerdAnimalKey[] = [
  'rabbit',
  'sheep',
  'pig',
  'cow',
  'horse',
];

export const ALL_ANIMAL_KEYS: AnimalKey[] = [
  'rabbit',
  'sheep',
  'pig',
  'cow',
  'horse',
  'smallDog',
  'bigDog',
];

export const ANIMAL_META: Record<AnimalKey, AnimalMeta> = {
  rabbit: {
    key: 'rabbit',
    label: 'Królik',
    plural: 'Króliki',
    genitive: 'królików',
    rabbitValue: 1,
    color: '#c9a679',
    accent: '#8c653b',
    isVictoryGoal: true,
    description: 'Podstawa hodowli. Na każdej kostce jest aż 6 ścianek z królikiem.',
  },
  sheep: {
    key: 'sheep',
    label: 'Owca',
    plural: 'Owce',
    genitive: 'owiec',
    rabbitValue: 6,
    color: '#e5dfd1',
    accent: '#787166',
    isVictoryGoal: true,
    description: 'Warta 6 królików. Możesz ją wymienić na małego psa.',
  },
  pig: {
    key: 'pig',
    label: 'Świnia',
    plural: 'Świnie',
    genitive: 'świń',
    rabbitValue: 12,
    color: '#e59a9e',
    accent: '#9f4a53',
    isVictoryGoal: true,
    description: 'Warta 2 owce (12 królików). Trzy świnie dają krowę.',
  },
  cow: {
    key: 'cow',
    label: 'Krowa',
    plural: 'Krowy',
    genitive: 'krów',
    rabbitValue: 36,
    color: '#9c7858',
    accent: '#4a3220',
    isVictoryGoal: true,
    description: 'Warta 3 świnie (36 królików). Jest tylko na czerwonej kostce!',
  },
  horse: {
    key: 'horse',
    label: 'Koń',
    plural: 'Konie',
    genitive: 'koni',
    rabbitValue: 72,
    color: '#a3683b',
    accent: '#593318',
    isVictoryGoal: true,
    description: 'Warty 2 krowy (72 króliki). Wilk go nie zjada. Tylko na zielonej kostce!',
  },
  smallDog: {
    key: 'smallDog',
    label: 'Mały pies',
    plural: 'Małe psy',
    genitive: 'małych psów',
    rabbitValue: 6,
    color: '#88b3d1',
    accent: '#2c587a',
    isVictoryGoal: false,
    description: 'Kosztuje 1 owcę. Chroni króliki przed atakiem lisa.',
  },
  bigDog: {
    key: 'bigDog',
    label: 'Duży pies',
    plural: 'Duże psy',
    genitive: 'dużych psów',
    rabbitValue: 36,
    color: '#d49d4a',
    accent: '#7a4e13',
    isVictoryGoal: false,
    description: 'Kosztuje 1 krowę. Chroni owce, świnie i krowy przed wilkiem.',
  },
};

export const CREATURE_LABEL: Record<CreatureIconKey, string> = {
  rabbit: 'Królik',
  sheep: 'Owca',
  pig: 'Świnia',
  cow: 'Krowa',
  horse: 'Koń',
  smallDog: 'Mały pies',
  bigDog: 'Duży pies',
  fox: 'Lis',
  wolf: 'Wilk',
  badger: 'Borsuk',
};

/**
 * Exact 12-sided dice from Karol Borsuk's Superfarmer:
 * - Green die (horse & fox): 6 rabbits, 3 sheep, 1 pig, 1 horse, 1 fox
 * - Red die (cow & wolf):    6 rabbits, 2 sheep, 2 pigs, 1 cow, 1 wolf
 */
export const GREEN_DIE_FACES: DieFace[] = [
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'sheep',
  'sheep',
  'sheep',
  'pig',
  'horse',
  'fox',
];

export const RED_DIE_FACES: DieFace[] = [
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'rabbit',
  'sheep',
  'sheep',
  'pig',
  'pig',
  'cow',
  'wolf',
];

/**
 * Rancho 6-sided pasture tier die (costs 1, 2, 4 rabbits).
 */
export const RANCHO_K6_FACES: (1 | 2 | 4)[] = [1, 1, 2, 2, 4, 4];

export interface PastureTierInfo {
  tier: 1 | 2 | 4;
  cost: number;
  label: string;
  bonusCapacity: number;
}

export const PASTURE_TIERS: PastureTierInfo[] = [
  { tier: 1, cost: 1, label: 'Łąka skrajna', bonusCapacity: 2 },
  { tier: 2, cost: 2, label: 'Pastwisko średnie', bonusCapacity: 4 },
  { tier: 4, cost: 4, label: 'Zagroda główna', bonusCapacity: 6 },
];

export const MAX_PASTURES_PER_TIER = 2;

export const QUICK_REACTIONS = [
  { id: 'bravo', emoji: '👏', label: 'Brawo!' },
  { id: 'lucky', emoji: '🍀', label: 'Farciarz!' },
  { id: 'wolf', emoji: '🐺', label: 'Auć!' },
  { id: 'dog', emoji: '🐕', label: 'Dobry pies!' },
  { id: 'ohno', emoji: '😱', label: 'O nie!' },
  { id: 'fire', emoji: '🔥', label: 'Mocne!' },
] as const;

export type ReactionId = (typeof QUICK_REACTIONS)[number]['id'];

export interface OfficialTrade {
  id: string;
  give: AnimalKey;
  giveCount: number;
  receive: AnimalKey;
  receiveCount: number;
  category: 'upgrade' | 'downgrade' | 'dog';
}

export const OFFICIAL_TRADES: OfficialTrade[] = [
  { id: 'r_to_s', give: 'rabbit', giveCount: 6, receive: 'sheep', receiveCount: 1, category: 'upgrade' },
  { id: 's_to_p', give: 'sheep', giveCount: 2, receive: 'pig', receiveCount: 1, category: 'upgrade' },
  { id: 'p_to_c', give: 'pig', giveCount: 3, receive: 'cow', receiveCount: 1, category: 'upgrade' },
  { id: 'c_to_h', give: 'cow', giveCount: 2, receive: 'horse', receiveCount: 1, category: 'upgrade' },
  { id: 's_to_sd', give: 'sheep', giveCount: 1, receive: 'smallDog', receiveCount: 1, category: 'dog' },
  { id: 'c_to_bd', give: 'cow', giveCount: 1, receive: 'bigDog', receiveCount: 1, category: 'dog' },
  { id: 's_to_r', give: 'sheep', giveCount: 1, receive: 'rabbit', receiveCount: 6, category: 'downgrade' },
  { id: 'p_to_s', give: 'pig', giveCount: 1, receive: 'sheep', receiveCount: 2, category: 'downgrade' },
  { id: 'c_to_p', give: 'cow', giveCount: 1, receive: 'pig', receiveCount: 3, category: 'downgrade' },
  { id: 'h_to_c', give: 'horse', giveCount: 1, receive: 'cow', receiveCount: 2, category: 'downgrade' },
  { id: 'sd_to_s', give: 'smallDog', giveCount: 1, receive: 'sheep', receiveCount: 1, category: 'dog' },
  { id: 'bd_to_c', give: 'bigDog', giveCount: 1, receive: 'cow', receiveCount: 1, category: 'dog' },
];

export const PLAYER_COLORS = [
  '#2f855a', // emerald
  '#c53030', // ruby
  '#2b6cb0', // cobalt
  '#c07918', // amber
  '#805ad5', // plum
  '#0d9488', // teal
  '#b83280', // berry
  '#4a5568', // slate
];

export interface RoomSettings {
  maxPlayers: number; // 2..8
  mode: GameMode;
  useBadger: boolean;
  foxRule: FoxRule;
  bankScaling: BankScaling;
  gameDurationMinutes: number; // 0 = unlimited, or 5, 10, 15, 20, 30, 45
  turnTimeSeconds: number; // 0 = unlimited, or 30, 60, 90, 120
  allowPlayerTrades: boolean; // official Granna rule: allowed at exact table ratios!
  finishFullRoundOnTimeout: boolean; // finish current round when minutes run out
  lastChanceRound: boolean; // when 1st player gets 5 species, rest of round gets 1 last turn
  isPublic: boolean;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  maxPlayers: 6,
  mode: 'classic_extended',
  useBadger: true,
  foxRule: 'keep_one',
  bankScaling: 'scaled',
  gameDurationMinutes: 0,
  turnTimeSeconds: 60,
  allowPlayerTrades: true,
  finishFullRoundOnTimeout: true,
  lastChanceRound: false,
  isPublic: true,
};

export interface PlayerPastures {
  1: number;
  2: number;
  4: number;
}

export interface PlayerStats {
  rolls: number;
  trades: number;
  playerTrades: number;
  foxAttacks: number;
  wolfAttacks: number;
  dogsUsed: number;
  animalsLost: number;
  bestGainValue: number;
  bestRollSummary: string;
}

export function createEmptyStats(): PlayerStats {
  return {
    rolls: 0,
    trades: 0,
    playerTrades: 0,
    foxAttacks: 0,
    wolfAttacks: 0,
    dogsUsed: 0,
    animalsLost: 0,
    bestGainValue: 0,
    bestRollSummary: '—',
  };
}

export interface PlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  herd: HerdInventory;
  pastures: PlayerPastures;
  hasBadger: boolean;
  stats: PlayerStats;
  joinedAt: number;
}

export interface SpectatorState {
  id: string;
  name: string;
  connected: boolean;
}

export interface PendingTradeOffer {
  id: string;
  fromId: string;
  fromName: string;
  fromColor: string;
  toId: string;
  toName: string;
  give: Partial<HerdInventory>; // sender gives these to receiver
  receive: Partial<HerdInventory>; // receiver gives these to sender
  createdAt: number;
}

export interface SeriesScore {
  playerId: string;
  name: string;
  color: string;
  wins: number;
  games: number;
  bestValue: number;
}

export interface LeaderboardEntry {
  name: string;
  wins: number;
  games: number;
  bestValue: number;
  lastPlayedAt: number;
}

export interface MatchHighlights {
  mostUnlucky?: { name: string; lost: number };
  bestTrader?: { name: string; trades: number };
  bestDefender?: { name: string; dogs: number };
  bestRoll?: { name: string; summary: string; value: number };
}

export interface RollResult {
  rollId: number;
  playerId: string;
  playerName: string;
  greenIndex: number; // 0..11
  redIndex: number; // 0..11
  greenFace: DieFace;
  redFace: DieFace;
  ranchoK6Index?: number; // 0..5
  ranchoK6Value?: 1 | 2 | 4;
  ranchoClearedTier?: 1 | 2 | 4 | null;
  ranchoProtectedTier?: boolean;
  badgerUsedAs?: HerdAnimalKey | null;
  gains: Partial<HerdInventory>;
  losses: Partial<HerdInventory>;
  blockedFox: boolean;
  blockedWolf: boolean;
  foxStruck: boolean;
  wolfStruck: boolean;
  shortage: Partial<HerdInventory>;
  badgerTransferredTo?: string | null;
  timestamp: number;
}

export interface GameLogEntry {
  id: string;
  type: 'info' | 'roll' | 'trade' | 'predator' | 'win' | 'badger' | 'chat' | 'reaction';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface RoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
  mode: GameMode;
  useBadger: boolean;
  allowPlayerTrades: boolean;
  gameDurationMinutes: number;
}

export interface RoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: RoomSettings;
  players: PlayerState[];
  spectators: SpectatorState[];
  bank: HerdInventory;
  badgerInPool: boolean;
  currentTurnIndex: number;
  turnPhase: TurnPhase;
  hasTradedThisTurn: boolean;
  pendingBadgerAnimal: HerdAnimalKey | null;
  pendingTradeOffer: PendingTradeOffer | null;
  paused: boolean;
  pausedAt: number | null;
  timeoutPendingEnd: boolean; // minutes reached, finishing current round
  lastChanceActive: boolean; // someone completed 5 species, finishing round
  lastChanceTriggeredBy: string | null;
  turnNumber: number;
  roundNumber: number;
  turnDeadline: number | null; // epoch ms
  gameDeadline: number | null; // epoch ms
  startedAt: number | null;
  lastRoll: RollResult | null;
  winnerId: string | null;
  winReason: 'full_herd' | 'time_up' | 'last_chance' | null;
  rankings: Array<{
    playerId: string;
    name: string;
    color: string;
    rabbitValue: number;
    speciesCount: number;
    isWinner: boolean;
    stats: PlayerStats;
  }>;
  highlights: MatchHighlights;
  seriesScores: SeriesScore[];
  gamesPlayedInRoom: number;
  log: GameLogEntry[];
  serverTime: number;
}

export interface ReactionBroadcast {
  id: string;
  reactionId: ReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type WsClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<RoomSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'game:trade'; give: Partial<HerdInventory>; receive: Partial<HerdInventory> }
  | {
      type: 'game:proposeTrade';
      toPlayerId: string;
      give: Partial<HerdInventory>;
      receive: Partial<HerdInventory>;
    }
  | { type: 'game:respondTrade'; offerId: string; accept: boolean }
  | { type: 'game:cancelTrade' }
  | { type: 'game:buyPasture'; tier: 1 | 2 | 4 }
  | { type: 'game:selectBadger'; animal: HerdAnimalKey | null }
  | { type: 'game:roll' }
  | { type: 'game:endTurn' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: ReactionId }
  | { type: 'ping' };

export type WsServerMessage =
  | { type: 'room:state'; state: RoomState; youId: string; isSpectator: boolean }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' }
  | { type: 'game:reaction'; reaction: ReactionBroadcast }
  | { type: 'pong'; serverTime: number };

export function createEmptyHerd(): HerdInventory {
  return {
    rabbit: 0,
    sheep: 0,
    pig: 0,
    cow: 0,
    horse: 0,
    smallDog: 0,
    bigDog: 0,
  };
}

export function getInitialBank(playerCount: number, scaling: BankScaling): HerdInventory {
  const factor =
    scaling === 'fixed_128'
      ? 1
      : playerCount <= 4
      ? 1
      : playerCount <= 6
      ? 1.5
      : 2;

  return {
    rabbit: Math.round(60 * factor),
    sheep: Math.round(24 * factor),
    pig: Math.round(20 * factor),
    cow: Math.round(12 * factor),
    horse: Math.round(6 * factor),
    smallDog: Math.round(4 * factor),
    bigDog: Math.round(2 * factor),
  };
}

export function getHerdRabbitValue(herd: HerdInventory): number {
  return ALL_ANIMAL_KEYS.reduce((sum, key) => sum + herd[key] * ANIMAL_META[key].rabbitValue, 0);
}

export function getDistinctSpeciesCount(herd: HerdInventory): number {
  return HERD_KEYS.filter((k) => herd[k] > 0).length;
}

export function hasFullWinningHerd(herd: HerdInventory): boolean {
  return HERD_KEYS.every((k) => herd[k] >= 1);
}

export function getTotalHerdCount(herd: HerdInventory): number {
  return HERD_KEYS.reduce((sum, k) => sum + herd[k], 0);
}

export function formatRemainingTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
