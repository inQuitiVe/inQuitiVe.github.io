// Renders the stills the site ships: the loading poster (a wide one, and an upright one for phones) and the
// link-preview (Open Graph) image.
// Run from the repo root: node scripts/render-stills.mjs   (starts its own static server on :8126)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const PORT = 8126, URL = `http://127.0.0.1:${PORT}/?test=1`;
const POSTER_MAX = 150_000;

// -u so that "Serving HTTP …" arrives as soon as the port is ours. A server that cannot have the port exits instead, and
// then nothing is photographed: whatever holds the port may be serving another checkout.
const server = spawn('python3', ['-u', '-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'site'], { stdio: ['ignore', 'pipe', 'ignore'] });
const gone = () => new Error(`the static server on :${PORT} has exited (is the port taken?)`);
await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('exit', () => reject(gone())); });
// drawn on the GPU, as the tests are (CHIPFLOW_GL=swiftshader draws on the CPU instead: there the wide poster's screenshot
// can outlast Playwright's 30 s)
const SOFT = process.env.CHIPFLOW_GL === 'swiftshader';
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
const browser = await chromium.launch({ args: SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : GPU });
try {
  async function overview(width, height, hide, scale = 1) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.goto(URL);
    await page.waitForFunction(() => window.__chipflow);
    await page.evaluate(() => window.__chipflow.ready);
    await page.addStyleTag({ content: `${hide} { display: none !important; } #app { transition: none !important; }` });
    await page.waitForTimeout(1500); // let the camera settle and the labels lay out (on the GPU, 600 ms left a band of table round the link preview)
    return page;
  }

  // poster: the bare overview (the real nav, stepper and landing card are drawn on top of it while the 3D view
  // loads). No station labels either: on a phone the still is cropped, and half a label reads as a mistake.
  // The upright one is for phones (the stylesheet picks it by the screen's shape): there the wide still would be cropped
  // to its middle, and the die would jump in size as the 3D view took over.
  const BARE = 'nav.top, #stepper, #intro, #toast, .labels';
  let page;
  for (const [name, width, height, scale] of [['poster.webp', 1440, 860, 1], ['poster-portrait.webp', 390, 844, 2]]) {
    page = await overview(width, height, BARE, scale);
    const png = await page.screenshot({ type: 'png' });
    // encode WebP in the browser itself, stepping quality down until it fits the budget
    const webp = await page.evaluate(async ({ b64, max }) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      for (let q = 0.85; q >= 0.3; q -= 0.05) {
        const blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
        if (blob.size <= max || q - 0.05 < 0.3) return { q, bytes: [...new Uint8Array(await blob.arrayBuffer())] };
      }
    }, { b64: png.toString('base64'), max: POSTER_MAX });
    writeFileSync(`site/assets/${name}`, Buffer.from(webp.bytes));
    console.log(`${name}  ${webp.bytes.length} bytes (quality ${webp.q.toFixed(2)})`);
    await page.close();
  }

  // link preview: the landing screen as a visitor first sees it, name card included
  page = await overview(1200, 630, '#stepper, #toast');
  writeFileSync('site/assets/og.png', await page.screenshot({ type: 'png' }));
  console.log('og.png       1200×630');
  await page.close();

  if (server.exitCode !== null || server.signalCode !== null) throw gone();
} finally {
  await browser.close();
  server.kill();
}
