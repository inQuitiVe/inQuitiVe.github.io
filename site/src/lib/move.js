// Free walking (WASD / click) with blocking against station footprints and the die edge.
export const PERSON_R = 0.5;

function axisStep(pos, axis, delta, rects, lo, hi) {
  const other = axis === 'x' ? 'z' : 'x';
  let next = pos[axis] + delta;
  for (const r of rects) {
    const [a0, a1, b0, b1] = axis === 'x' ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1];
    if (pos[other] <= b0 - PERSON_R || pos[other] >= b1 + PERSON_R) continue;
    if (delta > 0 && pos[axis] <= a0 - PERSON_R && next > a0 - PERSON_R) next = a0 - PERSON_R;
    if (delta < 0 && pos[axis] >= a1 + PERSON_R && next < a1 + PERSON_R) next = a1 + PERSON_R;
  }
  return Math.min(hi - PERSON_R, Math.max(lo + PERSON_R, next));
}

export function stepFree(pos, dir, dist, rects, bounds) {
  const x = axisStep(pos, 'x', dir.x * dist, rects, bounds.x0, bounds.x1);
  const z = axisStep({ x, z: pos.z }, 'z', dir.z * dist, rects, bounds.z0, bounds.z1);
  return { x, z };
}

// ---- click-to-walk: a way round the buildings ----
const CLEAR = PERSON_R + 0.3; // corner waypoints stand this far off a footprint
const grow = (r, m) => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m });
const inside = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// does the segment a→b pass through the inside of r? Touching an edge or a corner does not count.
function cuts(a, b, r) {
  const dx = b.x - a.x, dz = b.z - a.z;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, a.x - r.x0], [dx, r.x1 - a.x], [-dz, a.z - r.z0], [dz, r.z1 - a.z]]) {
    if (p === 0) { if (q <= 0) return false; continue; }
    if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
  }
  return t1 - t0 > 1e-9;
}

// The points of a walk from `from` to `to` that passes through no footprint (grown by the walker's radius, as
// stepFree blocks them): straight if nothing is in the way, otherwise the shortest way round by the footprints'
// corners. A target inside a footprint or off the die is moved to the nearest spot the walker can stand on.
export function planWalk(from, to, rects, bounds) {
  const walls = rects.map(r => grow(r, PERSON_R)).filter(w => !inside(from, w));
  let goal = { x: clamp(to.x, bounds.x0 + PERSON_R, bounds.x1 - PERSON_R), z: clamp(to.z, bounds.z0 + PERSON_R, bounds.z1 - PERSON_R) };
  for (const w of walls) {
    if (!inside(goal, w)) continue;
    const [, axis, v] = [[goal.x - w.x0, 'x', w.x0], [w.x1 - goal.x, 'x', w.x1], [goal.z - w.z0, 'z', w.z0], [w.z1 - goal.z, 'z', w.z1]].sort((a, b) => a[0] - b[0])[0];
    goal = { ...goal, [axis]: v };
  }
  const clear = (a, b) => !walls.some(w => cuts(a, b, w));
  if (clear(from, goal)) return [from, goal];
  const nodes = [from, goal];
  for (const r of rects) {
    const c = grow(r, CLEAR);
    for (const x of [c.x0, c.x1]) for (const z of [c.z0, c.z1]) {
      const p = { x, z };
      const onDie = x >= bounds.x0 + PERSON_R && x <= bounds.x1 - PERSON_R && z >= bounds.z0 + PERSON_R && z <= bounds.z1 - PERSON_R;
      if (onDie && !walls.some(w => inside(p, w))) nodes.push(p);
    }
  }
  // Dijkstra over the corners; an edge exists where the straight line between two points is clear
  const n = nodes.length, dist = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false);
  dist[0] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || u === 1) break;
    done[u] = true;
    for (let v = 0; v < n; v++) {
      if (done[v]) continue;
      const d = dist[u] + Math.hypot(nodes[v].x - nodes[u].x, nodes[v].z - nodes[u].z);
      if (d < dist[v] && clear(nodes[u], nodes[v])) { dist[v] = d; prev[v] = u; }
    }
  }
  if (dist[1] === Infinity) return [from]; // walled in: stay put rather than walk through a building
  const path = [];
  for (let i = 1; i >= 0; i = prev[i]) path.unshift(nodes[i]);
  return path;
}
