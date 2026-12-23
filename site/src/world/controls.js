// Movement: travel along the road to a station, free WASD walking, and click-to-walk on the die.
import * as THREE from 'three';
import { planTravel, stationsPassed, legsLength, travelDuration, sampleLegs, walkProfile, ease, KEY_PACE } from '../lib/travel.js';
import { stepFree, planWalk } from '../lib/move.js';
import { FLOW } from '../lib/content.js';
import { START } from '../../data.js';
import { ROAD_HALF } from '../lib/path.js';

const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const RING = ROAD_HALF + 0.8; // a little wider than the painted ring: a foot on it counts as standing at the station

export function createControls({ road, person, rects, viewport, reducedMotion }, { onArrive, onLeave, onPass, onMove, onPick } = {}) {
  // the walker begins standing at the start station: in its ring already, with nothing opened
  const home = road.stationAt[START.id], start = road[home.track].pointAt(home.s);
  const state = { pos: { x: start.x, z: start.z }, at: { ...home }, stageId: START.id, artifact: null, travelling: false, moving: false, heading: Math.PI / 2 };
  let trip = null;
  const held = new Set();

  const place = () => { person.group.position.set(state.pos.x, 0.04, state.pos.z); person.setHeading(state.heading); };
  place();

  function finish() { if (trip) { const t = trip; trip = null; state.travelling = false; t.resolve(); } }

  // the station whose ring a point stands in, if any
  const stops = Object.entries(road.stationAt).map(([id, at]) => ({ id, ...road[at.track].pointAt(at.s) }));
  const ringAt = p => stops.find(s => Math.hypot(p.x - s.x, p.z - s.z) <= RING)?.id ?? null;
  // each stop of the flow hands the walker what that step produces; the start station hands over nothing
  function carry(id) { if (FLOW.includes(id)) { state.artifact = id; person.setArtifact(id); } }
  function leave() { const was = state.stageId; state.stageId = null; if (was) onLeave?.(was); }
  // free walking arrives at a station by stepping into its ring, and leaves it by stepping out
  function checkRing() {
    const id = ringAt(state.pos);
    if (id === state.stageId) return;
    leave();
    if (id) { state.stageId = id; carry(id); onArrive?.(id, { walked: true }); }
  }
  // free walking drops a road trip, and with it the station that trip was heading for
  function drop() { const id = trip?.stageId; finish(); if (id && id !== state.stageId) onLeave?.(id); }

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

  // a walk over open ground, as legs that go round the buildings
  const freeLegs = (from, to) => { const pts = planWalk(from, to, rects, road.bounds); return pts.slice(1).map((p, i) => ({ track: 'free', from: pts[i], to: p })); };

  // walk: a click-to-walk over open ground, at walking pace; otherwise a trip along the road
  function begin(legs, stageId, walk = false) {
    finish();
    return new Promise(resolve => {
      const total = legsLength(legs);
      if (!legs.length || total < 1e-6) { arrive(stageId); resolve(); return; }
      const passed = stageId ? stationsPassed(road, legs, stageId) : [];
      const pace = walk ? walkProfile(total) : { duration: travelDuration(total), at: ease };
      trip = { legs, stageId, total, t: 0, duration: reducedMotion ? 0 : pace.duration, ease: pace.at, resolve, marks: marks(legs, passed), next: 0 };
      state.travelling = true;
      onMove?.();
    });
  }

  function arrive(stageId) {
    if (stageId) {
      const at = road.stationAt[stageId], p = road[at.track].pointAt(at.s);
      state.pos = { x: p.x, z: p.z }; state.at = { ...at }; state.stageId = stageId;
      carry(stageId);
    }
    place();
    if (stageId) onArrive?.(stageId, { walked: false });
    else checkRing(); // a click-to-walk that ends inside a ring arrives there
  }

  function travelTo(stageId) {
    if (state.stageId !== stageId) leave(); // setting off from another station; a step back to this one's centre is not leaving
    const from = state.at ? { track: state.at.track, s: state.at.s } : { track: 'free', x: state.pos.x, z: state.pos.z };
    const legs = planTravel(road, from, stageId);
    // from open ground the way to the road goes round the buildings too
    if (legs[0]?.track === 'free') legs.splice(0, 1, ...freeLegs(legs[0].from, legs[0].to));
    return begin(legs, stageId);
  }

  function walkTo(x, z) {
    drop();
    if (ringAt({ x, z }) !== state.stageId) leave(); // heading out of the ring: the station is left as the walk starts
    state.at = null;
    return begin(freeLegs({ ...state.pos }, { x, z }), null, true);
  }

  addEventListener('keydown', e => {
    // with Ctrl, Cmd or Alt these keys are the browser's (bookmark, save, Back): leave them alone
    if (!KEYS[e.code] || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, button, a, #card')) return;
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
        drop();
        const next = stepFree(state.pos, { x: dx / len, z: dz / len }, KEY_PACE * dt, rects, road.bounds);
        if (next.x !== state.pos.x || next.z !== state.pos.z) {
          state.heading = Math.atan2(dx, dz); state.pos = next; state.at = null; moving = true; onMove?.(); checkRing();
        }
      }
    } else if (trip) {
      trip.t = trip.duration ? Math.min(1, trip.t + dt / trip.duration) : 1;
      const p = sampleLegs(road, trip.legs, trip.t, trip.ease);
      state.pos = { x: p.x, z: p.z }; state.heading = p.heading;
      const leg = trip.legs[p.leg];
      state.at = leg.track === 'free' ? null : { track: leg.track, s: road[leg.track].nearest(p.x, p.z).s };
      const travelled = trip.total * trip.ease(trip.t);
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
    state.moving = moving;
  }

  // no walk: the walker simply stands at the station (a deep link on first load)
  function placeAt(stageId) { finish(); if (state.stageId !== stageId) leave(); arrive(stageId); }

  // a walk cut short where the walker stands (it reached what it was sent to on the way)
  function stop() { finish(); checkRing(); }

  return { state, travelTo, walkTo, placeAt, update, stop, cancel: () => finish() };
}
