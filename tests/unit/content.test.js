import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../../site/data.js';
import { projectsAt, laneProjects, stagesOfProject, spanLabel, noteFor, nextStage, prevStage, stageLabel, toolsAt, stageById, FLOW } from '../../site/src/lib/content.js';

test('projectsAt syn lists the five chips that reached synthesis', () =>
  assert.deepEqual(projectsAt('syn').map(p => p.id), ['bci', 'gcn', 'attn', 'demod', 'croc']));
test('projectsAt fpga', () => assert.deepEqual(projectsAt('fpga').map(p => p.id), ['bci', 'dpsa', 'fpga-game']));
test('laneProjects are the seven multi-stage chips, then the three tools that stop at a branch', () =>
  assert.deepEqual(laneProjects().map(p => p.id), ['bci', 'gcn', 'attn', 'demod', 'genesys', 'croc', 'viterbi', 'triopt', 'cim-estimator', 'mbist']));
// Eric, 2026-12-08: these three did not include architecture work
test('the attention accelerator, the demodulator and the systolic array begin at RTL', () => {
  for (const id of ['attn', 'demod', 'dpsa']) assert.equal(stagesOfProject(id)[0], 'rtl', id);
  assert.deepEqual(projectsAt('arch').map(p => p.id), ['bci', 'gcn', 'genesys', 'cnn', 'triopt', 'cim-estimator']);
  assert.equal(spanLabel('demod'), 'RTL → PnR'); assert.equal(spanLabel('dpsa'), 'RTL + FPGA');
});
// Eric, 2026-12-12: the systolic array stops at the FPGA branch too. The seven lanes on the right of the road are taken,
// so it has two stops and no line of its own (`line: false`)
test('the systolic array stops at RTL and at the FPGA branch, without a line on the map', () => {
  assert.deepEqual(stagesOfProject('dpsa'), ['rtl', 'fpga']);
  assert.ok(!laneProjects().some(p => p.id === 'dpsa'));
  assert.equal(noteFor('dpsa', 'fpga'), PROJECTS.dpsa.notes.fpga);
  // and so does the FloatSD4 accelerator, which now stops at RTL too
  assert.deepEqual(stagesOfProject('cnn'), ['arch', 'rtl']); assert.ok(!laneProjects().some(p => p.id === 'cnn'));
});
test('a project can stop at branches: the memory tool goes AUTO, RTL, BIST', () => {
  assert.deepEqual(stagesOfProject('mbist'), ['auto', 'rtl', 'bist']);
  assert.equal(spanLabel('mbist'), 'AUTO → RTL → BIST');   // a path that begins on a branch names every stop
  assert.deepEqual(projectsAt('auto').map(p => p.id), ['triopt', 'cim-estimator', 'mbist']); assert.deepEqual(projectsAt('bist').map(p => p.id), ['mbist']);
  assert.ok(projectsAt('rtl').some(p => p.id === 'mbist'));
  assert.deepEqual(projectsAt('fpga').map(p => p.id), ['bci', 'dpsa', 'fpga-game']);
});
// Eric, 2026-12-08: TriOpt and the CIM estimator are projects of their own, each from the Architecture stage up the automation branch
test('TriOpt and the CIM estimator each go from ARCH to the AUTO branch', () => {
  for (const id of ['triopt', 'cim-estimator']) { assert.deepEqual(stagesOfProject(id), ['arch', 'auto'], id); assert.equal(spanLabel(id), 'ARCH → AUTO', id); }
  assert.equal(spanLabel('bci'), 'ARCH → T/O + FPGA'); assert.equal(spanLabel('cnn'), 'ARCH → RTL');
});
test('stagesOfProject puts fpga after verif', () =>
  assert.deepEqual(stagesOfProject('bci'), ['arch', 'rtl', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout']));
// Eric, 2026-12-15: only the chips whose verification is on the site stop at Verification
test('projectsAt verif lists the four projects with verification of their own', () =>
  assert.deepEqual(projectsAt('verif').map(p => p.id), ['attn', 'genesys', 'croc', 'viterbi']));
test('spanLabel', () => {
  assert.equal(spanLabel('gcn'), 'ARCH → T/O'); assert.equal(spanLabel('bci'), 'ARCH → T/O + FPGA');
  assert.equal(spanLabel('attn'), 'RTL → PnR'); assert.equal(spanLabel('genesys'), 'ARCH → VERIF');
  assert.equal(spanLabel('packet'), 'RTL'); assert.equal(spanLabel('fpga-game'), 'FPGA');
});
test('noteFor falls back to summary', () => {
  assert.equal(noteFor('gcn', 'tapeout'), PROJECTS.gcn.notes.tapeout);
  assert.equal(noteFor('gcn', 'syn'), PROJECTS.gcn.summary);
});
test('next/prev walk the main road; a branch hangs off its stage', () => {
  assert.equal(nextStage('verif'), 'syn'); assert.equal(prevStage('arch'), 'start'); assert.equal(prevStage('start'), null); assert.equal(nextStage('start'), 'arch'); assert.equal(stageLabel('start'), 'About me'); assert.equal(nextStage('tapeout'), null);
  assert.equal(prevStage('fpga'), 'verif'); assert.equal(nextStage('fpga'), 'syn');
  assert.equal(prevStage('auto'), 'arch'); assert.equal(nextStage('auto'), 'rtl'); assert.equal(nextStage('arch'), 'rtl');
  assert.equal(prevStage('bist'), 'rtl'); assert.equal(nextStage('bist'), 'verif');
});
test('stageLabel', () => { assert.equal(stageLabel('verif'), '03 Verification'); assert.equal(stageLabel('fpga'), 'FPGA prototype'); assert.equal(stageLabel('bist'), 'Built-in self-test'); });
test('toolsAt and stageById', () => {
  assert.deepEqual(toolsAt('syn'), []); assert.deepEqual(toolsAt('arch').map(t => t.name), ['CIM DSE framework']);
  assert.equal(stageById('fpga').name, 'FPGA prototype'); assert.equal(stageById('nope'), undefined);
  assert.deepEqual(FLOW, ['arch', 'auto', 'rtl', 'bist', 'verif', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout']);
  assert.deepEqual(toolsAt('auto'), []);
  assert.deepEqual(toolsAt('bist').map(t => t.name), ['TCAM BIST']);
});
