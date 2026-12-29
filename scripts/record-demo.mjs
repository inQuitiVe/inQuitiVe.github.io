// Films the short demo for a post: the two ways to read the site. By project: a project's card, then its line followed
// from its first stop. Walking about with the mouse and the arrow keys. By stage: a jump to one stop, its card scanned
// across projects in close-up, and one of those projects opened from it. A caption band runs along the top.
// Run from the repo root: node scripts/record-demo.mjs   (starts its own static server on :8127)
//   → test-results/demo/demo.mp4, 1080×1350 (4:5), 30 fps, about 33 s
//
// The page is not filmed in real time. Its clock is taken over (performance.now, timers, requestAnimationFrame, CSS
// animations) and stepped one frame at a time, with a screenshot after each step, so the film is smooth and the same on
// every machine however long a frame takes to draw. A stretch filmed at speed 3 steps the clock three frames at a time.
//
//   CHIPFLOW_GL=swiftshader   draw on the CPU (a machine without a GPU): the same film, about ten times slower to make
//   CHROME_PATH=/path/chrome  use this browser instead of Playwright's own
//   --every N                 look before filming: write every Nth frame to test-results/demo/frames/ and no video
//                             (the 3D view is drawn at half resolution for this, to be quick)
//   --until <scene>           stop after this scene (with --every)
//   --wide                    1280×800 instead of 4:5, the shape of the README's film
//   --full                    with --every: draw the 3D view at full resolution, for frames that are kept
//
// The README's film, media/site-tour.webp (1000×625, 10 frames a second), is made from kept frames and needs no ffmpeg:
//   node scripts/record-demo.mjs --wide --every 3 --full
//   each frame scaled to 1000×625, then: img2webp -loop 0 -lossy -q 50 -m 6 -d 100 <frames in order> -o media/site-tour.webp
//   (about 8 minutes at -m 6; quality 50 keeps the file near 8 MB and the small print of the cards readable)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';

const PORT = 8127, ORIGIN = `http://127.0.0.1:${PORT}`;
const WIDE = process.argv.includes('--wide'), FULL = process.argv.includes('--full');
const FPS = 30, [W, H, BAND, SCALE, LETTER] = WIDE
  ? [1280, 800, 104, 1, 1.1]        // laptop-shaped, for the README: the site gets 1280×696
  : [960, 1200, 120, 1.125, 1.2];   // 960×1200 at 1.125 is 1080×1350; the site gets 960×1080
const px = v => `${Math.round(v * LETTER)}px`;   // the frame's own lettering, keys and pointer
const OUT = 'test-results/demo';
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const EVERY = Number(arg('--every')) || 0, UNTIL = arg('--until');
const SOFT = process.env.CHIPFLOW_GL === 'swiftshader';
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])];

// ── the film ────────────────────────────────────────────────────────────────────────────────────────────────────────
// Each scene has one caption. r.hold(seconds, speed) films; r.until(test, speed) films until the site says so;
// r.point(selector, seconds) moves the pointer onto something in the site and r.pointAt(x, y, seconds) to a place in it;
// r.click() presses there; r.scroll(selector, seconds, 'end' | 'top' | pixels) reads a card down, or goes back up;
// r.shows(selector) says whether something can be pressed without scrolling its card; r.tween(seconds, …steps) moves
// several things at once, such as (await r.zoom(1.7)), the picture closing in on the card, and (await r.scrolling(…));
// a scene's tag is the label over its caption; r.ground(dx, dz) is the place on
// the screen of the ground that far from the walker; r.drive([keys, seconds], …) holds arrow keys down.
const HERO = 'bci';     // the project that is read and followed: all seven stages and the FPGA branch, measured silicon, a published paper
const FIRST = 'arch';   // where its line starts
const STOP = 'pnr';     // the stop that is jumped to and scanned: several chips there, each with its layout
const PICK = 'attn';    // the project opened from that stop's card: its line ends there, three chips down the list
const follow = `#card li[data-project="${HERO}"] .follow`;
const arrived = id => s => s.stageId === id && !s.travelling && s.cardOpen;
const BY_PROJECT = 'VIEW 1 · BY PROJECT', BY_STAGE = 'VIEW 2 · BY STAGE';
const SCENES = [
  { name: 'landing', caption: 'My résumé, as a chip floorplan with subway lines.', async run(r) {
    await r.hold(0.6);
    await r.point(`#intro a[data-id="${HERO}"]`, 0.8);
    await r.hold(0.3);
    await r.click();
  } },
  { name: 'project', tag: BY_PROJECT, caption: 'Each line is a project. Open one to read it end to end.', async run(r) {
    await r.hold(1.0);
    await r.point('#card h2', 0.6);
    await r.scroll('#card', 2.8);
    await r.hold(0.3);
    await r.scroll('#card', 0.7, 'top');
    const first = `#card [data-go="${FIRST}"]`;
    await r.point(await r.shows(first) ? first : `#stepper [data-step="${FIRST}"]`, 0.7);
    await r.hold(0.2);
    await r.click();
  } },
  { name: 'follow', tag: BY_PROJECT, caption: 'Or follow its line through the flow, stop by stop.', async run(r) {
    await r.until(arrived(FIRST), 3);
    const under = await r.under(follow);   // in the wide frame the button is under the fold: the card is read down to it
    await r.hold(under > 0 ? 0.6 : 0.9);
    if (under > 0) await r.scroll('#card', 0.8, under + 16);
    await r.point(follow, 0.6);
    await r.hold(0.2);
    await r.click();
    await r.until(s => s.stageId !== FIRST && !s.travelling && s.cardOpen, 1.8);
    await r.hold(0.8);
    await r.point('#card [data-close]', 0.6);
    await r.hold(0.15);
    await r.click();
    await r.hold(0.4);
  } },
  { name: 'walk', caption: 'Click anywhere to walk there.', async run(r) {
    const a = await r.ground(-5.5, 3);   // open ground beside the road, clear of this stop's ring
    await r.pointAt(a.x, a.y, 0.7);
    await r.hold(0.15);
    await r.click();
    await r.untilStill();
    await r.hold(0.4);
  } },
  { name: 'keys', caption: 'Or steer with the arrow keys.', keys: true, async run(r) {
    await r.hold(0.3);
    await r.drive([['ArrowUp'], 0.45], [['ArrowLeft'], 0.45], [['ArrowDown'], 0.45], [['ArrowRight'], 0.45]);   // a lap that enters no ring
    await r.hold(0.2);
  } },
  { name: 'stage', tag: BY_STAGE, caption: 'Each stop is a stage. Jump to one, scan every project.', async run(r) {
    await r.point(`#stepper [data-step="${STOP}"]`, 0.7);
    await r.hold(0.2);
    await r.click();
    await r.until(arrived(STOP), 4);
    await r.hold(0.4);
    const card = await r.box('#card');
    await r.pointAt(card.left + card.width / 2, card.top + card.height * 0.85, 0.5);   // low on the card: out of the close-up
    await r.tween(0.6, await r.zoom(1.7));   // close in, so the layouts and the print can be read on a phone
    await r.tween(2.6, await r.scrolling('#card', { at: `#card li[data-project="${PICK}"]`, gap: 30 }));
    await r.hold(0.3);
  } },
  { name: 'open', tag: BY_STAGE, caption: 'One catches your eye? Open it to see its whole line.', async run(r) {
    await r.point(`#card li[data-project="${PICK}"] .nm`, 0.6);
    await r.hold(0.2);
    await r.click();
    const card = await r.box('#card');       // its own card, still in close-up; the pointer moves off its title
    await r.pointAt(card.left - 40, card.top + card.height * 0.4, 0.5);
    await r.hold(0.5);
    await r.tween(0.8, await r.zoom(1));     // and back: the die, with that project's line lit as far as it goes
    const w = await r.ground(0, 0);          // the walker still stands at the stop where that line ends
    await r.pointAt(w.x + 34, w.y + 44, 0.6);   // the pointer goes there, off the card's title
    await r.hold(0.8);
  } },
  { name: 'end', caption: 'Walk it yourself.', url: 'inquitive.github.io', async run(r) {
    await r.hold(2.8);
  } },
];

// ── the clock, inside every frame of the page ───────────────────────────────────────────────────────────────────────
function clock() {
  const perfNow = performance.now.bind(performance), dateNow = Date.now.bind(Date);
  const raf = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window);
  const st = setTimeout.bind(window), ct = clearTimeout.bind(window), si = setInterval.bind(window), ci = clearInterval.bind(window);
  let frozen = false, now = 0, epoch = 0, seq = 1e9, frames = new Map();
  const timers = new Map(), started = new WeakMap();
  performance.now = () => (frozen ? now : perfNow());
  Date.now = () => (frozen ? epoch + now : dateNow());
  window.requestAnimationFrame = cb => { if (!frozen) return raf(cb); frames.set(++seq, cb); return seq; };
  window.cancelAnimationFrame = id => { if (!frames.delete(id)) caf(id); };
  const timer = (real, every) => (fn, ms = 0, ...a) => {
    if (!frozen) return real(fn, ms, ...a);
    timers.set(++seq, { at: now + Math.max(0, ms), every: every ? Math.max(1, ms) : 0, fn, a });
    return seq;
  };
  window.setTimeout = timer(st, false); window.setInterval = timer(si, true);
  window.clearTimeout = id => { if (!timers.delete(id)) ct(id); };
  window.clearInterval = id => { if (!timers.delete(id)) ci(id); };
  window.__film = {
    freeze() { now = perfNow(); epoch = dateNow() - now; frozen = true; },
    // one frame: CSS animations and transitions move on to the new time (they are held, and placed by this clock, from
    // the step they first show up in); then the timers that fall due, in order; then the frame callbacks, once
    step(ms) {
      const end = now + ms;
      place(end);
      for (;;) {
        let id = null, t = null;
        for (const [k, v] of timers) if (v.at <= end && (!t || v.at < t.at)) { id = k; t = v; }
        if (!t) break;
        now = Math.max(now, t.at);
        if (t.every) t.at += t.every; else timers.delete(id);
        t.fn(...t.a);
      }
      now = end;
      const due = frames; frames = new Map();
      for (const cb of due.values()) cb(now);
      for (const a of document.getAnimations()) if (!started.has(a)) { a.pause(); a.currentTime = 0; started.set(a, now); }
    },
  };
  function place(t) {
    for (const a of document.getAnimations()) {
      if (!started.has(a)) continue;
      const at = t - started.get(a), len = a.effect?.getComputedTiming().endTime ?? 0;
      if (at >= len) { if (a.playState !== 'finished') a.finish(); } else a.currentTime = at;
    }
  }
}

// ── the frame around the site: caption band, site, pointer ──────────────────────────────────────────────────────────
const SHELL = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: "Plex Sans"; font-weight: 600; src: url(/vendor/fonts/plex-sans-600.woff2) format("woff2"); }
  @font-face { font-family: "Plex Mono"; font-weight: 500; src: url(/vendor/fonts/plex-mono-500.woff2) format("woff2"); }
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #22262a; }
  .band { position: absolute; inset: 0 0 auto 0; height: ${BAND}px; background: #22262a; z-index: 2; }
  #tag { position: absolute; left: 50%; top: ${px(13)}; transform: translateX(-50%); white-space: nowrap; opacity: 0; padding: ${px(5)} ${px(12)}; border-radius: ${px(6)};
         font: 500 ${px(19)}/1 "Plex Mono", monospace; letter-spacing: 0.12em; color: #22262a; background: #e9c46a; }
  .cap.tagged { transform: translateY(${px(17)}); }
  .cap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
         padding: 0 ${px(44)}; text-align: center; text-wrap: balance; color: #fffdf8; font: 600 ${px(27)}/1.22 "Plex Sans", sans-serif; opacity: 0; }
  .cap small { font: 500 ${px(27)}/1.2 "Plex Mono", monospace; letter-spacing: 0.03em; color: #e9c46a; }
  iframe { position: absolute; left: 0; top: ${BAND}px; width: ${W}px; height: ${H - BAND}px; border: 0; transform-origin: 0 0; }
  #ptr, #ring, #keys { z-index: 3; }
  #ptr, #ring { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
  #keys { position: absolute; right: ${px(30)}; bottom: ${px(104)}; display: grid; grid-template-columns: repeat(3, ${px(50)}); gap: ${px(6)}; opacity: 0;
          padding: ${px(12)}; border-radius: ${px(16)}; background: rgba(255, 253, 248, 0.92); box-shadow: 0 8px 18px rgba(60, 45, 20, 0.18); }
  #keys i { height: ${px(46)}; border-radius: ${px(9)}; display: grid; place-items: center; font: 600 ${px(22)}/1 "Plex Sans", sans-serif; color: #22262a;
            background: #fffdf8; border: 1.5px solid #22262a; box-shadow: 0 3px 0 #22262a; }
  #keys i.on { background: #e9c46a; transform: translateY(3px); box-shadow: none; }
  #keys i[data-k="ArrowUp"] { grid-column: 2; }
  #keys i[data-k="ArrowLeft"] { grid-column: 1; }
  #ring { width: ${px(44)}; height: ${px(44)}; margin: ${px(-22)} 0 0 ${px(-22)}; border-radius: 50%; border: 3px solid #22262a; background: rgba(255, 253, 248, 0.35); opacity: 0; }
</style>
<div class="band"><div id="tag"></div><div class="cap" id="capA"></div><div class="cap" id="capB"></div></div>
<iframe id="site" src="/?test=1"></iframe>
<div id="keys"><i data-k="ArrowUp">↑</i><i data-k="ArrowLeft">←</i><i data-k="ArrowDown">↓</i><i data-k="ArrowRight">→</i></div>
<div id="ring"></div>
<svg id="ptr" width="${px(26)}" height="${px(34)}" viewBox="0 0 26 34"><path d="M2 2 L2 27 L8.6 21.2 L13 31.4 L17.4 29.5 L13 19.4 L21.8 19.4 Z" fill="#22262a" stroke="#fffdf8" stroke-width="2" stroke-linejoin="round"/></svg>`;

const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── filming ─────────────────────────────────────────────────────────────────────────────────────────────────────────
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/frames`, { recursive: true });
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'site'], { stdio: 'ignore' });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : GPU,
});
let enc = null;
try {
  for (let i = 0; i < 50; i++) { try { await fetch(ORIGIN); break; } catch { await sleep(100); } }
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  await page.addInitScript(clock);
  await page.route(`${ORIGIN}/__film`, route => route.fulfill({ contentType: 'text/html', body: SHELL }));
  await page.goto(`${ORIGIN}/__film`);
  const site = page.frame({ url: /\?test=1/ }) ?? page.frames()[1];
  await site.waitForFunction(() => window.__chipflow);
  await site.evaluate(() => window.__chipflow.ready);
  await page.evaluate(() => document.fonts.ready);
  await sleep(1500);   // the 3D view fades in over the poster, and the camera settles
  if (EVERY && !FULL) await site.evaluate(() => window.__chipflow.renderer?.setPixelRatio(0.5));
  await site.evaluate(() => window.__film.freeze());

  let n = 0, shot = 0, ptr = { x: W * 0.62, y: H * 0.86 }, ring = null, cap = { text: '', url: '', since: 0, slot: 0 };
  let keys = { on: false, since: -99, down: [] };   // the arrow keys drawn on the film while they are in use
  let tag = { text: '', prev: '', since: -99 };     // the label over the caption: which of the two views this is
  // The picture can close in on a card: the site is scaled by z about (ox, oy), a point of its own. The pointer is kept
  // in the site's unscaled places, and drawn (and the real mouse put) where that place shows on the film.
  const cam = { z: 1, ox: 0, oy: 0 };
  const seen = p => ({ x: cam.ox + (p.x - cam.ox) * cam.z, y: BAND + cam.oy + (p.y - BAND - cam.oy) * cam.z });
  let mouse = null;
  const t0 = Date.now();

  async function frame(speed = 1) {
    const at = seen(ptr);
    if (!mouse || mouse.x !== at.x || mouse.y !== at.y) { await page.mouse.move(at.x, at.y); mouse = at; }
    await site.evaluate(ms => window.__film.step(ms), speed * 1000 / FPS);
    const tf = n - tag.since, label = tf < 5 ? tag.prev : tag.text, shown = !label ? 0 : tf < 5 ? 1 - tf / 5 : Math.min(1, (tf - 5) / 6);
    const f = n - cap.since, out = Math.max(0, 1 - f / 5), fade = Math.min(1, Math.max(0, (f - 5) / 6)), pulse = ring == null ? 1 : (n - ring) / 12;
    const pad = Math.min(1, Math.max(0, (n - keys.since) / 8)), down = keys.down;
    await page.evaluate(({ ptr, fade, out, slot, pulse, pad, down, cam, label, shown }) => {
      document.getElementById('site').style.transform = cam.z === 1 ? '' : `translate(${cam.ox * (1 - cam.z)}px, ${cam.oy * (1 - cam.z)}px) scale(${cam.z})`;
      const t = document.getElementById('tag');
      if (t.textContent !== label) t.textContent = label;
      t.style.opacity = shown;
      const on = document.getElementById(slot ? 'capB' : 'capA'), off = document.getElementById(slot ? 'capA' : 'capB');
      on.style.opacity = fade; off.style.opacity = out;
      document.getElementById('ptr').style.transform = `translate(${ptr.x - 2.4}px, ${ptr.y - 2.4}px)`;
      const r = document.getElementById('ring');
      r.style.opacity = pulse < 1 ? 0.9 * (1 - pulse) : 0;
      r.style.transform = `translate(${ptr.x}px, ${ptr.y}px) scale(${0.4 + 0.9 * Math.min(1, pulse)})`;
      document.getElementById('keys').style.opacity = pad;
      for (const k of document.querySelectorAll('#keys i')) k.classList.toggle('on', down.includes(k.dataset.k));
    }, { ptr: at, fade, out, slot: cap.slot, pulse, pad: keys.on ? pad : 1 - pad, down, cam, label, shown });
    if (!EVERY || n % EVERY === 0) {
      const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (EVERY) writeFileSync(`${OUT}/frames/${String(n).padStart(4, '0')}.jpg`, jpg);
      else if (!enc.stdin.write(jpg)) await new Promise(r => enc.stdin.once('drain', r));
      shot++;
    }
    n++;
  }
  const state = () => site.evaluate(() => window.__chipflow.state());
  const r = {
    async hold(seconds, speed = 1) { for (let i = 0, k = Math.round(seconds * FPS); i < k; i++) await frame(speed); },
    async until(test, speed = 1, limit = 30) {
      for (let i = 0; i < limit * FPS; i++) { if (test(await state())) return; await frame(speed); }
      throw new Error(`still waiting after ${limit} s of film: ${test}`);
    },
    // the pointer travels to the middle of the element, which is scrolled into view first if its card hides it
    async point(selector, seconds) {
      const box = await site.evaluate(sel => {
        const el = document.querySelector(sel), card = document.getElementById('card');
        if (!el) return null;
        const was = card.scrollTop;
        el.scrollIntoView({ block: 'nearest' });
        const b = el.getBoundingClientRect();
        return { x: b.left + Math.min(b.width / 2, 150), y: b.top + b.height / 2, jumped: card.scrollTop - was };
      }, selector);
      if (!box) throw new Error(`nothing matches ${selector}`);
      if (box.jumped) console.log(`  note: the card jumped ${Math.round(box.jumped)} px to show ${selector}`);
      await r.pointAt(box.x, box.y, seconds);
    },
    async pointAt(x, y, seconds) {
      const from = { ...ptr }, to = { x, y: y + BAND };
      for (let i = 1, k = Math.round(seconds * FPS); i <= k; i++) {
        const u = ease(i / k);
        ptr = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
        await frame();
      }
    },
    box: selector => site.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height }; }, selector),
    shows: selector => site.evaluate(sel => {
      const el = document.querySelector(sel), card = document.getElementById('card');
      if (!el) return false;
      const b = el.getBoundingClientRect(), c = card.getBoundingClientRect();
      return b.top >= c.top + 8 && b.bottom <= Math.min(c.bottom, innerHeight) - 8;
    }, selector),
    // how many pixels its card has to be scrolled before something in it can be pressed; 0 or less when it already can
    under: selector => site.evaluate(sel => {
      const el = document.querySelector(sel), card = document.getElementById('card');
      if (!el) throw new Error(`nothing matches ${sel}`);
      return Math.ceil(el.getBoundingClientRect().bottom - (Math.min(card.getBoundingClientRect().bottom, innerHeight) - 8));
    }, selector),
    // several things move together over the same frames: each step is told how far along it is, from 0 to 1
    async tween(seconds, ...steps) {
      for (let i = 1, k = Math.round(seconds * FPS); i <= k; i++) { for (const step of steps) await step(i / k); await frame(); }
    },
    // a card is read down at a steady pace, easing in and out, as a wheel would take it: to its end, back to its top, so
    // many pixels on, or until one of its entries ({ at: selector, gap }) is that far under its top edge
    async scrolling(selector, to = 'end') {
      const [top, last] = await site.evaluate(sel => { const el = document.querySelector(sel); return [el.scrollTop, el.scrollHeight - el.clientHeight]; }, selector);
      const want = typeof to !== 'object' ? null : await site.evaluate(([sel, at]) => document.querySelector(at).getBoundingClientRect().top - document.querySelector(sel).getBoundingClientRect().top, [selector, to.at]);
      const range = (to === 'end' ? last : to === 'top' ? 0 : Math.min(last, want == null ? top + to : top + want - (to.gap ?? 0))) - top;
      const ramp = 0.12, glide = u => (u < ramp ? u * u / (2 * ramp) : u > 1 - ramp ? 1 - ramp - (1 - u) ** 2 / (2 * ramp) : u - ramp / 2) / (1 - ramp);
      return u => site.evaluate(([sel, y]) => { document.querySelector(sel).scrollTop = y; }, [selector, top + range * glide(u)]);
    },
    async scroll(selector, seconds, to = 'end') { await r.tween(seconds, await r.scrolling(selector, to)); },
    // the picture closes in on a card, so its small print can be read on a phone, or draws back (to 1). The card's
    // middle comes towards the middle of the frame, as far as the site's own edges allow (the frame stays full), and
    // its top edge comes to just under the caption band, which puts the site's menu out of the picture
    async zoom(to, selector = '#card') {
      const from = cam.z;
      if (to !== 1) {
        const b = await site.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return { cx: b.left + b.width / 2, top: b.top }; }, selector);
        cam.ox = Math.min(W, Math.max(0, (W / 2 - b.cx * to) / (1 - to)));
        cam.oy = Math.min(H - BAND, Math.max(0, (b.top * to - 20) / (to - 1)));
      }
      return u => { cam.z = from + (to - from) * ease(u); };
    },
    // where on the screen the ground is, dx to the right of the walker and dz towards the viewer
    ground: (dx, dz) => site.evaluate(([dx, dz]) => { const c = window.__chipflow, p = c.state().pos; return c.toScreen(p.x + dx, 0, p.z + dz); }, [dx, dz]),
    async untilStill(limit = 8) {
      let last = null, still = 0;
      for (let i = 0; i < limit * FPS && still < 4; i++) {
        await frame();
        const p = (await state()).pos;
        still = last && Math.hypot(p.x - last.x, p.z - last.z) < 1e-4 ? still + 1 : 0;
        last = p;
      }
    },
    async drive(...legs) {
      for (const [want, seconds] of legs) {
        for (const k of keys.down) if (!want.includes(k)) await page.keyboard.up(k);
        for (const k of want) if (!keys.down.includes(k)) await page.keyboard.down(k);
        keys.down = want;
        await r.hold(seconds);
      }
      for (const k of keys.down) await page.keyboard.up(k);
      keys.down = [];
    },
    async click() { mouse = seen(ptr); await page.mouse.move(mouse.x, mouse.y); await page.mouse.down(); await page.mouse.up(); ring = n; },
  };

  const files = [];
  for (const scene of SCENES) {
    const from = n, file = `${OUT}/${String(files.length + 1).padStart(2, '0')}-${scene.name}.mp4`;
    cap = { text: scene.caption, url: scene.url ?? '', since: n || -99, slot: 1 - cap.slot };
    if (!!scene.keys !== keys.on) keys = { ...keys, on: !!scene.keys, since: n };
    if ((scene.tag ?? '') !== tag.text) tag = { text: scene.tag ?? '', prev: tag.text, since: n };
    await page.evaluate(({ slot, text, url, tagged }) => {
      const el = document.getElementById(slot ? 'capB' : 'capA');
      el.textContent = text;
      el.classList.toggle('tagged', tagged);
      if (url) { const s = document.createElement('small'); s.textContent = url; el.append(s); }
    }, { ...cap, tagged: !!scene.tag });
    if (!EVERY) {
      // one encoded file a scene, written under a temporary name until the encoder has finished with it
      enc = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
        '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS),
        `${file}.part.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    }
    await scene.run(r);
    if (enc) {
      enc.stdin.end();
      const code = await new Promise(res => enc.on('close', res));
      enc = null;
      if (code !== 0) throw new Error(`ffmpeg left ${scene.name} with code ${code}`);
      renameSync(`${file}.part.mp4`, file);
      files.push(file);
    }
    console.log(`${scene.name.padEnd(8)} ${((n - from) / FPS).toFixed(1).padStart(5)} s   (${n - from} frames, ${Math.round((Date.now() - t0) / 1000)} s so far)`);
    if (scene.name === UNTIL) break;
  }

  if (!EVERY) {
    writeFileSync(`${OUT}/scenes.txt`, files.map(f => `file '${f.split('/').pop()}'\n`).join(''));
    const join = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${OUT}/scenes.txt`, '-c', 'copy',
      '-movflags', '+faststart', `${OUT}/demo.part.mp4`], { stdio: 'inherit' });
    if (await new Promise(res => join.on('close', res)) !== 0) throw new Error('ffmpeg could not join the scenes');
    renameSync(`${OUT}/demo.part.mp4`, `${OUT}/demo.mp4`);
  }
  console.log(`${(n / FPS).toFixed(1)} s of film, ${shot} frames drawn → ${EVERY ? `${OUT}/frames/` : `${OUT}/demo.mp4`}`);
} finally {
  enc?.kill();
  await browser.close();
  server.kill();
}
