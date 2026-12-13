// Pure queries over site/data.js. No DOM, no three.js.
import { START, STATIONS, SPURS, STOPS, PROJECTS, TOOLS } from '../../data.js';

// every stop in flow order: a branch comes right after the stage it leaves the road at
export const FLOW = STATIONS.flatMap(s => [s.id, ...SPURS.filter(b => b.from === s.id).map(b => b.id)]);
const MAIN = STATIONS.map(s => s.id);
const BY_ID = Object.fromEntries(STOPS.map(s => [s.id, s]));
const BRANCH = Object.fromEntries(SPURS.map(s => [s.id, s]));

export const stageById = id => BY_ID[id];

const withId = id => ({ id, ...PROJECTS[id] });
// a project is at a branch if its entry says so by the branch's id
const touches = (p, stageId) => (BRANCH[stageId] ? p[stageId] === true : p.lane.includes(stageId));

export const projectsAt = stageId => Object.keys(PROJECTS).filter(id => touches(PROJECTS[id], stageId)).map(withId);

// a project with two stops or more has a line on the map, unless its entry says `line: false`
export const laneProjects = () =>
  Object.keys(PROJECTS).filter(id => PROJECTS[id].line !== false && PROJECTS[id].lane.length + SPURS.filter(b => PROJECTS[id][b.id] === true).length >= 2).map(withId);

export const stagesOfProject = id => FLOW.filter(s => touches(PROJECTS[id], s));

export function spanLabel(id) {
  const { lane, fpga } = PROJECTS[id];
  const abbr = s => BY_ID[s].abbr;
  // a path that stops at a branch on the left of the road is not a stretch of the main road: every stop is named
  const stops = stagesOfProject(id);
  if (stops.length > 1 && stops.some(s => BRANCH[s] && s !== 'fpga')) return stops.map(abbr).join(' → ');
  const main = lane.length === 0 ? '' : lane.length === 1 ? abbr(lane[0]) : `${abbr(lane[0])} → ${abbr(lane[lane.length - 1])}`;
  if (!fpga) return main;
  return main ? `${main} + FPGA` : 'FPGA';
}

export const noteFor = (projectId, stageId) => PROJECTS[projectId].notes[stageId] ?? PROJECTS[projectId].summary;

export const toolsAt = stageId => TOOLS[stageId] ?? [];

// the start station comes before the first stage, so the way on from About is into the flow
export function nextStage(id) {
  if (id === START.id) return MAIN[0];
  if (BRANCH[id]) return nextStage(BRANCH[id].from);
  const i = MAIN.indexOf(id);
  return i >= 0 && i < MAIN.length - 1 ? MAIN[i + 1] : null;
}

export function prevStage(id) {
  if (BRANCH[id]) return BRANCH[id].from;
  const i = MAIN.indexOf(id);
  return i > 0 ? MAIN[i - 1] : i === 0 ? START.id : null;
}

export function stageLabel(id) {
  const s = BY_ID[id];
  return s.n == null ? s.name : `${String(s.n).padStart(2, '0')} ${s.name}`;
}
