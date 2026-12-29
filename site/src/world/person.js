// The protagonist: a cartoon sea lion modelled on a soft toy: a dark slate plush coat all over, an upright
// egg-shaped body with no neck to speak of, big round white eyes with large black pupils set wide on the head,
// small round ears, a wide snout with a shiny black nose, and a pale tongue hanging out at one side.
// A gull rides on top of its head, as gulls do on sea lions hauled out on a pier.
// The design’s current form floats above them both in a thought bubble.
// Small reactions (lib/play.js): a click startles the gull into one circle overhead; a kick whips the sea lion round;
// left standing it yawns, then lies down and sleeps until it is next moved.
import { THREE, P, mat, fuse } from './kit.js';
import { thoughtTexture } from './textures.js';
import { BUBBLE } from '../lib/bubble.js';
import { buildGull, GULL_TALL } from './gull.js';
import { gullFlight, idle, spin, SPIN_TIME, rayHitsBall } from '../lib/play.js';

const C = { coat: 0x4b5561, belly: 0x596571, flipper: 0x424b56, nose: 0x15171a, tongue: 0xdcc6e8, mouth: 0x2f363e };
const GLOW = 0.3;                    // a little of its own light keeps the coat readable on the shaded side
const SCALE = 1.3, HEAD_Y = 1.6, HEAD_Z = 0.3, HEAD_R = 0.6;
const GULL = { scale: 1.0, y: 0.55, z: 0.1, yaw: -0.6, tall: GULL_TALL };   // its size, where it stands on the head, and which way it faces
// asleep: the upper body tips forward about the hips by LIE.tip and is lifted LIE.up to rest on the ground; the fore
// flippers go out in front; the head ends LIE.fwd ahead and LIE.drop lower, and the thought bubble goes with it
const LIE = { tip: 1.15, hipY: 0.5, hipZ: -0.1, up: 0.1, fwd: 1.07, drop: 0.92 };
const FORE = { x: 0.4, y: 0.74, z: 0.2, splay: 0.36 }, FORE_DOWN = { x: 0.5, y: 0.3, z: 0.75, splay: 0.7, reach: -1.25 };
const FACE_CAMERA = -0.3;            // standing still, the sea lion turns towards the camera, a little into the light
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const sleek = c => mat(c, { roughness: 0.9, emissive: c, emissiveIntensity: GLOW });   // plush: matt, no shine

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
  const coat = sleek(C.coat), dark = mat(C.nose, { roughness: 0.15 });
  // parts that share a material are fused into one mesh: the head, its wide snout and the two round ears
  head.add(fuse([ball(HEAD_R, coat, 1.02, 0.96, 0.98),
    put(ball(1, coat, 0.36, 0.23, 0.3), 0, -0.2, 0.4),
    ...[-1, 1].map(s => { const ear = ball(1, coat, 0.15, 0.14, 0.07); ear.rotation.y = s * 0.5; return put(ear, s * 0.6, 0.16, -0.06); })], coat));
  head.add(put(ball(1, dark, 0.115, 0.08, 0.075), 0, -0.1, 0.68));                       // the nose, on top of the snout
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 20, Math.PI), mat(C.mouth, { roughness: 0.9 }));
  seam.rotation.set(0.75, 0, Math.PI); seam.userData.noShadow = true; head.add(put(seam, 0, -0.27, 0.6));
  const tongue = ball(1, mat(C.tongue, { roughness: 0.8, emissive: C.tongue, emissiveIntensity: 0.25 }), 0.075, 0.12, 0.03);
  tongue.rotation.set(0.25, 0, -0.3); head.add(put(tongue, 0.15, -0.41, 0.6));          // hanging out at one side

  // the mouth, shut to nothing until a yawn opens it under the nose
  const mouth = put(ball(1, mat(0x2b1d22, { roughness: 0.9 }), 0.15, 0.17, 0.1), 0, -0.33, 0.6);
  mouth.userData.noShadow = true; mouth.visible = false; head.add(mouth);

  // eyes: big white discs with large black pupils, bulging from the sides of the head and looking ahead; each is a
  // group so a blink closes the pupil too
  const white = new THREE.MeshBasicMaterial({ color: 0xfbfbf7, toneMapped: false });   // the whites of the eyes stay white, not greyed by the tone curve
  const eyes = [-1, 1].map(s => {
    const eye = put(new THREE.Group(), s * 0.34, 0.12, 0.44);
    eye.add(ball(1, white, 0.2, 0.2, 0.1));
    eye.add(put(ball(1, dark, 0.125, 0.125, 0.05), s * -0.025, -0.01, 0.065));
    const shine = put(ball(0.028, white), s * -0.025 + 0.045, 0.045, 0.11);
    shine.userData.noShadow = true; eye.add(shine);
    eye.rotation.y = s * 0.55; head.add(eye);
    return eye;
  });
  return { head, eyes, mouth };
}

export function createPerson() {
  const root = new THREE.Group();
  const body = new THREE.Group();          // turned to the walking direction; the model is built facing +z
  const model = new THREE.Group();
  model.scale.setScalar(SCALE);
  body.add(model);
  root.add(body);

  const coat = sleek(C.coat), fin = sleek(C.flipper);

  // the body: an upright egg held up on the front flippers, running straight up into the head, the back sloping
  // down to the tail
  const upper = new THREE.Group(); model.add(upper);
  const chest = ball(1, coat, 0.57, 0.96, 0.56); chest.rotation.x = 0.18; put(chest, 0, 0.98, 0.14);   // one egg, up into the head: no waist, no neck
  upper.add(shade(fuse([chest], mat(0xffffff, { vertexColors: true, roughness: 0.9, emissive: C.coat, emissiveIntensity: GLOW })),
    C.coat, C.belly, (y, nz) => smooth(nz, 0.3, 0.85) * (1 - smooth(y, 1.25, 1.6))));
  const rump = ball(1, coat, 0.48, 0.4, 0.58); rump.rotation.x = -0.3; put(rump, 0, 0.44, -0.36);
  const tail = ball(1, coat, 0.24, 0.18, 0.34); tail.rotation.x = -0.25; put(tail, 0, 0.22, -0.84);
  model.add(fuse([rump, tail], coat));

  // hind flippers: flat, splayed out behind, flapping a little on the move
  const hind = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * 0.14, 0.09, -0.98);
    const f = ball(1, fin, 0.17, 0.045, 0.3); f.position.z = -0.22; pivot.add(f);
    pivot.rotation.y = s * -0.6; model.add(pivot); return pivot;
  });
  // front flippers: plump stubby legs from the shoulder to the ground, turned out, swinging from the shoulder
  const fore = [-1, 1].map(s => {
    const pivot = put(new THREE.Group(), s * FORE.x, FORE.y, FORE.z);
    const arm = ball(1, fin, 0.17, 0.36, 0.17); arm.position.y = -0.3; pivot.add(arm);
    const hand = ball(1, fin, 0.19, 0.09, 0.27); hand.rotation.y = s * 0.95; pivot.add(put(hand, s * 0.07, -0.63, 0.1));
    pivot.rotation.z = s * FORE.splay; model.add(pivot); return pivot;
  });

  const { head, eyes, mouth } = buildHead();
  head.position.set(0, HEAD_Y, HEAD_Z); head.rotation.x = -0.2;   // nose up a little, towards the raised camera
  upper.add(head);
  // the gull stands on the crown of the head and rides its every tilt; it is set upright against the head's own lean
  const { gull, gullHead, wings } = buildGull();
  gull.scale.setScalar(GULL.scale); gull.position.set(0, GULL.y, GULL.z); gull.rotation.set(0.2, GULL.yaw, 0);
  head.add(gull);
  model.traverse(m => { if (m.isMesh) m.castShadow = !m.material.transparent && !m.userData.noShadow; });

  // the design's current form floats just above the gull on the head, always upright and facing the camera; kept
  // small and low so it never covers the station's demo behind the walker
  const top = (HEAD_Y + GULL.y + GULL.tall * GULL.scale) * SCALE - 0.2;   // the small bubbles come down behind the gull's head
  // it is a thought bubble: the cloud and its small bubbles are in the picture, the rest of the picture is clear. The
  // clear part is cut away rather than blended, so the bubble is drawn with the solid things and never sorts against
  // the see-through lanes
  // it is paper with writing on it, not a lit thing: the tone curve would grey it, so it is left out of that
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: thoughtTexture('arch'), transparent: false, alphaTest: 0.5, alphaToCoverage: true, toneMapped: false }));
  sprite.scale.set(BUBBLE.w * BUBBLE.unit, BUBBLE.h * BUBBLE.unit, 1); sprite.center.set(0.5, 0); sprite.position.set(0, top, 0);
  root.add(sprite);
  // nothing is carried yet: no thought, so no bubble is drawn at all
  sprite.visible = false;

  let phase = 0, artifact = null, heading = 0, yaw = null, still = 0, clock = 0, going = 0, lift = 0;
  let kicking = -1, flying = -1, yawn = 0, down = 0;   // seconds into a kick and into the gull's flight (-1: not now); how far into a yawn and into lying down
  const mix = (a, b, k) => a + (b - a) * k;
  const perched = gull.quaternion.clone(), aloft = new THREE.Quaternion(), euler = new THREE.Euler();   // how the gull is turned on the head, and in flight
  // where the gull looks while the sea lion stands: [turn, tilt] of its head, a new one every couple of seconds
  const LOOKS = [[0.9, 0.1], [-0.5, -0.2], [0.3, 0.25], [1.2, -0.1], [-0.2, 0]];
  const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; // the short way round
  return {
    group: root,
    get artifact() { return artifact; },
    get sign() { return sprite; },   // what floats over the head (for the tests)
    setArtifact(stageId) {
      artifact = stageId;
      sprite.material.map = thoughtTexture(stageId);
      sprite.visible = true;
      sprite.material.needsUpdate = true;
    },
    setHeading(h) { heading = h; if (yaw === null) { yaw = h; body.rotation.y = h; } },
    // what it is up to, for the tests
    get play() { return { flying: flying >= 0, kicking: kicking >= 0, yawning: yawn > 0.05, asleep: down > 0.5 }; },
    // a kick: once round on the spot, with a hop
    kick() { if (!calm) { kicking = 0; still = 0; } },
    // the gull is startled off the head for one circle; a sleeping sea lion wakes. False if it is already up.
    startle() { if (calm || flying >= 0) return false; flying = 0; still = Math.min(still, 0.4); return true; },   // awake, and still facing the camera
    // does a click along this ray land on the sea lion?
    hit(ray) {
      const p = root.position, lie = LIE.fwd * SCALE * down * 0.5;
      return rayHitsBall(ray.origin, ray.direction, { x: p.x + Math.sin(yaw ?? 0) * lie, y: mix(1.25, 0.8, down), z: p.z + Math.cos(yaw ?? 0) * lie }, 1.05) !== null;
    },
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
      if (kicking >= 0) {
        body.rotation.y = yaw + spin(kicking); body.position.y += 0.28 * Math.sin(Math.PI * Math.min(1, kicking / SPIN_TIME));
        kicking += dt; if (kicking >= SPIN_TIME) kicking = -1;
      }
      // left standing: a yawn, then down to sleep (it settles as lib/play.js says, and is up again at once)
      const rest = idle(still), up = 1 - Math.exp(-dt * 14);
      yawn = rest.yawn > yawn ? rest.yawn : yawn + (rest.yawn - yawn) * up;
      down = rest.down > down ? rest.down : down + (rest.down - down) * up;
      const tip = LIE.tip * down, cos = Math.cos(tip), sin = Math.sin(tip);
      upper.rotation.x = tip;   // about the hips: the turn is made about the model's origin, then the hips are put back where they were
      upper.position.set(0, LIE.hipY - (LIE.hipY * cos - LIE.hipZ * sin) + LIE.up * down, LIE.hipZ - (LIE.hipY * sin + LIE.hipZ * cos));
      fore.forEach((f, i) => {
        const s = i ? 1 : -1;
        f.position.set(s * mix(FORE.x, FORE_DOWN.x, down), mix(FORE.y, FORE_DOWN.y, down), mix(FORE.z, FORE_DOWN.z, down));
        f.rotation.z = s * mix(FORE.splay, FORE_DOWN.splay, down);
        if (down > 0.001) f.rotation.x = mix(f.rotation.x, FORE_DOWN.reach, down);
      });
      const air = flying >= 0 ? gullFlight(flying) : null;
      // the head: back for a yawn and to watch the gull overhead, level on the ground asleep
      head.rotation.x = -0.2 - 0.45 * yawn - 0.3 * (air?.w ?? 0) + 0.32 * down - tip;
      mouth.visible = yawn > 0.02; mouth.scale.set(0.15, 0.17 * Math.max(0.05, yawn), 0.1);
      sprite.position.set(Math.sin(yaw) * LIE.fwd * SCALE * down, top - LIE.drop * SCALE * down, Math.cos(yaw) * LIE.fwd * SCALE * down);
      upper.scale.y = 1 + (moving ? 0 : Math.sin(clock * (2.2 - 1.1 * down)) * (0.012 + 0.02 * down)) + 0.03 * yawn;       // breathing: slower and deeper asleep
      if (!moving) head.rotation.z = Math.sin(clock * 0.9) * 0.07 * Math.min(1, still) * (1 - down);   // a slow, curious tilt of the head
      const blink = clock % 3.4 < 0.11;
      for (const e of eyes) e.scale.y = blink || down > 0.5 ? 0.1 : 1 - 0.8 * yawn;   // shut asleep, screwed up in a yawn
      // the gull: as the sea lion sets off it throws its wings open to keep its footing, then rides with them half
      // out, looking the way they are going; standing, it folds them and looks about in quick turns, as birds do
      going = moving ? going + dt : 0;
      lift += ((moving ? 1 : 0) - lift) * (1 - Math.exp(-dt * 9));
      const start = Math.exp(-going * 2.2), open = lift * (0.22 + 0.75 * start + Math.sin(clock * 26) * 0.3 * start + Math.sin(phase) * 0.05);
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * open; });
      const [lookY, lookZ] = moving ? [-GULL.yaw, 0] : LOOKS[Math.floor(clock / 1.9) % LOOKS.length];
      const k = 1 - Math.exp(-dt * 14);
      gullHead.rotation.y += (lookY - gullHead.rotation.y) * k; gullHead.rotation.z += (lookZ - gullHead.rotation.z) * k;
      gull.position.set(0, GULL.y + (moving ? Math.abs(Math.cos(phase)) * 0.02 : 0), GULL.z);
      gull.rotation.set(0.2, GULL.yaw, 0);
      if (air) {
        // startled: off the head, once round it and down again, wings beating, leaning into the turn
        gull.position.set(air.x, GULL.y + air.y, GULL.z + air.z);
        // its body levelled out and leaning into the turn, about its own axes whichever way it is heading
        gull.quaternion.slerpQuaternions(perched, aloft.setFromEuler(euler.set(0.5, air.yaw, -0.35, 'YXZ')), air.w);
        // wings spread: swung out sideways from where they lie folded along the body, then beaten up and down
        wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.order = 'ZYX'; w.rotation.y = -s * 1.35 * air.w; w.rotation.z = s * (open * (1 - air.w) + air.flap); });
        flying += dt; if (air.done) flying = -1;
      } else if (wings[0].rotation.order !== 'XYZ') wings.forEach(w => { w.rotation.order = 'XYZ'; w.rotation.y = 0; });
    },
  };
}
