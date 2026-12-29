import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('first load ≤ 1.5 MB, draw calls and triangles bounded', async ({ page }) => {
  // uncompressed sizes from Content-Length: an upper bound on what the host sends once it compresses text
  let bytes = 0; page.on('response', r => { bytes += Number(r.headers()['content-length'] ?? 0); });
  await open(page); await page.waitForLoadState('networkidle');
  expect(bytes).toBeGreaterThan(600_000);            // three.js alone is larger: proves the count is real
  expect(bytes).toBeLessThanOrEqual(1_500_000);
  const info = await page.evaluate(() => __chipflow.renderer.info.render);
  expect(info.calls).toBeLessThanOrEqual(400); expect(info.triangles).toBeLessThanOrEqual(400_000);
});
test('meta and OG tags present', async ({ page }) => { await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/); });
test('a still of the overview stands in until the 3D view is ready, then goes', async ({ page }) => {
  await page.route('**/src/main.js', r => r.abort());                 // the 3D view never arrives
  await page.goto('/');
  // the still is what shows there: nothing is drawn over it (it takes no pointer itself, so it is looked at directly)
  await expect.poll(() => page.evaluate(() => {
    const el = document.elementFromPoint(40, 100), p = document.querySelector('.poster'), r = p.getBoundingClientRect();   // clear of the nav, the name card (taller on a phone) and the stepper
    const bare = el === document.body || el === document.documentElement || el?.id === 'app';
    return `${bare} ${getComputedStyle(p).visibility} ${r.left <= 40 && r.top <= 100 && r.right >= 40 && r.bottom >= 100} ${/assets\/poster(-portrait)?\.webp/.test(getComputedStyle(p).backgroundImage)}`;
  })).toBe('true visible true true');
  // The still is framed like the overview it stands in for: it fills the screen nearly whole. (A wide still on a
  // phone would be cropped to its middle, and the die would jump in size as the 3D view took over.)
  const shown = await page.evaluate(async () => {
    const img = new Image(); img.src = getComputedStyle(document.querySelector('.poster')).backgroundImage.slice(5, -2); await img.decode();
    const k = Math.max(innerWidth / img.naturalWidth, innerHeight / img.naturalHeight); // background-size: cover
    return (innerWidth / k / img.naturalWidth) * (innerHeight / k / img.naturalHeight);
  });
  expect(shown).toBeGreaterThan(0.9);
  await page.unroute('**/src/main.js');
  await open(page);
  await expect(page.locator('.poster')).toBeHidden();
});

// Eric, 2026-12-09: on a desktop the picture still jumped on a reload. The still was stretched to fill the window, which
// matches the overview only in a window shaped like the one it was rendered in (1440 × 860): in a wider or a squarer
// one the die in it was up to a fifth bigger than the die the 3D view then drew.
test('the still stands where the 3D view will draw the die, whatever the shape of the window', async ({ page }) => {
  test.skip(page.viewportSize().width <= 720, 'upright screens have a still of their own, framed for them');
  test.setTimeout(180000);
  const corners = () => page.evaluate(() => [[-40, -34], [40, -34], [-40, 35.5], [40, 35.5]].map(([x, z]) => __chipflow.toScreen(x, 0, z)));   // road.bounds
  await page.setViewportSize({ width: 1440, height: 860 }); await open(page);
  const held = await corners();   // what the still holds: the overview as it is drawn at 1440 × 860
  for (const [width, height] of [[1512, 830], [1728, 990], [1920, 960], [1100, 900], [1280, 760]]) {
    await page.setViewportSize({ width, height }); await open(page);
    const drawn = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.poster')).backgroundSize; return s === 'cover' ? Math.max(innerWidth, innerHeight * 1440 / 860) : parseFloat(s); });
    const k = drawn / 1440, live = await corners();
    held.forEach((p, i) => {   // the still is centred in the window
      expect(Math.abs(width / 2 + (p.x - 720) * k - live[i].x), `${width} × ${height}, corner ${i}, across`).toBeLessThan(16);
      expect(Math.abs(height / 2 + (p.y - 430) * k - live[i].y), `${width} × ${height}, corner ${i}, down`).toBeLessThan(16);
    });
  }
});

// Linking a shader holds the page until it is done when the page asks for the result at once, which is what drawing
// with a new material does: one material after another, each waiting its turn. Handed over all together before the
// first frame, the driver builds them side by side while the page goes on starting up.
// The environment the metal reflects is filtered once before that, by a step that links programs of its own, draws with
// them and throws them away: they are counted apart, up to the mark that ends the step, and the scene's count starts there.
test('the opening scene\'s shaders are all linked before the first frame is drawn', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = window.__links = { env: null, before: 0, after: 0, drawn: false }, P = WebGL2RenderingContext.prototype;
    const link = P.linkProgram; P.linkProgram = function (...a) { seen[seen.drawn ? 'after' : 'before']++; return link.apply(this, a); };
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = P[k]; P[k] = function (...a) { seen.drawn = true; return f.apply(this, a); }; }
    const mark = performance.mark; performance.mark = function (name, ...a) {
      if (name === 'chipflow-env-end') Object.assign(seen, { env: seen.before + seen.after, before: 0, after: 0, drawn: false });
      return mark.call(this, name, ...a);
    };
  });
  await open(page);
  const { env, before, after, programs } = await page.evaluate(() => ({ ...window.__links, programs: __chipflow.renderer.info.programs.length }));
  expect(env, 'the chipflow-env-end mark was never made').not.toBeNull();
  expect(env).toBeLessThanOrEqual(5);             // the filtering step's own, gone from the renderer by now
  expect(before + after).toBe(programs);          // the count is real: every program the renderer holds was seen being linked
  // what is left for the first frame is the shadow pass's own three, built as it first runs: one before it draws anything, two after
  expect(after).toBeLessThanOrEqual(2);
});
