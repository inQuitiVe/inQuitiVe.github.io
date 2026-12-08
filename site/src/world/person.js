// The protagonist: an abstract figure (no face) carrying a laptop that projects the design's current form.
import { THREE, P, mat } from './kit.js';
import { artifactTexture } from './textures.js';

export function createPerson() {
  const root = new THREE.Group();
  const body = new THREE.Group();          // rotated to face the walking direction
  const model = new THREE.Group();         // built facing +x, turned so its front is +z
  model.rotation.y = -Math.PI / 2;
  body.add(model);
  root.add(body);

  const skin = mat(P.person, { roughness: 0.9 }), cloth = mat(P.personDark, { roughness: 0.8 });
  const legGeo = new THREE.CapsuleGeometry(0.15, 0.78, 4, 12);
  const legs = [[0.14, 0.15], [-0.12, -0.15]].map(([x, z]) => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.98, z);
    const leg = new THREE.Mesh(legGeo, cloth); leg.position.y = -0.42; pivot.add(leg);
    model.add(pivot); return pivot;
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.68, 4, 16), skin);
  torso.position.y = 1.55; torso.scale.z = 0.8; model.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), skin);
  head.position.y = 2.36; model.add(head);
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.46, 4, 8);
  for (const z of [-0.31, 0.31]) { const a = new THREE.Mesh(armGeo, skin); a.position.set(0.3, 1.63, z); a.rotation.z = 0.88; model.add(a); }
  const lap = new THREE.Group(); lap.position.set(0.62, 1.4, 0);
  const shell = mat(0xb9b4aa);
  lap.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.8), shell));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.8), shell); lid.position.set(0.27, 0.26, 0); lid.rotation.z = 0.18; lap.add(lid);
  model.add(lap);
  model.traverse(m => { if (m.isMesh) m.castShadow = true; });
  body.scale.setScalar(1.3);

  // the projected artifact floats just above the head, always upright and facing the camera; kept small and low
  // so it never covers the station's demo behind the walker
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: artifactTexture('arch'), transparent: true, opacity: 0 }));
  sprite.scale.set(2.4, 1.56, 1); sprite.center.set(0.5, 0); sprite.position.set(0, 3.65, 0);
  root.add(sprite);
  const tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 3.4, 0), new THREE.Vector3(0, 3.65, 0)]),
    new THREE.LineDashedMaterial({ color: P.dark, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0 }));
  tether.computeLineDistances();
  root.add(tether);

  let phase = 0, artifact = null;
  return {
    group: root,
    get artifact() { return artifact; },
    setArtifact(stageId) {
      artifact = stageId;
      sprite.material.map = artifactTexture(stageId);
      sprite.material.opacity = 1; tether.material.opacity = 0.7;
      sprite.material.needsUpdate = true;
    },
    setHeading(h) { body.rotation.y = h; },
    update(dt, moving) {
      phase = moving ? phase + dt * 9 : phase * Math.max(0, 1 - dt * 8);
      const swing = Math.sin(phase) * (moving ? 0.5 : 0);
      legs[0].rotation.z = swing; legs[1].rotation.z = -swing;
      body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.06 : 0;
    },
  };
}
