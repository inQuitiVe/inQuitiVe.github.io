// All site content lives in this file. Numbers come from Eric's résumé, and from his own paper and reports where a card links to one.

// Where the walk begins: not a stage of the flow, but the stop that stands for About. Its card is the About card.
export const START = {
  id: 'start', n: null, short: 'START', abbr: 'START', name: 'About me', color: '#A06E7D', pos: [-36, -3],
  question: 'Who is behind these chips?',
};

export const STATIONS = [
  {
    id: 'arch', n: 1, short: 'ARCH', abbr: 'ARCH', name: 'Architecture', color: '#7398C6', pos: [-17, -20],
    question: 'What should this chip be?',
    lay: 'Before any hardware exists, decide what the chip computes, how data moves through it, and how fast and power-hungry it will be. These decisions are the cheapest to change now and the most expensive to change later.',
  },
  {
    id: 'rtl', n: 2, short: 'RTL', abbr: 'RTL', name: 'RTL / HLS', color: '#60A7A9', pos: [8, -20],
    question: 'How do you write a circuit down?',
    lay: 'The circuit is written as code (Verilog / SystemVerilog, or C++ through high-level synthesis). This description is the blueprint every later step follows.',
  },
  {
    id: 'verif', n: 3, short: 'VERIF', abbr: 'VERIF', name: 'Verification', color: '#8DB285', pos: [12, 8.5],
    question: 'Does it actually work?',
    lay: 'Simulate the design against huge numbers of inputs to prove it does exactly what the spec says. A bug caught here costs minutes; after tape-out it costs a new chip.',
  },
  {
    id: 'syn', n: 4, short: 'SYN', abbr: 'SYN', name: 'Synthesis', color: '#A9A75D', pos: [-12, 8.5],
    question: 'Which real gates build it?',
    lay: 'A tool translates the code into a netlist of real logic gates from the foundry’s cell library, trading off speed, area and power.',
  },
  {
    id: 'pnr', n: 5, short: 'PnR', abbr: 'PnR', name: 'Place & Route', color: '#E19C6F', pos: [-18, 27.5],
    question: 'Where does every gate go?',
    lay: 'Place every gate on the silicon floorplan, build the clock tree, and route the metal wires that connect them.',
  },
  {
    id: 'signoff', n: 6, short: 'SIGN-OFF', abbr: 'S/O', name: 'Sign-off', color: '#CB7A72', pos: [0, 27.5],
    question: 'Is it safe to manufacture?',
    lay: 'The final exams before manufacturing: timing, power, IR drop and design rules. Nothing goes to the fab without passing.',
  },
  {
    id: 'tapeout', n: 7, short: 'TAPE-OUT', abbr: 'T/O', name: 'Tape-out', color: '#C9A64D', pos: [22, 27.5],
    question: 'Ship it to the fab.',
    lay: 'The finished layout is sent to the foundry. Weeks later, the design comes back as a real chip.',
  },
];

// Short branches off the main road, not extra stages: each leaves the road just after the stage it belongs to.
export const SPURS = [
  {
    id: 'auto', n: null, short: 'AUTO', abbr: 'AUTO', name: 'Automation tools', color: '#A48B72', from: 'arch', pos: [-4, -26],
    question: 'Why do the same step by hand twice?',
    lay: 'Many steps in chip design repeat for every block and every project. A tool that does the step straight from a spec saves weeks, and removes the mistakes people make doing it by hand.',
  },
  {
    id: 'bist', n: null, short: 'BIST', abbr: 'BIST', name: 'Built-in self-test', color: '#7F7B9C', from: 'rtl', pos: [20, -26],
    question: 'Can the chip test itself?',
    lay: 'Small test circuits are built in next to the chip’s memories, so every chip that leaves the factory can check its own memories and report a faulty one.',
  },
  {
    id: 'fpga', n: null, short: 'FPGA', abbr: 'FPGA', name: 'FPGA prototype', color: '#52886F', from: 'verif', pos: [0, 0],
    question: 'Can we try it before we build it?',
    lay: 'Run the design on a reprogrammable chip first, so it can be tested for real before tape-out.',
  },
];
// Every stop a visitor can stand at: the start, the seven stages, then the branches.
export const STOPS = [START, ...STATIONS, ...SPURS];

const ALL = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout'];
const gh = repo => `https://github.com/inQuitiVe/${repo}`;

// Chips and designs: drawn as lanes along the road through every stage they touched. A project stops at a branch
// when its entry says so by the branch's id (`fpga`, `auto`, `bist`). `side: 'left'` puts its lane on the left of the road.
export const PROJECTS = {
  bci: {
    name: 'EEG / BCI biochip', where: 'Taiwan Semiconductor Research Institute · 2023–24', color: '#BF4F7D',
    lane: ALL, fpga: true,
    // the top of its card: labels, a paragraph or two with the figures to notice in {braces}, and a strip of figures.
    // Nothing here is new: every figure is one its summary or its notes below already state (a unit test holds them together)
    tags: ['TSMC 90 nm', 'EEG / BCI', 'Low-power', 'KC705 FPGA', 'BioCAS 2026'],
    about: [
      'EEGDeep is a low-power chip that classifies brain signals (EEG) in real time for brain–computer interfaces. Reordering the AI model’s layers cut the work from {2.48M} to {0.22M} operations, and one shared processing element serves every layer at {86.1%} MAC utilization.',
      'Taped out in TSMC 90 nm on a {1.49 mm²} die. The silicon measures {4.15 mW}, {12.08 µJ} and {2.91 ms} per classification at {95.83%} accuracy: {6.9×} the normalized energy efficiency of prior work (TBioCAS 2022), at {62%} lower power.',
    ],
    facts: [['PROCESS', 'TSMC 90 nm'], ['DIE', '1.49 mm²'], ['POWER', '4.15 mW'], ['ENERGY / CLASS', '12.08 µJ'], ['ACCURACY', '95.83%']],
    summary: 'EEGDeep: a low-power chip that classifies brain signals (EEG) in real time for brain–computer interfaces.',
    notes: {
      arch: 'Reordering the AI model’s layers took the work from 2.48M to 0.22M operations, and one shared processing element (MAC, ELU, AvgPool) serves every layer at 86.1% MAC utilization.',
      rtl: 'Wrote all of the chip’s RTL: BN fusion, 24-bit fixed-point arithmetic, a multiplier-less ELU (<1% error) and a 65-entry unified input buffer that makes 32× fewer Conv memory accesses.',
      fpga: 'Mapped the algorithms to a Xilinx KC705 FPGA before tape-out.',
      pnr: 'Did the place & route: 1.49 mm² die, 0.54 mm² core, 34.5 KB of single-port shared SRAM (about half the area of dual-port), 56 I/O and 37 power pads.',
      signoff: 'DRC/LVS sign-off, at 100 MHz and 0.9 V.',
      tapeout: 'Taped out in TSMC 90 nm. Silicon measured on a 93000 ATE and a custom Bluetooth/FPGA board: 2.91 ms/class, 4.15 mW, 12.08 µJ/class and 95.83% accuracy: 6.9× the normalized energy efficiency of prior work (TBioCAS 2022), at 62% lower power. First-author paper at IEEE BioCAS 2026.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      arch: { src: 'assets/fig/eegdeep-model.webp', w: 1785, h: 588, alt: 'Block diagram of the EEGDeep model: a 60-channel, 151-sample EEG window passes through a depthwise 2D convolution, a 2D convolution, a separable convolution (depthwise, then pointwise) and a fully connected layer to four outputs, with ELU and pooling after the 2D convolution and after the separable convolution', cap: 'The EEGDeep model after layer swapping (ˢ marks a swapped layer): one second of 60-channel EEG in, four classes out.' },
      pnr: { src: 'assets/fig/eegdeep-layout.webp', w: 960, h: 467, alt: 'EEGDeep chip layout beside a table of its characteristics', cap: 'Chip layout and characteristics. From the BioCAS 2026 paper.' },
      tapeout: { src: 'assets/fig/eegdeep-board.webp', w: 960, h: 555, alt: 'The EEGDeep chip on its evaluation board, with the Bluetooth and FPGA chips marked', cap: 'The chip on its evaluation board. From the BioCAS 2026 paper.' },
    },
    // IEEE lets an author keep the accepted version on a personal site, marked as such; the DOI joins it once the paper is in Xplore
    links: [{ label: 'Paper (PDF, accepted version · © 2026 IEEE)', href: 'assets/docs/eegdeep-biocas2026.pdf' }],
  },
  gcn: {
    name: 'Sparse GCN accelerator', where: 'ASIC tape-out project · TSMC 0.18 µm', color: '#2D6D7C',
    lane: ALL, fpga: false,
    tags: ['TSMC 0.18 µm', 'Graph neural network', 'CSR sparse', 'FP16'],
    about: [
      'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data. It streams CSR-compressed feature matrices, skips all-zero rows, and aggregates without a multiplier, because adjacency is 0 or 1.',
      'FP16 matched FP32 accuracy on Cora ({67.7%} vs. 67.1%). Taped out in TSMC 0.18 µm at {1.5 mm × 1.5 mm}: {100 MHz} and {23.9 mW} at 1.8 V, post-layout.',
    ],
    facts: [['PROCESS', 'TSMC 0.18 µm'], ['DIE', '1.5 × 1.5 mm'], ['CLOCK', '100 MHz'], ['POWER, POST-LAYOUT', '23.9 mW']],
    summary: 'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data.',
    notes: {
      arch: 'Streams CSR-compressed feature matrices and skips all-zero rows. Aggregation needs no multiplier because adjacency is 0 or 1, which cuts area and power; FP16 matched FP32 accuracy on Cora (67.7% vs. 67.1%).',
      signoff: 'LVS clean and remaining DRC flags all of allowed kinds, at 1.5 mm × 1.5 mm with 40 pads; 100 MHz and 23.9 mW at 1.8 V, post-layout.',
      tapeout: 'Taped out in TSMC 0.18 µm.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      arch: { src: 'assets/fig/gcn-arch.webp', w: 1012, h: 312, alt: 'Block diagram of the sparse GCN accelerator: input data, addresses and weights enter an input buffer; Scheduler 1, which holds the weight memory, feeds two PEs whose results (XW, with their row index) go to Scheduler 2, which holds an input and an output buffer and works with two more PEs; the output leaves column by column', cap: 'The architecture, redrawn from the design report: Scheduler 1 and its two PEs compute XW; Scheduler 2 and two PEs that only add compute A·XW.' },
      pnr: { src: 'assets/fig/gcn-layout.webp', w: 600, h: 596, alt: 'Layout of the sparse GCN accelerator chip inside its pad ring', cap: 'Chip layout, from the tape-out design report.' },
      tapeout: { src: 'assets/fig/gcn-chips.webp', w: 720, h: 783, alt: 'Six packaged sparse GCN accelerator chips laid out in a foam-lined box', cap: 'Six of the taped-out chips, back from fabrication.' },
    },
    // the English report written from the team's design-report draft
    links: [{ label: 'Design report, English (PDF)', href: 'assets/docs/gcn-accelerator-report.pdf' }],
  },
  attn: {
    name: 'Dual-core attention accelerator', where: 'TSMC 65 nm', color: '#9B83DA',
    lane: ['rtl', 'verif', 'syn', 'pnr'], fpga: false,
    tags: ['TSMC 65 nm', 'Transformer attention', 'Async FIFO', 'Two clock domains'],
    about: [
      'Hardware for the attention step inside Transformer models, with two cores working asynchronously. The cores sit in separate clock domains ({1.0 GHz} and {833 MHz}, TT corner), bridged by a Gray-code asynchronous FIFO, and a sparsity-aware Softmax engine skips the division on {35%} of rows.',
      'A 6-stage pipelined long divider and a pipelined adder tree took {47.8%} off the cell area at the same 1 ns target. The post-route design closed timing with zero violations at {0.31 mm²} and {54 mW}.',
    ],
    facts: [['PROCESS', 'TSMC 65 nm'], ['CLOCKS', '1.0 GHz · 833 MHz'], ['AREA, POST-ROUTE', '0.31 mm²'], ['POWER, POST-ROUTE', '54 mW']],
    summary: 'Hardware for the attention step inside Transformer models, with two cores working asynchronously.',
    notes: {
      rtl: 'Two cores in asynchronous clock domains (1.0 GHz and 833 MHz, TT corner), bridged by a Gray-code asynchronous FIFO, with deterministic memory locking. Sparsity-aware Softmax engine that skips the division on 35% of rows. Unified 4-command control interface with mode-driven dataflow.',
      verif: 'Built a scriptable verification shell with its own high-level commands; 500+ randomized patterns run across RTL, gate-level and post-PnR simulation.',
      syn: 'Replaced a combinational divider with a 6-stage pipelined long divider and pipelined the adder tree: 47.8% less cell area at the same 1 ns target.',
      pnr: 'The post-route design closed timing with zero violations at 0.31 mm² and 54 mW.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      pnr: { src: 'assets/fig/attn-layout.webp', w: 720, h: 694, alt: 'Full-chip layout of the dual-core attention accelerator after place and route', cap: 'Full-chip layout after place & route, from the project report.' },
    },
    links: [{ label: 'GitHub', href: 'https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator' }],
  },
  demod: {
    name: 'Maximum-likelihood demodulator', where: 'Two-person course project · TSMC 0.13 µm', color: '#6F4679',
    lane: ['rtl', 'verif', 'syn', 'pnr'], fpga: false,
    tags: ['TSMC 0.13 µm', '4 × 4 MIMO', '5G', 'ML detection', 'Fixed-point'],
    about: [
      'The demodulator of a 4 × 4 MIMO receiver for 5G: maximum-likelihood detection of QPSK symbols, taken from a Python fixed-point model all the way through place & route. It searches all {256} QPSK candidates: four subprocessors score four a cycle, so each resource element takes {64 cycles}.',
      'The operands of each square were cut from 9 bits to 3, few enough for a multiplexer to replace the multiplier. The synthesis clock was swept from 12 ns to 35 ns against area × time × power, and {30 ns} chosen: {6th-highest} performance in the class.',
    ],
    facts: [['PROCESS', 'TSMC 0.13 µm'], ['SEARCH', '256 candidates'], ['PER ELEMENT', '64 cycles'], ['CLOCK', '30 ns']],
    summary: 'The demodulator of a 4 × 4 MIMO receiver for 5G: maximum-likelihood detection of QPSK symbols, taken from a Python fixed-point model all the way through place & route.',
    notes: {
      rtl: 'A full search over all 256 QPSK candidates: four subprocessors score four a cycle, so each resource element takes the 64 cycles between inputs. In any one cycle the four differ only in s₄, so the terms in s₁–s₃ are computed once and shared. The operands of each square were cut from 9 bits to 3, few enough for a multiplexer to replace the multiplier, and 1/√2 is approximated by 0.75. Only hard bits are output, so the minimum search shares registers between bits.',
      verif: 'A Python fixed-point model set the word lengths: 9-bit ŷ (S3.5) and 6-bit R (S1.4) from the 20-bit S3.16 inputs, confirmed against the course’s error-rate limits (< 0.12 at 10 dB SNR, < 0.01 at 15 dB).',
      syn: 'Swept the synthesis clock period from 12 ns to 35 ns against area × time × power, the course’s performance score, and chose 30 ns.',
      pnr: 'Carried through place & route; 6th-highest performance in the class, scored on area × time × power.',
    },
    links: [{ label: 'GitHub', href: 'https://github.com/jimmy312495/2023_CVSD_FINAL' }, { label: 'Report (PDF)', href: 'assets/docs/ml-demodulator-report.pdf' }],
  },
  genesys: {
    name: 'GeneSys NPU (systolic–vector)', where: 'Course project · UCSD CSE 240D', color: '#5B6F28',
    lane: ['arch', 'rtl', 'verif'], fpga: false,
    tags: ['Systolic array', 'SIMD', 'LLM inference', 'RTL + compiler'],
    about: [
      'A neural-network processor that mixes a systolic array and vector (SIMD) units in one compute fabric. In LLM inference, element-wise kernels such as vector add, RMSNorm and softmax leave a systolic array idle, and GEMM leaves the vector units idle; sharing the MACs lets each kind of work use both.',
      'SIMD rows are stacked to form the systolic array: one {32 × 32} multiplier in each lane serves both the 32-bit SIMD multiply and the 8-bit GEMM MAC, bit-exact to the two original paths. The mode follows the controller’s state, so the instruction set and the compiler stay as they were.',
    ],
    facts: [['FABRIC', 'Systolic + SIMD'], ['SHARED MULTIPLIER', '32 × 32'], ['SIMD', '32-bit'], ['GEMM MAC', '8-bit']],
    summary: 'A neural-network processor that mixes a systolic array and vector (SIMD) units in one compute fabric. In LLM inference, element-wise kernels such as vector add, RMSNorm and softmax leave a systolic array idle, and GEMM leaves the vector units idle; sharing the MACs lets each kind of work use both.',
    notes: {
      arch: 'Co-designed a reconfigurable systolic–vector architecture: weight-stationary GEMM and SIMD sharing one fabric, with multiple precision modes. SIMD rows are stacked to form the systolic array, with partial sums forwarded from row to row. The mode follows the controller’s state instead of a new mode-switch instruction, so the instruction set and the compiler stay as they were.',
      rtl: 'Extended the end-to-end GeneSys hardware–software stack: RTL and compiler integration. Split the systolic array into replaceable row backends, then rebuilt the rows from SIMD compute lanes: one 32 × 32 multiplier in each lane now serves both the 32-bit SIMD multiply and the 8-bit GEMM MAC, bit-exact to the two original paths. Weights can be read from each row’s own vector memory instead of the separate weight buffer.',
      verif: 'Automated verification of untiled, batched and multi-tile workloads. Every RTL step had to match the golden logs of both a GEMM test and a SIMD test, and the shared multiplier passed both. A testbench probe compares the weights fed from vector memory with the original weight buffer’s, cycle by cycle.',
    },
    figs: {
      arch: { src: 'assets/fig/genesys-arch.webp', w: 1200, h: 676, alt: 'Block diagram of the unified stacked-SIMD MAC array for GeneSys: the controller, IBUF, WBUF and two vector memories feed an operand-routing stage into an N × M array of PEs, whose outputs pass a row serializer into OBUF; new and changed blocks are drawn in red', cap: 'The architecture as planned at milestone 1 (red: new or changed). The design review that followed moved the vector memories inside each SIMD row.' },
      rtl: { src: 'assets/fig/genesys-lane.webp', w: 1100, h: 734, alt: 'Datapath of one MAC lane: three input muxes choose the activation, weight and sum inputs of a MAC unit with a local accumulator, so the lane computes GEMM when simd_mode is 0 and A × 1 + B when simd_mode is 1', cap: 'One lane as planned at milestone 1: three input muxes let the same MAC compute GEMM or a vector add, A × 1 + B. The RTL went the other way, putting the GEMM MAC inside the SIMD lane.' },
    },
    links: [],
  },
  // two-person course project: the notes are the half the report credits to Eric (its optimizer 3)
  croc: {
    name: 'RISC-V core arithmetic (Croc SoC)', where: 'Course project · IHP 130 nm', color: '#884040',
    lane: ['rtl', 'verif', 'syn', 'pnr'], fpga: false,
    tags: ['IHP 130 nm', 'RISC-V', 'RV32M', 'OpenROAD', 'Yosys'],
    about: [
      'Hardware multiply and divide for the RISC-V core of the Croc SoC, built from generated arithmetic units and taken through place & route. The CVE2 core’s synthesized multiplier and ALU adder were replaced with a Booth–Dadda multiplier and a Han-Carlson prefix adder, behind a hand-written Baugh-Wooley wrapper for the signed 17 × 17-bit multiply.',
      'The generated adder alone raised worst slack from 3.60 ns to {3.81 ns} at a 10 ns clock. After OpenROAD place & route: {zero} DRC violations and every path met, with {+1.20 ns} worst setup slack.',
    ],
    facts: [['PROCESS', 'IHP 130 nm'], ['CLOCK', '10 ns'], ['SETUP SLACK', '+1.20 ns'], ['DRC', '0 violations']],
    summary: 'Hardware multiply and divide for the RISC-V core of the Croc SoC, built from generated arithmetic units and taken through place & route.',
    notes: {
      rtl: 'Replaced the CVE2 core’s synthesized multiplier and ALU adder with VLSIFFRA-generated units (a Booth–Dadda multiplier and a Han-Carlson prefix adder), with a hand-written Baugh-Wooley wrapper for the core’s signed 17 × 17-bit multiply, so the core runs RV32M multiply and divide in hardware.',
      verif: 'A formal equivalence proof of the adder in Yosys, and a software test of every RV32M instruction (MUL to REMU) with corner cases such as divide by zero and INT_MIN / −1.',
      syn: 'Measured each change on its own (IHP 130 nm, 10 ns clock): the generated adder alone raised worst slack from 3.60 ns to 3.81 ns, while the signed multiplier wrapper cost more timing than it saved.',
      pnr: 'Integrated the combined design through OpenROAD place & route: zero DRC violations and every path met, with +1.20 ns worst setup slack.',
    },
    figs: {
      rtl: { src: 'assets/fig/croc-mult.webp', w: 1100, h: 524, alt: 'Bar chart of worst slack for six versions of the signed multiplier: Brent-Kung, Kogge-Stone and Han-Carlson final adders, each with a sequential or a carry-save Baugh-Wooley sign correction; Brent-Kung with the sequential correction is highest at 3.20 ns', cap: 'Six versions of the signed multiplier: three final adders inside it, each with the Baugh-Wooley sign correction done in sequence or as carry-save. None beat the first, Brent-Kung with the sequential correction (3.20 ns of worst slack).' },
      syn: { src: 'assets/fig/croc-slack.webp', w: 1100, h: 441, alt: 'Bar chart of worst slack: fully inferred 3.60 ns, generated multiplier only 2.96 ns, generated adder only 3.81 ns, and both generated with a Kogge-Stone, Brent-Kung or Han-Carlson adder 3.09, 3.28 and 3.20 ns', cap: 'Worst slack (higher is faster) with each generated unit swapped in on its own, then both together with three prefix adders. The adder alone helps and the multiplier wrapper costs; the delivered design uses Han-Carlson, the smallest of the three.' },
      pnr: { src: 'assets/fig/croc-layout.webp', w: 506, h: 506, alt: 'Layout of the final Croc chip: standard cells in green and yellow across the core, a ring of pads around the edge, and the SRAM macro labelled at the top', cap: 'The combined chip after OpenROAD place & route.' },
    },
    links: [{ label: 'Report (PDF)', href: 'assets/docs/croc-riscv-report.pdf' }],
  },
  viterbi: {
    name: 'Viterbi decoder', where: 'Course project', color: '#886030',
    lane: ['rtl', 'verif'], fpga: false,
    tags: ['SystemVerilog', 'Convolutional code', 'Xcelium'],
    about: [
      'Recovers data sent over a noisy channel by decoding a convolutional code. A Viterbi decoder in SystemVerilog for a rate-1/2 code: {eight} branch-metric and {eight} add-compare-select units, ping-pong trellis memories and two traceback units. Bit errors were injected in Xcelium, evenly spaced, at random and in bursts, to find how many errors in a row the decoder still corrects.',
    ],
    facts: [['CODE', 'Rate 1/2'], ['BRANCH METRIC', '8 units'], ['ADD-COMPARE-SELECT', '8 units'], ['TRACEBACK', '2 units']],
    summary: 'Recovers data sent over a noisy channel by decoding a convolutional code.',
    notes: {
      rtl: 'A Viterbi decoder in SystemVerilog for a rate-1/2 convolutional code: eight branch-metric and eight add-compare-select units, ping-pong trellis memories and two traceback units.',
      verif: 'Injected bit errors into the channel in Xcelium, evenly spaced, at random and in bursts, to find how many errors in a row the decoder still corrects.',
    },
    links: [{ label: 'GitHub', href: gh('Viterbi_Decoder') }],
  },
  dpsa: {
    name: 'Dual-precision systolic array', where: 'Project', color: '#E4B0D5',
    lane: ['rtl'], fpga: false,
    tags: ['Systolic array', '2/4-bit precision', 'Clock gating', 'FPGA'],
    about: [
      'A configurable matrix-multiply engine for 2- and 4-bit neural networks: output- and weight-stationary dataflows, with Conv-BN, activations and max-pool fused into the pipeline, in fully parameterized RTL with scalable tiling.',
      'Clock gating in every MAC gates the registers on zero operands ({86%} activation sparsity), cutting FPGA dynamic power by up to {88%}. Conv-BN fusion cuts computation by {4.3%}, and Huffman-coded activations need {36%} fewer bits.',
    ],
    facts: [['PRECISION', '2 / 4-bit'], ['DYNAMIC POWER', 'up to −88%'], ['COMPUTATION', '−4.3%'], ['ACTIVATION BITS', '−36%']],
    summary: 'A configurable matrix-multiply engine for 2- and 4-bit neural networks.',
    notes: {
      rtl: 'Output- and weight-stationary dataflows; fused Conv-BN, activations and max-pool into the pipeline (Conv-BN fusion cuts computation by 4.3%). Fully parameterized RTL with 2/4-bit precision and scalable tiling. Clock gating in every MAC gates the activation, weight and partial-sum registers on zero operands (86% activation sparsity), cutting FPGA dynamic power by up to 88%; Huffman-coded activations need 36% fewer bits.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      rtl: { src: 'assets/fig/dpsa-array.webp', w: 720, h: 818, alt: 'Block diagram: an input FIFO, an 8 × 8 systolic array, an output FIFO and the special function processor', cap: 'The core of the design, from the project poster.' },
    },
    links: [{ label: 'GitHub', href: gh('ECE284-Final-VLSI-Scream') }],
  },
  cnn: {
    name: 'Multiplier-less CNN accelerator', where: 'NTU MicroSystem Research Lab', color: '#8D9197',
    lane: ['arch'], fpga: false,
    tags: ['FloatSD4', 'YOLOv5 / YOLOR', 'Quantization-aware training', 'Design Compiler'],
    about: [
      'A CNN accelerator with no multipliers: weights in FloatSD4, a 4-bit format that turns multiplication into addition. Its MAC and PE array were written in Verilog, and the format was carried to YOLOv5 and YOLOR object detection.',
      'The {5-stage} MAC takes nine FP8 activations and SD4 weights and sums them to FP16, in a weight-stationary PE array. After quantization-aware training, YOLOR’s mAP@0.5 went from 0.701 to {0.699}; CSR sparsity encoding and quantization give {70%} less memory bandwidth and parameters with {<1%} accuracy loss.',
    ],
    facts: [['WEIGHTS', 'FloatSD4, 4-bit'], ['MAC', '5 stages'], ['YOLOR mAP@0.5', '0.699'], ['MEMORY BANDWIDTH', '−70%']],
    summary: 'A CNN accelerator with no multipliers: weights in FloatSD4, a 4-bit format that turns multiplication into addition. Its MAC and PE array were written in Verilog, and the format was carried to YOLOv5 and YOLOR object detection.',
    notes: {
      arch: 'Quantized YOLOv5 and YOLOR to FloatSD4 weights in PyTorch with quantization-aware training, post-training calibration and retraining: YOLOR’s mAP@0.5 went from 0.701 to 0.699. The 5-stage MAC takes nine FP8 activations and SD4 weights and sums them to FP16, in a weight-stationary PE array; checked against a Python model and tuned in Design Compiler. CSR sparsity encoding and quantization: 70% less memory bandwidth and parameters with <1% accuracy loss.',
    },
    // the diagram in the English report; the MAC's architecture is the one of the paper it follows (doi:10.1109/JETCAS.2021.3116044)
    figs: {
      arch: { src: 'assets/fig/cnn-mac.webp', w: 1418, h: 391, alt: 'Block diagram of the five-stage pipelined SD4 3×3 MAC: a 72-bit image input, a 36-bit weight input and a 5-bit exponent bias pass through a partial product generator and max-exponent stage, alignment, an adder tree, normalization and subnormal handling, with pipeline registers between the stages, to a 16-bit output', cap: 'The five-stage SD4 3×3 MAC: nine FP8 activations and nine SD4 weights in, one FP16 sum out. The architecture follows Hsieh et al., IEEE JETCAS 2021.' },
    },
    links: [{ label: 'Accelerator report, English (PDF)', href: 'assets/docs/floatsd4-accelerator-report.pdf' }, { label: 'MAC & PE report (PDF)', href: 'assets/docs/floatsd4-pe-report.pdf' }, { label: 'FloatSD4 on YOLO report (PDF)', href: 'assets/docs/floatsd4-yolo-report.pdf' }],
  },
  packet: {
    name: 'Packet traffic admission module', where: 'Airoha (MediaTek) · 2024–25', color: '#AE77B0',
    lane: ['rtl'], fpga: false,
    tags: ['50G-PON gateway SoC', 'Lossless Ethernet', 'Flow control', 'C++ HLS', 'Taped out'],
    about: [
      'The block in a network gateway chip that decides which packets get in, and when. Part of a taped-out 50G-PON gateway SoC: the ingress admission spec for its {850 MHz} traffic manager, co-designed, with the counters behind its nested watermarks redesigned and a control-packet backfill tier added.',
      'IEEE 802.3x PAUSE, 802.1Qbb priority-based flow control and 802.1Qau congestion notification for lossless Ethernet. He ported the block on his own to C++ HLS for maintainability, and took the generated RTL through lint, CDC and synthesis.',
    ],
    facts: [['SOC', '50G-PON gateway'], ['CLOCK', '850 MHz'], ['IEEE', '802.3x · 802.1Qbb · 802.1Qau']],
    summary: 'The block in a network gateway chip that decides which packets get in, and when. Part of a taped-out 50G-PON gateway SoC.',
    notes: {
      rtl: 'The ingress admission spec for the 850 MHz traffic manager, co-designed: the counters behind its nested watermarks redesigned and a control-packet backfill tier added. IEEE 802.3x PAUSE, 802.1Qbb priority-based flow control and 802.1Qau congestion notification for lossless Ethernet. He ported the block, flow control included, on his own to C++ HLS for maintainability, and took the generated RTL through lint, CDC and synthesis.',
    },
    links: [],
  },
  // Tools that are projects of their own: each has a lane on the left of the road and stops at the automation branch.
  triopt: {
    name: 'TriOpt', where: 'Qualcomm · 2026', color: '#AE5430', kind: 'tool',
    lane: ['arch'], fpga: false, auto: true, side: 'left',
    tags: ['Modem AI accelerator', 'Design-space exploration', 'DMA/compute overlap', 'Cycle model'],
    about: [
      'A cross-layer design-space exploration framework for Qualcomm’s Modem AI accelerator. Tiling, DMA/compute overlap and residency, and per-core TCM mapping are optimized together, scored by an O(1) closed-form cycle model that is orders of magnitude faster than the production simulator and matches its cycle counts on selected benchmarks.',
      'In the production firmware flow: {−40%} cycles and {−30%} modeled energy against production code on an attention-projection case. Its overlap visualizer lets designers weigh features such as memory swizzling before RTL.',
    ],
    facts: [['CYCLES', '−40%'], ['MODELED ENERGY', '−30%'], ['CYCLE MODEL', 'O(1), closed-form']],
    summary: 'A cross-layer design-space exploration framework for Qualcomm’s Modem AI accelerator. In the production firmware flow: −40% cycles and −30% modeled energy against production code on an attention-projection case.',
    notes: {
      arch: 'A cross-layer design-space exploration framework for Qualcomm’s Modem AI accelerator: tiling, DMA/compute overlap and residency, and per-core TCM mapping are optimized together. Its O(1) closed-form cycle model is orders of magnitude faster than the production simulator and matches its cycle counts on selected benchmarks. In the production firmware flow: −40% cycles and −30% modeled energy against production code on an attention-projection case. Its overlap visualizer lets designers weigh features such as memory swizzling before RTL.',
      auto: 'The design-space explorer for TriOpt’s three-layer optimization: hierarchical search and balanced-tile optimization with configurable design knobs and pluggable heuristics. Multi-fidelity optimization settles the trade-off between the fidelity of its several estimators and their evaluation time. A visualizer draws the input pattern and the knob choices made for it.',
    },
    links: [],
  },
  trails: {
    name: 'Trails', where: 'UCSD SEELAB · 2025–', color: '#24A878', kind: 'tool',
    lane: ['arch'], fpga: false, auto: true, side: 'left',
    tags: ['Compute-in-memory', 'Design-space exploration', 'Performance bounds', 'DATE 2027 submission'],
    about: [
      'Early-stage evaluation and design-space exploration for compute-in-memory chips (FastCIM): bounds on data movement find the performance and energy bottlenecks without a mapping search. Co-first author of the DATE 2027 submission.',
      'The estimator is {16×} faster than exhaustive mapping search (22.6 s → {1.4 s} per design), with a latency lower bound within {9%} of the fastest simulated execution. The exploration framework sweeps the system topology and the component parameters, and scores each candidate with these bounds.',
    ],
    facts: [['VS. MAPPING SEARCH', '16× faster'], ['PER DESIGN', '1.4 s'], ['LATENCY BOUND', 'within 9%']],
    summary: 'Early-stage evaluation and design-space exploration for compute-in-memory chips (FastCIM): bounds on data movement find the performance and energy bottlenecks without a mapping search. Co-first author of the DATE 2027 submission.',
    notes: {
      arch: 'The performance estimator: it models how data moves on the chip to find performance and energy bottlenecks, 16× faster than exhaustive mapping search (22.6 s → 1.4 s per design), with a latency lower bound within 9% of the fastest simulated execution.',
      auto: 'The exploration framework for compute-in-memory designs: it sweeps the system topology and the component parameters, and scores each candidate with these bounds instead of a mapping search.',
    },
    figs: {
      arch: { src: 'assets/fig/trails.webp', w: 960, h: 467, alt: 'A ski-slope plot of data accesses against buffer capacity: the Snowcat access bound in blue, the CIM-constrained access bound in red, and the three gaps between them marked', cap: 'Data accesses against buffer capacity: the Snowcat bound (blue) and the bound under compute-in-memory constraints (red), with the gaps between them marked.' },
    },
    links: [],
  },
  mbist: {
    name: 'Memory selection & MBIST generator', where: 'Airoha (MediaTek) · 2024–25', color: '#3D5A99', kind: 'tool',
    lane: ['rtl'], fpga: false, auto: true, bist: true, side: 'left',
    tags: ['MBIST', 'Memory selection', 'RTL generation', 'PPA cost function'],
    about: [
      'One spec-driven tool that picks every memory on a chip and generates its wrapper and self-test logic. Engineers file their memory needs through one unified interface; the tool tries the ways to build each one (single-port, dual-port, two-port, pseudo two-port, flip-flops, or a memory clocked at a multiple of the system clock) and keeps the best by a PPA cost function.',
      '{−20%} total memory area and {−90%} engineering effort across hundreds of production memories. Presented to 100+ engineers.',
    ],
    facts: [['MEMORY AREA', '−20%'], ['ENGINEERING EFFORT', '−90%'], ['SCALE', 'Hundreds of memories']],
    summary: 'One spec-driven tool that picks every memory on a chip and generates its wrapper and self-test logic: −20% total memory area and −90% engineering effort across hundreds of production memories. Presented to 100+ engineers.',
    notes: {
      auto: 'Engineers file their memory needs through one unified interface. The tool tries the ways to build each one (single-port, dual-port, two-port, pseudo two-port, flip-flops, or a memory clocked at a multiple of the system clock) and keeps the best by a PPA cost function.',
      rtl: 'Generates the RTL around every memory, with the special functions its spec asks for: clock-multiplication logic, and data forwarding for simultaneous read and write.',
      bist: 'Generates the self-test logic for every memory from the same spec, and partitions the memories into BIST groups.',
    },
    links: [],
  },
  mips: {
    name: '5-stage pipelined MIPS CPU', where: 'Course project', color: '#6A6F78',
    lane: ['rtl'], fpga: false,
    tags: ['Verilog', 'MIPS', '5-stage pipeline'],
    about: [
      'A classic processor, built from scratch: a 5-stage pipelined MIPS CPU in Verilog and assembly, with hazard detection and pipeline control for multicycle instructions. Highest grade in the class.',
    ],
    summary: 'A classic processor, built from scratch.',
    notes: { rtl: 'A 5-stage pipelined MIPS CPU in Verilog and assembly, with hazard detection and pipeline control for multicycle instructions. Highest grade in the class.' },
    links: [],
  },
  'fpga-game': {
    name: 'Voice-controlled FPGA parkour game', where: 'Project', color: '#CF9260',
    lane: [], fpga: true,
    tags: ['FPGA', 'FFT', 'Real-time graphics'],
    about: [
      'A platformer you play with your voice: pitch sets how high you jump, loudness sets how fast you run. Fast-FFT voice analysis, real-time graphics generation and hardware/software game-control logic on an FPGA.',
    ],
    summary: 'A platformer you play with your voice: pitch sets how high you jump, loudness sets how fast you run.',
    notes: {
      fpga: 'Fast-FFT voice analysis, real-time graphics generation and hardware/software game-control logic on an FPGA.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      fpga: { src: 'assets/fig/fpga-game.webp', w: 960, h: 451, alt: 'Block diagram of the game’s top stage: main game, menu and display driving the VGA output', cap: 'Top-level block diagram, from the project report.' },
    },
    links: [{ label: 'GitHub', href: gh('DCLAB-Final') }],
  },
};

// Tools Eric built FOR a stage or a branch: exhibits that stand at that stop.
export const TOOLS = {
  arch: [
    { name: 'CIM DSE framework', where: 'UCSD SEELAB', note: 'Full-stack compute-in-memory exploration including physical-design feasibility; 176.5 mW minimum power and 7.99 µs latency at 300 MHz.', links: [{ label: 'GitHub', href: gh('Full-Stack-Accelerator-Optimization') }], fig: { src: 'assets/fig/cim-dse.webp', w: 803, h: 472, alt: 'The optimization framework: a config generator feeding a fast software simulation path and two slow hardware simulation paths', cap: 'The exploration loop, from the project write-up.' } },
  ],
  rtl: [
    { name: 'Fast-FIR RTL generator', where: 'Airoha (MediaTek) · 2022', note: 'Spec in, optimized FIR hardware out: the tool picks the optimized Fast-FIR equations and derives synthesizable parameters and coefficients from the input–output spec. >90% less development time, −25% area, −35% power vs. the original IP.', links: [{ label: 'FIR architecture study, NTU (slides, PDF)', href: 'assets/docs/fir-architecture-slides.pdf' }] },
  ],
  bist: [
    { name: 'TCAM BIST wrapper', where: 'Airoha (MediaTek) · 2024–25', note: 'A self-test wrapper for TCAMs, the lookup memories inside network chips, re-architected from a vendor design into 2–3K lines of parameterized RTL (from 10K+). A few parameters set how many TCAMs, of up to two shapes, share one test engine, instead of hand edits for every TCAM size; with registers repipelined onto narrower signals, one engine for eight TCAMs cut BIST area by 80%.', links: [] },
  ],
  pnr: [
    { name: 'MBFF optimization', where: 'OpenROAD · Python', note: 'Structure-aware 2/4-bit flip-flop clustering in an end-to-end OpenROAD flow, evaluated on seven designs: 66.5% clustering, 51.5% fewer clock sinks, 37.9% fewer CTS buffers, and TNS better on all seven, by up to 84%, with logical equivalence preserved.', links: [{ label: 'Report (PDF)', href: 'assets/docs/mbff-report.pdf' }] },
    { name: 'Macro placement', where: 'CAD Contest Problem D', note: 'Force-directed macro placement that moves each macro within its displacement limit to cut wirelength; lower wirelength on two of the three contest cases.', links: [{ label: 'GitHub', href: gh('111-2_EDAFinal') }, { label: 'Report (PDF)', href: 'assets/docs/macro-placement-report.pdf' }] },
  ],
  signoff: [
    { name: 'IR-drop predictors', where: 'NTU Laboratory of Dependable Systems', note: 'Static: an ensemble model more than 400× faster than conventional EDA analysis. Dynamic: PowerNet, a CNN predictor, trained with model-agnostic meta-learning (MAML) for cross-design prediction and compared with plain PowerNet on b19 and MIPS.', links: [{ label: 'Time-related IR-drop study · Report (PDF)', href: 'assets/docs/ir-drop-static-report.pdf' }, { label: 'Cross-design IR-drop study · Report (PDF)', href: 'assets/docs/ir-drop-dynamic-report.pdf' }, { label: 'Dynamic predictor · GitHub', href: gh('MAML-PowerNet') }] },
  ],
};

// What a visitor with ten seconds sees: the first screen and the top of the project list lead with these three chips.
// Each line repeats figures its own card states (a unit test holds it to that); fig is the stop whose picture stands for it.
export const FEATURED = [
  { id: 'bci', fact: 'TSMC 90 nm silicon · 4.15 mW · 95.83% accuracy · IEEE BioCAS 2026', fig: 'tapeout' },
  { id: 'gcn', fact: 'TSMC 0.18 µm tape-out · 100 MHz · 23.9 mW post-layout', fig: 'tapeout' },
  { id: 'attn', fact: 'TSMC 65 nm · two cores, 1.0 GHz and 833 MHz · 0.31 mm² post-route', fig: 'pnr' },
];

export const PERSON = {
  name: 'Eric Chiu',
  role: 'Hardware engineer · architecture → tape-out',
  // the first screen's line of what he works on; the tape-out count is the summary's own (Eric, 2026-12-12: no publication count)
  keywords: ['AI accelerators', 'RTL', 'Verification', 'Physical design', '2 ASIC tape-outs'],
  // the 2026-12-09 one-page résumé's summary, the PDF the site links (Eric, 2026-12-10)
  summary: 'Digital IC design engineer with 1 year of full-time ASIC experience at MediaTek Group and a Qualcomm Modem AI Hardware internship, focused on area/power-efficient, PPA-driven RTL design and microarchitecture for networking and AI accelerator SoCs, from RTL through synthesis, P&R, sign-off, and silicon validation. Achieved 2 ASIC tape-outs.',
  education: [
    { school: 'University of California, San Diego', degree: 'M.S. Computer Engineering', years: 'Sep 2025 – Mar 2027 (expected)', detail: 'GPA 3.82/4.0 (Major 3.96/4.0)' },
    { school: 'National Taiwan University', degree: 'B.S. Electrical Engineering', years: 'Sep 2019 – Jun 2023', detail: 'GPA 3.7/4.0 · Dean’s List' },
  ],
  // hardware roles only, newest first within each list
  experience: [
    { org: 'Qualcomm', role: 'Modem AI Hardware Engineer Intern', years: 'Jun 2026 – Sep 2026' },
    { org: 'Airoha, MediaTek Group', role: 'Digital IC Design Engineer', years: 'Aug 2024 – Aug 2025' },
    { org: 'Taiwan Semiconductor Research Institute', role: 'Hardware Research Engineer', years: 'Dec 2023 – Aug 2024' },
    { org: 'Airoha, MediaTek Group', role: 'Digital IC Design Engineer Intern', years: 'Jul 2022 – Aug 2022' },
  ],
  research: [
    { org: 'System Energy Efficiency Lab (SEELAB), UC San Diego', role: 'Research Assistant, Prof. Tajana Rosing', years: 'Dec 2025 – present' },
    { org: 'MicroSystem Research Lab, National Taiwan University', role: 'Undergraduate Research Assistant', years: 'Jul 2021 – Aug 2023',
      links: [{ label: 'FloatSD4 accelerator report, English (PDF)', href: 'assets/docs/floatsd4-accelerator-report.pdf' }, { label: 'FloatSD4 MAC & PE report (PDF)', href: 'assets/docs/floatsd4-pe-report.pdf' }, { label: 'FloatSD4 on YOLO report (PDF)', href: 'assets/docs/floatsd4-yolo-report.pdf' }] },
    { org: 'Laboratory of Dependable Systems, National Taiwan University', role: 'Undergraduate Research Assistant', years: 'Sep 2022 – Jun 2023' },
  ],
  publications: [
    { title: 'A 12.08-µJ/Class Energy-Efficient EEGDeep Chip for BCI Applications', venue: 'IEEE Biomedical Circuits and Systems Conference (BioCAS), Oct 2026 · poster', authors: 'Chi-Han Chiu, Chih-Chyau Yang, Hao-Ruei Jiang, Chien-Ming Wu, Chun-Ming Huang',
      links: [{ label: 'Paper (PDF, accepted version · © 2026 IEEE)', href: 'assets/docs/eegdeep-biocas2026.pdf' }] },
    { title: 'Using Machine Learning to Predict Key Solubility Parameters of Polydimethylsiloxane (PDMS) in Solvents', venue: '2024 MRS Fall Meeting & Exhibit, Boston, Dec 2024 · oral presentation', authors: 'Chi-Han Chiu, Yu-Chieh Huang, Zheng-Kun Yu, Sanboh Lee, Chien-Chao Huang' },
    { title: 'To Improve the Accuracy of Quantitative Metrics for Polystyrene (PS) Crack Patterns Using CNN-Based Deep Learning Models', venue: '2024 MRS Fall Meeting & Exhibit, Boston, Dec 2024', authors: 'Yu-Chieh Huang, Chi-Han Chiu, Chien-Wei Chang, Sanboh Lee, Chien-Chao Huang' },
    { title: 'Solar power can substantially prolong maximum achievable airtime of quadcopter drones', venue: 'Advanced Science 7(20), 2001497, 2020', authors: 'Ching-Fuh Lin, Ta-Jung Lin, Wei-Sheng Liao, Hsiang Lan, Jiun-Yu Lin, Chi-Han Chiu, Aaron Danner',
      links: [{ label: 'Article (DOI)', href: 'https://doi.org/10.1002/advs.202001497' }] },
    { title: 'Solar Energy for Long Flight Time of Quadcopters', venue: '14th China SoG Silicon and PV Power Conference (CSPV), 2018', authors: 'Ta-Jung Lin, Hsiang Lan, Wei-Sheng Liao, Chi-Han Chiu, Hong-Jhang Syu, Ching-Fuh Lin' },
    { title: 'Solar Hybrid Energy Powering Quadcopter', venue: '35th European Photovoltaic Solar Energy Conference and Exhibition (EU PVSEC), 2018', authors: 'Ching-Fuh Lin, Hsiang Lan, Ta-Jung Lin, Wei-Sheng Liao, Jiun-Yu Lin, Chi-Han Chiu, Hong-Jhang Syu' },
  ],
  now: 'Research Assistant, System Energy Efficiency Lab, UC San Diego',
  email: 'c8chiu@ucsd.edu',
  linkedin: 'https://www.linkedin.com/in/chi-han-chiu/',
  github: 'https://github.com/inQuitiVe',
  scholar: 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en',
  leetcode: 'https://leetcode.com/u/inqui/',
  resume: 'assets/resume.pdf',
  photo: { src: 'assets/eric.webp', w: 560, h: 700, alt: 'Eric Chiu' },
};
