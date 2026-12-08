// The flow stepper along the bottom: seven stages, with FPGA as a small branch hanging under 03.
import { STATIONS, SPUR } from '../../data.js';

const num = s => String(s.n).padStart(2, '0');

export function createStepper(el, { onSelect }) {
  const step = s => `<button type="button" class="step" data-step="${s.id}" style="--a:${s.color}" title="${s.name}">`
    + `<i></i><span class="num">${num(s)}</span><span class="ab">${s.short}</span></button>`;
  el.innerHTML = STATIONS.map((s, i) => {
    const seg = i ? '<span class="seg"></span>' : '';
    if (s.id !== SPUR.from) return seg + step(s);
    const spur = `<button type="button" class="step spur" data-step="${SPUR.id}" style="--a:${SPUR.color}" title="${SPUR.name}"><i></i><span>${SPUR.short}</span></button>`;
    return `${seg}<span class="fork">${step(s)}${spur}</span>`;
  }).join('');
  el.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) onSelect(b.dataset.step); });

  const main = STATIONS.map(s => s.id);
  return {
    setCurrent(id) {
      // stages before the current one read as done; FPGA sits after 03
      const at = id === SPUR.id ? main.indexOf(SPUR.from) + 0.5 : main.indexOf(id);
      el.querySelectorAll('[data-step]').forEach(b => {
        const k = b.dataset.step === SPUR.id ? main.indexOf(SPUR.from) + 0.5 : main.indexOf(b.dataset.step);
        b.classList.toggle('now', b.dataset.step === id);
        b.classList.toggle('done', id != null && k < at);
        if (b.dataset.step === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      el.querySelectorAll('.seg').forEach((s, i) => s.classList.toggle('done', id != null && i + 1 <= Math.floor(at)));
    },
  };
}
