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
// Taped-out chips call at every stage but Verification: neither report has pre-silicon verification of its own (Eric, 2026-12-15).
const TAPED = ALL.filter(s => s !== 'verif');
const gh = repo => `https://github.com/inQuitiVe/${repo}`;

// Chips and designs: drawn as lanes along the road through every stage they touched. A project stops at a branch
// when its entry says so by the branch's id (`fpga`, `auto`, `bist`). `side: 'left'` puts its lane on the left of the road.
// `cover` names the picture the text page shows a project by, as [stop, which]; without it, the one at its last stop.
export const PROJECTS = {
  bci: {
    name: 'EEG / BCI biochip', where: 'Taiwan Semiconductor Research Institute · 2023–24', color: '#BF4F7D',
    lane: TAPED, fpga: true,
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
      syn: 'Memory dominates the chip’s area, so every layer shares one single-port SRAM, about half the area of a dual-port one.',
      pnr: 'Did the place & route: 1.49 mm² die, 0.54 mm² core, 34.5 KB of SRAM, 56 I/O and 37 power pads.',
      signoff: 'DRC/LVS sign-off, at 100 MHz and 0.9 V.',
      tapeout: 'Taped out in TSMC 90 nm. Silicon measured on a 93000 ATE and a custom Bluetooth/FPGA board: 2.91 ms/class, 4.15 mW, 12.08 µJ/class and 95.83% accuracy: 6.9× the normalized energy efficiency of prior work (TBioCAS 2022), at 62% lower power. First-author paper at IEEE BioCAS 2026.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      arch: [
        { src: 'assets/fig/eegdeep-model.webp', w: 1100, h: 622, alt: 'Block diagram of the EEGDeep model: 60 channels of EEG pass through a depthwise convolution, a convolution, a separable convolution and a fully connected layer to four classes; beside it, two bars show 2.48 million operations in the original layer order and 0.22 million with the depthwise layer first', cap: 'The EEGDeep model after layer swapping: the depthwise convolution now comes first.' },
        { src: 'assets/fig/eegdeep-hw.webp', w: 1100, h: 470, alt: 'Block diagram of the EEGDeep hardware: a memory bank for the EEG, the parameters and temporary data feeds one processing element, where input, weight and bias buffers lead to a MAC, then ELU, then AvgPool, and the results go back to the memory bank', cap: 'The hardware: one memory bank and one processing element that every layer shares.' },
      ],
      rtl: { src: 'assets/fig/eegdeep-uib.webp', w: 1094, h: 730, alt: 'Block diagram of the unified input buffer: one row of registers, filled from the unified single-port SRAM, feeds the bias buffer, the weight buffer and the input memory through one multiplexer, and those three feed the MAC', cap: 'The unified input buffer: one row of registers feeds the weights, the bias and the data to the MAC.' },
      pnr: { src: 'assets/fig/eegdeep-layout.webp', w: 720, h: 795, alt: 'Layout of the EEGDeep chip inside its pad ring: two blocks of unified SRAM, one above the other, with the core logic between and beside them', cap: 'Chip layout: the shared SRAM fills most of the core.' },
      tapeout: { src: 'assets/fig/eegdeep-board.webp', w: 960, h: 555, alt: 'The EEGDeep chip on its evaluation board, with the Bluetooth and FPGA chips marked', cap: 'The chip on its evaluation board.' },
    },
    // IEEE lets an author keep the accepted version on a personal site, marked as such; the DOI joins it once the paper is in Xplore
    links: [{ label: 'Paper (PDF, accepted version · © 2026 IEEE)', href: 'assets/docs/eegdeep-biocas2026.pdf' }],
  },
  gcn: {
    name: 'Sparse GCN accelerator', where: 'ASIC tape-out project · TSMC 0.18 µm', color: '#2D6D7C',
    lane: TAPED, fpga: false,
    tags: ['TSMC 0.18 µm', 'Graph neural network', 'CSR sparse', 'FP16'],
    about: [
      'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data. It streams CSR-compressed feature matrices, skips all-zero rows, and aggregates without a multiplier, because adjacency is 0 or 1.',
      'FP16 matched FP32 accuracy on Cora ({67.7%} vs. 67.1%). Taped out in TSMC 0.18 µm at {1.5 mm × 1.5 mm}: {100 MHz} and {23.9 mW} at 1.8 V, post-layout.',
    ],
    facts: [['PROCESS', 'TSMC 0.18 µm'], ['DIE', '1.5 × 1.5 mm'], ['CLOCK', '100 MHz'], ['POWER, POST-LAYOUT', '23.9 mW']],
    summary: 'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data.',
    notes: {
      arch: 'Most of a graph’s feature matrix is zero, so the chip reads it in CSR form, multiplies only the non-zero values and skips all-zero rows. Two multiply-and-add PEs compute X·W, then two add-only PEs compute A·XW. FP16 matched FP32 accuracy on Cora (67.7% vs. 67.1%).',
      rtl: 'Each stage-1 PE holds an FP16 multiplier and an FP16 adder. The product is registered; one multiplexer gives the adder either the PE’s own output or an incoming partial sum, and a second writes either the sum or the product alone to the output register.',
      syn: 'Adjacency is 0 or 1, so the second stage needs no multiplier: its PEs keep only the adder, which cuts area and power.',
      pnr: 'The open-source RTL of this architecture, placed and routed with OpenROAD in the open IHP 130 nm process. Scheduler 2, which holds the buffers, takes 72% of the cells.',
      signoff: 'LVS clean and DRC signed off for tape-out; 100 MHz and 23.9 mW at 1.8 V, post-layout. The die is 1.5 mm × 1.5 mm in TSMC 0.18 µm.',
      tapeout: 'Taped out in TSMC 0.18 µm; the packaged chips are back from fabrication.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      arch: { src: 'assets/fig/gcn-arch.webp', w: 1100, h: 660, alt: 'Block diagram of the sparse GCN accelerator in two framed stages: in stage 1, Scheduler 1 with the weight memory feeds two PEs that multiply and add to give XW; in stage 2, Scheduler 2 with its buffers works with two PEs that only add, and gives A·XW', cap: 'Scheduler 1 and its two PEs compute XW. Scheduler 2 and two PEs that only add compute A·XW.' },
      rtl: { src: 'assets/fig/gcn-pe.webp', w: 1100, h: 620, alt: 'Schematic of a stage-1 PE: an FP16 multiplier feeds a register; an FP16 adder sums it with either the PE’s own output or the incoming partial sum, chosen by a multiplexer; a second multiplexer writes the sum or the product to the output register', cap: 'A stage-1 PE. Registers are shaded.' },
      pnr: { src: 'assets/fig/gcn-openroad.webp', w: 440, h: 440, alt: 'Cells of the open-source GCN accelerator on a square die, colored by module: Scheduler 2 in blue fills most of it, Scheduler 1 in green and the two stage-1 PEs in orange sit at the lower left, the two stage-2 PEs in red at the upper right', cap: 'Scheduler 2 is blue, Scheduler 1 green, the PEs orange and red. The taped-out chip has its own RTL and layout, shown at Sign-off.' },
      signoff: { src: 'assets/fig/gcn-bonding.webp', w: 760, h: 738, alt: 'Bonding diagram of the sparse GCN accelerator chip: the layout with its pads in the middle, and a wire from each pad to a numbered pin of the package around it', cap: 'The taped-out chip, each of its 40 pads bonded to a pin of the SB40 package.' },
      tapeout: { src: 'assets/fig/gcn-chips.webp', w: 720, h: 783, alt: 'Six packaged sparse GCN accelerator chips laid out in a foam-lined box', cap: 'Six of the taped-out chips, back from fabrication.' },
    },
    // the English report written from the team's design-report draft
    links: [{ label: 'GitHub', href: gh('sparse-gcn-accelerator') }, { label: 'Design report, English (PDF)', href: 'assets/docs/gcn-accelerator-report.pdf' }],
  },
  attn: {
    name: 'Dual-core attention accelerator', where: 'TSMC 65 nm', color: '#9B83DA',
    lane: ['rtl', 'verif', 'syn', 'pnr'], fpga: false,
    tags: ['TSMC 65 nm', 'Transformer attention', 'Async FIFO', 'Two clock domains'],
    about: [
      'Hardware for the attention step inside Transformer models, with two cores working asynchronously. The cores sit in separate clock domains ({1.0 GHz} and {833 MHz}, TT corner), bridged by a Gray-code asynchronous FIFO, and a sparsity-aware Softmax engine skips the division on {35%} of rows.',
      'A 6-stage pipelined long divider and a pipelined adder tree took {47.8%} off the cell area at the same 1 ns target. The final design closed place & route with zero DRC violations and setup timing met, at {0.30 mm²} of standard cells and {52.6 mW}.',
    ],
    facts: [['PROCESS', 'TSMC 65 nm'], ['CLOCKS', '1.0 GHz · 833 MHz'], ['CELL AREA', '0.30 mm²'], ['POWER, POST-ROUTE', '52.6 mW']],
    summary: 'Hardware for the attention step inside Transformer models, with two cores working asynchronously.',
    notes: {
      rtl: 'Two cores in asynchronous clock domains (1.0 GHz and 833 MHz, TT corner), bridged by a Gray-code asynchronous FIFO, with deterministic memory locking. Sparsity-aware Softmax engine that skips the division on 35% of rows. Unified 4-command control interface with mode-driven dataflow.',
      verif: 'Built a scriptable verification shell with its own high-level commands; 500+ randomized patterns run across RTL, gate-level and post-PnR simulation.',
      syn: 'Replaced a combinational divider with a 6-stage pipelined long divider and pipelined the adder tree: 47.8% less cell area at the same 1 ns target.',
      pnr: 'Placed and routed with zero DRC violations and setup timing met in both clock domains, at 0.30 mm² of standard cells and 52.6 mW.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      rtl: [
        { src: 'assets/fig/attn-cores.webp', w: 1100, h: 603, alt: 'Block diagram of the two cores, core 0 on clk0 and core 1 on clk1: in each, QMEM and KMEM feed the MAC array, then the Softmax engine, then PMEM; between them two asynchronous FIFOs of depth 16 with Gray-code pointers carry the row sums, one in each direction', cap: 'The two cores and what crosses between their clock domains: each core’s row sums, through an asynchronous FIFO, into the other’s division.' },
        { src: 'assets/fig/attn-iface.webp', w: 1100, h: 624, alt: 'Diagram of core 0 and its signals: set_mode, mode_in, start, status, inst_ext, mem_in and out on the outside; sum_out and sum_out_valid to its own asynchronous FIFO, and sum_in, sum_in_valid and sum_in_fifo_pop from core 1’s', cap: 'One core’s interface after the redesign: mode, start and status, one memory port, and the row sums to and from the FIFOs.' },
      ],
      verif: { src: 'assets/fig/attn-mingu.webp', w: 1100, h: 640, alt: 'A script for the verification shell beside its three stages: the script sets the stage and the number of pattern sets, runs the tests and checks the result memory; the same script runs on the RTL, the gate-level netlist and the post-PnR netlist, and every result is compared with the golden model', cap: 'One script drives all three stages, and every result is checked against the golden model.' },
      syn: { src: 'assets/fig/attn-syn.webp', w: 1100, h: 523, alt: 'Bar chart of cell area before and after repipelining, in thousands of µm²: full chip 558 to 291 (−47.8%), MAC array 117 to 69 (−40.5%), SFP row 54 to 25 (−54.1%); worst slack goes from −9.11, −1.61 and −23.92 ns to zero or just above', cap: 'Before and after repipelining: the area falls while the worst slack comes up to zero.' },
      pnr: { src: 'assets/fig/attn-layout.webp', w: 600, h: 594, alt: 'Full-chip layout of the dual-core attention accelerator after place and route: routed wires cover the die, with the pins along the left, right and bottom edges', cap: 'Full-chip layout after place & route.' },
    },
    links: [{ label: 'GitHub', href: 'https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator' }],
  },
  demod: {
    name: 'Maximum-likelihood demodulator', where: 'Two-person course project · TSMC 0.13 µm', color: '#6F4679',
    lane: ['rtl', 'syn', 'pnr'], fpga: false, cover: ['rtl', 1],   // no Verification stop: the fixed-point word-length study was not verification (Eric, 2026-12-15)
    tags: ['TSMC 0.13 µm', '4 × 4 MIMO', '5G', 'ML detection', 'Fixed-point'],
    about: [
      'The demodulator of a 4 × 4 MIMO receiver for 5G: maximum-likelihood detection of QPSK symbols, taken from a Python fixed-point model all the way through place & route. It searches all {256} QPSK candidates: four subprocessors score four a cycle, so each resource element takes {64 cycles}.',
      'The operands of each square were cut from 9 bits to {3 or 4}, few enough for a multiplexer to replace the multiplier. The synthesis clock was swept from 12 ns to 35 ns, and {30 ns} chosen: the best area × time × power of the five periods.',
    ],
    facts: [['PROCESS', 'TSMC 0.13 µm'], ['SEARCH', '256 candidates'], ['PER ELEMENT', '64 cycles'], ['CLOCK', '30 ns']],
    summary: 'The demodulator of a 4 × 4 MIMO receiver for 5G: maximum-likelihood detection of QPSK symbols, taken from a Python fixed-point model all the way through place & route.',
    notes: {
      rtl: 'A full search over all 256 QPSK candidates: four subprocessors score four a cycle, so each resource element takes the 64 cycles between inputs. In any one cycle the four differ only in s₄, so the terms in s₁–s₃ are computed once and shared. The operands of each square were cut from 9 bits to 3 or 4, few enough for a multiplexer to replace the multiplier, and 1/√2 is approximated by 0.75. Only hard bits are output, so the minimum search shares registers between bits.',
      syn: 'Swept the synthesis clock period from 12 ns to 35 ns and chose 30 ns, the best area × time × power of the five periods.',
      pnr: 'Carried through place & route, and scored there on area × time × power.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      rtl: [
        { src: 'assets/fig/demod-core.webp', w: 1100, h: 640, alt: 'Block diagram: a multiplexer picks one of 64 combinations of the R terms, y minus r gives the shared part, four subprocessors add the term of s₄, square and sum, and a minimum search puts out 8 bits', cap: 'The core of the distance module: the shared part is computed once, and four subprocessors finish one candidate each.' },
        { src: 'assets/fig/demod-search.webp', w: 1100, h: 580, still: 'assets/fig/demod-search-still.webp', alt: 'Animation: a 16 × 16 grid of distances fills four cells at a time while the best candidate, its four QPSK symbols and the 8 bits update', cap: 'One received vector: four of the 256 candidates are scored each cycle, and the smallest distance after 64 cycles gives the 8 bits.' },
        { src: 'assets/fig/demod-wordlength.webp', w: 1100, h: 580, alt: 'Line chart of vectors decoded without error against the bits kept before squaring, from 1 to 6, at 10 and 15 dB SNR: both lines rise steeply up to 2 bits and are nearly flat from 3 bits on', cap: 'Why three or four bits per squared number are enough: more bits decode at most 0.6 points better. 3,000 received vectors at each SNR, in a fixed-point model of the RTL.' },
      ],
      syn: { src: 'assets/fig/demod-atp.webp', w: 1100, h: 660, alt: 'Bar chart of area × time × power for clock periods of 12, 20, 25, 30 and 35 ns: 30 ns is the lowest and 25 ns the highest', cap: 'Area × time × power at each period.' },
    },
    links: [{ label: 'Report (PDF)', href: 'assets/docs/ml-demodulator-report.pdf' }],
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
    lane: ['rtl', 'verif', 'syn', 'pnr'], fpga: false,
    tags: ['SystemVerilog', 'Convolutional code', 'Error injection', 'IHP 130 nm', 'OpenROAD'],
    about: [
      'Recovers data sent over a noisy channel by decoding a convolutional code. This {8-state}, rate-1/2 decoder delivers {one decoded bit every cycle}: eight branch-metric and eight add-compare-select units feed four trellis memories that rotate every 1,024 cycles, and two traceback units read them back.',
      'A long test found what a short one hides: wrong bits at block boundaries. A warm-up pass took them from 250 to {0} over 163,840 bits. Placed and routed with OpenROAD in the open IHP 130 nm process on a {0.90 × 0.56 mm} die, with {4.45 ns} of setup slack at a 10 ns clock.',
    ],
    facts: [['CODE', '8 states, rate 1/2'], ['THROUGHPUT', '1 bit per cycle'], ['PROCESS', 'IHP 130 nm'], ['DIE', '0.90 × 0.56 mm']],
    summary: 'Recovers data sent over a noisy channel by decoding a convolutional code.',
    notes: {
      rtl: 'An 8-state, rate-1/2 Viterbi decoder in SystemVerilog that delivers one decoded bit every cycle: eight branch-metric and eight add-compare-select units, four trellis memories that rotate every 1,024 cycles, and two traceback units. One traceback unit first walks the newer block to find the state the other starts from.',
      verif: 'A long test found what a short one hides: a traceback that starts from the wrong state leaves wrong bits at block boundaries. A warm-up pass took them from 250 to 0 over 163,840 bits. All 41 error-injection runs match Cadence Xcelium.',
      syn: 'Synthesized with Yosys to the open IHP 130 nm library: 1,966 standard cells and six 1024 × 8 SRAM macros.',
      pnr: 'Placed and routed with OpenROAD on a 0.90 × 0.56 mm die, with three memories on each side of the logic. At a 10 ns clock the setup slack is 4.45 ns, with zero routing DRC violations.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      rtl: { src: 'assets/fig/viterbi-arch.webp', w: 1100, h: 640, alt: 'Block diagram of the decoder in two rows: the 2-bit input feeds eight branch-metric units, then eight add-compare-select units; their eight decision bits per cycle go into one of four trellis memories, of which one is written, two are read and one is idle; two traceback units read them back, and two display memories put the bits out in order', cap: 'The decoder’s datapath. The four trellis memories take turns: one is written, two are read, one is idle.' },
      verif: { src: 'assets/fig/viterbi-burst.webp', w: 1100, h: 660, alt: 'Line chart of decoded bits wrong, of 256, against the number of corrupted symbols in a row, from 1 to 8: with bit 0 or bit 1 corrupted none are wrong up to 3 in a row; with both bits corrupted some are wrong already at 2', cap: 'How long a burst the decoder corrects: three corrupted symbols in a row when one of the two bits is hit, one when both are.' },
      pnr: { src: 'assets/fig/viterbi-layout.webp', w: 932, h: 661, alt: 'Finished layout of the decoder: a narrow column of standard cells down the middle of the die and three SRAM macros on each side of it, with a legend of the metal layers', cap: 'The finished layout: the logic stands between its six memories.' },
    },
    links: [{ label: 'GitHub', href: gh('Viterbi_Decoder') }],
  },
  dpsa: {
    name: 'Dual-precision systolic array', where: 'Project', color: '#E4B0D5',
    lane: ['arch', 'rtl', 'verif', 'pnr'], fpga: true, line: false,
    tags: ['Systolic array', '2/4-bit precision', 'Zero gating', 'FPGA', 'OpenROAD'],
    about: [
      'A configurable matrix-multiply engine for 2- and 4-bit neural networks: output- and weight-stationary dataflows, with Conv-BN, activations and max-pool fused into the pipeline, in fully parameterized RTL with scalable tiling.',
      'Each PE does one 4-bit MAC or two 2-bit MACs per cycle, which together with the choice of dataflow gives up to {5.5×} the useful MACs per cycle of a fixed array on the test tile. Zero gating saves {89.6%} of the operand-register loads there, Conv-BN fusion cuts computation by {4.3%}, and Huffman-coded activations need {64%} fewer bits.',
    ],
    facts: [['PRECISION', '2 / 4-bit'], ['MACS / CYCLE', 'up to 5.5×'], ['OPERAND LOADS', '−89.6%'], ['ACTIVATION BITS', '−64%']],
    summary: 'A configurable matrix-multiply engine for 2- and 4-bit neural networks.',
    notes: {
      arch: 'A network that tolerates 2-bit activations should run faster than a 4-bit one. Each PE splits its multiplier in two, so it does one 4-bit MAC or two 2-bit MACs per cycle, and the same PE runs weight- or output-stationary. Together the two choices give up to 5.5× the useful MACs per cycle of a fixed array on the test tile.',
      rtl: 'Output- and weight-stationary dataflows; fused Conv-BN, activations and max-pool into the pipeline (Conv-BN fusion cuts computation by 4.3%). Fully parameterized RTL with 2/4-bit precision and scalable tiling. Zero gating holds a PE’s operand register when the activation is zero: 89.6% fewer operand-register loads on the test tile. Huffman-coded activations need 64% fewer bits.',
      verif: 'On a tile of a quantized VGG16 layer, all four modes match PyTorch bit for bit, and one test switches through all 12 mode changes. Yosys proves the zero-gated PE equal to the original.',
      fpga: 'One design runs all four modes for only 7.6% more LUTs and 12.2% more power than a fixed one, at the same 125 MHz on an Intel Cyclone 10 GX.',
      pnr: 'The 8 × 8 MAC array, placed and routed with OpenROAD in IHP 130 nm on a 0.97 × 0.97 mm die, with a 10 ns clock target and zero routing DRC violations.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      arch: { src: 'assets/fig/dpsa-pe.webp', w: 945, h: 400, alt: 'Two diagrams of one PE: in 4-bit mode the two 2-bit halves of one activation share a weight, the upper product is shifted by two bits and both are added to the partial sum; in 2-bit mode two activations each meet their own weight and the shift is off', cap: 'One PE, two precisions: one 4-bit MAC per cycle, or two 2-bit MACs.' },
      rtl: { src: 'assets/fig/dpsa-core.webp', w: 959, h: 656, alt: 'Block diagram of the core: the memory for activations and weights feeds an L0 FIFO on the left of an 8 × 8 MAC array, a second weight memory, used only in output-stationary mode, feeds a weight FIFO above it, and the results leave through an output FIFO into a special function unit that accumulates and applies ReLU, beside the partial-sum memory', cap: 'The 8 × 8 array with its memories. The dashed path is used only in output-stationary mode.' },
      fpga: { src: 'assets/fig/dpsa-fpga.webp', w: 1100, h: 640, alt: 'Bar chart of the reconfigurable design against the fixed one on the FPGA: registers +4.2%, DSP blocks +6.7%, LUTs +7.6% and power +12.2%, with the clock unchanged at 125 MHz', cap: 'One design runs all four modes at the same 125 MHz clock, for 4.2% more registers and 7.6% more LUTs.' },
      pnr: { src: 'assets/fig/dpsa-layout.webp', w: 500, h: 500, alt: 'Cells of the 8 × 8 array on a square die: 64 patches, one per processing element, each in its own color', cap: 'The 8 × 8 array placed and routed with OpenROAD in the open IHP 130 nm process, one color per processing element.' },
    },
    links: [{ label: 'GitHub', href: gh('ECE284-Final-VLSI-Scream') }],
  },
  cnn: {
    name: 'Multiplier-less CNN accelerator', where: 'NTU MicroSystem Research Lab', color: '#8D9197',
    lane: ['arch', 'rtl', 'verif', 'syn'], fpga: false, line: false, cover: ['arch', 0],
    tags: ['FloatSD4', 'YOLOv5 / YOLOR', 'Quantization-aware training', 'Design Compiler'],
    about: [
      'A CNN accelerator with no multipliers: weights in FloatSD4, a 4-bit format that turns multiplication into addition. Its MAC and PE array were written in Verilog, and the format was carried to YOLOv5 and YOLOR object detection.',
      'A five-stage MAC takes nine FP8 activations and nine SD4 weights and gives one FP16 sum. On YOLOv5s the format shrinks the weights from 28.9 MB to {4.0 MB} and cuts convolution multiplications by {91%}. On YOLOR, mAP@0.5 went from 0.701 to {0.699}; CSR sparsity encoding and quantization give {70%} less memory bandwidth and parameters with {<1%} accuracy loss.',
    ],
    facts: [['WEIGHTS', 'FloatSD4, 4-bit'], ['YOLOv5s WEIGHTS', '7.3× smaller'], ['YOLOR mAP@0.5', '0.699'], ['MEMORY BANDWIDTH', '−70%']],
    summary: 'A CNN accelerator with no multipliers: weights in FloatSD4, a 4-bit format that turns multiplication into addition. Its MAC and PE array were written in Verilog, and the format was carried to YOLOv5 and YOLOR object detection.',
    notes: {
      arch: 'FloatSD4 stores a weight in 4 bits as zero or a signed power of two, so a multiplication becomes an addition of exponents. On YOLOv5s the weights shrink from 28.9 MB to 4.0 MB (7.3× smaller) and convolution multiplications fall by 91%. On YOLOR, mAP@0.5 went from 0.701 to 0.699; CSR sparsity encoding and quantization give 70% less memory bandwidth and parameters with <1% accuracy loss.',
      rtl: 'A five-stage pipelined MAC in Verilog takes nine FP8 activations and nine SD4 weights and gives one FP16 sum. Four PEs chain into a row, and four rows that share their weights make a weight-stationary array.',
      verif: 'A Python golden model generated the inputs and the expected outputs, and a Verilog testbench compared the design against them.',
      syn: 'Reworked the slowest stages in Design Compiler. A tree of 3:1 comparators cut the arrival time of the max-exponent block by 38%. Finding the leading-one position directly cut normalization’s by 79%, with 14% less cell area.',
    },
    // the diagram in the English report; the MAC's architecture is the one of the paper it follows (doi:10.1109/JETCAS.2021.3116044)
    figs: {
      arch: [
        { src: 'assets/fig/cnn-yolo.webp', w: 900, h: 629, alt: 'The same street photo through YOLOv5s twice: on the left with 32-bit weights, 28.9 MB, on the right with FloatSD4 weights, 4.0 MB; both draw boxes round the same bus and four people', cap: 'The same photo through YOLOv5s with FP32 weights and with FloatSD4 weights: 7.3× smaller, and both find the same five objects.' },
        { src: 'assets/fig/cnn-mult.webp', w: 1100, h: 688, alt: 'Chart of accuracy against multiplications per image for YOLOv5 models with FP16 and with FloatSD4 weights: at the same accuracy the FloatSD4 models need far fewer multiplications', cap: 'YOLOv5x with 4-bit weights is more accurate than YOLOv5m in FP16 and needs 13.6× fewer multiplications.' },
      ],
      rtl: { src: 'assets/fig/cnn-mac.webp', w: 1100, h: 640, alt: 'Block diagram of the five-stage pipelined SD4 3×3 MAC in two rows: partial products and max-exponent, alignment, adder tree, normalization and subnormal handling, with pipeline registers between them, from nine FP8 activations and nine SD4 weights to one FP16 sum', cap: 'The five-stage SD4 3×3 MAC: nine FP8 activations and nine SD4 weights in, one FP16 sum out. The architecture follows Hsieh et al., IEEE JETCAS 2021.' },
      syn: [
        { src: 'assets/fig/cnn-syn.webp', w: 1100, h: 540, alt: 'Bar chart of arrival time before and after, for two blocks: 38% lower in the max-exponent block and 79% lower in the normalization', cap: 'Shorter paths in two blocks: arrival time down 38% in the max-exponent block and 79% in the normalization.' },
        { src: 'assets/fig/cnn-adder.webp', w: 1100, h: 640, alt: 'Diagram of the adder tree: nine 16-bit numbers go in threes into carry-save adders, whose sums and carries are compressed again until two numbers are left, which a carry-select adder adds', cap: 'The adder tree: carry-save adders compress nine 16-bit numbers into two, and a carry-select adder adds them.' },
      ],
    },
    links: [{ label: 'GitHub', href: gh('floatsd4-yolo') }, { label: 'Accelerator report, English (PDF)', href: 'assets/docs/floatsd4-accelerator-report.pdf' }, { label: 'MAC & PE report, Chinese (PDF)', href: 'assets/docs/floatsd4-pe-report.pdf' }, { label: 'FloatSD4 on YOLO report, Chinese (PDF)', href: 'assets/docs/floatsd4-yolo-report.pdf' }],
  },
  packet: {
    name: 'Packet traffic admission module', where: 'Airoha (MediaTek) · 2024–25', color: '#AE77B0',
    lane: ['arch', 'rtl'], fpga: false, line: false,
    tags: ['50G-PON gateway SoC', 'Lossless Ethernet', 'Flow control', 'C++ HLS', 'Taped out'],
    about: [
      'The block in a network gateway chip that decides which packets get in, and when. Part of a taped-out 50G-PON gateway SoC: the ingress admission spec for its {850 MHz} traffic manager, co-designed, with the counters behind its nested watermarks redesigned and a control-packet backfill tier added.',
      'IEEE 802.3x PAUSE, 802.1Qbb priority-based flow control and 802.1Qau congestion notification for lossless Ethernet. Independently ported the block to C++ HLS for maintainability, and took the generated RTL through lint, CDC and synthesis.',
    ],
    facts: [['SOC', '50G-PON gateway'], ['CLOCK', '850 MHz'], ['IEEE', '802.3x · 802.1Qbb · 802.1Qau']],
    summary: 'The block in a network gateway chip that decides which packets get in, and when. Part of a taped-out 50G-PON gateway SoC.',
    notes: {
      arch: 'Co-designed the ingress admission spec for the 850 MHz traffic manager: redesigned the counters behind its nested watermarks and added a control-packet backfill tier.',
      rtl: 'Independently ported the block to C++ HLS for maintainability, with its IEEE 802.3x, 802.1Qbb and 802.1Qau flow control, and took the generated RTL through lint, CDC and synthesis.',
    },
    // concept drawings made for the site from the text above: nothing from inside the company
    figs: {
      arch: { src: 'assets/fig/packet-admission.webp', w: 1100, h: 594, alt: 'Concept diagram: packets enter the ingress admission block inside the 850 MHz traffic manager, which holds counters, nested watermarks and a control-packet backfill tier, and admitted packets go on; flow control goes back to the sender as 802.3x PAUSE, 802.1Qbb priority flow control and 802.1Qau congestion notification', cap: 'What the block does: it decides which packets the traffic manager takes in, and sends flow control back to the sender. Concept drawing made for this site.' },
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
    // concept drawings made for the site from the text above: nothing from inside the company
    figs: {
      arch: { src: 'assets/fig/triopt-layers.webp', w: 1100, h: 506, alt: 'Concept diagram: tiling, DMA/compute overlap and residency, and per-core TCM mapping are optimized together; each candidate goes to an O(1) closed-form cycle model, whose cycle count comes back; results: 40% fewer cycles and 30% less modeled energy', cap: 'The three layers TriOpt optimizes together, each candidate scored by the closed-form cycle model. Concept drawing made for this site.' },
      auto: { src: 'assets/fig/triopt-explorer.webp', w: 1100, h: 506, alt: 'Concept diagram: design knobs and pluggable heuristics feed the explorer, which does hierarchical search and balanced-tile optimization and calls estimators that range from coarse and fast to exact and slow; a visualizer shows the input pattern and the knob choices', cap: 'The explorer: it searches over the design knobs and calls estimators of different fidelity, trading their accuracy against their time. Concept drawing made for this site.' },
    },
    links: [],
  },
  'cim-estimator': {
    name: 'CIM estimator', where: 'UCSD SEELAB · 2025–', color: '#24A878', kind: 'tool',
    lane: ['arch'], fpga: false, auto: true, side: 'left',
    tags: ['Compute-in-memory', 'Design-space exploration', 'Performance bounds', 'DATE 2027 submission'],
    about: [
      'How good can a compute-in-memory chip be, before anyone decides how to map a workload onto it? This estimator answers with lower bounds on latency and energy, and shows which part of the design sets the limit. Co-first author of the DATE 2027 submission.',
      'A design takes {0.05 s} to evaluate instead of {141 s} for a CiMLoop mapping search: {2,818×} faster. Across 16 workload–macro pairs the total latency stays within {10%} of the search, {0.7%} apart on average, and the bottleneck is the same every time. Designed the experiments with the co-first author and ran all of them.',
    ],
    facts: [['VS. MAPPING SEARCH', '2,818× faster'], ['PER DESIGN', '0.05 s'], ['TOTAL LATENCY', 'within 10%']],
    summary: 'How good can a compute-in-memory chip be, before anyone decides how to map a workload onto it? This estimator answers with lower bounds on latency and energy, 2,818× faster than a mapping search. Co-first author of the DATE 2027 submission.',
    notes: {
      arch: 'The estimator follows the data through three places: the memory link, the lanes from buffer to macro, and the macros themselves. It bounds the time and energy each one needs, so a designer sees what limits the chip and what to fix first. A design takes 0.05 s instead of 141 s for a CiMLoop mapping search (2,818× faster), with the total latency within 10% of the search over 16 workload–macro pairs and 0.7% apart on average.',
      auto: 'Comparing macros at one fixed size can hide the best choice. One search covers four published macros at once: 15,000 candidates that differ in macro, array size, tile buffer and weight copies, scored by the bounds, with a Pareto front for every macro.',
    },
    figs: {
      arch: { src: 'assets/fig/cim-chip.webp', w: 1100, h: 680, alt: 'Diagram of a compute-in-memory chip: external memory connects over a link, marked 1, to tiles that each hold a buffer and four macros, joined by lanes marked 2; one macro is drawn larger, with input drivers, a grid of cells that hold the weights, marked 3, and ADCs', cap: 'The three places the estimator looks at: the memory link, the lanes from buffer to macro, and the compute in the macros.' },
      auto: { src: 'assets/fig/cim-search.webp', w: 1100, h: 586, alt: 'Scatter plot of energy-delay product against chip area for thousands of candidate designs, with one Pareto front in its own colour for each of four macros and the best design marked with a star', cap: 'One search over four macros in the interactive demo: each dot is a design, and each line the Pareto front of one macro.' },
    },
    links: [{ label: 'Interactive demo', href: 'https://inquitive.github.io/cim-playground/' }],
  },
  // the exploration flow around an existing hyperdimensional classifier core. Its left-hand strip is taken, so it has no line of its own
  hdnn: {
    name: 'HDnn-PIM exploration flow', where: 'UCSD SEELAB', color: '#6A7052', kind: 'tool',
    lane: ['arch', 'rtl', 'verif', 'syn'], fpga: false, auto: true, line: false,
    tags: ['Hyperdimensional computing', 'Design-space exploration', 'Design Compiler', 'TSMC 40 nm'],
    about: [
      'How much of an accelerator core does a task really use? This flow takes one set of build parameters for a hyperdimensional classifier core and returns its area, timing, energy and accuracy, all checked. It has measured {38} designs in TSMC 40 nm.',
      'For a 10-class task that only runs inference, removing the class memory and training unit it never touches takes the core from {0.393} to {0.208 mm²} and from {281} to {155 nJ} per inference, at the same cycle count.',
    ],
    facts: [['PROCESS', 'TSMC 40 nm'], ['MEASURED', '38 designs'], ['CORE AREA', '0.393 → 0.208 mm²'], ['ENERGY / INFERENCE', '281 → 155 nJ']],
    summary: 'A flow that sizes a hyperdimensional classifier core for its task: one set of build parameters in, checked area, timing, energy and accuracy out.',
    notes: {
      arch: 'How much of an accelerator core does a task really use? For a 10-class task that only runs inference, removing the class memory and training unit it never touches takes the core from 0.393 to 0.208 mm² and from 281 to 155 nJ per inference, at the same cycle count.',
      auto: 'One parameter set in, checked numbers out. The client screens accuracy in PyTorch; a job server runs synthesis and gate-level simulation, so the design files never leave it. The flow has measured 38 designs.',
      rtl: 'Six build parameters set the core’s encoder, vector length, class slots, class memory and training unit, so one source builds every size.',
      verif: 'A number is reported only when the design behind it works: the netlist links, timing is met, and gate-level simulation predicts the right class. In RTL simulation, 2,494 hypervector words match an independent model.',
      syn: 'Synthesized in TSMC 40 nm with Design Compiler: the core meets timing at 300 MHz, the 10-class version at 350 MHz. Clock gating saves 18% of the energy per inference.',
    },
    figs: {
      arch: { src: 'assets/fig/hdnn-builds.webp', w: 1100, h: 621, alt: 'Scatter plot of energy per inference against area for the builds of one core, with three marked: the reference at 0.393 mm² and 281 nJ, the core sized for 10 classes at 0.208 mm² and 155 nJ, and one with shorter vectors and a smaller encoder at 0.086 mm² and 79 nJ', cap: 'Each dot is one build of the same core. Sizing it for 10 classes takes 47% off the area and 45% off the energy.' },
    },
    links: [{ label: 'GitHub', href: gh('Full-Stack-Accelerator-Optimization') }],
  },
  mbist: {
    name: 'Spec-driven memory tool', where: 'Airoha (MediaTek) · 2024–25', color: '#3D5A99', kind: 'tool',
    lane: ['rtl', 'verif'], fpga: false, auto: true, bist: true, side: 'left',
    tags: ['Memory selection', 'RTL generation', 'BIST / repair hookup', 'PPA cost function'],
    about: [
      'One spec-driven tool that picks every memory on a chip, generates the RTL around it, and wires it into BIST, repair and sleep groups. Engineers file their memory needs through one unified interface; the tool tries the ways to build each one (single-port, dual-port, two-port, pseudo two-port, flip-flops, or a memory clocked at a multiple of the system clock) and keeps the best by a PPA cost function.',
      '{−20%} total memory area across hundreds of production memories. Presented to 100+ engineers.',
    ],
    facts: [['MEMORY AREA', '−20%'], ['SCALE', 'Hundreds of memories'], ['PRESENTED TO', '100+ engineers']],
    summary: 'One spec-driven tool that picks every memory on a chip, generates the RTL around it, and wires it into BIST, repair and sleep groups: −20% total memory area across hundreds of production memories. Presented to 100+ engineers.',
    notes: {
      auto: 'Engineers file their memory needs through one unified interface. The tool tries the ways to build each one (single-port, dual-port, two-port, pseudo two-port, flip-flops, or a memory clocked at a multiple of the system clock) and keeps the best by a PPA cost function.',
      rtl: 'Generates the RTL around every memory, with the special functions its spec asks for: clock-multiplication logic, and data forwarding for simultaneous read and write.',
      bist: 'From the same spec, connects every memory to the chip’s existing BIST and repair logic, and partitions the memories into BIST and repair groups.',
      verif: 'Generates a testbench from the same memory spec, which checks each wrapper and its RTL in simulation.',
    },
    // concept drawings made for the site from the text above: nothing from inside the company
    figs: {
      auto: { src: 'assets/fig/mbist-select.webp', w: 1100, h: 506, alt: 'Concept diagram: memory needs come in through one interface; the tool tries six ways to build each memory (single-port, dual-port, two-port, pseudo two-port, flip-flops, or a memory clocked at a multiple of the system clock) and a PPA cost function keeps the best', cap: 'For each memory, the tool tries the ways to build it and keeps the best by its PPA cost function. Concept drawing made for this site.' },
      rtl: { src: 'assets/fig/mbist-wrapper.webp', w: 1100, h: 484, alt: 'Concept diagram of a generated wrapper around a memory: clock-multiplication logic turns the system clock into the memory’s clock, and a data-forwarding block passes written data straight to the read output when a read and a write come at once', cap: 'The wrapper generated around a memory, with the two special functions named above. Concept drawing made for this site.' },
      bist: { src: 'assets/fig/mbist-groups.webp', w: 1100, h: 484, alt: 'Concept diagram: from one spec the memory tool sorts the memories into three BIST groups and connects each group to the existing BIST logic; the numbers of groups and memories are only for illustration', cap: 'From the same spec: every memory connected to the existing BIST logic, with the memories partitioned into BIST groups. Concept drawing made for this site.' },
    },
    links: [],
  },
  'fpga-game': {
    name: 'Voice-controlled FPGA parkour game', where: 'Project', color: '#CF9260',
    lane: ['rtl', 'verif'], fpga: true, line: false,
    tags: ['FPGA', 'FFT', 'Real-time graphics'],
    about: [
      'A platformer you play with your voice: pitch sets how high you jump, loudness sets how fast you run. Fast-FFT voice analysis, real-time graphics generation and hardware/software game-control logic on an FPGA.',
    ],
    summary: 'A platformer you play with your voice: pitch sets how high you jump, loudness sets how fast you run.',
    notes: {
      rtl: 'A new spectrum is needed only every 64 ms, so the 256-point FFT shares one multiplier. There is no frame buffer: each pixel is computed as the screen draws it.',
      verif: 'The whole design is simulated from the microphone codec to the VGA pins, with complete games played in both control modes.',
      fpga: 'Fast-FFT voice analysis, real-time graphics generation and hardware/software game-control logic on an FPGA.',
    },
    // pictures, each at the stop it belongs to
    figs: {
      verif: { src: 'assets/fig/game-play.webp', w: 400, h: 334, still: 'assets/fig/game-play-still.webp', alt: 'Animation of one round: the character walks and jumps across gaps between grey blocks while two bars below show the loudness and the pitch of the voice in hertz', cap: 'One round, recorded from the VGA pins in simulation: the bars show the loudness and pitch of the voice.' },
      fpga: { src: 'assets/fig/game-board.webp', w: 744, h: 557, alt: 'Photo of a monitor driven by the FPGA board: the round black character stands on a dark block in front of a light blue sky, with gaps between the blocks', cap: 'The game running on the FPGA board, photographed from the monitor.' },
    },
    links: [{ label: 'GitHub', href: gh('voice-controlled-fpga-game') }],
  },
};

// Tools Eric built FOR a stage or a branch: exhibits that stand at that stop.
export const TOOLS = {
  rtl: [
    { name: 'Fast-FIR RTL generator', where: 'Airoha (MediaTek) · 2022', note: 'Spec in, optimized FIR hardware out: the tool picks the optimized Fast-FIR equations and derives synthesizable parameters and coefficients from the input–output spec. >90% less development time, −25% area, −35% power vs. the original IP.', links: [{ label: 'FIR architecture study, NTU (slides, PDF)', href: 'assets/docs/fir-architecture-slides.pdf' }], fig: { src: 'assets/fig/fir-flow.webp', w: 1100, h: 396, alt: 'Concept diagram: an input–output spec goes into the generator, which picks the Fast-FIR equations and derives parameters and coefficients, and synthesizable RTL comes out; against the original IP: over 90% less development time, 25% less area, 35% less power', cap: 'From the input–output spec to synthesizable RTL. Concept drawing made for this site.' } },
  ],
  bist: [
    { name: 'TCAM BIST', where: 'Airoha (MediaTek) · 2024–25', note: 'Built-in self-test for TCAMs, the lookup memories inside network chips, re-architected from a vendor design into 2–3K lines of parameterized RTL (from 10K+). A few parameters set how many TCAMs, of up to two shapes, share one test engine, instead of hand edits for every TCAM size; with registers repipelined onto narrower signals, one engine for eight TCAMs cut BIST area by 80%.', links: [], fig: { src: 'assets/fig/tcam-bist.webp', w: 1100, h: 550, alt: 'Concept diagram: one test engine in 2–3K lines of parameterized RTL drives eight TCAMs of two shapes; BIST area is 80% lower and the RTL went from over 10K lines to 2–3K', cap: 'One parameterized test engine shared by eight TCAMs. Concept drawing made for this site.' } },
  ],
  pnr: [
    { name: 'MBFF optimization', where: 'OpenROAD · Python', note: 'Structure-aware 2/4-bit flip-flop clustering in an end-to-end OpenROAD flow, evaluated on seven designs: TNS better on all seven, by up to 84%; on Ibex v2, 51.5% fewer clock sinks and 37.9% fewer CTS buffers; logical equivalence preserved.', links: [{ label: 'Report (PDF)', href: 'assets/docs/mbff-report.pdf' }], fig: { src: 'assets/fig/mbff.webp', w: 1100, h: 688, alt: 'Two plots of the flip-flops of ibex_v2 across the die: before, single-bit flip-flops in grey; after, 624 multi-bit flip-flops in red among the few single-bit ones left', cap: 'ibex_v2 before and after clustering: 624 multi-bit flip-flops take in 1,622 flip-flop bits.' } },
    { name: 'Macro placement', where: 'CAD Contest Problem D', note: 'Once the macros of a chip have legal positions, there is little room to move them, but they can still turn. This force-directed placer turns each macro toward the pull of its wires: up to 8.3% less total wirelength, with all five official contest cases kept legal, in two to three minutes for designs of over a million components.', links: [{ label: 'GitHub', href: gh('force-directed-macro-placer') }, { label: 'Report (PDF)', href: 'assets/docs/macro-placement-report.pdf' }], fig: { src: 'assets/fig/macro-turn.webp', w: 720, h: 554, still: 'assets/fig/macro-turn-still.webp', alt: 'Animation of a chip seen from above: 64 of its 84 macros, grey blocks with a marked corner around the coloured cells, turn in place one after another while the total wirelength counts down by 8.3%', cap: 'One contest case: 64 of its 84 macros turn in place, and the total wirelength falls by 8.3%.' } },
  ],
  signoff: [
    { name: 'IR-drop predictors', where: 'NTU Laboratory of Dependable Systems', note: 'A full IR-drop analysis has to be repeated after every fix. This small network (PowerNet, 6,833 weights) estimates the drop from maps of the chip, also on chips it has never seen: 0.26 mV mean error on five of them. Building the physics in, that the drop scales with the current, cut the error by 43%. With 20 known positions, network and kriging together are as accurate as kriging alone with 100. Meta-learning (MAML) then fits a new chip with 6–7% less error than ordinary training. An earlier study observed that the voltage drop of one clock cycle can overlap the next and raise its peak, and turned that into features for boosted-tree predictors.', links: [{ label: 'Code and results · GitHub', href: gh('MAML-PowerNet') }, { label: 'Time-related IR-drop study · Report (PDF)', href: 'assets/docs/ir-drop-static-report.pdf' }], fig: { src: 'assets/fig/irdrop-unseen.webp', w: 980, h: 534, alt: 'Two heat maps of IR drop across one chip: the full analysis on the left and the network’s prediction on the right, both with one bright hotspot in the middle; circles mark the supply pads', cap: 'A chip the network has never seen: the full analysis on the left, the prediction on the right.' } },
  ],
};

// What a visitor with ten seconds sees: the first screen and the top of the project list lead with these three chips.
// Each line repeats figures its own card states (a unit test holds it to that); fig is the stop whose picture stands for it.
export const FEATURED = [
  { id: 'bci', fact: 'TSMC 90 nm silicon · 4.15 mW · 95.83% accuracy · IEEE BioCAS 2026', fig: 'tapeout' },
  { id: 'gcn', fact: 'TSMC 0.18 µm tape-out · 100 MHz · 23.9 mW post-layout', fig: 'tapeout' },
  { id: 'attn', fact: 'TSMC 65 nm · two cores, 1.0 GHz and 833 MHz · 0.30 mm² cell area', fig: 'pnr' },
];

export const PERSON = {
  name: 'Eric Chiu',
  role: 'Hardware engineer · architecture → tape-out',
  // the first screen's line of what he works on; the tape-out count is the summary's own (Eric, 2026-12-12: no publication count)
  keywords: ['AI accelerators', 'RTL', 'Verification', 'Physical design', '2 ASIC tape-outs'],
  // the 2026-12-09 one-page résumé's summary, the PDF the site links (Eric, 2026-12-10)
  summary: 'Digital IC design engineer with 1 year of full-time ASIC experience at MediaTek Group and a Qualcomm Modem AI Hardware internship, focused on area/power-efficient, PPA-driven RTL design and microarchitecture for networking and AI accelerator SoCs, from RTL through synthesis, P&R, sign-off, and silicon validation. Achieved 2 ASIC tape-outs.',
  education: [
    { school: 'University of California, San Diego', degree: 'M.S. Computer Engineering', years: 'Sep 2025 – Mar 2027 (expected)', detail: 'GPA 3.83/4.0 (Major 3.96/4.0)' },
    { school: 'National Taiwan University', degree: 'B.S. Electrical Engineering', years: 'Sep 2019 – Jun 2023', detail: 'GPA 3.7/4.0 · Dean’s List' },
  ],
  // newest first within each list; WorldQuant and Tsing Hua are from the master résumé (Eric, 2026-12-26)
  experience: [
    { org: 'Qualcomm', role: 'Modem AI Hardware Engineer Intern', years: 'Jun 2026 – Sep 2026' },
    { org: 'Airoha, MediaTek Group', role: 'Digital IC Design Engineer', years: 'Aug 2024 – Aug 2025' },
    { org: 'Taiwan Semiconductor Research Institute', role: 'Hardware Research Engineer', years: 'Dec 2023 – Aug 2024' },
    { org: 'WorldQuant', role: 'Quantitative Finance Consultant', years: 'Oct 2023 – Apr 2024',
      links: [{ label: 'Super Alpha Competition 2024, 5th place in month 1 (Credly badge)', href: 'https://www.credly.com/badges/299a0f0b-09cd-4b1c-8a0a-e9417be6dc11' }] },
    { org: 'Airoha, MediaTek Group', role: 'Digital IC Design Engineer Intern', years: 'Jul 2022 – Aug 2022' },
  ],
  research: [
    { org: 'System Energy Efficiency Lab (SEELAB), UC San Diego', role: 'Research Assistant, Prof. Tajana Rosing', years: 'Dec 2025 – present' },
    { org: 'College of Semiconductor Research (CoSR), National Tsing Hua University', role: 'Research Assistant', years: 'Jan 2024 – Dec 2024' },
    { org: 'MicroSystem Research Lab, National Taiwan University', role: 'Undergraduate Research Assistant', years: 'Jul 2021 – Aug 2023',
      links: [{ label: 'FloatSD4 accelerator report, English (PDF)', href: 'assets/docs/floatsd4-accelerator-report.pdf' }, { label: 'FloatSD4 MAC & PE report, Chinese (PDF)', href: 'assets/docs/floatsd4-pe-report.pdf' }, { label: 'FloatSD4 on YOLO report, Chinese (PDF)', href: 'assets/docs/floatsd4-yolo-report.pdf' }] },
    { org: 'Laboratory of Dependable Systems, National Taiwan University', role: 'Undergraduate Research Assistant', years: 'Sep 2022 – Jun 2023' },
  ],
  publications: [
    // abbr is the venue badge the text page shows where a publication has no picture; project lends it one
    { abbr: 'BioCAS', project: 'bci', title: 'A 12.08-µJ/Class Energy-Efficient EEGDeep Chip for BCI Applications', venue: 'IEEE Biomedical Circuits and Systems Conference (BioCAS), Oct 2026 · poster', authors: 'Chi-Han Chiu, Chih-Chyau Yang, Hao-Ruei Jiang, Chien-Ming Wu, Chun-Ming Huang',
      links: [{ label: 'Paper (PDF, accepted version · © 2026 IEEE)', href: 'assets/docs/eegdeep-biocas2026.pdf' }] },
    { abbr: 'MRS', title: 'Using Machine Learning to Predict Key Solubility Parameters of Polydimethylsiloxane (PDMS) in Solvents', venue: '2024 MRS Fall Meeting & Exhibit, Boston, Dec 2024 · oral presentation', fig: { src: 'assets/fig/mrs-swelling.webp', w: 960, h: 600, alt: 'Drawing: a solvent molecule goes into a machine learning model, a decision tree, which predicts how much a disc of PDMS swells in it' }, authors: 'Chi-Han Chiu, Yu-Chieh Huang, Zheng-Kun Yu, Sanboh Lee, Chien-Chao Huang' },
    { abbr: 'MRS', title: 'To Improve the Accuracy of Quantitative Metrics for Polystyrene (PS) Crack Patterns Using CNN-Based Deep Learning Models', venue: '2024 MRS Fall Meeting & Exhibit, Boston, Dec 2024', fig: { src: 'assets/fig/mrs-cracks.webp', w: 640, h: 480, alt: 'Cracks branching across a polystyrene plate, seen through a microscope' }, authors: 'Yu-Chieh Huang, Chi-Han Chiu, Chien-Wei Chang, Sanboh Lee, Chien-Chao Huang' },
    { abbr: 'Adv. Sci.', title: 'Solar power can substantially prolong maximum achievable airtime of quadcopter drones', venue: 'Advanced Science 7(20), 2001497, 2020', fig: { src: 'assets/fig/drone-airborne.webp', w: 432, h: 269, alt: 'The solar quadcopter in flight above a line of trees', credit: 'Fig. 2d, CC BY 4.0' }, authors: 'Ching-Fuh Lin, Ta-Jung Lin, Wei-Sheng Liao, Hsiang Lan, Jiun-Yu Lin, Chi-Han Chiu, Aaron Danner',
      links: [{ label: 'Article (DOI)', href: 'https://doi.org/10.1002/advs.202001497' }] },
    { abbr: 'CSPV', title: 'Solar Energy for Long Flight Time of Quadcopters', venue: '14th China SoG Silicon and PV Power Conference (CSPV), 2018', fig: { src: 'assets/fig/drone-first.webp', w: 640, h: 480, alt: 'The first solar quadcopter from above: strips of cut solar cells between and around the four propellers' }, authors: 'Ta-Jung Lin, Hsiang Lan, Wei-Sheng Liao, Chi-Han Chiu, Hong-Jhang Syu, Ching-Fuh Lin' },
    { abbr: 'EU PVSEC', title: 'Solar Hybrid Energy Powering Quadcopter', venue: '35th European Photovoltaic Solar Energy Conference and Exhibition (EU PVSEC), 2018', fig: { src: 'assets/fig/drone-panels.webp', w: 618, h: 463, alt: 'The solar quadcopter on a lawn, with panels of blue solar cells between its four arms' }, authors: 'Ching-Fuh Lin, Hsiang Lan, Ta-Jung Lin, Wei-Sheng Liao, Jiun-Yu Lin, Chi-Han Chiu, Hong-Jhang Syu',
      links: [{ label: 'Paper (DOI)', href: 'https://doi.org/10.4229/35thEUPVSEC20182018-6AO.9.5' }] },
  ],
  now: 'Research Assistant, System Energy Efficiency Lab, UC San Diego',
  // the text page's news list, newest first: each line restates a date and a fact the lists above already hold
  news: [
    { date: 'Oct 2026', text: 'First-author paper on the EEGDeep chip at IEEE BioCAS 2026 (poster).', link: { label: 'Paper', href: 'assets/docs/eegdeep-biocas2026.pdf' } },
    { date: 'Jun 2026', text: 'Started as a Modem AI Hardware Engineer Intern at Qualcomm.' },
    { date: 'Dec 2025', text: 'Joined the System Energy Efficiency Lab (SEELAB) at UC San Diego as a Research Assistant, with Prof. Tajana Rosing.' },
    { date: 'Sep 2025', text: 'Started the M.S. in Computer Engineering at UC San Diego.' },
    { date: 'Dec 2024', text: 'First-author oral presentation at the 2024 MRS Fall Meeting, Boston.' },
    { date: 'Aug 2024', text: 'Joined Airoha, MediaTek Group, as a Digital IC Design Engineer.' },
  ],
  email: 'c8chiu@ucsd.edu',
  linkedin: 'https://www.linkedin.com/in/chi-han-chiu/',
  github: 'https://github.com/inQuitiVe',
  scholar: 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en',
  leetcode: 'https://leetcode.com/u/inqui/',
  resume: 'assets/resume.pdf',
  photo: { src: 'assets/eric.webp', w: 560, h: 700, alt: 'Eric Chiu' },
};

// Work that is not a chip and not a tool for one. Only the text page shows it: the 3D city stays a city of chips.
export const BEYOND = [
  { name: 'Physics-informed neural network for cylinder flow', where: 'Team of four · UC San Diego', color: '#60A7A9',
    summary: 'A network that learns the flow around a cylinder from its equations alone, with no flow data. The second stage of training used to copy data between CPU and GPU at every step. Moving its optimizer (L-BFGS) onto the GPU made it 1.23× faster with 11% less GPU energy.',
    fig: { src: 'assets/fig/pinn-flow.webp', w: 1100, h: 640, alt: 'Speed of a flow around a cylinder in two panels, from the flow solver above and from the network below: the two look alike, with two fast yellow lobes beside the cylinder and a slow dark wake behind it' },
    links: [{ label: 'GitHub', href: gh('ECE228_PINN') }] },
  { name: 'ML Playground', where: 'Two-person project · National Taiwan University', color: '#C9A64D',
    summary: 'Five machine-learning models that run inside the browser: image classification, transfer learning, and hand, body and face tracking. The model comes to the picture, so a live camera needs no upload, and four pictures are enough to teach it a new class without a training run.',
    fig: { src: 'assets/fig/ml-playground.webp', w: 640, h: 440, alt: 'A page of ML Playground: a photo of a hand with 21 detected points joined by lines along its fingers' },
    links: [{ label: 'GitHub', href: gh('wpfinal-jason-eric') }] },
  { name: 'Cross-camera vehicle tracking', where: 'Team of four · wrote the team’s code · AI CUP 2024', color: '#CB7A72',   // his part: Eric, 2026-12-26
    summary: 'The video has so few frames per second that predicting a car’s motion is no longer enough to follow it. So the tracker also goes by looks: a re-identification model, trained on partly erased pictures, knows a car that is half hidden. With a YOLOv8 detector and a tuned threshold, the score on the training set rose from 1.17 to 1.48.',
    fig: { src: 'assets/fig/aicup-tracking.webp', w: 1100, h: 690, alt: 'A drawing of three vehicles in one frame and the next. Matched by position alone, their numbers change from one vehicle to another; matched by looks as well, each vehicle keeps its number' },
    links: [{ label: 'GitHub', href: 'https://github.com/oscar-shih/AICUP-2024---MCMOT' }] },
  { name: 'Patent translation with a glossary', where: 'Team of three · National Taiwan University', color: '#7398C6',
    summary: 'In a patent each term needs one fixed translation, and a model stumbles on terms it has never seen. Here the user’s glossary decides: a term becomes a token before translation and returns as the chosen wording after it. Trained on semiconductor patents only, the English-to-Chinese model also gains in three other fields, by up to 8.3 BLEU points in medicine.',
    fig: { src: 'assets/fig/term-translation.webp', w: 1100, h: 690, alt: 'Top: two terms of a patent, “base portion” and “first cleaning portion”, as translated after usual fine-tuning and with the glossary, which gives the wording of the patent. Bottom: BLEU without and with the glossary, 45.3 and 48.5 for semiconductors, 27.0 and 35.2 for medicine, 33.5 and 37.8 for chemistry, 29.6 and 35.2 for engines' } },
  { name: 'Finding a pickleball in blurred video', where: 'Team of three · UC San Diego', color: '#A9A75D',
    summary: 'A fast ball leaves a streak in the picture, and a detector can miss it. Two classical methods, Wiener and Richardson–Lucy deconvolution, sharpen the streak, so that a missed ball can be found. Detecting on the original and the restored frame together found 14 balls in 35 new frames, against 11 with the original alone.',
    fig: { src: 'assets/fig/pickleball-deblur.webp', w: 1100, h: 560, alt: 'The same blurred yellow ball twice: missed by the detector in the original frame, found after the Wiener filter' },
    links: [{ label: 'GitHub', href: 'https://github.com/YuShuRChen/ECE-253' }] },
  { name: 'Reflecting surface on a drone', where: 'Team of three · integration · UC San Diego', color: '#7F7B9C',   // his part: Eric, 2026-12-26
    summary: 'After a disaster, a drone can carry a surface that reflects a radio signal to people behind rubble. Its speed shifts the phase at every element of the surface (the Doppler effect), so the reflections stop adding up. In simulation at 240 GHz, correcting each phase with only three bits comes within 0.2 dB of exact control, so light hardware is enough.',
    fig: { src: 'assets/fig/ris-phase.webp', w: 1100, h: 640, alt: 'Signal lost against exact phase control: 7.1 dB with 1-bit phases, 0.8 dB with 2-bit phases and 0.2 dB with 3-bit phases' } },
];
