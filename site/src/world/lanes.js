// Project lanes: one thin ribbon per chip beside the road, from its first stage to its last, branching up the
// FPGA spur where it was prototyped. Small stop markers sit where the lane meets a stage. highlight(id) dims the
// other lanes to 25 % and runs a light back and forth along the chosen one.
import * as THREE from 'three';
import { laneProjects } from '../lib/content.js';
import { laneRanges, spurOnLaneSide } from '../lib/lanes.js';
import { laneOffset, LANE_HALF, offsetPoint } from '../lib/path.js';
import { ribbonGeometry } from './roadMesh.js';

const Y = 0.035, DIM = 0.25, DOT_SPEED = 14;
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), ONE = new THREE.Vector3(1, 1, 1);
const m4 = new THREE.Matrix4(), v = new THREE.Vector3();

// A straight strip of lane width from a to b (points in the ground plane).
function strip(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = -dz / l * LANE_HALF, nz = dx / l * LANE_HALF;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    a.x + nx, Y, a.z + nz, a.x - nx, Y, a.z - nz, b.x + nx, Y, b.z + nz, b.x - nx, Y, b.z - nz], 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  g.computeVertexNormals();
  return g;
}

export function createLaneMeshes(road) {
  const group = new THREE.Group();
  const markerGeo = new THREE.CircleGeometry(0.3, 24), ringGeo = new THREE.RingGeometry(0.3, 0.4, 24);
  const dotGeo = new THREE.SphereGeometry(0.3, 16, 12);

  const turns = spurOnLaneSide(road, 'fpga');
  const lanes = laneProjects().map((p, i) => {
    const off = laneOffset(i), r = laneRanges(road, p.id, off);
    const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.85, transparent: true });
    const white = new THREE.MeshBasicMaterial({ color: 0xfbfaf7, transparent: true });
    const add = geo => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; group.add(m); };
    const paths = [];
    if (r.main) { add(ribbonGeometry(road.main, r.main[0], r.main[1], off - LANE_HALF, off + LANE_HALF, Y)); paths.push({ track: road.main, s0: r.main[0], s1: r.main[1] }); }
    if (r.spur) {
      // a spur on the lanes' side is met at a square corner; on the other side the lane crosses the road to it
      if (!turns) add(strip(offsetPoint(road.main, road.join.fpga, off), offsetPoint(road.fpga, 0, off)));
      add(ribbonGeometry(road.fpga, Math.max(0, r.spur[0] - LANE_HALF), r.spur[1], off - LANE_HALF, off + LANE_HALF, Y));
      paths.push({ track: road.fpga, s0: r.spur[0], s1: r.spur[1] });
    }
    // every stop of a lane in two draws: the white discs, and the rings in the lane's colour
    const stops = p.lane.map(st => offsetPoint(road.main, road.stationAt[st].s, off));
    if (p.fpga) stops.push(offsetPoint(road.fpga, road.fpga.length, off));
    for (const [geo, m, dy] of [[markerGeo, white, 0.004], [ringGeo, mat, 0.006]]) {
      const marks = new THREE.InstancedMesh(geo, m, stops.length);
      stops.forEach((q, k) => marks.setMatrixAt(k, m4.compose(v.set(q.x, Y + dy, q.z), FLAT, ONE)));
      group.add(marks);
    }
    const dots = paths.map(() => {
      const d = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).lerp(new THREE.Color(0xffffff), 0.45), toneMapped: false }));
      d.visible = false; group.add(d); return d;
    });
    return { id: p.id, off, mat, white, paths, dots };
  });

  let current = null, phase = 0;
  const tri = x => 1 - Math.abs(1 - (x % 2));

  return {
    group,
    highlight(id) {
      current = lanes.some(l => l.id === id) ? id : null;
      phase = 0;
      for (const l of lanes) {
        const op = current && l.id !== current ? DIM : 1;
        l.mat.opacity = op; l.white.opacity = op;
        l.dots.forEach(d => { d.visible = l.id === current; });
      }
    },
    update(dt) {
      const l = lanes.find(x => x.id === current);
      if (!l) return;
      phase += dt;
      l.paths.forEach(({ track, s0, s1 }, k) => {
        const s = s0 + (s1 - s0) * tri(phase * DOT_SPEED / Math.max(s1 - s0, 1));
        const q = offsetPoint(track, s, l.off);
        l.dots[k].position.set(q.x, 0.3, q.z);
      });
    },
    list: () => lanes.map(l => ({ id: l.id, visible: l.mat.opacity > 0, highlighted: l.id === current })),
  };
}
