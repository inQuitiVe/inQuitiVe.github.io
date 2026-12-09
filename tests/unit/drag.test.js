import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDrag } from '../../site/src/lib/drag.js';

test('a press that stays within the slop is a tap, not a drag', () => {
  const d = createDrag();
  d.down(1, 100, 100, 8);
  assert.equal(d.move(1, 104, 103), null);
  assert.equal(d.active, false);
  assert.equal(d.up(1), false);
});

test('past the slop the drag starts at the edge of the slop, so the picture does not jump', () => {
  const d = createDrag();
  d.down(1, 100, 100, 8);
  assert.deepEqual(d.move(1, 110, 100), { x0: 108, y0: 100, x1: 110, y1: 100 });
  assert.equal(d.active, true);
  assert.deepEqual(d.move(1, 125, 104), { x0: 110, y0: 100, x1: 125, y1: 104 });
  assert.deepEqual(d.move(1, 120, 90), { x0: 125, y0: 104, x1: 120, y1: 90 });
  assert.equal(d.up(1), true);
  assert.equal(d.active, false);
});

test('a second finger calls the drag off until every finger is lifted', () => {
  const d = createDrag();
  d.down(1, 100, 100, 8);
  d.move(1, 120, 100);
  assert.equal(d.active, true);
  d.down(2, 200, 100, 8);
  assert.equal(d.active, false);
  assert.equal(d.move(1, 150, 100), null);
  assert.equal(d.up(2), false);            // a finger is still down
  assert.equal(d.move(1, 180, 100), null); // what is left of a pinch does not slide the view
  assert.equal(d.up(1), true);             // the gesture did drag: its tap is not a click
});

test('two fingers from the start never drag', () => {
  const d = createDrag();
  d.down(1, 100, 100, 8); d.down(2, 200, 100, 8);
  assert.equal(d.move(1, 60, 100), null);
  assert.equal(d.up(1), false);
  assert.equal(d.move(2, 260, 100), null);
  assert.equal(d.up(2), false);
});

test('the next press starts afresh, and a stray pointer is ignored', () => {
  const d = createDrag();
  d.down(1, 0, 0, 8); d.move(1, 30, 0); d.up(1);
  assert.equal(d.move(1, 60, 0), null);
  assert.equal(d.up(7), false);
  d.down(3, 50, 50, 8);
  assert.equal(d.move(3, 52, 50), null);
  assert.equal(d.up(3), false);
  d.down(4, 50, 50, 4);
  assert.deepEqual(d.move(4, 56, 50), { x0: 54, y0: 50, x1: 56, y1: 50 });
  assert.deepEqual(d.move(4, 60, 50), { x0: 56, y0: 50, x1: 60, y1: 50 });
});

test('a browser that reports few moves loses only the slop, not the first stretch of the drag', () => {
  const d = createDrag();
  d.down(1, 200, 250, 10);
  const a = d.move(1, 145, 215), b = d.move(1, 90, 180); // two long hops
  const moved = [a.x1 - a.x0 + b.x1 - b.x0, a.y1 - a.y0 + b.y1 - b.y0];
  assert.ok(Math.abs(Math.hypot(...moved) - (Math.hypot(110, 70) - 10)) < 1e-9);
});
