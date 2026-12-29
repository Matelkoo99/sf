import React from 'react';
import { Crown } from 'lucide-react';
import {
  SHERIFF_GOODS,
  SHERIFF_LEGAL_GOODS,
  SheriffGoodId,
  SheriffLegalGoodId,
  SheriffPlayerState,
} from '../../../shared/sheriffTypes';

/** Hand-crafted botanical / medieval artwork SVG for all 8 Sheriff of Nottingham goods */
export const SheriffGoodArtwork: React.FC<{ goodId: SheriffGoodId; className?: string }> = ({
  goodId,
  className = 'w-full h-full',
}) => {
  switch (goodId) {
    case 'apples':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#eef6e6" />
          <ellipse cx="40" cy="54" rx="26" ry="5" fill="#709457" opacity="0.28" />
          {/* Two glossy apples */}
          <path d="M28 24C21 20 14 27 16 39C18 49 26 54 31 51C36 54 44 49 44 39C44 27 36 20 28 24Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
          <ellipse cx="24" cy="33" rx="3" ry="5" fill="#fca5a5" opacity="0.6" transform="rotate(-15 24 33)" />
          <path d="M29 22C29 17 32 14 35 13" stroke="#713f12" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 18C36 12 43 13 42 19C38 22 33 21 31 18Z" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
          {/* Front green apple */}
          <path d="M51 28C45 25 38 30 39 41C40 50 47 54 51 52C55 54 63 50 64 41C65 30 57 25 51 28Z" fill="#65a30d" stroke="#365314" strokeWidth="1.4" />
          <ellipse cx="47" cy="36" rx="2.5" ry="4.5" fill="#d9f99d" opacity="0.65" transform="rotate(-14 47 36)" />
          <path d="M52 26C52 21 55 18 57 17" stroke="#713f12" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'cheese':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#fcf6df" />
          <ellipse cx="40" cy="54" rx="27" ry="5" fill="#b48a1b" opacity="0.22" />
          {/* Cheese wedge */}
          <path d="M12 48L54 20L68 33V48H12Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 48L54 20L68 33H24L12 48Z" fill="#fef08a" stroke="#a16207" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M12 48H68V52H12V48Z" fill="#eab308" stroke="#a16207" strokeWidth="1.2" />
          {/* Cheese holes */}
          <circle cx="38" cy="43" r="4.5" fill="#ca8a04" opacity="0.6" />
          <circle cx="53" cy="41" r="3.2" fill="#ca8a04" opacity="0.55" />
          <circle cx="48" cy="29" r="2.6" fill="#eab308" opacity="0.55" />
          <circle cx="29" cy="46" r="2.1" fill="#ca8a04" opacity="0.55" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#faeee1" />
          <ellipse cx="40" cy="53" rx="27" ry="5" fill="#9a531a" opacity="0.22" />
          {/* Warm rustic loaf */}
          <path d="M12 46C12 24 24 18 40 18C56 18 68 24 68 46C68 50 64 52 60 52H20C16 52 12 50 12 46Z" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
          <path d="M18 36C22 25 30 22 40 22C50 22 58 25 62 36" stroke="#fde68a" strokeWidth="2.5" opacity="0.45" />
          {/* Score marks */}
          <path d="M26 24L32 37M39 22L44 37M52 24L56 36" stroke="#fef3c7" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          {/* Wheat ears */}
          <path d="M10 18L22 14M68 16L58 14" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'chicken':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#eaf2fc" />
          <ellipse cx="40" cy="55" rx="22" ry="4.5" fill="#3b82f6" opacity="0.2" />
          {/* Comb */}
          <path d="M28 19C26 11 33 10 35 15C38 10 43 12 42 19Z" fill="#dc2626" />
          {/* Body */}
          <path d="M24 38C22 25 28 18 38 18C44 18 46 25 50 30C55 30 62 24 65 20C67 28 63 38 58 42C55 49 48 52 38 52C28 52 24 45 24 38Z" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          {/* Wing */}
          <path d="M32 35C36 31 46 33 49 40C43 45 34 43 32 35Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          {/* Beak & wattle */}
          <polygon points="24,25 14,28 24,31" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
          <circle cx="29" cy="24" r="2" fill="#0f172a" />
          <path d="M35 52V58M44 52V58" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'pepper':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#3d1417" />
          <circle cx="40" cy="34" r="26" fill="#ef4444" opacity="0.28" />
          {/* Spice mortar bowl */}
          <path d="M18 30H62L55 54H25L18 30Z" fill="#7c2d12" stroke="#fca5a5" strokeWidth="1.5" />
          {/* Peppercorn mound */}
          <path d="M20 30C24 18 56 18 60 30Z" fill="#991b1b" />
          <circle cx="30" cy="25" r="3" fill="#ef4444" />
          <circle cx="40" cy="22" r="3.4" fill="#dc2626" />
          <circle cx="49" cy="26" r="3" fill="#1c1917" />
          <circle cx="36" cy="28" r="2.8" fill="#1c1917" />
          <circle cx="44" cy="28" r="2.8" fill="#f97316" />
          {/* Pestle */}
          <path d="M46 25L62 9" stroke="#d6d3d1" strokeWidth="5.5" strokeLinecap="round" />
        </svg>
      );
    case 'mead':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#382209" />
          <circle cx="40" cy="34" r="26" fill="#f59e0b" opacity="0.25" />
          {/* Clay honey jug */}
          <path d="M32 14H48L46 22C56 26 59 42 53 54H27C21 42 24 26 34 22L32 14Z" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
          <path d="M47 26C57 26 58 38 51 42" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M29 14H51" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
          {/* Golden wax drip */}
          <path d="M31 20C34 29 39 24 41 31C44 26 49 28 49 20" fill="#facc15" />
        </svg>
      );
    case 'silk':
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#2e1345" />
          <circle cx="40" cy="32" r="26" fill="#c084fc" opacity="0.28" />
          {/* Draped royal silk bolt */}
          <path d="M12 46C22 18 36 16 48 26C56 32 62 20 68 18V46C56 54 44 40 30 50C22 54 16 50 12 46Z" fill="#9333ea" stroke="#f3e8ff" strokeWidth="1.4" />
          <path d="M12 36C24 26 40 32 52 28C58 26 64 22 68 20" stroke="#fde047" strokeWidth="2.4" opacity="0.85" />
          <path d="M12 44C26 34 42 40 68 32" stroke="#e9d5ff" strokeWidth="1.2" opacity="0.7" />
        </svg>
      );
    default: // crossbow
      return (
        <svg viewBox="0 0 80 64" className={className} fill="none" aria-hidden="true">
          <rect width="80" height="64" fill="#42122a" />
          <circle cx="40" cy="32" r="26" fill="#ec4899" opacity="0.24" />
          {/* Bow prod */}
          <path d="M16 32C24 14 56 14 64 32" stroke="#cbd5e1" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <line x1="16" y1="32" x2="64" y2="32" stroke="#fef08a" strokeWidth="1.5" />
          {/* Wooden stock */}
          <path d="M40 12V55" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
          <path d="M40 8L45 18H35L40 8Z" fill="#f8fafc" stroke="#475569" strokeWidth="1" />
          {/* Trigger & grip */}
          <path d="M36 42L29 52" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M44 42L51 52" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
};

/** Authentic Sheriff of Nottingham playing card */
export const SheriffGoodCard: React.FC<{
  goodId: SheriffGoodId;
  selected?: boolean;
  onClick?: () => void;
  footer?: React.ReactNode;
  compact?: boolean;
}> = ({ goodId, selected, onClick, footer, compact }) => {
  const g = SHERIFF_GOODS[goodId];
  const isLegal = g.legal;
  return (
    <div
      onClick={onClick}
      style={{
        borderColor: selected ? '#facc15' : isLegal ? '#16a34a' : '#dc2626',
      }}
      className={`group relative flex flex-col overflow-hidden rounded-xl border-[3px] bg-[#f7eedc] text-[#1c130b] shadow-xl transition-all ${
        onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-2xl' : ''
      } ${selected ? 'ring-4 ring-[#facc15]/80 -translate-y-1' : ''}`}
    >
      {/* Top Banner */}
      <div
        style={{ backgroundColor: isLegal ? '#14532d' : '#7f1d1d' }}
        className="flex items-center justify-between px-2 py-1 text-white"
      >
        <span className="truncate font-display text-[11px] font-bold tracking-wide">
          {g.name}
        </span>
        <span className="flex h-5 items-center rounded-full bg-[#eab308] px-1.5 font-mono text-[10px] font-black text-[#1c1208] shadow">
          {g.value}g
        </span>
      </div>

      {/* Illustrated Center Frame */}
      <div className={`relative w-full overflow-hidden border-y border-black/15 ${compact ? 'h-16' : 'h-20 sm:h-24'}`}>
        <SheriffGoodArtwork goodId={goodId} className="h-full w-full object-cover" />
        {selected && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="-rotate-12 rounded-full border-2 border-[#fef08a] bg-[#854d0e]/95 px-2.5 py-0.5 text-[10px] font-black text-[#fef9c3] shadow-lg">
              W WORKU
            </span>
          </div>
        )}
      </div>

      {/* Bottom Stats Band */}
      <div className="flex flex-1 flex-col justify-between p-1.5 text-[10px]">
        <div className="flex items-center justify-between font-bold">
          <span className={isLegal ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
            {isLegal ? 'Legalny' : 'Kontrabanda'}
          </span>
          <span className="rounded bg-[#fee2e2] px-1 py-0.5 font-mono text-[9px] font-black text-[#991b1b]">
            -{g.penalty}g
          </span>
        </div>
        {footer && <div className="mt-1.5">{footer}</div>}
      </div>
    </div>
  );
};

/** Stitched burlap sack with crimson wax seal for Inspection checkpoint */
export const SheriffBagVisual: React.FC<{
  declaredGood: SheriffLegalGoodId;
  count: number;
}> = ({ declaredGood, count }) => {
  const g = SHERIFF_GOODS[declaredGood];
  return (
    <div className="relative flex h-24 w-24 shrink-0 flex-col items-center justify-center">
      <svg viewBox="0 0 96 96" className="h-full w-full drop-shadow-xl" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="shf-burlap" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#d9b382" />
            <stop offset="70%" stopColor="#a67c52" />
            <stop offset="100%" stopColor="#6b4b2c" />
          </radialGradient>
        </defs>
        {/* Top ruffled pouch opening */}
        <path d="M30 22L40 12L48 19L56 12L66 22L58 32H38L30 22Z" fill="#c29968" stroke="#573b21" strokeWidth="1.5" />
        {/* Sack body */}
        <path d="M36 32C22 38 14 58 20 76C25 87 71 87 76 76C82 58 74 38 60 32H36Z" fill="url(#shf-burlap)" stroke="#4f341c" strokeWidth="2" />
        {/* Twine tie */}
        <path d="M35 32H61" stroke="#452c16" strokeWidth="4" strokeLinecap="round" />
        <path d="M35 32C30 37 28 42 29 46M61 32C66 37 68 42 67 46" stroke="#452c16" strokeWidth="2" strokeLinecap="round" />
        {/* Stitches */}
        <path d="M24 72C36 78 60 78 72 72" stroke="#5c3d22" strokeWidth="1.2" strokeDasharray="3 3" />
      </svg>
      {/* Crimson Wax Seal overlay */}
      <div
        style={{ backgroundColor: '#991b1b', borderColor: '#fca5a5' }}
        className="absolute bottom-4 flex h-10 w-10 flex-col items-center justify-center rounded-full border-2 shadow-lg"
      >
        <span className="font-mono text-sm font-black leading-none text-[#fef08a]">{count}×</span>
        <span className="text-[7px] font-bold uppercase text-[#fde2e2]">{g.name.slice(0, 4)}</span>
      </div>
    </div>
  );
};

/** King & Queen live majority tracker bar */
export const SheriffMajorityTracker: React.FC<{ players: SheriffPlayerState[] }> = ({ players }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {SHERIFF_LEGAL_GOODS.map((gid) => {
      const g = SHERIFF_GOODS[gid];
      const ranked = [...players]
        .filter((p) => p.legalStall[gid] > 0)
        .sort((a, b) => b.legalStall[gid] - a.legalStall[gid]);
      const king = ranked[0] ?? null;
      const queen = ranked[1] ?? null;
      return (
        <div
          key={gid}
          style={{ borderColor: `${g.borderHex}66`, backgroundColor: '#21160e' }}
          className="flex items-center gap-2 rounded-xl border p-2"
        >
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-black/30">
            <SheriffGoodArtwork goodId={gid} className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0 flex-1 text-[10px]">
            <div className="flex items-center justify-between font-bold">
              <span style={{ color: g.hex }}>{g.pluralName}</span>
              <span className="text-[#fde08d]">+{g.kingBonus}g</span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[#f6ede0]">
              <Crown className="h-3 w-3 shrink-0 text-[#facc15]" />
              <span className="truncate">
                {king ? `${king.name} (${king.legalStall[gid]})` : '—'}
              </span>
            </p>
            <p className="truncate text-[#cbb8a3]">
              II: {queen ? `${queen.name} (${queen.legalStall[gid]})` : '—'}
            </p>
          </div>
        </div>
      );
    })}
  </div>
);
