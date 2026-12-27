import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// the stage card opens when the walker arrives; the walk takes frames, and frames can be slow under load
const WALK = { timeout: 30000 };

test('Synthesis card lists the eight projects that reached it with spans, no tools section', async ({ page }) => {
  await open(page); await page.click('[data-step="syn"]');
  await expect(page.locator('#card h2')).toHaveText('Synthesis', WALK);
  await expect(page.locator('#card [data-project]')).toHaveCount(8);   // bci, gcn, attn, demod, croc, viterbi, cnn, hdnn
  await expect(page.locator('#card [data-project="attn"]')).toContainText('RTL → PnR');
  await expect(page.locator('#card [data-tool]')).toHaveCount(0);
  await expect(page.locator('#card [data-project="bci"]')).toContainText('Follow this chip → 05 Place & Route');
});
test('Architecture card has its tools among its projects, each with a card of its own', async ({ page }) => {
  await open(page, '#arch'); await expect(page.locator('#card [data-tool]')).toHaveCount(0);
  await expect(page.locator('#card [data-project] .nm')).toContainText(['TriOpt', 'CIM estimator', 'HDnn-PIM exploration flow']);
  await expect(page.locator('#card [data-project="cim-estimator"]')).toContainText('Follow this tool → Automation tools'); });
test('passing stations raises a toast', async ({ page }) => {
  await open(page, '#arch'); await page.click('[data-step="syn"]');
  await expect(page.locator('#toast')).toContainText('Passing 03 Verification'); });
test('project view lists every stage and highlights the lane', async ({ page }) => {
  await open(page, '#p=bci'); await expect(page.locator('#card [data-stage-note]')).toHaveCount(7);   // every stage but Verification, and the FPGA branch (Eric, 2026-12-15)
  expect((await page.evaluate(() => __chipflow.lanes())).find(l => l.highlighted).id).toBe('bci'); });
test('a project card opens with its summary: labels, figures in bold and a strip of figures, above the list of its stops', async ({ page }) => {
  const { PROJECTS } = await import('../../site/data.js');
  await open(page, '#p=bci');
  await expect(page.locator('#card .pj h2')).toHaveText(PROJECTS.bci.name);
  await expect(page.locator('#card .pj .tags li')).toHaveText(PROJECTS.bci.tags);
  await expect(page.locator('#card .pj .body p')).toHaveCount(PROJECTS.bci.about.length);
  await expect(page.locator('#card .pj b.n').first()).toHaveText('2.48M');
  expect(await page.locator('#card .pj').innerText()).not.toMatch(/[{}]/);   // the marks themselves are never shown
  await expect(page.locator('#card .pj .facts li b')).toHaveText(PROJECTS.bci.facts.map(f => f[1]));
  // the summary comes before the stops, and nothing in it is cut off or runs out of the card
  const fit = () => page.evaluate(() => { const c = document.getElementById('card').getBoundingClientRect(), pj = document.querySelector('#card .pj').getBoundingClientRect();
    return { above: pj.bottom <= document.querySelector('#card ol.stops').getBoundingClientRect().top, inside: pj.left >= c.left && pj.right <= c.right,
             cut: [...document.querySelectorAll('#card .pj .facts li, #card .pj .tags li')].filter(e => e.scrollWidth > e.clientWidth + 1).length }; });
  for (const id of Object.keys(PROJECTS)) { await page.evaluate(i => { location.hash = `#p=${i}`; }, id); await expect(page.locator('#card .pj h2')).toHaveText(PROJECTS[id].name);
    expect(await fit(), id).toEqual({ above: true, inside: true, cut: 0 }); }
  // a project with no figures to show has no strip
  await page.evaluate(() => { location.hash = '#p=fpga-game'; }); await expect(page.locator('#card .pj h2')).toHaveText(PROJECTS['fpga-game'].name); await expect(page.locator('#card .pj .facts')).toHaveCount(0);
});
test('about shows five contacts and no phone', async ({ page }) => {
  await open(page, '#about'); const t = await page.locator('#card').innerText();
  await expect(page.locator('#card .contact li')).toHaveCount(5);
  await expect(page.locator('#card .contact a', { hasText: 'LeetCode' })).toHaveAttribute('href', 'https://leetcode.com/u/inqui/');
  await expect(page.locator('#card [data-list="experience"] li')).toHaveCount(5);
  await expect(page.locator('#card [data-list="research"] li')).toHaveCount(4);
  await expect(page.locator('#card [data-list="publications"] li')).toHaveCount(6);
  // the publications with a page to open are linked: the BioCAS paper in the site, the Advanced Science and EU PVSEC papers by DOI
  await expect(page.locator('#card [data-list="publications"] a')).toHaveCount(3);
  await expect(page.locator('#card [data-list="publications"] li').nth(3).locator('a')).toHaveAttribute('href', 'https://doi.org/10.1002/advs.202001497');
  await expect(page.locator('#card [data-list="publications"] li').nth(5).locator('a')).toHaveAttribute('href', 'https://doi.org/10.4229/35thEUPVSEC20182018-6AO.9.5');
  expect(t).toContain('GPA 3.83/4.0 (Major 3.96/4.0)'); expect(t).toContain('Mar 2027 (expected)'); expect(t).toContain('Achieved 2 ASIC tape-outs.');   // the one-page résumé's summary
  await expect(page.locator('#card .contact a', { hasText: 'Google Scholar' })).toHaveAttribute('href', 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en');
  expect(t).toContain('c8chiu@ucsd.edu'); expect(t).not.toMatch(/\d{3}\)?[ -]\d{3}-\d{4}/); });
test('unknown deep links fall back to overview without errors', async ({ page }) => {   // Review Focus 4
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=nope'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  await open(page, '#zzz');    expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('back button returns to the previous stage card', async ({ page }) => {   // Review Focus 4
  await open(page, '#rtl'); await page.click('[data-step="pnr"]'); await expect(page.locator('#card h2')).toHaveText('Place & Route', WALK);
  await page.goBack(); await expect(page.locator('#card h2')).toHaveText('RTL / HLS', WALK); });
test('stepper is keyboard reachable', async ({ page }) => {
  await open(page); await page.focus('[data-step="verif"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Verification', WALK); });

// ---- Task 10 review fixes ----
test('a malformed deep link still starts the site', async ({ page }) => {   // review I2
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=%'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('leaving for the overview during a tape-out trip does not start the finale', async ({ page }) => {   // review I1
  await open(page); await page.click('[data-step="tapeout"]'); await page.click('nav.top >> text=Overview');
  await page.waitForFunction(() => !__chipflow.state().travelling); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => __chipflow.state()); expect(s.view).toBe('overview'); expect(s.finaleCount).toBe(0); });
test('the stepper fits its row and stays clear of the card', async ({ page }) => {   // review I3
  for (const [w, h] of [[768, 1024], [812, 375], [1112, 834], [740, 900], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h }); await open(page, '#syn');
    const r = await page.evaluate(() => { const s = document.getElementById('stepper'), c = document.getElementById('card').getBoundingClientRect(), b = s.getBoundingClientRect();
      const overlap = innerWidth > 720 && b.right > c.left && b.bottom > c.top && b.top < c.bottom;
      return { fits: s.scrollWidth <= s.clientWidth + 1, inView: b.left >= 0 && b.right <= innerWidth, overlap }; });
    expect(r, `${w}x${h}`).toEqual({ fits: true, inView: true, overlap: false });
  } });
test('keyboard navigation inside the card keeps focus in the card, and arrows do not walk', async ({ page }) => {   // review I4
  await open(page, '#syn'); await page.waitForFunction(() => !__chipflow.state().travelling);
  await page.focus('#card [data-go="pnr"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Place & Route', WALK);
  await page.waitForFunction(() => !__chipflow.state().travelling);
  expect(await page.evaluate(() => !!document.activeElement.closest('#card'))).toBe(true);
  const before = await page.evaluate(() => __chipflow.state().pos);
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(400); await page.keyboard.up('ArrowDown');
  expect(await page.evaluate(() => __chipflow.state().pos)).toEqual(before); });
test('WASD still walks after a mouse click on the stepper', async ({ page }) => {   // review M3
  test.skip(test.info().project.name === 'mobile', 'no keyboard walking on phones');
  await open(page); await page.click('[data-step="rtl"]'); await page.waitForFunction(() => !__chipflow.state().travelling);
  const before = await page.evaluate(() => __chipflow.state().pos);
  // hold the key until the walker moves (frames can be slow under load), not for a fixed time
  await page.keyboard.down('KeyS');
  await page.waitForFunction(z0 => __chipflow.state().pos.z > z0, before.z, { timeout: 10000 });
  await page.keyboard.up('KeyS'); });

test('a project shows its picture at the stage it belongs to, and on its own card', async ({ page }) => {
  await open(page, '#pnr');
  const fig = page.locator('#card [data-project="bci"] figure');
  await expect(fig.locator('img')).toHaveAttribute('src', 'assets/fig/eegdeep-layout.webp');
  await expect(fig.locator('img')).toHaveAttribute('loading', 'lazy');
  await expect(fig.locator('a')).toHaveAttribute('href', 'assets/fig/eegdeep-layout.webp');   // the full picture, in a new tab
  await expect(fig.locator('a')).toHaveAttribute('target', '_blank');
  await fig.scrollIntoViewIfNeeded();
  await expect.poll(() => fig.locator('img').evaluate(i => i.naturalWidth)).toBe(720);
  // it fits the card, whatever its own size
  const box = await fig.locator('img').boundingBox(), card = await page.locator('#card').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(card.x); expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width);
  await expect(page.locator('#card [data-project="gcn"] figure img')).toHaveAttribute('src', 'assets/fig/gcn-openroad.webp');   // every chip has a layout here
  await page.click('#card [data-project="bci"] [data-open]');
  const at = page.locator('#card [data-stage-note="arch"] figure img');   // the model, and the hardware that runs it
  await expect(at.nth(0)).toHaveAttribute('src', 'assets/fig/eegdeep-model.webp'); await expect(at.nth(1)).toHaveAttribute('src', 'assets/fig/eegdeep-hw.webp');
  await expect(page.locator('#card [data-stage-note="rtl"] figure img')).toHaveAttribute('src', 'assets/fig/eegdeep-uib.webp');
  await expect(page.locator('#card [data-stage-note="pnr"] figure img')).toHaveAttribute('src', 'assets/fig/eegdeep-layout.webp');
  await expect(page.locator('#card [data-stage-note="tapeout"] figure img')).toHaveAttribute('src', 'assets/fig/eegdeep-board.webp');
  await expect(page.locator('#card figure')).toHaveCount(5);
  // a stop can have more than one picture: the attention accelerator's RTL has the two cores and the interface
  await page.evaluate(() => { location.hash = '#p=attn'; });
  await expect(page.locator('#card [data-stage-note="rtl"] figure img')).toHaveCount(2);
  // the taped-out GCN chip is at Sign-off, bonded to its package
  await page.evaluate(() => { location.hash = '#p=gcn'; });
  await expect(page.locator('#card [data-stage-note="signoff"] figure img')).toHaveAttribute('src', 'assets/fig/gcn-bonding.webp');
});

test('a tool shows its picture where it stands, and About shows Eric', async ({ page }) => {
  await open(page, '#rtl');
  await expect(page.locator('#card [data-tool] figure img')).toHaveAttribute('src', 'assets/fig/fir-flow.webp');
  await open(page, '#arch');
  await expect(page.locator('#card [data-project="cim-estimator"] figure img')).toHaveAttribute('src', 'assets/fig/cim-chip.webp');
  await open(page, '#start');
  const me = page.locator('#card img.me');
  await expect(me).toBeVisible(); await expect(me).toHaveAttribute('alt', 'Eric Chiu');
  await expect.poll(() => me.evaluate(i => i.naturalWidth)).toBe(560);
});

// A friend of Eric's, 2026-12-08: the content card could be bigger, so there is less scrolling.
test('the card is as big as the screen allows, and the picture still makes room for it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sets its own sizes');
  const at = async (w, h, hash) => { await page.setViewportSize({ width: w, height: h }); await open(page, hash); await page.waitForTimeout(600); return page.locator('#card').boundingBox(); };
  // a wide screen: a card wide enough for two columns, still 24 px from the edge
  let c = await at(1440, 860, '#syn');
  expect(Math.round(c.width)).toBe(634); expect(Math.round(c.x + c.width)).toBe(1440 - 24);
  // the walker stands in the middle of what is left of the picture
  const x = await page.evaluate(() => { const p = __chipflow.state().pos; return __chipflow.toScreen(p.x, 0, p.z).x; });
  expect(Math.abs(x - (1440 - 634 - 24) / 2)).toBeLessThan(40);
  // Eric, 2026-12-26: at half the card's width the drawings could not be read, so a list with pictures is one column, with the
  // pictures beside the text. That is longer than two columns were (a scroll of 640 px then), for five pictures of a readable size
  const scroll = () => page.evaluate(() => { const e = document.getElementById('card'); return e.scrollHeight - e.clientHeight; });
  await at(1440, 860, '#p=bci'); expect(await scroll()).toBeLessThan(1300);
  const lefts = sel => page.evaluate(s => [...document.querySelectorAll(s)].map(li => Math.round(li.getBoundingClientRect().left)), sel);
  expect(new Set(await lefts('#card ol.stops > li')).size).toBe(1);
  // a picture is never taller than 300 px, nor wider than its column
  for (const b of await page.locator('#card .fig img').evaluateAll(els => els.map(e => e.getBoundingClientRect()).map(r => ({ w: r.width, h: r.height })))) { expect(b.h).toBeLessThanOrEqual(300.5); expect(b.w).toBeGreaterThan(200); expect(b.w).toBeLessThanOrEqual(365); }
  // a list without pictures still reads down the left column, then down the right
  await at(1440, 860, '#projects');
  const cols = await lefts('#card ul.chips:last-of-type > li'); expect(new Set(cols).size).toBe(2); expect(cols).toEqual([...cols].sort((a, b) => a - b));
  // in between: one column, wider than it was. Narrow windows keep the 352 px card
  c = await at(1200, 800, '#p=bci'); expect(Math.round(c.width)).toBe(408);
  expect(new Set(await page.evaluate(() => [...document.querySelectorAll('#card ol.stops > li')].map(li => Math.round(li.getBoundingClientRect().left)))).size).toBe(1);
  expect(Math.round((await at(1000, 800, '#syn')).width)).toBe(352);
  // phones: the drawer takes all but the 300 px the picture needs, up to about two thirds of the screen
  c = await at(375, 812, '#p=bci'); expect(Math.round(c.height)).toBe(512);
  c = await at(375, 667, '#p=bci'); expect(Math.round(c.height)).toBe(Math.round(0.55 * 667));
  c = await at(390, 1000, '#p=bci'); expect(Math.round(c.height)).toBe(640);
});

// Eric, 2026-12-26, on the EEG card: its Architecture stop had six lines of text beside a stack of pictures four times as tall.
// At every stop with pictures, on every project's card: text and pictures stand side by side, a caption is beside or under its own
// picture, nothing overlaps, and neither column runs on far below the other
test('on a wide card the text of a stop and its pictures stay level', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'a wide card');
  const { PROJECTS } = await import('../../site/data.js');
  await page.setViewportSize({ width: 1440, height: 860 }); await open(page, '#p=bci');
  for (const id of Object.keys(PROJECTS)) {
    await page.evaluate(i => { location.hash = `#p=${i}`; }, id); await expect(page.locator('#card .pj h2')).toHaveText(PROJECTS[id].name);
    // the pictures load as they are scrolled to, and one that has not loaded yet takes no room: have them all in first
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#card img')].map(i => { i.loading = 'eager'; return i.decode(); })));
    const stops = await page.evaluate(() => [...document.querySelectorAll('#card ol.stops > li')].filter(li => li.querySelector('.fig')).map(li => {
      const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const text = box(li.querySelector('.note')), figs = [...li.querySelectorAll('.fig')].map(f => ({ pic: box(f.querySelector('a')), cap: box(f.querySelector('figcaption')) }));
      const parts = [text, ...figs.flatMap(f => [f.pic, f.cap])], hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      const first = figs[0], left = Math.max(text.b, first.cap.l < first.pic.l ? first.cap.b : 0), right = first.cap.l < first.pic.l ? first.pic.b : first.cap.b;
      return { at: li.dataset.stageNote, overlap: parts.some((a, i) => parts.slice(i + 1).some(b => hit(a, b))),
        own: figs.every(f => (f.cap.r <= f.pic.l && f.cap.b > f.pic.t && f.cap.t < f.pic.b + 40) || (f.cap.t >= f.pic.b && f.cap.t - f.pic.b < 12)),
        // a text set above its picture, across the card, has nothing beside it to be level with
        gap: text.b <= first.pic.t ? 0 : Math.round(Math.abs(left - right)) };
    }));
    for (const s of stops) { expect(s, `${id}.${s.at}`).toMatchObject({ overlap: false, own: true }); expect(s.gap, `${id}.${s.at}: one column ends ${s.gap} px below the other`).toBeLessThanOrEqual(150); }
  }
});

// the project list leads with the three featured chips: a picture and its figures each, then the rest
test('the project list leads with three featured chips, each with a picture and its figures', async ({ page }) => {
  await open(page, '#projects');
  await expect(page.locator('#card .sec').first()).toContainText('FEATURED');
  const feat = page.locator('#card ul.feat > li');
  await expect(feat.locator('.nm')).toHaveText(['EEG / BCI biochip', 'Sparse GCN accelerator', 'Dual-core attention accelerator']);
  await expect(feat.locator('img')).toHaveCount(3);
  await expect(feat.nth(0).locator('img')).toHaveAttribute('src', 'assets/fig/eegdeep-board.webp');
  await expect(feat.nth(1)).toContainText('TSMC 0.18 µm tape-out · 100 MHz · 23.9 mW post-layout');
  await expect(feat.nth(2)).toContainText('RTL → PnR');
  // every project is listed once: the three above, the other twelve below
  await expect(page.locator('#card [data-project]')).toHaveCount(15);
  await expect(page.locator('#card ul.chips [data-project]')).toHaveCount(12);
  expect(await page.locator('#card [data-project]').evaluateAll(els => new Set(els.map(e => e.dataset.project)).size)).toBe(15);
  await expect(page.locator('#card [data-tool]')).toHaveCount(5);
  // the pictures are drawn (not a broken image), at a size that reads, and nothing runs off the side of the card
  await feat.nth(2).scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll('#card ul.feat img')].every(i => i.complete && i.naturalWidth > 0));
  for (const b of await feat.locator('img').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; }))) {
    expect(b.w).toBeGreaterThanOrEqual(88); expect(b.h).toBeGreaterThanOrEqual(64); }
  expect(await page.locator('#card').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  // the picture and the name both open the card, and the keyboard meets the project once
  expect(await feat.nth(0).locator('button:not([tabindex="-1"])').count()).toBe(1);
  await feat.nth(1).locator('img').click();
  await expect(page.locator('#card h2')).toHaveText('Sparse GCN accelerator');
});

// Eric, 2026-12-15: the walk the site is shown off with: jump to a station, read down its chips, follow one out. The card
// at the next station starts at its top, however far the last one was scrolled.
test('following a chip from the foot of a scrolled card opens the next station\'s card at its top', async ({ page }) => {
  await open(page, '#verif');
  const card = page.locator('#card');
  await expect(card.locator('h2')).toHaveText('Verification', WALK);
  await card.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect.poll(() => card.evaluate(el => el.scrollTop)).toBeGreaterThan(100);
  await card.locator('[data-project="croc"] [data-follow]').click();
  await expect(card.locator('h2')).toHaveText('Synthesis', WALK);
  await expect(card).toBeVisible();
  expect(await card.evaluate(el => el.scrollTop)).toBe(0);
});
