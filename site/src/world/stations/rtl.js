// ② RTL / HLS: a tall screen tower. Demo: Verilog types itself in line by line, then freezes.
import { stageById, toolsAt } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, pedestal, hip, seg, PLOT_Y } from './parts.js';

const W = 6, D = 8;
const CODE = [
  'module pe_array #(parameter N = 16) (',
  '  input  logic        clk, rst_n,',
  '  input  logic [7:0]  act [N],',
  '  input  logic [7:0]  wgt [N],',
  '  output logic [31:0] psum',
  ');',
  '  logic [31:0] acc;',
  '  always_comb begin',
  '    acc = psum;',
  '    for (int i = 0; i < N; i++)',
  '      acc += act[i] * wgt[i];',
  '  end',
  '  always_ff @(posedge clk)',
  "    psum <= rst_n ? acc : '0;",
  'endmodule',
];
const KW = /\b(module|parameter|input|output|logic|always_comb|always_ff|posedge|begin|end|for|int|endmodule)\b/g;
const TOTAL = CODE.reduce((n, l) => n + l.length, 0);

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = stageById('rtl').color;
  const g = new THREE.Group();
  g.add(plot(kit, W, D));

  const tx = -0.75, tz = -4.95, tw = 3.7, th = 7.6, y0 = PLOT_Y;
  g.add(at(box(tw + 0.6, 0.4, tw + 0.6, P.bld2), tx, y0 + 0.2, tz));
  g.add(at(box(tw, th, tw, P.bld), tx, y0 + 0.4 + th / 2, tz));
  g.add(at(box(tw + 0.3, 0.3, tw + 0.3, P.bld2), tx, y0 + 0.4 + th + 0.15, tz));
  // a pointed roof and a mast, so the tower reads from across the board
  const roofY = y0 + 0.4 + th + 0.3;
  g.add(at(hip(kit, tw + 0.5, tw + 0.5, 1.4, P.roof), tx, roofY, tz));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), kit.mat(P.dark)), tx, roofY + 1.75, tz));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), kit.mat(A)), tx, roofY + 2.25, tz));
  for (const sx of [-1, 1]) for (const dz of [-1.15, 0, 1.15])
    g.add(at(box(0.12, th - 0.6, 0.45, P.bld2, 0.03), tx + sx * (tw / 2 + 0.06), y0 + 0.4 + th / 2, tz + dz));

  // the screen faces the road; its texture is redrawn as the code types in
  const sw = 3.1, sh = 5.5, front = tz + tw / 2;
  g.add(at(box(sw + 0.24, sh + 0.24, 0.08, P.bld2, 0.02), tx, y0 + 0.4 + 0.5 + sh / 2, front + 0.02));
  const tex = kit.canvasTex(512, Math.round(512 * sh / sw), () => {});
  const ctx = tex.image.getContext('2d');
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  g.add(at(screen, tx, y0 + 0.4 + 0.5 + sh / 2, front + 0.07));

  let last = '';
  const draw = (typed, frozen) => {
    const key = `${typed}|${frozen}`;
    if (key === last) return;
    last = key;
    const w = tex.image.width, h = tex.image.height;
    ctx.fillStyle = P.paper; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(42,46,51,0.06)'; ctx.fillRect(0, 0, w, 56);
    ctx.font = '500 19px "IBM Plex Mono"'; ctx.fillStyle = P.ink; ctx.globalAlpha = 0.7;
    ctx.fillText('pe_array.sv', 22, 36); ctx.globalAlpha = 1;
    ctx.font = '500 17px "IBM Plex Mono"';
    let left = typed, y = 104, cx = 0, cy = 0;
    for (let i = 0; i < CODE.length && left > 0; i++, y += 44) {
      const line = CODE[i].slice(0, left); left -= line.length;
      ctx.globalAlpha = 0.35; ctx.fillStyle = P.ink; ctx.fillText(String(i + 1).padStart(2), 14, y); ctx.globalAlpha = 1;
      let x = 50, pos = 0;
      for (const m of line.matchAll(KW)) {
        ctx.fillStyle = P.ink; ctx.fillText(line.slice(pos, m.index), x, y); x += ctx.measureText(line.slice(pos, m.index)).width;
        ctx.fillStyle = A; ctx.fillText(m[0], x, y); x += ctx.measureText(m[0]).width; pos = m.index + m[0].length;
      }
      ctx.fillStyle = P.ink; ctx.fillText(line.slice(pos), x, y); x += ctx.measureText(line.slice(pos)).width;
      cx = x; cy = y;
    }
    if (!frozen && typed > 0) { ctx.fillStyle = A; ctx.fillRect(cx + 2, cy - 16, 10, 20); }
    if (frozen) {
      ctx.fillStyle = A; ctx.fillRect(0, h - 64, w, 3);
      ctx.font = '600 18px "IBM Plex Mono"'; ctx.fillText('✓ lint clean · 0 warnings', 22, h - 26);
    }
    tex.needsUpdate = true;
  };

  g.add(pedestal(kit, A, toolsAt('rtl').length, 1.9, -1.05));

  const pose = u => draw(Math.floor(seg(u, 0.03, 0.85) * TOTAL), u >= 0.88);
  const demo = createDemo(pose);
  return { group: g, height: roofY + 2.4, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}
