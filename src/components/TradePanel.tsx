import React, { useState } from 'react';
import { ArrowRight, Fence, Minus, Plus, RotateCcw, Users } from 'lucide-react';
import {
  ALL_ANIMAL_KEYS,
  ANIMAL_META,
  AnimalKey,
  HerdInventory,
  MAX_PASTURES_PER_TIER,
  OFFICIAL_TRADES,
  PASTURE_TIERS,
  PlayerState,
  RoomState,
  createEmptyHerd,
} from '../../shared/gameTypes';
import { AnimalToken } from './AnimalToken';

interface TradePanelProps {
  room: RoomState;
  me: PlayerState;
  canTrade: boolean;
  onTrade: (give: Partial<HerdInventory>, receive: Partial<HerdInventory>) => void;
  onProposeTrade: (
    toPlayerId: string,
    give: Partial<HerdInventory>,
    receive: Partial<HerdInventory>,
  ) => void;
  onCancelTrade: () => void;
  onBuyPasture: (tier: 1 | 2 | 4) => void;
}

export const TradePanel: React.FC<TradePanelProps> = ({
  room,
  me,
  canTrade,
  onTrade,
  onProposeTrade,
  onCancelTrade,
  onBuyPasture,
}) => {
  const [subTab, setSubTab] = useState<'quick' | 'custom' | 'player' | 'pasture'>('quick');
  const [give, setGive] = useState<HerdInventory>(createEmptyHerd());
  const [receive, setReceive] = useState<HerdInventory>(createEmptyHerd());
  const [targetId, setTargetId] = useState<string>(() => {
    const firstOpp = room.players.find((p) => p.id !== me.id);
    return firstOpp?.id ?? '';
  });

  const isRancho = room.settings.mode === 'rancho';
  const allowP2P = room.settings.allowPlayerTrades;
  const opponents = room.players.filter((p) => p.id !== me.id);
  const effectiveTarget =
    opponents.find((p) => p.id === targetId) ?? opponents[0] ?? null;

  const recvPool: HerdInventory =
    subTab === 'player' && effectiveTarget ? effectiveTarget.herd : room.bank;

  const giveVal = ALL_ANIMAL_KEYS.reduce((s, k) => s + give[k] * ANIMAL_META[k].rabbitValue, 0);
  const recvVal = ALL_ANIMAL_KEYS.reduce((s, k) => s + receive[k] * ANIMAL_META[k].rabbitValue, 0);
  const balanced = giveVal > 0 && recvVal > 0 && giveVal === recvVal;

  const adjust = (side: 'give' | 'receive', key: AnimalKey, delta: number) => {
    if (side === 'give') {
      setGive((prev) => {
        const next = Math.max(0, Math.min(me.herd[key], prev[key] + delta));
        return { ...prev, [key]: next };
      });
      if (delta > 0) {
        setReceive((prev) => (prev[key] > 0 ? { ...prev, [key]: 0 } : prev));
      }
    } else {
      setReceive((prev) => {
        const next = Math.max(0, Math.min(recvPool[key], prev[key] + delta));
        return { ...prev, [key]: next };
      });
      if (delta > 0) {
        setGive((prev) => (prev[key] > 0 ? { ...prev, [key]: 0 } : prev));
      }
    }
  };

  const resetCustom = () => {
    setGive(createEmptyHerd());
    setReceive(createEmptyHerd());
  };

  const submitCustom = () => {
    if (!balanced || !canTrade) return;
    if (subTab === 'player' && effectiveTarget) {
      onProposeTrade(effectiveTarget.id, give, receive);
    } else {
      onTrade(give, receive);
    }
    resetCustom();
  };

  const tabCount = 2 + (allowP2P ? 1 : 0) + (isRancho ? 1 : 0);
  const myPending = room.pendingTradeOffer?.fromId === me.id ? room.pendingTradeOffer : null;

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`grid gap-1 rounded-lg bg-[#0d2419] p-1 ${
          tabCount === 4 ? 'grid-cols-4' : tabCount === 3 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setSubTab('quick');
            resetCustom();
          }}
          className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'quick'
              ? 'bg-[#e9dec6] text-[#1f150d]'
              : 'text-[#cabca2] hover:text-white'
          }`}
        >
          Bank
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('custom');
            resetCustom();
          }}
          className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
            subTab === 'custom'
              ? 'bg-[#e9dec6] text-[#1f150d]'
              : 'text-[#cabca2] hover:text-white'
          }`}
        >
          Dowolna
        </button>
        {allowP2P && (
          <button
            type="button"
            onClick={() => {
              setSubTab('player');
              resetCustom();
            }}
            className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              subTab === 'player'
                ? 'bg-[#e9dec6] text-[#1f150d]'
                : 'text-[#cabca2] hover:text-white'
            }`}
          >
            Z graczem
          </button>
        )}
        {isRancho && (
          <button
            type="button"
            onClick={() => setSubTab('pasture')}
            className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              subTab === 'pasture'
                ? 'bg-[#e9dec6] text-[#1f150d]'
                : 'text-[#cabca2] hover:text-white'
            }`}
          >
            Pastwiska
          </button>
        )}
      </div>

      {myPending && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d4922a]/55 bg-[#362812] px-3 py-2 text-xs text-[#fceac2]">
          <span>Czekam na odpowiedź: {myPending.toName}</span>
          <button
            type="button"
            onClick={onCancelTrade}
            className="rounded bg-[#5e2a1f] px-2 py-1 text-[11px] font-semibold text-[#fde4de] hover:bg-[#773527]"
          >
            Anuluj
          </button>
        </div>
      )}

      {!canTrade && !myPending && (
        <div className="rounded-lg border border-[#d6c29d]/20 bg-[#0d2218]/65 px-3 py-2 text-xs text-[#d6c8ad]">
          {room.paused
            ? 'Gra jest wstrzymana.'
            : room.players[room.currentTurnIndex]?.id !== me.id
            ? 'Wymiana możliwa w Twojej turze przed rzutem.'
            : room.hasTradedThisTurn
            ? 'W tej turze wymiana została już wykonana. Teraz rzuć kostkami!'
            : 'Poczekaj na fazę wymiany.'}
        </div>
      )}

      {subTab === 'quick' && (
        <div className="farm-scroll max-h-[360px] space-y-1.5 overflow-y-auto pr-0.5">
          {OFFICIAL_TRADES.map((t) => {
            const hasEnough = me.herd[t.give] >= t.giveCount;
            const bankEnough = room.bank[t.receive] >= t.receiveCount;
            const enabled = canTrade && !myPending && hasEnough && bankEnough;
            const missingWinAnimal =
              ANIMAL_META[t.receive].isVictoryGoal && me.herd[t.receive] === 0;

            return (
              <button
                key={t.id}
                type="button"
                disabled={!enabled}
                onClick={() =>
                  onTrade(
                    { [t.give]: t.giveCount },
                    { [t.receive]: t.receiveCount },
                  )
                }
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                  enabled
                    ? missingWinAnimal
                      ? 'border-[#d4922a] bg-[#2a3f28] text-[#fcf6e8] hover:bg-[#345031]'
                      : 'border-[#c8b594]/35 bg-[#17392a] text-[#f5efe2] hover:border-[#d4922a]/70 hover:bg-[#1e4835]'
                    : 'cursor-not-allowed border-[#c8b594]/10 bg-[#0f261c]/55 text-[#8ea094]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AnimalToken kind={t.give} size={26} />
                  <span className="text-xs font-semibold tabular-nums">
                    {t.giveCount}× {ANIMAL_META[t.give].label}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-65" />
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums">
                    {t.receiveCount}× {ANIMAL_META[t.receive].label}
                  </span>
                  <AnimalToken kind={t.receive} size={26} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {(subTab === 'custom' || (subTab === 'player' && allowP2P)) && (
        <div className="space-y-2.5">
          {subTab === 'player' && (
            <div className="rounded-lg border border-[#d4922a]/25 bg-[#0e241a] p-2.5">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#e6d6b5]">
                <Users className="h-3.5 w-3.5" />
                Wybierz gracza (wg oficjalnej tabeli):
              </label>
              <select
                value={effectiveTarget?.id ?? ''}
                onChange={(e) => {
                  setTargetId(e.target.value);
                  setReceive(createEmptyHerd());
                }}
                className="w-full rounded-md border border-[#b99b6c]/35 bg-[#091811] px-2.5 py-1.5 text-xs font-medium text-[#fcf7ec] outline-none focus:border-[#d4922a]"
              >
                {opponents.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.name} ({opp.isBot ? 'Bot' : 'Online'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="farm-scroll max-h-[265px] space-y-1.5 overflow-y-auto pr-0.5">
            {ALL_ANIMAL_KEYS.map((key) => {
              const meta = ANIMAL_META[key];
              return (
                <div
                  key={key}
                  className="grid grid-cols-[1fr_auto_auto] items-center gap-2 rounded-lg border border-[#e3d2b0]/12 bg-[#0e241a]/80 px-2.5 py-1.5"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AnimalToken kind={key} size={24} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#f5efe2]">
                        {meta.label}
                      </div>
                      <div className="text-[10px] tabular-nums text-[#b8aa90]">
                        {meta.rabbitValue} kr. · {me.herd[key]} / {recvPool[key]}
                      </div>
                    </div>
                  </div>

                  {/* Give side */}
                  <div className="flex items-center gap-0.5 rounded-md bg-[#3c1f1a]/60 p-0.5">
                    <button
                      type="button"
                      disabled={give[key] <= 0}
                      onClick={() => adjust('give', key, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded text-[#f3cec6] hover:bg-[#5e2d25] disabled:opacity-30"
                      aria-label={`Mniej oddaj ${meta.label}`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold tabular-nums text-[#fde8e3]">
                      {give[key]}
                    </span>
                    <button
                      type="button"
                      disabled={give[key] >= me.herd[key]}
                      onClick={() => adjust('give', key, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded text-[#f3cec6] hover:bg-[#5e2d25] disabled:opacity-30"
                      aria-label={`Więcej oddaj ${meta.label}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Receive side */}
                  <div className="flex items-center gap-0.5 rounded-md bg-[#18442f]/75 p-0.5">
                    <button
                      type="button"
                      disabled={receive[key] <= 0}
                      onClick={() => adjust('receive', key, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded text-[#cce9d8] hover:bg-[#225c40] disabled:opacity-30"
                      aria-label={`Mniej odbierz ${meta.label}`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold tabular-nums text-[#e8fbf0]">
                      {receive[key]}
                    </span>
                    <button
                      type="button"
                      disabled={receive[key] >= recvPool[key]}
                      onClick={() => adjust('receive', key, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded text-[#cce9d8] hover:bg-[#225c40] disabled:opacity-30"
                      aria-label={`Więcej odbierz ${meta.label}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#f0c7be]">Oddajesz: {giveVal} kr.</span>
            <span className="text-[#bce8ce]">
              {subTab === 'player' ? 'Dostajesz' : 'Odbierasz'}: {recvVal} kr.
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetCustom}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e3d2b0]/20 text-[#d8cbb2] hover:bg-[#193d2d]"
              aria-label="Wyczyść wymianę"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canTrade || Boolean(myPending) || !balanced}
              onClick={submitCustom}
              className="flex-1 rounded-lg bg-[#d4922a] px-3 py-2 text-xs font-bold text-[#1e1307] transition-colors hover:bg-[#e5a238] disabled:bg-[#2e4237] disabled:text-[#8ea094]"
            >
              {balanced
                ? subTab === 'player'
                  ? `Zaproponuj graczowi`
                  : 'Wykonaj wymianę'
                : 'Zrównaj wartość w królikach'}
            </button>
          </div>
        </div>
      )}

      {subTab === 'pasture' && isRancho && (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-[#cbbda4]">
            Kupno pastwiska zastępuje wymianę w tej turze. Gdy kostka K6 wskaże numer
            posiadanego pastwiska podczas ataku, część stada zostaje ocalona!
          </p>
          {PASTURE_TIERS.map((p) => {
            const owned = me.pastures[p.tier];
            const canBuy =
              canTrade && !myPending && owned < MAX_PASTURES_PER_TIER && me.herd.rabbit >= p.cost;
            return (
              <button
                key={p.tier}
                type="button"
                disabled={!canBuy}
                onClick={() => onBuyPasture(p.tier)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  canBuy
                    ? 'border-[#d4922a]/70 bg-[#1a402f] text-[#fcf6e8] hover:bg-[#22503b]'
                    : 'cursor-not-allowed border-[#c8b594]/15 bg-[#0f261c]/55 text-[#8ea094]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d4922a]/20 font-display text-lg font-bold text-[#f3cb7d]">
                    {p.tier}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Fence className="h-3.5 w-3.5" />
                      <span>{p.label}</span>
                    </div>
                    <div className="text-[11px] tabular-nums opacity-75">
                      Posiadasz: {owned}/{MAX_PASTURES_PER_TIER}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold tabular-nums">
                  <span>{p.cost}×</span>
                  <AnimalToken kind="rabbit" size={24} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
