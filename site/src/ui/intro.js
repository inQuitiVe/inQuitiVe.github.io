// The landing card (name, role, three ways in) and the end card shown after tape-out.
// Both are plain HTML in index.html, so they show before the 3D view has loaded.

function card(el, actions) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || !actions[b.dataset.act]) return;
    e.preventDefault(); // the landing card's actions are links, so they work before this script has loaded
    actions[b.dataset.act]();
    // the pressed button just disappeared with this card: a keyboard user carries on in the card that opened
    // (a stage card opens later, when the walk arrives, and takes the focus then: see main.js)
    if (e.detail === 0 && el.hidden) document.querySelector('#card:not([hidden]) h2')?.focus({ preventScroll: true });
  });
  return {
    show() { document.documentElement.classList.remove('deep'); el.hidden = false; },
    hide() { el.hidden = true; },
    get shown() { return !el.hidden; },
  };
}

export const createIntro = (el, { onStart, onBrowse }) => card(el, { start: onStart, browse: onBrowse });

export const createEndCard = (el, { onWalkAgain, onBrowse }) => card(el, { again: onWalkAgain, browse: onBrowse });
