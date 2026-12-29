export type SheriffGoodId =
  | 'apples'
  | 'cheese'
  | 'bread'
  | 'chicken'
  | 'pepper'
  | 'mead'
  | 'silk'
  | 'crossbow';

export type SheriffLegalGoodId = 'apples' | 'cheese' | 'bread' | 'chicken';

export interface SheriffGoodMeta {
  id: SheriffGoodId;
  name: string;
  pluralName: string;
  legal: boolean;
  value: number;
  penalty: number;
  deckCount: number;
  kingBonus?: number;
  queenBonus?: number;
  hex: string;
  bgHex: string;
  borderHex: string;
}

export const SHERIFF_GOODS: Record<SheriffGoodId, SheriffGoodMeta> = {
  apples: {
    id: 'apples',
    name: 'Jabłko',
    pluralName: 'Jabłka',
    legal: true,
    value: 2,
    penalty: 2,
    deckCount: 48,
    kingBonus: 20,
    queenBonus: 10,
    hex: '#86efac',
    bgHex: '#12301d',
    borderHex: '#22c55e',
  },
  cheese: {
    id: 'cheese',
    name: 'Ser',
    pluralName: 'Sery',
    legal: true,
    value: 3,
    penalty: 2,
    deckCount: 36,
    kingBonus: 15,
    queenBonus: 10,
    hex: '#fde047',
    bgHex: '#382e0e',
    borderHex: '#eab308',
  },
  bread: {
    id: 'bread',
    name: 'Chleb',
    pluralName: 'Chleby',
    legal: true,
    value: 3,
    penalty: 2,
    deckCount: 36,
    kingBonus: 15,
    queenBonus: 10,
    hex: '#fdba74',
    bgHex: '#3b2410',
    borderHex: '#f97316',
  },
  chicken: {
    id: 'chicken',
    name: 'Kurczak',
    pluralName: 'Kurczaki',
    legal: true,
    value: 4,
    penalty: 2,
    deckCount: 24,
    kingBonus: 10,
    queenBonus: 5,
    hex: '#93c5fd',
    bgHex: '#122640',
    borderHex: '#3b82f6',
  },
  pepper: {
    id: 'pepper',
    name: 'Pieprz',
    pluralName: 'Pieprz',
    legal: false,
    value: 6,
    penalty: 4,
    deckCount: 22,
    hex: '#fca5a5',
    bgHex: '#421417',
    borderHex: '#ef4444',
  },
  mead: {
    id: 'mead',
    name: 'Miód',
    pluralName: 'Miód pitny',
    legal: false,
    value: 7,
    penalty: 4,
    deckCount: 21,
    hex: '#fcd34d',
    bgHex: '#3d220a',
    borderHex: '#d97706',
  },
  silk: {
    id: 'silk',
    name: 'Jedwab',
    pluralName: 'Jedwab',
    legal: false,
    value: 8,
    penalty: 4,
    deckCount: 12,
    hex: '#d8b4fe',
    bgHex: '#301747',
    borderHex: '#a855f7',
  },
  crossbow: {
    id: 'crossbow',
    name: 'Kusza',
    pluralName: 'Kusze',
    legal: false,
    value: 9,
    penalty: 4,
    deckCount: 5,
    hex: '#f9a8d4',
    bgHex: '#45142d',
    borderHex: '#ec4899',
  },
};

export const SHERIFF_LEGAL_GOODS: SheriffLegalGoodId[] = ['apples', 'cheese', 'bread', 'chicken'];
export const SHERIFF_CONTRABAND_GOODS: SheriffGoodId[] = ['pepper', 'mead', 'silk', 'crossbow'];

export interface SheriffCard {
  id: string;
  goodId: SheriffGoodId;
}

export function buildSheriffDeck(): SheriffCard[] {
  const cards: SheriffCard[] = [];
  let seq = 1;
  for (const goodId of Object.keys(SHERIFF_GOODS) as SheriffGoodId[]) {
    const count = SHERIFF_GOODS[goodId].deckCount;
    for (let i = 0; i < count; i++) {
      cards.push({ id: `shf-${seq++}`, goodId });
    }
  }
  return cards;
}

export interface SheriffSettings {
  maxPlayers: number; // 3..6
  roundsPerPlayer: number; // 1 or 2
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_SHERIFF_SETTINGS: SheriffSettings = {
  maxPlayers: 4,
  roundsPerPlayer: 2,
  turnTimeSeconds: 90,
  isPublic: true,
};

export const SHERIFF_PLAYER_COLORS = [
  '#f59e0b',
  '#38bdf8',
  '#f87171',
  '#4ade80',
  '#c084fc',
  '#fb923c',
];

export type SheriffPhase = 'market' | 'load_bag' | 'inspect' | 'finished';

export interface SheriffBagState {
  ownerId: string;
  cardCount: number;
  cards: SheriffCard[]; // Masked for everyone except owner while sealed
  declaredGood: SheriffLegalGoodId;
  declaredCount: number;
  bribeGold: number;
  resolved: boolean;
  wasInspected: boolean;
  wasHonest?: boolean;
  penaltyPaid?: number;
  bribeAccepted?: boolean;
  confiscatedCards?: SheriffCard[];
}

export interface SheriffScoreBreakdown {
  cash: number;
  legalValue: number;
  contrabandValue: number;
  kingQueenBonus: number;
  bonusLabels: string[];
  total: number;
}

export interface SheriffPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  gold: number;
  hand: SheriffCard[]; // Masked for opponents
  handCount: number;
  legalStall: Record<SheriffLegalGoodId, number>;
  contrabandStall: SheriffCard[]; // Masked for opponents until game end
  contrabandCount: number;
  marketDone: boolean;
  bagReady: boolean;
  score: number;
  scoreBreakdown?: SheriffScoreBreakdown;
}

export interface SheriffLogEntry {
  id: string;
  type: 'info' | 'market' | 'bag' | 'bribe' | 'inspect_honest' | 'inspect_caught' | 'pass' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface SheriffRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: SheriffSettings;
  players: SheriffPlayerState[];
  spectators: { id: string; name: string; connected: boolean }[];
  phase: SheriffPhase;
  roundNumber: number;
  totalRounds: number;
  sheriffIndex: number;
  deckCount: number;
  discardLeft: SheriffCard[]; // Show top few cards
  discardRight: SheriffCard[];
  bags: SheriffBagState[];
  inspectQueueIndex: number;
  lastInspectionBanner: {
    merchantName: string;
    declaredGood: SheriffLegalGoodId;
    cardCount: number;
    outcome: 'pass' | 'bribe' | 'honest' | 'caught';
    penaltyPaid: number;
    bribeGold: number;
    timestamp: number;
  } | null;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  log: SheriffLogEntry[];
  serverTime: number;
}

export interface SheriffRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  roundsPerPlayer: number;
  status: 'lobby' | 'playing' | 'finished';
}

export type SheriffReactionId = 'bag' | 'gold' | 'eyes' | 'laugh' | 'caught' | 'gg';

export const SHERIFF_QUICK_REACTIONS: { id: SheriffReactionId; emoji: string; label: string }[] = [
  { id: 'bag', emoji: '👜', label: 'Same jabłka, przysięgam!' },
  { id: 'gold', emoji: '🪙', label: 'Dogadajmy się...' },
  { id: 'eyes', emoji: '👀', label: 'Coś mi tu śmierdzi!' },
  { id: 'laugh', emoji: '😏', label: 'Sprawdź jeśli śmiesz!' },
  { id: 'caught', emoji: '🚨', label: 'Kontrabanda!' },
  { id: 'gg', emoji: '🤝', label: 'Uczciwy handel!' },
];

export interface SheriffReactionBroadcast {
  id: string;
  reactionId: SheriffReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type SheriffClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<SheriffSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'shf:discardCard'; cardId: string; pile: 'left' | 'right' }
  | { type: 'shf:drawCard'; source: 'deck' | 'left' | 'right' }
  | { type: 'shf:finishMarket' }
  | { type: 'shf:sealBag'; cardIds: string[]; declaredGood: SheriffLegalGoodId; bribeGold: number }
  | { type: 'shf:updateBribe'; bribeGold: number }
  | { type: 'shf:sheriffPass' }
  | { type: 'shf:sheriffAcceptBribe' }
  | { type: 'shf:sheriffInspect' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: SheriffReactionId };

export type SheriffServerMessage =
  | { type: 'shf:state'; state: SheriffRoomState; youId: string; isSpectator: boolean }
  | { type: 'shf:reaction'; reaction: SheriffReactionBroadcast }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' };
