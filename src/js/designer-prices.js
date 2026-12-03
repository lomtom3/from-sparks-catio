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
      { key: 'timber', label: 'Timber', choices: [
        { value: 'softwood', label: 'Pressure-treated softwood (standard)', type: 'fixed', price: 0 },
        { value: 'larch', label: 'Larch (naturally durable)', type: 'percentPanels', price: 20 },
        { value: 'cedar', label: 'Cedar (premium)', type: 'percentPanels', price: 40 } ] },
      { key: 'finish', label: 'Finish', choices: [
        { value: 'natural', label: 'Natural timber', type: 'fixed', price: 0 },
        { value: 'painted', label: 'Painted (pet-safe paint)', type: 'perPanel', price: 12 } ] },
      { key: 'mesh', label: 'Mesh', product: 'catio', choices: [
        { value: 'standard', label: 'Galvanised welded mesh, 19 gauge (standard)', type: 'fixed', price: 0 },
        { value: 'heavy', label: 'Heavy-duty 16 gauge (fox and escape-proof)', type: 'perPanel', price: 8 } ] },
      { key: 'mesh', label: 'Mesh', product: 'aviary', choices: [
        { value: 'bird', label: '16 gauge, 13 × 13 mm (small birds, standard)', type: 'fixed', price: 0 },
        { value: 'bird-large', label: '16 gauge, 25 × 25 mm (larger birds)', type: 'fixed', price: 0 } ] },
      { key: 'roof', label: 'Roof', choices: [
        { value: 'mesh', label: 'All mesh', type: 'fixed', price: 0 },
        { value: 'part-clear', label: 'Half covered — clear polycarbonate', type: 'perPartRoof', price: 40 },
        { value: 'full-clear', label: 'Fully covered — clear polycarbonate', type: 'perRoofPanel', price: 40 },
        { value: 'part-solid', label: 'Half covered — solid roof', type: 'perPartRoof', price: 35 } ] },
      { key: 'base', label: 'Base', choices: [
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
