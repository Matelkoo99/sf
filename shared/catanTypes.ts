export type CatanResource = 'wood' | 'brick' | 'sheep' | 'wheat' | 'ore';
export type CatanTerrain = CatanResource | 'desert';
export type CatanHarborType = CatanResource | 'generic';
export type CatanDevCardType =
  | 'knight'
  | 'victory_point'
  | 'road_building'
  | 'year_of_plenty'
  | 'monopoly';

export type CatanPhase =
  | 'setup_1_settlement'
  | 'setup_1_road'
  | 'setup_2_settlement'
  | 'setup_2_road'
  | 'roll'
  | 'discard'
  | 'robber_move'
  | 'robber_steal'
  | 'action'
  | 'road_building'
  | 'finished';

export type CatanResources = Record<CatanResource, number>;

export const CATAN_RESOURCES: CatanResource[] = ['wood', 'brick', 'sheep', 'wheat', 'ore'];

export interface CatanResourceMeta {
  key: CatanResource;
  label: string;
  genitive: string;
  color: string;
  bg: string;
  border: string;
  terrainLabel: string;
}

export const CATAN_RESOURCE_META: Record<CatanResource, CatanResourceMeta> = {
  wood: {
    key: 'wood',
    label: 'Drewno',
    genitive: 'drewna',
    color: '#1e5b34',
    bg: '#dcece1',
    border: '#3a7f52',
    terrainLabel: 'Las',
  },
  brick: {
    key: 'brick',
    label: 'Glina',
    genitive: 'gliny',
    color: '#9e3e24',
    bg: '#f5dfd8',
    border: '#c25c40',
    terrainLabel: 'Wzgórza',
  },
  sheep: {
    key: 'sheep',
    label: 'Wełna',
    genitive: 'wełny',
    color: '#4e7c28',
    bg: '#e7f1dc',
    border: '#72a346',
    terrainLabel: 'Pastwisko',
  },
  wheat: {
    key: 'wheat',
    label: 'Zboże',
    genitive: 'zboża',
    color: '#9a6e10',
    bg: '#f7eccb',
    border: '#cb9928',
    terrainLabel: 'Pole',
  },
  ore: {
    key: 'ore',
    label: 'Ruda',
    genitive: 'rudy',
    color: '#44505e',
    bg: '#dfe4ea',
    border: '#6c7a89',
    terrainLabel: 'Góry',
  },
};

export const CATAN_BUILD_COSTS: Record<'road' | 'settlement' | 'city' | 'dev_card', CatanResources> = {
  road: { wood: 1, brick: 1, sheep: 0, wheat: 0, ore: 0 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1, ore: 0 },
  city: { wood: 0, brick: 0, sheep: 0, wheat: 2, ore: 3 },
  dev_card: { wood: 0, brick: 0, sheep: 1, wheat: 1, ore: 1 },
};

export const CATAN_PIECE_LIMITS = {
  roads: 15,
  settlements: 5,
  cities: 4,
};

export const CATAN_DEV_META: Record<
  CatanDevCardType,
  { label: string; description: string; short: string; color: string }
> = {
  knight: {
    label: 'Rycerz',
    short: 'Przenieś złodzieja i ukradnij 1 surowiec.',
    description: 'Przenosisz złodzieja na inne pole i zabierasz 1 losową kartę od gracza obok. Liczy się do Największej Armii.',
    color: '#7c2d23',
  },
  victory_point: {
    label: 'Punkt zwycięstwa',
    short: '+1 ukryty punkt zwycięstwa.',
    description: 'Zapewnia 1 ukryty punkt zwycięstwa. Ujawnia się dopiero w chwili wygranej.',
    color: '#94620d',
  },
  road_building: {
    label: 'Budowa dróg',
    short: 'Wybuduj za darmo 2 drogi.',
    description: 'Natychmiast budujesz 2 darmowe drogi zgodnie z zasadami ciągłości.',
    color: '#215435',
  },
  year_of_plenty: {
    label: 'Wynalazek',
    short: 'Weź 2 dowolne surowce z banku.',
    description: 'Natychmiast pobierasz 2 dowolne karty surowców z zasobów banku.',
    color: '#20526b',
  },
  monopoly: {
    label: 'Monopol',
    short: 'Zabierz wszystkim cały zapas 1 surowca.',
    description: 'Wybierasz 1 surowiec, a wszyscy pozostali gracze oddają Ci wszystkie swoje karty tego typu.',
    color: '#513469',
  },
};

export const CATAN_PLAYER_COLORS = [
  '#c83e2b', // crimson red
  '#2563a8', // royal cobalt
  '#d98218', // warm amber
  '#f2ede2', // ivory white
  '#2b7a4b', // forest emerald
  '#7e4896', // plum
];

export const CATAN_QUICK_REACTIONS = [
  { id: 'nice', emoji: '👏', label: 'Świetnie!' },
  { id: 'robber', emoji: '🏴', label: 'Złodziej!' },
  { id: 'trade', emoji: '🤝', label: 'Handlujemy?' },
  { id: 'lucky', emoji: '🍀', label: 'Fart!' },
  { id: 'road', emoji: '🛤️', label: 'Droga!' },
  { id: 'ouch', emoji: '😱', label: 'O nie!' },
] as const;

export type CatanReactionId = (typeof CATAN_QUICK_REACTIONS)[number]['id'];

export interface CatanHexTile {
  id: number;
  q: number;
  r: number;
  x: number; // pixel center in canonical board SVG coords (hex size = 56)
  y: number;
  terrain: CatanTerrain;
  numberToken: number | null; // 2..12 except 7; null on desert
  vertexIds: number[];
  edgeIds: number[];
}

export interface CatanVertex {
  id: number;
  x: number;
  y: number;
  hexIds: number[];
  adjacentVertexIds: number[];
  edgeIds: number[];
  harbor: CatanHarborType | null;
}

export interface CatanEdge {
  id: number;
  v1: number;
  v2: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
  hexIds: number[];
}

export interface CatanHarbor {
  id: number;
  type: CatanHarborType;
  edgeId: number;
  vertexIds: [number, number];
  x: number; // ship/dock center positioned slightly outside island
  y: number;
  angleDeg: number;
}

export interface CatanBoard {
  isExpanded: boolean;
  hexes: CatanHexTile[];
  vertices: CatanVertex[];
  edges: CatanEdge[];
  harbors: CatanHarbor[];
  viewBox: { minX: number; minY: number; width: number; height: number };
}

export interface CatanBuilding {
  ownerId: string;
  type: 'settlement' | 'city';
}

export interface CatanRoad {
  ownerId: string;
}

export interface CatanDevCardItem {
  id: string;
  type: CatanDevCardType;
  boughtOnTurn: number;
  played: boolean;
}

export interface CatanPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  resources: CatanResources;
  resourceCount: number; // visible to everyone; resources masked for opponents
  devCards: CatanDevCardItem[]; // masked for opponents (only unplayed count visible)
  devCardCount: number;
  vpCardsCount: number; // revealed only at finish
  knightsPlayed: number;
  longestRoadLength: number;
  roadsRemaining: number;
  settlementsRemaining: number;
  citiesRemaining: number;
  publicVP: number;
  totalVP: number; // only populated for self & at game finish
  harbors: CatanHarborType[];
  pendingDiscard: number;
  joinedAt: number;
}

export interface CatanTradeOffer {
  id: string;
  fromId: string;
  fromName: string;
  fromColor: string;
  toId: string | 'all';
  toName: string;
  give: CatanResources; // sender gives
  receive: CatanResources; // sender wants
  rejectedBy: string[];
  createdAt: number;
}

export interface CatanRollResult {
  rollId: number;
  playerId: string;
  playerName: string;
  die1: number;
  die2: number;
  total: number;
  produced: Record<string, Partial<CatanResources>>;
  timestamp: number;
}

export interface CatanSettings {
  maxPlayers: number; // 2..6
  targetVP: number; // 8, 10, 12
  mapLayout: 'balanced' | 'random';
  friendlyRobber: boolean; // cannot rob players who have only 2 public VP
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_CATAN_SETTINGS: CatanSettings = {
  maxPlayers: 4,
  targetVP: 10,
  mapLayout: 'balanced',
  friendlyRobber: false,
  turnTimeSeconds: 90,
  isPublic: true,
};

export interface CatanLogEntry {
  id: string;
  type: 'info' | 'roll' | 'build' | 'trade' | 'robber' | 'dev' | 'award' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface CatanRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
  targetVP: number;
  mapLayout: 'balanced' | 'random';
}

export interface CatanSeriesScore {
  playerId: string;
  name: string;
  color: string;
  wins: number;
  games: number;
}

export interface CatanRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: CatanSettings;
  board: CatanBoard;
  players: CatanPlayerState[];
  spectators: Array<{ id: string; name: string; connected: boolean }>;
  buildings: Record<number, CatanBuilding>; // vertexId -> building
  roads: Record<number, CatanRoad>; // edgeId -> road
  robberHexId: number;
  bank: CatanResources;
  devDeckCount: number;
  currentTurnIndex: number;
  setupStep: number;
  phase: CatanPhase;
  hasRolledThisTurn: boolean;
  devCardPlayedThisTurn: boolean;
  roadBuildingRemaining: number;
  stealCandidates: string[];
  lastPlacedVertexId: number | null;
  longestRoadHolderId: string | null;
  longestRoadLength: number;
  largestArmyHolderId: string | null;
  largestArmySize: number;
  pendingTradeOffers: CatanTradeOffer[];
  turnNumber: number;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  lastRoll: CatanRollResult | null;
  winnerId: string | null;
  seriesScores: CatanSeriesScore[];
  gamesPlayedInRoom: number;
  log: CatanLogEntry[];
  serverTime: number;
}

export interface CatanReactionBroadcast {
  id: string;
  reactionId: CatanReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type CatanClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<CatanSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'catan:roll' }
  | { type: 'catan:placeSettlement'; vertexId: number }
  | { type: 'catan:placeRoad'; edgeId: number }
  | { type: 'catan:upgradeCity'; vertexId: number }
  | { type: 'catan:buyDevCard' }
  | { type: 'catan:playKnight'; cardId: string }
  | { type: 'catan:playRoadBuilding'; cardId: string }
  | { type: 'catan:playYearOfPlenty'; cardId: string; res1: CatanResource; res2: CatanResource }
  | { type: 'catan:playMonopoly'; cardId: string; resource: CatanResource }
  | { type: 'catan:discard'; resources: Partial<CatanResources> }
  | { type: 'catan:moveRobber'; hexId: number }
  | { type: 'catan:steal'; targetPlayerId: string }
  | { type: 'catan:bankTrade'; give: CatanResource; receive: CatanResource }
  | {
      type: 'catan:proposeTrade';
      toId: string | 'all';
      give: Partial<CatanResources>;
      receive: Partial<CatanResources>;
    }
  | { type: 'catan:respondTrade'; offerId: string; accept: boolean }
  | { type: 'catan:cancelTrade'; offerId: string }
  | { type: 'catan:endTurn' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: CatanReactionId }
  | { type: 'ping' };

export type CatanServerMessage =
  | { type: 'catan:state'; state: CatanRoomState; youId: string; isSpectator: boolean }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' }
  | { type: 'catan:reaction'; reaction: CatanReactionBroadcast }
  | { type: 'pong'; serverTime: number };

export function createEmptyCatanResources(): CatanResources {
  return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
}

export function totalResources(r: CatanResources): number {
  return r.wood + r.brick + r.sheep + r.wheat + r.ore;
}

export function canAfford(have: CatanResources, cost: Partial<CatanResources>): boolean {
  for (const k of CATAN_RESOURCES) {
    if ((have[k] ?? 0) < (cost[k] ?? 0)) return false;
  }
  return true;
}

export function getBestTradeRate(harbors: CatanHarborType[], resource: CatanResource): number {
  if (harbors.includes(resource)) return 2;
  if (harbors.includes('generic')) return 3;
  return 4;
}

export function getNumberPips(num: number | null): number {
  if (!num) return 0;
  return 6 - Math.abs(7 - num);
}
