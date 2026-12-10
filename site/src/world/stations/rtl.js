// ② RTL / HLS: a big screen on a plinth, an editor window with the unit's code in it: every line of MAC_SV in
// lib/thought.js. Demo: the code types itself in line by line, then the editor shows the lint result (the file was
// linted for real: see the header of tests/fixtures/mac.sv).
import { stageById, toolsAt } from '../../lib/content.js';
import { MAC_SV } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, pedestal, fuse, signPlate, trim, seg, traces, leads, gold, put, PLOT_Y } from './parts.js';

const W = 6, D = 8;
export const CODE = MAC_SV;
export const KEYWORDS = ['module', 'parameter', 'int', 'input', 'output', 'logic', 'signed', 'always_ff', 'posedge', 'if', 'else', 'endmodule'];
const KW = new RegExp(`\\b(${KEYWORDS.join('|')})\\b`, 'g');
const TOTAL = CODE.reduce((n, l) => n + l.length, 0);

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = stageById('rtl').color;
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];

  // the plinth, with a keyboard on its front step
  const sx = -0.35, sz = -5.0, pw = 5.5, ph = 0.72, pd = 2.6, pf = sz + pd / 2;
  still.push(at(box(pw, ph, pd, P.bld), sx, y0 + ph / 2, sz));
  const foot = trim(kit, pw, pd, y0 + 0.08); foot.position.x = sx; foot.position.z = sz; still.push(foot);
  still.push(at(box(pw + 0.14, 0.1, pd + 0.14, P.roof, 0.03), sx, y0 + ph + 0.05, sz));
  const top = y0 + ph + 0.1;
  still.push(at(box(2.5, 0.1, 0.78, P.bld2, 0.03), sx, top + 0.05, pf - 0.6));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++)
    still.push(at(box(0.16, 0.05, 0.16, r === 1 && i === 5 ? kit.hex(A) : P.bld, 0.02), sx + (i - 5) * 0.21, top + 0.125, pf - 0.6 + (r - 1) * 0.22));
  g.add(at(signPlate(kit, 'RTL', kit.hex(A)), sx, y0 + ph / 2 + 0.02, pf + 0.07));

  // the screen: a casing on a short neck, leaning back a little
  const sw = 4.8, sh = 4.0, tilt = -0.1;
  const mon = new THREE.Group();
  mon.position.set(sx, top + 0.42 + sh / 2 + 0.18, sz - 0.35); mon.rotation.x = tilt; g.add(mon);
  still.push(at(box(1.3, 0.5, 0.5, P.bld2, 0.04), sx, top + 0.25, sz - 0.4));
  mon.add(fuse(kit, [
    at(box(sw + 0.36, sh + 0.36, 0.3, P.bld2, 0.05), 0, 0, -0.16),
    at(box(sw + 0.1, sh + 0.1, 0.04, P.dark, 0.01), 0, 0, -0.005),
    at(box(sw * 0.62, sh * 0.62, 0.3, P.bld, 0.05), 0, 0, -0.42),
  ]));
  // what ties it into the die: leads along the plinth's foot, vents in its front, and a bus of traces from each
  // side of it out towards the road
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) still.push(at(box(0.9, 0.05, 0.03, P.bld2, 0), sx + s * 1.85, y0 + 0.24 + i * 0.12, pf + 0.01));
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 1.5, 5), sx - 1.85, y0, pf), ...put(leads(kit, 1.5, 5), sx + 1.85, y0, pf),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[sx - 2.0, pf + 0.3, 1, 0], [sx - 2.0, -1.3, 1, 0]]),
      bus(i, [[sx + 1.3, pf + 0.3, 1, 0], [sx + 1.3, -1.9, 1, 0]]),
    ])),
  ]));
  g.add(fuse(kit, still));

  // the editor: its texture is redrawn as the code types in
  const CW = 800, CH = Math.round(CW * sh / sw), BAR = 60, GUT = 58, X0 = 72, Y0 = 114, PITCH = 44;
  const tex = kit.canvasTex(CW, CH, () => {});
  const ctx = tex.image.getContext('2d');
  mon.add(at(new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })), 0, 0, 0.02));

  let last = '', lines = 0, checked = false;
  const draw = (typed, frozen) => {
    const key = `${typed}|${frozen}`;
    if (key === last) return;
    last = key; checked = frozen; lines = 0;
    ctx.fillStyle = P.paper; ctx.fillRect(0, 0, CW, CH);
    // the title bar with the file's tab, and the gutter the line numbers stand in
    ctx.fillStyle = 'rgba(42,46,51,0.10)'; ctx.fillRect(0, 0, CW, BAR);
    ctx.fillStyle = 'rgba(42,46,51,0.045)'; ctx.fillRect(0, BAR, GUT, CH - BAR);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i ? 'rgba(42,46,51,0.28)' : A; ctx.beginPath(); ctx.arc(26 + i * 26, BAR / 2, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = P.paper; ctx.fillRect(112, 12, 136, BAR - 12);
    ctx.fillStyle = A; ctx.fillRect(112, 12, 136, 4);
    ctx.font = '600 22px "IBM Plex Mono", monospace'; ctx.textAlign = 'left'; ctx.fillStyle = P.ink; ctx.fillText('mac.sv', 138, 45);
    ctx.font = '500 24px "IBM Plex Mono", monospace';
    let left = typed, y = Y0, cx = X0, cy = Y0;
    for (let i = 0; i < CODE.length && left > 0; i++, y += PITCH) {
      const line = CODE[i].slice(0, left); left -= line.length;
      if (line.length === CODE[i].length) lines++;
      ctx.globalAlpha = 0.4; ctx.fillStyle = P.ink; ctx.textAlign = 'right'; ctx.fillText(String(i + 1), GUT - 12, y); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      let x = X0, pos = 0;
      for (const m of line.matchAll(KW)) {
        ctx.fillStyle = P.ink; ctx.fillText(line.slice(pos, m.index), x, y); x += ctx.measureText(line.slice(pos, m.index)).width;
        ctx.fillStyle = A; ctx.fillText(m[0], x, y); x += ctx.measureText(m[0]).width; pos = m.index + m[0].length;
      }
      ctx.fillStyle = P.ink; ctx.fillText(line.slice(pos), x, y); x += ctx.measureText(line.slice(pos)).width;
      cx = x; cy = y;
    }
    if (!frozen && typed > 0) { ctx.fillStyle = A; ctx.fillRect(cx + 2, cy - 21, 12, 26); }
    if (frozen) {
      ctx.fillStyle = A; ctx.fillRect(0, CH - 62, CW, 62);
      ctx.fillStyle = P.paper; ctx.font = '600 24px "IBM Plex Mono", monospace'; ctx.fillText('✓ lint clean', 24, CH - 22);
    }
    tex.needsUpdate = true;
  };

  g.add(pedestal(kit, kit.hex(A), toolsAt('rtl').length, 1.9, -1.05));

  const pose = u => draw(Math.floor(seg(u, 0.03, 0.85) * TOTAL), u >= 0.88);
  const demo = createDemo(pose);
  const state = () => ({ lines, checked });
  return { group: g, height: top + 0.42 + sh + 0.7, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}
