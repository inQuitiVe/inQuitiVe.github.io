import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLIDE, slideAt } from '../../site/src/lib/slide.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('the picture moves aside for the card gently: it starts from rest, ends at rest and never rushes', () => {
  near(slideAt(0), 0); near(slideAt(1), 1); near(slideAt(-1), 0); near(slideAt(2), 1);
  assert.ok(slideAt(0.1) < 0.05, `a tenth of the way in it has moved ${slideAt(0.1)}`);
  assert.ok(slideAt(0.9) > 0.95);
  for (let t = 0; t < 1; t += 0.01) {
    const v = (slideAt(t + 0.01) - slideAt(t)) / 0.01;
    assert.ok(v >= 0 && v <= 1.51, `speed ${v} at ${t}`);   // at most half again its mean speed
  }
  assert.ok(SLIDE >= 0.6, 'and it takes its time');
});
