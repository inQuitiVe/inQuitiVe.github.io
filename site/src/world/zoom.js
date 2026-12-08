// Zoom input over the 3D view: the wheel and two-finger scroll, a trackpad pinch (Chrome and Firefox send it as a wheel
// with ctrlKey, Safari as gesture events) and a two-finger pinch on touch screens. The camera rig does the zooming.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// zoomBy(factor, x, y): factor > 1 zooms in, (x, y) is where on screen the gesture is
export function createZoom(el, zoomBy) {
  el.addEventListener('wheel', e => {
    e.preventDefault(); // or a pinch would zoom the whole page
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1); // lines and pages, in px
    // one event changes the zoom by at most ~40%, however far a free-spinning wheel says it turned
    zoomBy(Math.exp(clamp(-dy * (e.ctrlKey ? 0.012 : 0.0016), -0.35, 0.35)), e.clientX, e.clientY);
  }, { passive: false });

  // touch screens: two fingers, zooming by how far apart they move, about the point between them
  const fingers = new Map();
  let spread = 0, pinching = false, pinchedAt = -Infinity;
  const pair = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    spread = fingers.size === 2 ? pair().d : 0;
    if (fingers.size === 2) pinching = true;
  });
  el.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    f.x = e.clientX; f.y = e.clientY;
    if (fingers.size !== 2) return;
    const p = pair();
    if (spread > 0 && p.d > 0) zoomBy(p.d / spread, p.x, p.y);
    spread = p.d;
  });
  const lift = e => {
    if (!fingers.delete(e.pointerId)) return;
    spread = fingers.size === 2 ? pair().d : 0;
    if (pinching && !fingers.size) { pinching = false; pinchedAt = e.timeStamp; }
  };
  el.addEventListener('pointerup', lift);
  el.addEventListener('pointercancel', lift);
  // the tap a browser may report as the fingers lift is not a click-to-walk
  el.addEventListener('click', e => { if (pinching || e.timeStamp - pinchedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);

  // Safari reports a trackpad pinch as gesture events carrying the scale since the gesture began
  let scale = 1;
  el.addEventListener('gesturestart', e => { e.preventDefault(); scale = e.scale; });
  el.addEventListener('gesturechange', e => {
    e.preventDefault();
    if (!fingers.size && scale > 0 && e.scale > 0) zoomBy(e.scale / scale, e.clientX, e.clientY); // on iOS the fingers above have it
    scale = e.scale;
  });
}
