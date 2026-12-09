# FloatSD4 加速器英文技術報告：設計文件

日期：2026-12-08　狀態：Eric 已確認（2026-12-08）

## 1. 目的

把 Eric 在闕志達教授實驗室（NTU MicroSystem Research Lab）的兩份 EE 4049 專題報告，合併並改寫成**一份英文技術報告**，讓別人看懂我們的實作技術細節。

- 110-1〈Summary of Special Topic – Application of FloatSD4〉，與蔡帛恩合作：FloatSD4 訓練、五級 MAC、PE 階層、依合成結果做的優化、SparsePE。
- 110-2〈Application of FloatSD4 on YOLOv5 and YOLOr〉，Eric 一人：autosd 1.0/2.0 量化 YOLOv5 與 YOLOR。

原稿除標題、摘要外內文都是中文；電腦與 GitHub 上都沒有 LaTeX 原始檔與 RTL 原始碼，只能從 PDF 重建。

## 2. 目標、非目標、反目標

**目標**
- 一份自足的英文報告，IEEE 雙欄格式。
- **以 RTL 設計為主**：MAC datapath、PE 階層、依合成結果做的優化、Sparse PE。
- **Sparse PE 完整保留**（Eric 指定）。
- 手繪的圖改成重繪的向量圖；表格截圖改成真正的表格。
- 每個數字都照原報告，不改、不補。

**非目標**
- 不加入兩份報告以外的技術內容（Eric：「就只有那兩份報告中的資訊」）。不從引用論文補細節，引用論文只用於書目。
- 不做新實驗、不寫程式。
- 不在這次更新網站連結；報告完成後另外決定。
- 不逐句翻譯學期流水帳與心得。

**反目標**（就算排版漂亮也算失敗）
- 把「研讀」或「提出」寫成「實作並驗證」。尤其 SparsePE：原文是「實作一小部分論文所給的電路」，合併的 SD4 + SparsePE PE 是「提出的架構」。
- 把論文 [1]（Hsieh et al.）的 MAC 架構寫成我們設計的。我們做的是：用 Verilog 實作、驗證、依合成結果優化。
- 數字和原文不一致，或憑空出現的數字。
- 把 IEEE 論文的圖原封不動貼進一份會公開的 PDF。

## 3. 限制

- 資訊來源：只有兩份報告（`~/Desktop/Special_Project_Final.pdf`、`~/Desktop/110_2_SpecialTopicFinal_IC.pdf`）。
- 工具：本機沒有 TeX Live；`tectonic 0.16.9` 已確認能編 IEEEtran + TikZ + booktabs。
- 第一份的圖都只有 512 px 寬，表格數字要放大逐格轉寫。
- 不放學號、NTU email。
- 原始檔放在 `reports/floatsd4/`（repo 裡、`site/` 之外；`pages.yml` 只發佈 `site/`，所以不會上線）。Eric 說要才 commit。

## 4. 寫法（Approaches）

對話中考慮過的三種寫法：

| 寫法 | 內容 | 取捨 |
|---|---|---|
| A. 照原結構翻譯潤飾 | 章節不動，改寫成英文 | 最快，但讀起來像學期流水帳 |
| B. 依設計重排 | 同樣內容，改用讀者理解設計的順序 | 結構最清楚，章節對不上原稿 |
| C. B + 從論文補細節、重畫圖 | 讀者最好懂 | 加入原稿沒有的內容，分不清誰做的 |

**Eric 的選擇**：B 的重排方式，且**合併成一份、重點放在 RTL 設計、完整保留 Sparse PE**；資訊只取自兩份報告（排除 C 的「補論文細節」）。

## 5. 報告結構（目標 7–9 頁）

暫定標題：*A Multiplier-Less FloatSD4 CNN Accelerator: MAC Datapath, PE Array, and a Sparse PE Extension*（我的提議）

- **Abstract**：FloatSD4 權重讓乘法變加法；五級 MAC 的 Verilog 實作與驗證、PE 階層、三項依合成結果的優化、與 SparsePE 結合的 PE；YOLOR 量化後 mAP@0.5 從 0.701 到 0.699。
- **I. Introduction**：動機、哪些來自前人（[1] MAC 架構、[2] FloatSD、[3] SparsePE）、本報告做了什麼（條列）。
- **II. FloatSD4 與精度驗證**（短，約一頁）
  - FloatSD4 格式（取自 110-2 §I.A）。
  - AutoSD 訓練 MNIST / CIFAR-10（weight FloatSD4、activation INT8、loss scaling），沿用原本兩張精度曲線。
  - YOLO：autosd 1.0 與 2.0 差在哪；PTQ（BN retune、offset calibration）、第一與最後一層不量化（black list）、retraining。一張表列 YOLOv5 n/s/m/l/x 的 original / autosd 1.0 / autosd 2.0；一句 YOLOR；一句 INT8 retrain 對照；一張模型總 bit 數表。
  - autosd 移植到 YOLOv5 的五個問題與解法縮成一段。
- **III. MAC Datapath**
  - 輸入九個 FP8 activation 與九個 SD4 weight，輸出 FP16；五級：Partial Product Generator + Max Exponent → Alignment → Adder Tree → Normalization → Subnormal Handling。
  - 自訂 FP16 規則（exponent = 00000 的處理），subnormal handling 的 a–e 步驟。
  - 驗證流程：Python golden model 產生輸入與期望輸出 → Verilog testbench 比對、印出 Success 或 dump 輸入輸出 → 看波形。原稿結論提到的「Python 端精度問題導致三週 debug」改寫成一句驗證上的教訓。
- **IV. PE 階層與資料流**
  - PE（MAC + pipeline + FP16 adder）→ PE row（4 個 PE 以 partial sum 串接）→ PE array（4 個 row 共用 weight）→ PE cube（3 個 array，輸出經 FP16 adder 相加）→ tile（36 層輸入分三次、每次 12 層；前兩次結果當 partial sum，最後一次量化成 FP8 寫回 partial-sum BRAM）。
  - weight-stationary：weight 只在改變時更新；row 內由左至右、array 內由上至下各晚一個 clock，以及原因。
- **V. 依合成結果做的優化**（Design Compiler，cycle = 20）
  - 表：五級的 arrival time、cell area、total area、power，說明為何挑 Stage 1、3、4。
  - Max Exponent：3:1 比較器兩級完成，原本兩兩比較要四級；面積變大、速度快很多，採用。附表。
  - Normalization：LOD 與 LOP 的差別；版本 case（MUX 直接找 LOP）與 rev（反轉 + 二補數 + AND 找 LOD）；arrival time 相同時選 case 版。附表與演算法。
  - Adder Tree：CSA 把九個 16-bit 壓成兩個 19-bit，第一版接 carry ripple、第二版接 carry-select（補到 20 bit）；選第二版。附表。
- **VI. Sparse PE**（完整保留）
  - SparsePE [3] 的三個區塊：SM（ANDing → Selector → Selection，FIFO-based selector 演算法與三個 cycle 的例子）、CM（selection tag + selection matrix 決定保留哪些輸入與擺放位置，填滿 multiplier matrix；錯置的配對用 truth table 與 L1 adder computational mapping 還原）、AM（逐 column 累加）。
  - 我們實作了其中一小部分電路（照原文，不擴大）。
  - 提出的 SD4 + SparsePE PE：輸入改為 SD4 weight 與 FP8 activation；前處理完全沿用 SM；CM 的 multiplier matrix 換成 SD4 MAC 的前兩級；由 AM 做 L2 adding；結果再送 SD4 MAC 第四、五級轉成 IEEE FP16。
  - 限制：只有 sparsity 夠高才明顯有效；每筆資料的 selection cycle 數會隨 sparsity 在 3–6 之間浮動；試過參數化，但電路變得很複雜，且 sparsity 偏低時 area 與 cycle time 都會比原本高。成效還有待評估。
- **VII. Conclusion**：做了什麼、量到什麼、SparsePE 的後續。
- **作者**：Chi-Han Chiu、Boen Tsai（蔡帛恩），Department of Electrical Engineering, National Taiwan University。
- **Contributions**（註腳）：硬體部分（II 的 MNIST/CIFAR-10、III–VI）為兩人合作（110-1）；YOLO 量化（II 的 YOLO 部分）為邱啟翰一人（110-2）。指導教授 Tzi-Dar Chiueh 放在作者區或致謝。
- **References**：110-1 的 [1]–[3]，加上 110-2 用到的 YOLO 系列、HFP8、YOLOR。

## 6. 圖表計畫

| 原圖 | 處理 |
|---|---|
| 110-1 Fig. 1–2（MNIST / CIFAR-10 精度曲線，自己畫的） | 沿用原圖 |
| 110-1 Fig. 3（MAC 架構，出自 [1]） | 用 TikZ 重畫成我們自己的方塊圖，註明架構出自 [1] |
| 110-1 Fig. 4（波形與 Success 截圖） | 拿掉；改成一張小的驗證流程圖（TikZ） |
| 110-1 Fig. 5、7、8、9（合成結果截圖） | 轉成 booktabs 表格 |
| 110-1 Fig. 6（3:1 比較器草圖） | TikZ 重畫 |
| 110-1 Fig. 10（CSA adder tree） | TikZ 重畫（原圖解析度低） |
| 110-1 Fig. 11–13（SparsePE selector / CM / AM，出自 [3]） | TikZ 重畫成簡化版：selector 例子用表格呈現，CM、AM 畫方塊圖 |
| 110-1 Fig. 14（**手繪**的 SD4 + SparsePE PE） | TikZ 重畫 |
| （新增）PE 階層圖 | TikZ，只畫原文描述的結構 |
| 110-2 Fig. 11–16（YOLO 結果截圖） | 轉成表格；black list 逐層實驗縮成一句結論 |
| 110-2 其餘（YOLOv1 架構、鴨兔圖、程式碼截圖、影片截圖、訓練曲線） | 拿掉 |

## 7. 我替 Eric 做的決定（可推翻）

1. 標題用上面暫定的那個。
2. 論文 [1]、[3] 的圖一律重畫，不直接貼：報告會公開，貼 IEEE 的圖需要授權。
3. 新增 PE 階層圖與驗證流程圖：只是把原文描述畫出來，不加資訊。
4. 心得、致謝中的自我反省、YOLO v1–v5 的歷史全部拿掉；只保留「Python golden model 精度問題」這個驗證教訓。
5. 110-2 那句「比 FP32 快上 8 倍或更多」沒有根據，不寫；改寫成可以從格式直接推出的「每個 weight 從 32 bit 變成 4 bit」。
6. 數字出現不一致時以表格為準（例：YOLOv5x 的 mAP 下降，內文寫 0.01，表格是 0.683 → 0.67，即 0.013），並在交稿時列給 Eric。
7. `YOLOv5_SD4Quant` 這個 repo 原報告沒提到，不放連結。

## 8. 留給執行者

- 逐格轉寫表格數字，放大原圖核對；轉寫完列一份對照清單。
- 確認原文幾處 PDF 抽字不清的地方：exponent = 00000 的規則（抽出來是「設為 20」，應是 2⁰）、PE cube 的「3 個 PE」是否指 3 個 PE array、Fig. 3 標的位寬（image 72、weight 36、exp_bias 5、out 16）。
- 合成表格裡標「senpai」的欄位是學長的版本，英文寫成 *lab reference design*；標「eric」的欄位寫成 *ours*。
- TikZ 風格統一（字型、線寬、顏色）。
- 用 tectonic 編譯成 `reports/floatsd4/floatsd4-accelerator.pdf`，檢查每頁版面。

## 9. Eric 的回答

- 共同作者：蔡帛恩，英文名字 **Boen Tsai**（2026-12-08）。
