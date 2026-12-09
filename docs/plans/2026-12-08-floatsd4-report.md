# FloatSD4 Accelerator English Report — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One English IEEE two-column technical report that merges Eric's two NTU FloatSD4 reports, centred on the RTL design and keeping the Sparse PE work in full.

**Architecture:** A LaTeX project in `reports/floatsd4/`. Table values live once, in JSON transcribed from the original screenshots; a script turns them into booktabs tables. Figures are TikZ, except the two accuracy plots. A check script guards the things a reader would catch: stray Chinese, student IDs, broken references, and numbers that drifted from the originals.

**Tech Stack:** tectonic 0.16.9 (IEEEtran, TikZ, booktabs, graphicx), Python 3 stdlib for the scripts, PyMuPDF in the scratch venv only for reading the originals.

**Spec:** `docs/2026-12-08-floatsd4-report-design.md`

## Global Constraints

- Information only from the two reports: `~/Desktop/Special_Project_Final.pdf` (110-1), `~/Desktop/110_2_SpecialTopicFinal_IC.pdf` (110-2).
- Authors: Chi-Han Chiu, Boen Tsai, Department of Electrical Engineering, National Taiwan University. Advisor: Prof. Tzi-Dar Chiueh.
- Contributions footnote: hardware (MNIST/CIFAR-10 training, Sections III–VI) is joint work (110-1); YOLO quantization is by Chi-Han Chiu (110-2).
- No student IDs, no `ntu.edu.tw` addresses, no Chinese characters in the output.
- The MAC architecture is credited to [1] (Hsieh, Liu, Chiueh, JETCAS 2021) wherever it is introduced.
- SparsePE wording: "implemented part of the circuits in [3]"; the SD4 + SparsePE PE is "proposed". Never "implemented and verified".
- No figure copied from a paper; redraw and cite.
- Output: `reports/floatsd4/floatsd4-accelerator.pdf`, 7–9 pages. Nothing outside `reports/floatsd4/` and this plan changes. No commits unless Eric asks.

## Review Focus

1. A table value differs from the original screenshot → Task 2 double-reads every value and cross-checks the values the prose quotes.
2. Sparse PE reads as finished silicon → Task 5 check: `check.py` fails on "implemented and verified" or "we implemented the SparsePE" in `sections/sparse.tex`.
3. The MAC architecture reads as ours → Task 5 check: `check.py` fails if `sections/mac.tex` has no `\cite{hsieh2021}` in its first paragraph.
4. Chinese text, student IDs or e-mails left over → `check.py`, from Task 1.
5. `??` references or undefined citations → `check.py` reads the tectonic log, from Task 1.

---

### Task 1: Project scaffold and check script

**Files:**
- Create: `reports/floatsd4/main.tex`, `reports/floatsd4/sections/{intro,floatsd4,mac,pe,synthesis,sparse,conclusion}.tex` (placeholders), `reports/floatsd4/scripts/check.py`, `reports/floatsd4/README.md` (build and check commands, two lines)

**Interfaces:**
- Produces: `python3 scripts/check.py` (run in `reports/floatsd4/`) → exit 0 and `OK` when clean; exit 1 listing each problem. Build: `tectonic -X compile main.tex --keep-logs`, which writes `main.pdf` and `main.log`; the final step copies `main.pdf` to `floatsd4-accelerator.pdf`.

- [ ] **Step 1:** Write `check.py` with these checks over `main.tex`, `sections/*.tex`, `figures/*.tex`, `generated/*.tex`, and `main.log`:
  - any char in U+4E00–U+9FFF → fail, with file and line
  - regex `[Bb]0\d{7}` or `ntu\.edu\.tw` → fail
  - `main.log` contains `undefined` (references or citations) → fail
  - (added in Task 5) the two wording checks from Review Focus 2 and 3
- [ ] **Step 2:** Put one Chinese character in `sections/intro.tex`; run `python3 scripts/check.py`. Expected: exit 1 naming `sections/intro.tex`.
- [ ] **Step 3:** Write `main.tex`: `\documentclass[journal]{IEEEtran}`, the packages above, the title (*A Multiplier-Less FloatSD4 CNN Accelerator: MAC Datapath, PE Array, and a Sparse PE Extension*), the authors with the contributions footnote, `\input` of each section, and `thebibliography`. Remove the test character.
- [ ] **Step 4:** Build, then check. Expected: tectonic writes `main.pdf`; `check.py` prints `OK`.

### Task 2: Transcribe the tables

**Files:**
- Create: `reports/floatsd4/data/synthesis.json`, `reports/floatsd4/data/yolo.json`, `reports/floatsd4/scripts/tables.py`, `reports/floatsd4/generated/*.tex` (written by the script)

**Interfaces:**
- Produces: `python3 scripts/tables.py` → writes `generated/synth-stages.tex`, `generated/synth-me.tex`, `generated/synth-norm.tex`, `generated/synth-adder.tex`, `generated/yolo-autosd.tex`, `generated/yolo-ptq.tex`, `generated/yolo-bits.tex`. Each is a complete `table` float with `\label{tab:<file name>}`.
- JSON shape: `{"<table>": {"columns": [...], "rows": [{"label": str, "values": [str, ...]}], "caption": str, "source": "110-1 Fig. 5"}}`. Values stay strings, exactly as printed (keeps `2.4897e-02 mW`, `0.405 / 0.201`).

Sources (extracted images in `/private/tmp/claude-501/s/161956502696/scratchpad/rw/img/`):

| Table | Source image | Original |
|---|---|---|
| synth-stages | `pe-p3-1.png` | 110-1 Fig. 5 |
| synth-me | `pe-p3-3.png` | 110-1 Fig. 7 |
| synth-norm | `pe-p3-4.png` | 110-1 Fig. 8 |
| synth-adder | `pe-p3-5.png` | 110-1 Fig. 9 |
| yolo-ptq | `yolo-p6-1.png` (offset and BN retune, s and x) | 110-2 Fig. 11 |
| yolo-autosd | `yolo-p6-5.png` (n–x: original, autosd 1.0, autosd 2.0) | 110-2 Fig. 15 |
| yolo-bits | `yolo-p6-6.png` | 110-2 Fig. 16 |

- [ ] **Step 1:** Render each source image at 3× and transcribe it into the JSON. Rename columns: `ME_1(ori)` → *baseline*, `ME_3(eric)` → *ours (3:1)*, `ME_3(CASE)` → *ours (case)*, `*_senpai` → *lab reference*; `NORM_2(case)` → *LOP (case)*, `NORM_3(rev)` → *LOD (rev)*.
- [ ] **Step 2:** Second read: render each image again, read every cell against the JSON, and fix mismatches. Then cross-check the values the prose quotes: yolov5s autosd 2.0 = `0.532 / 0.33`; yolov5s retrain = `0.542 / 0.335`; INT8 retrain = `0.547 / 0.35`; YOLOR = `0.701 / 0.511` → `0.699 / 0.509`; yolov5s from scratch = 55.1% / 35%. List every prose-vs-table disagreement in `reports/floatsd4/DISCREPANCIES.md` (known: yolov5x drop, prose 0.01, table 0.683 → 0.67).
- [ ] **Step 3:** Write `tables.py` (stdlib `json` only; escape `%`, `_` and `&`).
- [ ] **Step 4:** Run it, `\input` one table into `main.tex`, build, check. Expected: the table renders; `check.py` prints `OK`.

### Task 3: Figures

**Files:**
- Create: `reports/floatsd4/figures/{mac,me-comparator,csa-tree,pe-hierarchy,verify-flow,sparsepe,selector-example,sd4-sparsepe}.tex`; copy `pe-p1-1.png` → `figures/mnist.png` and `pe-p1-2.png` → `figures/cifar10.png`

**Interfaces:**
- Produces: each `figures/<name>.tex` is a bare `tikzpicture` (or `tabular` for `selector-example`), `\input` inside a `figure` float in the section that owns it. A shared style block (`\tikzset{blk/.style=..., bus/.style=...}`) lives in `main.tex`.

What each figure must show, only from the reports:
- `mac`: five stages in order (Partial Product Generator + Max Exponent → Alignment → Adder Tree → Normalization → Subnormal Handling), pipeline registers between stages, inputs image 72 b (9 × FP8), weight 36 b (9 × SD4), exp_bias 5 b, output 16 b. Caption cites [1].
- `me-comparator`: three inputs A, B, C into one 3:1 comparator (decisions A>B, A>C, B>C), next to the four-stage pairwise tree it replaces.
- `csa-tree`: a–i in three 16-CSAs → S1/C1, S2/C2, S3/C3 → two 17-CSAs → 18-CSA → 19-CSA → final CSA/CRA adder (from `pe-p4-1.png`).
- `pe-hierarchy`: PE → row (4 PEs, partial sum chained, one-clock skew left to right) → array (4 rows, shared weights, one-clock skew top to bottom) → cube (3 arrays, outputs summed by FP16 adders) → tile (36 input layers in 3 passes of 12; FP8 quantization on the last pass, back to the partial-sum BRAM).
- `verify-flow`: Python golden model → inputs and expected outputs → Verilog testbench → match: "Success" / mismatch: dump inputs and outputs → waveform check.
- `sparsepe`: SM (ANDing → Selector → Selection) → CM (selection tags and matrix fill the multiplier matrix; L1 adder mapping) → AM (column-wise accumulation). Cite [3].
- `selector-example`: the three-cycle FIFO selector trace from `pe-p4-2.png` as a table (cycle, FIFO contents, rd_addr, tag, out, select_matrix). Cite [3].
- `sd4-sparsepe` (redraw of the hand-drawn Fig. 14, `pe-p5-1.png`): Image BM and Weight BM → SL (selection matrix, selection tag) → CM (8-bit image, 4-bit weight; × 18 into CM cells, × 9 out) → MAC stages 1–2 → align pp → L1 adder (× 9) → AM → MAC stages 4–5 → MAC out 16 b. Read the exact widths off the drawing at 3× before drawing.

- [ ] **Step 1:** Zoom `pe-p2-1.png`, `pe-p4-1.png`, `pe-p4-2.png` and `pe-p5-1.png` at 3×; write the labels and widths you read into `figures/NOTES.md`.
- [ ] **Step 2:** Draw the figures in this order: `sd4-sparsepe`, `mac`, `csa-tree`, `me-comparator`, `pe-hierarchy`, `sparsepe`, `selector-example`, `verify-flow`. Build after each one and render the page to PNG to look at it (PyMuPDF, 110 dpi).
- [ ] **Step 3:** Build and check. Expected: no overfull boxes wider than 5 pt from figures in `main.log`; `check.py` prints `OK`.

### Task 4: Write the sections

**Files:**
- Modify: `reports/floatsd4/sections/*.tex`, `reports/floatsd4/main.tex` (abstract, references)

Content follows the spec's §5 section by section. Points the spec leaves to the writer:
- §III custom FP16: exponent `00000` is read as 2⁰ (confirm against the 110-1 PDF at 3× first; the text extraction lost the superscript).
- §IV PE cube: "3 個 PE" — confirm from context whether it means 3 PE arrays; if unclear, write "three PE arrays" and log it in `DISCREPANCIES.md`.
- §II drop "8× faster than FP32"; state 4-bit vs 32-bit weights instead.
- References: 110-1 [1]–[3]; 110-2 YOLO [5], YOLO9000 [3], YOLOv3 [4], YOLOv4 [1], HFP8 [6], YOLOR [7]; cite only what the text uses. Keys: `hsieh2021`, `lin2019floatsd`, `qureshi2021sparsepe`, `redmon2016yolo`, `redmon2017yolo9000`, `redmon2018yolov3`, `bochkovskiy2020yolov4`, `sun2019hfp8`, `wang2021yolor`.

- [ ] **Step 1:** Write §III, §IV, §V, §VI (the RTL core) first, then §II, §I, §VII, the abstract.
- [ ] **Step 2:** After each section: build, check, and compare every number in it against the original (110-1 for III–VI, 110-2 for II).

### Task 5: Final checks

**Files:**
- Modify: `reports/floatsd4/scripts/check.py`
- Create: `reports/floatsd4/floatsd4-accelerator.pdf`

- [ ] **Step 1:** Add the wording checks (Review Focus 2 and 3) to `check.py`. Test them by adding "implemented and verified" to `sections/sparse.tex` → expect exit 1, then remove it.
- [ ] **Step 2:** Build, check (expect `OK`), copy `main.pdf` to `floatsd4-accelerator.pdf`. Expected: 7–9 pages.
- [ ] **Step 3:** Render every page at 110 dpi and look at each one: two columns balanced, no figure or table overflowing, captions under figures and above tables.
- [ ] **Step 4:** Run `pdftotext floatsd4-accelerator.pdf - | grep -cE "[Bb]0[0-9]{7}|ntu\.edu\.tw"`. Expected: `0`.
- [ ] **Step 5:** Report to Eric: the PDF, `DISCREPANCIES.md`, and the decisions from spec §7. No commit.
