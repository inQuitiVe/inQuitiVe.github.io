// Renderer, scene, camera, lights and the CSS2D label layer.
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { P } from './kit.js';
import { SLIDE, slideAt } from '../lib/slide.js';

export function createViewport(container) {
  const isMobile = innerWidth <= 720;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // the bright gold and white roll off instead of clipping
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'labels';
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(P.bg);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 900);

  // What the metal reflects: a plain lit room, filtered at start-up. The result lives only on the GPU, so a context that
  // is lost and given back has lost it and it is filtered again. three.js added its own restore listener when the
  // renderer was made, so it has rebuilt its state by the time this one runs. The previous target is not disposed: its
  // GPU objects went with the lost context, and deleting them again only draws warnings from the browser.
  const filterEnvironment = () => {
    const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose(); room.dispose();
  };
  performance.mark('chipflow-env-start');
  filterEnvironment();
  scene.environmentIntensity = 0.4;
  performance.mark('chipflow-env-end');
  renderer.domElement.addEventListener('webglcontextrestored', filterEnvironment);

  // low, cool sky fill and a slightly golden sun
  scene.add(new THREE.HemisphereLight(0xe3ecf7, 0x1d2126, 0.45));
  const sun = new THREE.DirectionalLight(0xfff2df, 2.6);   // only a little warm: the whites stay white
  sun.position.set(-40, 70, 30);
  sun.castShadow = true;
  const size = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 48, bottom: -48, near: 1, far: 220 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);

  // the open card covers the right edge on desktop, the bottom (a drawer) on phones; the picture shifts to stay centred in what is left
  let inset = 0, insetBottom = 0;
  // those two are what is applied now: they ease to the inset asked for, so the picture slides aside instead of jumping
  const want = { right: 0, bottom: 0 }, from = { right: 0, bottom: 0 };
  let slide = 1;
  const listeners = [];
  let warm = false;   // the shaders are linked: until then nothing is drawn (the still covers the page), so no draw waits on one
  const applyInset = () => {
    const w = innerWidth, h = innerHeight;
    if (inset > 0 && w > 720) camera.setViewOffset(w, h, inset / 2, 0, w, h);
    else if (insetBottom > 0 && w <= 720) camera.setViewOffset(w, h, 0, insetBottom / 2, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    slide = 1; inset = want.right; insetBottom = want.bottom; // a resize is not eased
    applyInset();
    listeners.forEach(fn => fn(w, h));
  }
  addEventListener('resize', resize);
  resize();

  return {
    renderer, scene, camera, labelRenderer, isMobile,
    // the inset asked for (the camera rig frames for where the picture will settle)
    get inset() { return want.right; },
    get insetBottom() { return want.bottom; },
    setInset(px, bottom = 0, now = false) {
      from.right = inset; from.bottom = insetBottom; want.right = px; want.bottom = bottom; slide = 0;
      if (now) this.update(Infinity);
    },
    update(dt) {
      if (slide >= 1) return;
      slide = Math.min(1, slide + dt / SLIDE);
      const k = slideAt(slide);
      inset = from.right + (want.right - from.right) * k; insetBottom = from.bottom + (want.bottom - from.bottom) * k;
      applyInset();
    },
    onResize(fn) { listeners.push(fn); },
    resize,
    // Hands every material's shaders to the driver at once, to be built side by side while the page goes on starting up.
    // Drawing with a material whose shader is not built yet holds the page until it is, one material after another.
    // If the driver never answers (a lost context does not), drawing starts anyway after the limit, as it used to.
    warmUp(limit = 4000) {
      const built = renderer.compileAsync(scene, camera).catch(() => {});
      return Promise.race([built, new Promise(r => setTimeout(r, limit))]).then(() => { warm = true; });
    },
    render() { if (warm) renderer.render(scene, camera); labelRenderer.render(scene, camera); },
  };
}
