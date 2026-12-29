import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  Gavel,
  Hexagon,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import {
  KEYFLOWER_COLORS,
  KEYFLOWER_COLOR_META,
  KEYFLOWER_QUICK_REACTIONS,
  KEYFLOWER_RESOURCES,
  KEYFLOWER_RESOURCE_META,
  KEYFLOWER_SEASON_META,
  KeyflowerClientMessage,
  KeyflowerColor,
  KeyflowerReactionBroadcast,
  KeyflowerReactionId,
  KeyflowerResource,
  KeyflowerRoomState,
  getKeyflowerTileDef,
} from '../../../shared/keyflowerTypes';
import {
  KeyflowerBoatVisual,
  KeyflowerHexCard,
  KeypleMeeple,
  ResourceCube,
} from './KeyflowerVisuals';
import { TableDrawer } from '../TableDrawer';

interface KeyflowerBoardViewProps {
  room: KeyflowerRoomState;
  youId: string;
  isSpectator: boolean;
  reactions: KeyflowerReactionBroadcast[];
  onSend: (msg: KeyflowerClientMessage) => void;
  onReact: (id: KeyflowerReactionId) => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

function formatCost(cost: Partial<Record<KeyflowerResource, number>>): string {
  const parts: string[] = [];
  for (const r of KEYFLOWER_RESOURCES) {
    const n = cost[r];
    if (n) parts.push(`${n} ${KEYFLOWER_RESOURCE_META[r].label.slice(0, 3)}.`);
  }
  return parts.join(', ');
}

export const KeyflowerBoardView: React.FC<KeyflowerBoardViewProps> = ({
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
  const [selectedColor, setSelectedColor] = useState<KeyflowerColor>('red');
  const [selectedCount, setSelectedCount] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const you = room.players.find((p) => p.id === youId);
  const opponents = room.players.filter((p) => p.id !== youId);
  const isHost = Boolean(you?.isHost);
  const activePlayer = room.players[room.currentPlayerIndex];
  const isYourTurn = !isSpectator && activePlayer?.id === youId && room.status === 'playing';
  const seasonMeta = KEYFLOWER_SEASON_META[room.season];

  const remainingSeconds =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - nowMs) / 1000))
      : null;

  const lastEvent = [...room.log].reverse().find((l) => l.type !== 'chat') ?? null;

  const canAffordUpgrade = (cost: Partial<Record<KeyflowerResource, number>>) => {
    if (!you) return false;
    return KEYFLOWER_RESOURCES.every((r) => you.resources[r] >= (cost[r] ?? 0));
  };

  const winner = room.players.find((p) => p.id === room.winnerId);
  const sortedByScore = [...room.players].sort((a, b) => b.score - a.score);

  const openDrawer = (tab: 'log' | 'chat') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#172b20_0%,#0f1813_60%,#0a110d_100%)] text-[#eef5ef]">
      {/* Slim Header */}
      <header className="sticky top-0 z-30 border-b border-[#86efac]/18 bg-[#132018]/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#c5d9ca] hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Wyjdź</span>
            </button>
            <div className="flex items-center gap-2">
              <Hexagon className="h-4 w-4 text-[#86efac]" />
              <span className="font-display text-base font-bold text-[#f7fcf8]">Keyflower</span>
              <span className="font-mono text-xs font-bold text-[#86efac]">{room.code}</span>
            </div>
            <span
              style={{
                borderColor: seasonMeta.borderHex,
                backgroundColor: seasonMeta.bgHex,
                color: seasonMeta.hex,
              }}
              className="rounded-lg border px-2.5 py-0.5 text-xs font-bold"
            >
              {seasonMeta.label} ({room.seasonIndex + 1}/4)
            </span>
            <span className="hidden text-xs text-[#bdd1c2] sm:inline">
              {isYourTurn ? (
                <strong className="text-[#86efac]">Twoja tura!</strong>
              ) : (
                <>
                  Tura: <strong className="text-[#f7fcf8]">{activePlayer?.name ?? '—'}</strong>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {remainingSeconds !== null && room.status === 'playing' && (
              <span
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                  remainingSeconds <= 15
                    ? 'bg-[#7f1d1d] text-[#fecaca]'
                    : 'bg-[#1e3326] text-[#86efac]'
                }`}
              >
                {remainingSeconds}s
              </span>
            )}
            <button
              type="button"
              onClick={() => openDrawer('chat')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#86efac]/25 bg-[#192920] px-2.5 py-1.5 text-xs font-semibold hover:bg-[#233a2d]"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#86efac]" />
              <span className="hidden sm:inline">Dziennik i czat</span>
            </button>
            {isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:togglePause' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#86efac]/25 bg-[#192920] px-2.5 py-1.5 text-xs font-semibold"
              >
                {room.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{room.paused ? 'Wznów' : 'Pauza'}</span>
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => onSend({ type: 'game:restart' })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#86efac]/25 bg-[#192920] px-2.5 py-1.5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Od nowa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1 rounded-lg border border-[#86efac]/30 bg-[#192920] px-2.5 py-1.5 text-xs font-semibold text-[#86efac]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Instrukcja</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sticky Worker Selector Toolbar (ALWAYS reachable while scrolling Market / Villages) */}
      {!isSpectator && you && (
        <div className="z-20 border-b border-[#86efac]/20 bg-[#15241c]/95 px-4 py-2 shadow-lg backdrop-blur sm:sticky sm:top-[50px]">
          <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {KEYFLOWER_COLORS.map((c) => {
                const m = KEYFLOWER_COLOR_META[c];
                const cnt = you.keyples[c];
                const active = selectedColor === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    style={{
                      backgroundColor: active ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.04)',
                      borderColor: active ? m.hex : `${m.borderHex}55`,
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1 text-xs font-bold text-[#eef5ef] transition ${
                      active ? 'scale-105 shadow-md ring-1 ring-white/40' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <KeypleMeeple color={c} className="h-4 w-4" />
                    <span className="hidden sm:inline">{m.label}</span>
                    <span className="rounded bg-black/35 px-1.5 font-mono text-[#fef08a]">{cnt}</span>
                  </button>
                );
              })}

              <div className="flex items-center gap-1 rounded-xl border border-[#86efac]/20 bg-[#0e1712] px-2 py-1 text-xs">
                <span className="text-[#bdd1c2]">Ilość:</span>
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSelectedCount(n)}
                    className={`h-6 w-6 rounded font-mono text-xs font-black ${
                      selectedCount === n
                        ? 'bg-[#34d399] text-[#052e16]'
                        : 'text-[#cde0d1] hover:bg-white/10'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <span className="ml-1 hidden items-center gap-0.5 border-l border-white/10 pl-1.5 md:inline-flex">
                  {Array.from({ length: selectedCount }).map((_, idx) => (
                    <KeypleMeeple key={idx} color={selectedColor} className="h-3.5 w-3.5" />
                  ))}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#86efac]/20 bg-[#0e1712] px-2.5 py-1">
                {KEYFLOWER_RESOURCES.map((r) => (
                  <ResourceCube key={r} resource={r} count={you.resources[r]} size="sm" />
                ))}
              </div>
              {isYourTurn && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'kf:pass' })}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#475569] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#64748b]"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  <span>Pasuj</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {reactions.length > 0 && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-1.5">
          {reactions.slice(-3).map((rx) => (
            <div
              key={rx.id}
              className="flex items-center gap-2 rounded-full border border-[#86efac]/40 bg-[#192920]/95 px-4 py-1.5 text-xs font-semibold shadow-xl"
            >
              <span className="text-base">{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span className="text-[#f7fcf8]">{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      <TableDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={room.log}
        reactions={KEYFLOWER_QUICK_REACTIONS}
        isSpectator={isSpectator}
        accentHex="#86efac"
        panelBg="#15221a"
        headerBg="#1b2c22"
        borderColor="rgba(134,239,172,0.2)"
        onSendChat={(text) => onSend({ type: 'chat:send', text })}
        onReact={(id) => onReact(id as KeyflowerReactionId)}
        initialTab={drawerTab}
        getEntryClass={(type) =>
          `rounded-lg px-2.5 py-1.5 leading-snug ${
            type === 'season'
              ? 'bg-[#122b45] font-semibold text-[#bfdbfe]'
              : type === 'upgrade'
                ? 'bg-[#2e2812] text-[#fde68a]'
                : type === 'bid'
                  ? 'bg-[#1e3024] text-[#d1fae5]'
                  : type === 'win'
                    ? 'bg-[#382a0e] font-bold text-[#fde08d]'
                    : 'bg-[#0e1712] text-[#d9e8dc]'
          }`
        }
      />

      <main className="mx-auto max-w-[1480px] space-y-4 px-4 py-4">
        {/* Finished Banner */}
        {room.status === 'finished' && (
          <section className="rounded-2xl border border-[#facc15]/50 bg-gradient-to-r from-[#1a3328] via-[#132642] to-[#1a3328] p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-9 w-9 text-[#facc15]" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#f7fcf8]">
                    Zwycięzca: {winner?.name ?? '—'}!
                  </h2>
                  <p className="text-sm text-[#d4e8dc]">{room.winReason}</p>
                </div>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => onSend({ type: 'game:restart' })}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#34d399] px-5 py-2.5 text-sm font-bold text-[#052e16] hover:bg-[#6ee7b7]"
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
                  className="rounded-xl border border-[#86efac]/25 bg-[#0f1a14]/85 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-[#f7fcf8]">
                    <span>
                      {idx + 1}. {p.name}
                    </span>
                    <span className="font-mono text-base text-[#facc15]">{p.score} pkt</span>
                  </div>
                  {p.scoreBreakdown && (
                    <p className="mt-1 text-[11px] text-[#bdd1c2]">
                      Kafle: {p.scoreBreakdown.tileVp} · Złoto: {p.scoreBreakdown.goldVp} · Zima:{' '}
                      {p.scoreBreakdown.winterVp}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Full-Width Seasonal Auction Market */}
        <section className="rounded-2xl border border-[#86efac]/22 bg-[#16231b] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f7fcf8]">
                Targ sezonowy — {seasonMeta.label} ({room.marketTiles.length} kafelków)
              </h2>
              <p className="text-xs text-[#bdd1c2]">
                Wybierz kolor i liczbę ludzików w pasku u góry, a potem kliknij{' '}
                <strong className="text-[#facc15]">Licytuj</strong> lub{' '}
                <strong className="text-[#86efac]">Praca</strong>.
                {lastEvent && (
                  <button
                    type="button"
                    onClick={() => openDrawer('log')}
                    className="ml-2 text-[#9eb5a5] underline decoration-dotted hover:text-white"
                  >
                    Ostatnio: {lastEvent.message}
                  </button>
                )}
              </p>
            </div>
            {room.boats.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {room.boats.map((b) => (
                  <KeyflowerBoatVisual key={b.id} boat={b} />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {room.marketTiles.map((mt) => {
              const def = getKeyflowerTileDef(mt.defId);
              const bidder = mt.highestBidderId
                ? room.players.find((p) => p.id === mt.highestBidderId)
                : null;
              const canBid =
                isYourTurn &&
                (you?.keyples[selectedColor] ?? 0) >= selectedCount &&
                (!mt.bidColor || mt.bidColor === selectedColor) &&
                selectedCount > mt.highestBidCount;
              const canActivate =
                isYourTurn &&
                def.category !== 'scoring' &&
                (you?.keyples[selectedColor] ?? 0) >= selectedCount &&
                (!mt.actColor || mt.actColor === selectedColor) &&
                selectedCount > mt.lastActivationCount &&
                mt.totalWorkers + selectedCount <= 6;
              return (
                <KeyflowerHexCard
                  key={mt.id}
                  def={def}
                  lockedColor={mt.actColor}
                  totalWorkers={mt.totalWorkers}
                  bidColor={mt.bidColor}
                  bidCount={mt.highestBidCount}
                  bidderName={bidder?.name ?? null}
                  actions={
                    isYourTurn ? (
                      <div
                        className={`grid gap-1.5 ${
                          def.category !== 'scoring' ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={!canBid}
                          onClick={() =>
                            onSend({
                              type: 'kf:bid',
                              tileId: mt.id,
                              color: selectedColor,
                              count: selectedCount,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#eab308] py-1.5 text-[11px] font-bold text-[#1c1406] hover:bg-[#facc15] disabled:opacity-35"
                        >
                          <Gavel className="h-3 w-3" />
                          Licytuj
                        </button>
                        {def.category !== 'scoring' && (
                          <button
                            type="button"
                            disabled={!canActivate}
                            onClick={() =>
                              onSend({
                                type: 'kf:activateMarket',
                                tileId: mt.id,
                                color: selectedColor,
                                count: selectedCount,
                              })
                            }
                            title={`Wymaga min. ${mt.lastActivationCount + 1} ludzików`}
                            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#34d399] py-1.5 text-[11px] font-bold text-[#052e16] hover:bg-[#6ee7b7] disabled:opacity-35"
                          >
                            Praca ({mt.lastActivationCount + 1}+)
                          </button>
                        )}
                      </div>
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        </section>

        {/* YOUR VILLAGE — Hero Section first */}
        {!isSpectator && you && (
          <section
            className={`rounded-2xl border-2 p-4 shadow-xl ${
              isYourTurn
                ? 'border-[#34d399]/75 bg-[#182c21]'
                : 'border-[#86efac]/35 bg-[#17261d]'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  style={{ backgroundColor: you.color }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#141008]"
                >
                  {you.name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#f7fcf8]">
                      Twoja wioska ({you.village.length} kafelków)
                    </h2>
                    {you.passed && (
                      <span className="rounded bg-[#334155] px-1.5 py-0.5 text-[10px] font-bold text-[#cbd5e1]">
                        Pas
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#bdd1c2]">
                    Wszystkich ludzików: {you.totalKeyples}
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-[#2a2713] px-3 py-1 font-mono text-sm font-black text-[#fde08d]">
                ~{you.score} pkt
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {you.village.map((tile) => {
                const def = getKeyflowerTileDef(tile.defId);
                const canAct =
                  isYourTurn &&
                  def.category !== 'scoring' &&
                  (you.keyples[selectedColor] ?? 0) >= selectedCount &&
                  (!tile.lockedColor || tile.lockedColor === selectedColor) &&
                  selectedCount > tile.lastActivationCount &&
                  tile.totalWorkers + selectedCount <= 6;
                const canUpg =
                  isYourTurn && !tile.upgraded && canAffordUpgrade(def.upgradeCost);
                return (
                  <KeyflowerHexCard
                    key={tile.id}
                    def={def}
                    compact
                    upgraded={tile.upgraded}
                    lockedColor={tile.lockedColor}
                    totalWorkers={tile.totalWorkers}
                    actions={
                      isYourTurn && (def.category !== 'scoring' || !tile.upgraded) ? (
                        <div className="flex flex-col gap-1">
                          {def.category !== 'scoring' && (
                            <button
                              type="button"
                              disabled={!canAct}
                              onClick={() =>
                                onSend({
                                  type: 'kf:activateVillage',
                                  ownerId: you.id,
                                  tileId: tile.id,
                                  color: selectedColor,
                                  count: selectedCount,
                                })
                              }
                              className="rounded-lg bg-[#34d399] py-1 text-[10px] font-bold text-[#052e16] disabled:opacity-30"
                            >
                              Pracuj ({selectedCount})
                            </button>
                          )}
                          {!tile.upgraded && (
                            <button
                              type="button"
                              disabled={!canUpg}
                              onClick={() => onSend({ type: 'kf:upgradeTile', tileId: tile.id })}
                              title={`Koszt: ${formatCost(def.upgradeCost)}`}
                              className="inline-flex items-center justify-center gap-0.5 rounded-lg bg-[#eab308] py-1 text-[10px] font-bold text-[#1c1406] disabled:opacity-30"
                            >
                              <ArrowUpCircle className="h-3 w-3" />
                              Ulepsz
                            </button>
                          )}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Opponents' Villages */}
        {opponents.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#bdd1c2]">
              Wioski rywali (możesz wysłać tam swoich ludzików!)
            </h3>
            <div
              className={`grid gap-3 ${
                opponents.length === 1 ? 'md:grid-cols-1' : 'md:grid-cols-2'
              }`}
            >
              {opponents.map((p) => {
                const isActive = activePlayer?.id === p.id && room.status === 'playing';
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-3.5 ${
                      isActive
                        ? 'border-[#facc15] bg-[#1e2d22] ring-1 ring-[#facc15]/40'
                        : 'border-[#86efac]/18 bg-[#15221a]'
                    }`}
                  >
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          style={{ backgroundColor: p.color }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#141008]"
                        >
                          {p.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-[#f7fcf8]">
                              {p.name}
                            </span>
                            {p.passed && (
                              <span className="rounded bg-[#334155] px-1.5 py-0.5 text-[10px] font-bold text-[#cbd5e1]">
                                Pas
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#bdd1c2]">
                            Ludziki: {p.totalKeyples} · Kafle: {p.village.length}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {KEYFLOWER_RESOURCES.filter((r) => p.resources[r] > 0).map((r) => (
                            <ResourceCube key={r} resource={r} count={p.resources[r]} size="sm" />
                          ))}
                        </div>
                        <span className="rounded-lg bg-[#2a2713] px-2.5 py-1 font-mono text-xs font-black text-[#fde08d]">
                          ~{p.score} pkt
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                      {p.village.map((tile) => {
                        const def = getKeyflowerTileDef(tile.defId);
                        const canAct =
                          isYourTurn &&
                          def.category !== 'scoring' &&
                          (you?.keyples[selectedColor] ?? 0) >= selectedCount &&
                          (!tile.lockedColor || tile.lockedColor === selectedColor) &&
                          selectedCount > tile.lastActivationCount &&
                          tile.totalWorkers + selectedCount <= 6;
                        return (
                          <KeyflowerHexCard
                            key={tile.id}
                            def={def}
                            compact
                            upgraded={tile.upgraded}
                            lockedColor={tile.lockedColor}
                            totalWorkers={tile.totalWorkers}
                            actions={
                              isYourTurn && def.category !== 'scoring' ? (
                                <button
                                  type="button"
                                  disabled={!canAct}
                                  onClick={() =>
                                    onSend({
                                      type: 'kf:activateVillage',
                                      ownerId: p.id,
                                      tileId: tile.id,
                                      color: selectedColor,
                                      count: selectedCount,
                                    })
                                  }
                                  className="w-full rounded-lg bg-[#34d399] py-1 text-[10px] font-bold text-[#052e16] disabled:opacity-30"
                                >
                                  Pracuj ({selectedCount})
                                </button>
                              ) : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
