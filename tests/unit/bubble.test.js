import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUBBLE, LOBES, TRAIL, inCloud, BOLD, boldFont, SIGN, signGrow } from '../../site/src/lib/bubble.js';

// Eric, 2026-12-08: what the sea lion carries is what it is thinking of — a thought bubble, not a sign on a string.
const { w, h, pic, edge } = BUBBLE;

test('the whole picture lies inside the cloud', () => {
  for (let x = 0; x <= pic.w; x += 5) for (const y of [0, pic.h]) assert.ok(inCloud(pic.x + x, pic.y + y), `${x},${y}`);
  for (let y = 0; y <= pic.h; y += 5) for (const x of [0, pic.w]) assert.ok(inCloud(pic.x + x, pic.y + y), `${x},${y}`);
  assert.ok(inCloud(pic.x + pic.w / 2, pic.y + pic.h / 2));
});

test('the cloud is a cloud: the corners of its box are empty, and its top and bottom run in bumps', () => {
  const bottom = Math.max(...LOBES.map(([, y, r]) => y + r));
  for (const [x, y] of [[0, 0], [w, 0], [0, bottom], [w, bottom], [24, 24], [w - 24, 24]]) assert.equal(inCloud(x, y), false, `${x},${y}`);
  const peaks = side => {
    let n = 0, last = null, rising = false;
    for (let x = 0; x <= w; x += 2) {
      let y = null;
      for (let k = 0; k <= h; k++) { const yy = side > 0 ? k : h - k; if (inCloud(x, yy)) { y = side > 0 ? -yy : yy; break; } }
      if (y === null) continue;
      if (last !== null) { if (y > last) rising = true; else if (y < last && rising) { n++; rising = false; } }
      last = y;
    }
    return n + (rising ? 1 : 0);
  };
  assert.ok(peaks(1) >= 3, `top bumps: ${peaks(1)}`); assert.ok(peaks(-1) >= 3, `bottom bumps: ${peaks(-1)}`);
});

test('three small bubbles lead from the cloud down to the head, each smaller than the last', () => {
  assert.equal(TRAIL.length, 3);
  const bottom = Math.max(...LOBES.map(([, y, r]) => y + r));
  TRAIL.forEach(([x, y, r], k) => {
    assert.equal(inCloud(x, y), false, `bubble ${k} is its own`);
    if (k) { assert.ok(r < TRAIL[k - 1][2]); assert.ok(y > TRAIL[k - 1][1]); }
  });
  assert.ok(TRAIL[0][1] - TRAIL[0][2] < bottom + 14, 'the first sits just under the cloud');
  const [x, y, r] = TRAIL[2];
  assert.ok(Math.abs(x - w / 2) <= 8, 'the last is over the head: the middle of the bottom edge'); assert.ok(h - (y + r) <= edge + 4);
});

test('all of it fits its picture, outline included, and it stays small', () => {
  for (const [x, y, r] of [...LOBES, ...TRAIL]) {
    assert.ok(x - r - edge >= 0 && x + r + edge <= w, `x of ${x},${y},${r}`); assert.ok(y - r - edge >= 0 && y + r + edge <= h, `y of ${x},${y},${r}`);
  }
  assert.ok(pic.w === 420 && pic.h === 270);
  assert.ok(w * BUBBLE.unit <= 3.2 && h * BUBBLE.unit <= 2.9, `${w * BUBBLE.unit} × ${h * BUBBLE.unit}`);
  // Eric, 2026-12-08: the picture in the bubble a little bigger — bigger than it was on the old sign (2.4 wide)
  assert.ok(pic.w * BUBBLE.unit >= 2.5, 'the picture is easy to read');
});

// Eric, 2026-12-08: and bolder. The picture is seen at a fifth of the size it is drawn at, where a 2-pixel line all but goes.
test('inside the bubble the picture is drawn bolder: thicker lines, and its lettering in bold', () => {
  assert.ok(BOLD >= 1.5 && BOLD <= 2);
  assert.equal(boldFont('500 15px "IBM Plex Mono"'), '700 15px "IBM Plex Mono"');
  assert.equal(boldFont('600 17px "IBM Plex Mono"'), '700 17px "IBM Plex Mono"');
  assert.equal(boldFont('12px sans-serif'), '700 12px sans-serif');
});

// Eric, 2026-12-09: the bubble was still too small — it has to be seen without zooming in. Its size in the world stays;
// on the screen it is grown to a share of the room the picture has, so it reads on a phone and on a desktop alike.
test('on the screen the bubble is grown until it can be read without zooming in', () => {
  // measured before the change: 84 px wide on a phone (300 px of picture above the drawer), 128 px on a desktop
  const phone = 84 * signGrow(84, 300), desktop = 128 * signGrow(128, 860);
  assert.ok(phone >= 130 && phone <= 0.45 * 300 + 1, `phone ${phone}`);      // and no taller than the room under the nav
  assert.ok(desktop >= 250 && desktop <= SIGN.max, `desktop ${desktop}`);
  assert.equal(signGrow(400, 860), 1);                       // zoomed in: it is big enough already, and never shrinks
  assert.equal(signGrow(20, 860), SIGN.most);                // over the whole die it grows, but not to the size of a building
  assert.ok(SIGN.most >= 2 && SIGN.most <= 3);
  assert.equal(signGrow(0, 860), 1); assert.equal(signGrow(NaN, 860), 1);   // nothing to measure: left as it is
});
