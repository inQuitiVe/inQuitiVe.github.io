# Redesign pass after the first walkthrough

**Source:** Eric's feedback on the running site (2026-12-07), in his words: the walker is ugly and should be
something like a cartoon person with black-framed glasses; mouse zoom is needed; the panel on the right must not
stay open, it opens when the walker reaches the circle; the overall look is too dull. Direction chosen for the
look: **colourful miniature town**.

**Supersedes** the "exhibition model" palette of the design doc (`docs/2026-12-07-chip-flow-portfolio-design.md`)
and its rule that the stage card opens as soon as a stage is selected. Everything else in the design doc stands.

## 1. Stage card opens on arrival

- Selecting a stage (stepper, label, building, card buttons, landing card) sets the address and the stepper at once
  and starts the walk. The stage card stays closed until the walker stands in that station's ring.
- Walking into a ring with WASD or click-to-walk arrives there too: the card opens, the demo plays, the address
  becomes that stage (`replaceState`, so walking does not fill the history).
- Leaving the ring closes the card; the address goes back to the plain one and the camera stays with the walker.
- The card has a close button, and Escape closes it. Closing keeps the camera where it is.
- Projects, About and a project's page still open on demand and stay open.
- A deep link to a stage on first load puts the walker at that station at once, so the card is there immediately.
- The picture slides aside as the card opens instead of jumping; the card slides in.
- Keyboard: when a keyboard action started the trip, focus moves to the card's heading when it opens.

## 2. Zoom

- Wheel and trackpad pinch on desktop, two-finger pinch on phones, over the 3D view only (the card still scrolls).
- Follow view: zoom about the walker, 0.6× to 2.6×; the level is kept from station to station.
- Overview: 1× (everything fits) to 3.5×, towards the pointer; going back to the overview resets it.
- No zoom during the tape-out finale.

## 3. The walker

- A small cartoon person: big head, black hair, black-framed glasses, hoodie, a laptop held in both arms.
- Walk cycle, a light idle (breathing, blinking), and a turn towards the camera when standing still.
- `createPerson()` keeps its interface; the projected artifact above the head stays.

## 4. Colourful miniature town

- The die becomes a soft green board with gold pads and traces, sitting on a warm table.
- Every station takes its own colour from its stage colour: pastel walls, a stronger roof and trim.
- Props: trees, lamp posts, small wafer carts running along the road (still under reduced motion).
- Warmer light. UI chrome gets rounder and friendlier; text contrast stays WCAG AA.

## Order and checks

1. Card on arrival, then zoom: tests first (`tests/e2e/arrival.spec.js`, `tests/e2e/zoom.spec.js`), existing
   specs updated where the old behaviour was asserted.
2. Walker, then the town look: checked by screenshots at 1440×860 and 375×812, shown to Eric.
3. Full suite (`npm run test:unit && npx playwright test`), which is also Task 11's completion gate.
4. Task 13 (stills, head tags, deploy files) follows, with the stills rendered from the new look.
