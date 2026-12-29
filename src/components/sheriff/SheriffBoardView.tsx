import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coins,
  Crown,
  Layers,
  MessageSquare,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  SHERIFF_GOODS,
  SHERIFF_LEGAL_GOODS,
  SHERIFF_QUICK_REACTIONS,
  SheriffClientMessage,
  SheriffLegalGoodId,
  SheriffReactionBroadcast,
  SheriffReactionId,
  SheriffRoomState,
} from '../../../shared/sheriffTypes';
import {
  SheriffBagVisual,
  SheriffGoodArtwork,
  SheriffGoodCard,
  SheriffMajorityTracker,
} from './SheriffVisuals';
import { TableDrawer } from '../TableDrawer';

interface SheriffBoardViewProps {
  room: SheriffRoomState;
  youId: string;
  isSpectator: boolean;
  reactions: SheriffReactionBroadcast[];
  onSend: (msg: SheriffClientMessage) => void;
  onReact: (id: SheriffReactionId) => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

const PHASE_STEPS: { id: 'market' | 'load_bag' | 'inspect'; label: string }[] = [
  { id: 'market', label: '1. Targ' },
  { id: 'load_bag', label: '2. Pakowanie' },
  { id: 'inspect', label: '3. Kontrola' },
];

export const SheriffBoardView: React.FC<SheriffBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  reactions,
  onSend,
  onReact,
  onLeave,
  onOpenRules,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'log' | 'chat'>('log');
  const [selectedBagCards, setSelectedBagCards] = useState<string[]>([]);
  const [declaredGood, setDeclaredGood] = useState<SheriffLegalGoodId>('apples');
  const [bribeGold, setBribeGold] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (room.phase === 'load_bag') {
      setSelectedBagCards([]);
      setBribeGold(0);
    }
  }, [room.phase, room.roundNumber]);

  const you = room.players.find((p) => p.id === youId);
  const opponents = room.players.filter((p) => p.id !== youId);
  const isHost = Boolean(you?.isHost);
  const sheriff = room.players[room.sheriffIndex];
  const isSheriff = !isSpectator && sheriff?.id === youId;
  const remainingSeconds =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - nowMs) / 1000))
      : null;

  const currentBag = room.phase === 'inspect' ? room.bags[room.inspectQueueIndex] : null;
  const currentBagOwner = currentBag
    ? room.players.find((p) => p.id === currentBag.ownerId)
    : null;

  const lastEvent = [...room.log].reverse().find((l) => l.type !== 'chat') ?? null;

  const toggleBagCard = (cardId: string) => {
    setSelectedBagCards((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 5) return prev;
      return [...prev, cardId];
    });
  };

  const leftTop = room.discardLeft[room.discardLeft.length - 1] ?? null;
  const rightTop = room.discardRight[room.discardRight.length - 1] ?? null;

  const winner = room.players.find((p) => p.id === room.winnerId);
  const sortedByScore = [...room.players].sort((a, b) => b.score - a.score);

  const openDrawer = (tab: 'log' | 'chat') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const canDraw =
    room.phase === 'market' && !isSheriff && !you?.marketDone && (you?.hand.length ?? 6) < 6;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#2c1c10_0%,#17100a_60%,#100a06_100%)] text-[#f6ede0]">
      {/* Slim Header */}
      <header className="sticky top-0 z-30 border-b border-[#d9a43c]/20 bg-[#20150d]/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#d9c8b4] hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Wyjdź</span>
            </button>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#f0c365]" />
              <span className="font-display text-base font-bold text-[#fcf6ec]">
                Szeryf z Nottingham
              </span>
              <span className="font-mono text-xs font-bold text-[#f0c365]">{room.code}</span>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#d6c2ab] md:flex">
              <span>
                Runda {room.roundNumber}/{room.totalRounds}
              </span>
              <span>·</span>
              <span className="text-[#fde047]">Szeryf: {sheriff?.name ?? '—'}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {remainingSeconds !== null && room.status === 'playing' && (
              <span
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                  remainingSeconds <= 15
                    ? 'bg-[#7f1d1d] text-[#fecaca]'
                    : 'bg-[#332216] text-[#f0c365]'
                }`}
              >
                {remainingSeconds}s
              </span>
            )}
            <button
              type="button"
              onClick={() => openDrawer('chat')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d9a43c]/25 bg-[#2a1d13] px-2.5 py-1.5 text-xs font-semibold hover:bg-[#3a281a]"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#f0c365]" />
              <span className="hidden sm:inline">Dziennik i czat</span>
            </button>
            {isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:togglePause' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d9a43c]/25 bg-[#2a1d13] px-2.5 py-1.5 text-xs font-semibold"
              >
                {room.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{room.paused ? 'Wznów' : 'Pauza'}</span>
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:restart' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d9a43c]/25 bg-[#2a1d13] px-2.5 py-1.5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Od nowa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d9a43c]/30 bg-[#2a1d13] px-2.5 py-1.5 text-xs font-semibold text-[#f0c365]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Instrukcja</span>
            </button>
          </div>
        </div>
      </header>

      {reactions.length > 0 && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-1.5">
          {reactions.slice(-3).map((rx) => (
            <div
              key={rx.id}
              className="flex items-center gap-2 rounded-full border border-[#d9a43c]/40 bg-[#2a1d13]/95 px-4 py-1.5 text-xs font-semibold shadow-xl"
            >
              <span className="text-base">{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span className="text-[#fcf6ec]">{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      <TableDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={room.log}
        reactions={SHERIFF_QUICK_REACTIONS}
        isSpectator={isSpectator}
        accentHex="#f0c365"
        panelBg="#21160e"
        headerBg="#2a1d13"
        borderColor="rgba(217,164,60,0.2)"
        onSendChat={(text) => onSend({ type: 'chat:send', text })}
        onReact={(id) => onReact(id as SheriffReactionId)}
        initialTab={drawerTab}
        getEntryClass={(type) =>
          `rounded-lg px-2.5 py-1.5 leading-snug ${
            type === 'inspect_caught'
              ? 'bg-[#421518] text-[#fecaca]'
              : type === 'inspect_honest'
                ? 'bg-[#123320] text-[#bbf7d0]'
                : type === 'bribe'
                  ? 'bg-[#3d2b0d] text-[#fef08a]'
                  : type === 'win'
                    ? 'bg-[#3f2c0f] font-bold text-[#fde08d]'
                    : 'bg-[#170f09] text-[#e7d8c5]'
          }`
        }
      />

      <main className="mx-auto max-w-[1480px] space-y-4 px-4 py-4">
        {/* 3-Step Visual Phase Stepper + Last Event */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d9a43c]/25 bg-[#241810] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {PHASE_STEPS.map((step, idx) => {
              const active = room.phase === step.id;
              return (
                <React.Fragment key={step.id}>
                  <span
                    className={`rounded-xl px-3 py-1 text-xs font-black tracking-wide transition ${
                      active
                        ? 'bg-[#d9a43c] text-[#1c1208] shadow'
                        : 'bg-black/25 text-[#a99681]'
                    }`}
                  >
                    {step.label}
                  </span>
                  {idx < PHASE_STEPS.length - 1 && (
                    <span className="text-xs text-[#6f5d4b]">→</span>
                  )}
                </React.Fragment>
              );
            })}
            <span className="ml-1 hidden text-xs text-[#e6d6c3] lg:inline">
              {room.phase === 'market' &&
                (isSheriff
                  ? 'Obserwuj, co kupcy dobierają ze stosów.'
                  : 'Odrzuć niechciane karty na L/P i dobierz do 6.')}
              {room.phase === 'load_bag' &&
                (isSheriff
                  ? 'Kupcy pakują i pieczętują worki...'
                  : 'Kliknij 1–5 kart poniżej, zadeklaruj towar i zapieczętuj worek.')}
              {room.phase === 'inspect' &&
                `Kontrola: worek gracza ${currentBagOwner?.name ?? '—'}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {room.lastInspectionBanner && room.status === 'playing' && (
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  room.lastInspectionBanner.outcome === 'caught'
                    ? 'bg-[#7f1d1d] text-[#fecaca]'
                    : room.lastInspectionBanner.outcome === 'honest'
                      ? 'bg-[#14532d] text-[#bbf7d0]'
                      : 'bg-[#3b2912] text-[#fde68a]'
                }`}
              >
                {room.lastInspectionBanner.merchantName}:{' '}
                {room.lastInspectionBanner.outcome === 'pass' && 'przepuszczony'}
                {room.lastInspectionBanner.outcome === 'bribe' &&
                  `łapówka ${room.lastInspectionBanner.bribeGold}g`}
                {room.lastInspectionBanner.outcome === 'honest' &&
                  `UCZCIWY (+${room.lastInspectionBanner.penaltyPaid}g)`}
                {room.lastInspectionBanner.outcome === 'caught' &&
                  `PRZYŁAPANY (-${room.lastInspectionBanner.penaltyPaid}g)`}
              </span>
            )}
            {lastEvent && !room.lastInspectionBanner && (
              <button
                type="button"
                onClick={() => openDrawer('log')}
                className="truncate max-w-xs text-xs text-[#cbb8a3] hover:text-white"
              >
                {lastEvent.message}
              </button>
            )}
          </div>
        </section>

        {/* Finished Banner */}
        {room.status === 'finished' && (
          <section className="rounded-2xl border border-[#facc15]/50 bg-gradient-to-r from-[#3e2810] via-[#2b1a10] to-[#3e2810] p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-9 w-9 text-[#facc15]" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#fcf6ec]">
                    Najbogatszy kupiec: {winner?.name ?? '—'}!
                  </h2>
                  <p className="text-sm text-[#e9d9c6]">{room.winReason}</p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'game:restart' })}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d9a43c] px-5 py-2.5 text-sm font-bold text-[#1c1208] hover:bg-[#e8b44e]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Zagraj ponownie</span>
                </button>
              )}
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {sortedByScore.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#d9a43c]/30 bg-[#1a110b]/85 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-[#fcf6ec]">
                    <span>
                      {idx + 1}. {p.name}
                    </span>
                    <span className="font-mono text-base text-[#facc15]">{p.score}g</span>
                  </div>
                  {p.scoreBreakdown && (
                    <div className="mt-1 space-y-0.5 text-[11px] text-[#d6c2ab]">
                      <p>
                        Gotówka: {p.scoreBreakdown.cash}g · Legalne: {p.scoreBreakdown.legalValue}g
                      </p>
                      <p>
                        Kontrabanda: {p.scoreBreakdown.contrabandValue}g · Bonusy:{' '}
                        {p.scoreBreakdown.kingQueenBonus}g
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CONTEXTUAL CENTER STAGE: Shows what actually matters right now DIRECTLY above your hand */}
        {room.phase === 'market' && (
          <section className="rounded-2xl border border-[#d9a43c]/25 bg-[#23170f] p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 grid-cols-3 gap-3">
                {/* Left Discard */}
                <div className="flex flex-col items-center rounded-xl border border-[#d9a43c]/20 bg-black/25 p-2.5">
                  <span className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#cbb8a3]">
                    ← Lewy stos
                  </span>
                  {leftTop ? (
                    <div className="w-28 sm:w-32">
                      <SheriffGoodCard goodId={leftTop.goodId} compact />
                    </div>
                  ) : (
                    <div className="flex h-24 w-28 items-center justify-center rounded-xl border-2 border-dashed border-[#d9a43c]/20 text-[11px] text-[#917d68]">
                      Pusty
                    </div>
                  )}
                  {canDraw && leftTop && (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'shf:drawCard', source: 'left' })}
                      className="mt-2 w-full rounded-lg bg-[#d9a43c] py-1.5 text-xs font-bold text-[#1c1208] hover:bg-[#e8b44e]"
                    >
                      Dobierz ←
                    </button>
                  )}
                </div>

                {/* Deck */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#d9a43c]/30 bg-[#2c1d12] p-2.5">
                  <span className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#fde08d]">
                    Talia towarów
                  </span>
                  <div className="flex h-24 w-20 flex-col items-center justify-center rounded-xl border-2 border-[#f0c365]/60 bg-gradient-to-br from-[#5c2c16] to-[#2e150a] shadow-xl">
                    <Layers className="h-6 w-6 text-[#f0c365]" />
                    <span className="mt-1 font-mono text-sm font-black text-[#fef08a]">
                      {room.deckCount}
                    </span>
                  </div>
                  {canDraw && (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'shf:drawCard', source: 'deck' })}
                      className="mt-2 w-full rounded-lg bg-[#16a34a] py-1.5 text-xs font-bold text-white hover:bg-[#22c55e]"
                    >
                      Dobierz z talii
                    </button>
                  )}
                </div>

                {/* Right Discard */}
                <div className="flex flex-col items-center rounded-xl border border-[#d9a43c]/20 bg-black/25 p-2.5">
                  <span className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#cbb8a3]">
                    Prawy stos →
                  </span>
                  {rightTop ? (
                    <div className="w-28 sm:w-32">
                      <SheriffGoodCard goodId={rightTop.goodId} compact />
                    </div>
                  ) : (
                    <div className="flex h-24 w-28 items-center justify-center rounded-xl border-2 border-dashed border-[#d9a43c]/20 text-[11px] text-[#917d68]">
                      Pusty
                    </div>
                  )}
                  {canDraw && rightTop && (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'shf:drawCard', source: 'right' })}
                      className="mt-2 w-full rounded-lg bg-[#d9a43c] py-1.5 text-xs font-bold text-[#1c1208] hover:bg-[#e8b44e]"
                    >
                      Dobierz →
                    </button>
                  )}
                </div>
              </div>

              {/* Action Side Panel */}
              {!isSpectator && !isSheriff && !you?.marketDone && (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#22c55e]/40 bg-[#13291b] p-4 text-center lg:w-64">
                  <p className="font-mono text-2xl font-black text-[#86efac]">
                    {you?.hand.length ?? 0}/6
                  </p>
                  <p className="text-xs text-[#d6f3e0]">
                    Odrzuć niechciane karty przyciskami <strong>← L</strong> / <strong>P →</strong>{' '}
                    i dobierz brakujące ze stosów lub talii.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'shf:finishMarket' })}
                    className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#22c55e] py-2.5 text-xs font-bold text-[#052e16] hover:bg-[#4ade80]"
                  >
                    <Check className="h-4 w-4" />
                    <span>Zakończ wymianę</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Phase 2: Interactive Bag Packing Console right above Hand */}
        {room.phase === 'load_bag' && !isSpectator && !isSheriff && !you?.bagReady && (
          <section className="rounded-2xl border-2 border-[#d9a43c]/60 bg-[#2a1d13] p-4 shadow-2xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <SheriffBagVisual declaredGood={declaredGood} count={selectedBagCards.length} />
                <div>
                  <h2 className="font-display text-xl font-bold text-[#fde08d]">
                    Spakuj worek ({selectedBagCards.length}/5 kart)
                  </h2>
                  <p className="text-xs text-[#dfd0bc]">
                    Kliknij 1–5 kart w ręce poniżej, wybierz deklarację i opcjonalną łapówkę.
                  </p>
                  {/* Visual Legal Good Selector Chips instead of raw select dropdown */}
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {SHERIFF_LEGAL_GOODS.map((gid) => {
                      const g = SHERIFF_GOODS[gid];
                      const active = declaredGood === gid;
                      return (
                        <button
                          key={gid}
                          type="button"
                          onClick={() => setDeclaredGood(gid)}
                          className={`flex items-center gap-1.5 overflow-hidden rounded-xl border-2 pr-2.5 text-xs font-bold transition ${
                            active
                              ? 'border-[#facc15] bg-[#3f2c10] text-[#fef08a] shadow-lg'
                              : 'border-white/15 bg-black/30 text-[#dfd0bc] hover:border-white/35'
                          }`}
                        >
                          <div className="h-7 w-7 overflow-hidden">
                            <SheriffGoodArtwork goodId={gid} className="h-full w-full object-cover" />
                          </div>
                          <span>{g.pluralName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
                <div className="flex items-center gap-2 rounded-xl border border-[#d9a43c]/25 bg-[#160f0a] px-2.5 py-1.5 text-xs">
                  <Coins className="h-4 w-4 text-[#facc15]" />
                  <span className="text-[#dfd0bc]">Łapówka:</span>
                  <button
                    type="button"
                    onClick={() => setBribeGold((v) => Math.max(0, v - 1))}
                    className="rounded bg-white/10 p-1 hover:bg-white/20"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm font-black text-[#fde047]">
                    {bribeGold}g
                  </span>
                  <button
                    type="button"
                    onClick={() => setBribeGold((v) => Math.min(you?.gold ?? 0, v + 1))}
                    className="rounded bg-white/10 p-1 hover:bg-white/20"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={selectedBagCards.length < 1 || selectedBagCards.length > 5}
                  onClick={() =>
                    onSend({
                      type: 'shf:sealBag',
                      cardIds: selectedBagCards,
                      declaredGood,
                      bribeGold,
                    })
                  }
                  className="rounded-xl bg-[#d9a43c] px-6 py-2.5 text-sm font-bold text-[#1c1208] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#e8b44e] disabled:opacity-40"
                >
                  Zapieczętuj ({selectedBagCards.length}× {SHERIFF_GOODS[declaredGood].name})
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Phase 3: Dramatic City Gate Inspection Spotlight */}
        {room.phase === 'inspect' && currentBag && currentBagOwner && (
          <section className="rounded-2xl border-2 border-[#facc15]/70 bg-[#2d1e12] p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <SheriffBagVisual
                  declaredGood={currentBag.declaredGood}
                  count={currentBag.cardCount}
                />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#fcf6ec]">
                    Bramka miejska — worek: {currentBagOwner.name}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#f5deb3]">
                    Deklaruje:{' '}
                    <strong className="text-[#fde047]">
                      {currentBag.cardCount}× {SHERIFF_GOODS[currentBag.declaredGood].pluralName}
                    </strong>
                    {currentBag.bribeGold > 0 && (
                      <span className="ml-2 rounded bg-[#854d0e] px-2.5 py-0.5 text-xs font-bold text-[#fef08a]">
                        Proponuje łapówkę: {currentBag.bribeGold}g
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {isSheriff ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'shf:sheriffPass' })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#16a34a]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Przepuść</span>
                  </button>
                  {currentBag.bribeGold > 0 && (
                    <button
                      type="button"
                      onClick={() => onSend({ type: 'shf:sheriffAcceptBribe' })}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#ca8a04] px-5 py-3 text-sm font-bold text-[#1c1208] shadow-lg hover:bg-[#eab308]"
                    >
                      <Coins className="h-4 w-4" />
                      <span>Weź {currentBag.bribeGold}g</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'shf:sheriffInspect' })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#b91c1c] px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#dc2626]"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    <span>Otwórz i sprawdź!</span>
                  </button>
                </div>
              ) : currentBagOwner.id === youId ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#e6d6c3]">Zmień łapówkę:</span>
                  <input
                    type="number"
                    min={0}
                    max={you?.gold ?? 0}
                    value={bribeGold}
                    onChange={(e) => setBribeGold(Math.max(0, Number(e.target.value)))}
                    className="w-16 rounded-lg border border-[#d9a43c]/35 bg-[#160f0a] px-2 py-1.5 font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'shf:updateBribe', bribeGold })}
                    className="rounded-lg bg-[#d9a43c] px-3.5 py-1.5 font-bold text-[#1c1208]"
                  >
                    Zaproponuj
                  </button>
                </div>
              ) : (
                <span className="text-sm italic text-[#cbb8a3]">
                  Czekamy na decyzję Szeryfa...
                </span>
              )}
            </div>
          </section>
        )}

        {/* YOUR MERCHANT DESK: Hand + Your own Stall right together */}
        {!isSpectator && you && (
          <section
            className={`rounded-2xl border-2 p-4 shadow-xl ${
              isSheriff ? 'border-[#facc15]/55 bg-[#2a1d12]' : 'border-[#22c55e]/45 bg-[#18211a]'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-lg font-bold text-[#fcf6ec]">
                  {isSheriff ? 'Twoja ręka (jesteś Szeryfem)' : `Twoja ręka (${you.hand.length}/6)`}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#38270d] px-2.5 py-1 font-mono text-xs font-black text-[#fde08d]">
                  <Coins className="h-3.5 w-3.5" /> {you.gold}g
                </span>
                {/* Inline mini stall counters so you know what you collect while choosing cards */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {SHERIFF_LEGAL_GOODS.map((gid) => (
                    <div
                      key={gid}
                      title={`${SHERIFF_GOODS[gid].pluralName}: ${you.legalStall[gid]}`}
                      className="flex items-center gap-1 overflow-hidden rounded-lg border border-white/15 bg-black/30 pr-2"
                    >
                      <div className="h-6 w-6 overflow-hidden">
                        <SheriffGoodArtwork goodId={gid} className="h-full w-full object-cover" />
                      </div>
                      <span className="font-mono text-xs font-black text-[#fcf6ec]">
                        {you.legalStall[gid]}
                      </span>
                    </div>
                  ))}
                  <div
                    title={`Kontrabanda: ${you.contrabandCount}`}
                    className="flex items-center gap-1 rounded-lg border border-[#ef4444]/45 bg-[#3d1418] px-2 py-0.5 text-xs font-black text-[#fecaca]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span className="font-mono">{you.contrabandCount}</span>
                  </div>
                </div>
              </div>
              <span className="text-xs text-[#cbb8a3]">
                {room.phase === 'load_bag' && !isSheriff && !you.bagReady
                  ? 'Klikaj karty, aby włożyć je do worka'
                  : room.phase === 'market' && !isSheriff && !you.marketDone
                    ? 'Użyj przycisków ← L / P → na karcie, by ją odrzucić'
                    : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {you.hand.map((card) => {
                const selected = selectedBagCards.includes(card.id);
                const selectableForBag = room.phase === 'load_bag' && !isSheriff && !you.bagReady;
                const canDiscard =
                  room.phase === 'market' && !isSheriff && !you.marketDone && you.hand.length > 1;
                return (
                  <SheriffGoodCard
                    key={card.id}
                    goodId={card.goodId}
                    selected={selected}
                    onClick={selectableForBag ? () => toggleBagCard(card.id) : undefined}
                    footer={
                      canDiscard ? (
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSend({ type: 'shf:discardCard', cardId: card.id, pile: 'left' });
                            }}
                            className="rounded bg-[#291a10] py-1 text-[10px] font-bold text-[#f6ede0] hover:bg-[#422a1a]"
                          >
                            ← L
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSend({ type: 'shf:discardCard', cardId: card.id, pile: 'right' });
                            }}
                            className="rounded bg-[#291a10] py-1 text-[10px] font-bold text-[#f6ede0] hover:bg-[#422a1a]"
                          >
                            P →
                          </button>
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* King & Queen Majority + Opponents' Stalls neatly grouped below */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#cbb8a3]">
              Stoiska rywali i wyścig o tytuł Króla / Królowej
            </h3>
          </div>
          <SheriffMajorityTracker players={room.players} />
          <div
            className={`grid gap-3 ${
              opponents.length <= 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {opponents.map((p) => {
              const isPShf = sheriff?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-3.5 ${
                    isPShf
                      ? 'border-[#facc15] bg-[#2f2113] ring-1 ring-[#facc15]/40'
                      : 'border-[#d9a43c]/18 bg-[#22160f]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        style={{ backgroundColor: p.color }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#141008]"
                      >
                        {p.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#fcf6ec]">
                            {p.name}
                          </span>
                          {isPShf && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#ca8a04] px-1.5 py-0.5 text-[10px] font-black text-[#1c1208]">
                              <Crown className="h-3 w-3" /> SZERYF
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#cbb8a3]">
                          Karty: {p.handCount} ·{' '}
                          {room.phase === 'market' && !isPShf
                            ? p.marketDone
                              ? 'Targ gotowy'
                              : 'Wymienia...'
                            : room.phase === 'load_bag' && !isPShf
                              ? p.bagReady
                                ? 'Worek gotowy'
                                : 'Pakuje worek...'
                              : isPShf
                                ? 'Na bramce'
                                : 'Stoisko'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#38270d] px-2.5 py-1 font-mono text-xs font-black text-[#fde08d]">
                      <Coins className="h-3.5 w-3.5" /> {p.gold}g
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-5 gap-1.5 text-center text-[10px]">
                    {SHERIFF_LEGAL_GOODS.map((gid) => {
                      const g = SHERIFF_GOODS[gid];
                      return (
                        <div
                          key={gid}
                          style={{ borderColor: `${g.borderHex}66`, backgroundColor: '#17100b' }}
                          className="flex flex-col items-center overflow-hidden rounded-lg border pb-1"
                          title={g.pluralName}
                        >
                          <div className="h-7 w-full overflow-hidden">
                            <SheriffGoodArtwork goodId={gid} className="h-full w-full object-cover" />
                          </div>
                          <p className="mt-0.5 font-mono text-xs font-black text-[#fcf6ec]">
                            {p.legalStall[gid]}
                          </p>
                        </div>
                      );
                    })}
                    <div
                      className="flex flex-col items-center justify-between overflow-hidden rounded-lg border border-[#ef4444]/55 bg-[#3d1418] p-1"
                      title="Kontrabanda (zakryta)"
                    >
                      <ShieldAlert className="mt-1 h-4 w-4 text-[#fca5a5]" />
                      <p className="font-mono text-xs font-black text-[#fef2f2]">
                        {p.contrabandCount}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
