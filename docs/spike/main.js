// SPIKE — throwaway prototype to feel the "walk the chip flow" idea.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STATIONS, PROJECTS, TOOLS } from './data.js';

/* ---------------- renderer / scene / lights ---------------- */
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const BG = 0xe6ebe8;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 130, 260);

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.5, 600);

scene.add(new THREE.HemisphereLight(0xffffff, 0x95a39d, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(-30, 70, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
scene.add(sun);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const v3 = (x, z, y = 0) => new THREE.Vector3(x, y, z);
const shadow = (o, cast = true, recv = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };
const m4 = new THREE.Matrix4();

/* ---------------- the road: one S-shaped path through the die ---------------- */
class ArcXZ extends THREE.Curve {
  constructor(cx, cz, r, a0, a1) { super(); Object.assign(this, { cx, cz, r, a0, a1 }); }
  getPoint(t, target = new THREE.Vector3()) {
    const a = this.a0 + (this.a1 - this.a0) * t;
    return target.set(this.cx + this.r * Math.cos(a), 0, this.cz + this.r * Math.sin(a));
  }
}
const R = 11;
const path = new THREE.CurvePath();
path.add(new THREE.LineCurve3(v3(-40, -20), v3(22, -20)));
path.add(new ArcXZ(22, -9, R, -Math.PI / 2, Math.PI / 2));
path.add(new THREE.LineCurve3(v3(22, 2), v3(-22, 2)));
path.add(new ArcXZ(-22, 13, R, -Math.PI / 2, -3 * Math.PI / 2));
path.add(new THREE.LineCurve3(v3(-22, 24), v3(40, 24)));

const N = 2000;
const PTS = path.getSpacedPoints(N);
const L = path.getLength();
function pointAt(u, out = new THREE.Vector3()) {
  u = THREE.MathUtils.clamp(u, 0, 1);
  const f = u * N, i = Math.min(Math.floor(f), N - 1), k = f - i;
  return out.copy(PTS[i]).lerp(PTS[i + 1], k);
}
function tangentAt(u, out = new THREE.Vector3()) {
  const i = THREE.MathUtils.clamp(Math.round(u * N), 1, N - 1);
  return out.copy(PTS[i + 1]).sub(PTS[i - 1]).normalize();
}
function nearestU(p) {
  let best = 0, bd = Infinity;
  for (let i = 0; i <= N; i += 2) {
    const d = (PTS[i].x - p.x) ** 2 + (PTS[i].z - p.z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { u: best / N, d: Math.sqrt(bd) };
}
function ribbonGeo(u0, u1, halfW, offset, y) {
  const segs = Math.max(2, Math.ceil((u1 - u0) * L / 0.5));
  const pos = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = u0 + (u1 - u0) * i / segs;
    pointAt(u, p); tangentAt(u, t);
    const nx = -t.z, nz = t.x;
    const cx = p.x + nx * offset, cz = p.z + nz * offset;
    pos.push(cx + nx * halfW, y, cz + nz * halfW, cx - nx * halfW, y, cz - nz * halfW);
    if (i < segs) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------------- the die ---------------- */
const DIE = { x0: -40, x1: 40, z0: -36, z1: 34 };
const dieW = DIE.x1 - DIE.x0, dieD = DIE.z1 - DIE.z0;
const dieCx = (DIE.x0 + DIE.x1) / 2, dieCz = (DIE.z0 + DIE.z1) / 2;

const substrate = new THREE.Mesh(new RoundedBoxGeometry(dieW + 16, 1.2, dieD + 16, 4, 0.6), mat(0x2f5d50, { roughness: 0.9 }));
substrate.position.set(dieCx, -1.6, dieCz);
substrate.receiveShadow = true;
scene.add(substrate);

const die = new THREE.Mesh(new THREE.BoxGeometry(dieW, 1, dieD), mat(0xd3dbd7, { roughness: 0.7, metalness: 0.05 }));
die.position.set(dieCx, -0.5, dieCz);
die.receiveShadow = true;
scene.add(die);

// seal ring
[[dieW - 1.2, 0.4, dieCx, DIE.z0 + 0.6], [dieW - 1.2, 0.4, dieCx, DIE.z1 - 0.6]].forEach(([w, d, x, z]) => {
  const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), mat(0x93a39d)); s.position.set(x, 0.06, z); scene.add(s);
});
[[DIE.x0 + 0.6], [DIE.x1 - 0.6]].forEach(([x]) => {
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, dieD - 1.2), mat(0x93a39d)); s.position.set(x, 0.06, dieCz); scene.add(s);
});

// standard-cell rows
const rowPts = [];
for (let z = DIE.z0 + 3.2; z < DIE.z1 - 3; z += 1.4) rowPts.push(DIE.x0 + 3.2, 0.005, z, DIE.x1 - 3.2, 0.005, z);
scene.add(new THREE.LineSegments(
  new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rowPts, 3)),
  new THREE.LineBasicMaterial({ color: 0x9aaba5, transparent: true, opacity: 0.35 })));

// I/O pad ring (skip where the road enters/leaves)
const padPos = [];
for (let x = DIE.x0 + 3; x <= DIE.x1 - 3; x += 3) padPos.push([x, DIE.z0 + 1.7], [x, DIE.z1 - 1.7]);
for (let z = DIE.z0 + 4.7; z <= DIE.z1 - 4.7; z += 3) padPos.push([DIE.x0 + 1.7, z], [DIE.x1 - 1.7, z]);
const padsKept = padPos.filter(([x, z]) => nearestU(v3(x, z)).d > 3.4);
const pads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.25, 1.3), mat(0xd8b04a, { metalness: 0.55, roughness: 0.35 }), padsKept.length);
padsKept.forEach(([x, z], i) => pads.setMatrixAt(i, m4.makeTranslation(x, 0.12, z)));
pads.receiveShadow = true;
scene.add(pads);

// road
const roadMesh = (u0, u1, hw, off, y, m) => { const r = new THREE.Mesh(ribbonGeo(u0, u1, hw, off, y), m); r.receiveShadow = true; scene.add(r); return r; };
roadMesh(0, 1, 2.75, 0, 0.02, mat(0xf6f3ea));
roadMesh(0, 1, 2.2, 0, 0.04, mat(0x3c4750, { roughness: 0.95 }));
{
  const nD = Math.floor(L / 2.8);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.02, 0.16), mat(0xf2e6a0), nD);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), yAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < nD; i++) {
    const u = (i + 0.5) / nD, p = pointAt(u), t = tangentAt(u);
    q.setFromAxisAngle(yAxis, Math.atan2(-t.z, t.x));
    dashes.setMatrixAt(i, m4.compose(v3(p.x, p.z, 0.06), q, sc));
  }
  scene.add(dashes);
}

/* ---------------- labels ---------------- */
function labelSprite(text, color, num, scale = 1) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const font = '700 44px Inter, ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const lead = num != null ? 86 : 30;
  const W = Math.ceil(tw + lead + 34), H = 96;
  c.width = W; c.height = H;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, 40); ctx.fill();
  if (num != null) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(50, H / 2, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 30px Inter, ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(num), 50, H / 2 + 1);
  }
  ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1f2a30'; ctx.fillText(text, lead, H / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // constant on-screen size, like map labels, so near ones don't balloon
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, sizeAttenuation: false }));
  sp.renderOrder = 10;
  const h = 0.03 * scale;
  sp.scale.set(h * W / H, h, 1);
  return sp;
}

/* ---------------- stations: disc on the road + building on the far side ---------------- */
const pickables = [], obstacles = [], machines = [];
const stationById = {};
const tag = (o, s) => o.traverse(m => { m.userData.station = s; if (m.isMesh || m.isSprite) pickables.push(m); });

function makeBuilding(s, i) {
  const g = new THREE.Group();
  const c = new THREE.Color(s.color);
  const light = c.clone().lerp(new THREE.Color(0xffffff), 0.55);
  const base = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.8, 4.6, 2, 0.2), mat(0xf5f3ee)); base.position.y = 0.4; g.add(base);
  const h = 2.4 + (i % 3) * 0.9 + (s.id === 'tapeout' ? 1.0 : 0);
  const body = new THREE.Mesh(new RoundedBoxGeometry(5, h, 3.4, 3, 0.35), mat(c)); body.position.y = 0.8 + h / 2; g.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.38, 3.46), mat(light, { emissive: light, emissiveIntensity: 0.15 })); band.position.y = 0.8 + h * 0.62; g.add(band);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(3, 0.5, 2, 2, 0.15), mat(0xffffff)); roof.position.y = 0.8 + h + 0.25; g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.1), mat(0x2b3640)); door.position.set(0, 1.5, 1.72); g.add(door);
  if (s.id === 'tapeout') {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 3, 16), mat(0xeeeeee)); stack.position.set(1.7, 0.8 + h + 1.5, -0.7); g.add(stack);
  }
  g.userData.height = 0.8 + h + 0.5;
  return g;
}
function makeMachine(color) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.4, 1.4, 2, 0.2), mat(new THREE.Color(color).multiplyScalar(0.78)));
  b.position.y = 0.7; g.add(b);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshStandardMaterial({ color: 0x0b1a22, emissive: 0x39d0ff, emissiveIntensity: 0.55 }));
  scr.position.set(0, 0.85, 0.71); g.add(scr);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0x9effa0, emissive: 0x58ff6a, emissiveIntensity: 1 }));
  led.position.set(0.55, 1.5, 0.4); g.add(led);
  g.userData.led = led;
  return g;
}

STATIONS.forEach((s, i) => {
  stationById[s.id] = s;
  s.u = nearestU(v3(s.pos[0], s.pos[1])).u;
  s.p = pointAt(s.u).clone();
  const c = new THREE.Color(s.color);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.1, 56), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.28 }));
  disc.position.set(s.p.x, 0.07, s.p.z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.65, 64), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(s.p.x, 0.13, s.p.z);
  s.ring = ring;
  const bld = shadow(makeBuilding(s, i));
  bld.position.set(s.p.x, 0, s.p.z - 9);
  const label = labelSprite(s.name, s.color, s.n);
  label.position.set(s.p.x, bld.userData.height + 2.2, s.p.z - 9);
  [disc, ring, bld, label].forEach(o => { scene.add(o); tag(o, s); });
  obstacles.push({ x: s.p.x, z: s.p.z - 9, r: 3.7 });
  (TOOLS[s.id] || []).forEach((t, k) => {
    const m = shadow(makeMachine(s.color));
    m.position.set(s.p.x + 5.4 + k * 2.1, 0, s.p.z - 8.2);
    scene.add(m); tag(m, s); machines.push(m);
    obstacles.push({ x: m.position.x, z: m.position.z, r: 1.1 });
  });
});

// start sign + fab gate at the end of the road
{
  const start = labelSprite('Start · spec in', '#1f2a30', null, 0.8);
  start.position.set(-34, 3.2, -20); scene.add(start);
  const gx = 28, gz = 24;
  const gate = new THREE.Group();
  [-3.5, 3.5].forEach(dz => {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.9, 4.4, 0.9, 2, 0.2), mat(0xc9a227, { metalness: 0.4, roughness: 0.4 }));
    p.position.set(0, 2.2, dz); gate.add(p);
    obstacles.push({ x: gx, z: gz + dz, r: 0.7 });
  });
  const beam = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.9, 8.2, 2, 0.2), mat(0xc9a227, { metalness: 0.4, roughness: 0.4 }));
  beam.position.y = 4.6; gate.add(beam);
  gate.position.set(gx, 0, gz); scene.add(shadow(gate));
  const fab = labelSprite('To the fab →', '#c9a227', null, 0.8);
  fab.position.set(gx, 6.6, gz); scene.add(fab);
}

/* ---------------- lanes: one per chip, painted beside the road across its stages ---------------- */
const lanes = {};
{
  const OFFS = [3.05, -3.05, 3.6, -3.6, 4.15, -4.15];
  Object.entries(PROJECTS)
    .filter(([, p]) => p.lane.length >= 2)
    .sort((a, b) => b[1].lane.length - a[1].lane.length)
    .forEach(([id, p], i) => {
      const s0 = stationById[p.lane[0]], s1 = stationById[p.lane.at(-1)];
      const m = new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.25, transparent: true, opacity: 0.55, roughness: 0.6 });
      const mesh = new THREE.Mesh(ribbonGeo(s0.u - 0.006, s1.u + 0.006, 0.26, OFFS[i], 0.05), m);
      mesh.receiveShadow = true;
      scene.add(mesh);
      lanes[id] = { mesh, mat: m, u0: s0.u - 0.006, u1: s1.u + 0.006, off: OFFS[i] };
    });
}
const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1 }));
pulse.visible = false;
scene.add(pulse);

/* ---------------- decorative macro blocks ---------------- */
{
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pal = [0xb9c6c1, 0xa9b9c8, 0xc9c0ae, 0xb6c4a9, 0xa1b2ae, 0xc2b8c6];
  const placed = [];
  for (let n = 0, tries = 0; n < 75 && tries < 4000; tries++) {
    const w = 1.6 + rnd() * 4.2, d = 1.6 + rnd() * 4.2, h = 0.15 + rnd() * rnd() * 1.4;
    const x = DIE.x0 + 4 + rnd() * (dieW - 8), z = DIE.z0 + 4 + rnd() * (dieD - 8);
    const rr = Math.max(w, d) / 2;
    if (nearestU(v3(x, z)).d < 6.2 + rr) continue;
    if (obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + rr + 1.2)) continue;
    if (placed.some(o => Math.hypot(o.x - x, o.z - z) < o.r + rr + 0.6)) continue;
    const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.15, h / 2)), mat(pal[n % pal.length]));
    b.position.set(x, h / 2, z);
    b.castShadow = b.receiveShadow = true;
    scene.add(b);
    placed.push({ x, z, r: rr });
    if (h > 0.5) obstacles.push({ x, z, r: rr * 0.85 });
    n++;
  }
}

/* ---------------- the robot ---------------- */
const robot = new THREE.Group();
const bodyG = new THREE.Group();
robot.add(bodyG);
const white = mat(0xffffff, { roughness: 0.5 }), dark = mat(0x26313a, { roughness: 0.6 });
{
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.3, 1.2, 4, 0.3), white); body.position.y = 1.15; bodyG.add(body);
  const face = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.7, 0.1, 2, 0.05), dark); face.position.set(0, 1.25, 0.6); bodyG.add(face);
  [-0.25, 0.25].forEach(x => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial({ color: 0x7ff3ff, emissive: 0x39d0ff, emissiveIntensity: 1.2 }));
    e.position.set(x, 1.28, 0.67); bodyG.add(e);
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), dark); ant.position.set(0, 2.05, 0); bodyG.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff5a5a, emissive: 0xff2a2a, emissiveIntensity: 0.8 }));
  tip.position.set(0, 2.35, 0); bodyG.add(tip); robot.userData.tip = tip;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.9), dark); base.position.y = 0.45; robot.add(base);
  robot.userData.wheels = [-0.78, 0.78].map(x => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16), dark);
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, 0); robot.add(w); return w;
  });
}
shadow(robot, true, false);
scene.add(robot);

/* ---------------- state ---------------- */
const state = {
  mode: 'free',            // free | walkTo | drive
  u: 0, uTarget: 0, speed: 12, approach: null, dest: null, targetStation: null,
  inside: null, open: null, visited: new Set(), selected: null,
  zoom: 1.15, overview: true, moving: false,
};
const startU = nearestU(v3(-33, -20)).u;
pointAt(startU, robot.position);
robot.rotation.y = Math.PI / 2;

/* ---------------- UI ---------------- */
const $ = id => document.getElementById(id);
const card = $('card'), stagesEl = $('stages'), toastEl = $('toast'), welcome = $('welcome');

stagesEl.innerHTML = STATIONS.map(s => `
  <li data-id="${s.id}"><button data-go="${s.id}" style="--c:${s.color}">
    <span class="n">${s.n}</span><span class="t">${s.name}</span><span class="ck" aria-hidden="true">✓</span>
  </button></li>`).join('');

// minimap
const mini = $('mini');
{
  const pts = [];
  for (let i = 0; i <= N; i += 20) pts.push(`${PTS[i].x.toFixed(1)},${PTS[i].z.toFixed(1)}`);
  mini.setAttribute('viewBox', `${DIE.x0 - 2} ${DIE.z0 - 2} ${dieW + 4} ${dieD + 4}`);
  mini.innerHTML = `
    <rect x="${DIE.x0}" y="${DIE.z0}" width="${dieW}" height="${dieD}" rx="3" class="die"/>
    <polyline points="${pts.join(' ')}" class="road"/>
    <polyline id="mini-lane" points="" class="lane"/>
    ${STATIONS.map(s => `<g class="st" data-go="${s.id}"><circle cx="${s.p.x}" cy="${s.p.z}" r="4.4" fill="${s.color}"/><text x="${s.p.x}" y="${s.p.z + 1.7}">${s.n}</text></g>`).join('')}
    <circle id="mini-bot" r="2.3"/>`;
}
const miniBot = $('mini-bot'), miniLane = $('mini-lane');

function updateFlow() {
  stagesEl.querySelectorAll('li').forEach(li => {
    li.classList.toggle('visited', state.visited.has(li.dataset.id));
    li.classList.toggle('current', state.open?.id === li.dataset.id);
  });
  $('coverage').innerHTML = `<b>Coverage</b> ${state.visited.size} / ${STATIONS.length} stages`;
  $('coverage-bar').style.width = `${(state.visited.size / STATIONS.length) * 100}%`;
}

let toastTimer;
function toast(html) {
  toastEl.innerHTML = html; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1300);
}

const nextOnLane = (p, s) => { const i = p.lane.indexOf(s.id); return i >= 0 && i < p.lane.length - 1 ? stationById[p.lane[i + 1]] : null; };
const spanText = p => p.lane.length === 1 ? stationById[p.lane[0]].short : `${stationById[p.lane[0]].short} → ${stationById[p.lane.at(-1)].short}`;

function openCard(s) {
  state.open = s;
  state.visited.add(s.id);
  updateFlow();
  history.replaceState(null, '', '#' + s.id);
  const idx = STATIONS.indexOf(s), prev = STATIONS[idx - 1], next = STATIONS[idx + 1];
  const chips = Object.entries(PROJECTS).filter(([, p]) => p.lane.includes(s.id));
  const tools = TOOLS[s.id] || [];
  card.style.setProperty('--c', s.color);
  card.innerHTML = `
    <button class="x" data-close aria-label="Close">×</button>
    <div class="kicker"><span class="num">${s.n}</span>Stage ${s.n} of ${STATIONS.length}</div>
    <h2>${s.name}</h2>
    <p class="q">${s.question}</p>
    <p class="lay">${s.lay}</p>
    ${chips.length ? `<h3>Chips that came through here <span class="count">${chips.length}</span></h3>
      <ul class="projects">${chips.map(([id, p]) => {
        const n = nextOnLane(p, s);
        const note = p.notes[s.id] ? `<p class="note">${p.notes[s.id]}</p>` : `<p class="note todo">✎ What I did at this stage — to write</p>`;
        return `<li class="proj ${state.selected === id ? 'sel' : ''}" style="--pc:${p.color}">
          <button class="ph" data-select="${id}" title="Highlight this chip's lane">
            <span class="dot"></span><span class="pn">${p.name}</span><span class="span">${spanText(p)}</span>
          </button>
          <p class="sum">${p.summary}</p>
          ${note}
          <div class="row">
            ${(p.links || []).map(l => `<a href="${l.href}" class="lk">${l.label} ↗</a>`).join('')}
            ${n ? `<button class="follow" data-follow="${id}" data-to="${n.id}">Follow this chip → ${n.n} ${n.name}</button>` : ''}
          </div>
        </li>`;
      }).join('')}</ul>` : ''}
    ${tools.length ? `<h3>Tools I built for this stage <span class="count">${tools.length}</span></h3>
      <ul class="tools">${tools.map(t => `<li><div class="tn">⚙ ${t.name}</div><div class="tw">${t.where}</div><p>${t.note}</p></li>`).join('')}</ul>` : ''}
    <div class="nav">
      ${prev ? `<button data-go="${prev.id}">← ${prev.n} ${prev.name}</button>` : '<span></span>'}
      ${next ? `<button data-go="${next.id}">${next.n} ${next.name} →</button>` : `<span class="end">End of the line — this one went to the fab.</span>`}
    </div>`;
  card.hidden = false;
  card.scrollTop = 0;
}
function closeCard() {
  if (card.hidden) return;
  card.hidden = true;
  state.open = null;
  updateFlow();
  history.replaceState(null, '', location.pathname + location.search);
}

function setSelected(id) {
  state.selected = id;
  for (const [lid, l] of Object.entries(lanes)) {
    const on = lid === id;
    l.mat.opacity = id ? (on ? 1 : 0.14) : 0.55;
    l.mat.emissiveIntensity = on ? 0.55 : 0.25;
  }
  pulse.visible = !!(id && lanes[id]);
  if (id && lanes[id]) {
    const l = lanes[id], pts = [], p = new THREE.Vector3(), t = new THREE.Vector3();
    for (let u = l.u0; u <= l.u1; u += 0.004) { pointAt(u, p); tangentAt(u, t); pts.push(`${(p.x - t.z * l.off).toFixed(1)},${(p.z + t.x * l.off).toFixed(1)}`); }
    miniLane.setAttribute('points', pts.join(' '));
    miniLane.style.stroke = PROJECTS[id].color;
  } else miniLane.setAttribute('points', '');
  card.querySelectorAll('.proj').forEach(li => li.classList.toggle('sel', li.querySelector('[data-select]')?.dataset.select === id));
}

/* ---------------- movement ---------------- */
function hideWelcome() { welcome.hidden = true; state.overview = false; }

function driveTo(s) {
  hideWelcome();
  closeCard();
  const { u, d } = nearestU(robot.position);
  state.mode = 'drive';
  state.targetStation = s;
  state.uTarget = s.u;
  state.u = u;
  state.approach = d > 0.8 ? pointAt(u).clone() : null;
  state.speed = Math.max(12, Math.abs(s.u - u) * L / 3.2);
  if (state.inside === s && !state.approach && Math.abs(s.u - u) * L < 0.5) arrive();
}
function arrive() {
  state.mode = 'free';
  const s = state.targetStation;
  state.inside = s;
  openCard(s);
}
function walkTo(p) {
  hideWelcome();
  state.mode = 'walkTo';
  state.dest = new THREE.Vector3(
    THREE.MathUtils.clamp(p.x, DIE.x0 + 1.2, DIE.x1 - 1.2), 0,
    THREE.MathUtils.clamp(p.z, DIE.z0 + 1.2, DIE.z1 - 1.2));
}

const keys = new Set();
const MOVE_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (MOVE_KEYS.includes(k)) {
    keys.add(k); e.preventDefault();
    if (!welcome.hidden) hideWelcome();
    if (state.mode !== 'free') state.mode = 'free';
  }
  if (k === 'escape') closeCard();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
const has = (...ks) => ks.some(k => keys.has(k));

const WALK = 9;
const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
function step(d, dist, collide = true) {
  robot.position.addScaledVector(d, dist);
  robot.position.x = THREE.MathUtils.clamp(robot.position.x, DIE.x0 + 1.2, DIE.x1 - 1.2);
  robot.position.z = THREE.MathUtils.clamp(robot.position.z, DIE.z0 + 1.2, DIE.z1 - 1.2);
  if (!collide) return;
  for (const o of obstacles) {
    const dx = robot.position.x - o.x, dz = robot.position.z - o.z, dd = Math.hypot(dx, dz), min = o.r + 0.8;
    if (dd < min && dd > 1e-4) { robot.position.x += dx / dd * (min - dd); robot.position.z += dz / dd * (min - dd); }
  }
}
function lerpAngle(a, b, k) {
  let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * k;
}

function update(dt) {
  state.moving = false;
  if (state.mode === 'free') {
    const ix = has('arrowright', 'd') - has('arrowleft', 'a');
    const iz = has('arrowdown', 's') - has('arrowup', 'w');
    if (ix || iz) { dir.set(ix, 0, iz).normalize(); step(dir, WALK * dt); state.moving = true; }
  } else if (state.mode === 'walkTo') {
    tmp.copy(state.dest).sub(robot.position); tmp.y = 0;
    const dist = tmp.length();
    if (dist < 0.15) state.mode = 'free';
    else { dir.copy(tmp).normalize(); step(dir, Math.min(dist, WALK * dt)); state.moving = true; }
  } else if (state.mode === 'drive') {
    if (state.approach) {
      tmp.copy(state.approach).sub(robot.position); tmp.y = 0;
      const dist = tmp.length();
      if (dist < 0.2) state.approach = null;
      else { dir.copy(tmp).normalize(); step(dir, Math.min(dist, WALK * 1.6 * dt), false); state.moving = true; }
    } else {
      const remaining = state.uTarget - state.u, sgn = Math.sign(remaining) || 1;
      const du = state.speed * dt / L;
      if (Math.abs(remaining) <= du) { state.u = state.uTarget; pointAt(state.u, robot.position); arrive(); }
      else { state.u += sgn * du; pointAt(state.u, robot.position); }
      tangentAt(state.u, dir).multiplyScalar(sgn);
      state.moving = state.mode === 'drive';
    }
  }
  if (state.moving) robot.rotation.y = lerpAngle(robot.rotation.y, Math.atan2(dir.x, dir.z), 1 - Math.exp(-dt * 14));

  // stage detection: walking into a station circle opens its card
  const near = STATIONS.find(s => Math.hypot(robot.position.x - s.p.x, robot.position.z - s.p.z) < 3.6) || null;
  if (near !== state.inside) {
    state.inside = near;
    if (state.mode === 'drive') {
      if (near && near !== state.targetStation) toast(`<span style="--c:${near.color}">${near.n}</span> Passing ${near.name}`);
    } else if (near) openCard(near);
    else closeCard();
  }
}

/* ---------------- camera ---------------- */
const camTarget = new THREE.Vector3(dieCx, 0, dieCz + 2);
const OFFSET = new THREE.Vector3(0, 22, 21);
let curZoom = 3.7, shiftX = 0, shiftY = 0;
const narrow = () => innerWidth <= 760;
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 4);
  const overviewZoom = 3.7 * Math.max(1, 1.6 / camera.aspect);
  const goal = state.overview ? tmp.set(dieCx, 0, dieCz + 2) : robot.position;
  camTarget.lerp(goal, k);
  curZoom += ((state.overview ? overviewZoom : state.zoom) - curZoom) * k;
  camera.position.copy(camTarget).addScaledVector(OFFSET, curZoom);
  camera.lookAt(camTarget);
  const open = !card.hidden && !state.overview;
  shiftX += ((open && !narrow() ? 210 : 0) - shiftX) * k;
  shiftY += ((open && narrow() ? innerHeight * 0.24 : 0) - shiftY) * k;
  camera.setViewOffset(innerWidth, innerHeight, shiftX, shiftY, innerWidth, innerHeight);
}

/* ---------------- pointer ---------------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function cast(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray;
}
renderer.domElement.addEventListener('click', e => {
  if (!welcome.hidden) return;
  const r = cast(e);
  const hit = r.intersectObjects(pickables, false)[0];
  if (hit?.object.userData.station) return driveTo(hit.object.userData.station);
  const dh = r.intersectObject(die, false)[0];
  if (dh) walkTo(dh.point);
});
let hoverQueued = false, lastMove;
renderer.domElement.addEventListener('pointermove', e => {
  lastMove = e;
  if (hoverQueued) return;
  hoverQueued = true;
  requestAnimationFrame(() => {
    hoverQueued = false;
    const hit = cast(lastMove).intersectObjects(pickables, false)[0];
    renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
  });
});
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
  if (state.overview) { state.overview = false; }
  state.zoom = THREE.MathUtils.clamp(state.zoom * (1 + e.deltaY * 0.0012), 0.55, 3.2);
}, { passive: false });

document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) { driveTo(stationById[go.dataset.go]); return; }
  const fol = e.target.closest('[data-follow]');
  if (fol) { setSelected(fol.dataset.follow); driveTo(stationById[fol.dataset.to]); return; }
  const sel = e.target.closest('[data-select]');
  if (sel) { setSelected(state.selected === sel.dataset.select ? null : sel.dataset.select); return; }
  if (e.target.closest('[data-close]')) closeCard();
});
$('btn-overview').addEventListener('click', () => {
  state.overview = !state.overview;
  if (state.overview) closeCard();
});
$('btn-start').addEventListener('click', () => driveTo(STATIONS[0]));
$('btn-look').addEventListener('click', () => { hideWelcome(); });

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// deep link: #verif etc. opens straight at that stage
{
  const s = stationById[location.hash.slice(1)];
  if (s) {
    hideWelcome();
    pointAt(s.u, robot.position);
    camTarget.copy(robot.position);
    curZoom = state.zoom;
    state.inside = s;
    openCard(s);
  }
}
updateFlow();

/* ---------------- loop ---------------- */
const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  update(dt);
  // little life
  bodyG.position.y = state.moving ? Math.abs(Math.sin(t * 12)) * 0.08 : Math.sin(t * 2) * 0.03;
  robot.userData.wheels.forEach(w => { if (state.moving) w.rotation.x += dt * 10; });
  robot.userData.tip.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 4);
  machines.forEach((m, i) => { m.userData.led.material.emissiveIntensity = (Math.sin(t * 3 + i * 1.7) > 0) ? 1.2 : 0.15; });
  STATIONS.forEach(s => { const sc = state.open === s ? 1 + 0.04 * Math.sin(t * 4) : 1; s.ring.scale.set(sc, sc, 1); });
  if (pulse.visible) {
    const l = lanes[state.selected];
    const period = Math.max(1.2, (l.u1 - l.u0) * L / 22);
    const u = l.u0 + ((t / period) % 1) * (l.u1 - l.u0);
    pointAt(u, tmp); tangentAt(u, dir);
    pulse.position.set(tmp.x - dir.z * l.off, 0.4, tmp.z + dir.x * l.off);
  }
  miniBot.setAttribute('cx', robot.position.x.toFixed(2));
  miniBot.setAttribute('cy', robot.position.z.toFixed(2));
  updateCamera(dt);
  renderer.render(scene, camera);
});
