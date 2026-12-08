// The finale: the camera pulls back until the whole chip is one die on a wafer of identical dies.
import * as THREE from 'three';
import { P, mat } from './kit.js';

const PITCH_X = 95, PITCH_Z = 85, R = 380;
const T = { hold: 0.6, pull: 3.6, after: 0.8 };
const TOTAL = T.hold + T.pull + T.after;
const easeInOut = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

let active = null;

// Removes the wafer and gives the camera back. Safe to call when nothing is playing.
export function clearFinale() {
  if (!active) return;
  const a = active; active = null;
  a.removeUpdater();
  a.world.scene.remove(a.group);
  a.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  if (a.world.ground) a.world.ground.visible = true;
  Object.assign(a.world.camera, { near: a.near, far: a.far });
  a.world.camera.updateProjectionMatrix();
  a.resolve();
}

// world: { scene, camera, rig, centre:{x,z}, dieSize:{w,d}, ground, reducedMotion, addUpdater(fn) → remove, onFinaleEnd() }
export function playFinale(world) {
  clearFinale();
  const { scene, camera, rig, centre } = world;
  const group = new THREE.Group();
  scene.add(group);

  const wafer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.6, 160), mat(0xd5d8ec));
  wafer.position.set(centre.x, -1.3, centre.z);
  wafer.receiveShadow = true;
  group.add(wafer);

  // every whole die that fits on the wafer, except the one we live on
  const cells = [];
  const hw = world.dieSize.w / 2, hd = world.dieSize.d / 2;
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    if (!i && !j) continue;
    const x = i * PITCH_X, z = j * PITCH_Z;
    if (Math.hypot(Math.abs(x) + hw, Math.abs(z) + hd) <= R - 4) cells.push({ x: centre.x + x, z: centre.z + z, d: Math.hypot(x, z) / R });
  }
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(world.dieSize.w + 7, 0.9, world.dieSize.d + 7), mat(P.board), cells.length);
  const top = new THREE.InstancedMesh(new THREE.BoxGeometry(world.dieSize.w, 0.6, world.dieSize.d), mat(P.floor), cells.length);
  group.add(base, top);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const placeDies = t => {
    cells.forEach((c, n) => {
      const k = easeInOut(seg(t, T.hold + 0.4 + 2.2 * c.d, T.hold + 1.0 + 2.2 * c.d));
      s.setScalar(Math.max(k, 0.001));
      m4.compose(p.set(c.x, -0.85 - (1 - k) * 8, c.z), q, s); base.setMatrixAt(n, m4);
      m4.compose(p.set(c.x, -0.3 - (1 - k) * 8, c.z), q, s); top.setMatrixAt(n, m4);
    });
    base.instanceMatrix.needsUpdate = top.instanceMatrix.needsUpdate = true;
  };

  // camera path: from where it is now to high above the wafer, distance growing geometrically
  const look0 = rig.lookTarget(), pos0 = camera.position.clone();
  const dir0 = pos0.clone().sub(look0), d0 = dir0.length(); dir0.normalize();
  const e = THREE.MathUtils.degToRad(62);
  const dir1 = new THREE.Vector3(0, Math.sin(e), Math.cos(e));
  const d1 = (R * 1.1) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect));
  const look1 = new THREE.Vector3(centre.x, -1, centre.z);
  const look = new THREE.Vector3(), dir = new THREE.Vector3(), pos = new THREE.Vector3();
  const poseCamera = t => {
    const k = easeInOut(seg(t, T.hold, T.hold + T.pull));
    look.lerpVectors(look0, look1, k);
    dir.lerpVectors(dir0, dir1, k).normalize();
    const d = d0 * Math.pow(d1 / d0, k);
    pos.copy(look).addScaledVector(dir, d);
    camera.near = Math.max(1, d * 0.01); camera.far = Math.max(900, d * 3);
    camera.updateProjectionMatrix();
    rig.setPose(pos, look);
  };

  return new Promise(resolve => {
    let t = 0;
    const state = { world, group, near: camera.near, far: camera.far, resolve, removeUpdater: () => {} };
    active = state;
    if (world.ground) world.ground.visible = false;
    rig.hold();
    const step = dt => {
      t = world.reducedMotion ? TOTAL : t + dt;
      placeDies(t); poseCamera(t);
      if (t >= TOTAL && active === state) {
        state.removeUpdater();
        state.removeUpdater = () => {};
        world.onFinaleEnd();
        resolve();
      }
    };
    state.removeUpdater = world.addUpdater(step);
    step(0);
  });
}
