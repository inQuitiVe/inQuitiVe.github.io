import { test, expect } from '@playwright/test';

export const BASE = `http://127.0.0.1:${process.env.CHIPFLOW_PORT ?? '8124'}`;

export async function open(page, hash = '') {
  await page.goto(`/?test=1${hash}`);
  await page.waitForFunction(() => window.__chipflow);
  await page.evaluate(() => window.__chipflow.ready);
  await page.evaluate(() => window.__chipflow.setSpeed?.(8));
  // On a software renderer (CHIPFLOW_GL=swiftshader) the picture's resolution sets the frame time: at half resolution
  // frames take about half as long, which keeps walks and demo timings inside their limits. Nothing here reads pixels.
  await page.evaluate(() => window.__chipflow.renderer?.setPixelRatio(0.5));
}

// The picture is framed over the first frames after the page is ready, so the check is repeated until it holds
export const expectLabelsInViewport = (page, n) => expect(() => labelsInViewport(page, n)).toPass({ timeout: 10000 });
async function labelsInViewport(page, n) {
  const labels = page.locator('.lbl[data-stage]');
  await expect(labels).toHaveCount(n, { timeout: 1000 });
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

// the RGBA bytes of one part of the page as it is on screen, read from a screenshot
export async function pixels(page, clip) {
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async png => {
    const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return Array.from(g.getImageData(0, 0, c.width, c.height).data);
  }, png);
}

export async function shot(page, name) {
  await page.screenshot({ path: `test-results/shots/${test.info().project.name}-${name}.png` });
}
