// The protagonist: a small cartoon California sea lion (chocolate-brown coat, pointed muzzle, little ear flaps,
// the forehead bump of an adult male) in black-framed glasses, with a laptop strapped on its back. The design's
// current form floats above the head as a card.
import { THREE, P, mat, box, fuse } from './kit.js';
import { artifactTexture } from './textures.js';

const C = { coat: 0x6a4a37, belly: 0x94705a, flipper: 0x3d2b22, muzzle: 0xa98568, nose: 0x1d1716, frame: 0x161616,
  blush: 0xff9c8f, laptop: 0xdfe3e8, strap: 0x212328, mouth: 0x3a2620 };
const SCALE = 1.25, HEAD_Y = 1.86, HEAD_Z = 0.3, HEAD_R = 0.54;
const FACE_CAMERA = -0.3;            // standing still, the sea lion turns towards the camera, a little into the light
// a little of its own light keeps the dark coat readable on the shaded side
const COAT = { roughness: 0.6, emissive: 0x6a4a37, emissiveIntensity: 0.28 };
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
  const coat = mat(C.coat, COAT), muzzle = mat(C.muzzle, { roughness: 0.7, emissive: C.muzzle, emissiveIntensity: 0.2 });
  const frame = mat(C.frame, { roughness: 0.35 }), dark = mat(C.nose, { roughness: 0.3 });
  // parts that share a material are fused into one mesh each: the coat, the ear flaps, the whisker pads, the whiskers
  head.add(fuse([ball(HEAD_R, coat, 1.0, 0.95, 1.02),
    put(ball(1, coat, 0.2, 0.11, 0.26), 0, 0.47, -0.02),                                 // the forehead bump
    put(ball(1, coat, 0.3, 0.25, 0.34), 0, -0.13, 0.4)], coat));                         // the pointed snout
  head.add(fuse([-1, 1].map(s => {                                                       // small ear flaps, pointing back and down
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 8), coat);
    ear.rotation.set(-0.9, 0, s * -1.9); return put(ear, s * 0.52, 0.02, -0.12);
  }), mat(C.flipper, { roughness: 0.7 })));
  // the muzzle: two lighter whisker pads, a dark nose, whiskers, a small smile
  head.add(fuse([-1, 1].map(s => put(ball(1, muzzle, 0.16, 0.135, 0.15), s * 0.12, -0.2, 0.62)), muzzle));
  head.add(put(ball(1, dark, 0.085, 0.06, 0.06), 0, -0.07, 0.74));
  const whiskers = fuse([-1, 1].flatMap(s => [[0.03, 0.22], [-0.02, 0], [-0.07, -0.22]].map(([dy, tilt]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 4), coat);
    w.rotation.set(0, s * -0.35, Math.PI / 2 + s * tilt); return put(w, s * 0.34, -0.2 + dy, 0.6);
  })), new THREE.MeshBasicMaterial({ color: 0xf4ede2 }));
  whiskers.userData.noShadow = true; head.add(whiskers);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 16, Math.PI), mat(C.mouth, { roughness: 0.6 }));
  smile.rotation.set(0.5, 0, Math.PI); smile.userData.noShadow = true; head.add(put(smile, 0, -0.3, 0.6));

  // eyes: big and dark, with a highlight; blush under them
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [-1, 1].map(s => {
    const eye = put(ball(1, dark, 0.075, 0.1, 0.04), s * 0.235, 0.1, 0.475);
    head.add(eye, put(ball(0.025, white), s * 0.235 + 0.026, 0.135, 0.512));
    return eye;
  });
  const blush = new THREE.MeshBasicMaterial({ color: C.blush, transparent: true, opacity: 0.4 });
  for (const s of [-1, 1]) { const b = put(ball(0.08, blush, 1, 0.7, 0.25), s * 0.37, -0.07, 0.385); b.rotation.y = s * 0.7; head.add(b); }

  // glasses: two rounded black frames wrapped slightly around the face, a bridge, temples back to the ears
  const rim = roundedRect(0.4, 0.32, 0.11), hole = roundedRect(0.31, 0.23, 0.07);
  rim.holes.push(hole);
  const rimGeo = new THREE.ExtrudeGeometry(rim, { depth: 0.05, bevelEnabled: false, curveSegments: 8 });
  const lensGeo = new THREE.ShapeGeometry(hole, 8);
  const lens = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false });
  const frames = [];
  for (const s of [-1, 1]) {
    const r = put(new THREE.Mesh(rimGeo, frame), s * 0.24, 0.11, 0.515); r.rotation.y = s * 0.22; frames.push(r);
    const l = put(new THREE.Mesh(lensGeo, lens), s * 0.24 + s * 0.004, 0.11, 0.535); l.rotation.y = s * 0.22; head.add(l);
    const temple = put(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.6), frame), s * 0.5, 0.13, 0.22);
    temple.rotation.y = s * 0.22; frames.push(temple);
  }
  frames.push(put(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), frame), 0, 0.15, 0.565));
  head.add(fuse(frames, frame));
  return { head, eyes };
}

export function createPerson() {
  const root = new THREE.Group();
  const body = new THREE.Group();          // turned to the walking direction; the model is built facing +z
  const model = new THREE.Group();
  model.scale.setScalar(SCALE);
  body.add(model);
  root.add(body);

  const coat = mat(C.coat, COAT), belly = mat(C.belly, { roughness: 0.65, emissive: C.belly, emissiveIntensity: 0.2 });
  const fin = mat(C.flipper, { roughness: 0.6, emissive: C.flipper, emissiveIntensity: 0.25 });

  // the body: chest held up on the front flippers, back sloping down to the hind flippers on the ground
  const upper = new THREE.Group(); model.add(upper);
  const chest = ball(1, coat, 0.5, 0.66, 0.5); chest.rotation.x = 0.3; put(chest, 0, 0.92, 0.08);
  const neck = ball(1, coat, 0.36, 0.42, 0.36); neck.rotation.x = 0.25; put(neck, 0, 1.38, 0.2);
  upper.add(fuse([chest, neck], coat));
  const front = ball(1, belly, 0.36, 0.5, 0.3); front.rotation.x = 0.3; front.userData.noShadow = true; upper.add(put(front, 0, 0.88, 0.3));
  const rump = ball(1, coat, 0.43, 0.36, 0.62); rump.rotation.x = -0.32; put(rump, 0, 0.5, -0.42);
  const tail = ball(1, coat, 0.26, 0.2, 0.4); tail.rotation.x = -0.25; put(tail, 0, 0.24, -0.92);
  model.add(fuse([rump, tail], coat));

  // hind flippers: flat, splayed out behind, flapping a little on the move
  const hind = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.14, 0.1, -1.08);
    const f = ball(1, fin, 0.17, 0.045, 0.34); f.position.z = -0.26; pivot.add(f);
    pivot.rotation.y = s * -0.55; model.add(pivot); return pivot;
  });
  // front flippers: long paddles from the shoulder to the ground, turned out, swinging from the shoulder
  const fore = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.36, 0.9, 0.16);
    const arm = ball(1, fin, 0.2, 0.42, 0.11); arm.position.y = -0.36; pivot.add(arm);
    const hand = ball(1, fin, 0.24, 0.05, 0.4); hand.rotation.y = s * 0.95; pivot.add(put(hand, s * 0.12, -0.8, 0.1));
    pivot.rotation.z = s * 0.4; model.add(pivot); return pivot;
  });

  // the laptop, strapped flat on the back
  const lap = new THREE.Group();
  lap.add(box(0.62, 0.42, 0.05, mat(C.laptop, { roughness: 0.4, metalness: 0.15 }), 0.02));
  lap.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })), 0, 0, -0.03));
  for (const s of [-1, 1]) lap.add(put(box(0.05, 0.5, 0.07, mat(C.strap), 0.01), s * 0.2, 0, 0));
  lap.rotation.x = 0.62; upper.add(put(lap, 0, 1.0, -0.47));

  const { head, eyes } = buildHead();
  head.position.set(0, HEAD_Y, HEAD_Z); head.rotation.x = -0.2;   // nose up a little, towards the raised camera
  upper.add(head);
  model.traverse(m => { if (m.isMesh) m.castShadow = !m.material.transparent && !m.userData.noShadow; });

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
      // the sea-lion walk: front flippers step in turn, the body rolls from side to side, the hind flippers flap
      const stride = Math.sin(phase) * (moving ? 0.5 : 0);
      fore[0].rotation.x = stride; fore[1].rotation.x = -stride;
      hind[0].rotation.x = moving ? Math.max(0, Math.sin(phase)) * 0.35 : 0; hind[1].rotation.x = moving ? Math.max(0, -Math.sin(phase)) * 0.35 : 0;
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.07 : 0;
      model.rotation.z = moving ? Math.sin(phase) * 0.09 : 0;
      head.rotation.z = moving ? -Math.sin(phase) * 0.07 : 0;
      // walking: face the way of travel; standing for a moment: turn to the camera
      const want = moving || still < 0.35 ? heading : FACE_CAMERA;
      yaw = calm ? want : turn(yaw ?? want, want, 1 - Math.exp(-dt * (moving ? 14 : 6)));
      body.rotation.y = yaw;
      if (calm) return;
      upper.scale.y = 1 + (moving ? 0 : Math.sin(clock * 2.2) * 0.012);       // breathing
      const blink = clock % 3.4 < 0.11;
      for (const e of eyes) e.scale.y = blink ? 0.012 : 0.1;
    },
  };
}
