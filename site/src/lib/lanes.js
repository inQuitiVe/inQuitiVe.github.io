// Arc-length ranges of each project's lane along the main road and the FPGA spur.
import { PROJECTS } from '../../data.js';
import { laneProjects } from './content.js';

export function laneRanges(road, projectId) {
  if (!laneProjects().some(p => p.id === projectId)) return { main: null, spur: null };
  const { lane, fpga } = PROJECTS[projectId];
  let main = null;
  if (lane.length) {
    const s0 = road.stationAt[lane[0]].s;
    let s1 = road.stationAt[lane[lane.length - 1]].s;
    if (fpga) s1 = Math.max(s1, road.join.fpga);
    main = [s0, s1];
  }
  return { main, spur: fpga ? [0, road.fpga.length] : null };
}
