# Chip-Flow Portfolio — 設計文件

- 日期：2026-12-07
- 狀態：待 Eric 核准（§12 已填入他的決定）
- 參考：互動原型 `chipflow-spike/index.html`（拋棄式）、風格範例 `chipflow-spike/samples/style-A-gallery-model.png`

---

## 1. 這是什麼、為什麼要做

一個放在 GitHub Pages 的互動式作品集。整個畫面是一顆晶片的「展覽模型」：一條路從 **Architecture 一路走到 Tape-out**，訪客操控「抱著筆電的 Eric」沿路走，每到一站就看到：

1. 這一站在晶片設計裡做什麼（給外行人的一句話）
2. Eric 在這一站做過的晶片和工具

**為什麼**：讓一般人（招募者、非本行的人）看懂 Eric 做的事情有什麼意義，也讓同行一眼看出他的經歷橫跨整條流程，而且有兩顆真的下線的晶片。這是一種新型態的履歷，不是遊戲。

**讀者**

| 讀者 | 需要什麼 | 網站怎麼滿足 |
|---|---|---|
| 招募者 / hiring manager | 30 秒內知道他是誰、強在哪、拿到履歷 | 首頁一句定位 + 常駐 Résumé 按鈕 + 純文字版 |
| 硬體工程師 | 細節、證據、連結 | 每個專案的分站說明、GitHub、論文 |
| 一般訪客 | 看懂晶片怎麼做出來 | 每站一句白話 + 到站示範動畫 + 筆電上設計的變形 |

## 2. 目標、非目標、反目標

**目標**
- 任何時刻都看得出「現在在流程的第幾站」：路是一條、站有編號、底部常駐進度條。
- 七站長得各不相同，建築本身就在說明這一站的工作。
- 跨站的晶片看得出跨了哪幾站，可以一鍵「跟著這顆晶片走」。
- 專業、沉穩的視覺（展覽模型風格），不是玩具。
- 不想逛的人 10 秒內拿到履歷或專案清單。
- 手機能用。
- 內容集中在一個資料檔，之後加專案只改那個檔。

**非目標**
- 遊戲機制（分數、解謎、收集、彩蛋任務）
- 音效、背景音樂
- 後端、CMS、留言、分析追蹤
- 非硬體經歷：WorldQuant、PDMS/聚合物研究、PINN、SC-FDMA、多攝影機追蹤、IoT 衣櫃、兩個軟體專案、無人機論文

**反目標（技術上能跑也算失敗）**
- 看起來像玩具或卡通，或抄 Nicole / Daniel 的風格
- 主角是機器人
- 訪客 10 秒內找不到履歷或專案事實
- 車道畫得比 Eric 實際做的範圍長（面試會被問）
- 中階筆電或手機上卡頓；載入時一片空白
- 正式上線後畫面出現「to write」之類的佔位字

## 3. 做法的選擇（已決定）

**建置方式**：三種裡選了 A。
| 方案 | 取捨 | 結果 |
|---|---|---|
| **A. 3D 小世界**（three.js，全部程式畫的幾何，無模型檔） | 最有「走進世界」的感覺；最花工，手機要另外處理 | **選用** — Eric 兩次參考都是這種感覺，Nicole 的站證明不靠美術模型也做得到（約 614 KB） |
| B. 2.5D 斜角插畫（SVG） | 輕、手機順；沒有世界感、鏡頭不能動 | 未選 |
| C. 捲動帶路 | 線性流程跟捲動天生合拍；失去自由逛和跳站 | 未選，跟 Eric 喜歡的地方相反 |

**美術方向**：選了 A。
| 方向 | 取捨 | 結果 |
|---|---|---|
| **A. 展覽模型** | 沉穩、獨特、焦點留給內容；要靠動畫和光線避免太冷 | **選用** |
| B. 矽晶夜景 | 最有晶片味、震撼；深色科技風常見、對比與效能較吃力 | 未選 |

## 4. 已定案的設計（來自對話）

1. **一條 S 形的路穿過整顆晶片**，七站依序：① Architecture → ② RTL/HLS → ③ Verification → ④ Synthesis → ⑤ Place & Route → ⑥ Sign-off → ⑦ Tape-out，路的盡頭穿過「To the fab」大門離開晶片。
2. **FPGA 支線**：從 ③ Verification 岔出一條短路，盡頭是 FPGA 原型站。*（Claude 的提議，Eric 未反對）*
3. **主角**：抱著筆電的 Eric，做成建築模型裡的抽象人形（無五官）。筆電投影出「設計目前的樣子」，每過一站變一次形：
   方塊圖 → RTL 程式碼 → 波形 → 邏輯閘網表 → 版圖 → 蓋章的版圖 → 晶圓
4. **兩種內容、兩種呈現**：
   - **晶片 / 設計 = 車道**：沿著路畫在旁邊的彩色細條，從它的第一站畫到最後一站。
   - **工具 = 展品**：放在該站旁的展台上，附說明牌。
5. **每站一棟專屬建築 + 到站時約 3 秒的示範動畫**（見 §6）。
6. **終點演出**：到 Tape-out，鏡頭往後拉，整顆晶片縮小成整片晶圓上的其中一顆 die。
7. **美術**：展覽模型（見 §7）。

## 5. 內容

### 5.1 站點（文案沿用原型，可再潤）

| # | id | 名稱 | 給外行人的問題 | 一句說明 |
|---|---|---|---|---|
| 1 | `arch` | Architecture | What should this chip be? | 在硬體存在之前，決定晶片算什麼、資料怎麼流、多快多省電。現在改最便宜，之後改最貴。 |
| 2 | `rtl` | RTL / HLS | How do you write a circuit down? | 用程式碼（Verilog/SystemVerilog，或經 HLS 的 C++）寫下電路，之後每一步都照這份藍圖。 |
| 3 | `verif` | Verification | Does it actually work? | 用大量輸入模擬，證明設計完全符合規格。這裡抓到 bug 花幾分鐘，下線後要花一顆新晶片。 |
| 4 | `syn` | Synthesis | Which real gates build it? | 工具把程式碼翻成晶圓廠元件庫裡真實的邏輯閘，在速度、面積、功耗間取捨。 |
| 5 | `pnr` | Place & Route | Where does every gate go? | 把每個閘放到矽上的平面圖，長出時脈樹，繞出連接它們的金屬線。 |
| 6 | `signoff` | Sign-off | Is it safe to manufacture? | 製造前的期末考：時序、功耗、IR drop、設計規則。沒過不准送廠。 |
| 7 | `tapeout` | Tape-out | Ship it to the fab. | 完成的版圖送進晶圓廠，幾週後變成真正的晶片。 |
| — | `fpga` | FPGA prototype | Can we try it before we build it? | 在可重複燒錄的晶片上先跑起來，下線前就能實測。 |

上表的中文是給 Eric 看的說明；網站文案以 `chipflow-spike/data.js` 裡的英文為底稿（語言見 §12）。

### 5.2 晶片 / 設計（車道）

Eric 已確認表中所有格子都是他本人做的。

| id | 名稱 | ARCH | RTL | VERI | SYN | PnR | S/O | T/O | FPGA | 已有的分站說明（來自履歷） |
|---|---|---|---|---|---|---|---|---|---|---|
| `bci` | EEG / BCI biochip（TSRI，TSMC 90 nm） | ● | ● | ● | ● | ● | ● | ● | ● | arch、tapeout；論文 BioCAS、TVLSI（審稿中） |
| `gcn` | Sparse GCN accelerator（ASIC） | ● | ● | ● | ● | ● | ● | ● | | arch、tapeout |
| `attn` | Dual-core attention accelerator（TSMC 65 nm） | ● | ● | ● | ● | ● | | | | arch、rtl、verif；GitHub |
| `demod` | ML demodulator | ● | ● | ● | ● | ● | | | | pnr |
| `genesys` | GeneSys NPU（systolic–vector） | ● | ● | ● | | | | | ● | arch、rtl、verif |
| `croc` | RISC-V core arithmetic（Croc SoC，ECE 260C MP2，兩人一組） | | ● | ● | ● | ● | | | | rtl、verif、syn、pnr（只寫報告記在 Eric 名下的 optimizer 3）；報告 PDF |
| `viterbi` | Viterbi decoder（ECE 260B） | | ● | ● | | | | | | rtl、verif；GitHub |
| `dpsa` | Dual-precision systolic array | ● | ● | | | | | | | arch、rtl；GitHub |
| `cnn` | Multiplier-less CNN accelerator（NTU） | ● | | | | | | | | arch |
| `packet` | Packet traffic admission module（Airoha） | | ● | | | | | | | rtl |
| `mips` | Single-cycle MIPS CPU | | ● | | | | | | | rtl |
| `fpga-game` | Voice-controlled FPGA game | | | | | | | | ● | fpga |

- 兩站以上的才畫車道（bci、gcn、attn、demod、genesys、dpsa、croc、viterbi）；單站的只出現在該站卡片。
- **2026-12-08（Eric）：TriOpt 與 Trails 各自是一個專案**，不再是站卡片裡的工具條目。兩者都是工具型專案（`kind: 'tool'`、`side: 'left'`），路線 ARCH → AUTO 支線：
  - `triopt`（Qualcomm · 2026，`#AE5430`）：ARCH 寫聯合最佳化、O(1) 成本模型、−40% cycles／−30% energy；AUTO 寫三層最佳化的 design-space explorer（hierarchical search、design knobs）、multi-fidelity optimization（多個 estimator 的 fidelity 與 evaluate time 的取捨）、visualizer（input pattern 與 knob 的選擇）。不放圖。
  - `trails`（UCSD SEELAB · 2025–，`#24A878`）：estimator 與 FastCIM 的 DSE framework 都算 Trails。ARCH 寫 estimator（16×、22.6 s → 1.4 s、9% 內）並附期刊稿的 gap 圖（ski-slope）；AUTO 寫 DSE（掃系統拓樸與元件參數，用 bound 評分、不做 mapping search）。
  - 路左側的空地只放得下一條線：同一段上的第二條（Trails）畫在路面上、邊線內側（`LEFT_IN = ROAD_HALF − 0.3`）；先出現在資料裡的（TriOpt）走空地。`mbist` 在 AUTO 支線的另一側，不受影響。
- 車道從第一個 ● 畫到最後一個 ●，FPGA 支線的部分畫在支線上。
- attention accelerator **沒有**下線，車道停在 PnR。

### 5.3 工具（展品）

| 站 | 工具 | 出處 |
|---|---|---|
| Architecture | CIM DSE framework — 含實體設計可行性，176.5 mW、7.99 µs @300 MHz | UCSD SEELAB |
| RTL / HLS | Fast-FIR RTL generator — 開發時間 −90%、面積 −25%、功耗 −35% | Airoha 2022 |
| RTL / HLS | Memory-selection & BIST generator — 記憶體面積 −20%、工時 −90% | Airoha 2024–25 |
| Place & Route | MBFF optimization — CTS buffer −37.9%、TNS 七個設計都改善（最多 84%） | OpenROAD |
| Place & Route | Macro placement — 力導向擺置，通過全部 CAD Contest 基準 | CAD Contest |
| Sign-off | IR-drop predictors — 靜態比傳統 EDA 快 400× 以上；動態：PowerNet 加上 MAML 做跨設計預測，在 b19 和 MIPS 上與原本的 PowerNet 比較（2026-12-10 照報告改寫，不寫泛化） | NTU |

### 5.4 GitHub 連結對照（2026-12-07）

每個 repo 都讀過 README 和檔案清單，依此對到專案；標「中」的只靠名稱和程式內容推斷，請 Eric 核對。

| 內容 | 連到 | 根據 | 把握 |
|---|---|---|---|
| `attn` | github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator | Eric 提供（隊友的 repo，公開） | 確定 |
| `dpsa` | github.com/inQuitiVe/ECE284-Final-VLSI-Scream | README：2D systolic、2/4-bit、WS/OS 可切換 | 高 |
| CIM DSE framework（工具） | github.com/inQuitiVe/Full-Stack-Accelerator-Optimization | README：HDnn-PIM 的 DSE 框架 | 高 |
| Macro placement（工具） | github.com/inQuitiVe/111-2_EDAFinal | README：DMP 程式讀 .v/.lef/.def/.mlist | 高 |
| `fpga-game` | github.com/inQuitiVe/DCLAB-Final | README：音高控制跳躍、音量控制前進 | 高 |
| 動態 IR-drop predictor（工具） | github.com/inQuitiVe/MAML-PowerNet | 只靠名稱（MAML + PowerNet）；README 只有標題 | 中 |
| `viterbi` | github.com/inQuitiVe/Viterbi_Decoder | Eric 提供（2026-12-08）；README：ECE 260B 的 Viterbi decoder | 確定 |
| `cnn` | github.com/inQuitiVe/YOLOv5_SD4Quant | YOLOv5 量化訓練程式，對到履歷的「YOLO 量化」 | 中 |
| Trails（工具） | 不連 | repo 只有 cimloop/notes/ref，沒有 README；Eric 決定先不連 | — |
| 其他（demod、genesys、packet、mips、TriOpt、BIST、Fast-FIR、靜態 IR-drop） | 不連 | 找不到公開 repo（公司或實驗室專案）；論文連結等 Eric 給 DOI | — |

**網站內的 PDF（2026-12-08，Eric 提供，放在 `assets/docs/`）**

NTU 的報告與投影片都已刪除學號與 NTU email，姓名與指導教授保留。

| 內容 | 檔案 | 來源 |
|---|---|---|
| `bci`，以及 About › Publications 第一篇 | `eegdeep-biocas2026.pdf` | BioCAS 2026 論文，2026-09-22 的修訂版；連結標示「accepted version · © 2026 IEEE」，DOI 上線後補進 PDF 首頁與連結 |
| `gcn` | 不連（2026-12-08 盤點後撤下） | 手上的 TSRI 設計報告是未完成的草稿（標題留著待定字樣、§7 是別的專題的內容）；檔案移到 git 忽略的 `.claude/dev/held/`，等定稿版再掛回 |
| `croc` | `croc-riscv-report.pdf` | ECE 260C MP2 報告 |
| MBFF optimization（工具） | `mbff-report.pdf` | ECE 260C MP1 報告（圖片壓到 150 dpi，8.1 MB → 1.4 MB） |
| Fast-FIR RTL generator（工具） | `fir-architecture-slides.pdf` | NTU 投影片〈FIR hardware Architecture Analysis〉（與楊翔淳），連結名稱註明 NTU |
| Macro placement（工具） | `macro-placement-report.pdf` | NTU EE3012 期末報告，2022 CAD Contest Problem D |
| IR-drop predictors（工具；連結名稱「Time-related IR-drop study」，報告談的是 vectored、time-related IR drop，不是靜態預測器） | `ir-drop-static-report.pdf` | NTU EE 4049 專題報告〈ML-Based Time-Related IR Drop Prediction〉 |
| IR-drop predictors（工具；連結名稱「Cross-design IR-drop study」，排在 Time-related 之後、GitHub 之前。2026-12-10 Eric 要求加回。報告裡 MAML 版在 b19 和 MIPS 上都比原本的 PowerNet 差；Eric 同意把卡片上 dynamic 那句改寫成報告做了什麼，不寫泛化） | `ir-drop-dynamic-report.pdf` | NTU EE 4049 專題報告〈MAML-Based Cross-Design IR Drop Prediction〉（學號與 NTU email 已刪，姓名與指導教授保留） |
| About › Research › MicroSystem Research Lab，以及 `cnn` 卡片 | `floatsd4-pe-report.pdf`、`floatsd4-yolo-report.pdf` | NTU EE 4049 專題報告（FloatSD4 MAC/PE；FloatSD4 on YOLOv5/YOLOR） |

About › Publications 另有一個外部連結：Advanced Science 2020 那篇連到 `https://doi.org/10.1002/advs.202001497`（Crossref 驗證過）。

**2026-12-08 盤點後改掉的敘述**（卡片文字要經得起讀者點開旁邊的論文或報告）：EEG 刪掉「60 → 2 channels」「30× / 10×」「motion-detection system adopted by multiple labs」（論文寫 without channel reduction、四類 ERP 分類）；GCN 刪掉「20×」；MBFF 的 TNS 改成「七個設計都改善，最多 84%」（80.5% 是 ibex_v1 一個設計）；Macro placement 改成「三個 contest case 中兩個 wirelength 下降」。

CSE 237C 的四份報告（FIR、CORDIC、DFT、BNN）先不放：課程進行中，封面有組員學號。

不在履歷上、所以不放的 repo：`ICDLAB`（ALU 作業）、`ECE228_PINN`、網頁與軟體作業。

### 5.5 內容規則
- **分站說明缺的時候**：卡片改顯示該設計的一句摘要，不出現佔位字。Eric 之後補寫，補了就自動顯示。
- **數字只用履歷上有的**，不自行推算或美化。
- **連結**（GitHub、論文、Drive）由 Eric 提供；沒有網址的連結不顯示。

## 6. 七站的建築與到站示範

> 2026-12-10 註：下表的「建築」與「筆電投影」兩欄已由 `docs/2026-12-09-bubbles-and-buildings-design.md` 取代；這裡保留作為最初的設計記錄。

| 站 | 建築 | 到站示範（約 3 秒） | 筆電投影 |
|---|---|---|---|
| ① Architecture | 玻璃設計室，展台上浮著晶片方塊圖（運算陣列、buffer、DMA、NoC） | 方塊依序就位、箭頭連起來，其中一條瓶頸路徑亮起 | 方塊圖 |
| ② RTL / HLS | 高聳的螢幕塔，滾動 Verilog | 程式碼一行行打上去然後定住 | RTL 程式碼 |
| ③ Verification | 測試實驗室：波形牆 + 跨在路上的掃描門 | 測試向量穿過掃描門，抓到一個紅色錯誤、波形標出 mismatch，修正後轉綠 | 波形 |
| ④ Synthesis | 轉換機：進料斗 + 機身 + 輸送帶 | 程式碼方塊掉進料斗，另一頭吐出一排排邏輯閘小磚 | 網表 |
| ⑤ Place & Route | 格線平台 + 龍門吊車 + 分層繞線 | 吊車擺好模組，M2/M3 金屬線自己長出來，via 一個個冒出 | 版圖 |
| ⑥ Sign-off | 檢查塔，地板是 IR-drop 熱圖，牆上有時序時鐘 | 熱圖從紅退成綠，最後蓋上 ✓ 章 | 蓋章的版圖 |
| ⑦ Tape-out | 光罩台 + 晶圓台座 + 通往晶圓廠的大門 | 光罩降下、晶圓升起旋轉；接著觸發終點演出（§4.6） | 晶圓 |
| FPGA 支線 | 工作台上一塊 FPGA 開發板（綠色 PCB、晶片、LED） | LED 跑出一段閃爍圖樣 | 開發板 |

- 示範動畫每次到站播一次；第二次到站只播簡短版。
- 工具展台放在各站建築旁，展台上的小模型用該站主題色。
- 範例圖已經畫出 ③④⑤ 的雛形，其他站照同樣語言做。

## 7. 視覺規格：展覽模型

**材質與光線**
- 背景暖灰 `#ebe8e2`；晶片表面 `#f2f0eb`，刻有淡淡的 standard-cell 列線
- 建築霧面白 `#f7f5f0`、次要暖灰 `#e4e0d7`，小圓角（約 0.09）
- 每站只有「會動的零件」用主題色
- 單一主光從左上打下，柔和陰影；半球光補暗部
- 晶片表面零散的低矮「巨集模組」板塊，只放在後方與兩側，前景留白

**站點主題色**（展覽模型用，略低飽和）
Architecture `#4C7DD9` · RTL `#2F9FA8` · Verification `#2F9E6B` · Synthesis `#7F9A22` · PnR `#D98A1C` · Sign-off `#D0623A` · Tape-out `#B8901E` · FPGA `#2E7D4F`

**車道色**：bci `#D6336C` · gcn `#1098AD` · attn `#7048E8` · demod `#F08C00` · genesys `#2F9E44` · dpsa `#5C7CFA`

**介面**
- 字體：IBM Plex Sans（內文）+ IBM Plex Mono（編號、標籤、小標）
- 面板：直角（3px）、1px 細框、極淡陰影
- 3D 標籤：HTML 標籤 + 細引線（像建築圖的標註），格式 `03 / 07` + 名稱 + 一行小字
- 底部常駐七步進度條；右上：Projects · About · Résumé ↗

## 8. 互動規格

**首頁**
- 鏡頭在整顆晶片的俯視全景；中間一張開場卡：名字、一句定位、三個按鈕：`Start the walk →`、`Browse projects`、`Résumé ↗`。
- 載入期間先顯示一張預先渲染的靜態全景圖和開場卡，3D 準備好才淡入。
- `Start the walk →`：鏡頭飛到路的起點，人物站在 ① 前，打開 Architecture 站卡；之後訪客自己走，或按站卡的「下一站」。
- 名字與定位沿用範例圖：**Eric Chiu** · Hardware engineer · architecture → tape-out（取自履歷抬頭）。

**終點**
- Tape-out 終點演出結束後出現結尾卡：`Résumé ↗`、`Browse projects`、`Walk again`。

**移動**
- 桌機：WASD / 方向鍵自由走；點擊地面走過去；點擊站點、建築、標籤、進度條 → 沿著路走到那站。
- 沿路經過其他站時，頂部短暫提示「Passing 03 Verification」。
- 手機：不做搖桿；點站點、進度條或卡片按鈕就沿路走過去。

**站卡**（右側；手機為底部抽屜）
- `STAGE 0n / 07` + 名稱 + 白話問題 + 一句說明
- 「Chips through this stage」：每項有車道色條、名稱、跨站範圍（例 `ARCH → T/O`）、這一站的說明、連結、`Follow this chip → 下一站`
- 「Tools built for this stage」：展品清單
- 上一站 / 下一站

**專案頁**（點專案名稱開啟，覆蓋在站卡位置）
- 這個設計所有站的說明依序排列 + 全部連結；地圖上它的車道高亮、光點沿車道跑。

**其他**
- 進度條上 FPGA 是掛在 ③ 下方的小支點，可點，不算第 8 站
- `About`：右側面板，學歷、目前身分、聯絡方式（項目依 §12）
- `Overview` 按鈕：切換全景
- 深連結：`#arch` … `#tapeout`、`#fpga`、`#p=bci`
- 純文字版 `portfolio.html`：同一份資料產生，依站與依專案兩種排列，給略讀者、搜尋引擎、無 WebGL 的瀏覽器
- 無障礙：`prefers-reduced-motion` 時鏡頭直接切換、示範動畫改靜態；所有內容在 DOM 裡可用鍵盤到達；文字對比符合 WCAG AA

## 9. 技術規格

- **託管**：GitHub Pages（repo 與網址見 §12）
- **瀏覽器**：Chrome、Edge、Firefox、Safari 最近兩版；iOS Safari 16.4 以上（import map 的最低版本）
- **純文字版**：`portfolio.html` 在瀏覽器裡由 `data.js` 產生（沒有 build 步驟）；`<noscript>` 只放履歷連結
- **無 build 步驟**：原生 ES modules + import map；three.js r165 **放進 repo**（`vendor/three/`），不依賴 CDN
- **字體自架**（woff2 放 repo），不對第三方發請求
- **建議結構**
  ```
  index.html            3D 首頁
  portfolio.html        純文字版
  data.js               全部內容（站、設計、工具、連結）
  src/world/            die.js、road.js、person.js、lanes.js、stations/<id>.js
  src/ui/               card.js、stepper.js、router.js（深連結）
  src/main.js
  styles.css
  assets/               resume.pdf、og.png、poster.png、favicon
  vendor/three/
  ```
- **效能預算**：首次傳輸 ≤ 1.5 MB；M1 等級筆電 60 fps、中階手機 30 fps 以上；DPR 上限桌機 2、手機 1.5；陰影貼圖桌機 2048、手機 1024
- **SEO / 分享**：title、description、Open Graph 圖（全景渲染）
- **無 WebGL**：自動導向 `portfolio.html`

## 10. 交給實作者自行決定的部分
- 各建築的確切幾何、比例、動畫節奏（照 §6 的意圖）
- 鏡頭跟隨參數、轉場曲線
- 文案潤飾（不改事實與數字）
- 晶片上裝飾模組的配置
- 車道色彼此要分得開，也要跟旁邊的站點主題色分得開（實算 CIE ΔE76：gcn vs RTL 只有 7.4、demod vs PnR 只有 12.5，太近；genesys、dpsa 都 ≥ 20 沒問題）；§7 的色值可調。實作計畫改用 gcn `#0B7285`、demod `#862E9C`，並以測試守住 ΔE76 ≥ 18

## 11. Claude 代為決定（請 Eric 核對）
- FPGA 是 Verification 的支線，不是第 8 站
- 只跨一站的設計不畫車道，只出現在站卡
- 分站說明缺的時候顯示該設計的一句摘要
- Airoha 的 Fast-FIR 實習工作與同名專案合併成一個工具展品
- Memory-selection & BIST 產生器放在 RTL 站
- 手機不做搖桿，只用點擊沿路移動
- 主角是抽象人形，不畫臉
- Attention accelerator 的車道停在 PnR（沒有下線）
- three.js 與字體放進 repo，不依賴 CDN 與 Google Fonts
- `Start the walk` 的行為、結尾卡、About 的內容（§8）

## 12. Eric 的決定（2026-12-07）
- 網站語言：**只有英文**
- GitHub repo 與網址：**新建使用者網站 `inQuitiVe/inQuitiVe.github.io`** → https://inquitive.github.io/
- Résumé 按鈕：**連到 `Resume_v6.pdf`**（1 頁硬體版，複製成 `assets/resume.pdf`）；PDF 裡的電話照原樣保留（Eric 同意）
- 公開的聯絡方式：**Email、LinkedIn、GitHub**；網頁本身不顯示電話
- GitHub 連結：照 §5.4；Trails 先不連
- 2026-12-08：加上論文與報告 PDF、`croc` 與 `viterbi` 兩條車道（§5.2、§5.4）；這兩條的數字取自報告與 repo，不在履歷上。路邊改成七條車道：外緣不動，間距從 0.55 縮成 2.75/6
- 2026-12-08：`cnn` 的說明依兩份 NTU 專題報告改寫（FloatSD4、MAC/PE、YOLOv5/YOLOR）；CSR 與 70% 那句照履歷保留，報告裡沒有。`gcn` 的 Architecture 說明加上 GCoD（HPCA 2022）
- 待 Eric 提供（不影響開工，缺的先隱藏）：論文 DOI（BioCAS；TVLSI 刊出後）；Drive 連結（若有）；想補的分站說明

## 13. 驗收標準
- 用鍵盤和滑鼠都能從 Architecture 走到 Tape-out；每站卡片的設計和工具與 `data.js` 完全一致
- 車道長度與 §5.2 表格完全一致
- 七站 + FPGA 支線的建築與示範動畫各不相同
- 純文字版列出同樣的內容
- 375 px 寬的手機可以完整瀏覽
- 畫面上沒有任何佔位字
- 首頁 10 秒內能點到 Résumé
