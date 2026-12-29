import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Compass,
  Crown,
  EyeOff,
  Flame,
  Hammer,
  HandCoins,
  Layers,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
} from 'lucide-react';
import {
  CITADELS_CHARACTERS,
  CITADELS_QUICK_REACTIONS,
  CitadelsClientMessage,
  CitadelsDistrictCard,
  CitadelsReactionBroadcast,
  CitadelsReactionId,
  CitadelsRoomState,
} from '../../../shared/citadelsTypes';
import {
  CitadelsCityPlaque,
  CitadelsCoin,
  CitadelsDistrictCardView,
  CitadelsRoleCard,
} from './CitadelsVisuals';
import { TableDrawer } from '../TableDrawer';

interface CitadelsBoardViewProps {
  room: CitadelsRoomState;
  youId: string;
  isSpectator: boolean;
  reactions: CitadelsReactionBroadcast[];
  onSend: (msg: CitadelsClientMessage) => void;
  onReact: (id: CitadelsReactionId) => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

function getRoleIcon(rank: number, cls = 'h-4 w-4') {
  switch (rank) {
    case 1:
      return <Skull className={cls} />;
    case 2:
      return <HandCoins className={cls} />;
    case 3:
      return <Wand2 className={cls} />;
    case 4:
      return <Crown className={cls} />;
    case 5:
      return <Shield className={cls} />;
    case 6:
      return <Coins className={cls} />;
    case 7:
      return <Compass className={cls} />;
    case 8:
      return <Swords className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

export const CitadelsBoardView: React.FC<CitadelsBoardViewProps> = ({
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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [magicianMode, setMagicianMode] = useState<'none' | 'swap' | 'discard'>('none');
  const [discardSelection, setDiscardSelection] = useState<string[]>([]);
  const [destroyOpen, setDestroyOpen] = useState(false);
  const [labMode, setLabMode] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const you = room.players.find((p) => p.id === youId);
  const opponents = room.players.filter((p) => p.id !== youId);
  const isHost = Boolean(you?.isHost);
  const activePlayer = room.players.find((p) => p.id === room.activePlayerId);
  const isYourTurn = !isSpectator && room.activePlayerId === youId && room.status === 'playing';
  const currentDrafter =
    room.phase === 'draft'
      ? room.players[(room.crownIndex + room.draftTurnIndex) % room.players.length]
      : null;
  const isYourDraft = !isSpectator && room.phase === 'draft' && currentDrafter?.id === youId;

  const remainingSeconds =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - nowMs) / 1000))
      : null;

  const yourRoleDef = you?.selectedRoleRank
    ? CITADELS_CHARACTERS.find((c) => c.rank === you.selectedRoleRank)
    : null;
  const activeRoleDef =
    room.phase !== 'draft' && room.activeRank > 0
      ? CITADELS_CHARACTERS.find((c) => c.rank === room.activeRank)
      : null;

  const lastEvent = [...room.log].reverse().find((l) => l.type !== 'chat') ?? null;

  const hasDistrict = (key: CitadelsDistrictCard['uniqueKey']) =>
    Boolean(you?.city.some((c) => c.uniqueKey === key));

  const builtNames = new Set((you?.city ?? []).map((c) => c.name));

  const canBuildCard = (card: CitadelsDistrictCard) => {
    if (!isYourTurn || room.phase !== 'turn_action' || !you) return false;
    if (room.buildsRemaining <= 0) return false;
    if (builtNames.has(card.name)) return false;
    return you.gold >= card.cost;
  };

  const hasIncomeBonusEligible = (() => {
    if (!isYourTurn || room.phase !== 'turn_action' || room.incomeBonusCollected || !you) return false;
    if (you.selectedRoleRank === 4) {
      return you.city.some((c) => c.color === 'noble' || c.uniqueKey === 'school_of_magic');
    }
    if (you.selectedRoleRank === 5) {
      return you.city.some((c) => c.color === 'religious' || c.uniqueKey === 'school_of_magic');
    }
    if (you.selectedRoleRank === 6) {
      return you.city.some((c) => c.color === 'trade' || c.uniqueKey === 'school_of_magic');
    }
    if (you.selectedRoleRank === 8) {
      return you.city.some((c) => c.color === 'military' || c.uniqueKey === 'school_of_magic');
    }
    return false;
  })();

  const toggleDiscardCard = (cardId: string) => {
    setDiscardSelection((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId],
    );
  };

  const winner = room.players.find((p) => p.id === room.winnerId);
  const sortedByScore = [...room.players].sort((a, b) => b.score - a.score);

  const warlordTargets = (() => {
    if (!isYourTurn || room.phase !== 'turn_action' || room.abilityUsed || you?.selectedRoleRank !== 8) {
      return [];
    }
    const items: { playerId: string; playerName: string; card: CitadelsDistrictCard; cost: number }[] = [];
    for (const p of room.players) {
      if (p.id === youId) continue;
      if (p.selectedRoleRank === 5 && !p.isKilled && p.roleRevealed) continue;
      if (p.city.length >= room.settings.targetDistricts) continue;
      for (const c of p.city) {
        if (c.uniqueKey === 'keep') continue;
        const destroyCost = Math.max(0, c.cost - 1);
        if (you.gold >= destroyCost) {
          items.push({ playerId: p.id, playerName: p.name, card: c, cost: destroyCost });
        }
      }
    }
    return items;
  })();

  const statusHeadline = isYourDraft
    ? 'Twoja kolej: wybierz tajną postać!'
    : isYourTurn && room.phase === 'turn_income'
      ? `Twoja tura (${yourRoleDef?.name}): weź +2 złota albo dobierz karty`
      : isYourTurn && room.phase === 'turn_draw_pick'
        ? 'Wybierz 1 dobraną kartę dzielnicy'
        : isYourTurn && room.phase === 'turn_action'
          ? `Twoja tura (${yourRoleDef?.name}): użyj zdolności lub buduj (pozostało: ${room.buildsRemaining})`
          : room.phase === 'draft'
            ? `Wybór postaci: wybiera ${currentDrafter?.name ?? '...'}`
            : activeRoleDef
              ? `Wywołano ${activeRoleDef.rank}. ${activeRoleDef.name} — gra ${activePlayer?.name ?? 'brak'}`
              : 'Runda trwa';

  const openDrawer = (tab: 'log' | 'chat') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#2a1628_0%,#150d15_60%,#0f080f_100%)] text-[#f5ece4]">
      {/* Slim Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e5b349]/20 bg-[#1b101a]/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#d7c6d0] hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Wyjdź</span>
            </button>
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#f0c365]" />
              <span className="font-display text-base font-bold text-[#fcf6ec]">Cytadela</span>
              <span className="font-mono text-xs font-bold text-[#f0c365]">{room.code}</span>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#d6c2cc] md:flex">
              <span>Runda {room.roundNumber}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-[#f0c365]" />
                {room.deckCount} w talii
              </span>
              {room.finalRound && (
                <span className="rounded bg-[#7f1d1d] px-2 py-0.5 text-[11px] font-bold text-[#fecaca]">
                  Ostatnia runda!
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {remainingSeconds !== null && room.status === 'playing' && (
              <span
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                  remainingSeconds <= 15
                    ? 'bg-[#7f1d1d] text-[#fecaca]'
                    : 'bg-[#2b1a29] text-[#f0c365]'
                }`}
              >
                {remainingSeconds}s
              </span>
            )}
            <button
              type="button"
              onClick={() => openDrawer('chat')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e5b349]/25 bg-[#261624] px-2.5 py-1.5 text-xs font-semibold text-[#f5ece4] hover:bg-[#341f31]"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#f0c365]" />
              <span className="hidden sm:inline">Dziennik i czat</span>
            </button>
            {isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:togglePause' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e5b349]/25 bg-[#261624] px-2.5 py-1.5 text-xs font-semibold text-[#f5ece4]"
              >
                {room.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{room.paused ? 'Wznów' : 'Pauza'}</span>
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:restart' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e5b349]/25 bg-[#261624] px-2.5 py-1.5 text-xs font-semibold text-[#f5ece4]"
                title="Nowa partia"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Od nowa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e5b349]/30 bg-[#261624] px-2.5 py-1.5 text-xs font-semibold text-[#f0c365]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Instrukcja</span>
            </button>
          </div>
        </div>
      </header>

      {/* Reaction Toast Bar */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-1.5">
          {reactions.slice(-3).map((rx) => (
            <div
              key={rx.id}
              className="flex items-center gap-2 rounded-full border border-[#e5b349]/40 bg-[#241522]/95 px-4 py-1.5 text-xs font-semibold shadow-xl"
            >
              <span className="text-base">{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span className="text-[#fcf6ec]">{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Slide-over Log / Chat / Reactions */}
      <TableDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={room.log}
        reactions={CITADELS_QUICK_REACTIONS}
        isSpectator={isSpectator}
        accentHex="#f0c365"
        panelBg="#1e121d"
        headerBg="#261624"
        borderColor="rgba(229,179,73,0.2)"
        onSendChat={(text) => onSend({ type: 'chat:send', text })}
        onReact={(id) => onReact(id as CitadelsReactionId)}
        initialTab={drawerTab}
        getEntryClass={(type) =>
          `rounded-lg px-2.5 py-1.5 leading-snug ${
            type === 'kill' || type === 'destroy'
              ? 'bg-[#3b161e] text-[#fecaca]'
              : type === 'steal'
                ? 'bg-[#36270e] text-[#fef08a]'
                : type === 'build'
                  ? 'bg-[#122e22] text-[#d1fae5]'
                  : type === 'win'
                    ? 'bg-[#3d2b0d] font-bold text-[#fde08d]'
                    : 'bg-[#150c14] text-[#e3d4db]'
          }`
        }
      />

      <main className="mx-auto max-w-[1480px] space-y-4 px-4 py-4">
        {/* Live Status & Last Event Strip */}
        <section
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 ${
            isYourTurn || isYourDraft
              ? 'border-[#34d399]/60 bg-[#15281f] shadow-lg'
              : 'border-[#e5b349]/20 bg-[#1f121e]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                isYourTurn || isYourDraft ? 'bg-[#34d399] animate-pulse' : 'bg-[#f0c365]/60'
              }`}
            />
            <span className="text-sm font-bold text-[#fcf6ec]">{statusHeadline}</span>
          </div>
          {lastEvent && (
            <button
              type="button"
              onClick={() => openDrawer('log')}
              className="truncate max-w-md text-xs text-[#d6c2cc] hover:text-white"
              title="Otwórz cały dziennik"
            >
              Ostatnio: <span className="font-semibold text-[#f5ece4]">{lastEvent.message}</span>
            </button>
          )}
        </section>

        {/* Finished Banner */}
        {room.status === 'finished' && (
          <section className="rounded-2xl border border-[#facc15]/50 bg-gradient-to-r from-[#3a2611] via-[#2a1728] to-[#3a2611] p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-9 w-9 text-[#facc15]" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#fcf6ec]">
                    Zwycięzca: {winner?.name ?? '—'}!
                  </h2>
                  <p className="text-sm text-[#e8d9ca]">{room.winReason}</p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'game:restart' })}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d9a43c] px-5 py-2.5 text-sm font-bold text-[#1a1106] hover:bg-[#e8b44e]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Zagraj ponownie</span>
                </button>
              )}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {sortedByScore.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#e5b349]/25 bg-[#180f17]/80 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-[#fcf6ec]">
                    <span>
                      {idx + 1}. {p.name}
                    </span>
                    <span className="font-mono text-base text-[#facc15]">{p.score} pkt</span>
                  </div>
                  {p.scoreBreakdown && (
                    <p className="mt-1 text-[11px] text-[#cbb8c2]">
                      Dzielnice: {p.scoreBreakdown.districts}
                      {p.scoreBreakdown.allColorsBonus > 0
                        ? ` · 5 kolorów: +${p.scoreBreakdown.allColorsBonus}`
                        : ''}
                      {p.scoreBreakdown.completionBonus > 0
                        ? ` · Ukończenie: +${p.scoreBreakdown.completionBonus}`
                        : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Full-Width 1–8 Court Call Order */}
        <section className="rounded-2xl border border-[#e5b349]/20 bg-[#1f121e]/90 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#f0c365]">Kolejność dworu (1–8)</span>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#cbb8c2]">
              {room.hasFaceDownDiscard && (
                <span className="inline-flex items-center gap-1 rounded bg-[#2d1a2a] px-2 py-0.5">
                  <EyeOff className="h-3 w-3" /> 1 zakryta odrzucona
                </span>
              )}
              {room.faceUpDiscards.length > 0 && (
                <span className="rounded bg-[#3b202b] px-2 py-0.5 text-[#fbcfe8]">
                  Odkryte odrzucone:{' '}
                  {room.faceUpDiscards
                    .map((r) => `${r}. ${CITADELS_CHARACTERS.find((c) => c.rank === r)?.name}`)
                    .join(', ')}
                </span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {CITADELS_CHARACTERS.map((ch) => (
              <CitadelsRoleCard
                key={ch.id}
                rank={ch.rank}
                compact
                isCurrent={room.phase !== 'draft' && room.activeRank === ch.rank}
                isKilled={room.killedRank === ch.rank}
                isRobbed={room.robbedRank === ch.rank}
                isFaceUpOut={room.faceUpDiscards.includes(ch.rank)}
                isYours={you?.selectedRoleRank === ch.rank}
                ownerName={
                  room.players.find((p) => p.selectedRoleRank === ch.rank && p.roleRevealed)?.name
                }
              />
            ))}
          </div>
        </section>

        {/* Secret Draft Spotlight */}
        {isYourDraft && (
          <section className="rounded-2xl border-2 border-[#facc15]/70 bg-[#2b1a25] p-5 shadow-2xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#fde08d]">
                  Wybierz swoją tajną postać — runda {room.roundNumber}
                </h2>
                <p className="text-xs text-[#e5d2dc]">
                  Pozostali nie zobaczą Twojego wyboru, aż wywołamy jej numer.
                </p>
              </div>
              <span className="rounded-lg bg-[#180f17] px-3 py-1 text-xs font-bold text-[#f0c365]">
                Dostępnych: {room.draftPool.length}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
              {room.draftPool.map((rank) => (
                <CitadelsRoleCard
                  key={rank}
                  rank={rank}
                  onClick={() => onSend({ type: 'cit:pickRole', rank })}
                />
              ))}
            </div>
          </section>
        )}

        {/* Opponents Cities Row (Compact Across Top) */}
        {opponents.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#cbb8c2]">
              Miasta rywali
            </h3>
            <div
              className={`grid gap-3 ${
                opponents.length === 1
                  ? 'md:grid-cols-1'
                  : opponents.length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-2 xl:grid-cols-3'
              }`}
            >
              {opponents.map((p) => {
                const isActive = room.activePlayerId === p.id && room.status === 'playing';
                const pRole = p.selectedRoleRank
                  ? CITADELS_CHARACTERS.find((c) => c.rank === p.selectedRoleRank)
                  : null;
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-3 transition ${
                      isActive
                        ? 'border-[#facc15] bg-[#291c22] shadow-lg ring-1 ring-[#facc15]/40'
                        : 'border-[#e5b349]/18 bg-[#1e121d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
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
                            {p.hasCrown && <Crown className="h-3.5 w-3.5 text-[#facc15]" />}
                            {p.isKilled && (
                              <span className="rounded bg-[#7f1d1d] px-1.5 py-0.5 text-[10px] font-bold text-[#fecaca]">
                                Zabity
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#cbb8c2]">
                            {pRole ? (
                              <span className="font-semibold text-[#fde08d]">
                                {pRole.rank}. {pRole.name}
                              </span>
                            ) : (
                              <span>Ukryta postać</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold tabular-nums">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#2e230d] px-2 py-1 text-[#fde08d]">
                          <CitadelsCoin className="h-3.5 w-3.5" /> {p.gold}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#251a2a] px-2 py-1 text-[#e2d2da]">
                          <Layers className="h-3 w-3" /> {p.handCount}
                        </span>
                        <span className="rounded-lg bg-[#123326] px-2 py-1 text-[#86efac]">
                          {p.city.length}/{room.settings.targetDistricts}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 flex min-h-[34px] flex-wrap gap-1.5">
                      {p.city.length === 0 ? (
                        <span className="text-[11px] italic text-[#9b828e]">Brak dzielnic</span>
                      ) : (
                        p.city.map((card) => <CitadelsCityPlaque key={card.id} card={card} />)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* YOUR UNIFIED COMMAND DESK: Role + City + Turn Actions + Hand side by side */}
        {!isSpectator && you && (
          <section
            className={`rounded-2xl border-2 p-4 shadow-2xl ${
              isYourTurn
                ? 'border-[#34d399]/70 bg-[#1a2220]'
                : 'border-[#e5b349]/30 bg-[#1f131e]'
            }`}
          >
            {/* Header row: Role card + Your stats + Your built city */}
            <div className="flex flex-col gap-4 md:flex-row md:items-start">
              {you.selectedRoleRank && (
                <div className="w-28 shrink-0">
                  <CitadelsRoleCard
                    rank={you.selectedRoleRank}
                    isCurrent={isYourTurn}
                    isKilled={you.isKilled}
                    isYours
                  />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-lg font-bold text-[#fcf6ec]">
                      Twoje miasto {yourRoleDef ? `— ${yourRoleDef.name}` : ''}
                    </h2>
                    {you.hasCrown && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#facc15]">
                        <Crown className="h-3.5 w-3.5" /> Korona
                      </span>
                    )}
                    {yourRoleDef && (
                      <span className="hidden text-xs text-[#cbb8c2] lg:inline">
                        · {yourRoleDef.shortAbility}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2e230d] px-2.5 py-1 text-[#fde08d]">
                      <CitadelsCoin className="h-4 w-4" /> {you.gold} złota
                    </span>
                    <span className="rounded-lg bg-[#123326] px-2.5 py-1 text-[#86efac]">
                      {you.city.length}/{room.settings.targetDistricts} dzielnic
                    </span>
                    {isYourTurn && room.phase === 'turn_action' && (
                      <button
                        type="button"
                        onClick={() => onSend({ type: 'cit:endTurn' })}
                        className="rounded-xl bg-[#10b981] px-4 py-1.5 text-xs font-bold text-[#052e16] hover:bg-[#34d399]"
                      >
                        Zakończ turę
                      </button>
                    )}
                  </div>
                </div>

                {/* Your Built City */}
                <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-xl bg-black/25 p-2">
                  {you.city.length === 0 ? (
                    <span className="px-1 text-xs italic text-[#9b828e]">
                      Twoje miasto jest jeszcze puste — wybuduj pierwszą dzielnicę z ręki poniżej.
                    </span>
                  ) : (
                    you.city.map((card) => <CitadelsCityPlaque key={card.id} card={card} />)
                  )}
                </div>

                {/* Inline Turn Controls right above your Hand */}
                {isYourTurn && (
                  <div className="space-y-2.5 rounded-xl border border-[#34d399]/35 bg-[#12261e] p-3">
                    {room.phase === 'turn_income' && (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-bold text-[#a7f3d0]">Krok 1 — wybierz dochód:</span>
                        <button
                          type="button"
                          onClick={() => onSend({ type: 'cit:takeGold' })}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#e5b349] px-5 py-2.5 text-sm font-bold text-[#1a1106] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#f0c667]"
                        >
                          <CitadelsCoin className="h-5 w-5" />
                          <span>Weź +2 złota</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSend({ type: 'cit:takeCards' })}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#34d399]/40 bg-[#194735] px-5 py-2.5 text-sm font-bold text-[#d1fae5] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#225c45]"
                        >
                          <Layers className="h-4 w-4" />
                          <span>
                            Dobierz {hasDistrict('observatory') ? 3 : 2} karty (
                            {hasDistrict('library') ? 'zatrzymaj obie' : 'wybierz 1'})
                          </span>
                        </button>
                      </div>
                    )}

                    {room.phase === 'turn_draw_pick' && (
                      <div>
                        <p className="mb-2 text-xs font-bold text-[#a7f3d0]">
                          Wybierz 1 kartę dzielnicy do zatrzymania na ręce:
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                          {room.drawnChoices.map((card) => (
                            <CitadelsDistrictCardView
                              key={card.id}
                              card={card}
                              modeLabel="Kliknij: Zatrzymaj"
                              onClick={() => onSend({ type: 'cit:pickDrawnCard', cardId: card.id })}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {room.phase === 'turn_action' && (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#a7f3d0]">
                            {getRoleIcon(you.selectedRoleRank ?? 0, 'h-4 w-4')}
                            Akcje:
                          </span>
                          {hasIncomeBonusEligible && (
                            <button
                              type="button"
                              onClick={() => onSend({ type: 'cit:collectIncomeBonus' })}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#facc15] px-3.5 py-2 text-xs font-bold text-[#1a1106] hover:bg-[#fde047]"
                            >
                              <Coins className="h-3.5 w-3.5" />
                              <span>Odbierz dochód ({yourRoleDef?.name})</span>
                            </button>
                          )}

                          {you.selectedRoleRank === 1 && !room.abilityUsed && (
                            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#f87171]/35 bg-[#36151c] p-1.5">
                              <span className="px-1 text-xs font-bold text-[#fca5a5]">Zabij:</span>
                              {CITADELS_CHARACTERS.filter((c) => c.rank >= 2).map((c) => (
                                <button
                                  key={c.rank}
                                  type="button"
                                  onClick={() => onSend({ type: 'cit:abilityKill', targetRank: c.rank })}
                                  className="rounded-lg bg-[#7f1d1d] px-2 py-1 text-[11px] font-bold text-[#fee2e2] hover:bg-[#991b1b]"
                                >
                                  {c.rank}. {c.name}
                                </button>
                              ))}
                            </div>
                          )}

                          {you.selectedRoleRank === 2 && !room.abilityUsed && (
                            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#facc15]/35 bg-[#33270d] p-1.5">
                              <span className="px-1 text-xs font-bold text-[#fde047]">Okradnij:</span>
                              {CITADELS_CHARACTERS.filter(
                                (c) => c.rank >= 3 && c.rank !== room.killedRank,
                              ).map((c) => (
                                <button
                                  key={c.rank}
                                  type="button"
                                  onClick={() => onSend({ type: 'cit:abilitySteal', targetRank: c.rank })}
                                  className="rounded-lg bg-[#854d0e] px-2 py-1 text-[11px] font-bold text-[#fef08a] hover:bg-[#a16207]"
                                >
                                  {c.rank}. {c.name}
                                </button>
                              ))}
                            </div>
                          )}

                          {you.selectedRoleRank === 3 && !room.abilityUsed && (
                            <>
                              <button
                                type="button"
                                onClick={() => setMagicianMode((m) => (m === 'swap' ? 'none' : 'swap'))}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#7e22ce] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9333ea]"
                              >
                                <Wand2 className="h-3.5 w-3.5" />
                                <span>Wymień rękę z graczem</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDiscardSelection([]);
                                  setMagicianMode((m) => (m === 'discard' ? 'none' : 'discard'));
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#c084fc]/40 bg-[#2e1747] px-3.5 py-2 text-xs font-bold text-[#e9d5ff] hover:bg-[#3e205e]"
                              >
                                <Layers className="h-3.5 w-3.5" />
                                <span>Wymień karty z talią</span>
                              </button>
                            </>
                          )}

                          {you.selectedRoleRank === 8 && !room.abilityUsed && (
                            <button
                              type="button"
                              onClick={() => setDestroyOpen((v) => !v)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#b91c1c] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#dc2626]"
                            >
                              <Flame className="h-3.5 w-3.5" />
                              <span>Zburz dzielnicę rywala ({warlordTargets.length})</span>
                            </button>
                          )}

                          {hasDistrict('laboratory') && !room.labUsed && you.hand.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setLabMode((v) => !v)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#a855f7]/50 bg-[#2f1a47] px-3 py-2 text-xs font-bold text-[#e9d5ff]"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>Laboratorium (odrzuć → +2g)</span>
                            </button>
                          )}

                          {hasDistrict('smithy') && !room.smithyUsed && you.gold >= 2 && (
                            <button
                              type="button"
                              onClick={() => onSend({ type: 'cit:useSmithy' })}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#a855f7]/50 bg-[#2f1a47] px-3 py-2 text-xs font-bold text-[#e9d5ff]"
                            >
                              <Hammer className="h-3.5 w-3.5" />
                              <span>Kuźnia (2g → +3 karty)</span>
                            </button>
                          )}
                        </div>

                        {magicianMode === 'swap' && !room.abilityUsed && (
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#c084fc]/35 bg-[#29153d] p-2.5 text-xs">
                            <span className="font-bold text-[#e9d5ff]">Wymień rękę z:</span>
                            {opponents.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  onSend({ type: 'cit:abilityMagicianSwap', targetPlayerId: p.id });
                                  setMagicianMode('none');
                                }}
                                className="rounded-lg bg-[#6b21a8] px-3 py-1 font-bold text-white hover:bg-[#7e22ce]"
                              >
                                {p.name} ({p.handCount} kart)
                              </button>
                            ))}
                          </div>
                        )}

                        {magicianMode === 'discard' && !room.abilityUsed && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c084fc]/35 bg-[#29153d] p-2.5 text-xs">
                            <span className="font-bold text-[#e9d5ff]">
                              Zaznacz karty poniżej ({discardSelection.length}), a potem zatwierdź:
                            </span>
                            <button
                              type="button"
                              disabled={discardSelection.length === 0}
                              onClick={() => {
                                onSend({
                                  type: 'cit:abilityMagicianDiscard',
                                  cardIds: discardSelection,
                                });
                                setDiscardSelection([]);
                                setMagicianMode('none');
                              }}
                              className="rounded-lg bg-[#9333ea] px-3.5 py-1.5 font-bold text-white disabled:opacity-40"
                            >
                              Wymień zaznaczone ({discardSelection.length})
                            </button>
                          </div>
                        )}

                        {destroyOpen && you.selectedRoleRank === 8 && !room.abilityUsed && (
                          <div className="rounded-xl border border-[#f87171]/40 bg-[#36141a] p-2.5 text-xs">
                            <p className="mb-1.5 font-bold text-[#fecaca]">
                              Wybierz dzielnicę do zburzenia (koszt − 1 złota):
                            </p>
                            {warlordTargets.length === 0 ? (
                              <p className="text-[#fca5a5]/80">Brak dostępnych celów.</p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {warlordTargets.map((t) => (
                                  <button
                                    key={`${t.playerId}-${t.card.id}`}
                                    type="button"
                                    onClick={() => {
                                      onSend({
                                        type: 'cit:abilityDestroy',
                                        targetPlayerId: t.playerId,
                                        cardId: t.card.id,
                                      });
                                      setDestroyOpen(false);
                                    }}
                                    className="rounded-lg border border-[#f87171]/40 bg-[#5e1c24] px-2.5 py-1.5 text-left hover:bg-[#7f1d1d]"
                                  >
                                    <span className="font-bold text-white">{t.card.name}</span>{' '}
                                    <span className="text-[#fde08d]">({t.cost}g)</span>
                                    <span className="ml-1 text-[#fca5a5]">· {t.playerName}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {labMode && (
                          <div className="rounded-xl border border-[#a855f7]/40 bg-[#29153d] p-2 text-xs text-[#e9d5ff]">
                            Kliknij kartę w ręce poniżej, aby odrzucić ją za +2 złota.{' '}
                            <button
                              type="button"
                              onClick={() => setLabMode(false)}
                              className="ml-2 underline"
                            >
                              Anuluj
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Your Hand directly underneath your actions */}
            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#f0c365]">
                  Twoja ręka ({you.hand.length} kart dzielnic)
                </h3>
                <span className="text-xs text-[#cbb8c2]">
                  {labMode
                    ? 'Wybierz kartę do odrzucenia (+2g)'
                    : magicianMode === 'discard'
                      ? 'Zaznacz karty do wymiany'
                      : isYourTurn && room.phase === 'turn_action' && room.buildsRemaining > 0
                        ? 'Zielone karty możesz wybudować od razu kliknięciem!'
                        : 'Twoje karty na przyszłe tury'}
                </span>
              </div>
              {you.hand.length === 0 ? (
                <p className="text-xs text-[#a38b98]">Nie masz obecnie żadnych kart na ręce.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                  {you.hand.map((card) => {
                    const buildable = canBuildCard(card);
                    const isDup = builtNames.has(card.name);
                    const selectedForDiscard = discardSelection.includes(card.id);
                    const modeLabel = labMode
                      ? 'Odrzuć (+2g)'
                      : magicianMode === 'discard'
                        ? selectedForDiscard
                          ? 'Wybrano do wymiany'
                          : 'Zaznacz do wymiany'
                        : undefined;
                    const interactive = labMode || magicianMode === 'discard' || buildable;
                    return (
                      <CitadelsDistrictCardView
                        key={card.id}
                        card={card}
                        buildable={buildable && !labMode && magicianMode !== 'discard'}
                        isDuplicate={isDup}
                        selected={selectedForDiscard}
                        modeLabel={modeLabel}
                        onClick={
                          interactive
                            ? () => {
                                if (labMode) {
                                  onSend({ type: 'cit:useLaboratory', cardId: card.id });
                                  setLabMode(false);
                                  return;
                                }
                                if (magicianMode === 'discard') {
                                  toggleDiscardCard(card.id);
                                  return;
                                }
                                if (buildable) {
                                  onSend({ type: 'cit:build', cardId: card.id });
                                }
                              }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
