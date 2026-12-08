import { test, expect } from '@playwright/test';

export const BASE = `http://127.0.0.1:${process.env.CHIPFLOW_PORT ?? '8124'}`;

export async function open(page, hash = '') {
  await page.goto(`/?test=1${hash}`);
  await page.waitForFunction(() => window.__chipflow);
  await page.evaluate(() => window.__chipflow.ready);
  await page.evaluate(() => window.__chipflow.setSpeed?.(8));
  // Tests run on a software renderer, where the picture's resolution sets the frame time: at half resolution frames
  // take about half as long, which keeps walks and demo timings inside their limits. Nothing here reads pixels.
  await page.evaluate(() => window.__chipflow.renderer?.setPixelRatio(0.5));
}

export async function expectLabelsInViewport(page, n) {
  const labels = page.locator('.lbl[data-stage]');
  await expect(labels).toHaveCount(n);
  const vp = page.viewportSize();
  const boxes = await labels.evaluateAll(els => els.map(e => {
    const r = e.getBoundingClientRect();
    return { id: e.dataset.stage, l: r.left, t: r.top, r: r.right, b: r.bottom };
  }));
  for (const b of boxes) {
    expect(b.l, `${b.id} left`).toBeGreaterThanOrEqual(0);
    expect(b.t, `${b.id} top`).toBeGreaterThanOrEqual(0);
    expect(b.r, `${b.id} right`).toBeLessThanOrEqual(vp.width);
    expect(b.b, `${b.id} bottom`).toBeLessThanOrEqual(vp.height);
  }
}

export async function shot(page, name) {
  await page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` });
}
