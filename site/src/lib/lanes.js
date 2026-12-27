// Arc-length ranges of each project's lane along the main road and the FPGA spur.
// The lanes run on the right of travel. Where the spur leaves on that same side, a lane at offset `off` meets its
// own lane on the spur `off` short of the junction, and turns up it there.
import { PROJECTS } from '../../data.js';
import { FLOW, laneProjects, stagesOfProject } from './content.js';
import { ROAD_HALF, offsetPoint } from './path.js';
import { footprintRect } from './layout.js';

const cross = (a, b) => a.x * b.z - a.z * b.x;
// does the spur leave the main road on its right, the side the lanes run on?
export const spurOnLaneSide = (road, id) => cross(road.main.tangentAt(road.join[id]), road[id].tangentAt(0)) > 0;

export function laneRanges(road, projectId, off = 0) {
  if (!laneProjects().some(p => p.id === projectId) || PROJECTS[projectId].side === 'left') return { main: null, spur: null };
  const { lane, fpga } = PROJECTS[projectId];
  const turn = spurOnLaneSide(road, 'fpga') ? off : 0;
  let main = null;
  if (lane.length) {
    const s0 = road.stationAt[lane[0]].s;
    let s1 = road.stationAt[lane[lane.length - 1]].s;
    if (fpga) s1 = Math.max(s1, road.join.fpga - turn);
    main = [s0, s1];
  }
  return { main, spur: fpga ? [turn, road.fpga.length] : null };
}

// How far from the road's centre a lane on its left runs: in the strip between the road's edge and the buildings.
// The strip holds one lane. A second one over the same stretch runs on the road, just inside its edge line.
export const LEFT = ROAD_HALF + 0.3, LEFT_IN = ROAD_HALF - 0.3;
const leftSpan = id => { const ids = stagesOfProject(id); return [FLOW.indexOf(ids[0]), FLOW.indexOf(ids[ids.length - 1])]; };
// the offset of a left lane: the strip, unless a left lane earlier in the data runs over some of the same stretch
function leftOffset(projectId) {
  const [a, b] = leftSpan(projectId), ids = laneProjects().map(p => p.id).filter(id => PROJECTS[id].side === 'left');
  const before = ids.slice(0, ids.indexOf(projectId)).filter(id => { const [c, d] = leftSpan(id); return a < d && c < b; });
  return before.length ? LEFT_IN : LEFT;
}

// The lane of a project that keeps to the left of the road (`side: 'left'`): the pieces in the order they are
// travelled, each { track, s0, s1, off } (s runs from s0 to s1; off is the signed offset from that track, right
// positive), and the point of the stop marker at each of its stops. Its first and last stop may be branches that
// leave the road on the left: the lane comes down the first and goes up the last, turning where the two lanes meet. A branch
// between them is gone up and come back down.
export function leftLane(road, projectId) {
  if (PROJECTS[projectId]?.side !== 'left') return { pieces: [], stops: [] };
  const ids = stagesOfProject(projectId), first = ids[0], last = ids[ids.length - 1];
  const onSpur = id => road.stationAt[id].track !== 'main', L = leftOffset(projectId);
  const pieces = [], stops = [];
  if (onSpur(first)) pieces.push({ track: first, s0: road[first].length, s1: L, off: L });
  let at = onSpur(first) ? road.join[first] + L : road.stationAt[first].s;   // where along the road the lane has got to
  const along = to => { pieces.push({ track: 'main', s0: at, s1: to, off: -L }); at = to; };
  for (const id of ids) {
    if (!onSpur(id)) { if (id === last) along(road.stationAt[id].s); stops.push(offsetPoint(road.main, road.stationAt[id].s, -L)); continue; }
    stops.push(offsetPoint(road[id], road[id].length, id === first ? L : -L));
    if (id === first) continue;
    along(road.join[id] - L);
    pieces.push({ track: id, s0: L, s1: road[id].length, off: -L });
    // a branch on the way is left the way it was entered; `back` marks the second run over the same ground
    if (id !== last) pieces.push({ track: id, s0: road[id].length, s1: L, off: -L, back: true });
  }
  return { pieces, stops };
}

// A line as one route: every stop of the project in flow order on one unbroken path, the way its train runs.
// pieces: { track, s0, s1, off } in the order travelled (s runs from s0 to s1, so a piece can run against its track);
// stops: { id, d } with d the distance along the route; length: the whole route. null for a project with no lane.
// A line through the FPGA branch goes up the branch, and comes back down it to carry on along the road.
export function lineRoute(road, projectId, off = 0) {
  if (!laneProjects().some(p => p.id === projectId)) return null;
  let pieces = leftLane(road, projectId).pieces;
  if (!pieces.length) {
    const { main, spur } = laneRanges(road, projectId, off);
    const up = spur && { track: 'fpga', s0: spur[0], s1: spur[1], off };
    const foot = road.join.fpga - (spurOnLaneSide(road, 'fpga') ? off : 0);
    if (!main) pieces = [up];
    else if (!spur) pieces = [{ track: 'main', s0: main[0], s1: main[1], off }];
    else {
      pieces = [{ track: 'main', s0: main[0], s1: foot, off }, up];
      if (main[1] > foot + 1e-6) pieces.push({ track: 'fpga', s0: spur[1], s1: spur[0], off }, { track: 'main', s0: foot, s1: main[1], off });
    }
  }
  let length = 0;
  const starts = pieces.map(q => { const d = length; length += Math.abs(q.s1 - q.s0); return d; });
  const stops = [];
  let from = 0;   // a stop is looked for from the piece of the stop before it: the route never turns back
  for (const id of stagesOfProject(projectId)) {
    const { track, s } = road.stationAt[id];
    for (let k = from; k < pieces.length; k++) {
      const q = pieces[k];
      if (q.track !== track || s < Math.min(q.s0, q.s1) - 1e-6 || s > Math.max(q.s0, q.s1) + 1e-6) continue;
      stops.push({ id, d: starts[k] + Math.abs(s - q.s0) }); from = k;
      break;
    }
  }
  return { pieces, stops, length };
}

// The point of a route at distance d along it, and the way a train faces there (a rotation about the vertical:
// 0 faces +z, a quarter turn faces +x).
export function routeAt(road, route, d) {
  let left = Math.min(route.length, Math.max(0, d)), q;
  for (const [k, piece] of route.pieces.entries()) {
    q = piece;
    const l = Math.abs(q.s1 - q.s0);
    if (left <= l || k === route.pieces.length - 1) break;   // the last piece takes whatever rounding left over
    left -= l;
  }
  const dir = Math.sign(q.s1 - q.s0) || 1, s = q.s0 + dir * Math.min(left, Math.abs(q.s1 - q.s0));
  const p = offsetPoint(road[q.track], s, q.off), t = road[q.track].tangentAt(s);
  return { x: p.x, z: p.z, heading: Math.atan2(t.x * dir, t.z * dir) };
}

// What ties the lines to a station: a straight trace under the stops there, across the lanes and on to the
// station's plot. Stops in line with each other share one trace; where the road lies between, the trace crosses it.
// routes are the lines' routes as drawn. → [{ id, from, to }], points in the ground plane.
export function stopTaps(road, routes, inside = 0.12) {
  const byStage = new Map(), out = [];
  for (const route of routes) for (const s of route.stops) { if (!byStage.has(s.id)) byStage.set(s.id, []); byStage.get(s.id).push(routeAt(road, route, s.d)); }
  for (const [id, qs] of byStage) {
    const a = road.stationAt[id], p0 = road[a.track].pointAt(a.s), r = footprintRect(road, id);
    const cx = (r.x0 + r.x1) / 2 - p0.x, cz = (r.z0 + r.z1) / 2 - p0.z;
    const n = Math.abs(cx) > Math.abs(cz) ? { x: Math.sign(cx), z: 0 } : { x: 0, z: Math.sign(cz) };   // towards the plot
    const rows = new Map();   // the stops by how far to the side of that line they are
    for (const q of qs) { const u = Math.round((n.x ? q.z : q.x) * 20); if (!rows.has(u)) rows.set(u, []); rows.get(u).push(q); }
    for (const row of rows.values()) {
      const t = q => q.x * n.x + q.z * n.z, from = row.reduce((m, q) => (t(q) < t(m) ? q : m)), last = row.reduce((m, q) => (t(q) > t(m) ? q : m));
      let reach = -1;   // how far past the stop nearest the plot the plot's edge is, if it lies straight ahead
      for (let d = 0; d < 12; d += 0.05) { const x = last.x + n.x * d, z = last.z + n.z * d; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { reach = d + inside; break; } }
      if (reach < 0) continue;
      const to = n.x ? { x: last.x + n.x * reach, z: from.z } : { x: from.x, z: last.z + n.z * reach };
      out.push({ id, from: { x: from.x, z: from.z }, to });
    }
  }
  return out;
}
