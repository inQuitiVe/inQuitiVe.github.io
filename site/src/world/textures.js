// What the walker is thinking of: the design's current form at each stage of the flow, in a thought bubble.
import { P, canvasTex, css } from './kit.js';
import { stageById } from '../lib/content.js';
import { BUBBLE, LOBES, TRAIL, BOLD, boldFont } from '../lib/bubble.js';

const W = 420, H = 270;
const cache = new Map();

function frame(g, title, accent) {
  g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
  g.fillStyle = accent; g.fillRect(16, 18, 12, 12);
  g.fillStyle = P.ink; g.font = '600 17px "IBM Plex Mono"'; g.fillText(title, 36, 30);
  g.strokeStyle = P.ink; g.fillStyle = P.ink; g.lineWidth = 2.4;
}

const DRAW = {
  arch(g, a) {
    frame(g, 'BLOCK DIAGRAM', a);
    const blk = (x, y, w, h, t, hot) => {
      g.lineWidth = hot ? 3.2 : 2.2; g.strokeStyle = hot ? a : P.ink; g.strokeRect(x, y, w, h);
      g.fillStyle = P.ink; g.font = '500 15px "IBM Plex Mono"'; g.fillText(t, x + 10, y + h / 2 + 5);
    };
    blk(24, 60, 120, 70, 'DMA'); blk(24, 160, 120, 70, 'NoC');
    blk(186, 60, 210, 70, 'BUFFER', true); blk(186, 160, 210, 70, 'PE ARRAY', true);
    const arrow = (x0, y0, x1, y1, hot) => {
      g.strokeStyle = hot ? a : P.ink; g.lineWidth = hot ? 3.2 : 2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      const ang = Math.atan2(y1 - y0, x1 - x0);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 10 * Math.cos(ang - 0.4), y1 - 10 * Math.sin(ang - 0.4));
      g.lineTo(x1 - 10 * Math.cos(ang + 0.4), y1 - 10 * Math.sin(ang + 0.4)); g.closePath(); g.fillStyle = hot ? a : P.ink; g.fill();
    };
    arrow(144, 95, 184, 95, true); arrow(291, 130, 291, 158, true); arrow(84, 130, 84, 158); arrow(144, 195, 184, 195);
  },
  rtl(g, a) {
    frame(g, 'RTL', a);
    const lines = [[['always', a], [' @(posedge clk)', P.ink]], [['  if', a], [' (valid)', P.ink]], [['    acc <= acc + a*b;', P.ink]],
      [['  else', a], [" acc <= '0;", P.ink]], [['assign', a], [' y = acc[15:0];', P.ink]]];
    g.font = '500 18px "IBM Plex Mono"';
    lines.forEach((ln, i) => {
      let x = 50; g.globalAlpha = 0.45; g.fillStyle = P.ink; g.fillText(String(i + 1), 20, 76 + i * 38); g.globalAlpha = 1;
      ln.forEach(([t, col]) => { g.fillStyle = col; g.fillText(t, x, 76 + i * 38); x += g.measureText(t).width; });
    });
  },
  verif(g, a) {
    frame(g, 'WAVEFORM', a);
    g.font = '500 14px "IBM Plex Mono"'; ['clk', 'valid', 'out', 'expect'].forEach((s, i) => g.fillText(s, 16, 78 + i * 46));
    const sq = (y, pat) => { g.beginPath(); let x = 86; pat.forEach(b => { g.lineTo(x, b ? y - 12 : y + 12); x += 26; g.lineTo(x, b ? y - 12 : y + 12); }); g.stroke(); };
    g.lineWidth = 2; g.strokeStyle = P.ink;
    sq(72, Array.from({ length: 12 }, (_, i) => i % 2)); sq(118, [0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]);
    const bus = (y, vals, bad) => vals.forEach((v, i) => {
      const x = 86 + i * 52; g.strokeStyle = i === bad ? css(P.bad) : P.ink;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 12); g.lineTo(x + 46, y - 12); g.lineTo(x + 52, y); g.lineTo(x + 46, y + 12); g.lineTo(x + 6, y + 12); g.closePath(); g.stroke();
      g.fillStyle = i === bad ? css(P.bad) : P.ink; g.fillText(v, x + 14, y + 5);
    });
    bus(164, ['3A', '7F', 'C2', 'A0', '6D', '2C'], 3); bus(210, ['3A', '7F', 'C2', 'A1', '6D', '2C']);
    g.fillStyle = css(P.bad); g.font = '600 14px "IBM Plex Mono"'; g.fillText('✕ mismatch', 250, 252);
  },
  syn(g, a) {
    frame(g, 'NETLIST', a);
    const gate = (x, y) => { g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + 18, y - 16); g.arc(x + 18, y, 16, -Math.PI / 2, Math.PI / 2); g.lineTo(x, y + 16); g.closePath(); g.stroke(); };
    const cols = [70, 190, 310], rows = [[90, 150, 210], [120, 190], [155]];
    cols.forEach((x, ci) => rows[ci].forEach(y => {
      gate(x, y);
      g.beginPath(); g.moveTo(x - 30, y - 8); g.lineTo(x, y - 8); g.moveTo(x - 30, y + 8); g.lineTo(x, y + 8); g.stroke();
      if (ci < 2) { const ny = rows[ci + 1][Math.min(rows[ci].indexOf(y), rows[ci + 1].length - 1)]; g.beginPath(); g.moveTo(x + 34, y); g.lineTo(x + 60, y); g.lineTo(x + 60, ny - 8); g.lineTo(cols[ci + 1] - 30, ny - 8); g.stroke(); }
    }));
    g.beginPath(); g.moveTo(344, 155); g.lineTo(400, 155); g.stroke();
  },
  pnr(g, a) { layout(g, a, 'LAYOUT'); },
  signoff(g, a) {
    layout(g, a, 'SIGNED OFF');
    g.save(); g.translate(318, 176); g.rotate(-0.2);
    g.strokeStyle = a; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-22, 2); g.lineTo(-6, 18); g.lineTo(24, -16); g.stroke();
    g.restore();
  },
  tapeout(g, a) {
    frame(g, 'WAFER', a);
    const cx = W / 2, cy = 152, r = 100;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.save(); g.beginPath(); g.arc(cx, cy, r - 4, 0, Math.PI * 2); g.clip();
    g.lineWidth = 1; g.strokeStyle = 'rgba(42,46,51,0.35)';
    for (let x = cx - r; x < cx + r; x += 22) for (let y = cy - r; y < cy + r; y += 22) g.strokeRect(x + 1, y + 1, 20, 20);
    g.fillStyle = a; g.fillRect(cx + 1, cy - 21, 20, 20);
    g.restore();
  },
  auto(g, a) {
    frame(g, 'SPEC IN, DESIGN OUT', a);
    g.lineWidth = 2.4; g.strokeStyle = P.ink; g.strokeRect(34, 84, 84, 112);
    g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(46, 104 + i * 18); g.lineTo(i === 4 ? 84 : 106, 104 + i * 18); g.stroke(); }
    const arrow = x => { g.strokeStyle = P.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, 140); g.lineTo(x + 34, 140); g.stroke();
      g.fillStyle = P.ink; g.beginPath(); g.moveTo(x + 42, 140); g.lineTo(x + 30, 133); g.lineTo(x + 30, 147); g.closePath(); g.fill(); };
    arrow(130); arrow(262);
    g.save(); g.translate(216, 140); g.fillStyle = a;
    for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-8, -44, 16, 18); }
    g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.fill();
    g.fillStyle = P.paper; g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = a; [[318, 152, 44], [366, 152, 44], [342, 104, 44]].forEach(([x, y, s]) => g.fillRect(x, y, s, s));
    g.strokeStyle = P.paper; g.lineWidth = 2; [[318, 152, 44], [366, 152, 44], [342, 104, 44]].forEach(([x, y, s]) => g.strokeRect(x, y, s, s));
  },
  bist(g, a) {
    frame(g, 'MEMORY SELF-TEST', a);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const x = 34 + c * 45, y = 62 + r * 46, bad = r === 2 && c === 3, todo = r === 3 && c < 5;
      g.fillStyle = bad ? '#c9605c' : todo ? 'rgba(42,46,51,0.12)' : a; g.fillRect(x, y, 36, 36);
      if (bad || todo) continue;
      g.strokeStyle = P.paper; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 9, y + 19); g.lineTo(x + 16, y + 26); g.lineTo(x + 28, y + 11); g.stroke();
    }
  },
  fpga(g, a) {
    frame(g, 'FPGA BOARD', a);
    g.fillStyle = '#2e6b4a'; g.fillRect(40, 56, 340, 186);
    g.fillStyle = '#1d2226'; g.fillRect(170, 104, 90, 90);
    g.fillStyle = '#c9cfd4'; for (let i = 0; i < 8; i++) g.fillRect(70 + i * 34, 214, 20, 10);
    ['#f5c84b', '#f5c84b', '#5fd38d', '#5fd38d'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(300 + i * 18, 80, 5, 0, Math.PI * 2); g.fill(); });
  },
};

function layout(g, a, title) {
  frame(g, title, a);
  g.lineWidth = 1; g.strokeStyle = 'rgba(42,46,51,0.2)';
  for (let x = 20; x < W - 10; x += 20) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x, H - 14); g.stroke(); }
  g.fillStyle = 'rgba(42,46,51,0.12)'; g.strokeStyle = P.ink; g.lineWidth = 2;
  [[40, 64, 120, 70], [190, 70, 90, 56], [60, 160, 90, 80], [300, 150, 90, 90]].forEach(([x, y, w, h]) => { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); });
  g.lineWidth = 4;
  g.strokeStyle = '#7398c6'; [[160, 100, 190], [150, 200, 300], [280, 98, 380]].forEach(([x0, y, x1]) => { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); });
  g.strokeStyle = '#e19c6f'; [[240, 126, 200], [345, 110, 150]].forEach(([x, y0, y1]) => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); });
}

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
    g.translate(pic.x, pic.y); DRAW[stageId](bolder(g), stageById(stageId).color);
    g.restore();
  }));
  return cache.get(stageId);
}
