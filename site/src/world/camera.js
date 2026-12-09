// Camera rig: a framed overview of the whole die, or a smooth follow of the person; either can be zoomed, and slid
// about by dragging.
import * as THREE from 'three';

// steeper on portrait screens so the die fills more of the height
const elevation = () => THREE.MathUtils.degToRad(innerWidth / innerHeight < 0.8 ? 68 : 52);
const TOP = 70, BOTTOM = 64, SIDE = 12; // px kept free for the header and the stepper
// 1x is the framing without zoom: the follow view goes either way, the overview only closer than "everything fits".
// Zoomed right out, the follow view takes in the rows on either side, so a spot far from the walker can be clicked.
const FOLLOW_ZOOM = [0.35, 2.6], OVERVIEW_ZOOM = [1, 3.5];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function createCameraRig(viewport, road, getLabelBoxes) {
  const { camera } = viewport;
  const look = new THREE.Vector3(0, 0, -1);
  const goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();
  const overviewPos = new THREE.Vector3(), overviewLook = new THREE.Vector3((road.bounds.x0 + road.bounds.x1) / 2, 0, (road.bounds.z0 + road.bounds.z1) / 2);
  let mode = 'overview';
  const probe = new THREE.PerspectiveCamera();
  const v = new THREE.Vector3();
  // the follow zoom is kept from station to station; the overview's zoom and pan last until the overview is asked for again
  let followZoom = 1, overviewZoom = 1;
  const pan = new THREE.Vector3();
  // the follow view dragged off the walker: the ground point it looks at instead, until it is sent back to them
  let free = null;
  const hit2 = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();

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
    // far enough back to see the station's building, aimed a little past the walker towards it;
    // zooming in closes on the walker rather than on that point
    const k = innerWidth <= 720 ? 1.4 : 1;
    if (free) goalLook.set(free.x, 1.5, free.z);
    else goalLook.set(target.x, 1.5, target.z - 3 / Math.max(followZoom, 1));
    goalPos.set(0, 31 * k - 1.5, 30 * k).divideScalar(followZoom).add(goalLook);
  }

  // the fitted overview, moved towards its look point by the zoom and slid over the die by the pan
  function overviewGoal() {
    goalLook.copy(overviewLook).add(pan);
    goalPos.copy(overviewPos).sub(overviewLook).divideScalar(overviewZoom).add(goalLook);
  }

  function zoomOverview(factor, px, py) {
    const z = clamp(overviewZoom * factor, ...OVERVIEW_ZOOM);
    if (z === overviewZoom) return;
    // the ground under the pointer, seen from where the camera is heading (not from mid-ease, so a run of wheel events adds up)
    overviewGoal();
    probe.copy(camera);
    probe.setViewOffset(innerWidth, innerHeight, cardInset() / 2, drawerInset() / 2, innerWidth, innerHeight);
    probe.position.copy(goalPos); probe.lookAt(goalLook); probe.updateMatrixWorld();
    ray.setFromCamera(ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), probe);
    const g = ray.ray.intersectPlane(ground, hit) ?? goalLook;
    // the camera only ever translates, so shrinking its look point towards that spot keeps the spot under the pointer
    const f = overviewZoom / z;
    pan.set(g.x + (goalLook.x - g.x) * f - overviewLook.x, 0, g.z + (goalLook.z - g.z) * f - overviewLook.z);
    overviewZoom = z;
    clampPan();
  }

  // the pan has no room left at 1x, so zooming all the way out always ends on the fitted overview
  function clampPan() {
    const { x0, x1, z0, z1 } = road.bounds, room = (1 - 1 / overviewZoom) / 2;
    pan.x = clamp(pan.x, (x0 - x1) * room, (x1 - x0) * room);
    pan.z = clamp(pan.z, (z0 - z1) * room, (z1 - z0) * room);
  }

  function groundAt(px, py, out) {
    ray.setFromCamera(ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
    return ray.ray.intersectPlane(ground, out);
  }

  // Slides the view so that the ground under (x0, y0) on screen comes under (x1, y1). The camera only ever translates,
  // so it moves by the distance between those two spots, at once rather than easing: the picture stays under the finger.
  function panBy(x0, y0, x1, y1) {
    if (mode === 'hold') return;
    camera.updateMatrixWorld();
    if (!groundAt(x0, y0, hit) || !groundAt(x1, y1, hit2)) return;
    const { x0: bx0, x1: bx1, z0: bz0, z1: bz1 } = road.bounds;
    let dx = hit.x - hit2.x, dz = hit.z - hit2.z;
    if (mode === 'overview') {
      const px = pan.x, pz = pan.z;
      pan.x += dx; pan.z += dz; clampPan();
      dx = pan.x - px; dz = pan.z - pz;
    } else {
      // the view lets go of the walker where it is now, and may look anywhere on the die
      free ??= new THREE.Vector3(look.x, 0, look.z);
      const fx = free.x, fz = free.z;
      free.x = clamp(fx + dx, bx0, bx1); free.z = clamp(fz + dz, bz0, bz1);
      dx = free.x - fx; dz = free.z - fz;
    }
    camera.position.x += dx; camera.position.z += dz; look.x += dx; look.z += dz;
  }

  return {
    get mode() { return mode; },
    // the zoom of the view in use (the finale holds the camera from the follow view)
    get zoom() { return mode === 'overview' ? overviewZoom : followZoom; },
    // factor > 1 zooms in; the overview zooms towards the pointer at (px, py), the follow view about the walker
    zoomBy(factor, px, py) {
      if (mode === 'hold' || !(factor > 0)) return;
      if (mode === 'follow') followZoom = clamp(followZoom * factor, ...FOLLOW_ZOOM);
      else zoomOverview(factor, px, py);
    },
    panBy,
    // true while the follow view has been dragged off the walker
    get detached() { return mode === 'follow' && !!free; },
    recentre() { free = null; },
    overview() { mode = 'overview'; overviewZoom = 1; pan.set(0, 0, 0); computeOverview(); },
    follow() { mode = 'follow'; free = null; },
    // 'hold': someone else (the finale) drives the camera through setPose, keeping the look target in step
    hold() { mode = 'hold'; },
    setPose(pos, at) { camera.position.copy(pos); look.copy(at); camera.lookAt(look); },
    lookTarget() { return look.clone(); },
    refit() { computeOverview(); },
    cut(target) {
      if (mode === 'hold') return;
      if (mode === 'overview') overviewGoal(); else followGoal(target);
      camera.position.copy(goalPos); look.copy(goalLook); camera.lookAt(look);
    },
    update(dt, target) {
      if (mode === 'hold') return;
      if (mode === 'overview') overviewGoal(); else followGoal(target);
      const a = 1 - Math.exp(-dt * 3.5);
      camera.position.lerp(goalPos, a);
      look.lerp(goalLook, a);
      camera.lookAt(look);
    },
  };
}
