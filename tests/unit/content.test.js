import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../../site/data.js';
import { projectsAt, laneProjects, stagesOfProject, spanLabel, noteFor, nextStage, prevStage, stageLabel, toolsAt, stageById, FLOW } from '../../site/src/lib/content.js';

test('projectsAt syn lists the four chips that reached synthesis', () =>
  assert.deepEqual(projectsAt('syn').map(p => p.id), ['bci', 'gcn', 'attn', 'demod']));
test('projectsAt fpga', () => assert.deepEqual(projectsAt('fpga').map(p => p.id), ['bci', 'genesys', 'fpga-game']));
test('laneProjects are the six multi-stage designs', () =>
  assert.deepEqual(laneProjects().map(p => p.id), ['bci', 'gcn', 'attn', 'demod', 'genesys', 'dpsa']));
test('stagesOfProject puts fpga after verif', () =>
  assert.deepEqual(stagesOfProject('bci'), ['arch', 'rtl', 'verif', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout']));
test('spanLabel', () => {
  assert.equal(spanLabel('gcn'), 'ARCH → T/O'); assert.equal(spanLabel('bci'), 'ARCH → T/O + FPGA');
  assert.equal(spanLabel('attn'), 'ARCH → PnR'); assert.equal(spanLabel('genesys'), 'ARCH → VERIF + FPGA');
  assert.equal(spanLabel('mips'), 'RTL'); assert.equal(spanLabel('fpga-game'), 'FPGA');
});
test('noteFor falls back to summary', () => {
  assert.equal(noteFor('demod', 'pnr'), PROJECTS.demod.notes.pnr);
  assert.equal(noteFor('demod', 'syn'), PROJECTS.demod.summary);
});
test('next/prev walk the main road; a branch hangs off its stage', () => {
  assert.equal(nextStage('verif'), 'syn'); assert.equal(prevStage('arch'), 'start'); assert.equal(prevStage('start'), null); assert.equal(nextStage('start'), 'arch'); assert.equal(stageLabel('start'), 'About me'); assert.equal(nextStage('tapeout'), null);
  assert.equal(prevStage('fpga'), 'verif'); assert.equal(nextStage('fpga'), 'syn');
  assert.equal(prevStage('auto'), 'arch'); assert.equal(nextStage('auto'), 'rtl'); assert.equal(nextStage('arch'), 'rtl');
  assert.equal(prevStage('bist'), 'rtl'); assert.equal(nextStage('bist'), 'verif');
});
test('stageLabel', () => { assert.equal(stageLabel('verif'), '03 Verification'); assert.equal(stageLabel('fpga'), 'FPGA prototype'); assert.equal(stageLabel('bist'), 'Built-in self-test'); });
test('toolsAt and stageById', () => {
  assert.deepEqual(toolsAt('syn'), []); assert.equal(toolsAt('arch').length, 3);
  assert.equal(stageById('fpga').name, 'FPGA prototype'); assert.equal(stageById('nope'), undefined);
  assert.deepEqual(FLOW, ['arch', 'auto', 'rtl', 'bist', 'verif', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout']);
  assert.deepEqual(toolsAt('auto').map(t => t.name), ['Memory-selection tool', 'Architecture design-space exploration & visualizer']);
  assert.deepEqual(toolsAt('bist').map(t => t.name), ['BIST generator', 'TCAM BIST wrapper']);
  assert.deepEqual(projectsAt('bist'), []); assert.deepEqual(projectsAt('auto'), []);
});
