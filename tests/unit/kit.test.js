import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mat, P } from '../../site/src/world/kit.js';

test('gold and brass are metal whatever the caller asks for', () => {
  for (const name of ['gold', 'pad', 'road', 'roadEdge', 'roadVia']) {
    const m = mat(P[name], { roughness: 0.93, metalness: 0 });
    assert.ok(m.metalness >= 0.5, `${name} metalness ${m.metalness}`);
    assert.ok(m.roughness <= 0.6, `${name} roughness ${m.roughness}`);
  }
});

test('a wall stays matte', () => {
  assert.equal(mat(P.bld).metalness, 0);
});
