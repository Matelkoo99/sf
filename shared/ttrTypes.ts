export type TtrTrainColor =
  | 'pink'
  | 'white'
  | 'blue'
  | 'yellow'
  | 'orange'
  | 'black'
  | 'red'
  | 'green';

export type TtrCardColor = TtrTrainColor | 'locomotive';
export type TtrRouteColor = TtrTrainColor | 'gray';
export type TtrHand = Record<TtrCardColor, number>;

export type TtrPhase =
  | 'initial_tickets'
  | 'action'
  | 'drawing_second_card'
  | 'choosing_tickets'
  | 'tunnel_confirm'
  | 'finished';

export const TTR_TRAIN_COLORS: TtrTrainColor[] = [
  'pink',
  'white',
  'blue',
  'yellow',
  'orange',
  'black',
  'red',
  'green',
];

export const TTR_CARD_COLORS: TtrCardColor[] = [...TTR_TRAIN_COLORS, 'locomotive'];

export const TTR_COLOR_META: Record<
  TtrCardColor | 'gray',
  { label: string; genitive: string; fill: string; stroke: string; text: string }
> = {
  pink: { label: 'Różowy', genitive: 'różowych', fill: '#d67bb0', stroke: '#7d2f5d', text: '#fff7fb' },
  white: { label: 'Biały', genitive: 'białych', fill: '#f4efe2', stroke: '#7a705c', text: '#241a10' },
  blue: { label: 'Niebieski', genitive: 'niebieskich', fill: '#2c6fb3', stroke: '#153a61', text: '#f4f9ff' },
  yellow: { label: 'Żółty', genitive: 'żółtych', fill: '#e6b82e', stroke: '#7c5c07', text: '#261b04' },
  orange: { label: 'Pomarańczowy', genitive: 'pomarańczowych', fill: '#d97126', stroke: '#753408', text: '#fff9f2' },
  black: { label: 'Czarny', genitive: 'czarnych', fill: '#2c3038', stroke: '#0e1014', text: '#f3f5f7' },
  red: { label: 'Czerwony', genitive: 'czerwonych', fill: '#c73a2c', stroke: '#661810', text: '#fff6f5' },
  green: { label: 'Zielony', genitive: 'zielonych', fill: '#2b824a', stroke: '#124022', text: '#f3fff7' },
  locomotive: { label: 'Lokomotywa', genitive: 'lokomotyw', fill: '#b88628', stroke: '#4a3208', text: '#fffaf0' },
  gray: { label: 'Dowolny', genitive: 'dowolnych', fill: '#8e959e', stroke: '#434a52', text: '#fcfcfc' },
};

export const TTR_PLAYER_COLORS = [
  { id: 'blue', label: 'Niebieski', hex: '#2563a8' },
  { id: 'red', label: 'Czerwony', hex: '#c83e2b' },
  { id: 'green', label: 'Zielony', hex: '#2b7a4b' },
  { id: 'yellow', label: 'Żółty', hex: '#d99a18' },
  { id: 'black', label: 'Czarny', hex: '#2b2f36' },
];

export const TTR_ROUTE_POINTS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 10,
  6: 15,
  8: 21,
};

export const TTR_STATION_BONUS = 4;
export const TTR_LONGEST_PATH_BONUS = 10;
export const TTR_INITIAL_TRAINS = 45;
export const TTR_INITIAL_STATIONS = 3;

export const TTR_QUICK_REACTIONS = [
  { id: 'choo', emoji: '🚂', label: 'Odjazd!' },
  { id: 'tunnel', emoji: '⛰️', label: 'Uff, tunel!' },
  { id: 'blocked', emoji: '🚧', label: 'Zajęte!' },
  { id: 'ticket', emoji: '🎫', label: 'Bilet zaliczony!' },
  { id: 'luck', emoji: '🍀', label: 'Szczęście!' },
  { id: 'wow', emoji: '😮', label: 'Ale ruch!' },
] as const;

export type TtrReactionId = (typeof TTR_QUICK_REACTIONS)[number]['id'];

export interface TtrCity {
  id: string;
  name: string;
  x: number;
  y: number;
}

export interface TtrRoute {
  id: string;
  from: string;
  to: string;
  length: number;
  color: TtrRouteColor;
  isTunnel: boolean;
  ferries: number; // 0, 1, or 2 required locomotives
  siblingId?: string; // other half of double route
  offsetSide: -1 | 0 | 1; // parallel offset for rendering double routes cleanly
}

export interface TtrTicket {
  id: string;
  from: string;
  to: string;
  points: number;
  isLong: boolean;
}

export interface TtrPendingTunnel {
  routeId: string;
  payColor: TtrTrainColor | null; // null if paying purely with locomotives
  baseColorCards: number;
  baseLocomotives: number;
  revealedCards: TtrCardColor[];
  extraNeeded: number;
  canAffordExtra: boolean;
}

export interface TtrTicketScoreDetail {
  ticket: TtrTicket;
  completed: boolean;
  viaStation: boolean;
}

export interface TtrPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  trainsRemaining: number;
  stationsRemaining: number;
  routePoints: number;
  hand: TtrHand; // masked for opponents
  cardCount: number;
  tickets: TtrTicket[]; // masked for opponents until finished
  ticketCount: number;
  pendingTickets: TtrTicket[]; // masked for opponents
  initialTicketsDone: boolean;
  longestPathLength: number;
  hasEuropeanExpress: boolean;
  ticketScores: TtrTicketScoreDetail[]; // populated at finished
  stationBonus: number;
  expressBonus: number;
  finalScore: number;
  joinedAt: number;
}

export interface TtrSettings {
  maxPlayers: number; // 2..5
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_TTR_SETTINGS: TtrSettings = {
  maxPlayers: 4,
  turnTimeSeconds: 90,
  isPublic: true,
};

export interface TtrLogEntry {
  id: string;
  type: 'info' | 'draw' | 'claim' | 'tunnel' | 'station' | 'ticket' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface TtrRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
}

export interface TtrSeriesScore {
  playerId: string;
  name: string;
  color: string;
  wins: number;
  games: number;
}

export interface TtrRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: TtrSettings;
  players: TtrPlayerState[];
  spectators: Array<{ id: string; name: string; connected: boolean }>;
  claimedRoutes: Record<string, string>; // routeId -> playerId
  stations: Record<string, string>; // cityId -> playerId
  faceUpCards: TtrCardColor[];
  drawDeckCount: number;
  discardCount: number;
  regularTicketsCount: number;
  currentTurnIndex: number;
  phase: TtrPhase;
  drawsRemaining: number;
  pendingTunnel: TtrPendingTunnel | null;
  finalRoundTriggeredBy: string | null;
  finalTurnsRemaining: number | null;
  turnNumber: number;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  seriesScores: TtrSeriesScore[];
  gamesPlayedInRoom: number;
  log: TtrLogEntry[];
  serverTime: number;
}

export interface TtrReactionBroadcast {
  id: string;
  reactionId: TtrReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type TtrClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<TtrSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'ttr:keepInitialTickets'; ticketIds: string[] }
  | { type: 'ttr:drawFaceUp'; slotIndex: number }
  | { type: 'ttr:drawBlind' }
  | { type: 'ttr:claimRoute'; routeId: string; payColor: TtrTrainColor | null; locoCount: number }
  | { type: 'ttr:resolveTunnel'; payExtra: boolean }
  | { type: 'ttr:drawTickets' }
  | { type: 'ttr:keepTickets'; ticketIds: string[] }
  | { type: 'ttr:buildStation'; cityId: string; payColor: TtrTrainColor | null; locoCount: number }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: TtrReactionId }
  | { type: 'ping' };

export type TtrServerMessage =
  | { type: 'ttr:state'; state: TtrRoomState; youId: string; isSpectator: boolean }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' }
  | { type: 'ttr:reaction'; reaction: TtrReactionBroadcast }
  | { type: 'pong'; serverTime: number };

export function createEmptyTtrHand(): TtrHand {
  return {
    pink: 0,
    white: 0,
    blue: 0,
    yellow: 0,
    orange: 0,
    black: 0,
    red: 0,
    green: 0,
    locomotive: 0,
  };
}

export function totalHandCards(hand: TtrHand): number {
  return TTR_CARD_COLORS.reduce((s, c) => s + (hand[c] ?? 0), 0);
}
