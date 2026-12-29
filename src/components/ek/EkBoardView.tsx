import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Crown,
  Eye,
  Flame,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EK_CARD_META,
  EK_QUICK_REACTIONS,
  EK_STEALABLE_TYPES,
  EkCardInstance,
  EkCardType,
  EkReactionBroadcast,
  EkReactionId,
  EkRoomState,
} from '../../../shared/ekTypes';
import { EkCardArt, EkCardView } from './EkCardArt';

interface EkBoardViewProps {
  room: EkRoomState;
  youId: string;
  isSpectator: boolean;
  muted: boolean;
  reactions: EkReactionBroadcast[];
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onTogglePause: () => void;
  onPlayCard: (cardId: string, targetPlayerId?: string) => void;
  onPlayCombo: (
    cardIds: string[],
    targetPlayerId?: string,
    namedCardType?: EkCardType,
    wantedDiscardId?: string,
  ) => void;
  onNope: () => void;
  onPassNope: () => void;
  onDrawCard: () => void;
  onInsertKitten: (index: number) => void;
  onGiveFavorCard: (cardId: string) => void;
  onRestart: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (reactionId: EkReactionId) => void;
}

const CARD_SORT_ORDER: Record<EkCardType, number> = {
  defuse: 1,
  nope: 2,
  attack: 3,
  skip: 4,
  see_future: 5,
  shuffle: 6,
  favor: 7,
  cat_potato: 8,
  cat_taco: 9,
  cat_melon: 10,
  cat_rainbow: 11,
  cat_beard: 12,
  exploding_kitten: 99,
};

export const EkBoardView: React.FC<EkBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  muted,
  reactions,
  onToggleMute,
  onOpenRules,
  onLeave,
  onTogglePause,
  onPlayCard,
  onPlayCombo,
  onNope,
  onPassNope,
  onDrawCard,
  onInsertKitten,
  onGiveFavorCard,
  onRestart,
  onSendChat,
  onSendReaction,
}) => {
  const [now, setNow] = useState(Date.now());
  const [comboMode, setComboMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedCard, setInspectedCard] = useState<EkCardType | null>(null);
  const [pendingTargetPrompt, setPendingTargetPrompt] = useState<
    | { mode: 'favor'; cardId: string }
    | { mode: 'pair'; cardIds: string[] }
    | { mode: 'triple'; cardIds: string[] }
    | null
  >(null);
  const [tripleNamedType, setTripleNamedType] = useState<EkCardType>('defuse');
  const [fiveDiscardOpen, setFiveDiscardOpen] = useState(false);
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [defuseIdx, setDefuseIdx] = useState(0);
  const [chatText, setChatText] = useState('');
  const [rxMenuOpen, setRxMenuOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);

  const you = room.players.find((p) => p.id === youId);
  const activePlayer = room.players[room.currentTurnIndex] ?? null;
  const isHost = Boolean(you?.isHost);
  const isYourTurn = Boolean(you?.alive && activePlayer?.id === youId && !isSpectator);
  const canAct = isYourTurn && room.status === 'playing' && room.phase === 'action' && !room.paused;

  // Reset defuse slider default when entering defuse_insert
  useEffect(() => {
    if (room.phase === 'defuse_insert' && room.pendingDefuse) {
      setDefuseIdx(0);
    }
  }, [room.phase, room.pendingDefuse]);

  // Clear stale selections on turn/phase change
  useEffect(() => {
    if (!canAct) {
      setComboMode(false);
      setSelectedIds([]);
      setPendingTargetPrompt(null);
      setFiveDiscardOpen(false);
    }
  }, [canAct, room.turnNumber]);

  const sortedHand = useMemo(() => {
    const raw = you?.hand ?? [];
    return [...raw].sort((a, b) => CARD_SORT_ORDER[a.type] - CARD_SORT_ORDER[b.type]);
  }, [you?.hand]);

  const aliveOpponents = useMemo(
    () => room.players.filter((p) => p.alive && p.id !== youId && p.handCount > 0),
    [room.players, youId],
  );

  // Detect auto-suggested combos from hand
  const comboAnalysis = useMemo(() => {
    const selectedCards = sortedHand.filter((c) => selectedIds.includes(c.id));
    if (selectedCards.length === 2 && selectedCards[0].type === selectedCards[1].type) {
      return { valid: 'pair' as const, label: `Para (2× ${EK_CARD_META[selectedCards[0].type].shortLabel})` };
    }
    if (
      selectedCards.length === 3 &&
      selectedCards[0].type === selectedCards[1].type &&
      selectedCards[1].type === selectedCards[2].type
    ) {
      return { valid: 'triple' as const, label: `Trójka (3× ${EK_CARD_META[selectedCards[0].type].shortLabel})` };
    }
    if (selectedCards.length === 5 && new Set(selectedCards.map((c) => c.type)).size === 5) {
      return { valid: 'five' as const, label: 'Piątka (5 różnych kart)' };
    }
    return { valid: null, label: '' };
  }, [selectedIds, sortedHand]);

  const nonKittenDiscard = useMemo(
    () => [...room.discardPile].reverse().filter((c) => c.type !== 'exploding_kitten'),
    [room.discardPile],
  );

  const kittenChancePct =
    room.drawDeckCount > 0 ? Math.round((room.kittensInDeck / room.drawDeckCount) * 100) : 0;

  const turnSecondsLeft =
    room.turnDeadline && !room.paused ? Math.max(0, Math.ceil((room.turnDeadline - now) / 1000)) : null;

  const nopePending = room.phase === 'nope_window' ? room.pendingAction : null;
  const nopeMsLeft = nopePending ? Math.max(0, nopePending.deadline - now) : 0;
  const nopeProgressPct = nopePending ? Math.min(100, (nopeMsLeft / 4200) * 100) : 0;
  const hasNopeInHand = sortedHand.some((c) => c.type === 'nope');
  const canPlayNope =
    Boolean(nopePending && you?.alive && !isSpectator && nopePending.lastActorId !== youId && hasNopeInHand);
  const canPassNope =
    Boolean(
      nopePending &&
        you?.alive &&
        !isSpectator &&
        nopePending.lastActorId !== youId &&
        !nopePending.passedPlayerIds.includes(youId),
    );

  const lastDiscard = room.discardPile[room.discardPile.length - 1] ?? null;

  const handleCardClick = (card: EkCardInstance) => {
    setInspectedCard(card.type);
    if (!canAct) return;

    if (comboMode) {
      setSelectedIds((prev) =>
        prev.includes(card.id)
          ? prev.filter((id) => id !== card.id)
          : prev.length < 5
          ? [...prev, card.id]
          : prev,
      );
      return;
    }

    const meta = EK_CARD_META[card.type];
    if (!meta.playableSingle) {
      // Auto-toggle combo mode on cat card click for convenience!
      if (meta.category === 'cat') {
        setComboMode(true);
        setSelectedIds([card.id]);
      }
      return;
    }

    if (meta.requiresTarget) {
      if (aliveOpponents.length === 0) return;
      setPendingTargetPrompt({ mode: 'favor', cardId: card.id });
      return;
    }

    onPlayCard(card.id);
  };

  const handleLaunchSelectedCombo = () => {
    if (!comboAnalysis.valid) return;
    if (comboAnalysis.valid === 'pair') {
      if (aliveOpponents.length === 0) return;
      setPendingTargetPrompt({ mode: 'pair', cardIds: selectedIds });
    } else if (comboAnalysis.valid === 'triple') {
      if (aliveOpponents.length === 0) return;
      setPendingTargetPrompt({ mode: 'triple', cardIds: selectedIds });
    } else if (comboAnalysis.valid === 'five') {
      if (nonKittenDiscard.length === 0) return;
      setFiveDiscardOpen(true);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = chatText.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setChatText('');
  };

  const winner = room.winnerId ? room.players.find((p) => p.id === room.winnerId) : null;

  return (
    <div className="min-h-screen bg-[#140d10] text-[#f7eee8]">
      {/* Top 3-zone header */}
      <header className="sticky top-0 z-30 border-b border-[#e5a888]/15 bg-[#1b1014]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4">
          {/* Left */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#d8c3bc] hover:bg-white/8 hover:text-white shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Wyjdź</span>
            </button>
            <div className="hidden items-center gap-2 text-sm font-bold text-[#fcf7ec] sm:flex truncate">
              <span>Wybuchające Kotki</span>
              <span className="text-[#694d54]">·</span>
              <span className="font-mono text-[#f9c97a]">{room.code}</span>
              <span className="text-[#694d54]">·</span>
              <span className="text-xs font-medium text-[#d1bdb6] tabular-nums">
                Tura {room.turnNumber}
              </span>
            </div>
          </div>

          {/* Center status */}
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            {room.status === 'finished' && winner ? (
              <span className="flex items-center gap-1.5 text-[#facc15]">
                <Crown className="h-4 w-4" />
                <span>Zwycięzca: {winner.name}!</span>
              </span>
            ) : room.paused ? (
              <span className="text-[#fbbf24]">Gra wstrzymana</span>
            ) : activePlayer ? (
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: activePlayer.color }}
                  className="h-2.5 w-2.5 rounded-full"
                />
                <span>
                  {activePlayer.id === youId ? 'Twoja tura' : `Tura: ${activePlayer.name}`}
                </span>
                {room.turnsRemaining > 1 && (
                  <span className="rounded bg-[#f97316] px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                    {room.turnsRemaining}× tury (Atak!)
                  </span>
                )}
                {turnSecondsLeft !== null && (
                  <span className="font-mono text-xs text-[#f9c97a] tabular-nums">
                    {turnSecondsLeft}s
                  </span>
                )}
              </div>
            ) : null}
          </div>

          {/* Right tools */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setRxMenuOpen((v) => !v)}
                className="rounded-lg border border-[#e5a888]/20 bg-[#26161b] px-2.5 py-1.5 text-xs font-semibold hover:border-[#e85d2a]"
                title="Szybkie reakcje"
              >
                😼 Reakcje
              </button>
              {rxMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 flex gap-1.5 rounded-xl border border-[#e5a888]/25 bg-[#221318] p-2 shadow-2xl">
                  {EK_QUICK_REACTIONS.map((rx) => (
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
                className="rounded-lg border border-[#e5a888]/20 bg-[#26161b] p-1.5 text-[#ebd8d1] hover:border-[#e85d2a]"
                title={room.paused ? 'Wznów grę' : 'Wstrzymaj grę'}
              >
                {room.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-lg border border-[#e5a888]/20 bg-[#26161b] p-1.5 text-[#ebd8d1] hover:border-[#e85d2a]"
              title={muted ? 'Włącz dźwięk' : 'Wycisz'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5a888]/25 bg-[#26161b] px-3 py-1.5 text-xs font-semibold text-[#f9c97a] hover:border-[#e85d2a]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Katalog kart</span>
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
              className="flex items-center gap-2 rounded-xl border border-[#e5a888]/30 bg-[#24151a]/95 px-3 py-1.5 text-xs font-bold shadow-xl"
            >
              <span className="text-base">{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span>{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      <main className="mx-auto max-w-[1440px] px-4 py-4">
        {/* Players Row */}
        <section className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {room.players.map((p, idx) => {
            const isTurn = room.status === 'playing' && idx === room.currentTurnIndex && p.alive;
            return (
              <div
                key={p.id}
                style={{
                  borderColor: !p.alive
                    ? 'rgba(239,68,68,0.28)'
                    : isTurn
                    ? p.color
                    : 'rgba(229,168,136,0.16)',
                }}
                className={`relative flex items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 transition-all ${
                  !p.alive
                    ? 'bg-[#211012]/70 opacity-60'
                    : isTurn
                    ? 'bg-[#27181d] shadow-lg'
                    : 'bg-[#1c1115]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    style={{ backgroundColor: p.alive ? p.color : '#523438' }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  >
                    {!p.alive ? (
                      <Skull className="h-4 w-4 text-[#fca5a5]" />
                    ) : p.isBot ? (
                      <Bot className="h-4 w-4" />
                    ) : (
                      p.name.slice(0, 2).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#fcf7ec] truncate">
                      <span className="truncate">{p.name}</span>
                      {p.id === youId && <span className="text-[#f9c97a]">(Ty)</span>}
                    </div>
                    <p className="text-[11px] text-[#bfa9a2] tabular-nums">
                      {!p.alive
                        ? `Wybuchł (#${p.eliminatedOrder ?? '?'})`
                        : `${p.handCount} ${p.handCount === 1 ? 'karta' : p.handCount < 5 ? 'karty' : 'kart'}`}
                    </p>
                  </div>
                </div>

                {isTurn && room.turnsRemaining > 1 && (
                  <span className="shrink-0 rounded bg-[#f97316] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {room.turnsRemaining}×
                  </span>
                )}
              </div>
            );
          })}
        </section>

        {/* Main Workspace */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          {/* Center Table & Player Hand (8 cols) */}
          <div className="space-y-4 lg:col-span-8">
            {/* Victory Banner if Finished */}
            {room.status === 'finished' && winner && (
              <section className="rounded-2xl border-2 border-[#facc15]/60 bg-gradient-to-br from-[#2d1c15] via-[#221418] to-[#1a1013] p-6 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#facc15]/20 text-[#facc15]">
                      <Crown className="h-8 w-8" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#f9c97a]">
                        Koniec partii · Ostatni ocalały
                      </p>
                      <h2 className="font-display text-2xl font-bold text-[#fcf7ec]">
                        {winner.name} wygrywa Wybuchające Kotki!
                      </h2>
                      <p className="text-xs text-[#d6c2bb]">
                        Rozbrojenia: {winner.defusedCount} · Kontry „Nie!”: {winner.nopesPlayed}
                      </p>
                    </div>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={onRestart}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#e85d2a] px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-[#f26b39]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Zagraj ponownie</span>
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Center Felt Arena */}
            <section className="relative overflow-hidden rounded-2xl border border-[#e5a888]/20 bg-gradient-to-b from-[#25151a] to-[#180f12] p-5 shadow-2xl">
              {/* Latest event strip */}
              {room.lastEvent && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#e5a888]/15 bg-black/30 px-4 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {room.lastEvent.type === 'explosion' ? (
                      <Flame className="h-5 w-5 shrink-0 text-[#ff5238]" />
                    ) : room.lastEvent.type === 'defuse' ? (
                      <ShieldCheck className="h-5 w-5 shrink-0 text-[#43c97b]" />
                    ) : room.lastEvent.type === 'nope' ? (
                      <AlertTriangle className="h-5 w-5 shrink-0 text-[#f87171]" />
                    ) : (
                      <Sparkles className="h-5 w-5 shrink-0 text-[#f9c97a]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#fcf7ec]">
                        {room.lastEvent.title}
                      </p>
                      <p className="truncate text-xs text-[#cbb5ae]">
                        {room.lastEvent.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Nope Reaction Window Banner */}
              {nopePending && (
                <div className="mb-5 rounded-2xl border-2 border-[#f87171] bg-[#3b1219]/95 p-4 shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#fca5a5]">
                        Okno na kontrę „Nie, nie, nie!” · {(nopeMsLeft / 1000).toFixed(1)}s
                      </p>
                      <h3 className="mt-0.5 text-base font-extrabold text-[#fcf7ec]">
                        {nopePending.actorName} zagrywa:{' '}
                        <span className="text-[#facc15]">
                          {nopePending.kind === 'combo_pair'
                            ? 'Para (kradzież losowej karty)'
                            : nopePending.kind === 'combo_triple'
                            ? `Trójka (żądanie: ${nopePending.namedCardType ? EK_CARD_META[nopePending.namedCardType].label : ''})`
                            : nopePending.kind === 'combo_five'
                            ? '5 różnych kart (ze stosu)'
                            : EK_CARD_META[nopePending.playedTypes[0]].label}
                        </span>
                        {nopePending.targetPlayerName ? ` → cel: ${nopePending.targetPlayerName}` : ''}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#f3d4d8]">
                        {nopePending.nopeCount === 0
                          ? 'Ktoś chce powstrzymać to zagranie?'
                          : nopePending.nopeCount % 2 === 1
                          ? `AKTUALNIE ANULOWANE (${nopePending.nopeCount}× Nie!) przez ${nopePending.lastActorName}!`
                          : `AKCJA PRZYWRÓCONA (${nopePending.nopeCount}× Nie!) przez ${nopePending.lastActorName}!`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {canPlayNope && (
                        <button
                          type="button"
                          onClick={onNope}
                          className="rounded-xl border-2 border-[#fecaca] bg-[#dc2626] px-4 py-2.5 text-sm font-black text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#ef4444]"
                        >
                          🚫 NIE, NIE, NIE!
                        </button>
                      )}
                      {canPassNope && (
                        <button
                          type="button"
                          onClick={onPassNope}
                          className="rounded-xl border border-white/25 bg-black/35 px-3.5 py-2.5 text-xs font-semibold text-[#f3e6e6] hover:bg-black/55"
                        >
                          Przepuść
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                    <div
                      style={{ width: `${nopeProgressPct}%` }}
                      className="h-full bg-[#f87171] transition-all duration-150"
                    />
                  </div>
                </div>
              )}

              {/* Private See-the-Future Peek */}
              {room.privateFutureCards && room.privateFutureCards.length > 0 && (
                <div className="mb-5 rounded-2xl border border-[#f472b6]/50 bg-[#361327]/90 p-4 shadow-xl">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f9a8d4]">
                    <Eye className="h-4 w-4" />
                    <span>Tajny podgląd „Co kryje przyszłość” (widzisz tylko Ty!)</span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {room.privateFutureCards.map((cardType, i) => (
                      <div key={`${cardType}-${i}`} className="flex flex-col items-center">
                        <span className="mb-1 text-[11px] font-bold text-[#fbcfe8]">
                          {i === 0 ? '1. NA WIERZCHU' : i === 1 ? '2. druga' : '3. trzecia'}
                        </span>
                        <EkCardView type={cardType} size="sm" showDescription={false} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Center Table Stacks: Draw Deck + Discard Pile */}
              <div className="grid gap-6 md:grid-cols-2 items-center">
                {/* Draw Deck */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e5a888]/15 bg-black/25 p-5">
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={onDrawCard}
                    className={`group relative flex h-[228px] w-[166px] flex-col items-center justify-between rounded-2xl border-2 p-4 shadow-2xl transition-all ${
                      canAct
                        ? 'cursor-pointer border-[#e85d2a] bg-gradient-to-br from-[#6b1915] via-[#4a1110] to-[#2b0b0c] hover:-translate-y-1.5 hover:shadow-[#e85d2a]/30'
                        : 'cursor-default border-[#e5a888]/25 bg-gradient-to-br from-[#3f1615] to-[#240d0e] opacity-85'
                    }`}
                  >
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#f9c97a]">
                      Talia dobierania
                    </span>
                    <div className="flex flex-col items-center">
                      <EkCardArt type="exploding_kitten" className="h-20 w-20" />
                      <span className="mt-1 font-mono text-2xl font-black text-[#fcf7ec] tabular-nums">
                        {room.drawDeckCount}
                      </span>
                      <span className="text-[11px] text-[#e5c9c1]">pozostałych kart</span>
                    </div>
                    <span className="rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-bold text-[#ff8b74] tabular-nums">
                      Szansa Kotka: ~{kittenChancePct}% ({room.kittensInDeck})
                    </span>
                  </button>

                  {canAct ? (
                    <button
                      type="button"
                      onClick={onDrawCard}
                      className="mt-4 w-full max-w-[260px] rounded-xl bg-[#e85d2a] px-4 py-3 text-sm font-extrabold text-white shadow-lg transition-colors hover:bg-[#f26b39]"
                    >
                      Dobierz kartę i zakończ turę
                    </button>
                  ) : (
                    <p className="mt-3 text-center text-xs text-[#bfa9a2]">
                      {room.phase === 'nope_window'
                        ? 'Trwa okno reakcji „Nie, nie, nie!”...'
                        : room.phase === 'defuse_insert'
                        ? `${room.pendingDefuse?.playerName} wsuwa Kotka z powrotem w talię...`
                        : room.phase === 'favor_give'
                        ? `${room.pendingFavor?.toName} wybiera kartę do oddania...`
                        : isSpectator
                        ? 'Tryb obserwatora'
                        : activePlayer
                        ? `Teraz zagrywa ${activePlayer.name}`
                        : ''}
                    </p>
                  )}
                </div>

                {/* Discard Pile */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e5a888]/15 bg-black/25 p-5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d9c4bd]">
                    <Layers className="h-4 w-4 text-[#f9c97a]" />
                    <span>Stos odrzuconych ({room.discardPile.length})</span>
                  </div>

                  {lastDiscard ? (
                    <EkCardView type={lastDiscard.type} size="lg" />
                  ) : (
                    <div className="flex h-[246px] w-[178px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#e5a888]/20 bg-black/20 p-4 text-center text-xs text-[#9c8780]">
                      Stos odrzuconych jest jeszcze pusty. Zagrywane karty trafiają tutaj.
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={room.discardPile.length === 0}
                    onClick={() => setDiscardModalOpen(true)}
                    className="mt-3 rounded-lg border border-[#e5a888]/25 bg-[#26161b] px-3.5 py-1.5 text-xs font-semibold text-[#f7eee8] hover:border-[#e85d2a] disabled:opacity-45"
                  >
                    Przejrzyj cały stos ({room.discardPile.length})
                  </button>
                </div>
              </div>
            </section>

            {/* Your Hand & Combo Controls */}
            {!isSpectator && you && (
              <section className="rounded-2xl border border-[#e5a888]/20 bg-[#1c1115] p-5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5a888]/12 pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#fcf7ec]">
                      {you.alive ? `Twoja ręka (${sortedHand.length})` : 'Wyeliminowany(a) — obserwujesz stół'}
                    </h3>
                    <p className="text-xs text-[#bfa9a2]">
                      {!you.alive
                        ? 'Wybuchający Kotek zakończył Twoją partię.'
                        : comboMode
                        ? 'Zaznacz 2 jednakowe (kradzież), 3 jednakowe (żądanie) lub 5 różnych kart (ze stosu).'
                        : canAct
                        ? 'Kliknij kartę akcji, aby zagrać ją natychmiast, albo włącz Tryb kombinacji.'
                        : 'Poczekaj na swoją turę lub trzymaj „Nie, nie, nie!” w pogotowiu.'}
                    </p>
                  </div>

                  {you.alive && canAct && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setComboMode((v) => !v);
                          setSelectedIds([]);
                        }}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                          comboMode
                            ? 'border-[#fde047] bg-[#45320d] text-[#fde68a]'
                            : 'border-[#e5a888]/30 bg-[#27171d] text-[#f7eee8] hover:border-[#e85d2a]'
                        }`}
                      >
                        {comboMode ? 'Wyjdź z trybu kombinacji' : 'Tryb kombinacji (2× / 3× / 5 różnych)'}
                      </button>

                      {comboMode && comboAnalysis.valid && (
                        <button
                          type="button"
                          onClick={handleLaunchSelectedCombo}
                          disabled={
                            comboAnalysis.valid === 'five'
                              ? nonKittenDiscard.length === 0
                              : aliveOpponents.length === 0
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#43c97b] px-4 py-2 text-xs font-extrabold text-[#0b2617] shadow-lg hover:bg-[#5ce091] disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          <span>Zagraj: {comboAnalysis.label}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Inspector Strip */}
                {inspectedCard && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#e5a888]/15 bg-[#130b0e] px-3.5 py-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EkCardArt type={inspectedCard} className="h-7 w-7 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-bold text-[#fcf7ec]">
                          {EK_CARD_META[inspectedCard].label}:{' '}
                        </span>
                        <span className="text-[#d6c2bb]">
                          {EK_CARD_META[inspectedCard].description}{' '}
                        </span>
                        <span className="text-[#f9c97a]">
                          ({EK_CARD_META[inspectedCard].tip})
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {you.alive && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {sortedHand.map((card) => {
                      const isSelected = selectedIds.includes(card.id);
                      const meta = EK_CARD_META[card.type];
                      const playable =
                        canAct &&
                        (comboMode || meta.playableSingle || meta.category === 'cat');

                      return (
                        <div key={card.id} className="relative">
                          <EkCardView
                            type={card.type}
                            selected={isSelected}
                            disabled={!playable}
                            badge={
                              isSelected
                                ? 'Wybrana'
                                : meta.playableSingle && canAct && !comboMode
                                ? 'Zagraj'
                                : undefined
                            }
                            onClick={() => handleCardClick(card)}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Sidebar: Log, Chat & Series Scoreboard (4 cols) */}
          <aside className="flex flex-col gap-4 lg:col-span-4">
            <section className="flex flex-1 flex-col rounded-2xl border border-[#e5a888]/18 bg-[#1c1115] p-4 shadow-xl">
              <h3 className="border-b border-[#e5a888]/12 pb-2.5 font-display text-base font-bold text-[#fcf7ec]">
                Przebieg partii i czat
              </h3>

              <div className="mt-3 max-h-[380px] flex-1 space-y-2 overflow-y-auto pr-1">
                {room.log.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      entry.type === 'danger'
                        ? 'bg-[#451414] text-[#fecaca]'
                        : entry.type === 'defuse'
                        ? 'bg-[#123020] text-[#bbf7d0]'
                        : entry.type === 'nope'
                        ? 'bg-[#3d1620] text-[#fbcfe8]'
                        : entry.type === 'win'
                        ? 'bg-[#3c2d10] text-[#fef08a]'
                        : entry.type === 'chat'
                        ? 'bg-[#25181d] text-[#f7eee8]'
                        : 'bg-[#150d10] text-[#d6c2bb]'
                    }`}
                  >
                    {entry.playerName && entry.type === 'chat' && (
                      <span
                        style={{ color: entry.playerColor ?? '#f9c97a' }}
                        className="mr-1.5 font-bold"
                      >
                        {entry.playerName}:
                      </span>
                    )}
                    <span>{entry.message}</span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleChatSubmit} className="mt-3 flex gap-2 border-t border-[#e5a888]/12 pt-3">
                <input
                  type="text"
                  maxLength={180}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Napisz wiadomość..."
                  className="min-w-0 flex-1 rounded-xl border border-[#e5a888]/25 bg-[#120b0d] px-3 py-2 text-xs text-[#fcf7ec] placeholder-[#7c6965] outline-none focus:border-[#e85d2a]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#e85d2a] px-3 py-2 text-white hover:bg-[#f26b39]"
                  title="Wyślij"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>

            {room.seriesScores.length > 0 && (
              <section className="rounded-2xl border border-[#e5a888]/18 bg-[#1c1115] p-4">
                <h3 className="font-display text-sm font-bold text-[#fcf7ec]">
                  Bilans pokoju ({room.gamesPlayedInRoom} partii)
                </h3>
                <div className="mt-2.5 space-y-1.5">
                  {room.seriesScores.map((s) => (
                    <div
                      key={s.playerId}
                      className="flex items-center justify-between rounded-lg bg-[#140c0f] px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-[#f7eee8]">{s.name}</span>
                      <span className="font-mono font-bold text-[#f9c97a] tabular-nums">
                        {s.wins} wygr.
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </main>

      {/* Modal 1: Defuse Reinsertion */}
      {room.phase === 'defuse_insert' && room.pendingDefuse?.playerId === youId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#43c97b] bg-[#15241c] p-6 text-[#ecfdf5] shadow-2xl">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-[#43c97b]" />
              <div>
                <h2 className="font-display text-xl font-bold">
                  Rozbrojono Wybuchającego Kotka!
                </h2>
                <p className="text-xs text-[#a7f3d0]">
                  Wybierz tajną pozycję w talii ({room.pendingDefuse.deckCount + 1} miejsc), na
                  którą wsuniesz Kotka z powrotem.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDefuseIdx(0)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  defuseIdx === 0
                    ? 'border-[#43c97b] bg-[#1f4731] text-white'
                    : 'border-[#43c97b]/30 bg-black/25 text-[#d1fae5]'
                }`}
              >
                Na samej górze (następna karta!)
              </button>
              <button
                type="button"
                onClick={() => setDefuseIdx(Math.min(1, room.pendingDefuse!.deckCount))}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  defuseIdx === 1
                    ? 'border-[#43c97b] bg-[#1f4731] text-white'
                    : 'border-[#43c97b]/30 bg-black/25 text-[#d1fae5]'
                }`}
              >
                Jako 2. karta od góry
              </button>
              <button
                type="button"
                onClick={() => setDefuseIdx(Math.floor(room.pendingDefuse!.deckCount / 2))}
                className="rounded-xl border border-[#43c97b]/30 bg-black/25 px-3 py-2 text-xs font-bold text-[#d1fae5] hover:bg-black/40"
              >
                W połowie talii ({Math.floor(room.pendingDefuse.deckCount / 2) + 1}.)
              </button>
              <button
                type="button"
                onClick={() => setDefuseIdx(room.pendingDefuse!.deckCount)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  defuseIdx === room.pendingDefuse.deckCount
                    ? 'border-[#43c97b] bg-[#1f4731] text-white'
                    : 'border-[#43c97b]/30 bg-black/25 text-[#d1fae5]'
                }`}
              >
                Na samym spodzie talii
              </button>
            </div>

            <div className="mt-5">
              <div className="flex justify-between text-xs font-semibold">
                <span>Dokładna pozycja od wierzchu:</span>
                <span className="font-mono text-[#6ee7b7]">
                  {defuseIdx + 1}. z {room.pendingDefuse.deckCount + 1}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={room.pendingDefuse.deckCount}
                value={defuseIdx}
                onChange={(e) => setDefuseIdx(Number(e.target.value))}
                className="mt-2 w-full accent-[#43c97b]"
              />
            </div>

            <button
              type="button"
              onClick={() => onInsertKitten(defuseIdx)}
              className="mt-5 w-full rounded-xl bg-[#43c97b] py-3 text-sm font-extrabold text-[#0b2617] hover:bg-[#5ee092]"
            >
              Wsuń Kotka na pozycję #{defuseIdx + 1}
            </button>
          </div>
        </div>
      )}

      {/* Modal 2: Favor Give Card */}
      {room.phase === 'favor_give' && room.pendingFavor?.toId === youId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-2 border-[#a855f7] bg-[#1e122b] p-6 text-[#faf5ff] shadow-2xl">
            <h2 className="font-display text-xl font-bold">
              {room.pendingFavor.fromName} zagrywa Przysługę!
            </h2>
            <p className="mt-1 text-xs text-[#e9d5ff]">
              Wybierz 1 kartę ze swojej ręki, którą oddasz temu graczowi:
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {sortedHand.map((card) => (
                <EkCardView
                  key={card.id}
                  type={card.type}
                  size="sm"
                  badge="Oddaj"
                  onClick={() => onGiveFavorCard(card.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Target Player Selector for Favor / Pair / Triple */}
      {pendingTargetPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-[#e5a888]/30 bg-[#1e1216] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#fcf7ec]">
                {pendingTargetPrompt.mode === 'favor'
                  ? 'Wybierz cel Przysługi'
                  : pendingTargetPrompt.mode === 'pair'
                  ? 'Wybierz cel Pary (kradzież losowej karty)'
                  : 'Trójka: wskaż gracza i nazwę żądanej karty'}
              </h2>
              <button
                type="button"
                onClick={() => setPendingTargetPrompt(null)}
                className="rounded-lg p-1 text-[#cbb5ae] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {pendingTargetPrompt.mode === 'triple' && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-[#f9c97a]">
                  1. Jakiej karty żądasz?
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {EK_STEALABLE_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTripleNamedType(t)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold ${
                        tripleNamedType === t
                          ? 'border-[#fde047] bg-[#3f2c12] text-[#fef08a]'
                          : 'border-[#e5a888]/20 bg-[#140c0f] text-[#e6d7d1]'
                      }`}
                    >
                      <EkCardArt type={t} className="h-5 w-5 shrink-0" />
                      <span className="truncate">{EK_CARD_META[t].shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-4 mb-2 text-xs font-semibold text-[#d7c2bb]">
              {pendingTargetPrompt.mode === 'triple' ? '2. Od którego gracza?' : 'Kliknij przeciwnika:'}
            </p>
            <div className="space-y-2">
              {aliveOpponents.map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => {
                    if (pendingTargetPrompt.mode === 'favor') {
                      onPlayCard(pendingTargetPrompt.cardId, opp.id);
                    } else if (pendingTargetPrompt.mode === 'pair') {
                      onPlayCombo(pendingTargetPrompt.cardIds, opp.id);
                      setComboMode(false);
                      setSelectedIds([]);
                    } else {
                      onPlayCombo(pendingTargetPrompt.cardIds, opp.id, tripleNamedType);
                      setComboMode(false);
                      setSelectedIds([]);
                    }
                    setPendingTargetPrompt(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#e5a888]/20 bg-[#140c0f] px-4 py-3 text-left hover:border-[#e85d2a]"
                >
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: opp.color }}
                      className="h-3.5 w-3.5 rounded-full"
                    />
                    <span className="text-sm font-bold text-[#fcf7ec]">{opp.name}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#f9c97a] tabular-nums">
                    {opp.handCount} kart
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: 5 Different Cards — Pick 1 from Discard Pile */}
      {fiveDiscardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-2 border-[#38bdf8] bg-[#131d26] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                  5 różnych kart — wybierz kartę ze stosu odrzuconych
                </h2>
                <p className="text-xs text-[#bae6fd]">
                  Kliknij dowolną kartę poniżej, aby odzyskać ją na rękę:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFiveDiscardOpen(false)}
                className="rounded-lg p-1 text-[#cbd5e1] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {nonKittenDiscard.map((card) => (
                <EkCardView
                  key={card.id}
                  type={card.type}
                  size="sm"
                  badge="Weź"
                  onClick={() => {
                    onPlayCombo(selectedIds, undefined, undefined, card.id);
                    setFiveDiscardOpen(false);
                    setComboMode(false);
                    setSelectedIds([]);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 5: Discard Pile Browser */}
      {discardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5a888]/30 bg-[#1e1216] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e5a888]/12 pb-3">
              <h2 className="font-display text-lg font-bold text-[#fcf7ec]">
                Stos kart odrzuconych ({room.discardPile.length}) — od najnowszej
              </h2>
              <button
                type="button"
                onClick={() => setDiscardModalOpen(false)}
                className="rounded-lg p-1 text-[#cbb5ae] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {[...room.discardPile].reverse().map((card) => (
                <EkCardView key={card.id} type={card.type} size="sm" />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
