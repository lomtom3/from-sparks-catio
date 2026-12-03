// ============================================================
// DESIGNER PRICES — the only file to edit to change prices.
// All figures are PLACEHOLDERS until the owner sets real prices
// (shown on the site in cyan while `confirmed` is false).
// ============================================================
(function (root) {
  var prices = {
    confirmed: false,
    currency: '£',

    // Every mesh panel is charged at the full-panel price, bespoke or not — except 600 mm half panels.
    panels: {
      wall: 120,     // standard or bespoke wall panel
      door: 180,     // door panel (replaces one wall panel)
      roof: 120,     // standard or bespoke roof panel
      half: 80,      // 600 mm half panel (wall or roof) — a standard size, cheaper than bespoke
      infill: 45     // solid timber strip for gaps under 300 mm
    },
    basic: 150,                          // design, admin and consumables per job
    fitting: { base: 200, perPanel: 10 }, // delivery and installation

    // Construction options. type: 'percentPanels' | 'perPanel' | 'perRoofPanel' | 'perPartRoof' | 'perMetrePerimeter' | 'fixed'
    options: [
      { key: 'timber', label: 'Timber', step: 'roof', choices: [
        { value: 'softwood', label: 'Planed, pressure-treated pine (standard)', type: 'fixed', price: 0 },
        { value: 'larch', label: 'Larch (naturally durable)', type: 'percentPanels', price: 20 },
        { value: 'cedar', label: 'Cedar (premium)', type: 'percentPanels', price: 40 } ] },
      { key: 'finish', label: 'Finish', step: 'roof', choices: [
        { value: 'natural', label: 'Natural timber', type: 'fixed', price: 0 },
        { value: 'painted', label: 'Painted (pet-safe paint)', type: 'perPanel', price: 12 } ] },
      { key: 'mesh', label: 'Mesh', product: 'catio', step: 'mesh', choices: [
        { value: '25x25-16g', label: '25 × 25 mm square, 16 gauge (standard — cats, kittens, foxes)', type: 'fixed', price: 0 },
        { value: '13x13-19g', label: '13 × 13 mm square, 19 gauge (finer — also keeps small animals out)', type: 'perPanel', price: 6 },
        { value: '25x25-14g', label: '25 × 25 mm square, 14 gauge (extra heavy-duty)', type: 'perPanel', price: 10 } ] },
      { key: 'mesh', label: 'Mesh', product: 'aviary', step: 'mesh', choices: [
        { value: '13x13-19g', label: '13 × 13 mm square, 19 gauge (standard — finches, canaries, budgies)', type: 'fixed', price: 0 },
        { value: '13x13-16g', label: '13 × 13 mm square, 16 gauge (stronger small-bird mesh)', type: 'perPanel', price: 4 },
        { value: '25x25-14g', label: '25 × 25 mm square, 14 gauge (parrots and chewers)', type: 'perPanel', price: 10 } ] },
      { key: 'fixing', label: 'Mesh fixing', step: 'mesh', choices: [
        { value: 'face', label: 'Face-fixed (standard)', type: 'fixed', price: 0 },
        { value: 'rebated', label: 'Rebated, with beading over the staples', type: 'perPanel', price: 10 },
        { value: 'capped', label: '2x2 frame with 2x1 capping (premium — no staples on show)', type: 'perPanel', price: 20 } ] },
      { key: 'roof', label: 'Roof', step: 'roof', choices: [
        { value: 'mesh', label: 'All mesh (standard)', type: 'fixed', price: 0 },
        { value: 'part-glazed', label: 'Part glazed, part mesh (polycarbonate over half)', type: 'perPartRoof', price: 45 },
        { value: 'polycarbonate', label: 'Fully covered — clear polycarbonate', type: 'perRoofPanel', price: 45 },
        { value: 'glass', label: 'Fully covered — toughened glass', type: 'perRoofPanel', price: 95 } ] },
      { key: 'base', label: 'Base', step: 'size', choices: [
        { value: 'own', label: 'On your existing patio, decking or slabs', type: 'fixed', price: 0 },
        { value: 'frame', label: 'Treated timber base frame', type: 'perMetrePerimeter', price: 18 },
        { value: 'anchors', label: 'Ground anchors (on grass or soil)', type: 'fixed', price: 60 } ] }
    ],

    // Extras on top. kind: 'qty' (number) | 'check' (yes/no) | 'perimeter' (priced per metre round the base)
    extras: [
      { key: 'shelves', label: 'Shelves / perches', product: 'catio', kind: 'qty', price: 15, max: 12 },
      { key: 'bridge', label: 'Bridge between shelves', product: 'catio', kind: 'qty', price: 35, max: 4 },
      { key: 'ramps', label: 'Ramps', product: 'catio', kind: 'qty', price: 20, max: 6 },
      { key: 'hammock', label: 'Hammock', product: 'catio', kind: 'qty', price: 30, max: 4 },
      { key: 'scratch', label: 'Scratching post', product: 'catio', kind: 'qty', price: 35, max: 4 },
      { key: 'hide-box', label: 'Covered rest / hide box', product: 'catio', kind: 'qty', price: 60, max: 4 },
      { key: 'tunnel', label: 'Tunnel modules (1200 mm)', product: 'catio', kind: 'qty', price: 70, max: 10 },
      { key: 'tunnel-corner', label: 'Tunnel corner boxes', product: 'catio', kind: 'qty', price: 50, max: 6 },
      { key: 'flap-kit', label: 'Window / cat flap connection kit', product: 'catio', kind: 'check', price: 45 },
      { key: 'planter', label: 'Cat-safe planter', product: 'catio', kind: 'qty', price: 40, max: 4 },
      { key: 'porch', label: 'Safety porch (1200 × 1200 mm)', product: 'aviary', kind: 'check', price: 420 },
      { key: 'shelter', label: 'Solid shelter bay (roof and back over one bay)', product: 'aviary', kind: 'check', price: 120 },
      { key: 'nest-box', label: 'Nest boxes', product: 'aviary', kind: 'qty', price: 25, max: 12 },
      { key: 'perches', label: 'Perch sets', product: 'aviary', kind: 'qty', price: 20, max: 8 },
      { key: 'hatch', label: 'Feeding hatch', product: 'aviary', kind: 'check', price: 35 },
      { key: 'skirt', label: 'Dig-proof mesh skirt (vermin)', product: 'aviary', kind: 'perimeter', price: 8 }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = prices;
  else root.DesignerPrices = prices;
})(this);
