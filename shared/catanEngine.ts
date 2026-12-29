import {
  CatanBoard,
  CatanBuilding,
  CatanEdge,
  CatanHarbor,
  CatanHarborType,
  CatanHexTile,
  CatanRoad,
  CatanTerrain,
  CatanVertex,
} from './catanTypes.ts';

const SQRT3 = Math.sqrt(3);
const HEX_SIZE = 56;

const NEIGHBOR_DIRS: [number, number][] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

function axialToPixel(q: number, r: number): { x: number; y: number } {
  // Pointy-top hex coordinates
  const x = HEX_SIZE * (SQRT3 * q + (SQRT3 / 2) * r);
  const y = HEX_SIZE * (1.5 * r);
  return { x, y };
}

function roundKey(x: number, y: number): string {
  return `${Math.round(x * 10)}_${Math.round(y * 10)}`;
}

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateCoords(isExpanded: boolean): Array<{ q: number; r: number }> {
  const coords: Array<{ q: number; r: number }> = [];
  if (!isExpanded) {
    // Classic 19-hex radius-2 island (3-4-5-4-3)
    for (let r = -2; r <= 2; r++) {
      const qMin = Math.max(-2, -r - 2);
      const qMax = Math.min(2, -r + 2);
      for (let q = qMin; q <= qMax; q++) {
        coords.push({ q, r });
      }
    }
  } else {
    // Official 30-hex 5-6 player island (3-4-5-6-5-4-3)
    const rows: Array<[number, number, number]> = [
      [-3, 0, 2],
      [-2, -1, 2],
      [-1, -2, 2],
      [0, -3, 2],
      [1, -3, 1],
      [2, -3, 0],
      [3, -3, -1],
    ];
    for (const [r, qMin, qMax] of rows) {
      for (let q = qMin; q <= qMax; q++) {
        coords.push({ q, r });
      }
    }
  }
  return coords;
}

const BALANCED_CLASSIC_TERRAINS: CatanTerrain[] = [
  'ore', 'sheep', 'wood',
  'wheat', 'brick', 'sheep', 'brick',
  'wheat', 'wood', 'desert', 'wood', 'ore',
  'wood', 'ore', 'wheat', 'sheep',
  'brick', 'wheat', 'sheep',
];

const BALANCED_CLASSIC_NUMBERS: (number | null)[] = [
  10, 2, 9,
  12, 6, 4, 10,
  9, 11, null, 3, 8,
  8, 3, 4, 5,
  5, 6, 11,
];

function getTerrainPool(isExpanded: boolean): CatanTerrain[] {
  if (!isExpanded) {
    return [
      'wood', 'wood', 'wood', 'wood',
      'sheep', 'sheep', 'sheep', 'sheep',
      'wheat', 'wheat', 'wheat', 'wheat',
      'brick', 'brick', 'brick',
      'ore', 'ore', 'ore',
      'desert',
    ];
  }
  return [
    'wood', 'wood', 'wood', 'wood', 'wood', 'wood',
    'sheep', 'sheep', 'sheep', 'sheep', 'sheep', 'sheep',
    'wheat', 'wheat', 'wheat', 'wheat', 'wheat', 'wheat',
    'brick', 'brick', 'brick', 'brick', 'brick',
    'ore', 'ore', 'ore', 'ore', 'ore',
    'desert', 'desert',
  ];
}

function getNumberPool(isExpanded: boolean): number[] {
  if (!isExpanded) {
    return [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  }
  return [
    2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6,
    8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12,
  ];
}

function getHarborPool(isExpanded: boolean): CatanHarborType[] {
  if (!isExpanded) {
    return ['generic', 'wheat', 'ore', 'generic', 'sheep', 'generic', 'generic', 'brick', 'wood'];
  }
  return [
    'generic', 'wheat', 'ore', 'generic', 'sheep', 'generic',
    'generic', 'brick', 'wood', 'sheep', 'generic',
  ];
}

function areHexCoordsAdjacent(a: { q: number; r: number }, b: { q: number; r: number }): boolean {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return NEIGHBOR_DIRS.some(([nq, nr]) => nq === dq && nr === dr);
}

export function generateCatanBoard(
  isExpanded: boolean,
  layout: 'balanced' | 'random',
): CatanBoard {
  const coords = generateCoords(isExpanded);
  let terrains: CatanTerrain[];
  let numbers: (number | null)[];

  if (!isExpanded && layout === 'balanced') {
    terrains = [...BALANCED_CLASSIC_TERRAINS];
    numbers = [...BALANCED_CLASSIC_NUMBERS];
  } else {
    terrains = shuffle(getTerrainPool(isExpanded));
    const nonDesertIndices = terrains
      .map((t, idx) => (t === 'desert' ? -1 : idx))
      .filter((idx) => idx >= 0);

    // Ensure 6 and 8 are never placed adjacent to each other
    let placed = false;
    const pool = getNumberPool(isExpanded);
    numbers = new Array(terrains.length).fill(null);
    for (let attempt = 0; attempt < 200; attempt++) {
      const shuffledNums = shuffle(pool);
      const redPositions: Array<{ q: number; r: number }> = [];
      let conflict = false;
      for (let i = 0; i < nonDesertIndices.length; i++) {
        const idx = nonDesertIndices[i];
        const num = shuffledNums[i];
        if (num === 6 || num === 8) {
          if (redPositions.some((p) => areHexCoordsAdjacent(p, coords[idx]))) {
            conflict = true;
            break;
          }
          redPositions.push(coords[idx]);
        }
      }
      if (!conflict) {
        for (let i = 0; i < nonDesertIndices.length; i++) {
          numbers[nonDesertIndices[i]] = shuffledNums[i];
        }
        placed = true;
        break;
      }
    }
    if (!placed) {
      const fallback = shuffle(pool);
      for (let i = 0; i < nonDesertIndices.length; i++) {
        numbers[nonDesertIndices[i]] = fallback[i];
      }
    }
  }

  // Build deduplicated vertices & edges from pointy-top hex corners
  const vertexMap = new Map<string, CatanVertex>();
  const edgeMap = new Map<string, CatanEdge>();
  const vertices: CatanVertex[] = [];
  const edges: CatanEdge[] = [];
  const hexes: CatanHexTile[] = [];

  for (let hIdx = 0; hIdx < coords.length; hIdx++) {
    const { q, r } = coords[hIdx];
    const center = axialToPixel(q, r);
    const vIds: number[] = [];

    for (let corner = 0; corner < 6; corner++) {
      const angle = (Math.PI / 180) * (60 * corner - 30);
      const vx = center.x + HEX_SIZE * Math.cos(angle);
      const vy = center.y + HEX_SIZE * Math.sin(angle);
      const key = roundKey(vx, vy);
      let v = vertexMap.get(key);
      if (!v) {
        v = {
          id: vertices.length,
          x: vx,
          y: vy,
          hexIds: [],
          adjacentVertexIds: [],
          edgeIds: [],
          harbor: null,
        };
        vertexMap.set(key, v);
        vertices.push(v);
      }
      if (!v.hexIds.includes(hIdx)) v.hexIds.push(hIdx);
      vIds.push(v.id);
    }

    const eIds: number[] = [];
    for (let corner = 0; corner < 6; corner++) {
      const a = vIds[corner];
      const b = vIds[(corner + 1) % 6];
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const eKey = `${lo}_${hi}`;
      let e = edgeMap.get(eKey);
      if (!e) {
        const va = vertices[lo];
        const vb = vertices[hi];
        e = {
          id: edges.length,
          v1: lo,
          v2: hi,
          x1: va.x,
          y1: va.y,
          x2: vb.x,
          y2: vb.y,
          mx: (va.x + vb.x) / 2,
          my: (va.y + vb.y) / 2,
          hexIds: [],
        };
        edgeMap.set(eKey, e);
        edges.push(e);

        if (!va.adjacentVertexIds.includes(hi)) va.adjacentVertexIds.push(hi);
        if (!vb.adjacentVertexIds.includes(lo)) vb.adjacentVertexIds.push(lo);
        va.edgeIds.push(e.id);
        vb.edgeIds.push(e.id);
      }
      if (!e.hexIds.includes(hIdx)) e.hexIds.push(hIdx);
      eIds.push(e.id);
    }

    hexes.push({
      id: hIdx,
      q,
      r,
      x: center.x,
      y: center.y,
      terrain: terrains[hIdx],
      numberToken: numbers[hIdx],
      vertexIds: vIds,
      edgeIds: eIds,
    });
  }

  // Compute island center for outward-facing harbor positioning
  const centerX = hexes.reduce((s, h) => s + h.x, 0) / hexes.length;
  const centerY = hexes.reduce((s, h) => s + h.y, 0) / hexes.length;

  // Order coastal boundary edges counterclockwise around center
  const coastalEdges = edges
    .filter((e) => e.hexIds.length === 1)
    .map((e) => ({
      edge: e,
      angle: Math.atan2(e.my - centerY, e.mx - centerX),
    }))
    .sort((a, b) => a.angle - b.angle);

  const harborPool =
    !isExpanded && layout === 'balanced'
      ? getHarborPool(false)
      : shuffle(getHarborPool(isExpanded));

  const harbors: CatanHarbor[] = [];
  const count = harborPool.length;
  // Pick evenly spaced coastal edges so harbors never touch each other
  const usedVertices = new Set<number>();
  const stride = coastalEdges.length / count;

  for (let i = 0; i < count; i++) {
    let pickIdx = Math.floor(i * stride) % coastalEdges.length;
    for (let shift = 0; shift < coastalEdges.length; shift++) {
      const candidate = coastalEdges[(pickIdx + shift) % coastalEdges.length].edge;
      if (!usedVertices.has(candidate.v1) && !usedVertices.has(candidate.v2)) {
        pickIdx = (pickIdx + shift) % coastalEdges.length;
        break;
      }
    }
    const edge = coastalEdges[pickIdx].edge;
    usedVertices.add(edge.v1);
    usedVertices.add(edge.v2);

    const hType = harborPool[i];
    vertices[edge.v1].harbor = hType;
    vertices[edge.v2].harbor = hType;

    // Project harbor marker outward perpendicular to coastal edge
    const hex = hexes[edge.hexIds[0]];
    const dx = edge.mx - hex.x;
    const dy = edge.my - hex.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const hx = edge.mx + nx * 36;
    const hy = edge.my + ny * 36;

    harbors.push({
      id: i,
      type: hType,
      edgeId: edge.id,
      vertexIds: [edge.v1, edge.v2],
      x: hx,
      y: hy,
      angleDeg: (Math.atan2(ny, nx) * 180) / Math.PI,
    });
  }

  // Tight SVG viewBox with generous ocean margin for wooden frame & harbors
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const v of vertices) {
    minX = Math.min(minX, v.x);
    maxX = Math.max(maxX, v.x);
    minY = Math.min(minY, v.y);
    maxY = Math.max(maxY, v.y);
  }
  for (const hb of harbors) {
    minX = Math.min(minX, hb.x);
    maxX = Math.max(maxX, hb.x);
    minY = Math.min(minY, hb.y);
    maxY = Math.max(maxY, hb.y);
  }
  const pad = 44;
  return {
    isExpanded,
    hexes,
    vertices,
    edges,
    harbors,
    viewBox: {
      minX: minX - pad,
      minY: minY - pad,
      width: maxX - minX + pad * 2,
      height: maxY - minY + pad * 2,
    },
  };
}

/** Checks official distance rule: vertex empty AND no adjacent settlement/city. */
export function isValidSettlementVertex(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  roads: Record<number, CatanRoad>,
  vertexId: number,
  playerId: string,
  isSetup: boolean,
): boolean {
  const v = board.vertices[vertexId];
  if (!v) return false;
  if (buildings[vertexId]) return false;
  for (const adjId of v.adjacentVertexIds) {
    if (buildings[adjId]) return false;
  }
  if (isSetup) return true;
  // Must connect to at least one of the player's own roads
  return v.edgeIds.some((eId) => roads[eId]?.ownerId === playerId);
}

/** Checks whether player can legally build a road on edgeId. */
export function isValidRoadEdge(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  roads: Record<number, CatanRoad>,
  edgeId: number,
  playerId: string,
  mustTouchVertexId?: number | null,
): boolean {
  const e = board.edges[edgeId];
  if (!e) return false;
  if (roads[edgeId]) return false;

  if (mustTouchVertexId !== null && mustTouchVertexId !== undefined) {
    return e.v1 === mustTouchVertexId || e.v2 === mustTouchVertexId;
  }

  // Either endpoint has player's building, OR endpoint is not blocked by opponent building AND has player's road
  for (const vId of [e.v1, e.v2]) {
    const b = buildings[vId];
    if (b && b.ownerId === playerId) return true;
    if (b && b.ownerId !== playerId) continue; // blocked by opponent settlement/city
    const v = board.vertices[vId];
    if (v.edgeIds.some((otherEdgeId) => otherEdgeId !== edgeId && roads[otherEdgeId]?.ownerId === playerId)) {
      return true;
    }
  }
  return false;
}

export function getValidSettlementVertices(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  roads: Record<number, CatanRoad>,
  playerId: string,
  isSetup: boolean,
): number[] {
  return board.vertices
    .filter((v) => isValidSettlementVertex(board, buildings, roads, v.id, playerId, isSetup))
    .map((v) => v.id);
}

export function getValidRoadEdges(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  roads: Record<number, CatanRoad>,
  playerId: string,
  mustTouchVertexId?: number | null,
): number[] {
  return board.edges
    .filter((e) => isValidRoadEdge(board, buildings, roads, e.id, playerId, mustTouchVertexId))
    .map((e) => e.id);
}

export function getValidCityVertices(
  buildings: Record<number, CatanBuilding>,
  playerId: string,
): number[] {
  return Object.entries(buildings)
    .filter(([, b]) => b.ownerId === playerId && b.type === 'settlement')
    .map(([id]) => Number(id));
}

/**
 * Exact DFS calculation for Catan Longest Road.
 * Respects opponent settlements/cities breaking a continuous trail, and forbids reusing an edge.
 */
export function computeLongestRoad(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  roads: Record<number, CatanRoad>,
  playerId: string,
): number {
  const playerEdges = Object.entries(roads)
    .filter(([, r]) => r.ownerId === playerId)
    .map(([id]) => Number(id));

  if (playerEdges.length === 0) return 0;

  const adj = new Map<number, number[]>();
  for (const eId of playerEdges) {
    const e = board.edges[eId];
    if (!e) continue;
    if (!adj.has(e.v1)) adj.set(e.v1, []);
    if (!adj.has(e.v2)) adj.set(e.v2, []);
    adj.get(e.v1)!.push(eId);
    adj.get(e.v2)!.push(eId);
  }

  let best = 0;
  const used = new Set<number>();

  const dfs = (vertexId: number, length: number) => {
    if (length > best) best = length;
    // Cannot pass *through* an opponent settlement/city
    const b = buildings[vertexId];
    if (length > 0 && b && b.ownerId !== playerId) return;

    const connectedEdges = adj.get(vertexId) ?? [];
    for (const eId of connectedEdges) {
      if (used.has(eId)) continue;
      const e = board.edges[eId];
      const nextV = e.v1 === vertexId ? e.v2 : e.v1;
      used.add(eId);
      dfs(nextV, length + 1);
      used.delete(eId);
    }
  };

  for (const startV of adj.keys()) {
    dfs(startV, 0);
  }

  return best;
}

/** Returns all unique harbor types owned by a player via settlements or cities. */
export function getPlayerHarbors(
  board: CatanBoard,
  buildings: Record<number, CatanBuilding>,
  playerId: string,
): CatanHarborType[] {
  const set = new Set<CatanHarborType>();
  for (const [vIdStr, b] of Object.entries(buildings)) {
    if (b.ownerId !== playerId) continue;
    const v = board.vertices[Number(vIdStr)];
    if (v?.harbor) set.add(v.harbor);
  }
  return Array.from(set);
}
