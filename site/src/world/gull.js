// The gull that rides on the sea lion's head: a herring gull as a toy. A plump white body, grey wings folded in
// rows of feathers with the black, white-spotted tips crossed over the tail, a long yellow beak hanging open with the
// red spot on it, pop eyes of two sizes ringed in pink, each looking its own way, and orange legs on webbed feet.
// Built facing +z with its feet on y = 0: a still body, a head that turns on the neck, two wings that open from the
// shoulder.
import { THREE, fuse } from './kit.js';
import { ball, big, rod, lobe, hoop, put, tilt, squash, eye, gloss } from './toy.js';

const G = {
  white: 0xf7f5ef, wing: 0x8d98a6, covert: 0xa4aeba, flight: 0x74808d, tip: 0x24272c,
  beak: 0xedb945, hook: 0xdb9c35, spot: 0xcf4f45, mouth: 0xd66f55, tongue: 0xe8a096, leg: 0xe89a48, web: 0xdb8839, rim: 0xdb8f7e,
};
export const GULL_TALL = 0.78;   // to the top of its eyes

export function buildGull() {
  const gull = new THREE.Group();
  // a leg: feathers at the top, a knee, and three toes with the web between them
  const leg = s => {
    const x = s * 0.062;
    return [
      put(ball(0.042, G.white), x, 0.238, -0.01),
      rod([x, 0.225, -0.01], [x, 0.118, 0.022], 0.014, 0.012, G.leg, 8), put(ball(0.018, G.leg, 1, 1, 1, 10), x, 0.118, 0.022),
      rod([x, 0.118, 0.022], [x, 0.014, -0.004], 0.012, 0.013, G.leg, 8),
      ...[-1, 0, 1].map(i => rod([x, 0.012, -0.004], [x + i * 0.044 + s * 0.006, 0.008, 0.088 - Math.abs(i) * 0.016], 0.012, 0.008, G.leg, 6)),
      put(ball(1, G.web, 0.044, 0.005, 0.044, 10), x + s * 0.005, 0.006, 0.046),
      rod([x, 0.012, -0.004], [x, 0.008, -0.032], 0.009, 0.006, G.leg, 6),
    ];
  };
  gull.add(fuse([
    put(tilt(big(1, G.white, 0.16, 0.15, 0.25), -0.32), 0, 0.345, -0.02),                   // the body, breast up
    put(big(1, G.white, 0.138, 0.15, 0.13), 0, 0.41, 0.1),                                  // the breast
    put(tilt(ball(1, G.white, 0.108, 0.15, 0.105, 22), 0.25), 0, 0.47, 0.125),              // the neck, wide where it leaves the breast
    ...[-1, 0, 1].map(i => put(tilt(ball(1, G.white, 0.036, 0.01, 0.1, 10), -0.25, i * 0.32), i * 0.042, 0.252, -0.29)),   // the tail, fanned
    ...leg(-1), ...leg(1),
  ]));

  const head = put(new THREE.Group(), 0, 0.56, 0.15);
  // the two eyes: [x, y, z, size, looking across, looking up]
  const SKULL = [0, 0.075, 0.02];
  const EYES = [[-0.066, 0.158, 0.085, 0.066, -0.25, 0.15], [0.07, 0.148, 0.09, 0.056, 0.3, -0.2]];
  head.add(fuse([
    put(big(0.118, G.white, 1, 0.95, 1), ...SKULL),
    ...EYES.map(([x, y, z, r]) => hoop(SKULL, [x, y, z], 1 - 0.42 * r / Math.hypot(x - SKULL[0], y - SKULL[1], z - SKULL[2]), r * 0.93, 0.0075, G.rim)),   // the pink ring where each eye sits in the head
    squash(rod([0, 0.072, 0.1], [0, 0.05, 0.325], 0.045, 0.02, G.beak, 14), 1, 1, 0.72),    // the upper beak, long and flattened
    put(ball(1, G.hook, 0.021, 0.027, 0.024, 12), 0, 0.036, 0.335),                         // hooked down at the tip
    ...[-1, 1].map(s => put(ball(0.006, G.hook, 1, 1, 1, 6), s * 0.02, 0.083, 0.2)),        // nostrils
    lobe([0, 0.046, 0.12], [0, 0.004, 0.26], 0.02, G.mouth, 10),                            // inside the mouth
    put(tilt(ball(1, G.tongue, 0.014, 0.008, 0.05, 8), 0.42), 0, 0.012, 0.2),
    squash(rod([0, 0.035, 0.1], [0, -0.042, 0.275], 0.036, 0.014, G.beak, 14), 1, 1, 0.6),  // the lower beak, hanging open
    put(ball(1, G.spot, 0.019, 0.013, 0.022, 10), 0, -0.036, 0.248),                        // a gull's red spot
  ]));
  head.add(fuse(EYES.flatMap(([x, y, z, r, lx, ly]) => eye(x, y, z, r, lx, ly, 0.3)), gloss()));
  gull.add(head);

  // a wing, folded: the shoulder, two rows of coverts laid like tiles, the long secondaries under them, and the
  // black primaries reaching back past the tail, each with its white tip
  const wings = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.14, 0.46, 0.07);
    const feather = (c, w, h, l, x, y, z, rx = 0) => put(tilt(ball(1, G[c], w, h, l, 12), rx), s * x, y, z);
    pivot.add(fuse([
      feather('wing', 0.045, 0.09, 0.15, 0.012, -0.05, -0.07, -0.15),
      ...[0, 1, 2].map(i => feather('covert', 0.02, 0.04, 0.062, 0.05 - i * 0.004, -0.02 - i * 0.012, -i * 0.075, -0.2)),
      ...[0, 1, 2, 3].map(i => feather('wing', 0.02, 0.045, 0.075, 0.046 - i * 0.006, -0.085 - i * 0.006, 0.01 - i * 0.075, -0.15)),
      ...[0, 1, 2, 3].map(i => feather('flight', 0.016, 0.032, 0.1, 0.03 - i * 0.004, -0.135 + i * 0.012, -0.12 - i * 0.06, 0.1)),
      ...[0, 1, 2].map(i => feather('tip', 0.013, 0.026, 0.105, 0.012 - i * 0.012, -0.11 + i * 0.022, -0.36 - i * 0.035, 0.25)),
      ...[0, 1, 2].map(i => put(ball(0.011, G.white, 1, 1, 1, 8), s * (0.02 - i * 0.012), -0.1 + i * 0.024, -0.44 - i * 0.035)),
    ]));
    pivot.rotation.x = -0.28;   // along the body, which is carried breast up
    gull.add(pivot); return pivot;
  });
  return { gull, gullHead: head, wings };
}
