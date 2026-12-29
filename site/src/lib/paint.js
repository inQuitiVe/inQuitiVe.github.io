// Colour rules that need no three.js, so they can be tested alone. Numbers are 0xRRGGBB.

// a to b, k of the way; k = 0 gives a
export const mix = (a, b, k) =>
  [16, 8, 0].reduce((out, s) => out | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);

const hex = css => parseInt(css.slice(1), 16);

// a station's building is near white, so its stage colour reads from the roof
export function stationPaint(stage) {
  const c = hex(stage);
  return {
    bld: mix(c, 0xffffff, 0.95),
    bld2: mix(c, 0xcfd3d6, 0.78),
    roof: mix(c, 0xffffff, 0.06),
    plot: mix(c, 0xe6e7e6, 0.9),
  };
}

// greyed, so the lanes step back; 48% keeps the closest two projects apart
export const laneColor = project => mix(hex(project), 0x7b828a, 0.48);
