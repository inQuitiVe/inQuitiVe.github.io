// HTML station labels with a thin leader line down to the plot, like callouts on an architectural model.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { stageById } from '../lib/content.js';
import { P } from './kit.js';

const STEM = 1.3;   // the leader is a short stem under the sign: it stops above the roof rather than running down through the building

export function createStationLabel(stageId, anchor, height = 6) {
  const st = stageById(stageId);
  const el = document.createElement('div');
  el.className = 'lbl';
  el.dataset.stage = stageId;
  el.toggleAttribute('data-branch', st.n == null);
  el.style.setProperty('--a', st.color);
  const kicker = st.n == null ? st.short : `${String(st.n).padStart(2, '0')}<span class="of"> / 07</span>`;
  el.innerHTML = `<div class="k"><i></i>${kicker}</div><div class="n">${st.name}</div><div class="s">${st.question}</div>`;

  const group = new THREE.Group();
  // centred above the plot (branches too: the walker stands in the middle of a branch's bench)
  const align = 'center';
  const obj = new CSS2DObject(el);
  obj.center.set(align === 'left' ? 0 : 0.5, 1);
  obj.position.set(anchor.x, height, anchor.z);
  group.add(obj);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(anchor.x, Math.max(0.1, height - STEM), anchor.z), new THREE.Vector3(anchor.x, height, anchor.z)]),
    new THREE.LineBasicMaterial({ color: P.metal, transparent: true, opacity: 0.55 }));
  group.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: P.metal }));
  dot.position.set(anchor.x, height, anchor.z);
  group.add(dot);

  return {
    group, element: el, object: obj, align,
    // where the overview framing keeps room for the sign: over the building
    anchor: new THREE.Vector3(anchor.x, height, anchor.z),
    setHeight(hgt) {
      height = hgt; dot.position.y = hgt; this.anchor.y = hgt;
      line.geometry.setFromPoints([new THREE.Vector3(anchor.x, Math.max(0.1, hgt - STEM), anchor.z), new THREE.Vector3(anchor.x, hgt, anchor.z)]);
      obj.position.y = hgt;
    },
  };
}
