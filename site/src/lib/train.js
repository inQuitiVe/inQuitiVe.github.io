// The timetable of a line's train. Pure: where the train is at a time, from the distances of the line's stops.
// One train to a line. It appears at a stop, waits, runs to the next and calls there, and so on to the end of its
// run. It never turns back. Round the whole line it then starts again from the first stop; on a single leg it stays
// at the stop it was sent to.
export const TRAIN = {
  wait: 0.7,     // seconds at the stop it sets off from
  dwell: 0.9,    // seconds at each stop on the way
  speed: 16,     // units a second between stops
  minLeg: 0.7,   // a short hop still takes this long
  hold: 1.6,     // seconds at the last stop before the run starts again
  fade: 0.3,     // seconds to appear, and to go before the next run
};
const ease = u => u * u * (3 - 2 * u);

// ds: the distance of every stop along the line, ascending. The run goes from stop `from` to stop `to`.
// Returns { d: distance along the line, stop: index of the stop it stands at or null between stops, show: 0..1 }.
export function trainAt(ds, t, { from = 0, to = ds.length - 1, loop = true } = {}) {
  const legs = [];
  for (let k = from; k < to; k++) legs.push(Math.max(TRAIN.minLeg, (ds[k + 1] - ds[k]) / TRAIN.speed));
  const total = TRAIN.wait + legs.reduce((a, b) => a + b, 0) + Math.max(0, legs.length - 1) * TRAIN.dwell + TRAIN.hold;
  let u = loop && legs.length ? t % total : t;
  const show = Math.max(0, Math.min(1, u / TRAIN.fade, loop && legs.length ? (total - u) / TRAIN.fade : 1));
  if (u < TRAIN.wait) return { d: ds[from], stop: from, show };
  u -= TRAIN.wait;
  for (let k = 0; k < legs.length; k++) {
    const a = ds[from + k], b = ds[from + k + 1];
    if (u < legs[k]) return { d: a + (b - a) * ease(u / legs[k]), stop: null, show };
    u -= legs[k];
    if (k === legs.length - 1) break;
    if (u < TRAIN.dwell) return { d: b, stop: from + k + 1, show };
    u -= TRAIN.dwell;
  }
  return { d: ds[to], stop: to, show };
}

// Which run the train makes. ids: the line's stops in order. leg: { from, to } stage ids when the walker is following
// the line from one stop to the next; without one the train goes round the whole line. With reduced motion it does
// not run at all: it stands where it would have ended up.
export function trainRun(ids, leg = null, reduced = false) {
  const to = leg ? ids.indexOf(leg.to) : -1, from = leg ? ids.indexOf(leg.from) : -1;
  if (to < 0) return reduced ? { from: 0, to: 0, loop: false } : { from: 0, to: ids.length - 1, loop: true };
  return { from: !reduced && from >= 0 && from < to ? from : to, to, loop: false };
}
