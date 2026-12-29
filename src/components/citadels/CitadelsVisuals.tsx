import React from 'react';
import {
  CITADELS_CHARACTERS,
  CITADELS_COLOR_META,
  CitadelsColor,
  CitadelsDistrictCard,
} from '../../../shared/citadelsTypes';

/** Minted antique gold coin icon */
export const CitadelsCoin: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="cit-gold-grad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#854d0e" />
      </radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#cit-gold-grad)" stroke="#fef9c3" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="6.8" stroke="#a16207" strokeWidth="1" strokeDasharray="1.6 1.2" />
    <path d="M12 7.2L13.3 10.6H16.6L13.9 12.6L14.9 16L12 14L9.1 16L10.1 12.6L7.4 10.6H10.7L12 7.2Z" fill="#fef9c3" opacity="0.9" />
  </svg>
);

/** Bespoke emblem SVG for each of the 8 Citadels character roles */
export const CitadelsRoleArtwork: React.FC<{ rank: number; className?: string }> = ({
  rank,
  className = 'w-full h-full',
}) => {
  switch (rank) {
    case 1: // Zabójca — hooded cloak + dagger
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b1219" />
              <stop offset="100%" stopColor="#14070b" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-1)" />
          <circle cx="40" cy="40" r="30" fill="#7f1d1d" opacity="0.28" />
          {/* Hood */}
          <path d="M18 68C20 44 26 20 40 16C54 20 60 44 62 68H18Z" fill="#1f1519" stroke="#991b1b" strokeWidth="1.6" />
          <path d="M29 43C29 30 34 25 40 25C46 25 51 30 51 43C48 48 44 50 40 50C36 50 32 48 29 43Z" fill="#090507" />
          {/* Glowing eyes */}
          <ellipse cx="35.5" cy="39" rx="2.4" ry="1.2" fill="#fca5a5" />
          <ellipse cx="44.5" cy="39" rx="2.4" ry="1.2" fill="#fca5a5" />
          {/* Diagonal Dagger */}
          <path d="M56 18L42 52L46 54L60 20L61 14L56 18Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <path d="M36 50L50 57" stroke="#eab308" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M41 55L38 64" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="37.5" cy="65" r="2.2" fill="#facc15" />
        </svg>
      );
    case 2: // Złodziej — leather mask + gold pouch
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b2f10" />
              <stop offset="100%" stopColor="#140f05" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-2)" />
          <circle cx="40" cy="40" r="30" fill="#a16207" opacity="0.22" />
          {/* Coin pouch */}
          <path d="M27 36C22 44 20 56 26 63C31 67 49 67 54 63C60 56 58 44 53 36Z" fill="#92400e" stroke="#f59e0b" strokeWidth="1.6" />
          <path d="M31 32L40 24L49 32L46 37H34L31 32Z" fill="#78350f" stroke="#d97706" strokeWidth="1.2" />
          <path d="M30 37H50" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
          {/* Coins spilling */}
          <circle cx="40" cy="52" r="9" fill="#eab308" stroke="#fef08a" strokeWidth="1.4" />
          <text x="40" y="56" textAnchor="middle" fill="#422006" fontSize="11" fontWeight="900">$</text>
          <circle cx="24" cy="24" r="5" fill="#facc15" stroke="#fef9c3" strokeWidth="1" />
          <circle cx="57" cy="22" r="4" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
          {/* Bandit scarf band */}
          <path d="M18 16C29 12 51 12 62 16" stroke="#facc15" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
        </svg>
      );
    case 3: // Magik — arcane crystal & swirling runes
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2e104d" />
              <stop offset="100%" stopColor="#0f071c" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-3)" />
          <circle cx="40" cy="36" r="24" stroke="#c084fc" strokeWidth="1" strokeDasharray="4 4" opacity="0.55" />
          <circle cx="40" cy="36" r="16" fill="#a855f7" opacity="0.28" />
          {/* Staff */}
          <path d="M40 48V70" stroke="#78350f" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M31 46C35 50 45 50 49 46" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
          {/* Crystal orb */}
          <polygon points="40,14 54,32 40,48 26,32" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="40,14 54,32 40,32" fill="#e9d5ff" opacity="0.65" />
          <polygon points="26,32 40,32 40,48" fill="#6b21a8" opacity="0.65" />
          {/* Sparks */}
          <circle cx="20" cy="22" r="2.2" fill="#fde047" />
          <circle cx="60" cy="24" r="2.5" fill="#e9d5ff" />
          <circle cx="58" cy="48" r="1.8" fill="#fde047" />
        </svg>
      );
    case 4: // Król — royal crown & velvet mantle
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-4" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f3909" />
              <stop offset="100%" stopColor="#1b1204" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-4)" />
          <circle cx="40" cy="42" r="28" fill="#eab308" opacity="0.22" />
          {/* Velvet cap inside crown */}
          <path d="M22 46C22 28 32 22 40 22C48 22 58 28 58 46H22Z" fill="#991b1b" />
          {/* Gold Crown */}
          <path d="M16 52L20 27L32 40L40 20L48 40L60 27L64 52Z" fill="#facc15" stroke="#fef9c3" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="16" y="52" width="48" height="9" rx="2.5" fill="#d97706" stroke="#fef08a" strokeWidth="1.2" />
          {/* Gems */}
          <circle cx="20" cy="25" r="2.8" fill="#fef08a" />
          <circle cx="40" cy="18" r="3.4" fill="#fef9c3" />
          <circle cx="60" cy="25" r="2.8" fill="#fef08a" />
          <circle cx="28" cy="56.5" r="2.3" fill="#ef4444" />
          <circle cx="40" cy="56.5" r="2.8" fill="#3b82f6" />
          <circle cx="52" cy="56.5" r="2.3" fill="#10b981" />
        </svg>
      );
    case 5: // Biskup — mitre & radiant stained glass
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-5" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12325c" />
              <stop offset="100%" stopColor="#071221" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-5)" />
          <circle cx="40" cy="36" r="26" fill="#3b82f6" opacity="0.22" />
          {/* Mitre */}
          <path d="M22 58L25 32L40 12L55 32L58 58H22Z" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M36 22H44V52H36V22Z" fill="#eab308" />
          <path d="M28 36H52V42H28V36Z" fill="#eab308" />
          <rect x="20" y="56" width="40" height="8" rx="2" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.2" />
          <circle cx="40" cy="39" r="3" fill="#eff6ff" />
        </svg>
      );
    case 6: // Kupiec — merchant balance scales & emerald
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-6" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0c3d2d" />
              <stop offset="100%" stopColor="#051711" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-6)" />
          <circle cx="40" cy="40" r="28" fill="#10b981" opacity="0.2" />
          {/* Scales pillar */}
          <path d="M40 18V60" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M28 62H52" stroke="#eab308" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M18 28H62" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
          {/* Left pan */}
          <path d="M18 28L13 46H29L24 28" stroke="#fde047" strokeWidth="1.4" />
          <path d="M11 46C11 51 31 51 31 46Z" fill="#d97706" stroke="#fef08a" strokeWidth="1.2" />
          {/* Right pan */}
          <path d="M56 28L51 46H67L62 28" stroke="#fde047" strokeWidth="1.4" />
          <path d="M49 46C49 51 69 51 69 46Z" fill="#d97706" stroke="#fef08a" strokeWidth="1.2" />
          {/* Emerald above */}
          <polygon points="40,10 47,16 40,22 33,16" fill="#34d399" stroke="#d1fae5" strokeWidth="1.2" />
        </svg>
      );
    case 7: // Architekt — drafting compass & parchment blueprint
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-7" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f271e" />
              <stop offset="100%" stopColor="#14100c" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-7)" />
          {/* Blueprint scroll */}
          <rect x="14" y="20" width="52" height="44" rx="3" fill="#1e3a5f" stroke="#93c5fd" strokeWidth="1.4" opacity="0.85" />
          <path d="M14 34H66M14 48H66M28 20V64M42 20V64M56 20V64" stroke="#60a5fa" strokeWidth="0.6" opacity="0.35" />
          {/* Compass */}
          <circle cx="40" cy="22" r="5" fill="#facc15" stroke="#fef9c3" strokeWidth="1.4" />
          <path d="M38 26L23 64" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M42 26L57 64" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M26 48C33 52 47 52 54 48" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    default: // 8: Kondotier — warlord helmet & crossed halberds
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="cr-bg-8" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f1419" />
              <stop offset="100%" stopColor="#1a0608" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" fill="url(#cr-bg-8)" />
          <circle cx="40" cy="40" r="28" fill="#ef4444" opacity="0.22" />
          {/* Crossed swords behind */}
          <path d="M18 18L62 62M62 18L18 62" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
          {/* Red plume */}
          <path d="M32 22C34 10 46 10 48 22Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
          {/* Helm */}
          <path d="M24 38C24 25 31 20 40 20C49 20 56 25 56 38L52 60L40 65L28 60L24 38Z" fill="#475569" stroke="#e2e8f0" strokeWidth="1.6" />
          {/* Visor T-slit */}
          <path d="M29 38H51M40 38V56" stroke="#0f172a" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M31 38H49" stroke="#f87171" strokeWidth="1.3" opacity="0.8" />
        </svg>
      );
  }
};

/** Architectural illustration SVG for Citadels District cards */
export const CitadelsDistrictArtwork: React.FC<{
  color: CitadelsColor;
  name: string;
  uniqueKey?: CitadelsDistrictCard['uniqueKey'];
  className?: string;
}> = ({ color, name, uniqueKey, className = 'w-full h-full' }) => {
  const m = CITADELS_COLOR_META[color];
  if (uniqueKey === 'dragon_gate') {
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#2e133b" />
        <circle cx="40" cy="22" r="22" fill="#a855f7" opacity="0.28" />
        <path d="M12 52V20L24 12V52M56 52V12L68 20V52" fill="#4c1d95" stroke="#d8b4fe" strokeWidth="1.2" />
        <path d="M22 24C30 14 50 14 58 24" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M26 52V32C26 24 54 24 54 32V52Z" fill="#12071a" stroke="#facc15" strokeWidth="1.2" />
      </svg>
    );
  }
  if (uniqueKey === 'university') {
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#221847" />
        <circle cx="40" cy="18" r="18" fill="#c084fc" opacity="0.25" />
        <path d="M14 52V28L40 12L66 28V52H14Z" fill="#4c1d95" stroke="#e9d5ff" strokeWidth="1.3" />
        <path d="M22 52V30M34 52V30M46 52V30M58 52V30" stroke="#e9d5ff" strokeWidth="2.4" />
        <circle cx="40" cy="24" r="4" fill="#facc15" />
      </svg>
    );
  }
  if (color === 'noble') {
    const isBig = name === 'Pałac' || name === 'Zamek';
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#3a2c0a" />
        <circle cx="40" cy="20" r="24" fill="#facc15" opacity="0.2" />
        <path d="M10 54H70" stroke="#eab308" strokeWidth="2" />
        <rect x="20" y="28" width="40" height="26" fill="#854d0e" stroke="#fde047" strokeWidth="1.2" />
        <polygon points="16,28 40,12 64,28" fill="#eab308" stroke="#fef9c3" strokeWidth="1.1" />
        {isBig && (
          <>
            <rect x="12" y="20" width="12" height="34" fill="#713f12" stroke="#fde047" strokeWidth="1" />
            <polygon points="10,20 18,7 26,20" fill="#ca8a04" stroke="#fef08a" strokeWidth="1" />
            <rect x="56" y="20" width="12" height="34" fill="#713f12" stroke="#fde047" strokeWidth="1" />
            <polygon points="54,20 62,7 70,20" fill="#ca8a04" stroke="#fef08a" strokeWidth="1" />
          </>
        )}
        <rect x="34" y="39" width="12" height="15" rx="6" fill="#2e1e04" />
        <rect x="25" y="32" width="6" height="6" rx="1" fill="#fef08a" />
        <rect x="49" y="32" width="6" height="6" rx="1" fill="#fef08a" />
      </svg>
    );
  }
  if (color === 'religious') {
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#0f233f" />
        <circle cx="40" cy="18" r="22" fill="#60a5fa" opacity="0.22" />
        <rect x="24" y="26" width="32" height="28" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.2" />
        <polygon points="40,5 50,26 30,26" fill="#3b82f6" stroke="#dbeafe" strokeWidth="1.2" />
        <path d="M40 3V11M36.5 6.5H43.5" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="40" cy="36" r="6" fill="#facc15" stroke="#dbeafe" strokeWidth="1.2" />
        <path d="M36 54V46C36 43 44 43 44 46V54Z" fill="#0b1729" />
      </svg>
    );
  }
  if (color === 'trade') {
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#0c2e22" />
        <circle cx="40" cy="20" r="22" fill="#34d399" opacity="0.2" />
        <rect x="16" y="26" width="48" height="28" fill="#065f46" stroke="#6ee7b7" strokeWidth="1.2" />
        <path d="M12 26H68L62 15H18L12 26Z" fill="#10b981" stroke="#d1fae5" strokeWidth="1.2" />
        <path d="M14 26L20 33L26 26L32 33L38 26L44 33L50 26L56 33L62 26L66 33" stroke="#fef08a" strokeWidth="2" />
        <rect x="24" y="38" width="12" height="16" rx="2" fill="#022c22" stroke="#6ee7b7" strokeWidth="0.9" />
        <rect x="44" y="38" width="12" height="10" rx="1" fill="#fde047" opacity="0.85" />
      </svg>
    );
  }
  if (color === 'military') {
    return (
      <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
        <rect width="80" height="56" fill="#361115" />
        <circle cx="40" cy="22" r="22" fill="#ef4444" opacity="0.22" />
        <path d="M18 54V18H25V24H31V18H37V24H43V18H49V24H55V18H62V54H18Z" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.2" />
        <rect x="33" y="36" width="14" height="18" rx="7" fill="#1f080a" stroke="#f87171" strokeWidth="1" />
        <path d="M26 29H30M50 29H54" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  // Unique purple generic
  return (
    <svg viewBox="0 0 80 56" className={className} fill="none" aria-hidden="true">
      <rect width="80" height="56" fill={m.bgHex} />
      <circle cx="40" cy="24" r="24" fill="#c084fc" opacity="0.25" />
      <path d="M18 54V28L40 10L62 28V54H18Z" fill="#581c87" stroke="#e9d5ff" strokeWidth="1.2" />
      <polygon points="40,18 46,28 40,38 34,28" fill="#facc15" stroke="#fef9c3" strokeWidth="1" />
      <circle cx="24" cy="18" r="2" fill="#fde047" />
      <circle cx="57" cy="18" r="2" fill="#e9d5ff" />
    </svg>
  );
};

/** Full tarot-style character card for draft & active role call strip */
export const CitadelsRoleCard: React.FC<{
  rank: number;
  isCurrent?: boolean;
  isKilled?: boolean;
  isRobbed?: boolean;
  isFaceUpOut?: boolean;
  isYours?: boolean;
  ownerName?: string;
  compact?: boolean;
  onClick?: () => void;
}> = ({
  rank,
  isCurrent,
  isKilled,
  isRobbed,
  isFaceUpOut,
  isYours,
  ownerName,
  compact,
  onClick,
}) => {
  const ch = CITADELS_CHARACTERS.find((c) => c.rank === rank);
  if (!ch) return null;
  const meta = ch.color ? CITADELS_COLOR_META[ch.color] : null;
  const borderCol = isCurrent
    ? '#facc15'
    : isYours
      ? '#34d399'
      : meta
        ? meta.borderHex
        : '#d9a43c';

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{ borderColor: borderCol }}
      className={`group relative flex flex-col overflow-hidden rounded-xl border-2 bg-[#1a1019] text-left shadow-lg transition-all ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-2xl' : ''
      } ${isCurrent ? 'ring-2 ring-[#facc15] shadow-[0_0_24px_rgba(250,204,21,0.35)]' : ''} ${
        isFaceUpOut || isKilled ? 'opacity-60 grayscale-[35%]' : ''
      }`}
    >
      {/* Top artwork frame */}
      <div className={`relative w-full overflow-hidden ${compact ? 'h-16' : 'h-24 sm:h-28'}`}>
        <CitadelsRoleArtwork rank={rank} className="h-full w-full object-cover" />
        {/* Rank Seal */}
        <span
          style={{
            backgroundColor: '#1b1109',
            borderColor: borderCol,
            color: '#fef08a',
          }}
          className={`absolute left-1.5 top-1.5 flex items-center justify-center rounded-full border-2 font-mono font-black shadow ${
            compact ? 'h-6 w-6 text-xs' : 'h-7 w-7 text-sm'
          }`}
        >
          {ch.rank}
        </span>

        {meta && (
          <span
            style={{ backgroundColor: meta.hex }}
            className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full border border-white/80 shadow"
            title={`Kolor: ${meta.label}`}
          />
        )}

        {/* Stamp overlays */}
        {isKilled && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="-rotate-12 border-2 border-[#f87171] bg-[#7f1d1d]/90 px-2 py-0.5 text-[10px] font-black tracking-wider text-[#fecaca]">
              ZABITY
            </span>
          </div>
        )}
        {isFaceUpOut && !isKilled && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="-rotate-12 border border-[#e5b349] bg-[#2a1a1c]/95 px-2 py-0.5 text-[9px] font-black tracking-wider text-[#fde68a]">
              ODRZUCONA
            </span>
          </div>
        )}
      </div>

      {/* Parchment Nameplate */}
      <div className="flex flex-1 flex-col justify-between bg-[#f5ead6] px-2 py-1.5 text-[#1f130d]">
        <div>
          <p className={`truncate font-display font-bold leading-tight ${compact ? 'text-[11px]' : 'text-sm'}`}>
            {ch.name}
          </p>
          {!compact && (
            <p className="mt-0.5 text-[10px] leading-snug text-[#4d3728]">{ch.shortAbility}</p>
          )}
        </div>
        {compact && (
          <div className="mt-0.5 flex items-center justify-between text-[9px] font-bold">
            {isRobbed && !isKilled ? (
              <span className="text-[#b45309]">OKRADZ.</span>
            ) : ownerName ? (
              <span className="truncate text-[#166534]">{ownerName}</span>
            ) : isYours ? (
              <span className="text-[#047857]">TY</span>
            ) : (
              <span className="text-[#785e4b]">—</span>
            )}
          </div>
        )}
      </div>
    </Tag>
  );
};

/** Full illustrated Citadels District Building Card */
export const CitadelsDistrictCardView: React.FC<{
  card: CitadelsDistrictCard;
  buildable?: boolean;
  isDuplicate?: boolean;
  selected?: boolean;
  modeLabel?: string;
  onClick?: () => void;
}> = ({ card, buildable, isDuplicate, selected, modeLabel, onClick }) => {
  const m = CITADELS_COLOR_META[card.color];
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        borderColor: selected ? '#c084fc' : buildable ? '#34d399' : m.borderHex,
      }}
      className={`group flex flex-col overflow-hidden rounded-xl border-2 bg-[#f5ead6] text-left text-[#1f130d] shadow-lg transition-all ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-2xl' : 'cursor-default'
      } ${buildable ? 'ring-2 ring-[#34d399]/75 shadow-[0_0_20px_rgba(52,211,153,0.3)]' : ''} ${
        selected ? 'ring-2 ring-[#c084fc]' : ''
      } ${isDuplicate ? 'opacity-65' : ''}`}
    >
      {/* Top Color Header + Cost Coins */}
      <div
        style={{ backgroundColor: m.bgHex }}
        className="flex items-center justify-between gap-1 px-2 py-1"
      >
        <div className="flex items-center gap-0.5">
          {Array.from({ length: Math.min(6, card.cost) }).map((_, i) => (
            <CitadelsCoin key={i} className="h-3.5 w-3.5" />
          ))}
        </div>
        <span className="font-mono text-[10px] font-black text-[#fef08a]">
          {card.points} pkt
        </span>
      </div>

      {/* Building Illustration */}
      <div className="relative h-16 w-full overflow-hidden border-y border-black/15">
        <CitadelsDistrictArtwork
          color={card.color}
          name={card.name}
          uniqueKey={card.uniqueKey}
          className="h-full w-full object-cover"
        />
        <span
          style={{ backgroundColor: m.hex, color: '#140f0a' }}
          className="absolute bottom-1 right-1 rounded px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide shadow"
        >
          {m.label}
        </span>
      </div>

      {/* Name & Ability */}
      <div className="flex flex-1 flex-col justify-between p-2">
        <div>
          <p className="font-display text-xs font-bold leading-tight text-[#1a1009]">{card.name}</p>
          {card.abilityText && (
            <p className="mt-1 text-[9px] leading-snug text-[#4d3728]">{card.abilityText}</p>
          )}
        </div>
        {(modeLabel || (buildable && !isDuplicate) || isDuplicate) && (
          <p
            className={`mt-1.5 border-t border-[#d8c8ad] pt-1 text-[9px] font-black uppercase tracking-wide ${
              modeLabel
                ? 'text-[#7e22ce]'
                : isDuplicate
                  ? 'text-[#b91c1c]'
                  : 'text-[#047857]'
            }`}
          >
            {modeLabel ?? (isDuplicate ? 'Już w mieście' : 'Kliknij: Wybuduj')}
          </p>
        )}
      </div>
    </button>
  );
};

/** Compact built-city plaque showing district color, mini silhouette, and VP */
export const CitadelsCityPlaque: React.FC<{ card: CitadelsDistrictCard }> = ({ card }) => {
  const m = CITADELS_COLOR_META[card.color];
  return (
    <div
      style={{ borderColor: m.borderHex, backgroundColor: '#f5ead6' }}
      title={card.abilityText ?? `${card.name} (${card.points} pkt)`}
      className="flex items-center gap-1.5 overflow-hidden rounded-lg border-2 pr-2 text-[#1f130d] shadow-sm"
    >
      <div className="h-7 w-9 shrink-0 overflow-hidden">
        <CitadelsDistrictArtwork
          color={card.color}
          name={card.name}
          uniqueKey={card.uniqueKey}
          className="h-full w-full object-cover"
        />
      </div>
      <span className="max-w-[92px] truncate text-[11px] font-bold">{card.name}</span>
      <span
        style={{ backgroundColor: m.bgHex, color: '#fef08a' }}
        className="flex h-4 min-w-[16px] items-center justify-center rounded px-1 font-mono text-[9px] font-black"
      >
        {card.points}
      </span>
    </div>
  );
};
