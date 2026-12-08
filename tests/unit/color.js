// Test helpers: CIE76 colour difference and WCAG contrast ratio for #rrggbb colours.
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const linear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function lab(hex) {
  const [r, g, b] = channels(hex).map(linear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

// how far a colour is from grey (CIELAB chroma): a vivid primary is 70 or more, a Morandi tone well under 45
export const chroma = hex => Math.hypot(...lab(hex).slice(1));
export const lightness = hex => lab(hex)[0];

export function deltaE76(a, b) {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

const luminance = hex => { const [r, g, b] = channels(hex).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export function contrast(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
}
