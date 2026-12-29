import React from 'react';
import { Check, Crown } from 'lucide-react';
import {
  SPLENDOR_GEM_COLORS,
  SPLENDOR_GEM_META,
  SplendorBonusBag,
  SplendorCard,
  SplendorNoble,
  SplendorTokenBag,
  SplendorTokenColor,
  computeCardPayment,
} from '../../../shared/splendorTypes';

interface GemIconProps {
  color: SplendorTokenColor;
  className?: string;
}

export const GemIcon: React.FC<GemIconProps> = ({ color, className = 'w-5 h-5' }) => {
  switch (color) {
    case 'diamond':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sp-dia-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
            <linearGradient id="sp-dia-bot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <polygon points="9.5,5.5 22.5,5.5 28.5,12.5 16,27.5 3.5,12.5" fill="url(#sp-dia-top)" stroke="#64748b" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="9.5,5.5 22.5,5.5 19.5,12.5 12.5,12.5" fill="#f8fafc" />
          <polygon points="12.5,12.5 19.5,12.5 16,27.5" fill="url(#sp-dia-bot)" />
          <polygon points="3.5,12.5 12.5,12.5 16,27.5" fill="#e2e8f0" />
          <polygon points="28.5,12.5 19.5,12.5 16,27.5" fill="#94a3b8" opacity="0.65" />
          <line x1="3.5" y1="12.5" x2="28.5" y2="12.5" stroke="#64748b" strokeWidth="1" opacity="0.6" />
          <circle cx="13" cy="8.5" r="1.4" fill="#ffffff" />
        </svg>
      );
    case 'sapphire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sp-sap-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="60%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <polygon points="16,3.5 27.5,12 23,27.5 9,27.5 4.5,12" fill="url(#sp-sap-bg)" stroke="#93c5fd" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="16,3.5 22,12 16,21 10,12" fill="#60a5fa" opacity="0.85" />
          <polygon points="16,21 22,12 23,27.5 9,27.5 10,12" fill="#172554" opacity="0.45" />
          <polygon points="16,7 19.5,12 16,16.5 12.5,12" fill="#dbeafe" opacity="0.55" />
        </svg>
      );
    case 'emerald':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sp-eme-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="55%" stopColor="#059669" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
          </defs>
          <polygon points="10,4.5 22,4.5 26.5,9.5 26.5,22.5 22,27.5 10,27.5 5.5,22.5 5.5,9.5" fill="url(#sp-eme-bg)" stroke="#6ee7b7" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="10.5" y="9" width="11" height="14" rx="1.5" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.2" />
          <polygon points="10.5,9 21.5,9 18,14 14,14" fill="#d1fae5" opacity="0.45" />
        </svg>
      );
    case 'ruby':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sp-rub-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
          </defs>
          <polygon points="16,3.5 26.5,16 16,28.5 5.5,16" fill="url(#sp-rub-bg)" stroke="#fca5a5" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="16,8.5 21.5,16 16,23.5 10.5,16" fill="#ef4444" stroke="#fecaca" strokeWidth="0.9" />
          <polygon points="16,8.5 21.5,16 16,16" fill="#fee2e2" opacity="0.55" />
        </svg>
      );
    case 'onyx':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="sp-onx-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="45%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#090d16" />
            </linearGradient>
          </defs>
          <polygon points="16,3.5 26.5,10 26.5,22 16,28.5 5.5,22 5.5,10" fill="url(#sp-onx-bg)" stroke="#94a3b8" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="16,8 22,12 22,20 16,24 10,20 10,12" fill="#334155" stroke="#cbd5e1" strokeWidth="1" opacity="0.85" />
          <polygon points="16,8 22,12 16,15 10,12" fill="#cbd5e1" opacity="0.32" />
        </svg>
      );
    case 'gold':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="sp-gld-bg" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#854d0e" />
            </radialGradient>
          </defs>
          <circle cx="16" cy="16" r="12.5" fill="url(#sp-gld-bg)" stroke="#fef9c3" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="8.5" fill="#ca8a04" stroke="#fef08a" strokeWidth="1" strokeDasharray="2 2" />
          <path d="M16 9.5L17.9 13.7L22.5 14.2L19.1 17.3L20 21.8L16 19.6L12 21.8L12.9 17.3L9.5 14.2L14.1 13.7L16 9.5Z" fill="#fef9c3" />
        </svg>
      );
  }
};

/* Tactile striped casino/poker chip token for the Gem Bank */
const CHIP_THEME: Record<SplendorTokenColor, { rim: string; stripe: string; inner: string; glow: string }> = {
  diamond: { rim: '#cbd5e1', stripe: '#ffffff', inner: 'radial-gradient(circle at 32% 28%, #ffffff, #e2e8f0 62%, #94a3b8)', glow: 'rgba(241,245,249,0.35)' },
  sapphire: { rim: '#1d4ed8', stripe: '#bfdbfe', inner: 'radial-gradient(circle at 32% 28%, #60a5fa, #1d4ed8 60%, #172554)', glow: 'rgba(59,130,246,0.4)' },
  emerald: { rim: '#047857', stripe: '#a7f3d0', inner: 'radial-gradient(circle at 32% 28%, #34d399, #059669 60%, #022c22)', glow: 'rgba(16,185,129,0.4)' },
  ruby: { rim: '#b91c1c', stripe: '#fecaca', inner: 'radial-gradient(circle at 32% 28%, #f87171, #dc2626 60%, #450a0a)', glow: 'rgba(239,68,68,0.42)' },
  onyx: { rim: '#334155', stripe: '#cbd5e1', inner: 'radial-gradient(circle at 32% 28%, #475569, #1e293b 58%, #020617)', glow: 'rgba(148,163,184,0.32)' },
  gold: { rim: '#a16207', stripe: '#fef08a', inner: 'radial-gradient(circle at 32% 28%, #fef08a, #d97706 60%, #713f12)', glow: 'rgba(250,204,21,0.45)' },
};

interface GemChipDiscProps {
  color: SplendorTokenColor;
  size?: 'sm' | 'md' | 'lg';
}

export const GemChipDisc: React.FC<GemChipDiscProps> = ({ color, size = 'md' }) => {
  const th = CHIP_THEME[color];
  const dim = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  const iconDim = size === 'lg' ? 'h-8 w-8' : size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  return (
    <div
      style={{
        background: `repeating-conic-gradient(from -10deg, ${th.stripe} 0deg 20deg, ${th.rim} 20deg 45deg)`,
        boxShadow: `0 6px 14px rgba(0,0,0,0.48), 0 0 18px ${th.glow}`,
      }}
      className={`relative flex ${dim} shrink-0 items-center justify-center rounded-full p-[4px]`}
    >
      <div
        style={{ background: th.inner }}
        className="flex h-full w-full items-center justify-center rounded-full border border-white/35 shadow-inner"
      >
        <GemIcon color={color} className={`${iconDim} drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]`} />
      </div>
    </div>
  );
};

/* Subtle ornamental gradient per card bonus color */
const CARD_BODY_THEME: Record<SplendorTokenColor, { bg: string; headerBg: string; accent: string; ring: string }> = {
  diamond: {
    bg: 'linear-gradient(155deg, #333b4a 0%, #1c222e 55%, #12151f 100%)',
    headerBg: 'linear-gradient(90deg, rgba(241,245,249,0.22), rgba(241,245,249,0.08))',
    accent: '#e2e8f0',
    ring: '#cbd5e1',
  },
  sapphire: {
    bg: 'linear-gradient(155deg, #1b3460 0%, #111f3c 55%, #091224 100%)',
    headerBg: 'linear-gradient(90deg, rgba(96,165,250,0.28), rgba(59,130,246,0.09))',
    accent: '#93c5fd',
    ring: '#60a5fa',
  },
  emerald: {
    bg: 'linear-gradient(155deg, #134031 0%, #0b261d 55%, #061812 100%)',
    headerBg: 'linear-gradient(90deg, rgba(52,211,153,0.28), rgba(16,185,129,0.09))',
    accent: '#6ee7b7',
    ring: '#34d399',
  },
  ruby: {
    bg: 'linear-gradient(155deg, #4b1822 0%, #2d0e16 55%, #1c080d 100%)',
    headerBg: 'linear-gradient(90deg, rgba(248,113,113,0.28), rgba(220,38,38,0.09))',
    accent: '#fca5a5',
    ring: '#f87171',
  },
  onyx: {
    bg: 'linear-gradient(155deg, #272730 0%, #17171e 55%, #0e0e13 100%)',
    headerBg: 'linear-gradient(90deg, rgba(148,163,184,0.24), rgba(71,85,105,0.08))',
    accent: '#cbd5e1',
    ring: '#94a3b8',
  },
  gold: {
    bg: 'linear-gradient(155deg, #443111 0%, #241908 100%)',
    headerBg: 'rgba(250,204,21,0.22)',
    accent: '#fde047',
    ring: '#facc15',
  },
};

interface SplendorCardTileProps {
  card: SplendorCard;
  playerTokens?: SplendorTokenBag;
  playerBonuses?: SplendorBonusBag;
  canAct?: boolean;
  canReserve?: boolean;
  isReserved?: boolean;
  onBuy?: () => void;
  onReserve?: () => void;
  compact?: boolean;
}

export const SplendorCardTile: React.FC<SplendorCardTileProps> = ({
  card,
  playerTokens,
  playerBonuses,
  canAct = false,
  canReserve = false,
  isReserved = false,
  onBuy,
  onReserve,
  compact = false,
}) => {
  const theme = CARD_BODY_THEME[card.bonus];
  const payment =
    playerTokens && playerBonuses
      ? computeCardPayment(card, playerTokens, playerBonuses)
      : null;
  const affordable = Boolean(payment?.canAfford);

  const costEntries = SPLENDOR_GEM_COLORS.filter((g) => (card.cost[g] ?? 0) > 0);

  return (
    <div
      style={{
        background: theme.bg,
        borderColor: canAct && affordable ? '#4ade80' : `${theme.ring}66`,
        boxShadow:
          canAct && affordable
            ? '0 10px 24px rgba(0,0,0,0.45), 0 0 0 1px rgba(74,222,128,0.65), 0 0 18px rgba(34,197,94,0.22)'
            : '0 8px 20px rgba(0,0,0,0.42)',
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 transition-all duration-200 ${
        compact ? 'min-h-[144px]' : 'min-h-[182px]'
      } ${canAct ? 'hover:-translate-y-1 hover:shadow-2xl' : ''}`}
    >
      {/* Subtle diagonal sheen watermark */}
      <div className="pointer-events-none absolute -right-4 top-8 opacity-[0.09]">
        <GemIcon color={card.bonus} className={compact ? 'h-16 w-16' : 'h-24 w-24'} />
      </div>

      {/* Top Glass Ribbon: Prestige + Bonus Gem */}
      <div
        style={{ background: theme.headerBg }}
        className={`relative flex items-center justify-between border-b border-white/10 ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        <span
          className={`font-display font-black leading-none tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] ${
            card.points > 0
              ? compact
                ? 'text-2xl text-[#fef08a]'
                : 'text-3xl text-[#fef08a]'
              : 'text-xs font-semibold text-white/25'
          }`}
        >
          {card.points > 0 ? card.points : '·'}
        </span>
        <div
          className="flex items-center justify-center rounded-full border border-white/20 bg-black/30 p-1 shadow"
          title={`Stały bonus: +1 ${SPLENDOR_GEM_META[card.bonus].label}`}
        >
          <GemIcon color={card.bonus} className={compact ? 'h-5 w-5' : 'h-6 w-6'} />
        </div>
      </div>

      {/* Card Title */}
      <div className={`relative flex-1 ${compact ? 'px-2.5 pt-2' : 'px-3 pt-2.5'}`}>
        <p
          className={`font-semibold leading-snug text-[#f5efe4]/92 line-clamp-2 ${
            compact ? 'text-[11px]' : 'text-[12px]'
          }`}
        >
          {card.title}
        </p>
      </div>

      {/* Bottom Cost Circles + Integrated Action Bar */}
      <div className={`relative ${compact ? 'px-2.5 pb-2.5 pt-2' : 'px-3 pb-3 pt-2'}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {costEntries.map((gem) => {
            const meta = SPLENDOR_GEM_META[gem];
            const raw = card.cost[gem] ?? 0;
            const discount = playerBonuses ? playerBonuses[gem] ?? 0 : 0;
            const covered = discount >= raw;
            const needed = Math.max(0, raw - discount);
            return (
              <div
                key={gem}
                title={`${raw}× ${meta.label}${discount > 0 ? ` (zniżka: -${Math.min(raw, discount)}, płacisz: ${needed})` : ''}`}
                style={{
                  backgroundColor: meta.fillHex,
                  borderColor: covered ? '#4ade80' : meta.borderHex,
                  color: meta.textHex,
                }}
                className={`relative flex items-center justify-center rounded-full border-2 font-mono font-black shadow-md tabular-nums ${
                  compact ? 'h-6 w-6 text-[11px]' : 'h-7 w-7 text-xs'
                } ${covered ? 'opacity-80 ring-1 ring-[#4ade80]' : ''}`}
              >
                {covered ? <Check className="h-3.5 w-3.5 text-[#14532d]" strokeWidth={3} /> : raw}
              </div>
            );
          })}
        </div>

        {canAct && (onBuy || onReserve) && (
          <div className="mt-2.5 flex gap-1.5">
            {onBuy && (
              <button
                type="button"
                disabled={!affordable}
                onClick={onBuy}
                className={`flex-1 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                  affordable
                    ? 'bg-[#22c55e] text-[#052e16] shadow hover:bg-[#4ade80]'
                    : 'cursor-not-allowed border border-white/8 bg-black/35 text-[#9ca3af]'
                }`}
              >
                {affordable
                  ? isReserved
                    ? 'Kup z ręki'
                    : 'Kup'
                  : `Brak ${payment?.missing ?? ''}`}
              </button>
            )}
            {onReserve && !isReserved && (
              <button
                type="button"
                disabled={!canReserve}
                onClick={onReserve}
                title="Zarezerwuj kartę (+1 złoty joker jeśli dostępny)"
                className="rounded-lg border border-[#facc15]/50 bg-[#3a2c0c] px-2.5 py-1.5 text-[11px] font-bold text-[#fef08a] transition-colors hover:bg-[#4f3c11] disabled:cursor-not-allowed disabled:opacity-35"
              >
                Rez.
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface SplendorNobleTileProps {
  noble: SplendorNoble;
  eligible?: boolean;
  playerBonuses?: SplendorBonusBag;
  onChoose?: () => void;
  compact?: boolean;
}

export const SplendorNobleTile: React.FC<SplendorNobleTileProps> = ({
  noble,
  eligible = false,
  playerBonuses,
  onChoose,
  compact = false,
}) => {
  const reqEntries = SPLENDOR_GEM_COLORS.filter((g) => (noble.req[g] ?? 0) > 0);
  return (
    <button
      type="button"
      disabled={!onChoose}
      onClick={onChoose}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 text-left transition-all duration-200 ${
        compact ? 'min-w-[144px] p-2.5' : 'w-full min-w-[152px] p-3'
      } ${
        eligible
          ? 'cursor-pointer border-[#fde047] bg-gradient-to-br from-[#4b3511] via-[#2f2110] to-[#1e150b] shadow-xl ring-2 ring-[#fde047]/65 hover:-translate-y-0.5'
          : 'cursor-default border-[#d4af63]/38 bg-gradient-to-br from-[#352635] via-[#231926] to-[#161019] shadow-lg'
      }`}
    >
      {/* Decorative top gold corner line */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#f0c775]/75 to-transparent" />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-display text-2xl font-black leading-none text-[#fde047] drop-shadow tabular-nums">
            +{noble.points}
          </span>
        </div>
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-full border ${
            eligible
              ? 'border-[#fde047] bg-[#fde047]/20 text-[#fde047]'
              : 'border-[#d4af63]/35 bg-black/25 text-[#d4af63]'
          }`}
        >
          <Crown className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="my-2">
        <p className="truncate font-display text-[13px] font-bold leading-tight text-[#fcf7ec]">
          {noble.name}
        </p>
        <p className="mt-0.5 truncate text-[10px] font-medium text-[#d4c3b0]">{noble.title}</p>
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {reqEntries.map((gem) => {
            const meta = SPLENDOR_GEM_META[gem];
            const req = noble.req[gem] ?? 0;
            const have = playerBonuses ? playerBonuses[gem] ?? 0 : 0;
            const met = playerBonuses !== undefined && have >= req;
            return (
              <div
                key={gem}
                title={`Wymaga ${req} stałych kart: ${meta.label}${playerBonuses ? ` (masz: ${have})` : ''}`}
                style={{
                  backgroundColor: meta.fillHex,
                  borderColor: met ? '#4ade80' : meta.borderHex,
                  color: meta.textHex,
                }}
                className={`relative flex h-7 w-5.5 items-center justify-center rounded-[5px] border-2 font-mono text-xs font-black shadow tabular-nums ${
                  met ? 'ring-1 ring-[#4ade80]' : ''
                }`}
              >
                {req}
                {met && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#22c55e] text-[#052e16]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {eligible && onChoose && (
          <span className="rounded-md bg-[#fde047] px-1.5 py-0.5 text-[10px] font-black text-[#1c1406]">
            Wybierz
          </span>
        )}
      </div>
    </button>
  );
};
