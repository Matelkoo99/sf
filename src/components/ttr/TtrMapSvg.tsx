import React, { useMemo, useState } from 'react';
import { TTR_CITY_BY_ID, TTR_CITIES, TTR_ROUTES } from '../../../shared/ttrMapData';
import { TTR_COLOR_META, TTR_ROUTE_POINTS, TtrCity, TtrPlayerState, TtrRoute } from '../../../shared/ttrTypes';

interface TtrMapSvgProps {
  players: TtrPlayerState[];
  youId?: string;
  claimedRoutes: Record<string, string>;
  stations: Record<string, string>;
  claimableRouteIds: Set<string>;
  highlightCities?: Set<string>;
  focusedPlayerId?: string | null;
  stationMode?: boolean;
  onRouteClick?: (route: TtrRoute) => void;
  onCityClick?: (city: TtrCity) => void;
}

const VIEW_W = 1120;
const VIEW_H = 760;

// Approximate stylized European coastline polygons matching TTR_CITIES coordinates
const LAND_POLYGONS = [
  // Great Britain & Ireland
  '130,52 186,44 214,88 198,136 226,184 216,222 152,226 142,190 160,152 138,108',
  '84,122 126,118 128,176 80,182 72,146',
  // Scandinavia
  '474,108 518,48 594,18 654,28 652,96 592,136 534,132 496,136',
  // Continental Europe + Iberia + Italy + Balkans + Asia Minor
  '26,574 62,554 114,492 174,474 218,432 108,354 64,334 86,294 178,266 254,248 318,178 398,170 462,158 514,158 548,180 612,174 684,154 748,96 842,46 958,28 1106,24 1106,668 954,670 818,676 792,616 742,670 704,616 672,562 630,624 584,612 526,554 476,482 406,466 348,524 270,564 196,650 112,704 42,684 22,630',
  // Sicily
  '524,664 580,664 574,712 532,706',
  // Corsica & Sardinia
  '394,548 416,544 416,584 396,582',
  '390,596 416,594 416,644 392,642',
];

export function getPlayerMapTags(
  players: TtrPlayerState[],
  youId?: string,
): Record<string, string> {
  const used = new Set<string>();
  const tags: Record<string, string> = {};

  for (const p of players) {
    if (youId && p.id === youId) {
      tags[p.id] = 'TY';
      used.add('TY');
      continue;
    }
    const clean = p.name
      .replace(/\(bot\)/gi, '')
      .replace(/[^A-Za-zÀ-ž0-9]/g, '')
      .toUpperCase();
    let candidate = (clean.slice(0, 2) || 'GR').padEnd(2, 'X');
    if (used.has(candidate)) {
      const first = candidate[0] || 'G';
      let num = 2;
      while (used.has(`${first}${num}`)) num += 1;
      candidate = `${first}${num}`;
    }
    used.add(candidate);
    tags[p.id] = candidate;
  }
  return tags;
}

export function getBadgeTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#1a1208' : '#fffdf7';
}

function getCityLabelOffset(city: TtrCity): { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' } {
  if (city.id === 'lisboa' || city.id === 'brest' || city.id === 'cadiz' || city.id === 'madrid') {
    return { dx: -11, dy: 4, anchor: 'end' };
  }
  if (city.id === 'edinburgh' || city.id === 'stockholm' || city.id === 'petrograd') {
    return { dx: 0, dy: -13, anchor: 'middle' };
  }
  if (city.id === 'palermo' || city.id === 'athina' || city.id === 'smyrna' || city.id === 'angora') {
    return { dx: 0, dy: 18, anchor: 'middle' };
  }
  if (city.id === 'moskva' || city.id === 'rostov' || city.id === 'sochi' || city.id === 'erzurum') {
    return { dx: -11, dy: -10, anchor: 'end' };
  }
  if (city.id === 'dieppe' || city.id === 'london') {
    return { dx: -11, dy: -6, anchor: 'end' };
  }
  return { dx: 0, dy: -12, anchor: 'middle' };
}

export const TtrMapSvg: React.FC<TtrMapSvgProps> = ({
  players,
  youId,
  claimedRoutes,
  stations,
  claimableRouteIds,
  highlightCities,
  focusedPlayerId = null,
  stationMode = false,
  onRouteClick,
  onCityClick,
}) => {
  const [hoveredRoute, setHoveredRoute] = useState<TtrRoute | null>(null);
  const [hoveredCity, setHoveredCity] = useState<TtrCity | null>(null);

  const playerMap = useMemo(() => {
    const m = new Map<string, TtrPlayerState>();
    for (const p of players) m.set(p.id, p);
    return m;
  }, [players]);

  const playerTags = useMemo(() => getPlayerMapTags(players, youId), [players, youId]);

  const routeLayouts = useMemo(() => {
    return TTR_ROUTES.map((route) => {
      const a = TTR_CITY_BY_ID[route.from];
      const b = TTR_CITY_BY_ID[route.to];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -uy;
      const ny = ux;
      const sideOffset = route.offsetSide * 8.2;

      const trim = Math.min(18, dist * 0.19);
      const sx = a.x + ux * trim + nx * sideOffset;
      const sy = a.y + uy * trim + ny * sideOffset;
      const ex = b.x - ux * trim + nx * sideOffset;
      const ey = b.y - uy * trim + ny * sideOffset;

      const usableLen = Math.max(18, Math.hypot(ex - sx, ey - sy));
      const angleDeg = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
      const segLen = Math.min(26, Math.max(11, (usableLen - (route.length - 1) * 3.5) / route.length));

      const slots: Array<{ cx: number; cy: number; isFerrySlot: boolean }> = [];
      for (let i = 0; i < route.length; i++) {
        const t = (i + 0.5) / route.length;
        slots.push({
          cx: sx + (ex - sx) * t,
          cy: sy + (ey - sy) * t,
          isFerrySlot: i < route.ferries,
        });
      }

      // Stagger midpoint badges along parallel double routes so they never overlap
      const badgeShift = route.offsetSide * Math.min(11, usableLen * 0.16);
      const badgeX = (sx + ex) / 2 + ux * badgeShift;
      const badgeY = (sy + ey) / 2 + uy * badgeShift;

      return { route, sx, sy, ex, ey, angleDeg, segLen, slots, badgeX, badgeY };
    });
  }, []);

  // Render unclaimed tracks first, then claimed trains on top so owned networks pop cleanly
  const sortedLayouts = useMemo(() => {
    return [...routeLayouts].sort((a, b) => {
      const aClaimed = claimedRoutes[a.route.id] ? 1 : 0;
      const bClaimed = claimedRoutes[b.route.id] ? 1 : 0;
      return aClaimed - bClaimed;
    });
  }, [routeLayouts, claimedRoutes]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[#8c6c46]/45 bg-[#b2cad4] shadow-inner">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-auto w-full select-none"
        role="img"
        aria-label="Mapa kolejowa Europy — Wsiąść do Pociągu: Europa"
      >
        <defs>
          <radialGradient id="ttrSeaGrad" cx="45%" cy="45%" r="72%">
            <stop offset="0%" stopColor="#c7dce3" />
            <stop offset="100%" stopColor="#9ab9c7" />
          </radialGradient>
          <linearGradient id="ttrLandGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#efe2c4" />
            <stop offset="55%" stopColor="#e5d3ad" />
            <stop offset="100%" stopColor="#d9c296" />
          </linearGradient>
          <filter id="ttrCityShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.4" floodColor="#1f140a" floodOpacity="0.45" />
          </filter>
          <filter id="ttrTrainShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodColor="#140c04" floodOpacity="0.55" />
          </filter>
          <filter id="ttrClaimGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#f5be48" floodOpacity="0.95" />
          </filter>
        </defs>

        {/* Sea Background */}
        <rect width={VIEW_W} height={VIEW_H} fill="url(#ttrSeaGrad)" />

        {/* Subtle cartographic rhumb lines */}
        <g stroke="#7fa2b0" strokeWidth="0.6" strokeDasharray="4 6" opacity="0.5">
          <line x1="0" y1="180" x2={VIEW_W} y2="180" />
          <line x1="0" y1="400" x2={VIEW_W} y2="400" />
          <line x1="0" y1="620" x2={VIEW_W} y2="620" />
          <line x1="280" y1="0" x2="280" y2={VIEW_H} />
          <line x1="560" y1="0" x2="560" y2={VIEW_H} />
          <line x1="840" y1="0" x2="840" y2={VIEW_H} />
        </g>

        {/* Vintage Compass Rose bottom-left */}
        <g transform="translate(62, 696)" opacity="0.55" stroke="#4d6d7a" fill="none">
          <circle cx="0" cy="0" r="24" strokeWidth="1" />
          <circle cx="0" cy="0" r="18" strokeWidth="0.6" strokeDasharray="2 2" />
          <polygon points="0,-22 4,-4 0,0 -4,-4" fill="#6b4b2a" stroke="none" />
          <polygon points="0,22 4,4 0,0 -4,4" fill="#4d6d7a" stroke="none" />
          <polygon points="-22,0 -4,-4 0,0 -4,4" fill="#4d6d7a" stroke="none" />
          <polygon points="22,0 4,-4 0,0 4,4" fill="#4d6d7a" stroke="none" />
        </g>

        {/* European Landmasses */}
        <g stroke="#b2986b" strokeWidth="2.2" strokeLinejoin="round" fill="url(#ttrLandGrad)">
          {LAND_POLYGONS.map((pts, idx) => (
            <polygon key={idx} points={pts} />
          ))}
        </g>

        {/* Subtle Map Title Watermark */}
        <g transform="translate(152, 42)" opacity="0.72">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fill="#563c20"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
          >
            EUROPA 1900
          </text>
        </g>

        {/* Routes Layer */}
        <g>
          {sortedLayouts.map(({ route, sx, sy, ex, ey, angleDeg, segLen, slots, badgeX, badgeY }) => {
            const ownerId = claimedRoutes[route.id];
            const owner = ownerId ? playerMap.get(ownerId) : null;
            const isClaimable = !owner && claimableRouteIds.has(route.id);
            const isHovered = hoveredRoute?.id === route.id;
            const colMeta = TTR_COLOR_META[route.color];

            const isFocusedOwner = focusedPlayerId ? ownerId === focusedPlayerId : false;
            const groupOpacity = focusedPlayerId
              ? owner
                ? isFocusedOwner
                  ? 1
                  : 0.2
                : isClaimable
                ? 0.9
                : 0.32
              : 1;

            return (
              <g
                key={route.id}
                opacity={groupOpacity}
                className={isClaimable ? 'cursor-pointer' : 'cursor-default'}
                onMouseEnter={() => setHoveredRoute(route)}
                onMouseLeave={() => setHoveredRoute((prev) => (prev?.id === route.id ? null : prev))}
                onClick={() => {
                  if (isClaimable && onRouteClick) onRouteClick(route);
                }}
              >
                {/* Invisible wider hit-target for reliable clicking/hovering */}
                <line
                  x1={sx}
                  y1={sy}
                  x2={ex}
                  y2={ey}
                  stroke="transparent"
                  strokeWidth={isClaimable ? 19 : 14}
                  strokeLinecap="round"
                />

                {/* Unclaimed empty track sleeper line vs Claimed continuous railway track */}
                {!owner ? (
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke="#6f583d"
                    strokeWidth="3.5"
                    strokeDasharray="2 3"
                    opacity="0.35"
                  />
                ) : (
                  <>
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={isFocusedOwner ? '#fff4b8' : owner.color}
                      strokeWidth={isFocusedOwner ? 17 : 14}
                      strokeLinecap="round"
                      opacity={isFocusedOwner ? 0.65 : 0.26}
                    />
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke="#140c05"
                      strokeWidth="10.5"
                      strokeLinecap="round"
                      opacity="0.72"
                    />
                  </>
                )}

                {/* Ferry water underline */}
                {route.ferries > 0 && !owner && (
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke="#28678c"
                    strokeWidth="11.5"
                    strokeDasharray="3 3"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                )}

                {/* Claimable golden halo */}
                {isClaimable && (
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke={isHovered ? '#fff2b2' : '#f3ba44'}
                    strokeWidth={isHovered ? 16 : 13}
                    strokeLinecap="round"
                    opacity={isHovered ? 0.95 : 0.72}
                    filter="url(#ttrClaimGlow)"
                  />
                )}

                {/* Individual Car Slots */}
                {slots.map((slot, idx) => {
                  if (owner) {
                    // CLAIMED: solid chunky 3D-styled player train wagon!
                    const h = 11.4;
                    return (
                      <g
                        key={idx}
                        transform={`translate(${slot.cx}, ${slot.cy}) rotate(${angleDeg})`}
                        filter="url(#ttrTrainShadow)"
                      >
                        <rect
                          x={-segLen / 2}
                          y={-h / 2}
                          width={segLen}
                          height={h}
                          rx="2.6"
                          fill={owner.color}
                          stroke={isFocusedOwner ? '#fff7cf' : '#140c06'}
                          strokeWidth={isFocusedOwner ? 2 : 1.6}
                        />
                        {/* Train carriage roof highlight */}
                        <line
                          x1={-segLen / 2 + 2.4}
                          y1={-1.8}
                          x2={segLen / 2 - 2.4}
                          y2={-1.8}
                          stroke="#ffffff"
                          strokeWidth="1.9"
                          opacity="0.72"
                          strokeLinecap="round"
                        />
                        {/* Bottom carriage rail shadow */}
                        <line
                          x1={-segLen / 2 + 2}
                          y1={3.1}
                          x2={segLen / 2 - 2}
                          y2={3.1}
                          stroke="#000000"
                          strokeWidth="1.4"
                          opacity="0.32"
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  }

                  // UNCLAIMED: subtle translucent outlined slot clearly showing required card color
                  const h = 7.4;
                  const emptyFillOpacity =
                    route.color === 'white'
                      ? 0.85
                      : route.color === 'yellow'
                      ? 0.44
                      : route.color === 'gray'
                      ? 0.34
                      : 0.38;
                  const emptyStroke =
                    route.color === 'white'
                      ? '#7a6f5d'
                      : route.color === 'gray'
                      ? '#5a626b'
                      : colMeta.fill;

                  return (
                    <g
                      key={idx}
                      transform={`translate(${slot.cx}, ${slot.cy}) rotate(${angleDeg})`}
                    >
                      {/* Tunnel jagged dark backing */}
                      {route.isTunnel && (
                        <rect
                          x={-segLen / 2 - 1.6}
                          y={-h / 2 - 2.2}
                          width={segLen + 3.2}
                          height={h + 4.4}
                          rx="2"
                          fill="none"
                          stroke="#2b1b10"
                          strokeWidth="1.8"
                          strokeDasharray="3 1.8"
                        />
                      )}

                      <rect
                        x={-segLen / 2}
                        y={-h / 2}
                        width={segLen}
                        height={h}
                        rx="1.8"
                        fill={colMeta.fill}
                        fillOpacity={isHovered && isClaimable ? 0.88 : emptyFillOpacity}
                        stroke={emptyStroke}
                        strokeWidth={1.9}
                      />

                      {/* Inner recessed track outline */}
                      <line
                        x1={-segLen / 2 + 2.5}
                        y1={0}
                        x2={segLen / 2 - 2.5}
                        y2={0}
                        stroke={route.color === 'white' ? '#9e927f' : '#fdf7eb'}
                        strokeWidth="1"
                        strokeDasharray="2 1.8"
                        opacity={0.75}
                      />

                      {/* Ferry Locomotive Icon on required slots */}
                      {slot.isFerrySlot && (
                        <g transform={`rotate(${-angleDeg})`}>
                          <circle cx="0" cy="0" r="4.8" fill="#183446" stroke="#f7e2a8" strokeWidth="0.9" />
                          <text
                            x="0"
                            y="2.7"
                            textAnchor="middle"
                            fill="#fce7b2"
                            fontSize="7.2"
                            fontWeight="800"
                          >
                            L
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Owner Monogram Badge at midpoint of EVERY claimed route */}
                {owner && (
                  <g transform={`translate(${badgeX}, ${badgeY})`} filter="url(#ttrTrainShadow)">
                    <circle
                      cx="0"
                      cy="0"
                      r={isHovered || isFocusedOwner ? 9.5 : 8.2}
                      fill={owner.color}
                      stroke="#fffdf5"
                      strokeWidth="1.9"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill={getBadgeTextColor(owner.color)}
                      fontSize="7.6"
                      fontWeight="900"
                      letterSpacing="0.2"
                      className="pointer-events-none"
                    >
                      {playerTags[owner.id] ?? ''}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Cities & Stations Layer */}
        <g>
          {TTR_CITIES.map((city) => {
            const stationOwnerId = stations[city.id];
            const stationOwner = stationOwnerId ? playerMap.get(stationOwnerId) : null;
            const isTicketHighlight = highlightCities?.has(city.id) ?? false;
            const canBuildStation = stationMode && !stationOwnerId;
            const labelPos = getCityLabelOffset(city);
            const stationDimmed =
              focusedPlayerId && stationOwnerId && stationOwnerId !== focusedPlayerId;

            return (
              <g
                key={city.id}
                transform={`translate(${city.x}, ${city.y})`}
                opacity={stationDimmed ? 0.35 : 1}
                className={canBuildStation ? 'cursor-pointer' : 'cursor-default'}
                onMouseEnter={() => setHoveredCity(city)}
                onMouseLeave={() => setHoveredCity((prev) => (prev?.id === city.id ? null : prev))}
                onClick={() => {
                  if (canBuildStation && onCityClick) onCityClick(city);
                }}
              >
                {/* Ticket Endpoint Highlight Halo */}
                {isTicketHighlight && (
                  <circle
                    cx="0"
                    cy="0"
                    r="15"
                    fill="#d4922a"
                    fillOpacity="0.28"
                    stroke="#f7c85c"
                    strokeWidth="2.4"
                  />
                )}

                {/* Station Build Mode Halo */}
                {canBuildStation && (
                  <circle
                    cx="0"
                    cy="0"
                    r={hoveredCity?.id === city.id ? 14 : 11.5}
                    fill="#34a867"
                    fillOpacity="0.28"
                    stroke="#7ef0ae"
                    strokeWidth="2"
                  />
                )}

                {/* Built Station Roof / Spire with Owner Tag */}
                {stationOwner ? (
                  <g filter="url(#ttrTrainShadow)">
                    <polygon
                      points="0,-14 11,-4 9,8 -9,8 -11,-4"
                      fill={stationOwner.color}
                      stroke="#fffdf5"
                      strokeWidth="1.9"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill={getBadgeTextColor(stationOwner.color)}
                      fontSize="6.8"
                      fontWeight="900"
                    >
                      {playerTags[stationOwner.id] ?? ''}
                    </text>
                  </g>
                ) : (
                  <g filter="url(#ttrCityShadow)">
                    <circle
                      cx="0"
                      cy="0"
                      r={isTicketHighlight ? 7.2 : 6}
                      fill={isTicketHighlight ? '#f0b849' : '#faf2de'}
                      stroke="#382210"
                      strokeWidth="2.1"
                    />
                    <circle cx="0" cy="0" r="2.3" fill="#6b3e19" />
                  </g>
                )}

                {/* City Name Label */}
                <text
                  x={labelPos.dx}
                  y={labelPos.dy}
                  textAnchor={labelPos.anchor}
                  fill={isTicketHighlight ? '#3d1d05' : '#1f150c'}
                  stroke={isTicketHighlight ? '#ffe9a6' : '#f7edd6'}
                  strokeWidth="3.6"
                  paintOrder="stroke"
                  fontSize={isTicketHighlight ? '11.5' : '10.2'}
                  fontWeight={isTicketHighlight ? '800' : '700'}
                  className="pointer-events-none"
                >
                  {city.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Subtle Floating Inspector Pill at Bottom-Left of Map */}
      {(hoveredRoute || hoveredCity) && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-[#d6b782]/60 bg-[#231510]/92 px-3 py-1.5 text-xs text-[#fcf4e3] shadow-lg backdrop-blur-xs">
          {hoveredRoute ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">
                {TTR_CITY_BY_ID[hoveredRoute.from]?.name} – {TTR_CITY_BY_ID[hoveredRoute.to]?.name}
              </span>
              <span className="text-[#c9b498]">·</span>
              <span className="tabular-nums">
                Dł. {hoveredRoute.length} (+{TTR_ROUTE_POINTS[hoveredRoute.length] ?? hoveredRoute.length} pkt)
              </span>
              <span className="text-[#c9b498]">·</span>
              <span>{TTR_COLOR_META[hoveredRoute.color].label}</span>
              {hoveredRoute.isTunnel && (
                <>
                  <span className="text-[#c9b498]">·</span>
                  <span className="font-semibold text-[#f3ba57]">Tunel (+3 karty)</span>
                </>
              )}
              {hoveredRoute.ferries > 0 && (
                <>
                  <span className="text-[#c9b498]">·</span>
                  <span className="font-semibold text-[#7ec9f2]">
                    Prom (min. {hoveredRoute.ferries} lok.)
                  </span>
                </>
              )}
              {claimedRoutes[hoveredRoute.id] && (
                <>
                  <span className="text-[#c9b498]">·</span>
                  <span className="font-semibold text-[#f7c868]">
                    Zajęte: {playerMap.get(claimedRoutes[hoveredRoute.id])?.name}
                  </span>
                </>
              )}
            </div>
          ) : hoveredCity ? (
            <div className="flex items-center gap-2">
              <span className="font-bold">{hoveredCity.name}</span>
              {stations[hoveredCity.id] ? (
                <span className="text-[#f7c868]">
                  · Dworzec gracza {playerMap.get(stations[hoveredCity.id])?.name}
                </span>
              ) : stationMode ? (
                <span className="text-[#7ef0ae]">· Kliknij, aby zbudować dworzec</span>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
