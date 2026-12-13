// What the walker thinks of at each stop is one small design, a multiply-accumulate unit, and every picture of it is
// drawn from data that is checked here: the code against the file a real tool has read, the numbers against a model,
// the gates against a truth table, the wires against the netlist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../site/src/lib/thought.js';
import { BUBBLE, SIGN } from '../../site/src/lib/bubble.js';
import { stageById } from '../../site/src/lib/content.js';
import { deltaE76 } from './color.js';

const sv = readFileSync('tests/fixtures/mac.sv', 'utf8').split('\n').filter(l => l.trim());

test('the code in the bubble is, to the letter, the block of the module a real tool has checked', () => {
  assert.match(sv[0] + sv[1] + sv[2], /Verilator 5\.\d+.*--lint-only -Wall.*clean/);
  assert.deepEqual(T.MAC_SV, sv.filter(l => !l.startsWith('//')));
  assert.equal(T.MAC_SV[0], 'module mac #(parameter int W = 8) (');
  assert.equal(T.MAC_SV.at(-1), 'endmodule');
  assert.equal(T.RTL_LINES.length, 4);
  const at = T.RTL_LINES.map(l => T.MAC_SV.indexOf('  ' + l));
  assert.ok(at.every(i => i >= 0), 'each line of the bubble is a line of the module');
  assert.deepEqual(at, at.map((_, i) => at[0] + i), 'in the same order, with nothing left out between them');
  assert.match(T.RTL_LINES[0], /^always_ff @\(posedge clk\)$/);
});

test('the numbers on the waveform are what the module computes', () => {
  assert.deepEqual(T.STIMULUS, [[1, 3, 4], [1, 2, 5], [0, 7, 7], [1, 1, 6]]);
  let acc = 0; const model = T.STIMULUS.map(([en, a, b]) => (acc += en ? a * b : 0));
  assert.deepEqual(T.wave().map(c => c.acc), model);
  assert.deepEqual(model, [12, 22, 22, 28]);                      // and what the simulation of mac.sv printed
  assert.deepEqual(T.wave().map(c => [c.en, c.a, c.b]), T.STIMULUS);
  assert.match(sv.join('\n'), /acc = 12, 22, 22, 28/);
});

test('the gates are one bit of the adder and its flip-flop: every net has one driver and no pin is left open', () => {
  const { inputs, outputs, cells } = T.NETLIST;
  const count = t => cells.filter(c => c.type === t).length;
  assert.deepEqual([cells.length, count('XOR2'), count('AND2'), count('OR2'), count('DFF')], [6, 2, 2, 1, 1]);
  const out = c => (c.type === 'DFF' ? c.pins.Q : c.pins.Y), ins = c => (c.type === 'DFF' ? [c.pins.D, c.pins.CK] : [c.pins.A, c.pins.B]);
  const drivers = [...inputs, ...cells.map(out)], nets = new Set([...drivers, ...cells.flatMap(ins)]);
  assert.equal(nets.size, 9);
  assert.equal(new Set(drivers).size, drivers.length, 'no net has two drivers');
  for (const n of nets) assert.ok(drivers.includes(n), `${n} has a driver`);
  for (const c of cells) for (const n of ins(c)) assert.ok(n, `${c.id} has an open pin`);
  for (const n of nets) assert.ok(cells.some(c => ins(c).includes(n)) || outputs.includes(n), `${n} goes somewhere`);
  const ff = cells.find(c => c.type === 'DFF');
  assert.deepEqual([ff.pins.D, ff.pins.CK, ff.pins.Q], ['sum', 'clk', 'q']);   // the sum is registered; the register feeds the adder
  for (const p of [0, 1]) for (const q of [0, 1]) for (const cin of [0, 1]) {
    const r = T.evalAdder({ p, q, cin });
    assert.deepEqual([r.sum, r.cout], [(p + q + cin) & 1, (p + q + cin) >> 1], `${p}+${q}+${cin}`);
  }
});

// 2026-12-12: Synthesis shows the tool's three steps, so the bit also exists as it is before it is optimised.
test('before it is optimised the bit has one gate more, p ^ q built twice, and computes the same sums; its drawing wires it', () => {
  const G = T.GENERIC, S = T.GENERIC_SCHEMATIC, ids = c => c.map(x => x.id);
  assert.deepEqual(ids(G.cells), [...ids(T.NETLIST.cells), 'x3'], 'the netlist\'s gates, in its order, and x3');
  const x1 = G.cells.find(c => c.id === 'x1'), x3 = G.cells.find(c => c.id === 'x3');
  assert.deepEqual([x3.type, x3.pins.A, x3.pins.B], [x1.type, x1.pins.A, x1.pins.B], 'x3 is x1 over again');
  // optimising is one change: a2 takes x1's output and x3 goes
  const shared = { ...G, cells: G.cells.filter(c => c !== x3).map(c => (c.id === 'a2' ? { ...c, pins: { ...c.pins, A: x1.pins.Y } } : c)) };
  assert.deepEqual(shared, T.NETLIST);
  for (const p of [0, 1]) for (const q of [0, 1]) for (const cin of [0, 1]) {
    assert.deepEqual(T.evalAdder({ p, q, cin }, G), T.evalAdder({ p, q, cin }), `${p}+${q}+${cin}`);
    assert.deepEqual(T.evalAdder({ p, q, cin }, G), { sum: (p + q + cin) & 1, cout: (p + q + cin) >> 1 });
  }
  assert.deepEqual(T.schematicProblems(S, G), []);
  // a gate both drawings have stands in one place, so mapping can set a cell down on it
  for (const [id, c] of Object.entries(T.SCHEMATIC.cells)) assert.deepEqual(S.cells[id], c, id);
  assert.match(T.schematicProblems(T.SCHEMATIC, G).join('; '), /x3: not drawn/);
});

test('the layout places those six cells and wires those nets: nothing dangles, layers change at a via, nets do not touch', () => {
  const { cells, routes, rows } = T.LAYOUT;
  assert.deepEqual(cells.map(c => c.id).sort(), T.NETLIST.cells.map(c => c.id).sort());
  assert.equal(rows.length, 2);
  // two metal layers, as in a channel between two rows of cells: M1 runs across, M2 runs up and down
  for (const r of routes) for (const s of r.segs) assert.ok(s.layer === 'M1' ? s.y0 === s.y1 : s.layer === 'M2' && s.x0 === s.x1, `${r.net}: ${s.layer}`);
  for (const a of cells) for (const b of cells) if (a !== b && a.row === b.row) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.id} overlaps ${b.id}`);
  assert.deepEqual(T.pinAt('ff', 'D'), { x: cells.find(c => c.id === 'ff').pins.D, y: rows[0].pin });
  assert.deepEqual(T.layoutProblems(), []);
  // and the check is a real one: each kind of mistake is caught
  const broken = edit => { const L = structuredClone(T.LAYOUT); edit(L); return T.layoutProblems(L).join('; '); };
  const route = (L, net) => L.routes.find(r => r.net === net), trunk = (L, net) => route(L, net).segs.find(s => s.layer === 'M1');
  assert.match(broken(L => { trunk(L, 'cout').x1 -= 30; }), /cout: M1 end at [\d,]+ dangles/);
  assert.match(broken(L => { route(L, 'sum').vias.pop(); }), /sum: no via/);
  assert.match(broken(L => { trunk(L, 'c2').y0 = trunk(L, 'c2').y1 = trunk(L, 'c1').y0; }), /c1 and c2 touch on M1|c2 and c1 touch on M1/);
  assert.match(broken(L => { trunk(L, 'cin').y0 = trunk(L, 'cin').y1 = trunk(L, 'clk').y0; }), /cin and clk touch on M1|clk and cin touch on M1/);
  assert.match(broken(L => { L.routes = L.routes.filter(r => r.net !== 'n1'); }), /n1: no route/);
  assert.match(broken(L => { const s = route(L, 'q').segs.find(s => s.layer === 'M2'); s.x0 = s.x1 = s.x0 + 14; }), /q: /);
  assert.match(broken(L => { trunk(L, 'p').y0 = trunk(L, 'p').y1 = rows[0].y + 20; }), /p: M1 runs over a row of cells/);
});

test('the layout is placed as cells are: no pin on a power rail, each row filled from end to end, every wire that leaves it named', () => {
  const L = T.LAYOUT, placed = i => [...L.cells, ...(L.fill ?? [])].filter(c => c.row === i).sort((a, b) => a.x - b.x);
  // a pin and a power rail are both M1: they keep apart as two nets on a layer do
  for (const c of L.cells) {
    const r = L.rows[c.row];
    assert.ok(r.pin - L.pad / 2 >= r.y + L.rail + L.space && r.pin + L.pad / 2 <= r.y + r.h - L.rail - L.space, `${c.id}: its pins stand clear of the rails`);
  }
  L.rows.forEach((r, i) => {
    const row = placed(i);
    assert.equal(row[0].x, L.span[0], `row ${i} starts where the rows start`);
    row.slice(1).forEach((c, k) => assert.equal(c.x, row[k].x + row[k].w, `row ${i}: no gap before ${c.id ?? 'the filler'}`));
    assert.equal(row.at(-1).x + row.at(-1).w, L.span[1], `row ${i} ends where the rows end`);
    assert.deepEqual([...r.rails].sort(), ['VDD', 'VSS']);
  });
  assert.equal(L.rows[0].rails[1], L.rows[1].rails[0], 'the lower row is flipped: the rails that face the channel are one supply');
  for (const c of L.cells.filter(c => c.id !== 'ff')) { const [a, b, y] = Object.values(c.pins); assert.equal(b - a, y - b, `${c.id}: its pins are evenly spaced`); }
  assert.deepEqual(L.ports.map(p => p.net).sort(), [...T.NETLIST.inputs, ...T.NETLIST.outputs].sort());
  // the legend's M2 is told from M1, and from the square beside the picture's title
  assert.ok(deltaE76(T.METAL.M2, stageById('pnr').color) > 25, 'M2 is not the colour of the title\'s square');
  assert.ok(deltaE76(T.METAL.M2, T.METAL.M1) > 25, 'M2 is not the colour of M1');
  // and the check catches each of these
  const broken = edit => { const B = structuredClone(L); edit(B); return T.layoutProblems(B).join('; '); };
  assert.match(broken(B => { B.rail = 14; }), /x1: its pins touch a power rail/);
  assert.match(broken(B => { B.fill = []; }), /row 1: ends at 304/);
  assert.match(broken(B => { B.cells.find(c => c.id === 'x2').w -= 14; }), /row 0: a gap or an overlap at 206/);
});

test('the march test has read and rewritten every cell behind its pointer, and knows of a fault only once it has been there', () => {
  const m = T.march(32, 13, 5);
  assert.equal(m.length, 32);
  m.forEach((c, i) => assert.equal(c, i === 5 ? 'bad' : i < 13 ? '1' : '0', `cell ${i}`));
  assert.equal(T.march(32, 13, 20)[20], '0', 'a cell it has not reached is not yet known to be bad');
  assert.deepEqual(T.march(4, 0, 2), ['0', '0', '0', '0']);
});

test('the wafer carries whole dies only', () => {
  const d = T.dies(100, 22);
  assert.ok(d.length > 30);
  for (const { x, y } of d) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) assert.ok(Math.hypot(x + sx * 11, y + sy * 11) <= 100, `die at ${x},${y}`);
  const key = ({ x, y }) => `${x},${y}`, set = new Set(d.map(key));
  for (const { x, y } of d) { assert.ok(set.has(key({ x: -x, y })), 'left and right alike'); assert.ok(set.has(key({ x, y: -y })), 'top and bottom alike'); }
  // and none is left out that would fit
  assert.ok(!set.has(key({ x: 99, y: 11 })));
});

test('sign-off lists the four checks, the generator its three widths, and the lettering can be read', () => {
  assert.deepEqual(T.CHECKS, ['TIMING', 'DRC', 'LVS', 'IR']);
  assert.deepEqual(T.GEN, [8, 16, 32]);
  assert.equal(T.FONT_MIN, 24);
  assert.ok(T.FONT_MIN * SIGN.max / BUBBLE.w >= 12, `${(T.FONT_MIN * SIGN.max / BUBBLE.w).toFixed(2)} px on a desktop`);
});

test('the gate drawing wires those same nets: every pin is reached, a branch has its dot, and lines of two nets only ever cross', () => {
  const { cells, wires } = T.SCHEMATIC;
  assert.deepEqual(Object.keys(cells).sort(), T.NETLIST.cells.map(c => c.id).sort());
  assert.deepEqual(T.schematicProblems(), []);
  const broken = edit => { const S = structuredClone(T.SCHEMATIC); edit(S); return T.schematicProblems(S).join('; '); };
  const wire = (S, net) => S.wires.find(w => w.net === net);
  assert.match(broken(S => { wire(S, 'p').dots = []; }), /p: the branch at [\d,]+ has no dot/);
  assert.match(broken(S => { wire(S, 'sum').lines[0][1][0] -= 10; }), /sum: the end at [\d,]+ is loose/);
  assert.match(broken(S => { S.wires = S.wires.filter(w => w.net !== 'c2'); }), /c2: no wire/);
  // a line of one net laid along a line of another
  assert.match(broken(S => { wire(S, 'cout').lines[0] = [[360, 218], [360, 228], [300, 228]]; }), /c1 touches cout|cout touches c1/);
  // two outputs on one pin, the mistake the old picture made: c1 drawn onto the pin c2 ends at
  assert.match(broken(S => { const l = wire(S, 'c1').lines[0]; l[l.length - 1] = [...S.cells.o1.pins.A]; }), /c1: drawn onto o1\.A, which is c2/);
});

// --- the pictures: drawn through a stand-in for the canvas that notes the lettering and lets the rest go by -------------
const { drawThought } = await import('../../site/src/world/textures.js');
const STAGES = { arch: 'BLOCK DIAGRAM', rtl: 'RTL', verif: 'WAVEFORM', syn: 'ONE BIT OF THE ADDER', pnr: 'LAYOUT', signoff: 'SIGN-OFF', tapeout: 'WAFER', auto: 'GENERATOR', bist: 'MARCH TEST', fpga: 'FPGA' };
function drawn(id) {
  const texts = [], fonts = [], state = { font: '10px sans-serif', textAlign: 'left' };
  const size = () => parseFloat(/([\d.]+)px/.exec(state.font)[1]);
  const g = new Proxy(state, {
    get: (t, k) => (k === 'measureText' ? s => ({ width: s.length * size() * 0.6 })
      : k === 'fillText' ? (s, x, y) => { const w = s.length * size() * 0.6; texts.push({ s, y, size: size(), x: t.textAlign === 'center' ? x - w / 2 : t.textAlign === 'right' ? x - w : x, w }); }
        : k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; if (k === 'font') fonts.push(v); return true; },
  });
  drawThought(id, g);
  return { texts, fonts, said: texts.map(t => t.s) };
}

test('every picture has its title, letters at the readable size or larger, and keeps its lettering inside the picture', () => {
  for (const [id, title] of Object.entries(STAGES)) {
    const { texts, fonts } = drawn(id);
    assert.equal(texts[0].s, title, id);
    for (const f of fonts) { assert.ok(parseFloat(/([\d.]+)px/.exec(f)[1]) >= T.FONT_MIN, `${id}: ${f}`); assert.match(f, /"IBM Plex Mono", monospace$/, id); }
    for (const t of texts) {
      assert.ok(t.x >= 0 && t.x + t.w <= 420, `${id}: "${t.s}" runs from ${t.x} to ${t.x + t.w}`);
      assert.ok(t.y - t.size * 0.72 >= 0 && t.y <= 270, `${id}: "${t.s}" sits at ${t.y}`);
    }
    // and no two pieces of lettering lie over each other
    texts.forEach((a, i) => texts.slice(i + 1).forEach(b => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y - a.size * 0.72 >= b.y || b.y - b.size * 0.72 >= a.y, `${id}: "${a.s}" over "${b.s}"`)));
  }
});

test('the code picture reads, line for line, as the block in the module', () => {
  const { texts } = drawn('rtl'), rows = new Map();
  for (const t of texts.slice(1)) rows.set(t.y, [...(rows.get(t.y) ?? []), t]);
  const lines = [...rows.keys()].sort((a, b) => a - b).map(y => rows.get(y).sort((a, b) => a.x - b.x).map(t => t.s).join(''));
  assert.deepEqual(lines, T.RTL_LINES);
  // each piece starts where the one before it ended, so the spacing is the code's own
  for (const row of rows.values()) row.sort((a, b) => a.x - b.x).forEach((t, i) => { if (i) assert.ok(Math.abs(t.x - (row[i - 1].x + row[i - 1].w)) < 0.01, t.s); });
});

test('the waveform shows the values the module computes and the products it was given, and no other number', () => {
  const { said } = drawn('verif'), w = T.wave();
  for (const s of ['clk', 'en', 'a·b', 'acc']) assert.ok(said.includes(s), s);
  for (const { a, b, acc } of w) { assert.ok(said.includes(String(acc)), `acc ${acc}`); assert.ok(said.includes(`${a}·${b}`), `${a}·${b}`); }
  const allowed = new Set(['WAVEFORM', 'clk', 'en', 'a·b', 'acc', '0', ...w.flatMap(({ a, b, acc }) => [String(acc), `${a}·${b}`])]);
  for (const s of said) assert.ok(allowed.has(s), `"${s}"`);
  // 22 holds through the cycle with en low: it is written once, not twice
  assert.equal(said.filter(s => s === '22').length, 1);
});

test('the gate picture names the ports of the netlist, and sign-off its four checks with no figure beside them', () => {
  assert.deepEqual(drawn('syn').said.slice(1).sort(), [...T.NETLIST.inputs, ...T.NETLIST.outputs].sort());
  const { said } = drawn('signoff');
  assert.deepEqual(said.slice(1), T.CHECKS);
  for (const s of said) assert.doesNotMatch(s, /\d/);
  // the layout names its cells, its two metals, each row's two rails, and the wires that leave it: the netlist's ports
  assert.deepEqual(drawn('pnr').said.slice(1).sort(), ['AND', 'AND', 'DFF', 'M1', 'M2', 'OR', 'XOR', 'XOR', ...T.LAYOUT.rows.flatMap(r => r.rails), ...T.NETLIST.inputs, ...T.NETLIST.outputs].sort());
});

test('the generator shows its three widths, the march test its cells as they stand, the board the last value in binary', () => {
  for (const n of T.GEN) assert.ok(drawn('auto').said.includes(String(n)), `W = ${n}`);
  const cells = T.march(T.MARCH.cells, T.MARCH.ptr, T.MARCH.bad), { said } = drawn('bist');
  for (const bit of ['1', '0']) assert.equal(said.filter(s => s === bit).length, cells.filter(c => c === bit).length, bit);
  assert.ok(said.includes('(r0,w1)'));
  assert.ok(drawn('fpga').said.includes(`acc = ${T.wave().at(-1).acc}`));
});

// --- the stations that show the same unit: what they put up comes from this file's data, not from copies of it ---------
test("the RTL station's screen shows the module itself, and colours every keyword in it", async () => {
  const { CODE, KEYWORDS } = await import('../../site/src/world/stations/rtl.js');
  assert.equal(CODE, T.MAC_SV);
  const words = new Set(T.MAC_SV.join(' ').match(/[a-z_]+/g));
  for (const k of ['module', 'parameter', 'int', 'input', 'output', 'logic', 'signed', 'always_ff', 'posedge', 'if', 'else', 'endmodule']) {
    assert.ok(words.has(k), `${k} is in the module`);
    assert.ok(KEYWORDS.includes(k), `${k} is coloured`);
  }
  for (const k of KEYWORDS) assert.ok(words.has(k), `${k} is coloured, and is in the module`);
});

test("the Verification station's wall shows the simulation; when a vector is caught, one beat of acc is one short", async () => {
  const { waveRows, CAUGHT } = await import('../../site/src/world/stations/verif.js');
  const w = T.wave();
  for (const state of ['run', 'bad', 'fixed']) {
    assert.deepEqual(waveRows(state).en, w.map(c => c.en));
    assert.deepEqual(waveRows(state).ab, w.map(c => `${c.a}·${c.b}`));
  }
  assert.deepEqual(waveRows('fixed').acc, w.map(c => c.acc));
  const bad = waveRows('bad').acc, off = bad.map((v, i) => v - w[i].acc);
  assert.deepEqual(off, w.map((_, i) => (i === CAUGHT ? -1 : 0)));
  assert.equal(w[CAUGHT].en, 1, 'the beat that goes wrong is one the unit takes');
});

test("the FPGA station's lamps are acc in binary, most significant first", async () => {
  const { bitsOf } = await import('../../site/src/world/stations/fpga.js');
  assert.deepEqual(bitsOf(T.wave().at(-1).acc), [1, 1, 1, 0, 0]);
  assert.deepEqual(bitsOf(0), [0, 0, 0, 0, 0]);
  for (const c of T.wave()) assert.equal(parseInt(bitsOf(c.acc).join(''), 2), c.acc);
});
