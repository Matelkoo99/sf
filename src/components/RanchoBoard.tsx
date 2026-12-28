import React from 'react';
import { Fence, ShieldCheck } from 'lucide-react';
import { PASTURE_TIERS, RoomState } from '../../shared/gameTypes';

interface RanchoBoardProps {
  room: RoomState;
}

export const RanchoBoard: React.FC<RanchoBoardProps> = ({ room }) => {
  if (room.settings.mode !== 'rancho') return null;
  const rolledTier = room.lastRoll?.ranchoClearedTier ?? null;
  const wasProtected = Boolean(room.lastRoll?.ranchoProtectedTier);

  return (
    <div className="rounded-xl border border-[#c9a45c]/35 bg-[#0e261c]/90 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f1d392]">
          <Fence className="h-4 w-4 text-[#d4922a]" />
          <span>Wspólna plansza pastwisk Rancho (K6)</span>
        </div>
        {rolledTier !== null && (
          <span
            className={`text-[11px] font-semibold ${
              wasProtected ? 'text-[#9ee0b8]' : 'text-[#f39f8e]'
            }`}
          >
            Ostatni atak K6: pole {rolledTier}{' '}
            {wasProtected ? '(osłonięte!)' : '(niechronione)'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {PASTURE_TIERS.map((tierInfo) => {
          const isHit = rolledTier === tierInfo.tier;
          const owners = room.players.filter((p) => p.pastures[tierInfo.tier] > 0);
          return (
            <div
              key={tierInfo.tier}
              className={`rounded-lg border p-2 transition-all ${
                isHit
                  ? wasProtected
                    ? 'border-[#49ad76] bg-[#1a4932]'
                    : 'border-[#dc6a58] bg-[#4a221b]'
                  : 'border-[#e3d2b0]/15 bg-[#123123]/80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold text-[#f5d388]">
                  #{tierInfo.tier}
                </span>
                <span className="text-[10px] font-medium text-[#cbbda4] tabular-nums">
                  {tierInfo.cost} kr.
                </span>
              </div>
              <div className="truncate text-[11px] font-medium text-[#e5dbc6]">
                {tierInfo.label}
              </div>

              <div className="mt-1.5 flex min-h-[18px] flex-wrap items-center gap-1">
                {owners.length === 0 ? (
                  <span className="text-[10px] text-[#8fa194]">Wolne</span>
                ) : (
                  owners.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: p.color }}
                      title={`${p.name}: ${p.pastures[tierInfo.tier]} pastw.`}
                    >
                      <ShieldCheck className="h-2.5 w-2.5" />
                      {p.pastures[tierInfo.tier]}
                    </span>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
