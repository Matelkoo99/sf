export type EkCardType =
  | 'exploding_kitten'
  | 'defuse'
  | 'attack'
  | 'skip'
  | 'shuffle'
  | 'see_future'
  | 'nope'
  | 'favor'
  | 'cat_potato'
  | 'cat_taco'
  | 'cat_melon'
  | 'cat_rainbow'
  | 'cat_beard';

export type EkCardCategory = 'danger' | 'defense' | 'action' | 'cat';

export interface EkCardMeta {
  type: EkCardType;
  label: string;
  shortLabel: string;
  category: EkCardCategory;
  categoryLabel: string;
  countInDeck: number;
  accentHex: string;
  bgHex: string;
  borderHex: string;
  description: string;
  tip: string;
  playableSingle: boolean;
  requiresTarget: boolean;
}

export const EK_PLAYER_COLORS = [
  '#e85d2a',
  '#3fa37a',
  '#4d8de3',
  '#d9a436',
  '#b664d6',
] as const;

export const EK_ALL_CARD_TYPES: EkCardType[] = [
  'exploding_kitten',
  'defuse',
  'nope',
  'attack',
  'skip',
  'favor',
  'shuffle',
  'see_future',
  'cat_potato',
  'cat_taco',
  'cat_melon',
  'cat_rainbow',
  'cat_beard',
];

export const EK_CAT_CARD_TYPES: EkCardType[] = [
  'cat_potato',
  'cat_taco',
  'cat_melon',
  'cat_rainbow',
  'cat_beard',
];

export const EK_STEALABLE_TYPES: EkCardType[] = [
  'defuse',
  'nope',
  'attack',
  'skip',
  'favor',
  'shuffle',
  'see_future',
  'cat_potato',
  'cat_taco',
  'cat_melon',
  'cat_rainbow',
  'cat_beard',
];

export const EK_CARD_META: Record<EkCardType, EkCardMeta> = {
  exploding_kitten: {
    type: 'exploding_kitten',
    label: 'Wybuchający Kotek',
    shortLabel: 'Kotek!',
    category: 'danger',
    categoryLabel: 'Karta zagrożenia',
    countInDeck: 4,
    accentHex: '#ff5238',
    bgHex: '#3b1210',
    borderHex: '#ff694f',
    description:
      'Jeśli ją dobierzesz i nie masz Rozbrojenia, natychmiast wybucha i odpadasz z gry!',
    tip: 'W talii jest zawsze dokładnie o 1 Kotka mniej niż liczba graczy na starcie.',
    playableSingle: false,
    requiresTarget: false,
  },
  defuse: {
    type: 'defuse',
    label: 'Rozbrojenie',
    shortLabel: 'Rozbrój',
    category: 'defense',
    categoryLabel: 'Karta ratunkowa',
    countInDeck: 6,
    accentHex: '#43c97b',
    bgHex: '#122f21',
    borderHex: '#53de8e',
    description:
      'Ratuje Cię przed Wybuchającym Kotkiem! Odrzuć tę kartę, a Kotka wsuń w tajne miejsce w talii.',
    tip: 'Najcenniejsza karta w grze. Karta „Nie, nie, nie!” NIE może jej anulować.',
    playableSingle: false,
    requiresTarget: false,
  },
  nope: {
    type: 'nope',
    label: 'Nie, nie, nie!',
    shortLabel: 'Nie!',
    category: 'action',
    categoryLabel: 'Kontra natychmiastowa',
    countInDeck: 5,
    accentHex: '#ef4444',
    bgHex: '#36131a',
    borderHex: '#f87171',
    description:
      'Zagraj w dowolnym momencie (nawet poza swoją turą!), aby anulować akcję lub kombinację innego gracza.',
    tip: 'Kolejne „Nie, nie, nie!” anuluje poprzednie (działa jak „Jednak tak!”). Nie działa na Kotka ani Rozbrojenie.',
    playableSingle: false,
    requiresTarget: false,
  },
  attack: {
    type: 'attack',
    label: 'Atak',
    shortLabel: 'Atak',
    category: 'action',
    categoryLabel: 'Karta akcji',
    countInDeck: 4,
    accentHex: '#f97316',
    bgHex: '#381d0e',
    borderHex: '#fb923c',
    description:
      'Kończysz turę bez dobierania karty i zmuszasz kolejnego gracza do rozegrania 2 tur pod rząd.',
    tip: 'Jeśli ofiara zagra kolejny Atak, tury kumulują się (+2 tury) i przechodzą na następną osobę.',
    playableSingle: true,
    requiresTarget: false,
  },
  skip: {
    type: 'skip',
    label: 'Pomiń',
    shortLabel: 'Pomiń',
    category: 'action',
    categoryLabel: 'Karta akcji',
    countInDeck: 4,
    accentHex: '#38bdf8',
    bgHex: '#102736',
    borderHex: '#5ecbf9',
    description:
      'Natychmiast kończy Twoją bieżącą turę bez dobierania karty z talii.',
    tip: 'Jeśli musisz rozegrać 2 tury po Ataku, karta Pomiń anuluje tylko jedną z nich.',
    playableSingle: true,
    requiresTarget: false,
  },
  favor: {
    type: 'favor',
    label: 'Przysługa',
    shortLabel: 'Przysługa',
    category: 'action',
    categoryLabel: 'Karta akcji',
    countInDeck: 4,
    accentHex: '#a855f7',
    bgHex: '#28153b',
    borderHex: '#c084fc',
    description:
      'Wskaż innego gracza — musi on wybrać 1 kartę ze swojej ręki i oddać ją Tobie.',
    tip: 'To ofiara wybiera, którą kartę oddaje (zwykle oddaje kartę kocią).',
    playableSingle: true,
    requiresTarget: true,
  },
  shuffle: {
    type: 'shuffle',
    label: 'Potasuj',
    shortLabel: 'Potasuj',
    category: 'action',
    categoryLabel: 'Karta akcji',
    countInDeck: 4,
    accentHex: '#eab308',
    bgHex: '#31260d',
    borderHex: '#facc15',
    description:
      'Natychmiast dokładnie tasuje talię dobierania bez podglądania kolejności kart.',
    tip: 'Świetna, gdy podejrzewasz, że ktoś podrzucił Kotka na sam wierzch talii.',
    playableSingle: true,
    requiresTarget: false,
  },
  see_future: {
    type: 'see_future',
    label: 'Co kryje przyszłość',
    shortLabel: 'Przyszłość',
    category: 'action',
    categoryLabel: 'Karta akcji',
    countInDeck: 5,
    accentHex: '#ec4899',
    bgHex: '#361327',
    borderHex: '#f472b6',
    description:
      'Podejrzyj w tajemnicy 3 wierzchnie karty talii dobierania i odłóż je bez zmiany kolejności.',
    tip: 'Nikomu nie pokazuj wyników — chyba że chcesz blefować na czacie!',
    playableSingle: true,
    requiresTarget: false,
  },
  cat_potato: {
    type: 'cat_potato',
    label: 'Kociak Ziemniak',
    shortLabel: 'Ziemniak',
    category: 'cat',
    categoryLabel: 'Karta kocia (kombo)',
    countInDeck: 4,
    accentHex: '#d99b52',
    bgHex: '#2c2012',
    borderHex: '#e5b272',
    description:
      'Brak akcji solo. Zagraj w parze (2× = kradzież losowej karty), trójce (3× = żądanie) lub jako część 5 różnych!',
    tip: 'Najlepiej kolekcjonować do pary lub trójki, aby wyrywać karty rywalom.',
    playableSingle: false,
    requiresTarget: false,
  },
  cat_taco: {
    type: 'cat_taco',
    label: 'Tacokot',
    shortLabel: 'Tacokot',
    category: 'cat',
    categoryLabel: 'Karta kocia (kombo)',
    countInDeck: 4,
    accentHex: '#f59e0b',
    bgHex: '#32220d',
    borderHex: '#fbbf24',
    description:
      'Brak akcji solo. Zagraj w parze (2× = kradzież losowej karty), trójce (3× = żądanie) lub jako część 5 różnych!',
    tip: 'TACOKOT czytany od tyłu to też TACOKOT!',
    playableSingle: false,
    requiresTarget: false,
  },
  cat_melon: {
    type: 'cat_melon',
    label: 'Kociarbuz',
    shortLabel: 'Kociarbuz',
    category: 'cat',
    categoryLabel: 'Karta kocia (kombo)',
    countInDeck: 4,
    accentHex: '#84cc16',
    bgHex: '#1f2c11',
    borderHex: '#a3e635',
    description:
      'Brak akcji solo. Zagraj w parze (2× = kradzież losowej karty), trójce (3× = żądanie) lub jako część 5 różnych!',
    tip: 'Soczysty składnik kociej trójki na Rozbrojenie.',
    playableSingle: false,
    requiresTarget: false,
  },
  cat_rainbow: {
    type: 'cat_rainbow',
    label: 'Tęczorzygający Kot',
    shortLabel: 'Tęczokot',
    category: 'cat',
    categoryLabel: 'Karta kocia (kombo)',
    countInDeck: 4,
    accentHex: '#22d3ee',
    bgHex: '#112a32',
    borderHex: '#67e8f9',
    description:
      'Brak akcji solo. Zagraj w parze (2× = kradzież losowej karty), trójce (3× = żądanie) lub jako część 5 różnych!',
    tip: 'Kolorowa broń na kradzieże w parze.',
    playableSingle: false,
    requiresTarget: false,
  },
  cat_beard: {
    type: 'cat_beard',
    label: 'Kot z Brodą',
    shortLabel: 'Brodacz',
    category: 'cat',
    categoryLabel: 'Karta kocia (kombo)',
    countInDeck: 4,
    accentHex: '#94a3b8',
    bgHex: '#1f252e',
    borderHex: '#cbd5e1',
    description:
      'Brak akcji solo. Zagraj w parze (2× = kradzież losowej karty), trójce (3× = żądanie) lub jako część 5 różnych!',
    tip: 'Broda daje powagę przy stole, ale do akcji potrzebuje duetu lub tria.',
    playableSingle: false,
    requiresTarget: false,
  },
};

export interface EkCardInstance {
  id: string;
  type: EkCardType;
}

export interface EkSettings {
  maxPlayers: number; // 2..5
  turnTimeSeconds: number; // 0, 45, 60, 90
  isPublic: boolean;
}

export const DEFAULT_EK_SETTINGS: EkSettings = {
  maxPlayers: 4,
  turnTimeSeconds: 60,
  isPublic: true,
};

export type EkPhase =
  | 'action'
  | 'nope_window'
  | 'defuse_insert'
  | 'favor_give'
  | 'finished';

export type EkActionKind =
  | 'attack'
  | 'skip'
  | 'shuffle'
  | 'see_future'
  | 'favor'
  | 'combo_pair'
  | 'combo_triple'
  | 'combo_five';

export interface EkPendingAction {
  playId: string;
  kind: EkActionKind;
  actorId: string;
  actorName: string;
  actorColor: string;
  playedTypes: EkCardType[];
  targetPlayerId?: string;
  targetPlayerName?: string;
  namedCardType?: EkCardType;
  wantedDiscardId?: string;
  wantedDiscardType?: EkCardType;
  nopeCount: number;
  lastActorId: string;
  lastActorName: string;
  deadline: number;
  passedPlayerIds: string[];
}

export interface EkPendingDefuse {
  playerId: string;
  playerName: string;
  playerColor: string;
  deckCount: number;
  deadline: number | null;
}

export interface EkPendingFavor {
  fromId: string; // actor who played Favor
  fromName: string;
  fromColor: string;
  toId: string; // target who must pick 1 card to give
  toName: string;
  deadline: number | null;
}

export interface EkPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  handCount: number;
  hand: EkCardInstance[]; // Visible ONLY to that player (empty for opponents)
  defusedCount: number;
  actionsPlayed: number;
  nopesPlayed: number;
  eliminatedOrder: number | null;
}

export interface EkSpectator {
  id: string;
  name: string;
  connected: boolean;
}

export interface EkLogEntry {
  id: string;
  type: 'info' | 'action' | 'nope' | 'danger' | 'defuse' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface EkSeriesScore {
  playerId: string;
  name: string;
  color: string;
  wins: number;
  games: number;
}

export interface EkLastEvent {
  id: string;
  type: 'action' | 'nope' | 'explosion' | 'defuse' | 'steal' | 'draw' | 'win';
  title: string;
  subtitle: string;
  cardType?: EkCardType;
  timestamp: number;
}

export interface EkRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: EkSettings;
  players: EkPlayerState[];
  spectators: EkSpectator[];
  currentTurnIndex: number;
  turnsRemaining: number;
  phase: EkPhase;
  drawDeckCount: number;
  kittensInDeck: number;
  discardPile: EkCardInstance[];
  pendingAction: EkPendingAction | null;
  pendingDefuse: EkPendingDefuse | null;
  pendingFavor: EkPendingFavor | null;
  privateFutureCards: EkCardType[] | null; // Masked per viewer (only shown to active player after See the Future)
  lastEvent: EkLastEvent | null;
  turnNumber: number;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  seriesScores: EkSeriesScore[];
  gamesPlayedInRoom: number;
  log: EkLogEntry[];
  serverTime: number;
}

export interface EkRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
}

export type EkReactionId = 'miau' | 'boom' | 'nope' | 'laser' | 'sus' | 'lucky';

export const EK_QUICK_REACTIONS: { id: EkReactionId; emoji: string; label: string }[] = [
  { id: 'miau', emoji: '😼', label: 'Miau!' },
  { id: 'boom', emoji: '💥', label: 'Bum!' },
  { id: 'nope', emoji: '🚫', label: 'Nie ma mowy!' },
  { id: 'laser', emoji: '🔦', label: 'Laser!' },
  { id: 'sus', emoji: '👀', label: 'Podejrzane...' },
  { id: 'lucky', emoji: '🍀', label: 'Fuks!' },
];

export interface EkReactionBroadcast {
  id: string;
  reactionId: EkReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type EkClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<EkSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'ek:playCard'; cardId: string; targetPlayerId?: string }
  | {
      type: 'ek:playCombo';
      cardIds: string[];
      targetPlayerId?: string;
      namedCardType?: EkCardType;
      wantedDiscardId?: string;
    }
  | { type: 'ek:nope' }
  | { type: 'ek:passNope' }
  | { type: 'ek:drawCard' }
  | { type: 'ek:insertKitten'; index: number }
  | { type: 'ek:giveFavorCard'; cardId: string }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: EkReactionId };

export type EkServerMessage =
  | { type: 'ek:state'; state: EkRoomState; youId: string; isSpectator: boolean }
  | { type: 'ek:reaction'; reaction: EkReactionBroadcast }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' };
