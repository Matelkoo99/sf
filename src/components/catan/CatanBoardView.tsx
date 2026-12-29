import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Crown,
  Dices,
  Hammer,
  Handshake,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Send,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATAN_BUILD_COSTS,
  CATAN_DEV_META,
  CATAN_QUICK_REACTIONS,
  CATAN_RESOURCES,
  CATAN_RESOURCE_META,
  CatanDevCardItem,
  CatanReactionBroadcast,
  CatanReactionId,
  CatanResource,
  CatanResources,
  CatanRoomState,
  canAfford,
  createEmptyCatanResources,
  getBestTradeRate,
  totalResources,
} from '../../../shared/catanTypes';
import {
  getValidCityVertices,
  getValidRoadEdges,
  getValidSettlementVertices,
} from '../../../shared/catanEngine';
import { CatanBoardSvg, CatanBuildMode } from './CatanBoardSvg';
import { CatanResourceIcon } from './CatanResourceIcon';
import { CatanDice3D } from './CatanDice3D';

interface CatanBoardViewProps {
  room: CatanRoomState;
  youId: string;
  isSpectator: boolean;
  muted: boolean;
  reactions: CatanReactionBroadcast[];
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onTogglePause: () => void;
  onRoll: () => void;
  onPlaceSettlement: (vertexId: number) => void;
  onPlaceRoad: (edgeId: number) => void;
  onUpgradeCity: (vertexId: number) => void;
  onBuyDevCard: () => void;
  onPlayKnight: (cardId: string) => void;
  onPlayRoadBuilding: (cardId: string) => void;
  onPlayYearOfPlenty: (cardId: string, res1: CatanResource, res2: CatanResource) => void;
  onPlayMonopoly: (cardId: string, resource: CatanResource) => void;
  onDiscard: (resources: Partial<CatanResources>) => void;
  onMoveRobber: (hexId: number) => void;
  onSteal: (targetPlayerId: string) => void;
  onBankTrade: (give: CatanResource, receive: CatanResource) => void;
  onProposeTrade: (
    toId: string | 'all',
    give: Partial<CatanResources>,
    receive: Partial<CatanResources>,
  ) => void;
  onRespondTrade: (offerId: string, accept: boolean) => void;
  onCancelTrade: (offerId: string) => void;
  onEndTurn: () => void;
  onRestart: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (reactionId: CatanReactionId) => void;
}

export const CatanBoardView: React.FC<CatanBoardViewProps> = ({
  room,
  youId,
  isSpectator,
  muted,
  reactions,
  onToggleMute,
  onOpenRules,
  onLeave,
  onTogglePause,
  onRoll,
  onPlaceSettlement,
  onPlaceRoad,
  onUpgradeCity,
  onBuyDevCard,
  onPlayKnight,
  onPlayRoadBuilding,
  onPlayYearOfPlenty,
  onPlayMonopoly,
  onDiscard,
  onMoveRobber,
  onSteal,
  onBankTrade,
  onProposeTrade,
  onRespondTrade,
  onCancelTrade,
  onEndTurn,
  onRestart,
  onSendChat,
  onSendReaction,
}) => {
  const [buildMode, setBuildMode] = useState<CatanBuildMode>('none');
  const [sideTab, setSideTab] = useState<'trade' | 'log' | 'bank'>('trade');
  const [bankGive, setBankGive] = useState<CatanResource>('wood');
  const [bankReceive, setBankReceive] = useState<CatanResource>('brick');
  const [p2pTo, setP2pTo] = useState<string | 'all'>('all');
  const [p2pGive, setP2pGive] = useState<CatanResources>(createEmptyCatanResources());
  const [p2pRec, setP2pRec] = useState<CatanResources>(createEmptyCatanResources());
  const [discardPick, setDiscardPick] = useState<CatanResources>(createEmptyCatanResources());
  const [chatText, setChatText] = useState('');
  const [devModal, setDevModal] = useState<{
    card: CatanDevCardItem;
    mode: 'year_of_plenty' | 'monopoly';
  } | null>(null);
  const [yop1, setYop1] = useState<CatanResource>('wood');
  const [yop2, setYop2] = useState<CatanResource>('wheat');
  const [monoRes, setMonoRes] = useState<CatanResource>('wheat');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Reset build mode when phase changes away from action
  useEffect(() => {
    if (room.phase !== 'action') setBuildMode('none');
  }, [room.phase, room.currentTurnIndex]);

  const me = room.players.find((p) => p.id === youId);
  const activePlayer = room.players[room.currentTurnIndex];
  const isMyTurn = Boolean(me && activePlayer?.id === me.id && room.status === 'playing');
  const isSetupSettlement =
    isMyTurn && (room.phase === 'setup_1_settlement' || room.phase === 'setup_2_settlement');
  const isSetupRoad =
    isMyTurn && (room.phase === 'setup_1_road' || room.phase === 'setup_2_road');
  const isRoadBuilding = isMyTurn && room.phase === 'road_building';

  // Reset discard picker when pendingDiscard resets
  useEffect(() => {
    if ((me?.pendingDiscard ?? 0) === 0) setDiscardPick(createEmptyCatanResources());
  }, [me?.pendingDiscard]);

  // Compute interactive board mode + legal highlights
  const interactiveMode = useMemo<'none' | 'settlement' | 'road' | 'city' | 'robber'>(() => {
    if (!isMyTurn || room.paused) return 'none';
    if (isSetupSettlement) return 'settlement';
    if (isSetupRoad || isRoadBuilding) return 'road';
    if (room.phase === 'robber_move') return 'robber';
    if (room.phase === 'action' && buildMode !== 'none') return buildMode;
    return 'none';
  }, [isMyTurn, room.paused, isSetupSettlement, isSetupRoad, isRoadBuilding, room.phase, buildMode]);

  const validVertices = useMemo(() => {
    if (!me) return new Set<number>();
    if (interactiveMode === 'settlement') {
      return new Set(
        getValidSettlementVertices(
          room.board,
          room.buildings,
          room.roads,
          me.id,
          isSetupSettlement,
        ),
      );
    }
    if (interactiveMode === 'city') {
      return new Set(getValidCityVertices(room.buildings, me.id));
    }
    return new Set<number>();
  }, [me, interactiveMode, room.board, room.buildings, room.roads, isSetupSettlement]);

  const validEdges = useMemo(() => {
    if (!me || interactiveMode !== 'road') return new Set<number>();
    const touch = isSetupRoad ? room.lastPlacedVertexId : null;
    return new Set(
      getValidRoadEdges(room.board, room.buildings, room.roads, me.id, touch),
    );
  }, [me, interactiveMode, room.board, room.buildings, room.roads, isSetupRoad, room.lastPlacedVertexId]);

  const handleVertexClick = (vId: number) => {
    if (interactiveMode === 'settlement') {
      onPlaceSettlement(vId);
      setBuildMode('none');
    } else if (interactiveMode === 'city') {
      onUpgradeCity(vId);
      setBuildMode('none');
    }
  };

  const handleEdgeClick = (eId: number) => {
    if (interactiveMode === 'road') {
      onPlaceRoad(eId);
      if (room.phase === 'action') setBuildMode('none');
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = chatText.trim();
    if (!t) return;
    onSendChat(t);
    setChatText('');
  };

  const turnSecsLeft =
    room.turnDeadline && !room.paused
      ? Math.max(0, Math.ceil((room.turnDeadline - now) / 1000))
      : null;

  const canAct = isMyTurn && !room.paused && room.phase === 'action';
  const canRoll = isMyTurn && !room.paused && room.phase === 'roll';
  const myRate = me ? getBestTradeRate(me.harbors, bankGive) : 4;
  const discardTotal = totalResources(discardPick);

  const instructionText = useMemo(() => {
    if (room.paused) return 'Gra jest wstrzymana przez gospodarza.';
    if (room.status === 'finished') {
      const winner = room.players.find((p) => p.id === room.winnerId);
      return `Koniec gry! Zwycięzca: ${winner?.name ?? '—'}`;
    }
    if (room.phase === 'discard') {
      if (me && me.pendingDiscard > 0) {
        return `Wyrzucono 7! Odrzuć dokładnie ${me.pendingDiscard} kart poniżej.`;
      }
      const waiting = room.players.filter((p) => p.pendingDiscard > 0).map((p) => p.name);
      return `Wyrzucono 7 — oczekiwanie na odrzucenie kart: ${waiting.join(', ')}`;
    }
    if (!isMyTurn) {
      return `Ruch gracza ${activePlayer?.name ?? '...'}`;
    }
    switch (room.phase) {
      case 'setup_1_settlement':
        return 'Rozstawianie (1/2): kliknij żółty punkt, aby postawić 1. osadę.';
      case 'setup_1_road':
        return 'Rozstawianie (1/2): postaw drogę przy swojej 1. osadzie.';
      case 'setup_2_settlement':
        return 'Rozstawianie (2/2): postaw 2. osadę — od razu dostaniesz zasoby startowe!';
      case 'setup_2_road':
        return 'Rozstawianie (2/2): postaw drogę przy swojej 2. osadzie.';
      case 'roll':
        return 'Twoja tura: rzuć kostkami 2k6 (lub zagraj kartę rozwoju przed rzutem).';
      case 'robber_move':
        return 'Przestaw złodzieja: kliknij inne pole na wyspie.';
      case 'robber_steal':
        return 'Wybierz gracza, któremu chcesz ukraść 1 losową kartę.';
      case 'road_building':
        return `Karta „Budowa dróg”: postaw darmową drogę (pozostało: ${room.roadBuildingRemaining}).`;
      case 'action':
        if (buildMode === 'road') return 'Wybierz podświetloną krawędź, aby wybudować drogę.';
        if (buildMode === 'settlement') return 'Wybierz podświetlony punkt, aby założyć osadę.';
        if (buildMode === 'city') return 'Kliknij swoją osadę, aby rozbudować ją do miasta.';
        return 'Faza akcji: buduj, handluj z bankiem/graczami lub zakończ turę.';
      default:
        return '';
    }
  }, [room, me, isMyTurn, activePlayer, buildMode]);

  const incomingOffers = room.pendingTradeOffers.filter(
    (o) =>
      o.fromId !== youId &&
      (o.toId === 'all' || o.toId === youId) &&
      !o.rejectedBy.includes(youId),
  );
  const myOffers = room.pendingTradeOffers.filter((o) => o.fromId === youId);

  const winner = room.status === 'finished' ? room.players.find((p) => p.id === room.winnerId) : null;

  return (
    <div className="min-h-screen bg-[#0e2030] text-[#f4efe4]">
      {/* Compact Header */}
      <header className="border-b border-[#8fb2d1]/15 bg-[#0a1824]/95 px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#bed0e2] hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Opuść</span>
            </button>
            <span className="font-display text-lg font-bold text-[#fcf7ec] whitespace-nowrap shrink-0">
              Catan
            </span>
            <span className="font-mono text-xs font-semibold text-[#f0c775] whitespace-nowrap shrink-0">
              {room.code}
            </span>
            <span className="hidden text-xs text-[#a5b9cc] md:inline tabular-nums whitespace-nowrap shrink-0">
              · Cel: {room.settings.targetVP} PZ · Tura {room.turnNumber || '—'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {me?.isHost && room.status === 'playing' && (
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1 rounded-lg border border-[#8fb2d1]/25 bg-[#152d44] px-2.5 py-1.5 text-xs font-semibold text-[#e6edf4] hover:border-[#d4922a]/60"
              >
                {room.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{room.paused ? 'Wznów' : 'Pauza'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-lg border border-[#8fb2d1]/20 bg-[#152d44] p-1.5 text-[#d7e2ec] hover:text-white"
              title={muted ? 'Włącz dźwięk' : 'Wycisz'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1 rounded-lg border border-[#8fb2d1]/20 bg-[#152d44] px-2.5 py-1.5 text-xs font-semibold text-[#d7e2ec] hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Zasady</span>
            </button>
          </div>
        </div>
      </header>

      {/* Reaction Toast Strip */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-40 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 px-4">
          {reactions.map((rx) => (
            <div
              key={rx.id}
              className="animate-soft-fade flex items-center gap-1.5 rounded-xl border border-[#e3d2b0]/30 bg-[#13293e]/95 px-3 py-1.5 text-xs font-semibold text-[#fcf7ec] shadow-xl"
            >
              <span>{rx.emoji}</span>
              <span style={{ color: rx.senderColor }}>{rx.senderName}:</span>
              <span>{rx.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Layout */}
      <main className="mx-auto grid max-w-[1440px] gap-4 p-3 sm:p-4 lg:grid-cols-12">
        {/* Center Column: Instruction + Hex Island + Hand/Build Dock */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          {/* Instruction Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#8fb2d1]/20 bg-[#132a40] px-4 py-2.5 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              {activePlayer && (
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-black/30"
                  style={{ backgroundColor: activePlayer.color }}
                />
              )}
              <span className="font-semibold text-[#fcf7ec]">{instructionText}</span>
            </div>
            {buildMode !== 'none' && (
              <button
                type="button"
                onClick={() => setBuildMode('none')}
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
              >
                <X className="h-3 w-3" />
                Anuluj
              </button>
            )}
          </div>

          {/* Steal Target Prompt */}
          {isMyTurn && room.phase === 'robber_steal' && room.stealCandidates.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8b861]/45 bg-[#3d2d12] px-4 py-3 text-sm">
              <span className="font-semibold text-[#ffe8b5]">
                Wybierz ofiarę kradzieży (1 losowa karta):
              </span>
              <div className="flex flex-wrap gap-2">
                {room.stealCandidates.map((cid) => {
                  const target = room.players.find((p) => p.id === cid);
                  if (!target) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onSteal(cid)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-bold text-[#1d1307] hover:bg-[#e5a238]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/30"
                        style={{ backgroundColor: target.color }}
                      />
                      {target.name} ({target.resourceCount} kart)
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Discard Modal Card (when 7 rolled & player > 7 cards) */}
          {me && room.phase === 'discard' && me.pendingDiscard > 0 && (
            <div className="rounded-xl border border-[#dc6a58]/60 bg-[#471f1a] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#fdeae6]">
                  Odrzuć {me.pendingDiscard} kart (wybrano: {discardTotal}/{me.pendingDiscard})
                </h3>
                <button
                  type="button"
                  disabled={discardTotal !== me.pendingDiscard}
                  onClick={() => {
                    onDiscard(discardPick);
                    setDiscardPick(createEmptyCatanResources());
                  }}
                  className="rounded-lg bg-[#d4922a] px-4 py-1.5 text-xs font-bold text-[#1d1307] hover:bg-[#e5a238] disabled:opacity-40"
                >
                  Potwierdź odrzucenie
                </button>
              </div>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {CATAN_RESOURCES.map((r) => (
                  <div
                    key={r}
                    className="flex flex-col items-center gap-1 rounded-lg bg-black/25 p-2 text-xs"
                  >
                    <CatanResourceIcon kind={r} size={24} />
                    <span className="font-semibold text-[#f5e7d5]">
                      {CATAN_RESOURCE_META[r].label} ({me.resources[r]})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDiscardPick((prev) => ({
                            ...prev,
                            [r]: Math.max(0, prev[r] - 1),
                          }))
                        }
                        className="h-6 w-6 rounded bg-white/15 font-bold hover:bg-white/25"
                      >
                        -
                      </button>
                      <span className="w-4 text-center font-bold tabular-nums">{discardPick[r]}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDiscardPick((prev) => ({
                            ...prev,
                            [r]: Math.min(me.resources[r], prev[r] + 1),
                          }))
                        }
                        className="h-6 w-6 rounded bg-white/15 font-bold hover:bg-white/25"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive SVG Island Board */}
          <CatanBoardSvg
            board={room.board}
            buildings={room.buildings}
            roads={room.roads}
            players={room.players}
            robberHexId={room.robberHexId}
            lastRolledNumber={room.lastRoll && room.lastRoll.total !== 7 ? room.lastRoll.total : null}
            interactiveMode={interactiveMode}
            validVertices={validVertices}
            validEdges={validEdges}
            onVertexClick={handleVertexClick}
            onEdgeClick={handleEdgeClick}
            onHexClick={(hexId) => onMoveRobber(hexId)}
          />

          {/* Quick Reactions Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATAN_QUICK_REACTIONS.map((rx) => (
              <button
                key={rx.id}
                type="button"
                onClick={() => onSendReaction(rx.id)}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#8fb2d1]/20 bg-[#132a40] px-2.5 py-1 text-[11px] font-medium text-[#dde6ef] hover:border-[#d4922a]/60 hover:bg-[#1a3854]"
              >
                <span>{rx.emoji}</span>
                <span className="hidden sm:inline">{rx.label}</span>
              </button>
            ))}
          </div>

          {/* Bottom Player Hand & Build Dock */}
          {me && !isSpectator && (
            <section className="parchment-card rounded-2xl border border-[#8c6642]/50 p-4">
              <div className="grid gap-4 xl:grid-cols-12">
                {/* 5 Resource Cards */}
                <div className="xl:col-span-6">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#564332]">
                    <span>Twoje surowce ({me.resourceCount} kart)</span>
                    <span className="tabular-nums">
                      Punkty: <strong className="text-[#193b5c]">{me.totalVP}/{room.settings.targetVP} PZ</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {CATAN_RESOURCES.map((r) => {
                      const meta = CATAN_RESOURCE_META[r];
                      const rate = getBestTradeRate(me.harbors, r);
                      return (
                        <div
                          key={r}
                          className="flex flex-col items-center rounded-xl border border-[#cab695] bg-[#fcf8f0] px-1.5 py-2"
                        >
                          <CatanResourceIcon kind={r} size={30} />
                          <span className="mt-1 text-lg font-extrabold leading-none tabular-nums text-[#241911]">
                            {me.resources[r]}
                          </span>
                          <span className="mt-0.5 text-[10px] font-semibold text-[#5e4b3a]">
                            {meta.label}
                          </span>
                          <span className="text-[10px] font-medium text-[#1e4c6b] tabular-nums">
                            {rate}:1
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Build Buttons */}
                <div className="xl:col-span-6">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#564332]">
                    <span className="inline-flex items-center gap-1">
                      <Hammer className="h-3.5 w-3.5" />
                      Budowa i karty
                    </span>
                    <span className="tabular-nums">
                      Pionki: {me.roadsRemaining} dróg · {me.settlementsRemaining} osad · {me.citiesRemaining} miast
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <button
                      type="button"
                      disabled={
                        !canAct ||
                        me.roadsRemaining <= 0 ||
                        !canAfford(me.resources, CATAN_BUILD_COSTS.road)
                      }
                      onClick={() => setBuildMode((m) => (m === 'road' ? 'none' : 'road'))}
                      className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition-colors ${
                        buildMode === 'road'
                          ? 'border-[#d4922a] bg-[#f7e7c2] text-[#241911]'
                          : 'border-[#c8b391] bg-[#fcf8f0] text-[#241911] hover:bg-[#f2e8d5]'
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <div>Droga</div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#5c4a38]">1 dr · 1 gl</div>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canAct ||
                        me.settlementsRemaining <= 0 ||
                        !canAfford(me.resources, CATAN_BUILD_COSTS.settlement)
                      }
                      onClick={() =>
                        setBuildMode((m) => (m === 'settlement' ? 'none' : 'settlement'))
                      }
                      className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition-colors ${
                        buildMode === 'settlement'
                          ? 'border-[#d4922a] bg-[#f7e7c2] text-[#241911]'
                          : 'border-[#c8b391] bg-[#fcf8f0] text-[#241911] hover:bg-[#f2e8d5]'
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <div>Osada</div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#5c4a38]">dr·gl·we·zb</div>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canAct ||
                        me.citiesRemaining <= 0 ||
                        !canAfford(me.resources, CATAN_BUILD_COSTS.city)
                      }
                      onClick={() => setBuildMode((m) => (m === 'city' ? 'none' : 'city'))}
                      className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition-colors ${
                        buildMode === 'city'
                          ? 'border-[#d4922a] bg-[#f7e7c2] text-[#241911]'
                          : 'border-[#c8b391] bg-[#fcf8f0] text-[#241911] hover:bg-[#f2e8d5]'
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <div>Miasto</div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#5c4a38]">2 zb · 3 ru</div>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !canAct ||
                        room.devDeckCount <= 0 ||
                        !canAfford(me.resources, CATAN_BUILD_COSTS.dev_card)
                      }
                      onClick={onBuyDevCard}
                      className="rounded-xl border border-[#c8b391] bg-[#193b5c] px-2 py-2 text-center text-xs font-bold text-[#fcf8ef] transition-colors hover:bg-[#132d47] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <div>Karta rozw.</div>
                      <div className="mt-0.5 text-[10px] font-medium text-[#cedbe8]">we·zb·ru</div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Player's Development Cards */}
              {me.devCards.some((c) => !c.played) && (
                <div className="mt-3.5 border-t border-[#d7c6a9] pt-3">
                  <div className="mb-2 text-xs font-semibold text-[#564332]">
                    Twoje karty rozwoju (maks. 1 akcja na turę, nie w turze zakupu)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {me.devCards
                      .filter((c) => !c.played)
                      .map((card) => {
                        const meta = CATAN_DEV_META[card.type];
                        const isVP = card.type === 'victory_point';
                        const playable =
                          !isVP &&
                          isMyTurn &&
                          !room.paused &&
                          (room.phase === 'roll' || room.phase === 'action') &&
                          !room.devCardPlayedThisTurn &&
                          card.boughtOnTurn !== room.turnNumber;

                        return (
                          <button
                            key={card.id}
                            type="button"
                            disabled={!playable}
                            onClick={() => {
                              if (card.type === 'knight') onPlayKnight(card.id);
                              else if (card.type === 'road_building') onPlayRoadBuilding(card.id);
                              else if (card.type === 'year_of_plenty') {
                                setDevModal({ card, mode: 'year_of_plenty' });
                              } else if (card.type === 'monopoly') {
                                setDevModal({ card, mode: 'monopoly' });
                              }
                            }}
                            className="flex flex-col items-start rounded-xl border border-[#c2ae8b] bg-[#fcf8f0] px-3 py-2 text-left text-xs transition-colors hover:border-[#d4922a] disabled:cursor-default disabled:opacity-75"
                          >
                            <span className="font-bold" style={{ color: meta.color }}>
                              {meta.label}
                            </span>
                            <span className="text-[10px] text-[#5e4b3a]">
                              {isVP
                                ? 'Ukryty +1 PZ'
                                : card.boughtOnTurn === room.turnNumber
                                ? 'Dostępna od następnej tury'
                                : meta.short}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Sidebar: Dice & Actions + Scoreboard + Trade/Log/Bank */}
        <aside className="flex flex-col gap-3 lg:col-span-4">
          {/* Dice & Turn Action Card */}
          <div className="rounded-2xl border border-[#8fb2d1]/20 bg-[#132a40] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#b3c5d6]">Aktualna tura</div>
                <div className="flex items-center gap-2 truncate text-sm font-bold text-[#fcf7ec]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/30"
                    style={{ backgroundColor: activePlayer?.color ?? '#d4922a' }}
                  />
                  <span className="truncate">{activePlayer?.name ?? '—'}</span>
                </div>
              </div>
              {turnSecsLeft !== null && (
                <span className="font-mono text-sm font-bold tabular-nums text-[#f0c775]">
                  {turnSecsLeft}s
                </span>
              )}
            </div>

            {/* Animated 3D Ivory & Crimson K6 Dice */}
            <div className="mt-3 space-y-2">
              <CatanDice3D lastRoll={room.lastRoll} className="h-[138px] w-full" />
              <div className="flex items-center justify-between rounded-xl bg-[#0c1d2d] px-3.5 py-2 text-xs">
                <span className="text-[#9eb2c4]">
                  {room.lastRoll
                    ? `Wynik: ${room.lastRoll.die1} + ${room.lastRoll.die2}`
                    : 'Czekamy na pierwszy rzut'}
                </span>
                <span
                  className={`font-display text-xl font-bold leading-none tabular-nums ${
                    room.lastRoll?.total === 7 ? 'text-[#f2917e]' : 'text-[#f0c775]'
                  }`}
                >
                  {room.lastRoll ? room.lastRoll.total : '—'}
                </span>
              </div>
            </div>

            {!isSpectator && room.status === 'playing' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canRoll}
                  onClick={onRoll}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#d4922a] px-3 py-2 text-sm font-bold text-[#1d1307] hover:bg-[#e5a238] disabled:cursor-not-allowed disabled:bg-[#22394f] disabled:text-[#849bb0]"
                >
                  <Dices className="h-4 w-4" />
                  Rzuć 2k6
                </button>
                <button
                  type="button"
                  disabled={!canAct}
                  onClick={onEndTurn}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#8fb2d1]/30 bg-[#1a3a57] px-3 py-2 text-sm font-bold text-[#fcf7ec] hover:border-[#d4922a] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Zakończ turę
                </button>
              </div>
            )}
          </div>

          {/* Incoming Trade Offers Banner */}
          {incomingOffers.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-[#e8b861]/45 bg-[#362811] p-3.5">
              <div className="text-xs font-bold text-[#ffe5ad]">Przychodzące oferty wymiany</div>
              {incomingOffers.map((offer) => (
                <div key={offer.id} className="rounded-xl bg-black/25 p-3 text-xs">
                  <div className="font-semibold text-[#fcf7ec]">
                    {offer.fromName} daje:{' '}
                    <span className="text-[#9ee0b8]">
                      {CATAN_RESOURCES.filter((k) => offer.give[k] > 0)
                        .map((k) => `${offer.give[k]}× ${CATAN_RESOURCE_META[k].label}`)
                        .join(', ')}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#f0d5a3]">
                    Chce:{' '}
                    {CATAN_RESOURCES.filter((k) => offer.receive[k] > 0)
                      .map((k) => `${offer.receive[k]}× ${CATAN_RESOURCE_META[k].label}`)
                      .join(', ')}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={!me || !canAfford(me.resources, offer.receive)}
                      onClick={() => onRespondTrade(offer.id, true)}
                      className="flex-1 rounded-lg bg-[#2a7a4f] py-1.5 font-bold text-white hover:bg-[#328f5c] disabled:opacity-40"
                    >
                      Przyjmij
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondTrade(offer.id, false)}
                      className="flex-1 rounded-lg bg-[#693027] py-1.5 font-bold text-white hover:bg-[#823b30]"
                    >
                      Odrzuć
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Scoreboard */}
          <div className="rounded-2xl border border-[#8fb2d1]/20 bg-[#132a40] p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#d2dfeb]">
              <span>Gracze</span>
              <span>Cel: {room.settings.targetVP} PZ</span>
            </div>
            <div className="space-y-1.5">
              {room.players.map((p, idx) => {
                const isTurn = idx === room.currentTurnIndex && room.status === 'playing';
                const hasLR = room.longestRoadHolderId === p.id;
                const hasLA = room.largestArmyHolderId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      isTurn
                        ? 'border-[#d4922a]/70 bg-[#1c3954]'
                        : 'border-[#8fb2d1]/12 bg-[#0f2233]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/30"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="truncate font-bold text-[#fcf7ec]">{p.name}</span>
                        {p.id === youId && <span className="text-[10px] text-[#f0c775]">Ty</span>}
                      </div>
                      <span className="font-display text-base font-bold tabular-nums text-[#f0c775]">
                        {p.id === youId || room.status === 'finished' ? p.totalVP : p.publicVP} PZ
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums text-[#b5c7d8]">
                      <span>{p.resourceCount} kart</span>
                      <span>· {p.devCardCount} rozw.</span>
                      <span>· droga: {p.longestRoadLength}</span>
                      <span>· rycerze: {p.knightsPlayed}</span>
                      {hasLR && (
                        <span className="font-bold text-[#9ee0b8]">· Najdłuższa droga (+2)</span>
                      )}
                      {hasLA && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-[#f7be72]">
                          · <Shield className="h-3 w-3" /> Armia (+2)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel Tabs: Trade / Log & Chat / Bank */}
          <div className="flex flex-1 flex-col rounded-2xl border border-[#8fb2d1]/20 bg-[#132a40] p-4">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0b1a28] p-1">
              <button
                type="button"
                onClick={() => setSideTab('trade')}
                className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold ${
                  sideTab === 'trade' ? 'bg-[#1f4466] text-white' : 'text-[#a8bdd1]'
                }`}
              >
                <Handshake className="h-3.5 w-3.5" />
                Handel
              </button>
              <button
                type="button"
                onClick={() => setSideTab('log')}
                className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold ${
                  sideTab === 'log' ? 'bg-[#1f4466] text-white' : 'text-[#a8bdd1]'
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
                Dziennik
              </button>
              <button
                type="button"
                onClick={() => setSideTab('bank')}
                className={`rounded-md py-1.5 text-xs font-semibold ${
                  sideTab === 'bank' ? 'bg-[#1f4466] text-white' : 'text-[#a8bdd1]'
                }`}
              >
                Bank ({room.devDeckCount})
              </button>
            </div>

            {sideTab === 'trade' && (
              <div className="mt-3 space-y-4 text-xs">
                {/* Bank / Harbor Trade */}
                <div className="rounded-xl bg-[#0e2030] p-3">
                  <div className="font-semibold text-[#e6d5b2]">
                    Wymiana z bankiem / portem ({myRate}:1)
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-1 text-[10px] text-[#a9bdcf]">Oddajesz ({myRate}×)</div>
                      <select
                        value={bankGive}
                        onChange={(e) => setBankGive(e.target.value as CatanResource)}
                        className="w-full rounded-lg border border-[#8fb2d1]/25 bg-[#132a40] px-2 py-1.5 text-xs font-semibold text-white outline-none"
                      >
                        {CATAN_RESOURCES.map((r) => (
                          <option key={r} value={r}>
                            {CATAN_RESOURCE_META[r].label} ({me ? me.resources[r] : 0})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="mb-1 text-[10px] text-[#a9bdcf]">Bierzesz (1×)</div>
                      <select
                        value={bankReceive}
                        onChange={(e) => setBankReceive(e.target.value as CatanResource)}
                        className="w-full rounded-lg border border-[#8fb2d1]/25 bg-[#132a40] px-2 py-1.5 text-xs font-semibold text-white outline-none"
                      >
                        {CATAN_RESOURCES.map((r) => (
                          <option key={r} value={r}>
                            {CATAN_RESOURCE_META[r].label} (bank: {room.bank[r]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={
                      !canAct ||
                      bankGive === bankReceive ||
                      !me ||
                      me.resources[bankGive] < myRate ||
                      room.bank[bankReceive] < 1
                    }
                    onClick={() => onBankTrade(bankGive, bankReceive)}
                    className="mt-2.5 w-full rounded-lg bg-[#d4922a] py-2 text-xs font-bold text-[#1d1307] hover:bg-[#e5a238] disabled:opacity-40"
                  >
                    Wymień {myRate}× {CATAN_RESOURCE_META[bankGive].label} → 1×{' '}
                    {CATAN_RESOURCE_META[bankReceive].label}
                  </button>
                </div>

                {/* P2P Trade Composer */}
                <div className="rounded-xl bg-[#0e2030] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#e6d5b2]">Oferta dla graczy</span>
                    <select
                      value={p2pTo}
                      onChange={(e) => setP2pTo(e.target.value)}
                      className="rounded-md border border-[#8fb2d1]/25 bg-[#132a40] px-2 py-1 text-[11px] text-white outline-none"
                    >
                      <option value="all">Wszyscy</option>
                      {room.players
                        .filter((p) => p.id !== youId)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="mt-2 grid grid-cols-5 gap-1">
                    {CATAN_RESOURCES.map((r) => (
                      <div key={`g-${r}`} className="flex flex-col items-center rounded bg-[#132a40] p-1">
                        <CatanResourceIcon kind={r} size={18} />
                        <span className="text-[9px] text-[#9ee0b8]">Daję</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setP2pGive((s) => ({ ...s, [r]: Math.max(0, s[r] - 1) }))}
                            className="px-1 font-bold hover:text-white"
                          >
                            -
                          </button>
                          <span className="tabular-nums font-bold">{p2pGive[r]}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setP2pGive((s) => ({
                                ...s,
                                [r]: Math.min(me?.resources[r] ?? 0, s[r] + 1),
                              }))
                            }
                            className="px-1 font-bold hover:text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-1.5 grid grid-cols-5 gap-1">
                    {CATAN_RESOURCES.map((r) => (
                      <div key={`r-${r}`} className="flex flex-col items-center rounded bg-[#132a40] p-1">
                        <CatanResourceIcon kind={r} size={18} />
                        <span className="text-[9px] text-[#f5cb7f]">Chcę</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setP2pRec((s) => ({ ...s, [r]: Math.max(0, s[r] - 1) }))}
                            className="px-1 font-bold hover:text-white"
                          >
                            -
                          </button>
                          <span className="tabular-nums font-bold">{p2pRec[r]}</span>
                          <button
                            type="button"
                            onClick={() => setP2pRec((s) => ({ ...s, [r]: Math.min(6, s[r] + 1) }))}
                            className="px-1 font-bold hover:text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={
                      !canAct ||
                      totalResources(p2pGive) === 0 ||
                      totalResources(p2pRec) === 0
                    }
                    onClick={() => {
                      onProposeTrade(p2pTo, p2pGive, p2pRec);
                      setP2pGive(createEmptyCatanResources());
                      setP2pRec(createEmptyCatanResources());
                    }}
                    className="mt-2.5 w-full rounded-lg border border-[#8fb2d1]/30 bg-[#1a3a57] py-1.5 text-xs font-bold text-white hover:border-[#d4922a] disabled:opacity-40"
                  >
                    Wyślij propozycję wymiany
                  </button>

                  {myOffers.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {myOffers.map((o) => (
                        <div
                          key={o.id}
                          className="flex items-center justify-between rounded bg-black/25 px-2 py-1 text-[11px]"
                        >
                          <span className="truncate text-[#e6d5b2]">
                            Oczekuje na odpowiedź ({o.toName})
                          </span>
                          <button
                            type="button"
                            onClick={() => onCancelTrade(o.id)}
                            className="ml-2 text-[#f09b8d] hover:underline"
                          >
                            Anuluj
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {sideTab === 'log' && (
              <div className="mt-3 flex flex-1 flex-col justify-between gap-2">
                <div className="farm-scroll max-h-[260px] space-y-1.5 overflow-y-auto pr-1 text-xs">
                  {room.log.map((entry) => (
                    <div key={entry.id} className="rounded-lg bg-[#0d1f2f] px-2.5 py-1.5 leading-snug">
                      {entry.type === 'chat' ? (
                        <>
                          <strong style={{ color: entry.playerColor ?? '#f0c775' }}>
                            {entry.playerName}:
                          </strong>{' '}
                          <span className="text-[#eef3f7]">{entry.message}</span>
                        </>
                      ) : (
                        <span
                          className={
                            entry.type === 'robber'
                              ? 'text-[#f5b0a2]'
                              : entry.type === 'win' || entry.type === 'award'
                              ? 'font-semibold text-[#f3cb7d]'
                              : 'text-[#c4d3e0]'
                          }
                        >
                          {entry.message}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleChatSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={180}
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Wiadomość..."
                    className="min-w-0 flex-1 rounded-lg border border-[#8fb2d1]/25 bg-[#0b1a28] px-3 py-1.5 text-xs text-white placeholder-[#7890a6] outline-none focus:border-[#d4922a]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#d4922a] px-2.5 text-[#1d1307] hover:bg-[#e5a238]"
                    aria-label="Wyślij"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            )}

            {sideTab === 'bank' && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  {CATAN_RESOURCES.map((r) => (
                    <div
                      key={r}
                      className="flex items-center justify-between rounded-lg bg-[#0e2030] px-3 py-2"
                    >
                      <span className="inline-flex items-center gap-2">
                        <CatanResourceIcon kind={r} size={22} />
                        {CATAN_RESOURCE_META[r].label}
                      </span>
                      <span className="font-bold tabular-nums text-[#f0c775]">{room.bank[r]}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-lg bg-[#0e2030] px-3 py-2">
                    <span>Karty rozwoju</span>
                    <span className="font-bold tabular-nums text-[#f0c775]">{room.devDeckCount}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Year of Plenty / Monopoly Modal */}
      {devModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDevModal(null)}
        >
          <div
            className="parchment-card w-full max-w-md rounded-2xl border border-[#8c6642] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-[#241911]">
              {devModal.mode === 'year_of_plenty' ? 'Karta: Wynalazek' : 'Karta: Monopol'}
            </h3>
            {devModal.mode === 'year_of_plenty' ? (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-[#594635]">Wybierz 2 dowolne surowce z banku:</p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={yop1}
                    onChange={(e) => setYop1(e.target.value as CatanResource)}
                    className="rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 font-semibold"
                  >
                    {CATAN_RESOURCES.map((r) => (
                      <option key={r} value={r}>
                        {CATAN_RESOURCE_META[r].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={yop2}
                    onChange={(e) => setYop2(e.target.value as CatanResource)}
                    className="rounded-lg border border-[#c8b391] bg-[#fcf8f0] px-3 py-2 font-semibold"
                  >
                    {CATAN_RESOURCES.map((r) => (
                      <option key={r} value={r}>
                        {CATAN_RESOURCE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDevModal(null)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-[#5a4635]"
                  >
                    Anuluj
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayYearOfPlenty(devModal.card.id, yop1, yop2);
                      setDevModal(null);
                    }}
                    className="rounded-lg bg-[#193b5c] px-4 py-2 text-xs font-bold text-white"
                  >
                    Weź surowce
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-[#594635]">
                  Wszyscy pozostali gracze oddadzą Ci cały zapas wybranego surowca:
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {CATAN_RESOURCES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMonoRes(r)}
                      className={`flex flex-col items-center rounded-lg border p-2 text-[10px] font-semibold ${
                        monoRes === r
                          ? 'border-[#513469] bg-[#ebe2f3]'
                          : 'border-[#d3c1a5] bg-[#fcf8f0]'
                      }`}
                    >
                      <CatanResourceIcon kind={r} size={24} />
                      <span className="mt-1">{CATAN_RESOURCE_META[r].label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDevModal(null)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold text-[#5a4635]"
                  >
                    Anuluj
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayMonopoly(devModal.card.id, monoRes);
                      setDevModal(null);
                    }}
                    className="rounded-lg bg-[#513469] px-4 py-2 text-xs font-bold text-white"
                  >
                    Ogłoś monopol
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {room.status === 'finished' && winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="parchment-card w-full max-w-lg rounded-2xl border-2 border-[#d4922a] p-6 text-center">
            <Crown className="mx-auto h-10 w-10 text-[#b87b16]" />
            <h2 className="mt-2 font-display text-3xl font-bold text-[#241911]">
              {winner.name} wygrywa Catan!
            </h2>
            <p className="mt-1 text-sm text-[#5b4736]">
              Wynik końcowy: <strong>{winner.totalVP} pkt. zwycięstwa</strong> (wszystkie ukryte
              karty PZ zostały odkryte).
            </p>

            <div className="mt-4 divide-y divide-[#ddd0b9] rounded-xl border border-[#d6c4a7] bg-[#fcf8f0] text-left text-sm">
              {[...room.players]
                .sort((a, b) => b.totalVP - a.totalVP)
                .map((p, i) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 font-bold tabular-nums text-[#8a6524]">{i + 1}.</span>
                      <span
                        className="h-3 w-3 rounded-full border border-black/30"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-semibold">{p.name}</span>
                      {p.vpCardsCount > 0 && (
                        <span className="text-[11px] text-[#6d5946]">
                          (w tym +{p.vpCardsCount} ukryte PZ)
                        </span>
                      )}
                    </div>
                    <span className="font-bold tabular-nums text-[#193b5c]">{p.totalVP} PZ</span>
                  </div>
                ))}
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {me?.isHost && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-5 py-2.5 text-sm font-bold text-[#1d1307] hover:bg-[#e5a238]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Zagraj ponownie
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="rounded-lg border border-[#b99f77] px-5 py-2.5 text-sm font-semibold text-[#3a2a1d] hover:bg-[#e7dac2]"
              >
                Wróć do menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
