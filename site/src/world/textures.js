// What the walker is thinking of: the design's current form at each stage of the flow, in a thought bubble.
import { P, canvasTex, css } from './kit.js';
import { stageById } from '../lib/content.js';
import { BUBBLE, LOBES, TRAIL, BOLD, boldFont } from '../lib/bubble.js';
import { RTL_LINES, wave, NETLIST, SCHEMATIC, LAYOUT, METAL, CHECKS, GEN, FONT_MIN, MARCH, march, dies } from '../lib/thought.js';

const W = 420, H = 270;
const cache = new Map();
const FONT = `600 ${FONT_MIN}px "IBM Plex Mono", monospace`;   // one size of lettering throughout: the smallest that reads
const { M1, M2 } = METAL, GOOD = '#4f9a6b', BAD = css(P.bad);
const KEYWORDS = new Set(['always_ff', 'posedge', 'if', 'else']);
const NAME = { XOR2: 'XOR', AND2: 'AND', OR2: 'OR', DFF: 'DFF' };

function say(g, s, x, y, { align = 'left', color = P.ink, alpha = 1 } = {}) {
  g.font = FONT; g.textAlign = align; g.fillStyle = color; g.globalAlpha = alpha;
  g.fillText(s, x, y);
  g.globalAlpha = 1; g.textAlign = 'left';
}
function frame(g, title, accent) {
  g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
  g.fillStyle = accent; g.fillRect(14, 15, 16, 16);
  say(g, title, 40, 32);
  g.strokeStyle = P.ink; g.fillStyle = P.ink; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
}
const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
function arrow(g, pts, color = P.ink, head = 10) {
  g.strokeStyle = color; line(g, pts);
  const [x1, y1] = pts.at(-1), [x0, y0] = pts.at(-2), t = Math.atan2(y1 - y0, x1 - x0);
  g.fillStyle = color; g.beginPath(); g.moveTo(x1, y1);
  for (const d of [-0.45, 0.45]) g.lineTo(x1 - head * Math.cos(t + d), y1 - head * Math.sin(t + d));
  g.closePath(); g.fill();
}
function tick(g, x, y, s, color) { g.strokeStyle = color; g.lineWidth = 3; line(g, [[x, y + s * 0.5], [x + s * 0.36, y + s * 0.86], [x + s, y + s * 0.08]]); }

// the gates, drawn the usual way; `c` is a cell of the drawing: its box and its pins
const SYMBOL = {
  AND2(g, { x, y, w, h }) { const r = h / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + h); g.closePath(); },
  OR2(g, { x, y, w, h }) {
    g.beginPath(); g.moveTo(x - 2, y); g.quadraticCurveTo(x + w * 0.62, y, x + w, y + h / 2);
    g.quadraticCurveTo(x + w * 0.62, y + h, x - 2, y + h); g.quadraticCurveTo(x + 9, y + h / 2, x - 2, y); g.closePath();
  },
  XOR2(g, c) { SYMBOL.OR2(g, c); },
  DFF(g, { x, y, w, h }) { g.beginPath(); g.rect(x, y, w, h); },
};
function symbol(g, c, accent) {
  SYMBOL[c.type](g, c);
  g.fillStyle = P.paper; g.fill(); g.globalAlpha = 0.22; g.fillStyle = accent; g.fill(); g.globalAlpha = 1;
  g.strokeStyle = P.ink; g.stroke();
  if (c.type === 'XOR2') { g.beginPath(); g.moveTo(c.x - 10, c.y); g.quadraticCurveTo(c.x + 1, c.y + c.h / 2, c.x - 10, c.y + c.h); g.stroke(); }
  if (c.type === 'DFF') { const [x, y] = c.pins.CK; line(g, [[x, y - 8], [x + 11, y], [x, y + 8]]); }   // the clock input's wedge
}

// The six cells in their two rows and the wiring between them, from lib/thought.js. `k` dims it; `labels` names the
// cells, the rails and the wires that leave the picture.
function layout(g, { k = 1, labels = true } = {}) {
  const L = LAYOUT, alpha = v => { g.globalAlpha = v * k; }, [x0, x1] = L.span;
  g.lineCap = 'butt';
  for (const r of L.rows) [r.y, r.y + r.h - L.rail].forEach((y, i) => {
    alpha(0.5); g.fillStyle = M1; g.fillRect(x0, y, x1 - x0, L.rail);
    if (labels) say(g, r.rails[i], x1 + 11, y + L.rail / 2 + 8, { alpha: 0.8 * k });
  });
  for (const c of [...L.cells, ...L.fill]) {
    const r = L.rows[c.row], top = r.y + L.rail, h = r.h - 2 * L.rail, low = r.pin > r.y + r.h / 2;   // low: its pins are at the bottom
    alpha(c.pins ? 0.08 : 0.02); g.fillStyle = P.ink; g.fillRect(c.x, top, c.w, h);
    alpha(1); g.strokeStyle = P.ink; g.lineWidth = 1.2; g.strokeRect(c.x, top, c.w, h);
    if (!c.pins) { alpha(0.35); line(g, [[c.x, top + h], [c.x + c.w, top]]); continue; }   // a filler: struck through, nothing in it
    g.fillStyle = M1; for (const x of Object.values(c.pins)) g.fillRect(x - L.pad / 2, r.pin - L.pad / 2, L.pad, L.pad);
    if (labels) say(g, NAME[NETLIST.cells.find(n => n.id === c.id).type], c.x + c.w / 2, low ? top + 24 : top + h - 6, { align: 'center', alpha: 0.8 * k });
  }
  alpha(1); g.lineWidth = 3.4;
  for (const layer of ['M1', 'M2']) {
    g.strokeStyle = layer === 'M1' ? M1 : M2;
    for (const r of L.routes) for (const s of r.segs) if (s.layer === layer) line(g, [[s.x0, s.y0], [s.x1, s.y1]]);
  }
  g.fillStyle = P.ink; for (const r of L.routes) for (const v of r.vias) g.fillRect(v.x - 3.5, v.y - 3.5, 7, 7);
  if (labels) for (const p of L.ports) say(g, p.net, p.x < x0 ? p.x - 4 : p.x + 5, p.y + 8, { align: p.x < x0 ? 'right' : 'left', alpha: k });
  g.globalAlpha = 1; g.lineCap = 'round';
}

const DRAW = {
  // a, b into a multiplier, the product into an adder, the sum into a register that feeds the adder again
  arch(g, a) {
    frame(g, 'BLOCK DIAGRAM', a);
    say(g, 'a', 14, 118); say(g, 'b', 14, 154);
    arrow(g, [[36, 110], [70, 110]]); arrow(g, [[36, 146], [70, 146]]);
    g.strokeStyle = P.ink; g.strokeRect(72, 92, 60, 72); line(g, [[90, 116], [114, 140]]); line(g, [[114, 116], [90, 140]]);
    arrow(g, [[132, 128], [170, 128]]);
    g.strokeStyle = P.ink; g.beginPath(); g.arc(202, 128, 30, 0, Math.PI * 2); g.stroke(); line(g, [[188, 128], [216, 128]]); line(g, [[202, 114], [202, 142]]);
    arrow(g, [[232, 128], [268, 128]]);
    g.lineWidth = 2.6; g.strokeStyle = a; g.strokeRect(270, 92, 80, 72); line(g, [[280, 164], [289, 152], [298, 164]]);
    say(g, 'acc', 310, 136, { align: 'center' });
    g.lineWidth = 2; arrow(g, [[350, 128], [408, 128]]);
    g.lineWidth = 2.6; arrow(g, [[378, 128], [378, 64], [202, 64], [202, 96]], a); dot(g, 378, 128, 5);
    g.lineWidth = 2; say(g, 'en', 310, 226, { align: 'center' }); arrow(g, [[310, 200], [310, 166]]);
  },
  // the block that does the work, as it is written
  rtl(g, a) {
    frame(g, 'RTL', a);
    RTL_LINES.forEach((ln, i) => {
      let x = 24;
      for (const part of ln.split(/\b(always_ff|posedge|if|else)\b/)) {
        if (!part) continue;
        say(g, part, x, 96 + i * 48, { color: KEYWORDS.has(part) ? a : P.ink });
        x += g.measureText(part).width;
      }
    });
  },
  // four cycles: the inputs change after one rising edge and are taken at the next, where acc takes its new value
  verif(g, a) {
    frame(g, 'WAVEFORM', a);
    const w = wave(), X0 = 72, C = 72, XE = 408, edge = i => X0 + C * (i + 1), Y = { clk: 78, en: 126, ab: 174, acc: 222 }, A = 13;
    [['clk', Y.clk], ['en', Y.en], ['a·b', Y.ab], ['acc', Y.acc]].forEach(([s, y]) => say(g, s, 12, y + 8));
    g.strokeStyle = P.ink; g.globalAlpha = 0.28; g.lineWidth = 1; w.forEach((_, i) => line(g, [[edge(i), 58], [edge(i), 244]])); g.globalAlpha = 1;
    g.lineWidth = 2; g.lineJoin = 'miter';
    const clk = [];
    for (let x = X0; x < XE; x += C) clk.push([x, Y.clk + A], [x, Y.clk - A], [Math.min(x + C / 2, XE), Y.clk - A], ...(x + C / 2 < XE ? [[x + C / 2, Y.clk + A], [Math.min(x + C, XE), Y.clk + A]] : []));
    line(g, clk);
    const en = [], level = v => Y.en + (v ? -A : A);
    w.forEach((c, i) => en.push([X0 + C * i, level(c.en)], [edge(i), level(c.en)]));
    line(g, [...en, [edge(w.length - 1), level(0)], [XE, level(0)]]);
    const bus = (y, x0, x1, s, color, alpha = 1) => {
      g.strokeStyle = color; g.globalAlpha = alpha;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 6, y - A); g.lineTo(x1 - 6, y - A); g.lineTo(x1, y); g.lineTo(x1 - 6, y + A); g.lineTo(x0 + 6, y + A); g.closePath(); g.stroke();
      say(g, s, (x0 + x1) / 2, y + 8, { align: 'center', alpha });
    };
    w.forEach((c, i) => bus(Y.ab, X0 + C * i, edge(i), `${c.a}·${c.b}`, P.ink, c.en ? 1 : 0.4));   // a product that is not taken is drawn faint
    g.strokeStyle = P.ink; line(g, [[edge(w.length - 1), Y.ab], [XE, Y.ab]]);
    const held = [{ x0: X0, x1: edge(0), v: 0 }];                                                // acc: one span for as long as it holds a value
    w.forEach((c, i) => { const x1 = i + 1 < w.length ? edge(i + 1) : XE, last = held.at(-1); if (last.v === c.acc) last.x1 = x1; else held.push({ x0: edge(i), x1, v: c.acc }); });
    for (const h of held) bus(Y.acc, h.x0, h.x1, String(h.v), a);
    g.lineJoin = 'round'; tick(g, 374, 10, 26, GOOD);
  },
  // the netlist of lib/thought.js as gates: a full adder and the flip-flop that holds its sum
  syn(g, a) {
    frame(g, 'ONE BIT OF THE ADDER', a);
    const { cells, ports, wires } = SCHEMATIC;
    for (const w of wires) { g.strokeStyle = P.ink; w.lines.forEach(l => line(g, l)); g.fillStyle = P.ink; w.dots.forEach(([x, y]) => dot(g, x, y, 4.5)); }
    for (const c of Object.values(cells)) symbol(g, c, a);
    for (const n of NETLIST.inputs) say(g, n, ports[n][0] - 6, ports[n][1] + 8, { align: 'right' });
    say(g, 'q', ports.q[0] - 12, ports.q[1] - 8); say(g, 'cout', 416, ports.cout[1] - 10, { align: 'right' });
  },
  pnr(g, a) {
    frame(g, 'LAYOUT', a);
    g.fillStyle = M1; g.fillRect(176, 19, 24, 9); say(g, 'M1', 206, 32);
    g.fillStyle = M2; g.fillRect(258, 19, 24, 9); say(g, 'M2', 288, 32);
    layout(g);
  },
  // the same layout, checked: the four things sign-off looks at, each ticked. No figures: none have been computed
  signoff(g, a) {
    frame(g, 'SIGN-OFF', a);
    layout(g, { k: 0.4, labels: false });
    g.fillStyle = P.paper; g.fillRect(204, 52, 204, 212); g.strokeStyle = P.ink; g.lineWidth = 1.6; g.strokeRect(204, 52, 204, 212);
    CHECKS.forEach((s, i) => { const y = 84 + i * 50; tick(g, 222, y - 13, 26, GOOD); say(g, s, 264, y + 8); });
  },
  // a wafer of whole dies, its notch at the bottom, one die picked out
  tapeout(g, a) {
    frame(g, 'WAFER', a);
    const cx = 210, cy = 154, R = 104, pitch = 22;
    g.fillStyle = '#e2e6eb'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.strokeStyle = P.ink; g.stroke();
    g.fillStyle = P.paper; g.beginPath(); g.moveTo(cx - 8, cy + R + 3); g.lineTo(cx, cy + R - 8); g.lineTo(cx + 8, cy + R + 3); g.closePath(); g.fill();
    line(g, [[cx - 7, cy + R], [cx, cy + R - 8], [cx + 7, cy + R]]);
    g.lineWidth = 1;
    for (const d of dies(100, pitch)) {
      const x = cx + d.x - pitch / 2 + 1, y = cy + d.y - pitch / 2 + 1, hot = d.x === pitch * 1.5 && d.y === -pitch / 2;
      if (hot) { g.fillStyle = a; g.fillRect(x, y, pitch - 2, pitch - 2); }
      g.globalAlpha = hot ? 1 : 0.5; g.strokeStyle = hot ? a : P.ink; g.strokeRect(x, y, pitch - 2, pitch - 2); g.globalAlpha = 1;
    }
  },
  // the same unit, generated at three widths: each twice the size of the one before
  auto(g, a) {
    frame(g, 'GENERATOR', a);
    say(g, 'mac #(W)', 18, 166); arrow(g, [[144, 158], [180, 158]]);
    let x = 192;
    for (const n of GEN) {
      const s = 44 * Math.sqrt(n / GEN[0]), y = 212 - s;
      g.globalAlpha = 0.25; g.fillStyle = a; g.fillRect(x, y, s, s); g.globalAlpha = 1; g.strokeStyle = a; g.lineWidth = 2.6; g.strokeRect(x, y, s, s);
      say(g, String(n), x + s / 2, y + s / 2 + 8, { align: 'center' });
      x += s + 14;
    }
  },
  // a memory part way through a march test's ascending pass, "read 0, write 1": 1 behind the pointer, 0 ahead, one bad cell
  bist(g, a) {
    frame(g, 'MARCH TEST', a);
    g.lineWidth = 1.8; line(g, [[202, 33], [202, 19]]); line(g, [[210, 33], [210, 19]]); line(g, [[195, 21], [206, 10], [217, 21]]);
    say(g, '(r0,w1)', 226, 32);
    const S = 40, PITCH = 46;
    march(MARCH.cells, MARCH.ptr, MARCH.bad).forEach((c, i) => {
      const x = 29 + (i % 8) * PITCH, y = 56 + Math.floor(i / 8) * PITCH;
      g.fillStyle = c === 'bad' ? BAD : c === '1' ? a : 'rgba(42,46,51,0.1)'; g.fillRect(x, y, S, S);
      if (c === 'bad') { g.strokeStyle = P.paper; g.lineWidth = 3; line(g, [[x + 11, y + 11], [x + 29, y + 29]]); line(g, [[x + 29, y + 11], [x + 11, y + 29]]); }
      else say(g, c, x + S / 2, y + 28, { align: 'center', color: c === '1' ? P.paper : P.ink, alpha: c === '1' ? 1 : 0.55 });
      if (i === MARCH.ptr) { g.strokeStyle = P.ink; g.lineWidth = 2.6; g.strokeRect(x - 3, y - 3, S + 6, S + 6); }
    });
  },
  // a board running it: the last value of acc on its lamps, in binary
  fpga(g, a) {
    frame(g, 'FPGA', a);
    const acc = wave().at(-1).acc, bits = acc.toString(2).padStart(5, '0');
    g.fillStyle = '#2e6b4a'; g.fillRect(28, 50, 364, 208);
    g.fillStyle = '#c9cfd4'; for (let i = 0; i < 6; i++) { g.fillRect(56, 112 + i * 15, 104, 6); g.fillRect(74 + i * 15, 94, 6, 104); }
    g.fillStyle = '#1d2226'; g.fillRect(64, 102, 88, 88);
    [...bits].forEach((b, i) => { g.fillStyle = b === '1' ? '#f7d154' : '#1c4631'; dot(g, 216 + i * 38, 112, 13); g.strokeStyle = '#143424'; g.lineWidth = 1.6; g.stroke(); });
    say(g, `acc = ${acc}`, 200, 182, { color: '#eef3ee' });
    g.fillStyle = '#c9cfd4'; for (let i = 0; i < 9; i++) g.fillRect(204 + i * 19, 218, 10, 20);
  },
};
export function drawThought(stageId, g) { DRAW[stageId](g, stageById(stageId).color); }

// The stage's picture inside a thought bubble (lib/bubble.js has its shape): a cloud with an outline, the picture
// masked to the cloud, and three small bubbles under it. Everything else is left clear. Drawn at twice the size, so
// the outline stays smooth.
const RES = 2, OUTLINE = '#4a4744';
// the same drawing surface, but whatever is drawn through it comes out bolder: thicker lines, bold lettering
const bolder = g => new Proxy(g, {
  get: (t, k) => (typeof t[k] === 'function' ? t[k].bind(t) : t[k]),
  set: (t, k, v) => { t[k] = k === 'lineWidth' ? v * BOLD : k === 'font' ? boldFont(v) : v; return true; },
});
export function thoughtTexture(stageId) {
  if (!cache.has(stageId)) cache.set(stageId, canvasTex(BUBBLE.w * RES, BUBBLE.h * RES, g => {
    const circles = (list, grow = 0) => { g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r + grow, y); g.arc(x, y, r + grow, 0, Math.PI * 2); } };
    const { pic } = BUBBLE;
    g.scale(RES, RES);
    g.fillStyle = OUTLINE; circles([...LOBES, ...TRAIL], BUBBLE.edge); g.fill();
    g.fillStyle = P.paper; circles([...LOBES, ...TRAIL]); g.rect(pic.x, pic.y, pic.w, pic.h); g.fill();
    g.save(); circles(LOBES); g.rect(pic.x, pic.y, pic.w, pic.h); g.clip();
    g.translate(pic.x, pic.y); drawThought(stageId, bolder(g));
    g.restore();
  }));
  return cache.get(stageId);
}
