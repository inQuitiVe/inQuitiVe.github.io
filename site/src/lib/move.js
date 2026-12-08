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
