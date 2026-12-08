// All site content lives in this file. Numbers come only from Eric's résumé.

export const STATIONS = [
  {
    id: 'arch', n: 1, short: 'ARCH', abbr: 'ARCH', name: 'Architecture', color: '#4C7DD9', pos: [-18, -20],
    question: 'What should this chip be?',
    lay: 'Before any hardware exists, decide what the chip computes, how data moves through it, and how fast and power-hungry it will be. These decisions are the cheapest to change now and the most expensive to change later.',
  },
  {
    id: 'rtl', n: 2, short: 'RTL', abbr: 'RTL', name: 'RTL / HLS', color: '#2F9FA8', pos: [-2, -20],
    question: 'How do you write a circuit down?',
    lay: 'The circuit is written as code (Verilog / SystemVerilog, or C++ through high-level synthesis). This description is the blueprint every later step follows.',
  },
  {
    id: 'verif', n: 3, short: 'VERIF', abbr: 'VERIF', name: 'Verification', color: '#2F9E6B', pos: [14, -20],
    question: 'Does it actually work?',
    lay: 'Simulate the design against huge numbers of inputs to prove it does exactly what the spec says. A bug caught here costs minutes; after tape-out it costs a new chip.',
  },
  {
    id: 'syn', n: 4, short: 'SYN', abbr: 'SYN', name: 'Synthesis', color: '#7F9A22', pos: [10, 2],
    question: 'Which real gates build it?',
    lay: 'A tool translates the code into a netlist of real logic gates from the foundry’s cell library, trading off speed, area and power.',
  },
  {
    id: 'pnr', n: 5, short: 'PnR', abbr: 'PnR', name: 'Place & Route', color: '#D98A1C', pos: [-14, 2],
    question: 'Where does every gate go?',
    lay: 'Place every gate on the silicon floorplan, build the clock tree, and route the metal wires that connect them.',
  },
  {
    id: 'signoff', n: 6, short: 'SIGN-OFF', abbr: 'S/O', name: 'Sign-off', color: '#D0623A', pos: [-2, 24],
    question: 'Is it safe to manufacture?',
    lay: 'The final exams before manufacturing: timing, power, IR drop and design rules. Nothing goes to the fab without passing.',
  },
  {
    id: 'tapeout', n: 7, short: 'TAPE-OUT', abbr: 'T/O', name: 'Tape-out', color: '#B8901E', pos: [26, 24],
    question: 'Ship it to the fab.',
    lay: 'The finished layout is sent to the foundry. Weeks later, the design comes back as a real chip.',
  },
];

// Short branches off the main road, not extra stages: each leaves the road just after the stage it belongs to.
export const SPURS = [
  {
    id: 'auto', n: null, short: 'AUTO', abbr: 'AUTO', name: 'Automation tools', color: '#8A6F4E', from: 'arch', pos: [-9.5, -30],
    question: 'Why do the same step by hand twice?',
    lay: 'Many steps in chip design repeat for every block and every project. A tool that does the step straight from a spec saves weeks, and removes the mistakes people make doing it by hand.',
  },
  {
    id: 'bist', n: null, short: 'BIST', abbr: 'BIST', name: 'Built-in self-test', color: '#5A6C8C', from: 'rtl', pos: [5.5, -30],
    question: 'Can the chip test itself?',
    lay: 'Small test circuits are built in next to the chip’s memories, so every chip that leaves the factory can check its own memories and report a faulty one.',
  },
  {
    id: 'fpga', n: null, short: 'FPGA', abbr: 'FPGA', name: 'FPGA prototype', color: '#2E7D4F', from: 'verif', pos: [21, -30],
    question: 'Can we try it before we build it?',
    lay: 'Run the design on a reprogrammable chip first, so it can be tested for real before tape-out.',
  },
];
// Every stop a visitor can stand at: the seven stages, then the branches.
export const STOPS = [...STATIONS, ...SPURS];

const ALL = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout'];
const gh = repo => `https://github.com/inQuitiVe/${repo}`;

// Chips and designs: drawn as lanes along the road through every stage they touched.
export const PROJECTS = {
  bci: {
    name: 'EEG / BCI biochip', where: 'Taiwan Semiconductor Research Institute · 2023–24', color: '#D6336C',
    lane: ALL, fpga: true,
    summary: 'A low-power chip that reads brain signals (EEG) for brain–computer interfaces.',
    notes: {
      arch: 'Cut 60 EEG channels down to 2 with <2% accuracy loss, and reordered AI-model layers to minimize hardware computation.',
      fpga: 'Mapped the algorithms to a Xilinx KC705 FPGA before tape-out.',
      tapeout: 'Taped out in TSMC 90 nm: 30× speedup and 10× power efficiency. The EEG motion-detection system was adopted by multiple labs; first-author paper at IEEE BioCAS.',
    },
    links: [],
  },
  gcn: {
    name: 'Sparse GCN accelerator', where: 'ASIC tape-out project', color: '#0B7285',
    lane: ALL, fpga: false,
    summary: 'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data.',
    notes: {
      arch: 'CSR sparse encoding and a scheduler built for low-density graphs.',
      tapeout: 'Taped out; 20× performance on low-density citation-graph data.',
    },
    links: [],
  },
  attn: {
    name: 'Dual-core attention accelerator', where: 'TSMC 65 nm', color: '#7048E8',
    lane: ['arch', 'rtl', 'verif', 'syn', 'pnr'], fpga: false,
    summary: 'Hardware for the attention step inside Transformer models, with two cores working asynchronously.',
    notes: {
      arch: 'Sparsity-aware SFP engine that skips sparse Softmax work; unified 4-command control interface with mode-driven dataflow.',
      rtl: 'Dual-core asynchronous design with deterministic memory locking.',
      verif: 'Built a verification shell with its own instruction set; 500+ randomized patterns run across RTL, gate-level and post-PnR simulation.',
    },
    links: [{ label: 'GitHub', href: 'https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator' }],
  },
  demod: {
    name: 'Maximum-likelihood demodulator', where: 'Course project', color: '#862E9C',
    lane: ['arch', 'rtl', 'verif', 'syn', 'pnr'], fpga: false,
    summary: 'A wireless-receiver block taken from software simulation all the way through place & route.',
    notes: {
      pnr: 'Carried through place & route; 6th-highest performance in the class.',
    },
    links: [],
  },
  genesys: {
    name: 'GeneSys NPU (systolic–vector)', where: 'Project', color: '#2F9E44',
    lane: ['arch', 'rtl', 'verif'], fpga: true,
    summary: 'A neural-network processor that mixes a systolic array and vector (SIMD) units in one compute fabric.',
    notes: {
      arch: 'Co-designed a reconfigurable systolic–vector architecture: weight-stationary GEMM and SIMD sharing one fabric, with multiple precision modes.',
      rtl: 'Extended the end-to-end GeneSys hardware–software stack: RTL and compiler integration.',
      verif: 'Automated verification of untiled, batched and multi-tile workloads.',
      fpga: 'Deployed on FPGA to validate untiled, batched and multi-tile workloads.',
    },
    links: [],
  },
  dpsa: {
    name: 'Dual-precision systolic array', where: 'Project', color: '#5C7CFA',
    lane: ['arch', 'rtl'], fpga: false,
    summary: 'A configurable matrix-multiply engine for 2- and 4-bit neural networks.',
    notes: {
      arch: 'Output- and weight-stationary dataflows; fused Conv-BN, activations and max-pool into the pipeline (+4.3% end-to-end efficiency).',
      rtl: 'Fully parameterized RTL with 2/4-bit precision and scalable tiling.',
    },
    links: [{ label: 'GitHub', href: gh('ECE284-Final-VLSI-Scream') }],
  },
  cnn: {
    name: 'Multiplier-less CNN accelerator', where: 'NTU MicroSystem Research Lab', color: '#868E96',
    lane: ['arch'], fpga: false,
    summary: 'A CNN accelerator for YOLO-style object detection that needs no multipliers.',
    notes: {
      arch: 'CSR sparsity encoding and quantization: 70% less memory bandwidth and parameters with <1% accuracy loss.',
    },
    links: [{ label: 'GitHub', href: gh('YOLOv5_SD4Quant') }],
  },
  packet: {
    name: 'Packet traffic admission module', where: 'Airoha (MediaTek) · 2024–25', color: '#AE3EC9',
    lane: ['rtl'], fpga: false,
    summary: 'The block in a network gateway chip that decides which packets get in, and when.',
    notes: {
      rtl: 'Modular RTL for gateway SoCs supporting IEEE 802.3x / 802.1Qbb / 802.1Qau flow control, meeting throughput and packet-loss targets across product generations.',
    },
    links: [],
  },
  mips: {
    name: 'Single-cycle MIPS CPU', where: 'Project', color: '#495057',
    lane: ['rtl'], fpga: false,
    summary: 'A classic processor, built from scratch.',
    notes: { rtl: 'Single-cycle MIPS processor in RTL.' },
    links: [],
  },
  'fpga-game': {
    name: 'Voice-controlled FPGA parkour game', where: 'Project', color: '#F08C00',
    lane: [], fpga: true,
    summary: 'A platformer you play with your voice: pitch sets how high you jump, loudness sets how fast you run.',
    notes: {
      fpga: 'Fast-FFT voice analysis, real-time graphics generation and hardware/software game-control logic on an FPGA.',
    },
    links: [{ label: 'GitHub', href: gh('DCLAB-Final') }],
  },
};

// Tools Eric built FOR a stage or a branch: exhibits that stand at that stop.
export const TOOLS = {
  arch: [
    { name: 'TriOpt', where: 'Qualcomm · 2026', note: 'Hardware-aware design-space exploration for Qualcomm’s AI accelerator. In the production firmware flow: −40% cycles and −30% power on an attention-projection case study.', links: [] },
    { name: 'CIM DSE framework', where: 'UCSD SEELAB', note: 'Full-stack compute-in-memory exploration including physical-design feasibility; 176.5 mW minimum power and 7.99 µs latency at 300 MHz.', links: [{ label: 'GitHub', href: gh('Full-Stack-Accelerator-Optimization') }] },
    { name: 'Trails', where: 'UCSD SEELAB', note: 'Mapping-agnostic CIM evaluation with data-access bounds; up to 208× tighter bounds than prior work.', links: [] },
  ],
  rtl: [
    { name: 'Fast-FIR RTL generator', where: 'Airoha (MediaTek) · 2022', note: 'Spec in, optimized FIR hardware out: >90% less development time, −25% area, −35% power vs. the original IP.', links: [] },
  ],
  auto: [
    { name: 'Memory-selection tool', where: 'Airoha (MediaTek) · 2024–25', note: 'Reads the spec and picks the memory for every instance. One spec-driven tool together with the BIST generator: −20% total memory area and −90% engineering effort across hundreds of production memories. Presented to 100+ engineers.', links: [] },
    { name: 'Architecture design-space exploration & visualizer', where: 'Qualcomm · UCSD SEELAB', note: 'Sweeps the architecture choices automatically and shows the trade-offs, instead of sizing a design by hand. The engines behind TriOpt and the CIM DSE framework; their results are at 01 Architecture.', links: [] },
  ],
  bist: [
    { name: 'BIST generator', where: 'Airoha (MediaTek) · 2024–25', note: 'Generates the self-test logic for every memory straight from the spec. One spec-driven tool together with memory selection: −20% total memory area and −90% engineering effort across hundreds of production memories. Presented to 100+ engineers.', links: [] },
  ],
  pnr: [
    { name: 'MBFF optimization', where: 'OpenROAD · Python', note: 'Structure-aware multi-bit flip-flop clustering: 51.5% fewer clock sinks, 37.9% fewer CTS buffers, 80.5% better TNS.', links: [] },
    { name: 'Macro placement', where: 'CAD Contest Problem D', note: 'Force-directed macro placement minimizing wirelength; validated on all contest benchmarks.', links: [{ label: 'GitHub', href: gh('111-2_EDAFinal') }] },
  ],
  signoff: [
    { name: 'IR-drop predictors', where: 'NTU Laboratory of Dependable Systems', note: 'Static: an ensemble model more than 400× faster than conventional EDA analysis. Dynamic: a meta-learned CNN that generalizes across designs.', links: [{ label: 'Dynamic predictor · GitHub', href: gh('MAML-PowerNet') }] },
  ],
};

export const PERSON = {
  name: 'Eric Chiu',
  role: 'Hardware engineer · architecture → tape-out',
  summary: 'Hardware engineer with 4 internships, 6 research lab experiences, and 1 year of full-time industry experience at organizations including Qualcomm and MediaTek. Skilled in digital IC design, computer architecture, and performance modeling, spanning algorithm development, HW/SW co-design, and RTL implementation. Achieved 2 ASIC tape-outs and 7 publications (2 first-author).',
  education: [
    { school: 'University of California, San Diego', degree: 'M.S. Computer Engineering', years: 'Sep 2025 – Dec 2026 (expected)' },
    { school: 'National Taiwan University', degree: 'B.S. Electrical Engineering', years: 'Sep 2019 – Jun 2023' },
  ],
  now: 'Research Assistant, System Energy Efficiency Lab, UC San Diego',
  email: 'c8chiu@ucsd.edu',
  linkedin: 'https://www.linkedin.com/in/chi-han-chiu/',
  github: 'https://github.com/inQuitiVe',
  scholar: 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en',
  resume: 'assets/resume.pdf',
};
