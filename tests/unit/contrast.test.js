import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// :root custom properties from the shared stylesheet
const root = readFileSync(new URL('../../site/styles.css', import.meta.url), 'utf8').match(/:root\s*{([^}]*)}/)[1];
const v = Object.fromEntries([...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));

const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = hex => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('text colours meet WCAG AA on panel and background', () => {
  for (const fg of ['--ink', '--muted']) for (const bg of ['--panel', '--bg'])
    assert.ok(contrast(v[fg], v[bg]) >= 4.5, `${fg} on ${bg}: ${contrast(v[fg], v[bg]).toFixed(2)}`);
});

test('on the 3D page, text meets WCAG AA on its panels and the page colour is the scene\'s own background', () => {
  const css = readFileSync(new URL('../../site/styles.css', import.meta.url), 'utf8');
  const world = Object.fromEntries([...css.match(/\.world\s*{([^}]*)}/)[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  assert.deepEqual(Object.keys(world).sort(), ['--bg', '--chip-bg', '--panel', '--sun']);
  const w = { ...v, ...world };
  for (const fg of ['--ink', '--muted']) for (const bg of ['--panel', '--chip-bg'])
    assert.ok(contrast(w[fg], w[bg]) >= 4.5, `${fg} on ${bg}: ${contrast(w[fg], w[bg]).toFixed(2)}`);
  assert.ok(contrast(w['--ink'], w['--sun']) >= 4.5, `ink on the main button: ${contrast(w['--ink'], w['--sun']).toFixed(2)}`);
  const kit = readFileSync(new URL('../../site/src/world/kit.js', import.meta.url), 'utf8');
  assert.equal(w['--bg'], `#${kit.match(/\bbg:\s*0x([0-9a-f]{6})/)[1]}`);
});
