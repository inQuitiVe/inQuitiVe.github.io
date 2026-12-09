# 思考框與站點建築的精細化 — 實作計畫

> **給執行者：** 必用子技能 superpowers:executing-plans（本專案一向由同一個工作階段逐項執行；Eric 沒有要求時不開子代理）。步驟用 `- [ ]` 追蹤。

**目標：** 思考框的十張圖改成同一個 `mac` 設計在十個階段的樣子，內容由資料產生並有測試把關；11 站建築重做三棟、精修八棟。

**做法：** 圖的內容先寫成純資料模組（`site/src/lib/thought.js`，不碰 DOM、不碰 three.js），單元測試檢查資料本身的正確性；`textures.js` 與各站建築只負責把資料畫出來。每一批先出對照圖給 Eric 看，他同意後才算完成。

**技術：** three.js r165（vendored，無 build step）、Canvas 2D 貼圖、node:test 單元測試、Playwright e2e（SwiftShader，`desktop` 1440 × 860、`mobile` 375 × 812）、Verilator 5.054（僅本機）。

**Spec：** `docs/2026-12-09-bubbles-and-buildings-design.md`（Eric 2026-12-09 核准）。其上位文件：`docs/2026-12-07-chip-flow-portfolio-design.md`。

## 全域限制

- 效能預算（`tests/e2e/budget.spec.js`）：draw call ≤ 400、三角形 ≤ 400,000、首次載入 ≤ 1.5 MB。
- 不改：路線、站點位置、車道、列車、卡片內容、海獅、思考框的雲朵外形與放大規則（`lib/bubble.js`）。
- 各站 plot 的 `W`、`D` 不變；建築留在路的遠側（`tests/unit/layout.test.js`）。
- 站點模組介面不變：`build(kit, { roadZ }) → { group, height, playDemo, update, reset }`；示範用 `createDemo(pose)`，`pose(1)` 是完成狀態；示範長度不變（full 3.2 s、short 1.2 s）。
- 圖上的字：IBM Plex Mono，最小 24 繪圖單位（電腦上約 12 px）。網站文字一律英文。
- 圖上不放未經計算的數值。Sign-off 只放四項勾選，不放數字。
- 沒有公司內部的圖或內容（Airoha、Qualcomm）。
- 測試先行：每個行為先寫會失敗的測試。Playwright 執行期間不改 `site/` 與 `tests/`。
- 不 commit、不 push，除非 Eric 當次同意。commit 不加署名行；只 `git add` 指名的檔案。
- 代 Eric 做的決定記入帳本（`.superpowers/sdd/2026-12-07-chip-flow-portfolio/progress.md`）的 `Ruling:`。

## Review Focus

Spec 隱含、但下列任務的測試不會直接碰到的五種情況，最可能出事的排前面：

1. **字型還沒載入就畫貼圖。** IBM Plex Mono 未就緒時 canvas 用替代字型，字寬不同，24 單位的程式行可能超出 420 單位的圖寬。預期：四行 RTL 在替代等寬字型下也不超出。→ Task 2 的 e2e 測試。
2. **手機上圖只有約 109 × 70 px。** 字讀不到是已接受的；但每張圖要靠形狀認得出是哪一種。→ Task 3 的對照表含手機實際大小，由 Eric 看。
3. **第二次到站的簡短示範與減少動態效果。** 重做的三棟若在 `pose` 裡累加狀態，簡短版或直接跳到完成時會停在錯的樣子。預期：`pose(1)` 單獨呼叫就得到完成狀態。→ Task 6–8 各一個 e2e 測試。
4. **建築變高，站名標籤跟著移動。** 標籤高度是 `max(6, height + 1.6)`；主角放大後，總覽裡的標籤可能出框或互相重疊。→ 每批結束跑 `world.spec.js`。
5. **載入用的靜態底圖還是舊建築。** 建築外形變了，底圖不重拍的話，載入瞬間會看到建築變形。→ Task 14。

---

## 第一批：思考框

### Task 1：`mac` 與圖的資料

**檔案**
- 新增：`tests/fixtures/mac.sv`、`site/src/lib/thought.js`、`tests/unit/thought.test.js`

**介面（產出）**
- `MAC_SV: string[]` — `mac.sv` 的每一行（不含開頭註解）。
- `RTL_LINES: string[]` — 思考框顯示的四行（`always_ff` 區塊）。
- `STIMULUS = [[1,3,4],[1,2,5],[0,7,7],[1,1,6]]`（en, a, b）；`wave() → [{ en, a, b, acc }]`，`acc` 是該拍上升緣之後的值。
- `NETLIST = { inputs: ['p','cin','clk'], outputs: ['q','cout'], cells: [{ id, type: 'XOR2'|'AND2'|'OR2'|'DFF', pins: { A, B, Y } | { D, CK, Q } }] }`；`evalAdder({ p, q, cin }) → { sum, cout }` 由 `NETLIST` 逐 cell 計算。
- `LAYOUT = { rows: 2, cells: [{ id, row, x, w }], routes: [{ net, segs: [{ layer: 'M1'|'M2', x0, y0, x1, y1 }], vias: [{ x, y }] }] }`；`pinAt(cellId, pin) → { x, y }`；`layoutProblems() → string[]`（空陣列表示沒有問題）。
- `CHECKS = ['TIMING','DRC','LVS','IR']`、`GEN = [8, 16, 32]`。
- `march(n, ptr, bad) → ('1'|'0'|'bad')[]`；`dies(radius, pitch) → [{ x, y }]`（只含四個角都在圓內的 die）。
- `FONT_MIN = 24`。

**步驟**

- [ ] **1. 寫失敗的測試**（`tests/unit/thought.test.js`）
  - `RTL_LINES` 的每一行都逐字出現在 `tests/fixtures/mac.sv`，順序相同；`MAC_SV` 等於檔案去掉註解行後的內容。
  - `wave()` 的 `acc` 為 `[12, 22, 22, 28]`；且等於測試內自己寫的模型 `acc += en ? a * b : 0`。
  - `NETLIST`：6 個 cell（XOR2 ×2、AND2 ×2、OR2 ×1、DFF ×1）；共 9 條 net；每條 net 恰好一個驅動來源（cell 的輸出或 `inputs` 之一）；每個輸入腳接到一條存在的 net。
  - `evalAdder` 對 8 種 `(p, q, cin)` 都等於 `p + q + cin` 的 sum 與 carry；DFF 的 `D` 接 `sum`、`Q` 是加法器的 `q`。
  - `layoutProblems()` 為空；另外各造一份壞資料，確認它抓得到：線段端點懸空、換層沒有 via、不同 net 同層相交、`NETLIST` 有的連線沒有走線。
  - `march(32, 13, 20)`：索引 < 13 為 `'1'`、≥ 13 為 `'0'`、第 20 格為 `'bad'`。
  - `dies(100, 22)` 的每一顆四個角到圓心的距離都 ≤ 100，且對圓心左右、上下對稱。
  - 字夠大（spec §8）：`FONT_MIN * SIGN.max / BUBBLE.w ≥ 12`（`SIGN`、`BUBBLE` 來自 `lib/bubble.js`）。
- [ ] **2. 跑測試確認失敗**：`npm run test:unit` → 失敗訊息是找不到 `thought.js`。
- [ ] **3. 寫 `tests/fixtures/mac.sv`**：內容照 spec §5.1；開頭註解記 `Verilator 5.054, --lint-only -Wall, clean, 2026-12-09` 與模擬結果 12、22、22、28。
- [ ] **4. 本機檢查**：`verilator --lint-only -Wall tests/fixtures/mac.sv` → 無輸出、結束碼 0。
- [ ] **5. 寫 `site/src/lib/thought.js`**：`LAYOUT` 的走線規則：M1 只走橫、M2 只走直；一條 route 內相鄰兩段若不同層，交點必須在 `vias` 裡。
- [ ] **6. 跑測試確認通過**：`npm run test:unit` → 全過。

### Task 2：十張圖照資料重畫

**檔案**
- 修改：`site/src/world/textures.js`
- 測試：`tests/unit/thought.test.js`（追加）、`tests/e2e/lanes.spec.js`（追加）

**介面**
- 使用：Task 1 的全部產出。
- 產出：`drawThought(stageId, g)`（匯出，把該站的圖畫到 2D context `g` 上，座標 0…420 × 0…270）；`thoughtTexture(stageId)` 不變。

每張圖的內容照 spec §5.2 的表。小標題：`BLOCK DIAGRAM`、`RTL`、`WAVEFORM`、`ONE BIT OF THE ADDER`、`LAYOUT`、`SIGN-OFF`、`WAFER`、`GENERATOR`、`MARCH TEST`、`FPGA`。

**步驟**

- [ ] **1. 寫失敗的單元測試**：用一個記錄用的假 context（記下每次設定的 `font` 與每次 `fillText` 的文字、座標，`measureText` 回傳 `字數 × 字級 × 0.6`）對十個站各呼叫 `drawThought`：
  - 每個設定過的 `font` 字級 ≥ `FONT_MIN`。
  - 每次 `fillText` 的文字右緣 ≤ 420、基線在 0…270 內。
  - `rtl`：畫出的文字逐行拼起來等於 `RTL_LINES`。
  - `verif`：畫出的數字包含 `wave()` 的每個 `acc`，不含其他數字（`a·b` 的運算元除外）。
  - `signoff`：畫出 `CHECKS` 的四個字，沒有任何數字。
  - `auto`：畫出 `GEN` 的三個數值。
- [ ] **2. 跑測試確認失敗**：`drawThought` 未匯出。
- [ ] **3. 重寫 `DRAW` 的十個函式並匯出 `drawThought`**。Synthesis 的四種符號各一個小函式；Place & Route 與 Sign-off 共用同一個畫 `LAYOUT` 的函式（Sign-off 以 35% 不透明度畫）；FPGA 的五顆 LED 亮暗取自 `wave().at(-1).acc` 的二進位。
- [ ] **4. 跑單元測試確認通過**。
- [ ] **5. 寫 e2e 測試**（Review Focus 1）：`document.fonts` 就緒前後各量一次 `RTL_LINES` 最長一行在 `700 24px "IBM Plex Mono", monospace` 下的寬度，兩者都 ≤ 420 − 左邊界。
- [ ] **6. 跑**：`npx playwright test tests/e2e/lanes.spec.js` → 全過（既有的思考框測試也要過）。

### Task 3：對照表，給 Eric 看

**檔案**
- 新增：`scripts/render-thoughts.mjs`

- [ ] **1. 寫腳本**：對十個站，用目前線上版本（`git show HEAD:site/...` 取出到暫存目錄）與工作目錄各開一次，截思考框的畫面；輸出兩張對照表到 `test-results/`：電腦實際大小（260 px 寬）舊 / 新並排、手機實際大小（135 px 寬）舊 / 新並排。
- [ ] **2. 執行並自己先看一遍**：每張新圖逐項對 spec §5.2。
- [ ] **3. 用 SendUserFile 傳給 Eric，等他回覆。** 他要改的地方回到 Task 1 或 2。

### Task 4：手機上思考框蓋住建築（只確認，不修）

- [ ] **1.** 手機尺寸走到每一站，截圖：思考框是否蓋住建築、站名標籤是否疊在思考框上（spec §5.4）。
- [ ] **2.** 把結果與可行的處理方式（最多三種，各附一張示意截圖）報告給 Eric，由他決定要不要做、做哪一種。這一項的修正不在本計畫內。
- **結果（2026-12-09）：** 屬實。Eric 選「先播示範、播完才出現思考框」（spec §5.4）。實作在 `site/src/main.js`（`signHold`、`releaseSign`），測試在 `tests/e2e/lanes.spec.js`。

### 第一批收尾

- [ ] 跑 `npm run test:unit`、`npx playwright test tests/e2e/lanes.spec.js tests/e2e/world.spec.js tests/e2e/budget.spec.js`。
- [ ] 報告結果，問 Eric 是否 commit 並部署。

---

## 第二批：重做 Synthesis、Automation、Sign-off

### Task 5：共用零件與拍照腳本

**檔案**
- 修改：`site/src/world/stations/parts.js`
- 新增：`scripts/render-stations.mjs`

**介面（產出）**
- `signPlate(kit, text, accent) → Mesh`：每站一塊招牌，Canvas 貼圖、字級依 `text` 長度自動縮放。
- `trim(kit, w, d, y) → Mesh`：牆腳與屋簷的收邊條。
- `screen(kit, w, h, draw) → Mesh`：面向 +z 的平面，貼 `canvasTex`；給白板、螢幕、看板共用。
- `scripts/render-stations.mjs <id…>`：每站輸出兩張到 `test-results/`：思考框隱藏的近照、總覽中的位置；再合成一張舊 / 新對照表。

- [ ] **1.** 寫腳本，先對現況拍一份「舊」的基準圖（之後各批都拿它比）。
- [ ] **2.** 加三個零件。它們只是幾何與貼圖，沒有可單元測試的邏輯；由 Task 6–8 的畫面與預算測試涵蓋。
- [ ] **3.** 之後每一站（Task 6–12）都加一塊 `signPlate`（文字用該站的縮寫，如 `SYN`、`PnR`）與 `trim`，並讓主角物件的體積明顯大於周圍的填充建築（spec §6.1）。

### Task 6：Synthesis — cell library 與 mapper

**檔案：** 修改 `site/src/world/stations/syn.js`；測試 `tests/e2e/stations.spec.js`（追加）

**介面：** 使用 `NETLIST`（輸送帶與輸出板上的 cell 種類、數量、順序取自 `NETLIST.cells`）、`screen`、`signPlate`、`trim`。產出：測試掛鉤 `__chipflow.stationState(id)`，回傳該站 `state()` 的結果（沒有 `state` 的站回傳 `undefined`）；之後每一站的任務都用它。

構成（spec §6.2）：左側 cell 料架（四層，各放一種 cell 外形）；中間 mapper 機身；RTL 紙張從左端進；右端一面板子，排出 6 個 cell 並連線；輸送帶上的磚用 AND、OR、XOR、DFF 四種外形。沒有煙囪與煙。

- [ ] **1. 寫失敗的 e2e 測試**（Review Focus 3）：到站後依序 `demo('syn','full')`、`demo('syn','short')`，以及另開一頁只呼叫 `demo('syn','short')`；三種情況下 `__chipflow.stationState('syn')` 相同，且 `cells` 等於 `NETLIST.cells` 的種類序列。需要在 `main.js` 的測試掛鉤加 `stationState: id => stations[id].state?.()`，`syn.js` 的回傳加 `state()`。
- [ ] **2. 跑測試確認失敗**。
- [ ] **3. 重寫 `syn.js`**：靜態零件用 `fuse` 合成一個 mesh；會動的只有紙張、取 cell 的動作、板子上逐一出現的 cell 與線。
- [ ] **4. 跑**：`npx playwright test tests/e2e/stations.spec.js -g syn` 與 `tests/e2e/budget.spec.js` → 全過。

### Task 7：Automation — 產生器

**檔案：** 修改 `site/src/world/stations/auto.js`；測試 `tests/e2e/stations.spec.js`（追加）

**介面：** 使用 `GEN`、`screen`、`signPlate`、`trim`。

構成：一台控制台，面板上一個參數旋鈕與顯示 `W = 8 / 16 / 32` 的小螢幕；旁邊出料台上同一個方塊由小到大三個版本，邊長比例 1 : 2 : 4 的立方根（體積成比例）。沒有齒輪與手工具牆。

- [ ] **1. 寫失敗的 e2e 測試**：同 Task 6 的三種情況，`stationState('auto').variants` 等於 `GEN`。
- [ ] **2–4.** 同 Task 6 的節奏：確認失敗 → 重寫 → 跑 `-g auto` 與預算測試。

### Task 8：Sign-off — 檢查站

**檔案：** 修改 `site/src/world/stations/signoff.js`；測試 `tests/e2e/stations.spec.js`（追加）

**介面：** 使用 `CHECKS`、`screen`、`signPlate`、`trim`。

構成：平屋頂的檢查站，正面一面看板，四列各一盞燈與一個字（`CHECKS`）；`TIMING` 那一列有小錶面；前方保留 IR-drop 熱圖地板與印章。沒有尖屋頂。示範：熱圖由紅退綠 → 四盞燈依序轉綠 → 蓋章。

- [ ] **1. 寫失敗的 e2e 測試**：三種情況下 `stationState('signoff').lamps` 等於 `[true, true, true, true]`、`stamped` 為 `true`。
- [ ] **2–4.** 同上，跑 `-g signoff` 與預算測試。

### 第二批收尾

- [ ] `node scripts/render-stations.mjs syn auto signoff` → 對照表用 SendUserFile 傳給 Eric，等他回覆。
- [ ] 他同意後：跑 `stations.spec.js`、`world.spec.js`、`budget.spec.js`、`arrival.spec.js`；報告結果，問是否 commit 並部署。

---

## 第三批：Architecture、RTL、Place & Route

### Task 9：Architecture — 白板工作室

**檔案：** 修改 `site/src/world/stations/arch.js`

構成：開放式工作室（地板、兩根柱、平屋頂），主角是面向道路的大白板，上面畫 Task 2 的方塊圖（`×`、`+`、`acc`、回授線）。示範：三個方塊依序就位，箭頭畫出，回授線亮起。玻璃牆與桌上的小方塊圖拿掉。

- [ ] **1. 寫失敗的 e2e 測試**：三種情況下 `stationState('arch').blocks` 為 `['×', '+', 'acc']`、`feedback` 為 `true`。
- [ ] **2–4.** 確認失敗 → 重寫 → 跑 `-g arch` 與預算測試。

### Task 10：RTL — 大螢幕

**檔案：** 修改 `site/src/world/stations/rtl.js`；測試 `tests/unit/thought.test.js`（追加）

構成：基座上一面大螢幕（編輯器視窗：標題列、行號、程式），沒有塔身與尖屋頂。螢幕內容是 `MAC_SV` 全部行；逐行打字的示範保留。

- [ ] **1. 寫失敗的單元測試**：`rtl.js` 匯出的 `CODE` 與 `MAC_SV` 是同一個陣列（`CODE === MAC_SV`）；語法上色用的關鍵字清單涵蓋 `MAC_SV` 裡出現的每個 SystemVerilog 關鍵字（`module parameter int input output logic signed always_ff posedge if else endmodule`）。
- [ ] **2–4.** 確認失敗 → 重寫 → 跑單元測試、`-g rtl` 與預算測試。

### Task 11：Place & Route — 有 cell row 的平台

**檔案：** 修改 `site/src/world/stations/pnr.js`

構成：吊車與平台保留。平台畫出兩列 cell row、VDD / VSS 電源軌與一圈 pad；平台上的 6 個方塊位置取自 `LAYOUT.cells`；金屬線取自 `LAYOUT.routes`，M1、M2 兩層不同高度、顏色與思考框一致，`vias` 處有小柱。示範：吊車放下最後一個 cell，M1、M2 依序長出，via 冒出。

- [ ] **1. 寫失敗的 e2e 測試**：三種情況下 `stationState('pnr')` 的 `cells`、`segs`、`vias` 數量等於 `LAYOUT` 的對應數量。
- [ ] **2–4.** 確認失敗 → 改寫 → 跑 `-g pnr` 與預算測試。

### 第三批收尾

- [ ] 對照表（arch、rtl、pnr）傳給 Eric，等回覆；同意後跑第二批收尾列的四組測試，報告並詢問是否部署。

---

## 第四批：Start、Verification、Tape-out、BIST、FPGA

### Task 12：五棟精修

**檔案：** 修改 `site/src/world/stations/{start,verif,tapeout,bist,fpga}.js`；測試 `tests/unit/thought.test.js`、`tests/e2e/stations.spec.js`（追加）

| 站 | 改動（spec §6.3） | 測試 |
|---|---|---|
| Start | 招牌放大；尖屋頂改成遮雨棚 | 無新測試；既有 `start` 示範測試 |
| Verification | 波形牆的訊號與數值改用 `wave()`（`clk`、`en`、`a·b`、`acc`）；mismatch 與 fixed 兩個狀態保留，錯的那一拍顯示的錯值是正確值 − 1；測試向量方塊由 6 個減為 4 個（對應 `STIMULUS`） | 單元：`waveRows(state)` 匯出，`'fixed'` 時 `acc` 列等於 `wave()`，`'bad'` 時只有一拍不同 |
| Tape-out | 加光罩盒與晶圓傳送盒；晶圓上的 die 用 `dies()`，加 notch | e2e：`stationState('tapeout').dies` 等於 `dies()` 的數量 |
| BIST | 記憶體牆放大；加指標燈；備用行與主陣列分開；格子狀態用 `march()` | e2e：三種情況下 `stationState('bist')` 相同，故障格被備用行取代 |
| FPGA | 開發板放大；示範結束時 LED 停在 `acc` = 28 的二進位 | e2e：`stationState('fpga').leds` 等於 `[1,1,1,0,0]` |

- [ ] **1.** 逐站：寫失敗的測試 → 確認失敗 → 改 → 跑該站的測試與預算測試。一站做完再做下一站。
- [ ] **2.** Start、RTL、Sign-off 三棟的尖屋頂都拿掉後，`parts.js` 的 `hip` 若已無人使用就刪除（`gable` 同理），並確認沒有其他引用。

### 第四批收尾

- [ ] 對照表（五站）傳給 Eric，等回覆；同意後跑四組測試，報告並詢問是否部署。

---

## 收尾

### Task 13：spec 與文件同步

- [ ] `docs/2026-12-07-chip-flow-portfolio-design.md` §6 的表，在「建築」「筆電投影」兩欄註明已由 `docs/2026-12-09-bubbles-and-buildings-design.md` 取代。

### Task 14：重拍靜態底圖

**檔案：** `site/assets/poster.webp`、`site/assets/poster-portrait.webp`、`site/assets/og.png`

- [ ] **1.** `node scripts/render-stills.mjs`（`og.png` 若不是這支腳本產生，先查它的來源再決定怎麼重拍，並記入帳本）。
- [ ] **2.** 跑 `tests/e2e/budget.spec.js`（含「底圖與 3D 畫面對齊」那一項）與 `tests/unit/data.test.js` 的檔案大小檢查。
- [ ] **3.** 每一批部署時若建築外形已變，就在那一批先做這一項，不要留到最後。

### 最後的整體檢查

- [ ] 全部單元測試與全部 e2e（約 52 分鐘，背景執行）。
- [ ] 依 executing-plans 做一次整個分支的 review，Critical / Important 的問題各自以先失敗再通過的測試修掉。
- [ ] 把帳本裡所有 `Ruling:` 與延後處理的小問題整理給 Eric。
