import {
  TTR_INITIAL_STATIONS,
  TTR_ROUTE_POINTS,
  TTR_STATION_BONUS,
  TTR_TRAIN_COLORS,
  TtrHand,
  TtrRoute,
  TtrTicket,
  TtrTicketScoreDetail,
  TtrTrainColor,
} from './ttrTypes.ts';
import { TTR_ROUTE_BY_ID, TTR_ROUTES } from './ttrMapData.ts';

/** Checks whether a route can legally be claimed by playerId given player count and double-route rules. */
export function canClaimRouteLocation(
  route: TtrRoute,
  claimedRoutes: Record<string, string>,
  playerId: string,
  playerCount: number,
): boolean {
  if (claimedRoutes[route.id]) return false;
  if (route.siblingId) {
    const siblingOwner = claimedRoutes[route.siblingId];
    if (siblingOwner) {
      // Double route rule: in 2-3 players, sibling locks both tracks; in 4-5 players, same player cannot own both
      if (playerCount <= 3) return false;
      if (siblingOwner === playerId) return false;
    }
  }
  return true;
}

/** Returns valid (payColor, locoCount) payment options from player's hand for a given route. */
export function getValidPaymentOptions(
  route: TtrRoute,
  hand: TtrHand,
): Array<{ payColor: TtrTrainColor | null; locoCount: number; colorCount: number; label: string }> {
  const options: Array<{ payColor: TtrTrainColor | null; locoCount: number; colorCount: number; label: string }> = [];
  const minLocos = route.ferries;
  if (hand.locomotive < minLocos) return options;

  const colorsToCheck: TtrTrainColor[] =
    route.color === 'gray' ? TTR_TRAIN_COLORS : [route.color];

  for (const col of colorsToCheck) {
    const haveCol = hand[col];
    const maxColUsable = Math.min(haveCol, route.length - minLocos);
    if (maxColUsable <= 0) continue;
    const minColNeeded = Math.max(1, route.length - hand.locomotive);
    if (minColNeeded > maxColUsable) continue;

    // Prefer minimal locomotives (saving wilds), plus allow using extra locos if desired
    for (let colCount = maxColUsable; colCount >= minColNeeded; colCount--) {
      const locoCount = route.length - colCount;
      if (locoCount >= minLocos && hand.locomotive >= locoCount) {
        options.push({
          payColor: col,
          locoCount,
          colorCount: colCount,
          label: `${colCount}× ${col} + ${locoCount}× lok.`,
        });
      }
    }
  }

  // Also allow paying purely with locomotives
  if (hand.locomotive >= route.length) {
    options.push({
      payColor: null,
      locoCount: route.length,
      colorCount: 0,
      label: `${route.length}× lokomotywa`,
    });
  }

  return options;
}

/** Returns valid payment options for building a train station (cost 1, 2, or 3 identical cards). */
export function getStationPaymentOptions(
  stationsBuiltSoFar: number,
  hand: TtrHand,
): Array<{ payColor: TtrTrainColor | null; locoCount: number; colorCount: number }> {
  const cost = stationsBuiltSoFar + 1; // 1 for 1st, 2 for 2nd, 3 for 3rd
  if (cost > TTR_INITIAL_STATIONS) return [];
  const options: Array<{ payColor: TtrTrainColor | null; locoCount: number; colorCount: number }> = [];

  for (const col of TTR_TRAIN_COLORS) {
    const have = hand[col];
    if (have + hand.locomotive < cost) continue;
    const maxCol = Math.min(have, cost);
    for (let cc = maxCol; cc >= 1; cc--) {
      const lc = cost - cc;
      if (hand.locomotive >= lc) {
        options.push({ payColor: col, locoCount: lc, colorCount: cc });
      }
    }
  }
  if (hand.locomotive >= cost) {
    options.push({ payColor: null, locoCount: cost, colorCount: 0 });
  }
  return options;
}

/** Connectivity check between two cities using a set of owned route IDs. */
export function areCitiesConnected(
  routeIds: string[],
  cityA: string,
  cityB: string,
): boolean {
  if (cityA === cityB) return true;
  const adj = new Map<string, string[]>();
  for (const rId of routeIds) {
    const r = TTR_ROUTE_BY_ID[rId];
    if (!r) continue;
    if (!adj.has(r.from)) adj.set(r.from, []);
    if (!adj.has(r.to)) adj.set(r.to, []);
    adj.get(r.from)!.push(r.to);
    adj.get(r.to)!.push(r.from);
  }
  const visited = new Set<string>([cityA]);
  const queue: string[] = [cityA];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === cityB) return true;
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

/**
 * Exact European Express Longest Continuous Path DFS (official rule: Stations do NOT count!).
 */
export function computeEuropeanExpressLength(
  claimedRoutes: Record<string, string>,
  playerId: string,
): number {
  const playerRoutes = TTR_ROUTES.filter((r) => claimedRoutes[r.id] === playerId);
  if (playerRoutes.length === 0) return 0;

  const adj = new Map<string, TtrRoute[]>();
  for (const r of playerRoutes) {
    if (!adj.has(r.from)) adj.set(r.from, []);
    if (!adj.has(r.to)) adj.set(r.to, []);
    adj.get(r.from)!.push(r);
    adj.get(r.to)!.push(r);
  }

  let best = 0;
  const used = new Set<string>();

  const dfs = (city: string, length: number) => {
    if (length > best) best = length;
    for (const r of adj.get(city) ?? []) {
      if (used.has(r.id)) continue;
      const next = r.from === city ? r.to : r.from;
      used.add(r.id);
      dfs(next, length + r.length);
      used.delete(r.id);
    }
  };

  for (const city of adj.keys()) {
    dfs(city, 0);
  }
  return best;
}

/**
 * Exact end-game Station Solver:
 * Each built station in a city allows borrowing ONE adjacent claimed opponent route
 * for evaluating Destination Tickets (without adding route points or European Express length).
 * Tries every valid combination (max 3 stations) to maximize ticket points!
 */
export function evaluatePlayerTicketsWithStations(
  claimedRoutes: Record<string, string>,
  stations: Record<string, string>,
  playerId: string,
  tickets: TtrTicket[],
): { details: TtrTicketScoreDetail[]; ticketPointsNet: number } {
  const ownRouteIds = Object.entries(claimedRoutes)
    .filter(([, owner]) => owner === playerId)
    .map(([id]) => id);

  const ownSet = new Set(ownRouteIds);

  // Baseline without stations
  const baseCompleted = new Set<string>();
  for (const t of tickets) {
    if (areCitiesConnected(ownRouteIds, t.from, t.to)) {
      baseCompleted.add(t.id);
    }
  }

  const stationCities = Object.entries(stations)
    .filter(([, owner]) => owner === playerId)
    .map(([cityId]) => cityId);

  // Candidate adjacent opponent routes per station city
  const stationChoices: Array<Array<string | null>> = stationCities.map((cId) => {
    const adjOpponentRoutes = TTR_ROUTES.filter(
      (r) =>
        (r.from === cId || r.to === cId) &&
        claimedRoutes[r.id] &&
        !ownSet.has(r.id),
    ).map((r) => r.id);
    return adjOpponentRoutes.length > 0 ? [null, ...adjOpponentRoutes] : [null];
  });

  let bestScore = -9999;
  let bestBorrowed: string[] = [];

  const search = (idx: number, chosen: string[]) => {
    if (idx === stationChoices.length) {
      const combined = [...ownRouteIds, ...chosen];
      let net = 0;
      for (const t of tickets) {
        net += areCitiesConnected(combined, t.from, t.to) ? t.points : -t.points;
      }
      if (net > bestScore) {
        bestScore = net;
        bestBorrowed = [...chosen];
      }
      return;
    }

    for (const opt of stationChoices[idx]) {
      if (opt === null) {
        search(idx + 1, chosen);
      } else {
        chosen.push(opt);
        search(idx + 1, chosen);
        chosen.pop();
      }
    }
  };

  search(0, []);

  const finalRoutes = [...ownRouteIds, ...bestBorrowed];
  let ticketPointsNet = 0;
  const details: TtrTicketScoreDetail[] = tickets.map((ticket) => {
    const completed = areCitiesConnected(finalRoutes, ticket.from, ticket.to);
    ticketPointsNet += completed ? ticket.points : -ticket.points;
    return {
      ticket,
      completed,
      viaStation: completed && !baseCompleted.has(ticket.id),
    };
  });

  return { details, ticketPointsNet };
}

export function computeRoutePoints(claimedRoutes: Record<string, string>, playerId: string): number {
  let pts = 0;
  for (const [rId, owner] of Object.entries(claimedRoutes)) {
    if (owner !== playerId) continue;
    const r = TTR_ROUTE_BY_ID[rId];
    if (r) pts += TTR_ROUTE_POINTS[r.length] ?? r.length;
  }
  return pts;
}

export function computeUnusedStationBonus(stationsRemaining: number): number {
  return stationsRemaining * TTR_STATION_BONUS;
}

/** Simple BFS shortest path for Bot AI (returns list of unclaimed route IDs to target). */
export function findBestPathForTicket(
  claimedRoutes: Record<string, string>,
  playerId: string,
  playerCount: number,
  from: string,
  to: string,
): { routeIds: string[]; totalCost: number } | null {
  const dist = new Map<string, number>();
  const prev = new Map<string, { city: string; routeId: string }>();
  const visited = new Set<string>();
  const nodes = new Set<string>([from, to]);

  for (const r of TTR_ROUTES) {
    nodes.add(r.from);
    nodes.add(r.to);
  }
  for (const n of nodes) dist.set(n, Infinity);
  dist.set(from, 0);

  while (visited.size < nodes.size) {
    let cur: string | null = null;
    let bestD = Infinity;
    for (const [n, d] of dist.entries()) {
      if (!visited.has(n) && d < bestD) {
        bestD = d;
        cur = n;
      }
    }
    if (!cur || bestD === Infinity) break;
    if (cur === to) break;
    visited.add(cur);

    for (const r of TTR_ROUTES) {
      if (r.from !== cur && r.to !== cur) continue;
      const ownedByMe = claimedRoutes[r.id] === playerId;
      const available = canClaimRouteLocation(r, claimedRoutes, playerId, playerCount);
      if (!ownedByMe && !available) continue;
      const next = r.from === cur ? r.to : r.from;
      const stepCost = ownedByMe ? 0 : r.length + (r.isTunnel ? 0.8 : 0) + r.ferries * 0.9;
      const alt = bestD + stepCost;
      if (alt < (dist.get(next) ?? Infinity)) {
        dist.set(next, alt);
        prev.set(next, { city: cur, routeId: r.id });
      }
    }
  }

  if ((dist.get(to) ?? Infinity) === Infinity) return null;
  const routeIds: string[] = [];
  let walk = to;
  while (walk !== from) {
    const step = prev.get(walk);
    if (!step) break;
    if (!claimedRoutes[step.routeId]) routeIds.push(step.routeId);
    walk = step.city;
  }
  return { routeIds, totalCost: dist.get(to) ?? 999 };
}
