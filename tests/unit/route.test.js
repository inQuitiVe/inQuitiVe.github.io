import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHash, formatRoute } from '../../site/src/lib/route.js';

test('parseHash', () => {
  assert.deepEqual(parseHash(''), { view: 'overview' }); assert.deepEqual(parseHash('#syn'), { view: 'stage', id: 'syn' });
  assert.deepEqual(parseHash('#fpga'), { view: 'stage', id: 'fpga' }); assert.deepEqual(parseHash('#p=bci'), { view: 'project', id: 'bci' });
  assert.deepEqual(parseHash('#projects'), { view: 'projects' }); assert.deepEqual(parseHash('#about'), { view: 'about' });
  assert.deepEqual(parseHash('#start'), { view: 'stage', id: 'start' });
  assert.deepEqual(parseHash('#p=nope'), { view: 'overview' }); assert.deepEqual(parseHash('#zzz'), { view: 'overview' });
});
test('formatRoute round-trips', () => {
  for (const h of ['', '#syn', '#fpga', '#p=bci', '#projects', '#about']) assert.equal(formatRoute(parseHash(h)), h);
});

test('a malformed percent-escape in #p= falls back to the overview', () => {   // review I2
  for (const h of ['#p=%', '#p=100%', '#p=%E0%A4%A']) assert.deepEqual(parseHash(h), { view: 'overview' });
});
