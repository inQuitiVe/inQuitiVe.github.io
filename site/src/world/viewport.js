// Renderer, scene, camera, lights and the CSS2D label layer.
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { P } from './kit.js';

export function createViewport(container) {
  const isMobile = innerWidth <= 720;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'labels';
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(P.bg);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 900);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc8bb, 1.35));
  const sun = new THREE.DirectionalLight(0xfffaf0, 2.1);
  sun.position.set(-40, 70, 30);
  sun.castShadow = true;
  const size = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 48, bottom: -48, near: 1, far: 220 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);

  let inset = 0;
  const listeners = [];
  const applyInset = () => {
    const w = innerWidth, h = innerHeight;
    if (inset > 0 && w > 720) camera.setViewOffset(w, h, inset / 2, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    applyInset();
    listeners.forEach(fn => fn(w, h));
  }
  addEventListener('resize', resize);
  resize();

  return {
    renderer, scene, camera, labelRenderer, isMobile,
    get inset() { return inset; },
    setInset(px) { inset = px; applyInset(); },
    onResize(fn) { listeners.push(fn); },
    resize,
    render() { renderer.render(scene, camera); labelRenderer.render(scene, camera); },
  };
}
