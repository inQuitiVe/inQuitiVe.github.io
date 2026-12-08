# Chip-Flow Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal：** 做出 Eric 的 GitHub Pages 作品集：一顆「展覽模型」晶片上的 3D 小世界，抱筆電的人沿 S 形路從 Architecture 走到 Tape-out，每站有專屬建築、示範動畫、站卡，跨站的晶片畫成車道。

**Architecture：** 原生 ES modules，沒有 build 步驟。所有內容放在 `site/data.js`。純邏輯（內容查詢、路線幾何、移動規劃、深連結、版面配置）放在 `site/src/lib/`，不碰 three.js，用 `node --test` 測。3D 放在 `site/src/world/`，介面放在 `site/src/ui/`，用 Playwright 的 e2e 測試驗證，並截圖給人看。網站只發佈 `site/` 這個資料夾：由 GitHub Actions 上傳，所以 `docs/`、`tests/` 不會公開。

**Tech Stack：** three.js r165（放進 repo）、CSS2DRenderer、IBM Plex（自架 woff2）、Node ≥ 20（`node --test`）、`@playwright/test`（只在開發時用）、GitHub Pages（Actions 部署）。

**Spec：** `docs/2026-12-07-chip-flow-portfolio-design.md`。執行前先讀，所有「§」都指這份文件。

**Repo：** 新的 git repo `inQuitiVe.github.io/`。存放位置在開始執行時跟 Eric 確認，因為現在這個 session 資料夾是暫時的。spec、這份計畫、`chipflow-spike/` 一起複製到 repo 的 `docs/` 與 `docs/spike/`。

## Global Constraints

- three.js **r165**，放在 `site/vendor/three/`，用 import map 載入；執行時**不對任何第三方網域發請求**（不用 CDN，不用 Google Fonts）。
- 沒有 build 步驟；網站文案**只有英文**。
- 字體：IBM Plex Sans 400/500/600 + IBM Plex Mono 400/500，自架 woff2。
- 介面色：bg `#ebe8e2`、panel `#fbfaf7`、ink `#22262a`、muted `#6b6f73`、line `rgba(34,38,42,.14)`；面板直角 3px、1px 細框。
- 3D 材質色：晶片表面 `#f2f0eb`、建築 `#f7f5f0`、次要 `#e4e0d7`、圓角約 0.09。主題色只用在會動的零件。左上單一主光 + 半球補光，柔和陰影。
- 站點主題色：arch `#4C7DD9` · rtl `#2F9FA8` · verif `#2F9E6B` · syn `#7F9A22` · pnr `#D98A1C` · signoff `#D0623A` · tapeout `#B8901E` · fpga `#2E7D4F`。
- 車道色：bci `#D6336C` · gcn `#0B7285` · attn `#7048E8` · demod `#862E9C` · genesys `#2F9E44` · dpsa `#5C7CFA`。gcn 與 demod 依 §10 從 spec 原值改掉：原值跟 RTL、PnR 主題色的 ΔE76 只有 7.4 與 12.5。由測試守住 ΔE76 ≥ 18。
- 站點色與車道色**不拿來當文字色**；文字對比要符合 WCAG AA（≥ 4.5:1）。
- 效能：首次載入 ≤ 1.5 MB；DPR 上限桌機 2、手機 1.5；陰影貼圖桌機 2048、手機 1024。
- 瀏覽器：Chrome/Edge/Firefox/Safari 最近兩版；iOS Safari 16.4+。
- 畫面上沒有佔位字（`to write`、`TODO`、`TBD`、`lorem`、`href="#"`）；數字只用履歷上有的。
- 聯絡方式：email `c8chiu@ucsd.edu`、LinkedIn `https://www.linkedin.com/in/chi-han-chiu/`、GitHub `https://github.com/inQuitiVe`；網頁不顯示電話。Résumé = `/Users/ericcm509mh/Desktop/Resume_v6.pdf` → `site/assets/resume.pdf`。
- 車道完全照 §5.2，連結完全照 §5.4。不做分析追蹤、音效、後端。
- `prefers-reduced-motion`：鏡頭直接切換，示範動畫直接跳到結束狀態。
- 示範動畫：完整版 ≤ 3.2 s，第二次到站的簡短版 ≤ 1.2 s。旅行時間 = `clamp(距離 / 9, 0.6, 4)` 秒。
- 手機（寬 ≤ 720px）：不做搖桿；站卡改成底部抽屜。

## Review Focus

1. **走到一半改目的地**（走向 07 時點 02）→ 從目前位置直接改走 02，不排隊、不瞬移。測試在 Task 5。
2. **人被 WASD 走離路面後才點站** → 先直線走回最近的路面點，再沿路走。測試在 Task 3（純邏輯）、Task 5（e2e）。
3. **走到一半縮放視窗或轉向** → canvas 與標籤重新排版，全景仍框得住全部站點。測試在 Task 4、Task 5。
4. **無效的深連結、瀏覽器上一頁/下一頁** → 不認得的 id 回全景；上一頁回到前一個畫面；console 沒有錯誤。測試在 Task 10。
5. **沒有 WebGL，或使用中 context lost** → 前者導向 `portfolio.html`，後者顯示提示和純文字版連結。測試在 Task 11。

## 檔案結構

```
.github/workflows/pages.yml     單元測試 → 上傳 site/ → 部署
package.json  playwright.config.js  .gitignore
docs/                           spec、本計畫、spike
scripts/render-stills.mjs       產生 poster / og 圖
tests/unit/*.test.js            node --test
tests/unit/color.js             ΔE76、對比度的測試輔助
tests/e2e/*.spec.js  tests/e2e/helpers.js
site/
  index.html  portfolio.html  styles.css  data.js
  assets/  resume.pdf poster.webp og.png favicon.svg
  vendor/three/  three.module.min.js  addons/{geometries/RoundedBoxGeometry.js, renderers/CSS2DRenderer.js}
  vendor/fonts/  plex-sans-{400,500,600}.woff2  plex-mono-{400,500}.woff2
  src/main.js  src/portfolio.js
  src/lib/   content.js route.js path.js travel.js move.js layout.js lanes.js
  src/world/ viewport.js camera.js kit.js textures.js die.js roadMesh.js labels.js person.js controls.js lanes.js finale.js
  src/world/stations/ index.js arch.js rtl.js verif.js syn.js pnr.js signoff.js tapeout.js fpga.js
  src/ui/    card.js stepper.js toast.js intro.js
```

**測試掛鉤**：網址帶 `?test=1` 時，`main.js` 會暴露 `window.__chipflow`：
`{ ready: Promise<void>, state(): {view, stageId, artifact, travelling, pos:{x,z}, finaleCount}, travelTo(id): Promise<void>, setSpeed(k): void, demo(id, mode): Promise<void>, lanes(): {id, visible, highlighted}[], highlight(id|null): void, renderer, loseContext(): void }`。各 Task 依序補上自己用到的成員。

**e2e 選擇器**：
- 進度條按鈕 `[data-step="<id>"]`、站卡 `#card`（標題 `#card h2`，晶片列 `#card [data-project]`，工具列 `#card [data-tool]`）
- 3D 標籤 `.lbl[data-stage]`、提示 `#toast`、開場卡 `#intro`、結尾卡 `#end`
- 履歷 `a#resume`、About `#about`

`tests/e2e/helpers.js` 提供：
- `open(page, hash = '')`：開啟 `/?test=1${hash}`，等 `__chipflow.ready`，再呼叫 `__chipflow.setSpeed?.(8)`（Task 5 之前還沒有這個函式）
- `expectLabelsInViewport(page, n)`：`n` 個 `.lbl` 的外框都在視窗內

---

### Task 1：Repo 骨架與內容資料

**Files:**
- Create: `package.json`、`.gitignore`、`site/data.js`、`tests/unit/color.js`、`tests/unit/data.test.js`

**Interfaces:**
- Produces：`site/data.js` export
  - `STATIONS`：7 筆，依流程順序。每筆 `{id, n, short, abbr, name, color, question, lay, pos:[x,z]}`
  - `SPUR`：`{id:'fpga', n:null, short:'FPGA', abbr:'FPGA', name:'FPGA prototype', color:'#2E7D4F', question, lay, from:'verif', pos:[21,-30]}`
  - `PROJECTS`：`Record<id, {name, where, color, lane:StageId[], fpga:boolean, summary, notes:Partial<Record<StageId,string>>, links:{label,href}[]}>`
  - `TOOLS`：`Record<StageId, {name, where, note, links:{label,href}[]}[]>`
  - `PERSON`：`{name, role, summary, education:{school, degree, years}[], now, email, linkedin, github, resume:'assets/resume.pdf'}`
- Produces：`tests/unit/color.js` export `deltaE76(hexA, hexB): number`、`contrast(hexFg, hexBg): number`

- [ ] **Step 1：建立 repo**

`git init`。`package.json`：
- `{"type":"module","private":true}`
- scripts：`"test:unit": "node --test tests/unit/"`、`"test:e2e": "playwright test"`、`"serve": "python3 -m http.server 8123 --bind 127.0.0.1 --directory site"`

`.gitignore`：`node_modules/`、`test-results/`、`playwright-report/`。

把 spec、本計畫複製到 `docs/`，`chipflow-spike/` 複製到 `docs/spike/`。

- [ ] **Step 2：寫失敗的測試 `tests/unit/data.test.js`**

```js
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { STATIONS, SPUR, PROJECTS, TOOLS, PERSON } from '../../site/data.js';
import { deltaE76 } from './color.js';
const ALL = ['arch','rtl','verif','syn','pnr','signoff','tapeout'];
const LANES = { bci: ALL, gcn: ALL, attn: ALL.slice(0,5), demod: ALL.slice(0,5), genesys: ALL.slice(0,3),
  dpsa: ALL.slice(0,2), cnn: ['arch'], packet: ['rtl'], mips: ['rtl'], 'fpga-game': [] };
const FPGA = ['bci', 'genesys', 'fpga-game'];
test('seven stations in flow order', () => {
  assert.deepEqual(STATIONS.map(s => s.id), ALL);
  assert.deepEqual(STATIONS.map(s => s.n), [1,2,3,4,5,6,7]);
  assert.deepEqual(STATIONS.map(s => s.abbr), ['ARCH','RTL','VERIF','SYN','PnR','S/O','T/O']);
  assert.deepEqual(STATIONS.map(s => s.pos), [[-18,-20],[-2,-20],[14,-20],[14,2],[-2,2],[-18,2],[26,24]]);
});
test('station accents match spec §7', () => assert.deepEqual(
  [...STATIONS, SPUR].map(s => s.color.toUpperCase()),
  ['#4C7DD9','#2F9FA8','#2F9E6B','#7F9A22','#D98A1C','#D0623A','#B8901E','#2E7D4F']));
test('lanes match spec §5.2', () => {
  assert.deepEqual(Object.keys(PROJECTS), Object.keys(LANES));
  for (const [id, lane] of Object.entries(LANES)) assert.deepEqual(PROJECTS[id].lane, lane, id);
  for (const id in PROJECTS) assert.equal(PROJECTS[id].fpga, FPGA.includes(id), id);
});
test('notes only on stages the project touched', () => { for (const [id, p] of Object.entries(PROJECTS))
  for (const k of Object.keys(p.notes)) assert.ok(p.lane.includes(k) || (k === 'fpga' && p.fpga), `${id}.${k}`); });
test('tools match spec §5.3', () => assert.deepEqual(
  Object.fromEntries(Object.entries(TOOLS).map(([k, v]) => [k, v.map(t => t.name)])),
  { arch: ['TriOpt','CIM DSE framework','Trails'], rtl: ['Fast-FIR RTL generator','Memory-selection & BIST generator'],
    pnr: ['MBFF optimization','Macro placement'], signoff: ['IR-drop predictors'] }));
test('links match spec §5.4', () => {
  const gh = r => `https://github.com/inQuitiVe/${r}`;
  const got = {}; for (const [id, p] of Object.entries(PROJECTS)) if (p.links.length) got[id] = p.links.map(l => l.href);
  for (const list of Object.values(TOOLS)) for (const t of list) if (t.links.length) got[t.name] = t.links.map(l => l.href);
  assert.deepEqual(got, {
    attn: ['https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator'],
    dpsa: [gh('ECE284-Final-VLSI-Scream')], cnn: [gh('YOLOv5_SD4Quant')], 'fpga-game': [gh('DCLAB-Final')],
    'CIM DSE framework': [gh('Full-Stack-Accelerator-Optimization')], 'Macro placement': [gh('111-2_EDAFinal')],
    'IR-drop predictors': [gh('MAML-PowerNet')] });
});
test('no placeholder text', () => { const s = JSON.stringify({ STATIONS, SPUR, PROJECTS, TOOLS, PERSON });
  assert.doesNotMatch(s, /to write|TODO|TBD|lorem|"href":"#"/i); });
test('no phone number, three public contacts', () => {
  assert.doesNotMatch(JSON.stringify(PERSON), /\(?\d{3}\)?[ -]\d{3}-\d{4}/);
  assert.equal(PERSON.email, 'c8chiu@ucsd.edu');
  assert.equal(PERSON.linkedin, 'https://www.linkedin.com/in/chi-han-chiu/');
  assert.equal(PERSON.github, 'https://github.com/inQuitiVe');
});
test('lane colours are distinguishable (ΔE76 ≥ 18)', () => {
  const lanes = ['bci','gcn','attn','demod','genesys','dpsa'].map(id => PROJECTS[id].color);
  const accents = [...STATIONS, SPUR].map(s => s.color);
  lanes.forEach((a, i) => { lanes.slice(i + 1).forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`));
                            accents.forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`)); });
});
```

- [ ] **Step 3：跑測試，確認失敗**

Run：`npm run test:unit`
Expected：FAIL，`Cannot find module '../../site/data.js'`

- [ ] **Step 4：實作 `tests/unit/color.js` 與 `site/data.js`**

`color.js`：sRGB → CIE Lab（D65）求歐氏距離；`contrast` 用 WCAG 相對亮度公式。

`data.js`：從 `docs/spike/data.js` 移植，再改這些地方：
- 站點色照 §7；tapeout 的 `pos` 改成 `[26,24]`；每站加上 `abbr`
- 加 `SPUR`（文案照 §5.1）
- gcn 色 `#0B7285`、demod 色 `#862E9C`；加 `fpga-game`（色 `#F08C00`，名稱 `Voice-controlled FPGA parkour game`）
- 每個專案都要有 `fpga` 與 `links`
- bci 的 `notes.fpga`：`Mapped the algorithms to a Xilinx KC705 FPGA before tape-out.`
- genesys 的 `notes.fpga`：`Deployed on FPGA to validate untiled, batched and multi-tile workloads.`
- 刪掉所有 `href:'#'` 的連結；連結只放 §5.4 列的那些
- 工具改成每筆都有 `links`

`PERSON` 從 `Resume_v6.pdf` 抄：
- `summary`：履歷的 SUMMARY 句
- `education`：UC San Diego, M.S. Computer Engineering, 2025–2026（預計 Dec 2026）；National Taiwan University, B.S. Electrical Engineering, 2019–2023
- `now`：`Research Assistant, System Energy Efficiency Lab (UCSD)`

`where` 欄位只用履歷上寫的機構，不知道的寫 `Project`。

- [ ] **Step 5：跑測試，確認通過**

Run：`npm run test:unit`
Expected：PASS（9 tests）

- [ ] **Step 6：Commit**

```bash
git add -A && git commit -m "feat: content data with spec-locked tests"
```

---

### Task 2：內容查詢與深連結（純邏輯）

**Files:**
- Create: `site/src/lib/content.js`、`site/src/lib/route.js`、`tests/unit/content.test.js`、`tests/unit/route.test.js`

**Interfaces:**
- Consumes：Task 1 的 `site/data.js`
- Produces：`content.js`
  - `FLOW = ['arch','rtl','verif','fpga','syn','pnr','signoff','tapeout']`
  - `stageById(id)`
  - `projectsAt(stageId): (Project & {id})[]`：依 `PROJECTS` 的 key 順序
  - `laneProjects(): (Project & {id})[]`：走過的站加上 fpga 合計 ≥ 2 站
  - `stagesOfProject(id): StageId[]`：依 FLOW 排序
  - `spanLabel(id): string`
  - `noteFor(projectId, stageId): string`
  - `toolsAt(stageId): Tool[]`
  - `nextStage(id)`、`prevStage(id)`：回傳 `StageId|null`
  - `stageLabel(id): string`
- Produces：`route.js`
  - `parseHash(hash): Route`
  - `formatRoute(route): string`
  - Route 是以下其中之一：`{view:'overview'}`、`{view:'stage',id}`、`{view:'project',id}`、`{view:'projects'}`、`{view:'about'}`

- [ ] **Step 1：寫失敗的測試**

```js
// content.test.js
test('projectsAt syn lists the four chips that reached synthesis', () =>
  assert.deepEqual(projectsAt('syn').map(p => p.id), ['bci','gcn','attn','demod']));
test('projectsAt fpga', () => assert.deepEqual(projectsAt('fpga').map(p => p.id), ['bci','genesys','fpga-game']));
test('laneProjects are the six multi-stage designs', () =>
  assert.deepEqual(laneProjects().map(p => p.id), ['bci','gcn','attn','demod','genesys','dpsa']));
test('stagesOfProject puts fpga after verif', () =>
  assert.deepEqual(stagesOfProject('bci'), ['arch','rtl','verif','fpga','syn','pnr','signoff','tapeout']));
test('spanLabel', () => {
  assert.equal(spanLabel('gcn'), 'ARCH → T/O');   assert.equal(spanLabel('bci'), 'ARCH → T/O + FPGA');
  assert.equal(spanLabel('attn'), 'ARCH → PnR');  assert.equal(spanLabel('genesys'), 'ARCH → VERIF + FPGA');
  assert.equal(spanLabel('mips'), 'RTL');         assert.equal(spanLabel('fpga-game'), 'FPGA');
});
test('noteFor falls back to summary', () => {
  assert.equal(noteFor('demod', 'pnr'), PROJECTS.demod.notes.pnr);
  assert.equal(noteFor('demod', 'syn'), PROJECTS.demod.summary);
});
test('next/prev walk the main road; fpga hangs off verif', () => {
  assert.equal(nextStage('verif'), 'syn'); assert.equal(prevStage('arch'), null); assert.equal(nextStage('tapeout'), null);
  assert.equal(prevStage('fpga'), 'verif'); assert.equal(nextStage('fpga'), 'syn');
});
test('stageLabel', () => { assert.equal(stageLabel('verif'), '03 Verification'); assert.equal(stageLabel('fpga'), 'FPGA prototype'); });
// route.test.js
test('parseHash', () => {
  assert.deepEqual(parseHash(''), { view: 'overview' });       assert.deepEqual(parseHash('#syn'), { view: 'stage', id: 'syn' });
  assert.deepEqual(parseHash('#fpga'), { view: 'stage', id: 'fpga' }); assert.deepEqual(parseHash('#p=bci'), { view: 'project', id: 'bci' });
  assert.deepEqual(parseHash('#projects'), { view: 'projects' }); assert.deepEqual(parseHash('#about'), { view: 'about' });
  assert.deepEqual(parseHash('#p=nope'), { view: 'overview' }); assert.deepEqual(parseHash('#zzz'), { view: 'overview' });
});
test('formatRoute round-trips', () => { for (const h of ['', '#syn', '#fpga', '#p=bci', '#projects', '#about'])
  assert.equal(formatRoute(parseHash(h)), h); });
```

- [ ] **Step 2：跑測試，確認失敗**

Run：`npm run test:unit`
Expected：FAIL，content.js / route.js 找不到

- [ ] **Step 3：實作 `content.js` 與 `route.js`**

依上面 Interfaces 的簽名實作。`spanLabel` 用各站的 `abbr`，`stageLabel` 的編號補成兩位數。

- [ ] **Step 4：跑測試，確認通過**

Run：`npm run test:unit`
Expected：PASS

- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: content queries and hash routes"
```

---

### Task 3：路線幾何、移動規劃、站點配置（純邏輯）

**Files:**
- Create: `site/src/lib/path.js`、`site/src/lib/travel.js`、`site/src/lib/move.js`、`site/src/lib/layout.js`、`site/src/lib/lanes.js`
- Test: `tests/unit/path.test.js`、`tests/unit/travel.test.js`、`tests/unit/layout.test.js`

**Interfaces:**
- Produces：`path.js`
  - `createRoad(): Road`。Road 有：
    - `main`、`spur`：Track
    - `joinS`：支線在主路上的分岔點
    - `stationAt`：`Record<StageId, {track:'main'|'spur', s}>`
    - `bounds`：`{x0:-40, x1:40, z0:-36, z1:34}`
  - Track 有：`length`、`pointAt(s) → {x,z}`、`tangentAt(s) → {x,z}`（單位向量）、`nearest(x,z) → {s,d}`
  - `offsetPoint(track, s, off) → {x,z}`：正值在行進方向右側，法向量 `(-t.z, t.x)`
  - 常數：`ROAD_HALF = 1.6`、`LANE_FIRST = 2.4`、`LANE_STEP = 0.55`、`LANE_HALF = 0.175`
  - `laneOffset(i) = LANE_FIRST + i * LANE_STEP`
- Produces：`travel.js`
  - `planTravel(road, from, toStageId): Leg[]`
    - from 是 `{track:'main'|'spur', s}` 或 `{track:'free', x, z}`
    - Leg 是 `{track:'free', from:{x,z}, to:{x,z}}` 或 `{track:'main'|'spur', s0, s1}`
  - `stationsPassed(road, legs, toStageId): StageId[]`：依經過順序，不含目的地
  - `legsLength(legs): number`
  - `travelDuration(dist) = clamp(dist / 9, 0.6, 4)`
  - `sampleLegs(road, legs, t) → {x, z, heading, leg}`：t ∈ [0,1]，依總長度用 easeInOutCubic
- Produces：`move.js`
  - `stepFree(pos, dir, dist, rects, bounds) → {x,z}`：逐軸擋住，可以沿牆滑動
  - `PERSON_R = 0.5`
- Produces：`layout.js`
  - `LAYOUT: Record<StageId, {side:'left'|'end', w, d}>`
  - `footprintRect(road, id) → {x0,x1,z0,z1}`
- Produces：`lanes.js`
  - `laneRanges(road, projectId) → {main:[s0,s1]|null, spur:[0, len]|null}`

**路線**（照抄 spike 的 S 形路，單位：世界座標）：
1. 直線 (−40,−20)→(22,−20)
2. 圓弧：圓心 (22,−9)、R = 11，θ 從 −π/2 → π/2（x = cx + R cos θ，z = cz + R sin θ）
3. 直線 (22,2)→(−22,2)
4. 圓弧：圓心 (−22,13)、R = 11，θ 從 −π/2 → −3π/2
5. 直線 (−22,24)→(40,24)

支線：(21,−20)→(21,−30)。

站點位置取 `data.js` 的 `pos` 投影到路上。建築一律放在行進方向**左側**；FPGA 的建築放在支線**盡頭**。車道在右側。

- [ ] **Step 1：寫失敗的測試**

```js
// path.test.js
const road = createRoad(); const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);
test('main road length and station arc-lengths', () => {
  near(road.main.length, 237.115); near(road.joinS, 61); near(road.spur.length, 10);
  const s = Object.fromEntries(Object.entries(road.stationAt).map(([k, v]) => [k, v.s]));
  near(s.arch, 22); near(s.rtl, 38); near(s.verif, 54); near(s.syn, 104.558); near(s.pnr, 120.558);
  near(s.signoff, 136.558); near(s.tapeout, 223.115); near(s.fpga, 10); assert.equal(road.stationAt.fpga.track, 'spur');
});
test('every station pos lies on the road', () => { for (const st of [...STATIONS, SPUR]) {
  const t = road.stationAt[st.id]; const p = road[t.track].pointAt(t.s); near(p.x, st.pos[0]); near(p.z, st.pos[1]); } });
test('road is continuous', () => { for (let s = 0; s < road.main.length - 0.5; s += 0.5) {
  const a = road.main.pointAt(s), b = road.main.pointAt(s + 0.5); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= 0.5001); } });
test('nearest inverts pointAt', () => { for (const s of [5, 70, 110, 160, 230]) {
  const p = road.main.pointAt(s); const n = road.main.nearest(p.x, p.z); near(n.s, s); near(n.d, 0); } });
test('positive offset is right of travel', () => { const p = offsetPoint(road.main, 10, 2); near(p.z, -18); });
// travel.test.js
test('main → main goes straight along the road', () =>
  assert.deepEqual(planTravel(road, { track: 'main', s: 22 }, 'syn'), [{ track: 'main', s0: 22, s1: road.stationAt.syn.s }]));
test('into the spur passes the join', () => { const legs = planTravel(road, { track: 'main', s: 22 }, 'fpga');
  assert.deepEqual(legs.map(l => l.track), ['main', 'spur']); near(legs[0].s1, 61); });
test('off-road start walks to the nearest road point first', () => {
  const legs = planTravel(road, { track: 'free', x: 0, z: -10 }, 'rtl');
  assert.equal(legs[0].track, 'free'); near(legs[0].to.z, -20); near(legs[0].to.x, 0); });
test('stationsPassed in order, destination excluded', () => {
  const legs = planTravel(road, { track: 'main', s: 22 }, 'pnr');
  assert.deepEqual(stationsPassed(road, legs, 'pnr'), ['rtl', 'verif', 'syn']); });
test('travelDuration clamps', () => { near(travelDuration(1), 0.6); near(travelDuration(18), 2); near(travelDuration(237), 4); });
test('stepFree is blocked by a footprint and by die bounds', () => {
  const r = [{ x0: 1, x1: 3, z0: -1, z1: 1 }];
  assert.ok(stepFree({ x: 0, z: 0 }, { x: 1, z: 0 }, 2, r, road.bounds).x <= 1 - PERSON_R + 1e-9);
  assert.ok(stepFree({ x: 39, z: 0 }, { x: 1, z: 0 }, 5, [], road.bounds).x <= 40 - PERSON_R + 1e-9); });
// layout.test.js
test('no footprint overlaps another, the road or a lane, and all stay on the die', () => {
  const rects = [...STATIONS, SPUR].map(s => footprintRect(road, s.id));
  rects.forEach((a, i) => rects.slice(i + 1).forEach(b => assert.ok(!overlap(a, b))));
  rects.forEach(r => assert.ok(r.x0 >= -40 && r.x1 <= 40 && r.z0 >= -36 && r.z1 <= 34));
  const outer = laneOffset(5) + LANE_HALF;
  for (const [track, right] of [['main', outer], ['spur', outer]])
    for (let s = 0; s <= road[track].length; s += 0.25) for (let o = -ROAD_HALF; o <= right; o += 0.25) {
      const p = offsetPoint(road[track], s, o); rects.forEach(r => assert.ok(!inside(p, r), `${track}@${s}/${o}`)); }
});
test('laneRanges', () => {
  assert.deepEqual(laneRanges(road, 'dpsa'), { main: [22, 38], spur: null });
  const g = laneRanges(road, 'genesys'); near(g.main[1], 61); assert.deepEqual(g.spur, [0, 10]);
  assert.equal(laneRanges(road, 'mips').main, null);
});
```

（`overlap`、`inside` 是寫在 layout.test.js 裡的兩行輔助函式。）

- [ ] **Step 2：跑測試，確認失敗**

Run：`npm run test:unit`
Expected：FAIL，lib 模組找不到

- [ ] **Step 3：實作五個 lib 模組**

- `path.js`：每一段都能直接算出弧長（直線與圓弧），所以 `pointAt` 是分段公式，不必取樣；`nearest` 對每段做解析投影，取距離最小的。
- `LAYOUT` 預設尺寸（w × d）：arch 9×7、rtl 6×8、verif 8×6、syn 9×6、pnr 9×7、signoff 7×7、tapeout 9×7、fpga 6×5。layout 測試若失敗，**只調整這些尺寸**，不動路線或站點位置。
- `laneRanges`：
  - 主路車道從第一站的 s 畫到最後一站的 s
  - 有 fpga 的專案，主路車道至少延伸到 `joinS`
  - 單站的專案回傳 `null`

- [ ] **Step 4：跑測試，確認通過**

Run：`npm run test:unit`
Expected：PASS

- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: road geometry, travel planner, station layout"
```

---

### Task 4：3D 基底（晶片、路、標籤、鏡頭）與 e2e 測試架構

**Files:**
- Create: `site/vendor/three/**`、`site/vendor/fonts/*.woff2`、`site/index.html`、`site/styles.css`
- Create: `site/src/world/{viewport,camera,kit,die,roadMesh,labels}.js`、`site/src/main.js`
- Create: `playwright.config.js`、`tests/e2e/helpers.js`、`tests/e2e/world.spec.js`

**Interfaces:**
- Consumes：Task 3 的 `createRoad`、`offsetPoint`、`ROAD_HALF`；Task 2 的 `stageById`、`stageLabel`
- Produces：
  - `createViewport(container) → {renderer, scene, camera, labelRenderer, isMobile, setInset(px), resize(), render()}`
    - `setInset` 用 `camera.setViewOffset` 把畫面中心往左推，讓出站卡的寬度
  - `createCameraRig(viewport, road) → {overview(), follow(), cut(), update(dt, target:{x,z})}`
  - `kit.js`：`P`（調色盤）、`box(w,h,d,color,r=0.09)`、`edges(mesh)`、`mat(color, opts)`、`canvasTex(w,h,draw)`，從 `docs/spike/styles.js` 移植
  - `createDie(road) → Group`
  - `createRoadMesh(road) → Group`：含主路、支線、中線虛線，以及主路盡頭的 `To the fab` 大門
  - `createStationLabel(stageId) → {object: CSS2DObject, element}`：`element` 有 `.lbl` class 與 `data-stage` 屬性，內容是 `03 / 07` + 名稱 + `question`，並附細引線

- [ ] **Step 1：放入依賴與 Playwright**

- 從 npm 的 `three@0.165.0` 套件取 `build/three.module.min.js`、`examples/jsm/geometries/RoundedBoxGeometry.js`、`examples/jsm/renderers/CSS2DRenderer.js`，放進 `site/vendor/three/`
- 從 `@fontsource/ibm-plex-sans` 與 `@fontsource/ibm-plex-mono` 取 latin woff2
- 看一下 fontsource CSS 的 `unicode-range`：如果不含 `→`（U+2192）、`↗`（U+2197），這兩個字元交給系統字體，可以接受
- `npm i -D @playwright/test && npx playwright install chromium`

`playwright.config.js`：
- `webServer`：用 `npm run serve`，`url` 是 `http://127.0.0.1:8123`
- 兩個 project：`desktop` viewport 1440×860，`mobile` viewport 375×812 且 `hasTouch`
- `launchOptions.args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']`

- [ ] **Step 2：寫失敗的 e2e `tests/e2e/world.spec.js`**

```js
test('loads with no console errors and no third-party requests', async ({ page }) => {
  const errors = [], foreign = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('request', r => !r.url().startsWith('http://127.0.0.1:8123') && foreign.push(r.url()));
  await open(page); expect(errors).toEqual([]); expect(foreign).toEqual([]);
});
test('overview frames all eight station labels', async ({ page }) => {
  await open(page); await expectLabelsInViewport(page, 8);   // helper: every .lbl box inside window bounds
  await page.screenshot({ path: 'test-results/world-overview.png' });
});
test('overview still frames every label after a resize', async ({ page }) => {
  await open(page); await page.setViewportSize({ width: 900, height: 1100 }); await expectLabelsInViewport(page, 8);
  const c = await page.locator('canvas').first().boundingBox(); expect(c.width).toBe(900);
});
```

- [ ] **Step 3：跑測試，確認失敗**

Run：`npx playwright test tests/e2e/world.spec.js`
Expected：FAIL，`__chipflow` undefined

- [ ] **Step 4：實作上面的 world 模組、`index.html`、`styles.css`、最小版的 `main.js`**

- `index.html`：import map 把 `three` 指到 `./vendor/three/three.module.min.js`，`three/addons/` 指到 `./vendor/three/addons/`；先放 `<link rel="icon" href="data:,">`，避免 favicon 404 觸發 console 錯誤（Task 13 換成正式的）
- `styles.css`：
  - `:root` 宣告 Global Constraints 的介面色變數
  - `@font-face` 指到 `vendor/fonts`
  - `.lbl` 樣式照抄 `docs/spike/styles.html` 的 gallery 版
- `main.js`：建 viewport、晶片、路、8 個標籤，鏡頭用全景；暴露 `?test=1` 的掛鉤（目前只有 `ready`、`state`、`renderer`）
- 晶片表面：standard-cell 列線、pad 環（離路 3.4 以內的 pad 拿掉）、零散的巨集模組板塊（只放在後方與兩側，前景留白）
- 解析度與陰影：`renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2))`；陰影貼圖依 Global Constraints

- [ ] **Step 5：跑測試，確認通過，再看截圖**

Run：`npx playwright test tests/e2e/world.spec.js`
Expected：PASS（desktop、mobile 兩個 project）。打開 `test-results/world-overview.png`，跟 `docs/spike/samples/style-A-gallery-model.png` 比對材質與光線。

- [ ] **Step 6：Commit**

```bash
git add -A && git commit -m "feat: die, road, labels and camera with e2e harness"
```

---

### Task 5：主角、筆電投影、移動

**Files:**
- Create: `site/src/world/person.js`、`site/src/world/textures.js`、`site/src/world/controls.js`、`tests/e2e/move.spec.js`
- Modify: `site/src/main.js`（接上 controls；掛鉤加 `travelTo`、`setSpeed`）

**Interfaces:**
- Consumes：Task 3 的 `planTravel`、`stationsPassed`、`sampleLegs`、`travelDuration`、`stepFree`、`footprintRect`；Task 4 的 `kit`、viewport、camera rig
- Produces：
  - `artifactTexture(stageId) → CanvasTexture`
    - arch 方塊圖、rtl 程式碼、verif 波形、syn 網表、pnr 版圖、signoff 蓋章的版圖、tapeout 晶圓、fpga 開發板
    - 波形、程式碼、網表的畫法從 spike 移植
  - `createPerson() → {group, setArtifact(stageId), update(dt, moving)}`
    - 抽象人形：膠囊組成、無五官、縮放 1.3，抱著筆電
    - 筆電上方漂著一張 sprite 顯示 artifact
  - `createControls(world, {onArrive(id), onPass(id)}) → {travelTo(id): Promise<void>, cancel(), update(dt), state}`
    - WASD / 方向鍵自由走（用 `stepFree` 撞建築和晶片邊界）
    - 點地面就直線走過去
    - 新的 `travelTo` 會取消舊的：舊的 Promise resolve，由新的從目前位置重新規劃
- artifact 的規則：顯示「最後到達或經過的站」

- [ ] **Step 1：寫失敗的 e2e**

```js
test('travelTo arrives and updates the laptop artifact', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.travelTo('pnr'));
  const s = await page.evaluate(() => __chipflow.state());
  expect(s.stageId).toBe('pnr'); expect(s.artifact).toBe('pnr'); expect(s.travelling).toBe(false);
});
test('retargeting mid-walk goes to the new target without queuing', async ({ page }) => {   // Review Focus 1
  await open(page); await page.evaluate(() => __chipflow.travelTo('arch'));
  await page.evaluate(() => { __chipflow.travelTo('tapeout'); });
  await page.waitForTimeout(300); await page.evaluate(() => __chipflow.travelTo('rtl'));
  await page.waitForTimeout(800); const s = await page.evaluate(() => __chipflow.state());
  expect(s.stageId).toBe('rtl'); expect(s.travelling).toBe(false);
});
test('walking off-road with WASD, then travelling, returns to the road first', async ({ page }) => {   // Review Focus 2
  await open(page); await page.evaluate(() => __chipflow.travelTo('pnr'));
  await page.keyboard.down('KeyW'); await page.waitForTimeout(600); await page.keyboard.up('KeyW');   // north: lanes side, no building
  const off = (await page.evaluate(() => __chipflow.state())).pos;
  expect(Math.abs(off.z - 2)).toBeGreaterThan(1);
  await page.evaluate(() => __chipflow.travelTo('syn'));
  expect((await page.evaluate(() => __chipflow.state())).stageId).toBe('syn');
});
test('resize during a walk keeps the canvas matched to the window', async ({ page }) => {   // Review Focus 3
  await open(page); const p = page.evaluate(() => __chipflow.travelTo('tapeout'));
  await page.setViewportSize({ width: 812, height: 375 }); await p;
  expect((await page.locator('canvas').first().boundingBox()).width).toBe(812);
});
```

- [ ] **Step 2：跑測試，確認失敗**

Run：`npx playwright test tests/e2e/move.spec.js`
Expected：FAIL，`travelTo is not a function`

- [ ] **Step 3：實作 person、textures、controls，接上 main.js**

- 鏡頭在走路時用 `follow()`，平滑追人
- 每一幀的 dt 上限 0.05 s，避免背景分頁回來時人瞬移

- [ ] **Step 4：跑測試，確認通過**

Run：`npx playwright test tests/e2e/move.spec.js`
Expected：PASS

- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: person with laptop artifact and road travel"
```

---

### Task 6：站點 ①②③（Architecture、RTL/HLS、Verification）

**Files:**
- Create: `site/src/world/stations/{index,arch,rtl,verif}.js`、`tests/e2e/stations.spec.js`
- Modify: `site/src/main.js`（到站時播示範；掛鉤加 `demo`）

**Interfaces:**
- Consumes：Task 4 的 `kit`；Task 5 的 `artifactTexture`；Task 3 的 `LAYOUT`、`footprintRect`
- Produces：
  - 每個站點模組：`export function build(kit) → {group, playDemo(mode:'full'|'short'): Promise<void>, update(dt), reset()}`
    - group 用區域座標：路邊在 z = 0，建築往 −z 延伸，寬度與深度照 `LAYOUT`
  - `stations/index.js`：`placeStations(road, kit, reducedMotion) → Record<StageId, Handle>`
    - 依站點位置與行進方向的左側擺放並旋轉
    - `reducedMotion` 為 true 時，`playDemo` 直接跳到結束狀態並立刻 resolve
- 到站規則（main.js）：第一次到站播 `full`，之後播 `short`；同一時間最多一個示範在播

建築與動畫照 §6：
- ① 玻璃設計室：展台上浮著方塊圖；方塊依序就位、箭頭連起來，一條瓶頸路徑亮起
- ② 螢幕塔：Verilog 一行行打上去然後定住
- ③ 波形牆實驗室 + 跨在路上的掃描門：測試向量穿過，抓到一個紅色錯誤，修正後轉綠
  - 從 `docs/spike/styles.js` 移植

工具展台（Task 10 會用到）：放在建築旁邊的小台座，模型用該站主題色。

- [ ] **Step 1：寫失敗的 e2e**

```js
for (const id of ['arch', 'rtl', 'verif']) test(`${id}: demo timings and screenshot`, async ({ page }) => {
  await open(page); await page.evaluate(i => __chipflow.travelTo(i), id);
  let t = Date.now(); await page.evaluate(i => __chipflow.demo(i, 'full'), id);  expect(Date.now() - t).toBeLessThan(3200 / 8 + 500);
  t = Date.now();     await page.evaluate(i => __chipflow.demo(i, 'short'), id); expect(Date.now() - t).toBeLessThan(1200 / 8 + 500);
  await page.screenshot({ path: `test-results/station-${id}.png` });
});
test('reduced motion: demos resolve at once', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await open(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const t = Date.now(); await page.evaluate(() => __chipflow.demo('verif', 'full')); expect(Date.now() - t).toBeLessThan(200);
});
```

（`setSpeed(8)` 也會套用到示範動畫的時間軸。）

- [ ] **Step 2：跑測試，確認失敗**

Run：`npx playwright test tests/e2e/stations.spec.js`
Expected：FAIL

- [ ] **Step 3：實作三站、`placeStations`、到站播放**

- [ ] **Step 4：跑測試，確認通過，再看截圖**

Run：`npx playwright test tests/e2e/stations.spec.js`
Expected：PASS。逐張對照 §6：三棟建築互不相同，只有會動的零件用主題色。

- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: architecture, RTL and verification stations"
```

---

### Task 7：站點 ④⑤⑥（Synthesis、Place & Route、Sign-off）

**Files:**
- Create: `site/src/world/stations/{syn,pnr,signoff}.js`
- Modify: `tests/e2e/stations.spec.js`：迴圈加入 `'syn','pnr','signoff'`

**Interfaces：** 跟 Task 6 一樣的站點模組介面。

建築與動畫照 §6：
- ④ 進料斗 + 機身 + 輸送帶：程式碼方塊掉進料斗，另一頭吐出一排排邏輯閘小磚
- ⑤ 格線平台 + 龍門吊車：吊車擺好模組，M2/M3 金屬線自己長出來，via 一個個冒出
  - ④⑤ 從 spike 移植
- ⑥ 檢查塔：地板是 IR-drop 熱圖，牆上有時序時鐘；熱圖從紅退成綠，最後蓋上 ✓ 章
- PnR 與 Sign-off 有工具，照 Task 6 的規則放工具展台

- [ ] **Step 1：把三個 id 加進測試迴圈**
- [ ] **Step 2：跑測試，確認新的三個失敗**

Run：`npx playwright test tests/e2e/stations.spec.js`

- [ ] **Step 3：實作三站**
- [ ] **Step 4：跑測試，確認通過，再對照 §6 看截圖**
- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: synthesis, place-and-route and sign-off stations"
```

---

### Task 8：站點 ⑦ Tape-out、FPGA 支線、終點演出

**Files:**
- Create: `site/src/world/stations/{tapeout,fpga}.js`、`site/src/world/finale.js`、`tests/e2e/finale.spec.js`
- Modify: `tests/e2e/stations.spec.js`：迴圈加入 `'tapeout','fpga'`

**Interfaces:**
- Produces：`playFinale(world) → Promise<void>`
  - 鏡頭往後拉，晶片縮成整片晶圓上的一顆 die，周圍是同樣的 die 陣列（InstancedMesh）
  - 結束後呼叫 `world.onFinaleEnd()`
- Tape-out 第一次 `full` 到站：光罩降下、晶圓升起旋轉 → `playFinale`
- Tape-out 的 `short`：不演終點，只顯示結尾卡（Task 11）
- FPGA：工作台上一塊開發板（綠色 PCB、晶片、LED）；LED 跑出一段閃爍圖樣

- [ ] **Step 1：寫失敗的 e2e**

```js
test('first arrival at tape-out plays the finale once', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  await expect.poll(() => page.evaluate(() => __chipflow.state().view)).toBe('finale-done');
  await page.screenshot({ path: 'test-results/finale.png' });
  await page.evaluate(() => __chipflow.travelTo('pnr')); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  expect(await page.evaluate(() => __chipflow.state().finaleCount)).toBe(1);
});
```

（`state()` 加上 `finaleCount`；`view` 在演出結束後變成 `'finale-done'`，直到下一次移動。）

- [ ] **Step 2：跑測試，確認失敗**
- [ ] **Step 3：實作 tapeout、fpga、finale**
- [ ] **Step 4：跑測試，確認通過，再對照 §6 看截圖**
- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: tape-out, FPGA bench and wafer finale"
```

---

### Task 9：車道

**Files:**
- Create: `site/src/world/lanes.js`、`tests/e2e/lanes.spec.js`
- Modify: `site/src/main.js`（掛鉤加 `lanes()`，回傳 `[{id, visible, highlighted}]`）

**Interfaces:**
- Consumes：Task 3 的 `laneRanges`、`laneOffset`、`offsetPoint`；Task 2 的 `laneProjects`
- Produces：`createLaneMeshes(road) → {group, highlight(projectId|null), update(dt)}`
  - 每個 lane 是一條 ribbon：寬 `2 * LANE_HALF`，在 `laneOffset(i)` 處
  - 主路與支線各一段，顏色用專案色
  - `highlight(id)`：其他車道降到 25% 不透明；被選的車道上有光點沿車道來回跑
  - `highlight(null)`：全部恢復

- [ ] **Step 1：寫失敗的 e2e**

```js
test('six lanes, highlight dims the rest', async ({ page }) => {
  await open(page); let l = await page.evaluate(() => __chipflow.lanes());
  expect(l.map(x => x.id)).toEqual(['bci','gcn','attn','demod','genesys','dpsa']);
  await page.evaluate(() => __chipflow.highlight('attn')); l = await page.evaluate(() => __chipflow.lanes());
  expect(l.filter(x => x.highlighted).map(x => x.id)).toEqual(['attn']);
  await page.screenshot({ path: 'test-results/lanes-attn.png' });
});
```

- [ ] **Step 2：跑測試，確認失敗**
- [ ] **Step 3：實作 `lanes.js`，掛鉤加 `lanes()`、`highlight(id)`**
- [ ] **Step 4：跑測試，確認通過**

看截圖：attn 的車道停在 PnR，genesys 的車道接上支線。

- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: project lanes with highlight pulse"
```

---

### Task 10：站卡、專案頁、進度條、提示、路由

**Files:**
- Create: `site/src/ui/{card,stepper,toast}.js`、`tests/e2e/ui.spec.js`
- Modify: `site/index.html`（右上 nav、`#card`、`#stepper`、`#toast`、Overview 按鈕）、`site/styles.css`、`site/src/main.js`（路由接線）

**Interfaces:**
- Consumes：Task 2 全部；Task 5 的 `travelTo`；Task 9 的 `highlight`
- Produces：
  - `createCard(el, {go(stageId), openProject(id), follow(projectId, stageId)}) → {show(route), hide()}`
  - `createStepper(el, {onSelect(id)}) → {setCurrent(id|null)}`：7 個 `<button data-step>`，加上掛在 03 下方的 `data-step="fpga"`
  - `toast(text)`：顯示 1.8 s
- 路由規則（main.js）：
  - 唯一的狀態來源是 `location.hash`
  - 點擊時：`history.pushState` → `travelTo` → `card.show`
  - `popstate` 時：依 hash 重新套用
  - 經過站點時 `toast('Passing 03 Verification')`
- 點 3D 標籤或建築，跟點進度條一樣（`pushState` → `travelTo` → `card.show`）
- `Overview` 按鈕：鏡頭回全景並關掉站卡（route 回 overview）

站卡內容照 §8：
- `STAGE 0n / 07` + 名稱 + 白話問題 + 一句說明
- 「Chips through this stage」：色條、名稱、`where`、span、`noteFor`、連結、`Follow this chip → <stageLabel(next)>`
- 「Tools built for this stage」：沒有工具的站整段不顯示
- 上一站 / 下一站

其他畫面：
- 專案頁（`#p=id`）：依 `stagesOfProject` 列出每站的 `noteFor`，再列全部連結；同時 `highlight(id)`
- 專案清單（`#projects`，我的決定：留在 3D 頁裡）：設計與工具各一區；最下方有 `Text-only version →` 連到 `portfolio.html`
- About（`#about`）：`PERSON` 的名字、定位、摘要、學歷、目前身分、email/LinkedIn/GitHub

- [ ] **Step 1：寫失敗的 e2e**

```js
test('Synthesis card lists the four chips with spans, no tools section', async ({ page }) => {
  await open(page); await page.click('[data-step="syn"]');
  await expect(page.locator('#card h2')).toHaveText('Synthesis');
  await expect(page.locator('#card [data-project]')).toHaveCount(4);
  await expect(page.locator('#card [data-project="attn"]')).toContainText('ARCH → PnR');
  await expect(page.locator('#card [data-tool]')).toHaveCount(0);
  await expect(page.locator('#card [data-project="bci"]')).toContainText('Follow this chip → 05 Place & Route');
});
test('Architecture card shows the three tools', async ({ page }) => {
  await open(page, '#arch'); await expect(page.locator('#card [data-tool]')).toHaveCount(3); });
test('passing stations raises a toast', async ({ page }) => {
  await open(page, '#arch'); await page.click('[data-step="syn"]');
  await expect(page.locator('#toast')).toContainText('Passing 03 Verification'); });
test('project view lists every stage and highlights the lane', async ({ page }) => {
  await open(page, '#p=bci'); await expect(page.locator('#card [data-stage-note]')).toHaveCount(8);
  expect((await page.evaluate(() => __chipflow.lanes())).find(l => l.highlighted).id).toBe('bci'); });
test('about shows three contacts and no phone', async ({ page }) => {
  await open(page, '#about'); const t = await page.locator('#card').innerText();
  expect(t).toContain('c8chiu@ucsd.edu'); expect(t).not.toMatch(/\d{3}\)?[ -]\d{3}-\d{4}/); });
test('unknown deep links fall back to overview without errors', async ({ page }) => {   // Review Focus 4
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=nope'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  await open(page, '#zzz');    expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('back button returns to the previous stage card', async ({ page }) => {   // Review Focus 4
  await open(page, '#rtl'); await page.click('[data-step="pnr"]'); await expect(page.locator('#card h2')).toHaveText('Place & Route');
  await page.goBack(); await expect(page.locator('#card h2')).toHaveText('RTL / HLS'); });
test('stepper is keyboard reachable', async ({ page }) => {
  await open(page); await page.focus('[data-step="verif"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Verification'); });
```

- [ ] **Step 2：跑測試，確認失敗**

Run：`npx playwright test tests/e2e/ui.spec.js`

- [ ] **Step 3：實作 card、stepper、toast，加上路由接線**

- 站卡開著時，`viewport.setInset(352 + 24)`；手機上 inset 為 0
- WASD 只在焦點不在 `input`、`textarea`、`button`、`a` 上時才作用

- [ ] **Step 4：跑測試，確認通過（desktop 與 mobile）**
- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: stage card, project view, stepper and routing"
```

---

### Task 11：首頁、結尾卡、手機、無障礙、WebGL 備援

**Files:**
- Create: `site/src/ui/intro.js`、`tests/e2e/shell.spec.js`、`tests/unit/contrast.test.js`
- Modify: `site/index.html`、`site/styles.css`、`site/src/main.js`

**Interfaces:**
- Produces：
  - `createIntro(el, {onStart, onBrowse}) → {show(), hide()}`
  - `createEndCard(el, {onWalkAgain}) → {show(), hide()}`

首頁與結尾：
- 開場卡：`Eric Chiu`、`Hardware engineer · architecture → tape-out`、三個按鈕
  - `Start the walk →`：走到 arch，打開站卡
  - `Browse projects`：`#projects`
  - `Résumé ↗`：`assets/resume.pdf`，開新分頁
- 3D 載入完成前先顯示 `assets/poster.webp` 當背景（Task 13 產生；在那之前用純色 `#ebe8e2` 頂替）
- 結尾卡（終點演出後，或 Tape-out 的 short 到站後）：`Résumé ↗`、`Browse projects`、`Walk again`
- 右上 nav（`Projects · About · Résumé ↗`）一直都在

手機與備援：
- 寬 ≤ 720px：站卡變底部抽屜（`max-height: 55vh`，可捲動）；進度條只顯示編號；3D 標籤隱藏副標
- `index.html` 先用一段 inline 的 classic script 檢查 `canvas.getContext('webgl2') || canvas.getContext('webgl')`，取不到就 `location.replace('portfolio.html')`
- `webglcontextlost` 時顯示提示：`3D view stopped. Read the text version →`，連到 `portfolio.html`
- `<noscript>` 只放 Résumé 連結

- [ ] **Step 1：寫失敗的測試**

```js
// contrast.test.js — parse --ink/--muted/--panel/--bg from site/styles.css :root
test('text colours meet WCAG AA on panel and background', () => {
  for (const fg of ['--ink', '--muted']) for (const bg of ['--panel', '--bg'])
    assert.ok(contrast(v[fg], v[bg]) >= 4.5, `${fg} on ${bg}`); });
// shell.spec.js
test('résumé is one click from the landing screen', async ({ page }) => {
  await open(page); const a = page.locator('a#resume'); await expect(a).toBeVisible();
  await expect(a).toHaveAttribute('href', 'assets/resume.pdf'); });
test('start the walk opens Architecture', async ({ page }) => {
  await open(page); await page.click('#intro >> text=Start the walk');
  await expect(page.locator('#card h2')).toHaveText('Architecture'); });
test('no horizontal overflow at 375 px and card is a bottom drawer', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await open(page, '#syn');
  expect(await page.evaluate(() => document.scrollingElement.scrollWidth)).toBeLessThanOrEqual(375);
  const b = await page.locator('#card').boundingBox(); expect(b.y + b.height).toBeGreaterThan(800); });
test('reduced motion cuts the camera', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await open(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const t = Date.now(); await page.evaluate(() => __chipflow.travelTo('tapeout')); expect(Date.now() - t).toBeLessThan(500); });
test('no WebGL redirects to the text version', async ({ page }) => {   // Review Focus 5
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  await page.goto('/'); await expect(page).toHaveURL(/portfolio\.html$/); });
test('context loss shows the text-version notice', async ({ page }) => {   // Review Focus 5
  await open(page); await page.evaluate(() => __chipflow.loseContext());
  await expect(page.locator('text=Read the text version')).toBeVisible(); });
```

- [ ] **Step 2：跑測試，確認失敗**

Run：`npm run test:unit && npx playwright test tests/e2e/shell.spec.js`

- [ ] **Step 3：實作 intro、結尾卡、手機樣式、WebGL 檢查、context-lost 提示**
- [ ] **Step 4：跑測試，確認通過**
- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: landing, end card, mobile drawer and fallbacks"
```

---

### Task 12：純文字版 `portfolio.html`

**Files:**
- Create: `site/portfolio.html`、`site/src/portfolio.js`、`tests/e2e/portfolio.spec.js`

**Interfaces:**
- Consumes：Task 2 的 content.js 全部、`PERSON`
- Produces：`renderPortfolio(root)`，依序產生：
  1. 頁首：名字、定位、Résumé 與聯絡方式
  2. `#stages`：8 站，每站列出晶片（span + note）與工具
  3. `#projects`：每個專案依 `stagesOfProject` 列出各站說明與連結；工具也列出
  4. 連回 3D 版：`index.html`
- 共用 `styles.css`，不載入 three.js

- [ ] **Step 1：寫失敗的 e2e**

```js
test('text version lists every project, tool and stage, with no three.js', async ({ page }) => {
  const reqs = []; page.on('request', r => reqs.push(r.url())); await page.goto('/portfolio.html');
  await expect(page.locator('#stages section')).toHaveCount(8);
  await expect(page.locator('#projects [data-project]')).toHaveCount(10);
  await expect(page.locator('#projects [data-tool]')).toHaveCount(8);
  expect(reqs.some(u => u.includes('three'))).toBe(false);
  await expect(page.locator('a[href="assets/resume.pdf"]')).toBeVisible();
});
```

- [ ] **Step 2：跑測試，確認失敗**
- [ ] **Step 3：實作 `portfolio.html` 與 `src/portfolio.js`**
- [ ] **Step 4：跑測試，確認通過**
- [ ] **Step 5：Commit**

```bash
git add -A && git commit -m "feat: text-only portfolio page"
```

---

### Task 13：靜態圖、SEO、效能預算、部署

**Files:**
- Create: `scripts/render-stills.mjs`、`site/assets/{resume.pdf,poster.webp,og.png,favicon.svg}`、`.github/workflows/pages.yml`、`tests/e2e/budget.spec.js`
- Modify: `site/index.html`、`site/portfolio.html`（`<title>`、description、Open Graph、favicon）

產生的檔案：
- `render-stills.mjs`：用 Playwright 開 `/?test=1`，等 ready，拍全景
  - 1440×860 → `poster.webp`（≤ 150 KB）
  - 1200×630 → `og.png`
- `cp /Users/ericcm509mh/Desktop/Resume_v6.pdf site/assets/resume.pdf`
- `favicon.svg`：nav 的方框加方塊標誌
- `pages.yml`：push 到 `main` 時
  1. `node --test tests/unit/`
  2. `actions/configure-pages`
  3. `actions/upload-pages-artifact`，`path: site`
  4. `actions/deploy-pages`

- [ ] **Step 1：寫失敗的預算測試**

```js
test('first load ≤ 1.5 MB, draw calls and triangles bounded', async ({ page }) => {
  let bytes = 0; page.on('response', async r => { try { bytes += (await r.body()).length; } catch {} });
  await open(page); await page.waitForLoadState('networkidle'); expect(bytes).toBeLessThanOrEqual(1_500_000);
  const info = await page.evaluate(() => __chipflow.renderer.info.render);
  expect(info.calls).toBeLessThanOrEqual(400); expect(info.triangles).toBeLessThanOrEqual(400_000);
});
test('meta and OG tags present', async ({ page }) => { await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/); });
```

- [ ] **Step 2：跑測試，確認失敗（還沒有 OG tag）**

Run：`npx playwright test tests/e2e/budget.spec.js`

- [ ] **Step 3：產生靜態圖，加上 meta 與 favicon，複製履歷，寫 workflow**

Run：`node scripts/render-stills.mjs`

- [ ] **Step 4：跑全部測試**

Run：`npm run test:unit && npx playwright test`
Expected：全部 PASS（desktop 與 mobile）

- [ ] **Step 5：對照 spec §13 驗收**

逐條對照 §13，並把 `test-results/*.png` 交給 Eric 看。

- [ ] **Step 6：Commit**

```bash
git add -A && git commit -m "chore: stills, meta, budget check and Pages workflow"
```

- [ ] **Step 7：部署（要先問 Eric）**

先問 Eric，拿到明確同意再做：在他的 GitHub 建 `inQuitiVe/inQuitiVe.github.io`（public），push `main`，在 repo 設定把 Pages 的來源設成 GitHub Actions。

部署後檢查：`curl -sI https://inquitive.github.io/vendor/three/three.module.min.js` 回 200，然後在手機上實際開一次。
