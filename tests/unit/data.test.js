import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, SPURS, STOPS, PROJECTS, TOOLS, PERSON } from '../../site/data.js';
import { deltaE76 } from './color.js';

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
  assert.deepEqual(STATIONS.map(s => s.pos), [[-18, -20], [-2, -20], [14, -20], [10, 2], [-14, 2], [-2, 24], [26, 24]]); // rows of 3, 2 and 2
});

test('three branches, each off a first-row stage', () => {
  assert.deepEqual(SPURS.map(s => [s.id, s.from, s.n]), [['auto', 'arch', null], ['bist', 'rtl', null], ['fpga', 'verif', null]]);
  assert.deepEqual(SPURS.map(s => s.pos), [[-9.5, -30], [5.5, -30], [21, -30]]);
  assert.deepEqual(STOPS.map(s => s.id), [...ALL, 'auto', 'bist', 'fpga']);
});

test('station accents match spec §7', () => assert.deepEqual(
  STOPS.map(s => s.color.toUpperCase()),
  ['#4C7DD9', '#2F9FA8', '#2F9E6B', '#7F9A22', '#D98A1C', '#D0623A', '#B8901E', '#8A6F4E', '#5A6C8C', '#2E7D4F']));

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
    bist: ['BIST generator'],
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
    dpsa: [gh('ECE284-Final-VLSI-Scream')], cnn: [gh('YOLOv5_SD4Quant')], 'fpga-game': [gh('DCLAB-Final')],
    'CIM DSE framework': [gh('Full-Stack-Accelerator-Optimization')], 'Macro placement': [gh('111-2_EDAFinal')],
    'IR-drop predictors': [gh('MAML-PowerNet')],
  });
});

test('no placeholder text', () => {
  const s = JSON.stringify({ STATIONS, SPURS, PROJECTS, TOOLS, PERSON });
  assert.doesNotMatch(s, /to write|TODO|TBD|lorem|"href":"#"/i);
});

test('no phone number, four public contacts', () => {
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
