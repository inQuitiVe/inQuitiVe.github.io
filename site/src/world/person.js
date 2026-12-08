// The protagonist: a small cartoon engineer (big head, a layered black wolf cut, black-framed glasses, dressed in black)
// hugging a laptop. The design's current form floats above the head as a card.
import { THREE, P, mat, box } from './kit.js';
import { artifactTexture } from './textures.js';

const C = { skin: 0xf9d6b8, blush: 0xff9c8f, hair: 0x27221f, frame: 0x161616, hoodie: 0x33363c, trim: 0x212328,
  pants: 0x1f2126, shoe: 0xfbf8f3, laptop: 0xdfe3e8, mouth: 0x8a4b3c };
const SCALE = 1.25, HEAD_Y = 2.0, HEAD_R = 0.62;
const FACE_CAMERA = -0.3;            // standing still, the walker turns towards the camera, a little into the light
// a little of their own light keeps the face and the hoodie bright on the shaded side
const SKIN = { roughness: 0.75, emissive: C.skin, emissiveIntensity: 0.2 }, CLOTH = { roughness: 0.8, emissive: 0x5b6270, emissiveIntensity: 0.22 };
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); b.scale.set(sx, sy, sz); return b; };
const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function buildHead() {
  const head = new THREE.Group();
  const skin = mat(C.skin, SKIN), hair = mat(C.hair, { roughness: 0.55 }), frame = mat(C.frame, { roughness: 0.35 });
  head.add(ball(HEAD_R, skin, 1.02, 0.94, 0.98));
  for (const s of [-1, 1]) head.add(put(ball(0.11, skin, 0.7, 1, 1), s * 0.61, -0.06, 0));

  // hair, a Japanese layered cut with a short wolf tail: a full cap, a textured fringe that falls to the top of the
  // glasses with a small gap off-centre, locks in front of the ears, and longer layers flicking out at the nape
  const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R + 0.05, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54), hair);
  cap.rotation.x = -0.6; cap.scale.set(1.06, 1.0, 1.04); head.add(cap);
  // one lock of hair: a flattened cone lying on the head at angle `a` round it (0 = front), its middle at height y
  // and distance R from the axis, tip pointing down and tilted outwards by `out`, leaning sideways by `lean`
  const lock = (a, y, R, len, out, lean = 0, r = 0.15, flat = 0.5) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, len, 10), hair);
    c.position.set(Math.sin(a) * R, y, Math.cos(a) * R);
    c.rotation.order = 'YXZ'; c.rotation.set(Math.PI - out, a, lean); c.scale.z = flat;
    head.add(c);
  };
  // fringe: wide locks following the forehead down to the top of the glasses, parted a little right of centre
  for (const [a, len, lean] of [[-1.05, 0.5, -0.22], [-0.7, 0.54, -0.2], [-0.36, 0.56, -0.16], [-0.04, 0.5, -0.1], [0.36, 0.5, 0.2], [0.7, 0.54, 0.22], [1.05, 0.5, 0.22]])
    lock(a, 0.38, 0.5, len, 0.75, lean, 0.19, 0.42);
  for (const s of [-1, 1]) lock(s * 1.38, 0.02, 0.63, 0.56, 0.06, s * 0.08, 0.13, 0.6);   // in front of the ears
  // the wolf tail: layers round the back of the neck, longest in the middle, tips flicking outwards
  for (const [a, len, flick] of [[1.9, 0.56, 0.44], [2.3, 0.66, 0.38], [2.72, 0.76, 0.34], [Math.PI, 0.8, 0.32], [-2.72, 0.76, 0.34], [-2.3, 0.66, 0.38], [-1.9, 0.56, 0.44]])
    lock(a, -0.42, 0.5, len, flick, 0, 0.2, 0.55);

  // face: eyes with a highlight, a small smile, blush
  const dark = mat(0x1c1b1b, { roughness: 0.3 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [-1, 1].map(s => {
    const eye = put(ball(1, dark, 0.072, 0.098, 0.035), s * 0.235, 0.0, 0.565);
    head.add(eye, put(ball(0.024, white), s * 0.235 + 0.026, 0.035, 0.6));
    return eye;
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 18, Math.PI), mat(C.mouth, { roughness: 0.6 }));
  smile.rotation.z = Math.PI; head.add(put(smile, 0, -0.2, 0.565));
  const blush = new THREE.MeshBasicMaterial({ color: C.blush, transparent: true, opacity: 0.55 });
  for (const s of [-1, 1]) { const b = put(ball(0.085, blush, 1, 0.75, 0.25), s * 0.38, -0.17, 0.455); b.rotation.y = s * 0.6; head.add(b); }

  // glasses: two rounded black frames wrapped slightly around the face, a bridge, temples back to the ears
  const rim = roundedRect(0.42, 0.33, 0.115), hole = roundedRect(0.33, 0.24, 0.075);
  rim.holes.push(hole);
  const rimGeo = new THREE.ExtrudeGeometry(rim, { depth: 0.05, bevelEnabled: false, curveSegments: 8 });
  const lensGeo = new THREE.ShapeGeometry(hole, 8);
  const lens = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false });
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rimGeo, frame), put(new THREE.Mesh(lensGeo, lens), 0, 0, 0.02));
    g.rotation.y = s * 0.2; head.add(put(g, s * 0.245, 0.02, 0.6));
    const temple = put(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.56), frame), s * 0.545, 0.05, 0.33);
    temple.rotation.y = s * 0.33; head.add(temple);
  }
  head.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), frame), 0, 0.07, 0.655));
  return { head, eyes };
}

export function createPerson() {
  const root = new THREE.Group();
  const body = new THREE.Group();          // turned to the walking direction; the model is built facing +z
  const model = new THREE.Group();
  model.scale.setScalar(SCALE);
  body.add(model);
  root.add(body);

  const hoodie = mat(C.hoodie, CLOTH), trim = mat(C.trim, { roughness: 0.85 });
  const pants = mat(C.pants, { roughness: 0.9 }), shoe = mat(C.shoe, { roughness: 0.6 }), skin = mat(C.skin, SKIN);

  // short legs with big shoes, swinging from the hip
  const legs = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.175, 0.6, 0);
    pivot.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 4, 12), pants), 0, -0.25, 0));
    pivot.add(put(ball(1, shoe, 0.135, 0.085, 0.215), 0, -0.515, 0.06));
    model.add(pivot); return pivot;
  });

  // the hoodie: a bell-shaped body, a hem, a hood lying on the back
  const upper = new THREE.Group(); model.add(upper);
  const bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.5], [0.34, 0.5], [0.4, 0.6], [0.4, 0.92], [0.35, 1.2], [0.25, 1.4], [0, 1.47]].map(([r, y]) => new THREE.Vector2(r, y)), 28), hoodie);
  bell.scale.z = 0.84; upper.add(bell);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.05, 10, 28), trim); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.84;
  upper.add(put(hem, 0, 0.55, 0), put(ball(1, trim, 0.36, 0.2, 0.22), 0, 1.36, -0.27));

  // the laptop, hugged against the chest with both arms
  const lap = new THREE.Group();
  const lid = box(0.7, 0.47, 0.055, mat(C.laptop, { roughness: 0.4, metalness: 0.15 }), 0.025);
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lap.add(lid, put(logo, 0, 0, 0.03)); lap.rotation.x = -0.14;
  upper.add(put(lap, 0, 0.97, 0.39));
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of [-1, 1]) {
    const from = new THREE.Vector3(s * 0.37, 1.24, 0.02), to = new THREE.Vector3(s * 0.345, 0.9, 0.4);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, from.distanceTo(to) - 0.12, 4, 10), hoodie);
    arm.position.copy(from).add(to).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
    upper.add(arm, put(ball(0.105, skin), to.x, to.y - 0.02, to.z + 0.02));
  }

  const { head, eyes } = buildHead();
  head.position.y = HEAD_Y; head.rotation.x = -0.16;   // chin up a little, towards the raised camera
  upper.add(head);
  model.traverse(m => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });

  // the design's current form floats just above the head, always upright and facing the camera; kept small and
  // low so it never covers the station's demo behind the walker
  const top = (HEAD_Y + HEAD_R) * SCALE + 0.12;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: artifactTexture('arch'), transparent: true, opacity: 0 }));
  sprite.scale.set(2.4, 1.56, 1); sprite.center.set(0.5, 0); sprite.position.set(0, top + 0.3, 0);
  root.add(sprite);
  const tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, top, 0), new THREE.Vector3(0, top + 0.3, 0)]),
    new THREE.LineDashedMaterial({ color: P.dark, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0 }));
  tether.computeLineDistances();
  root.add(tether);

  let phase = 0, artifact = null, heading = 0, yaw = null, still = 0, clock = 0;
  const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; // the short way round
  return {
    group: root,
    get artifact() { return artifact; },
    setArtifact(stageId) {
      artifact = stageId;
      sprite.material.map = artifactTexture(stageId);
      sprite.material.opacity = 1; tether.material.opacity = 0.7;
      sprite.material.needsUpdate = true;
    },
    setHeading(h) { heading = h; if (yaw === null) { yaw = h; body.rotation.y = h; } },
    update(dt, moving) {
      clock += dt; still = moving ? 0 : still + dt;
      phase = moving ? phase + dt * 10 : phase * Math.max(0, 1 - dt * 8);
      const stride = Math.sin(phase) * (moving ? 0.62 : 0);
      legs[0].rotation.x = stride; legs[1].rotation.x = -stride;
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.07 : 0;
      model.rotation.z = moving ? Math.sin(phase) * 0.05 : 0;                 // a small waddle
      head.rotation.z = moving ? -Math.sin(phase) * 0.04 : 0;
      // walking: face the way of travel; standing for a moment: turn to the camera
      const want = moving || still < 0.35 ? heading : FACE_CAMERA;
      yaw = calm ? want : turn(yaw ?? want, want, 1 - Math.exp(-dt * (moving ? 14 : 6)));
      body.rotation.y = yaw;
      if (calm) return;
      upper.scale.y = 1 + (moving ? 0 : Math.sin(clock * 2.2) * 0.012);       // breathing
      const blink = clock % 3.4 < 0.11;
      for (const e of eyes) e.scale.y = blink ? 0.012 : 0.098;
    },
  };
}
