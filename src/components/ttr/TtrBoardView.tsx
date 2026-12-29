import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  Compass,
  Crown,
  Eye,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Send,
  Ticket,
  TrainFront,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  TTR_COLOR_META,
  TTR_CARD_COLORS,
  TTR_INITIAL_STATIONS,
  TTR_QUICK_REACTIONS,
  TTR_ROUTE_POINTS,
  TtrCardColor,
  TtrCity,
  TtrReactionBroadcast,
  TtrReactionId,
  TtrRoomState,
  TtrRoute,
  TtrTrainColor,
} from '../../../shared/ttrTypes';
import { TTR_CITY_BY_ID, TTR_ROUTE_BY_ID, TTR_ROUTES } from '../../../shared/ttrMapData';
import {
  areCitiesConnected,
  canClaimRouteLocation,
  getStationPaymentOptions,
  getValidPaymentOptions,
} from '../../../shared/ttrEngine';
import { TtrMapSvg, getBadgeTextColor, getPlayerMapTags } from './TtrMapSvg';

interface TtrBoardViewProps {
  room: TtrRoomState;
  youId: string;
  isSpectator: boolean;
  muted: boolean;
  reactions: TtrReactionBroadcast[];
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onTogglePause: () => void;
  onKeepInitialTickets: (ticketIds: string[]) => void;
  onDrawFaceUp: (slotIndex: number) => void;
  onDrawBlind: () => void;
  onClaimRoute: (routeId: string, payColor: TtrTrainColor | null, locoCount: number) => void;
  onResolveTunnel: (payExtra: boolean) => void;
  onDrawTickets: () => void;
  onKeepTickets: (ticketIds: string[]) => void;
  onBuildStation: (cityId: string, payColor: TtrTrainColor | null, locoCount: number) => void;
  onRestart: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (reactionId: TtrReactionId) => void;
}

const TrainCardPill: React.FC<{ color: TtrCardColor; count?: number; small?: boolean }> = ({
  color,
  count,
  small = false,
}) => {
  const meta = TTR_COLOR_META[color];
  const isLoco = color === 'locomotive';
  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-lg border font-bold shadow-sm select-none ${
        small ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-2 text-xs'
      }`}
      style={{
        background: isLoco
          ? 'linear-gradient(135deg, #c73a2c 0%, #d4922a 33%, #2b824a 66%, #2c6fb3 100%)'
          : meta.fill,
        borderColor: meta.stroke,
        color: isLoco ? '#fffdf5' : meta.text,
      }}
    >
      <span className="leading-tight">{meta.label}</span>
      {count !== undefined && (
        <span className="mt-0.5 rounded bg-black/28 px-1.5 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
          ×{count}
        </span>
      )}
    </div>
  );
};

export const TtrBoardView: React.FC<TtrBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  muted,
  reactions,
  onToggleMute,
  onOpenRules,
  onLeave,
  onTogglePause,
  onKeepInitialTickets,
  onDrawFaceUp,
  onDrawBlind,
  onClaimRoute,
  onResolveTunnel,
  onDrawTickets,
  onKeepTickets,
  onBuildStation,
  onRestart,
  onSendChat,
  onSendReaction,
}) => {
  const [selectedInitialIds, setSelectedInitialIds] = useState<string[]>([]);
  const [selectedDrawIds, setSelectedDrawIds] = useState<string[]>([]);
  const [hoveredCities, setHoveredCities] = useState<string[]>([]);
  const [peekMap, setPeekMap] = useState(false);
  const [stationMode, setStationMode] = useState(false);
  const [claimModalRoute, setClaimModalRoute] = useState<TtrRoute | null>(null);
  const [stationModalCity, setStationModalCity] = useState<TtrCity | null>(null);
  const [sideTab, setSideTab] = useState<'log' | 'chat'>('log');
  const [chatText, setChatText] = useState('');
  const [focusedPlayerId, setFocusedPlayerId] = useState<string | null>(null);
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null);
  const [recentGainColor, setRecentGainColor] = useState<TtrCardColor | null>(null);
  const [now, setNow] = useState(Date.now());
  const prevHandRef = useRef<Record<TtrCardColor, number> | null>(null);
  const gainTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      window.clearInterval(id);
      if (gainTimerRef.current) window.clearTimeout(gainTimerRef.current);
    };
  }, []);

  const me = room.players.find((p) => p.id === youId);
  const activePlayer = room.players[room.currentTurnIndex];
  const isMyTurn = Boolean(me && activePlayer?.id === me.id && room.status === 'playing');
  const isHost = Boolean(me?.isHost);

  // Reset modal/local selection state when phases change
  useEffect(() => {
    setSelectedInitialIds([]);
  }, [room.gamesPlayedInRoom, me?.initialTicketsDone]);

  useEffect(() => {
    setSelectedDrawIds([]);
    setPeekMap(false);
  }, [room.phase, room.turnNumber]);

  useEffect(() => {
    if (room.phase !== 'action' || !isMyTurn) {
      setStationMode(false);
      setClaimModalRoute(null);
      setStationModalCity(null);
    }
  }, [room.phase, isMyTurn, room.turnNumber]);

  useEffect(() => {
    if (!me || room.status !== 'playing') {
      prevHandRef.current = null;
      return;
    }
    const prev = prevHandRef.current;
    if (prev) {
      for (const col of TTR_CARD_COLORS) {
        if ((me.hand[col] ?? 0) > (prev[col] ?? 0)) {
          setRecentGainColor(col);
          if (gainTimerRef.current) window.clearTimeout(gainTimerRef.current);
          gainTimerRef.current = window.setTimeout(() => {
            setRecentGainColor(null);
            gainTimerRef.current = null;
          }, 2400);
          break;
        }
      }
    }
    prevHandRef.current = { ...me.hand };
  }, [me, room.status]);

  const myRouteIds = useMemo(() => {
    if (!me) return [];
    return Object.entries(room.claimedRoutes)
      .filter(([, owner]) => owner === me.id)
      .map(([id]) => id);
  }, [me, room.claimedRoutes]);

  const claimableRouteIds = useMemo(() => {
    const set = new Set<string>();
    if (!me || !isMyTurn || room.paused || room.phase !== 'action' || stationMode) return set;
    for (const r of TTR_ROUTES) {
      if (me.trainsRemaining < r.length) continue;
      if (!canClaimRouteLocation(r, room.claimedRoutes, me.id, room.players.length)) continue;
      if (getValidPaymentOptions(r, me.hand).length > 0) set.add(r.id);
    }
    return set;
  }, [me, isMyTurn, room.paused, room.phase, room.claimedRoutes, room.players.length, stationMode]);

  const builtStationsCount = me ? TTR_INITIAL_STATIONS - me.stationsRemaining : 0;
  const stationPaymentOptions = useMemo(() => {
    if (!me) return [];
    return getStationPaymentOptions(builtStationsCount, me.hand);
  }, [me, builtStationsCount]);

  const canDrawCards =
    isMyTurn &&
    !room.paused &&
    (room.phase === 'action' || room.phase === 'drawing_second_card');

  const highlightCitySet = useMemo(() => new Set(hoveredCities), [hoveredCities]);

  const playerTags = useMemo(() => getPlayerMapTags(room.players, youId), [room.players, youId]);

  const routeCountsByPlayer = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ownerId of Object.values(room.claimedRoutes)) {
      counts[ownerId] = (counts[ownerId] ?? 0) + 1;
    }
    return counts;
  }, [room.claimedRoutes]);

  const activeFocusPlayerId = hoveredPlayerId ?? focusedPlayerId;

  const turnSecsLeft =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - now) / 1000))
      : null;

  const showInitialModal =
    room.status === 'playing' &&
    room.phase === 'initial_tickets' &&
    me &&
    !me.initialTicketsDone &&
    me.pendingTickets.length > 0 &&
    !peekMap;

  const showDrawTicketsModal =
    room.status === 'playing' &&
    isMyTurn &&
    room.phase === 'choosing_tickets' &&
    me &&
    me.pendingTickets.length > 0 &&
    !peekMap;

  const showTunnelModal =
    room.status === 'playing' &&
    isMyTurn &&
    room.phase === 'tunnel_confirm' &&
    room.pendingTunnel;

  const statusBanner = useMemo(() => {
    if (room.paused) return 'Gra została wstrzymana przez gospodarza.';
    if (room.status === 'finished') {
      const winner = room.players.find((p) => p.id === room.winnerId);
      return `Koniec podróży! Zwycięzca: ${winner?.name ?? '—'}`;
    }
    if (room.phase === 'initial_tickets') {
      const waiting = room.players.filter((p) => !p.initialTicketsDone).map((p) => p.name);
      return `Wybór biletów startowych (min. 2) — czekamy na: ${waiting.join(', ')}`;
    }
    if (!isMyTurn) {
      return `Tura gracza ${activePlayer?.name ?? '...'}`;
    }
    switch (room.phase) {
      case 'action':
        return stationMode
          ? `Tryb budowy dworca (koszt: ${builtStationsCount + 1} karty) — kliknij wolne miasto na mapie.`
          : 'Twoja tura: dobierz 2 karty, zajmij trasę na mapie, dobierz bilety albo zbuduj dworzec.';
      case 'drawing_second_card':
        return 'Dobierz jeszcze 1 kartę (z zakrytej talii albo odkrytą, z wyjątkiem lokomotywy).';
      case 'choosing_tickets':
        return 'Wybierz co najmniej 1 bilet trasy do zatrzymania.';
      case 'tunnel_confirm':
        return 'Rozstrzygnij budowę tunelu!';
      default:
        return 'Rozgrywka w toku.';
    }
  }, [
    room.paused,
    room.status,
    room.phase,
    room.players,
    room.winnerId,
    isMyTurn,
    activePlayer?.name,
    stationMode,
    builtStationsCount,
  ]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatText.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatText('');
  };

  const toggleInitialTicket = (id: string) => {
    setSelectedInitialIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleDrawTicket = (id: string) => {
    setSelectedDrawIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const claimOptions = useMemo(() => {
    if (!claimModalRoute || !me) return [];
    return getValidPaymentOptions(claimModalRoute, me.hand).sort(
      (a, b) => a.locoCount - b.locoCount,
    );
  }, [claimModalRoute, me]);

  const rankedFinalPlayers = useMemo(() => {
    if (room.status !== 'finished') return [];
    return [...room.players].sort((a, b) => {
      if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
      const ca = a.ticketScores.filter((t) => t.completed).length;
      const cb = b.ticketScores.filter((t) => t.completed).length;
      if (cb !== ca) return cb - ca;
      return b.stationsRemaining - a.stationsRemaining;
    });
  }, [room.status, room.players]);

  return (
    <div className="min-h-screen bg-[#1f1217] text-[#f4efe4]">
      {/* Top 3-zone bar */}
      <header className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-b border-[#e5cbb3]/15 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/20 bg-[#2b1820] px-3 py-1.5 text-xs font-semibold text-[#e8d5d9] hover:border-[#d4922a] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Opuść
          </button>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
            <span className="font-display text-base font-bold">Europa</span>
            <span className="text-[#997e85]">·</span>
            <span className="font-mono text-[#f0c775]">{room.code}</span>
            <span className="text-[#997e85]">·</span>
            <span className="text-xs text-[#cfb9be] tabular-nums">Tura {room.turnNumber}</span>
          </div>
          {isSpectator && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#3c232d] px-2 py-0.5 text-[11px] font-semibold text-[#f0c775]">
              <Eye className="h-3 w-3" />
              Obserwator
            </span>
          )}
        </div>

        {/* Center Quick Reactions */}
        <div className="hidden items-center gap-1.5 xl:flex">
          {TTR_QUICK_REACTIONS.map((rx) => (
            <button
              key={rx.id}
              type="button"
              onClick={() => onSendReaction(rx.id)}
              title={rx.label}
              className="rounded-lg border border-[#e5cbb3]/15 bg-[#2b1820] px-2 py-1 text-xs text-[#ecdce0] transition-colors hover:border-[#d4922a] hover:bg-[#3a202b]"
            >
              <span>{rx.emoji}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isHost && room.status === 'playing' && (
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/20 bg-[#2b1820] px-3 py-1.5 text-xs font-semibold text-[#e8d5d9] hover:border-[#d4922a]"
            >
              {room.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {room.paused ? 'Wznów' : 'Pauza'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
            className="rounded-lg border border-[#e5cbb3]/20 bg-[#2b1820] p-1.5 text-[#e8d5d9] hover:border-[#d4922a]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/20 bg-[#2b1820] px-3 py-1.5 text-xs font-semibold text-[#e8d5d9] hover:border-[#d4922a]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Instrukcja
          </button>
        </div>
      </header>

      {/* Active Banner & Reactions */}
      <div className="mx-auto max-w-[1440px] px-4 pt-3 sm:px-6">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${
            isMyTurn
              ? 'border-[#d4922a]/70 bg-[#3a2218] text-[#fff4d9]'
              : 'border-[#e5cbb3]/18 bg-[#2a171f] text-[#e7d6da]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            {activePlayer && room.status === 'playing' && room.phase !== 'initial_tickets' && (
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                style={{ backgroundColor: activePlayer.color }}
              />
            )}
            <span className="font-semibold">{statusBanner}</span>
            {peekMap && (
              <button
                type="button"
                onClick={() => setPeekMap(false)}
                className="ml-2 rounded-md bg-[#d4922a] px-2.5 py-1 text-xs font-bold text-[#1d1307]"
              >
                Wróć do wyboru biletów
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs tabular-nums">
            {room.finalRoundTriggeredBy && room.status === 'playing' && (
              <span className="rounded-md bg-[#7c1d28] px-2.5 py-1 font-bold text-[#ffe2b8]">
                Ostatnia runda ({room.finalTurnsRemaining} tur do końca)
              </span>
            )}
            {turnSecsLeft !== null && room.status === 'playing' && (
              <span
                className={`font-mono font-bold ${
                  turnSecsLeft <= 15 ? 'text-[#ff9c8a]' : 'text-[#f0c775]'
                }`}
              >
                {turnSecsLeft}s
              </span>
            )}
          </div>
        </div>

        {reactions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {reactions.map((rx) => (
              <span
                key={rx.id}
                className="animate-soft-fade inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/25 bg-[#311b24] px-2.5 py-1 text-xs text-[#fcf4e6]"
              >
                <span>{rx.emoji}</span>
                <span className="font-semibold" style={{ color: rx.senderColor }}>
                  {rx.senderName}:
                </span>
                <span>{rx.label}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main Board + Sidebar */}
      <main className="mx-auto grid max-w-[1440px] gap-4 p-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Map Legend + Map + Hand + Tickets */}
        <section className="flex flex-col gap-3 lg:col-span-8">
          {/* Interactive Network Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5cbb3]/18 bg-[#2a171f] px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-semibold text-[#cbb6bc]">Sieci graczy:</span>
              {room.players.map((p) => {
                const isPinned = focusedPlayerId === p.id;
                const count = routeCountsByPlayer[p.id] ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onMouseEnter={() => setHoveredPlayerId(p.id)}
                    onMouseLeave={() => setHoveredPlayerId(null)}
                    onClick={() =>
                      setFocusedPlayerId((prev) => (prev === p.id ? null : p.id))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-semibold transition-colors ${
                      isPinned
                        ? 'border-[#f0c775] bg-[#45242f] text-[#fff6df]'
                        : 'border-[#e5cbb3]/15 bg-[#211117] text-[#e8d6da] hover:border-[#d4922a]/70'
                    }`}
                  >
                    <span
                      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-white/75 px-1 text-[9px] font-black"
                      style={{ backgroundColor: p.color, color: getBadgeTextColor(p.color) }}
                    >
                      {playerTags[p.id]}
                    </span>
                    <span className="max-w-[96px] truncate">
                      {p.id === youId ? 'Ty' : p.name}
                    </span>
                    <span className="text-[#bda6ac] tabular-nums">({count})</span>
                  </button>
                );
              })}
              {focusedPlayerId && (
                <button
                  type="button"
                  onClick={() => setFocusedPlayerId(null)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-[#f0c775] hover:bg-white/10"
                >
                  Pokaż wszystkich
                </button>
              )}
            </div>

            <div className="hidden items-center gap-3 text-[11px] text-[#cbb6bc] sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-4 rounded-xs border border-[#caa45e] bg-[#caa45e]/35" />
                Wolny tor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-4 rounded-xs border border-white/80 bg-[#c83e2b]" />
                Zajęty pociąg + znak
              </span>
            </div>
          </div>

          {/* Interactive Europe Map */}
          <TtrMapSvg
            players={room.players}
            youId={youId}
            claimedRoutes={room.claimedRoutes}
            stations={room.stations}
            claimableRouteIds={claimableRouteIds}
            highlightCities={highlightCitySet}
            focusedPlayerId={activeFocusPlayerId}
            stationMode={stationMode && isMyTurn && room.phase === 'action'}
            onRouteClick={(route) => setClaimModalRoute(route)}
            onCityClick={(city) => setStationModalCity(city)}
          />

          {/* Player Hand + Destination Tickets (visible when not spectator) */}
          {me && (
            <div className="grid gap-4 md:grid-cols-12">
              {/* Hand of Train Cards */}
              <div className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2a171f] p-4 md:col-span-7">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#fcf7ec]">
                    <TrainFront className="h-4 w-4 text-[#f0c775]" />
                    Twoje karty wagonów ({me.cardCount})
                  </h2>
                  <span className="text-xs text-[#cfb9be] tabular-nums">
                    Wagoniki: {me.trainsRemaining} · Dworce: {me.stationsRemaining}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {TTR_CARD_COLORS.map((col) => {
                    const count = me.hand[col] ?? 0;
                    const justGained = recentGainColor === col;
                    return (
                      <div
                        key={col}
                        className={`relative transition-transform ${
                          justGained
                            ? 'scale-[1.04] rounded-lg ring-2 ring-[#f5c451]'
                            : count === 0
                            ? 'opacity-38'
                            : ''
                        }`}
                      >
                        <TrainCardPill color={col} count={count} small />
                        {justGained && (
                          <span className="absolute -right-1 -top-1.5 rounded bg-[#d4922a] px-1 text-[10px] font-black text-[#1d1307] shadow">
                            +1
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Destination Tickets */}
              <div className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2a171f] p-4 md:col-span-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#fcf7ec]">
                    <Ticket className="h-4 w-4 text-[#f0c775]" />
                    Twoje bilety ({me.tickets.length})
                  </h2>
                  <span className="text-[11px] text-[#bda6ac]">Najedź, aby podświetlić</span>
                </div>
                {me.tickets.length === 0 ? (
                  <p className="text-xs text-[#b59ca2]">Brak biletów.</p>
                ) : (
                  <div className="farm-scroll max-h-[168px] space-y-1.5 overflow-y-auto pr-1">
                    {me.tickets.map((t) => {
                      const done = areCitiesConnected(myRouteIds, t.from, t.to);
                      const fromName = TTR_CITY_BY_ID[t.from]?.name ?? t.from;
                      const toName = TTR_CITY_BY_ID[t.to]?.name ?? t.to;
                      return (
                        <div
                          key={t.id}
                          onMouseEnter={() => setHoveredCities([t.from, t.to])}
                          onMouseLeave={() => setHoveredCities([])}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                            done
                              ? 'border-[#57bf84]/45 bg-[#183827] text-[#dcffea]'
                              : t.isLong
                              ? 'border-[#6da5e0]/40 bg-[#1a2940] text-[#e6f0fc]'
                              : 'border-[#e5cbb3]/15 bg-[#361e27] text-[#f4e8ea]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            {done ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#6ce69c]" />
                            ) : (
                              <Compass className="h-3.5 w-3.5 shrink-0 text-[#d4922a]" />
                            )}
                            <span className="truncate font-semibold">
                              {fromName} – {toName}
                            </span>
                          </div>
                          <span className="shrink-0 font-bold tabular-nums text-[#f0c775]">
                            {t.points} pkt
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right Sidebar */}
        <aside className="flex flex-col gap-4 lg:col-span-4">
          {/* Train Card Supply & Turn Actions */}
          <div className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2a171f] p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#fcf7ec]">
                <Layers className="h-4 w-4 text-[#f0c775]" />
                Karty na stole
              </h2>
              <span className="text-xs text-[#cfb9be] tabular-nums">
                Talia: {room.drawDeckCount} · Odrzucone: {room.discardCount}
              </span>
            </div>

            {canDrawCards && (
              <p className="mb-2.5 rounded-lg border border-[#d4922a]/40 bg-[#3a2218] px-2.5 py-1.5 text-[11px] font-semibold text-[#ffe8b3]">
                {room.phase === 'drawing_second_card'
                  ? 'Krok 2/2: wybierz 2. kartę (odkrytą bez lokomotywy lub zakrytą z talii).'
                  : 'Krok 1/2: wybierz 1 z 5 odkrytych kart (od razu uzupełni się nową) albo dobierz losową z zakrytej talii.'}
              </p>
            )}

            <div className="space-y-2.5">
              <div>
                <div className="mb-1.5 text-[11px] font-medium text-[#cbb6bc]">
                  5 odkrytych kart (kliknij kolor, który chcesz wziąć):
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {room.faceUpCards.map((card, idx) => {
                    const blockedSecondLoco =
                      room.phase === 'drawing_second_card' && card === 'locomotive';
                    const clickable = canDrawCards && !blockedSecondLoco;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!clickable}
                        onClick={() => onDrawFaceUp(idx)}
                        title={
                          blockedSecondLoco
                            ? 'Nie można wziąć odkrytej lokomotywy jako drugiej karty'
                            : `Weź do ręki: ${TTR_COLOR_META[card].label}`
                        }
                        className={`rounded-xl p-0.5 transition-transform ${
                          clickable
                            ? 'cursor-pointer hover:-translate-y-0.5 hover:ring-2 hover:ring-[#f0b849]'
                            : 'cursor-not-allowed opacity-45'
                        }`}
                      >
                        <TrainCardPill color={card} small />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={!canDrawCards || (room.drawDeckCount === 0 && room.discardCount === 0)}
                onClick={onDrawBlind}
                className="flex w-full items-center justify-between rounded-xl border border-[#d4922a]/55 bg-[#45242e] px-3.5 py-2 text-xs font-bold text-[#fff4db] transition-all hover:border-[#f0b849] hover:bg-[#572d39] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Dobierz losową kartę z zakrytej talii</span>
                <span className="font-mono text-[#f0c775] tabular-nums">
                  {room.drawDeckCount} w talii
                </span>
              </button>
            </div>

            {/* Action Buttons: Draw Tickets & Build Station */}
            {me && room.status === 'playing' && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e5cbb3]/12 pt-3">
                <button
                  type="button"
                  disabled={!isMyTurn || room.paused || room.phase !== 'action' || room.regularTicketsCount === 0}
                  onClick={onDrawTickets}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e5cbb3]/25 bg-[#382029] px-3 py-2 text-xs font-semibold text-[#fcf4e6] transition-colors hover:border-[#d4922a] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Ticket className="h-3.5 w-3.5 text-[#f0c775]" />
                  <span>Bilety ({room.regularTicketsCount})</span>
                </button>

                <button
                  type="button"
                  disabled={
                    !isMyTurn ||
                    room.paused ||
                    room.phase !== 'action' ||
                    me.stationsRemaining <= 0 ||
                    stationPaymentOptions.length === 0
                  }
                  onClick={() => setStationMode((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    stationMode
                      ? 'border-[#7ef0ae] bg-[#18452c] text-[#ecfff4]'
                      : 'border-[#e5cbb3]/25 bg-[#382029] text-[#fcf4e6] hover:border-[#d4922a]'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5 text-[#f0c775]" />
                  <span>
                    {stationMode
                      ? 'Anuluj dworzec'
                      : `Dworzec (koszt ${builtStationsCount + 1})`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Scoreboard / Players */}
          <div className="rounded-2xl border border-[#e5cbb3]/20 bg-[#2a171f] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#fcf7ec]">
                Kolejarze przy stole
              </h2>
              <span className="text-[11px] text-[#bda6ac]">Najedź / kliknij</span>
            </div>
            <div className="space-y-2">
              {room.players.map((p, idx) => {
                const isTurn = room.status === 'playing' && idx === room.currentTurnIndex;
                const isPinned = focusedPlayerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onMouseEnter={() => setHoveredPlayerId(p.id)}
                    onMouseLeave={() => setHoveredPlayerId(null)}
                    onClick={() =>
                      setFocusedPlayerId((prev) => (prev === p.id ? null : p.id))
                    }
                    className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                      isPinned
                        ? 'border-[#f0c775] bg-[#45242f]'
                        : isTurn
                        ? 'border-[#d4922a] bg-[#3b212a]'
                        : 'border-[#e5cbb3]/12 bg-[#231319] hover:border-[#e5cbb3]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full border border-white/75 px-1 text-[9px] font-black"
                          style={{ backgroundColor: p.color, color: getBadgeTextColor(p.color) }}
                        >
                          {playerTags[p.id]}
                        </span>
                        <span className="truncate text-sm font-semibold text-[#fcf7ec]">
                          {p.name}
                        </span>
                        {p.id === youId && (
                          <span className="text-[11px] font-medium text-[#f0c775]">(Ty)</span>
                        )}
                      </div>
                      <span className="font-mono text-sm font-bold text-[#f0c775] tabular-nums">
                        {p.routePoints} pkt
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-[#cbb6bc] tabular-nums">
                      <span>Wagoniki: {p.trainsRemaining}</span>
                      <span>·</span>
                      <span>Dworce: {p.stationsRemaining}</span>
                      <span>·</span>
                      <span>Karty: {p.cardCount}</span>
                      <span>·</span>
                      <span>Bilety: {p.ticketCount}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Log & Chat */}
          <div className="flex flex-1 flex-col rounded-2xl border border-[#e5cbb3]/20 bg-[#2a171f] p-4">
            <div className="mb-2.5 flex items-center gap-2 border-b border-[#e5cbb3]/12 pb-2">
              <button
                type="button"
                onClick={() => setSideTab('log')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                  sideTab === 'log'
                    ? 'bg-[#611f2c] text-[#fcf4e6]'
                    : 'text-[#cdb5bc] hover:text-white'
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
                Dziennik
              </button>
              <button
                type="button"
                onClick={() => setSideTab('chat')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  sideTab === 'chat'
                    ? 'bg-[#611f2c] text-[#fcf4e6]'
                    : 'text-[#cdb5bc] hover:text-white'
                }`}
              >
                Czat
              </button>
            </div>

            <div className="farm-scroll h-[210px] flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {room.log
                .filter((e) => (sideTab === 'chat' ? e.type === 'chat' : true))
                .map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg px-2.5 py-1.5 ${
                      entry.type === 'win'
                        ? 'bg-[#4f3210] text-[#ffe8ad]'
                        : entry.type === 'tunnel'
                        ? 'bg-[#36222c] text-[#f5d5aa]'
                        : entry.type === 'chat'
                        ? 'bg-[#341d25] text-[#f5ecee]'
                        : 'bg-[#221218] text-[#d6c2c8]'
                    }`}
                  >
                    {entry.playerName && entry.type === 'chat' && (
                      <span
                        className="mr-1.5 font-bold"
                        style={{ color: entry.playerColor ?? '#f0c775' }}
                      >
                        {entry.playerName}:
                      </span>
                    )}
                    <span>{entry.message}</span>
                  </div>
                ))}
            </div>

            <form onSubmit={handleChatSubmit} className="mt-2.5 flex gap-2">
              <input
                type="text"
                maxLength={180}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Napisz na czacie..."
                className="min-w-0 flex-1 rounded-lg border border-[#e5cbb3]/25 bg-[#150b0f] px-3 py-1.5 text-xs text-[#fcf7ec] placeholder-[#826c72] outline-none focus:border-[#d4922a]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-[#1d1307] hover:bg-[#e5a238]"
                aria-label="Wyślij wiadomość"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </main>

      {/* Initial Tickets Modal */}
      {showInitialModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="parchment-card max-w-xl w-full rounded-2xl border border-[#8c6642] p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[#d5c4a7] pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#241911]">
                  Wybierz bilety początkowe
                </h2>
                <p className="mt-0.5 text-xs text-[#5e4a39]">
                  Zatrzymaj co najmniej <strong>2 z 4</strong> biletów (w tym 1 długi i 3 zwykłe).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPeekMap(true)}
                className="rounded-lg border border-[#b99f77] bg-[#f8efe0] px-2.5 py-1.5 text-xs font-semibold text-[#3a2a1e] hover:bg-[#efe0c5]"
              >
                Podejrzyj mapę
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {me.pendingTickets.map((t) => {
                const picked = selectedInitialIds.includes(t.id);
                const fromName = TTR_CITY_BY_ID[t.from]?.name ?? t.from;
                const toName = TTR_CITY_BY_ID[t.to]?.name ?? t.to;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onMouseEnter={() => setHoveredCities([t.from, t.to])}
                    onMouseLeave={() => setHoveredCities([])}
                    onClick={() => toggleInitialTicket(t.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      picked
                        ? 'border-[#611f2c] bg-[#f4e5d8] ring-2 ring-[#611f2c]/35'
                        : 'border-[#d3c1a2] bg-[#fcf8f0] hover:border-[#a88b62]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-[#241911]">
                        <span>
                          {fromName} – {toName}
                        </span>
                        {t.isLong && (
                          <span className="rounded bg-[#1e4a7a] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            Długa trasa
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-extrabold text-[#611f2c] tabular-nums">
                        +{t.points} pkt
                      </span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
                          picked
                            ? 'border-[#611f2c] bg-[#611f2c] text-white'
                            : 'border-[#a7906c] bg-white'
                        }`}
                      >
                        {picked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5e4a39]">
                Wybrano: {selectedInitialIds.length}/4 (minimum 2)
              </span>
              <button
                type="button"
                disabled={selectedInitialIds.length < 2}
                onClick={() => onKeepInitialTickets(selectedInitialIds)}
                className="rounded-lg bg-[#611f2c] px-5 py-2.5 text-sm font-bold text-[#fcf8ef] hover:bg-[#4c1621] disabled:opacity-45"
              >
                Zatwierdź bilety
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Draw Additional Tickets Modal */}
      {showDrawTicketsModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="parchment-card max-w-xl w-full rounded-2xl border border-[#8c6642] p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[#d5c4a7] pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#241911]">
                  Dobrane bilety tras
                </h2>
                <p className="mt-0.5 text-xs text-[#5e4a39]">
                  Zatrzymaj co najmniej <strong>1 bilet</strong>. Niezaznaczone wrócą na spód talii.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPeekMap(true)}
                className="rounded-lg border border-[#b99f77] bg-[#f8efe0] px-2.5 py-1.5 text-xs font-semibold text-[#3a2a1e] hover:bg-[#efe0c5]"
              >
                Podejrzyj mapę
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {me.pendingTickets.map((t) => {
                const picked = selectedDrawIds.includes(t.id);
                const fromName = TTR_CITY_BY_ID[t.from]?.name ?? t.from;
                const toName = TTR_CITY_BY_ID[t.to]?.name ?? t.to;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onMouseEnter={() => setHoveredCities([t.from, t.to])}
                    onMouseLeave={() => setHoveredCities([])}
                    onClick={() => toggleDrawTicket(t.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                      picked
                        ? 'border-[#611f2c] bg-[#f4e5d8] ring-2 ring-[#611f2c]/35'
                        : 'border-[#d3c1a2] bg-[#fcf8f0] hover:border-[#a88b62]'
                    }`}
                  >
                    <span className="text-sm font-bold text-[#241911]">
                      {fromName} – {toName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-extrabold text-[#611f2c] tabular-nums">
                        +{t.points} pkt
                      </span>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded border ${
                          picked
                            ? 'border-[#611f2c] bg-[#611f2c] text-white'
                            : 'border-[#a7906c] bg-white'
                        }`}
                      >
                        {picked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5e4a39]">
                Wybrano: {selectedDrawIds.length}/{me.pendingTickets.length} (minimum 1)
              </span>
              <button
                type="button"
                disabled={selectedDrawIds.length < 1}
                onClick={() => onKeepTickets(selectedDrawIds)}
                className="rounded-lg bg-[#611f2c] px-5 py-2.5 text-sm font-bold text-[#fcf8ef] hover:bg-[#4c1621] disabled:opacity-45"
              >
                Zatrzymaj wybrane
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tunnel Confirmation Modal */}
      {showTunnelModal && room.pendingTunnel && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="parchment-card max-w-lg w-full rounded-2xl border border-[#8c6642] p-6">
            {(() => {
              const r = TTR_ROUTE_BY_ID[room.pendingTunnel.routeId];
              const c1 = r ? TTR_CITY_BY_ID[r.from]?.name : '';
              const c2 = r ? TTR_CITY_BY_ID[r.to]?.name : '';
              return (
                <>
                  <h2 className="font-display text-2xl font-bold text-[#241911]">
                    Tunel: {c1} – {c2}
                  </h2>
                  <p className="mt-1 text-sm text-[#4c3a2b]">
                    Z talii odkryto 3 karty budowy tunelu. Wymagana dopłata:{' '}
                    <strong className="text-[#8a1e1e]">+{room.pendingTunnel.extraNeeded}</strong>{' '}
                    {room.pendingTunnel.extraNeeded === 1 ? 'karta' : 'karty'}.
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {room.pendingTunnel.revealedCards.map((card, i) => {
                      const matches =
                        card === 'locomotive' ||
                        (room.pendingTunnel?.payColor !== null &&
                          card === room.pendingTunnel?.payColor);
                      return (
                        <div
                          key={i}
                          className={`rounded-xl border-2 p-2 text-center ${
                            matches ? 'border-[#b3261e] bg-[#fae8e6]' : 'border-[#d6c4a7] bg-[#fcf8f0]'
                          }`}
                        >
                          <TrainCardPill color={card} />
                          <div className="mt-1 text-[11px] font-bold text-[#4e3b2b]">
                            {matches ? '+1 koszt' : 'Bez dopłaty'}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex flex-wrap justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => onResolveTunnel(false)}
                      className="rounded-lg border border-[#a88b62] bg-[#f6ebd7] px-4 py-2 text-sm font-semibold text-[#3a2a1e] hover:bg-[#ead8b8]"
                    >
                      Wycofaj się (zachowaj karty)
                    </button>
                    <button
                      type="button"
                      disabled={!room.pendingTunnel.canAffordExtra}
                      onClick={() => onResolveTunnel(true)}
                      className="rounded-lg bg-[#611f2c] px-5 py-2 text-sm font-bold text-[#fcf8ef] hover:bg-[#4c1621] disabled:opacity-45"
                    >
                      Dopłać +{room.pendingTunnel.extraNeeded} i zbuduj
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Claim Route Payment Modal */}
      {claimModalRoute && me && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setClaimModalRoute(null)}
        >
          <div
            className="parchment-card max-w-md w-full rounded-2xl border border-[#8c6642] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#d5c4a7] pb-3">
              <h2 className="font-display text-xl font-bold text-[#241911]">
                {TTR_CITY_BY_ID[claimModalRoute.from]?.name} –{' '}
                {TTR_CITY_BY_ID[claimModalRoute.to]?.name}
              </h2>
              <button
                type="button"
                onClick={() => setClaimModalRoute(null)}
                className="rounded-lg p-1 text-[#5c4938] hover:bg-[#e5d8c0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 text-xs text-[#4f3b2c]">
              Długość: <strong>{claimModalRoute.length}</strong> (+
              {TTR_ROUTE_POINTS[claimModalRoute.length] ?? claimModalRoute.length} pkt)
              {claimModalRoute.isTunnel && ' · Tunel (odkryje 3 karty po zagraniu!)'}
              {claimModalRoute.ferries > 0 && ` · Prom (min. ${claimModalRoute.ferries} lok.)`}
            </div>

            <p className="mt-3 text-xs font-semibold text-[#3a2a1e]">Wybierz karty do zapłaty:</p>
            <div className="farm-scroll mt-2 max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {claimOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onClaimRoute(claimModalRoute.id, opt.payColor, opt.locoCount);
                    setClaimModalRoute(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#d1be9f] bg-[#fcf8f0] px-3.5 py-2.5 text-sm font-semibold text-[#241911] transition-colors hover:border-[#611f2c] hover:bg-[#f5e7dc]"
                >
                  <div className="flex items-center gap-2">
                    {opt.payColor && opt.colorCount > 0 && (
                      <TrainCardPill color={opt.payColor} count={opt.colorCount} small />
                    )}
                    {opt.locoCount > 0 && (
                      <TrainCardPill color="locomotive" count={opt.locoCount} small />
                    )}
                  </div>
                  <span className="text-xs font-bold text-[#611f2c]">Zbuduj →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Build Station Payment Modal */}
      {stationModalCity && me && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setStationModalCity(null)}
        >
          <div
            className="parchment-card max-w-md w-full rounded-2xl border border-[#8c6642] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#d5c4a7] pb-3">
              <h2 className="font-display text-xl font-bold text-[#241911]">
                Dworzec w mieście {stationModalCity.name}
              </h2>
              <button
                type="button"
                onClick={() => setStationModalCity(null)}
                className="rounded-lg p-1 text-[#5c4938] hover:bg-[#e5d8c0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-[#4f3b2c]">
              Koszt budowy dworca #{builtStationsCount + 1}:{' '}
              <strong>{builtStationsCount + 1}</strong> takie same karty (lub lokomotywy).
            </p>
            <div className="farm-scroll mt-3 max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {stationPaymentOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onBuildStation(stationModalCity.id, opt.payColor, opt.locoCount);
                    setStationModalCity(null);
                    setStationMode(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#d1be9f] bg-[#fcf8f0] px-3.5 py-2.5 text-sm font-semibold text-[#241911] transition-colors hover:border-[#611f2c] hover:bg-[#f5e7dc]"
                >
                  <div className="flex items-center gap-2">
                    {opt.payColor && opt.colorCount > 0 && (
                      <TrainCardPill color={opt.payColor} count={opt.colorCount} small />
                    )}
                    {opt.locoCount > 0 && (
                      <TrainCardPill color="locomotive" count={opt.locoCount} small />
                    )}
                  </div>
                  <span className="text-xs font-bold text-[#611f2c]">Postaw dworzec →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Final Scoring Breakdown Modal */}
      {room.status === 'finished' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="parchment-card farm-scroll max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#8c6642] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d5c4a7] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7a311e]">
                  Podsumowanie podróży
                </p>
                <h2 className="font-display text-3xl font-bold text-[#241911]">
                  {rankedFinalPlayers[0]?.name ?? 'Zwycięzca'} wygrywa!
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {isHost && (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#611f2c] px-4 py-2 text-sm font-bold text-[#fcf8ef] hover:bg-[#4c1621]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Rewanż
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLeave}
                  className="rounded-lg border border-[#a88b62] bg-[#f6ebd7] px-4 py-2 text-sm font-semibold text-[#3a2a1e] hover:bg-[#ead8b8]"
                >
                  Opuść stół
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {rankedFinalPlayers.map((p, rankIdx) => {
                const ticketsNet = p.ticketScores.reduce(
                  (sum, ts) => sum + (ts.completed ? ts.ticket.points : -ts.ticket.points),
                  0,
                );
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 ${
                      rankIdx === 0
                        ? 'border-[#b88628] bg-[#fff5db]'
                        : 'border-[#d3c1a2] bg-[#fcf8f0]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#6e563f]">
                          #{rankIdx + 1}
                        </span>
                        <span
                          className="h-4 w-4 rounded-full border border-black/25"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="font-display text-lg font-bold text-[#241911]">
                          {p.name}
                        </span>
                        {rankIdx === 0 && <Crown className="h-4 w-4 text-[#b88628]" />}
                      </div>
                      <span className="font-mono text-2xl font-extrabold text-[#611f2c] tabular-nums">
                        {p.finalScore} pkt
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#4b3829] tabular-nums">
                      <span>Trasy: +{p.routePoints}</span>
                      <span>
                        Bilety: {ticketsNet >= 0 ? `+${ticketsNet}` : ticketsNet}
                      </span>
                      <span>
                        Dworce ({p.stationsRemaining} wolne): +{p.stationBonus}
                      </span>
                      <span>
                        Ekspres ({p.longestPathLength} wag.):{' '}
                        {p.hasEuropeanExpress ? '+10 pkt' : '0'}
                      </span>
                    </div>

                    {p.ticketScores.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {p.ticketScores.map((ts) => (
                          <span
                            key={ts.ticket.id}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                              ts.completed
                                ? 'border-[#57bf84] bg-[#e6f7ed] text-[#144d2d]'
                                : 'border-[#d67b72] bg-[#fceae8] text-[#7a1e16]'
                            }`}
                          >
                            <span>
                              {TTR_CITY_BY_ID[ts.ticket.from]?.name} –{' '}
                              {TTR_CITY_BY_ID[ts.ticket.to]?.name}
                            </span>
                            <span className="tabular-nums">
                              {ts.completed ? `+${ts.ticket.points}` : `-${ts.ticket.points}`}
                            </span>
                            {ts.viaStation && <span>(dworzec)</span>}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
