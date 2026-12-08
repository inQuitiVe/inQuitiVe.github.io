// Arc-length ranges of each project's lane along the main road and the FPGA spur.
// The lanes run on the right of travel. Where the spur leaves on that same side, a lane at offset `off` meets its
// own lane on the spur `off` short of the junction, and turns up it there.
import { PROJECTS } from '../../data.js';
import { laneProjects } from './content.js';

const cross = (a, b) => a.x * b.z - a.z * b.x;
// does the spur leave the main road on its right, the side the lanes run on?
export const spurOnLaneSide = (road, id) => cross(road.main.tangentAt(road.join[id]), road[id].tangentAt(0)) > 0;

export function laneRanges(road, projectId, off = 0) {
  if (!laneProjects().some(p => p.id === projectId)) return { main: null, spur: null };
  const { lane, fpga } = PROJECTS[projectId];
  const turn = spurOnLaneSide(road, 'fpga') ? off : 0;
  let main = null;
  if (lane.length) {
    const s0 = road.stationAt[lane[0]].s;
    let s1 = road.stationAt[lane[lane.length - 1]].s;
    if (fpga) s1 = Math.max(s1, road.join.fpga - turn);
    main = [s0, s1];
  }
  return { main, spur: fpga ? [turn, road.fpga.length] : null };
}
