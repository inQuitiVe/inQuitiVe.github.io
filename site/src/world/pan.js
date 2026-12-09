// Drag input over the 3D view: one finger, or the mouse with its button held, slides the picture. A press that barely
// moves stays a tap (a click-to-walk); two fingers are a pinch and belong to the zoom.
import { createDrag } from '../lib/drag.js';

const SLOP = { touch: 10, mouse: 4, pen: 6 }; // px a press may wander and still be a tap

// panBy(x0, y0, x1, y1): slide the view so that what was under (x0, y0) on screen is under (x1, y1)
export function createPan(el, panBy) {
  const drag = createDrag();
  let draggedAt = -Infinity;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.down(e.pointerId, e.clientX, e.clientY, SLOP[e.pointerType] ?? SLOP.touch);
  });
  // on the window: a drag may run on over the card or the header before it is let go
  addEventListener('pointermove', e => {
    const step = drag.move(e.pointerId, e.clientX, e.clientY);
    el.classList.toggle('dragging', drag.active);
    if (step) panBy(step.x0, step.y0, step.x1, step.y1);
  });
  const lift = e => {
    if (drag.up(e.pointerId)) draggedAt = e.timeStamp;
    el.classList.toggle('dragging', drag.active);
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  // the click a browser reports as the drag is let go is not a click-to-walk, nor a click on a sign
  el.addEventListener('click', e => { if (drag.active || e.timeStamp - draggedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
}
