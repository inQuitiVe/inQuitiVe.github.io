// HTML station labels with a thin leader line down to the plot, like callouts on an architectural model.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { stageById } from '../lib/content.js';
import { P } from './kit.js';

export function createStationLabel(stageId, anchor, height = 6) {
  const st = stageById(stageId);
  const el = document.createElement('div');
  el.className = 'lbl';
  el.dataset.stage = stageId;
  el.style.setProperty('--a', st.color);
  const kicker = st.n == null ? 'FPGA' : `${String(st.n).padStart(2, '0')}<span class="of"> / 07</span>`;
  el.innerHTML = `<div class="k"><i></i>${kicker}</div><div class="n">${st.name}</div><div class="s">${st.question}</div>`;

  const group = new THREE.Group();
  // centred above the plot; the FPGA label opens to the right, away from Verification's
  const align = stageId === 'fpga' ? 'left' : 'center';
  const obj = new CSS2DObject(el);
  obj.center.set(align === 'left' ? 0 : 0.5, 1);
  obj.position.set(anchor.x, height, anchor.z);
  group.add(obj);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(anchor.x, 0.1, anchor.z), new THREE.Vector3(anchor.x, height, anchor.z)]),
    new THREE.LineBasicMaterial({ color: P.dark, transparent: true, opacity: 0.55 }));
  group.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: P.dark }));
  dot.position.set(anchor.x, height, anchor.z);
  group.add(dot);

  return {
    group, element: el, object: obj, align,
    anchor: new THREE.Vector3(anchor.x, height, anchor.z),
    setHeight(hgt) {
      obj.position.y = hgt; dot.position.y = hgt; this.anchor.y = hgt;
      line.geometry.setFromPoints([new THREE.Vector3(anchor.x, 0.1, anchor.z), new THREE.Vector3(anchor.x, hgt, anchor.z)]);
    },
  };
}
