import React from 'react';
import { Check, X } from 'lucide-react';
import {
  CATAN_BUILD_COSTS,
  CATAN_RESOURCES,
  CATAN_RESOURCE_META,
  CatanResources,
  canAfford,
} from '../../../shared/catanTypes';
import { CatanResourceIcon } from './CatanResourceIcon';

export const CatanPieceIcon: React.FC<{
  kind: 'road' | 'settlement' | 'city' | 'dev_card';
  color?: string;
  size?: number;
}> = ({ kind, color = '#d98218', size = 28 }) => {
  if (kind === 'road') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <line
          x1="5"
          y1="25"
          x2="27"
          y2="7"
          stroke="#140f0a"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <line
          x1="5"
          y1="25"
          x2="27"
          y2="7"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <line
          x1="5"
          y1="25"
          x2="27"
          y2="7"
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === 'settlement') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <polygon
          points="5,27 5,14 16,4 27,14 27,27"
          fill={color}
          stroke="#16110c"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="13" y="19" width="6" height="8" rx="1" fill="#1c140e" fillOpacity="0.45" />
      </svg>
    );
  }
  if (kind === 'city') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M4,27 L4,14 L14,14 L14,5 L21,1 L28,5 L28,27 Z"
          fill={color}
          stroke="#16110c"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="18" y="10" width="4" height="5" rx="0.8" fill="#fff7d6" fillOpacity="0.85" />
        <rect x="8" y="18" width="4" height="4" rx="0.8" fill="#fff7d6" fillOpacity="0.7" />
      </svg>
    );
  }
  // dev_card
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect
        x="5"
        y="3"
        width="22"
        height="26"
        rx="4"
        fill="#1e4976"
        stroke="#facc15"
        strokeWidth="2.2"
      />
      <rect x="8.5" y="6.5" width="15" height="19" rx="2" fill="#0f2947" stroke="#93c5fd" strokeWidth="1" />
      <path d="M16 10L18.2 14.4L23 15L19.4 18.2L20.4 23L16 20.6L11.6 23L12.6 18.2L9 15L13.8 14.4L16 10Z" fill="#fde047" />
    </svg>
  );
};

interface CatanCostsCardProps {
  myResources?: CatanResources;
  playerColor?: string;
  onClose?: () => void;
}

const COST_ITEMS: Array<{
  kind: 'road' | 'settlement' | 'city' | 'dev_card';
  title: string;
  vpLabel: string;
}> = [
  { kind: 'road', title: 'Droga', vpLabel: '0 PZ (Najdł. droga +2)' },
  { kind: 'settlement', title: 'Osada', vpLabel: '+1 PZ' },
  { kind: 'city', title: 'Miasto', vpLabel: '+2 PZ (2× surowce)' },
  { kind: 'dev_card', title: 'Karta rozwoju', vpLabel: 'Akcja lub +1 PZ' },
];

export const CatanCostsCard: React.FC<CatanCostsCardProps> = ({
  myResources,
  playerColor = '#d98218',
  onClose,
}) => {
  return (
    <div className="parchment-card rounded-2xl border-2 border-[#8c6642]/70 p-4 text-[#241911] shadow-xl">
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#cab695] pb-2">
        <h3 className="font-display text-base font-bold text-[#241911]">Koszty budowy</h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij koszty budowy"
            className="rounded-lg p-1 text-[#5e4b3a] hover:bg-black/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {COST_ITEMS.map((item) => {
          const cost = CATAN_BUILD_COSTS[item.kind];
          const affordable = myResources ? canAfford(myResources, cost) : false;
          const entries = CATAN_RESOURCES.filter((r) => cost[r] > 0);
          return (
            <div
              key={item.kind}
              className={`rounded-xl border-2 p-2.5 transition ${
                affordable
                  ? 'border-[#2b7a4b] bg-[#effaf3]'
                  : 'border-[#c8b391] bg-[#fcf8f0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CatanPieceIcon kind={item.kind} color={playerColor} size={26} />
                  <div>
                    <div className="text-sm font-extrabold leading-tight text-[#1f150d]">
                      {item.title}
                    </div>
                    <div className="text-[11px] font-semibold text-[#6b5642]">
                      {item.vpLabel}
                    </div>
                  </div>
                </div>
                {myResources && affordable && (
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2b7a4b] text-white"
                    title="Stać Cię na ten zakup!"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div className="mt-2 space-y-1">
                {entries.map((r) => {
                  const needed = cost[r];
                  const have = myResources ? myResources[r] : null;
                  const enough = have !== null && have >= needed;
                  return (
                    <div
                      key={r}
                      className="flex items-center justify-between rounded-lg bg-black/5 px-2 py-1 text-xs"
                    >
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#241911]">
                        <CatanResourceIcon kind={r} size={20} />
                        <span>
                          {needed}× {CATAN_RESOURCE_META[r].label}
                        </span>
                      </span>
                      {have !== null && (
                        <span
                          className={`font-mono text-xs font-extrabold tabular-nums ${
                            enough ? 'text-[#1e6a3d]' : 'text-[#a33a27]'
                          }`}
                        >
                          {have}/{needed}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
