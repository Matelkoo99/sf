import React from 'react';
import { EK_CARD_META, EkCardType } from '../../../shared/ekTypes';

interface EkCardArtProps {
  type: EkCardType;
  className?: string;
}

export const EkCardArt: React.FC<EkCardArtProps> = ({ type, className = 'w-16 h-16' }) => {
  switch (type) {
    case 'exploding_kitten':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path
            d="M40 6L48 21L64 14L57 31L74 39L58 49L67 65L49 60L42 75L33 60L15 66L23 49L7 40L23 31L16 14L32 21L40 6Z"
            fill="#ff4526"
            opacity="0.28"
          />
          <circle cx="40" cy="48" r="19" fill="#1e1111" stroke="#ff745c" strokeWidth="2.5" />
          <path d="M25 36L21 20L34 29" fill="#1e1111" stroke="#ff745c" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M55 36L59 20L46 29" fill="#1e1111" stroke="#ff745c" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="33" cy="45" r="3.6" fill="#fff7ed" />
          <circle cx="33.5" cy="45" r="1.7" fill="#1e1111" />
          <circle cx="47" cy="45" r="3.6" fill="#fff7ed" />
          <circle cx="46.5" cy="45" r="1.7" fill="#1e1111" />
          <path d="M35 55C37 51 43 51 45 55" stroke="#ff9d76" strokeWidth="2.5" strokeLinecap="round" />
          {/* Bomb fuse */}
          <path d="M40 28C41 20 48 17 54 14" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="56" cy="13" r="4.5" fill="#fde047" />
          <path d="M56 5V10M56 16V21M48 13H53M59 13H64" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'defuse':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="36" cy="44" r="18" fill="#103624" stroke="#53de8e" strokeWidth="2.5" />
          <path d="M22 31L20 17L32 27" fill="#103624" stroke="#53de8e" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M50 31L52 17L40 27" fill="#103624" stroke="#53de8e" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Laser goggles */}
          <rect x="23" y="37" width="12" height="8" rx="3" fill="#22c55e" stroke="#dcfce7" strokeWidth="1.6" />
          <rect x="37" y="37" width="12" height="8" rx="3" fill="#22c55e" stroke="#dcfce7" strokeWidth="1.6" />
          <path d="M35 41H37" stroke="#dcfce7" strokeWidth="2" />
          <path d="M32 51L36 53L40 51" stroke="#86efac" strokeWidth="2" strokeLinecap="round" />
          {/* Laser beam */}
          <path d="M55 24L72 14" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="71" cy="14" r="4" fill="#bbf7d0" />
          <path d="M48 28L57 23" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'nope':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <polygon
            points="27,10 53,10 70,27 70,53 53,70 27,70 10,53 10,27"
            fill="#991b1b"
            stroke="#fca5a5"
            strokeWidth="2.8"
          />
          {/* Cat paw raised in STOP gesture */}
          <rect x="26" y="33" width="28" height="24" rx="11" fill="#fef2f2" />
          <circle cx="27" cy="27" r="5" fill="#fef2f2" />
          <circle cx="36" cy="23" r="5" fill="#fef2f2" />
          <circle cx="45" cy="23" r="5" fill="#fef2f2" />
          <circle cx="53" cy="28" r="5" fill="#fef2f2" />
          <ellipse cx="40" cy="47" rx="8" ry="6" fill="#ef4444" />
          <circle cx="30" cy="39" r="2.6" fill="#ef4444" />
          <circle cx="40" cy="37" r="2.6" fill="#ef4444" />
          <circle cx="50" cy="39" r="2.6" fill="#ef4444" />
        </svg>
      );

    case 'attack':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M16 58L38 14L34 36H52L28 68L33 46H16Z" fill="#fb923c" stroke="#ffedd5" strokeWidth="2" strokeLinejoin="round" />
          <path d="M46 58L66 20L61 38H74L54 66L58 48H46Z" fill="#f97316" stroke="#fed7aa" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="22" r="9" fill="#431407" stroke="#fb923c" strokeWidth="2" />
          <path d="M18 16L17 9L23 14M30 16L31 9L25 14" stroke="#fb923c" strokeWidth="2" strokeLinejoin="round" />
          <path d="M20 21L23 23M28 21L25 23" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'skip':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M12 24H42L32 14M12 24L42 24L32 34" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 42H62L50 30M62 42L50 54" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 60H44L34 50M44 60L34 70" stroke="#bae6fd" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="60" cy="20" r="7" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="2" />
          <path d="M55 15L55 9L59 13M65 15L65 9L61 13" stroke="#7dd3fc" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );

    case 'favor':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="36" r="18" fill="#3b1d5e" stroke="#d8b4fe" strokeWidth="2.5" />
          <path d="M24 25L20 11L34 20" fill="#3b1d5e" stroke="#d8b4fe" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M56 25L60 11L46 20" fill="#3b1d5e" stroke="#d8b4fe" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Big pleading eyes */}
          <circle cx="33" cy="35" r="4.8" fill="#faf5ff" />
          <circle cx="34" cy="34" r="2.2" fill="#1e1b4b" />
          <circle cx="32" cy="33" r="1.1" fill="#ffffff" />
          <circle cx="47" cy="35" r="4.8" fill="#faf5ff" />
          <circle cx="46" cy="34" r="2.2" fill="#1e1b4b" />
          <circle cx="45" cy="33" r="1.1" fill="#ffffff" />
          <path d="M36 44C38 46 42 46 44 44" stroke="#f3e8ff" strokeWidth="2" strokeLinecap="round" />
          {/* Heart gift */}
          <path
            d="M40 70C40 70 25 60 25 53C25 49 28 46 32 46C36 46 38.5 48.5 40 51C41.5 48.5 44 46 48 46C52 46 55 49 55 53C55 60 40 70 40 70Z"
            fill="#e879f9"
            stroke="#fae8ff"
            strokeWidth="2"
          />
        </svg>
      );

    case 'shuffle':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="22" width="24" height="34" rx="4" transform="rotate(-12 26 39)" fill="#422006" stroke="#facc15" strokeWidth="2.2" />
          <rect x="40" y="22" width="24" height="34" rx="4" transform="rotate(14 52 39)" fill="#422006" stroke="#fde047" strokeWidth="2.2" />
          <path d="M18 16C28 8 52 8 62 18" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 12L63 19L54 21" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M62 62C52 70 28 70 18 60" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 66L17 59L26 57" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'see_future':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <ellipse cx="40" cy="40" rx="28" ry="18" fill="#500724" stroke="#f472b6" strokeWidth="2.6" />
          <circle cx="40" cy="40" r="11" fill="#ec4899" stroke="#fbcfe8" strokeWidth="2" />
          <circle cx="40" cy="40" r="5" fill="#fdf2f8" />
          {/* 3 mini cards inside */}
          <rect x="18" y="10" width="12" height="16" rx="2" fill="#831843" stroke="#f9a8d4" strokeWidth="1.5" />
          <rect x="34" y="6" width="12" height="16" rx="2" fill="#831843" stroke="#f9a8d4" strokeWidth="1.5" />
          <rect x="50" y="10" width="12" height="16" rx="2" fill="#831843" stroke="#f9a8d4" strokeWidth="1.5" />
          <path d="M24 66L40 58L56 66" stroke="#f9a8d4" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'cat_potato':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path
            d="M22 34C20 20 34 14 45 17C58 20 62 34 59 50C56 64 38 68 27 62C17 56 23 43 22 34Z"
            fill="#b47b3a"
            stroke="#f5d0a0"
            strokeWidth="2.5"
          />
          <path d="M26 22L23 11L34 17" fill="#b47b3a" stroke="#f5d0a0" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M51 20L57 11L56 24" fill="#b47b3a" stroke="#f5d0a0" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="34" cy="36" r="2.6" fill="#1c1208" />
          <circle cx="47" cy="37" r="2.6" fill="#1c1208" />
          <path d="M38 43L40.5 45L43 43" stroke="#1c1208" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 37H25M16 42H25M53 38H63M53 43H63" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'cat_taco':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          {/* Cat head peeking out */}
          <circle cx="40" cy="34" r="14" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2.2" />
          <path d="M28 26L25 14L35 22" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M52 26L55 14L45 22" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="35" cy="33" r="2.3" fill="#451a03" />
          <circle cx="45" cy="33" r="2.3" fill="#451a03" />
          <path d="M38 38H42" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
          {/* Lettuce */}
          <path d="M18 45C24 38 30 46 36 40C42 46 48 39 54 44C58 40 62 43 64 47" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" />
          {/* Crunchy taco shell */}
          <path
            d="M12 46C12 63 24 68 40 68C56 68 68 63 68 46H12Z"
            fill="#f59e0b"
            stroke="#fde68a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="56" r="1.8" fill="#b45309" />
          <circle cx="42" cy="59" r="1.8" fill="#b45309" />
          <circle cx="53" cy="55" r="1.8" fill="#b45309" />
        </svg>
      );

    case 'cat_melon':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="43" r="22" fill="#3f6212" stroke="#bef264" strokeWidth="2.8" />
          <path d="M23 27L21 13L33 22" fill="#3f6212" stroke="#bef264" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M57 27L59 13L47 22" fill="#3f6212" stroke="#bef264" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M22 44C22 55 30 61 40 61C50 61 58 55 58 44H22Z" fill="#ef4444" />
          <circle cx="33" cy="36" r="2.6" fill="#ecfccb" />
          <circle cx="47" cy="36" r="2.6" fill="#ecfccb" />
          <circle cx="33" cy="52" r="1.6" fill="#1a2e05" />
          <circle cx="40" cy="55" r="1.6" fill="#1a2e05" />
          <circle cx="47" cy="52" r="1.6" fill="#1a2e05" />
        </svg>
      );

    case 'cat_rainbow':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <path d="M36 44L68 24" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 46L70 32" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 48L70 40" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 50L70 48" stroke="#4ade80" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 52L68 57" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="28" cy="40" r="15" fill="#f8fafc" stroke="#67e8f9" strokeWidth="2.5" />
          <path d="M17 29L15 16L25 25" fill="#f8fafc" stroke="#67e8f9" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M39 29L41 16L31 25" fill="#f8fafc" stroke="#67e8f9" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="23" cy="37" r="2.3" fill="#0f172a" />
          <circle cx="33" cy="37" r="2.3" fill="#0f172a" />
          <ellipse cx="32" cy="46" rx="4" ry="3" fill="#f472b6" />
        </svg>
      );

    case 'cat_beard':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          <circle cx="40" cy="34" r="16" fill="#334155" stroke="#cbd5e1" strokeWidth="2.4" />
          <path d="M26 24L23 11L35 20" fill="#334155" stroke="#cbd5e1" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M54 24L57 11L45 20" fill="#334155" stroke="#cbd5e1" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="34" cy="31" r="2.5" fill="#f8fafc" />
          <circle cx="46" cy="31" r="2.5" fill="#f8fafc" />
          {/* Majestic beard */}
          <path
            d="M23 39C23 56 31 69 40 71C49 69 57 56 57 39C52 43 46 43 40 40C34 43 28 43 23 39Z"
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M28 40C33 43 37 42 40 39C43 42 47 43 52 40" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};

interface EkCardViewProps {
  type: EkCardType;
  selected?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  badge?: string;
  showDescription?: boolean;
  onClick?: () => void;
}

export const EkCardView: React.FC<EkCardViewProps> = ({
  type,
  selected = false,
  disabled = false,
  size = 'md',
  badge,
  showDescription = true,
  onClick,
}) => {
  const meta = EK_CARD_META[type];
  const dims =
    size === 'sm'
      ? 'w-[122px] min-h-[168px] p-2'
      : size === 'lg'
      ? 'w-[178px] min-h-[246px] p-3'
      : 'w-[146px] min-h-[206px] p-2.5';

  const artDims = size === 'sm' ? 'h-12 w-12' : size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      style={{
        backgroundColor: meta.bgHex,
        borderColor: selected ? '#fde047' : meta.borderHex,
      }}
      className={`group relative flex flex-col justify-between rounded-xl border-2 text-left shadow-lg transition-all ${dims} ${
        selected ? '-translate-y-2 ring-2 ring-[#fde047] shadow-2xl' : ''
      } ${
        onClick && !disabled
          ? 'cursor-pointer hover:-translate-y-1 hover:shadow-xl'
          : 'cursor-default'
      } ${disabled && onClick ? 'opacity-65' : ''}`}
    >
      {/* Top header */}
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <p
            style={{ color: meta.accentHex }}
            className="text-[10px] font-bold uppercase tracking-wider leading-tight"
          >
            {meta.category === 'cat' ? 'Kocia' : meta.category === 'defense' ? 'Ratunek' : meta.category === 'danger' ? 'Bomba' : 'Akcja'}
          </p>
          <h4 className="mt-0.5 text-xs font-extrabold leading-tight text-[#fcf7ec]">
            {meta.label}
          </h4>
        </div>
        {badge && (
          <span className="shrink-0 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-[#fde68a]">
            {badge}
          </span>
        )}
      </div>

      {/* Illustration */}
      <div className="my-1.5 flex items-center justify-center rounded-lg bg-black/25 py-1.5">
        <EkCardArt type={type} className={artDims} />
      </div>

      {/* Card rule description right on card */}
      {showDescription && (
        <p className="line-clamp-3 text-[10.5px] leading-snug text-[#f1e7db]/90">
          {meta.description}
        </p>
      )}
    </button>
  );
};
