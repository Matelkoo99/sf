import React from 'react';
import {
  CASINO_CHIP_DENOMS,
  CasinoChipUnit,
  decomposeChips,
  formatChipsShort,
  groupChipsByDenom,
} from '../../../shared/pokerTypes';

interface ChipDiscProps {
  chip: CasinoChipUnit;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showValue?: boolean;
  className?: string;
}

const DISC_SIZE = {
  xs: { box: 'h-6 w-6', text: 'text-[8px]', ring: 'inset-[2px]', border: 'border-[2px]' },
  sm: { box: 'h-8 w-8', text: 'text-[9px]', ring: 'inset-[2.5px]', border: 'border-[2.5px]' },
  md: { box: 'h-10 w-10', text: 'text-[10px]', ring: 'inset-[3px]', border: 'border-[3px]' },
  lg: { box: 'h-12 w-12', text: 'text-[11px]', ring: 'inset-[3.5px]', border: 'border-[3.5px]' },
};

function getChipTextClass(value: number, baseClass: string): string {
  if (value >= 1000) {
    if (baseClass.includes('text-[8px]')) return 'text-[6.5px] tracking-tighter';
    if (baseClass.includes('text-[9px]')) return 'text-[7.5px] tracking-tighter';
    if (baseClass.includes('text-[10px]')) return 'text-[8.5px] tracking-tight';
    return 'text-[9.5px] tracking-tight';
  }
  if (value >= 100) {
    if (baseClass.includes('text-[8px]')) return 'text-[7px] tracking-tighter';
    return baseClass;
  }
  return baseClass;
}

export const ChipDisc: React.FC<ChipDiscProps> = ({
  chip,
  size = 'sm',
  showValue = true,
  className = '',
}) => {
  const s = DISC_SIZE[size];
  return (
    <span
      title={`${chip.value} (${chip.label})`}
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full border-dashed font-mono font-black shadow-[0_3px_6px_rgba(0,0,0,0.65),inset_0_2px_2px_rgba(255,255,255,0.42)] ${s.box} ${s.border} ${className}`}
      style={{
        backgroundColor: chip.color,
        borderColor: chip.stripe,
        color: chip.textColor,
      }}
    >
      <span
        className={`pointer-events-none absolute rounded-full border border-white/35 ${s.ring}`}
      />
      {showValue && (
        <span className={`relative z-10 leading-none ${getChipTextClass(chip.value, s.text)}`}>
          {chip.value}
        </span>
      )}
    </span>
  );
};

interface PokerChipStackProps {
  amount: number;
  maxChips?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
}

export const PokerChipStack: React.FC<PokerChipStackProps> = ({
  amount,
  maxChips = 7,
  size = 'sm',
  label,
}) => {
  if (amount <= 0) return null;
  const chips = decomposeChips(amount, maxChips);
  const overlap = size === 'xs' ? -18 : size === 'sm' ? -25 : size === 'md' ? -33 : -41;
  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="relative flex flex-col-reverse items-center"
        style={{ paddingTop: Math.max(0, (chips.length - 1) * 3) }}
      >
        {chips.map((chip, idx) => (
          <div
            key={`${chip.value}-${idx}`}
            style={{
              marginTop: idx === 0 ? 0 : overlap,
              zIndex: idx + 1,
            }}
          >
            <ChipDisc chip={chip} size={size} showValue={idx === chips.length - 1} />
          </div>
        ))}
      </div>
      {label !== undefined ? (
        <span className="font-mono text-xs font-black tabular-nums text-amber-200 drop-shadow">
          {label}
        </span>
      ) : (
        <span className="font-mono text-[11px] font-extrabold tabular-nums text-amber-200 drop-shadow">
          {formatChipsShort(amount)}
        </span>
      )}
    </div>
  );
};

interface SortedChipStacksProps {
  amount: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  maxGroups?: number;
  maxLayersPerPile?: number;
  showCounts?: boolean;
  showTotal?: boolean;
  className?: string;
}

/**
 * Displays chips neatly grouped & sorted ascending by denomination (5, 10, 25, 50, 100, 500, 1000).
 */
export const SortedChipStacks: React.FC<SortedChipStacksProps> = ({
  amount,
  size = 'sm',
  maxGroups = 7,
  maxLayersPerPile = 4,
  showCounts = true,
  showTotal = false,
  className = '',
}) => {
  if (amount <= 0) return null;
  const groups = groupChipsByDenom(amount, { ascending: true, maxGroups });
  const stepPx = size === 'xs' ? 3.5 : size === 'sm' ? 4 : size === 'md' ? 4.5 : 5;
  const overlapPx = size === 'xs' ? -20 : size === 'sm' ? -28 : size === 'md' ? -35.5 : -43;

  return (
    <div className={`inline-flex flex-wrap items-end justify-center gap-1.5 sm:gap-2 ${className}`}>
      {groups.map(({ chip, count }) => {
        const layers = Math.min(maxLayersPerPile, Math.max(1, count));
        return (
          <div key={chip.value} className="relative flex flex-col items-center">
            <div
              className="relative flex flex-col-reverse items-center"
              style={{ paddingTop: (layers - 1) * stepPx }}
            >
              {Array.from({ length: layers }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    marginTop: idx === 0 ? 0 : overlapPx,
                    zIndex: idx + 1,
                  }}
                >
                  <ChipDisc
                    chip={chip}
                    size={size}
                    showValue={idx === layers - 1}
                  />
                </div>
              ))}
            </div>
            {showCounts && count > 1 && (
              <span className="mt-0.5 rounded bg-black/85 px-1 py-[1px] font-mono text-[9px] font-black leading-none text-amber-200 ring-1 ring-white/15 tabular-nums">
                ×{count}
              </span>
            )}
          </div>
        );
      })}
      {showTotal && (
        <span className="mb-0.5 ml-1 font-mono text-xs font-black tabular-nums text-amber-200 drop-shadow sm:text-sm">
          {formatChipsShort(amount)}
        </span>
      )}
    </div>
  );
};

interface InteractiveChipRackProps {
  amount: number;
  canAddToBet?: boolean;
  onAddChip?: (value: number) => void;
}

/**
 * Player's personal sorted chip rack (5, 10, 25, 50, 100, 500, 1000) resting beside their seat.
 */
export const InteractiveChipRack: React.FC<InteractiveChipRackProps> = ({
  amount,
  canAddToBet = false,
  onAddChip,
}) => {
  const countsMap = new Map<number, number>();
  for (const g of groupChipsByDenom(amount, { ascending: true })) {
    countsMap.set(g.chip.value, g.count);
  }

  return (
    <div className="flex flex-wrap items-end gap-1.5 rounded-xl border border-amber-300/25 bg-black/55 px-2.5 py-2 shadow-inner">
      {CASINO_CHIP_DENOMS.map((chip) => {
        const count = countsMap.get(chip.value) ?? 0;
        const layers = count > 0 ? Math.min(4, count) : 1;
        const clickable = Boolean(canAddToBet && onAddChip && amount >= chip.value);
        return (
          <button
            key={chip.value}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onAddChip?.(chip.value)}
            title={
              clickable
                ? `Dodaj żeton ${chip.value} (${chip.label}) do podbicia`
                : `Żeton ${chip.value} (${chip.label}): ${count} szt.`
            }
            className={`group flex flex-col items-center rounded-lg px-1 py-0.5 transition ${
              count > 0 ? 'opacity-100' : 'opacity-30'
            } ${clickable ? 'cursor-pointer hover:-translate-y-1 hover:bg-white/10 active:scale-95' : 'cursor-default'}`}
          >
            <div
              className="relative flex flex-col-reverse items-center"
              style={{ paddingTop: (layers - 1) * 4 }}
            >
              {Array.from({ length: layers }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    marginTop: idx === 0 ? 0 : -28,
                    zIndex: idx + 1,
                  }}
                >
                  <ChipDisc chip={chip} size="sm" showValue={idx === layers - 1} />
                </div>
              ))}
            </div>
            <span className="mt-1 rounded bg-black/80 px-1.5 py-[1px] font-mono text-[10px] font-extrabold leading-none text-white/95 tabular-nums ring-1 ring-white/10">
              {count > 0 ? `×${count}` : '0'}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export const ChipLegendBar: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/12 bg-black/55 px-3 py-1.5 text-[10px] font-bold text-white/80 backdrop-blur-sm ${className}`}
  >
    <span className="mr-0.5 text-amber-200/90">Żetony:</span>
    {CASINO_CHIP_DENOMS.map((chip) => (
      <span key={chip.value} className="inline-flex items-center gap-1 tabular-nums">
        <span
          className="inline-block h-3 w-3 rounded-full border border-dashed"
          style={{ backgroundColor: chip.color, borderColor: chip.stripe }}
        />
        <span>{chip.value}</span>
      </span>
    ))}
  </div>
);
