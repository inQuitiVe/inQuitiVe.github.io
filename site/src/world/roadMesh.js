// Road ribbons (main S-road and the branches), the pavement the project lanes are painted on, centre dashes,
// station rings and the "To the fab" gate.
import { THREE, P, mat, box, at, canvasTex, css } from './kit.js';
import { ROAD_HALF, laneOffset, LANE_HALF } from '../lib/path.js';
import { STATIONS, STOPS, PROJECTS } from '../../data.js';

// A flat strip following a track between two lateral offsets (positive = right of travel).
export function ribbonGeometry(track, s0, s1, offA, offB, y, step = 0.5) {
  const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / step));
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * (i / n), p = track.pointAt(s), t = track.tangentAt(s);
    for (const o of [offA, offB]) pos.push(p.x - t.z * o, y, p.z + t.x * o);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // counter-clockwise from above: faces up
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function strip(track, s0, s1, a, b, y, material) {
  const m = new THREE.Mesh(ribbonGeometry(track, s0, s1, a, b, y), material);
  m.receiveShadow = true;
  return m;
}

export function createRoadMesh(road) {
  const g = new THREE.Group();
  const surface = mat(P.road, { side: THREE.DoubleSide });
  const edge = mat(P.roadEdge, { side: THREE.DoubleSide });
  const walk = mat(P.walk, { side: THREE.DoubleSide });
  // chips run in lanes beside the main road and beside a branch that chips go down; other branches are bare road
  const laned = t => t === 'main' || Object.values(PROJECTS).some(p => p[t]);
  for (const t of road.tracks) {
    const tr = road[t];
    g.add(strip(tr, 0, tr.length, -ROAD_HALF, ROAD_HALF, 0.02, surface));
    g.add(strip(tr, 0, tr.length, -ROAD_HALF, -ROAD_HALF + 0.1, 0.03, edge));
    g.add(strip(tr, 0, tr.length, ROAD_HALF - 0.1, ROAD_HALF, 0.03, edge));
    // the pavement runs along the right of travel, under the lanes (on a branch it starts clear of the main road)
    // (on the main road it starts with the first row: the lead-in from the start station is bare road)
    if (laned(t)) g.add(strip(tr, t === 'main' ? road.lead : ROAD_HALF, tr.length, ROAD_HALF, laneOffset(6) + LANE_HALF + 0.35, 0.012, walk));
  }

  // centre dashes
  const dashes = [];
  for (const t of road.tracks) for (let s = 1.5; s < road[t].length - 1; s += 3) dashes.push([t, s]);
  const dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.02, 0.12), mat(P.roadDash), dashes.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  dashes.forEach(([t, s], i) => {
    const p = road[t].pointAt(s), tg = road[t].tangentAt(s);
    q.setFromAxisAngle(up, Math.atan2(-tg.z, tg.x));
    dashMesh.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, 0.04, p.z), q, one));
  });
  g.add(dashMesh);

  // where each station meets the road: a ring in the stage colour over a faint disc. Standing in it opens the stage.
  for (const st of STOPS) {
    const at0 = road.stationAt[st.id], p = road[at0.track].pointAt(at0.s);
    const ring = new THREE.Mesh(new THREE.RingGeometry(ROAD_HALF + 0.24, ROAD_HALF + 0.5, 64), new THREE.MeshBasicMaterial({ color: st.color }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(ROAD_HALF + 0.24, 64), new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.16, depthWrite: false }));
    ring.rotation.x = disc.rotation.x = -Math.PI / 2;
    g.add(at(disc, p.x, 0.045, p.z), at(ring, p.x, 0.05, p.z));
  }

  // "To the fab" gate where the road leaves the die
  const end = road.main.pointAt(road.main.length - 1.6);
  const gate = new THREE.Group();
  const gateCol = new THREE.Color(STATIONS[6].color).lerp(new THREE.Color(0xffffff), 0.35).getHex();
  for (const dz of [-ROAD_HALF - 0.7, ROAD_HALF + 0.7]) gate.add(at(box(0.5, 4.2, 0.5, gateCol), 0, 2.1, dz));
  gate.add(at(box(0.7, 0.6, 2 * ROAD_HALF + 2.4, gateCol), 0, 4.3, 0));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2 * ROAD_HALF + 2, 0.5), new THREE.MeshStandardMaterial({
    map: canvasTex(512, 64, (c, w, h) => {
      c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
      c.fillStyle = P.ink; c.font = '500 30px "IBM Plex Mono"'; c.textBaseline = 'middle';
      c.fillText('TO THE FAB  →', 24, h / 2 + 2);
      c.fillStyle = css(STATIONS[6].color); c.fillRect(w - 40, 18, 22, 28);
    }), roughness: 0.95,
  }));
  sign.rotation.y = -Math.PI / 2;
  gate.add(at(sign, -0.36, 4.3, 0));
  gate.position.set(end.x, 0, end.z);
  g.add(gate);
  return g;
}
