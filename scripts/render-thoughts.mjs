// Renders the ten thought-bubble pictures as two comparison sheets: the committed ones beside the working tree's,
// at the size a desktop shows them and at the size a phone does.
// Run from the repo root: node scripts/render-thoughts.mjs   (starts its own static servers on :8141 and :8142)
// Writes test-results/thoughts/desktop.png and phone.png.
import { chromium } from '@playwright/test';
import { spawn, execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const IDS = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout', 'auto', 'bist', 'fpga'];
const NAMES = { arch: 'Architecture', rtl: 'RTL', verif: 'Verification', syn: 'Synthesis', pnr: 'Place & Route', signoff: 'Sign-off', tapeout: 'Tape-out', auto: 'Automation', bist: 'BIST', fpga: 'FPGA' };
const OUT = 'test-results/thoughts';
// a page of the site's own, so the import map and the fonts are the site's
const PAGE = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="styles.css">
<script type="importmap">{ "imports": { "three": "./vendor/three/three.module.min.js", "three/addons/": "./vendor/three/addons/" } }</script><body>`;

const old = mkdtempSync(join(tmpdir(), 'thoughts-'));
execSync(`git archive HEAD site | tar -x -C "${old}"`);
const serve = (port, dir) => spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
const servers = [serve(8141, 'site'), serve(8142, join(old, 'site'))];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  async function pictures(port) {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    await page.route(`${base}/__thoughts.html`, r => r.fulfill({ contentType: 'text/html', body: PAGE }));
    await page.goto(`${base}/__thoughts.html`);
    return page.evaluate(async ids => {
      await Promise.all(['500', '700'].map(w => document.fonts.load(`${w} 24px "IBM Plex Mono"`)));
      const { thoughtTexture } = await import('./src/world/textures.js');
      return Object.fromEntries(ids.map(id => [id, thoughtTexture(id).image.toDataURL()]));
    }, IDS);
  }
  const now = await pictures(8141), was = await pictures(8142);
  mkdirSync(OUT, { recursive: true });
  // width: how wide the bubble is on that screen (lib/bubble.js: 260 px at most on a desktop; about 135 on a phone)
  for (const [name, width, cols] of [['desktop', 260, 2], ['phone', 135, 5]]) {
    const cell = id => `<figure><figcaption>${NAMES[id]}</figcaption><div><img src="${was[id]}"><img src="${now[id]}"></div></figure>`;
    await page.setContent(`<style>
      body { margin: 0; background: #e8e0d3; font: 600 13px system-ui; color: #2a2e33; }
      main { display: grid; grid-template-columns: repeat(${cols}, max-content); gap: 18px 26px; padding: 20px; width: max-content; }
      h1 { grid-column: 1 / -1; margin: 0; font-size: 15px; } h1 span { font-weight: 400; }
      figure { margin: 0; } figcaption { margin-bottom: 4px; } figure div { display: flex; gap: 8px; }
      img { width: ${width}px; display: block; }
    </style><main><h1>${name}: ${width} px wide <span>— in each pair, left is live now, right is the new one</span></h1>${IDS.map(cell).join('')}</main>`);
    await page.locator('main').screenshot({ path: `${OUT}/${name}.png` });
    console.log(`${OUT}/${name}.png`);
  }
} finally {
  await browser.close();
  servers.forEach(s => s.kill());
  rmSync(old, { recursive: true, force: true });
}
