import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Clock,
  Dices,
  Eye,
  Fence,
  LogOut,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shield,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALL_ANIMAL_KEYS,
  ANIMAL_META,
  CREATURE_LABEL,
  HERD_KEYS,
  HerdAnimalKey,
  HerdInventory,
  QUICK_REACTIONS,
  ReactionBroadcast,
  ReactionId,
  RoomState,
  formatRemainingTime,
  getDistinctSpeciesCount,
  getHerdRabbitValue,
} from '../../shared/gameTypes';
import { AnimalToken } from './AnimalToken';
import { Dice3DCanvas } from './Dice3DCanvas';
import { RanchoBoard } from './RanchoBoard';
import { TradePanel } from './TradePanel';
import { PWAInstallButton } from './PWAInstallButton';

interface BoardViewProps {
  room: RoomState;
  youId: string;
  isSpectator: boolean;
  muted: boolean;
  reactions: ReactionBroadcast[];
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onTogglePause: () => void;
  onTrade: (give: Partial<HerdInventory>, receive: Partial<HerdInventory>) => void;
  onProposeTrade: (
    toPlayerId: string,
    give: Partial<HerdInventory>,
    receive: Partial<HerdInventory>,
  ) => void;
  onRespondTrade: (offerId: string, accept: boolean) => void;
  onCancelTrade: () => void;
  onBuyPasture: (tier: 1 | 2 | 4) => void;
  onSelectBadger: (animal: HerdAnimalKey | null) => void;
  onRoll: () => void;
  onRestart: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (reactionId: ReactionId) => void;
}

const formatMiniList = (counts: Partial<HerdInventory>) =>
  ALL_ANIMAL_KEYS.filter((k) => (counts[k] ?? 0) > 0).map((k) => ({
    key: k,
    count: counts[k] ?? 0,
  }));

export const BoardView: React.FC<BoardViewProps> = ({
  room,
  youId,
  isSpectator,
  muted,
  reactions,
  onToggleMute,
  onOpenRules,
  onLeave,
  onTogglePause,
  onTrade,
  onProposeTrade,
  onRespondTrade,
  onCancelTrade,
  onBuyPasture,
  onSelectBadger,
  onRoll,
  onRestart,
  onSendChat,
  onSendReaction,
}) => {
  const [sideTab, setSideTab] = useState<'trade' | 'log'>(isSpectator ? 'log' : 'trade');
  const [mobileTab, setMobileTab] = useState<'table' | 'players' | 'trade' | 'chat'>('table');
  const [chatText, setChatText] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (sideTab === 'log' || mobileTab === 'chat') {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [room.log.length, sideTab, mobileTab]);

  const me = !isSpectator
    ? room.players.find((p) => p.id === youId) ?? null
    : null;
  const activePlayer = room.players[room.currentTurnIndex];
  const isMyTurn = Boolean(me && activePlayer?.id === me.id && room.status === 'playing');
  const canTrade =
    isMyTurn && room.turnPhase === 'trade' && !room.hasTradedThisTurn && !room.paused;
  const canRoll =
    isMyTurn && (room.turnPhase === 'trade' || room.turnPhase === 'roll') && !room.paused;
  const isRolling = room.turnPhase === 'rolling';
  const isHost = Boolean(me?.isHost);

  const opponents = me ? room.players.filter((p) => p.id !== me.id) : room.players;
  const effectiveNow = room.paused && room.pausedAt ? room.pausedAt : now;
  const gameRemainingMs = room.gameDeadline ? room.gameDeadline - effectiveNow : null;
  const turnRemainingMs = room.turnDeadline ? room.turnDeadline - effectiveNow : null;

  const lastRoll = room.lastRoll;
  const hasPredatorAlert = Boolean(
    lastRoll &&
      (lastRoll.foxStruck || lastRoll.wolfStruck) &&
      !lastRoll.blockedFox &&
      !lastRoll.blockedWolf,
  );
  const incomingOffer =
    me && room.pendingTradeOffer?.toId === me.id ? room.pendingTradeOffer : null;

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  return (
    <div className="felt-surface flex min-h-screen flex-col pb-20 text-[#f5efe2] lg:pb-0">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e5d5b5]/15 bg-[#0e241a]/92 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <span className="font-display text-lg font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
            Superfarmer
          </span>

          <div className="flex items-center gap-2.5 text-xs font-medium text-[#e0d4bc] sm:gap-3.5 sm:text-sm tabular-nums">
            <span className="whitespace-nowrap shrink-0">
              <strong className="font-mono text-[#e8b861]">{room.code}</strong>
            </span>
            <span className="hidden text-[#8e9e92] sm:inline" aria-hidden="true">·</span>
            <span className="hidden whitespace-nowrap shrink-0 sm:inline">
              Runda {room.roundNumber}
            </span>
            {room.spectators.filter((s) => s.connected).length > 0 && (
              <>
                <span className="hidden text-[#8e9e92] sm:inline" aria-hidden="true">·</span>
                <span className="hidden items-center gap-1 whitespace-nowrap shrink-0 sm:inline-flex">
                  <Eye className="h-3.5 w-3.5" />
                  {room.spectators.filter((s) => s.connected).length}
                </span>
              </>
            )}
            {gameRemainingMs !== null && (
              <>
                <span className="text-[#8e9e92]" aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                    gameRemainingMs < 60000 ? 'text-[#f38b78]' : 'text-[#f3cb7d]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {formatRemainingTime(gameRemainingMs)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden md:block">
              <PWAInstallButton />
            </div>
            {isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={onTogglePause}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e0d4bc] transition-colors hover:bg-[#19402f] hover:text-white"
                title={room.paused ? 'Wznów grę' : 'Pauza'}
                aria-label={room.paused ? 'Wznów grę' : 'Pauza'}
              >
                {room.paused ? <Play className="h-4 w-4 text-[#e8b861]" /> : <Pause className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e0d4bc] transition-colors hover:bg-[#19402f] hover:text-white"
              aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#e0d4bc] transition-colors hover:bg-[#19402f] hover:text-white whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Zasady</span>
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#e0d4bc] transition-colors hover:bg-[#3f201b] hover:text-[#fde8e3] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Wyjdź</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contextual Status Banners */}
      {(isSpectator || room.paused || room.lastChanceActive || room.timeoutPendingEnd) && (
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 pt-3 sm:px-6">
          {isSpectator && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#8baec4]/35 bg-[#162f3b]/85 px-4 py-2 text-xs font-semibold text-[#d9eefb]">
              <Eye className="h-4 w-4" />
              <span>Tryb obserwatora — oglądasz grę na żywo i możesz pisać na czacie</span>
            </div>
          )}
          {room.paused && (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-[#d4922a]/60 bg-[#4a3210]/90 px-4 py-2 text-xs font-semibold text-[#fff1cf]">
              <Pause className="h-4 w-4" />
              <span>Gra została wstrzymana przez gospodarza</span>
              {isHost && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="rounded-md bg-[#d4922a] px-2.5 py-1 text-[11px] font-bold text-[#1e1307]"
                >
                  Wznów
                </button>
              )}
            </div>
          )}
          {room.lastChanceActive && (
            <div className="rounded-xl border border-[#d4922a]/65 bg-[#462f11]/90 px-4 py-2 text-center text-xs font-semibold text-[#fcebc4]">
              Runda ostatniej szansy! {room.lastChanceTriggeredBy} zebrał(a) komplet — pozostali gracze kończą rundę.
            </div>
          )}
          {room.timeoutPendingEnd && (
            <div className="rounded-xl border border-[#dc6a58]/60 bg-[#4e2119]/90 px-4 py-2 text-center text-xs font-semibold text-[#fde4de]">
              Czas gry upłynął! Dokańczamy bieżącą rundę dla równej liczby kolejek.
            </div>
          )}
        </div>
      )}

      {/* Main Responsive Table Layout */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_356px] sm:px-6">
        {/* Left / Center Area */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Opponents Strip (always visible on desktop, dedicated tab on mobile) */}
          <section
            aria-label="Pozostali gracze"
            className={`${
              mobileTab === 'players' ? 'grid' : 'hidden lg:grid'
            } gap-2.5 ${
              opponents.length <= 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : opponents.length === 3
                ? 'grid-cols-2 lg:grid-cols-3'
                : opponents.length <= 5
                ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
                : 'grid-cols-2 md:grid-cols-4 xl:grid-cols-7'
            }`}
          >
            {opponents.map((opp) => {
              const isTurn = activePlayer?.id === opp.id && room.status === 'playing';
              const species = getDistinctSpeciesCount(opp.herd);
              const val = getHerdRabbitValue(opp.herd);
              return (
                <div
                  key={opp.id}
                  className={`rounded-xl border px-3 py-2.5 transition-all ${
                    isTurn
                      ? 'border-[#d4922a] bg-[#214c37] shadow-[0_0_0_1px_rgba(212,146,42,0.5)]'
                      : 'border-[#e2d1ae]/15 bg-[#10291e]/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: opp.color }}
                      />
                      <span className="truncate text-xs font-semibold text-[#fcf7ec]">
                        {opp.name}
                      </span>
                      {opp.isBot && <Bot className="h-3 w-3 shrink-0 text-[#a5b5a8]" />}
                    </div>
                    <span className="text-[11px] font-bold tabular-nums text-[#e8b861] shrink-0">
                      {species}/5
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                    {ALL_ANIMAL_KEYS.map((k) => {
                      const cnt = opp.herd[k];
                      if (cnt === 0 && !ANIMAL_META[k].isVictoryGoal) return null;
                      return (
                        <div
                          key={k}
                          className={`flex items-center gap-0.5 ${cnt === 0 ? 'opacity-28' : ''}`}
                          title={`${ANIMAL_META[k].label}: ${cnt}`}
                        >
                          <AnimalToken kind={k} size={22} />
                          <span className="text-[11px] font-bold tabular-nums text-[#f3ecdc]">
                            {cnt}
                          </span>
                        </div>
                      );
                    })}
                    {opp.hasBadger && (
                      <div title="Posiada borsuka">
                        <AnimalToken kind="badger" size={22} />
                      </div>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#bfcfbf] tabular-nums">
                    <span>Wartość: {val} kr.</span>
                    {isTurn && <span className="font-semibold text-[#f3cb7d]">Teraz gra</span>}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Central Wooden Dice Tray & Table (visible on desktop or mobile 'table' tab) */}
          <div className={`${mobileTab === 'table' ? 'flex' : 'hidden lg:flex'} flex-col gap-4`}>
            <section className="wood-frame rounded-2xl p-3 sm:p-4">
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_270px]">
                {/* 3D Dice Tray + Floating Reactions */}
                <div
                  className={`flex flex-col gap-2.5 ${
                    hasPredatorAlert && !isRolling ? 'animate-predator-shake' : ''
                  }`}
                >
                  <div className="relative">
                    <Dice3DCanvas
                      lastRoll={lastRoll}
                      showRanchoK6={room.settings.mode === 'rancho'}
                      isRolling={isRolling}
                      className="h-[225px] w-full border border-[#6e4a2e]/50 bg-[#123122] sm:h-[265px]"
                    />
                    {/* Live floating reactions */}
                    {reactions.length > 0 && (
                      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap justify-end gap-1.5">
                        {reactions.slice(-4).map((rx) => (
                          <div
                            key={rx.id}
                            className="animate-soft-fade inline-flex items-center gap-1 rounded-lg border border-[#e3d2b0]/30 bg-[#0d2218]/90 px-2.5 py-1 text-xs font-semibold text-[#fcf7ec] shadow-md"
                          >
                            <span>{rx.emoji}</span>
                            <span style={{ color: rx.senderColor }}>{rx.senderName}</span>
                            <span className="text-[#e3d2b0]">{rx.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick Reaction Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_REACTIONS.map((rx) => (
                      <button
                        key={rx.id}
                        type="button"
                        onClick={() => onSendReaction(rx.id)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#e3d2b0]/18 bg-[#122e22]/85 px-2.5 py-1 text-[11px] font-medium text-[#e9dec7] transition-colors hover:border-[#d4922a]/55 hover:bg-[#1c4433]"
                      >
                        <span>{rx.emoji}</span>
                        <span className="hidden sm:inline">{rx.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Roll outcome summary */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3d2b0]/15 bg-[#122d21]/90 px-4 py-2.5 text-xs sm:text-sm">
                    {lastRoll ? (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-semibold text-[#f3cb7d]">
                          {lastRoll.playerName}:
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <AnimalToken kind={lastRoll.greenFace} size={22} />
                          <span>{CREATURE_LABEL[lastRoll.greenFace]}</span>
                        </span>
                        <span className="text-[#8ea094]">+</span>
                        <span className="inline-flex items-center gap-1">
                          <AnimalToken kind={lastRoll.redFace} size={22} />
                          <span>{CREATURE_LABEL[lastRoll.redFace]}</span>
                        </span>
                        {lastRoll.ranchoK6Value !== undefined && (
                          <span className="font-semibold tabular-nums text-[#f3cb7d]">
                            · K6: {lastRoll.ranchoK6Value}
                          </span>
                        )}
                        {lastRoll.blockedFox || lastRoll.blockedWolf ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#96d5ff]">
                            <Shield className="h-3.5 w-3.5" />
                            Pies obronił!
                          </span>
                        ) : lastRoll.foxStruck || lastRoll.wolfStruck ? (
                          <span className="font-semibold text-[#f59786]">
                            Atak drapieżnika!
                          </span>
                        ) : (
                          <span className="text-[#9ee0b8]">
                            {Object.entries(lastRoll.gains).length > 0
                              ? `Przyrost: ${Object.entries(lastRoll.gains)
                                  .map(([k, v]) => {
                                    const meta = ANIMAL_META[k as keyof HerdInventory];
                                    const count = v ?? 0;
                                    const mod10 = count % 10;
                                    const mod100 = count % 100;
                                    const form =
                                      count === 1
                                        ? meta.label.toLowerCase()
                                        : mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)
                                        ? meta.plural.toLowerCase()
                                        : meta.genitive;
                                    return `+${count} ${form}`;
                                  })
                                  .join(', ')}`
                              : 'Brak nowych par'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[#cbbda4]">
                        Pierwszy rzut wykonuje{' '}
                        <strong className="text-[#fcf6e8]">{activePlayer?.name}</strong>.
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Column inside Table: Turn Action + Bank */}
                <div className="flex flex-col justify-between gap-3">
                  <div className="rounded-xl border border-[#d6c29d]/20 bg-[#122e22]/90 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#c4b79d]">
                          Aktualna tura
                        </div>
                        <div className="flex items-center gap-2 truncate text-sm font-bold text-[#fcf7ec]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: activePlayer?.color ?? '#d4922a' }}
                          />
                          <span className="truncate">
                            {isMyTurn ? 'Twoja tura!' : activePlayer?.name ?? '—'}
                          </span>
                        </div>
                      </div>
                      {turnRemainingMs !== null && room.status === 'playing' && (
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            turnRemainingMs < 15000 ? 'text-[#f59786]' : 'text-[#e8b861]'
                          }`}
                        >
                          {Math.max(0, Math.ceil(turnRemainingMs / 1000))}s
                        </span>
                      )}
                    </div>

                    {/* Badger selector */}
                    {room.settings.useBadger &&
                      isMyTurn &&
                      me?.hasBadger &&
                      room.turnPhase === 'trade' && (
                        <div className="mt-3 rounded-lg border border-[#d8c499]/35 bg-[#1b3e2f] p-2.5">
                          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#f3dca9]">
                            <AnimalToken kind="badger" size={22} />
                            <span>Użyj borsuka do pary:</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(['rabbit', 'sheep', 'pig', 'cow'] as HerdAnimalKey[]).map((a) => {
                              const selected = room.pendingBadgerAnimal === a;
                              return (
                                <button
                                  key={a}
                                  type="button"
                                  onClick={() => onSelectBadger(selected ? null : a)}
                                  className={`flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                                    selected
                                      ? 'bg-[#d4922a] text-[#1e1307]'
                                      : 'bg-[#0e241a] text-[#dfd3bc] hover:bg-[#173a2a]'
                                  }`}
                                >
                                  <AnimalToken kind={a} size={18} />
                                  <span>{ANIMAL_META[a].label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {!isSpectator && (
                      <button
                        type="button"
                        disabled={!canRoll || isRolling}
                        onClick={onRoll}
                        className={`mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all ${
                          canRoll && !isRolling
                            ? 'bg-[#d4922a] text-[#1e1307] shadow-[0_4px_14px_rgba(212,146,42,0.35)] hover:bg-[#e5a238] active:scale-[0.98]'
                            : 'cursor-not-allowed bg-[#243d31] text-[#8ea094]'
                        }`}
                      >
                        <Dices className={`h-5 w-5 ${isRolling ? 'animate-spin' : ''}`} />
                        <span>
                          {room.paused
                            ? 'Gra wstrzymana'
                            : isRolling
                            ? 'Kostki w ruchu...'
                            : isMyTurn
                            ? 'Rzuć kostkami'
                            : `Ruch: ${activePlayer?.name ?? '...'}`}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Bank */}
                  <div className="rounded-xl border border-[#d6c29d]/20 bg-[#0d2218]/90 p-3.5">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#e6d5b2]">
                      <span>Stado główne (bank)</span>
                      {room.settings.useBadger && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#cbbda4]">
                          <AnimalToken kind="badger" size={18} />
                          {room.badgerInPool ? 'W puli' : 'U gracza'}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {ALL_ANIMAL_KEYS.map((k) => (
                        <div
                          key={k}
                          className="flex flex-col items-center gap-0.5 rounded-lg bg-[#143325]/80 py-1.5"
                          title={ANIMAL_META[k].label}
                        >
                          <AnimalToken kind={k} size={28} />
                          <span
                            className={`text-xs font-bold tabular-nums ${
                              room.bank[k] === 0 ? 'text-[#f2917e]' : 'text-[#f5efe2]'
                            }`}
                          >
                            {room.bank[k]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Shared Rancho Pasture Board when Rancho mode is active */}
              {room.settings.mode === 'rancho' && (
                <div className="mt-3">
                  <RanchoBoard room={room} />
                </div>
              )}
            </section>

            {/* My Farm Board */}
            {me && (
              <section className="parchment-card rounded-2xl border border-[#8c6642]/55 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d5c4a7] pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/20"
                      style={{ backgroundColor: me.color }}
                    />
                    <h2 className="font-display text-lg font-bold text-[#241911] sm:text-xl">
                      Twoja farma — {me.name}
                    </h2>
                    {me.hasBadger && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3f3b33]">
                        · <AnimalToken kind="badger" size={20} /> Borsuk
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tabular-nums text-[#54402f]">
                    <span>Gatunki: {getDistinctSpeciesCount(me.herd)}/5</span>
                    <span aria-hidden="true">·</span>
                    <span>Wartość: {getHerdRabbitValue(me.herd)} kr.</span>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-4 gap-2 sm:grid-cols-7 sm:gap-2.5">
                  {ALL_ANIMAL_KEYS.map((k) => {
                    const meta = ANIMAL_META[k];
                    const cnt = me.herd[k];
                    const isGoal = meta.isVictoryGoal;
                    const ownedGoal = isGoal && cnt > 0;
                    return (
                      <div
                        key={`${k}-${cnt}`}
                        className={`animate-token-pop flex flex-col items-center rounded-xl border px-1.5 py-2 transition-colors sm:px-2 sm:py-2.5 ${
                          ownedGoal
                            ? 'border-[#2c7a50]/60 bg-[#e6f1e9]'
                            : cnt > 0
                            ? 'border-[#c8b290] bg-[#fcf8f0]'
                            : 'border-[#d6c6ac] bg-[#ece3d1]/65 opacity-75'
                        }`}
                      >
                        <AnimalToken kind={k} size={42} count={cnt} />
                        <span className="mt-1.5 text-center text-[11px] font-semibold leading-tight text-[#2d2015] sm:text-xs">
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {room.settings.mode === 'rancho' && (
                  <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-[#d8c8ad] pt-3 text-xs text-[#4a392b]">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Fence className="h-4 w-4 text-[#8c5a18]" />
                      Twoje pastwiska:
                    </span>
                    {([1, 2, 4] as const).map((tier) => (
                      <span key={tier} className="font-semibold tabular-nums">
                        #{tier}: {me.pastures[tier]} szt.
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Right Side Column (desktop) / Tabbed View (mobile) */}
        <aside
          className={`${
            mobileTab === 'trade' || mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
          } min-h-[420px] flex-col rounded-2xl border border-[#e3d2b0]/20 bg-[#10291e]/92 p-4`}
        >
          <div className="mb-3 hidden grid-cols-2 gap-1 rounded-lg bg-[#091a12] p-1 lg:grid">
            {!isSpectator && (
              <button
                type="button"
                onClick={() => setSideTab('trade')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  sideTab === 'trade'
                    ? 'bg-[#d4922a] text-[#1e1307]'
                    : 'text-[#cabca2] hover:text-white'
                }`}
              >
                Wymiana
              </button>
            )}
            <button
              type="button"
              onClick={() => setSideTab('log')}
              className={`${
                isSpectator ? 'col-span-2' : ''
              } inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                sideTab === 'log' || isSpectator
                  ? 'bg-[#d4922a] text-[#1e1307]'
                  : 'text-[#cabca2] hover:text-white'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Historia / Czat</span>
            </button>
          </div>

          {me && !isSpectator && (sideTab === 'trade' && mobileTab !== 'chat' || mobileTab === 'trade') ? (
            <TradePanel
              room={room}
              me={me}
              canTrade={canTrade}
              onTrade={onTrade}
              onProposeTrade={onProposeTrade}
              onCancelTrade={onCancelTrade}
              onBuyPasture={onBuyPasture}
            />
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              <div className="farm-scroll max-h-[430px] flex-1 space-y-2 overflow-y-auto pr-1 text-xs">
                {room.log.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg px-2.5 py-2 leading-relaxed ${
                      entry.type === 'predator'
                        ? 'bg-[#461d17]/75 text-[#fde4de]'
                        : entry.type === 'win'
                        ? 'bg-[#5c4314]/85 font-semibold text-[#fdf0cf]'
                        : entry.type === 'chat'
                        ? 'border border-[#e3d2b0]/15 bg-[#173b2b] text-[#f5efe2]'
                        : entry.type === 'trade'
                        ? 'bg-[#173629]/85 text-[#dceadf]'
                        : 'bg-[#0c2017]/80 text-[#c9bca4]'
                    }`}
                  >
                    {entry.type === 'chat' && entry.playerName && (
                      <strong
                        className="mr-1.5"
                        style={{ color: entry.playerColor ?? '#f3cb7d' }}
                      >
                        {entry.playerName}:
                      </strong>
                    )}
                    {entry.message}
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={180}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Napisz do graczy..."
                  className="min-w-0 flex-1 rounded-lg border border-[#b99b6c]/35 bg-[#091a12] px-3 py-2 text-xs text-[#fcf7ec] placeholder-[#827d70] outline-none focus:border-[#d4922a]"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#d4922a] text-[#1e1307] transition-colors hover:bg-[#e5a238] disabled:opacity-45"
                  aria-label="Wyślij wiadomość"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {/* Series Rematch Scoreboard */}
          {room.seriesScores.length > 0 && (
            <div className="mt-4 border-t border-[#e3d2b0]/12 pt-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[#e8c67d]">
                Tabela serii ({room.gamesPlayedInRoom} {room.gamesPlayedInRoom === 1 ? 'partia' : 'partii'})
              </div>
              <div className="space-y-1 text-xs">
                {room.seriesScores.slice(0, 4).map((s) => (
                  <div key={s.playerId} className="flex items-center justify-between text-[#d7ccb6]">
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums shrink-0">{s.wins} zw.</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Win checklist */}
          {me && (
            <div className="mt-auto border-t border-[#e3d2b0]/12 pt-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[#d6c6a8]">
                Cel: po 1 sztuce z każdego gatunku
              </div>
              <div className="flex items-center justify-between gap-1">
                {HERD_KEYS.map((k) => {
                  const done = me.herd[k] > 0;
                  return (
                    <div
                      key={k}
                      className={`rounded-md p-0.5 transition-opacity ${
                        done ? 'bg-[#2c7a50]/35 opacity-100' : 'opacity-35'
                      }`}
                      title={ANIMAL_META[k].label}
                    >
                      <AnimalToken kind={k} size={28} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Mobile Sticky Bottom Navigation (<= 15% height, >= 44px touch targets) */}
      <nav
        aria-label="Nawigacja mobilna"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e5d5b5]/20 bg-[#0d2118]/96 backdrop-blur-md lg:hidden"
      >
        <div className={`grid ${isSpectator ? 'grid-cols-3' : 'grid-cols-4'}`}>
          <button
            type="button"
            onClick={() => setMobileTab('table')}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === 'table' ? 'text-[#f3cb7d]' : 'text-[#b7c0b7]'
            }`}
          >
            <Dices className="h-5 w-5" />
            <span>Stół</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('players')}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === 'players' ? 'text-[#f3cb7d]' : 'text-[#b7c0b7]'
            }`}
          >
            <Users className="h-5 w-5" />
            <span>Gracze ({opponents.length})</span>
          </button>
          {!isSpectator && (
            <button
              type="button"
              onClick={() => {
                setSideTab('trade');
                setMobileTab('trade');
              }}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                mobileTab === 'trade' ? 'text-[#f3cb7d]' : 'text-[#b7c0b7]'
              }`}
            >
              <ArrowRight className="h-5 w-5" />
              <span>Wymiana</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSideTab('log');
              setMobileTab('chat');
            }}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              mobileTab === 'chat' ? 'text-[#f3cb7d]' : 'text-[#b7c0b7]'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            <span>Czat</span>
          </button>
        </div>
      </nav>

      {/* Incoming P2P Trade Offer Modal */}
      {incomingOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="parchment-card w-full max-w-md rounded-2xl border border-[#b98732] p-6">
            <h3 className="font-display text-2xl font-bold text-[#241911]">
              Propozycja wymiany
            </h3>
            <p className="mt-1 text-sm text-[#5d4a39]">
              <strong>{incomingOffer.fromName}</strong> chce się z Tobą wymienić według tabeli:
            </p>

            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-[#d6c5a9] bg-[#faf6ec] p-3.5">
              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-[#1d633d]">
                  Otrzymujesz:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formatMiniList(incomingOffer.give).map((it) => (
                    <div key={it.key} className="flex items-center gap-1 text-xs font-bold tabular-nums">
                      <AnimalToken kind={it.key} size={28} />
                      <span>{it.count}×</span>
                    </div>
                  ))}
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-[#8a6539]" />
              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-[#962d1f]">
                  Oddajesz:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formatMiniList(incomingOffer.receive).map((it) => (
                    <div key={it.key} className="flex items-center gap-1 text-xs font-bold tabular-nums">
                      <AnimalToken kind={it.key} size={28} />
                      <span>{it.count}×</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onRespondTrade(incomingOffer.id, false)}
                className="rounded-lg border border-[#b99d73] bg-[#f4ebda] py-2.5 text-sm font-semibold text-[#3c2718] hover:bg-[#e8dac0]"
              >
                Odrzuć
              </button>
              <button
                type="button"
                onClick={() => onRespondTrade(incomingOffer.id, true)}
                className="rounded-lg bg-[#1d4d35] py-2.5 text-sm font-semibold text-[#fcf8ef] hover:bg-[#153b28]"
              >
                Akceptuj
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Podium Modal with Highlights & Rematch Scoreboard */}
      {room.status === 'finished' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="parchment-card farm-scroll max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#b98732] p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d4922a]/20 text-[#9c620b]">
                <Trophy className="h-8 w-8" />
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#241911] sm:text-3xl">
                {room.rankings[0]?.name} zostaje Superfarmerem!
              </h2>
              <p className="mt-1 text-sm text-[#5d4a39]">
                {room.winReason === 'time_up'
                  ? 'Koniec wyznaczonego czasu — zadecydowała najwyższa wartość stada.'
                  : room.winReason === 'last_chance'
                  ? 'Wynik ustalony po rundzie ostatniej szansy.'
                  : 'Zgromadzono komplet wszystkich 5 gatunków zwierząt!'}
              </p>
            </div>

            {/* Rankings with per-player stats */}
            <div className="mt-5 space-y-2">
              {room.rankings.map((r, i) => (
                <div
                  key={r.playerId}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 ${
                    i === 0
                      ? 'border-[#d4922a] bg-[#faf0d3]'
                      : 'border-[#d6c5a9] bg-[#faf6ec]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-sm font-bold tabular-nums text-[#6d5843]">
                      {i + 1}.
                    </span>
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    <div>
                      <div className="text-sm font-semibold text-[#241911]">{r.name}</div>
                      <div className="text-[11px] tabular-nums text-[#6e5a47]">
                        Rzuty: {r.stats.rolls} · Wymiany: {r.stats.trades} · Psy: {r.stats.dogsUsed} · Straty: {r.stats.animalsLost}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-bold tabular-nums text-[#473526]">
                    {r.speciesCount}/5 gat. · {r.rabbitValue} kr.
                  </div>
                </div>
              ))}
            </div>

            {/* Match Highlights */}
            {(room.highlights.bestRoll ||
              room.highlights.bestTrader ||
              room.highlights.mostUnlucky ||
              room.highlights.bestDefender) && (
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {room.highlights.bestRoll && (
                  <div className="rounded-lg border border-[#d6c5a9] bg-[#f4efe3] px-3 py-2 text-xs">
                    <div className="font-semibold text-[#1d4d35]">Najlepszy rzut</div>
                    <div className="mt-0.5 text-[#3d2d20]">
                      {room.highlights.bestRoll.name}: {room.highlights.bestRoll.summary}
                    </div>
                  </div>
                )}
                {room.highlights.bestTrader && (
                  <div className="rounded-lg border border-[#d6c5a9] bg-[#f4efe3] px-3 py-2 text-xs">
                    <div className="font-semibold text-[#7a4f0c]">Najlepszy handlarz</div>
                    <div className="mt-0.5 text-[#3d2d20]">
                      {room.highlights.bestTrader.name} ({room.highlights.bestTrader.trades} wymian)
                    </div>
                  </div>
                )}
                {room.highlights.bestDefender && (
                  <div className="rounded-lg border border-[#d6c5a9] bg-[#f4efe3] px-3 py-2 text-xs">
                    <div className="font-semibold text-[#2a5473]">Najlepsza obrona</div>
                    <div className="mt-0.5 text-[#3d2d20]">
                      {room.highlights.bestDefender.name} ({room.highlights.bestDefender.dogs} użytych psów)
                    </div>
                  </div>
                )}
                {room.highlights.mostUnlucky && (
                  <div className="rounded-lg border border-[#d6c5a9] bg-[#f4efe3] px-3 py-2 text-xs">
                    <div className="font-semibold text-[#8c2b1e]">Największy pechowiec</div>
                    <div className="mt-0.5 text-[#3d2d20]">
                      {room.highlights.mostUnlucky.name} (stracił {room.highlights.mostUnlucky.lost} szt.)
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {isHost && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1d4d35] px-5 py-2.5 text-sm font-semibold text-[#fcf8ef] transition-colors hover:bg-[#153b28]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Zagraj ponownie (rewanż)</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="rounded-lg border border-[#b99d73] bg-[#f4ebda] px-5 py-2.5 text-sm font-semibold text-[#2d2015] transition-colors hover:bg-[#e8dac0]"
              >
                Wróć do lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
