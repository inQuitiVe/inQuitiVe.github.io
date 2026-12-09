# Discrepancies between the original reports and the transcribed tables

Purpose: every place where a table in `generated/` (transcribed from the original figures) disagrees with the prose of the original reports or contains an oddity, kept as printed; nothing was corrected.

## Prose versus table
- yolov5x drop with autosd 2.0 (110-2 Discussion): prose says mAP falls by 0.01 / 0.029; Fig. 15 gives 0.683 -> 0.67 (drop 0.013) and 0.496 -> 0.467 (drop 0.029). The second figure agrees, the first does not (0.013, not 0.01).
- Checked and consistent: yolov5s drop 0.029 / 0.031 (0.561 -> 0.532, 0.361 -> 0.33); INT8 retrain 0.547 / 0.35 versus SD4 retrain 0.542 / 0.335 differ by 0.005 / 0.015.
- yolov5s retrain 0.542 / 0.335 is not in Fig. 15 (Fig. 15 is post-training, 0.532 / 0.33); the two are different experiments, so no disagreement.
- Not present in any table image, so not checkable: YOLOR 0.701 / 0.511 -> 0.699 / 0.509; INT8 retrain 0.547 / 0.35; yolov5s from scratch 55.1% / 35% (prose only).

## Oddities in the tables (kept as printed)
- 110-2 Fig. 11, yolov5s, calibration: "0.127 / 0.564". The second number (mAP@0.5:0.95) is larger than the first (mAP@0.5), which cannot hold for these two metrics; unexplained; kept as printed.
- 110-2 Fig. 11: the green check marks next to the BN retune column are not transcribed.
- 110-2 Fig. 16: the printed arrows run from the "after quantized" values of yolov5s, yolov5m, yolov5x to the "parameter bits" values of yolov5n, yolov5s, yolov5m, which does not match the row layout (the table itself is row-aligned: quantized is about 0.26-0.30 of parameter bits in every row). Arrows not transcribed; meaning unclear.
- 110-2 Fig. 16: "after quantized" for yolov5n is printed "8915200" (no thousands separators), unlike the other cells. Kept.
- Mixed number formats inside the synthesis screenshots: "mw" (lowercase) in ME lab reference power, "0.1803mW"/"0.2020mW"/"0.3416mW" without a space, and power cells in Fig. 5 stages 1-3 with no unit. Typography only normalized in data/synthesis.json ("mw" -> "mW", a space before "mW"); numbers unchanged and no unit added.

## Units and captions
- The synthesis screenshots print "cycle=20" with no unit; captions say "cycle constraint = 20". The unit is not stated in the reports and was not added.
- Fig. 5 stage columns: power for Stage_1 to Stage_3 is printed without a unit, Stage_4 and Stage_5 with "mW". Kept as printed.
- Cells of the YOLO tables are "mAP@0.5 / mAP@0.5:0.95" per the 110-2 prose (it defines mAP 0.5 and mAP 0.5:0.95 and quotes pairs such as 0.542 / 0.335); the figures themselves do not label the pair.

## Column names
- Renamed as instructed: ME_1(ori) -> baseline; ME_3(eric) -> ours (3:1); ME_3(CASE) -> ours (case); ME_senpai and NORM_senpai -> lab reference; NORM_2(case) -> LOP (case); NORM_3(rev) -> LOD (rev).
- First normalization column "NORM" kept as printed (the 110-1 prose says it is the initial version; no rename was instructed).
- Adder-tree columns ADD, save_adder_1, save_adder_2, carry_select, fulladder: kept in \texttt{}; meaning to be confirmed. They were not mapped to the first edition (CSA + carry ripple adder) or second edition (CSA + carry select adder) because the image does not make the mapping unambiguous.
- Fig. 9 ADD cell area (4790.063026) and total area (26396.83802) have decimals while other columns are integers; kept.
- ME stage: the reports do not spell out "ME"; the captions say "ME stage".

## Found while writing the sections (Task 4)
- PE cube (110-1 IV list vs IV.D): the list says "並聯 3 個 PE array" (three PE arrays in parallel), subsection D says "3 個 PE" with 3 outputs. Read as three PE arrays (list wording, and a cube of PEs would not need the "row/array" hierarchy). Written as "three PE arrays".
- Exponent 00000 (110-1 IV.A): confirmed from a 2x render of page 2 that the text reads exponent = 00000 set to 2^0 (text extraction printed "20").
- The a-e steps (recover mantissa 1, align, check signs, add, overflow saturation) sit in 110-1 under IV.A (FP16 adder: "以下先簡單介紹 FP16 adder 的演算法"); the spec (section 5, III) attributes them to subnormal handling. The report text places them with the FP16 adder, so they are in the PE section. Overflow value is (0/1) followed by 15 ones (sign bit plus 15 bits = 16 bits), the smallest/largest number of "our FP16 definition".
- Stage 5 / SparsePE (110-1): stage 5 quantizes to IEEE FP16, yet the PE's FP16 adder uses a non-IEEE rule (exponent 00000 = 2^0) and the SD4 + SparsePE section says the results "do not meet IEEE FP16" until stages 4-5. Kept as written; the relation is not explained in the source.
- CIFAR-10 claim: 110-1 II says SD4 can exceed FP32 accuracy in the more complex case; 110-2 I.A is ambiguous ("後者" may mean FP32). In the Fig. 2 curves the two nearly coincide after epoch 60 and FP32 is slightly above at many epochs. The report states only that they nearly coincide. MNIST: source gives no number, written as "close".
- "BM" on the Fig. 14 inputs (Image BM, Weight BM) is not expanded in the reports; written as "image and weight inputs" for ANDing.
- 110-2 "8x faster than FP32" dropped (no basis); 4 bits vs 32 bits used. 110-2 "yolov5s from scratch 55.1% / 35%" and the YOLO v1-v4 histories not used.
- "FloatSD4 4-bit": 110-2 says FloatSD4 drops the mantissa and cuts the exponent to 4 bits; 110-1/110-2 Fig. 16 caption say weights are 4 bits (about 1/4 of half precision). Written as "weight takes 4 bits" and "exponent reduced to 4 bits" as printed; how the 4 bits are split is not stated.
- Adder-tree column mapping still not made: prose gives only "second edition faster, larger area and power" and does not quote column numbers.
- Hand-drawn figure readings (110-1): the Image BM width in the SparsePE figure is read as 24 (could be read otherwise); the selection-matrix width is read as 27.
- Stage 4 arrival time is 18.87 in the per-stage table (110-1 Fig. 5) but 19.84 in the baseline column of the normalization table (Fig. 8). The prose quotes the table it discusses (19.84 for the normalization comparison; 18.87 appears only in the stage table).
- ME_3(CASE) appears only as a table column in 110-1; the report text never describes it, so the report says so instead of describing it.
