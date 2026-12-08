// The protagonist: a small, round cartoon California sea lion pup: a big head on a thick neck, large dark eyes,
// a short muzzle with pale whisker pads, tiny ear flaps and a sleek dark grey-brown coat (the colour of a sea lion
// just out of the water) that fades a little lighter down the chest. A laptop is strapped on its back. The design's current form floats above the head as a card.
import { THREE, P, mat, box, fuse } from './kit.js';
import { artifactTexture } from './textures.js';

const C = { coat: 0x5e5049, belly: 0x9a8878, flipper: 0x2e2724, muzzle: 0xb5a593, nose: 0x1d1716,
  blush: 0xff8f86, laptop: 0xdfe3e8, strap: 0x212328, mouth: 0x4a3126 };
const GLOW = 0.3;                    // a little of its own light keeps the coat readable on the shaded side
const SCALE = 1.3, HEAD_Y = 1.6, HEAD_Z = 0.3, HEAD_R = 0.6;
const FACE_CAMERA = -0.3;            // standing still, the sea lion turns towards the camera, a little into the light
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const sleek = c => mat(c, { roughness: 0.42, emissive: c, emissiveIntensity: GLOW });   // a smooth, slightly wet coat

const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); b.scale.set(sx, sy, sz); return b; };
const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const smooth = THREE.MathUtils.smoothstep;
// countershading: a fused coat fades from one colour to another by `weight(y, nz)` of each point's height and how
// far it faces forward, so the lighter chest has no hard edge
function shade(mesh, from, to, weight) {
  const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  const a = new THREE.Color(from), b = new THREE.Color(to), out = new THREE.Color();
  for (let i = 0; i < p.count; i++) { out.lerpColors(a, b, weight(p.getY(i), n.getZ(i))); c.setXYZ(i, out.r, out.g, out.b); }
  return mesh;
}

function buildHead() {
  const head = new THREE.Group();
  const coat = sleek(C.coat), muzzle = sleek(C.muzzle), dark = mat(C.nose, { roughness: 0.2 });
  // parts that share a material are fused into one mesh each: the coat, the ear flaps, the whisker pads, the whiskers
  head.add(fuse([ball(HEAD_R, coat, 1.06, 0.93, 1.0),
    put(ball(1, coat, 0.3, 0.24, 0.3), 0, -0.14, 0.4)], coat));                          // a short snout
  head.add(fuse([-1, 1].map(s => {                                                       // tiny ear flaps, pointing back and down
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), coat);
    ear.rotation.set(-0.9, 0, s * -1.9); return put(ear, s * 0.6, 0.0, -0.12);
  }), sleek(C.flipper)));
  // the muzzle: two pale whisker pads, a dark nose on top of them, short whiskers, a small smile under them
  head.add(fuse([-1, 1].map(s => put(ball(1, muzzle, 0.17, 0.14, 0.15), s * 0.115, -0.2, 0.6)), muzzle));
  head.add(put(ball(1, dark, 0.08, 0.06, 0.055), 0, -0.085, 0.725));
  const whiskers = fuse([-1, 1].flatMap(s => [[0.02, 0.16], [-0.05, -0.12]].map(([dy, tilt]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.26, 4), coat);
    w.rotation.set(0, s * -0.35, Math.PI / 2 + s * tilt); return put(w, s * 0.33, -0.2 + dy, 0.6);
  })), new THREE.MeshBasicMaterial({ color: 0xfbf5ea }));
  whiskers.userData.noShadow = true; head.add(whiskers);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 16, Math.PI), mat(C.mouth, { roughness: 0.6 }));
  smile.rotation.set(0.5, 0, Math.PI); smile.userData.noShadow = true; head.add(put(smile, 0, -0.31, 0.6));

  // eyes: large, dark and shiny, set wide and low on the face; each is a group so a blink closes the highlights too
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [-1, 1].map(s => {
    const eye = put(new THREE.Group(), s * 0.275, 0.05, 0.515);
    eye.add(ball(1, dark, 0.105, 0.125, 0.05));
    const shine = fuse([put(ball(0.036, white), 0.032, 0.05, 0.045), put(ball(0.016, white), -0.036, -0.045, 0.043)], white);
    shine.userData.noShadow = true; eye.add(shine);
    eye.rotation.y = s * 0.3; head.add(eye);
    return eye;
  });
  const blush = new THREE.MeshBasicMaterial({ color: C.blush, transparent: true, opacity: 0.45 });
  for (const s of [-1, 1]) { const b = put(ball(0.09, blush, 1, 0.65, 0.25), s * 0.43, -0.13, 0.4); b.rotation.y = s * 0.8; head.add(b); }
  return { head, eyes };
}

export function createPerson() {
  const root = new THREE.Group();
  const body = new THREE.Group();          // turned to the walking direction; the model is built facing +z
  const model = new THREE.Group();
  model.scale.setScalar(SCALE);
  body.add(model);
  root.add(body);

  const coat = sleek(C.coat), fin = sleek(C.flipper);

  // the body: a plump chest held up on the front flippers, a thick neck, the back sloping down to the hind flippers
  const upper = new THREE.Group(); model.add(upper);
  const chest = ball(1, coat, 0.54, 0.6, 0.52); chest.rotation.x = 0.32; put(chest, 0, 0.74, 0.1);
  const neck = ball(1, coat, 0.45, 0.44, 0.42); neck.rotation.x = 0.25; put(neck, 0, 1.2, 0.22);
  upper.add(shade(fuse([chest, neck], mat(0xffffff, { vertexColors: true, roughness: 0.42, emissive: C.coat, emissiveIntensity: GLOW })),
    C.coat, C.belly, (y, nz) => smooth(nz, 0.3, 0.85) * (1 - smooth(y, 1.25, 1.6))));
  const rump = ball(1, coat, 0.46, 0.37, 0.56); rump.rotation.x = -0.3; put(rump, 0, 0.42, -0.4);
  const tail = ball(1, coat, 0.24, 0.18, 0.34); tail.rotation.x = -0.25; put(tail, 0, 0.22, -0.84);
  model.add(fuse([rump, tail], coat));

  // hind flippers: flat, splayed out behind, flapping a little on the move
  const hind = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.14, 0.09, -0.98);
    const f = ball(1, fin, 0.17, 0.045, 0.3); f.position.z = -0.22; pivot.add(f);
    pivot.rotation.y = s * -0.6; model.add(pivot); return pivot;
  });
  // front flippers: short paddles from the shoulder to the ground, turned out, swinging from the shoulder
  const fore = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.4, 0.74, 0.2);
    const arm = ball(1, fin, 0.17, 0.34, 0.12); arm.position.y = -0.3; pivot.add(arm);
    const hand = ball(1, fin, 0.23, 0.05, 0.36); hand.rotation.y = s * 0.95; pivot.add(put(hand, s * 0.1, -0.66, 0.12));
    pivot.rotation.z = s * 0.36; model.add(pivot); return pivot;
  });

  // the laptop, strapped flat on the back
  const lap = new THREE.Group();
  lap.add(box(0.62, 0.42, 0.05, mat(C.laptop, { roughness: 0.4, metalness: 0.15 }), 0.02));
  lap.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })), 0, 0, -0.03));
  for (const s of [-1, 1]) lap.add(put(box(0.05, 0.5, 0.07, mat(C.strap), 0.01), s * 0.2, 0, 0));
  lap.rotation.x = 0.5; upper.add(put(lap, 0, 0.88, -0.47));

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
      if (!moving) head.rotation.z = Math.sin(clock * 0.9) * 0.07 * Math.min(1, still);   // a slow, curious tilt of the head
      const blink = clock % 3.4 < 0.11;
      for (const e of eyes) e.scale.y = blink ? 0.1 : 1;
    },
  };
}
