// The flow stepper along the bottom: the start, then seven stages, each branch hanging small under the stage it leaves.
import { START, STATIONS, SPURS } from '../../data.js';

const num = s => String(s.n).padStart(2, '0');

export function createStepper(el, { onSelect }) {
  const step = s => `<button type="button" class="step" data-step="${s.id}" style="--a:${s.color}" title="${s.name}">`
    + `<i></i><span class="num">${num(s)}</span><span class="ab">${s.short}</span></button>`;
  const start = `<button type="button" class="step start" data-step="${START.id}" style="--a:${START.color}" title="${START.name}"><i></i><span class="ab">${START.short}</span></button>`;
  el.innerHTML = start + STATIONS.map(s => {
    const seg = '<span class="seg"></span>';
    const b = SPURS.find(x => x.from === s.id);
    if (!b) return seg + step(s);
    const spur = `<button type="button" class="step spur" data-step="${b.id}" style="--a:${b.color}" title="${b.name}"><i></i><span>${b.short}</span></button>`;
    return `${seg}<span class="fork">${step(s)}${spur}</span>`;
  }).join('');
  el.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) onSelect(b.dataset.step); });

  const main = STATIONS.map(s => s.id);
  return {
    setCurrent(id) {
      // stages before the current one read as done; a branch sits just after its stage
      const order = k => { const b = SPURS.find(x => x.id === k); return b ? main.indexOf(b.from) + 0.5 : main.indexOf(k); };
      const at = order(id);
      el.querySelectorAll('[data-step]').forEach(b => {
        const k = order(b.dataset.step);
        b.classList.toggle('now', b.dataset.step === id);
        b.classList.toggle('done', id != null && k < at);
        if (b.dataset.step === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      // segment i runs into stage i (the first one from the start station)
      el.querySelectorAll('.seg').forEach((s, i) => s.classList.toggle('done', id != null && i <= Math.floor(at)));
    },
  };
}
