import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Gavel,
  Hammer,
  Lightbulb,
  LogOut,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import {
  MONOPOLY_GROUP_COLORS,
  MONOPOLY_GROUP_INDICES,
  MONOPOLY_MAPS,
  MONOPOLY_QUICK_REACTIONS,
  MONOPOLY_RAILROAD_INDICES,
  MONOPOLY_UTILITY_INDICES,
  MonopolyClientMessage,
  MonopolyColorGroup,
  MonopolyRoomState,
  MonopolySpaceDef,
  canBuildHouseOnSpace,
  canMortgageSpace,
  canSellHouseOnSpace,
  computeMonopolyNetWorth,
  formatMoney,
  getUnmortgageCost,
  playerOwnsFullGroup,
} from '../../../shared/monopolyTypes';
import { TableDrawer, TableLogEntry } from '../TableDrawer';
import { MonopolySidebarPanel } from './MonopolySidebarPanel';
import { MonopolyDice3D } from './MonopolyDice3D';
import { MonopolyPawn } from './MonopolyPawn';
import { MONOPOLY_MAP_IMAGES } from './monopolyMapImages';

export interface MonopolyReactionBroadcast {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
  label: string;
}

interface MonopolyBoardViewProps {
  room: MonopolyRoomState;
  youId: string;
  isSpectator: boolean;
  reactions: MonopolyReactionBroadcast[];
  onSend: (msg: MonopolyClientMessage) => void;
  onLeave: () => void;
  onOpenRules: (mode?: 'simple' | 'full') => void;
}

function getGridPos(index: number): { row: number; col: number; side: 'corner' | 'bottom' | 'left' | 'top' | 'right' } {
  if (index === 0) return { row: 11, col: 11, side: 'corner' };
  if (index >= 1 && index <= 9) return { row: 11, col: 11 - index, side: 'bottom' };
  if (index === 10) return { row: 11, col: 1, side: 'corner' };
  if (index >= 11 && index <= 19) return { row: 11 - (index - 10), col: 1, side: 'left' };
  if (index === 20) return { row: 1, col: 1, side: 'corner' };
  if (index >= 21 && index <= 29) return { row: 1, col: 1 + (index - 20), side: 'top' };
  if (index === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (index - 30), col: 11, side: 'right' };
}


const GROUP_ORDER: MonopolyColorGroup[] = [
  'brown',
  'lightblue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'darkblue',
];

export const MonopolyBoardView: React.FC<MonopolyBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  reactions,
  onSend,
  onLeave,
  onOpenRules,
}) => {
  const map = MONOPOLY_MAPS[room.settings.mapId];
  const isRM = room.settings.mapId === 'rick_and_morty';
  const cur = room.players[room.currentPlayerIndex] ?? null;
  const me = room.players.find((p) => p.id === youId) ?? null;
  const isMyTurn = Boolean(me && cur && me.id === cur.id && !isSpectator);

  const [selectedSpaceIdx, setSelectedSpaceIdx] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [auctionBidInput, setAuctionBidInput] = useState<number>(10);

  // Step-by-step pawn movement state (no teleporting!)
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const p of room.players) init[p.id] = p.position;
    return init;
  });
  const [hoppingIds, setHoppingIds] = useState<Record<string, boolean>>({});
  const [stepTrailTile, setStepTrailTile] = useState<number | null>(null);
  const visualPositionsRef = useRef<Record<string, number>>(visualPositions);
  const prevPositionsRef = useRef<Record<string, number>>(
    Object.fromEntries(room.players.map((p) => [p.id, p.position])),
  );
  const prevRollIdRef = useRef<number>(room.lastRoll?.id ?? 0);
  const playerTimersRef = useRef<Record<string, number[]>>({});
  const trailTimerRef = useRef<number | null>(null);

  // Trade composer state
  const [tradeTargetId, setTradeTargetId] = useState<string>('');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerGoojf, setOfferGoojf] = useState(0);
  const [requestGoojf, setRequestGoojf] = useState(0);

  useEffect(() => {
    visualPositionsRef.current = visualPositions;
  }, [visualPositions]);

  // Clear all scheduled pawn step timers on unmount
  useEffect(() => {
    return () => {
      Object.values(playerTimersRef.current).forEach((list) =>
        list.forEach((id) => window.clearTimeout(id)),
      );
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
    };
  }, []);

  // Animate pawn movement one board space at a time
  useEffect(() => {
    const rollChanged = (room.lastRoll?.id ?? 0) !== prevRollIdRef.current;
    prevRollIdRef.current = room.lastRoll?.id ?? 0;

    const clearPlayerTimers = (playerId: string) => {
      const existing = playerTimersRef.current[playerId];
      if (existing) {
        existing.forEach((id) => window.clearTimeout(id));
        playerTimersRef.current[playerId] = [];
      }
    };

    const setImmediate = (playerId: string, pos: number) => {
      clearPlayerTimers(playerId);
      visualPositionsRef.current = { ...visualPositionsRef.current, [playerId]: pos };
      setVisualPositions((prev) => (prev[playerId] === pos ? prev : { ...prev, [playerId]: pos }));
      setHoppingIds((prev) => (prev[playerId] ? { ...prev, [playerId]: false } : prev));
    };

    for (const p of room.players) {
      const prevTarget = prevPositionsRef.current[p.id];
      const targetPos = p.position;

      // Brand-new player or bankrupt reset: snap immediately
      if (prevTarget === undefined || p.bankrupt) {
        prevPositionsRef.current[p.id] = targetPos;
        setImmediate(p.id, targetPos);
        continue;
      }

      if (prevTarget === targetPos) continue;
      prevPositionsRef.current[p.id] = targetPos;

      // Direct to Jail skips walking around the board
      if (p.inJail && targetPos === 10) {
        setImmediate(p.id, 10);
        continue;
      }

      const startPos = visualPositionsRef.current[p.id] ?? prevTarget;
      if (startPos === targetPos) {
        setImmediate(p.id, targetPos);
        continue;
      }

      clearPlayerTimers(p.id);

      const fwd = (targetPos - startPos + 40) % 40;
      const bwd = (startPos - targetPos + 40) % 40;
      const isBackCard =
        room.lastCard?.playerId === p.id &&
        room.lastCard.title.toLowerCase().includes('cofnij');
      const goBackward = isBackCard || (bwd > 0 && bwd <= 4 && fwd > 30);
      const count = goBackward ? bwd : fwd;
      const dir = goBackward ? -1 : 1;

      const steps: number[] = [];
      for (let i = 1; i <= count; i++) {
        steps.push((startPos + dir * i + 40) % 40);
      }

      const startDelay = rollChanged ? 440 : 140;
      const stepMs = steps.length > 14 ? 85 : 195;
      const timers: number[] = [];

      steps.forEach((tileIdx, idx) => {
        const at = startDelay + idx * stepMs;
        const tid = window.setTimeout(() => {
          visualPositionsRef.current = { ...visualPositionsRef.current, [p.id]: tileIdx };
          setVisualPositions((prev) => ({ ...prev, [p.id]: tileIdx }));
          setHoppingIds((prev) => ({ ...prev, [p.id]: true }));
          setStepTrailTile(tileIdx);

          const hopOff = window.setTimeout(() => {
            setHoppingIds((prev) => ({ ...prev, [p.id]: false }));
          }, Math.min(165, stepMs - 15));
          timers.push(hopOff);

          if (idx === steps.length - 1) {
            if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
            trailTimerRef.current = window.setTimeout(() => {
              setStepTrailTile((curTile) => (curTile === tileIdx ? null : curTile));
            }, 380);
          }
        }, at);
        timers.push(tid);
      });

      playerTimersRef.current[p.id] = timers;
    }
  }, [room.players, room.lastRoll?.id, room.lastCard?.id]);

  useEffect(() => {
    if (room.auction) {
      setAuctionBidInput(room.auction.highestBid + room.auction.minIncrement);
    }
  }, [room.auction?.highestBid, room.auction?.propertyIndex, room.auction?.minIncrement]);

  const playersById = useMemo(() => {
    const m: Record<string, (typeof room.players)[number]> = {};
    for (const p of room.players) m[p.id] = p;
    return m;
  }, [room.players]);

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

  const openTradeWith = (targetId?: string) => {
    const first =
      targetId ?? room.players.find((p) => p.id !== youId && !p.bankrupt)?.id ?? '';
    setTradeTargetId(first);
    setOfferCash(0);
    setRequestCash(0);
    setOfferProps([]);
    setRequestProps([]);
    setOfferGoojf(0);
    setRequestGoojf(0);
    setTradeOpen(true);
  };

  const selectedSpace: MonopolySpaceDef | null =
    selectedSpaceIdx !== null ? map.spaces[selectedSpaceIdx] ?? null : null;

  const pendingBuySpace =
    room.pendingBuyIndex !== null ? map.spaces[room.pendingBuyIndex] ?? null : null;
  const auctionSpace = room.auction ? map.spaces[room.auction.propertyIndex] ?? null : null;
  const isMyAuctionTurn = Boolean(
    room.auction && room.auction.currentBidderId === youId && !isSpectator,
  );
  const isMyDebt = Boolean(room.debt && room.debt.debtorId === youId && !isSpectator);

  const incomingTrades = room.trades.filter((t) => t.toId === youId);
  const myTradableProps = map.spaces.filter((s) => {
    const pr = room.properties[s.index];
    if (!pr || pr.ownerId !== youId) return false;
    if (s.group && MONOPOLY_GROUP_INDICES[s.group].some((i) => (room.properties[i]?.houses ?? 0) > 0)) {
      return false;
    }
    return true;
  });
  const targetPlayer = playersById[tradeTargetId] ?? null;
  const targetTradableProps = targetPlayer
    ? map.spaces.filter((s) => {
        const pr = room.properties[s.index];
        if (!pr || pr.ownerId !== targetPlayer.id) return false;
        if (s.group && MONOPOLY_GROUP_INDICES[s.group].some((i) => (room.properties[i]?.houses ?? 0) > 0)) {
          return false;
        }
        return true;
      })
    : [];

  const winner = room.winnerId ? playersById[room.winnerId] : null;
  const rankedPlayers = [...room.players].sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return computeMonopolyNetWorth(room, b.id) - computeMonopolyNetWorth(room, a.id);
  });

  const lastLogLines = room.log.slice(-4).reverse();

  return (
    <div
      className="min-h-screen text-[#f5efe2]"
      style={{
        background: isRM
          ? 'radial-gradient(circle at top, #0d2b2b 0%, #071318 65%, #040b0e 100%)'
          : room.settings.mapId === 'europa'
          ? 'radial-gradient(circle at top, #172b52 0%, #0c1830 70%, #081122 100%)'
          : 'radial-gradient(circle at top, #1b3828 0%, #0f2118 70%, #0a1711 100%)',
      }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/45 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">{map.badge}</span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-white sm:text-lg">
                Monopoly · {map.name}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                {room.code}
              </span>
            </div>
            <div className="text-[11px] text-white/65">
              Tura {room.turnNumber} · Waluta: {map.currency}
              {isSpectator ? ' · Obserwator' : ''}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 xl:inline-flex"
            title={sidebarOpen ? 'Zwiń panel zasad i banku' : 'Rozwiń panel zasad i banku'}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            )}
            <span>Zasady i Bank</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 xl:hidden"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Zasady i Bank</span>
          </button>
          {!isSpectator && room.status === 'playing' && (
            <button
              type="button"
              onClick={() => openTradeWith()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/20 px-2.5 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-500/30"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wymiana</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dziennik</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('simple')}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/70 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-300"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Dla debili</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRules('full')}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-950/70 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:border-emerald-300"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Instrukcja</span>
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
        <div className="pointer-events-none fixed right-4 top-16 z-40 flex flex-col gap-1.5">
          {reactions.slice(-4).map((r) => (
            <div
              key={r.id}
              className="animate-soft-fade flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1 text-xs font-semibold text-white shadow-lg"
            >
              <span className="text-base">{r.emoji}</span>
              <span>{r.playerName}</span>
            </div>
          ))}
        </div>
      )}

      <main className="mx-auto max-w-[1780px] px-2 py-2.5 sm:px-4">
        {/* PROMINENT PLAYERS BOARD */}
        <section className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {room.players.map((p) => {
            const isTurn = cur?.id === p.id && room.status === 'playing';
            const net = computeMonopolyNetWorth(room, p.id);
            const propCount = Object.values(room.properties).filter(
              (pr) => pr.ownerId === p.id,
            ).length;
            const goojf = p.goojfChance + p.goojfChest;
            return (
              <div
                key={p.id}
                className={`relative rounded-xl border-2 px-3 py-2.5 transition-all ${
                  p.bankrupt
                    ? 'border-white/10 bg-black/35 opacity-50 grayscale'
                    : isTurn
                    ? 'bg-black/65 shadow-xl'
                    : 'border-white/12 bg-black/40 hover:bg-black/50'
                }`}
                style={
                  isTurn && !p.bankrupt
                    ? {
                        borderColor: p.color,
                        boxShadow: `0 0 18px ${p.color}55, inset 0 0 12px ${p.color}22`,
                      }
                    : undefined
                }
              >
                {isTurn && !p.bankrupt && (
                  <span
                    className="absolute -top-2.5 right-2 animate-pulse rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-black shadow"
                    style={{ backgroundColor: p.color }}
                  >
                    TURA
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <MonopolyPawn
                    color={p.color}
                    emoji={p.tokenEmoji}
                    name={p.name}
                    size="md"
                    active={isTurn && !p.bankrupt}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 truncate text-xs font-bold text-white">
                      <span className="truncate">{p.name}</span>
                      {p.id === youId && (
                        <span className="rounded bg-white/15 px-1 text-[9px] text-emerald-300">
                          Ty
                        </span>
                      )}
                    </div>
                    <div
                      className="font-mono text-lg font-extrabold leading-tight tabular-nums"
                      style={{ color: p.bankrupt ? '#94a3b8' : '#fef08a' }}
                    >
                      {p.bankrupt ? 'BANKRUT' : formatMoney(p.cash, map.currency)}
                    </div>
                  </div>
                </div>
                {!p.bankrupt && (
                  <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] text-white/70">
                    <span className="tabular-nums">Netto: <strong className="text-white/95">{formatMoney(net, map.currency)}</strong></span>
                    <span className="tabular-nums">🏠 {propCount}</span>
                  </div>
                )}
                {/* Color group dots */}
                {!p.bankrupt && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {GROUP_ORDER.map((g) => {
                      const idxs = MONOPOLY_GROUP_INDICES[g];
                      const owned = idxs.filter(
                        (i) => room.properties[i]?.ownerId === p.id,
                      ).length;
                      if (owned === 0) return null;
                      const full = owned === idxs.length;
                      return (
                        <span
                          key={g}
                          className={`rounded px-1 text-[10px] font-bold tabular-nums ${
                            full ? 'ring-1 ring-white' : 'opacity-80'
                          }`}
                          style={{
                            backgroundColor: MONOPOLY_GROUP_COLORS[g].hex,
                            color: MONOPOLY_GROUP_COLORS[g].textOnHex,
                          }}
                          title={`${MONOPOLY_GROUP_COLORS[g].label}: ${owned}/${idxs.length}`}
                        >
                          {owned}/{idxs.length}
                        </span>
                      );
                    })}
                    {p.inJail && (
                      <span className="rounded bg-red-600/80 px-1 text-[10px] font-bold text-white">
                        🔒 Paka
                      </span>
                    )}
                    {goojf > 0 && (
                      <span className="rounded bg-emerald-600/80 px-1 text-[10px] font-bold text-white">
                        🎫 ×{goojf}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Incoming Trade Offers Banner */}
        {incomingTrades.length > 0 && (
          <section className="mb-3 space-y-2">
            {incomingTrades.map((t) => {
              const from = playersById[t.fromId];
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-sky-400/60 bg-sky-950/75 px-4 py-3 text-sm"
                >
                  <div>
                    <div className="font-bold text-sky-200">
                      🤝 Oferta wymiany od {from?.name ?? 'Gracz'}
                    </div>
                    <div className="mt-0.5 text-xs text-white/85">
                      Daje:{' '}
                      <strong className="text-emerald-300">
                        {[
                          t.offerCash > 0 ? formatMoney(t.offerCash, map.currency) : null,
                          ...t.offerProps.map((i) => map.spaces[i]?.name),
                          t.offerGoojf > 0 ? `🎫×${t.offerGoojf}` : null,
                        ]
                          .filter(Boolean)
                          .join(', ') || 'nic'}
                      </strong>{' '}
                      · Chce:{' '}
                      <strong className="text-amber-300">
                        {[
                          t.requestCash > 0 ? formatMoney(t.requestCash, map.currency) : null,
                          ...t.requestProps.map((i) => map.spaces[i]?.name),
                          t.requestGoojf > 0 ? `🎫×${t.requestGoojf}` : null,
                        ]
                          .filter(Boolean)
                          .join(', ') || 'nic'}
                      </strong>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'mon:respondTrade', tradeId: t.id, accept: true })}
                      className="rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-[#052e16] hover:bg-emerald-300"
                    >
                      Akceptuj
                    </button>
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'mon:respondTrade', tradeId: t.id, accept: false })}
                      className="rounded-lg bg-red-500/80 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                    >
                      Odrzuć
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Main Workspace: Left Collapsible Rules/Bank + HUGE Board + Right Portfolio & Log */}
        <div
          className={`grid gap-3.5 ${
            sidebarOpen
              ? 'xl:grid-cols-[260px_minmax(0,1fr)_300px]'
              : 'xl:grid-cols-[minmax(0,1fr)_316px]'
          }`}
        >
          {/* LEFT COLLAPSIBLE SIDEBAR (Desktop) */}
          {sidebarOpen && (
            <aside className="hidden xl:block">
              <div className="sticky top-[68px] max-h-[calc(100vh-84px)] overflow-y-auto pr-1">
                <MonopolySidebarPanel
                  room={room}
                  onSelectSpace={(idx) => setSelectedSpaceIdx(idx)}
                  onOpenRules={(mode) => onOpenRules(mode)}
                />
              </div>
            </aside>
          )}

          {/* SQUARE 11x11 MONOPOLY BOARD */}
          <div className="mx-auto w-full max-w-[1040px]">
            <div
              className="grid aspect-square w-full grid-cols-[1.42fr_repeat(9,1fr)_1.42fr] grid-rows-[1.42fr_repeat(9,1fr)_1.42fr] overflow-hidden rounded-2xl border-[5px] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              style={{
                backgroundColor: map.theme.boardBg,
                borderColor: map.theme.centerBorder,
              }}
            >
              {map.spaces.map((space) => {
                const pos = getGridPos(space.index);
                const prop = room.properties[space.index];
                const owner = prop?.ownerId ? playersById[prop.ownerId] : null;
                const occupants = room.players.filter(
                  (p) => !p.bankrupt && (visualPositions[p.id] ?? p.position) === space.index,
                );
                const groupColor = space.group ? MONOPOLY_GROUP_COLORS[space.group] : null;
                const isCorner = pos.side === 'corner';
                const isPending = room.pendingBuyIndex === space.index;
                const isAuctionTarget = room.auction?.propertyIndex === space.index;
                const isStepTrail = stepTrailTile === space.index;
                const isActivePlayerHere = Boolean(
                  cur &&
                    !cur.bankrupt &&
                    room.status === 'playing' &&
                    (visualPositions[cur.id] ?? cur.position) === space.index,
                );

                const bandClass =
                  pos.side === 'bottom'
                    ? 'top-0 inset-x-0 h-[25%] border-b border-black/35'
                    : pos.side === 'top'
                    ? 'bottom-0 inset-x-0 h-[25%] border-t border-black/35'
                    : pos.side === 'left'
                    ? 'right-0 inset-y-0 w-[25%] border-l border-black/35'
                    : pos.side === 'right'
                    ? 'left-0 inset-y-0 w-[25%] border-r border-black/35'
                    : '';

                const visitors =
                  space.index === 10 ? occupants.filter((p) => !p.inJail) : [];
                const prisoners =
                  space.index === 10 ? occupants.filter((p) => p.inJail) : [];

                return (
                  <button
                    key={space.index}
                    type="button"
                    onClick={() => setSelectedSpaceIdx(space.index)}
                    style={{
                      gridRow: pos.row,
                      gridColumn: pos.col,
                      backgroundColor: isCorner
                        ? space.index === 0
                          ? '#145334'
                          : space.index === 30
                          ? '#5f1d28'
                          : space.index === 20
                          ? '#163f63'
                          : map.theme.cornerBg
                        : owner
                        ? `${owner.color}28`
                        : map.theme.tileBg,
                      color: map.theme.tileText,
                      boxShadow: owner
                        ? `inset 0 0 0 2.5px ${owner.color}`
                        : undefined,
                    }}
                    className={`group relative flex flex-col items-center justify-center overflow-visible border border-white/15 p-0.5 text-center transition-all hover:z-30 hover:brightness-115 ${
                      isPending || isAuctionTarget
                        ? 'z-20 ring-2 ring-inset ring-amber-400'
                        : isStepTrail
                        ? 'z-30 ring-2 ring-inset ring-amber-300 brightness-115'
                        : isActivePlayerHere
                        ? 'z-20 ring-2 ring-inset ring-cyan-300'
                        : ''
                    } ${prop?.mortgaged ? 'opacity-60' : ''}`}
                    title={`${space.name}${space.price ? ` (${formatMoney(space.price, map.currency)})` : ''}${owner ? ` · Właściciel: ${owner.name}` : ' · Wolne'}`}
                  >
                    {/* SPECIAL CORNER 10: SPLIT JAIL CELL (Odwiedziny vs Za kratkami) */}
                    {space.index === 10 ? (
                      <div className="relative h-full w-full">
                        {/* Bars cell (top-right inside corner 10) */}
                        <div className="absolute right-0 top-0 flex h-[66%] w-[66%] flex-col items-center justify-center border-b-2 border-l-2 border-black/45 bg-gradient-to-br from-orange-500/90 to-red-700/90 p-0.5 text-white">
                          <span className="text-[7px] font-black uppercase leading-none tracking-tight sm:text-[8px]">
                            W pace
                          </span>
                          <div className="pointer-events-none mt-0.5 flex flex-wrap items-center justify-center gap-0.5">
                            {prisoners.length > 0 ? (
                              prisoners.map((occ) => (
                                <MonopolyPawn
                                  key={occ.id}
                                  color={occ.color}
                                  emoji={occ.tokenEmoji}
                                  name={`${occ.name} (W więzieniu)`}
                                  size="sm"
                                  active={cur?.id === occ.id}
                                  hopping={Boolean(hoppingIds[occ.id])}
                                />
                              ))
                            ) : (
                              <span className="text-base opacity-95 sm:text-xl">🔒</span>
                            )}
                          </div>
                        </div>
                        {/* Visiting walkway (left & bottom L-shape) */}
                        <div className="absolute bottom-0.5 inset-x-0.5 flex items-center justify-between px-0.5 text-[7px] font-extrabold uppercase tracking-tight text-white/90 sm:text-[8.5px]">
                          <span>Odwiedz.</span>
                        </div>
                        {visitors.length > 0 && (
                          <div className="pointer-events-none absolute bottom-3.5 left-0.5 z-30 flex flex-wrap items-center gap-0.5">
                            {visitors.map((occ) => (
                              <MonopolyPawn
                                key={occ.id}
                                color={occ.color}
                                emoji={occ.tokenEmoji}
                                name={`${occ.name} (Odwiedziny)`}
                                size="sm"
                                active={cur?.id === occ.id}
                                hopping={Boolean(hoppingIds[occ.id])}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Color Group Band */}
                        {groupColor && !isCorner && (
                          <div
                            className={`absolute flex items-center justify-center ${bandClass}`}
                            style={{ backgroundColor: groupColor.hex }}
                          >
                            {prop && prop.houses > 0 && (
                              <div
                                className={`flex items-center justify-center gap-[2px] ${
                                  pos.side === 'left' || pos.side === 'right'
                                    ? 'flex-col'
                                    : 'flex-row'
                                }`}
                              >
                                {prop.houses === 5 ? (
                                  <span
                                    className="h-2.5 w-4 rounded-[2px] border border-white bg-red-600 shadow"
                                    title="Hotel"
                                  />
                                ) : (
                                  Array.from({ length: prop.houses }).map((_, hi) => (
                                    <span
                                      key={hi}
                                      className="h-2 w-2 rounded-[2px] border border-white bg-emerald-400 shadow"
                                      title="Domek"
                                    />
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Owner Badge dot */}
                        {owner && (
                          <span
                            className="absolute right-0.5 top-0.5 z-10 h-2.5 w-2.5 rounded-full border border-white shadow"
                            style={{ backgroundColor: owner.color }}
                            title={`Właściciel: ${owner.name}`}
                          />
                        )}

                        {/* Tile Label */}
                        <div
                          className={`flex h-full w-full flex-col items-center justify-between px-0.5 py-0.5 leading-[1.05] ${
                            pos.side === 'bottom'
                              ? 'pt-[28%]'
                              : pos.side === 'top'
                              ? 'pb-[28%]'
                              : pos.side === 'left'
                              ? 'pr-[28%] justify-center'
                              : pos.side === 'right'
                              ? 'pl-[28%] justify-center'
                              : 'justify-center py-1'
                          }`}
                        >
                          {space.icon && (
                            <span
                              className={
                                isCorner
                                  ? 'text-2xl sm:text-3xl'
                                  : space.kind === 'chance'
                                  ? 'inline-flex h-6 w-6 items-center justify-center rounded-md text-sm font-black text-white shadow sm:h-7 sm:w-7 sm:text-base'
                                  : 'text-base sm:text-xl'
                              }
                              style={
                                space.kind === 'chance'
                                  ? { backgroundColor: map.theme.chanceBg }
                                  : undefined
                              }
                            >
                              {space.kind === 'chance' ? '?' : space.icon}
                            </span>
                          )}
                          <span
                            className={`line-clamp-2 font-extrabold tracking-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] ${
                              isCorner
                                ? 'mt-0.5 text-[10px] uppercase sm:text-xs'
                                : 'my-auto text-[8px] sm:text-[10px] lg:text-[10.5px]'
                            }`}
                          >
                            {space.shortName}
                          </span>
                          {space.index === 0 && (
                            <span className="mt-0.5 rounded bg-emerald-500 px-1.5 py-0.5 font-mono text-[8px] font-black text-[#052e16] shadow sm:text-[9.5px]">
                              ← +{map.goBonus}
                            </span>
                          )}
                          {space.price && (
                            <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[8px] font-black text-amber-200 sm:text-[9.5px]">
                              {space.price}
                            </span>
                          )}
                          {space.taxAmount && (
                            <span className="rounded bg-red-600/95 px-1.5 py-0.5 font-mono text-[8px] font-black text-white sm:text-[9.5px]">
                              -{space.taxAmount}
                            </span>
                          )}
                        </div>

                        {/* Mortgaged Badge */}
                        {prop?.mortgaged && (
                          <span className="absolute inset-x-0.5 top-1/2 -translate-y-1/2 rotate-[-14deg] rounded bg-red-700/95 px-0.5 text-[7.5px] font-black text-white shadow">
                            HIP.
                          </span>
                        )}

                        {/* Player Pawns */}
                        {occupants.length > 0 && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0.5 z-30 flex flex-wrap items-center justify-center gap-0.5">
                            {occupants.map((occ) => (
                              <MonopolyPawn
                                key={occ.id}
                                color={occ.color}
                                emoji={occ.tokenEmoji}
                                name={occ.name}
                                size="sm"
                                active={cur?.id === occ.id}
                                hopping={Boolean(hoppingIds[occ.id])}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </button>
                );
              })}

              {/* BOARD CENTER WITH FULL ILLUSTRATED MAP ARTWORK */}
              <div
                className="relative col-start-2 col-end-11 row-start-2 row-end-11 flex flex-col items-center justify-between gap-2 overflow-hidden p-3 sm:p-5"
                style={{
                  backgroundColor: map.theme.centerBg,
                  color: '#f8fafc',
                }}
              >
                {/* Thematic Background Illustration */}
                <img
                  src={MONOPOLY_MAP_IMAGES[room.settings.mapId]}
                  alt={`Mapa ${map.name}`}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at center, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.52) 100%)',
                  }}
                />

                {/* Logo & Decks */}
                <div className="relative z-10 flex w-full items-center justify-between gap-2">
                  <div
                    className="hidden -rotate-6 rounded-xl border-2 border-white/75 px-3 py-2.5 text-center text-[11px] font-extrabold uppercase text-white shadow-xl sm:block"
                    style={{ backgroundColor: map.theme.chestBg }}
                  >
                    <div>{map.chestLabel}</div>
                    <div className="font-mono text-sm opacity-95">{room.chestDeckCount}</div>
                  </div>
                  <div className="mx-auto text-center">
                    <div
                      className="inline-block rounded-xl border-2 px-4 py-1.5 font-display text-xl font-black tracking-wider shadow-xl sm:text-3xl"
                      style={{
                        backgroundColor: map.theme.accent,
                        borderColor: '#fff',
                        color: '#fff',
                      }}
                    >
                      {map.theme.logoTitle}
                    </div>
                    <div className="mt-1 inline-block rounded-full bg-black/60 px-3 py-0.5 text-[11px] font-black tracking-[0.22em] text-amber-200 backdrop-blur-sm sm:text-xs">
                      {map.theme.logoSub}
                    </div>
                  </div>
                  <div
                    className="hidden rotate-6 rounded-xl border-2 border-white/75 px-3 py-2.5 text-center text-[11px] font-extrabold uppercase text-white shadow-xl sm:block"
                    style={{ backgroundColor: map.theme.chanceBg }}
                  >
                    <div>{map.chanceLabel}</div>
                    <div className="font-mono text-sm opacity-95">{room.chanceDeckCount}</div>
                  </div>
                </div>

                {/* Drawn Chance / Community Chest Card */}
                {room.lastCard && (
                  <div
                    className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border-2 bg-white text-slate-900 shadow-2xl"
                    style={{
                      borderColor:
                        room.lastCard.deck === 'chance' ? map.theme.chanceBg : map.theme.chestBg,
                    }}
                  >
                    <div
                      className="flex items-center justify-between px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-white"
                      style={{
                        backgroundColor:
                          room.lastCard.deck === 'chance' ? map.theme.chanceBg : map.theme.chestBg,
                      }}
                    >
                      <span>
                        {room.lastCard.deck === 'chance' ? '❓ ' : '🧰 '}
                        {room.lastCard.deck === 'chance' ? map.chanceLabel : map.chestLabel}
                      </span>
                      <span className="font-bold normal-case opacity-95">
                        {playersById[room.lastCard.playerId]?.name}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 text-center">
                      <div className="text-sm font-black leading-tight text-slate-900 sm:text-base">
                        {room.lastCard.title}
                      </div>
                      <div className="mt-1 text-xs font-medium leading-snug text-slate-700 sm:text-sm">
                        {room.lastCard.text}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3D Tumbling Dice Display */}
                <div className="relative z-10 flex flex-col items-center gap-1.5">
                  <MonopolyDice3D
                    d1={room.lastRoll?.d1 ?? 3}
                    d2={room.lastRoll?.d2 ?? 4}
                    rollId={room.lastRoll?.id ?? 0}
                    isDouble={room.lastRoll?.isDouble}
                    size={64}
                  />
                  {room.lastRoll && (
                    <div
                      className={`rounded-full px-3.5 py-1 text-xs font-extrabold shadow-lg backdrop-blur-sm ${
                        room.lastRoll.isDouble
                          ? 'bg-emerald-400 text-[#052e16]'
                          : 'border border-white/20 bg-black/70 text-amber-100'
                      }`}
                    >
                      {playersById[room.lastRoll.playerId]?.name}: {room.lastRoll.d1}+
                      {room.lastRoll.d2} = {room.lastRoll.sum}
                      {room.lastRoll.isDouble ? ' · DUBLET!' : ''}
                    </div>
                  )}
                </div>

                {/* CENTER ACTION CONSOLE */}
                <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/20 bg-black/80 p-3 text-center text-white shadow-2xl backdrop-blur-md sm:p-4">
                  {/* Auction Panel */}
                  {room.phase === 'auction' && room.auction && auctionSpace ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-amber-300">
                        <Gavel className="h-4 w-4" />
                        Licytacja: {auctionSpace.name}
                      </div>
                      <div className="text-xs text-white/85">
                        Najwyższa oferta:{' '}
                        <strong className="font-mono text-emerald-300">
                          {room.auction.highestBid > 0
                            ? `${formatMoney(room.auction.highestBid, map.currency)} (${playersById[room.auction.highestBidderId ?? '']?.name ?? ''})`
                            : 'brak'}
                        </strong>
                      </div>
                      <div className="text-xs text-white/70">
                        Kolej:{' '}
                        <strong className="text-white">
                          {playersById[room.auction.currentBidderId ?? '']?.name ?? ''}
                        </strong>
                      </div>
                      {isMyAuctionTurn && me && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                          <input
                            type="number"
                            min={room.auction.highestBid + room.auction.minIncrement}
                            max={me.cash}
                            step={10}
                            value={auctionBidInput}
                            onChange={(e) => setAuctionBidInput(Number(e.target.value))}
                            className="w-24 rounded-lg border border-white/25 bg-black/50 px-2 py-1.5 text-center font-mono text-sm font-bold text-white"
                          />
                          <button
                            type="button"
                            disabled={
                              auctionBidInput < room.auction.highestBid + room.auction.minIncrement ||
                              auctionBidInput > me.cash
                            }
                            onClick={() => onSend({ type: 'mon:bid', amount: auctionBidInput })}
                            className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-[#052e16] hover:bg-emerald-300 disabled:opacity-40"
                          >
                            Licytuj
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSend({
                                type: 'mon:bid',
                                amount: room.auction!.highestBid + 50,
                              })
                            }
                            disabled={room.auction.highestBid + 50 > me.cash}
                            className="rounded-lg bg-amber-400/90 px-2.5 py-1.5 text-xs font-bold text-black disabled:opacity-40"
                          >
                            +50
                          </button>
                          <button
                            type="button"
                            onClick={() => onSend({ type: 'mon:bidPass' })}
                            className="rounded-lg bg-red-500/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                          >
                            Pas
                          </button>
                        </div>
                      )}
                    </div>
                  ) : room.phase === 'debt' && room.debt ? (
                    <div className="space-y-2">
                      <div className="text-sm font-bold text-red-300">
                        ⚠️ Dług: {formatMoney(room.debt.amount, map.currency)} ({room.debt.reason})
                      </div>
                      <div className="text-xs text-white/80">
                        {playersById[room.debt.debtorId]?.name} ma gotówki:{' '}
                        <strong className="font-mono text-amber-200">
                          {formatMoney(playersById[room.debt.debtorId]?.cash ?? 0, map.currency)}
                        </strong>
                      </div>
                      {isMyDebt && me && (
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={me.cash < room.debt.amount}
                            onClick={() => onSend({ type: 'mon:payDebt' })}
                            className="rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-[#052e16] disabled:opacity-40"
                          >
                            Spłać dług
                          </button>
                          <button
                            type="button"
                            onClick={() => onSend({ type: 'mon:declareBankruptcy' })}
                            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                          >
                            Ogłoś bankructwo
                          </button>
                          <p className="w-full text-[11px] text-white/65">
                            Sprzedaj domki lub zastaw pola po prawej, aby zebrać gotówkę!
                          </p>
                        </div>
                      )}
                    </div>
                  ) : room.phase === 'decide_buy' && pendingBuySpace ? (
                    <div className="space-y-2">
                      <div className="text-sm font-bold text-amber-200">
                        {pendingBuySpace.name} — {formatMoney(pendingBuySpace.price ?? 0, map.currency)}
                      </div>
                      {isMyTurn && me ? (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            disabled={me.cash < (pendingBuySpace.price ?? 0)}
                            onClick={() => onSend({ type: 'mon:buy' })}
                            className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-bold text-[#052e16] hover:bg-emerald-300 disabled:opacity-40"
                          >
                            Kup ({formatMoney(pendingBuySpace.price ?? 0, map.currency)})
                          </button>
                          <button
                            type="button"
                            onClick={() => onSend({ type: 'mon:declineToAuction' })}
                            className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-black hover:bg-amber-300"
                          >
                            Licytacja
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSpaceIdx(pendingBuySpace.index)}
                            className="rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white/90 hover:bg-white/10"
                          >
                            Karta
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-white/75">
                          Decyduje: <strong>{cur?.name}</strong>...
                        </div>
                      )}
                    </div>
                  ) : isMyTurn && me ? (
                    <div className="space-y-2">
                      {room.phase === 'roll' && (
                        <>
                          {me.inJail && (
                            <div className="rounded-lg border border-red-400/40 bg-red-950/60 px-2.5 py-1.5 text-xs font-bold text-red-200">
                              🔒 W Więzieniu (próba {me.jailTurns + 1}/3) · Wystarczy 1 dublet, aby wyjść!
                            </div>
                          )}
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSend({ type: 'mon:roll' })}
                              className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-[#052e16] shadow-lg hover:bg-emerald-300"
                            >
                              🎲 {me.inJail ? 'Rzuć o dublet' : 'Rzuć kostkami'}
                            </button>
                            {me.inJail && (
                              <>
                                <button
                                  type="button"
                                  disabled={me.cash < map.bailAmount}
                                  onClick={() => onSend({ type: 'mon:payJailBail' })}
                                  className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-black disabled:opacity-40"
                                >
                                  Kaucja {map.bailAmount}
                                </button>
                                {me.goojfChance + me.goojfChest > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => onSend({ type: 'mon:useJailCard' })}
                                    className="rounded-lg bg-sky-400 px-3 py-2 text-xs font-bold text-black"
                                  >
                                    🎫 Wyjdź kartą
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </>
                      )}
                      {room.phase === 'end_turn' && (
                        <button
                          type="button"
                          onClick={() => onSend({ type: 'mon:endTurn' })}
                          className="rounded-xl bg-sky-400 px-6 py-2.5 text-sm font-extrabold text-[#082f49] shadow-lg hover:bg-sky-300"
                        >
                          Zakończ turę →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-white/80">
                      Tura gracza: <strong style={{ color: cur?.color }}>{cur?.name}</strong>
                    </div>
                  )}
                </div>

                {/* Quick Reactions */}
                {!isSpectator && (
                  <div className="relative z-10 flex flex-wrap items-center justify-center gap-1">
                    {MONOPOLY_QUICK_REACTIONS.map((rx) => (
                      <button
                        key={rx.id}
                        type="button"
                        onClick={() => onSend({ type: 'chat:react', reactionId: rx.id })}
                        title={rx.label}
                        className="rounded-lg border border-white/15 bg-black/55 px-2.5 py-1 text-base backdrop-blur-sm transition hover:scale-110 hover:bg-black/75"
                      >
                        {rx.emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: PORTFOLIO + RECENT LOG */}
          <aside className="flex flex-col gap-3">
            {/* Compact Live Log */}
            <div className="rounded-2xl border border-white/12 bg-black/45 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Ostatnie zdarzenia
                </h3>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="text-[11px] font-semibold text-white/70 hover:text-white"
                >
                  Pełny dziennik →
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                {lastLogLines.length === 0 ? (
                  <p className="text-white/50">Rozgrywka rozpoczęta — rzuć kostkami!</p>
                ) : (
                  lastLogLines.map((l) => (
                    <div
                      key={l.id}
                      className={`rounded-lg border-l-2 bg-white/5 px-2.5 py-1.5 leading-snug ${
                        l.tone === 'good'
                          ? 'border-emerald-400 text-emerald-100'
                          : l.tone === 'bad'
                          ? 'border-red-400 text-red-100'
                          : l.tone === 'warn'
                          ? 'border-amber-400 text-amber-100'
                          : l.tone === 'trade'
                          ? 'border-sky-400 text-sky-100'
                          : 'border-white/30 text-white/90'
                      }`}
                    >
                      {l.text}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* My Properties Management */}
            {me && (
              <div className="flex-1 rounded-2xl border border-white/12 bg-black/45 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Twoje nieruchomości
                  </h3>
                  <span className="font-mono text-xs font-bold text-amber-200">
                    {formatMoney(me.cash, map.currency)}
                  </span>
                </div>

                {map.spaces.filter((s) => room.properties[s.index]?.ownerId === me.id).length ===
                0 ? (
                  <p className="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-white/50">
                    Nie masz jeszcze żadnych nieruchomości. Rzuć kostkami i zacznij kupować!
                  </p>
                ) : (
                  <div className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                    {map.spaces
                      .filter((s) => room.properties[s.index]?.ownerId === me.id)
                      .map((space) => {
                        const pr = room.properties[space.index];
                        const gc = space.group ? MONOPOLY_GROUP_COLORS[space.group] : null;
                        const canBuild = canBuildHouseOnSpace(room, me.id, space.index);
                        const canSell = canSellHouseOnSpace(room, me.id, space.index);
                        const canMort = canMortgageSpace(room, me.id, space.index);
                        const fullGroup = space.group
                          ? playerOwnsFullGroup(room, me.id, space.group)
                          : false;
                        return (
                          <div
                            key={space.index}
                            className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 transition ${
                              pr.mortgaged
                                ? 'border-red-500/45 bg-red-950/35 opacity-85'
                                : fullGroup
                                ? 'border-amber-400/50 bg-white/10 shadow-sm'
                                : 'border-white/15 bg-white/8 hover:bg-white/12'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedSpaceIdx(space.index)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className="h-9 w-2.5 shrink-0 rounded-md shadow-inner"
                                style={{
                                  backgroundColor:
                                    gc?.hex ?? (space.kind === 'railroad' ? '#cbd5e1' : '#38bdf8'),
                                }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white sm:text-[13px]">
                                  <span className="truncate">{space.name}</span>
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-white/80">
                                  {pr.mortgaged ? (
                                    <span className="rounded bg-red-600/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      HIPOTEKA · wykup {getUnmortgageCost(space)}
                                    </span>
                                  ) : pr.houses === 5 ? (
                                    <span className="rounded bg-red-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      🏨 HOTEL
                                    </span>
                                  ) : pr.houses > 0 ? (
                                    <span className="rounded bg-emerald-600/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      🏠 {pr.houses}/4 domków
                                    </span>
                                  ) : space.houseCost ? (
                                    <span>Domek: {space.houseCost}</span>
                                  ) : space.kind === 'railroad' ? (
                                    <span>{map.railroadLabel}</span>
                                  ) : (
                                    <span>{map.utilityLabel}</span>
                                  )}
                                  {fullGroup && !pr.mortgaged && (
                                    <span className="rounded bg-amber-400/90 px-1.5 py-0.5 text-[10px] font-black text-black">
                                      ★ MONOPOL
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                              {canBuild && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSend({ type: 'mon:buildHouse', spaceIndex: space.index })
                                  }
                                  className="rounded-lg bg-emerald-400 px-2 py-1.5 text-[11px] font-extrabold text-[#052e16] hover:bg-emerald-300"
                                  title={`Buduj (${space.houseCost})`}
                                >
                                  +🏠
                                </button>
                              )}
                              {canSell && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSend({ type: 'mon:sellHouse', spaceIndex: space.index })
                                  }
                                  className="rounded-lg bg-amber-400 px-2 py-1.5 text-[11px] font-extrabold text-black hover:bg-amber-300"
                                  title="Sprzedaj domek (50%)"
                                >
                                  -🏠
                                </button>
                              )}
                              {canMort && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSend({ type: 'mon:mortgage', spaceIndex: space.index })
                                  }
                                  className="rounded-lg bg-white/15 px-2 py-1.5 text-[11px] font-bold text-white hover:bg-white/25"
                                  title={`Zastaw (+${space.mortgage})`}
                                >
                                  Zast.
                                </button>
                              )}
                              {pr.mortgaged && (
                                <button
                                  type="button"
                                  disabled={me.cash < getUnmortgageCost(space)}
                                  onClick={() =>
                                    onSend({ type: 'mon:unmortgage', spaceIndex: space.index })
                                  }
                                  className="rounded-lg bg-sky-400 px-2 py-1.5 text-[11px] font-bold text-black disabled:opacity-40"
                                >
                                  Wykup
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* TITLE DEED DETAIL MODAL (Classic double-framed card with active rent tier highlight) */}
      {selectedSpace && (() => {
        const spProp = room.properties[selectedSpace.index];
        const spOwnerId = spProp?.ownerId ?? null;
        const spOwner = spOwnerId ? playersById[spOwnerId] : null;
        const spFullGroup = Boolean(
          spOwnerId && selectedSpace.group && playerOwnsFullGroup(room, spOwnerId, selectedSpace.group),
        );
        const spHouses = spProp?.houses ?? 0;
        const spRailroadsOwned = spOwnerId
          ? MONOPOLY_RAILROAD_INDICES.filter((i) => room.properties[i]?.ownerId === spOwnerId).length
          : 0;
        const spUtilitiesOwned = spOwnerId
          ? MONOPOLY_UTILITY_INDICES.filter((i) => room.properties[i]?.ownerId === spOwnerId).length
          : 0;
        const isMort = Boolean(spProp?.mortgaged);
        const rowCls = (active: boolean) =>
          `flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm ${
            active && !isMort
              ? 'bg-emerald-200 font-black text-emerald-950 ring-2 ring-emerald-600'
              : 'border-b border-black/10 text-[#1a1f1c]'
          }`;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setSelectedSpaceIdx(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl border-4 border-[#1f2937] bg-[#fcf9f2] p-2.5 text-[#1a1f1c] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="overflow-hidden rounded-xl border-2 border-[#1f2937]/75 bg-white">
                <div
                  className="flex items-start justify-between px-5 py-4"
                  style={{
                    backgroundColor: selectedSpace.group
                      ? MONOPOLY_GROUP_COLORS[selectedSpace.group].hex
                      : selectedSpace.kind === 'railroad'
                      ? '#334155'
                      : selectedSpace.kind === 'utility'
                      ? '#0284c7'
                      : '#1f2937',
                    color: selectedSpace.group
                      ? MONOPOLY_GROUP_COLORS[selectedSpace.group].textOnHex
                      : '#fff',
                  }}
                >
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-[0.18em] opacity-90">
                      Akt własności · Pole #{selectedSpace.index}
                    </div>
                    <h3 className="mt-0.5 font-display text-2xl font-black leading-tight">
                      {selectedSpace.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSpaceIdx(null)}
                    className="rounded-lg bg-black/20 p-1.5 hover:bg-black/35"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-3.5 p-5">
                  {selectedSpace.kind === 'street' && selectedSpace.rent && (
                    <div className="space-y-1">
                      <div className={rowCls(Boolean(spOwnerId && !spFullGroup && spHouses === 0))}>
                        <span>Czynsz podstawowy</span>
                        <strong className="font-mono">{formatMoney(selectedSpace.rent[0], map.currency)}</strong>
                      </div>
                      <div className={rowCls(Boolean(spOwnerId && spFullGroup && spHouses === 0))}>
                        <span>Pełny kolor (2× bez domków)</span>
                        <strong className="font-mono">{formatMoney(selectedSpace.rent[0] * 2, map.currency)}</strong>
                      </div>
                      {[1, 2, 3, 4].map((h) => (
                        <div key={h} className={rowCls(Boolean(spOwnerId && spHouses === h))}>
                          <span>
                            Z {h} {h === 1 ? 'domkiem' : 'domkami'}
                          </span>
                          <strong className="font-mono">{formatMoney(selectedSpace.rent![h], map.currency)}</strong>
                        </div>
                      ))}
                      <div className={rowCls(Boolean(spOwnerId && spHouses === 5))}>
                        <span className="font-extrabold text-red-700">Z HOTELEM 🏨</span>
                        <strong className="font-mono text-red-700">
                          {formatMoney(selectedSpace.rent[5], map.currency)}
                        </strong>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-2.5 text-center text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Domek</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.houseCost ?? 0, map.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Hipoteka</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.mortgage ?? 0, map.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Wykup</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(getUnmortgageCost(selectedSpace), map.currency)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedSpace.kind === 'railroad' && (
                    <div className="space-y-1">
                      {[1, 2, 3, 4].map((n) => (
                        <div key={n} className={rowCls(spRailroadsOwned === n)}>
                          <span>Gdy masz {n} {map.railroadLabel}</span>
                          <strong className="font-mono">
                            {formatMoney(25 * Math.pow(2, n - 1), map.currency)}
                          </strong>
                        </div>
                      ))}
                      <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-2.5 text-center text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Cena</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.price ?? 0, map.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Hipoteka</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.mortgage ?? 0, map.currency)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedSpace.kind === 'utility' && (
                    <div className="space-y-1">
                      <div className={rowCls(spUtilitiesOwned === 1)}>
                        <span>1 zakład</span>
                        <strong>4× suma oczek kostek</strong>
                      </div>
                      <div className={rowCls(spUtilitiesOwned === 2)}>
                        <span>2 zakłady</span>
                        <strong>10× suma oczek kostek</strong>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-2.5 text-center text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Cena</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.price ?? 0, map.currency)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Hipoteka</div>
                          <div className="font-mono text-sm font-black text-slate-900">
                            {formatMoney(selectedSpace.mortgage ?? 0, map.currency)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedSpace.taxAmount && (
                    <p className="rounded-xl bg-red-50 p-3 text-center text-sm font-extrabold text-red-700">
                      Opłata podatkowa: {formatMoney(selectedSpace.taxAmount, map.currency)}
                    </p>
                  )}

                  {spProp && (
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        {spOwner && (
                          <MonopolyPawn
                            color={spOwner.color}
                            emoji={spOwner.tokenEmoji}
                            name={spOwner.name}
                            size="xs"
                          />
                        )}
                        <span>
                          Właściciel:{' '}
                          <strong className="font-black">
                            {spOwner ? spOwner.name : 'Bank (wolne do kupna)'}
                          </strong>
                        </span>
                      </div>
                      {isMort && (
                        <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">
                          HIPOTEKA
                        </span>
                      )}
                    </div>
                  )}

                  {me && spProp?.ownerId === me.id && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {canBuildHouseOnSpace(room, me.id, selectedSpace.index) && (
                        <button
                          type="button"
                          onClick={() =>
                            onSend({ type: 'mon:buildHouse', spaceIndex: selectedSpace.index })
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-500"
                        >
                          <Hammer className="h-4 w-4" />
                          Buduj ({selectedSpace.houseCost})
                        </button>
                      )}
                      {canSellHouseOnSpace(room, me.id, selectedSpace.index) && (
                        <button
                          type="button"
                          onClick={() =>
                            onSend({ type: 'mon:sellHouse', spaceIndex: selectedSpace.index })
                          }
                          className="flex-1 rounded-xl bg-amber-500 px-3.5 py-2.5 text-sm font-extrabold text-black hover:bg-amber-400"
                        >
                          Sprzedaj domek
                        </button>
                      )}
                      {canMortgageSpace(room, me.id, selectedSpace.index) && (
                        <button
                          type="button"
                          onClick={() =>
                            onSend({ type: 'mon:mortgage', spaceIndex: selectedSpace.index })
                          }
                          className="flex-1 rounded-xl bg-slate-700 px-3.5 py-2.5 text-sm font-extrabold text-white hover:bg-slate-600"
                        >
                          Zastaw (+{selectedSpace.mortgage})
                        </button>
                      )}
                      {isMort && (
                        <button
                          type="button"
                          disabled={me.cash < getUnmortgageCost(selectedSpace)}
                          onClick={() =>
                            onSend({ type: 'mon:unmortgage', spaceIndex: selectedSpace.index })
                          }
                          className="flex-1 rounded-xl bg-sky-600 px-3.5 py-2.5 text-sm font-extrabold text-white disabled:opacity-40"
                        >
                          Wykup ({getUnmortgageCost(selectedSpace)})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TRADE COMPOSER MODAL */}
      {tradeOpen && me && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setTradeOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-sky-400/35 bg-[#102124] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <h3 className="flex items-center gap-2 font-display text-xl font-bold text-sky-200">
                <ArrowLeftRight className="h-5 w-5" />
                Zaproponuj wymianę
              </h3>
              <button
                type="button"
                onClick={() => setTradeOpen(false)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto p-5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-white/80">Wybierz gracza:</label>
                <div className="flex flex-wrap gap-2">
                  {room.players
                    .filter((p) => p.id !== me.id && !p.bankrupt)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setTradeTargetId(p.id);
                          setRequestProps([]);
                          setRequestCash(0);
                          setRequestGoojf(0);
                        }}
                        className={`rounded-lg border px-3 py-1.5 font-bold ${
                          tradeTargetId === p.id
                            ? 'border-sky-400 bg-sky-500/25 text-white'
                            : 'border-white/15 bg-black/25 text-white/75'
                        }`}
                      >
                        {p.tokenEmoji} {p.name} ({formatMoney(p.cash, map.currency)})
                      </button>
                    ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-950/30 p-3">
                  <div className="font-bold text-emerald-300">Ty dajesz</div>
                  <label className="block">
                    Gotówka (max {me.cash})
                    <input
                      type="number"
                      min={0}
                      max={me.cash}
                      value={offerCash}
                      onChange={(e) => setOfferCash(Math.max(0, Math.min(me.cash, Number(e.target.value))))}
                      className="mt-1 w-full rounded bg-black/40 px-2 py-1 font-mono text-white"
                    />
                  </label>
                  {me.goojfChance + me.goojfChest > 0 && (
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={offerGoojf > 0}
                        onChange={(e) => setOfferGoojf(e.target.checked ? 1 : 0)}
                      />
                      Karta Wyjścia z więzienia
                    </label>
                  )}
                  <div className="space-y-1">
                    {myTradableProps.map((sp) => {
                      const active = offerProps.includes(sp.index);
                      return (
                        <button
                          key={sp.index}
                          type="button"
                          onClick={() =>
                            setOfferProps((prev) =>
                              active ? prev.filter((x) => x !== sp.index) : [...prev, sp.index],
                            )
                          }
                          className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left ${
                            active ? 'bg-emerald-500/40 ring-1 ring-emerald-300' : 'bg-black/30'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-sm"
                            style={{
                              backgroundColor: sp.group ? MONOPOLY_GROUP_COLORS[sp.group].hex : '#94a3b8',
                            }}
                          />
                          <span className="truncate">{sp.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-amber-400/25 bg-amber-950/30 p-3">
                  <div className="font-bold text-amber-300">
                    Chcesz od {targetPlayer?.name ?? '...'}
                  </div>
                  <label className="block">
                    Gotówka (max {targetPlayer?.cash ?? 0})
                    <input
                      type="number"
                      min={0}
                      max={targetPlayer?.cash ?? 0}
                      value={requestCash}
                      onChange={(e) =>
                        setRequestCash(
                          Math.max(0, Math.min(targetPlayer?.cash ?? 0, Number(e.target.value))),
                        )
                      }
                      className="mt-1 w-full rounded bg-black/40 px-2 py-1 font-mono text-white"
                    />
                  </label>
                  {targetPlayer && targetPlayer.goojfChance + targetPlayer.goojfChest > 0 && (
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={requestGoojf > 0}
                        onChange={(e) => setRequestGoojf(e.target.checked ? 1 : 0)}
                      />
                      Karta Wyjścia z więzienia
                    </label>
                  )}
                  <div className="space-y-1">
                    {targetTradableProps.map((sp) => {
                      const active = requestProps.includes(sp.index);
                      return (
                        <button
                          key={sp.index}
                          type="button"
                          onClick={() =>
                            setRequestProps((prev) =>
                              active ? prev.filter((x) => x !== sp.index) : [...prev, sp.index],
                            )
                          }
                          className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left ${
                            active ? 'bg-amber-500/40 ring-1 ring-amber-300' : 'bg-black/30'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-sm"
                            style={{
                              backgroundColor: sp.group ? MONOPOLY_GROUP_COLORS[sp.group].hex : '#94a3b8',
                            }}
                          />
                          <span className="truncate">{sp.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTradeOpen(false)}
                  className="rounded-lg bg-white/10 px-4 py-2 font-bold text-white"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  disabled={!tradeTargetId}
                  onClick={() => {
                    onSend({
                      type: 'mon:proposeTrade',
                      toId: tradeTargetId,
                      offerCash,
                      requestCash,
                      offerProps,
                      requestProps,
                      offerGoojf,
                      requestGoojf,
                    });
                    setTradeOpen(false);
                  }}
                  className="rounded-lg bg-sky-400 px-5 py-2 font-bold text-[#082f49] hover:bg-sky-300 disabled:opacity-40"
                >
                  Wyślij ofertę
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY */}
      {room.status === 'finished' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/70 bg-[#12241f] p-6 text-center shadow-2xl">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-2 font-display text-3xl font-bold text-amber-200">
              {winner?.name ?? 'Koniec gry'} wygrywa!
            </h2>
            <p className="mt-1 text-xs text-white/70">Końcowy ranking majątku netto ({map.name})</p>
            <div className="mt-4 space-y-2 text-left text-sm">
              {rankedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl bg-black/35 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-amber-300">#{idx + 1}</span>
                    <MonopolyPawn color={p.color} emoji={p.tokenEmoji} name={p.name} size="sm" />
                    <span className="font-bold text-white">{p.name}</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-300">
                    {p.bankrupt
                      ? 'Bankrut'
                      : formatMoney(computeMonopolyNetWorth(room, p.id), map.currency)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-center gap-3">
              {me?.isHost && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'game:restart' })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-[#052e16] hover:bg-emerald-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  Zagraj ponownie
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

      {/* Mobile Left Rules & Bank Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex xl:hidden">
          <aside className="h-full w-full max-w-[320px] overflow-y-auto border-r border-white/15 bg-[#0f1f1b] p-3.5 shadow-2xl">
            <MonopolySidebarPanel
              room={room}
              onSelectSpace={(idx) => {
                setSelectedSpaceIdx(idx);
                setMobileSidebarOpen(false);
              }}
              onOpenRules={(mode) => {
                setMobileSidebarOpen(false);
                onOpenRules(mode);
              }}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          </aside>
          <button
            type="button"
            aria-label="Zamknij panel"
            onClick={() => setMobileSidebarOpen(false)}
            className="flex-1 bg-black/55 backdrop-blur-[2px]"
          />
        </div>
      )}

      {/* Slide-over Log & Chat Drawer */}
      <TableDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={drawerEntries}
        reactions={MONOPOLY_QUICK_REACTIONS}
        isSpectator={isSpectator}
        accentHex={map.theme.accent}
        panelBg="#101f1b"
        headerBg="#0b1714"
        borderColor="rgba(255,255,255,0.12)"
        onSendChat={(text) => onSend({ type: 'chat:send', text })}
        onReact={(reactionId) => onSend({ type: 'chat:react', reactionId })}
        getEntryClass={(type) =>
          `rounded-lg border-l-2 px-3 py-2 text-sm leading-snug ${
            type === 'good'
              ? 'border-emerald-400 bg-emerald-950/45 text-emerald-100'
              : type === 'bad'
              ? 'border-red-400 bg-red-950/45 text-red-100'
              : type === 'warn'
              ? 'border-amber-400 bg-amber-950/45 text-amber-100'
              : type === 'trade'
              ? 'border-sky-400 bg-sky-950/45 text-sky-100'
              : type === 'chat'
              ? 'border-purple-400 bg-white/8 text-white'
              : 'border-white/25 bg-black/25 text-white/90'
          }`
        }
      />
    </div>
  );
};
