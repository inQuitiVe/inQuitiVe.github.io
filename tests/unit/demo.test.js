import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from '../../site/src/world/stations/demo.js';

const settled = async p => { let done = false; p.then(() => { done = true; }); await new Promise(r => setTimeout(r, 0)); return done; };

test('a full demo lasts 3.2 s and a short one 1.2 s, each starting at u = 0 and ending at u = 1', async () => {
  const seen = []; const d = createDemo(u => seen.push(u));
  const full = d.playDemo('full'); assert.equal(seen.at(-1), 0);
  d.update(3.1); assert.equal(await settled(full), false); assert.ok(seen.at(-1) > 0.9 && seen.at(-1) < 1);
  d.update(0.2); assert.equal(await settled(full), true); assert.equal(seen.at(-1), 1);
  const short = d.playDemo('short'); assert.equal(seen.at(-1), 0);
  d.update(1.1); assert.equal(await settled(short), false);
  d.update(0.2); assert.equal(await settled(short), true); assert.equal(seen.at(-1), 1);
});
test('reset() and starting another demo each finish the one playing, leaving the resting pose u = 1', async () => {
  const seen = []; const d = createDemo(u => seen.push(u));
  const a = d.playDemo('full'); d.reset(); assert.equal(await settled(a), true); assert.equal(seen.at(-1), 1);
  const b = d.playDemo('full'); const c = d.playDemo('short');
  assert.equal(await settled(b), true); assert.equal(seen.at(-1), 0);
  d.update(1.3); assert.equal(await settled(c), true);
});
test('update() with nothing playing changes nothing', () => {
  const seen = []; const d = createDemo(u => seen.push(u)); d.update(1); assert.deepEqual(seen, [1]);
});
