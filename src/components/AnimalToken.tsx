import React from 'react';
import { CreatureIconKey } from '../../shared/gameTypes';

interface AnimalTokenProps {
  kind: CreatureIconKey;
  size?: number;
  className?: string;
  count?: number;
  variant?: 'medallion' | 'bare';
}

const RIM_COLOR: Record<CreatureIconKey, { bg: string; rim: string; ring: string }> = {
  rabbit: { bg: '#f6ebd9', rim: '#8f6537', ring: '#d8be98' },
  sheep: { bg: '#f4f6f0', rim: '#5e6b5b', ring: '#cdd4c7' },
  pig: { bg: '#fae5e6', rim: '#9e4c56', ring: '#e4b7bc' },
  cow: { bg: '#f2e8dc', rim: '#5b3c25', ring: '#cbb197' },
  horse: { bg: '#f5e3cc', rim: '#7b4118', ring: '#d4a36e' },
  smallDog: { bg: '#e6f0f7', rim: '#2e5d7e', ring: '#a8c6dc' },
  bigDog: { bg: '#f9eed5', rim: '#8a5916', ring: '#dfbc7a' },
  fox: { bg: '#fae4d5', rim: '#a53b1b', ring: '#e2a27d' },
  wolf: { bg: '#e6e8ec', rim: '#2d333d', ring: '#a6aeb8' },
  badger: { bg: '#eceae4', rim: '#3a3a35', ring: '#b8b2a6' },
};

export const AnimalArtwork: React.FC<{ kind: CreatureIconKey }> = ({ kind }) => {
  switch (kind) {
    case 'rabbit':
      return (
        <g>
          {/* Ears */}
          <ellipse cx="40" cy="24" rx="5.5" ry="15" transform="rotate(-12 40 24)" fill="#c9a072" stroke="#4a3118" strokeWidth="2.4" />
          <ellipse cx="40" cy="25" rx="2.6" ry="9.5" transform="rotate(-12 40 25)" fill="#e7b6a8" />
          <ellipse cx="58" cy="23" rx="5.5" ry="15.5" transform="rotate(14 58 23)" fill="#b98e5e" stroke="#4a3118" strokeWidth="2.4" />
          <ellipse cx="58" cy="24" rx="2.6" ry="9.5" transform="rotate(14 58 24)" fill="#e7b6a8" />
          {/* Body / tail */}
          <circle cx="33" cy="68" r="8" fill="#faf3e6" stroke="#4a3118" strokeWidth="2.2" />
          <ellipse cx="50" cy="66" rx="18" ry="16" fill="#c9a072" stroke="#4a3118" strokeWidth="2.5" />
          {/* Belly highlight */}
          <ellipse cx="52" cy="70" rx="10" ry="9" fill="#e6cfa9" />
          {/* Head */}
          <circle cx="50" cy="46" r="15" fill="#d3ab7e" stroke="#4a3118" strokeWidth="2.5" />
          {/* Cheeks */}
          <circle cx="42" cy="50" r="3.4" fill="#e9a99d" opacity="0.6" />
          <circle cx="58" cy="50" r="3.4" fill="#e9a99d" opacity="0.6" />
          {/* Eyes */}
          <circle cx="44" cy="44" r="2.4" fill="#23160b" />
          <circle cx="44.8" cy="43.2" r="0.8" fill="#ffffff" />
          <circle cx="56" cy="44" r="2.4" fill="#23160b" />
          <circle cx="56.8" cy="43.2" r="0.8" fill="#ffffff" />
          {/* Nose & whiskers */}
          <path d="M47 49 L53 49 L50 53 Z" fill="#c86b6b" stroke="#4a3118" strokeWidth="1.2" />
          <path d="M50 53 Q47 56 44 54.5 M50 53 Q53 56 56 54.5" fill="none" stroke="#4a3118" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M38 49 L30 47 M38 52 L30 53 M62 49 L70 47 M62 52 L70 53" stroke="#4a3118" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
          {/* Paws */}
          <ellipse cx="42" cy="80" rx="6" ry="3.5" fill="#f3e1c3" stroke="#4a3118" strokeWidth="2" />
          <ellipse cx="58" cy="80" rx="6" ry="3.5" fill="#f3e1c3" stroke="#4a3118" strokeWidth="2" />
        </g>
      );

    case 'sheep':
      return (
        <g>
          {/* Legs */}
          <rect x="35" y="69" width="7" height="14" rx="3" fill="#46403a" stroke="#231f1b" strokeWidth="2" />
          <rect x="57" y="69" width="7" height="14" rx="3" fill="#46403a" stroke="#231f1b" strokeWidth="2" />
          {/* Fluffy wool clouds */}
          <circle cx="32" cy="54" r="13" fill="#f5f1e6" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="68" cy="54" r="13" fill="#ebe5d6" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="38" cy="39" r="13" fill="#fbf8f0" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="62" cy="39" r="13" fill="#f4eee1" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="50" cy="34" r="13.5" fill="#fffdf8" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="42" cy="64" r="12" fill="#e9e2d2" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="59" cy="64" r="12" fill="#e4dccb" stroke="#5b5449" strokeWidth="2.3" />
          <circle cx="50" cy="51" r="19" fill="#faf6ec" />
          {/* Ears */}
          <ellipse cx="32" cy="48" rx="7.5" ry="4" transform="rotate(-18 32 48)" fill="#4d453d" stroke="#231f1b" strokeWidth="2" />
          <ellipse cx="68" cy="48" rx="7.5" ry="4" transform="rotate(18 68 48)" fill="#4d453d" stroke="#231f1b" strokeWidth="2" />
          {/* Face */}
          <ellipse cx="50" cy="51" rx="13" ry="15" fill="#4f4841" stroke="#231f1b" strokeWidth="2.4" />
          {/* Wool tuft on forehead */}
          <circle cx="45" cy="37" r="6" fill="#fffdf7" stroke="#5b5449" strokeWidth="1.8" />
          <circle cx="54" cy="36.5" r="6.5" fill="#fffdf7" stroke="#5b5449" strokeWidth="1.8" />
          {/* Eyes */}
          <circle cx="44.5" cy="49" r="2.6" fill="#f5f0e2" />
          <circle cx="44.8" cy="49" r="1.4" fill="#181310" />
          <circle cx="55.5" cy="49" r="2.6" fill="#f5f0e2" />
          <circle cx="55.8" cy="49" r="1.4" fill="#181310" />
          {/* Nose */}
          <path d="M46.5 56 Q50 58 53.5 56" fill="none" stroke="#c8b5a0" strokeWidth="2" strokeLinecap="round" />
          <path d="M50 57 L50 61 M47 61.5 Q50 63 53 61.5" fill="none" stroke="#c8b5a0" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case 'pig':
      return (
        <g>
          {/* Ears */}
          <path d="M27 38 L22 20 L40 28 Z" fill="#e89499" stroke="#5e252e" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M73 38 L78 20 L60 28 Z" fill="#df8288" stroke="#5e252e" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Hooves */}
          <rect x="33" y="72" width="8" height="10" rx="2.5" fill="#d97b82" stroke="#5e252e" strokeWidth="2" />
          <rect x="59" y="72" width="8" height="10" rx="2.5" fill="#d97b82" stroke="#5e252e" strokeWidth="2" />
          {/* Round body/head */}
          <ellipse cx="50" cy="54" rx="26" ry="23" fill="#f1a6aa" stroke="#5e252e" strokeWidth="2.6" />
          <ellipse cx="50" cy="48" rx="18" ry="13" fill="#f7bdc0" opacity="0.55" />
          {/* Eyes */}
          <circle cx="38" cy="45" r="2.8" fill="#2c1317" />
          <circle cx="38.9" cy="44" r="0.9" fill="#ffffff" />
          <circle cx="62" cy="45" r="2.8" fill="#2c1317" />
          <circle cx="62.9" cy="44" r="0.9" fill="#ffffff" />
          {/* Cheeks */}
          <circle cx="30" cy="54" r="4" fill="#d97078" opacity="0.45" />
          <circle cx="70" cy="54" r="4" fill="#d97078" opacity="0.45" />
          {/* Snout */}
          <ellipse cx="50" cy="57" rx="12" ry="8.5" fill="#e5868d" stroke="#5e252e" strokeWidth="2.3" />
          <ellipse cx="45.5" cy="57" rx="2.2" ry="3.2" fill="#5e252e" />
          <ellipse cx="54.5" cy="57" rx="2.2" ry="3.2" fill="#5e252e" />
          {/* Smile */}
          <path d="M44 68 Q50 72 56 68" fill="none" stroke="#5e252e" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'cow':
      return (
        <g>
          {/* Horns */}
          <path d="M33 30 Q23 22 25 14 Q34 20 39 27 Z" fill="#efe2c4" stroke="#452f1c" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M67 30 Q77 22 75 14 Q66 20 61 27 Z" fill="#efe2c4" stroke="#452f1c" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Ears */}
          <ellipse cx="26" cy="39" rx="9" ry="5" transform="rotate(-14 26 39)" fill="#6e482b" stroke="#362213" strokeWidth="2.2" />
          <ellipse cx="74" cy="39" rx="9" ry="5" transform="rotate(14 74 39)" fill="#6e482b" stroke="#362213" strokeWidth="2.2" />
          {/* Head */}
          <path d="M31 32 Q50 24 69 32 L66 64 Q50 72 34 64 Z" fill="#f7f2e7" stroke="#362213" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Brown patches */}
          <path d="M32 33 Q43 32 45 45 Q38 51 33 44 Z" fill="#6b4428" />
          <path d="M68 33 Q58 34 56 46 Q62 50 67 45 Z" fill="#5d391f" />
          {/* Collar + brass bell */}
          <path d="M32 70 Q50 76 68 70" fill="none" stroke="#9b3428" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 72 L54 72 L56 82 L44 82 Z" fill="#d99f33" stroke="#5b3d0b" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Eyes */}
          <circle cx="40" cy="45" r="2.7" fill="#1e130b" />
          <circle cx="40.8" cy="44.1" r="0.9" fill="#ffffff" />
          <circle cx="60" cy="45" r="2.7" fill="#1e130b" />
          <circle cx="60.8" cy="44.1" r="0.9" fill="#ffffff" />
          {/* Big muzzle */}
          <ellipse cx="50" cy="60" rx="18" ry="11.5" fill="#e8b3ab" stroke="#452f1c" strokeWidth="2.4" />
          <ellipse cx="43" cy="59" rx="2.7" ry="3.6" fill="#452f1c" />
          <ellipse cx="57" cy="59" rx="2.7" ry="3.6" fill="#452f1c" />
          <path d="M46 66 Q50 68.5 54 66" fill="none" stroke="#452f1c" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'horse':
      return (
        <g>
          {/* Flowing mane */}
          <path d="M52 17 Q72 22 76 48 Q73 66 64 78 L48 76 L45 30 Z" fill="#432512" stroke="#241206" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Ears */}
          <path d="M37 25 L35 12 L46 21 Z" fill="#9e5e2e" stroke="#361c0a" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M50 22 L53 10 L59 23 Z" fill="#8b4e22" stroke="#361c0a" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Neck */}
          <path d="M34 48 L30 82 L68 82 L62 40 Z" fill="#9e5e2e" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Face profile */}
          <path d="M44 21 Q62 24 62 45 L46 63 Q34 69 27 61 Q23 54 31 44 Z" fill="#b36d37" stroke="#361c0a" strokeWidth="2.5" strokeLinejoin="round" />
          {/* White blaze */}
          <path d="M43 26 L47 28 L34 55 L30 52 Z" fill="#f7efe0" opacity="0.88" />
          {/* Dark muzzle */}
          <ellipse cx="30" cy="59" rx="7" ry="6" fill="#4c2c16" stroke="#241206" strokeWidth="1.8" />
          <circle cx="28.5" cy="58" r="1.4" fill="#180d06" />
          {/* Eye */}
          <circle cx="48" cy="36" r="2.9" fill="#1f1108" />
          <circle cx="48.8" cy="35" r="1" fill="#ffffff" />
          {/* Forelock */}
          <path d="M40 20 Q47 13 56 22 Q48 25 41 25 Z" fill="#432512" stroke="#241206" strokeWidth="1.8" />
          {/* Bridle strap */}
          <path d="M34 62 L58 43" stroke="#d4922a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="54" cy="46" r="2.6" fill="#f2cf78" stroke="#66430c" strokeWidth="1.2" />
        </g>
      );

    case 'smallDog':
      return (
        <g>
          {/* Floppy ears */}
          <ellipse cx="26" cy="48" rx="8" ry="15" transform="rotate(14 26 48)" fill="#5a8fb4" stroke="#1f3b4f" strokeWidth="2.3" />
          <ellipse cx="74" cy="48" rx="8" ry="15" transform="rotate(-14 74 48)" fill="#4d81a6" stroke="#1f3b4f" strokeWidth="2.3" />
          {/* Collar */}
          <path d="M30 70 Q50 77 70 70" fill="none" stroke="#c8432f" strokeWidth="6" strokeLinecap="round" />
          <circle cx="50" cy="76" r="4.5" fill="#eab33c" stroke="#5d3f07" strokeWidth="1.8" />
          {/* Head */}
          <circle cx="50" cy="47" r="20" fill="#d9eefb" stroke="#1f3b4f" strokeWidth="2.5" />
          {/* Blue patch */}
          <path d="M32 38 Q46 28 53 43 Q45 50 32 45 Z" fill="#6b9ec2" opacity="0.72" />
          {/* Eyes */}
          <circle cx="42" cy="45" r="2.8" fill="#17242e" />
          <circle cx="43" cy="44" r="1" fill="#ffffff" />
          <circle cx="58" cy="45" r="2.8" fill="#17242e" />
          <circle cx="59" cy="44" r="1" fill="#ffffff" />
          {/* Nose & tongue */}
          <path d="M44 53 Q50 50 56 53 Q54 60 50 60 Q46 60 44 53 Z" fill="#23303a" />
          <path d="M50 60 L50 64 M43 62 Q47 67 50 64 Q53 67 57 62" fill="none" stroke="#1f3b4f" strokeWidth="2" strokeLinecap="round" />
          <path d="M47 64 Q50 70 53 64 Z" fill="#e57d84" stroke="#7d2c32" strokeWidth="1.2" />
        </g>
      );

    case 'bigDog':
      return (
        <g>
          {/* Strong upright ears */}
          <path d="M27 36 L22 14 L42 26 Z" fill="#9c6b26" stroke="#3c260a" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M73 36 L78 14 L58 26 Z" fill="#8b5d1f" stroke="#3c260a" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Shoulders / shield collar */}
          <path d="M24 79 Q50 65 76 79 L74 84 L26 84 Z" fill="#b47b2e" stroke="#3c260a" strokeWidth="2.3" />
          <path d="M28 70 Q50 78 72 70" fill="none" stroke="#2c4e38" strokeWidth="7" strokeLinecap="round" />
          <circle cx="50" cy="76" r="5" fill="#f0c253" stroke="#5d3f07" strokeWidth="1.8" />
          {/* Broad noble head */}
          <path d="M29 36 Q50 23 71 36 L68 62 Q50 75 32 62 Z" fill="#dda855" stroke="#3c260a" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Cream chest/muzzle mask */}
          <path d="M35 55 Q50 48 65 55 Q62 71 50 71 Q38 71 35 55 Z" fill="#f8e8c6" />
          {/* Dark eyebrows */}
          <path d="M37 39 L46 41 M63 39 L54 41" stroke="#3c260a" strokeWidth="2.6" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="42" cy="45" r="2.8" fill="#1e1307" />
          <circle cx="42.9" cy="44" r="0.9" fill="#ffffff" />
          <circle cx="58" cy="45" r="2.8" fill="#1e1307" />
          <circle cx="58.9" cy="44" r="0.9" fill="#ffffff" />
          {/* Strong snout */}
          <path d="M43 54 Q50 51 57 54 Q55 62 50 62 Q45 62 43 54 Z" fill="#2b1b0e" />
          <path d="M50 62 L50 66 M44 65 Q50 69 56 65" fill="none" stroke="#3c260a" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'fox':
      return (
        <g>
          {/* Big pointed ears */}
          <path d="M24 38 L22 14 L44 28 Z" fill="#d95a29" stroke="#531b09" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M27 33 L26 20 L38 28 Z" fill="#2d1d17" />
          <path d="M76 38 L78 14 L56 28 Z" fill="#c74e20" stroke="#531b09" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M73 33 L74 20 L62 28 Z" fill="#2d1d17" />
          {/* Diamond fox face */}
          <path d="M50 24 L79 49 L50 79 L21 49 Z" fill="#e0652f" stroke="#531b09" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Cream cheeks */}
          <path d="M22 49 Q38 48 50 66 L50 78 Z" fill="#faf0dc" />
          <path d="M78 49 Q62 48 50 66 L50 78 Z" fill="#f3e6cb" />
          {/* Sly eyes */}
          <path d="M35 45 L45 48" stroke="#241109" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M65 45 L55 48" stroke="#241109" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="40" cy="49" r="2.3" fill="#241109" />
          <circle cx="60" cy="49" r="2.3" fill="#241109" />
          {/* Black nose tip */}
          <path d="M44 72 L56 72 L50 80 Z" fill="#261712" stroke="#180d09" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      );

    case 'wolf':
      return (
        <g>
          {/* Fierce ears */}
          <path d="M25 36 L24 12 L44 26 Z" fill="#515862" stroke="#191c20" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M75 36 L76 12 L56 26 Z" fill="#464c55" stroke="#191c20" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Ruffled cheek fur */}
          <path d="M50 22 L73 34 L82 49 L71 58 L74 68 L50 82 L26 68 L29 58 L18 49 L27 34 Z" fill="#5d646f" stroke="#191c20" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Pale muzzle & brow */}
          <path d="M32 54 Q50 48 68 54 L58 76 L50 81 L42 76 Z" fill="#cfd4da" />
          {/* Intense amber eyes */}
          <path d="M34 42 L46 47" stroke="#17191d" strokeWidth="3" strokeLinecap="round" />
          <path d="M66 42 L54 47" stroke="#17191d" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="40.5" cy="47" rx="3" ry="2.2" fill="#e8a735" />
          <circle cx="40.5" cy="47" r="1.1" fill="#121212" />
          <ellipse cx="59.5" cy="47" rx="3" ry="2.2" fill="#e8a735" />
          <circle cx="59.5" cy="47" r="1.1" fill="#121212" />
          {/* Nose & fangs */}
          <path d="M43 60 Q50 56 57 60 L50 68 Z" fill="#1d2025" />
          <path d="M40 70 L50 74 L60 70" fill="none" stroke="#1d2025" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M43 71.5 L45 77 L47 72.5 Z M57 71.5 L55 77 L53 72.5 Z" fill="#ffffff" />
        </g>
      );

    case 'badger':
      return (
        <g>
          {/* Small rounded ears */}
          <circle cx="29" cy="28" r="8" fill="#3a3a37" stroke="#171715" strokeWidth="2.3" />
          <circle cx="29" cy="28" r="4" fill="#ebe6db" />
          <circle cx="71" cy="28" r="8" fill="#3a3a37" stroke="#171715" strokeWidth="2.3" />
          <circle cx="71" cy="28" r="4" fill="#ebe6db" />
          {/* Broad white head base */}
          <path d="M24 44 Q24 24 50 24 Q76 24 76 44 Q76 72 50 78 Q24 72 24 44 Z" fill="#f3eee2" stroke="#1f1f1c" strokeWidth="2.6" />
          {/* Iconic black vertical badger stripes */}
          <path d="M32 27 Q39 24 44 26 L44 64 Q36 62 30 51 Z" fill="#2e2e2b" />
          <path d="M68 27 Q61 24 56 26 L56 64 Q64 62 70 51 Z" fill="#2e2e2b" />
          {/* Bright eyes inside stripes */}
          <circle cx="38.5" cy="45" r="2.6" fill="#f7f2e5" />
          <circle cx="38.8" cy="45" r="1.4" fill="#141412" />
          <circle cx="61.5" cy="45" r="2.6" fill="#f7f2e5" />
          <circle cx="61.8" cy="45" r="1.4" fill="#141412" />
          {/* Snout */}
          <ellipse cx="50" cy="65" rx="7.5" ry="5.5" fill="#242422" />
          <path d="M44 72 Q50 75 56 72" fill="none" stroke="#242422" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      );
  }
};

export const AnimalToken: React.FC<AnimalTokenProps> = ({
  kind,
  size = 44,
  className = '',
  count,
  variant = 'medallion',
}) => {
  const palette = RIM_COLOR[kind];

  if (variant === 'bare') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <AnimalArtwork kind={kind} />
      </svg>
    );
  }

  return (
    <div
      className={`relative inline-flex shrink-0 select-none items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className="drop-shadow-[0_3px_4px_rgba(0,0,0,0.28)]"
        aria-hidden="true"
      >
        {/* Wooden bevel base */}
        <circle cx="50" cy="52" r="46" fill={palette.rim} />
        <circle cx="50" cy="49" r="46" fill={palette.ring} stroke={palette.rim} strokeWidth="2.5" />
        {/* Enamel cream surface */}
        <circle cx="50" cy="49" r="39.5" fill={palette.bg} stroke="rgba(0,0,0,0.12)" strokeWidth="1.5" />
        {/* Subtle top gloss */}
        <ellipse cx="50" cy="24" rx="22" ry="9" fill="#ffffff" opacity="0.45" />
        {/* Creature illustration */}
        <g transform="translate(10, 10) scale(0.8)">
          <AnimalArtwork kind={kind} />
        </g>
      </svg>

      {typeof count === 'number' && (
        <span
          className="absolute -bottom-1 -right-1 flex min-w-[20px] items-center justify-center rounded-md border border-[#3a2617] bg-[#241710] px-1 text-[11px] font-bold leading-4 text-[#f8f0df] tabular-nums shadow-sm"
        >
          {count}
        </span>
      )}
    </div>
  );
};
