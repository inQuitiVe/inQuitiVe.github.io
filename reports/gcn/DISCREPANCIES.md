# Discrepancies in the draft, and calls made for the report

Source: `.claude/dev/held/gcn-design-report.pdf` (Word export, 2023-12-05, 17 pages). Every place where the draft disagrees with itself, or where the report had to choose a reading, kept here; the draft was not corrected.

## Awaiting Eric
- Author names: Cheng-Lin Chuang (莊承霖) and Hsing-Hung Yeh (葉星宏) are provisional romanizations, used on Eric's say-so (2026-12-09) until he confirms the spellings.
- Design flow (draft [5], p. 10, marked "要重畫?"): redraw it as a figure? Left out for now.

## Inside the draft
- Pin table vs prose: the pin table lists `o_rdy` (O, 1); the prose describes an `o_valid` signal that "marks the end of the output" and never mentions `o_rdy`. Eric, 2026-12-10: use `o_valid`. The report's pin table says `o_valid`, with no footnote.
- Supply voltage: the spec table gives a 1.8 V supply; the measurement plan, step (3), sets the bench supply to 3.3 V DC on the chip's power pins. The report states 1.8 V and gives no voltage in the test plan. Whether 3.3 V is an I/O supply is not stated in the draft and is not guessed.
- Chip size: the spec column reads "< 1500x1500" µm², the result column 1500x1500, and the layout page 1500.24 x 1499.78 µm², which exceeds the target by 0.24 µm in one dimension. The report gives 1.5 mm x 1.5 mm and the layout-page figures; the target is not printed.
- Power: in the spec table, Pre-sim(tt) and Post-sim(tt) are one merged cell (1.8 V, 100 MHz, 1500x1500, 23.9 mW, 40). The report labels 23.9 mW "post-layout simulation, TT", which the merged cell supports; the layout page says "Power Dissipation: 23.9mW" without a corner.
- Frequency: the layout page says "Max. Frequency: 100MHz"; the spec table says "Frequency 100MHz".
- Next pass: after one pass of both stages, the draft continues with "the next two rows (列) of the feature matrix and the next two columns (行) of the weight matrix". One pass reads every feature row to produce two output columns, so "the next two rows" does not fit; the report says "the next pair of weight columns".
- Figure numbers repeat in the draft (two Fig. 8s, two Fig. 9s); the report renumbers.

## Left out
- Section [7] (simulation results: waveforms, CRC key, decoding result, frame error rate vs SNR) and references [1]-[3] belong to a polar-code decoder, not this chip.
- Section [5] (design flow, p. 10) is a flowchart, not used: algorithm → simulation → accuracy check → circuit spec → architecture → RTL → synthesis → auto place & route → spec and area check → tape-out → measurement. (An earlier version of this file wrongly called [5] empty; text extraction misses the image. Caught in the final review.)
- Draft notes: "加速 or 處理?" in the title, "pipeline?" after the PE description, "要重畫?" after [5], "圖?" in the stage-1 text.
- Fig. 1 (a 90%-sparse adjacency matrix): a screenshot too dense to read; one sentence in the text instead.
- p. 6 small PE icon and FP16 format diagram: look taken from elsewhere; FP16 is described in the text.
- Fig. 10 (FP16_add schematic): unreadable, and the draft gives no description of its structure.
- DRC screenshot (p. 14): the draft says every remaining flag is an allowed rule; the report says so in one sentence and does not list rules.

## Sources outside the draft (Eric's site)
- "TSMC 0.18 µm" and "taped out": the gcn card in `site/data.js`. The draft names no process.
- The photo of packaged chips: `site/assets/fig/gcn-chips.webp`, Eric's own.
- Advisor and affiliation (Prof. Tzi-Dar Chiueh, Department of Electrical Engineering, National Taiwan University): Eric, in chat, 2026-12-09. The draft names no advisor or school.
- References: the draft lists HyGCN (with "..." for some authors) and GCoD as an arXiv preprint, with no sentence about them. The full HyGCN author list, its pages and DOI, and "published in Proc. HPCA, 2022" for GCoD were checked against Crossref on 2026-12-09 (10.1109/HPCA47549.2020.00012; 10.1109/HPCA53966.2022.00041, pp. 460-474).

## Readings of the draft
- "空泛度為90%" (p. 2): read as 90% of the entries being zero (sparsity), which the surrounding text supports.
- "SB40" appears only as the heading of the bonding diagram; the report calls it the package (Table II and the chip section). The draft's spec table has no package row.

## Found while writing
- Precision wording: the accuracy paragraph (p. 7) calls the 16-bit format "16 位元單精度浮點數" (16-bit single precision); everywhere else it is half precision. The report says half precision (FP16).
- Stage-1 example (p. 4): the second product is printed "5 ∗0.8 ∗3 ∗1.4 ∗8 ∗1.8 = 22.6", with multiplication signs where the additions belong; 5·0.8 + 3·1.4 + 8·1.8 = 22.6 is what the figure and the arithmetic support.
- Stage-1 example, second row: 4.9 and 14.6 (draft Fig. 5) include the row's last non-zero, 2, times the last weight row (0, 2.4): 2·0.2 + 1·0.5 + 4·1.0 + 2·0 = 4.9 and 2·0.4 + 1·1.0 + 4·2.0 + 2·2.4 = 14.6. All example values check.
- Stage-1 text (p. 3) refers to "圖?" (figure number missing); the example it describes is draft Fig. 5.
- FP16_multi select (draft Fig. 9): the select of the two result multiplexers comes from the product bus; the bit is not legible, and the report says so in the caption.
