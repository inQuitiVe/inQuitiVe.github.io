// Text-only portfolio: the same content as the 3D site, as plain HTML, for skimmers,
// search engines and browsers without WebGL. Reads data.js through content.js; no three.js.
import { PERSON, PROJECTS } from '../data.js';
import { FLOW, stageById, projectsAt, stagesOfProject, spanLabel, noteFor, toolsAt, stageLabel } from './lib/content.js';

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

// Links with no URL are not shown; an empty list renders nothing.
function linkList(links = []) {
  const shown = links.filter(l => l && l.href);
  return shown.length ? h('ul', { class: 'links' }, shown.map(l => h('li', {}, a(l.href, `${l.label} ↗`)))) : null;
}

const swatch = color => h('i', { class: 'sw', 'aria-hidden': 'true', style: { '--c': color } });

// stageLabel(id) is "03 Verification" (or "FPGA prototype"): set the number in mono, the name in sans.
function stageTitle(id) {
  const label = stageLabel(id);
  const { name } = stageById(id);
  const num = label.slice(0, label.length - name.length).trim();
  return num ? [h('span', { class: 'num' }, num), ' ', name] : [name];
}

// one fact row: a list of roles, each "role, organisation" with its dates under it
const roles = (title, key, list) => (list?.length ? [h('dt', {}, title), h('dd', {}, h('ul', { 'data-list': key }, list.map(e =>
  h('li', {}, `${e.role}, ${e.org}`, h('span', { class: 'years' }, e.years), linkList(e.links)))))] : null);

function masthead() {
  const p = PERSON;
  const contacts = [
    p.resume && h('a', { href: p.resume, class: 'resume' }, 'Résumé ↗'),
    p.email && a(`mailto:${p.email}`, p.email),
    p.linkedin && a(p.linkedin, 'LinkedIn ↗'),
    p.github && a(p.github, 'GitHub ↗'),
    p.scholar && a(p.scholar, 'Google Scholar ↗'),
    p.leetcode && a(p.leetcode, 'LeetCode ↗'),
  ].filter(Boolean);
  return h('header', { class: 'masthead' },
    h('h1', {}, p.name),
    h('p', { class: 'role' }, p.role),
    h('ul', { class: 'contact', 'aria-label': 'Résumé and contact' }, contacts.map(c => h('li', {}, c))),
    h('p', { class: 'summary' }, p.summary),
    h('dl', { class: 'facts' },
      p.now ? [h('dt', {}, 'Now'), h('dd', {}, p.now)] : null,
      p.education?.length ? [h('dt', {}, 'Education'), h('dd', {}, h('ul', {}, p.education.map(e =>
        h('li', {}, `${e.degree}, ${e.school}`, h('span', { class: 'years' }, [e.years, e.detail].filter(Boolean).join(' · '))))))] : null,
      roles('Experience', 'experience', p.experience), roles('Research', 'research', p.research),
      p.publications?.length ? [h('dt', {}, 'Publications'), h('dd', {}, h('ol', { 'data-list': 'publications' }, p.publications.map(x =>
        h('li', {}, x.title, h('span', { class: 'years' }, x.venue), h('span', { class: 'years' }, x.authors), linkList(x.links)))))] : null),
    h('nav', { class: 'jump', 'aria-label': 'On this page' },
      h('a', { href: '#stages' }, 'By stage ↓'), h('a', { href: '#projects' }, 'By project ↓')));
}

function toolItem(t, stageId, props = {}) {
  return h('li', { class: 'item tool', style: { '--c': stageById(stageId).color }, ...props },
    h('p', { class: 'item-head' }, h('span', { class: 'name' }, t.name)),
    h('p', { class: 'where' }, t.where),
    h('p', { class: 'note' }, t.note),
    linkList(t.links));
}

function stageSection(id) {
  const s = stageById(id);
  const chips = projectsAt(id);
  const tools = toolsAt(id);
  return h('section', { class: 'stage', id, 'aria-labelledby': `h-${id}` },
    s.from ? h('p', { class: 'kicker' }, `Branch off ${stageLabel(s.from)}`) : null,
    h('h3', { id: `h-${id}` }, swatch(s.color), stageTitle(id)),
    h('p', { class: 'question' }, s.question),
    h('p', { class: 'lay' }, s.lay),
    chips.length ? [
      h('h4', {}, chips.some(p => p.kind === 'tool') ? 'Projects through this stage' : 'Chips through this stage'),
      h('ul', { class: 'items' }, chips.map(p => h('li', { class: 'item', style: { '--c': p.color } },
        h('p', { class: 'item-head' }, h('a', { href: `#p=${p.id}`, class: 'name' }, p.name), h('span', { class: 'span' }, spanLabel(p.id))),
        h('p', { class: 'where' }, p.where),
        h('p', { class: 'note' }, noteFor(p.id, id))))),
    ] : null,
    tools.length ? [
      h('h4', {}, s.from ? 'Tools built here' : 'Tools built for this stage'),
      h('ul', { class: 'items' }, tools.map(t => toolItem(t, id))),
    ] : null);
}

function projectEntry(id) {
  const p = PROJECTS[id];
  return h('article', { class: 'project', id: `p=${id}`, 'data-project': id, 'aria-labelledby': `h-p-${id}` },
    h('h3', { id: `h-p-${id}` }, swatch(p.color), p.name),
    h('p', { class: 'meta' }, h('span', { class: 'where' }, p.where), h('span', { class: 'span' }, spanLabel(id))),
    h('p', { class: 'summary' }, p.summary),
    h('ol', { class: 'path' }, stagesOfProject(id).map(s => h('li', {},
      h('span', { class: 'st' }, swatch(stageById(s).color), stageLabel(s)),
      p.notes[s] ? h('p', { class: 'note' }, p.notes[s]) : null))),
    linkList(p.links));
}

function toolsByStage() {
  return h('div', { class: 'tools' },
    h('h3', { class: 'tools-title' }, 'Tools'),
    h('p', { class: 'intro' }, 'Tools built for one stage or branch of the flow, grouped by where they belong.'),
    FLOW.filter(id => toolsAt(id).length).map(id => h('div', { class: 'tool-group' },
      h('h4', {}, swatch(stageById(id).color), stageLabel(id)),
      h('ul', { class: 'items' }, toolsAt(id).map(t => toolItem(t, id, { 'data-tool': t.name }))))));
}

export function renderPortfolio(root) {
  root.replaceChildren(
    masthead(),
    h('main', {},
      h('div', { id: 'stages', class: 'part' },
        h('p', { class: 'kicker' }, 'By stage'),
        h('h2', { id: 'h-stages' }, 'The flow, stage by stage'),
        h('p', { class: 'intro' }, 'From an idea to a chip, in flow order: what each stage does, and the chips and tools that passed through it.'),
        FLOW.map(stageSection)),
      h('div', { id: 'projects', class: 'part' },
        h('p', { class: 'kicker' }, 'By project'),
        h('h2', { id: 'h-projects' }, 'Projects'),
        h('p', { class: 'intro' }, 'Each chip or design with the stages it went through, then the tools.'),
        Object.keys(PROJECTS).map(projectEntry),
        toolsByStage())),
    h('footer', { class: 'colophon' }, a('index.html', '← Interactive 3D version')));
}
