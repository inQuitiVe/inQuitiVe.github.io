// What the walker thinks of at each stop: one small design, a multiply-accumulate unit, in the form it has at that
// stage of the flow. This file is the design itself, as data: its code, what it computes, its gates, its layout. The
// pictures (world/textures.js) are drawn from it and state nothing of their own, and tests/unit/thought.test.js checks
// it: the code against a file a real tool has read, the numbers against a model, the gates against a truth table, the
// wires against the netlist. Pure: no DOM, no three.js.

// --- the code. tests/fixtures/mac.sv is this, with a header saying what checked it -----------------------------------
export const MAC_SV = [
  'module mac #(parameter int W = 8) (',
  '  input  logic                  clk, rst_n, en,',
  '  input  logic signed [W-1:0]   a, b,',
  '  output logic signed [2*W+7:0] acc',
  ');',
  '  always_ff @(posedge clk)',
  "    if (!rst_n) acc <= '0;",
  '    else if (en)',
  '      acc <= acc + a * b;',
  'endmodule',
];
// the four lines the bubble has room for: the block that does the work
export const RTL_LINES = MAC_SV.slice(5, 9).map(l => l.slice(2));

// --- what it computes: four cycles of (en, a, b), and acc after each rising edge ---------------------------------------
export const STIMULUS = [[1, 3, 4], [1, 2, 5], [0, 7, 7], [1, 1, 6]];
export function wave(stimulus = STIMULUS) {
  let acc = 0;
  return stimulus.map(([en, a, b]) => ({ en, a, b, acc: (acc += en ? a * b : 0) }));
}

// --- its gates: one bit of `acc + a * b`. A full adder (p is the product's bit, q the accumulator's) and the flip-flop
// that holds the sum. Enable and reset are left out of the picture, and the title over it says it is one bit.
export const NETLIST = {
  inputs: ['p', 'cin', 'clk'],
  outputs: ['q', 'cout'],
  cells: [
    { id: 'x1', type: 'XOR2', pins: { A: 'p', B: 'q', Y: 'n1' } },
    { id: 'x2', type: 'XOR2', pins: { A: 'n1', B: 'cin', Y: 'sum' } },
    { id: 'a1', type: 'AND2', pins: { A: 'p', B: 'q', Y: 'c1' } },
    { id: 'a2', type: 'AND2', pins: { A: 'n1', B: 'cin', Y: 'c2' } },
    { id: 'o1', type: 'OR2', pins: { A: 'c2', B: 'c1', Y: 'cout' } },
    { id: 'ff', type: 'DFF', pins: { D: 'sum', CK: 'clk', Q: 'q' } },
  ],
};
const LOGIC = { XOR2: (a, b) => a ^ b, AND2: (a, b) => a & b, OR2: (a, b) => a | b };
// the adder's outputs for one set of inputs, worked out gate by gate from the netlist (the flip-flop's output is given)
export function evalAdder({ p, q, cin }, N = NETLIST) {
  const v = { p, q, cin };
  for (let left = N.cells.length; left > 0; left--) for (const c of N.cells) {
    const f = LOGIC[c.type];
    if (f && v[c.pins.A] !== undefined && v[c.pins.B] !== undefined) v[c.pins.Y] = f(v[c.pins.A], v[c.pins.B]);
  }
  return { sum: v.sum, cout: v.cout };
}
// every net of the design, with the pins and ports on it
export function terminals(N = NETLIST) {
  const t = {}, add = (net, x) => (t[net] ??= []).push(x);
  for (const n of N.inputs) add(n, { port: n });
  for (const c of N.cells) for (const [pin, net] of Object.entries(c.pins)) add(net, { cell: c.id, pin });
  for (const n of N.outputs) add(n, { port: n });
  return t;
}

// --- geometry shared by the two drawings: points are [x, y], segments [[x, y], [x, y]], all straight across or up and down
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const on = (p, [a, b]) => p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]) && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);
const upright = ([a, b]) => a[0] === b[0];
// how two segments meet: not at all, 'cross' (each passes clean through the other), or 'touch' (anything else)
function meet(s, t) {
  if (upright(s) === upright(t)) {
    const k = upright(s) ? 0 : 1, o = 1 - k;                    // k: the axis they are fixed on; o: the one they run along
    if (s[0][k] !== t[0][k]) return null;
    const lo = Math.max(Math.min(s[0][o], s[1][o]), Math.min(t[0][o], t[1][o])), hi = Math.min(Math.max(s[0][o], s[1][o]), Math.max(t[0][o], t[1][o]));
    return lo <= hi ? 'touch' : null;
  }
  const [v, h] = upright(s) ? [s, t] : [t, s], p = [v[0][0], h[0][1]];
  if (!on(p, v) || !on(p, h)) return null;
  return [...v, ...h].some(e => same(e, p)) ? 'touch' : 'cross';
}
// are these pieces all joined? `joined(i, j)` says whether two of them are
function pieces(n, joined) {
  const group = Array.from({ length: n }, (_, i) => i), find = i => (group[i] === i ? i : (group[i] = find(group[i])));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (joined(i, j)) group[find(i)] = find(j);
  return new Set(group.map((_, i) => find(i))).size;
}

// --- the gate drawing (Synthesis). In the picture's own units, 420 by 270, under the title --------------------------------
const gate = (type, x, y) => ({ type, x, y: y - 18, w: 44, h: 36, pins: { A: [x, y - 10], B: [x, y + 10], Y: [x + 44, y] } });
const flop = (x, y) => ({ type: 'DFF', x, y: y - 18, w: 50, h: 60, pins: { D: [x, y], CK: [x, y + 28], Q: [x + 50, y] } });
export const SCHEMATIC = {
  cells: {
    x1: gate('XOR2', 116, 94), x2: gate('XOR2', 206, 104), ff: flop(326, 104),
    a2: gate('AND2', 206, 170), a1: gate('AND2', 116, 228), o1: gate('OR2', 316, 218),
  },
  ports: { p: [56, 84], cin: [56, 138], clk: [296, 132], q: [412, 104], cout: [410, 218] },
  // each net: its lines, corner by corner, and a dot wherever one line branches off another
  wires: [
    { net: 'p', lines: [[[56, 84], [116, 84]], [[80, 84], [80, 218], [116, 218]]], dots: [[80, 84]] },
    { net: 'q', lines: [[[376, 104], [412, 104]], [[396, 104], [396, 58], [96, 58], [96, 238], [116, 238]], [[96, 104], [116, 104]]], dots: [[396, 104], [96, 104]] },
    { net: 'cin', lines: [[[56, 138], [188, 138]], [[206, 114], [188, 114], [188, 180], [206, 180]]], dots: [[188, 138]] },
    { net: 'clk', lines: [[[296, 132], [326, 132]]], dots: [] },
    { net: 'n1', lines: [[[160, 94], [206, 94]], [[168, 94], [168, 160], [206, 160]]], dots: [[168, 94]] },
    { net: 'sum', lines: [[[250, 104], [326, 104]]], dots: [] },
    { net: 'c1', lines: [[[160, 228], [316, 228]]], dots: [] },
    { net: 'c2', lines: [[[250, 170], [290, 170], [290, 208], [316, 208]]], dots: [] },
    { net: 'cout', lines: [[[360, 218], [410, 218]]], dots: [] },
  ],
};
// --- the same bit before it is optimised (Synthesis shows the three steps a tool takes: translate, optimise, map).
// Translated as it stands, the sum and the carry are each worked out on their own from p, q and cin:
// sum = p ^ q ^ cin, cout = p & q | (p ^ q) & cin. So p ^ q is built twice, in gates that are not yet any library's.
// Optimising shares it: the second one, x3, goes and a2 takes n1 instead. What is left is NETLIST, gate for gate,
// and mapping gives each gate a cell of the library.
export const GENERIC = {
  ...NETLIST,
  cells: [
    ...NETLIST.cells.map(c => (c.id === 'a2' ? { ...c, pins: { ...c.pins, A: 'n2' } } : c)),
    { id: 'x3', type: 'XOR2', pins: { A: 'p', B: 'q', Y: 'n2' } },
  ],
};
// its drawing: SCHEMATIC with x3 in the gap under x1, a line to it from p and from q, and its output taken to a2
const also = (net, lines, dots) => { const w = SCHEMATIC.wires.find(w => w.net === net); return { net, lines: [...w.lines, ...lines], dots: [...w.dots, ...dots] }; };
export const GENERIC_SCHEMATIC = {
  cells: { ...SCHEMATIC.cells, x3: gate('XOR2', 116, 174) },
  ports: SCHEMATIC.ports,
  wires: [
    ...SCHEMATIC.wires.filter(w => !['p', 'q', 'n1'].includes(w.net)),
    also('p', [[[80, 164], [116, 164]]], [[80, 164]]),
    also('q', [[[96, 184], [116, 184]]], [[96, 184]]),
    { net: 'n1', lines: [[[160, 94], [206, 94]]], dots: [] },   // to x2 only: no branch down to a2 yet
    { net: 'n2', lines: [[[160, 174], [168, 174], [168, 160], [206, 160]]], dots: [] },
  ],
};

// What is wrong with a gate drawing, as sentences; none if it draws the netlist and nothing else. Every end of a line
// is on a pin or port of its own net or on another line of it (with a dot); every pin and port is reached; lines of
// two nets may cross but never touch; no line runs through a gate.
export function schematicProblems(S = SCHEMATIC, N = NETLIST) {
  const out = [], T = terminals(N);
  const spot = t => (t.port ? S.ports[t.port] : S.cells[t.cell]?.pins[t.pin]), name = t => (t.port ? `port ${t.port}` : `${t.cell}.${t.pin}`);
  const segs = w => w.lines.flatMap(l => l.slice(1).map((p, i) => [l[i], p]));
  const ends = w => w.lines.flatMap((l, i) => [[l[0], i], [l.at(-1), i]]);
  const onLine = (p, l) => l.slice(1).some((q, k) => on(p, [l[k], q]) && (upright([l[k], q]) ? p[0] === q[0] : p[1] === q[1]));
  const branch = (w, e, i) => w.lines.some((l, j) => j !== i && onLine(e, l));
  const every = Object.entries(T).flatMap(([net, ts]) => ts.map(t => ({ net, t, at: spot(t) })));
  for (const c of N.cells) if (!S.cells[c.id]) out.push(`${c.id}: not drawn`);
  for (const w of S.wires) if (!T[w.net]) out.push(`${w.net}: not a net of the design`);
  for (const net of Object.keys(T)) {
    const w = S.wires.find(w => w.net === net);
    if (!w) { out.push(`${net}: no wire`); continue; }
    for (const [a, b] of segs(w)) if ((a[0] !== b[0]) === (a[1] !== b[1])) out.push(`${net}: the line from ${a} to ${b} is slanted or has no length`);
    for (const [e, i] of ends(w)) {
      const mine = T[net].some(t => same(spot(t), e)), theirs = every.find(x => x.net !== net && same(x.at, e)), joins = branch(w, e, i);
      if (theirs) out.push(`${net}: drawn onto ${name(theirs.t)}, which is ${theirs.net}`);
      if (joins && !w.dots.some(d => same(d, e))) out.push(`${net}: the branch at ${e} has no dot`);
      if (!mine && !joins) out.push(`${net}: the end at ${e} is loose`);
    }
    for (const d of w.dots) if (!ends(w).some(([e, i]) => same(e, d) && branch(w, e, i))) out.push(`${net}: the dot at ${d} marks no branch`);
    for (const t of T[net]) if (!ends(w).some(([e]) => same(e, spot(t)))) out.push(`${net}: ${name(t)} is not reached`);
    if (pieces(w.lines.length, (i, j) => [w.lines[i][0], w.lines[i].at(-1)].some(e => onLine(e, w.lines[j])) || [w.lines[j][0], w.lines[j].at(-1)].some(e => onLine(e, w.lines[i]))) > 1) out.push(`${net}: in pieces`);
    for (const s of segs(w)) for (const [id, c] of Object.entries(S.cells)) {
      const [x0, x1] = [Math.min(s[0][0], s[1][0]), Math.max(s[0][0], s[1][0])], [y0, y1] = [Math.min(s[0][1], s[1][1]), Math.max(s[0][1], s[1][1])];
      if (x1 > c.x && x0 < c.x + c.w && y1 > c.y && y0 < c.y + c.h) out.push(`${net}: runs through ${id}`);
    }
  }
  const drawn = S.wires.filter(w => T[w.net]);
  drawn.forEach((a, i) => drawn.slice(i + 1).forEach(b => {
    if (segs(a).some(s => segs(b).some(t => meet(s, t) === 'touch'))) out.push(`${a.net} touches ${b.net}`);
    for (const [x, y] of [[a, b], [b, a]]) if (x.dots.some(d => segs(y).some(s => on(d, s)))) out.push(`${x.net}: a dot on ${y.net}`);
  }));
  return out;
}

// --- the layout (Place & Route, Sign-off): the same six cells in two rows, side by side as cells are placed, and wired
// through the channel between the rows. M1 runs across, in the channel; M2 runs up and down, from the pins; a via
// wherever the two meet, and on each pin. A pin of the upper row stands over the lower row's pin of the same input,
// so one riser takes both.
const TRACK = [124, 138, 152, 166, 180];   // the channel's five tracks, top to bottom
const PIN = [88, 216];                     // where each row's pins are: towards the channel, clear of the power rail
const SPAN = [52, 346];                    // where each row starts and ends
const trunk = (y, x0, x1) => ({ layer: 'M1', x0, y0: y, x1, y1: y });
const riser = (x, row, y) => ({ layer: 'M2', x0: x, y0: PIN[row], x1: x, y1: y });
// a net on one track: its trunk from x0 to x1, and a riser to it from each pin, [x, row]
const route = (net, y, x0, x1, pins) => ({
  net, segs: [trunk(y, x0, x1), ...pins.map(([x, row]) => riser(x, row, y))],
  vias: [...pins.map(([x, row]) => ({ x, y: PIN[row] })), ...[...new Set(pins.map(([x]) => x))].map(x => ({ x, y }))],
});
export const LAYOUT = {
  space: 10,                               // shapes of two nets on one layer keep this far apart
  span: SPAN,                              // each row is filled from end to end: cells abut, a filler takes what is left
  // the lower row is flipped, as rows are: its ground rail faces the channel too
  rows: [{ y: 46, h: 64, pin: PIN[0], rails: ['VDD', 'VSS'] }, { y: 194, h: 64, pin: PIN[1], rails: ['VSS', 'VDD'] }],
  rail: 6,                                 // each row's two power rails, along its top and bottom edge: M1, as the pins are
  pad: 10,                                 // a pin's size
  cells: [
    { id: 'x1', row: 0, x: 52, w: 84, pins: { A: 66, B: 94, Y: 122 } },
    { id: 'x2', row: 0, x: 136, w: 84, pins: { A: 150, B: 178, Y: 206 } },
    { id: 'ff', row: 0, x: 220, w: 126, pins: { D: 234, CK: 276, Q: 332 } },
    { id: 'a1', row: 1, x: 52, w: 84, pins: { A: 66, B: 94, Y: 122 } },
    { id: 'a2', row: 1, x: 136, w: 84, pins: { A: 150, B: 178, Y: 206 } },
    { id: 'o1', row: 1, x: 220, w: 84, pins: { A: 234, B: 262, Y: 290 } },
  ],
  fill: [{ row: 1, x: 304, w: 42 }],       // filler: no logic in it
  ports: [{ net: 'clk', x: 50, y: TRACK[0] }, { net: 'p', x: 50, y: TRACK[2] }, { net: 'cin', x: 50, y: TRACK[4] }, { net: 'q', x: 352, y: TRACK[1] }, { net: 'cout', x: 352, y: TRACK[3] }],
  routes: [
    route('clk', TRACK[0], 50, 276, [[276, 0]]),
    route('q', TRACK[1], 94, 352, [[94, 0], [94, 1], [332, 0]]),
    route('p', TRACK[2], 50, 66, [[66, 0], [66, 1]]),
    route('n1', TRACK[2], 122, 150, [[122, 0], [150, 0], [150, 1]]),
    route('sum', TRACK[2], 206, 234, [[206, 0], [234, 0]]),
    route('c1', TRACK[3], 122, 262, [[122, 1], [262, 1]]),
    route('cout', TRACK[3], 290, 352, [[290, 1]]),
    route('cin', TRACK[4], 50, 178, [[178, 0], [178, 1]]),
    route('c2', TRACK[4], 206, 234, [[206, 1], [234, 1]]),
  ],
};
export function pinAt(cellId, pin, L = LAYOUT) {
  const c = L.cells.find(c => c.id === cellId);
  return c && c.pins[pin] !== undefined ? { x: c.pins[pin], y: L.rows[c.row].pin } : undefined;
}
// What is wrong with a layout, as sentences; none if it places the netlist's cells and wires its nets and nothing else.
export function layoutProblems(L = LAYOUT, N = NETLIST) {
  const out = [], T = terminals(N);
  const seg = s => [[s.x0, s.y0], [s.x1, s.y1]], at = p => (p ? [p.x, p.y] : undefined);
  const spot = t => at(t.port ? L.ports.find(p => p.net === t.port) : pinAt(t.cell, t.pin, L)), name = t => (t.port ? 'its port' : `${t.cell}.${t.pin}`);
  for (const c of N.cells) if (!L.cells.some(p => p.id === c.id)) out.push(`${c.id}: not placed`);
  for (const a of L.cells) {
    if (Object.values(a.pins).some(x => x <= a.x || x >= a.x + a.w)) out.push(`${a.id}: a pin outside the cell`);
    for (const b of L.cells) if (a.id < b.id && a.row === b.row && a.x < b.x + b.w && b.x < a.x + a.w) out.push(`${a.id} overlaps ${b.id}`);
  }
  // a pin is M1, and so is a power rail: they keep apart as any two nets on a layer do
  for (const c of L.cells) {
    const r = L.rows[c.row], lo = r.pin - L.pad / 2, hi = r.pin + L.pad / 2;
    if (lo < r.y + L.rail + L.space || hi > r.y + r.h - L.rail - L.space) out.push(`${c.id}: its pins touch a power rail`);
  }
  // a row is whole: its cells and fillers stand side by side from one end of it to the other
  L.rows.forEach((r, i) => {
    let x = L.span[0];
    for (const c of [...L.cells, ...L.fill].filter(c => c.row === i).sort((a, b) => a.x - b.x)) { if (c.x !== x) out.push(`row ${i}: a gap or an overlap at ${Math.min(x, c.x)}`); x = c.x + c.w; }
    if (x !== L.span[1]) out.push(`row ${i}: ends at ${x}`);
  });
  for (const r of L.routes) if (!T[r.net]) out.push(`${r.net}: not a net of the design`);
  for (const net of Object.keys(T)) {
    const r = L.routes.find(r => r.net === net);
    if (!r) { out.push(`${net}: no route`); continue; }
    const via = p => r.vias.some(v => same(at(v), p)), pins = T[net].filter(t => !t.port).map(spot), port = at(L.ports.find(p => p.net === net));
    for (const s of r.segs) {
      if (s.layer === 'M1' ? s.y0 !== s.y1 || s.x0 === s.x1 : s.x0 !== s.x1 || s.y0 === s.y1) { out.push(`${net}: ${s.layer} runs the wrong way`); continue; }
      if (s.layer === 'M1' && L.rows.some(w => s.y0 >= w.y && s.y0 <= w.y + w.h)) out.push(`${net}: M1 runs over a row of cells`);
      for (const e of seg(s)) {
        const onPin = s.layer === 'M2' && pins.some(p => same(p, e)), onPort = s.layer === 'M1' && same(port, e);
        const met = r.segs.filter(t => t !== s && on(e, seg(t)) && meet(seg(s), seg(t)));
        if ((onPin || met.some(t => t.layer !== s.layer)) && !via(e)) out.push(`${net}: no via at ${e}, where ${onPin ? 'M2 lands on the pin' : 'M2 meets M1'}`);
        if (!onPin && !onPort && !met.length) out.push(`${net}: ${s.layer} end at ${e} dangles`);
      }
    }
    for (const v of r.vias) {
      const p = at(v), up = r.segs.some(s => s.layer === 'M2' && on(p, seg(s))), down = pins.some(q => same(q, p)) || r.segs.some(s => s.layer === 'M1' && on(p, seg(s)));
      if (!up || !down) out.push(`${net}: the via at ${p} joins nothing`);
    }
    for (const t of T[net]) if (!r.segs.some(s => s.layer === (t.port ? 'M1' : 'M2') && seg(s).some(e => same(e, spot(t))))) out.push(`${net}: ${name(t)} is not reached`);
    if (pieces(r.segs.length, (i, j) => { const a = r.segs[i], b = r.segs[j]; return !!meet(seg(a), seg(b)) && (a.layer === b.layer || r.vias.some(v => on(at(v), seg(a)) && on(at(v), seg(b)))); }) > 1) out.push(`${net}: in pieces`);
  }
  const known = L.routes.filter(r => T[r.net]);
  known.forEach((a, i) => known.slice(i + 1).forEach(b => {
    for (const layer of ['M1', 'M2']) {
      const k = layer === 'M1' ? 1 : 0, o = 1 - k, lo = s => Math.min(s[0][o], s[1][o]), hi = s => Math.max(s[0][o], s[1][o]);
      const near = (s, t) => Math.abs(s[0][k] - t[0][k]) < L.space && lo(s) < hi(t) + L.space && lo(t) < hi(s) + L.space;
      if (a.segs.some(s => s.layer === layer && b.segs.some(t => t.layer === layer && near(seg(s), seg(t))))) out.push(`${a.net} and ${b.net} touch on ${layer}`);
    }
    for (const [x, y] of [[a, b], [b, a]]) if (x.vias.some(v => y.segs.some(s => on(at(v), seg(s))))) out.push(`${x.net}: a via on ${y.net}`);
  }));
  return out;
}

// --- the rest ------------------------------------------------------------------------------------------------------------
export const METAL = { M1: '#5f8fc9', M2: '#a9629c' };   // the two routing layers' colours, in the picture and on the platform
export const CHECKS = ['TIMING', 'DRC', 'LVS', 'IR'];   // what sign-off ticks off. No figures: none have been computed
export const GEN = [8, 16, 32];                         // the widths the generator makes the same unit in
export const FONT_MIN = 24;                             // the smallest lettering in a picture: 12 px on a desktop

// A march test part way through its ascending pass, "read 0, write 1" at each address: the cells behind the pointer
// have been read and now hold 1, the rest still hold 0; a faulty cell is known only once the pointer has passed it.
export const MARCH = { cells: 32, ptr: 13, bad: 5 };   // the moment the picture and the station show
export const march = (n, ptr, bad) => Array.from({ length: n }, (_, i) => (i < ptr ? (i === bad ? 'bad' : '1') : '0'));

// The dies on a wafer of this radius: the middle of each, on a grid of `pitch`, only those that lie wholly on the wafer.
export function dies(radius, pitch) {
  const out = [], n = Math.ceil(radius / pitch), h = pitch / 2;
  for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
    const x = (i + 0.5) * pitch, y = (j + 0.5) * pitch;
    if (Math.hypot(Math.abs(x) + h, Math.abs(y) + h) <= radius) out.push({ x, y });
  }
  return out;
}
