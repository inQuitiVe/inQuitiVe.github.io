# Figure reading notes (draft images at native resolution)

## PE (draft p. 7, Fig. 8 "PE 內部結構", 1271 x 461, RTL viewer of PE:u3_PE)
Ports: AddPsum_ctr, InnerAccum_ctr, i_psum[15..0], i_wgt[15..0], i_ipt[15..0], clk, rst in; o_result[15..0] out.
- FP16_multi:u1_multi: fp1 <- i_wgt, fp2 <- i_ipt; result[15..0] -> D of register mul_r[15..0] (CLK clk, CLR rst).
- mux psum~[15..0], select InnerAccum_ctr: input 0 <- o_result (fed back from out_r Q), input 1 <- i_psum. Output -> FP16_add num2.
- FP16_add:u1_add: num1 <- mul_r Q, num2 <- psum mux. result[15..0] -> out_w mux input 0.
- mux out_w[15..0], select AddPsum_ctr: input 0 <- FP16_add result, input 1 <- mul_r Q (the bare product). Output -> D of register out_r[15..0] (CLK clk, CLR rst).
- out_r Q -> o_result, and back to psum mux input 0.
Not drawn: clk and rst wiring (stated in the caption as registers).
Which select value means "accumulate" is not stated in the draft; the report names the two choices of each mux, not the encoding.

## FP16_multi (draft p. 8, Fig. 9 "PE 內部之16位元乘法器結構", 1532 x 540)
Ports fp1[15..0], fp2[15..0] in; result[15..0] out.
- Add1: A <- fp1[14:10], B <- fp2[14:10]; OUT[4..0].
- Add0: A[4..0] <- Add1 OUT, B[4..0] <- 5'h1; OUT[4..0].
- mux result_exp~[4..0]: input 0 <- Add1 OUT, input 1 <- Add0 OUT.
- Mult0: A[10..0] <- fp1 bits [9:0] (label "9:0"), B[10..0] <- fp2 bits [9:0]; OUT[21..0]. Two short constant stubs beside the A/B wires are probably the hidden bits; not legible, not drawn.
- mux result_manti~[9..0]: inputs labelled "10:19" and "11:20" over each other, read as product bits [19:10] (input 0) and [20:11] (input 1).
- The two muxes share one select line, which comes from the product bus; which bit is not legible. Drawn as "select, from the product".
- result_sig: XOR of fp1[15] and fp2[15].
- result[15..0] assembled from result_sig, result_exp (label "0:4") and result_manti (label "0:9").
No bias subtraction is visible; none is drawn, and the text says the schematic shows none (Eric, 2026-12-10).

## FP16_add (draft p. 8, Fig. 10): unreadable at native resolution; not drawn.
## Architecture (draft p. 9, Fig. 11): I-Buffer; Scheduler1 containing W-MEM; two PEs fed by Scheduler1; their outputs join the Scheduler1 -> Scheduler2 arrow; Scheduler2 containing I-Buf and O-Buf; two PEs in a loop with Scheduler2; inputs "Input data, Data addr, weight"; output "Output matrix (column-wise)".
## Layout (p. 15, 698 x 693), bonding (p. 16, 839 x 815): extracted as is. Chips photo: site/assets/fig/gcn-chips.webp (720 x 783), converted to PNG.
