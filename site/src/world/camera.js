// Camera rig: a framed overview of the whole die, or a smooth follow of the person.
import * as THREE from 'three';

// steeper on portrait screens so the die fills more of the height
const elevation = () => THREE.MathUtils.degToRad(innerWidth / innerHeight < 0.8 ? 68 : 52);
const TOP = 70, BOTTOM = 64, SIDE = 12; // px kept free for the header and the stepper

export function createCameraRig(viewport, road, getLabelBoxes) {
  const { camera } = viewport;
  const look = new THREE.Vector3(0, 0, -1);
  const goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();
  const overviewPos = new THREE.Vector3(), overviewLook = new THREE.Vector3(0, 0, -1);
  let mode = 'overview';
  const probe = new THREE.PerspectiveCamera();
  const v = new THREE.Vector3();

  // the camera's view offset already centres the picture in the space left of the card; this keeps the framing inside it too
  const cardInset = () => (innerWidth > 720 ? viewport.inset : 0);
  const drawerInset = () => (innerWidth <= 720 ? viewport.insetBottom : 0);

  function fits(dist, w, h) {
    probe.copy(camera);
    // the applied view offset may still be easing to the card inset: frame for where the picture will settle
    probe.setViewOffset(w, h, cardInset() / 2, drawerInset() / 2, w, h);
    const R = w - SIDE - cardInset(), B = h - Math.max(BOTTOM, drawerInset() + 8);
    const e = elevation();
    probe.position.set(overviewLook.x, Math.sin(e) * dist, overviewLook.z + Math.cos(e) * dist);
    probe.lookAt(overviewLook);
    probe.updateMatrixWorld();
    const toPx = p => { v.copy(p).project(probe); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }; };
    const { x0, x1, z0, z1 } = road.bounds;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
      const p = toPx(new THREE.Vector3(x, 0, z));
      if (p.x < SIDE || p.x > R || p.y < TOP || p.y > B) return false;
    }
    for (const b of getLabelBoxes()) {
      const p = toPx(b.anchor);
      const left = b.align === 'center' ? p.x - b.w / 2 : p.x, right = left + b.w;
      if (left < SIDE || right > R || p.y - b.h < TOP || p.y > B) return false;
    }
    return true;
  }

  function computeOverview() {
    const w = innerWidth, h = innerHeight;
    let lo = 30, hi = 900;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (fits(mid, w, h)) hi = mid; else lo = mid; }
    const e = elevation();
    overviewPos.set(overviewLook.x, Math.sin(e) * hi, overviewLook.z + Math.cos(e) * hi);
  }

  function followGoal(target) {
    // far enough back to see the station's building, aimed a little past the walker towards it
    const k = innerWidth <= 720 ? 1.4 : 1;
    goalLook.set(target.x, 1.5, target.z - 3);
    goalPos.set(target.x, 31 * k, target.z - 3 + 30 * k);
  }

  return {
    get mode() { return mode; },
    overview() { mode = 'overview'; computeOverview(); },
    follow() { mode = 'follow'; },
    // 'hold': someone else (the finale) drives the camera through setPose, keeping the look target in step
    hold() { mode = 'hold'; },
    setPose(pos, at) { camera.position.copy(pos); look.copy(at); camera.lookAt(look); },
    lookTarget() { return look.clone(); },
    refit() { computeOverview(); },
    cut(target) {
      if (mode === 'hold') return;
      if (mode === 'overview') { goalPos.copy(overviewPos); goalLook.copy(overviewLook); } else followGoal(target);
      camera.position.copy(goalPos); look.copy(goalLook); camera.lookAt(look);
    },
    update(dt, target) {
      if (mode === 'hold') return;
      if (mode === 'overview') { goalPos.copy(overviewPos); goalLook.copy(overviewLook); } else followGoal(target);
      const a = 1 - Math.exp(-dt * 3.5);
      camera.position.lerp(goalPos, a);
      look.lerp(goalLook, a);
      camera.lookAt(look);
    },
  };
}
