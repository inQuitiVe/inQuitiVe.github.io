// The design the walker carries through the flow: a multiply-accumulate unit.
// Checked with Verilator 5.054, --lint-only -Wall: clean (2026-12-09).
// Simulated with (en, a, b) = (1,3,4) (1,2,5) (0,7,7) (1,1,6): acc = 12, 22, 22, 28.
module mac #(parameter int W = 8) (
  input  logic                  clk, rst_n, en,
  input  logic signed [W-1:0]   a, b,
  output logic signed [2*W+7:0] acc
);
  always_ff @(posedge clk)
    if (!rst_n) acc <= '0;
    else if (en)
      acc <= acc + a * b;
endmodule
