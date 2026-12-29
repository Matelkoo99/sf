export type CitadelsColor = 'noble' | 'religious' | 'trade' | 'military' | 'unique';

export interface CitadelsDistrictMeta {
  color: CitadelsColor;
  label: string;
  hex: string;
  borderHex: string;
  bgHex: string;
}

export const CITADELS_COLOR_META: Record<CitadelsColor, CitadelsDistrictMeta> = {
  noble: { color: 'noble', label: 'Szlachecka', hex: '#facc15', borderHex: '#eab308', bgHex: '#3d300d' },
  religious: { color: 'religious', label: 'Religijna', hex: '#60a5fa', borderHex: '#3b82f6', bgHex: '#122845' },
  trade: { color: 'trade', label: 'Kupiecka', hex: '#34d399', borderHex: '#10b981', bgHex: '#0e3628' },
  military: { color: 'military', label: 'Wojskowa', hex: '#f87171', borderHex: '#ef4444', bgHex: '#421619' },
  unique: { color: 'unique', label: 'Unikalna', hex: '#c084fc', borderHex: '#a855f7', bgHex: '#2f1a47' },
};

export interface CitadelsCharacterDef {
  rank: number; // 1..8
  id:
    | 'assassin'
    | 'thief'
    | 'magician'
    | 'king'
    | 'bishop'
    | 'merchant'
    | 'architect'
    | 'warlord';
  name: string;
  color: CitadelsColor | null;
  shortAbility: string;
  fullAbility: string;
}

export const CITADELS_CHARACTERS: CitadelsCharacterDef[] = [
  {
    rank: 1,
    id: 'assassin',
    name: 'Zabójca',
    color: null,
    shortAbility: 'Zabija wybraną postać (2–8)',
    fullAbility: 'Wybierz numer postaci (2–8). Ta postać traci całą turę w tej rundzie (jej imię jest wywoływane w ciszy).',
  },
  {
    rank: 2,
    id: 'thief',
    name: 'Złodziej',
    color: null,
    shortAbility: 'Kradnie całe złoto postaci (3–8)',
    fullAbility: 'Wybierz postać (3–8, nie zabitą). Gdy się ujawni, natychmiast oddaje Ci całe swoje złoto.',
  },
  {
    rank: 3,
    id: 'magician',
    name: 'Magik',
    color: null,
    shortAbility: 'Wymiana ręki lub kart z talią',
    fullAbility: 'Wymień całą swoją rękę kart z dowolnym innym graczem ALBO odrzuć wybrane karty z ręki i dobierz tyle samo nowych.',
  },
  {
    rank: 4,
    id: 'king',
    name: 'Król',
    color: 'noble',
    shortAbility: 'Korona + 1 złoto za żółtą dzielnicę',
    fullAbility: 'Przejmujesz Koronę (pierwszy wybór w następnej rundzie, nawet jeśli zginąłeś) i dostajesz +1 złoto za każdą żółtą dzielnicę.',
  },
  {
    rank: 5,
    id: 'bishop',
    name: 'Biskup',
    color: 'religious',
    shortAbility: 'Ochrona przed Kondotierem + złoto (niebieskie)',
    fullAbility: 'Kondotier nie może niszczyć Twoich dzielnic w tej rundzie. Dostajesz +1 złoto za każdą niebieską dzielnicę.',
  },
  {
    rank: 6,
    id: 'merchant',
    name: 'Kupiec',
    color: 'trade',
    shortAbility: '+1 złoto bonus + złoto (zielone)',
    fullAbility: 'Automatycznie otrzymujesz +1 sztukę złota oraz +1 złoto za każdą zieloną dzielnicę w swoim mieście.',
  },
  {
    rank: 7,
    id: 'architect',
    name: 'Architekt',
    color: null,
    shortAbility: '+2 karty i do 3 budów w turze',
    fullAbility: 'Automatycznie dobierasz 2 dodatkowe karty dzielnic i możesz wybudować aż do 3 dzielnic w swojej turze.',
  },
  {
    rank: 8,
    id: 'warlord',
    name: 'Kondotier',
    color: 'military',
    shortAbility: 'Niszczy dzielnicę + złoto (czerwone)',
    fullAbility: 'Dostajesz +1 złoto za każdą czerwoną dzielnicę. Możesz zniszczyć 1 dzielnicę rywala (płacąc koszt−1 złota; nie dotyczy Biskupa, Twierdzy ani ukończonego miasta 8/8).',
  },
];

export type CitadelsUniqueKey =
  | 'haunted_city'
  | 'keep'
  | 'laboratory'
  | 'smithy'
  | 'observatory'
  | 'graveyard'
  | 'library'
  | 'school_of_magic'
  | 'university'
  | 'dragon_gate';

export interface CitadelsDistrictCard {
  id: string;
  name: string;
  color: CitadelsColor;
  cost: number;
  points: number;
  uniqueKey?: CitadelsUniqueKey;
  abilityText?: string;
}

export function buildCitadelsDeck(): CitadelsDistrictCard[] {
  const specs: {
    name: string;
    color: CitadelsColor;
    cost: number;
    points?: number;
    count: number;
    uniqueKey?: CitadelsUniqueKey;
    abilityText?: string;
  }[] = [
    // Noble (12)
    { name: 'Dwór', color: 'noble', cost: 3, count: 5 },
    { name: 'Zamek', color: 'noble', cost: 4, count: 4 },
    { name: 'Pałac', color: 'noble', cost: 5, count: 3 },
    // Religious (11)
    { name: 'Świątynia', color: 'religious', cost: 1, count: 3 },
    { name: 'Kościół', color: 'religious', cost: 2, count: 3 },
    { name: 'Klasztor', color: 'religious', cost: 3, count: 3 },
    { name: 'Katedra', color: 'religious', cost: 5, count: 2 },
    // Trade (20)
    { name: 'Gospoda', color: 'trade', cost: 1, count: 5 },
    { name: 'Targ', color: 'trade', cost: 2, count: 4 },
    { name: 'Sklep', color: 'trade', cost: 2, count: 3 },
    { name: 'Rynek', color: 'trade', cost: 3, count: 3 },
    { name: 'Port', color: 'trade', cost: 4, count: 3 },
    { name: 'Ratusz', color: 'trade', cost: 5, count: 2 },
    // Military (11)
    { name: 'Wieża strażnicza', color: 'military', cost: 1, count: 3 },
    { name: 'Więzienie', color: 'military', cost: 2, count: 3 },
    { name: 'Koszary', color: 'military', cost: 3, count: 3 },
    { name: 'Forteca', color: 'military', cost: 5, count: 2 },
    // Unique Purple (11)
    {
      name: 'Dwór Cudów',
      color: 'unique',
      cost: 2,
      count: 1,
      uniqueKey: 'haunted_city',
      abilityText: 'Na końcu gry liczy się jako brakujący kolor do premii +3 pkt.',
    },
    {
      name: 'Twierdza',
      color: 'unique',
      cost: 3,
      count: 2,
      uniqueKey: 'keep',
      abilityText: 'Nie może zostać zniszczona przez Kondotiera.',
    },
    {
      name: 'Laboratorium',
      color: 'unique',
      cost: 5,
      count: 1,
      uniqueKey: 'laboratory',
      abilityText: 'Raz na turę odrzuć 1 kartę z ręki, aby zyskać +2 złota.',
    },
    {
      name: 'Kuźnia',
      color: 'unique',
      cost: 5,
      count: 1,
      uniqueKey: 'smithy',
      abilityText: 'Raz na turę zapłać 2 złota, aby dobrać 3 karty z talii.',
    },
    {
      name: 'Obserwatorium',
      color: 'unique',
      cost: 5,
      count: 1,
      uniqueKey: 'observatory',
      abilityText: 'Dobierając karty jako dochód, oglądasz 3 i zatrzymujesz 1.',
    },
    {
      name: 'Cmentarz',
      color: 'unique',
      cost: 5,
      count: 1,
      uniqueKey: 'graveyard',
      abilityText: 'Gdy Kondotier zniszczy dzielnicę, możesz ją odkupić za 1 złoto.',
    },
    {
      name: 'Biblioteka',
      color: 'unique',
      cost: 6,
      count: 1,
      uniqueKey: 'library',
      abilityText: 'Dobierając karty jako dochód, zatrzymujesz obie karty.',
    },
    {
      name: 'Szkoła Magii',
      color: 'unique',
      cost: 6,
      count: 1,
      uniqueKey: 'school_of_magic',
      abilityText: 'Liczy się jako dowolny kolor przy dochodach postaci.',
    },
    {
      name: 'Uniwersytet',
      color: 'unique',
      cost: 6,
      points: 8,
      count: 1,
      uniqueKey: 'university',
      abilityText: 'Kosztuje 6, ale jest warta aż 8 pkt na koniec gry!',
    },
    {
      name: 'Smocze Wrota',
      color: 'unique',
      cost: 6,
      points: 8,
      count: 1,
      uniqueKey: 'dragon_gate',
      abilityText: 'Kosztuje 6, ale jest warta aż 8 pkt na koniec gry!',
    },
  ];

  const cards: CitadelsDistrictCard[] = [];
  let seq = 1;
  for (const s of specs) {
    for (let i = 0; i < s.count; i++) {
      cards.push({
        id: `cit-${seq++}`,
        name: s.name,
        color: s.color,
        cost: s.cost,
        points: s.points ?? s.cost,
        uniqueKey: s.uniqueKey,
        abilityText: s.abilityText,
      });
    }
  }
  return cards;
}

export interface CitadelsSettings {
  maxPlayers: number; // 2..7
  targetDistricts: number; // 7 or 8
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_CITADELS_SETTINGS: CitadelsSettings = {
  maxPlayers: 5,
  targetDistricts: 8,
  turnTimeSeconds: 90,
  isPublic: true,
};

export const CITADELS_PLAYER_COLORS = [
  '#e8b861',
  '#60a5fa',
  '#f87171',
  '#34d399',
  '#c084fc',
  '#fb923c',
  '#f472b6',
];

export type CitadelsPhase =
  | 'draft'
  | 'turn_income'
  | 'turn_draw_pick'
  | 'turn_action'
  | 'finished';

export interface CitadelsPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  gold: number;
  hand: CitadelsDistrictCard[]; // Masked for opponents!
  handCount: number;
  city: CitadelsDistrictCard[];
  hasCrown: boolean;
  selectedRoleRank: number | null; // Hidden unless revealed or self
  roleRevealed: boolean;
  isKilled: boolean;
  score: number;
  scoreBreakdown?: {
    districts: number;
    allColorsBonus: number;
    completionBonus: number;
    total: number;
  };
}

export interface CitadelsLogEntry {
  id: string;
  type: 'info' | 'draft' | 'kill' | 'steal' | 'build' | 'destroy' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface CitadelsRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: CitadelsSettings;
  players: CitadelsPlayerState[];
  spectators: { id: string; name: string; connected: boolean }[];
  roundNumber: number;
  phase: CitadelsPhase;
  crownIndex: number;
  draftPool: number[]; // Visible ONLY to current drafter during draft
  draftPoolCount: number;
  faceUpDiscards: number[];
  hasFaceDownDiscard: boolean;
  draftTurnIndex: number;
  activeRank: number; // 1..8 during reveal/turn phases
  activePlayerId: string | null;
  killedRank: number | null;
  robbedRank: number | null;
  drawnChoices: CitadelsDistrictCard[]; // Only visible to active player
  buildsRemaining: number;
  incomeTaken: boolean;
  abilityUsed: boolean;
  incomeBonusCollected: boolean;
  labUsed: boolean;
  smithyUsed: boolean;
  deckCount: number;
  firstCompleterId: string | null;
  finalRound: boolean;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  log: CitadelsLogEntry[];
  serverTime: number;
}

export interface CitadelsRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  targetDistricts: number;
  status: 'lobby' | 'playing' | 'finished';
}

export type CitadelsReactionId = 'crown' | 'dagger' | 'gold' | 'think' | 'gg' | 'boom';

export const CITADELS_QUICK_REACTIONS: { id: CitadelsReactionId; emoji: string; label: string }[] = [
  { id: 'crown', emoji: '👑', label: 'Korona moja!' },
  { id: 'dagger', emoji: '🗡️', label: 'Uważaj na Zabójcę!' },
  { id: 'gold', emoji: '🪙', label: 'Złoto płynie!' },
  { id: 'think', emoji: '🤔', label: 'Kto jest kim?' },
  { id: 'boom', emoji: '💥', label: 'Zburzone!' },
  { id: 'gg', emoji: '👏', label: 'Świetny ruch!' },
];

export interface CitadelsReactionBroadcast {
  id: string;
  reactionId: CitadelsReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type CitadelsClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<CitadelsSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'cit:pickRole'; rank: number }
  | { type: 'cit:takeGold' }
  | { type: 'cit:takeCards' }
  | { type: 'cit:pickDrawnCard'; cardId: string }
  | { type: 'cit:build'; cardId: string }
  | { type: 'cit:collectIncomeBonus' }
  | { type: 'cit:abilityKill'; targetRank: number }
  | { type: 'cit:abilitySteal'; targetRank: number }
  | { type: 'cit:abilityMagicianSwap'; targetPlayerId: string }
  | { type: 'cit:abilityMagicianDiscard'; cardIds: string[] }
  | { type: 'cit:abilityDestroy'; targetPlayerId: string; cardId: string }
  | { type: 'cit:useLaboratory'; cardId: string }
  | { type: 'cit:useSmithy' }
  | { type: 'cit:endTurn' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: CitadelsReactionId };

export type CitadelsServerMessage =
  | { type: 'cit:state'; state: CitadelsRoomState; youId: string; isSpectator: boolean }
  | { type: 'cit:reaction'; reaction: CitadelsReactionBroadcast }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' };

export function computeCitadelsScore(
  player: CitadelsPlayerState,
  firstCompleterId: string | null,
  targetDistricts: number,
): { districts: number; allColorsBonus: number; completionBonus: number; total: number } {
  const districts = player.city.reduce((acc, c) => acc + c.points, 0);
  const colors = new Set<CitadelsColor>();
  let hasHaunted = false;
  for (const c of player.city) {
    if (c.uniqueKey === 'haunted_city') hasHaunted = true;
    else colors.add(c.color);
  }
  const effectiveColors = colors.size + (hasHaunted && colors.size < 5 ? 1 : 0);
  const allColorsBonus = effectiveColors >= 5 ? 3 : 0;
  let completionBonus = 0;
  if (player.city.length >= targetDistricts) {
    completionBonus = player.id === firstCompleterId ? 4 : 2;
  }
  return {
    districts,
    allColorsBonus,
    completionBonus,
    total: districts + allColorsBonus + completionBonus,
  };
}
