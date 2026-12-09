// Tells a drag from a tap. One pointer that moves further than its slop is dragging; a second pointer (a pinch) calls
// the drag off, and nothing drags again until every pointer is lifted.
export function createDrag() {
  const down = new Map(); // pointer id -> where it was pressed
  let lead = null;        // the one pointer that may drag: { id, x, y, slop }, x and y being its last reported place
  let active = false, dragged = false;

  return {
    get active() { return active; },
    down(id, x, y, slop = 8) {
      down.set(id, { x, y });
      if (down.size === 1) { lead = { id, x, y, slop }; dragged = false; } else { lead = null; active = false; }
    },
    // the step the view should slide by, from (x0, y0) to (x1, y1) on screen, or null when this move is not a drag
    move(id, x, y) {
      if (!lead || lead.id !== id) return null;
      if (!active) {
        const d = Math.hypot(x - lead.x, y - lead.y);
        if (d <= lead.slop) return null;
        // the drag starts at the edge of the slop, on the way to here: the picture does not jump by the slop, and a
        // browser that reports only a few moves does not lose the first stretch
        active = dragged = true;
        lead.x += (x - lead.x) * lead.slop / d; lead.y += (y - lead.y) * lead.slop / d;
      }
      const step = { x0: lead.x, y0: lead.y, x1: x, y1: y };
      lead.x = x; lead.y = y;
      return step;
    },
    // true when the gesture that ends with this lift was a drag: the click that follows it is not a tap
    up(id) {
      if (!down.delete(id)) return false;
      if (lead?.id === id) { lead = null; active = false; }
      return down.size === 0 && dragged;
    },
  };
}
