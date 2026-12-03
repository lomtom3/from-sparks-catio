// Designer core: panel layout and price estimate. Pure functions (no browser needed) — tested in test/designer.test.js
(function (root) {
  var PANEL = 1200;       // standard panel width (mm) = mesh roll width
  var MIN_BESPOKE = 300;  // remainders below this become a solid timber infill strip
  var LIMITS = { width: [600, 6000], depth: [600, 3600] };
  var BUILDINGS = {
    'lean-to': { label: 'Lean-to', back: false },
    'pitched': { label: 'Pitched (freestanding)', back: true },
    'freestanding': { label: 'Mono-pitch (freestanding)', back: true }
  };

  // One-click sizes. We work in millimetres; feet shown as the approximate conversion. Width = long side, depth = short side.
  var PRESETS = [
    { label: '1200 × 1800 mm', feet: '6 × 4 ft', width: 1200, depth: 1800 },
    { label: '1800 × 1800 mm', feet: '6 × 6 ft', width: 1800, depth: 1800 },
    { label: '2400 × 1800 mm', feet: '6 × 8 ft', width: 2400, depth: 1800 },
    { label: '3000 × 1800 mm', feet: '6 × 10 ft', width: 3000, depth: 1800 },
    { label: '3600 × 1800 mm', feet: '6 × 12 ft', width: 3600, depth: 1800 },
    { label: '2400 × 2400 mm', feet: '8 × 8 ft', width: 2400, depth: 2400 },
    { label: '3600 × 2400 mm', feet: '8 × 12 ft', width: 3600, depth: 2400 }
  ];

  // standard = whole 1200 panels; half = uses a 600 half panel; bespoke = made-to-measure panel or infill
  function sizeFit(d) {
    var dims = [d.width, d.depth];
    if (dims.every(function (n) { return n % PANEL === 0; })) return 'standard';
    if (dims.every(function (n) { return n % (PANEL / 2) === 0; })) return 'half';
    return 'bespoke';
  }

  function splitLength(length) {
    var pieces = [];
    var whole = Math.floor(length / PANEL);
    var rem = length - whole * PANEL;
    for (var i = 0; i < whole; i++) pieces.push({ type: 'standard', width: PANEL });
    if (rem === PANEL / 2) pieces.push({ type: 'half', width: rem });
    else if (rem >= MIN_BESPOKE) pieces.push({ type: 'bespoke', width: rem });
    else if (rem > 0) {
      if (pieces.length === 0) pieces.push({ type: rem === PANEL / 2 ? 'half' : 'bespoke', width: rem });
      else pieces.push({ type: 'infill', width: rem });
    }
    return { length: length, pieces: pieces };
  }

  function clampSize(value, which) {
    var lim = LIMITS[which];
    var v = Math.round((Number(value) || 0) / 10) * 10;
    return Math.min(lim[1], Math.max(lim[0], v));
  }

  // Walls: front + sides (+ back unless lean-to). Roof: width pieces x depth pieces (pitched split at the ridge).
  function walls(d) {
    var w = splitLength(d.width), dep = splitLength(d.depth);
    var list = [{ side: 'front', split: w }, { side: 'left', split: dep }, { side: 'right', split: dep }];
    if (BUILDINGS[d.building].back) list.push({ side: 'back', split: w });
    return list;
  }

  function roofRows(d) {
    if (d.building === 'pitched') {
      var half = splitLength(d.depth / 2);
      return [half, half];
    }
    return [splitLength(d.depth)];
  }

  function countPanels(d) {
    var c = { wall: 0, door: 0, roof: 0, half: 0, infill: 0, bespoke: 0, bespokeSizes: [], infillSizes: [] };
    var doorPlaced = false;
    walls(d).forEach(function (wall) {
      wall.split.pieces.forEach(function (p) {
        if (p.type === 'infill') { c.infill++; c.infillSizes.push(p.width); return; }
        if (p.type === 'bespoke') { c.bespoke++; c.bespokeSizes.push(p.width); }
        if (!doorPlaced && wall.side === (d.door || 'front') && p.width >= 600) { c.door++; doorPlaced = true; }
        else if (p.type === 'half') c.half++;
        else c.wall++;
      });
    });
    var w = splitLength(d.width);
    roofRows(d).forEach(function (row) {
      w.pieces.forEach(function (wp) {
        row.pieces.forEach(function (rp) {
          if (wp.type === 'infill' || rp.type === 'infill') { c.infill++; return; }
          if (wp.type === 'bespoke' || rp.type === 'bespoke') { c.bespoke++; c.roof++; }
          else if (wp.type === 'half' || rp.type === 'half') c.half++;
          else c.roof++;
        });
      });
    });
    // only count each distinct bespoke roof row once in the sizes list
    return c;
  }

  function perimeterMetres(d) {
    var p = 2 * d.width + 2 * d.depth;
    if (!BUILDINGS[d.building].back) p -= d.width;
    return p / 1000;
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
    lines.push({ key: 'panels', label: 'Panels (' + meshPanels + ' mesh panels' + (c.half ? ', ' + c.half + ' of them 600 mm half panels' : '') + (c.infill ? ', ' + c.infill + ' timber infill' : '') + ')', amount: panelTotal });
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

  function heights(building) {
    if (building === 'lean-to') return 'Front 1800 mm, 2400 mm at the wall';
    if (building === 'pitched') return 'Eaves 1800 mm, ridge 2400 mm';
    return 'Front 2400 mm, back 1800 mm';
  }

  function specText(d, est, prices) {
    var c = est.counts, cur = prices.currency;
    var opts = d.options || {};
    var out = [];
    out.push('My ' + d.product + ' design');
    out.push('Building type: ' + BUILDINGS[d.building].label);
    out.push('Size: ' + d.width + ' × ' + d.depth + ' mm (' + heights(d.building) + ')');
    out.push('Door: ' + (d.door || 'front'));
    out.push('Panels: ' + (c.wall + c.door + c.roof + c.half) + ' mesh panels (' + c.half + ' half, ' + c.bespoke + ' bespoke' + (c.bespokeSizes.length ? ': ' + c.bespokeSizes.join(', ') + ' mm wall' : '') + ')' + (c.infill ? ', ' + c.infill + ' timber infill strips' : ''));
    optionsFor(d.product, prices).forEach(function (o) {
      var chosen = o.choices.filter(function (ch) { return ch.value === opts[o.key]; })[0] || o.choices[0];
      out.push(o.label + ': ' + chosen.label);
    });
    est.lines.filter(function (l) { return l.key.indexOf('extra:') === 0; }).forEach(function (l) { out.push('Extra: ' + l.label); });
    out.push('');
    out.push('Website estimate: ' + cur + est.total.toLocaleString('en-GB') + ' (estimate only — subject to an official quote)');
    return out.join('\n');
  }

  var api = { PANEL: PANEL, MIN_BESPOKE: MIN_BESPOKE, LIMITS: LIMITS, BUILDINGS: BUILDINGS, PRESETS: PRESETS, sizeFit: sizeFit,
    splitLength: splitLength, clampSize: clampSize, walls: walls, roofRows: roofRows,
    countPanels: countPanels, perimeterMetres: perimeterMetres, optionsFor: optionsFor,
    extrasFor: extrasFor, estimate: estimate, heights: heights, specText: specText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DesignerCore = api;
})(this);
