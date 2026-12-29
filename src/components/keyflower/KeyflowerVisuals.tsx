import React from 'react';
import {
  KEYFLOWER_COLORS,
  KEYFLOWER_COLOR_META,
  KEYFLOWER_RESOURCES,
  KEYFLOWER_RESOURCE_META,
  KEYFLOWER_SEASON_META,
  KeyflowerBoat,
  KeyflowerColor,
  KeyflowerResource,
  KeyflowerTileDef,
} from '../../../shared/keyflowerTypes';

/** Classic wooden painted Keyflower meeple SVG */
export const KeypleMeeple: React.FC<{ color: KeyflowerColor; className?: string }> = ({
  color,
  className = 'w-5 h-5',
}) => {
  const m = KEYFLOWER_COLOR_META[color];
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path
        d="M14 3.2C16.9 3.2 19 5.3 19 7.9C19 9.5 18.2 10.9 16.9 11.7L24.5 15.8L22.5 19.8L18.2 18.2L20.5 25H15.2L14 21.4L12.8 25H7.5L9.8 18.2L5.5 19.8L3.5 15.8L11.1 11.7C9.8 10.9 9 9.5 9 7.9C9 5.3 11.1 3.2 14 3.2Z"
        fill={m.hex}
        stroke="#0f172a"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <ellipse cx="12.6" cy="6.8" rx="1.5" ry="1" fill="#ffffff" opacity="0.45" />
    </svg>
  );
};

/** Isometric 3D wooden resource cube / gold bar */
export const ResourceCube: React.FC<{
  resource: KeyflowerResource;
  count?: number;
  size?: 'sm' | 'md';
}> = ({ resource, count, size = 'sm' }) => {
  const rm = KEYFLOWER_RESOURCE_META[resource];
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const topColor =
    resource === 'wood'
      ? '#e5a973'
      : resource === 'brick'
        ? '#f87171'
        : resource === 'stone'
          ? '#e2e8f0'
          : resource === 'iron'
            ? '#94a3b8'
            : '#fef08a';
  const leftColor = rm.hex;
  const rightColor =
    resource === 'wood'
      ? '#7c4723'
      : resource === 'brick'
        ? '#991b1b'
        : resource === 'stone'
          ? '#64748b'
          : resource === 'iron'
            ? '#334155'
            : '#a16207';

  return (
    <span className="inline-flex items-center gap-1" title={rm.label}>
      <svg viewBox="0 0 24 24" className={`${dim} shrink-0`} fill="none" aria-hidden="true">
        <polygon points="12,3 21,8 12,13 3,8" fill={topColor} stroke="#1e1b18" strokeWidth="1" strokeLinejoin="round" />
        <polygon points="3,8 12,13 12,22 3,17" fill={leftColor} stroke="#1e1b18" strokeWidth="1" strokeLinejoin="round" />
        <polygon points="21,8 12,13 12,22 21,17" fill={rightColor} stroke="#1e1b18" strokeWidth="1" strokeLinejoin="round" />
      </svg>
      {count !== undefined && (
        <span className="font-mono text-xs font-black text-[#f7fcf8] tabular-nums">{count}</span>
      )}
    </span>
  );
};

/** Medieval illustrated harbor cog ship carrying arriving keyples */
export const KeyflowerBoatVisual: React.FC<{ boat: KeyflowerBoat }> = ({ boat }) => {
  const passengers: KeyflowerColor[] = [];
  for (const c of KEYFLOWER_COLORS) {
    for (let i = 0; i < boat.keyples[c]; i++) passengers.push(c);
  }
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#60a5fa]/35 bg-[#10243d] px-3 py-1.5 shadow">
      <svg viewBox="0 0 42 32" className="h-7 w-9 shrink-0" fill="none" aria-hidden="true">
        <path d="M21 4V20" stroke="#92400e" strokeWidth="2.2" />
        <path d="M21 5C31 7 33 13 21 19Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1" />
        <path d="M4 20H38L33 28H9L4 20Z" fill="#78350f" stroke="#d97706" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M2 29C8 27 14 31 21 29C28 27 34 31 40 29" stroke="#60a5fa" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <div>
        <p className="text-[10px] font-bold text-[#bfdbfe]">{boat.label}</p>
        <div className="flex items-center gap-0.5">
          {passengers.map((c, idx) => (
            <KeypleMeeple key={`${boat.id}-${idx}`} color={c} className="h-4 w-4" />
          ))}
        </div>
      </div>
    </div>
  );
};

/** Mini building emblem rendered inside Keyflower hex tiles */
const HexBuildingArt: React.FC<{ def: KeyflowerTileDef }> = ({ def }) => {
  if (def.category === 'home') {
    return (
      <g>
        <polygon points="36,22 64,22 70,38 30,38" fill="#b45309" stroke="#fef3c7" strokeWidth="1.2" />
        <rect x="34" y="38" width="32" height="20" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
        <rect x="46" y="45" width="8" height="13" fill="#78350f" />
      </g>
    );
  }
  if (def.category === 'scoring') {
    return (
      <g>
        <path d="M32 58V28L38 22V28H44V20L50 14L56 20V28H62V22L68 28V58Z" fill="#1e3a8a" stroke="#dbeafe" strokeWidth="1.3" />
        <circle cx="50" cy="36" r="5" fill="#facc15" />
      </g>
    );
  }
  if (def.category === 'gold') {
    return (
      <g>
        <rect x="32" y="36" width="36" height="20" rx="2" fill="#92400e" stroke="#fde047" strokeWidth="1.4" />
        <polygon points="38,32 45,22 55,22 62,32" fill="#facc15" stroke="#fef9c3" strokeWidth="1.2" />
        <circle cx="50" cy="46" r="5" fill="#facc15" />
      </g>
    );
  }
  if (def.category === 'keyple') {
    return (
      <g>
        <polygon points="30,36 50,20 70,36" fill="#047857" stroke="#a7f3d0" strokeWidth="1.3" />
        <rect x="34" y="36" width="32" height="22" fill="#fef3c7" stroke="#065f46" strokeWidth="1.2" />
        <circle cx="44" cy="44" r="3" fill="#ef4444" />
        <circle cx="56" cy="44" r="3" fill="#10b981" />
        <path d="M40 54C40 49 48 49 48 54M52 54C52 49 60 49 60 54" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }
  // Resource production barn / workshop
  return (
    <g>
      <polygon points="30,36 50,20 70,36" fill="#9a3412" stroke="#fed7aa" strokeWidth="1.2" />
      <rect x="34" y="36" width="32" height="22" fill="#f5deb3" stroke="#7c2d12" strokeWidth="1.2" />
      <rect x="44" y="42" width="12" height="16" fill="#7c2d12" />
    </g>
  );
};

/** Authentic pointy-top hexagonal Keyflower tile card with building art, VP shield, worker slots & action buttons */
export const KeyflowerHexCard: React.FC<{
  def: KeyflowerTileDef;
  upgraded?: boolean;
  lockedColor?: KeyflowerColor | null;
  totalWorkers?: number;
  bidColor?: KeyflowerColor | null;
  bidCount?: number;
  bidderName?: string | null;
  actions?: React.ReactNode;
  compact?: boolean;
}> = ({
  def,
  upgraded,
  lockedColor,
  totalWorkers = 0,
  bidColor,
  bidCount = 0,
  bidderName,
  actions,
  compact,
}) => {
  const seasonColors =
    def.season === 'home'
      ? { hex: '#86efac', bgHex: '#253827', borderHex: '#a3e635' }
      : KEYFLOWER_SEASON_META[def.season];

  const eff = upgraded ? def.upgradedEffect : def.baseEffect;
  const vp = upgraded ? def.upgradedVp : def.baseVp;
  const resourceEntries = KEYFLOWER_RESOURCES.filter((r) => (eff.resources?.[r] ?? 0) > 0);
  const upgradeEntries = KEYFLOWER_RESOURCES.filter((r) => (def.upgradeCost[r] ?? 0) > 0);

  return (
    <div
      style={{
        borderColor: upgraded ? '#facc15' : seasonColors.borderHex,
        backgroundColor: upgraded ? '#262110' : '#142119',
      }}
      className="flex flex-col overflow-hidden rounded-2xl border-2 p-2 shadow-xl transition hover:brightness-105"
    >
      {/* Top SVG Hex Tile Artwork */}
      <div className={`relative mx-auto flex items-center justify-center ${compact ? 'h-24 w-24' : 'h-28 w-28'}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-lg" fill="none" aria-hidden="true">
          <polygon
            points="50,3 93,27 93,73 50,97 7,73 7,27"
            fill={upgraded ? '#3b3012' : seasonColors.bgHex}
            stroke={upgraded ? '#facc15' : seasonColors.borderHex}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <polygon
            points="50,10 86,31 86,69 50,90 14,69 14,31"
            fill="#0b150f"
            opacity="0.32"
          />
          <HexBuildingArt def={def} />
          {/* VP Shield at bottom */}
          <polygon points="50,74 64,82 50,90 36,82" fill={upgraded ? '#facc15' : '#fef3c7'} stroke="#78350f" strokeWidth="1.4" />
          <text x="50" y="85" textAnchor="middle" fill="#1c1208" fontSize="10" fontWeight="900">
            {vp} pkt
          </text>
          {/* Level Roman Numeral */}
          <circle cx="50" cy="14" r="9" fill={upgraded ? '#eab308' : '#1f3326'} stroke="#fef9c3" strokeWidth="1.2" />
          <text
            x="50"
            y="17.5"
            textAnchor="middle"
            fill={upgraded ? '#1c1208' : '#f0fdf4'}
            fontSize="8.5"
            fontWeight="900"
          >
            {upgraded ? 'II' : 'I'}
          </text>
        </svg>

        {/* Locked activation meeple badge on hex edge */}
        {lockedColor && (
          <div
            style={{ borderColor: KEYFLOWER_COLOR_META[lockedColor].borderHex }}
            className="absolute -right-1 top-1 flex items-center gap-0.5 rounded-full border bg-[#0f172a]/95 px-1.5 py-0.5 shadow"
            title={`Zablokowany kolor: ${KEYFLOWER_COLOR_META[lockedColor].label}`}
          >
            <KeypleMeeple color={lockedColor} className="h-3.5 w-3.5" />
            <span className="font-mono text-[9px] font-black text-white">{totalWorkers}/6</span>
          </div>
        )}
      </div>

      {/* Tile Title */}
      <p className="mt-1 truncate text-center font-display text-xs font-bold text-[#f7fcf8]">
        {def.name}
      </p>

      {/* Effect icons (resources / keyples / scoring text) */}
      <div className="mt-1 flex min-h-[22px] flex-wrap items-center justify-center gap-1.5 rounded-lg bg-black/25 px-1.5 py-1">
        {resourceEntries.map((r) => (
          <ResourceCube key={r} resource={r} count={eff.resources?.[r]} size="sm" />
        ))}
        {eff.keyples && eff.keyples > 0 && (
          <span className="inline-flex items-center gap-0.5">
            {Array.from({ length: Math.min(3, eff.keyples) }).map((_, i) => (
              <KeypleMeeple key={i} color={eff.greenKeyples ? 'green' : 'yellow'} className="h-4 w-4" />
            ))}
            {eff.keyples > 3 && (
              <span className="font-mono text-[10px] font-black text-[#fef08a]">+{eff.keyples - 3}</span>
            )}
          </span>
        )}
        {resourceEntries.length === 0 && !eff.keyples && (
          <span className="text-center text-[9px] font-bold leading-tight text-[#93c5fd]">
            {upgraded ? def.upgradedEffectText : def.effectText}
          </span>
        )}
      </div>

      {/* Upgrade cost strip (when not yet upgraded) */}
      {!upgraded && upgradeEntries.length > 0 && (
        <div className="mt-1 flex items-center justify-center gap-1 text-[9px] text-[#bdd1c2]">
          <span>Ulepsz:</span>
          {upgradeEntries.map((r) => (
            <ResourceCube key={r} resource={r} count={def.upgradeCost[r]} size="sm" />
          ))}
        </div>
      )}

      {/* Auction highest bid bar (for market tiles) */}
      {bidderName !== undefined && (
        <div className="mt-1.5 flex items-center justify-between rounded-lg bg-[#1c2b22] px-2 py-1 text-[10px]">
          <span className="text-[#bdd1c2]">Oferta:</span>
          {bidderName && bidColor ? (
            <span className="inline-flex items-center gap-1 font-bold text-[#fef08a]">
              <KeypleMeeple color={bidColor} className="h-3.5 w-3.5" />
              <span className="font-mono">{bidCount}</span>
              <span className="max-w-[64px] truncate text-[#eef5ef]">{bidderName}</span>
            </span>
          ) : (
            <span className="text-[#7c9484]">Wolny</span>
          )}
        </div>
      )}

      {actions && <div className="mt-2">{actions}</div>}
    </div>
  );
};
