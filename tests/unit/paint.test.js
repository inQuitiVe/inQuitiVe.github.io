import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mix, stationPaint, laneColor } from '../../site/src/lib/paint.js';
import { STOPS } from '../../site/data.js';
import { laneProjects } from '../../site/src/lib/content.js';
import { deltaE76, chroma, lightness } from './color.js';

const css = n => `#${n.toString(16).padStart(6, '0')}`;
// equal to within one step a channel: the spec's percentages land some channels on a rounding edge
const near = (a, b) => [16, 8, 0].every(s => Math.abs(((a >> s) & 255) - ((b >> s) & 255)) <= 1);

test('mix runs from the first colour to the second, channel by channel', () => {
  assert.equal(mix(0x000000, 0xffffff, 0), 0x000000);
  assert.equal(mix(0x000000, 0xffffff, 1), 0xffffff);
  assert.equal(mix(0x102030, 0x304050, 0.5), 0x203040);
});

test('a station is white, with grey trim, a pale lot and its stage colour on the roof', () => {
  const arch = stationPaint('#7398C6');
  assert.ok(near(arch.bld, 0xf8fafc) && near(arch.bld2, 0xbbc6d2) && near(arch.roof, 0x7b9ec9) && near(arch.plot, 0xdbdfe3), JSON.stringify(arch));
  for (const s of STOPS) {
    const p = stationPaint(s.color);
    assert.ok(lightness(css(p.bld)) >= 96 && chroma(css(p.bld)) <= 4, `${s.id} walls`);
    assert.ok(chroma(css(p.bld2)) <= 11, `${s.id} trim`);
    assert.ok(lightness(css(p.plot)) >= 86, `${s.id} lot`);
    assert.ok(deltaE76(css(p.roof), s.color.toLowerCase()) <= 5, `${s.id} roof`);
  }
});

test('greyed lanes step back and can still be told apart', () => {
  assert.ok(near(laneColor('#BF4F7D'), 0x9e6783));
  const lanes = laneProjects().map(p => ({ id: p.id, was: p.color.toLowerCase(), now: css(laneColor(p.color)) }));
  for (const l of lanes) assert.ok(chroma(l.now) <= 0.75 * chroma(l.was), `${l.id}: ${chroma(l.now).toFixed(1)} of ${chroma(l.was).toFixed(1)}`);
  for (let i = 0; i < lanes.length; i++) for (let j = i + 1; j < lanes.length; j++)
    assert.ok(deltaE76(lanes[i].now, lanes[j].now) >= 10, `${lanes[i].id} and ${lanes[j].id}: ${deltaE76(lanes[i].now, lanes[j].now).toFixed(1)}`);
});
