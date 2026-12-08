// Pure queries over site/data.js. No DOM, no three.js.
import { STATIONS, SPUR, PROJECTS, TOOLS } from '../../data.js';

export const FLOW = ['arch', 'rtl', 'verif', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout'];
const MAIN = STATIONS.map(s => s.id);
const BY_ID = Object.fromEntries([...STATIONS, SPUR].map(s => [s.id, s]));

export const stageById = id => BY_ID[id];

const withId = id => ({ id, ...PROJECTS[id] });
const touches = (p, stageId) => (stageId === 'fpga' ? p.fpga : p.lane.includes(stageId));

export const projectsAt = stageId => Object.keys(PROJECTS).filter(id => touches(PROJECTS[id], stageId)).map(withId);

export const laneProjects = () =>
  Object.keys(PROJECTS).filter(id => PROJECTS[id].lane.length + (PROJECTS[id].fpga ? 1 : 0) >= 2).map(withId);

export const stagesOfProject = id => FLOW.filter(s => touches(PROJECTS[id], s));

export function spanLabel(id) {
  const { lane, fpga } = PROJECTS[id];
  const abbr = s => BY_ID[s].abbr;
  const main = lane.length === 0 ? '' : lane.length === 1 ? abbr(lane[0]) : `${abbr(lane[0])} → ${abbr(lane[lane.length - 1])}`;
  if (!fpga) return main;
  return main ? `${main} + FPGA` : 'FPGA';
}

export const noteFor = (projectId, stageId) => PROJECTS[projectId].notes[stageId] ?? PROJECTS[projectId].summary;

export const toolsAt = stageId => TOOLS[stageId] ?? [];

export function nextStage(id) {
  if (id === SPUR.id) return nextStage(SPUR.from);
  const i = MAIN.indexOf(id);
  return i >= 0 && i < MAIN.length - 1 ? MAIN[i + 1] : null;
}

export function prevStage(id) {
  if (id === SPUR.id) return SPUR.from;
  const i = MAIN.indexOf(id);
  return i > 0 ? MAIN[i - 1] : null;
}

export function stageLabel(id) {
  const s = BY_ID[id];
  return s.n == null ? s.name : `${String(s.n).padStart(2, '0')} ${s.name}`;
}
