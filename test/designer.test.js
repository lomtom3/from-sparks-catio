const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/js/designer-core.js');
const prices = require('../src/js/designer-prices.js');

const design = d => core.normalise(Object.assign({ product: 'catio', position: 'wall', building: 'lean-to', options: {}, extras: {} }, d));

test('panel module: 1200 mesh on 47 mm timber, at most 3/4 covered, gives 1224 and 624 mm panels', () => {
  assert.strictEqual(core.EDGE, 12);
  assert.strictEqual(core.MODULE, 1224);
  assert.strictEqual(core.HALF, 624);
});

test('splitLength: whole, half, bespoke and infill pieces', () => {
  assert.deepStrictEqual(core.splitLength(2448).pieces.map(p => p.type), ['standard', 'standard']);
  assert.deepStrictEqual(core.splitLength(3072).pieces.map(p => p.type), ['standard', 'standard', 'half']);
  assert.deepStrictEqual(core.splitLength(2000).pieces.map(p => [p.type, p.width]), [['standard', 1224], ['bespoke', 776]]);
  assert.deepStrictEqual(core.splitLength(1324).pieces.map(p => [p.type, p.width]), [['standard', 1224], ['infill', 100]]);
  assert.deepStrictEqual(core.splitLength(800).pieces.map(p => p.type), ['bespoke']);
});

test('standard sizes: length is whole panels; width adds the eaves frames it sits between', () => {
  const lean = design({ lengthStep: 2, widthStep: 1 });
  assert.strictEqual(lean.length, 2448);
  assert.strictEqual(lean.width, 1224 + 50);
  const free = design({ position: 'freestanding', building: 'pitched', lengthStep: 2, widthStep: 2 });
  assert.strictEqual(free.width, 2448 + 100);
  const opt = core.sizeOptions('lean-to', 'length')[2];
  assert.strictEqual(opt.nominal, 2400);
  assert.strictEqual(opt.value, 2448);
});

test('standard sizes give whole panels on every wall, so no bespoke panels', () => {
  [['wall', 'lean-to'], ['wall', 'gable'], ['freestanding', 'pitched'], ['freestanding', 'mono']].forEach(([position, building]) => {
    const d = design({ position, building, lengthStep: 3, widthStep: 2 });
    assert.strictEqual(core.countPanels(d).bespoke, 0, building);
    assert.strictEqual(core.countPanels(d).infill, 0, building);
  });
});

test('bespoke sizes are kept exactly and can need bespoke panels', () => {
  const d = design({ sizeMode: 'bespoke', length: 2000, width: 1500 });
  assert.strictEqual(d.length, 2000);
  assert.strictEqual(core.sizeFit(d), 'bespoke');
});

test('positions: against the house allows lean-to or pitched with the gable end to the house; freestanding allows pitched or mono', () => {
  assert.strictEqual(design({ position: 'wall', building: 'pitched' }).building, 'lean-to');
  assert.strictEqual(design({ position: 'side', building: 'gable' }).building, 'gable');
  assert.strictEqual(design({ position: 'freestanding', building: 'lean-to' }).building, 'pitched');
  assert.strictEqual(design({ position: 'freestanding', building: 'mono' }).building, 'mono');
});

test('gable to the house: width is the gable (along the house), length runs away from it', () => {
  const d = design({ building: 'gable', lengthStep: 3, widthStep: 2 });
  assert.deepStrictEqual(core.dims(d), { x: d.width, z: d.length });
  const sides = core.walls(d).map(w => [w.side, w.role]);
  assert.deepStrictEqual(sides, [['front', 'gable'], ['left', 'eaves'], ['right', 'eaves'], ['back', 'gable']]);
});

test('corners: frames double up — gable/end walls fit between the full-length eaves walls', () => {
  const d = design({ position: 'freestanding', building: 'pitched', lengthStep: 2, widthStep: 2 });
  const ws = core.walls(d);
  const front = ws.find(w => w.side === 'front'), left = ws.find(w => w.side === 'left');
  assert.strictEqual(front.length, d.length);
  assert.strictEqual(left.length, d.width - 100);
});

test('corner: left- or right-hand, the garden-wall side is still built and priced as a full gable', () => {
  const left = design({ position: 'corner', cornerSide: 'left', door: 'left' });
  assert.deepStrictEqual(core.walls(left).map(w => [w.side, !!w.against]), [['front', false], ['left', true], ['right', false]]);
  assert.strictEqual(design({ position: 'corner', cornerSide: 'left', door: 'left' }).door, 'front');
  const right = design({ position: 'corner', cornerSide: 'right' });
  assert.deepStrictEqual(core.doorSides(right), ['front', 'left']);
});

test('corner wall height: chosen from a list, default 1800', () => {
  assert.strictEqual(design({ position: 'corner' }).cornerWallHeight, 1800);
  assert.strictEqual(design({ position: 'corner', cornerWallHeight: 1200 }).cornerWallHeight, 1200);
  assert.strictEqual(design({ position: 'corner', cornerWallHeight: 999 }).cornerWallHeight, 1800);
  const w = core.walls(design({ position: 'corner', cornerSide: 'right', cornerWallHeight: 1200 })).find(x => x.side === 'right');
  assert.strictEqual(w.from, 1200);
});

test('corner is priced as against a wall (full gable both ends), plus scribe strip along the garden wall', () => {
  const wall = core.estimate(design({ position: 'wall' }), prices);
  const corner = core.estimate(design({ position: 'corner' }), prices);
  const panels = e => e.lines.find(l => l.key === 'panels').amount;
  assert.strictEqual(panels(corner), panels(wall));
  const d = design({ position: 'corner' });
  assert.strictEqual(corner.total - wall.total, Math.round(core.scribeMetres(d) * prices.scribe) - Math.round(core.scribeMetres(design({ position: 'wall' })) * prices.scribe));
});

test('gable to the house: a dummy gable against the house is priced too', () => {
  const d = design({ building: 'gable', lengthStep: 2, widthStep: 2 });
  const back = core.walls(d).find(w => w.side === 'back');
  assert.ok(back.dummy);
  assert.ok(!core.doorSides(d).includes('back'));
});

test('window box: fixed width, no door, aviaries cannot have one', () => {
  const d = design({ position: 'window', lengthStep: 1.5 });
  assert.strictEqual(d.building, 'window-box');
  assert.strictEqual(d.width, core.WINDOW_BOX.width);
  assert.strictEqual(core.countPanels(d).door, 0);
  assert.strictEqual(design({ product: 'aviary', position: 'window' }).position, 'wall');
});

test('door goes in a full panel on its wall', () => {
  const d = design({ door: 'front', lengthStep: 2.5 });
  const front = core.walls(d).find(w => w.side === 'front');
  const door = front.split.pieces.find(p => p.door);
  assert.strictEqual(door.width, core.MODULE);
  assert.strictEqual(core.countPanels(d).door, 1);
});

test('frame members are never more than 600 mm apart', () => {
  assert.deepStrictEqual(core.memberPositions(1224), [612]);   // a 1224 panel has a cross member in the middle
  assert.deepStrictEqual(core.memberPositions(624), []);       // a half panel needs none
  assert.deepStrictEqual(core.memberPositions(1800), [600, 1200]);
  core.memberPositions(2000).reduce((prev, x) => { assert.ok(x - prev <= 600); return x; }, 0);
});

test('roof heights by building', () => {
  const lean = design({ lengthStep: 2, widthStep: 2 });
  assert.strictEqual(core.topHeight(0, 0, lean), 1800);
  assert.strictEqual(core.topHeight(0, lean.width, lean), 2400);
  const gable = design({ building: 'gable', lengthStep: 2, widthStep: 2 });
  assert.strictEqual(core.topHeight(gable.width / 2, 500, gable), 2400);
  assert.strictEqual(core.topHeight(0, 500, gable), 1800);
});

test('wall plate: eaves walls plus the house wall for a lean-to, and it is priced', () => {
  const d = design({ lengthStep: 2, widthStep: 1 });
  assert.strictEqual(core.wallPlateMetres(d), (2448 * 2) / 1000);
  assert.ok(core.estimate(d, prices).lines.some(l => l.key === 'wallplate'));
});

test('estimate: half panels use the half price and the total adds up', () => {
  const d = design({ lengthStep: 2.5, widthStep: 1 });
  const e = core.estimate(d, prices);
  const c = e.counts;
  assert.ok(c.half > 0);
  const p = prices.panels;
  assert.strictEqual(e.lines[0].amount, c.wall * p.wall + c.door * p.door + c.roof * p.roof + c.half * p.half + c.infill * p.infill);
  assert.strictEqual(e.total, e.lines.reduce((s, l) => s + l.amount, 0));
});

test('options: upgrades add to the estimate', () => {
  const base = core.estimate(design({}), prices).total;
  const capped = core.estimate(design({ options: { fixing: 'capped', roof: 'glass' } }), prices).total;
  assert.ok(capped > base);
});

test('products: catio and aviary differ by the mesh', () => {
  assert.match(core.PRODUCTS.catio.mesh, /25 × 25/);
  assert.match(core.PRODUCTS.aviary.mesh, /13 × 13/);
  const spec = core.specText(design({ product: 'aviary' }), core.estimate(design({ product: 'aviary' }), prices), prices);
  assert.match(spec, /13 × 13/);
});

test('specText uses length and width, with actual external sizes', () => {
  const d = design({});
  const t = core.specText(d, core.estimate(d, prices), prices);
  assert.match(t, /length 2448 × width 1274 mm \(actual external\)/);
  assert.match(t, /estimate only/);
});

test('scribe strip: priced wherever the building meets the house or a garden wall, none when freestanding', () => {
  const lean = design({ lengthStep: 2, widthStep: 1 });
  assert.strictEqual(core.scribeMetres(lean), (2 * 2400 + lean.length) / 1000);
  assert.strictEqual(core.scribeMetres(design({ position: 'freestanding', building: 'pitched' })), 0);
  const corner = design({ position: 'corner', lengthStep: 2, widthStep: 1 });
  assert.ok(core.scribeMetres(corner) > core.scribeMetres(lean));
  assert.ok(core.estimate(lean, prices).lines.some(l => l.key === 'scribe'));
});
