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

const TEST = new URLSearchParams(location.search).has('test');

await Promise.all(['500 24px "IBM Plex Mono"', '600 24px "IBM Plex Mono"', '600 24px "IBM Plex Sans"'].map(f => document.fonts.load(f)));

const viewport = createViewport(document.getElementById('app'));
const road = createRoad();
viewport.scene.add(createDie(road), createRoadMesh(road));

const labels = {};
for (const st of [...STATIONS, SPUR]) {
  const r = footprintRect(road, st.id);
  labels[st.id] = createStationLabel(st.id, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }, 6);
  viewport.scene.add(labels[st.id].group);
}
const labelBoxes = () => Object.values(labels).map(l => ({
  anchor: l.anchor, align: l.align, w: l.element.offsetWidth || 170, h: l.element.offsetHeight || 60,
}));
// overview labels are compact (number + name; number only on phones); follow mode shows the full callout
const setLabelMode = mode => { viewport.labelRenderer.domElement.dataset.mode = mode; };

const rig = createCameraRig(viewport, road, labelBoxes);
setLabelMode('overview');
viewport.render(); // puts the labels into the DOM so they can be measured
rig.overview();
rig.cut();
viewport.onResize(() => { rig.refit(); });

let speed = 1;
const clock = new THREE.Clock();
let resolveReady;
const ready = new Promise(r => { resolveReady = r; });
let frames = 0;
viewport.renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05) * speed;
  rig.update(dt, null);
  viewport.render();
  if (++frames === 2) resolveReady();
});

if (TEST) {
  window.__chipflow = {
    ready,
    state: () => ({ view: 'overview', stageId: null, artifact: null, travelling: false, pos: null }),
    renderer: viewport.renderer,
  };
}
