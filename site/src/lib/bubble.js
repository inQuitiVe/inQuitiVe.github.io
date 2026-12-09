// The thought bubble over the walker's head: the shape of it, in the pixels of the picture it is drawn into. Pure.
// A cloud of overlapping circles round the stage's picture, and three small bubbles leading from the cloud down to
// the head, which is under the middle of the bottom edge.
const PIC = { w: 420, h: 270 };   // the stage's picture, drawn whole inside the cloud
const EDGE = 10;                  // the outline round every circle: two pixels or so at the size it is seen at
// the circles of the cloud, [x, y, r] from the picture's top left corner: four along the top, four along the bottom,
// one at each side. Their sizes and heights differ a little, so it reads as drawn by hand
const CLOUD = [
  [50, 50, 78], [157, 44, 84], [263, 46, 80], [370, 50, 78],
  [382, 135, 78],
  [370, 220, 78], [265, 228, 86], [150, 224, 82], [50, 220, 78],
  [40, 135, 76],
];
const DOTS = [[230, 338, 19], [217, 372, 13], [212, 396, 8.5]];

const X = EDGE + 1 - Math.min(...CLOUD.map(([x, , r]) => x - r)), Y = EDGE + 1 - Math.min(...CLOUD.map(([, y, r]) => y - r));
const place = ([x, y, r]) => [x + X, y + Y, r];
export const LOBES = CLOUD.map(place), TRAIL = DOTS.map(place);
export const BUBBLE = {
  w: Math.ceil(Math.max(...LOBES.map(([x, , r]) => x + r)) + EDGE + 1),
  h: Math.ceil(TRAIL[2][1] + TRAIL[2][2] + EDGE + 1),
  pic: { x: X, y: Y, ...PIC },
  edge: EDGE,
  unit: 0.006,   // world units to a pixel: the bubble is about 3.1 wide and 2.8 tall, the picture in it 2.5 wide
};
// is this point of the picture inside the cloud (the small bubbles apart)?
export const inCloud = (x, y) => (x >= X && x <= X + PIC.w && y >= Y && y <= Y + PIC.h) || LOBES.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r);

// The picture is seen at about a fifth of the size it is drawn at, so inside the bubble it is drawn bolder: every
// line BOLD times as thick, and the lettering in bold.
export const BOLD = 1.7;
export const boldFont = font => font.replace(/^\s*(?:\d{3}\s+)?/, '700 ');

// On the screen the bubble has to be read without zooming in. Its size in the world is small (it is a thought over a
// small head), so it is grown by what it lacks: to `share` of the height the picture has to itself, `max` pixels at
// most, and never by more than `most` (from over the whole die it would otherwise be the size of a building).
export const SIGN = { share: 0.45, max: 260, most: 2.6 };
// px: how wide the bubble would be drawn as it is; room: the height of the picture, clear of the drawer
export const signGrow = (px, room) => (px > 0 ? Math.min(SIGN.most, Math.max(1, Math.min(SIGN.max, SIGN.share * room) / px)) : 1);
