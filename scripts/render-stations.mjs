// Photographs station buildings as they were and as they are, for a side-by-side sheet: a close view on arrival
// (thought bubble and card out of the way, the demonstration finished), where the station stands in the overview,
// and three moments of the arrival demonstration as it is now.
// Run from the repo root: node scripts/render-stations.mjs [--base <git ref>] [id…]
//   (starts its own static servers on :8143 and :8144; with no ids it does all eleven stations)
// "As they were" is the site at --base: by default the last commit before the buildings were touched.
// Writes test-results/stations/<id>-{old,new}-{near,over}.png, <id>-new-demo.png and sheet.png.
import { chromium } from '@playwright/test';
import { spawn, execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ALL = ['start', 'arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout', 'auto', 'bist', 'fpga'];
const NAMES = { start: 'Start', arch: 'Architecture', rtl: 'RTL', verif: 'Verification', syn: 'Synthesis', pnr: 'Place & Route', signoff: 'Sign-off', tapeout: 'Tape-out', auto: 'Automation', bist: 'BIST', fpga: 'FPGA' };
const args = process.argv.slice(2), at = args.indexOf('--base');
const BASE = at >= 0 ? args.splice(at, 2)[1] : '7fa7400';
const IDS = args.length ? args : ALL;
for (const id of IDS) if (!ALL.includes(id)) throw new Error(`no station called ${id}`);
const OUT = 'test-results/stations';
const VIEW = { width: 1440, height: 860 }, NEAR = { width: 640, height: 560 };
const HIDE = '#card, nav.top, #stepper, #toast, #recentre, #intro, #endcard { visibility: hidden !important; }';

const old = mkdtempSync(join(tmpdir(), 'stations-'));
execSync(`git archive ${BASE} site | tar -x -C "${old}"`);
const serve = (port, dir) => spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
const servers = [serve(8143, 'site'), serve(8144, join(old, 'site'))];
const browser = await chromium.launch();
const shots = {};
try {
  mkdirSync(OUT, { recursive: true });
  const keep = (name, png) => { writeFileSync(`${OUT}/${name}.png`, png); shots[name] = png.toString('base64'); };
  async function open(port, hash) {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 2 });
    await page.goto(`${base}/?test=1${hash}`);
    await page.waitForFunction(() => window.__chipflow);
    await page.evaluate(() => window.__chipflow.ready);
    await page.addStyleTag({ content: HIDE });
    return page;
  }
  for (const [which, port] of [['old', 8144], ['new', 8143]]) {
    for (const id of IDS) {
      // near: walk there, let the demonstration finish, take the bubble away
      const page = await open(port, `#${id}`);
      await page.evaluate(() => __chipflow.setSpeed(8));
      await page.waitForFunction(i => { const s = __chipflow.state(); return s.stageId === i && !s.travelling; }, id, { timeout: 120_000 });
      if (id === 'tapeout') {   // the first arrival there goes on to the finale, which leaves the station: arrive a second time
        await page.waitForFunction(() => __chipflow.state().view === 'finale-done', null, { timeout: 120_000 });
        await page.evaluate(() => { __chipflow.travelTo('signoff'); });
        await page.waitForFunction(() => { const s = __chipflow.state(); return s.stageId === 'signoff' && !s.travelling; }, null, { timeout: 120_000 });
        await page.evaluate(() => { __chipflow.travelTo('tapeout'); });
        await page.waitForFunction(() => { const s = __chipflow.state(); return s.stageId === 'tapeout' && !s.travelling; }, null, { timeout: 120_000 });
        await page.waitForTimeout(1500);
      }
      await page.evaluate(i => __chipflow.demo(i, 'short'), id);
      await page.evaluate(() => __chipflow.showSign(false));
      await page.waitForTimeout(700);
      // cut out round the walker, who stands in the same place on the screen before and now: the building is behind them
      const feet = await page.evaluate(() => { const p = __chipflow.state().pos; return __chipflow.toScreen(p.x, 0, p.z); });
      const clip = { ...NEAR, x: Math.min(VIEW.width - NEAR.width, Math.max(0, feet.x - NEAR.width / 2)), y: Math.min(VIEW.height - NEAR.height, Math.max(0, feet.y + 50 - NEAR.height)) };
      keep(`${id}-${which}-near`, await page.screenshot({ clip }));
      if (which === 'new') {
        // the demonstration at the site's own speed: three moments on the way (the clock is stopped a frame or two late)
        await page.evaluate(() => __chipflow.setSpeed(1));
        const frames = [];
        await page.evaluate(i => { window.__t0 = performance.now(); __chipflow.demo(i, 'full'); __chipflow.showSign(false); }, id);
        for (const ms of [800, 1600, 2400]) {
          // stop the site's clock at that moment, so the picture is of it however long the picture takes
          await page.evaluate(t => new Promise(r => { const tick = () => (performance.now() - __t0 >= t ? (__chipflow.setSpeed(0), window.__held = performance.now(), r()) : requestAnimationFrame(tick)); tick(); }), ms);
          await page.waitForTimeout(250);
          frames.push((await page.screenshot({ clip })).toString('base64'));
          await page.evaluate(() => { __t0 += performance.now() - __held; __chipflow.setSpeed(1); });
        }
        const strip = await browser.newPage({ viewport: { width: 1200, height: 400 } });
        await strip.setContent(`<body style="margin:0;display:flex;gap:4px">${frames.map(f => `<img src="data:image/png;base64,${f}" style="width:390px">`).join('')}</body>`);
        keep(`${id}-new-demo`, await strip.locator('body').screenshot());
        await strip.close();
      }
      await page.close();
    }
    // over: the whole die, cut out round each station's sign
    const page = await open(port, '');
    await page.waitForTimeout(800);
    for (const id of IDS) {
      const b = await page.locator(`.lbl[data-stage="${id}"]`).boundingBox();
      const w = 380, h = 300, x = Math.min(VIEW.width - w, Math.max(0, b.x + b.width / 2 - w / 2)), y = Math.min(VIEW.height - h, Math.max(0, b.y + b.height / 2 - h / 3));
      keep(`${id}-${which}-over`, await page.screenshot({ clip: { x, y, width: w, height: h } }));
    }
    await page.close();
  }
  const img = (name, w) => `<img src="data:image/png;base64,${shots[name]}" style="width:${w}px;display:block">`;
  const sheet = await browser.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 1 });
  await sheet.setContent(`<body style="margin:0;padding:20px;background:#f4f1ea;font:15px system-ui;color:#2a2e33;width:1460px">${IDS.map(id => `
    <h2 style="margin:18px 0 8px;font-size:20px">${NAMES[id]}</h2>
    <div style="display:grid;grid-template-columns:560px 560px 300px;gap:10px;align-items:start">
      <figure style="margin:0">${img(`${id}-old-near`, 560)}<figcaption>before</figcaption></figure>
      <figure style="margin:0">${img(`${id}-new-near`, 560)}<figcaption>now</figcaption></figure>
      <div><figure style="margin:0 0 8px">${img(`${id}-old-over`, 300)}<figcaption>before, in the overview</figcaption></figure>
      <figure style="margin:0">${img(`${id}-new-over`, 300)}<figcaption>now, in the overview</figcaption></figure></div>
    </div>
    <figure style="margin:10px 0 0">${img(`${id}-new-demo`, 1130)}<figcaption>now: three moments of the arrival demonstration, in order</figcaption></figure>`).join('')}</body>`);
  await sheet.locator('body').screenshot({ path: `${OUT}/sheet.png` });
  console.log(`${OUT}/sheet.png  (${IDS.join(', ')}; before = ${BASE})`);
} finally {
  await browser.close();
  for (const s of servers) s.kill();
}
