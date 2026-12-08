// Movement: travel along the road to a station, free WASD walking, and click-to-walk on the die.
import * as THREE from 'three';
import { planTravel, stationsPassed, legsLength, travelDuration, sampleLegs } from '../lib/travel.js';
import { stepFree } from '../lib/move.js';
import { FLOW } from '../lib/content.js';

const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const WALK = 6;

export function createControls({ road, person, rects, viewport, reducedMotion }, { onArrive, onPass, onMove, onPick } = {}) {
  const start = road.main.pointAt(3);
  const state = { pos: { x: start.x, z: start.z }, at: { track: 'main', s: 3 }, stageId: null, artifact: null, travelling: false, heading: Math.PI / 2 };
  let trip = null;
  const held = new Set();

  const place = () => { person.group.position.set(state.pos.x, 0.04, state.pos.z); person.setHeading(state.heading); };
  place();

  function finish() { if (trip) { const t = trip; trip = null; state.travelling = false; t.resolve(); } }

  // where along the legs (distance) each passed station sits
  function marks(legs, passed) {
    const out = []; let acc = 0;
    for (const l of legs) {
      if (l.track !== 'free') for (const id of passed) {
        const s = road.stationAt[id];
        if (s.track === l.track && (s.s - l.s0) * (s.s - l.s1) < 0) out.push({ id, d: acc + Math.abs(s.s - l.s0) });
      }
      acc += l.track === 'free' ? Math.hypot(l.to.x - l.from.x, l.to.z - l.from.z) : Math.abs(l.s1 - l.s0);
    }
    return out.sort((a, b) => a.d - b.d);
  }

  function begin(legs, stageId) {
    finish();
    return new Promise(resolve => {
      const total = legsLength(legs);
      if (!legs.length || total < 1e-6) { arrive(stageId); resolve(); return; }
      const passed = stageId ? stationsPassed(road, legs, stageId) : [];
      trip = { legs, stageId, total, t: 0, duration: reducedMotion ? 0 : travelDuration(total), resolve, marks: marks(legs, passed), next: 0 };
      state.travelling = true; state.stageId = null;
      onMove?.();
    });
  }

  function arrive(stageId) {
    if (stageId) {
      const at = road.stationAt[stageId], p = road[at.track].pointAt(at.s);
      state.pos = { x: p.x, z: p.z }; state.at = { ...at }; state.stageId = stageId; state.artifact = stageId;
      person.setArtifact(stageId);
    }
    place();
    if (stageId) onArrive?.(stageId);
  }

  function travelTo(stageId) {
    const from = state.at ? { track: state.at.track, s: state.at.s } : { track: 'free', x: state.pos.x, z: state.pos.z };
    return begin(planTravel(road, from, stageId), stageId);
  }

  function walkTo(x, z) {
    finish();
    const legs = [{ track: 'free', from: { ...state.pos }, to: { x, z } }];
    state.at = null;
    return begin(legs, null);
  }

  addEventListener('keydown', e => {
    if (!KEYS[e.code] || e.target.closest?.('input, textarea, button, a, #card')) return;
    held.add(e.code); e.preventDefault();
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  viewport.renderer.domElement.addEventListener('click', e => {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, viewport.camera);
    if (onPick?.(ray)) return; // a building was clicked: the router takes it from here
    if (!ray.ray.intersectPlane(plane, hit)) return;
    const b = road.bounds;
    if (hit.x < b.x0 || hit.x > b.x1 || hit.z < b.z0 || hit.z > b.z1) return;
    walkTo(hit.x, hit.z);
  });

  function update(dt) {
    let moving = false;
    if (held.size) {
      let dx = 0, dz = 0;
      for (const k of held) { dx += KEYS[k][0]; dz += KEYS[k][1]; }
      const len = Math.hypot(dx, dz);
      if (len) {
        finish();
        const next = stepFree(state.pos, { x: dx / len, z: dz / len }, WALK * dt, rects, road.bounds);
        if (next.x !== state.pos.x || next.z !== state.pos.z) {
          state.heading = Math.atan2(dx, dz); state.pos = next; state.at = null; state.stageId = null; moving = true; onMove?.();
        }
      }
    } else if (trip) {
      trip.t = trip.duration ? Math.min(1, trip.t + dt / trip.duration) : 1;
      const p = sampleLegs(road, trip.legs, trip.t);
      state.pos = { x: p.x, z: p.z }; state.heading = p.heading;
      const leg = trip.legs[p.leg];
      state.at = leg.track === 'free' ? null : { track: leg.track, s: road[leg.track].nearest(p.x, p.z).s };
      const travelled = trip.total * (trip.t < 0.5 ? 4 * trip.t ** 3 : 1 - (-2 * trip.t + 2) ** 3 / 2);
      while (trip.next < trip.marks.length && trip.marks[trip.next].d <= travelled) {
        const id = trip.marks[trip.next++].id;
        if (FLOW.indexOf(id) >= 0) { state.artifact = id; person.setArtifact(id); }
        onPass?.(id);
      }
      moving = true;
      if (trip.t >= 1) { const done = trip; trip = null; state.travelling = false; arrive(done.stageId); done.resolve(); }
    }
    place();
    person.update(dt, moving);
  }

  return { state, travelTo, walkTo, update, cancel: () => finish() };
}
