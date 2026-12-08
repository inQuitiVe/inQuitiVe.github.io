// SPIKE — all site content lives in this one file.
// Stage notes that are not in the résumé are left out on purpose; the card shows a "to write" placeholder.

export const STATIONS = [
  {
    id: 'arch', n: 1, short: 'ARCH', name: 'Architecture', color: '#4C7DD9', pos: [-18, -20],
    question: 'What should this chip be?',
    lay: 'Before any hardware exists, decide what the chip computes, how data moves through it, and how fast and power-hungry it will be. These decisions are the cheapest to change now and the most expensive to change later.',
  },
  {
    id: 'rtl', n: 2, short: 'RTL', name: 'RTL / HLS', color: '#2F9FA8', pos: [-2, -20],
    question: 'How do you write a circuit down?',
    lay: 'The circuit is written as code (Verilog / SystemVerilog, or C++ through high-level synthesis). This description is the blueprint every later step follows.',
  },
  {
    id: 'verif', n: 3, short: 'VERIF', name: 'Verification', color: '#3FA66B', pos: [14, -20],
    question: 'Does it actually work?',
    lay: 'Simulate the design against huge numbers of inputs to prove it does exactly what the spec says. A bug caught here costs minutes; after tape-out it costs a new chip.',
  },
  {
    id: 'syn', n: 4, short: 'SYN', name: 'Synthesis', color: '#8DA62F', pos: [14, 2],
    question: 'Which real gates build it?',
    lay: 'A tool translates the code into a netlist of real logic gates from the foundry’s cell library, trading off speed, area and power.',
  },
  {
    id: 'pnr', n: 5, short: 'PnR', name: 'Place & Route', color: '#E09A2B', pos: [-2, 2],
    question: 'Where does every gate go?',
    lay: 'Place every gate on the silicon floorplan, build the clock tree, and route the metal wires that connect them.',
  },
  {
    id: 'signoff', n: 6, short: 'SIGN-OFF', name: 'Sign-off', color: '#DB6A3D', pos: [-18, 2],
    question: 'Is it safe to manufacture?',
    lay: 'Final exams before manufacturing: timing, power, IR drop and design-rule checks. Nothing goes to the fab without passing.',
  },
  {
    id: 'tapeout', n: 7, short: 'TAPE-OUT', name: 'Tape-out', color: '#C9A227', pos: [-2, 24],
    question: 'Ship it to the fab.',
    lay: 'The finished layout is sent to the foundry. Weeks later, the design comes back as a real chip.',
  },
];

const ALL = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout'];

// Chips / designs = lanes that run along the road through every stage they touched.
export const PROJECTS = {
  bci: {
    name: 'EEG / BCI biochip', where: 'Taiwan Semiconductor Research Institute · 2023–24', color: '#D6336C',
    lane: ALL, fpga: true,
    summary: 'A low-power chip that reads brain signals (EEG) for brain–computer interfaces.',
    notes: {
      arch: 'Cut 60 EEG channels down to 2 with <2% accuracy loss, and reordered AI-model layers to minimize hardware computation.',
      tapeout: 'Taped out in TSMC 90 nm: 30× speedup and 10× power efficiency. The EEG motion-detection system was adopted by multiple labs.',
    },
    links: [{ label: 'IEEE BioCAS paper', href: '#' }, { label: 'IEEE TVLSI (under review)', href: '#' }],
  },
  gcn: {
    name: 'Sparse GCN accelerator', where: 'ASIC tape-out project', color: '#1098AD',
    lane: ALL,
    summary: 'A chip that runs graph neural networks quickly on sparse, mostly-empty graph data.',
    notes: {
      arch: 'CSR sparse encoding and a scheduler built for low-density graphs.',
      tapeout: 'Taped out; 20× performance on low-density citation-graph data.',
    },
  },
  attn: {
    name: 'Dual-core attention accelerator', where: 'TSMC 65 nm', color: '#7048E8',
    lane: ['arch', 'rtl', 'verif', 'syn', 'pnr'],
    summary: 'Hardware for the attention step inside Transformer models, with two cores working asynchronously.',
    notes: {
      arch: 'Sparsity-aware SFP engine that skips sparse Softmax work; unified 4-command control interface with mode-driven dataflow.',
      rtl: 'Dual-core asynchronous design with deterministic memory locking.',
      verif: 'Built a verification shell with its own instruction set; 500+ randomized patterns run across RTL, gate-level and post-PnR simulation.',
    },
    links: [{ label: 'GitHub', href: '#' }],
  },
  demod: {
    name: 'Maximum-likelihood demodulator', where: 'Course project', color: '#F08C00',
    lane: ['arch', 'rtl', 'verif', 'syn', 'pnr'],
    summary: 'A wireless-receiver block taken from software simulation all the way through place & route.',
    notes: {
      pnr: 'Carried through place & route; 6th-highest performance in the class.',
    },
  },
  genesys: {
    name: 'GeneSys NPU (systolic–vector)', where: 'Project', color: '#2F9E44',
    lane: ['arch', 'rtl', 'verif'], fpga: true,
    summary: 'A neural-network processor that mixes a systolic array and vector (SIMD) units in one compute fabric.',
    notes: {
      arch: 'Co-designed a reconfigurable systolic–vector architecture: weight-stationary GEMM and SIMD sharing one fabric, with multiple precision modes.',
      rtl: 'Extended the end-to-end GeneSys hardware–software stack: RTL and compiler integration.',
      verif: 'Automated verification of untiled, batched and multi-tile workloads, then FPGA deployment.',
    },
  },
  dpsa: {
    name: 'Dual-precision systolic array', where: 'Project', color: '#5C7CFA',
    lane: ['arch', 'rtl'],
    summary: 'A configurable matrix-multiply engine for 2- and 4-bit neural networks.',
    notes: {
      arch: 'Output- and weight-stationary dataflows; fused Conv-BN, activations and max-pool into the pipeline (+4.3% end-to-end efficiency).',
      rtl: 'Fully parameterized RTL with 2/4-bit precision and scalable tiling.',
    },
    links: [{ label: 'GitHub', href: '#' }],
  },
  cnn: {
    name: 'Multiplier-less CNN accelerator', where: 'NTU MicroSystem Lab', color: '#868E96',
    lane: ['arch'],
    summary: 'A CNN accelerator for YOLO-style object detection that needs no multipliers.',
    notes: {
      arch: 'CSR sparsity encoding and quantization: 70% less memory bandwidth and parameters with <1% accuracy loss.',
    },
  },
  packet: {
    name: 'Packet traffic admission module', where: 'Airoha (MediaTek) · 2024–25', color: '#AE3EC9',
    lane: ['rtl'],
    summary: 'The block in a network gateway chip that decides which packets get in, and when.',
    notes: {
      rtl: 'Modular RTL for gateway SoCs supporting IEEE 802.3x / 802.1Qbb / 802.1Qau flow control, meeting throughput and packet-loss targets across product generations.',
    },
  },
  mips: {
    name: 'Single-cycle MIPS CPU', where: 'Project', color: '#495057',
    lane: ['rtl'],
    summary: 'A classic processor, built from scratch.',
    notes: { rtl: 'Single-cycle MIPS processor in RTL.' },
  },
};

// Tools Eric built FOR a stage = machines that sit at that station.
export const TOOLS = {
  arch: [
    { name: 'TriOpt', where: 'Qualcomm · 2026', note: 'Hardware-aware design-space exploration for Qualcomm’s AI accelerator. In the production firmware flow: −40% cycles and −30% power on an attention-projection case study.' },
    { name: 'CIM DSE framework', where: 'UCSD SEELAB', note: 'Full-stack compute-in-memory exploration including physical-design feasibility; 176.5 mW minimum power and 7.99 µs latency at 300 MHz.' },
    { name: 'Trails', where: 'UCSD SEELAB', note: 'Mapping-agnostic CIM evaluation with data-access bounds; up to 208× tighter bounds than prior work.' },
  ],
  rtl: [
    { name: 'Fast-FIR RTL generator', where: 'Airoha (MediaTek) · 2022', note: 'Spec in, optimized FIR hardware out: >90% less development time, −25% area, −35% power vs. the original IP.' },
    { name: 'Memory-selection & BIST generator', where: 'Airoha (MediaTek) · 2024–25', note: 'Spec-driven across hundreds of production memories: −20% memory area, −90% engineering effort. Presented to 100+ engineers.' },
  ],
  pnr: [
    { name: 'MBFF optimization', where: 'OpenROAD · Python', note: 'Structure-aware multi-bit flip-flop clustering: 51.5% fewer clock sinks, 37.9% fewer CTS buffers, 80.5% better TNS.' },
    { name: 'Macro placement', where: 'CAD Contest Problem D', note: 'Force-directed macro placement minimizing wirelength; passes all contest benchmarks.' },
  ],
  signoff: [
    { name: 'IR-drop predictors', where: 'NTU Dependable Systems Lab', note: 'Static: ensemble model >400× faster than conventional EDA analysis. Dynamic: meta-learned CNN that generalizes across designs.' },
  ],
};
