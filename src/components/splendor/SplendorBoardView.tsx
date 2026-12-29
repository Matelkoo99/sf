import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Crown,
  Layers,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SPLENDOR_GEM_COLORS,
  SPLENDOR_GEM_META,
  SPLENDOR_QUICK_REACTIONS,
  SPLENDOR_TOKEN_COLORS,
  SplendorGemColor,
  SplendorReactionBroadcast,
  SplendorReactionId,
  SplendorRoomState,
  SplendorTokenBag,
  createEmptyTokens,
  totalTokens,
} from '../../../shared/splendorTypes';
import {
  GemChipDisc,
  GemIcon,
  SplendorCardTile,
  SplendorNobleTile,
} from './SplendorVisuals';

interface SplendorBoardViewProps {
  room: SplendorRoomState;
  youId: string;
  isSpectator: boolean;
  muted: boolean;
  reactions: SplendorReactionBroadcast[];
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onTogglePause: () => void;
  onTakeThree: (colors: SplendorGemColor[]) => void;
  onTakeTwo: (color: SplendorGemColor) => void;
  onReserveBoard: (level: 1 | 2 | 3, cardId: string) => void;
  onReserveDeck: (level: 1 | 2 | 3) => void;
  onBuyBoard: (level: 1 | 2 | 3, cardId: string) => void;
  onBuyReserved: (cardId: string) => void;
  onDiscardTokens: (tokens: Partial<SplendorTokenBag>) => void;
  onChooseNoble: (nobleId: string) => void;
  onRestart: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (reactionId: SplendorReactionId) => void;
}

export const SplendorBoardView: React.FC<SplendorBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  muted,
  reactions,
  onToggleMute,
  onOpenRules,
  onLeave,
  onTogglePause,
  onTakeThree,
  onTakeTwo,
  onReserveBoard,
  onReserveDeck,
  onBuyBoard,
  onBuyReserved,
  onDiscardTokens,
  onChooseNoble,
  onRestart,
  onSendChat,
  onSendReaction,
}) => {
  const [now, setNow] = useState(Date.now());
  const [selectedGems, setSelectedGems] = useState<SplendorGemColor[]>([]);
  const [discardBag, setDiscardBag] = useState<SplendorTokenBag>(createEmptyTokens());
  const [chatText, setChatText] = useState('');
  const [sideTab, setSideTab] = useState<'log' | 'chat'>('log');
  const [rxMenuOpen, setRxMenuOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const you = room.players.find((p) => p.id === youId);
  const activePlayer = room.players[room.currentTurnIndex] ?? null;
  const isHost = Boolean(you?.isHost);
  const isYourTurn = Boolean(you && activePlayer?.id === youId && !isSpectator);
  const canAct = isYourTurn && room.status === 'playing' && room.phase === 'action' && !room.paused;
  const canReserveMore = Boolean(you && you.reservedCount < 3);

  useEffect(() => {
    setSelectedGems([]);
    setDiscardBag(createEmptyTokens());
  }, [room.turnNumber, room.phase]);

  const availRegularColors = useMemo(
    () => SPLENDOR_GEM_COLORS.filter((c) => room.bank[c] > 0),
    [room.bank],
  );
  const maxSelectableDifferent = Math.min(3, availRegularColors.length);

  const turnSecondsLeft =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - now) / 1000))
      : null;

  const winner = room.winnerId ? room.players.find((p) => p.id === room.winnerId) : null;
  const rankings = useMemo(
    () =>
      [...room.players].sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (a.purchasedCards.length !== b.purchasedCards.length) {
          return a.purchasedCards.length - b.purchasedCards.length;
        }
        return b.nobles.length - a.nobles.length;
      }),
    [room.players],
  );

  const handleToggleGem = (color: SplendorGemColor) => {
    if (!canAct) return;
    if (room.bank[color] <= 0) return;

    setSelectedGems((prev) => {
      if (prev.length === 1 && prev[0] === color && room.bank[color] >= 4) {
        return [color, color];
      }
      if (prev.length === 2 && prev[0] === color && prev[1] === color) {
        return [];
      }
      if (prev.includes(color)) {
        return prev.filter((c) => c !== color);
      }
      if (prev.length === 2 && prev[0] === prev[1]) {
        return [color];
      }
      if (prev.length >= 3) return prev;
      return [...prev, color];
    });
  };

  const isTakeTwoSelected =
    selectedGems.length === 2 && selectedGems[0] === selectedGems[1];
  const isTakeThreeValid =
    !isTakeTwoSelected &&
    selectedGems.length > 0 &&
    selectedGems.length === maxSelectableDifferent;

  const handleConfirmGems = () => {
    if (isTakeTwoSelected) {
      onTakeTwo(selectedGems[0]);
      setSelectedGems([]);
    } else if (isTakeThreeValid) {
      onTakeThree(selectedGems);
      setSelectedGems([]);
    }
  };

  const excessTokens = you ? Math.max(0, totalTokens(you.tokens) - 10) : 0;
  const discardSelectedSum = totalTokens(discardBag);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatText.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setChatText('');
  };

  const tierLabels: Record<1 | 2 | 3, { roman: string; badge: string; deckBg: string; dotColor: string; dots: number }> = {
    3: { roman: 'III', badge: '3–5 pkt', deckBg: 'from-[#224570] via-[#152d4b] to-[#0c1a2e]', dotColor: '#60a5fa', dots: 3 },
    2: { roman: 'II', badge: '1–3 pkt', deckBg: 'from-[#70521c] via-[#4a3410] to-[#261a07]', dotColor: '#fbbf24', dots: 2 },
    1: { roman: 'I', badge: '0–1 pkt', deckBg: 'from-[#1a5942] via-[#10382a] to-[#081f17]', dotColor: '#34d399', dots: 1 },
  };

  const chatEntries = useMemo(() => room.log.filter((l) => l.type === 'chat'), [room.log]);

  return (
    <div
      className="min-h-screen text-[#f4ede2]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, #2a2140 0%, #151221 48%, #0b0912 100%)',
      }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4af63]/20 bg-[#141020]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#d4cad8] transition-colors hover:bg-white/8 hover:text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Wyjdź</span>
            </button>
            <div className="hidden items-center gap-2 text-sm font-bold text-[#fcf7ec] sm:flex truncate">
              <span className="font-display text-base text-[#f0c775]">Splendor</span>
              <span className="text-[#5d556b]">·</span>
              <span className="font-mono text-xs text-[#e7dccb]">{room.code}</span>
              <span className="text-[#5d556b]">·</span>
              <span className="text-xs font-medium text-[#b9afc4] tabular-nums">
                Tura {room.turnNumber} · Cel {room.settings.targetPoints} pkt
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            {room.status === 'finished' && winner ? (
              <span className="flex items-center gap-1.5 text-[#fde047]">
                <Crown className="h-4 w-4" />
                <span>Zwycięzca: {winner.name} ({winner.points} pkt)</span>
              </span>
            ) : room.paused ? (
              <span className="text-[#fbbf24]">Gra wstrzymana</span>
            ) : activePlayer ? (
              <div className="flex items-center gap-2 rounded-full border border-[#d4af63]/25 bg-[#1f1930] px-3.5 py-1">
                <span
                  style={{ backgroundColor: activePlayer.color }}
                  className="h-2.5 w-2.5 rounded-full shadow"
                />
                <span>
                  {activePlayer.id === youId ? 'Twoja tura' : `Tura: ${activePlayer.name}`}
                </span>
                {room.finalRoundTriggeredBy && (
                  <span className="rounded bg-[#dc2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Finał!
                  </span>
                )}
                {turnSecondsLeft !== null && (
                  <span className="font-mono text-xs text-[#f0c775] tabular-nums">
                    {turnSecondsLeft}s
                  </span>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setRxMenuOpen((v) => !v)}
                className="rounded-lg border border-[#d4af63]/25 bg-[#201a30] px-2.5 py-1.5 text-xs font-semibold hover:border-[#d4a138]"
              >
                💎 Reakcje
              </button>
              {rxMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 flex gap-1.5 rounded-xl border border-[#d4af63]/30 bg-[#1f192e] p-2 shadow-2xl">
                  {SPLENDOR_QUICK_REACTIONS.map((rx) => (
                    <button
                      key={rx.id}
                      type="button"
                      onClick={() => {
                        onSendReaction(rx.id);
                        setRxMenuOpen(false);
                      }}
                      title={rx.label}
                      className="rounded-lg px-2 py-1 text-lg transition-transform hover:scale-125 hover:bg-white/10"
                    >
                      {rx.emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={onTogglePause}
                className="rounded-lg border border-[#d4af63]/25 bg-[#201a30] p-1.5 hover:border-[#d4a138]"
                title={room.paused ? 'Wznów' : 'Wstrzymaj'}
              >
                {room.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-lg border border-[#d4af63]/25 bg-[#201a30] p-1.5 hover:border-[#d4a138]"
              title={muted ? 'Włącz dźwięk' : 'Wycisz'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af63]/35 bg-[#241d34] px-3 py-1.5 text-xs font-semibold text-[#f0c775] hover:border-[#e5c278]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Instrukcja</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating reaction toasts */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed right-4 top-16 z-40 flex flex-col gap-1.5">
          {reactions.map((rx) => (
            <div
              key={rx.id}
              className="flex items-center gap-2 rounded-xl border border-[#d4af63]/35 bg-[#1e1a2b]/95 px-3 py-1.5 text-xs font-bold shadow-xl"
            >
              <span className="text-base">{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span>{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      <main className="mx-auto max-w-[1480px] px-4 py-5">
        {/* Victory Banner */}
        {room.status === 'finished' && winner && (
          <section className="mb-5 rounded-2xl border-2 border-[#facc15]/60 bg-gradient-to-br from-[#332714] via-[#1c1628] to-[#120f1c] p-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#facc15]/20 text-[#facc15]">
                  <Crown className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#f0c775]">
                    Koniec gry · Wyniki końcowe
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#fcf7ec]">
                    {winner.name} wygrywa partię!
                  </h2>
                  <p className="text-xs text-[#d6cadb]">{room.winReason}</p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d4a138] px-5 py-2.5 text-sm font-bold text-[#1a1305] hover:bg-[#e5b349]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Zagraj ponownie</span>
                </button>
              )}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {rankings.map((p, idx) => (
                <div
                  key={p.id}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    idx === 0
                      ? 'border-[#facc15]/60 bg-[#352811]'
                      : 'border-[#d4af63]/16 bg-[#13111d]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-[#fcf7ec]">
                    <span>
                      {idx + 1}. {p.name}
                    </span>
                    <span className="font-mono text-[#fde047] tabular-nums">{p.points} pkt</span>
                  </div>
                  <p className="mt-0.5 text-[#bfb5c9] tabular-nums">
                    Karty: {p.purchasedCards.length} · Arystokraci: {p.nobles.length}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Phase Prompt for Choose Noble */}
        {room.phase === 'choose_noble' && isYourTurn && (
          <div className="mb-5 rounded-xl border-2 border-[#fde047] bg-[#36280f] px-4 py-3 text-sm font-bold text-[#fef08a] shadow-xl">
            Spełniasz wymagania kilku arystokratów! Kliknij poniżej płytkę, którą wybierasz (+3 pkt).
          </div>
        )}

        {/* Main Tabletop Layout */}
        <div className="grid gap-5 xl:grid-cols-12">
          {/* Left 9 cols: Velvet Mat (Nobles -> Market -> Chip Bank -> Reserved Hand) */}
          <div className="space-y-4 xl:col-span-9">
            {/* Nobles Row (Centered Crest Strip) */}
            <section className="rounded-2xl border border-[#d4af63]/22 bg-gradient-to-b from-[#1f192d]/95 to-[#161221]/95 p-4 shadow-xl">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-[#f0c775]">
                  <Crown className="h-4 w-4" />
                  <span>Arystokraci na dworze ({room.nobles.length})</span>
                </h3>
                <span className="text-[11px] text-[#bbb1c5]">
                  +3 pkt automatycznie za same stałe karty rozwoju
                </span>
              </div>
              {room.nobles.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#9c92a6]">
                  Wszyscy arystokraci złożyli już wizytę kupcom.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {room.nobles.map((n) => {
                    const eligible =
                      isYourTurn &&
                      room.phase === 'choose_noble' &&
                      room.eligibleNobleIds.includes(n.id);
                    return (
                      <SplendorNobleTile
                        key={n.id}
                        noble={n}
                        playerBonuses={you?.bonuses}
                        eligible={eligible}
                        onChoose={eligible ? () => onChooseNoble(n.id) : undefined}
                      />
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3-Tier Market Velvet Table */}
            <section className="space-y-3 rounded-2xl border border-[#d4af63]/24 bg-gradient-to-b from-[#162129]/85 via-[#141724]/92 to-[#13101e]/95 p-4 shadow-2xl">
              {([3, 2, 1] as const).map((level) => {
                const tInfo = tierLabels[level];
                const deckCount = room.deckCounts[level];
                return (
                  <div key={level} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                    {/* Ornamental Deck Stack */}
                    <button
                      type="button"
                      disabled={!canAct || !canReserveMore || deckCount === 0}
                      onClick={() => onReserveDeck(level)}
                      className={`group relative flex min-h-[182px] flex-col items-center justify-between overflow-hidden rounded-2xl border-2 border-[#d4af63]/35 bg-gradient-to-br ${tInfo.deckBg} p-3 text-center shadow-lg transition-all duration-200 ${
                        canAct && canReserveMore && deckCount > 0
                          ? 'cursor-pointer hover:-translate-y-1 hover:border-[#fde047] hover:shadow-xl'
                          : 'cursor-default opacity-80'
                      }`}
                    >
                      {/* Inner brass filigree frame */}
                      <div className="pointer-events-none absolute inset-2 rounded-xl border border-[#f0c775]/20" />

                      <div className="relative flex flex-col items-center gap-1 pt-1">
                        <span className="font-display text-lg font-black tracking-widest text-[#f0c775]">
                          {tInfo.roman}
                        </span>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: tInfo.dots }).map((_, i) => (
                            <span
                              key={i}
                              style={{ backgroundColor: tInfo.dotColor }}
                              className="h-2 w-2 rounded-full shadow"
                            />
                          ))}
                        </div>
                      </div>

                      <div className="relative flex flex-col items-center">
                        <Layers className="h-6 w-6 text-white/75" />
                        <span className="mt-1 font-mono text-3xl font-black leading-none text-white tabular-nums">
                          {deckCount}
                        </span>
                        <span className="mt-1 text-[10px] font-medium text-white/70">
                          {tInfo.badge}
                        </span>
                      </div>

                      <span className="relative rounded-md bg-black/30 px-2 py-0.5 text-[10px] font-bold text-[#fde047]">
                        {canAct && canReserveMore && deckCount > 0
                          ? 'Rez. w ciemno +1🪙'
                          : 'Stos'}
                      </span>
                    </button>

                    {/* 4 Face-Up Market Cards */}
                    {room.board[level].map((card) => (
                      <SplendorCardTile
                        key={card.id}
                        card={card}
                        playerTokens={you?.tokens}
                        playerBonuses={you?.bonuses}
                        canAct={canAct}
                        canReserve={canReserveMore}
                        onBuy={() => onBuyBoard(level, card.id)}
                        onReserve={() => onReserveBoard(level, card.id)}
                      />
                    ))}
                  </div>
                );
              })}
            </section>

            {/* Casino Poker-Chip Gem Bank Rail */}
            <section className="rounded-2xl border-2 border-[#a8823c]/40 bg-gradient-to-r from-[#211812] via-[#191522] to-[#211812] p-4 shadow-2xl">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold tracking-wide text-[#f0c775]">
                    Bank żetonów klejnotów
                  </h3>
                  <p className="text-[11px] text-[#cbbec9]">
                    {canAct
                      ? 'Wybierz 3 różne kolory lub kliknij jeden kolor 2× (jeśli w stosie są min. 4 sztuki).'
                      : activePlayer
                      ? `Ruch wykonuje: ${activePlayer.name}`
                      : ''}
                  </p>
                </div>

                {canAct && selectedGems.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGems([])}
                      className="rounded-lg border border-white/15 bg-black/25 px-3 py-1.5 text-xs font-semibold text-[#e6dceb] hover:bg-white/10"
                    >
                      Wyczyść
                    </button>
                    <button
                      type="button"
                      disabled={!isTakeTwoSelected && !isTakeThreeValid}
                      onClick={handleConfirmGems}
                      className="rounded-lg bg-[#d4a138] px-4 py-1.5 text-xs font-extrabold text-[#1a1305] shadow hover:bg-[#e8b84f] disabled:opacity-45"
                    >
                      {isTakeTwoSelected
                        ? `Weź 2× ${SPLENDOR_GEM_META[selectedGems[0]].shortLabel}`
                        : `Weź ${selectedGems.length}/${maxSelectableDifferent} różnych`}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {SPLENDOR_TOKEN_COLORS.map((col) => {
                  const meta = SPLENDOR_GEM_META[col];
                  const count = room.bank[col];
                  const selectedCount =
                    col === 'gold' ? 0 : selectedGems.filter((c) => c === col).length;
                  const canPick = col !== 'gold' && canAct && count > 0;
                  const canDouble = col !== 'gold' && canAct && count >= 4;

                  return (
                    <button
                      key={col}
                      type="button"
                      disabled={!canPick}
                      onClick={() => col !== 'gold' && handleToggleGem(col)}
                      className={`group relative flex flex-col items-center rounded-2xl border px-2 py-3 transition-all duration-150 ${
                        selectedCount > 0
                          ? 'border-[#fde047] bg-[#2e2412] shadow-lg ring-2 ring-[#fde047]/65 -translate-y-1'
                          : 'border-[#d4af63]/16 bg-black/25'
                      } ${
                        canPick
                          ? 'cursor-pointer hover:-translate-y-1 hover:border-[#f0c775]/60 hover:bg-[#221c2c]'
                          : 'cursor-default opacity-80'
                      }`}
                    >
                      {selectedCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#fde047] font-mono text-xs font-black text-[#1a1305] shadow-md">
                          +{selectedCount}
                        </span>
                      )}

                      <div className="relative">
                        <GemChipDisc color={col} size="md" />
                        <span className="absolute -bottom-1 -right-1 flex h-6 min-w-[24px] items-center justify-center rounded-full border border-[#d4af63]/65 bg-[#0e0c14] px-1 font-mono text-xs font-black text-[#fcf7ec] shadow tabular-nums">
                          {count}
                        </span>
                      </div>

                      <span className="mt-2.5 text-[11px] font-bold text-[#f3ece0]">
                        {meta.label.split(' ')[0]}
                      </span>
                      {col === 'gold' ? (
                        <span className="text-[9.5px] font-medium text-[#facc15]/85">Za rezerwację</span>
                      ) : canDouble ? (
                        <span className="text-[9.5px] font-semibold text-[#4ade80]">można 2×</span>
                      ) : (
                        <span className="text-[9.5px] text-[#7c728a]">tylko 1×</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Your Reserved Cards Tray (Always 3 fixed slots!) */}
            {!isSpectator && you && (
              <section className="rounded-2xl border border-[#d4af63]/22 bg-[#161221]/95 p-4 shadow-xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#f0c775]">
                    Twoja ręka · Zarezerwowane karty ({you.reservedCards.length} / 3)
                  </h3>
                  <span className="text-xs text-[#b9afc4]">
                    Twoje żetony:{' '}
                    <strong className={totalTokens(you.tokens) > 10 ? 'text-[#f87171]' : 'text-[#fcf7ec]'}>
                      {totalTokens(you.tokens)} / 10
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[0, 1, 2].map((slotIdx) => {
                    const card = you.reservedCards[slotIdx];
                    if (card) {
                      return (
                        <SplendorCardTile
                          key={card.id}
                          card={card}
                          playerTokens={you.tokens}
                          playerBonuses={you.bonuses}
                          canAct={canAct}
                          isReserved
                          compact
                          onBuy={() => onBuyReserved(card.id)}
                        />
                      );
                    }
                    return (
                      <div
                        key={`empty-${slotIdx}`}
                        className="flex min-h-[144px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d4af63]/18 bg-black/20 p-4 text-center"
                      >
                        <span className="text-xs font-semibold text-[#817791]">
                          Wolne miejsce ({slotIdx + 1}/3)
                        </span>
                        <span className="mt-1 text-[10.5px] text-[#665e73]">
                          Kliknij „Rez.” lub talię (+1🪙)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right 3 cols: Players Summary + Tabbed Log/Chat */}
          <aside className="flex flex-col gap-4 xl:col-span-3">
            <section className="space-y-2.5 rounded-2xl border border-[#d4af63]/22 bg-[#161221]/95 p-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#d4af63]/15 pb-2">
                <h3 className="font-display text-base font-bold text-[#fcf7ec]">Kupcy</h3>
                <span className="text-[10.5px] text-[#a59ab2]">Cel: {room.settings.targetPoints} pkt</span>
              </div>

              {room.players.map((p, idx) => {
                const isTurn = room.status === 'playing' && idx === room.currentTurnIndex;
                const tCount = totalTokens(p.tokens);
                return (
                  <div
                    key={p.id}
                    style={{
                      borderColor: isTurn ? p.color : 'rgba(212,175,99,0.16)',
                    }}
                    className={`rounded-xl border-2 p-2.5 transition-all ${
                      isTurn ? 'bg-[#251e37] shadow-lg' : 'bg-[#100d18]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{ backgroundColor: p.color }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#141008] shadow"
                        >
                          {p.isBot ? <Bot className="h-3.5 w-3.5" /> : p.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#fcf7ec]">
                            {p.name} {p.id === youId ? '(Ty)' : ''}
                          </p>
                          <p className="text-[10px] text-[#b4a9c0] tabular-nums">
                            {p.purchasedCards.length} kart · {p.reservedCount}/3 rez · {tCount}/10 żet.
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-display text-2xl font-black leading-none text-[#fde047] tabular-nums">
                          {p.points}
                        </p>
                        <p className="text-[9.5px] text-[#cfc5d8]">pkt</p>
                      </div>
                    </div>

                    {/* Visual miniature stack: colored card bonus on top, round chip count below */}
                    <div className="mt-2.5 grid grid-cols-6 gap-1 text-center">
                      {SPLENDOR_TOKEN_COLORS.map((col) => {
                        const meta = SPLENDOR_GEM_META[col];
                        const tok = p.tokens[col];
                        const bon = col === 'gold' ? null : p.bonuses[col];
                        return (
                          <div
                            key={col}
                            className="flex flex-col items-center gap-1 rounded-lg bg-black/30 py-1"
                            title={`${meta.label}: ${tok} żetonów${bon !== null ? `, ${bon} stałych kart` : ''}`}
                          >
                            {bon !== null ? (
                              <span
                                style={{
                                  backgroundColor: bon > 0 ? meta.fillHex : 'transparent',
                                  borderColor: meta.borderHex,
                                  color: bon > 0 ? meta.textHex : '#756b82',
                                }}
                                className="flex h-5 w-4 items-center justify-center rounded-[3px] border font-mono text-[10px] font-black shadow-sm tabular-nums"
                              >
                                {bon}
                              </span>
                            ) : (
                              <GemIcon color="gold" className="h-4.5 w-4.5" />
                            )}
                            <span
                              style={{
                                borderColor: tok > 0 ? meta.borderHex : 'transparent',
                              }}
                              className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border font-mono text-[10px] font-bold tabular-nums ${
                                tok > 0 ? 'bg-white/10 text-[#fcf7ec]' : 'text-[#554e60]'
                              }`}
                            >
                              {tok}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {p.nobles.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-semibold text-[#fde047]">
                        {p.nobles.map((n) => (
                          <span
                            key={n.id}
                            className="inline-flex items-center gap-1 rounded bg-[#362811] px-1.5 py-0.5"
                          >
                            <Crown className="h-2.5 w-2.5" />
                            {n.name.split(' ')[0]}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <p className="text-[10px] leading-snug text-[#968ba3]">
                Góra = stałe karty (zniżka) · Dół = żetony w ręce.
              </p>
            </section>

            {/* Compact Tabbed Log / Chat */}
            <section className="flex flex-1 flex-col rounded-2xl border border-[#d4af63]/22 bg-[#161221]/95 p-4 shadow-xl">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => setSideTab('log')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                    sideTab === 'log' ? 'bg-[#2a223f] text-[#fcf7ec]' : 'text-[#a59ab2]'
                  }`}
                >
                  <ScrollText className="h-3.5 w-3.5" />
                  <span>Przebieg</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab('chat')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                    sideTab === 'chat' ? 'bg-[#2a223f] text-[#fcf7ec]' : 'text-[#a59ab2]'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Czat ({chatEntries.length})</span>
                </button>
              </div>

              <div className="mt-3 max-h-[260px] flex-1 space-y-1.5 overflow-y-auto pr-1">
                {(sideTab === 'log' ? room.log : chatEntries).map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-xl px-2.5 py-1.5 text-[11.5px] leading-snug ${
                      entry.type === 'noble'
                        ? 'bg-[#362811] text-[#fef08a]'
                        : entry.type === 'buy'
                        ? 'bg-[#122e21] text-[#bbf7d0]'
                        : entry.type === 'reserve'
                        ? 'bg-[#2a2138] text-[#e9d5ff]'
                        : entry.type === 'win'
                        ? 'bg-[#3d2e0f] text-[#fef08a]'
                        : entry.type === 'chat'
                        ? 'bg-[#231e33] text-[#f4ede2]'
                        : 'bg-black/25 text-[#cfc5d6]'
                    }`}
                  >
                    {entry.playerName && entry.type === 'chat' && (
                      <span
                        style={{ color: entry.playerColor ?? '#f0c775' }}
                        className="mr-1 font-bold"
                      >
                        {entry.playerName}:
                      </span>
                    )}
                    <span>{entry.message}</span>
                  </div>
                ))}
                {sideTab === 'chat' && chatEntries.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#837991]">Brak wiadomości.</p>
                )}
              </div>

              <form
                onSubmit={handleChatSubmit}
                className="mt-3 flex gap-2 border-t border-[#d4af63]/14 pt-3"
              >
                <input
                  type="text"
                  maxLength={180}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Napisz..."
                  className="min-w-0 flex-1 rounded-xl border border-[#d4af63]/25 bg-[#0e0c16] px-3 py-2 text-xs text-[#fcf7ec] placeholder-[#797086] outline-none focus:border-[#d4a138]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#d4a138] px-3 py-2 text-[#1a1305] hover:bg-[#e5b349]"
                  aria-label="Wyślij"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>
          </aside>
        </div>
      </main>

      {/* Modal: Mandatory Discard Excess Tokens (>10 limit) */}
      {room.phase === 'discard_tokens' && isYourTurn && you && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#facc15] bg-[#1e1a2b] p-6 text-[#fcf7ec] shadow-2xl">
            <h2 className="font-display text-xl font-bold text-[#fde047]">
              Limit 10 żetonów przekroczony!
            </h2>
            <p className="mt-1 text-xs text-[#d6cadb]">
              Masz teraz {totalTokens(you.tokens)} żetonów. Oddaj dokładnie{' '}
              <strong>{excessTokens}</strong> do banku ({discardSelectedSum}/{excessTokens}):
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {SPLENDOR_TOKEN_COLORS.map((col) => {
                const have = you.tokens[col];
                const chosen = discardBag[col];
                const meta = SPLENDOR_GEM_META[col];
                return (
                  <div
                    key={col}
                    className="flex flex-col items-center rounded-xl border border-[#d4af63]/20 bg-[#13111d] p-2.5"
                  >
                    <GemChipDisc color={col} size="sm" />
                    <span className="mt-1.5 text-[11px] font-bold">{meta.label.split(' ')[0]}</span>
                    <span className="text-[10px] text-[#afa4ba]">masz: {have}</span>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={chosen <= 0}
                        onClick={() =>
                          setDiscardBag((b) => ({ ...b, [col]: Math.max(0, b[col] - 1) }))
                        }
                        className="flex h-6 w-6 items-center justify-center rounded bg-white/10 text-sm font-bold disabled:opacity-35"
                      >
                        -
                      </button>
                      <span className="font-mono text-sm font-black tabular-nums">{chosen}</span>
                      <button
                        type="button"
                        disabled={chosen >= have || discardSelectedSum >= excessTokens}
                        onClick={() =>
                          setDiscardBag((b) => ({ ...b, [col]: b[col] + 1 }))
                        }
                        className="flex h-6 w-6 items-center justify-center rounded bg-[#d4a138] text-sm font-bold text-[#1a1305] disabled:opacity-35"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={discardSelectedSum !== excessTokens}
              onClick={() => onDiscardTokens(discardBag)}
              className="mt-5 w-full rounded-xl bg-[#d4a138] py-3 text-sm font-extrabold text-[#1a1305] hover:bg-[#e5b349] disabled:opacity-45"
            >
              Oddaj {discardSelectedSum} / {excessTokens} żetonów do banku
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
