export type KeyflowerSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export type KeyflowerColor = 'red' | 'blue' | 'yellow' | 'green';
export type KeyflowerResource = 'wood' | 'brick' | 'stone' | 'iron' | 'gold';

export const KEYFLOWER_SEASONS: KeyflowerSeason[] = ['spring', 'summer', 'autumn', 'winter'];
export const KEYFLOWER_COLORS: KeyflowerColor[] = ['red', 'blue', 'yellow', 'green'];
export const KEYFLOWER_RESOURCES: KeyflowerResource[] = ['wood', 'brick', 'stone', 'iron', 'gold'];

export const KEYFLOWER_SEASON_META: Record<
  KeyflowerSeason,
  { label: string; hex: string; bgHex: string; borderHex: string }
> = {
  spring: { label: 'Wiosna', hex: '#86efac', bgHex: '#153320', borderHex: '#22c55e' },
  summer: { label: 'Lato', hex: '#fde047', bgHex: '#3b3010', borderHex: '#eab308' },
  autumn: { label: 'Jesień', hex: '#fdba74', bgHex: '#3e2311', borderHex: '#f97316' },
  winter: { label: 'Zima', hex: '#93c5fd', bgHex: '#142a46', borderHex: '#3b82f6' },
};

export const KEYFLOWER_COLOR_META: Record<
  KeyflowerColor,
  { label: string; hex: string; textHex: string; borderHex: string }
> = {
  red: { label: 'Czerwony', hex: '#ef4444', textHex: '#ffffff', borderHex: '#fca5a5' },
  blue: { label: 'Niebieski', hex: '#3b82f6', textHex: '#ffffff', borderHex: '#93c5fd' },
  yellow: { label: 'Żółty', hex: '#eab308', textHex: '#1c1406', borderHex: '#fef08a' },
  green: { label: 'Zielony', hex: '#10b981', textHex: '#052e16', borderHex: '#6ee7b7' },
};

export const KEYFLOWER_RESOURCE_META: Record<
  KeyflowerResource,
  { label: string; hex: string; bgHex: string }
> = {
  wood: { label: 'Drewno', hex: '#d99862', bgHex: '#3d2514' },
  brick: { label: 'Cegła', hex: '#f87171', bgHex: '#421918' },
  stone: { label: 'Kamień', hex: '#cbd5e1', bgHex: '#27313d' },
  iron: { label: 'Żelazo', hex: '#94a3b8', bgHex: '#1e2530' },
  gold: { label: 'Złoto', hex: '#facc15', bgHex: '#3d300c' },
};

export type KeyflowerTileCategory = 'home' | 'resource' | 'keyple' | 'gold' | 'scoring';

export type KeyflowerScoringRule =
  | 'per_wood'
  | 'per_brick'
  | 'per_stone'
  | 'per_iron'
  | 'per_gold'
  | 'per_green_keyple'
  | 'per_upgraded_tile'
  | 'per_village_tile';

export interface KeyflowerTileEffect {
  resources?: Partial<Record<KeyflowerResource, number>>;
  keyples?: number; // Random from supply (or green if greenKeyples true)
  greenKeyples?: boolean;
  bonusGold?: number;
}

export interface KeyflowerTileDef {
  defId: string;
  name: string;
  season: KeyflowerSeason | 'home';
  category: KeyflowerTileCategory;
  effectText: string;
  upgradedEffectText: string;
  baseEffect: KeyflowerTileEffect;
  upgradedEffect: KeyflowerTileEffect;
  upgradeCost: Partial<Record<KeyflowerResource, number>>;
  baseVp: number;
  upgradedVp: number;
  scoringRule?: KeyflowerScoringRule;
  scoringFactor?: number;
}

export const KEYFLOWER_TILE_DEFS: KeyflowerTileDef[] = [
  // Spring Tiles (8)
  {
    defId: 'spr-lumber',
    name: 'Tartak',
    season: 'spring',
    category: 'resource',
    effectText: '+2 Drewno',
    upgradedEffectText: '+3 Drewno',
    baseEffect: { resources: { wood: 2 } },
    upgradedEffect: { resources: { wood: 3 } },
    upgradeCost: { wood: 2 },
    baseVp: 1,
    upgradedVp: 4,
  },
  {
    defId: 'spr-clay',
    name: 'Gliniak',
    season: 'spring',
    category: 'resource',
    effectText: '+2 Cegła',
    upgradedEffectText: '+3 Cegła',
    baseEffect: { resources: { brick: 2 } },
    upgradedEffect: { resources: { brick: 3 } },
    upgradeCost: { brick: 2 },
    baseVp: 1,
    upgradedVp: 4,
  },
  {
    defId: 'spr-quarry',
    name: 'Kamieniołom',
    season: 'spring',
    category: 'resource',
    effectText: '+2 Kamień',
    upgradedEffectText: '+3 Kamień',
    baseEffect: { resources: { stone: 2 } },
    upgradedEffect: { resources: { stone: 3 } },
    upgradeCost: { stone: 2 },
    baseVp: 1,
    upgradedVp: 4,
  },
  {
    defId: 'spr-mine',
    name: 'Ruda',
    season: 'spring',
    category: 'resource',
    effectText: '+2 Żelazo',
    upgradedEffectText: '+3 Żelazo',
    baseEffect: { resources: { iron: 2 } },
    upgradedEffect: { resources: { iron: 3 } },
    upgradeCost: { iron: 2 },
    baseVp: 2,
    upgradedVp: 5,
  },
  {
    defId: 'spr-tavern',
    name: 'Karczma',
    season: 'spring',
    category: 'keyple',
    effectText: '+2 ludziki',
    upgradedEffectText: '+3 ludziki',
    baseEffect: { keyples: 2 },
    upgradedEffect: { keyples: 3 },
    upgradeCost: { wood: 1, brick: 1 },
    baseVp: 2,
    upgradedVp: 5,
  },
  {
    defId: 'spr-forest-hut',
    name: 'Chata Drwala',
    season: 'spring',
    category: 'resource',
    effectText: '+1 Drewno, +1 Cegła',
    upgradedEffectText: '+2 Drewno, +2 Cegła',
    baseEffect: { resources: { wood: 1, brick: 1 } },
    upgradedEffect: { resources: { wood: 2, brick: 2 } },
    upgradeCost: { wood: 1, stone: 1 },
    baseVp: 2,
    upgradedVp: 5,
  },
  {
    defId: 'spr-fair',
    name: 'Jarmark',
    season: 'spring',
    category: 'keyple',
    effectText: '+1 zielony ludzik',
    upgradedEffectText: '+2 zielone ludziki',
    baseEffect: { keyples: 1, greenKeyples: true },
    upgradedEffect: { keyples: 2, greenKeyples: true },
    upgradeCost: { brick: 1, iron: 1 },
    baseVp: 2,
    upgradedVp: 6,
  },
  {
    defId: 'spr-stream',
    name: 'Płuczka Złota',
    season: 'spring',
    category: 'gold',
    effectText: '+1 Złoto',
    upgradedEffectText: '+2 Złoto',
    baseEffect: { resources: { gold: 1 } },
    upgradedEffect: { resources: { gold: 2 } },
    upgradeCost: { wood: 1, stone: 1 },
    baseVp: 2,
    upgradedVp: 6,
  },

  // Summer Tiles (8)
  {
    defId: 'sum-timber',
    name: 'Skład Drewna',
    season: 'summer',
    category: 'resource',
    effectText: '+3 Drewno',
    upgradedEffectText: '+4 Drewno',
    baseEffect: { resources: { wood: 3 } },
    upgradedEffect: { resources: { wood: 4 } },
    upgradeCost: { wood: 2, iron: 1 },
    baseVp: 2,
    upgradedVp: 6,
  },
  {
    defId: 'sum-kiln',
    name: 'Cegielnia',
    season: 'summer',
    category: 'resource',
    effectText: '+3 Cegła',
    upgradedEffectText: '+4 Cegła',
    baseEffect: { resources: { brick: 3 } },
    upgradedEffect: { resources: { brick: 4 } },
    upgradeCost: { brick: 2, wood: 1 },
    baseVp: 2,
    upgradedVp: 6,
  },
  {
    defId: 'sum-mason',
    name: 'Murarz',
    season: 'summer',
    category: 'resource',
    effectText: '+3 Kamień',
    upgradedEffectText: '+4 Kamień',
    baseEffect: { resources: { stone: 3 } },
    upgradedEffect: { resources: { stone: 4 } },
    upgradeCost: { stone: 2, brick: 1 },
    baseVp: 2,
    upgradedVp: 6,
  },
  {
    defId: 'sum-smelter',
    name: 'Huta',
    season: 'summer',
    category: 'resource',
    effectText: '+3 Żelazo',
    upgradedEffectText: '+4 Żelazo',
    baseEffect: { resources: { iron: 3 } },
    upgradedEffect: { resources: { iron: 4 } },
    upgradeCost: { iron: 2, stone: 1 },
    baseVp: 3,
    upgradedVp: 7,
  },
  {
    defId: 'sum-guildhall',
    name: 'Gildia',
    season: 'summer',
    category: 'keyple',
    effectText: '+3 ludziki',
    upgradedEffectText: '+4 ludziki',
    baseEffect: { keyples: 3 },
    upgradedEffect: { keyples: 4 },
    upgradeCost: { brick: 2, iron: 1 },
    baseVp: 3,
    upgradedVp: 7,
  },
  {
    defId: 'sum-market',
    name: 'Rynek Letni',
    season: 'summer',
    category: 'resource',
    effectText: '+1 Kamień, +1 Żelazo',
    upgradedEffectText: '+2 Kamień, +2 Żelazo',
    baseEffect: { resources: { stone: 1, iron: 1 } },
    upgradedEffect: { resources: { stone: 2, iron: 2 } },
    upgradeCost: { wood: 1, brick: 1, stone: 1 },
    baseVp: 3,
    upgradedVp: 7,
  },
  {
    defId: 'sum-mint',
    name: 'Mennica',
    season: 'summer',
    category: 'gold',
    effectText: '+1 Złoto, +1 Żelazo',
    upgradedEffectText: '+2 Złoto, +1 Żelazo',
    baseEffect: { resources: { gold: 1, iron: 1 } },
    upgradedEffect: { resources: { gold: 2, iron: 1 } },
    upgradeCost: { stone: 2, iron: 1 },
    baseVp: 3,
    upgradedVp: 8,
  },
  {
    defId: 'sum-greenhouse',
    name: 'Ogród Zielony',
    season: 'summer',
    category: 'keyple',
    effectText: '+2 zielone ludziki',
    upgradedEffectText: '+3 zielone ludziki',
    baseEffect: { keyples: 2, greenKeyples: true },
    upgradedEffect: { keyples: 3, greenKeyples: true },
    upgradeCost: { wood: 2, stone: 1 },
    baseVp: 2,
    upgradedVp: 7,
  },

  // Autumn Tiles (8)
  {
    defId: 'aut-warehouse',
    name: 'Spichlerz',
    season: 'autumn',
    category: 'resource',
    effectText: '+2 Drewno, +2 Kamień',
    upgradedEffectText: '+3 Drewno, +3 Kamień',
    baseEffect: { resources: { wood: 2, stone: 2 } },
    upgradedEffect: { resources: { wood: 3, stone: 3 } },
    upgradeCost: { wood: 2, stone: 2 },
    baseVp: 4,
    upgradedVp: 8,
  },
  {
    defId: 'aut-foundry',
    name: 'Kuźnia Mistrzowska',
    season: 'autumn',
    category: 'resource',
    effectText: '+2 Cegła, +2 Żelazo',
    upgradedEffectText: '+3 Cegła, +3 Żelazo',
    baseEffect: { resources: { brick: 2, iron: 2 } },
    upgradedEffect: { resources: { brick: 3, iron: 3 } },
    upgradeCost: { brick: 2, iron: 2 },
    baseVp: 4,
    upgradedVp: 8,
  },
  {
    defId: 'aut-bank',
    name: 'Skarbiec',
    season: 'autumn',
    category: 'gold',
    effectText: '+2 Złoto',
    upgradedEffectText: '+3 Złoto',
    baseEffect: { resources: { gold: 2 } },
    upgradedEffect: { resources: { gold: 3 } },
    upgradeCost: { stone: 2, iron: 2 },
    baseVp: 4,
    upgradedVp: 9,
  },
  {
    defId: 'aut-harbor',
    name: 'Przystań',
    season: 'autumn',
    category: 'keyple',
    effectText: '+2 ludziki, +1 Złoto',
    upgradedEffectText: '+3 ludziki, +2 Złoto',
    baseEffect: { keyples: 2, resources: { gold: 1 } },
    upgradedEffect: { keyples: 3, resources: { gold: 2 } },
    upgradeCost: { wood: 2, brick: 1, iron: 1 },
    baseVp: 4,
    upgradedVp: 9,
  },
  {
    defId: 'aut-cathedral',
    name: 'Kaplica',
    season: 'autumn',
    category: 'gold',
    effectText: '+1 każdego (D/C/K/Ż)',
    upgradedEffectText: '+2 Złoto, +1 K/Ż',
    baseEffect: { resources: { wood: 1, brick: 1, stone: 1, iron: 1 } },
    upgradedEffect: { resources: { gold: 2, stone: 1, iron: 1 } },
    upgradeCost: { brick: 2, stone: 2 },
    baseVp: 5,
    upgradedVp: 10,
  },
  {
    defId: 'aut-academy',
    name: 'Cech Budowlany',
    season: 'autumn',
    category: 'keyple',
    effectText: '+2 zielone ludziki',
    upgradedEffectText: '+3 zielone ludziki, +1 Złoto',
    baseEffect: { keyples: 2, greenKeyples: true },
    upgradedEffect: { keyples: 3, greenKeyples: true, resources: { gold: 1 } },
    upgradeCost: { wood: 1, stone: 2, iron: 1 },
    baseVp: 4,
    upgradedVp: 9,
  },
  {
    defId: 'aut-watchtower',
    name: 'Baszta',
    season: 'autumn',
    category: 'resource',
    effectText: '+3 Kamień, +1 Złoto',
    upgradedEffectText: '+4 Kamień, +2 Złoto',
    baseEffect: { resources: { stone: 3, gold: 1 } },
    upgradedEffect: { resources: { stone: 4, gold: 2 } },
    upgradeCost: { stone: 3, iron: 1 },
    baseVp: 4,
    upgradedVp: 9,
  },
  {
    defId: 'aut-bridge',
    name: 'Most Kupiecki',
    season: 'autumn',
    category: 'gold',
    effectText: '+2 Drewno, +1 Złoto',
    upgradedEffectText: '+3 Drewno, +2 Złoto',
    baseEffect: { resources: { wood: 2, gold: 1 } },
    upgradedEffect: { resources: { wood: 3, gold: 2 } },
    upgradeCost: { wood: 3, iron: 1 },
    baseVp: 4,
    upgradedVp: 8,
  },

  // Winter Scoring Tiles (8)
  {
    defId: 'win-wood',
    name: 'Dwór Drwali',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za każde Drewno',
    upgradedEffectText: '+3 pkt za każde Drewno',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { wood: 3, iron: 1 },
    baseVp: 2,
    upgradedVp: 5,
    scoringRule: 'per_wood',
    scoringFactor: 2,
  },
  {
    defId: 'win-brick',
    name: 'Zamek Ceglany',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za każdą Cegłę',
    upgradedEffectText: '+3 pkt za każdą Cegłę',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { brick: 3, stone: 1 },
    baseVp: 2,
    upgradedVp: 5,
    scoringRule: 'per_brick',
    scoringFactor: 2,
  },
  {
    defId: 'win-stone',
    name: 'Twierdza Kamienna',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za każdy Kamień',
    upgradedEffectText: '+3 pkt za każdy Kamień',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { stone: 3, iron: 1 },
    baseVp: 2,
    upgradedVp: 5,
    scoringRule: 'per_stone',
    scoringFactor: 2,
  },
  {
    defId: 'win-iron',
    name: 'Cytadela Żelazna',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za każde Żelazo',
    upgradedEffectText: '+3 pkt za każde Żelazo',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { iron: 3, wood: 1 },
    baseVp: 2,
    upgradedVp: 5,
    scoringRule: 'per_iron',
    scoringFactor: 2,
  },
  {
    defId: 'win-gold',
    name: 'Bank Królewski',
    season: 'winter',
    category: 'scoring',
    effectText: '+3 pkt za każde Złoto',
    upgradedEffectText: '+4 pkt za każde Złoto',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { gold: 1, stone: 2 },
    baseVp: 3,
    upgradedVp: 6,
    scoringRule: 'per_gold',
    scoringFactor: 3,
  },
  {
    defId: 'win-green',
    name: 'Szkoła Mistrzów',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za zielonego ludzika',
    upgradedEffectText: '+3 pkt za zielonego ludzika',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { wood: 2, brick: 2 },
    baseVp: 2,
    upgradedVp: 6,
    scoringRule: 'per_green_keyple',
    scoringFactor: 2,
  },
  {
    defId: 'win-upgrade',
    name: 'Ratusz Miejski',
    season: 'winter',
    category: 'scoring',
    effectText: '+3 pkt za ulepszony kafel',
    upgradedEffectText: '+4 pkt za ulepszony kafel',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { stone: 2, iron: 2 },
    baseVp: 3,
    upgradedVp: 6,
    scoringRule: 'per_upgraded_tile',
    scoringFactor: 3,
  },
  {
    defId: 'win-village',
    name: 'Katedra Zimowa',
    season: 'winter',
    category: 'scoring',
    effectText: '+2 pkt za każdy kafel wioski',
    upgradedEffectText: '+3 pkt za każdy kafel wioski',
    baseEffect: {},
    upgradedEffect: {},
    upgradeCost: { wood: 1, brick: 1, stone: 1, iron: 1 },
    baseVp: 2,
    upgradedVp: 6,
    scoringRule: 'per_village_tile',
    scoringFactor: 2,
  },
];

export const HOME_TILE_DEF: KeyflowerTileDef = {
  defId: 'home-base',
  name: 'Ratusz Rodowy',
  season: 'home',
  category: 'home',
  effectText: '+1 Drewno lub +1 Cegła',
  upgradedEffectText: '+1 Drewno, +1 Cegła, +1 Kamień',
  baseEffect: { resources: { wood: 1, brick: 1 } },
  upgradedEffect: { resources: { wood: 1, brick: 1, stone: 1 } },
  upgradeCost: { wood: 2, brick: 2 },
  baseVp: 2,
  upgradedVp: 6,
};

export function getKeyflowerTileDef(defId: string): KeyflowerTileDef {
  if (defId === HOME_TILE_DEF.defId) return HOME_TILE_DEF;
  return KEYFLOWER_TILE_DEFS.find((d) => d.defId === defId) ?? HOME_TILE_DEF;
}

export interface KeyflowerSettings {
  maxPlayers: number; // 2..6
  turnTimeSeconds: number; // 0, 60, 90, 120
  isPublic: boolean;
}

export const DEFAULT_KEYFLOWER_SETTINGS: KeyflowerSettings = {
  maxPlayers: 4,
  turnTimeSeconds: 90,
  isPublic: true,
};

export const KEYFLOWER_PLAYER_COLORS = [
  '#f59e0b',
  '#38bdf8',
  '#f87171',
  '#4ade80',
  '#c084fc',
  '#fb923c',
];

export interface KeyflowerPlacedTile {
  id: string;
  defId: string;
  q: number;
  r: number;
  upgraded: boolean;
  lockedColor: KeyflowerColor | null;
  lastActivationCount: number;
  totalWorkers: number;
  workersByColor: Record<KeyflowerColor, number>;
}

export interface KeyflowerMarketTile {
  id: string;
  defId: string;
  bidColor: KeyflowerColor | null;
  highestBidCount: number;
  highestBidderId: string | null;
  actColor: KeyflowerColor | null;
  lastActivationCount: number;
  totalWorkers: number;
  workersByColor: Record<KeyflowerColor, number>;
}

export interface KeyflowerBoat {
  id: string;
  label: string;
  keyples: Record<KeyflowerColor, number>;
}

export interface KeyflowerScoreBreakdown {
  tileVp: number;
  goldVp: number;
  winterVp: number;
  total: number;
}

export interface KeyflowerPlayerState {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  keyples: Record<KeyflowerColor, number>; // Masked for opponents
  totalKeyples: number;
  resources: Record<KeyflowerResource, number>;
  village: KeyflowerPlacedTile[];
  passed: boolean;
  score: number;
  scoreBreakdown?: KeyflowerScoreBreakdown;
}

export interface KeyflowerLogEntry {
  id: string;
  type: 'info' | 'bid' | 'activate' | 'upgrade' | 'season' | 'win' | 'chat';
  playerName?: string;
  playerColor?: string;
  message: string;
  timestamp: number;
}

export interface KeyflowerRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: KeyflowerSettings;
  players: KeyflowerPlayerState[];
  spectators: { id: string; name: string; connected: boolean }[];
  season: KeyflowerSeason;
  seasonIndex: number; // 0..3
  currentPlayerIndex: number;
  marketTiles: KeyflowerMarketTile[];
  boats: KeyflowerBoat[];
  turnDeadline: number | null;
  paused: boolean;
  pausedAt: number | null;
  winnerId: string | null;
  winReason: string | null;
  log: KeyflowerLogEntry[];
  serverTime: number;
}

export interface KeyflowerRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  spectatorCount: number;
  maxPlayers: number;
  status: 'lobby' | 'playing' | 'finished';
}

export type KeyflowerReactionId = 'bid' | 'green' | 'gold' | 'think' | 'upgrade' | 'gg';

export const KEYFLOWER_QUICK_REACTIONS: { id: KeyflowerReactionId; emoji: string; label: string }[] = [
  { id: 'bid', emoji: '🔨', label: 'Podbijam!' },
  { id: 'green', emoji: '🟢', label: 'Zieloni ludkowie!' },
  { id: 'gold', emoji: '🪙', label: 'Cenne złoto!' },
  { id: 'upgrade', emoji: '🏡', label: 'Wioska rozbudowana!' },
  { id: 'think', emoji: '🤔', label: 'Który kolor wybrać?' },
  { id: 'gg', emoji: '👏', label: 'Świetny ruch!' },
];

export interface KeyflowerReactionBroadcast {
  id: string;
  reactionId: KeyflowerReactionId;
  emoji: string;
  label: string;
  senderName: string;
  senderColor: string;
  timestamp: number;
}

export type KeyflowerClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<KeyflowerSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'game:togglePause' }
  | { type: 'kf:bid'; tileId: string; color: KeyflowerColor; count: number }
  | { type: 'kf:activateMarket'; tileId: string; color: KeyflowerColor; count: number }
  | { type: 'kf:activateVillage'; ownerId: string; tileId: string; color: KeyflowerColor; count: number }
  | { type: 'kf:upgradeTile'; tileId: string }
  | { type: 'kf:pass' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: KeyflowerReactionId };

export type KeyflowerServerMessage =
  | { type: 'kf:state'; state: KeyflowerRoomState; youId: string; isSpectator: boolean }
  | { type: 'kf:reaction'; reaction: KeyflowerReactionBroadcast }
  | { type: 'room:error'; message: string }
  | { type: 'room:kicked' }
  | { type: 'game:toast'; message: string; tone: 'info' | 'good' | 'warn' | 'bad' };
