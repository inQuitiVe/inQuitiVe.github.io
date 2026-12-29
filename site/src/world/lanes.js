// Project lanes: one thin ribbon per chip beside the road, from its first stage to its last, branching up the
// FPGA spur where it was prototyped. Small stop markers sit where the lane meets a stage. highlight(id) dims the
// other lanes to 25 % and puts the line's train on the chosen one: one train, from the line's first stop to its
// last, calling at each (lib/train.js has the timetable). highlight(id, { from, to }) sends it one leg instead,
// from the stop the walker stands at to the next, where it waits.
import * as THREE from 'three';
import { laneProjects } from '../lib/content.js';
import { laneRanges, spurOnLaneSide, leftLane, lineRoute, routeAt, stopTaps } from '../lib/lanes.js';
import { trainAt, trainRun } from '../lib/train.js';
import { laneOffset, LANE_HALF, offsetPoint } from '../lib/path.js';
import { laneColor } from '../lib/paint.js';
import { ribbonGeometry } from './roadMesh.js';

const Y = 0.035, DIM = 0.25, TAP_HALF = 0.11, COPPER = 0xc2855a;
// the train: one car, a little wider than its lane. Seen from over the whole die it is drawn BIG times the size, to be found at all
const CAR = { l: 1.9, w: 0.66, h: 0.56 }, BIG = 1.7;
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), ONE = new THREE.Vector3(1, 1, 1);
const m4 = new THREE.Matrix4(), v = new THREE.Vector3();

// A straight strip of lane width from a to b (points in the ground plane).
function strip(a, b, half = LANE_HALF, y = Y) {
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = -dz / l * half, nz = dx / l * half;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    a.x + nx, y, a.z + nz, a.x - nx, y, a.z - nz, b.x + nx, y, b.z + nz, b.x - nx, y, b.z - nz], 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  g.computeVertexNormals();
  return g;
}

// Several flat pieces as one geometry: one draw for the whole lane.
function joined(parts) {
  const pos = [], idx = [];
  for (const g of parts) {
    const base = pos.length / 3;
    pos.push(...g.getAttribute('position').array);
    for (const i of g.getIndex().array) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

export function createLaneMeshes(road, { reducedMotion = false } = {}) {
  const group = new THREE.Group();
  const markerGeo = new THREE.RingGeometry(0.11, 0.3, 24), ringGeo = new THREE.RingGeometry(0.3, 0.4, 24);   // a stop is a via: a land with a hole

  const turns = spurOnLaneSide(road, 'fpga');
  let onRight = 0;
  const lanes = laneProjects().map(p => {
    const left = leftLane(road, p.id);
    const off = left.pieces.length ? 0 : laneOffset(onRight++), r = laneRanges(road, p.id, off);
    const mat = new THREE.MeshStandardMaterial({ color: laneColor(p.color), roughness: 0.85, transparent: true });
    const white = new THREE.MeshBasicMaterial({ color: 0xf3e6bd, transparent: true });
    const parts = [], add = geo => parts.push(geo);   // a lane is drawn as one mesh, however many pieces it has
    if (r.main) { add(ribbonGeometry(road.main, r.main[0], r.main[1], off - LANE_HALF, off + LANE_HALF, Y)); }
    if (r.spur) {
      // a spur on the lanes' side is met at a square corner; on the other side the lane crosses the road to it
      if (!turns) add(strip(offsetPoint(road.main, road.join.fpga, off), offsetPoint(road.fpga, 0, off)));
      add(ribbonGeometry(road.fpga, Math.max(0, r.spur[0] - LANE_HALF), r.spur[1], off - LANE_HALF, off + LANE_HALF, Y));
    }
    // a lane on the left of the road, branch to branch: each branch's piece runs a little past the corner, so the two meet square
    for (const q of left.pieces) {
      if (q.back) continue;   // the way back down a branch is on the lane already drawn
      const a = Math.min(q.s0, q.s1), b = Math.max(q.s0, q.s1);
      add(ribbonGeometry(road[q.track], q.track === 'main' ? a : Math.max(0, a - LANE_HALF), b, q.off - LANE_HALF, q.off + LANE_HALF, Y));
    }
    if (parts.length) { const m = new THREE.Mesh(joined(parts), mat); m.receiveShadow = true; group.add(m); }
    // every stop of a lane in two draws: the white discs, and the rings in the lane's colour
    const route = lineRoute(road, p.id, off), stops = route.stops.map(s => routeAt(road, route, s.d));
    for (const [geo, m, dy] of [[markerGeo, white, 0.004], [ringGeo, mat, 0.006]]) {
      const marks = new THREE.InstancedMesh(geo, m, stops.length);
      stops.forEach((q, k) => marks.setMatrixAt(k, m4.compose(v.set(q.x, Y + dy, q.z), FLAT, ONE)));
      group.add(marks);
    }
    return { id: p.id, off, mat, white, route };
  });

  // what ties the lines to a station: a copper trace under the stops there, across the lanes and on to the
  // station's plot. Stops in line with each other share one trace; where the road lies between, it crosses it.
  const taps = stopTaps(road, lanes.map(l => l.route)).map(t => strip(t.from, t.to, TAP_HALF, Y + 0.002));
  if (taps.length) { const m = new THREE.Mesh(joined(taps), new THREE.MeshStandardMaterial({ color: COPPER, roughness: 0.5, metalness: 0.3 })); m.receiveShadow = true; group.add(m); }

  // the train: a body in a light tint of its line's colour under a pale roof, its length along the way it faces.
  // Nothing in it is see-through, so it sorts with the solid things; it comes and goes by growing and shrinking.
  const train = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(CAR.w, CAR.h, CAR.l), new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  body.position.y = CAR.h / 2 + 0.06; body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(CAR.w * 0.78, 0.1, CAR.l * 0.86), new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.7 }));
  roof.position.y = CAR.h + 0.11;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(CAR.w * 0.6, 0.12, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff6d8, toneMapped: false }));
  lamp.position.set(0, CAR.h * 0.45, CAR.l / 2 + 0.01);
  train.add(body, roof, lamp); train.visible = false; group.add(train);

  let current = null, run = null, t = 0, at = null, big = false;
  const place = () => {
    const l = lanes.find(x => x.id === current);
    if (!l) { at = null; train.visible = false; return; }
    const a = trainAt(l.route.stops.map(s => s.d), t, run), q = routeAt(road, l.route, a.d);
    at = { d: a.d, stop: a.stop === null ? null : l.route.stops[a.stop].id, x: q.x, z: q.z };
    train.visible = a.show > 0;
    train.position.set(q.x, Y, q.z); train.rotation.y = q.heading; train.scale.setScalar(Math.max(a.show, 1e-3) * (big ? BIG : 1));
  };

  return {
    group,
    // leg: { from, to } stage ids, when the walker follows the line from one stop to the next
    highlight(id, leg = null) {
      const l = lanes.find(x => x.id === id);
      current = l ? id : null;
      for (const x of lanes) { const op = current && x.id !== current ? DIM : 1; x.mat.opacity = op; x.white.opacity = op; }
      if (l) { run = trainRun(l.route.stops.map(s => s.id), leg, reducedMotion); t = 0; body.material.color.set(l.mat.color).lerp(new THREE.Color(0xffffff), 0.3); }
      place();
    },
    // far: the picture is of the whole die
    update(dt, far = false) { big = far; if (current) { t += dt; place(); } },
    // the stop the lit line's train stands at, or null: between stops, or no line lit
    get calling() { return at?.stop ?? null; },
    list: () => lanes.map(l => ({ id: l.id, visible: l.mat.opacity > 0, highlighted: l.id === current, train: l.id === current ? at : null })),
  };
}
