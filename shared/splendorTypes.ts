export type SplendorGemColor = 'diamond' | 'sapphire' | 'emerald' | 'ruby' | 'onyx';
export type SplendorTokenColor = SplendorGemColor | 'gold';

export const SPLENDOR_GEM_COLORS: SplendorGemColor[] = [
  'diamond',
  'sapphire',
  'emerald',
  'ruby',
  'onyx',
];

export const SPLENDOR_TOKEN_COLORS: SplendorTokenColor[] = [
  'diamond',
  'sapphire',
  'emerald',
  'ruby',
  'onyx',
  'gold',
];

export interface SplendorGemMeta {
  color: SplendorTokenColor;
  label: string;
  shortLabel: string;
  plural: string;
  fillHex: string;
  borderHex: string;
  textHex: string;
  cardBgHex: string;
  cardHeaderHex: string;
}

export const SPLENDOR_GEM_META: Record<SplendorTokenColor, SplendorGemMeta> = {
  diamond: {
    color: 'diamond',
    label: 'Diament',
    shortLabel: 'Dia',
    plural: 'Diamenty',
    fillHex: '#f1f5f9',
    borderHex: '#cbd5e1',
    textHex: '#0f172a',
    cardBgHex: '#272c35',
    cardHeaderHex: '#e2e8f0',
  },
  sapphire: {
    color: 'sapphire',
    label: 'Szafir',
    shortLabel: 'Sza',
    plural: 'Szafiry',
    fillHex: '#2563eb',
    borderHex: '#93c5fd',
    textHex: '#eff6ff',
    cardBgHex: '#152544',
    cardHeaderHex: '#3b82f6',
  },
  emerald: {
    color: 'emerald',
    label: 'Szmaragd',
    shortLabel: 'Szm',
    plural: 'Szmaragdy',
    fillHex: '#059669',
    borderHex: '#6ee7b7',
    textHex: '#ecfdf5',
    cardBgHex: '#112d25',
    cardHeaderHex: '#10b981',
  },
  ruby: {
    color: 'ruby',
    label: 'Rubin',
    shortLabel: 'Rub',
    plural: 'Rubiny',
    fillHex: '#dc2626',
    borderHex: '#fca5a5',
    textHex: '#fef2f2',
    cardBgHex: '#381519',
    cardHeaderHex: '#ef4444',
  },
  onyx: {
    color: 'onyx',
    label: 'Onyks',
    shortLabel: 'Ony',
    plural: 'Onyksy',
    fillHex: '#334155',
    borderHex: '#94a3b8',
    textHex: '#f8fafc',
    cardBgHex: '#1a1d24',
    cardHeaderHex: '#475569',
  },
  gold: {
    color: 'gold',
    label: 'Złoto (joker)',
    shortLabel: 'Zło',
    plural: 'Złoto',
    fillHex: '#eab308',
    borderHex: '#fef08a',
    textHex: '#1c1403',
    cardBgHex: '#34280c',
    cardHeaderHex: '#facc15',
  },
};

export const SPLENDOR_PLAYER_COLORS = [
  '#d4a138',
  '#38bdf8',
  '#4ade80',
  '#f87171',
] as const;

export type SplendorCost = Partial<Record<SplendorGemColor, number>>;
export type SplendorTokenBag = Record<SplendorTokenColor, number>;
export type SplendorBonusBag = Record<SplendorGemColor, number>;

export interface SplendorCard {
  id: string;
  level: 1 | 2 | 3;
  bonus: SplendorGemColor;
  points: number;
  cost: SplendorCost;
  title: string;
}

export interface SplendorNoble {
  id: string;
  name: string;
  title: string;
  points: number;
  req: SplendorCost;
}

export function createEmptyTokens(): SplendorTokenBag {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
}

export function createEmptyBonuses(): SplendorBonusBag {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0 };
}

export function totalTokens(bag: SplendorTokenBag): number {
  return (
    bag.diamond + bag.sapphire + bag.emerald + bag.ruby + bag.onyx + bag.gold
  );
}

export function getInitialBankTokens(playerCount: number): SplendorTokenBag {
  const regular = playerCount <= 2 ? 4 : playerCount === 3 ? 5 : 7;
  return {
    diamond: regular,
    sapphire: regular,
    emerald: regular,
    ruby: regular,
    onyx: regular,
    gold: 5,
  };
}

export function computeCardPayment(
  card: SplendorCard,
  tokens: SplendorTokenBag,
  bonuses: SplendorBonusBag,
): { canAfford: boolean; pay: SplendorTokenBag; missing: number } {
  const pay = createEmptyTokens();
  let goldNeeded = 0;

  for (const gem of SPLENDOR_GEM_COLORS) {
    const rawCost = card.cost[gem] ?? 0;
    const discount = bonuses[gem] ?? 0;
    const afterDiscount = Math.max(0, rawCost - discount);
    const have = tokens[gem] ?? 0;
    const useRegular = Math.min(afterDiscount, have);
    pay[gem] = useRegular;
    goldNeeded += afterDiscount - useRegular;
  }

  pay.gold = goldNeeded;
  const canAfford = goldNeeded <= (tokens.gold ?? 0);
  return {
    canAfford,
    pay,
    missing: Math.max(0, goldNeeded - (tokens.gold ?? 0)),
  };
}

export function meetsNobleReq(bonuses: SplendorBonusBag, noble: SplendorNoble): boolean {
  for (const gem of SPLENDOR_GEM_COLORS) {
    const req = noble.req[gem] ?? 0;
    if ((bonuses[gem] ?? 0) < req) return false;
  }
  return true;
}

const LEVEL_TITLES: Record<1 | 2 | 3, Record<SplendorGemColor, string[]>> = {
  1: {
    diamond: ['Kopalnia kwarcu', 'Warsztat szlifierza', 'Skład kryształów', 'Szlifiernia miejska', 'Górnik diamentów', 'Stragan kupiecki', 'Kantor jubilerski', 'Skarbiec biały'],
    sapphire: ['Źródełko szafirów', 'Przystań handlowa', 'Wóz rzeczny', 'Kantor błękitny', 'Kopalnia kamieni', 'Warsztat mistrza', 'Giełda portowa', 'Barka kupiecka'],
    emerald: ['Las szmaragdowy', 'Szkółka jubilerska', 'Kram zielony', 'Kamieniołom', 'Gildia szmaragdów', 'Targ rzemiosła', 'Karawana wschodnia', 'Pawilon kupca'],
    ruby: ['Szczelina rubinowa', 'Kuźnia ognia', 'Kopalnia czerwona', 'Skład szlifierzy', 'Handel karawanowy', 'Warsztat cechowy', 'Kantor rubinowy', 'Wóz górniczy'],
    onyx: ['Sztolnia onyksu', 'Kopalnia północna', 'Skład ciemny', 'Warsztat rylca', 'Huta kamienia', 'Targ czarnego kamienia', 'Kantor nocny', 'Piwnica jubilerska'],
  },
  2: {
    diamond: ['Manufaktura diamentów', 'Karawana królewska', 'Statek biały', 'Kantor dworski', 'Gildia szlifierzy', 'Pałac kupiecki'],
    sapphire: ['Flotylla błękitna', 'Giełda wenecka', 'Faktoria morska', 'Dom handlowy', 'Skarbiec szafirowy', 'Galera admirała'],
    emerald: ['Bank szmaragdowy', 'Ogrody mistrzów', 'Faktoria zielona', 'Gildia rzemieślników', 'Katedra kupiecka', 'Dom klejnotów'],
    ruby: ['Gildia rubinowa', 'Królewska mennica', 'Faktoria ognista', 'Bank medycejski', 'Pałac czerwony', 'Skarbiec dworski'],
    onyx: ['Twierdza onyksu', 'Bank czarny', 'Kompania północna', 'Kantor magnacki', 'Faktoria marmurowa', 'Dom arystokraty'],
  },
  3: {
    diamond: ['Korona diamentowa', 'Katedra światła', 'Biały pałac', 'Skarbiec imperium'],
    sapphire: ['Wielki admiralicja', 'Katedra morska', 'Błękitna korona', 'Skarbiec królów'],
    emerald: ['Szmaragdowy tron', 'Bazylika kupców', 'Pałac zielony', 'Skarbiec renesansu'],
    ruby: ['Rubinowe berło', 'Katedra cesarska', 'Zamek ogniowy', 'Wielki skarbiec'],
    onyx: ['Czarna cytadela', 'Palazzo di Onice', 'Tron północy', 'Skarbiec mistrzów'],
  },
};

function rotateGem(baseIndex: number, offset: number): SplendorGemColor {
  return SPLENDOR_GEM_COLORS[(baseIndex + offset) % 5];
}

function makeCost(entries: [SplendorGemColor, number][]): SplendorCost {
  const c: SplendorCost = {};
  for (const [g, amt] of entries) {
    if (amt > 0) c[g] = amt;
  }
  return c;
}

/**
 * Generates the exact symmetric 90-card Splendor base deck:
 * - Level 1: 40 cards (8 per gem color; 35x 0pt, 5x 1pt)
 * - Level 2: 30 cards (6 per gem color; 10x 1pt, 15x 2pt, 5x 3pt)
 * - Level 3: 20 cards (4 per gem color; 5x 3pt, 10x 4pt, 5x 5pt)
 */
export function buildSplendorDeck(): { level1: SplendorCard[]; level2: SplendorCard[]; level3: SplendorCard[] } {
  const level1: SplendorCard[] = [];
  const level2: SplendorCard[] = [];
  const level3: SplendorCard[] = [];

  for (let i = 0; i < 5; i++) {
    const bonus = SPLENDOR_GEM_COLORS[i];
    const g1 = rotateGem(i, 1);
    const g2 = rotateGem(i, 2);
    const g3 = rotateGem(i, 3);
    const g4 = rotateGem(i, 4);

    // 8 Level 1 cards for this color
    const l1Specs: { points: number; cost: SplendorCost }[] = [
      { points: 0, cost: makeCost([[g1, 1], [g2, 1], [g3, 1], [g4, 1]]) },
      { points: 0, cost: makeCost([[g1, 2], [g2, 1], [g3, 1], [g4, 1]]) },
      { points: 0, cost: makeCost([[g1, 2], [g2, 2], [g3, 1]]) },
      { points: 0, cost: makeCost([[bonus, 1], [g2, 3], [g4, 1]]) },
      { points: 0, cost: makeCost([[g2, 2], [g3, 1]]) },
      { points: 0, cost: makeCost([[g1, 2], [g4, 2]]) },
      { points: 0, cost: makeCost([[g3, 3]]) },
      { points: 1, cost: makeCost([[g2, 4]]) },
    ];
    l1Specs.forEach((spec, idx) => {
      level1.push({
        id: `sp-1-${bonus}-${idx}`,
        level: 1,
        bonus,
        points: spec.points,
        cost: spec.cost,
        title: LEVEL_TITLES[1][bonus][idx],
      });
    });

    // 6 Level 2 cards for this color
    const l2Specs: { points: number; cost: SplendorCost }[] = [
      { points: 1, cost: makeCost([[g1, 3], [g2, 2], [g3, 2]]) },
      { points: 1, cost: makeCost([[bonus, 2], [g1, 3], [g4, 3]]) },
      { points: 2, cost: makeCost([[g1, 4], [g2, 2], [g4, 1]]) },
      { points: 2, cost: makeCost([[g3, 5], [g4, 3]]) },
      { points: 2, cost: makeCost([[g2, 5]]) },
      { points: 3, cost: makeCost([[bonus, 6]]) },
    ];
    l2Specs.forEach((spec, idx) => {
      level2.push({
        id: `sp-2-${bonus}-${idx}`,
        level: 2,
        bonus,
        points: spec.points,
        cost: spec.cost,
        title: LEVEL_TITLES[2][bonus][idx],
      });
    });

    // 4 Level 3 cards for this color
    const l3Specs: { points: number; cost: SplendorCost }[] = [
      { points: 3, cost: makeCost([[g1, 3], [g2, 3], [g3, 5], [g4, 3]]) },
      { points: 4, cost: makeCost([[g4, 7]]) },
      { points: 4, cost: makeCost([[bonus, 3], [g3, 3], [g4, 6]]) },
      { points: 5, cost: makeCost([[bonus, 3], [g4, 7]]) },
    ];
    l3Specs.forEach((spec, idx) => {
      level3.push({
        id: `sp-3-${bonus}-${idx}`,
        level: 3,
        bonus,
        points: spec.points,
        cost: spec.cost,
        title: LEVEL_TITLES[3][bonus][idx],
      });
    });
  }

  return { level1, level2, level3 };
}

export const SPLENDOR_ALL_NOBLES: SplendorNoble[] = [
  { id: 'noble-1', name: 'Katarzyna Medycejska', title: 'Królowa Francji', points: 3, req: { diamond: 4, sapphire: 4 } },
  { id: 'noble-2', name: 'Henryk VIII', title: 'Władca Anglii', points: 3, req: { sapphire: 4, emerald: 4 } },
  { id: 'noble-3', name: 'Izabela Kastylijska', title: 'Królowa Hiszpanii', points: 3, req: { emerald: 4, ruby: 4 } },
  { id: 'noble-4', name: 'Karol V Habsburg', title: 'Cesarz Rzymski', points: 3, req: { ruby: 4, onyx: 4 } },
  { id: 'noble-5', name: 'Franciszek I', title: 'Król Francji', points: 3, req: { onyx: 4, diamond: 4 } },
  { id: 'noble-6', name: 'Anna Bretońska', title: 'Księżna Bretanii', points: 3, req: { diamond: 3, sapphire: 3, emerald: 3 } },
  { id: 'noble-7', name: 'Niccolò Machiavelli', title: 'Mąż stanu', points: 3, req: { sapphire: 3, emerald: 3, ruby: 3 } },
  { id: 'noble-8', name: 'Sulejman Wspaniały', title: 'Sułtan Imperium', points: 3, req: { emerald: 3, ruby: 3, onyx: 3 } },
  { id: 'noble-9', name: 'Elżbieta Austriacka', title: 'Królowa Polski', points: 3, req: { ruby: 3, onyx: 3, diamond: 3 } },
  { id: 'noble-10', name: 'Maria Stuart', title: 'Królowa Szkotów', points: 3, req: { onyx: 3, diamond: 3, sapphire: 3 } },
];

export interface SplendorSettings {
  maxPlayers: number; // 2..4
  targetPoints: number; // default 15 (12, 15, 18)
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_SPLENDOR_SETTINGS: SplendorSettings = {
  maxPlayers: 4,
  targetPoints: 15,
  turnTimeSeconds: 90,
  isPublic: true,
};

export type SplendorPhase = 'action' | 'discard_tokens' | 'choose_noble' | 'finished';

export interface SplendorPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  tokens: SplendorTokenBag;
  bonuses: SplendorBonusBag;
  purchasedCards: SplendorCard[];
  reservedCards: SplendorCard[]; // For opponents, blind-reserved cards keep hidden details masked? Wait: we mask deck-reserved card details on server!
  reservedCount: number;
  nobles: SplendorNoble[];
  points: number;
}

export interface SplendorSpectator {
  id: string;
  name: string;
  connected: boolean;
}

export interface SplendorLogEntry {
  id: string;
  type: 'info' | 'tokens' | 'buy' | 'reserve' | 'noble' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface SplendorSeriesScore {
  playerId: string;
  name: string;
  color: string;
  wins: number;
  games: number;
  bestPoints: number;
}

export interface SplendorRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: SplendorSettings;
  players: SplendorPlayerState[];
  spectators: SplendorSpectator[];
  bank: SplendorTokenBag;
  board: {
    1: SplendorCard[];
    2: SplendorCard[];
    3: SplendorCard[];
  };
  deckCounts: {
    1: number;
    2: number;
    3: number;
  };
  nobles: SplendorNoble[];
  currentTurnIndex: number;
  phase: SplendorPhase;
  eligibleNobleIds: string[];
  finalRoundTriggeredBy: string | null;
  turnNumber: number;
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  seriesScores: SplendorSeriesScore[];
  gamesPlayedInRoom: number;
  log: SplendorLogEntry[];
  serverTime: number;
}

export interface SplendorRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  targetPoints: number;
  status: 'lobby' | 'playing' | 'finished';
}

export type SplendorReactionId = 'gem' | 'crown' | 'gold' | 'think' | 'gg' | 'fast';

export const SPLENDOR_QUICK_REACTIONS: { id: SplendorReactionId; emoji: string; label: string }[] = [
  { id: 'gem', emoji: '💎', label: 'Świetny ruch!' },
  { id: 'crown', emoji: '👑', label: 'Arystokrata!' },
  { id: 'gold', emoji: '🪙', label: 'Złoto moje!' },
  { id: 'think', emoji: '🤔', label: 'Kombinuję...' },
  { id: 'gg', emoji: '👏', label: 'Brawo!' },
  { id: 'fast', emoji: '⚡', label: 'Szybka runda!' },
];

export interface SplendorReactionBroadcast {
  id: string;
  reactionId: SplendorReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type SplendorClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<SplendorSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'sp:takeThree'; colors: SplendorGemColor[] }
  | { type: 'sp:takeTwo'; color: SplendorGemColor }
  | { type: 'sp:reserveBoard'; level: 1 | 2 | 3; cardId: string }
  | { type: 'sp:reserveDeck'; level: 1 | 2 | 3 }
  | { type: 'sp:buyBoard'; level: 1 | 2 | 3; cardId: string }
  | { type: 'sp:buyReserved'; cardId: string }
  | { type: 'sp:discardTokens'; tokens: Partial<SplendorTokenBag> }
  | { type: 'sp:chooseNoble'; nobleId: string }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: SplendorReactionId };

export type SplendorServerMessage =
  | { type: 'sp:state'; state: SplendorRoomState; youId: string; isSpectator: boolean }
  | { type: 'sp:reaction'; reaction: SplendorReactionBroadcast }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' };
