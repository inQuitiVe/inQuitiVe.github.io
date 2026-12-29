// Takes pictures of the 3D page to judge its look by: the landing screen, the city, a station, the walker close up,
// the controls that float over the board, the walker off the road, a lit lane, the finale, and two on an upright phone.
// They go to test-results/look/ (not committed). Prints the colour of the corner of city.png, which is the backdrop as
// drawn, and what the overview costs to draw.
// Run from the repo root: node scripts/render-look.mjs   (starts its own static server on :8129)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 8129, URL = `http://127.0.0.1:${PORT}/?test=1`, OUT = 'test-results/look';
const DESKTOP = { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true };

mkdirSync(OUT, { recursive: true });
// -u so that "Serving HTTP …" arrives as soon as the port is ours. A server that cannot have the port exits instead, and
// then nothing is photographed: whatever holds the port may be serving another checkout.
const server = spawn('python3', ['-u', '-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'site'], { stdio: ['ignore', 'pipe', 'ignore'] });
const gone = () => new Error(`the static server on :${PORT} has exited (is the port taken?)`);
await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('exit', () => reject(gone())); });
// drawn on the GPU, as the tests are (CHIPFLOW_GL=swiftshader draws on the CPU instead)
const SOFT = process.env.CHIPFLOW_GL === 'swiftshader';
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];
const browser = await chromium.launch({ args: SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : GPU });
try {
  async function open(screen, hash = '') {
    const page = await browser.newPage(screen);
    page.on('pageerror', e => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
    page.on('console', m => { if (m.type() === 'error') { console.log('CONSOLE', m.text()); process.exitCode = 1; } });
    await page.goto(URL + hash);
    await page.waitForFunction(() => window.__chipflow);
    await page.evaluate(() => window.__chipflow.ready);
    await page.waitForTimeout(1800);   // let the camera settle and the labels lay out
    return page;
  }
  const hide = async (page, what) => { await page.addStyleTag({ content: `${what} { visibility: hidden !important; }` }); await page.waitForTimeout(200); };
  const save = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
  // walks there fast, then lets the clock run as usual again
  const travel = async (page, id) => {
    await page.evaluate(id => { window.__chipflow.setSpeed(6); return window.__chipflow.travelTo(id); }, id);
    await page.evaluate(() => window.__chipflow.setSpeed(1));
  };

  // the overview: as it opens, without the name card, and with one chip's lane lit
  let page = await open(DESKTOP);
  await save(page, 'landing');
  await hide(page, '#intro');
  const info = await page.evaluate(() => { const { calls, triangles } = window.__chipflow.renderer.info.render; return { calls, triangles }; });
  const city = await save(page, 'city');
  const corner = await page.evaluate(async png => {
    const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return '#' + [...g.getImageData(20, 20, 1, 1).data.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join('');
  }, city.toString('base64'));
  await page.evaluate(() => window.__chipflow.highlight('attn'));
  await page.waitForTimeout(1500);
  await save(page, 'lane');
  await page.close();

  // a station close up
  page = await open(DESKTOP);
  await travel(page, 'pnr');
  await hide(page, '#card, #toast');
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.__chipflow.showSign(false));
  await page.waitForTimeout(150);
  await save(page, 'walk');
  await page.close();

  // close in on the walker and its thought, then the view dragged off it: the Recenter button with its keyboard focus
  // ring, and a note over the board
  page = await open(DESKTOP, '#rtl');
  await hide(page, '#card, #intro');
  await page.evaluate(() => window.__chipflow.showSign(true));
  for (let i = 0; i < 4; i++) { await page.mouse.move(720, 430); await page.mouse.wheel(0, -240); await page.waitForTimeout(250); }
  await page.waitForTimeout(1200);
  await save(page, 'close');
  await page.mouse.move(720, 430); await page.mouse.down(); await page.mouse.move(980, 600, { steps: 8 }); await page.mouse.up();
  await page.waitForSelector('#recentre:not([hidden])');
  await page.keyboard.press('Tab');   // after a key, focus() shows the ring as tabbing to the button would
  await page.locator('#recentre').focus();
  await page.evaluate(async () => { (await import('./src/ui/toast.js')).toast('Passing 03 Verification'); });
  await page.waitForTimeout(500);
  await save(page, 'controls');
  await page.close();

  // the walker off the road, on the bare silicon
  page = await open(DESKTOP, '#syn');
  await hide(page, '#card, #toast, #intro');
  await page.evaluate(() => { const c = window.__chipflow, { x, z } = c.state().pos; c.setSpeed(6); c.walkTo(x + 5, z + 5.5); });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__chipflow.setSpeed(1); window.__chipflow.showSign(false); });
  for (let i = 0; i < 3; i++) { await page.mouse.move(720, 430); await page.mouse.wheel(0, -240); await page.waitForTimeout(250); }
  await page.waitForTimeout(800);
  await save(page, 'offroad');
  await page.close();

  // the finale: arrive at tape-out and let it play
  page = await open(DESKTOP);
  await hide(page, '#intro, #toast');
  await page.evaluate(() => { window.__chipflow.setSpeed(8); return window.__chipflow.travelTo('tapeout'); });
  await page.waitForFunction(() => window.__chipflow.state().view === 'finale-done');
  await page.waitForTimeout(600);
  await save(page, 'finale');
  await page.close();

  page = await open(PHONE);
  await save(page, 'phone-landing');
  await hide(page, '#intro');
  await save(page, 'phone-city');
  await page.close();

  if (server.exitCode !== null || server.signalCode !== null) throw gone();
  console.log(`corner of city.png  ${corner}`);
  console.log(`overview            ${info.calls} draw calls, ${info.triangles} triangles`);
} finally {
  await browser.close();
  server.kill();
}
