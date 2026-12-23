// What makes the board a small town: the second row's paving and hedge, lamp posts along the road, and little carts
// carrying wafers up and down it. The sea lion can kick a cart over and knock a lamp post into swaying (lib/play.js).
import { THREE, P, mat, box, at, canvasTex } from './kit.js';
import { ROAD_HALF, offsetPoint, laneOffset, LANE_HALF } from '../lib/path.js';
import { spurOnLaneSide } from '../lib/lanes.js';
import { footprintRect, LAYOUT } from '../lib/layout.js';
import { STATIONS, SPURS, STOPS } from '../../data.js';
import { KICK, tumble, landing, sway, flicker, SWAY_TIME, rayHitsBall, stepNear } from '../lib/play.js';

const BLOCK = 0x9dbda6, HEDGE = 0x527c66;   // the second row's paving, and the hedge behind it
const CART_STRIPES = [0x7398c6, 0xe19c6f, 0x8db285, 0xcb7a72];
const CART_OFF = 1.0, CART_SPEED = 2.4;
const CART_MID = 0.3;      // the height of a cart's middle: a kicked one rolls about it
const WAFER = 3;           // which of a cart's parts is its wafer
const LAMP_REACH = 0.6, HOLD = 12;   // how near the walker comes to knock a lamp post; how long a clicked cart waits to be kicked

export function createProps(road, reducedMotion = false) {
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const inst = (geo, material, n) => { const m = new THREE.InstancedMesh(geo, material, n); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  // ---- the second row is its own block: its buildings stand on paving that runs up from their road, and a hedge
  // closes the block off from the first road behind it, so from up there it reads as "the next street", not "this one"
  const row2 = STATIONS.filter(s => LAYOUT[s.id].side === 'right').map(s => footprintRect(road, s.id));
  if (row2.length) {
    const bx0 = Math.min(...row2.map(r => r.x0)) - 2.2, bx1 = Math.max(...row2.map(r => r.x1)) + 2.2;
    const back = Math.min(...row2.map(r => r.z0)) - 0.7, front = Math.max(...row2.map(r => r.z1)) + 0.3;
    // a branch off this road runs up through the block: the paving opens for its road, its lanes and its bench,
    // and the hedge leaves a gap where the bench stands
    const benches = SPURS.filter(sp => spurOnLaneSide(road, sp.id)).map(sp => ({ x: sp.pos[0], ...footprintRect(road, sp.id) }));
    const gaps = benches.map(b => [Math.min(b.x - ROAD_HALF, b.x0) - 0.5, Math.max(b.x + laneOffset(6) + LANE_HALF + 0.35, b.x1) + 0.5]).sort((a, b) => a[0] - b[0]);
    let x = bx0;
    for (const [g0, g1] of [...gaps, [bx1, bx1]]) {
      if (g0 - x > 0.5) {
        const paving = at(box(g0 - x, 0.07, front - back, BLOCK, 0.03), (x + g0) / 2, 0.035, (back + front) / 2);
        paving.castShadow = false; g.add(paving);
      }
      x = Math.max(x, g1);
    }
    const spots = [];
    for (let x = bx0 + 0.75; x < bx1; x += 1.5) {
      if (road.main.nearest(x, back - 0.75).d > 6.1 && !benches.some(b => x > b.x0 - 1.2 && x < b.x1 + 1.2)) spots.push(x);
    }
    const hedge = inst(box(1.42, 0.62, 0.66, HEDGE, 0.2).geometry, mat(HEDGE, { roughness: 0.95 }), spots.length);
    spots.forEach((x, i) => hedge.setMatrixAt(i, m4.compose(pos.set(x, 0.31, back - 0.75), q.identity(), scl.set(1, 1 + ((i * 7) % 3) * 0.06, 1))));
  }

  // ---- lamp posts: on the left of travel (the side without the pavement), leaning over the road, skipping the stations
  const stops = STOPS.map(s => { const a = road.stationAt[s.id]; return road[a.track].pointAt(a.s); });
  const plots = STOPS.map(s => footprintRect(road, s.id));
  const lamps = [];
  for (let s = 5; s < road.main.length - 5; s += 8.5) {
    const p = offsetPoint(road.main, s, -(ROAD_HALF + 0.7)), t = road.main.tangentAt(s);
    if (stops.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 5.4)) continue;
    if (plots.some(r => p.x > r.x0 - 0.9 && p.x < r.x1 + 0.9 && p.z > r.z0 - 0.9 && p.z < r.z1 + 0.9)) continue;
    lamps.push({ p, a: Math.atan2(-t.z, t.x) });
  }
  const pole = mat(0x5b6878, { roughness: 0.7 });
  const poles = inst(new THREE.CylinderGeometry(0.055, 0.07, 2.5, 8), pole, lamps.length);
  const feet = inst(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12), pole, lamps.length);
  const arms = inst(new THREE.BoxGeometry(0.06, 0.06, 0.6), pole, lamps.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }), lamps.length);
  g.add(bulbs);
  // feet stay put; the pole, its arm and its bulb lean together about the foot when the post is knocked
  const lit = new THREE.Color(0xffffff), dim = new THREE.Color(0x4a4640), tiltQ = new THREE.Quaternion(), lampQ = new THREE.Quaternion(), axis = new THREE.Vector3();
  const LAMP_PARTS = [[poles, 0, 1.25], [arms, 0.27, 2.47], [bulbs, 0.55, 2.32]];   // each part: how far out over the road, how high
  function placeLamp(i) {
    const l = lamps[i];
    tiltQ.setFromAxisAngle(axis.set(l.dz, 0, -l.dx), sway(l.t));   // about the level axis across the push: the top leans the way it was pushed
    lampQ.multiplyQuaternions(tiltQ, l.q);
    for (const [mesh, out, high] of LAMP_PARTS) {
      pos.set(l.over.x * out, high, l.over.z * out).applyQuaternion(tiltQ);
      mesh.setMatrixAt(i, m4.compose(pos.set(l.p.x + pos.x, pos.y, l.p.z + pos.z), lampQ, scl.set(1, 1, 1)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    bulbs.setColorAt(i, flicker(l.t) ? lit : dim); bulbs.instanceColor.needsUpdate = true;
  }
  lamps.forEach((l, i) => {
    l.q = new THREE.Quaternion().setFromAxisAngle(up, l.a);
    l.over = new THREE.Vector3(0, 0, 1).applyQuaternion(l.q);   // local +z points from the pole to the road (the pole stands on the left of travel)
    l.t = Infinity; l.dx = 1; l.dz = 0;                         // t: seconds since it was last knocked
    feet.setMatrixAt(i, m4.compose(pos.set(l.p.x, 0.07, l.p.z), l.q, scl.set(1, 1, 1)));
    placeLamp(i);
  });
  // (dx, dz): the way the post is pushed
  function knock(i, dx, dz) {
    const l = lamps[i], len = Math.hypot(dx, dz);
    if (l.t < 0.6) return;   // already just knocked
    l.t = 0; l.dx = len ? dx / len : 1; l.dz = len ? dz / len : 0;
  }

  // ---- wafer carts: two each way, keeping to the right. Every part is one instanced draw for all the carts.
  const waferTop = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.35, map: canvasTex(128, 128, (c, w) => {
    c.fillStyle = '#cfd3f2'; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(90,96,160,0.55)'; c.lineWidth = 2;
    for (let i = 10; i < w; i += 18) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
  }) });
  const rim = mat(0xb9bde0, { roughness: 0.4, metalness: 0.3 });
  const N = CART_STRIPES.length, local = (x, y, z, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
  // a moving part's bounds change every frame, so these are never culled
  const part = (geo, material, at, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, material, N * at.length); m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; g.add(m);
    return { mesh: m, at };
  };
  const parts = [
    part(box(0.98, 0.26, 0.62, 0xfdfaf3, 0.08).geometry, mat(0xfdfaf3, { roughness: 0.7 }), [local(0, 0.3, 0)]),
    part(box(1.0, 0.07, 0.64, 0xffffff, 0.02).geometry, mat(0xffffff), [local(0, 0.26, 0)]),                       // the stripe, coloured per cart
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), mat(P.dark), [-0.3, 0.3].flatMap(dx => [-0.31, 0.31].map(dz => local(dx, 0.1, dz, Math.PI / 2))), false),
    part(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 28), [rim, waferTop, rim], [local(-0.05, 0.47, 0)]),
    part(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), [local(0.42, 0.47, 0)], false),   // a lamp at the front
  ];
  CART_STRIPES.forEach((stripe, i) => { parts[1].mesh.setColorAt(i, col.set(stripe)); parts[4].mesh.setColorAt(i, col.set(stripe)); });
  const L = road.main.length, S0 = 1, S1 = L - 2.6;
  // kicked: seconds since the kick, or -1. hold: seconds it still waits where it was clicked. calm: seconds before it can be kicked again.
  const carts = CART_STRIPES.map((_, i) => { const dir = i % 2 ? -1 : 1; return { dir, s: S0 + (S1 - S0) * ((i >> 1) * 0.5 + (dir > 0 ? 0.18 : 0.43)), kicked: -1, hold: 0, calm: 0 }; });
  const cartAt = c => offsetPoint(road.main, c.s, CART_OFF * c.dir);
  // a cart grows out of the road at one end and sinks back at the other
  const size = c => Math.max(0.001, Math.min(1, (c.s - S0) / 1.2, (S1 - c.s) / 1.2));
  const cartM = new THREE.Matrix4(), driveQ = new THREE.Quaternion(), rollQ = new THREE.Quaternion(), down = new THREE.Vector3();
  const placeCarts = () => {
    carts.forEach((c, i) => {
      const p = cartAt(c), t = road.main.tangentAt(c.s);
      driveQ.setFromAxisAngle(up, Math.atan2(-t.z * c.dir, t.x * c.dir));
      let wafer = null;
      if (c.kicked < 0) cartM.compose(pos.set(p.x, 0.02, p.z), driveQ, scl.setScalar(size(c)));
      else {
        // kicked: it flies to where it lands, rolling about its middle over the level axis across the kick
        const T = tumble(c.kicked), x = p.x + (c.land.x - p.x) * T.out, z = p.z + (c.land.z - p.z) * T.out;
        rollQ.setFromAxisAngle(axis.set(c.kz, 0, -c.kx), T.roll);
        down.set(0, -CART_MID, 0).applyQuaternion(rollQ);
        cartM.compose(pos.set(x + down.x, 0.02 + CART_MID + T.y + down.y, z + down.z), q.multiplyQuaternions(rollQ, driveQ), scl.setScalar(1));
        if (!T.wafer.on) {   // the wafer is off on its own: from its seat on the cart to where it lies on the ground
          const W = T.wafer;
          q.setFromAxisAngle(axis, W.spin);
          wafer = m4.clone().compose(pos.set(x + (c.wland.x - x) * W.out, 0.49 - 0.45 * W.out + W.lift, z + (c.wland.z - z) * W.out), q, scl.setScalar(1));
        }
      }
      parts.forEach(({ mesh, at }, n) => {
        if (n === WAFER && wafer) mesh.setMatrixAt(i, wafer);
        else at.forEach((l, k) => mesh.setMatrixAt(i * at.length + k, m4.multiplyMatrices(cartM, l)));
      });
    });
    for (const { mesh } of parts) mesh.instanceMatrix.needsUpdate = true;
  };
  placeCarts();

  // a cart can be kicked or clicked while it drives at full size: not at the road's ends, not twice at once
  const free = c => c.kicked < 0 && c.calm <= 0 && size(c) >= 1 && !reducedMotion;
  let last = null;   // where the walker was a frame ago, while it is on the move: what it bumps is looked for along the step from there
  const api = {
    group: g,
    onKick: null,   // called with the cart's number as it is kicked
    // from: where the kick comes from; the cart is sent straight away from there
    kick(i, from) {
      const c = carts[i], p = cartAt(c);
      if (!free(c)) return false;
      let dx = p.x - from.x, dz = p.z - from.z; const len = Math.hypot(dx, dz);
      if (len < 1e-3) { const t = road.main.tangentAt(c.s); dx = t.z * c.dir; dz = -t.x * c.dir; } else { dx /= len; dz /= len; }
      c.kx = dx; c.kz = dz; c.kicked = 0; c.hold = 0;
      c.land = landing(p, { x: dx, z: dz }, KICK.far, plots, road.bounds);
      c.wland = landing(c.land, { x: dx, z: dz }, 0.9, plots, road.bounds, 0.4);
      api.onKick?.(i);
      return true;
    },
    // the cart under a click, if there is one to kick: its number, or -1
    pickCart(ray) {
      let best = -1, at = Infinity;
      carts.forEach((c, i) => {
        if (!free(c)) return;
        const p = cartAt(c), d = rayHitsBall(ray.origin, ray.direction, { x: p.x, y: 0.35, z: p.z }, 0.8);
        if (d !== null && d < at) { at = d; best = i; }
      });
      return best;
    },
    // a clicked cart stops and waits a while for the sea lion; returns where it stands
    hold(i) { carts[i].hold = HOLD; const p = cartAt(carts[i]); return { x: p.x, z: p.z }; },
    state: () => ({
      carts: carts.map(c => { const p = cartAt(c); return { x: p.x, z: p.z, kicked: c.kicked >= 0, held: c.hold > 0, free: free(c) }; }),
      lamps: lamps.map(l => ({ x: l.p.x, z: l.p.z, swaying: l.t < SWAY_TIME })),
    }),
    // walker: { x, z, moving }: where the sea lion is, and whether it is on the move
    update(dt, walker) {
      if (reducedMotion) return;
      const from = walker?.moving ? last ?? walker : null;   // null: standing, it bumps nothing
      last = walker?.moving ? { x: walker.x, z: walker.z } : null;
      carts.forEach((c, i) => {
        if (c.kicked >= 0) {
          const was = c.kicked; c.kicked += dt;
          // as it comes down it knocks any lamp post it lands beside
          if (was < KICK.fly && c.kicked >= KICK.fly) lamps.forEach((l, n) => { if (Math.hypot(l.p.x - c.land.x, l.p.z - c.land.z) < 0.9) knock(n, c.kx, c.kz); });
          if (tumble(c.kicked).done) { c.kicked = -1; c.calm = 1; }
          return;
        }
        c.calm = Math.max(0, c.calm - dt);
        if (c.hold > 0) c.hold -= dt;
        else { c.s += c.dir * CART_SPEED * dt; if (c.s > S1) c.s = S0; else if (c.s < S0) c.s = S1; }
        if (from && stepNear(from, walker, cartAt(c)) < KICK.reach) api.kick(i, walker);
      });
      placeCarts();
      lamps.forEach((l, i) => {
        if (from && stepNear(from, walker, l.p) < LAMP_REACH) {
          const sx = walker.x - from.x, sz = walker.z - from.z, going = Math.hypot(sx, sz) > 1e-6;   // pushed the way the walker goes
          knock(i, going ? sx : l.p.x - walker.x, going ? sz : l.p.z - walker.z);
        }
        if (l.t >= SWAY_TIME) return;
        l.t += dt; placeLamp(i);
      });
    },
  };
  return api;
}
