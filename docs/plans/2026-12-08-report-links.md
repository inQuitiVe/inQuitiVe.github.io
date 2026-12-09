# 報告與論文連結、兩條新車道（2026-12-08）

Eric 核准（2026-12-08）：照計畫做，CSE 237C 的四份報告（FIR、CORDIC、DFT、BNN）先不放。

## 做什麼
1. PDF 放進 `site/assets/docs/`：
   - `eegdeep-biocas2026.pdf`：BioCAS 2026 論文，用 2026-09-22 產生的修訂版（`~/Downloads`），不用 08-17 的舊版。
   - `gcn-design-report.pdf`：TSRI 下線設計報告（中文）。
   - `mbff-report.pdf`：ECE 260C MP1 報告。
   - `croc-riscv-report.pdf`：ECE 260C MP2 報告。
2. 連結：`bci` 加 Paper、`gcn` 加 Design report、MBFF optimization 加 Report。
3. 新車道，排在 `genesys` 後面：
   - `croc`：ECE 260C MP2。只寫報告裡記錄的 Eric 的部分（optimizer-3：換 VLSIFFRA 算術單元、驗證、實體流程整合），車道 RTL → PnR，附 Report 連結。
   - `viterbi`：ECE 260B，車道 RTL → VERIF，附 GitHub 連結（github.com/inQuitiVe/Viterbi_Decoder）。
4. 路邊多擠一條車道：外緣維持不動（建築不搬），`LANE_STEP` 從 0.55 縮到 2.75/6，`laneOffset(5)` 改成 `laneOffset(6)`。
5. 測試與 spec（§5.2、§5.4、§12）同步更新。

## 不做
- CSE 237C 的報告；學號遮蔽留待之後要放時再做。
- 不 commit、不 push。
