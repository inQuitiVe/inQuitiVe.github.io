// A short note at the top of the screen ("Passing 03 Verification"), shown for 1.8 s.
const SHOW_MS = 1800;
let timer = 0;

export function toast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('on'), SHOW_MS);
}
