# Sparse GCN Accelerator English Report — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One English IEEE two-column technical report, about 4 pages, on the sparse GCN accelerator chip, written only from the team's Chinese design-report draft.

**Architecture:** A LaTeX project in `reports/gcn/`, laid out like `reports/floatsd4/`. Figures are TikZ, except three raster images: the layout and the bonding diagram from the draft, and Eric's chip photo. The two small tables are written directly in the sections. A check script catches the mistakes a reader would notice:
- numbers that drifted from the draft;
- claims the draft does not make;
- leftovers from the polar-code template;
- Chinese text;
- broken references.

**Tech Stack:**
- tectonic 0.16.9 (IEEEtran, TikZ, booktabs, graphicx).
- Python 3 stdlib for `check.py`.
- PyMuPDF in the scratch venv (`/private/tmp/claude-501/s/161956502696/scratchpad/venv/bin/python -I`), only to read the draft.
- `dwebp` to turn the chip photo into a PNG.

**Spec:** `docs/2026-12-09-gcn-report-design.md`

## Global Constraints

**Sources and claims**
- Source: only `.claude/dev/held/gcn-design-report.pdf`. Three exceptions, all from Eric's site:
  - "TSMC 0.18 µm";
  - "taped out" (`site/data.js`, gcn card);
  - the photo `site/assets/fig/gcn-chips.webp`.
- No number, claim or comparison that the draft does not make. Never "20×". Never say the chip implements GCoD.
- HyGCN and GCoD appear in one Introduction sentence that names them as dedicated GCN accelerators, and in the bibliography. Nowhere else.
- Never imply the chip was measured or works on silicon. Section V's test procedure is called a plan. The Introduction's last paragraph and the Conclusion each say measurement results are not reported here.
- No polar-code material: no waveforms, CRC, SNR, frame error rate, or the draft's references [1]–[3].
- Team voice ("we"). No sentence credits a part to one author.

**Front matter**
- Title: *A Sparse GCN Inference Accelerator Chip with CSR Scheduling and a Multiplier-Free Aggregation Stage*
- Authors, in this order: Cheng-Lin Chuang, Chi-Han Chiu, Hsing-Hung Yeh.
  - Chuang and Yeh are provisional romanizations. Log them in `DISCREPANCIES.md` as awaiting Eric.
- One `\thanks`: `Advised by Prof.\ Tzi-Dar Chiueh, Department of Electrical Engineering, National Taiwan University.`

**Values, verbatim from the draft**
- CSR example (4 × 6 matrix, 8 non-zeros):
  - values `[10, 20, 30, 40, 50, 60, 70, 80]`
  - column indices `[0, 1, 1, 3, 2, 3, 4, 5]`
  - row pointers `[0, 2, 4, 7, 8]`
  - The draft's 行座標 is column index and 列指標 is row pointer.
- Stage-1 example:
  - 5·0.4 + 3·0.7 + 8·0.9 = 11.3
  - 5·0.8 + 3·1.4 + 8·1.8 = 22.6
  - next row gives 4.9 and 14.6
- Stage-2 example:
  - row (11.3, 22.6) × A column 1;
  - then row (4.9, 14.6) × A column 2;
  - accumulated output entries 16.2 and 37.2.
- FP16 is 1 / 5 / 10 bits (sign / exponent / fraction).
- Cora: FP32 67.06%, FP16 67.69%.
- Two PEs in each stage.
- Pins:
  - `clk` I 1, `rst` I 1, `i_req` I 1, `i_cmd` I 1, `i_data` I 16
  - `o_rdy` O 1, `o_result` O 1, `o_data` O 16
- Chip: 1500.24 × 1499.78 µm² (written as 1.5 × 1.5 mm² in the abstract).
- Specs:
  - 1.8 V supply, 100 MHz (max. frequency);
  - 23.9 mW from post-layout simulation, TT;
  - 40 pads, SB40 package, TSMC 0.18 µm;
  - DRC: all remaining flags are allowed rules; LVS clean.

**Output and housekeeping**
- Output: `reports/gcn/gcn-accelerator.pdf`, about 4 pages.
- Nothing outside `reports/gcn/` changes.
- No Chinese characters, student IDs, phone numbers or e-mail addresses in the sources.
- No commits unless Eric asks.

## Review Focus

1. **A value drifts from the draft.** `check.py` requires every string in its `REQUIRED` list (the values above) to appear in the sources, from Task 1.
2. **The report reads as measured silicon.** `check.py` fails on any line matching `measur|tested on|silicon results` unless that line also matches `plan|not reported|not measured`, from Task 1.
3. **Row and column are swapped in the CSR translation.** `check.py` requires `column ind` within the same paragraph as `0, 1, 1, 3, 2, 3, 4, 5`, and `row pointer` within the same paragraph as `0, 2, 4, 7, 8`, from Task 1.
4. **A claim the draft does not make, or polar-code leftovers.** `check.py` fails on:
   - `20\s*(\\times|×|x)`, `polar`, `CRC`, `SNR`, `frame error`;
   - `GCoD` outside `sections/intro.tex` and the bibliography;
   - `implements GCoD`;
   - all from Task 1.
5. **A part is credited to one author.** `check.py` fails if `Chuang`, `Chiu` or `Yeh` appears in `sections/*.tex`, from Task 1.

---

### Task 1: Scaffold and check script

**Files:**
- Create:
  - `reports/gcn/main.tex`
  - `reports/gcn/sections/{intro,csr,arch,pe,chip,conclusion}.tex` (placeholders)
  - `reports/gcn/scripts/check.py`
  - `reports/gcn/README.md` (the build and check commands, two lines)
  - `reports/gcn/DISCREPANCIES.md`

**Interfaces:**
- Produces:
  - `python3 scripts/check.py`, run in `reports/gcn/`, exits 0 and prints `OK` when clean, or exits 1 listing each problem.
  - Build: `tectonic -X compile main.tex --keep-logs && cp main.pdf gcn-accelerator.pdf`.

- [ ] **Step 1:** Write `check.py`, starting from `reports/floatsd4/scripts/check.py`.
  - Keep its checks: Chinese characters, IDs/e-mail, undefined references, stale log.
  - Widen the ID regex to also catch phone numbers: `\b09\d{2}-?\d{3}-?\d{3}\b` and `@`.
  - Add Review Focus checks 1–5.
  - `REQUIRED` holds the Global Constraints values as they will be typed in LaTeX: `67.06`, `67.69`, `11.3`, `22.6`, `4.9`, `14.6`, `16.2`, `37.2`, `1500.24`, `1499.78`, `23.9`, `100~MHz`, `1.8~V`, `SB40`, `40 pads`, `0.18`, and each pin name.
- [ ] **Step 2:** Prove two checks fail before any content exists.
  - Put `20$\times$` in `sections/intro.tex` and run the script. Expected: exit 1 naming that line, plus the missing `REQUIRED` values.
  - Remove the test string.
- [ ] **Step 3:** Write `main.tex`.
  - Copy the preamble and TikZ styles from `reports/floatsd4/main.tex`.
  - Add the title, authors, `\thanks`, `\markboth{Technical report}{Chuang \emph{et al.}: A Sparse GCN Inference Accelerator Chip}`, and the abstract (the facts listed in spec §5).
  - `\input` each section.
  - Bibliography: two `\bibitem`s with the verified data in spec §5. HyGCN: `yan2020hygcn`. GCoD: `you2021gcod`, arXiv:2112.11594, noting HPCA 2022.
- [ ] **Step 4:** Start `DISCREPANCIES.md`, using the headings of the FloatSD4 file.
  - Enter the items from spec §7.5 and §7.6 and from §9 items 2–3.
  - Enter the two provisional names.
- [ ] **Step 5:** Build. Expected: `main.pdf` written. `check.py` still lists only the missing `REQUIRED` values.

### Task 2: Figures

**Files:**
- Create:
  - `reports/gcn/figures/{csr-example,dataflow,arch,pe,fp16-mult}.tex`
  - `reports/gcn/figures/{layout,bonding,chips}.png`
  - `reports/gcn/figures/NOTES.md`

**Interfaces:**
- Produces: each `.tex` is a bare `tikzpicture`, to be `\input` inside a `figure` (or `figure*`) in the sections. Labels: `fig:csr`, `fig:dataflow`, `fig:arch`, `fig:pe`, `fig:fp16mult`, `fig:layout`, `fig:bonding`, `fig:chips`.

- [ ] **Step 1:** Render draft pages 7 and 8 at 3× and read the PE and FP16_multi schematics.
  - Write every legible block and signal name into `NOTES.md`.
  - Expected readings, to confirm or correct:
    - **PE:** `FP16_multi`, `mul_r`, the `psum` mux, `FP16_add`, the `out_w` mux, `out_r`; inputs `i_wgt`, `i_ipt`, `i_psum`, `clk`, `rst`.
    - **FP16_multi:** exponent adder `Add1` on `[14:10]`; `Add0` adds `5'h1`; `Mult0` multiplies `A[10:0]` by `B[10:0]` into `OUT[21:0]`; muxes `result_exp` and `result_manti`; `result_sig` is the XOR of the sign bits.
  - Draw only what `NOTES.md` records. If a schematic yields no trustworthy structure, drop that figure and say so in `NOTES.md` (spec §9.5).
- [ ] **Step 2:** Draw `csr-example` (the matrix and the three vectors) and `dataflow`.
  - `dataflow` is a two-panel `figure*`: stage 1 and stage 2, with the example numbers.
  - Draw `arch` from draft Fig. 11: I-Buffer; Scheduler1 with W-MEM and two PEs; Scheduler2 with I-Buf, O-Buf and two adder-only PEs; column-wise output.
- [ ] **Step 3:** Extract the layout (page 15, 698 × 693) and the bonding diagram (page 16, 839 × 815) from the PDF at native size, as PNG.
  - Convert `site/assets/fig/gcn-chips.webp` with `dwebp`.
- [ ] **Step 4:** Build a scratch `figtest.tex` that `\input`s every figure. Expected: it compiles, and each figure looks right in the rendered page. Delete `figtest.tex` afterwards.

### Task 3: Sections

**Files:**
- Modify: `reports/gcn/sections/*.tex`, `reports/gcn/DISCREPANCIES.md`

**Interfaces:**
- Consumes: the figure labels from Task 2. The tables live in their sections: `tab:pins` in `chip.tex`, `tab:spec` in `chip.tex`.

- [ ] **Step 1:** Write `intro.tex` (I), `csr.tex` (II), `arch.tex` (III) and `pe.tex` (IV), following spec §5 headings and content one-for-one.
  - `pe.tex` describes FP16_multi only as drawn in `fp16-mult` (no bias handling). The Stage-2 PE is the Stage-1 PE without FP16_multi.
  - `arch.tex` says "the next pair of weight columns" (spec §7.5).
- [ ] **Step 2:** Write `chip.tex` (V) and `conclusion.tex` (VI).
  - `tab:pins`: Signal / I/O / Width / Description. Descriptions come from the draft's prose; `o_rdy` takes the draft's description of `o_valid`.
  - `tab:spec`: one results column.
  - Figures: layout, bonding (drop it if the paper runs past 4 pages and say so in `DISCREPANCIES.md`), chips.
  - The test plan is one paragraph and states no voltage.
- [ ] **Step 3:** Add anything else found while writing to `DISCREPANCIES.md`, under "Found while writing".
- [ ] **Step 4:** Build, then run `check.py`. Expected: `OK`.

### Task 4: Final checks

**Files:**
- Create: `reports/gcn/gcn-accelerator.pdf`

- [ ] **Step 1:** Build, copy the PDF to `gcn-accelerator.pdf`, and run `check.py`. Expected: `OK`.
- [ ] **Step 2:** Render every page to PNG and look at each one.
  - Check for overfull or cut text, unreadable figure labels, floats far from where they are cited, and an empty last column.
  - The page count is about 4. Write it down.
- [ ] **Step 3:** Re-read the draft beside the PDF, section by section. Every sentence must trace to the draft or to one of the three site exceptions.
- [ ] **Step 4:** Report to Eric:
  - the page count;
  - the `DISCREPANCIES.md` items;
  - the two provisional names;
  - that the site link and the résumé's "20×" are untouched and wait for his decision;
  - that nothing is committed.
