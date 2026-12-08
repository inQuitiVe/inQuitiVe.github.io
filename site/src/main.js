// Wires the world, the UI and the router together.
import * as THREE from 'three';
import { STATIONS, SPUR } from '../data.js';
import { createRoad } from './lib/path.js';
import { footprintRect } from './lib/layout.js';
import { createViewport } from './world/viewport.js';
import { createCameraRig } from './world/camera.js';
import { createDie } from './world/die.js';
import { createRoadMesh } from './world/roadMesh.js';
import { createStationLabel } from './world/labels.js';
import { createPerson } from './world/person.js';
import { createControls } from './world/controls.js';
import * as kit from './world/kit.js';
import { placeStations } from './world/stations/index.js';

const TEST = new URLSearchParams(location.search).has('test');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

await Promise.all(['500 24px "IBM Plex Mono"', '600 24px "IBM Plex Mono"', '600 24px "IBM Plex Sans"'].map(f => document.fonts.load(f)));

const viewport = createViewport(document.getElementById('app'));
const road = createRoad();
viewport.scene.add(createDie(road), createRoadMesh(road));

const rects = [...STATIONS, SPUR].map(s => footprintRect(road, s.id));
const labels = {};
for (const st of [...STATIONS, SPUR]) {
  const r = footprintRect(road, st.id);
  labels[st.id] = createStationLabel(st.id, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }, 6);
  viewport.scene.add(labels[st.id].group);
}
const stations = placeStations(road, kit, reducedMotion);
for (const [id, h] of Object.entries(stations)) {
  viewport.scene.add(h.group);
  labels[id].setHeight(Math.max(6, h.height + 1.6));
}
// first arrival plays the full demo, later ones the short one; only one demo plays at a time
const demoSeen = new Set();
let demoNow = null;
function playDemo(id, mode) {
  const h = stations[id];
  if (!h) return Promise.resolve();
  if (demoNow && demoNow !== h) demoNow.reset();
  demoNow = h;
  return h.playDemo(mode);
}
const labelBoxes = () => Object.values(labels).map(l => ({
  anchor: l.anchor, align: l.align, w: l.element.offsetWidth || 170, h: l.element.offsetHeight || 60,
}));
// overview labels are compact (number + name; number only on phones); follow mode shows the full callout
const setLabelMode = mode => { viewport.labelRenderer.domElement.dataset.mode = mode; };

const person = createPerson();
viewport.scene.add(person.group);
const rig = createCameraRig(viewport, road, labelBoxes);

const controls = createControls({ road, person, rects, viewport, reducedMotion }, {
  onMove: () => follow(),
  onArrive: id => { playDemo(id, demoSeen.has(id) ? 'short' : 'full'); demoSeen.add(id); },
});

function overview() { setLabelMode('overview'); viewport.render(); rig.overview(); if (reducedMotion) rig.cut(controls.state.pos); }
function follow() { if (rig.mode !== 'follow') { setLabelMode('full'); rig.follow(); if (reducedMotion) rig.cut(controls.state.pos); } }

setLabelMode('overview');
viewport.render(); // puts the labels into the DOM so they can be measured
rig.overview();
rig.cut(controls.state.pos);
// a resize snaps to the new framing at once rather than easing there
viewport.onResize(() => { if (rig.mode === 'overview') { rig.refit(); rig.cut(controls.state.pos); viewport.render(); } });

let speed = 1;
const clock = new THREE.Clock();
let resolveReady;
const ready = new Promise(r => { resolveReady = r; });
let frames = 0;
viewport.renderer.setAnimationLoop(() => {
  // demos are a pure function of time, so they keep real time even on slow frames; walking keeps small steps
  // (real time down to 10 fps) because its collision check moves in straight hops
  const raw = Math.min(clock.getDelta(), 1) * speed, dt = Math.min(raw, 0.1 * speed);
  controls.update(dt);
  for (const h of Object.values(stations)) h.update(raw);
  if (reducedMotion) rig.cut(controls.state.pos); else rig.update(dt, controls.state.pos);
  viewport.render();
  if (++frames === 2) resolveReady();
});

if (TEST) {
  window.__chipflow = {
    ready,
    state: () => {
      const s = controls.state;
      return { view: 'overview', stageId: s.stageId, artifact: s.artifact, travelling: s.travelling, pos: { ...s.pos } };
    },
    travelTo: id => { follow(); return controls.travelTo(id); },
    setSpeed: k => { speed = k; },
    demo: (id, mode) => (stations[id] ? playDemo(id, mode) : Promise.reject(new Error(`no station model for ${id}`))),
    renderer: viewport.renderer,
  };
}
export { overview };
