// Deep links: '' | #<stage> | #p=<project> | #projects | #about. Unknown ids fall back to the overview.
import { STATIONS, SPUR, PROJECTS } from '../../data.js';

const STAGES = new Set([...STATIONS, SPUR].map(s => s.id));

export function parseHash(hash) {
  const h = (hash || '').replace(/^#/, '');
  if (h === 'projects' || h === 'about') return { view: h };
  if (h.startsWith('p=')) {
    let id;
    try { id = decodeURIComponent(h.slice(2)); } catch { return { view: 'overview' }; } // e.g. '#p=%'
    return Object.hasOwn(PROJECTS, id) ? { view: 'project', id } : { view: 'overview' };
  }
  return STAGES.has(h) ? { view: 'stage', id: h } : { view: 'overview' };
}

export function formatRoute(route) {
  switch (route.view) {
    case 'stage': return `#${route.id}`;
    case 'project': return `#p=${route.id}`;
    case 'projects': case 'about': return `#${route.view}`;
    default: return '';
  }
}
