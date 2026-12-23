// Wires the world, the UI and the router together.
import * as THREE from 'three';
import { STATIONS, STOPS } from '../data.js';
import { createRoad } from './lib/path.js';
import { BUBBLE, signGrow } from './lib/bubble.js';
import { footprintRect } from './lib/layout.js';
import { createViewport } from './world/viewport.js';
import { createCameraRig } from './world/camera.js';
import { createZoom } from './world/zoom.js';
import { createPan } from './world/pan.js';
import { createDie } from './world/die.js';
import { createRoadMesh } from './world/roadMesh.js';
import { createStationLabel } from './world/labels.js';
import { createPerson } from './world/person.js';
import { createControls } from './world/controls.js';
import * as kit from './world/kit.js';
import { placeStations } from './world/stations/index.js';
import { playFinale, clearFinale } from './world/finale.js';
import { createLaneMeshes } from './world/lanes.js';
import { createProps } from './world/props.js';
import { parseHash, formatRoute } from './lib/route.js';
import { stageLabel } from './lib/content.js';
import { createCard } from './ui/card.js';
import { createStepper } from './ui/stepper.js';
import { toast } from './ui/toast.js';
import { createIntro, createEndCard } from './ui/intro.js';

const TEST = new URLSearchParams(location.search).has('test');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

await Promise.all(['500 24px "IBM Plex Mono"', '600 24px "IBM Plex Mono"', '600 24px "IBM Plex Sans"'].map(f => document.fonts.load(f).catch(() => {}))); // a font that fails to load must not stop the site

// if the renderer still cannot start, the text version is the way in
const viewport = (() => {
  try { return createViewport(document.getElementById('app')); } catch (e) { location.replace(`portfolio.html${location.hash}`); throw e; }
})();
const road = createRoad();
const lanes = createLaneMeshes(road, { reducedMotion });
const die = createDie(road), props = createProps(road, reducedMotion);
viewport.scene.add(die, createRoadMesh(road), lanes.group, props.group);

const rects = STOPS.map(s => footprintRect(road, s.id));
const labels = {};
for (const st of STOPS) {
  const r = footprintRect(road, st.id);
  labels[st.id] = createStationLabel(st.id, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }, 6);
  viewport.scene.add(labels[st.id].group);
}
// Beside the walker, only the station at hand keeps its full sign: the others shrink to a small tag, so a building
// that backs onto this road from the next row does not compete with the one being visited.
const NEAR = 12;
const stops = Object.fromEntries(Object.keys(labels).map(id => { const a = road.stationAt[id]; return [id, road[a.track].pointAt(a.s)]; }));
function focusLabels(p) {
  for (const id in labels) labels[id].element.toggleAttribute('data-far', Math.hypot(p.x - stops[id].x, p.z - stops[id].z) > NEAR);
}
const stations = placeStations(road, kit, reducedMotion);
const natural = {}; // each sign's own height: clear of its building's roof
for (const [id, h] of Object.entries(stations)) {
  viewport.scene.add(h.group);
  natural[id] = Math.max(6, h.height + 1.6);
  labels[id].setHeight(natural[id]);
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
// overview labels are compact (number + name; number only on phones); follow mode shows the full callout.
// Every sign stands over its own building: the rows are spaced (path.js) so that it lands on open ground behind
// the building, not on the next road back.
// The first row carries three stages and three branches, six signs side by side. In the overview they stand in two
// tiers: stage signs low over their buildings, and each branch as a small tag on a taller post behind them.
const TIER = { stage: 7, branch: 9 };
const setLabelMode = mode => {
  viewport.labelRenderer.domElement.dataset.mode = mode;
  for (const id in labels) {
    const l = labels[id], over = mode === 'overview';
    l.setHeight(over ? (l.element.hasAttribute('data-branch') ? TIER.branch : Math.min(natural[id], TIER.stage)) : natural[id]);
  }
};

const person = createPerson();
viewport.scene.add(person.group);
const rig = createCameraRig(viewport, road, labelBoxes);
createZoom(document.getElementById('app'), (factor, x, y) => rig.zoomBy(factor, x, y));
createPan(document.getElementById('app'), (x0, y0, x1, y1) => rig.panBy(x0, y0, x1, y1));
// shown while the follow view has been dragged off the walker
const recentre = document.getElementById('recentre');
recentre.addEventListener('click', () => rig.recentre());

let tapeoutVisit = 0; // arrivals at tape-out so far: only the latest one may go on to the finale
// Standing in a station's ring, the thought bubble sits right over the building (Eric, 2026-12-09 on a phone,
// 2026-12-12 on every screen), so the building shows its demonstration first and the bubble waits for it. Leaving
// the station brings the bubble straight back.
let signHold = 0;
const releaseSign = () => { signHold++; person.sign.visible = !!person.artifact; };
const controls = createControls({ road, person, rects, viewport, reducedMotion }, {
  // setting off brings the camera back to the walker, wherever the view was dragged to
  onMove: () => { intro.hide(); endCard.hide(); leaveFinale(); follow(); rig.recentre(); },
  onPass: id => toast(`Passing ${stageLabel(id)}`),
  onPick: ray => pickPlay(ray) || pickStation(ray),
  // walked: the walker stepped into the ring on their own (WASD, click-to-walk) rather than at the end of a road trip
  onArrive: (id, { walked }) => {
    rig.recentre(); // and so does arriving: the station is what there is to see now
    // walking into a ring makes that stage the address, without adding to the history
    if (walked) { route = { view: 'stage', id }; history.replaceState(null, '', formatRoute(route)); stepper.setCurrent(id); lanes.highlight(null); }
    // the stage card opens now, if this is still the stage being asked for (a trip can outlast a change of mind)
    if (route.view === 'stage' && route.id === id) {
      card.show(route); setCardOpen(true);
      if (focusOnArrive) cardEl.querySelector('h2')?.focus({ preventScroll: true });
      focusOnArrive = false;
    }
    const shown = playDemo(id, demoSeen.has(id) ? 'short' : 'full');
    demoSeen.add(id);
    const hold = ++signHold;
    person.sign.visible = false;
    shown.then(() => { if (hold === signHold) releaseSign(); });
    if (id !== 'tapeout') return;
    // After the tape-out demo the finale plays, once: as soon as the walker stands still in the ring with the camera
    // on them (someone walking in with the keys is still stepping when the demo starts). Leaving the ring, the
    // overview, About or Projects call it off. Later visits skip the finale and go straight to the end card.
    const visit = ++tapeoutVisit;
    shown.then(() => {
      const stop = addUpdater(() => {
        const s = controls.state;
        if (visit !== tapeoutVisit || s.stageId !== 'tapeout' || rig.mode !== 'follow' || route.view === 'about' || route.view === 'projects') return stop();
        if (s.travelling || s.moving) return;
        stop();
        if (finaleCount === 0) startFinale(); else endCard.show();
      });
    });
  },
  // the walker left the ring, or gave up the walk there: the card goes and the address is the plain one again.
  // The camera stays with them.
  onLeave: id => {
    releaseSign();
    if (route.view !== 'stage' || route.id !== id) return;
    route = { view: 'overview' }; history.replaceState(null, '', location.pathname + location.search);
    focusOnArrive = false;
    card.hide(); setCardOpen(false); stepper.setCurrent(null); lanes.highlight(null);
  },
});

// The small reactions. A click on the sea lion startles its gull; a click on a cart stops the cart and sends the sea
// lion over to kick it. Walking into a cart kicks it too (props.js finds that for itself).
let chasing = -1;   // the cart a click sent the sea lion after
function pickPlay({ ray }) {
  if (person.hit(ray)) { person.startle(); return true; }
  const i = props.pickCart(ray);
  if (i < 0) return false;
  const at = props.hold(i);
  chasing = i;
  controls.walkTo(at.x, at.z).then(() => { if (chasing === i) chasing = -1; });
  return true;
}
// the walk to a clicked cart ends at the kick; any other walk goes on past the cart it knocked over
props.onKick = i => { person.kick(); if (chasing === i) { chasing = -1; controls.stop(); } };

// finale: 'finale' while it plays, 'finale-done' after, until the next move
const updaters = new Set();
const addUpdater = fn => { updaters.add(fn); return () => updaters.delete(fn); };
let finaleView = null, finaleCount = 0;
const { x0, x1, z0, z1 } = road.bounds;
function startFinale() {
  finaleCount++;
  finaleView = 'finale';
  setLabelMode('finale');
  playFinale({
    scene: viewport.scene, camera: viewport.camera, rig, reducedMotion,
    centre: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, dieSize: { w: x1 - x0, d: z1 - z0 },
    ground: viewport.scene.getObjectByName('ground'),
    addUpdater,
    onFinaleEnd: () => { finaleView = 'finale-done'; endCard.show(); },
  });
}
function leaveFinale() {
  if (!finaleView) return;
  clearFinale();
  finaleView = null;
  rig.follow(); setLabelMode('full');
  if (reducedMotion) rig.cut(controls.state.pos);
}
function travel(id) { leaveFinale(); follow(); return controls.travelTo(id); }

function overview() { setLabelMode('overview'); viewport.render(); rig.overview(); if (reducedMotion) rig.cut(controls.state.pos); }
function follow() { if (rig.mode !== 'follow') { setLabelMode('full'); rig.follow(); if (reducedMotion) rig.cut(controls.state.pos); } }

setLabelMode('overview');
viewport.render(); // puts the labels into the DOM so they can be measured
const warm = viewport.warmUp(); // the scene is whole: its shaders are built from here on, while the rest of the page starts up
rig.overview();
rig.cut(controls.state.pos);
// a resize snaps to the new framing at once rather than easing there
viewport.onResize(() => {
  if (document.body.classList.contains('card-open')) setCardOpen(true, true); // the drawer's height follows the window
  if (rig.mode === 'overview') { rig.refit(); rig.cut(controls.state.pos); viewport.render(); }
});

// ---------- routing: location.hash is the single source of truth ----------
const CARD_W = 352 + 24, MIN_ROOM = 300;
let route = { view: 'overview' };
let calling;   // the stop the lit line's train was last seen at, so the card is told only when it changes
let booting = true; // first load: a stage deep link starts at its station, and nothing eases in
// a click with detail 0 came from the keyboard: the card that opens when that walk arrives takes the focus
let byKeyboard = false, focusOnArrive = false;
addEventListener('click', e => { byKeyboard = e.detail === 0; }, true);
addEventListener('click', () => { byKeyboard = false; });
const card = createCard(document.getElementById('card'), {
  go: id => navigate({ view: 'stage', id }),
  openProject: id => navigate({ view: 'project', id }),
  // walk on to the chip's next stop with its lane lit (the lit lane is a passing decoration, not part of the address)
  follow: (projectId, id) => navigate({ view: 'stage', id }, { lane: projectId }),
  nav: view => navigate({ view }),
  close: () => closeCard(),
});
const stepper = createStepper(document.getElementById('stepper'), { onSelect: id => navigate({ view: 'stage', id }) });

const cardEl = document.getElementById('card');
function setCardOpen(open, now = reducedMotion || booting) {
  document.body.classList.toggle('card-open', open);
  // on phones the card is a drawer over the bottom of the screen, so the picture moves up by half its height,
  // unless that would leave too little room above it to frame anything (landscape phones): then the drawer just overlays
  const drawer = open && innerWidth <= 720 ? cardEl.offsetHeight : 0;
  // beside the card on a wide screen: the card's own width (it grows with the window) and its margin
  const right = !open ? 0 : innerWidth > 720 ? cardEl.offsetWidth + 24 : CARD_W, bottom = innerHeight - drawer >= MIN_ROOM ? drawer : 0;
  document.documentElement.style.setProperty('--drawer-h', `${drawer}px`);
  if (viewport.inset === right && viewport.insetBottom === bottom) return;
  viewport.setInset(right, bottom, now); // the picture slides aside for the card, unless told to be there at once
  if (rig.mode === 'overview') { rig.refit(); if (reducedMotion) rig.cut(controls.state.pos); }
}

function apply(r, { lane = null, stay = false } = {}) {
  // where a followed line's train sets off from: the stage this step leaves
  const leaving = route.view === 'stage' ? route.id : controls.state.stageId;
  route = r; calling = undefined;
  intro.hide(); endCard.hide();
  stepper.setCurrent(r.view === 'stage' ? r.id : null);
  focusOnArrive = r.view === 'stage' && byKeyboard;
  if (r.view === 'overview') {
    card.hide(); setCardOpen(false); lanes.highlight(null);
    if (!stay) { leaveFinale(); overview(); }
    // a card closed over the finished finale: the wafer is still the picture, so the card that says what next stays with it
    else if (finaleView === 'finale-done') endCard.show();
    return;
  }
  if (r.view === 'stage') {
    // following a line to its next stop: its train makes that one leg, and waits there for the walker
    lanes.highlight(lane, lane ? { from: leaving, to: r.id } : null);
    // the stage card waits for the walker: it opens on arrival at the station's ring, or at once if they already stand in it
    if (controls.state.stageId === r.id) { card.show(r); setCardOpen(true); } else { card.hide(); setCardOpen(false); }
    if (booting) { follow(); controls.placeAt(r.id); rig.cut(controls.state.pos); } else travel(r.id);
    return;
  }
  card.show(r); setCardOpen(true);
  lanes.highlight(r.view === 'project' ? r.id : null);
  // a project is read against the whole die, so its lane can be seen end to end; About and the index leave the camera be
  if (r.view === 'project') { leaveFinale(); overview(); }
}

function navigate(r, opts) {
  const hash = formatRoute(r);
  if (hash !== location.hash) history.pushState(null, '', hash || location.pathname + location.search);
  apply(r, opts);
}
addEventListener('popstate', () => apply(parseHash(location.hash)));
// closing the card (its button, Escape) clears the address but leaves the camera where it is; Back opens the card again
function closeCard() { if (card.open) navigate({ view: 'overview' }, { stay: true }); }
addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); });
// a mouse click must not leave focus parked on a button or link, or WASD would stay switched off; keyboard clicks keep focus
addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button, a')?.blur(); });

document.querySelector('nav.top').addEventListener('click', e => {
  const a = e.target.closest('[data-nav]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  navigate({ view: a.dataset.nav });
});
for (const [id, l] of Object.entries(labels)) l.element.addEventListener('click', () => navigate({ view: 'stage', id }));

// clicking a building goes to its stage, like its label
const pickables = Object.values(stations).map(h => h.group);
function pickStation(ray) {
  let o = ray.intersectObjects(pickables, true)[0]?.object;
  while (o && !o.userData.stageId) o = o.parent;
  if (!o) return false;
  navigate({ view: 'stage', id: o.userData.stageId });
  return true;
}

const intro = createIntro(document.getElementById('intro'), {
  onStart: () => navigate({ view: 'stage', id: 'start' }),
  onBrowse: () => navigate({ view: 'projects' }),
  onOpen: id => navigate({ view: 'project', id }),
});
const endCard = createEndCard(document.getElementById('endcard'), {
  onWalkAgain: () => navigate({ view: 'stage', id: 'arch' }),
  onBrowse: () => navigate({ view: 'projects' }),
});

// if the GPU drops the context, say so and point at the text version (three.js keeps it restorable)
const lost = document.getElementById('lost');
viewport.renderer.domElement.addEventListener('webglcontextlost', () => { lost.hidden = false; });
viewport.renderer.domElement.addEventListener('webglcontextrestored', () => { lost.hidden = true; });

apply(parseHash(location.hash));
booting = false;
// the landing card belongs to the plain address only; a deep link (even an unknown one) goes straight in
if (route.view === 'overview' && !location.hash) intro.show();

let speed = 1;
// The thought bubble keeps its place over the head, and is grown on the screen until it can be read (lib/bubble.js).
const signAt = new THREE.Vector3(), signEdge = new THREE.Vector3();
function growSign() {
  const s = person.sign, c = viewport.camera;
  if (!s.visible) return;
  const w = BUBBLE.w * BUBBLE.unit, h = BUBBLE.h * BUBBLE.unit;
  s.getWorldPosition(signAt); signEdge.setFromMatrixColumn(c.matrixWorld, 0).multiplyScalar(w).add(signAt);
  const px = Math.abs(signEdge.project(c).x - signAt.project(c).x) / 2 * innerWidth;   // as wide as it would be drawn at its own size
  const k = signGrow(px, innerHeight - (innerWidth <= 720 ? viewport.insetBottom : 0));
  s.scale.set(w * k, h * k, 1);
}

const clock = new THREE.Clock();
let resolveReady;
const ready = new Promise(r => { resolveReady = r; });
let frames = 0;
await warm;
viewport.renderer.setAnimationLoop(() => {
  // demos are a pure function of time, so they keep real time even on slow frames; walking keeps small steps
  // (real time down to 10 fps) because its collision check moves in straight hops
  const raw = Math.min(clock.getDelta(), 1) * speed, dt = Math.min(raw, 0.1 * speed);
  controls.update(dt);
  focusLabels(controls.state.pos);
  for (const h of Object.values(stations)) h.update(raw);
  for (const fn of updaters) fn(raw);
  lanes.update(raw, rig.mode === 'overview');
  // the project card marks the stop its train is calling at
  if (lanes.calling !== calling) { calling = lanes.calling; card.mark(calling); }
  props.update(raw, { x: controls.state.pos.x, z: controls.state.pos.z, moving: controls.state.moving });
  viewport.update(raw);
  if (reducedMotion) rig.cut(controls.state.pos); else rig.update(dt, controls.state.pos);
  if (recentre.hidden === rig.detached) recentre.hidden = !rig.detached;
  growSign();
  viewport.render();
  // the third draw, as it was when the first one was made before this loop began: the graphics process has the scene on screen by then
  if (++frames === 3) { resolveReady(); document.documentElement.classList.add('ready'); }
});

if (TEST) {
  window.__chipflow = {
    ready,
    state: () => {
      const s = controls.state;
      return { view: finaleView ?? route.view, stageId: s.stageId, artifact: s.artifact, travelling: s.travelling, pos: { ...s.pos }, finaleCount, cardOpen: card.open, zoom: rig.zoom, detached: rig.detached };
    },
    travelTo: travel,
    walkTo: (x, z) => controls.walkTo(x, z),
    setSpeed: k => { speed = k; },
    demo: (id, mode) => (stations[id] ? playDemo(id, mode) : Promise.reject(new Error(`no station model for ${id}`))),
    // what a station shows right now, for the stations that can say (the rebuilt ones)
    stationState: id => stations[id]?.state?.(),
    lanes: () => lanes.list(),
    // the small reactions: where the carts and lamp posts are and what they and the sea lion are doing
    play: () => ({ ...props.state(), ...person.play }),
    startle: () => person.startle(),
    kickCart: i => props.kick(i, controls.state.pos),
    highlight: (id, leg) => lanes.highlight(id, leg),
    // where on the screen the picture over the walker's head is drawn: the box of its sprite
    sign: () => {
      const s = person.sign, c = viewport.camera;
      if (!s.visible) return null;
      const at = s.getWorldPosition(new THREE.Vector3()), right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
      const px = v => { v.project(c); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
      const a = px(at.clone().addScaledVector(right, -s.scale.x / 2).addScaledVector(up, s.scale.y)), b = px(at.clone().addScaledVector(right, s.scale.x / 2));
      return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
    },
    showSign: on => { person.sign.visible = on; },
    renderer: viewport.renderer,
    loseContext: () => viewport.renderer.forceContextLoss(),
    toScreen: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(viewport.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; },
  };
}
export { overview };
