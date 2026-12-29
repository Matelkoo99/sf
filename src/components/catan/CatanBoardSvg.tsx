import React from 'react';
import {
  CatanBoard,
  CatanBuilding,
  CatanHexTile,
  CatanPlayerState,
  CatanRoad,
  CatanTerrain,
  getNumberPips,
} from '../../../shared/catanTypes';
import { CatanResourceIcon } from './CatanResourceIcon';

export type CatanBuildMode = 'none' | 'road' | 'settlement' | 'city';

interface CatanBoardSvgProps {
  board: CatanBoard;
  buildings: Record<number, CatanBuilding>;
  roads: Record<number, CatanRoad>;
  players: CatanPlayerState[];
  robberHexId: number;
  lastRolledNumber: number | null;
  interactiveMode: 'none' | 'settlement' | 'road' | 'city' | 'robber';
  validVertices: Set<number>;
  validEdges: Set<number>;
  onVertexClick: (vertexId: number) => void;
  onEdgeClick: (edgeId: number) => void;
  onHexClick: (hexId: number) => void;
}

const TERRAIN_FILL: Record<CatanTerrain, string> = {
  wood: '#256139',
  brick: '#a94b2d',
  sheep: '#6ea138',
  wheat: '#d6a42b',
  ore: '#5c6978',
  desert: '#d8bf84',
};

const TERRAIN_STROKE: Record<CatanTerrain, string> = {
  wood: '#184025',
  brick: '#76311b',
  sheep: '#4c7521',
  wheat: '#9f7515',
  ore: '#3b4552',
  desert: '#ad935b',
};

function hexPoints(cx: number, cy: number, size: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function renderTerrainArt(hex: CatanHexTile) {
  const { x, y, terrain } = hex;
  switch (terrain) {
    case 'wood':
      return (
        <g opacity="0.82" pointerEvents="none">
          <polygon points={`${x - 24},${y + 8} ${x - 16},${y - 16} ${x - 8},${y + 8}`} fill="#1a4729" />
          <polygon points={`${x + 8},${y + 10} ${x + 17},${y - 18} ${x + 26},${y + 10}`} fill="#183f25" />
          <polygon points={`${x - 10},${y - 8} ${x},${y - 32} ${x + 10},${y - 8}`} fill="#2f7e47" />
          <polygon points={`${x - 14},${y + 26} ${x - 6},${y + 6} ${x + 2},${y + 26}`} fill="#2a7340" />
          <polygon points={`${x + 3},${y + 28} ${x + 12},${y + 10} ${x + 21},${y + 28}`} fill="#1f5832" />
        </g>
      );
    case 'brick':
      return (
        <g opacity="0.72" pointerEvents="none">
          <path d={`M${x - 32},${y + 18} Q${x - 14},${y - 26} ${x + 4},${y + 12} Z`} fill="#8b3820" />
          <path d={`M${x - 6},${y + 24} Q${x + 16},${y - 24} ${x + 34},${y + 20} Z`} fill="#c96843" />
          <path d={`M${x - 20},${y + 28} Q${x},${y - 4} ${x + 20},${y + 28} Z`} fill="#b65634" />
        </g>
      );
    case 'sheep':
      return (
        <g opacity="0.85" pointerEvents="none">
          <ellipse cx={x - 18} cy={y - 14} rx="12" ry="6" fill="#82b844" />
          <ellipse cx={x + 18} cy={y + 14} rx="14" ry="7" fill="#5e902d" />
          <circle cx={x - 20} cy={y - 16} r="3.4" fill="#f7f4eb" />
          <circle cx={x - 15} cy={y - 16} r="2.6" fill="#f7f4eb" />
          <circle cx={x + 17} cy={y - 10} r="3.2" fill="#f7f4eb" />
          <circle cx={x + 21} cy={y - 10} r="2.4" fill="#f7f4eb" />
          <circle cx={x - 12} cy={y + 20} r="3.1" fill="#f7f4eb" />
          <circle cx={x - 8} cy={y + 20} r="2.4" fill="#f7f4eb" />
        </g>
      );
    case 'wheat':
      return (
        <g opacity="0.6" stroke="#8f630a" strokeWidth="2.4" strokeLinecap="round" pointerEvents="none">
          <line x1={x - 28} y1={y - 12} x2={x - 6} y2={y - 34} />
          <line x1={x - 32} y1={y + 2} x2={x + 10} y2={y - 34} />
          <line x1={x - 26} y1={y + 18} x2={x + 22} y2={y - 26} />
          <line x1={x - 16} y1={y + 28} x2={x + 30} y2={y - 12} />
          <line x1={x} y1={y + 32} x2={x + 32} y2={y + 4} />
        </g>
      );
    case 'ore':
      return (
        <g opacity="0.88" pointerEvents="none">
          <polygon points={`${x - 34},${y + 22} ${x - 12},${y - 24} ${x + 8},${y + 22}`} fill="#495461" />
          <polygon points={`${x - 18},${y - 10} ${x - 12},${y - 24} ${x - 5},${y - 10} ${x - 11},${y - 7}`} fill="#e8edf2" />
          <polygon points={`${x - 8},${y + 24} ${x + 14},${y - 28} ${x + 34},${y + 24}`} fill="#6f7e8f" />
          <polygon points={`${x + 7},${y - 12} ${x + 14},${y - 28} ${x + 21},${y - 12} ${x + 14},${y - 8}`} fill="#f2f5f8" />
        </g>
      );
    case 'desert':
      return (
        <g opacity="0.85" pointerEvents="none">
          <path d={`M${x - 32},${y + 12} Q${x - 8},${y - 10} ${x + 16},${y + 12} T${x + 34},${y + 8}`} fill="none" stroke="#b99c60" strokeWidth="3" />
          <ellipse cx={x - 2} cy={y + 16} rx="12" ry="6.5" fill="#4f94b0" stroke="#99c2d1" strokeWidth="1.4" />
        </g>
      );
  }
}

export const CatanBoardSvg: React.FC<CatanBoardSvgProps> = ({
  board,
  buildings,
  roads,
  players,
  robberHexId,
  lastRolledNumber,
  interactiveMode,
  validVertices,
  validEdges,
  onVertexClick,
  onEdgeClick,
  onHexClick,
}) => {
  const playerColorMap = new Map<string, string>();
  players.forEach((p) => playerColorMap.set(p.id, p.color));

  const vb = board.viewBox;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#7ea3c4]/25 bg-[#12334f] shadow-[inset_0_2px_20px_rgba(0,0,0,0.45),0_14px_36px_rgba(0,0,0,0.4)]">
      {/* Subtle ocean wave background */}
      <svg
        viewBox={`${vb.minX} ${vb.minY} ${vb.width} ${vb.height}`}
        className="block h-auto w-full select-none"
        role="img"
        aria-label="Plansza gry Osadnicy z Catanu"
      >
        <defs>
          <radialGradient id="oceanGrad" cx="50%" cy="48%" r="60%">
            <stop offset="0%" stopColor="#1e5682" />
            <stop offset="70%" stopColor="#153e61" />
            <stop offset="100%" stopColor="#0f2b45" />
          </radialGradient>
          <filter id="islandShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#061421" floodOpacity="0.65" />
          </filter>
          <filter id="rolledGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x={vb.minX} y={vb.minY} width={vb.width} height={vb.height} fill="url(#oceanGrad)" />

        {/* Subtle sea contour rings */}
        <circle
          cx={vb.minX + vb.width / 2}
          cy={vb.minY + vb.height / 2}
          r={Math.min(vb.width, vb.height) * 0.44}
          fill="none"
          stroke="#7eb5dd"
          strokeOpacity="0.09"
          strokeWidth="2"
          strokeDasharray="10 12"
        />

        {/* Wooden coastal island rim */}
        <g filter="url(#islandShadow)">
          {board.hexes.map((hex) => (
            <polygon
              key={`rim-${hex.id}`}
              points={hexPoints(hex.x, hex.y, 60.5)}
              fill="#d8c393"
              stroke="#6c512c"
              strokeWidth="1.5"
            />
          ))}
        </g>

        {/* Harbors with wooden dock piers connecting to their 2 coastal vertices */}
        <g>
          {board.harbors.map((hb) => {
            const v1 = board.vertices[hb.vertexIds[0]];
            const v2 = board.vertices[hb.vertexIds[1]];
            return (
              <g key={`harbor-${hb.id}`}>
                <line
                  x1={v1.x}
                  y1={v1.y}
                  x2={hb.x}
                  y2={hb.y}
                  stroke="#c8a872"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <line
                  x1={v2.x}
                  y1={v2.y}
                  x2={hb.x}
                  y2={hb.y}
                  stroke="#c8a872"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <g transform={`translate(${hb.x - 16}, ${hb.y - 16})`}>
                  <circle cx="16" cy="16" r="17.5" fill="#10273b" stroke="#dec38c" strokeWidth="2" />
                  <g transform="translate(4, 2)">
                    <CatanResourceIcon kind={hb.type} size={24} />
                  </g>
                  <rect x="0" y="23" width="32" height="12" rx="6" fill="#0d2233" stroke="#dec38c" strokeWidth="1" />
                  <text
                    x="16"
                    y="31.5"
                    textAnchor="middle"
                    fill="#faf0d7"
                    fontSize="8.5"
                    fontWeight="800"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {hb.type === 'generic' ? '3:1' : '2:1'}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Hex Terrain Tiles */}
        <g>
          {board.hexes.map((hex) => {
            const hasRobber = hex.id === robberHexId;
            const isRobberTarget = interactiveMode === 'robber' && !hasRobber;
            const isRolled = lastRolledNumber !== null && hex.numberToken === lastRolledNumber && !hasRobber;
            const pips = getNumberPips(hex.numberToken);
            const isRed = hex.numberToken === 6 || hex.numberToken === 8;

            return (
              <g
                key={`hex-${hex.id}`}
                onClick={isRobberTarget ? () => onHexClick(hex.id) : undefined}
                className={isRobberTarget ? 'cursor-pointer' : ''}
              >
                <polygon
                  points={hexPoints(hex.x, hex.y, 55)}
                  fill={TERRAIN_FILL[hex.terrain]}
                  stroke={isRolled ? '#0b2540' : isRobberTarget ? '#f59e0b' : TERRAIN_STROKE[hex.terrain]}
                  strokeWidth={isRolled ? 5 : isRobberTarget ? 3.5 : 2}
                />
                {renderTerrainArt(hex)}

                {/* High-contrast pulsing highlight for rolled hexes */}
                {isRolled && (
                  <g pointerEvents="none">
                    <polygon
                      points={hexPoints(hex.x, hex.y, 53)}
                      fill="#38bdf8"
                      fillOpacity="0.18"
                    />
                    <polygon
                      points={hexPoints(hex.x, hex.y, 53)}
                      fill="none"
                      stroke="#00f0ff"
                      strokeWidth="6.5"
                      strokeLinejoin="round"
                      filter="url(#rolledGlow)"
                    >
                      <animate
                        attributeName="stroke-opacity"
                        values="1;0.55;1"
                        dur="1.4s"
                        repeatCount="indefinite"
                      />
                    </polygon>
                    <polygon
                      points={hexPoints(hex.x, hex.y, 49.5)}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                  </g>
                )}

                {/* Highlight overlay when moving robber */}
                {isRobberTarget && (
                  <polygon
                    points={hexPoints(hex.x, hex.y, 53)}
                    fill="#f59e0b"
                    fillOpacity="0.18"
                    stroke="#fef08a"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                )}

                {/* Number Token */}
                {hex.numberToken !== null && !hasRobber && (
                  <g transform={`translate(${hex.x}, ${hex.y})`} pointerEvents="none">
                    {isRolled && (
                      <circle cx="0" cy="0" r="24" fill="none" stroke="#00f0ff" strokeWidth="3.5" filter="url(#rolledGlow)">
                        <animate
                          attributeName="r"
                          values="22;26;22"
                          dur="1.4s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.95;0.35;0.95"
                          dur="1.4s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r={isRolled ? 20 : 18}
                      fill={isRolled ? '#ffffff' : '#f4e9d0'}
                      stroke={isRolled ? '#0284c7' : '#7b5f38'}
                      strokeWidth={isRolled ? 3.5 : 2}
                    />
                    <text
                      x="0"
                      y="2"
                      textAnchor="middle"
                      fill={isRed ? '#c81e1e' : isRolled ? '#0f172a' : '#261a10'}
                      fontSize={isRolled ? '18.5' : isRed ? '17' : '15.5'}
                      fontWeight="900"
                      fontFamily="Fraunces, Georgia, serif"
                      dominantBaseline="middle"
                    >
                      {hex.numberToken}
                    </text>
                    {/* Probability pips */}
                    <g transform={`translate(${-((pips - 1) * 4) / 2}, ${isRolled ? 12.5 : 11.5})`}>
                      {Array.from({ length: pips }).map((_, i) => (
                        <circle
                          key={i}
                          cx={i * 4}
                          cy="0"
                          r="1.4"
                          fill={isRed ? '#c81e1e' : '#1e293b'}
                        />
                      ))}
                    </g>
                  </g>
                )}

                {/* Robber Pawn */}
                {hasRobber && (
                  <g transform={`translate(${hex.x}, ${hex.y})`} pointerEvents="none">
                    <circle cx="0" cy="0" r="20" fill="#17191d" fillOpacity="0.72" stroke="#e3d5ba" strokeWidth="2" />
                    <circle cx="0" cy="-7" r="6" fill="#525864" stroke="#0d0f12" strokeWidth="1.6" />
                    <path
                      d="M-9.5,11 C-9.5,0 9.5,0 9.5,11 Z"
                      fill="#373c46"
                      stroke="#0d0f12"
                      strokeWidth="1.6"
                    />
                    {hex.numberToken !== null && (
                      <text
                        x="0"
                        y="17"
                        textAnchor="middle"
                        fill="#f5e6c8"
                        fontSize="8.5"
                        fontWeight="800"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {hex.numberToken}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Interactive valid road edges */}
        {interactiveMode === 'road' &&
          board.edges.map((e) => {
            if (!validEdges.has(e.id)) return null;
            return (
              <g
                key={`valid-e-${e.id}`}
                onClick={() => onEdgeClick(e.id)}
                className="cursor-pointer"
              >
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke="transparent"
                  strokeWidth="22"
                />
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke="#ffe27a"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray="6 6"
                  opacity="0.92"
                />
              </g>
            );
          })}

        {/* Built Roads */}
        <g pointerEvents="none">
          {Object.entries(roads).map(([edgeIdStr, road]) => {
            const e = board.edges[Number(edgeIdStr)];
            if (!e) return null;
            const color = playerColorMap.get(road.ownerId) ?? '#ffffff';
            const isLight = color.toLowerCase() === '#f2ede2';
            return (
              <g key={`road-${edgeIdStr}`}>
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={isLight ? '#382c1e' : '#140f0a'}
                  strokeWidth="10.5"
                  strokeLinecap="round"
                />
                <line
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={color}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* Built Settlements & Cities */}
        <g>
          {Object.entries(buildings).map(([vIdStr, b]) => {
            const vId = Number(vIdStr);
            const v = board.vertices[vId];
            if (!v) return null;
            const color = playerColorMap.get(b.ownerId) ?? '#ffffff';
            const isUpgradeable = interactiveMode === 'city' && validVertices.has(vId);
            const stroke = color.toLowerCase() === '#f2ede2' ? '#3a2d1d' : '#16110c';

            return (
              <g
                key={`b-${vId}`}
                transform={`translate(${v.x}, ${v.y})`}
                onClick={isUpgradeable ? () => onVertexClick(vId) : undefined}
                className={isUpgradeable ? 'cursor-pointer' : ''}
              >
                {isUpgradeable && (
                  <circle
                    cx="0"
                    cy="0"
                    r="18"
                    fill="#facc15"
                    fillOpacity="0.28"
                    stroke="#fef08a"
                    strokeWidth="2.8"
                  />
                )}
                {b.type === 'settlement' ? (
                  <polygon
                    points="-10,9 -10,-2 0,-11 10,-2 10,9"
                    fill={color}
                    stroke={stroke}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M-13,10 L-13,-3 L-3,-3 L-3,-13 L5,-18 L13,-13 L13,10 Z"
                    fill={color}
                    stroke={stroke}
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Interactive valid settlement vertices */}
        {interactiveMode === 'settlement' &&
          board.vertices.map((v) => {
            if (!validVertices.has(v.id)) return null;
            return (
              <g
                key={`valid-v-${v.id}`}
                transform={`translate(${v.x}, ${v.y})`}
                onClick={() => onVertexClick(v.id)}
                className="cursor-pointer"
              >
                <circle cx="0" cy="0" r="18" fill="transparent" />
                <circle
                  cx="0"
                  cy="0"
                  r="10.5"
                  fill="#fde047"
                  fillOpacity="0.82"
                  stroke="#3b2608"
                  strokeWidth="2.2"
                />
                <circle cx="0" cy="0" r="3.5" fill="#3b2608" />
              </g>
            );
          })}
      </svg>
    </div>
  );
};
