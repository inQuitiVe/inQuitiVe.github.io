import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START, STATIONS, SPURS, STOPS, PROJECTS, TOOLS, PERSON } from '../../site/data.js';
import { deltaE76, chroma, lightness } from './color.js';

const ALL = ['arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout'];
const LANES = {
  bci: ALL, gcn: ALL, attn: ALL.slice(0, 5), demod: ALL.slice(0, 5), genesys: ALL.slice(0, 3),
  dpsa: ALL.slice(0, 2), cnn: ['arch'], packet: ['rtl'], mips: ['rtl'], 'fpga-game': [],
};
const FPGA = ['bci', 'genesys', 'fpga-game'];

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
});

test('notes only on stages the project touched', () => {
  for (const [id, p] of Object.entries(PROJECTS))
    for (const k of Object.keys(p.notes)) assert.ok(p.lane.includes(k) || (k === 'fpga' && p.fpga), `${id}.${k}`);
});

test('tools match spec §5.3', () => assert.deepEqual(
  Object.fromEntries(Object.entries(TOOLS).map(([k, v]) => [k, v.map(t => t.name)])),
  {
    arch: ['TriOpt', 'CIM DSE framework', 'Trails'],
    rtl: ['Fast-FIR RTL generator'],
    auto: ['Memory-selection tool', 'Architecture design-space exploration & visualizer'],
    bist: ['BIST generator', 'TCAM BIST wrapper'],
    pnr: ['MBFF optimization', 'Macro placement'],
    signoff: ['IR-drop predictors'],
  }));

test('links match spec §5.4', () => {
  const gh = r => `https://github.com/inQuitiVe/${r}`;
  const got = {};
  for (const [id, p] of Object.entries(PROJECTS)) if (p.links.length) got[id] = p.links.map(l => l.href);
  for (const list of Object.values(TOOLS)) for (const t of list) if (t.links.length) got[t.name] = t.links.map(l => l.href);
  assert.deepEqual(got, {
    attn: ['https://github.com/Wen-Chieh-Lo/Dual-Core-Transformer-Attention-Accelerator'],
    dpsa: [gh('ECE284-Final-VLSI-Scream')], 'fpga-game': [gh('DCLAB-Final')],
    'CIM DSE framework': [gh('Full-Stack-Accelerator-Optimization')], 'Macro placement': [gh('111-2_EDAFinal')],
    'IR-drop predictors': [gh('MAML-PowerNet')],
  });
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
  const lanes = ['bci', 'gcn', 'attn', 'demod', 'genesys', 'dpsa'].map(id => PROJECTS[id].color);
  const accents = STOPS.map(s => s.color);
  lanes.forEach((a, i) => {
    lanes.slice(i + 1).forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`));
    accents.forEach(b => assert.ok(deltaE76(a, b) >= 18, `${a}/${b}`));
  });
});

// The December 2026 résumé (master and ASIC-design versions) is the source for everything below.
test('the About text follows the current résumé', () => {
  assert.match(PERSON.summary, /1 year of full-time ASIC experience/);
  assert.match(PERSON.summary, /with 2 ASIC tape-outs and 6 publications\.$/);
  assert.doesNotMatch(PERSON.summary, /AN7589|7 publications|4 internships|production SoC/);
  assert.deepEqual(PERSON.education.map(e => e.detail), ['GPA 3.82/4.0 (Major 3.96/4.0)', 'GPA 3.7/4.0 · Dean’s List']);
  assert.deepEqual(PERSON.education.map(e => e.years), ['Sep 2025 – Mar 2027 (expected)', 'Sep 2019 – Jun 2023']);
  assert.deepEqual(PERSON.experience.map(e => [e.org, e.years]), [
    ['Qualcomm', 'Jun 2026 – Sep 2026'], ['Airoha, MediaTek Group', 'Aug 2024 – Aug 2025'],
    ['Taiwan Semiconductor Research Institute', 'Dec 2023 – Aug 2024'], ['Airoha, MediaTek Group', 'Jul 2022 – Aug 2022']]);
  assert.deepEqual(PERSON.research.map(e => e.years), ['Dec 2025 – present', 'Jul 2021 – Aug 2023', 'Sep 2022 – Jun 2023']);
  for (const e of [...PERSON.experience, ...PERSON.research]) assert.ok(e.org && e.role && e.years, JSON.stringify(e));
});

test('six publications, each with a title, a venue and its authors', () => {
  assert.equal(PERSON.publications.length, 6);
  for (const p of PERSON.publications) { assert.ok(p.title && p.venue, p.title); assert.match(p.authors, /Chi-Han Chiu/); }
  assert.match(PERSON.publications[0].title, /12\.08-µJ\/Class/);
  assert.equal(PERSON.publications.filter(p => p.authors.startsWith('Chi-Han Chiu')).length, 2);
});

test('numbers the résumé dropped or changed are not on the site', () => {
  const s = JSON.stringify({ PROJECTS, TOOLS, PERSON });
  assert.doesNotMatch(s, /208×|30% power|Single-cycle|AN7589|SD4Quant|3\.93|3\.92|Dec 2026|3 ASIC tape-outs|production SoC|24 ns|70% less area/);
  const tool = n => Object.values(TOOLS).flat().find(t => t.name === n).note;
  assert.match(tool('TriOpt'), /−40% execution cycles and −30% energy/);
  assert.match(tool('Trails'), /16× faster than exhaustive mapping search \(22\.6 s → 1\.4 s/);
  assert.match(tool('Trails'), /within 9%/);
  assert.match(tool('TCAM BIST wrapper'), /80% less BIST logic area/);
  assert.match(tool('MBFF optimization'), /66\.5%.*51\.5%.*37\.9%.*80\.5%/);
  assert.equal(PROJECTS.mips.name, '5-stage pipelined MIPS CPU');
});

test('the taped-out chips carry their measured numbers at the stage that produced them', () => {
  const { bci, gcn, attn } = PROJECTS;
  assert.match(bci.notes.pnr, /1\.49 mm² die.*0\.54 mm² core/);
  assert.match(bci.notes.tapeout, /2\.91 ms\/class, 4\.15 mW, 12\.08 µJ\/class.*95\.83% accuracy/);
  assert.match(gcn.notes.signoff, /1\.5 mm × 1\.5 mm.*100 MHz and 23\.9 mW at 1\.8 V/);
  assert.match(attn.notes.syn, /combinational divider.*6-stage pipelined long divider.*47\.8% less cell area at the same 1 ns target/);
  assert.match(attn.notes.pnr, /zero violations at 0\.31 mm² and 54 mW/);
});

// Details the résumé gained on 2026-12-08 (ASIC-design version and the confirmed facts behind it).
test('project notes carry the résumé\'s later details', () => {
  const tool = n => Object.values(TOOLS).flat().find(t => t.name === n).note;
  assert.match(PROJECTS.bci.notes.rtl, /^Wrote all of the chip’s RTL/);
  assert.match(PROJECTS.bci.notes.fpga, /on FPGA it used 70% fewer resources \(FFs, BRAM\) than conventional implementations/);
  assert.match(PROJECTS.attn.notes.rtl, /1\.0 GHz and 833 MHz, TT corner/);
  assert.match(PROJECTS.dpsa.notes.rtl, /activation, weight and partial-sum registers.*FPGA dynamic power by up to 88%/);
  assert.match(PROJECTS.packet.notes.rtl, /850 MHz traffic manager.*270\/540 MHz/);
  assert.match(PROJECTS.packet.notes.rtl, /buffer watermarks and headroom/);
  assert.match(PROJECTS.packet.notes.rtl, /lint, CDC and synthesis/);
  assert.match(tool('TCAM BIST wrapper'), /one pattern generator.*repipelining and logic sharing.*80% less BIST logic area/);
});
