import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Lightbulb,
  LogOut,
  MessageSquareText,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import {
  POKER_QUICK_REACTIONS,
  POKER_THEME_META,
  PokerActionType,
  PokerCard as PokerCardData,
  PokerClientMessage,
  PokerPlayerState,
  PokerRoomState,
  decomposeChips,
  evaluateBestHand,
  formatChipsShort,
} from '../../../shared/pokerTypes';
import { TableDrawer, TableLogEntry } from '../TableDrawer';
import { PokerCard } from './PokerCard';
import { ChipDisc, ChipLegendBar, InteractiveChipRack, SortedChipStacks } from './PokerChips';
import { POKER_ASSETS } from './pokerAssets';

export interface PokerReactionBroadcast {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
  label: string;
}

interface PokerTableViewProps {
  room: PokerRoomState;
  youId: string;
  isSpectator: boolean;
  reactions: PokerReactionBroadcast[];
  onSend: (msg: PokerClientMessage) => void;
  onLeave: () => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
}

// Oval coordinates in % relative to enlarged table felt container (rotated so "you" sit at bottom-center!)
// Top-center seats sit at y >= 22% so Dealer Liam on the upper rail never overlaps them.
const SEAT_POSITIONS_BY_COUNT: Record<number, Array<{ x: number; y: number }>> = {
  2: [
    { x: 50, y: 85 },
    { x: 50, y: 23 },
  ],
  3: [
    { x: 50, y: 85 },
    { x: 14, y: 36 },
    { x: 86, y: 36 },
  ],
  4: [
    { x: 50, y: 85 },
    { x: 10, y: 52 },
    { x: 50, y: 23 },
    { x: 90, y: 52 },
  ],
  5: [
    { x: 50, y: 85 },
    { x: 10, y: 63 },
    { x: 18, y: 25 },
    { x: 82, y: 25 },
    { x: 90, y: 63 },
  ],
  6: [
    { x: 50, y: 85 },
    { x: 10, y: 68 },
    { x: 14, y: 29 },
    { x: 50, y: 21 },
    { x: 86, y: 29 },
    { x: 90, y: 68 },
  ],
  7: [
    { x: 50, y: 86 },
    { x: 17, y: 77 },
    { x: 7, y: 45 },
    { x: 24, y: 22 },
    { x: 76, y: 22 },
    { x: 93, y: 45 },
    { x: 83, y: 77 },
  ],
  8: [
    { x: 50, y: 86 },
    { x: 18, y: 78 },
    { x: 7, y: 50 },
    { x: 18, y: 24 },
    { x: 50, y: 21 },
    { x: 82, y: 24 },
    { x: 93, y: 50 },
    { x: 82, y: 78 },
  ],
};

interface ChipFlight {
  id: string;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  amount: number;
  chips: ReturnType<typeof decomposeChips>;
}

const ACTION_LABELS: Record<PokerActionType, { text: string; cls: string }> = {
  sb: { text: 'SB', cls: 'bg-sky-500/90 text-white' },
  bb: { text: 'BB', cls: 'bg-amber-500/95 text-[#1a1302]' },
  fold: { text: 'PAS', cls: 'bg-slate-600/90 text-white' },
  check: { text: 'CZEKA', cls: 'bg-emerald-600/95 text-white' },
  call: { text: 'SPRAWDZA', cls: 'bg-sky-500/95 text-white' },
  raise: { text: 'PODBICIA', cls: 'bg-amber-400 text-[#1a1302]' },
  all_in: { text: 'ALL-IN!', cls: 'bg-red-600 text-white' },
  win: { text: 'WYGRANA!', cls: 'bg-amber-400 text-[#1a1302]' },
  muck: { text: 'ZAKRYTE', cls: 'bg-slate-700 text-white/80' },
};

const PHASE_LABEL: Record<PokerRoomState['phase'], string> = {
  waiting: 'Oczekiwanie',
  preflop: 'Preflop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Odkrycie kart',
};

function isCardInBestFive(card: PokerCardData, bestFive?: PokerCardData[]): boolean {
  if (!bestFive) return false;
  return bestFive.some((b) => b.rank === card.rank && b.suit === card.suit);
}

/**
 * Computes a point between a player's seat and the center of the table where their bet chips rest.
 */
function getBetSpotPosition(pos: { x: number; y: number }): { x: number; y: number } {
  const cx = 50;
  const cy = 54;
  const t = 0.29;
  return {
    x: pos.x + (cx - pos.x) * t,
    y: pos.y + (cy - pos.y) * t,
  };
}

export const PokerTableView: React.FC<PokerTableViewProps> = ({
  room,
  youId,
  isSpectator,
  reactions,
  onSend,
  onLeave,
  onOpenRules,
}) => {
  const theme = POKER_THEME_META[room.settings.tableTheme];
  const me = room.players.find((p) => p.id === youId) ?? null;
  const isMyTurn = Boolean(
    me &&
      !isSpectator &&
      room.status === 'playing' &&
      room.phase !== 'showdown' &&
      room.currentPlayerId === me.id,
  );
  const dealerPlayer = room.players[room.dealerIndex] ?? null;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chipFlights, setChipFlights] = useState<ChipFlight[]>([]);
  const [potBump, setPotBump] = useState(false);
  const [raiseInput, setRaiseInput] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revealedBoardCount, setRevealedBoardCount] = useState(room.communityCards.length);
  const lastActionIdRef = useRef<number>(room.lastAction?.id ?? 0);
  const prevBoardLenRef = useRef<number>(room.communityCards.length);
  const tableRef = useRef<HTMLDivElement | null>(null);

  // Rotate player array so "you" are anchored at seat 0 (bottom center)
  const orderedSeats = useMemo(() => {
    const n = room.players.length;
    if (n === 0) return [];
    const myIdx = Math.max(0, room.players.findIndex((p) => p.id === youId));
    const rotated: Array<{ player: PokerPlayerState; pos: { x: number; y: number } }> = [];
    const coords = SEAT_POSITIONS_BY_COUNT[Math.min(8, Math.max(2, n))] ?? SEAT_POSITIONS_BY_COUNT[6];
    for (let i = 0; i < n; i++) {
      rotated.push({
        player: room.players[(myIdx + i) % n],
        pos: coords[i] ?? { x: 50, y: 50 },
      });
    }
    return rotated;
  }, [room.players, youId]);

  const seatPosById = useMemo(() => {
    const map: Record<string, { x: number; y: number }> = {};
    for (const item of orderedSeats) map[item.player.id] = item.pos;
    return map;
  }, [orderedSeats]);

  // Smooth sequential 3D card flip reveal for community cards (Flop -> 1, 2, 3!)
  useEffect(() => {
    const targetLen = room.communityCards.length;
    const prevLen = prevBoardLenRef.current;
    prevBoardLenRef.current = targetLen;

    if (targetLen === 0 || targetLen < prevLen) {
      setRevealedBoardCount(targetLen);
      return;
    }
    if (targetLen === prevLen) return;

    const timers: number[] = [];
    for (let i = prevLen; i < targetLen; i++) {
      const tid = window.setTimeout(() => {
        setRevealedBoardCount(i + 1);
      }, 220 + (i - prevLen) * 320);
      timers.push(tid);
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [room.communityCards.length, room.handNumber]);

  // Slower, super-readable flying chip animations (1.55s glide with lifted arc & soft landing)
  useEffect(() => {
    const act = room.lastAction;
    if (!act || act.id === lastActionIdRef.current) return;
    lastActionIdRef.current = act.id;

    if (act.amount <= 0) return;
    if (!['sb', 'bb', 'call', 'raise', 'all_in', 'win'].includes(act.type)) return;

    const seat = seatPosById[act.playerId];
    const rect = tableRef.current?.getBoundingClientRect();
    if (!seat || !rect) return;

    const seatPxX = ((seat.x - 50) / 100) * rect.width;
    const seatPxY = ((seat.y - 50) / 100) * rect.height;
    const potPxX = 0;
    const potPxY = -rect.height * 0.06;

    const isWin = act.type === 'win';
    const flight: ChipFlight = {
      id: `cf-${act.id}-${Date.now()}`,
      fx: isWin ? potPxX : seatPxX,
      fy: isWin ? potPxY : seatPxY,
      tx: isWin ? seatPxX : potPxX,
      ty: isWin ? seatPxY : potPxY,
      amount: act.amount,
      chips: decomposeChips(act.amount, isWin ? 7 : 5),
    };

    setChipFlights((prev) => [...prev.slice(-6), flight]);
    const timers: number[] = [];
    if (!isWin) {
      // Bump the pot right as the gliding chips settle onto the table (~1220ms)
      timers.push(
        window.setTimeout(() => {
          setPotBump(true);
          timers.push(window.setTimeout(() => setPotBump(false), 480));
        }, 1220),
      );
    }
    timers.push(
      window.setTimeout(() => {
        setChipFlights((prev) => prev.filter((f) => f.id !== flight.id));
      }, 1720),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [room.lastAction, seatPosById]);

  // Countdown tick for turn timer & showdown auto-deal
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Keep raise slider anchored at legal minimum
  const bb = room.settings.smallBlind * 2;
  const toCall = me ? Math.max(0, room.currentBet - me.bet) : 0;
  const maxBetTotal = me ? me.bet + me.chips : 0;
  const minRaiseTotal = Math.min(maxBetTotal, room.currentBet + room.minRaise);

  useEffect(() => {
    if (isMyTurn) setRaiseInput(minRaiseTotal);
  }, [isMyTurn, minRaiseTotal, room.handNumber, room.phase]);

  // Live evaluation of your hand
  const myEval = useMemo(() => {
    if (!me?.holeCards || me.holeCards.length === 0) return null;
    return evaluateBestHand([...me.holeCards, ...room.communityCards]);
  }, [me?.holeCards, room.communityCards]);

  // Winning hand cards for golden highlight at showdown
  const winningBestFive = useMemo(() => {
    if (room.phase !== 'showdown') return undefined;
    const w = room.players.find((p) => p.isWinner && p.revealedHand);
    return w?.revealedHand?.bestFive;
  }, [room.phase, room.players]);

  const drawerEntries: TableLogEntry[] = useMemo(() => {
    const logs: TableLogEntry[] = room.log.map((l) => ({
      id: `l-${l.id}`,
      type: l.tone,
      message: l.text,
    }));
    const chats: TableLogEntry[] = room.chat.map((c) => ({
      id: `c-${c.id}`,
      type: 'chat',
      playerName: c.playerName,
      playerColor: c.color,
      message: c.text,
    }));
    return [...logs, ...chats];
  }, [room.log, room.chat]);

  const showdownSecsLeft = room.showdownUntil
    ? Math.max(0, Math.ceil((room.showdownUntil - nowMs) / 1000))
    : null;
  const turnSecsLeft = room.turnDeadline
    ? Math.max(0, Math.ceil((room.turnDeadline - nowMs) / 1000))
    : null;

  const setQuickRaise = (targetPotFraction: number) => {
    const target =
      Math.round(
        (room.pot * targetPotFraction + room.currentBet) / Math.max(1, room.settings.smallBlind),
      ) * room.settings.smallBlind;
    setRaiseInput(Math.max(minRaiseTotal, Math.min(maxBetTotal, target)));
  };

  const handleAddChipToRaise = (chipValue: number) => {
    setRaiseInput((prev) => Math.max(minRaiseTotal, Math.min(maxBetTotal, prev + chipValue)));
  };

  const canRaiseNow = Boolean(isMyTurn && me && me.chips > toCall);

  return (
    <div
      className="flex min-h-screen flex-col text-[#f5efe2] lg:h-[100dvh] lg:overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at top, #182b23 0%, #0b1411 58%, #060908 100%)',
      }}
    >
      {/* Slim Top Bar + Chip Color Legend */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/15 bg-black/55 px-3 py-1.5 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-3">
          <span className="font-display text-base font-bold text-amber-200 whitespace-nowrap sm:text-lg">
            Poker VIP
          </span>
          <div className="hidden items-center gap-2 text-xs text-white/75 sm:flex tabular-nums">
            <span>Rozdanie #{room.handNumber}</span>
            <span>·</span>
            <span>
              Blindy {room.settings.smallBlind}/{bb}
            </span>
            <span>·</span>
            <span className="font-mono text-emerald-300">{room.code}</span>
          </div>
        </div>

        {/* Inline Chip Value Reference (5, 10, 25, 50, 100, 500, 1000) on wide screens */}
        <div className="hidden xl:block">
          <ChipLegendBar className="py-1" />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/15 whitespace-nowrap"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dziennik</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/70 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-300 whitespace-nowrap"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Dla debili</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-950/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:border-emerald-300 whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Układy</span>
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15"
            title="Wyjdź"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Floating Reactions */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed right-4 top-14 z-40 flex flex-col gap-1.5">
          {reactions.slice(-4).map((r) => (
            <div
              key={r.id}
              className="animate-soft-fade flex items-center gap-1.5 rounded-full border border-white/20 bg-black/80 px-3 py-1 text-xs font-semibold text-white shadow-lg"
            >
              <span className="text-base">{r.emoji}</span>
              <span>{r.playerName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Casino Floor — Nearly Fullscreen */}
      <main className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col items-center justify-between gap-2 px-2 pb-2 pt-9 sm:px-4 sm:pb-2.5 sm:pt-11 lg:min-h-0">
        {/* OVAL LUXURY POKER TABLE */}
        <div className="relative flex w-full flex-1 items-center justify-center lg:min-h-0">
          <div
            ref={tableRef}
            className="relative h-full min-h-[500px] w-[97vw] max-w-[1720px] rounded-[999px] p-[16px] shadow-[0_32px_90px_rgba(0,0,0,0.9)] sm:p-[24px] lg:min-h-0"
            style={{ background: theme.rail }}
          >
            {/* LIVE DEALER LIAM — Integrated right on top-center rail */}
            <div className="absolute left-1/2 -top-8 z-30 flex -translate-x-1/2 items-center gap-2.5 sm:-top-10">
              <div
                className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 shadow-[0_0_24px_rgba(234,179,8,0.45)] transition-transform sm:h-16 sm:w-16 ${
                  room.dealerMood === 'hype'
                    ? 'scale-105 border-red-400'
                    : room.dealerMood === 'win'
                    ? 'scale-105 border-amber-300'
                    : 'border-amber-400/90'
                }`}
              >
                <img
                  src={POKER_ASSETS.dealer}
                  alt="Liam — krupier na żywo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="max-w-[260px] rounded-2xl border border-amber-300/45 bg-black/85 px-3 py-1.5 shadow-2xl backdrop-blur-md sm:max-w-md sm:px-3.5 sm:py-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 sm:text-[11px]">
                  <span className="whitespace-nowrap">{room.dealerName} · Krupier VIP</span>
                  <span className="text-white/40">·</span>
                  <span className="whitespace-nowrap text-emerald-300">
                    {PHASE_LABEL[room.phase]}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-snug text-white sm:text-xs">
                  {room.dealerMessage}
                </p>
              </div>
            </div>

            {/* Brass inner trim */}
            <div className="relative h-full w-full overflow-visible rounded-[999px] border-2 border-[#d4a353]/75 shadow-[inset_0_10px_42px_rgba(0,0,0,0.68)]">
              {/* Felt Cloth Surface */}
              <div className="absolute inset-0 overflow-hidden rounded-[999px]">
                <img
                  src={POKER_ASSETS.felt}
                  alt="Sukno stołu pokerowego"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0" style={{ backgroundColor: theme.feltTint }} />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(255,238,180,0.14) 0%, rgba(0,0,0,0.48) 100%)',
                  }}
                />
                {/* Recessed Casino Betting Line */}
                <div className="pointer-events-none absolute inset-[12%] rounded-[999px] border border-amber-300/28" />
                <div className="pointer-events-none absolute inset-[14%] rounded-[999px] border border-dashed border-white/12" />
              </div>

              {/* RESTING BET CHIPS ON THE FELT BESIDE EACH PLAYER */}
              {room.phase !== 'showdown' &&
                orderedSeats.map(({ player: p, pos }) => {
                  if (p.bet <= 0) return null;
                  const betPos = getBetSpotPosition(pos);
                  return (
                    <div
                      key={`bet-${p.id}`}
                      className="pointer-events-none absolute z-[15] -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${betPos.x}%`, top: `${betPos.y}%` }}
                    >
                      <div
                        key={`bet-val-${p.id}-${p.bet}`}
                        className="animate-poker-chip-settle flex flex-col items-center rounded-2xl border border-amber-300/35 bg-black/65 px-2 py-1 shadow-xl backdrop-blur-sm"
                      >
                        <SortedChipStacks
                          amount={p.bet}
                          size="xs"
                          maxGroups={5}
                          maxLayersPerPile={3}
                          showCounts={true}
                        />
                        <span className="mt-0.5 font-mono text-[10px] font-black leading-none text-amber-200 tabular-nums">
                          {formatChipsShort(p.bet)}
                        </span>
                      </div>
                    </div>
                  );
                })}

              {/* CENTER: SORTED POT CHIPS + BIG COMMUNITY CARDS */}
              <div className="pointer-events-none absolute left-1/2 top-[53%] z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2.5 sm:gap-3.5">
                {/* Pot Counter + Sorted Denomination Chip Piles */}
                <div
                  className={`flex flex-col items-center gap-1 rounded-2xl border border-amber-300/45 bg-black/65 px-4 py-2 shadow-2xl backdrop-blur-sm sm:px-5 sm:py-2.5 ${
                    potBump ? 'animate-poker-pot-bump' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200/90 sm:text-[11px]">
                      Pula główna:
                    </span>
                    <span className="font-mono text-base font-black tabular-nums text-amber-200 sm:text-xl">
                      {formatChipsShort(room.pot)}
                    </span>
                  </div>
                  {room.pot > 0 && (
                    <SortedChipStacks
                      amount={room.pot}
                      size="md"
                      maxGroups={7}
                      maxLayersPerPile={4}
                      showCounts={true}
                    />
                  )}
                  {room.sidePots.length > 1 && (
                    <div className="flex flex-wrap justify-center gap-2 text-[10px] font-semibold text-white/85 tabular-nums">
                      {room.sidePots.map((sp, i) => (
                        <span key={i}>
                          {i === 0 ? 'Główna' : `Boczna ${i}`}: {formatChipsShort(sp.amount)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* 5 Big Community Cards */}
                <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-3">
                  {[0, 1, 2, 3, 4].map((slot) => {
                    const card = room.communityCards[slot] ?? null;
                    if (!card) {
                      return (
                        <div
                          key={slot}
                          className="h-[58px] w-[42px] rounded-md border border-dashed border-amber-300/30 bg-black/25 sm:h-[98px] sm:w-[70px] sm:rounded-xl lg:h-[116px] lg:w-[82px]"
                        />
                      );
                    }
                    const isFlippedUp = slot < revealedBoardCount;
                    const isWinning = isCardInBestFive(card, winningBestFive);
                    return (
                      <React.Fragment key={`${room.handNumber}-board-${slot}`}>
                        <PokerCard
                          card={card}
                          faceDown={!isFlippedUp}
                          size="xl"
                          highlighted={isWinning}
                          dealDelayMs={slot < 3 ? slot * 95 : 0}
                          className="hidden lg:block"
                        />
                        <PokerCard
                          card={card}
                          faceDown={!isFlippedUp}
                          size="lg"
                          highlighted={isWinning}
                          dealDelayMs={slot < 3 ? slot * 95 : 0}
                          className="hidden sm:block lg:hidden"
                        />
                        <PokerCard
                          card={card}
                          faceDown={!isFlippedUp}
                          size="sm"
                          highlighted={isWinning}
                          className="sm:hidden"
                        />
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Showdown Next Hand Countdown */}
                {room.phase === 'showdown' && room.status === 'playing' && (
                  <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-amber-300/55 bg-black/85 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg">
                    <span>Kolejne rozdanie za {showdownSecsLeft ?? 0}s</span>
                    {!isSpectator && (
                      <button
                        type="button"
                        onClick={() => onSend({ type: 'poker:nextHand' })}
                        className="rounded-md bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-[#1a1302] hover:bg-amber-300"
                      >
                        Rozdaj teraz
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* SLOWER FLYING CHIP ANIMATION LAYER (1.55s glide with big numbered chips!) */}
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible">
                {chipFlights.map((flight) => (
                  <div
                    key={flight.id}
                    className="animate-poker-chip-fly absolute flex flex-col items-center"
                    style={
                      {
                        '--fx': `${flight.fx}px`,
                        '--fy': `${flight.fy}px`,
                        '--tx': `${flight.tx}px`,
                        '--ty': `${flight.ty}px`,
                      } as React.CSSProperties
                    }
                  >
                    <div className="flex items-center -space-x-2.5">
                      {flight.chips.map((c, idx) => (
                        <ChipDisc key={idx} chip={c} size="lg" showValue={true} />
                      ))}
                    </div>
                    <span className="mt-1 rounded-full bg-black/90 px-2 py-0.5 font-mono text-[11px] font-black text-amber-200 shadow-lg ring-1 ring-amber-300/40 tabular-nums">
                      {formatChipsShort(flight.amount)}
                    </span>
                  </div>
                ))}
              </div>

              {/* PLAYER SEATS AROUND THE OVAL */}
              {orderedSeats.map(({ player: p, pos }) => {
                const isSelf = p.id === youId;
                const isActive =
                  room.status === 'playing' &&
                  room.phase !== 'showdown' &&
                  room.currentPlayerId === p.id;
                const isDealer = dealerPlayer?.id === p.id;
                const isSB = room.sbPlayerId === p.id;
                const isBB = room.bbPlayerId === p.id;
                const actMeta = p.lastAction ? ACTION_LABELS[p.lastAction] : null;
                const showCardsUp = Boolean(p.holeCards && p.holeCards.length === 2);

                return (
                  <div
                    key={p.id}
                    className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  >
                    <div
                      className={`relative flex flex-col items-center transition-opacity ${
                        p.folded ? 'opacity-50 grayscale' : p.busted ? 'opacity-45' : ''
                      }`}
                    >
                      {/* Opponent Hole Cards (face-down until showdown -> 3D FLIP!) */}
                      {p.cardCount > 0 && !p.folded && !isSelf && (
                        <div className="mb-1 flex items-center -space-x-3">
                          {[0, 1].map((ci) => {
                            const c = showCardsUp ? p.holeCards![ci] : null;
                            const isWinCard =
                              room.phase === 'showdown' && c && p.isWinner
                                ? isCardInBestFive(c, p.revealedHand?.bestFive)
                                : false;
                            return (
                              <PokerCard
                                key={`${room.handNumber}-${p.id}-${ci}`}
                                card={c}
                                faceDown={!showCardsUp}
                                size="md"
                                highlighted={isWinCard}
                                dealDelayMs={ci * 120}
                                className={ci === 0 ? '-rotate-6' : 'rotate-6'}
                              />
                            );
                          })}
                        </div>
                      )}

                      {/* Player Info Plate + Side Sorted Chip Rack */}
                      <div className="flex flex-col items-center gap-1">
                        <div
                          className={`relative flex min-w-[144px] items-center gap-2 rounded-2xl border-2 px-3 py-2 shadow-2xl backdrop-blur-md transition-all sm:min-w-[172px] sm:px-3.5 ${
                            p.isWinner
                              ? 'animate-poker-winner border-amber-300 bg-[#231d07]/95'
                              : isActive
                              ? 'scale-105 border-emerald-400 bg-[#0d241c]/95 shadow-[0_0_28px_rgba(52,211,153,0.7)]'
                              : isSelf
                              ? 'border-amber-300/75 bg-black/88'
                              : 'border-white/25 bg-black/82'
                          }`}
                        >
                          {/* Dealer / SB / BB Button */}
                          {isDealer && (
                            <span
                              className="absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1a1302] bg-amber-300 text-[10px] font-black text-[#1a1302] shadow-md"
                              title="Dealer Button"
                            >
                              D
                            </span>
                          )}
                          {!isDealer && isSB && (
                            <span className="absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/70 bg-sky-500 text-[9px] font-black text-white shadow">
                              SB
                            </span>
                          )}
                          {!isDealer && isBB && (
                            <span className="absolute -left-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/70 bg-amber-500 text-[9px] font-black text-[#1a1302] shadow">
                              BB
                            </span>
                          )}

                          {/* Action Badge */}
                          {actMeta && !p.isWinner && (
                            <span
                              className={`absolute -right-2 -top-2.5 rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wide shadow ${actMeta.cls}`}
                            >
                              {actMeta.text}
                            </span>
                          )}
                          {p.isWinner && (
                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-[#1a1302] shadow">
                              +{formatChipsShort(p.wonAmount)}
                            </span>
                          )}

                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg shadow sm:h-10 sm:w-10"
                            style={{ backgroundColor: `${p.color}30`, borderColor: p.color }}
                          >
                            {p.avatarEmoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold text-white sm:text-sm">
                              {p.name}
                            </div>
                            <div className="font-mono text-sm font-black tabular-nums text-amber-200 sm:text-base">
                              {p.busted ? 'BANKRUT' : formatChipsShort(p.chips)}
                            </div>
                            {isActive && turnSecsLeft !== null && (
                              <div className="mt-0.5 text-[10px] font-bold text-emerald-300 tabular-nums">
                                Czas: {turnSecsLeft}s
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Opponent's Sorted Colored Chip Piles lying neatly beside their seat! */}
                        {!isSelf && !p.busted && p.chips > 0 && (
                          <div className="hidden rounded-xl border border-white/15 bg-black/65 px-2 py-1 shadow-lg backdrop-blur-sm sm:block">
                            <SortedChipStacks
                              amount={p.chips}
                              size="xs"
                              maxGroups={5}
                              maxLayersPerPile={3}
                              showCounts={true}
                            />
                          </div>
                        )}
                      </div>

                      {/* Revealed hand label at showdown */}
                      {room.phase === 'showdown' && p.revealedHand && !p.folded && (
                        <div
                          className={`mt-1 whitespace-nowrap rounded-md px-2.5 py-0.5 text-[11px] font-bold shadow ${
                            p.isWinner
                              ? 'bg-amber-400 text-[#1a1302]'
                              : 'bg-black/85 text-white/95'
                          }`}
                        >
                          {p.revealedHand.label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* BOTTOM CONSOLE: YOUR BIG CARDS + SORTED INTERACTIVE CHIP RACK + ACTIONS */}
        <section className="flex w-[97vw] max-w-[1720px] flex-col gap-2.5 rounded-2xl border border-amber-300/25 bg-black/80 px-3 py-2.5 shadow-2xl backdrop-blur-md xl:flex-row xl:items-center xl:justify-between sm:px-4 sm:py-3">
          {/* Your Hole Cards + Live Hand Strength */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {me?.holeCards && me.holeCards.length === 2 ? (
              <div className="flex shrink-0 items-center -space-x-2">
                {me.holeCards.map((c, idx) => (
                  <PokerCard
                    key={`${room.handNumber}-me-${idx}`}
                    card={c}
                    size="md"
                    highlighted={
                      room.phase === 'showdown' && me.isWinner
                        ? isCardInBestFive(c, me.revealedHand?.bestFive)
                        : false
                    }
                    dealDelayMs={idx * 100}
                    className={
                      idx === 0
                        ? '-rotate-3 transition hover:-translate-y-1'
                        : 'rotate-3 transition hover:-translate-y-1'
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-[78px] w-[104px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 text-[11px] text-white/50">
                {me?.busted ? 'Brak żetonów' : 'Brak kart'}
              </div>
            )}
            <div className="min-w-[140px]">
              <div className="text-[11px] font-semibold text-white/65">
                {isSpectator ? 'Tryb obserwatora' : 'Twoja ręka'}
              </div>
              <div className="font-display text-base font-bold text-amber-200 sm:text-lg">
                {me?.folded
                  ? 'Spasowałeś'
                  : myEval
                  ? myEval.label
                  : me?.busted
                  ? 'Dokup żetony'
                  : 'Czekasz na rozdanie'}
              </div>
              {me && !me.busted && (
                <div className="mt-0.5 text-xs text-white/80 tabular-nums">
                  Stack: <strong className="text-amber-200">{formatChipsShort(me.chips)}</strong>
                  {toCall > 0 && isMyTurn && (
                    <span className="ml-2 text-sky-300">
                      Do sprawdzenia: {formatChipsShort(toCall)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Your Sorted Chip Rack (5, 10, 25, 50, 100, 500, 1000) — clickable when raising! */}
            {me && !me.busted && !isSpectator && (
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold text-amber-200/80">
                  {canRaiseNow
                    ? 'Twoje żetony (kliknij, aby dołożyć do stawki)'
                    : 'Twoje żetony posortowane nominałami'}
                </span>
                <InteractiveChipRack
                  amount={me.chips}
                  canAddToBet={canRaiseNow}
                  onAddChip={handleAddChipToRaise}
                />
              </div>
            )}
          </div>

          {/* Betting Controls */}
          <div className="flex flex-col gap-2 xl:items-end">
            {me?.busted && !isSpectator && room.status === 'playing' ? (
              <button
                type="button"
                onClick={() => onSend({ type: 'poker:rebuy' })}
                className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-[#052e16] hover:bg-emerald-300"
              >
                Dokup żetony ({formatChipsShort(room.settings.startingStack)})
              </button>
            ) : isMyTurn && me ? (
              <>
                {/* Quick sizing row */}
                {me.chips > toCall && (
                  <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setRaiseInput(minRaiseTotal)}
                        className="rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-bold text-white/90 hover:bg-white/15"
                      >
                        Min
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickRaise(0.5)}
                        className="rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-bold text-white/90 hover:bg-white/15"
                      >
                        ½ Puli
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickRaise(1)}
                        className="rounded-md border border-white/15 bg-white/8 px-2 py-1 text-[11px] font-bold text-white/90 hover:bg-white/15"
                      >
                        Pula
                      </button>
                      <button
                        type="button"
                        onClick={() => setRaiseInput(maxBetTotal)}
                        className="rounded-md border border-red-400/40 bg-red-600/25 px-2 py-1 text-[11px] font-bold text-red-200 hover:bg-red-600/40"
                      >
                        Max
                      </button>
                    </div>
                    <input
                      type="range"
                      min={minRaiseTotal}
                      max={maxBetTotal}
                      step={Math.max(1, room.settings.smallBlind)}
                      value={Math.min(maxBetTotal, Math.max(minRaiseTotal, raiseInput))}
                      onChange={(e) => setRaiseInput(Number(e.target.value))}
                      className="w-28 accent-amber-400 sm:w-36"
                    />
                    <span className="min-w-[58px] text-right font-mono text-sm font-black tabular-nums text-amber-200">
                      {formatChipsShort(raiseInput)}
                    </span>
                  </div>
                )}

                {/* Primary action buttons */}
                <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'poker:fold' })}
                    className="rounded-xl border border-red-400/40 bg-red-950/85 px-5 py-2.5 text-sm font-extrabold text-red-200 transition-colors hover:bg-red-900"
                  >
                    Pas
                  </button>

                  {toCall === 0 ? (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'poker:check' })}
                      className="rounded-xl bg-emerald-400 px-6 py-2.5 text-sm font-extrabold text-[#052e16] transition-colors hover:bg-emerald-300"
                    >
                      Czekaj
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'poker:call' })}
                      className="rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-extrabold text-[#082f49] transition-colors hover:bg-sky-300 tabular-nums"
                    >
                      {toCall >= me.chips
                        ? `Sprawdź (${formatChipsShort(me.chips)})`
                        : `Sprawdź ${formatChipsShort(toCall)}`}
                    </button>
                  )}

                  {me.chips > toCall && (
                    <button
                      type="button"
                      onClick={() =>
                        raiseInput >= maxBetTotal
                          ? onSend({ type: 'poker:allIn' })
                          : onSend({ type: 'poker:raise', amount: raiseInput })
                      }
                      className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-[#1a1302] transition-colors hover:bg-amber-300 tabular-nums"
                    >
                      {raiseInput >= maxBetTotal
                        ? `ALL-IN ${formatChipsShort(maxBetTotal)}`
                        : `Podbij do ${formatChipsShort(raiseInput)}`}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                <span className="text-xs text-white/75">
                  {room.phase === 'showdown'
                    ? 'Rozstrzygnięcie rozdania...'
                    : room.currentPlayerId
                    ? `Ruch gracza: ${room.players.find((p) => p.id === room.currentPlayerId)?.name ?? '...'}`
                    : 'Przygotowanie kart...'}
                </span>
                {!isSpectator && (
                  <div className="flex items-center gap-1">
                    {POKER_QUICK_REACTIONS.slice(0, 6).map((rx) => (
                      <button
                        key={rx.id}
                        type="button"
                        onClick={() => onSend({ type: 'chat:react', reactionId: rx.id })}
                        title={rx.label}
                        className="rounded-lg bg-white/8 px-2 py-1 text-base transition hover:scale-110 hover:bg-white/15"
                      >
                        {rx.emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Compact chip legend on smaller screens */}
        <div className="xl:hidden">
          <ChipLegendBar />
        </div>
      </main>

      {/* Finished Tournament Overlay */}
      {room.status === 'finished' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/70 bg-[#101c18] p-6 text-center shadow-2xl">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-2 font-display text-3xl font-bold text-amber-200">
              Koniec turnieju!
            </h2>
            <p className="mt-1 text-sm text-white/80">
              {[...room.players].sort((a, b) => b.chips - a.chips)[0]?.name} wygrywa cały stół!
            </p>
            <div className="mt-4 space-y-2 text-left text-sm">
              {[...room.players]
                .sort((a, b) => b.chips - a.chips)
                .map((p, i) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-black/40 px-3.5 py-2.5"
                  >
                    <span className="font-bold text-white">
                      #{i + 1} {p.avatarEmoji} {p.name}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-amber-200">
                      {formatChipsShort(p.chips)} żet.
                    </span>
                  </div>
                ))}
            </div>
            <div className="mt-5 flex justify-center gap-3">
              {me?.isHost && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'game:restart' })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#1a1302] hover:bg-amber-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  Nowy turniej
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
              >
                Wyjdź
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Log & Chat Drawer */}
      <TableDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={drawerEntries}
        reactions={POKER_QUICK_REACTIONS}
        isSpectator={isSpectator}
        accentHex="#eab308"
        panelBg="#101c18"
        headerBg="#0b1411"
        borderColor="rgba(255,255,255,0.12)"
        onSendChat={(text) => onSend({ type: 'chat:send', text })}
        onReact={(reactionId) => onSend({ type: 'chat:react', reactionId })}
        getEntryClass={(type) =>
          `rounded-lg border border-white/10 px-3 py-2 text-sm leading-snug ${
            type === 'good'
              ? 'bg-emerald-950/55 text-emerald-100'
              : type === 'warn'
              ? 'bg-amber-950/55 text-amber-100'
              : type === 'bad'
              ? 'bg-red-950/55 text-red-100'
              : type === 'chat'
              ? 'bg-white/10 text-white'
              : 'bg-black/30 text-white/90'
          }`
        }
      />
    </div>
  );
};
