import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad } from '../../site/src/lib/path.js';
import { ribbonGeometry } from '../../site/src/world/roadMesh.js';

test('ribbon faces point up, so single-sided materials (the lanes) show from above', () => {
  const road = createRoad();
  for (const [track, off] of [[road.main, 2.4], [road.main, -1.6], [road.fpga, 3.0]]) {
    const n = ribbonGeometry(track, 0, track.length, off - 0.2, off + 0.2, 0.035).getAttribute('normal');
    for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0.99, `normal ${i}: ${n.getY(i)}`);
  }
});
