// The landing card (name, role, three ways in) and the end card shown after tape-out.
// Both are plain HTML in index.html, so they show before the 3D view has loaded.

function card(el, actions) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && actions[b.dataset.act]) actions[b.dataset.act]();
  });
  return {
    show() { document.documentElement.classList.remove('deep'); el.hidden = false; },
    hide() { el.hidden = true; },
    get shown() { return !el.hidden; },
  };
}

export const createIntro = (el, { onStart, onBrowse }) => card(el, { start: onStart, browse: onBrowse });

export const createEndCard = (el, { onWalkAgain, onBrowse }) => card(el, { again: onWalkAgain, browse: onBrowse });
