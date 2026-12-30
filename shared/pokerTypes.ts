export type PokerSuit = 's' | 'h' | 'd' | 'c';
export type PokerRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface PokerCard {
  rank: PokerRank;
  suit: PokerSuit;
}

export type PokerTableTheme = 'emerald' | 'crimson' | 'navy';

export type PokerPhase = 'waiting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PokerActionType =
  | 'sb'
  | 'bb'
  | 'fold'
  | 'check'
  | 'call'
  | 'raise'
  | 'all_in'
  | 'win'
  | 'muck';

export interface PokerSettings {
  maxPlayers: number;
  startingStack: number;
  smallBlind: number;
  turnTimerSeconds: number;
  tableTheme: PokerTableTheme;
  isPublic: boolean;
}

export const DEFAULT_POKER_SETTINGS: PokerSettings = {
  maxPlayers: 6,
  startingStack: 2000,
  smallBlind: 25,
  turnTimerSeconds: 30,
  tableTheme: 'emerald',
  isPublic: true,
};

export interface PokerHandEval {
  category: number; // 0 High Card .. 9 Royal Flush
  tiebreak: number[]; // Descending comparison vector
  label: string; // e.g. "Para Asów", "Strit do Króla"
  shortName: string; // e.g. "Para", "Strit"
  bestFive: PokerCard[];
}

export interface PokerPlayerState {
  id: string;
  name: string;
  avatarEmoji: string;
  color: string;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
  seatIndex: number;
  chips: number;
  bet: number; // bet in current street
  totalContributed: number; // total bet in current hand
  folded: boolean;
  allIn: boolean;
  busted: boolean;
  sittingOut: boolean;
  actedThisRound: boolean;
  lastAction: PokerActionType | null;
  lastActionAmount: number;
  holeCards: PokerCard[] | null; // null if hidden from this viewer
  cardCount: number; // 0 or 2 so UI knows whether to draw card backs
  revealedHand: PokerHandEval | null; // populated at showdown for non-folded players
  wonAmount: number; // amount won in latest showdown
  isWinner: boolean;
}

export interface PokerSidePot {
  amount: number;
  eligibleIds: string[];
}

export interface PokerLastActionEvent {
  id: number;
  playerId: string;
  playerName: string;
  type: PokerActionType;
  amount: number;
  street: PokerPhase;
}

export interface PokerLogEntry {
  id: number;
  tone: 'info' | 'good' | 'warn' | 'bad' | 'chat';
  text: string;
}

export interface PokerChatEntry {
  id: number;
  playerName: string;
  color: string;
  text: string;
}

export interface PokerRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: PokerSettings;
  handNumber: number;
  phase: PokerPhase;
  dealerIndex: number; // index in players array
  sbPlayerId: string | null;
  bbPlayerId: string | null;
  currentPlayerId: string | null;
  communityCards: PokerCard[];
  pot: number;
  sidePots: PokerSidePot[];
  currentBet: number;
  minRaise: number;
  players: PokerPlayerState[];
  dealerName: string;
  dealerMessage: string;
  dealerMood: 'calm' | 'deal' | 'hype' | 'win';
  lastAction: PokerLastActionEvent | null;
  winnerIds: string[];
  showdownUntil: number | null; // timestamp ms when next hand auto-deals
  turnDeadline: number | null; // timestamp ms
  log: PokerLogEntry[];
  chat: PokerChatEntry[];
}

export interface PokerRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  smallBlind: number;
  startingStack: number;
  tableTheme: PokerTableTheme;
  status: 'lobby' | 'playing' | 'finished';
}

export type PokerClientMessage =
  | { type: 'room:join'; roomCode: string; playerName: string; sessionId?: string }
  | { type: 'room:updateSettings'; settings: Partial<PokerSettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'poker:fold' }
  | { type: 'poker:check' }
  | { type: 'poker:call' }
  | { type: 'poker:raise'; amount: number } // total bet in current street
  | { type: 'poker:allIn' }
  | { type: 'poker:nextHand' }
  | { type: 'poker:rebuy' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: string }
  | { type: 'room:leave' };

export type PokerServerMessage =
  | { type: 'poker:state'; state: PokerRoomState; youId: string; isSpectator: boolean }
  | {
      type: 'chat:reaction';
      id: string;
      playerId: string;
      playerName: string;
      emoji: string;
      label: string;
    }
  | { type: 'error'; message: string };

export const POKER_QUICK_REACTIONS = [
  { id: 'fire', emoji: '🔥', label: 'Gorąco!' },
  { id: 'clap', emoji: '👏', label: 'Brawo!' },
  { id: 'shock', emoji: '😱', label: 'Co za karta!' },
  { id: 'cool', emoji: '😎', label: 'Na luzie' },
  { id: 'laugh', emoji: '😂', label: 'Hehe' },
  { id: 'lucky', emoji: '🍀', label: 'Szczęście!' },
  { id: 'allin', emoji: '💎', label: 'Grubo!' },
  { id: 'coffee', emoji: '☕', label: 'Spokojnie' },
];

export const POKER_AVATARS = [
  { emoji: '🕶️', color: '#3b82f6' },
  { emoji: '👑', color: '#eab308' },
  { emoji: '🦁', color: '#f97316' },
  { emoji: '🐺', color: '#64748b' },
  { emoji: '🦊', color: '#ef4444' },
  { emoji: '🦅', color: '#10b981' },
  { emoji: '🎩', color: '#a855f7' },
  { emoji: '💎', color: '#06b6d4' },
];

export const POKER_RANK_LABEL: Record<PokerRank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const RANK_NAME_PL: Record<PokerRank, string> = {
  2: 'Dwójek',
  3: 'Trójek',
  4: 'Czwórek',
  5: 'Piątek',
  6: 'Szóstek',
  7: 'Siódemek',
  8: 'Ósemek',
  9: 'Dziewiątek',
  10: 'Dziesiątek',
  11: 'Waletów',
  12: 'Dam',
  13: 'Króli',
  14: 'Asów',
};

const RANK_NAME_GEN_SG: Record<PokerRank, string> = {
  2: 'Dwójki',
  3: 'Trójki',
  4: 'Czwórki',
  5: 'Piątki',
  6: 'Szóstki',
  7: 'Siódemki',
  8: 'Ósemki',
  9: 'Dziewiątki',
  10: 'Dziesiątki',
  11: 'Waleta',
  12: 'Damy',
  13: 'Króla',
  14: 'Asa',
};

export const POKER_SUIT_SYMBOL: Record<PokerSuit, string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
};

export const POKER_SUIT_NAME: Record<PokerSuit, string> = {
  s: 'Pik',
  h: 'Kier',
  d: 'Karo',
  c: 'Trefl',
};

export const POKER_THEME_META: Record<
  PokerTableTheme,
  { name: string; rail: string; feltTint: string; accent: string; badge: string }
> = {
  emerald: {
    name: 'Szmaragd VIP',
    rail: 'linear-gradient(145deg, #5c3a22 0%, #3a2212 50%, #241309 100%)',
    feltTint: 'rgba(6, 78, 52, 0.35)',
    accent: '#eab308',
    badge: 'Emerald',
  },
  crimson: {
    name: 'Królewski Rubin',
    rail: 'linear-gradient(145deg, #4b2323 0%, #2e1212 50%, #1c0909 100%)',
    feltTint: 'rgba(127, 29, 29, 0.72)',
    accent: '#f59e0b',
    badge: 'Rubin',
  },
  navy: {
    name: 'Nocny Szafir',
    rail: 'linear-gradient(145deg, #334155 0%, #1e293b 50%, #0f172a 100%)',
    feltTint: 'rgba(23, 37, 84, 0.74)',
    accent: '#38bdf8',
    badge: 'Szafir',
  },
};

export const POKER_HAND_RANKINGS_INFO = [
  { rank: 1, name: 'Poker królewski', example: 'A-K-Q-J-10 w jednym kolorze', desc: 'Najwyższy możliwy układ w pokerze.' },
  { rank: 2, name: 'Poker', example: '9-8-7-6-5 w jednym kolorze', desc: 'Pięć kolejnych kart w tym samym kolorze.' },
  { rank: 3, name: 'Kareta', example: 'K-K-K-K + 4', desc: 'Cztery karty tej samej wartości.' },
  { rank: 4, name: 'Ful', example: 'Q-Q-Q + 7-7', desc: 'Trójka oraz para razem.' },
  { rank: 5, name: 'Kolor', example: 'A-J-8-4-2 tego samego koloru', desc: 'Pięć kart w jednym kolorze (nie po kolei).' },
  { rank: 6, name: 'Strit', example: '10-9-8-7-6 różnych kolorów', desc: 'Pięć kolejnych kart (As może być też jako 1 w A-2-3-4-5).' },
  { rank: 7, name: 'Trójka', example: '8-8-8 + K-3', desc: 'Trzy karty tej samej wartości.' },
  { rank: 8, name: 'Dwie pary', example: 'J-J + 5-5 + A', desc: 'Dwie różne pary kart.' },
  { rank: 9, name: 'Para', example: 'A-A + Q-9-4', desc: 'Dwie karty tej samej wartości.' },
  { rank: 10, name: 'Wysoka karta', example: 'A-J-8-5-2', desc: 'Gdy nikt nie ma układu, wygrywa najwyższa karta.' },
];

export function formatChips(n: number): string {
  return `${Math.round(n).toLocaleString('pl-PL')} żet.`;
}

export function formatChipsShort(n: number): string {
  return Math.round(n).toLocaleString('pl-PL');
}

export interface CasinoChipUnit {
  value: number;
  color: string;
  stripe: string;
  textColor: string;
  label: string;
}

const CHIP_DENOMS_DESC: CasinoChipUnit[] = [
  { value: 1000, color: '#eab308', stripe: '#fef9c3', textColor: '#1f1603', label: 'Złoty' },
  { value: 500, color: '#7e22ce', stripe: '#f3e8ff', textColor: '#ffffff', label: 'Fioletowy' },
  { value: 100, color: '#18181b', stripe: '#f8fafc', textColor: '#ffffff', label: 'Czarny' },
  { value: 50, color: '#ea580c', stripe: '#ffedd5', textColor: '#ffffff', label: 'Pomarańczowy' },
  { value: 25, color: '#15803d', stripe: '#dcfce7', textColor: '#ffffff', label: 'Zielony' },
  { value: 10, color: '#2563eb', stripe: '#dbeafe', textColor: '#ffffff', label: 'Niebieski' },
  { value: 5, color: '#dc2626', stripe: '#fee2e2', textColor: '#ffffff', label: 'Czerwony' },
  { value: 1, color: '#f1f5f9', stripe: '#475569', textColor: '#0f172a', label: 'Biały' },
];

export const CASINO_CHIP_DENOMS: CasinoChipUnit[] = [...CHIP_DENOMS_DESC]
  .filter((c) => c.value >= 5)
  .reverse();

export interface GroupedChipStack {
  chip: CasinoChipUnit;
  count: number;
}

/**
 * Breaks a chip total into sorted denomination piles (e.g. 5, 10, 25, 50, 100, 500, 1000).
 */
export function groupChipsByDenom(
  amount: number,
  opts?: { ascending?: boolean; maxGroups?: number },
): GroupedChipStack[] {
  const ascending = opts?.ascending ?? true;
  let rem = Math.max(0, Math.floor(amount));
  if (rem <= 0) return [];

  const groups: GroupedChipStack[] = [];
  for (const denom of CHIP_DENOMS_DESC) {
    if (rem >= denom.value) {
      const count = Math.floor(rem / denom.value);
      rem -= count * denom.value;
      groups.push({ chip: denom, count });
    }
  }
  if (ascending) groups.reverse();
  if (opts?.maxGroups && groups.length > opts.maxGroups) {
    return ascending ? groups.slice(-opts.maxGroups) : groups.slice(0, opts.maxGroups);
  }
  return groups;
}

export function decomposeChips(amount: number, maxCount = 8): CasinoChipUnit[] {
  let rem = Math.max(0, Math.floor(amount));
  const out: CasinoChipUnit[] = [];
  for (const denom of CHIP_DENOMS_DESC) {
    while (rem >= denom.value && out.length < maxCount) {
      out.push(denom);
      rem -= denom.value;
    }
    if (out.length >= maxCount) break;
  }
  if (out.length === 0 && amount > 0) out.push(CHIP_DENOMS_DESC[CHIP_DENOMS_DESC.length - 1]);
  return out;
}

export function compareHandScores(a: PokerHandEval, b: PokerHandEval): number {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreak.length, b.tiebreak.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreak[i] ?? 0) - (b.tiebreak[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateFiveCards(cards: PokerCard[]): PokerHandEval {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  // Check straight (including wheel A-2-3-4-5)
  const uniqueRanks = Array.from(new Set(ranks));
  let isStraight = false;
  let straightHigh = 0;
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      isStraight = true;
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  // Group counts
  const counts = new Map<PokerRank, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  if (isStraight && isFlush) {
    if (straightHigh === 14) {
      return {
        category: 9,
        tiebreak: [14],
        shortName: 'Poker królewski',
        label: `Poker królewski (${POKER_SUIT_NAME[sorted[0].suit]})`,
        bestFive: sorted,
      };
    }
    return {
      category: 8,
      tiebreak: [straightHigh],
      shortName: 'Poker',
      label: `Poker do ${RANK_NAME_GEN_SG[straightHigh as PokerRank]}`,
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 4) {
    const quad = groups[0][0];
    const kicker = groups[1][0];
    return {
      category: 7,
      tiebreak: [quad, kicker],
      shortName: 'Kareta',
      label: `Kareta ${RANK_NAME_PL[quad]}`,
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    const trips = groups[0][0];
    const pair = groups[1][0];
    return {
      category: 6,
      tiebreak: [trips, pair],
      shortName: 'Ful',
      label: `Ful: ${RANK_NAME_PL[trips]} na ${RANK_NAME_PL[pair]}`,
      bestFive: sorted,
    };
  }

  if (isFlush) {
    return {
      category: 5,
      tiebreak: ranks,
      shortName: 'Kolor',
      label: `Kolor ${POKER_SUIT_NAME[sorted[0].suit]}`,
      bestFive: sorted,
    };
  }

  if (isStraight) {
    return {
      category: 4,
      tiebreak: [straightHigh],
      shortName: 'Strit',
      label: `Strit do ${RANK_NAME_GEN_SG[straightHigh as PokerRank]}`,
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 3) {
    const trips = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 3,
      tiebreak: [trips, ...kickers],
      shortName: 'Trójka',
      label: `Trójka ${RANK_NAME_PL[trips]}`,
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const highPair = groups[0][0];
    const lowPair = groups[1][0];
    const kicker = groups[2][0];
    return {
      category: 2,
      tiebreak: [highPair, lowPair, kicker],
      shortName: 'Dwie pary',
      label: `Dwie pary: ${RANK_NAME_PL[highPair]} i ${RANK_NAME_PL[lowPair]}`,
      bestFive: sorted,
    };
  }

  if (groups[0][1] === 2) {
    const pair = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 1,
      tiebreak: [pair, ...kickers],
      shortName: 'Para',
      label: `Para ${RANK_NAME_PL[pair]}`,
      bestFive: sorted,
    };
  }

  return {
    category: 0,
    tiebreak: ranks,
    shortName: 'Wysoka karta',
    label: `Wysoka karta: ${POKER_RANK_LABEL[ranks[0] as PokerRank]}`,
    bestFive: sorted,
  };
}

export function evaluateBestHand(cards: PokerCard[]): PokerHandEval | null {
  if (cards.length < 2) return null;
  if (cards.length < 5) {
    // Preflop/partial helper for live UI readout
    const sorted = [...cards].sort((a, b) => b.rank - a.rank);
    if (sorted.length === 2 && sorted[0].rank === sorted[1].rank) {
      return {
        category: 1,
        tiebreak: [sorted[0].rank],
        shortName: 'Para na ręce',
        label: `Para ${RANK_NAME_PL[sorted[0].rank]}`,
        bestFive: sorted,
      };
    }
    const suited = sorted.length === 2 && sorted[0].suit === sorted[1].suit;
    return {
      category: 0,
      tiebreak: sorted.map((c) => c.rank),
      shortName: 'Wysoka karta',
      label: `${POKER_RANK_LABEL[sorted[0].rank]}${POKER_RANK_LABEL[sorted[1].rank]}${suited ? ' (w kolorze)' : ''}`,
      bestFive: sorted,
    };
  }

  let best: PokerHandEval | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const candidate = evaluateFiveCards([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || compareHandScores(candidate, best) > 0) {
              best = candidate;
            }
          }
        }
      }
    }
  }
  return best;
}
