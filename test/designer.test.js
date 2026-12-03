const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/js/designer-core.js');
const prices = require('../src/js/designer-prices.js');

test('splitLength: whole panels', () => {
  const s = core.splitLength(2400);
  assert.deepStrictEqual(s.pieces.map(p => [p.type, p.width]), [['standard', 1200], ['standard', 1200]]);
});
test('splitLength: remainder >= 300 becomes one bespoke panel', () => {
  const s = core.splitLength(3100);
  assert.deepStrictEqual(s.pieces.map(p => [p.type, p.width]), [['standard', 1200], ['standard', 1200], ['bespoke', 700]]);
});
test('splitLength: remainder < 300 becomes a timber infill strip', () => {
  const s = core.splitLength(2500);
  assert.deepStrictEqual(s.pieces.map(p => [p.type, p.width]), [['standard', 1200], ['standard', 1200], ['infill', 100]]);
});
test('splitLength: a 600 remainder is a standard half panel', () => {
  assert.deepStrictEqual(core.splitLength(600).pieces.map(p => [p.type, p.width]), [['half', 600]]);
  assert.deepStrictEqual(core.splitLength(3000).pieces.map(p => p.type), ['standard', 'standard', 'half']);
});
test('clampSize keeps sizes in range and rounds to 10 mm', () => {
  assert.strictEqual(core.clampSize(200, 'width'), 600);
  assert.strictEqual(core.clampSize(99999, 'depth'), 3600);
  assert.strictEqual(core.clampSize(3104, 'width'), 3100);
});
test('countPanels: lean-to 2400 x 1200 with door on front', () => {
  const c = core.countPanels({ building: 'lean-to', width: 2400, depth: 1200, door: 'front' });
  assert.strictEqual(c.wall, 3);
  assert.strictEqual(c.door, 1);
  assert.strictEqual(c.roof, 2);
  assert.strictEqual(c.infill, 0);
  assert.strictEqual(c.bespoke, 0);
});
test('countPanels: freestanding 3100 x 1200 has back wall and bespoke panels', () => {
  const c = core.countPanels({ building: 'freestanding', width: 3100, depth: 1200, door: 'front' });
  // front 3 + back 3 + sides 1 + 1 = 8 pieces, one is the door
  assert.strictEqual(c.wall + c.door, 8);
  assert.strictEqual(c.bespoke, 3); // front, back, and roof row
  assert.strictEqual(c.roof, 3);
});
test('countPanels: pitched roof splits at the ridge', () => {
  const c = core.countPanels({ building: 'pitched', width: 2400, depth: 2400, door: 'front' });
  assert.strictEqual(c.roof, 4); // 2 across x 2 slopes
});
test('estimate: every mesh panel priced as a full panel, extras on top', () => {
  const d = { product: 'catio', building: 'lean-to', width: 3100, depth: 1200, door: 'front',
              options: {}, extras: { shelves: 2 } };
  const e = core.estimate(d, prices);
  const p = prices.panels;
  const c = core.countPanels(d);
  const expectedPanels = c.wall * p.wall + c.door * p.door + c.roof * p.roof + c.infill * p.infill;
  const panelLine = e.lines.find(l => l.key === 'panels');
  assert.strictEqual(panelLine.amount, expectedPanels);
  assert.ok(e.lines.find(l => l.key === 'basic'));
  assert.ok(e.lines.find(l => l.key === 'fitting'));
  const shelves = e.lines.find(l => l.key === 'extra:shelves');
  assert.strictEqual(shelves.amount, 2 * prices.extras.find(x => x.key === 'shelves').price);
  assert.strictEqual(e.total, e.lines.reduce((s, l) => s + l.amount, 0));
});
test('estimate: aviary extras are ignored for a catio', () => {
  const e = core.estimate({ product: 'catio', building: 'lean-to', width: 2400, depth: 1200, door: 'front', options: {}, extras: { 'nest-box': 3 } }, prices);
  assert.ok(!e.lines.find(l => l.key === 'extra:nest-box'));
});
test('specText lists sizes and panels for the enquiry email', () => {
  const d = { product: 'catio', building: 'lean-to', width: 3100, depth: 1200, door: 'front', options: {}, extras: {} };
  const t = core.specText(d, core.estimate(d, prices), prices);
  assert.match(t, /3100 × 1200 mm/);
  assert.match(t, /bespoke/i);
});

test('sizeFit: multiples of 1200 are standard', () => {
  assert.strictEqual(core.sizeFit({ width: 2400, depth: 1200 }), 'standard');
});
test('sizeFit: multiples of 600 use a half panel', () => {
  assert.strictEqual(core.sizeFit({ width: 3000, depth: 1800 }), 'half');
});
test('sizeFit: anything else is bespoke', () => {
  assert.strictEqual(core.sizeFit({ width: 2000, depth: 1800 }), 'bespoke');
});
test('PRESETS: 6x8 ft is 2400 wide by 1800 deep', () => {
  const p = core.PRESETS.filter(x => x.feet === '6 × 8 ft')[0];
  assert.deepStrictEqual([p.width, p.depth], [2400, 1800]);
});

test('countPanels: half panels are counted, not bespoke', () => {
  const c = core.countPanels({ building: 'lean-to', width: 3000, depth: 1200, door: 'front' });
  assert.strictEqual(c.bespoke, 0);
  assert.ok(c.half > 0);
});
test('estimate: half panels use the half price', () => {
  const prices = { panels: { wall: 100, door: 150, roof: 100, half: 70, infill: 40 }, basic: 0, fitting: { base: 0, perPanel: 0 }, options: [], extras: [] };
  const e = core.estimate({ building: 'lean-to', product: 'catio', width: 600, depth: 1200, door: 'side' }, prices);
  const c = core.countPanels({ building: 'lean-to', width: 600, depth: 1200, door: 'side' });
  const expected = c.wall * 100 + c.door * 150 + c.roof * 100 + c.half * 70 + c.infill * 40;
  assert.strictEqual(e.lines[0].amount, expected);
  assert.ok(c.half > 0);
});
test('PRESETS: labels are metric first', () => {
  assert.match(core.PRESETS[2].label, /^2400 × 1800 mm/);
});

test('positions: against the house forces a lean-to; freestanding keeps pitched or mono-pitch', () => {
  assert.strictEqual(core.normalise({ position: 'wall', building: 'pitched', width: 2400, depth: 1200 }).building, 'lean-to');
  assert.strictEqual(core.normalise({ position: 'corner', building: 'freestanding', width: 2400, depth: 1200 }).building, 'lean-to');
  assert.strictEqual(core.normalise({ position: 'freestanding', building: 'lean-to', width: 2400, depth: 1200 }).building, 'pitched');
  assert.strictEqual(core.normalise({ position: 'freestanding', building: 'freestanding', width: 2400, depth: 1200 }).building, 'freestanding');
});
test('positions: corner has no left wall, and the door moves off it', () => {
  const d = core.normalise({ position: 'corner', building: 'lean-to', width: 2400, depth: 1200, door: 'left' });
  assert.deepStrictEqual(core.walls(d).map(w => w.side), ['front', 'right']);
  assert.strictEqual(d.door, 'front');
});
test('positions: window box is 600 deep, sits on the sill, and has no back', () => {
  const d = core.normalise({ position: 'window', building: 'pitched', width: 1800, depth: 2400 });
  assert.strictEqual(d.building, 'window-box');
  assert.strictEqual(d.depth, 600);
  assert.deepStrictEqual(core.walls(d).map(w => w.side), ['front', 'left', 'right']);
});
test('positions: corner is cheaper than against a wall (one less side)', () => {
  const wall = core.estimate(core.normalise({ position: 'wall', product: 'catio', width: 2400, depth: 1200 }), prices).total;
  const corner = core.estimate(core.normalise({ position: 'corner', product: 'catio', width: 2400, depth: 1200 }), prices).total;
  assert.ok(corner < wall);
});
test('window box has no door', () => {
  const c = core.countPanels(core.normalise({ position: 'window', width: 1200, depth: 600, door: 'front' }));
  assert.strictEqual(c.door, 0);
});
