# GCN 稀疏加速器晶片英文技術報告：設計文件

日期：2026-12-09　狀態：Eric 已確認（2026-12-09）

## 1. 目的

GCN 晶片現在是網站的主推專案。這份報告把晶片設計報告的中文草稿改寫成**一份英文技術報告**，讓讀者看懂這顆晶片的設計細節。

- 草稿：`.claude/dev/held/gcn-design-report.pdf`，17 頁，Word 匯出，2023-12-05，作者莊承霖、邱啟翰、葉星宏。
- Eric 確認除了這份草稿之外沒有其他資料（2026-12-09）：沒有 RTL、模擬波形、合成報告、量測結果或簡報。

## 2. 目標、非目標、反目標

**目標**
- 一份自足的英文報告，格式與 `reports/floatsd4/` 相同（IEEEtran journal 雙欄），約 4 頁。
- 每句話都能在草稿裡找到出處。唯一的例外是製程（見 §3）。
- 草稿的圖改成重畫的向量圖，截圖表格改成真正的表格。
- 數字照草稿，不改、不補。

**非目標**
- 不加入草稿以外的技術內容。不從 GCoD、HyGCN 論文補細節，引用論文只放書目。
- 不做新的模擬或實驗，不寫程式。
- 這次不更新網站連結，報告完成後再決定。卡片目前寫「the design report on hand is an unfinished draft: not linked until there is a final copy」。
- 不翻譯草稿裡範本殘留的內容。

**反目標**（就算排版漂亮也算失敗）
- 出現草稿沒有的數字或宣稱，尤其履歷的「20× performance」和網站卡片的「Implements GCoD」。
- 把 §[7] 的 polar code 解碼器波形和 frame error rate 圖當成 GCN 的結果。
- 寫成晶片已經量測過，或把量測計畫寫成已完成的量測。
- 把某一部分歸給三人之中的某一個人。草稿沒寫分工，報告用團隊口吻（we）。

## 3. 限制

- **資訊來源**：只用這份草稿，再加兩項 Eric 自己網站上的資料：
  - 製程「TSMC 0.18 µm」，出自 `site/data.js` 的 gcn 卡片。草稿本身沒寫製程，1.8 V 的 supply 與此一致。
  - 晶片照片 `site/assets/fig/gcn-chips.webp`，是 Eric 自己拍的封裝晶片。
- **工具**：`tectonic 0.16.9`，FloatSD4 那份已確認可以編 IEEEtran、TikZ、booktabs。
- **檔案位置**：原始檔放在 `reports/gcn/`，在 repo 裡但在 `site/` 之外，不會上線。Eric 說要才 commit。
- **個資**：草稿的電話欄是空的。報告不放學號、電話、email。

## 4. 寫法（Approaches）

| 寫法 | 內容 | 取捨 |
|---|---|---|
| A. IEEE 雙欄，只用草稿內容 | 與 FloatSD4 同格式，約 4 頁 | 每句有出處，兩份報告一致；沒有模擬與量測結果，要誠實寫明 |
| B. A + 背景章節 | 從 GCoD、HyGCN 論文補 GCN 加速器背景 | 較完整，但內容不是自己的設計，也違反 FloatSD4 時定下的「只用原報告」 |
| C. 兩頁技術簡介 | 以圖和規格表為主，不走論文格式 | 最快讀完，但與 FloatSD4 風格不一、深度少 |

**Eric 的選擇**：A（2026-12-09）。

## 5. 報告結構（目標約 4 頁）

**暫定標題**（我的提議）：*A Sparse GCN Inference Accelerator Chip with CSR Scheduling and a Multiplier-Free Aggregation Stage*

**Abstract**：寫以下這些事實。
- GCN 每層計算 A·X·W，A 與 X 高度稀疏。
- 特徵矩陣以 CSR 壓縮，scheduler 跳過全為零的列。
- 運算分兩階段：combination（X·W，2 個 FP16 乘加 PE）和 aggregation（A·(XW)，2 個只有加法器的 PE，因為 A 只有 0 與 1）。
- 選 FP16 的理由：Cora 上 FP32 67.06%、FP16 67.69%。
- TSMC 0.18 µm，1500 × 1500 µm²，40 pads，1.8 V，100 MHz，post-layout 23.9 mW；DRC/LVS 通過，已下線。

**I. Introduction**
- GCN 處理不規則資料（分子結構、推薦系統、社群網路），以邊的資訊聚合節點特徵。
- 鄰接矩陣與特徵矩陣高度稀疏，直接計算會浪費傳輸與運算。
- 本晶片的做法與貢獻，條列。
- 相關加速器：HyGCN [1]、GCoD [2]，只提名稱，不描述其設計。
- 最後一句寫明本報告不含晶片回來後的量測結果。

**II. GCN Layer and CSR Format**
- A·X·W：先算 X·W（combination），再算 A·(XW)（aggregation）；輸出作為下一層的特徵。
- CSR 的三個向量，用草稿的 4×6 例子：
  - values = [10, 20, 30, 40, 50, 60, 70, 80]
  - column indices = [0, 1, 1, 3, 2, 3, 4, 5]
  - row pointers = [0, 2, 4, 7, 8]
- 草稿的「行座標」譯成 column index，「列指標」譯成 row pointer（中文行／列與英文 row／column 相反，要小心）。

**III. Architecture and Dataflow**
- 方塊圖（重畫草稿圖十一）：
  - I-Buffer。
  - Scheduler1 內含 W-MEM，帶兩個 PE。
  - Scheduler2 內含 I-Buf 與 O-Buf，帶兩個 PE。
  - 輸出按 column 送出。
- **Stage 1（combination）**：
  - 每個 PE 負責特徵矩陣一列與權重矩陣一行的內積。
  - Scheduler 依 CSR 取出非零值，以及 W-MEM 中對應位置的權重。
  - 例子：5·0.4 + 3·0.7 + 8·0.9 = 11.3；第二個 PE 同時算 5·0.8 + 3·1.4 + 8·1.8 = 22.6。
  - 換下一列，得到 4.9 與 14.6。
  - 某列全為零時，scheduler 直接跳過。
  - 算完全部列後，得到 X·W 的兩個 column。
- **Stage 2（aggregation）**：
  - XW 第 i 列的兩個值乘上 A 的第 i 個 column，累加進 O-Buf。
  - 例子：
    - 第一列 (11.3, 22.6) 乘 A 的第 1 個 column。
    - 第二列 (4.9, 14.6) 乘第 2 個 column 再累加，得到 16.2 與 37.2。
  - 完成後輸出兩個 column，再換下一對權重 column，重複兩個階段。
- 設計取捨：PE 數量。每多一個 PE，就要多放暫存器、面積變大；考量輸入矩陣大小與運算效率，兩階段各用 2 個。

**IV. Number Format and Processing Elements**
- **FP16**（1 / 5 / 10 bits）：因面積與腳位數限制，輸入、輸出與內部都用 FP16。
- **精度驗證**：Python 模擬，先在 Cora 訓練一個 GCN，再以 FP32 與 FP16 推論，正確率 67.06% 與 67.69%。
- **Stage-1 PE**（依草稿圖八的 RTL 電路圖重畫）：
  - FP16_multi 和 mul_r 暫存器。
  - psum 選擇 mux，FP16_add，out_w mux，out_r 暫存器。
- **FP16_multi**（依圖九）：
  - 符號位 XOR。
  - 指數相加，另有一個 +1 的加法器。
  - 11×11 mantissa 乘法器，輸出 22 bit。
  - mantissa 與 exponent 的選擇 mux。
  - 只描述圖上看得到的東西，不推測 bias 怎麼處理。
- **Stage-2 PE**：A 只有 0 與 1，乘法簡化成加法，所以拿掉 FP16_multi、只留 FP16_add，減少面積與功耗。

**V. Chip Implementation**
- **腳位表**：clk、rst、i_req、i_cmd、i_data[16]、o_rdy、o_result、o_data[16]，附草稿裡的說明。
  - rst：asynchronous active-low。
  - o_data：serial out，每 cycle 16 bit。
- **佈局圖**：用草稿 p.15 的佈局截圖，這是自己的設計。
- **規格表**：草稿表中 pre-sim 與 post-sim 是同一格合併。
  - Supply 1.8 V，100 MHz，1500 × 1500 µm²（佈局頁寫 1500.24 × 1499.78 µm²）。
  - Power 23.9 mW，post-sim tt。
  - 40 pads。
- **Sign-off**：
  - DRC：剩下的項目草稿稱「皆為允許之 DRC 錯誤」，譯成 all remaining DRC flags were allowed (waivable) rules，不列規則細節。
  - LVS：clean。
- **封裝**：SB40 打線圖（草稿 p.16），以及晶片照片。
- **Test plan**：
  - 草稿 [8] 的 8 個步驟縮成一段，明寫這是計畫。
  - 電壓寫法見 §7 第 6 點。

**VI. Conclusion**：做了什麼，以及還沒做的事（量測）。

**作者**：草稿上的三人，順序照草稿：莊承霖、邱啟翰（Chi-Han Chiu）、葉星宏。另外兩人的英文名需 Eric 提供（見 §9）。不加分工註腳。

**References**：只放草稿 [13] 裡與 GCN 有關的兩篇，已核對（2026-12-09）：
- [1] M. Yan, L. Deng, X. Hu, L. Liang, Y. Feng, X. Ye, Z. Zhang, D. Fan, Y. Xie, "HyGCN: A GCN accelerator with hybrid architecture," HPCA 2020, pp. 15–29, doi:10.1109/HPCA47549.2020.00012（Crossref）。
- [2] H. You, T. Geng, Y. Zhang, A. Li, Y. Lin, "GCoD: Graph convolutional network acceleration via dedicated algorithm and accelerator co-design," arXiv:2112.11594, 2021；arXiv 頁註明 HPCA 2022 收錄。照草稿引 arXiv，加註 HPCA 2022。

草稿 [1]–[3] 是 polar code 的文獻，不放。

## 6. 圖表計畫

| 草稿 | 處理 |
|---|---|
| 圖一（90% 稀疏鄰接矩陣截圖） | 拿掉：看不清楚，換成文字一句 |
| 圖二–四（4×6 例子與 CSR 標註） | TikZ 重畫成一張：矩陣加三個向量 |
| 圖五–七（兩階段例子） | TikZ 重畫成一張兩欄圖：stage 1 與 stage 2，用草稿的數字 |
| 圖八 p.6（小 PE 示意圖） | 拿掉：看起來出自別處 |
| 圖九 p.6（FP16 格式） | 拿掉：看起來是常見的網路圖。改成 TikZ 小 bit-field 圖或只寫在內文 |
| 圖八 p.7（PE RTL 電路圖） | TikZ 重畫成方塊圖（stage-1 PE；stage-2 PE 用文字說明或並排小圖） |
| 圖九 p.8（FP16_multi 電路圖） | TikZ 重畫成方塊圖 |
| 圖十 p.8（FP16_add 電路圖） | 拿掉：看不清楚，草稿也沒有文字說明 |
| 圖十一（架構圖） | TikZ 重畫 |
| 表一（腳位） | booktabs 表 |
| p.12 [6] 電路詳圖 | 與前面重複，拿掉 |
| p.12–13 [7] 模擬結果 | 拿掉：是 polar code 解碼器的內容，不是這顆晶片 |
| p.14 DRC 截圖 | 拿掉截圖，文字一句 |
| p.15 佈局圖 | 沿用原圖 |
| p.16 打線圖 | 沿用原圖（版面不夠時可拿掉） |
| p.16 規格表 | booktabs 表 |
| 網站 `gcn-chips.webp` | 沿用，作為封裝晶片照片 |

## 7. 我替 Eric 做的決定（可推翻）

1. 標題用 §5 的暫定標題。
2. 作者列三人，全文用團隊口吻，不寫分工。
3. 製程寫 TSMC 0.18 µm，出處是網站卡片。
4. 「20×」與「Implements GCoD」不寫進報告。它們出現在履歷和網站卡片上，草稿沒有。要不要改履歷和卡片，另外決定，不在這次範圍。
5. 草稿內部不一致時，以表格為準，並列進 `DISCREPANCIES.md`：
   - 腳位表寫 o_rdy，內文寫 o_valid。用 o_rdy，說明照內文（表示輸出結束）。
   - 「繼續輸入特徵矩陣的下兩列及權重矩陣的下兩行」：前面的流程是全部特徵列算完才得到兩個 column，所以「特徵矩陣的下兩列」和前文對不上。報告寫成「the next pair of weight columns」，並記錄。
   - 圖號重複（圖八、圖九各出現兩次），重畫後重新編號。
6. 電壓：規格表寫 supply 1.8 V，量測計畫寫電源供應器調到 3.3 V。報告的規格寫 1.8 V；test plan 不寫電壓，並記錄這個不一致。我不推測 3.3 V 是否是 I/O 電壓。
7. 明寫「量測結果不在本報告內」，放在 Introduction 最後與 Conclusion。
8. 範本殘留（[7] 模擬結果、polar code 文獻）和草稿筆記（「pipeline?」「加速 or 處理?」「要重畫?」）全部不翻。

## 8. 留給執行者

- 逐一轉寫數字，放大原圖核對：
  - 腳位表。
  - 規格表。
  - 佈局頁的尺寸。
  - 兩階段例子的所有數字。
- 例子的算術我已驗算，全部一致：
  - 11.3 與 22.6。
  - 4.9 與 14.6：第二列在最後一個位置還有一個 2，對到權重 0 與 2.4。
  - 16.2 = 11.3 + 4.9，37.2 = 22.6 + 14.6。
- PE 與 FP16_multi 電路圖：放大讀出訊號名稱，寫進 `figures/NOTES.md`，只畫看得到的東西。
- TikZ 風格沿用 `reports/floatsd4/main.tex` 的 styles。
- 照 FloatSD4 寫 `scripts/check.py`：
  - 檢查沒有中文字。
  - 檢查沒有「20×」「GCoD」以外的宣稱。GCoD 只能出現在書目和 Introduction 那一句。
  - 檢查沒有 polar、CRC、SNR 等殘留詞。
  - 檢查沒有 measured 一類的字眼，除非在「not measured」的句子裡。
- 用 tectonic 編成 `reports/gcn/gcn-accelerator.pdf`，逐頁看版面。
- HyGCN 與 GCoD 的書目資料，用 Crossref 或 arXiv 核對後再寫進去。

## 9. Builder check 後補的決定（2026-12-09）

Builder check（fresh subagent 讀本文件）提了六點。以下由我決定，可推翻：

1. **「已下線」的出處**：草稿只到 DRC/LVS 與量測計畫。「taped out」出自網站卡片（`Taped out in TSMC 0.18 µm.`），封裝晶片出自 Eric 拍的照片（卡片圖說：`Six of the taped-out chips, back from fabrication.`）。報告可以寫 taped out，以及已收到封裝晶片（附照片）。不寫任何功能或量測結果。
2. **23.9 mW 的標示**：草稿規格表的 Pre-sim(tt) 與 Post-sim(tt) 合併成同一格，所以 post-layout simulation、tt corner 有出處。報告寫「23.9 mW (post-layout simulation, TT)」，並在 DISCREPANCIES 註明草稿表中 pre／post 是同一格。
3. **尺寸與頻率**：
   - 規格表只放一欄結果，不放草稿的 Spec（目標）欄。
   - 尺寸寫 1.5 × 1.5 mm²，內文給佈局頁的 1500.24 × 1499.78 µm²。
   - 草稿目標寫「< 1500x1500」，實際超出 0.24 µm，只記在 DISCREPANCIES，不在報告裡註腳。
   - 頻率寫 100 MHz，用佈局頁的「Max. Frequency」。
4. **圖檔來源**：佈局圖與打線圖從草稿 PDF 重新抽出原始內嵌圖（p.15 698×693、p.16 839×815），不用網站上壓過的 `gcn-layout.webp`。
5. **電路圖讀不清時**：PE 或 FP16_multi 有訊號讀不清時，只畫讀得出來的方塊。若整張讀不出可信的結構，就拿掉圖、改用文字描述，記進 `figures/NOTES.md`。

## 10. Eric 的回答

1. **作者列（byline）**（2026-12-09）：先用暫定譯名 Cheng-Lin Chuang、Hsing-Hung Yeh，加上 Chi-Han Chiu，順序照草稿。兩個暫定譯名在 `DISCREPANCIES.md` 和交稿說明裡標為待 Eric 確認。
2. **指導教授**（2026-12-09）：Eric 補上指導教授是 Tzi-Dar Chiueh。拼法照 FloatSD4 報告（Prof. Tzi-Dar Chiueh）。作者列加一行 thanks：「Advised by Prof. Tzi-Dar Chiueh, Department of Electrical Engineering, National Taiwan University.」單位只掛在指導教授身上；三位作者的單位草稿沒寫，不加。
