// Text version: the same content as the 3D site as an academic home page (photo and bio, news, education,
// publications, projects), for skimmers, search engines and browsers without WebGL. Reads data.js through
// content.js; no three.js.
import { PERSON, PROJECTS, TOOLS, FEATURED, BEYOND } from '../data.js';
import { FLOW, stageById, stagesOfProject, spanLabel, stageLabel } from './lib/content.js';

// Element builder: props become attributes (style takes custom properties), children become text or nodes.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
    else el.setAttribute(k, v);
  }
  el.append(...children.flat(Infinity).filter(c => c != null && c !== false && c !== ''));
  return el;
}

const external = href => /^https?:\/\//.test(href);
const a = (href, text, props = {}) =>
  h('a', { href, ...(external(href) ? { target: '_blank', rel: 'noopener' } : {}), ...props }, text);

// Bracketed link buttons under an entry; links with no URL are not shown, an empty list renders nothing.
function buttons(links = []) {
  const shown = links.filter(l => l && l.href);
  return shown.length ? h('ul', { class: 'buttons' }, shown.map(l => h('li', {}, a(l.href, l.label)))) : null;
}

// a picture that moves has a still for visitors who ask for less motion
const img = (f, props = {}) => {
  const el = h('img', { src: f.src, width: f.w, height: f.h, alt: f.alt, loading: 'lazy', decoding: 'async', ...props });
  return f.still ? h('picture', {}, h('source', { media: '(prefers-reduced-motion: reduce)', srcset: f.still }), el) : el;
};

const section = (id, title, ...body) =>
  h('section', { id, class: 'block', 'aria-labelledby': `h-${id}` }, h('h2', { id: `h-${id}` }, title), body);

function topbar() {
  const p = PERSON;
  return h('nav', { class: 'topbar', 'aria-label': 'Site' },
    h('div', { class: 'bar' },
      h('a', { href: '#about', class: 'brand' }, p.name),
      h('ul', {},
        [['#about', 'About'], ['#news', 'News'], ['#publications', 'Publications'], ['#projects', 'Projects']]
          .map(([href, t]) => h('li', {}, h('a', { href }, t))),
        p.resume ? h('li', {}, h('a', { href: p.resume }, 'Résumé ↗')) : null,
        h('li', {}, h('a', { href: 'index.html', class: 'to3d' }, '3D version ↗')))));
}

function hero() {
  const p = PERSON;
  const contacts = [
    p.resume && h('a', { href: p.resume, class: 'resume' }, 'Résumé ↗'),
    p.email && a(`mailto:${p.email}`, p.email),
    p.linkedin && a(p.linkedin, 'LinkedIn ↗'),
    p.github && a(p.github, 'GitHub ↗'),
    p.scholar && a(p.scholar, 'Google Scholar ↗'),
    p.leetcode && a(p.leetcode, 'LeetCode ↗'),
  ].filter(Boolean);
  return h('header', { id: 'about', class: 'hero' },
    h('div', { class: 'intro' },
      h('h1', {}, p.name),
      // each phrase of the role stays whole, so "architecture → tape-out" never breaks at its hyphen
      h('p', { class: 'role' }, p.role.split(' · ').flatMap((t, i) => [i ? ' · ' : null, h('span', { class: 'nw' }, t)])),
      p.now ? h('p', { class: 'now' }, p.now) : null,
      h('p', { class: 'summary' }, p.summary),
      p.keywords?.length ? h('ul', { class: 'keywords', 'aria-label': 'Areas' }, p.keywords.map(k => h('li', {}, k))) : null,
      h('ul', { class: 'contact', 'aria-label': 'Résumé and contact' }, contacts.map(c => h('li', {}, c)))),
    p.photo ? h('figure', { class: 'photo' }, img(p.photo, { loading: 'eager' })) : null);
}

function news() {
  const list = PERSON.news ?? [];
  return list.length ? section('news', 'News', h('ul', { class: 'news', 'data-list': 'news' }, list.map(n => h('li', {},
    h('span', { class: 'date' }, n.date),
    h('span', {}, n.text, n.link ? [' ', a(n.link.href, `${n.link.label} ↗`)] : null))))) : null;
}

// a dated row: heading and dates on one line, then the lines under it
const entry = (head, years, ...lines) => h('li', { class: 'entry' },
  h('p', { class: 'entry-head' }, h('span', { class: 'what' }, head), h('span', { class: 'years' }, years)), lines);

function education() {
  const list = PERSON.education ?? [];
  return list.length ? section('education', 'Education', h('ul', { class: 'entries', 'data-list': 'education' },
    list.map(e => entry(e.school, e.years, h('p', {}, e.degree), e.detail ? h('p', { class: 'muted' }, e.detail) : null)))) : null;
}

function experience() {
  const group = (title, key, list) => (list?.length ? h('div', { class: 'group' }, h('h3', {}, title),
    h('ul', { class: 'entries', 'data-list': key }, list.map(e => entry(e.org, e.years, h('p', {}, e.role), buttons(e.links)))) ) : null);
  return section('experience', 'Experience',
    group('Industry', 'experience', PERSON.experience), group('Research', 'research', PERSON.research));
}

// the author list with Eric's own name set in bold
function authors(list) {
  const me = 'Chi-Han Chiu';
  return list.split(me).flatMap((part, i) => (i ? [h('strong', {}, me), part] : [part]));
}

function publications() {
  const list = PERSON.publications ?? [];
  const preview = x => {
    const f = x.fig ?? (x.project && featuredFig(x.project));
    return h('div', {}, h('div', { class: f ? 'preview' : 'preview badge' }, f ? img(f) : null, x.abbr ? h('span', { class: 'abbr' }, x.abbr) : null),
      f?.credit ? h('p', { class: 'credit' }, f.credit) : null);
  };
  return list.length ? section('publications', 'Publications', h('ol', { class: 'pubs', 'data-list': 'publications' }, list.map(x =>
    h('li', {}, preview(x), h('div', {},
      h('p', { class: 'title' }, x.title),
      h('p', { class: 'authors' }, authors(x.authors)),
      h('p', { class: 'venue' }, x.venue),
      buttons(x.links)))))) : null;
}

// the picture a project is shown by: the one FEATURED names, then the one its entry names, otherwise the one at the last stage that has one
function featuredFig(id) {
  const p = PROJECTS[id];
  const named = FEATURED.find(f => f.id === id)?.fig;
  if (named && p.figs?.[named]) return [p.figs[named]].flat()[0];
  if (p.cover) return [p.figs[p.cover[0]]].flat()[p.cover[1]];
  const at = stagesOfProject(id).filter(s => p.figs?.[s]).pop() ?? Object.keys(p.figs ?? {})[0];
  return at ? [p.figs[at]].flat()[0] : null;
}

const dot = color => h('i', { class: 'dot', 'aria-hidden': 'true', style: { '--c': color } });

function projectCard(id) {
  const p = PROJECTS[id];
  const f = featuredFig(id);
  const stops = stagesOfProject(id);
  const notes = stops.filter(s => p.notes?.[s]);
  return h('article', { class: 'proj', id: `p=${id}`, 'data-project': id, 'aria-labelledby': `h-p-${id}`, style: { '--c': p.color } },
    f ? h('figure', { class: 'thumb' }, img(f)) : null,
    h('div', { class: 'body' },
      h('p', { class: 'span' }, spanLabel(id)),
      h('h3', { id: `h-p-${id}` }, p.name),
      h('p', { class: 'where' }, p.where),
      h('p', { class: 'summary' }, p.summary),
      h('ul', { class: 'stops', 'aria-label': 'Stages of the design flow' },
        stops.map(s => h('li', {}, dot(stageById(s).color), stageById(s).name))),
      notes.length ? h('details', {}, h('summary', {}, 'Stage by stage'),
        h('ol', { class: 'notes' }, notes.map(s => h('li', {},
          h('p', { class: 'st' }, dot(stageById(s).color), stageLabel(s)), h('p', {}, p.notes[s]))))) : null,
      buttons(p.links)));
}

function toolCard(t, stageId) {
  const s = stageById(stageId);
  return h('article', { class: 'proj', 'data-tool': t.name, style: { '--c': s.color } },
    t.fig ? h('figure', { class: 'thumb' }, img(t.fig)) : null,
    h('div', { class: 'body' },
      h('p', { class: 'span' }, `Built for ${stageLabel(stageId)}`),
      h('h3', {}, t.name),
      h('p', { class: 'where' }, t.where),
      h('p', { class: 'summary' }, t.note),
      buttons(t.links)));
}

function projects() {
  const ids = Object.keys(PROJECTS);
  const chips = ids.filter(id => PROJECTS[id].kind !== 'tool');
  const tools = ids.filter(id => PROJECTS[id].kind === 'tool');
  return section('projects', 'Projects',
    h('p', { class: 'lede' }, 'Chips and designs, each with the stages of the design flow it went through, from architecture to tape-out.'),
    h('div', { class: 'grid' }, chips.map(projectCard)),
    h('h3', { class: 'sub' }, 'Tools'),
    h('p', { class: 'lede' }, 'Tools built for one stage of the flow: design-space exploration, generators, and physical-design and sign-off helpers.'),
    h('div', { class: 'grid' }, tools.map(projectCard), FLOW.flatMap(s => (TOOLS[s] ?? []).map(t => toolCard(t, s)))));
}

// work that is not a chip: the 3D city does not show it
function beyond() {
  return BEYOND.length ? section('beyond', 'Beyond chips', h('div', { class: 'grid', 'data-list': 'beyond' }, BEYOND.map(b =>
    h('article', { class: 'proj', style: { '--c': b.color } },
      h('figure', { class: 'thumb' }, img(b.fig)),
      h('div', { class: 'body' }, h('h3', {}, b.name), h('p', { class: 'where' }, b.where), h('p', { class: 'summary' }, b.summary), buttons(b.links)))))) : null;
}

export function renderPortfolio(root) {
  root.replaceChildren(
    topbar(),
    h('div', { class: 'page' },
      hero(),
      h('main', {}, news(), education(), experience(), publications(), projects(), beyond()),
      h('footer', { class: 'colophon' },
        a('index.html', '← Interactive 3D version'),
        h('span', {}, `© ${new Date().getFullYear()} ${PERSON.name}`))));
}
