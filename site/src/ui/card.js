// The right-hand card (a bottom drawer on phones): a stage, a project, the project list, or About.
import { PROJECTS, TOOLS, PERSON, START, FEATURED } from '../../data.js';
import { FLOW, stageById, projectsAt, stagesOfProject, spanLabel, noteFor, toolsAt, nextStage, prevStage, stageLabel } from '../lib/content.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// a link with no address is not shown
const links = list => {
  const ok = (list ?? []).filter(l => l.href);
  return ok.length ? `<div class="links">${ok.map(l => `<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>` : '';
};
// a picture: fitted to the card, loaded when it comes into view; pressing it opens the full picture in a new tab.
// A stop can have more than one: a list of them, shown one under the other. In a wide card they stand beside the text,
// and a square or upright one (`up`: a chip layout, a photo) is kept lower than a drawing, whose words need the width
const one = f => `<figure class="fig${f.h > f.w * 0.85 ? ' up' : ''}"><a href="${esc(f.src)}" target="_blank" rel="noopener"><picture>${f.still ? `<source media="(prefers-reduced-motion: reduce)" srcset="${esc(f.still)}">` : ''}<img src="${esc(f.src)}" alt="${esc(f.alt)}" width="${f.w}" height="${f.h}" loading="lazy" decoding="async"></picture></a><figcaption>${esc(f.cap)}</figcaption></figure>`;
// How a wide card sets a text against its pictures, so that neither column runs on beside an empty one. A caption goes to
// the shorter side: beside its picture where the text is the shorter, under it where the text already reaches further down.
// Several pictures have their captions beside them. A text far too long for its picture goes above it, across the card.
// Heights are in px, from the length of the text; `rest` is what else stands in the text's column
const tell = (note, f, rest) => {
  const pics = [f ?? []].flat(), text = rest + (note ?? '').length * 0.65;
  if (!pics.length) return 'tell';
  const [{ w, h, cap }] = pics, tall = Math.min(h > w * 0.85 ? 240 : 300, 362 * h / w);
  if (pics.length === 1) return text < tall ? 'tell beside' : text > tall * 1.7 ? 'tell beside long' : 'tell';
  return text + cap.length * 0.45 > tall + 20 ? 'tell beside long' : 'tell beside';
};
const figures = f => (f ? `<div class="figs">${[f].flat().map(one).join('')}</div>` : '');
// a project's labels; its figures as a strip; and a sentence with the figures to notice set in bold ({4.15 mW} in the text)
const tags = p => `<ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const facts = p => (p.facts?.length ? `<ul class="facts">${p.facts.map(([l, v]) => `<li><span class="mono">${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>` : '');
const marked = t => esc(t).replace(/\{([^{}]+)\}/g, '<b class="n">$1</b>');
const kickNum = st => (st.n == null ? `BRANCH OFF ${stageLabel(st.from).slice(0, 2)}` : `STAGE ${String(st.n).padStart(2, '0')} / 07`);
// the next stop this chip makes after `stageId`, in flow order
const nextFor = (pid, stageId) => { const s = stagesOfProject(pid); const i = s.indexOf(stageId); return i >= 0 ? s[i + 1] ?? null : null; };

function stageHtml(id) {
  const st = stageById(id), chips = projectsAt(id), tools = toolsAt(id), prev = prevStage(id), next = nextStage(id);
  const chipLi = p => {
    const to = nextFor(p.id, id);
    return `<li data-project="${p.id}" style="--c:${p.color}"><span class="bar"></span><div class="${tell(noteFor(p.id, id), p.figs?.[id], [p.figs?.[id] ?? []].flat().length > 1 ? 54 : 114)}"><div>
      <button type="button" class="nm" data-open="${p.id}">${esc(p.name)}</button>
      <div class="sub">${esc(p.where)} · <span class="mono sp">${esc(spanLabel(p.id))}</span></div>
      <p class="note">${esc(noteFor(p.id, id))}</p></div>${figures(p.figs?.[id])}<div class="foot">${links(p.links)}
      ${to ? `<button type="button" class="follow" data-follow="${to}">Follow this ${p.kind === 'tool' ? 'tool' : 'chip'} → ${esc(stageLabel(to))}</button>` : ''}
    </div></div></li>`;
  };
  const toolLi = t => `<li data-tool class="${tell(t.note, t.fig, t.links?.length ? 64 : 40)}"><div><div class="nm">${esc(t.name)}</div><div class="sub">${esc(t.where)}</div><p class="note">${esc(t.note)}</p></div>${figures(t.fig)}<div class="foot">${links(t.links)}</div></li>`;
  return `<div class="kick mono"><span>${kickNum(st)}</span><b>${esc(st.abbr)}</b></div>
    <h2>${esc(st.name)}</h2><p class="q">${esc(st.question)}</p><p class="lay" style="--accent:${st.color}">${esc(st.lay)}</p>
    ${chips.length ? `<div class="sec mono"><span>${chips.some(p => p.kind === 'tool') ? 'PROJECTS' : 'CHIPS'} THROUGH THIS STAGE</span><span>${chips.length}</span></div><ul class="chips">${chips.map(chipLi).join('')}</ul>` : ''}
    ${tools.length ? `<div class="sec mono"><span>${st.n == null ? 'TOOLS BUILT HERE' : 'TOOLS BUILT FOR THIS STAGE'}</span><span>${tools.length}</span></div><ul class="tools">${tools.map(toolLi).join('')}</ul>` : ''}
    <div class="pn">${prev ? `<button type="button" data-go="${prev}">← ${esc(stageLabel(prev))}</button>` : '<span></span>'}${next ? `<button type="button" data-go="${next}">${esc(stageLabel(next))} →</button>` : ''}</div>`;
}

function projectHtml(id) {
  const p = PROJECTS[id];
  // the top of the card is the project's summary: its labels, what it is and what came of it, and its figures in a strip;
  // each stop below shows its own note where it has one
  const stop = s => `<li data-stage-note="${s}" class="${tell(p.notes[s], p.figs?.[s], 24)}" style="--c:${stageById(s).color}"><div><button type="button" data-go="${s}"><i></i>${esc(stageLabel(s))}</button>${p.notes[s] ? `<p class="note">${esc(p.notes[s])}</p>` : ''}</div>${figures(p.figs?.[s])}</li>`;
  return `<div class="kick mono"><span>${p.kind === 'tool' ? 'TOOL' : 'CHIP'} · ${esc(spanLabel(id))}</span><i class="sw" style="--c:${p.color}"></i></div>
    <div class="pj" style="--c:${p.color}"><h2>${esc(p.name)}</h2><p class="q">${esc(p.where)}</p>${tags(p)}
      <div class="body">${p.about.map(t => `<p>${marked(t)}</p>`).join('')}</div>${facts(p)}</div>
    <div class="sec mono"><span>STAGE BY STAGE</span><span>${stagesOfProject(id).length}</span></div>
    <ol class="stops">${stagesOfProject(id).map(stop).join('')}</ol>${links(p.links)}
    <div class="pn"><button type="button" data-nav="projects">← All projects</button></div>`;
}

function projectsHtml() {
  const row = id => { const p = PROJECTS[id]; return `<li data-project="${id}" style="--c:${p.color}"><span class="bar"></span><div>
      <button type="button" class="nm" data-open="${id}">${esc(p.name)}</button>
      <div class="sub">${esc(p.where)} · <span class="mono sp">${esc(spanLabel(id))}</span></div></div></li>`; };
  const tools = FLOW.flatMap(s => (TOOLS[s] ?? []).map(t => ({ ...t, stage: s })));
  const tool = t => `<li data-tool style="--c:${stageById(t.stage).color}"><span class="bar"></span><div>
      <button type="button" class="nm" data-go="${t.stage}">${esc(t.name)}</button>
      <div class="sub">${esc(t.where)} · <span class="mono sp">${esc(stageLabel(t.stage))}</span></div></div></li>`;
  // the list leads with the featured chips: a picture and one line of figures each. The picture is the one its own card
  // shows (and describes) at that stop, so here it is decoration: it opens the card, as the name does, and the keyboard
  // meets the project once
  const lead = f => { const p = PROJECTS[f.id], g = p.figs[f.fig]; return `<li data-project="${f.id}" style="--c:${p.color}">
      <button type="button" class="pic" data-open="${f.id}" tabindex="-1" aria-hidden="true"><img src="${esc(g.src)}" alt="" width="${g.w}" height="${g.h}" decoding="async"></button><div>
      <button type="button" class="nm" data-open="${f.id}">${esc(p.name)}</button>
      <div class="sub">${esc(p.where)} · <span class="mono sp">${esc(spanLabel(f.id))}</span></div>
      <p class="note">${esc(f.fact)}</p></div></li>`; };
  const rest = Object.keys(PROJECTS).filter(id => !FEATURED.some(f => f.id === id));
  return `<div class="kick mono"><span>INDEX</span></div><h2>Projects</h2>
    <p class="q">Chips I designed, and tools I built for the people who design them.</p>
    <div class="sec mono"><span>FEATURED</span><span>${FEATURED.length}</span></div>
    <ul class="feat">${FEATURED.map(lead).join('')}</ul>
    <div class="sec mono"><span>MORE CHIPS &amp; DESIGNS</span><span>${rest.length}</span></div>
    <ul class="chips">${rest.map(row).join('')}</ul>
    <div class="sec mono"><span>TOOLS</span><span>${tools.length}</span></div>
    <ul class="chips">${tools.map(tool).join('')}</ul>
    <a class="textonly" href="portfolio.html">Text-only version →</a>`;
}

// kick: the card's small heading. At the start station it says so, and the card ends with the way into the flow.
function aboutHtml(kick = 'ABOUT', foot = '') {
  const P = PERSON;
  const role = e => `<li><div class="nm">${esc(e.org)}</div><div class="sub">${esc(e.role)} · ${esc(e.years)}</div>${links(e.links)}</li>`;
  return `<div class="kick mono"><span>${kick}</span></div><img class="me" src="${esc(P.photo.src)}" alt="${esc(P.photo.alt)}" width="${P.photo.w}" height="${P.photo.h}" decoding="async"><h2>${esc(P.name)}</h2><p class="q">${P.role.split(' · ').map(t => `<span class="nw">${esc(t)}</span>`).join(' · ')}</p>
    <p class="lay">${esc(P.summary)}</p>
    <div class="sec mono"><span>NOW</span></div><p class="plain">${esc(P.now)}</p>
    <div class="sec mono"><span>CONTACT</span></div>
    <ul class="contact">
      <li><span class="mono">Email</span><a href="mailto:${esc(P.email)}">${esc(P.email)}</a></li>
      <li><span class="mono">LinkedIn</span><a href="${esc(P.linkedin)}" target="_blank" rel="noopener">${esc(P.linkedin.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))} ↗</a></li>
      <li><span class="mono">GitHub</span><a href="${esc(P.github)}" target="_blank" rel="noopener">${esc(P.github.replace(/^https:\/\//, ''))} ↗</a></li>
      <li><span class="mono">Scholar</span><a href="${esc(P.scholar)}" target="_blank" rel="noopener">Google Scholar ↗</a></li>
      <li><span class="mono">LeetCode</span><a href="${esc(P.leetcode)}" target="_blank" rel="noopener">${esc(P.leetcode.replace(/^https:\/\//, '').replace(/\/$/, ''))} ↗</a></li>
    </ul>
    <div class="sec mono"><span>EDUCATION</span></div>
    <ul class="edu">${P.education.map(e => `<li><div class="nm">${esc(e.school)}</div><div class="sub">${esc(e.degree)} · ${esc(e.years)}</div><div class="sub">${esc(e.detail)}</div></li>`).join('')}</ul>
    <div class="sec mono"><span>EXPERIENCE</span><span>${P.experience.length}</span></div><ul class="edu" data-list="experience">${P.experience.map(role).join('')}</ul>
    <div class="sec mono"><span>RESEARCH</span><span>${P.research.length}</span></div><ul class="edu" data-list="research">${P.research.map(role).join('')}</ul>
    <div class="sec mono"><span>PUBLICATIONS</span><span>${P.publications.length}</span></div>
    <ol class="edu pubs" data-list="publications">${P.publications.map(p => `<li><div class="nm">${esc(p.title)}</div><div class="sub">${esc(p.venue)}</div><div class="sub">${esc(p.authors)}</div>${links(p.links)}</li>`).join('')}</ol>${foot}`;
}

const startHtml = () => { const next = nextStage(START.id); return aboutHtml(`${START.short} · ABOUT`, `<div class="pn"><span></span><button type="button" data-go="${next}">${esc(stageLabel(next))} →</button></div>`); };

const RENDER = { stage: r => (r.id === START.id ? startHtml() : stageHtml(r.id)), project: r => projectHtml(r.id), projects: projectsHtml, about: () => aboutHtml() };
// every card starts with the close button; its zero-height holder sticks to the top while the card scrolls
const CLOSE = '<div class="x"><button type="button" data-close aria-label="Close">×</button></div>';

export function createCard(el, { go, openProject, follow, nav, close }) {
  let shown = null;
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    if ('close' in b.dataset) close?.();
    else if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.open) openProject(b.dataset.open);
    else if (b.dataset.follow) follow(b.closest('[data-project]').dataset.project, b.dataset.follow);
    else if (b.dataset.nav) nav?.(b.dataset.nav);
    // the pressed button was replaced by the new card: a keyboard user continues from its heading
    if (e.detail === 0 && !el.contains(document.activeElement)) el.querySelector('h2')?.focus({ preventScroll: true });
  });
  return {
    show(route) {
      const render = RENDER[route.view];
      if (!render) return this.hide();
      const key = `${route.view}:${route.id ?? ''}`;
      // shown before it is scrolled to the top: a hidden card ignores scrollTop, and the next station's card opened
      // as far down as the last one had been read (Eric, 2026-12-15)
      el.hidden = false;
      if (key !== shown) { el.innerHTML = CLOSE + render(route); el.scrollTop = 0; el.querySelector('h2')?.setAttribute('tabindex', '-1'); shown = key; }
      el.dataset.view = route.view;
    },
    hide() { el.hidden = true; shown = null; },
    // the stop of a project's list where its train stands now (null: between stops)
    mark(stageId) { for (const li of el.querySelectorAll('ol.stops li')) li.classList.toggle('here', li.dataset.stageNote === stageId); },
    get open() { return !el.hidden; },
  };
}
