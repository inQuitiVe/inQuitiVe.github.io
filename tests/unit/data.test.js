import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START, STATIONS, SPURS, STOPS, PROJECTS, TOOLS, PERSON } from '../../site/data.js';
import { existsSync, statSync } from 'node:fs';
import { deltaE76, chroma, lightness } from './color.js';

const ALL = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout'];
// Eric, 2026-12-15: BCI, GCN and the demodulator make no Verification stop; nothing they did there was verification
const TAPED = ALL.filter(s => s !== 'verif');
const LANES = {
  bci: TAPED, gcn: TAPED, attn: ALL.slice(1, 5), demod: ['rtl', 'syn', 'pnr'], genesys: ALL.slice(0, 3),
  croc: ALL.slice(1, 5), viterbi: ALL.slice(1, 5),
  // Eric, 2026-12-26: the update list from the rewritten repositories: a stop for each stage a repository or report shows work at
  dpsa: ['arch', 'rtl', 'verif', 'pnr'], cnn: ALL.slice(0, 4), packet: ['arch', 'rtl'], triopt: ['arch'], 'cim-estimator': ['arch'],
  hdnn: ALL.slice(0, 4), mbist: ['rtl', 'verif'], 'fpga-game': ['rtl', 'verif'],
};
// the three projects with a stop at the FPGA branch
const FPGA = ['bci', 'dpsa', 'fpga-game'];

test('seven stations in flow order', () => {
  assert.deepEqual(STATIONS.map(s => s.id), ALL);
  assert.deepEqual(STATIONS.map(s => s.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(STATIONS.map(s => s.abbr), ['ARCH', 'RTL', 'VERIF', 'SYN', 'PnR', 'S/O', 'T/O']);
  assert.deepEqual(STATIONS.map(s => s.pos), [[-17, -20], [8, -20], [12, 8.5], [-12, 8.5], [-18, 27.5], [0, 27.5], [22, 27.5]]); // rows of 2, 2 and 3
});

test('three branches, each on the row of the stage it leaves', () => {
  assert.deepEqual(SPURS.map(s => [s.id, s.from, s.n]), [['auto', 'arch', null], ['bist', 'rtl', null], ['fpga', 'verif', null]]);
  assert.deepEqual(SPURS.map(s => s.pos), [[-4, -26], [20, -26], [0, 0]]);
  assert.deepEqual(STOPS.map(s => s.id), ['start', ...ALL, 'auto', 'bist', 'fpga']);
});

test('the walk begins at a start station that stands for About', () => {
  assert.equal(STOPS[0], START);
  assert.deepEqual([START.id, START.n, START.short, START.name, START.pos], ['start', null, 'START', 'About me', [-36, -3]]);
  assert.ok(START.question && START.color);
  assert.equal(STATIONS.includes(START), false);   // not an eighth stage: the flow is still 01 to 07
});

test('station accents match spec §7', () => assert.deepEqual(
  STOPS.map(s => s.color.toUpperCase()),
  ['#A06E7D', '#7398C6', '#60A7A9', '#8DB285', '#A9A75D', '#E19C6F', '#CB7A72', '#C9A64D', '#A48B72', '#7F7B9C', '#52886F']));

test('the palette is Morandi: every stage and project colour is a greyed mid-tone, never a vivid primary', () => {
  for (const [name, c] of [...STOPS.map(s => [s.id, s.color]), ...Object.entries(PROJECTS).map(([id, p]) => [id, p.color])]) {
    assert.ok(chroma(c) <= 52, `${name} ${c}: chroma ${chroma(c).toFixed(1)}`);
    assert.ok(lightness(c) >= 35 && lightness(c) <= 90, `${name} ${c}: lightness ${lightness(c).toFixed(1)}`);
  }
});

test('the palette is muted, not washed out: the stage colours keep some body', () => {
  const mean = STOPS.reduce((s, st) => s + chroma(st.color), 0) / STOPS.length;
  assert.ok(mean >= 29, `mean chroma ${mean.toFixed(1)}`);
});

test('lanes match spec §5.2', () => {
  assert.deepEqual(Object.keys(PROJECTS), Object.keys(LANES));
  for (const [id, lane] of Object.entries(LANES)) assert.deepEqual(PROJECTS[id].lane, lane, id);
  for (const id in PROJECTS) assert.equal(PROJECTS[id].fpga, FPGA.includes(id), id);
  // the four tools stop at the automation branch; the memory tool goes on to the self-test branch
  for (const id in PROJECTS) assert.equal(PROJECTS[id].auto === true, ['triopt', 'cim-estimator', 'hdnn', 'mbist'].includes(id), `${id}.auto`);
  for (const id in PROJECTS) assert.equal(PROJECTS[id].bist === true, id === 'mbist', `${id}.bist`);
});

test('notes only on stages the project touched', () => {
  for (const [id, p] of Object.entries(PROJECTS))
    for (const k of Object.keys(p.notes)) assert.ok(p.lane.includes(k) || p[k] === true, `${id}.${k}`);
});

test('tools match spec §5.3', () => assert.deepEqual(
  Object.fromEntries(Object.entries(TOOLS).map(([k, v]) => [k, v.map(t => t.name)])),
  {
    rtl: ['Fast-FIR RTL generator'],
    bist: ['TCAM BIST'],
    pnr: ['MBFF optimization', 'Macro placement'],
    signoff: ['IR-drop predictors'],
  }));

// Eric, 2026-12-08: the estimator and the exploration framework are one project (the CIM estimator), and the explorer and visualizer at
// Qualcomm are both TriOpt, so each has a space of its own: ARCH, then the automation branch. TriOpt
// names the multi-fidelity optimization that trades the estimators' fidelity against their evaluation time.
test('TriOpt and the CIM estimator are tool projects on the left of the road, each telling its two stops', () => {
  const { triopt, 'cim-estimator': estimator } = PROJECTS;
  for (const p of [triopt, estimator]) { assert.equal(p.kind, 'tool'); assert.equal(p.side, 'left'); assert.deepEqual(Object.keys(p.notes), ['arch', 'auto']); assert.ok(p.summary.length > 40); }
  assert.equal(triopt.name, 'TriOpt'); assert.equal(triopt.where, 'Qualcomm · 2026');
  // the 2026-12-12 résumé: a cross-layer DSE framework for the Modem AI accelerator; energy is modeled, and set against production code
  assert.match(triopt.notes.arch, /cross-layer design-space exploration framework for Qualcomm’s Modem AI accelerator/);
  assert.match(triopt.notes.arch, /tiling, DMA\/compute overlap and residency, and per-core TCM mapping/);
  assert.match(triopt.notes.arch, /O\(1\) closed-form cycle model/);
  assert.match(triopt.notes.arch, /−40% cycles and −30% modeled energy against production code/);
  assert.match(triopt.notes.arch, /memory swizzling before RTL/);
  assert.match(triopt.notes.auto, /three-layer optimization/);
  assert.match(triopt.notes.auto, /design knobs/);
  assert.match(triopt.notes.auto, /[Mm]ulti-fidelity optimization.*fidelity.*evaluation time/);
  assert.match(triopt.notes.auto, /visualizer.*input pattern.*knob/);
  assert.equal(estimator.name, 'CIM estimator'); assert.equal(estimator.where, 'UCSD SEELAB · 2025–');
  // Eric, 2026-12-26: speed and accuracy as the journal draft has them, against a CiMLoop mapping search
  assert.match(estimator.notes.arch, /the memory link, the lanes from buffer to macro, and the macros themselves/);
  assert.match(estimator.notes.arch, /0\.05 s instead of 141 s for a CiMLoop mapping search \(2,818× faster\)/);
  assert.match(estimator.notes.arch, /total latency within 10% of the search over 16 workload–macro pairs/);
  assert.match(estimator.notes.auto, /four published macros at once: 15,000 candidates/);
  assert.match(estimator.summary, /Co-first author of the DATE 2027 submission/);
  for (const t of Object.values(TOOLS).flat()) assert.doesNotMatch(t.name, /TriOpt|CIM estimator|FastCIM|Three-layer/);
  assert.equal(TOOLS.auto, undefined);
});

// Eric, 2026-12-26: what was a line under Architecture's tools (the CIM DSE framework) is a project with a page of its own
test('the HDnn-PIM exploration flow is a project, no longer a tool of the Architecture stage', () => {
  const h = PROJECTS.hdnn;
  assert.equal(h.name, 'HDnn-PIM exploration flow'); assert.equal(h.kind, 'tool'); assert.equal(h.line, false);
  assert.deepEqual(Object.keys(h.notes).sort(), ['arch', 'auto', 'rtl', 'syn', 'verif']);
  assert.match(h.notes.arch, /from 0\.393 to 0\.208 mm² and from 281 to 155 nJ per inference, at the same cycle count/);
  assert.match(h.notes.syn, /TSMC 40 nm.*300 MHz/); assert.match(h.notes.auto, /measured 38 designs/);
  assert.equal(TOOLS.arch, undefined);
});

test('links match spec §5.4', () => {
  const gh = r => `https://github.com/inQuitiVe/${r}`;
  const got = {};
  for (const [id, p] of Object.entries(PROJECTS)) if (p.links.length) got[id] = p.links.map(l => l.href);
  for (const list of Object.values(TOOLS)) for (const t of list) if (t.links.length) got[t.name] = t.links.map(l => l.href);
  assert.deepEqual(got, {
    attn: ['https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator'],
    // the team's final report; the team's repository, under his teammate's account, is private, so a visitor's click gave a 404
    demod: ['assets/docs/ml-demodulator-report.pdf'],
    dpsa: [gh('ECE284-Final-VLSI-Scream')], 'fpga-game': [gh('voice-controlled-fpga-game')],
    hdnn: [gh('Full-Stack-Accelerator-Optimization')], 'Macro placement': [gh('force-directed-macro-placer'), 'assets/docs/macro-placement-report.pdf'],
    // Eric, 2026-12-26: the repository's results replace the 2023 report on the same network, so that report is not linked
    'IR-drop predictors': [gh('MAML-PowerNet'), 'assets/docs/ir-drop-static-report.pdf'],
    'Fast-FIR RTL generator': ['assets/docs/fir-architecture-slides.pdf'],
    // Eric, 2026-12-08: his own paper and reports, kept in the site, and the Viterbi decoder's repository
    bci: ['assets/docs/eegdeep-biocas2026.pdf'],
    // Eric, 2026-12-09: the English report written from the team's design-report draft, checked against it
    gcn: [gh('sparse-gcn-accelerator'), 'assets/docs/gcn-accelerator-report.pdf'],
    croc: ['assets/docs/croc-riscv-report.pdf'], viterbi: [gh('Viterbi_Decoder')],
    // Eric, 2026-12-24: the lab's entry links to the interactive site, not to the paper
    'cim-estimator': ['https://inquitive.github.io/cim-playground/'],
    'MBFF optimization': ['assets/docs/mbff-report.pdf'],
    // the two FloatSD4 reports are this project's own write-ups: at its card as well as under the lab in About
    cnn: [gh('floatsd4-yolo'), 'assets/docs/floatsd4-accelerator-report.pdf', 'assets/docs/floatsd4-pe-report.pdf', 'assets/docs/floatsd4-yolo-report.pdf'],
  });
});

test('every link is a web address or a PDF that is in the site', () => {
  const links = [...Object.values(PROJECTS), ...Object.values(TOOLS).flat(), ...PERSON.experience, ...PERSON.research, ...PERSON.publications].flatMap(p => p.links ?? []);
  // Eric, 2026-12-08: his two NTU special-project reports, with student IDs and e-mails taken out, under the lab he did them in;
  // 2026-12-09: the English rewrite that merges them goes first
  assert.deepEqual(PERSON.research.map(r => (r.links ?? []).map(l => l.href)),
    [[], [], ['assets/docs/floatsd4-accelerator-report.pdf', 'assets/docs/floatsd4-pe-report.pdf', 'assets/docs/floatsd4-yolo-report.pdf'], []]);
  // Eric, 2026-12-26: the badge WorldQuant issued him on Credly, named as the badge names it ("SAC 2024_Month 1_5th Place")
  assert.deepEqual(PERSON.experience.flatMap(r => (r.links ?? []).map(l => [r.org, l.href])), [['WorldQuant', 'https://www.credly.com/badges/299a0f0b-09cd-4b1c-8a0a-e9417be6dc11']]);
  // the publications with a page to open: the BioCAS paper kept in the site, the Advanced Science article by its DOI (checked against Crossref),
  // and the EU PVSEC paper by its DOI (checked against DataCite and the proceedings page)
  assert.deepEqual(PERSON.publications.map(x => (x.links ?? []).map(l => l.href)),
    [['assets/docs/eegdeep-biocas2026.pdf'], [], [], ['https://doi.org/10.1002/advs.202001497'], [], ['https://doi.org/10.4229/35thEUPVSEC20182018-6AO.9.5']]);
  for (const { label, href } of links) {
    assert.ok(label.length >= 4, href);
    if (/^https:\/\//.test(href)) continue;
    assert.match(href, /^assets\/docs\/[a-z0-9-]+\.pdf$/);
    assert.ok(existsSync(`site/${href}`), href);
  }
});

// 2026-12-08 audit: what the cards say has to survive a reader opening the paper or report linked beside it
test('descriptions agree with the linked paper and reports', () => {
  const tool = name => Object.values(TOOLS).flat().find(t => t.name === name);
  // the 2026-12-09 résumé's comparison, as the paper's Table I has it: 41.13 vs. 5.93 GOPS/W normalized, 4.15 vs. 10.97 mW
  assert.match(PROJECTS.bci.notes.tapeout, /95\.83% accuracy: 6\.9× the normalized energy efficiency of prior work \(TBioCAS 2022\), at 62% lower power\. First-author paper at IEEE BioCAS 2026\.$/);
  // IEEE lets an author post the accepted version on a personal site, marked as such
  assert.match(PROJECTS.bci.links[0].label, /accepted version/); assert.match(PROJECTS.bci.links[0].label, /© 2026 IEEE/);
  // the GCN card says what its English report says
  assert.match(PROJECTS.gcn.notes.signoff, /^LVS clean and DRC signed off for tape-out; /);
  // MBFF report: TNS is better on all seven designs, by 20.0% to 84.2%
  assert.match(tool('MBFF optimization').note, /TNS better on all seven, by up to 84%/);
  // the placer's README: the official evaluator on the five contest cases
  assert.match(tool('Macro placement').note, /up to 8\.3% less total wirelength, with all five official contest cases kept legal/);
  // the systolic array's README: Conv-BN fusion "reduce[s] computation by 4.3%"
  assert.match(PROJECTS.dpsa.notes.rtl, /Conv-BN fusion cuts computation by 4\.3%/);
  // the NTU report is on vector-based, time-related IR drop, and is named for it; the rest is the repository's results
  assert.deepEqual(tool('IR-drop predictors').links.map(l => l.label), ['Code and results · GitHub', 'Time-related IR-drop study · Report (PDF)']);
  assert.match(tool('IR-drop predictors').note, /PowerNet, 6,833 weights.*chips it has never seen: 0\.26 mV mean error on five of them/);
  assert.match(tool('IR-drop predictors').note, /Meta-learning \(MAML\) then fits a new chip with 6–7% less error than ordinary training/);
  // Eric, 2026-12-26: the 400× speed-up is left out
  assert.doesNotMatch(tool('IR-drop predictors').note, /400/);
});

test('no placeholder text', () => {
  const s = JSON.stringify({ STATIONS, SPURS, PROJECTS, TOOLS, PERSON });
  assert.doesNotMatch(s, /to write|TODO|TBD|lorem|"href":"#"/i);
});

test('no phone number, five public contacts', () => {
  assert.equal(PERSON.leetcode, 'https://leetcode.com/u/inqui/');
  assert.doesNotMatch(JSON.stringify(PERSON), /\(?\d{3}\)?[ -]\d{3}-\d{4}/);
  assert.equal(PERSON.email, 'c8chiu@ucsd.edu');
  assert.equal(PERSON.linkedin, 'https://www.linkedin.com/in/chi-han-chiu/');
  assert.equal(PERSON.github, 'https://github.com/inQuitiVe');
  assert.equal(PERSON.scholar, 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en');
});

test('lane colours are distinguishable (ΔE76 ≥ 18)', () => {
  const lanes = ['bci', 'gcn', 'attn', 'demod', 'genesys', 'croc', 'viterbi', 'triopt', 'cim-estimator', 'mbist'].map(id => PROJECTS[id].color);
  const accents = STOPS.map(s => s.color);
  lanes.forEach((a, i) => {
    lanes.slice(i + 1).forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`));
    accents.forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`));
  });
});

// The December 2026 résumé (master and ASIC-design versions) is the source for everything below.
// Eric, 2026-12-10: the summary is the one on the 2026-12-09 one-page résumé, the PDF the site links.
test('the About text follows the current résumé', () => {
  assert.match(PERSON.summary, /^Digital IC design engineer with 1 year of full-time ASIC experience at MediaTek Group and a Qualcomm Modem AI Hardware internship, /);
  assert.match(PERSON.summary, /from RTL through synthesis, P&R, sign-off, and silicon validation\. Achieved 2 ASIC tape-outs\.$/);
  assert.deepEqual(PERSON.education.map(e => e.detail), ['GPA 3.83/4.0 (Major 3.96/4.0)', 'GPA 3.7/4.0 · Dean’s List']);
  assert.deepEqual(PERSON.education.map(e => e.years), ['Sep 2025 – Mar 2027 (expected)', 'Sep 2019 – Jun 2023']);
  assert.deepEqual(PERSON.experience.map(e => [e.org, e.years]), [
    ['Qualcomm', 'Jun 2026 – Sep 2026'], ['Airoha, MediaTek Group', 'Aug 2024 – Aug 2025'],
    ['Taiwan Semiconductor Research Institute', 'Dec 2023 – Aug 2024'], ['WorldQuant', 'Oct 2023 – Apr 2024'],
    ['Airoha, MediaTek Group', 'Jul 2022 – Aug 2022']]);
  assert.deepEqual(PERSON.research.map(e => e.years), ['Dec 2025 – present', 'Jan 2024 – Dec 2024', 'Jul 2021 – Aug 2023', 'Sep 2022 – Jun 2023']);
  for (const e of [...PERSON.experience, ...PERSON.research]) assert.ok(e.org && e.role && e.years, JSON.stringify(e));
});

test('six publications, each with a title, a venue and its authors', () => {
  assert.equal(PERSON.publications.length, 6);
  for (const p of PERSON.publications) { assert.ok(p.title && p.venue, p.title); assert.match(p.authors, /Chi-Han Chiu/); }
  assert.match(PERSON.publications[0].title, /12\.08-µJ\/Class/);
  assert.equal(PERSON.publications.filter(p => p.authors.startsWith('Chi-Han Chiu')).length, 2);
});

test('the résumé\'s figures are on the site', () => {
  const tool = n => Object.values(TOOLS).flat().find(t => t.name === n).note;
  assert.match(PROJECTS.triopt.notes.arch, /−40% cycles and −30% modeled energy/);
  assert.match(tool('TCAM BIST'), /cut BIST area by 80%/);
  // both are the final ibex_v2 run (1939 → 941 sinks, 116 → 72 buffers); its 66.5% is the share of flip-flop cells that
  // end up multi-bit, not the share of flip-flops clustered, so neither the résumé nor the site states it (2026-12-22)
  assert.match(tool('MBFF optimization'), /on Ibex v2, 51\.5% fewer clock sinks and 37\.9% fewer CTS buffers/);
  assert.doesNotMatch(tool('MBFF optimization'), /66\.5%/);
  // Eric, 2026-12-12: the MIPS CPU is not on the site for now: it has no picture to show
  assert.equal(PROJECTS.mips, undefined);
});

test('the taped-out chips carry their measured numbers at the stage that produced them', () => {
  const { bci, gcn, attn } = PROJECTS;
  assert.match(bci.notes.pnr, /1\.49 mm² die.*0\.54 mm² core/);
  assert.match(bci.notes.tapeout, /2\.91 ms\/class, 4\.15 mW, 12\.08 µJ\/class.*95\.83% accuracy/);
  assert.match(gcn.notes.signoff, /100 MHz and 23\.9 mW at 1\.8 V, post-layout\. The die is 1\.5 mm × 1\.5 mm in TSMC 0\.18 µm/);
  assert.match(attn.notes.syn, /combinational divider.*6-stage pipelined long divider.*47\.8% less cell area at the same 1 ns target/);
  // Eric, 2026-12-26: the repository's final version (Step 6)
  assert.match(attn.notes.pnr, /zero DRC violations and setup timing met in both clock domains, at 0\.30 mm² of standard cells and 52\.6 mW/);
});

// From the team's final report and the course's final-project slides.
// A two-person project with both working on every part, so no note credits one module to him.
test('the demodulator carries what its final report states', () => {
  const { demod } = PROJECTS;
  assert.match(demod.where, /^Two-person course project/);
  assert.match(demod.notes.rtl, /all 256 QPSK candidates.*64 cycles/);
  assert.match(demod.notes.rtl, /from 9 bits to 3 or 4.*multiplexer.*0\.75/);
  assert.equal(demod.notes.verif, undefined); assert.equal(demod.figs.verif, undefined);   // its word-length study was not verification
  assert.match(demod.notes.syn, /12 ns to 35 ns.*chose 30 ns/);
  for (const note of Object.values(demod.notes)) assert.doesNotMatch(note, /mm²|mW|MHz|DRC|LVS|Wrote/);
});

// Details the résumé gained on 2026-12-08 (ASIC-design version and the confirmed facts behind it).
test('project notes carry the résumé\'s later details', () => {
  const tool = n => Object.values(TOOLS).flat().find(t => t.name === n).note;
  assert.match(PROJECTS.bci.notes.rtl, /^Wrote all of the chip’s RTL/);
  assert.equal(PROJECTS.bci.notes.fpga, 'Mapped the algorithms to a Xilinx KC705 FPGA before tape-out.');
  assert.match(PROJECTS.attn.notes.rtl, /1\.0 GHz and 833 MHz, TT corner/);
  assert.match(PROJECTS.dpsa.notes.rtl, /activation is zero: 89\.6% fewer operand-register loads on the test tile\. Huffman-coded activations need 64% fewer bits/);
  // the 2026-12-12 résumé: a 50G-PON SoC; he co-designed the admission spec and ported the block to C++ HLS
  assert.match(PROJECTS.packet.summary, /taped-out 50G-PON gateway SoC/);
  assert.match(PROJECTS.packet.notes.arch, /850 MHz traffic manager.*nested watermarks.*control-packet backfill tier/);
  assert.match(PROJECTS.packet.notes.rtl, /C\+\+ HLS.*generated RTL through lint, CDC and synthesis/);
  assert.match(tool('TCAM BIST'), /2–3K lines of parameterized RTL.*10K\+.*one test engine.*eight TCAMs.*cut BIST area by 80%/);
});

// Eric, 2026-12-08: memory selection and the BIST work are one project, with RTL of its own.
// Eric, 2026-12-22: it is named as the résumé names it; it connects memories to the existing BIST and groups them, it does not generate BIST logic.
test('the memory tool is one project, told at the four stops it touches', () => {
  const m = PROJECTS.mbist;
  assert.equal(m.name, 'Spec-driven memory tool');
  assert.deepEqual(Object.keys(m.notes), ['auto', 'rtl', 'bist', 'verif']);
  assert.match(m.notes.verif, /testbench from the same memory spec/);
  assert.match(m.summary, /−20% total memory area across hundreds of production memories/);
  assert.match(m.summary, /100\+ engineers/);
  assert.match(m.notes.auto, /unified interface/); assert.match(m.notes.auto, /PPA cost function/);
  assert.match(m.notes.auto, /single-port, dual-port, two-port, pseudo two-port/);
  assert.match(m.notes.rtl, /data forwarding for simultaneous read and write/);
  assert.match(m.notes.bist, /groups/);
  const names = Object.values(TOOLS).flat().map(t => t.name);
  assert.ok(!names.includes('Memory-selection tool') && !names.includes('BIST generator'));
});

// Eric, 2026-12-08: pictures from his own reports, repositories and papers, his photo of the GCN chips, and his photo on About.
test('every picture is a file in the site, with its size and a description, at a stop its project touches', () => {
  // a stop has one picture, or a list of them
  const ofProjects = Object.entries(PROJECTS).flatMap(([id, p]) => Object.entries(p.figs ?? {}).flatMap(([at, f]) => [f].flat().map(g => ({ ...g, id, at }))));
  for (const f of ofProjects) assert.ok(PROJECTS[f.id].lane.includes(f.at) || PROJECTS[f.id][f.at] === true, `${f.id}.${f.at}`);
  assert.deepEqual(ofProjects.map(f => `${f.id}.${f.at}`), ['bci.arch', 'bci.arch', 'bci.rtl', 'bci.pnr', 'bci.tapeout', 'gcn.arch', 'gcn.rtl', 'gcn.pnr', 'gcn.signoff', 'gcn.tapeout', 'attn.rtl', 'attn.rtl', 'attn.verif', 'attn.syn', 'attn.pnr',
    'demod.rtl', 'demod.rtl', 'demod.rtl', 'demod.syn', 'genesys.arch', 'genesys.rtl', 'croc.rtl', 'croc.syn', 'croc.pnr', 'viterbi.rtl', 'viterbi.verif', 'viterbi.pnr', 'dpsa.arch', 'dpsa.rtl', 'dpsa.fpga', 'dpsa.pnr',
    'cnn.arch', 'cnn.arch', 'cnn.rtl', 'cnn.syn', 'cnn.syn', 'packet.arch', 'triopt.arch', 'triopt.auto', 'cim-estimator.arch', 'cim-estimator.auto', 'hdnn.arch', 'mbist.auto', 'mbist.rtl', 'mbist.bist', 'fpga-game.verif', 'fpga-game.fpga']);
  // Eric, 2026-12-12: the attention accelerator has two pictures at RTL: the two cores, and the interface
  assert.deepEqual(PROJECTS.attn.figs.rtl.map(f => f.src), ['assets/fig/attn-cores.webp', 'assets/fig/attn-iface.webp']);
  // Eric, 2026-12-26: the layout of the GCN accelerator's open-source RTL stands at P&R, and the taped-out chip at Sign-off, with its
  // pads bonded to the pins of the package; the note and the caption keep the two apart, and the die's own figures are at Sign-off
  assert.equal(PROJECTS.gcn.figs.pnr.src, 'assets/fig/gcn-openroad.webp'); assert.equal(PROJECTS.gcn.figs.signoff.src, 'assets/fig/gcn-bonding.webp');
  assert.match(PROJECTS.gcn.notes.pnr, /^The open-source RTL.*OpenROAD in the open IHP 130 nm process/); assert.doesNotMatch(PROJECTS.gcn.notes.pnr, /TSMC|1\.5 mm/);
  assert.match(PROJECTS.gcn.figs.pnr.cap, /The taped-out chip has its own RTL and layout, shown at Sign-off\.$/);
  assert.match(PROJECTS.dpsa.notes.fpga, /7\.6% more LUTs and 12\.2% more power than a fixed one, at the same 125 MHz on an Intel Cyclone 10 GX/);
  // the FloatSD4 MAC's architecture is the one of the paper it follows, verified on Crossref (doi:10.1109/JETCAS.2021.3116044)
  assert.match(PROJECTS.cnn.figs.rtl.cap, /follows Hsieh et al\., IEEE JETCAS 2021/);
  // Eric, 2026-12-26: a card names its source once, by its link; the captions do not repeat it, and none tells when a thing was made
  for (const f of ofProjects) assert.doesNotMatch(f.cap, /[Ff]rom the (?:\w+[ -]){0,4}(?:paper|report)|Drawn from|after the (?:project|course)|in 2026/, f.src);
  // a project shown by another picture than its last names one it has
  for (const [id, p] of Object.entries(PROJECTS)) if (p.cover) assert.ok([p.figs[p.cover[0]]].flat()[p.cover[1]], `${id}.cover`);
  // Eric, 2026-12-09: the two GeneSys diagrams are his milestone-1 plan, revised afterwards; the captions say so
  for (const f of Object.values(PROJECTS.genesys.figs)) assert.match(f.cap, /as planned at milestone 1/);
  const ofTools = Object.values(TOOLS).flat().filter(t => t.fig);
  assert.deepEqual(ofTools.map(t => t.name), ['Fast-FIR RTL generator', 'TCAM BIST', 'MBFF optimization', 'Macro placement', 'IR-drop predictors']);
  // every publication shows a picture: its own, or the one of the project it came from
  for (const x of PERSON.publications) assert.ok(x.fig || PROJECTS[x.project], x.title);
  for (const f of [...ofProjects, ...ofTools.map(t => t.fig), ...PERSON.publications.flatMap(x => x.fig ?? []), PERSON.photo]) {
    assert.match(f.src, /^assets\/(fig\/[a-z-]+|eric)\.webp$/);
    assert.ok(existsSync(`site/${f.src}`), f.src);
    // a drawing or a photo stays under 80 KB; a chip layout, whose wires blur first, under 120 KB; a moving picture under 600 KB,
    // and it has a still for a visitor who asked for less motion
    const most = f.still ? 600_000 : /-layout\.webp$/.test(f.src) ? 120_000 : 80_000;
    assert.ok(statSync(`site/${f.src}`).size <= most, `${f.src} is ${statSync(`site/${f.src}`).size} bytes`);
    if (f.still) assert.ok(existsSync(`site/${f.still}`) && statSync(`site/${f.still}`).size <= 80_000, f.still);
    assert.ok(f.w > 0 && f.h > 0 && f.alt.length >= 5, f.src);
  }
  // the CIM estimator's picture names the three places its note does
  assert.match(PROJECTS['cim-estimator'].figs.arch.cap, /the memory link, the lanes from buffer to macro, and the compute in the macros/);
  // Eric, 2026-12-12: nothing from inside a company still, but the work done there has pictures now: concept drawings made for
  // the site from what its own text says, each saying so in its caption
  const company = [...ofProjects.filter(f => /Airoha|Qualcomm/.test(PROJECTS[f.id].where)), ...ofTools.filter(t => /Airoha|Qualcomm/.test(t.where)).map(t => t.fig)];
  assert.deepEqual(company.map(f => f.src.replace(/^assets\/fig\/|\.webp$/g, '')), ['packet-admission', 'triopt-layers', 'triopt-explorer', 'mbist-select', 'mbist-wrapper', 'mbist-groups', 'fir-flow', 'tcam-bist']);
  for (const f of company) { assert.match(f.cap, /Concept drawing made for this site\.$/, f.src); assert.match(f.alt, /^Concept diagram/, f.src); }
  for (const f of [...ofProjects, ...ofTools.map(t => t.fig)]) if (!company.includes(f)) assert.doesNotMatch(f.cap, /Concept drawing/, f.src);
});

test('what the three projects said under Architecture is kept, at RTL', () => {
  assert.match(PROJECTS.attn.notes.rtl, /Sparsity-aware Softmax engine that skips the division on 35% of rows/);
  assert.match(PROJECTS.attn.notes.rtl, /1\.0 GHz and 833 MHz, TT corner/);
  assert.match(PROJECTS.dpsa.notes.rtl, /Output- and weight-stationary dataflows.*Conv-BN fusion cuts computation by 4\.3%/);
  for (const id of ['attn', 'demod']) assert.equal(PROJECTS[id].notes.arch, undefined, id);
  // Eric, 2026-12-26: the systolic array has an Architecture stop again: one PE that serves two precisions and two dataflows
  assert.match(PROJECTS.dpsa.notes.arch, /one 4-bit MAC or two 2-bit MACs per cycle.*up to 5\.5× the useful MACs per cycle/);
});

// What a visitor with ten seconds sees: the first screen and the top of the project list lead with three chips.
test('three chips are featured, each with facts its own card already states and a picture of its own', async () => {
  const { FEATURED } = await import('../../site/data.js');
  assert.deepEqual(FEATURED.map(f => f.id), ['bci', 'gcn', 'attn']);
  for (const f of FEATURED) {
    const p = PROJECTS[f.id];
    assert.ok(p, f.id);
    assert.doesNotMatch(p.where, /Airoha|Qualcomm/, `${f.id}: nothing from inside a company`);
    assert.ok(p.figs?.[f.fig], `${f.id} has a picture at ${f.fig}`);
    assert.ok(f.fact.length <= 80, `${f.id}: one line, ${f.fact.length} characters`);
    assert.doesNotMatch(f.fact, /[&<>"]/, `${f.id}: plain text, the same in the page and in the card`);
    // no number is new here: every figure in the line is in the project's own text
    const said = JSON.stringify([p.where, p.summary, p.notes]);
    for (const n of f.fact.match(/\d[\d.]*\s?(?:nm|µm|mW|MHz|GHz|mm²|%)?/g)) assert.ok(said.includes(n.trim()), `${f.id}: “${n.trim()}” is not on its card`);
  }
});

test('the first screen says what he works on, and names the three featured chips, before any script runs', async () => {
  const { FEATURED } = await import('../../site/data.js');
  const { readFileSync } = await import('node:fs');
  const html = readFileSync('site/index.html', 'utf8');
  const intro = html.slice(html.indexOf('<section id="intro"'), html.indexOf('</section>', html.indexOf('<section id="intro"')));
  // Eric, 2026-12-12: no publication count on the first screen
  assert.deepEqual(PERSON.keywords, ['AI accelerators', 'RTL', 'Verification', 'Physical design', '2 ASIC tape-outs']);
  assert.deepEqual([...intro.matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]), PERSON.keywords);
  // the tape-out count is the summary's own
  assert.match(PERSON.summary, /2 ASIC tape-outs/);
  const rows = [...intro.matchAll(/<li style="--c:(#[0-9A-Fa-f]{6})"><a data-act="open" data-id="([a-z-]+)" href="#p=([a-z-]+)"><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a><\/li>/g)];
  assert.deepEqual(rows.map(m => [m[1], m[2], m[3], m[4], m[5]]), FEATURED.map(f => [PROJECTS[f.id].color, f.id, f.id, PROJECTS[f.id].name, f.fact]));
  // they come before the buttons: what he built, then the ways in
  assert.ok(intro.indexOf('class="feat"') < intro.indexOf('class="actions"'));
});

test('every project card opens with a summary: labels, a paragraph or two with its figures marked, and a strip of figures, none of them new', () => {
  const WORDS = { zero: '0', two: '2', eight: '8' };
  const nums = t => t.match(/\d+(?:\.\d+)?/g) ?? [];
  for (const [id, p] of Object.entries(PROJECTS)) {
    // what the project already says of itself: its summary and its notes at each stop
    const src = [p.name, p.where, p.summary, ...Object.values(p.notes)].join(' ');
    const have = new Set([...nums(src), ...Object.entries(WORDS).filter(([w]) => new RegExp(`\\b${w}\\b`, 'i').test(src)).map(([, d]) => d)]);
    assert.ok(Array.isArray(p.tags) && p.tags.length >= 3 && p.tags.length <= 5, `${id}: three to five labels`);
    for (const t of p.tags) assert.ok(t.length >= 2 && t.length <= 28, `${id}: label "${t}"`);
    assert.equal(new Set(p.tags).size, p.tags.length, `${id}: a label twice`);
    assert.ok(Array.isArray(p.about) && p.about.length >= 1 && p.about.length <= 2, `${id}: one or two paragraphs`);
    for (const t of p.about) {
      assert.ok(t.length >= 80 && t.length <= 460 && /\.$/.test(t), `${id}: paragraph "${t.slice(0, 40)}…"`);
      assert.doesNotMatch(t.replace(/\{[^{}]+\}/g, ''), /[{}]/, `${id}: an unclosed mark`);
      // a marked figure is one the project's own text states, in the same words
      for (const [, f] of t.matchAll(/\{([^{}]+)\}/g)) assert.ok(src.includes(f), `${id}: "${f}" is not in its notes`);
    }
    const facts = p.facts ?? [];
    assert.ok(facts.length === 0 || (facts.length >= 3 && facts.length <= 5), `${id}: no strip, or three to five figures`);
    for (const [l, v] of facts) { assert.ok(l.length <= 20 && v.length <= 30, `${id}: ${l}`); assert.doesNotMatch(l + v, /[{}]/); }
    assert.equal(new Set(facts.map(f => f[0])).size, facts.length, `${id}: a heading twice`);
    // and no number anywhere in the summary that its notes do not hold
    for (const t of [...p.tags, ...p.about, ...facts.flat()]) for (const n of nums(t)) assert.ok(have.has(n), `${id}: ${n} in "${t.slice(0, 50)}" is not in its notes`);
  }
  // a figure that is not silicon says so in its heading
  assert.match(PROJECTS.gcn.facts.find(f => f[1] === '23.9 mW')[0], /POST-LAYOUT/);
  assert.match(PROJECTS.attn.facts.find(f => f[1] === '52.6 mW')[0], /POST-ROUTE/);
  assert.match(PROJECTS.attn.facts.find(f => f[1] === '0.30 mm²')[0], /CELL AREA/);
});
