// STYLE SAMPLES — one static scene rendered in two art directions (?style=gallery | ?style=night).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const NIGHT = new URLSearchParams(location.search).get('style') === 'night';
document.documentElement.dataset.style = NIGHT ? 'night' : 'gallery';

await Promise.all(['500 26px "IBM Plex Mono"', '600 26px "IBM Plex Mono"', '600 30px "IBM Plex Sans"'].map(f => document.fonts.load(f)));

const P = NIGHT ? {
  bg: 0x05070a, fog: [0x05070a, 55, 115],
  floor: 0x0b0f14, floorLine: 0x1c6f8f, floorLineOpacity: 0.22,
  road: 0x10161c, roadEdge: 0x2fd4ff, roadDash: 0x26343f,
  bld: 0x1a222b, bld2: 0x222c37, dark: 0x090c10, metal: 0x27313b,
  verif: 0x35e39a, syn: 0xc6f03a, pnr: 0xffa62b,
  m2: 0x39c6ff, m3: 0xff8a3d,
  lanes: { bci: 0xff3d8b, gcn: 0x22d3ee, attn: 0x9b7bff },
  person: 0xd9e4ee, personDark: 0x2a333d,
  ink: '#d8f6ff', paper: '#071017', faint: 'rgba(70,200,255,0.12)', accentCss: null,
} : {
  bg: 0xebe8e2, fog: [0xebe8e2, 75, 150],
  floor: 0xf2f0eb, floorLine: 0xc9c3b8, floorLineOpacity: 0.5,
  road: 0xdcd8cf, roadEdge: 0xffffff, roadDash: 0xbab3a6,
  bld: 0xf7f5f0, bld2: 0xe4e0d7, dark: 0x3b3f43, metal: 0xc4bfb5,
  verif: 0x2f9e6b, syn: 0x7f9a22, pnr: 0xd98a1c,
  m2: 0x4c7dd9, m3: 0xd98a1c,
  lanes: { bci: 0xd6336c, gcn: 0x1098ad, attn: 0x7048e8 },
  person: 0xf5f3ee, personDark: 0x6a6e72,
  ink: '#2a2e33', paper: '#fbfaf7', faint: 'rgba(42,46,51,0.08)',
};
const css = n => '#' + n.toString(16).padStart(6, '0');

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = NIGHT ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
renderer.toneMappingExposure = NIGHT ? 1.05 : 1;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(P.bg);
scene.fog = new THREE.Fog(...P.fog);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.5, 400);
camera.position.set(-1, 49, 47);
camera.lookAt(-1, 0, -10.5);

if (NIGHT) {
  scene.add(new THREE.HemisphereLight(0x6f8fb8, 0x05080c, 1.15));
  const moon = new THREE.DirectionalLight(0x9fb8ff, 0.9);
  moon.position.set(18, 40, 26); moon.castShadow = true;
  setShadow(moon); scene.add(moon);
  [[-14, P.verif], [0, P.syn], [14, P.pnr]].forEach(([x, c]) => {
    const pl = new THREE.PointLight(c, 60, 16, 1.6); pl.position.set(x, 5, -5); scene.add(pl);
  });
} else {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc8bb, 1.35));
  const sun = new THREE.DirectionalLight(0xfffaf0, 2.1);
  sun.position.set(-24, 42, 22); sun.castShadow = true;
  setShadow(sun); scene.add(sun);
}
function setShadow(l) {
  l.shadow.mapSize.set(4096, 4096);
  Object.assign(l.shadow.camera, { left: -45, right: 45, top: 35, bottom: -35, near: 1, far: 140 });
  l.shadow.camera.updateProjectionMatrix();
  l.shadow.bias = -0.0003;
  l.shadow.radius = 4;
}

/* ---------------- helpers ---------------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: NIGHT ? 0.5 : 0.93, metalness: NIGHT ? 0.3 : 0, ...o });
const glow = (color, k = 1) => NIGHT
  ? new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3 * k, roughness: 0.4 })
  : new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
const R = NIGHT ? 0 : 0.09;
function box(w, h, d, m, r = R) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, typeof m === 'number' ? std(m) : m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function edges(mesh, color, opacity = 0.7) {
  if (!NIGHT) return mesh;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  mesh.add(e);
  return mesh;
}
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const screenMat = t => NIGHT ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------------- textures ---------------- */
function waveTex(accent) {
  const [c, g] = canvas(1200, 300);
  g.fillStyle = P.paper; g.fillRect(0, 0, 1200, 300);
  g.strokeStyle = P.faint; g.lineWidth = 1;
  for (let x = 150; x < 1200; x += 42) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, 282); g.stroke(); }
  g.font = '500 22px "IBM Plex Mono"'; g.fillStyle = P.ink; g.globalAlpha = 0.75;
  ['clk', 'valid', 'data[7:0]', 'expect'].forEach((s, i) => g.fillText(s, 18, 62 + i * 62));
  g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = P.ink;
  const sq = (y, pat) => { g.beginPath(); let x = 150; g.moveTo(x, pat[0] ? y - 18 : y + 18); pat.forEach(b => { g.lineTo(x, b ? y - 18 : y + 18); x += 42; g.lineTo(x, b ? y - 18 : y + 18); }); g.stroke(); };
  sq(55, Array.from({ length: 25 }, (_, i) => i % 2));
  sq(117, [0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1]);
  const bus = (y, vals, bad) => {
    let x = 150;
    vals.forEach((v, i) => {
      const w = 84, isBad = bad === i;
      g.strokeStyle = isBad ? '#e5484d' : P.ink;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 18); g.lineTo(x + w - 8, y - 18); g.lineTo(x + w, y); g.lineTo(x + w - 8, y + 18); g.lineTo(x + 8, y + 18); g.closePath(); g.stroke();
      if (isBad) { g.fillStyle = 'rgba(229,72,77,0.18)'; g.fill(); }
      g.fillStyle = isBad ? '#e5484d' : P.ink; g.font = '500 18px "IBM Plex Mono"'; g.fillText(v, x + 22, y + 6);
      x += w;
    });
  };
  bus(179, ['3A', '7F', 'C2', '19', '00', 'E4', '5B', 'A0', '6D', '2C', 'F1', '08'], 7);
  bus(241, ['3A', '7F', 'C2', '19', '00', 'E4', '5B', 'A1', '6D', '2C', 'F1', '08']);
  g.fillStyle = '#e5484d'; g.font = '600 20px "IBM Plex Mono"';
  g.fillText('✕ mismatch @ 1,840 ns', 760, 286);
  g.fillStyle = css(accent); g.fillText('✓ fixed', 1040, 286);
  return texOf(c);
}
function codeTex(accent) {
  const [c, g] = canvas(512, 330);
  g.fillStyle = P.paper; g.fillRect(0, 0, 512, 330);
  const kw = css(accent);
  const lines = [
    [['always', kw], [' @(posedge clk)', P.ink], [' begin', kw]],
    [['  if', kw], [' (valid)', P.ink]],
    [['    acc <= acc + a*b;', P.ink]],
    [['  else', kw]],
    [["    acc <= '0;", P.ink]],
    [['end', kw]],
    [['assign', kw], [' y = acc[15:0];', P.ink]],
  ];
  g.font = '500 24px "IBM Plex Mono"';
  lines.forEach((ln, i) => {
    let x = 22; g.globalAlpha = 0.45; g.fillStyle = P.ink; g.fillText(String(i + 1).padStart(2), 4 + 0, 48 + i * 40); g.globalAlpha = 1; x = 46;
    ln.forEach(([t, col]) => { g.fillStyle = col; g.fillText(t, x, 48 + i * 40); x += g.measureText(t).width; });
  });
  return texOf(c);
}
function netlistTex(accent) {
  const [c, g] = canvas(420, 270);
  g.fillStyle = P.paper; g.fillRect(0, 0, 420, 270);
  g.strokeStyle = NIGHT ? 'rgba(127,233,255,0.25)' : 'rgba(42,46,51,0.18)'; g.lineWidth = 2; g.strokeRect(1, 1, 418, 268);
  g.font = '600 17px "IBM Plex Mono"'; g.fillStyle = css(accent); g.fillText('NETLIST', 16, 30);
  g.fillStyle = P.ink; g.globalAlpha = 0.6; g.font = '500 15px "IBM Plex Mono"'; g.fillText('4,812 cells · 0 violations', 110, 30); g.globalAlpha = 1;
  g.strokeStyle = P.ink; g.lineWidth = 2.4;
  const gate = (x, y) => { g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + 18, y - 16); g.arc(x + 18, y, 16, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + 16); g.closePath(); g.stroke(); };
  const cols = [70, 190, 310], rows = [[90, 150, 210], [120, 190], [155]];
  cols.forEach((x, ci) => rows[ci].forEach(y => {
    gate(x, y);
    g.beginPath(); g.moveTo(x - 30, y - 8); g.lineTo(x, y - 8); g.moveTo(x - 30, y + 8); g.lineTo(x, y + 8); g.stroke();
    if (ci < 2) { const ny = rows[ci + 1][Math.min(rows[ci].indexOf(y), rows[ci + 1].length - 1)]; g.beginPath(); g.moveTo(x + 34, y); g.lineTo(x + 60, y); g.lineTo(x + 60, ny - 8); g.lineTo(cols[ci + 1] - 30, ny - 8); g.stroke(); }
  }));
  g.beginPath(); g.moveTo(344, 155); g.lineTo(400, 155); g.stroke();
  return texOf(c);
}
function htmlLabel(num, name, sub, accent) {
  const d = document.createElement('div');
  d.className = 'lbl';
  d.style.setProperty('--a', css(accent));
  d.innerHTML = `<div class="k"><i></i>${num} / 07</div><div class="n">${name}</div><div class="s">${sub}</div>`;
  const o = new CSS2DObject(d);
  o.center.set(0, 1);
  return o;
}
function leader(x, y0, y1, z, color) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y0, z), new THREE.Vector3(x, y1, z)]);
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: NIGHT ? 0.8 : 0.55 }));
  scene.add(l);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color }));
  dot.position.set(x, y0, z); scene.add(dot);
}

/* ---------------- floor: the die surface ---------------- */
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), std(P.floor, { roughness: NIGHT ? 0.35 : 0.95, metalness: NIGHT ? 0.5 : 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const pts = [];
  for (let z = -45; z < 45; z += 1.2) pts.push(-80, 0.004, z, 80, 0.004, z);
  if (NIGHT) for (let x = -80; x < 80; x += 4.8) pts.push(x, 0.004, -45, x, 0.004, 45);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    new THREE.LineBasicMaterial({ color: P.floorLine, transparent: true, opacity: P.floorLineOpacity })));
  // macro plates / glowing metal traces scattered over the die
  for (let n = 0, tries = 0; n < 70 && tries < 3000; tries++) {
    const x = -60 + rnd() * 120, z = -40 + rnd() * 75;
    if (Math.abs(z) < 5.2 || z > 7.5) continue;
    if (z < -3 && z > -15 && x > -24 && x < 24) continue;
    if (NIGHT && rnd() < 0.55) {
      const horiz = rnd() < 0.85, len = horiz ? 3 + rnd() * 10 : 1 + rnd() * 2.5;
      const tr = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : 0.12, 0.02, horiz ? 0.12 : len),
        new THREE.MeshStandardMaterial({ color: 0x1fa8d8, emissive: 0x1fa8d8, emissiveIntensity: 0.15 + rnd() * 0.3 }));
      at(tr, x, 0.012, z); scene.add(tr);
    } else {
      const w = 1.4 + rnd() * 3.2, d = 1.2 + rnd() * 2.6, h = 0.1 + rnd() * rnd() * (NIGHT ? 0.4 : 0.45);
      const b = edges(box(w, h, d, rnd() < 0.5 ? P.bld2 : P.bld, Math.min(R, h / 2.5)), 0x1f88b0, 0.35);
      at(b, x, h / 2, z); scene.add(b);
    }
    n++;
  }
}

/* ---------------- road + lanes ---------------- */
{
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 5), std(P.road, { roughness: NIGHT ? 0.6 : 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
  [-2.5, 2.5].forEach(z => { const e = box(160, 0.03, 0.1, NIGHT ? glow(P.roadEdge, 0.35) : std(P.roadEdge), 0); at(e, 0, 0.035, z); e.castShadow = false; scene.add(e); });
  for (let x = -78; x < 80; x += 3) { const d = box(1.4, 0.02, 0.12, P.roadDash, 0); at(d, x, 0.04, 0); d.castShadow = false; scene.add(d); }
  const lane = (z, x0, x1, c) => { const l = box(x1 - x0, 0.03, 0.3, glow(c, 0.9), 0); at(l, (x0 + x1) / 2, 0.035, z); l.castShadow = false; scene.add(l); };
  lane(3.15, -80, 80, P.lanes.bci);
  lane(3.75, -80, 80, P.lanes.gcn);
  lane(-3.15, -80, 16.5, P.lanes.attn);
  // signal pulses travelling on the lanes
  [[-30, 3.15, P.lanes.bci], [24, 3.75, P.lanes.gcn], [-6, -3.15, P.lanes.attn]].forEach(([x, z, c]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), NIGHT ? glow(c, 2.5) : std(c)); at(s, x, 0.36, z); s.castShadow = !NIGHT; scene.add(s);
  });
  // station rings on the road
  [[-14, P.verif], [0, P.syn], [14, P.pnr]].forEach(([x, c]) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.25, 2.4, 64), NIGHT ? new THREE.MeshBasicMaterial({ color: c, toneMapped: false }) : new THREE.MeshBasicMaterial({ color: c }));
    ring.rotation.x = -Math.PI / 2; at(ring, x, 0.06, 0); scene.add(ring);
  });
}

/* ---------------- 03 Verification: test lab + scanner gate ---------------- */
{
  const X = -14, A = P.verif;
  const lab = edges(box(11, 3.4, 4, P.bld), A, 0.5); at(lab, X, 1.7, -9); scene.add(lab);
  const roof = edges(box(11.4, 0.35, 4.4, P.bld2), A, 0.3); at(roof, X, 3.55, -9); scene.add(roof);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.45), screenMat(waveTex(A))); at(scr, X, 1.85, -6.97); scene.add(scr);
  // scanner gate spanning the road
  [-3.0, 3.0].forEach(z => { const p = edges(box(0.6, 4.6, 0.6, P.bld2), A, 0.6); at(p, X, 2.3, z); scene.add(p); });
  const beam = edges(box(0.8, 0.6, 6.8, P.bld2), A, 0.6); at(beam, X, 4.6, 0); scene.add(beam);
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.9), new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: NIGHT ? 0.16 : 0.1, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  laser.rotation.y = Math.PI / 2; at(laser, X, 2.25, 0); scene.add(laser);
  const scan = box(0.06, 0.06, 5.6, glow(A, 2), 0); at(scan, X, 2.9, 0); scan.castShadow = false; scene.add(scan);
  // test vectors: pale ones waiting, one caught (red), green ones passed
  [-24, -21.6, -19.2, -16.8].forEach(x => { const v = edges(box(0.6, 0.6, 0.6, NIGHT ? std(0x2b3540) : P.bld2), 0x9fdfff, 0.6); at(v, x, 0.32, -1.1); scene.add(v); });
  const bad = box(0.6, 0.6, 0.6, NIGHT ? glow(0xff4d4f, 1.6) : std(0xe5484d)); at(bad, X - 0.2, 0.32, -1.1); scene.add(bad);
  [-11.2, -8.8].forEach(x => { const v = box(0.6, 0.6, 0.6, NIGHT ? glow(A, 1) : std(A)); at(v, x, 0.32, -1.1); scene.add(v); });
  const lab2 = htmlLabel('03', 'Verification', 'does it actually work?', A); at(lab2, X - 5.3, 6.6, -9); scene.add(lab2);
  leader(X - 5.3, 3.75, 6.6, -9, NIGHT ? A : P.dark);
}

/* ---------------- 04 Synthesis: code in, gates out ---------------- */
{
  const X = 0, A = P.syn;
  const body = edges(box(6, 3.2, 4.2, P.bld), A, 0.5); at(body, X, 1.6, -9.2); scene.add(body);
  const band = box(6.06, 0.28, 4.26, glow(A, 0.8), 0); at(band, X, 2.55, -9.2); band.castShadow = false; scene.add(band);
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.8, 1.6, 4, 1), std(P.bld2)); hopper.rotation.y = Math.PI / 4; hopper.castShadow = true; edges(hopper, A, 0.5);
  at(hopper, X - 1.4, 4.0, -9.2); scene.add(hopper);
  const ct = codeTex(A);
  [[5.3, 0.15], [6.4, -0.2], [7.5, 0.1]].forEach(([y, r], i) => {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 1.3), [std(P.bld2), std(P.bld2), screenMat(ct), std(P.bld2), std(P.bld2), std(P.bld2)]);
    tile.rotation.set(-0.5 + r, 0.3 * i, r); tile.castShadow = true; at(tile, X - 1.4 + i * 0.15, y, -9.2 + 0.4 * i); scene.add(tile);
  });
  const belt = edges(box(1.5, 0.3, 4.2, P.metal, 0), A, 0.4); at(belt, X + 1.9, 0.55, -4.8); scene.add(belt);
  const gateGeo = new THREE.BoxGeometry(0.42, 0.3, 0.4), capGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 18);
  const gm = NIGHT ? glow(A, 0.7) : std(A, { roughness: 0.8 });
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) {
    const gg = new THREE.Group();
    const b = new THREE.Mesh(gateGeo, gm); b.castShadow = true; gg.add(b);
    const cap = new THREE.Mesh(capGeo, gm); cap.position.x = 0.21; cap.castShadow = true; gg.add(cap);
    at(gg, X + 1.6 + k * 0.7, 0.86, -6.4 + r * 0.95); scene.add(gg);
  }
  const lab = htmlLabel('04', 'Synthesis', 'code in, gates out', A); at(lab, X - 3, 8.2, -9.2); scene.add(lab);
  leader(X - 3, 3.25, 8.2, -9.2, NIGHT ? A : P.dark);
}

/* ---------------- 05 Place & Route: placement + layered routing + gantry ---------------- */
{
  const X = 14, A = P.pnr;
  const plat = edges(box(11, 0.3, 8, P.bld), A, 0.35); at(plat, X, 0.15, -9.6); scene.add(plat);
  const gp = [];
  for (let x = -5.5; x <= 5.5; x += 1) gp.push(X + x, 0.31, -13.6, X + x, 0.31, -5.6);
  for (let z = -4; z <= 4; z += 1) gp.push(X - 5.5, 0.31, -9.6 + z, X + 5.5, 0.31, -9.6 + z);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)),
    new THREE.LineBasicMaterial({ color: NIGHT ? A : 0x9a9488, transparent: true, opacity: NIGHT ? 0.25 : 0.35 })));
  const macros = [[-3, -11.6, 3, 1.0, 2.2], [1.4, -12.0, 2.2, 0.8, 1.8], [3.4, -7.9, 2.4, 1.1, 2.0], [-2.6, -7.6, 1.8, 0.6, 1.6]];
  macros.forEach(([dx, z, w, h, d]) => { const m = edges(box(w, h, d, P.bld2), A, 0.45); at(m, X + dx, 0.3 + h / 2, z); scene.add(m); });
  const wire = (x0, z0, x1, z1, y, c) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const w = box(x1 !== x0 ? len : 0.13, 0.08, z1 !== z0 ? len : 0.13, NIGHT ? glow(c, 1.1) : std(c, { roughness: 0.6 }), 0);
    at(w, X + (x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(w);
  };
  const via = (x, z, y0, y1) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y1 - y0, 8), std(NIGHT ? 0xdfe8f2 : 0x8f8a80)); at(v, X + x, (y0 + y1) / 2, z); scene.add(v); };
  // M2 horizontal, M3 vertical
  [[-3, -11.6, 1.4, -11.6], [-2.6, -7.6, 3.4, -7.6], [-4.2, -9.8, 4.6, -9.8]].forEach(([a, b, c, d]) => wire(a, b, c, d, 1.75, P.m2));
  [[-1.2, -12.6, -1.2, -6.8], [2.4, -12.8, 2.4, -7.0], [4.6, -11.2, 4.6, -7.4]].forEach(([a, b, c, d]) => wire(a, b, c, d, 2.15, P.m3));
  [[-1.2, -11.6], [2.4, -7.6], [-1.2, -9.8], [4.6, -9.8], [2.4, -11.6]].forEach(([x, z]) => via(x, z, 1.75, 2.15));
  // gantry crane
  [-5.9, 5.9].forEach(dx => { const leg = edges(box(0.45, 6.4, 0.45, P.bld2), A, 0.5); at(leg, X + dx, 3.2, -9.6); scene.add(leg); });
  const beam = edges(box(12.3, 0.5, 0.6, P.bld2), A, 0.5); at(beam, X, 6.4, -9.6); scene.add(beam);
  const trolley = edges(box(1.0, 0.5, 1.0, P.bld), A, 0.5); at(trolley, X + 1.0, 5.95, -9.6); scene.add(trolley);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6), std(P.dark)); at(cable, X + 1.0, 4.75, -9.6); scene.add(cable);
  const hang = edges(box(1.9, 0.7, 1.5, NIGHT ? glow(A, 0.6) : std(A)), A, 0.8); at(hang, X + 1.0, 3.45, -9.6); scene.add(hang);
  const lab = htmlLabel('05', 'Place & Route', 'where every gate goes', A); at(lab, X - 5.4, 8.6, -9.6); scene.add(lab);
  leader(X - 5.4, 6.7, 8.6, -9.6, NIGHT ? A : P.dark);
}

/* ---------------- the protagonist: a person carrying a laptop ---------------- */
{
  const g = new THREE.Group();
  const skin = std(P.person, { roughness: NIGHT ? 0.6 : 0.9, metalness: 0 }), cloth = std(P.personDark, { roughness: 0.8, metalness: 0 });
  const legGeo = new THREE.CapsuleGeometry(0.15, 0.78, 4, 12);
  const l1 = new THREE.Mesh(legGeo, cloth); l1.position.set(0.14, 0.56, 0.15); l1.rotation.z = 0.26; g.add(l1);
  const l2 = new THREE.Mesh(legGeo, cloth); l2.position.set(-0.12, 0.56, -0.15); l2.rotation.z = -0.22; g.add(l2);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.68, 4, 16), skin); torso.position.y = 1.55; torso.scale.z = 0.8; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), skin); head.position.y = 2.36; g.add(head);
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.46, 4, 8);
  [-0.31, 0.31].forEach(z => { const a = new THREE.Mesh(armGeo, skin); a.position.set(0.3, 1.63, z); a.rotation.z = 0.88; g.add(a); });
  const lap = new THREE.Group(); lap.position.set(0.62, 1.4, 0);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.8), std(NIGHT ? 0x3a4652 : 0xb9b4aa)); lap.add(lb);
  const ls = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.8), std(NIGHT ? 0x3a4652 : 0xb9b4aa)); ls.position.set(0.27, 0.26, 0); ls.rotation.z = 0.18; lap.add(ls);
  const glowFace = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.7), new THREE.MeshBasicMaterial({ color: NIGHT ? 0x7fe9ff : 0xffffff, toneMapped: false }));
  glowFace.rotation.y = -Math.PI / 2; glowFace.position.set(0.245, 0.27, 0); glowFace.rotation.z = 0.18; lap.add(glowFace);
  g.add(lap);
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.rotation.y = 0; // facing +x
  g.position.set(5.4, 0.04, 0.6);
  g.scale.setScalar(1.3);
  scene.add(g);
  // the laptop projects the design's current form: a netlist (just left Synthesis)
  const art = new THREE.Sprite(new THREE.SpriteMaterial({ map: netlistTex(P.syn), toneMapped: false }));
  art.scale.set(3.4, 2.2, 1); art.center.set(0.5, 0);
  at(art, 6.9, 4.1, 0.6); scene.add(art);
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(6.5, 2.3, 0.6), new THREE.Vector3(6.9, 4.1, 0.6)]),
    new THREE.LineDashedMaterial({ color: NIGHT ? 0x7fe9ff : 0x3b3f43, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.7 }));
  ln.computeLineDistances(); scene.add(ln);
}

/* ---------------- render ---------------- */
const shiftX = innerWidth > 900 ? 170 : 0;
camera.setViewOffset(innerWidth, innerHeight, shiftX, 0, innerWidth, innerHeight);
let composer;
if (NIGHT) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.4, 0.8));
  composer.addPass(new OutputPass());
}
const labels = new CSS2DRenderer();
labels.setSize(innerWidth, innerHeight);
labels.domElement.style.cssText = 'position:fixed;inset:0;pointer-events:none';
document.getElementById('app').appendChild(labels.domElement);
const draw = () => { composer ? composer.render() : renderer.render(scene, camera); labels.render(scene, camera); };
draw();
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  labels.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  camera.setViewOffset(innerWidth, innerHeight, innerWidth > 900 ? 170 : 0, 0, innerWidth, innerHeight);
  draw();
});
document.body.dataset.ready = '1';
