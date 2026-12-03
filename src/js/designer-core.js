// Building configurator core: layout, framing and price estimate. Pure functions (no browser needed) — tested in test/designer.test.js
//
// Terms (owner's): WIDTH = across the gable end. LENGTH = along the side walls, parallel to them.
// Sizes are actual external sizes in mm. We work in millimetres.
//
// Panel module: the mesh roll (1200 mm) may cover at most 3/4 of the 47 mm timber it's stapled to,
// so at least ~12 mm of frame shows each side: a full panel is 1224 mm, a half panel 624 mm.
// Side (eaves) walls run full length; gable / end walls fit between them, so frames double up at the corners.
(function (root) {
  var MESH_WIDTH = 1200;                 // mesh roll width (mm) — measure a real roll and update
  var TIMBER = { face: 47, depth: 50 };  // frame timber, 47 x 50
  var EDGE = Math.ceil(TIMBER.face / 4); // minimum timber showing past the mesh each side (12 mm)
  var MODULE = MESH_WIDTH + 2 * EDGE;    // full panel, outside of frame (1224 mm)
  var HALF = MESH_WIDTH / 2 + 2 * EDGE;  // half panel (624 mm)
  var GRID = 600;                        // frame members at most 600 mm apart, both ways
  var MIN_BESPOKE = 300;                 // remainders below this become a solid timber infill strip
  var T = TIMBER.depth;                  // wall thickness used where frames butt
  var DOOR = { timber: 75, width: 600, height: 1700 }; // 75 x 47 (3x2) jambs, mullion and door frame
  var WALL_PLATE = 100;                  // wall plate under the roof frame (mm tall)
  var LIMITS = { length: [600, 6200], width: [600, 3800] };
  var WINDOW_BOX = { width: HALF + T, height: 900, sill: 900 };
  var CORNER_WALL_HEIGHTS = [900, 1200, 1500, 1800, 2100]; // garden wall / fence heights to choose from

  var PRODUCTS = {
    catio: { label: 'Catio', mesh: '25 × 25 mm square mesh, 16 gauge', note: 'Keeps cats and kittens in and foxes out.' },
    aviary: { label: 'Aviary', mesh: '13 × 13 mm square mesh, 19 gauge', note: 'Fine enough for finches, canaries and budgies.' }
  };

  var BUILDINGS = {
    'lean-to': { label: 'Lean-to', eaves: ['front'], info: 'One slope, falling from the house wall to the front. Front 1800 mm, 2400 mm at the wall.' },
    'gable': { label: 'Pitched, gable end to the house', eaves: ['left', 'right'], info: 'Two slopes with the ridge running away from the house. The back gable sits against your wall. Eaves 1800 mm, ridge 2400 mm.' },
    'pitched': { label: 'Pitched', eaves: ['front', 'back'], info: 'Two slopes with a ridge along the length. Eaves 1800 mm, ridge 2400 mm.' },
    'mono': { label: 'Mono-pitch', eaves: ['front', 'back'], info: 'One slope, high at the front. Front 2400 mm, back 1800 mm.' },
    'window-box': { label: 'Window box', eaves: ['front'], info: 'A box on a house window, ' + WINDOW_BOX.width + ' mm deep and 900 mm tall, sitting on the sill.' }
  };

  // Where it goes, and which building shapes suit each position
  var POSITIONS = {
    'wall': { label: 'Against the back wall', note: 'Over a window or door', buildings: ['lean-to', 'gable'] },
    'corner': { label: 'In a corner', note: 'Between the house and a garden wall or fence, left- or right-hand', buildings: ['lean-to', 'gable'] },
    'side': { label: 'Down the side of the house', note: 'Along a side wall', buildings: ['lean-to', 'gable'] },
    'freestanding': { label: 'Freestanding in the garden', note: 'All four sides, no house wall', buildings: ['pitched', 'mono'] },
    'window': { label: 'Window box', note: 'On a house window, sits on the sill', buildings: ['window-box'] }
  };

  // Standard sizes: whole and half panels. Length = panels along the side; width adds the frames it sits between.
  var STEPS = { length: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5], width: [1, 1.5, 2, 2.5, 3] };
  function stepToMM(n) { return Math.floor(n) * MODULE + (n % 1 ? HALF : 0); }
  function eavesCount(building) { return BUILDINGS[building].eaves.length; }
  function sizeOptions(building, which) {
    return STEPS[which].map(function (n) {
      var mm = stepToMM(n) + (which === 'width' ? T * eavesCount(building) : 0);
      return { step: n, nominal: n * MESH_WIDTH, value: mm, label: (n * MESH_WIDTH) + ' mm (actual ' + mm + ')' };
    });
  }

  function clampSize(value, which) {
    var lim = LIMITS[which];
    var v = Math.round(Number(value) || 0);
    return Math.min(lim[1], Math.max(lim[0], v));
  }

  // Make a design consistent: building suits the position, sizes follow the size mode, door is on a real wall.
  function normalise(d) {
    var o = {};
    for (var k in d) o[k] = d[k];
    if (!PRODUCTS[o.product]) o.product = 'catio';
    if (!POSITIONS[o.position] || (o.position === 'window' && o.product === 'aviary')) o.position = 'wall';
    var allowed = POSITIONS[o.position].buildings;
    if (allowed.indexOf(o.building) < 0) o.building = allowed[0];
    o.sizeMode = o.sizeMode === 'bespoke' ? 'bespoke' : 'standard';
    if (o.sizeMode === 'standard') {
      if (STEPS.length.indexOf(Number(o.lengthStep)) < 0) o.lengthStep = 2;
      if (STEPS.width.indexOf(Number(o.widthStep)) < 0) o.widthStep = 1;
      o.lengthStep = Number(o.lengthStep); o.widthStep = Number(o.widthStep);
      o.length = stepToMM(o.lengthStep);
      o.width = stepToMM(o.widthStep) + T * eavesCount(o.building);
    } else {
      o.length = clampSize(o.length || 2448, 'length');
      o.width = clampSize(o.width || 1274, 'width');
    }
    if (o.building === 'window-box') o.width = WINDOW_BOX.width;
    if (o.position === 'corner') {
      if (o.cornerSide !== 'right') o.cornerSide = 'left';
      o.cornerWallHeight = Number(o.cornerWallHeight);
      if (CORNER_WALL_HEIGHTS.indexOf(o.cornerWallHeight) < 0) o.cornerWallHeight = 1800;
    }
    var sides = doorSides(o);
    if (sides.indexOf(o.door) < 0) o.door = sides[0];
    return o;
  }

  // x runs along the house (or the front), z away from it. Gable-to-house buildings run their length in z.
  function dims(d) {
    return d.building === 'gable' ? { x: d.width, z: d.length } : { x: d.length, z: d.width };
  }

  function splitLength(length) {
    var pieces = [];
    var n = Math.floor((length + 0.5) / MODULE);
    var rem = Math.round(length - n * MODULE);
    var at = 0;
    for (var i = 0; i < n; i++) { pieces.push({ type: 'standard', width: MODULE, start: at }); at += MODULE; }
    if (rem > 0) {
      var type = rem === HALF ? 'half' : (rem >= MIN_BESPOKE || n === 0) ? 'bespoke' : 'infill';
      pieces.push({ type: type, width: rem, start: at });
    }
    return { length: length, pieces: pieces };
  }

  // Walls a door can go in: real, open walls — not one against a garden wall or a dummy gable against the house
  function doorSides(d) {
    return walls(d).filter(function (w) { return !w.against && !w.dummy; }).map(function (w) { return w.side; });
  }

  // Walls with their place on the ground: origin, direction along the wall, and which way is inside.
  // Every wall is priced in full — a gable at both ends, even where it's against a garden wall or the house.
  function walls(d) {
    var D = dims(d), X = D.x, Z = D.z, list = [];
    function add(side, role, ox, oz, ux, uz, nx, nz, len) {
      var w = { side: side, role: role, origin: { x: ox, z: oz }, dir: { x: ux, z: uz }, inward: { x: nx, z: nz }, length: len, split: splitLength(len) };
      if (d.position === 'corner' && side === d.cornerSide) { w.against = 'garden'; w.from = d.cornerWallHeight || 1800; }
      list.push(w);
      return w;
    }
    if (d.building === 'gable') {
      add('front', 'gable', T, 0, 1, 0, 0, 1, X - 2 * T);
      add('left', 'eaves', 0, 0, 0, 1, 1, 0, Z);
      add('right', 'eaves', X, 0, 0, 1, -1, 0, Z);
      add('back', 'gable', T, Z - T, 1, 0, 0, -1, X - 2 * T).dummy = true; // gable against the house
    } else if (d.building === 'pitched' || d.building === 'mono') {
      add('front', 'eaves', 0, 0, 1, 0, 0, 1, X);
      add('left', 'gable', 0, T, 0, 1, 1, 0, Z - 2 * T);
      add('right', 'gable', X, T, 0, 1, -1, 0, Z - 2 * T);
      add('back', 'eaves', 0, Z, 1, 0, 0, -1, X);
    } else { // lean-to, window box: front runs full length, ends fit behind it, house at the back
      add('front', 'eaves', 0, 0, 1, 0, 0, 1, X);
      add('left', 'gable', 0, T, 0, 1, 1, 0, Z - T);
      add('right', 'gable', X, T, 0, 1, -1, 0, Z - T);
    }
    // the door goes in the first piece wide enough on its wall (a full panel if there is one)
    if (d.building !== 'window-box') {
      var open = list.filter(function (x) { return !x.against && !x.dummy; });
      var w = open.filter(function (x) { return x.side === d.door; })[0] || open[0];
      var p = w.split.pieces.filter(function (x) { return x.width >= MODULE; })[0] || w.split.pieces.filter(function (x) { return x.width >= DOOR.width; })[0];
      if (p) p.door = true;
    }
    return list;
  }

  // Height of the top of the frame (mm) at a point on the ground
  function topHeight(x, z, d) {
    var D = dims(d);
    switch (d.building) {
      case 'window-box': return WINDOW_BOX.height;
      case 'lean-to': return 1800 + 600 * z / D.z;
      case 'gable': return 1800 + 600 * (1 - Math.abs(x - D.x / 2) / (D.x / 2));
      case 'pitched': return 1800 + 600 * (1 - Math.abs(z - D.z / 2) / (D.z / 2));
      default: return 2400 - 600 * z / D.z; // mono
    }
  }

  // Roof slopes: panels run along the length (u) and each spans its whole slope (v)
  function roofSlopes(d) {
    var D = dims(d), X = D.x, Z = D.z;
    function slope(ox, oy, oz, ux, uz, vx, vz, run, rise, len) {
      return { origin: { x: ox, y: oy, z: oz }, u: { x: ux, z: uz }, v: { x: vx, z: vz }, run: run, rise: rise, split: splitLength(len) };
    }
    switch (d.building) {
      case 'window-box': return [slope(0, WINDOW_BOX.height, 0, 1, 0, 0, 1, Z, 0, X)];
      case 'lean-to': return [slope(0, 1800, 0, 1, 0, 0, 1, Z, 600, X)];
      case 'mono': return [slope(0, 1800, Z, 1, 0, 0, -1, Z, 600, X)];
      case 'pitched': return [slope(0, 1800, 0, 1, 0, 0, 1, Z / 2, 600, X), slope(0, 1800, Z, 1, 0, 0, -1, Z / 2, 600, X)];
      default: return [slope(0, 1800, 0, 0, 1, 1, 0, X / 2, 600, Z), slope(X, 1800, 0, 0, 1, -1, 0, X / 2, 600, Z)]; // gable
    }
  }

  // Frame members inside a panel: evenly spaced, never more than 600 mm apart
  function divisions(size) { return Math.max(1, Math.ceil((size - 2 * EDGE) / GRID - 0.001)); }
  function memberPositions(size) {
    var n = divisions(size), out = [];
    for (var i = 1; i < n; i++) out.push(Math.round(size * i / n));
    return out;
  }

  function countPanels(d) {
    var c = { wall: 0, door: 0, roof: 0, half: 0, infill: 0, bespoke: 0, bespokeSizes: [], infillSizes: [] };
    walls(d).forEach(function (wall) {
      wall.split.pieces.forEach(function (p) {
        if (p.type === 'infill') { c.infill++; c.infillSizes.push(p.width); return; }
        if (p.type === 'bespoke') { c.bespoke++; c.bespokeSizes.push(p.width); }
        if (p.door) c.door++;
        else if (p.type === 'half') c.half++;
        else c.wall++;
      });
    });
    roofSlopes(d).forEach(function (s) {
      s.split.pieces.forEach(function (p) {
        if (p.type === 'infill') { c.infill++; return; }
        if (p.type === 'bespoke') c.bespoke++;
        if (p.type === 'half') c.half++;
        else c.roof++;
      });
    });
    return c;
  }

  // Wall plate under the roof frame: on top of each eaves wall, plus the house wall for lean-tos and window boxes
  function wallPlateMetres(d) {
    var m = 0;
    walls(d).forEach(function (w) { if (w.role === 'eaves') m += w.length; });
    if (d.building === 'lean-to' || d.building === 'window-box') m += dims(d).x;

    return Math.round(m) / 1000;
  }

  // 3x1 scribe strip: scribed to the house (and garden wall) where the building meets it, cut flush for a tight finish
  function scribeMetres(d) {
    var D = dims(d), m = 0;
    if (d.building === 'lean-to') m = 2 * 2400 + D.x;
    else if (d.building === 'window-box') m = 2 * WINDOW_BOX.height + D.x;
    else if (d.building === 'gable') m = 2 * 1800 + 2 * Math.hypot(D.x / 2, 600);
    if (d.position === 'corner') m += D.z;
    return Math.round(m) / 1000;
  }

  function perimeterMetres(d) {
    var m = 0;
    walls(d).forEach(function (w) { m += w.length; });
    return Math.round(m) / 1000;
  }

  // standard = whole panels only; half = uses half panels; bespoke = made-to-measure panel or infill strip
  function sizeFit(d) {
    var types = [];
    walls(d).forEach(function (w) { w.split.pieces.forEach(function (p) { types.push(p.type); }); });
    if (types.some(function (t) { return t === 'bespoke' || t === 'infill'; })) return 'bespoke';
    if (types.indexOf('half') >= 0) return 'half';
    return 'standard';
  }

  function optionsFor(product, prices) {
    return prices.options.filter(function (o) { return !o.product || o.product === product; });
  }
  function extrasFor(product, prices) {
    return prices.extras.filter(function (x) { return !x.product || x.product === product; });
  }

  function estimate(d, prices) {
    var c = countPanels(d);
    var p = prices.panels;
    var lines = [];
    var meshPanels = c.wall + c.door + c.roof + c.half;
    var panelTotal = c.wall * p.wall + c.door * p.door + c.roof * p.roof + c.half * (p.half || p.wall) + c.infill * p.infill;
    lines.push({ key: 'panels', label: 'Panels (' + meshPanels + ' mesh panels' + (c.half ? ', ' + c.half + ' of them half panels' : '') + (c.infill ? ', ' + c.infill + ' timber infill' : '') + ')', amount: panelTotal });
    var plate = Math.round(wallPlateMetres(d) * (prices.wallPlate || 0));
    if (plate) lines.push({ key: 'wallplate', label: 'Wall plate for the roof frame (' + wallPlateMetres(d).toFixed(1) + ' m)', amount: plate });
    var scribe = Math.round(scribeMetres(d) * (prices.scribe || 0));
    if (scribe) lines.push({ key: 'scribe', label: 'Scribe strip to the wall (' + scribeMetres(d).toFixed(1) + ' m, cut flush for a tight finish)', amount: scribe });
    lines.push({ key: 'basic', label: 'Basic cost (design, admin and consumables)', amount: prices.basic });
    lines.push({ key: 'fitting', label: 'Delivery and fitting', amount: prices.fitting.base + prices.fitting.perPanel * (meshPanels + c.infill) });

    var opts = d.options || {};
    optionsFor(d.product, prices).forEach(function (o) {
      var chosen = o.choices.filter(function (ch) { return ch.value === opts[o.key]; })[0] || o.choices[0];
      var amount = 0;
      if (chosen.type === 'percentPanels') amount = Math.round(panelTotal * chosen.price / 100);
      else if (chosen.type === 'perPanel') amount = chosen.price * meshPanels;
      else if (chosen.type === 'perRoofPanel') amount = chosen.price * c.roof;
      else if (chosen.type === 'perPartRoof') amount = chosen.price * Math.ceil(c.roof / 2);
      else if (chosen.type === 'perMetrePerimeter') amount = Math.round(chosen.price * perimeterMetres(d));
      else amount = chosen.price;
      if (amount) lines.push({ key: 'option:' + o.key, label: o.label + ': ' + chosen.label, amount: amount });
    });

    var ex = d.extras || {};
    extrasFor(d.product, prices).forEach(function (x) {
      var v = ex[x.key];
      var amount = 0, label = x.label;
      if (x.kind === 'qty' && v > 0) { amount = x.price * v; label = v + ' × ' + x.label; }
      else if (x.kind === 'check' && v) amount = x.price;
      else if (x.kind === 'perimeter' && v) amount = Math.round(x.price * perimeterMetres(d));
      if (amount) lines.push({ key: 'extra:' + x.key, label: label, amount: amount });
    });

    var total = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    return { counts: c, lines: lines, total: total };
  }

  function heights(building) { return BUILDINGS[building].info.replace(/^.*?\. /, ''); }

  function specText(d, est, prices) {
    var c = est.counts, cur = prices.currency;
    var opts = d.options || {};
    var out = [];
    out.push('My ' + d.product + ' design');
    out.push('Product: ' + PRODUCTS[d.product].label + ' (' + PRODUCTS[d.product].mesh + ')');
    out.push('Position: ' + POSITIONS[d.position].label + (d.position === 'corner' ? ' (garden wall on the ' + d.cornerSide + ', ' + d.cornerWallHeight + ' mm high — full gable priced)' : ''));
    out.push('Building: ' + BUILDINGS[d.building].label);
    out.push('Size: length ' + d.length + ' × width ' + d.width + ' mm (actual external' + (d.sizeMode === 'bespoke' ? ', bespoke' : '') + ')');
    if (d.building !== 'window-box') out.push('Door: ' + d.door + ' (75 × 47 jambs and mullion, braced)');
    out.push('Panels: ' + (c.wall + c.door + c.roof + c.half) + ' mesh panels (' + c.half + ' half, ' + c.bespoke + ' bespoke' + (c.bespokeSizes.length ? ': ' + c.bespokeSizes.join(', ') + ' mm' : '') + ')' + (c.infill ? ', ' + c.infill + ' timber infill strips' : ''));
    optionsFor(d.product, prices).forEach(function (o) {
      var chosen = o.choices.filter(function (ch) { return ch.value === opts[o.key]; })[0] || o.choices[0];
      out.push(o.label + ': ' + chosen.label);
    });
    est.lines.filter(function (l) { return l.key.indexOf('extra:') === 0; }).forEach(function (l) { out.push('Extra: ' + l.label); });
    out.push('');
    out.push('Website estimate: ' + cur + est.total.toLocaleString('en-GB') + ' (estimate only — subject to an official quote)');
    return out.join('\n');
  }

  var api = {
    MESH_WIDTH: MESH_WIDTH, TIMBER: TIMBER, EDGE: EDGE, MODULE: MODULE, HALF: HALF, GRID: GRID, MIN_BESPOKE: MIN_BESPOKE,
    DOOR: DOOR, WALL_PLATE: WALL_PLATE, CORNER_WALL_HEIGHTS: CORNER_WALL_HEIGHTS, doorSides: doorSides, LIMITS: LIMITS, WINDOW_BOX: WINDOW_BOX, T: T,
    PRODUCTS: PRODUCTS, BUILDINGS: BUILDINGS, POSITIONS: POSITIONS, STEPS: STEPS,
    stepToMM: stepToMM, sizeOptions: sizeOptions, clampSize: clampSize, normalise: normalise, dims: dims,
    splitLength: splitLength, walls: walls, topHeight: topHeight, roofSlopes: roofSlopes, memberPositions: memberPositions,
    countPanels: countPanels, wallPlateMetres: wallPlateMetres, scribeMetres: scribeMetres, perimeterMetres: perimeterMetres, sizeFit: sizeFit,
    optionsFor: optionsFor, extrasFor: extrasFor, estimate: estimate, heights: heights, specText: specText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DesignerCore = api;
})(this);
