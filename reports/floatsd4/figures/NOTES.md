# Figure reading notes (3x-8x zooms of the source drawings)

## pe-p2-1 (110-1 Fig. 3, MAC after [1])
Title "SD4 3x3 MAC". Inputs: image 72, weight 36, exp_bias 5; output out 16.
Green pipeline registers: before stage 1, and after each of stages 1-4 (5 registers).
Blocks: Partial Product Generator (x9 stack) with arrow down to Max Exponent; Alignment (x9 stack); Adder Tree; Normalization; Subnormal Handling.
exp_bias bypasses stage 1 to the register after it. PPG and Max Exponent both feed the register after stage 1; two arrows enter Alignment.

## pe-p4-1 (CSA tree)
a b c -> 16-CSA -> S1 C1; d e f -> 16-CSA -> S2 C2; g h i -> 16-CSA -> S3 C3.
S1 S2 S3 -> 17-CSA (two outputs); C1 C2 C3 -> 17-CSA (two outputs).
18-CSA takes both outputs of the left 17-CSA and the first output of the right 17-CSA (two outputs).
19-CSA takes the two 18-CSA outputs and the second output of the right 17-CSA (two outputs).
Last block "CSA / CRA", one output. No bit widths given on the wires (slash ticks only).

## pe-p3-2 (110-1 Fig. 6, ME)
Left: one comparator, inputs A B C, one output, three select lines labelled A>B, A>C, B>C.
Right: three 3-input comparators in a first stage feeding one 3-input comparator (two stages); each comparator has three lower select lines.
The four-stage pairwise tree is not drawn in the sources (text: pairwise needs 4 stages, the 3:1 comparator 2 stages).

## pe-p4-2 (110-1 Fig. 11, selector example, from [3])
Three FIFOs, entries at positions 1 and 0 (position 2 empty). Cycle 1: FIFO0 [101,001] FIFO1 [100,100] FIFO2 [100,101].
Priorities P1,P2,P2 -> rd_addr/tag/out: (1,1,001) (1,1,100) (0,0,000); select_matrix = 001 100 000 (out0).
Cycle 2: position-0 entries of FIFO0, FIFO1 struck out. Priorities P2,P2,P1 -> (1,0,000) (2,1,100) (1,1,101); select_matrix = 000 100 101 (out1).
Cycle 3: FIFO0 pos0, FIFO1 pos0 and pos1, FIFO2 pos0 struck. Priorities P1,P2,P2 -> (2,1,101) (2,1,000) (2,1,100); select_matrix = 101 000 100 (out2).
A fourth panel (no cycle label, no select_matrix; all outputs 000, rd_addr 2, tag 1, more entries struck out, FIFO1 holds 011/100, FIFO2 001/101) is not reproduced: the brief asks for three cycles.
Cycle 3 FIFO0 pos1 (101) not struck; FIFO2 pos1 (100) not struck.

## pe-p5-1 (110-1 Fig. 14, hand-drawn, SD4 + SparsePE)
Image BM -> SL (width read as "24"; the glyph could also be "27"), Weight BM -> SL (9).
SL outputs: Selection matrix (27), Selection tag (9).
CM (yellow frame, contains CM, MAC stage 1,2, align pp, L1 Adder): left "{Image 8bit, Weight 4bit} x18" -> CM cell (selection tag and selection matrix enter the cell from above) -> "{Image 8bit, Weight 4bit} x9" -> MAC stage 1,2 (x9) -> align pp -> L1 Adder (selection matrix also enters L1 Adder) -> AM (outside frame) -> MAC stage 4,5 -> MAC out, 16.
Ambiguities: (1) "24" vs "27" on the Image BM wire (drawn as read, 24); the report text gives no width. (2) The selection tag arrow into the CM cell: drawn as two arrows (tag, matrix) both entering the cell top, as in the sketch. (3) Sketch writes "MAC stage 4.5"; drawn as "MAC stages 4--5".
