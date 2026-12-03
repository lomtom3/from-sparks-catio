// Building configurator — form, estimate and 3D view. Logic lives in designer-core.js, prices in designer-prices.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const core = window.DesignerCore;
const prices = window.DesignerPrices;
const form = document.querySelector('[data-designer-form]');
const viewerEl = document.querySelector('[data-designer-viewer]');
const summaryEl = document.querySelector('[data-designer-summary]');

// House wall finishes (for the picture only — not priced)
const HOUSE_FINISHES = {
  brick: { label: 'Brick', colours: [['Red', '#b5654a'], ['Buff', '#d6b47f'], ['Grey', '#8f8a84']] },
  stone: { label: 'Stone', colours: [['Cotswold', '#d8bf8c'], ['Grey stone', '#a9a59b'], ['Sandstone', '#c99b6b']] },
  render: { label: 'Render', colours: [['White', '#f1efe9'], ['Cream', '#eadfc4'], ['Grey', '#b9bbb6']] }
};

const state = core.normalise({
  product: 'catio', position: 'wall', building: 'lean-to', sizeMode: 'standard', lengthStep: 2, widthStep: 1, door: 'front',
  house: 'brick', houseColour: '#b5654a', cornerSide: 'left', cornerWallHeight: 1800, options: {}, extras: {}, step: 'where'
});
const STEPS = [
  { key: 'where', title: 'Where & what' },
  { key: 'spec', title: 'Size & spec' },
  { key: 'finish', title: 'Extras & summary' }
];

/* ---------------- Form ---------------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => prices.currency + n.toLocaleString('en-GB');
const BASE = window.DESIGNER_BASE || '';

function cards(name, label, items, value, extraClass) {
  return `<fieldset class="designer__group${extraClass ? ' ' + extraClass : ''}"><legend>${label}</legend><div class="designer__choices">` +
    items.map(i => `<label class="designer__choice${i.note || i.figure ? ' designer__choice--card' : ''}"><input type="radio" name="${name}" value="${i.value}"${i.value === value ? ' checked' : ''}><span>${i.figure || ''}<strong>${esc(i.label)}</strong>${i.note ? `<small>${esc(i.note)}</small>` : ''}</span></label>`).join('') +
    `</div></fieldset>`;
}

// Cross-sections of the three mesh fixing methods (47 x 50 frame, mesh, staples, bead / capping)
function fixingSvg(kind) {
  const timber = '#c9955f', dark = '#5a3a1e', mesh = '#5a605e';
  let inner;
  if (kind === 'face') {
    inner = `<rect x="38" y="24" width="44" height="47" fill="${timber}" stroke="${dark}"/>
      <line x1="8" y1="22" x2="112" y2="22" stroke="${mesh}" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M56 18 v8 M64 18 v8 M56 18 h8" stroke="#222" stroke-width="1.5" fill="none"/>`;
  } else if (kind === 'rebated') {
    inner = `<path d="M38 24 h30 v10 h14 v37 h-44 z" fill="${timber}" stroke="${dark}"/>
      <line x1="68" y1="34" x2="112" y2="34" stroke="${mesh}" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="68" y="24" width="14" height="9" fill="#b98250" stroke="${dark}"/>`;
  } else {
    inner = `<rect x="38" y="34" width="44" height="47" fill="${timber}" stroke="${dark}"/>
      <line x1="8" y1="32" x2="112" y2="32" stroke="${mesh}" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="38" y="10" width="44" height="21" fill="#b98250" stroke="${dark}"/>
      <line x1="60" y1="12" x2="60" y2="50" stroke="#888" stroke-width="1.5"/>`;
  }
  return `<svg class="designer__xsection" viewBox="0 0 120 88" role="img" aria-label="Cross-section">${inner}</svg>`;
}

function priceText(c) {
  if (!c.price) return 'Included';
  return { percentPanels: `+${c.price}%`, perPanel: `+${money(c.price)} per panel`, perRoofPanel: `+${money(c.price)} per roof panel`, perPartRoof: `+${money(c.price)} per covered panel`, perMetrePerimeter: `+${money(c.price)} per metre` }[c.type] || `+${money(c.price)}`;
}

// An option: pills to choose, and the explanation for whichever is chosen underneath
function optionGroup(o) {
  const val = state.options[o.key] || o.choices[0].value;
  const chosen = o.choices.find(c => c.value === val) || o.choices[0];
  if (o.key === 'fixing') {
    return cards('option:' + o.key, esc(o.label), o.choices.map(c => ({ value: c.value, label: c.label, note: priceText(c), figure: fixingSvg(c.value) })), val, 'designer__group--fixing') +
      `<p class="designer__info">${esc(chosen.info || '')}</p>`;
  }
  return `<fieldset class="designer__group"><legend>${esc(o.label)}</legend><div class="designer__choices">` +
    o.choices.map(c => `<label class="designer__choice"><input type="radio" name="option:${o.key}" value="${c.value}"${c.value === val ? ' checked' : ''}><span>${esc(c.label)}</span></label>`).join('') +
    `</div><p class="designer__info">${esc(chosen.info || '')} <em>${priceText(chosen)}</em></p></fieldset>`;
}

function sizeSelect(which) {
  const opts = core.sizeOptions(state.building, which);
  const cur = state.sizeMode === 'bespoke' ? 'bespoke' : String(which === 'length' ? state.lengthStep : state.widthStep);
  return `<label class="designer__field">${which === 'length' ? 'Length (along the side)' : 'Width (gable end)'}
    <select name="${which}Step">${opts.map(o => `<option value="${o.step}"${String(o.step) === cur ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    <option value="bespoke"${cur === 'bespoke' ? ' selected' : ''}>Bespoke size…</option></select></label>`;
}

function pane(key, html) {
  return `<div class="designer__pane" data-pane="${key}"${state.step === key ? '' : ' hidden'}>${html}</div>`;
}

function renderForm() {
  const L = core.LIMITS;
  const isWindow = state.position === 'window';
  const stepIndex = STEPS.findIndex(s => s.key === state.step);
  let html = `<ol class="designer__tabs" role="tablist">` + STEPS.map((s, i) =>
    `<li><button type="button" role="tab" class="designer__tab${s.key === state.step ? ' is-active' : ''}${i < stepIndex ? ' is-done' : ''}" data-step="${s.key}" aria-selected="${s.key === state.step}"><span>${i + 1}</span>${esc(s.title)}</button></li>`).join('') + `</ol>`;

  // 1 Where & what
  let h = cards('product', 'Catio or aviary?', Object.keys(core.PRODUCTS).map(k => ({ value: k, label: core.PRODUCTS[k].label, note: core.PRODUCTS[k].mesh + '. ' + core.PRODUCTS[k].note })), state.product, 'designer__group--two');
  h += `<p class="designer__note">Same frame, same options — the difference is the mesh.</p>`;
  const positions = Object.keys(core.POSITIONS).filter(k => !(k === 'window' && state.product === 'aviary'));
  h += cards('position', 'Where does it go?', positions.map(k => ({ value: k, label: core.POSITIONS[k].label, note: core.POSITIONS[k].note })), state.position, 'designer__group--cards');
  if (state.position === 'corner') {
    h += cards('cornerSide', 'Which side is the garden wall or fence?', [{ value: 'left', label: 'Left-hand corner' }, { value: 'right', label: 'Right-hand corner' }], state.cornerSide);
    h += `<label class="designer__field">Garden wall height<select name="cornerWallHeight">${core.CORNER_WALL_HEIGHTS.map(v => `<option value="${v}"${v === state.cornerWallHeight ? ' selected' : ''}>${v} mm</option>`).join('')}</select></label>`;
    h += `<p class="designer__info">We still build a full gable on the wall side, with mesh above your wall, or as a closed-in dummy gable if your wall is as tall as the building. It's priced as a full gable either way.</p>`;
  }
  const builds = core.POSITIONS[state.position].buildings;
  if (builds.length > 1) h += cards('building', 'Roof style', builds.map(b => ({ value: b, label: core.BUILDINGS[b].label, note: core.BUILDINGS[b].info })), state.building, 'designer__group--cards');
  else h += `<p class="designer__info">${esc(core.BUILDINGS[state.building].info)}</p>`;
  if (state.position !== 'freestanding') {
    h += `<fieldset class="designer__group"><legend>Your house wall</legend><div class="designer__choices">` +
      Object.keys(HOUSE_FINISHES).map(k => `<label class="designer__choice"><input type="radio" name="house" value="${k}"${k === state.house ? ' checked' : ''}><span>${HOUSE_FINISHES[k].label}</span></label>`).join('') +
      `</div><div class="designer__swatches">` +
      HOUSE_FINISHES[state.house].colours.map(([n, hex]) => `<label class="designer__swatch-choice" title="${esc(n)}"><input type="radio" name="houseColour" value="${hex}"${hex === state.houseColour ? ' checked' : ''}><span style="background:${hex}"></span>${esc(n)}</label>`).join('') +
      `</div><p class="designer__note">Just for the picture — so you can see it on a wall like yours.</p></fieldset>`;
  }
  html += pane('where', h);

  // 2 Size & spec
  h = `<fieldset class="designer__group"><legend>Size</legend><div class="designer__sizes">${sizeSelect('length')}${isWindow ? `<p class="designer__field">Width<br><strong>${core.WINDOW_BOX.width} mm</strong></p>` : sizeSelect('width')}</div>`;
  if (state.sizeMode === 'bespoke') {
    h += `<div class="designer__sizes">
      <label class="designer__field">Exact length (mm)<input type="number" name="length" min="${L.length[0]}" max="${L.length[1]}" step="1" value="${state.length}"></label>
      ${isWindow ? '' : `<label class="designer__field">Exact width (mm)<input type="number" name="width" min="${L.width[0]}" max="${L.width[1]}" step="1" value="${state.width}"></label>`}
    </div>`;
  }
  h += `<p class="designer__fit" data-fit></p>
    <p class="designer__note">We work in millimetres. Sizes are the actual outside size of the frame. Standard sizes use whole ${core.MODULE} mm or half ${core.HALF} mm panels, so the ${core.MESH_WIDTH} mm mesh roll is used with no waste.</p></fieldset>`;
  if (!isWindow) {
    const names = { front: 'Front', left: 'Left side', right: 'Right side', back: 'Back' };
    h += cards('door', 'Door position', core.doorSides(state).map(side => ({ value: side, label: names[side] })), state.door);
    h += `<p class="designer__info">Doors are framed in 75 × 47 mm (3x2) timber with a 75 mm jamb and mullion to take a lock, and braced in the corners so they don't drop.</p>`;
  }
  core.optionsFor(state.product, prices).forEach(o => { h += optionGroup(o); });
  h += `<p class="designer__note">Stainless steel staples and screws throughout. Panel joints are sealed so no daylight shows between panels.</p>`;
  html += pane('spec', h);

  // 3 Extras & summary
  h = `<fieldset class="designer__group"><legend>Extras</legend><div class="designer__extras">`;
  core.extrasFor(state.product, prices).forEach(x => {
    const v = state.extras[x.key];
    if (x.kind === 'qty') {
      h += `<label class="designer__extra"><span>${esc(x.label)} <small>${money(x.price)} each</small></span><input type="number" name="extra:${x.key}" min="0" max="${x.max || 10}" value="${v || 0}"></label>`;
    } else {
      h += `<label class="designer__extra designer__extra--check"><input type="checkbox" name="extra:${x.key}"${v ? ' checked' : ''}><span>${esc(x.label)} <small>${x.kind === 'perimeter' ? money(x.price) + ' per metre' : money(x.price)}</small></span></label>`;
    }
  });
  h += `</div></fieldset><div data-final></div>`;
  html += pane('finish', h);

  html += `<div class="designer__nav">
    ${stepIndex > 0 ? `<button type="button" class="button button--ghost" data-go="${STEPS[stepIndex - 1].key}">Back</button>` : '<span></span>'}
    ${stepIndex < STEPS.length - 1 ? `<button type="button" class="button" data-go="${STEPS[stepIndex + 1].key}">Next: ${esc(STEPS[stepIndex + 1].title)}</button>` : ''}
  </div>`;
  form.innerHTML = html;
}

function readForm() {
  const fd = new FormData(form);
  const before = JSON.stringify([state.product, state.position, state.building, state.sizeMode, state.house, state.cornerSide]);
  state.product = fd.get('product') || state.product;
  state.position = fd.get('position') || state.position;
  if (fd.get('building')) state.building = fd.get('building');
  if (fd.get('door')) state.door = fd.get('door');
  if (fd.get('cornerSide')) state.cornerSide = fd.get('cornerSide');
  if (fd.get('cornerWallHeight')) state.cornerWallHeight = Number(fd.get('cornerWallHeight'));
  if (fd.get('house')) {
    if (fd.get('house') !== state.house) { state.house = fd.get('house'); state.houseColour = HOUSE_FINISHES[state.house].colours[0][1]; }
    else if (fd.get('houseColour')) state.houseColour = fd.get('houseColour');
  }
  const ls = fd.get('lengthStep'), ws = fd.get('widthStep');
  if (ls !== null) {
    if (ls === 'bespoke' || ws === 'bespoke') {
      if (state.sizeMode !== 'bespoke') { state.sizeMode = 'bespoke'; }
      else if (ls !== 'bespoke' || (ws !== null && ws !== 'bespoke')) { state.sizeMode = 'standard'; if (ls !== 'bespoke') state.lengthStep = Number(ls); if (ws && ws !== 'bespoke') state.widthStep = Number(ws); }
    } else { state.sizeMode = 'standard'; state.lengthStep = Number(ls); if (ws) state.widthStep = Number(ws); }
  }
  if (state.sizeMode === 'bespoke') {
    if (fd.get('length')) state.length = core.clampSize(fd.get('length'), 'length');
    if (fd.get('width')) state.width = core.clampSize(fd.get('width'), 'width');
  }
  if (JSON.parse(before)[0] !== state.product) state.options = {};
  core.optionsFor(state.product, prices).forEach(o => { state.options[o.key] = fd.get('option:' + o.key) || state.options[o.key] || o.choices[0].value; });
  const extras = {};
  core.extrasFor(state.product, prices).forEach(x => {
    const el = form.elements['extra:' + x.key];
    if (!el) { extras[x.key] = state.extras[x.key]; return; }
    extras[x.key] = x.kind === 'qty' ? Math.max(0, Math.min(x.max || 10, parseInt(el.value, 10) || 0)) : el.checked;
  });
  state.extras = extras;
  Object.assign(state, core.normalise(state));
  return before !== JSON.stringify([state.product, state.position, state.building, state.sizeMode, state.house, state.cornerSide]);
}

function goTo(step) {
  state.step = step;
  renderForm();
  update();
  if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

form.addEventListener('change', e => {
  const structural = readForm();
  // re-render when the choices on offer change, or to refresh the explanation under an option
  if (structural || e.target.type === 'radio' || e.target.tagName === 'SELECT') {
    const y = window.scrollY;
    renderForm();
    window.scrollTo(0, y);
  }
  update();
});
form.addEventListener('click', e => {
  const nav = e.target.closest('[data-step], [data-go]');
  if (nav) goTo(nav.dataset.step || nav.dataset.go);
});

/* ---------------- Summary ---------------- */
function renderSummary() {
  const est = core.estimate(state, prices);
  const c = est.counts;
  const tbc = prices.confirmed ? '' : ' tbc';
  const names = { front: 'Front', back: 'Back', left: 'Left side', right: 'Right side' };
  const sides = core.walls(state).map(w =>
    `<li><strong>${names[w.side]}${w.role === 'gable' ? ' (gable)' : ''}${w.against ? ' — against garden wall' : ''}${w.dummy ? ' — dummy gable against the house' : ''}:</strong> ${w.split.pieces.map(p => (p.type === 'standard' || p.type === 'half') ? String(p.width) + (p.door ? ' door' : '') : `<span class="designer__tag designer__tag--${p.type}">${p.width}${p.type === 'infill' ? ' timber' : ''}</span>`).join(' + ')} mm</li>`).join('');
  const body = core.specText(state, est, prices);
  const mail = `mailto:${window.DESIGNER_EMAIL}?subject=${encodeURIComponent('My ' + state.product + ' design')}&body=${encodeURIComponent(body + '\n\nMy name:\nMy postcode:\nPhotos of the space: (please attach)\n')}`;
  summaryEl.innerHTML = `
    <h2>Your design</h2>
    <p>${esc(core.PRODUCTS[state.product].label)} · ${esc(core.POSITIONS[state.position].label)} · ${esc(core.BUILDINGS[state.building].label)}<br>
    Length <strong>${state.length}</strong> × width <strong>${state.width}</strong> mm (actual outside size) · ${esc(core.heights(state.building))}</p>
    <ul class="designer__sides">${sides}</ul>
    <p><strong>${c.wall + c.door + c.roof + c.half}</strong> mesh panels, of which <strong>${c.half}</strong> are half panels and <strong>${c.bespoke}</strong> bespoke${c.infill ? `, plus <strong>${c.infill}</strong> timber infill strip${c.infill > 1 ? 's' : ''}` : ''}.</p>
    <table class="designer__estimate">
      <tbody>${est.lines.map(l => `<tr><td>${esc(l.label)}</td><td><span class="${tbc}">${money(l.amount)}</span></td></tr>`).join('')}</tbody>
      <tfoot><tr><th>Estimated total</th><th><span class="${tbc}">${money(est.total)}</span></th></tr></tfoot>
    </table>
    <p class="designer__disclaimer">This is an estimate only. Prices are subject to an official quote after we've seen photos and measurements of your space. Bespoke panels are priced as full panels.${prices.confirmed ? '' : ' <span class="tbc">Prices shown are placeholders and not yet confirmed.</span>'}</p>
    <div class="designer__final-actions">
      <a class="button" href="${mail}">Send quote request</a>
      <a class="button button--ghost" href="${BASE}/order/">Order now</a>
    </div>`;
  const final = form.querySelector('[data-final]');
  if (final) {
    final.innerHTML = `<h3>Your spec</h3>
      <ul class="designer__spec">${body.split('\n').filter(l => l && l.indexOf('Website estimate') !== 0 && l.indexOf('My ') !== 0).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="designer__final-total">Estimated total: <strong class="${tbc}">${money(est.total)}</strong></p>
      <p class="designer__disclaimer">Estimate only, subject to an official quote. Current lead time about ${window.DESIGNER_LEAD_WEEKS || 6} weeks.</p>
      <div class="designer__final-actions">
        <a class="button" href="${mail}">Send quote request</a>
        <a class="button button--ghost" href="${BASE}/order/">Order now</a>
      </div>
      <p class="designer__note">Send your design and we'll reply with a fixed quote. Already have one? Order now to pay your deposit.</p>`;
  }
}

const FIT_TEXT = {
  standard: 'Standard size — whole panels, the least waste and best value.',
  half: 'Standard size — uses half panels alongside the full panels, no waste.',
  bespoke: 'Bespoke size — includes a made-to-measure panel or timber strip (shown in orange). Standard sizes are best value.'
};
function renderFit() {
  const el = form.querySelector('[data-fit]');
  if (el) { const f = core.sizeFit(state); el.textContent = `Actual outside size: ${state.length} × ${state.width} mm. ${FIT_TEXT[f]}`; el.className = 'designer__fit designer__fit--' + f; }
}

/* ---------------- 3D view ---------------- */
let renderer, scene, camera, controls, model;
const M = 0.001; // mm -> metres
const FRAME = 0.047, DOORT = 0.075;
const TIMBER_COLOURS = { softwood: 0xc9955f, larch: 0xb5713f, cedar: 0x9c5a3c, painted: 0x6f7f6a };
const BESPOKE = 0xd9622b, INFILL = 0x8c5a2b;

function meshTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(90,96,94,0.9)'; g.lineWidth = 3;
  g.strokeRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Brick, stone or render, drawn on a canvas. One tile = 900 x 600 mm of wall.
const wallTextures = {};
function wallTexture(finish, hex) {
  const key = finish + hex;
  if (wallTextures[key]) return wallTextures[key];
  const c = document.createElement('canvas'); c.width = 360; c.height = 240;
  const g = c.getContext('2d');
  const base = new THREE.Color(hex);
  const shade = f => '#' + base.clone().multiplyScalar(f).getHexString();
  if (finish === 'render') {
    g.fillStyle = hex; g.fillRect(0, 0, 360, 240);
    for (let i = 0; i < 900; i++) { g.fillStyle = shade(0.94 + Math.random() * 0.08); g.fillRect(Math.random() * 360, Math.random() * 240, 2, 2); }
  } else if (finish === 'brick') {
    g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, 360, 240); // mortar
    const bw = 86, bh = 26, mortar = 4;              // 215 x 65 bricks, 10 mm joints
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let x = -bw; x < 360 + bw; x += bw + mortar) {
        g.fillStyle = shade(0.85 + Math.random() * 0.25);
        g.fillRect(x + off, row * (bh + mortar) + mortar / 2, bw, bh);
      }
    }
  } else { // stone: coursed blocks of varying length
    g.fillStyle = '#cfc8bb'; g.fillRect(0, 0, 360, 240);
    const courses = [50, 70, 50, 70];
    let y = 0;
    courses.forEach(hgt => {
      let x = -Math.random() * 60;
      while (x < 360) {
        const w = 70 + Math.random() * 90;
        g.fillStyle = shade(0.85 + Math.random() * 0.25);
        g.fillRect(x + 3, y + 3, w - 6, hgt - 6);
        x += w;
      }
      y += hgt;
    });
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  wallTextures[key] = t;
  return t;
}

function initScene() {
  viewerEl.innerHTML = '';
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewerEl.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef2ee);
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f8c, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 8, -6); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshLambertMaterial({ color: 0xc9d6c4 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.001; scene.add(ground);
  scene.userData.meshTex = meshTexture();
  window.addEventListener('resize', resize);
  resize();
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
}

function resize() {
  const w = viewerEl.clientWidth, h = viewerEl.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}

const mats = {};
function mat(color) { return mats[color] || (mats[color] = new THREE.MeshLambertMaterial({ color })); }

// A timber member between two points (metres), with a rectangular section: w across the face, t deep
function member(a, b, color, w = FRAME, t = 0.05, depthDir = null) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.001) return new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, t), mat(color));
  m.position.copy(a).add(dir.clone().multiplyScalar(0.5));
  const y = dir.normalize();
  const z = depthDir ? depthDir.clone().sub(y.clone().multiplyScalar(depthDir.dot(y))).normalize() : new THREE.Vector3(0, 0, 1);
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  return m;
}

// A flat panel in its own plane: origin O, along-panel u, up-panel v, normal n (all metres / unit vectors).
// outline: [[a, b], ...] in mm within the panel; members: [[[a1,b1],[a2,b2]], ...]
function planePanel(O, u, v, n, outline, members, cover, frameColour, offsetN = 0.025) {
  const g = new THREE.Group();
  const P = ([a, b], off = 0) => O.clone().add(u.clone().multiplyScalar(a * M)).add(v.clone().multiplyScalar(b * M)).add(n.clone().multiplyScalar(off));
  // face
  const shape = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a * M, b * M)));
  const geo = new THREE.ShapeGeometry(shape);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.05, uv.getY(i) / 0.05);
  let material;
  if (cover === 'timber') material = new THREE.MeshLambertMaterial({ color: INFILL, side: THREE.DoubleSide });
  else if (cover === 'clear') material = new THREE.MeshLambertMaterial({ color: 0xbfe3f0, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  else if (cover === 'glass') material = new THREE.MeshLambertMaterial({ color: 0x9fd0e6, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  else material = new THREE.MeshBasicMaterial({ map: scene.userData.meshTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const face = new THREE.Mesh(geo, material);
  face.matrixAutoUpdate = false;
  face.matrix.makeBasis(u, v, n).setPosition(P([0, 0], offsetN * 2));
  g.add(face);
  // frame members, set back from the face by half their depth
  members.forEach(([a, b, w, colour]) => g.add(member(P(a, offsetN), P(b, offsetN), colour || frameColour, w || FRAME, 0.05, n)));
  return g;
}

// Outline + frame members for one panel: top edge follows the roof line (with a peak if the ridge crosses it)
function framedPanel(width, heightAt, peakAt, from = 0) {
  const pts = [[0, from], [width, from], [width, heightAt(width)]];
  if (peakAt !== null && peakAt > 0 && peakAt < width) pts.push([peakAt, heightAt(peakAt)]);
  pts.push([0, heightAt(0)]);
  const edge = [];
  for (let i = 0; i < pts.length; i++) edge.push([pts[i], pts[(i + 1) % pts.length]]);
  const inner = [];
  core.memberPositions(width).forEach(a => inner.push([[a, from], [a, heightAt(a)]]));
  const hMin = Math.min(heightAt(0), heightAt(width));
  core.memberPositions(hMin - from).forEach(b => inner.push([[0, from + b], [width, from + b]]));
  return { outline: pts, members: edge.concat(inner) };
}

function buildModel(d) {
  const g = new THREE.Group();
  const D = core.dims(d), X = D.x, Z = D.z;
  const timber = d.options.finish === 'painted' ? TIMBER_COLOURS.painted : (TIMBER_COLOURS[d.options.timber] || TIMBER_COLOURS.softwood);
  const plate = core.WALL_PLATE;
  const up = new THREE.Vector3(0, 1, 0);
  const ridge = d.building === 'gable' ? { axis: 'x', at: X / 2 } : d.building === 'pitched' ? { axis: 'z', at: Z / 2 } : null;

  // Walls: each panel is its own frame, so timbers double up where panels and walls meet
  core.walls(d).forEach(w => {
    const u = new THREE.Vector3(w.dir.x, 0, w.dir.z);
    const n = new THREE.Vector3(w.inward.x, 0, w.inward.z);
    w.split.pieces.forEach(p => {
      const ox = w.origin.x + w.dir.x * p.start, oz = w.origin.z + w.dir.z * p.start;
      const O = new THREE.Vector3(ox * M, 0, oz * M);
      const heightAt = a => core.topHeight(ox + w.dir.x * a, oz + w.dir.z * a, d) - plate; // walls stop under the wall plate / roof frame
      let peak = null;
      if (ridge && w.role === 'gable') peak = (ridge.axis === 'x' ? ridge.at - ox : ridge.at - oz) * (ridge.axis === 'x' ? w.dir.x : w.dir.z);
      const from = w.against ? Math.min(w.from, Math.min(heightAt(0), heightAt(p.width)) - 1) : 0;
      const f = framedPanel(p.width, heightAt, peak, from);
      if (w.dummy || (w.against && w.from >= Math.max(heightAt(0), heightAt(p.width)))) {
        // dummy gable: closed-in timber frame, no mesh
        const full = framedPanel(p.width, heightAt, peak, 0);
        g.add(planePanel(O, u, up, n, full.outline, full.members.slice(0, full.outline.length), 'timber', timber));
        return;
      }
      const colour = p.type === 'bespoke' ? BESPOKE : timber;
      if (p.type === 'infill') { g.add(planePanel(O, u, up, n, f.outline, f.members.slice(0, f.outline.length), 'timber', timber)); return; }
      if (p.door) {
        // Door panel: 75 mm jamb and mullion, header, braced 3x2 door leaf, mesh beside it
        const jamb = core.DOOR.timber, dw = core.DOOR.width, dh = core.DOOR.height;
        const mull = jamb + dw;
        const extra = [
          [[jamb / 2, 0], [jamb / 2, heightAt(jamb / 2)], DOORT],
          [[mull + jamb / 2, 0], [mull + jamb / 2, heightAt(mull + jamb / 2)], DOORT],
          [[jamb, dh + jamb / 2], [mull, dh + jamb / 2], DOORT]
        ];
        const dx0 = jamb + 5, dx1 = mull - 5, dy0 = 10, dy1 = dh - 5;
        const leaf = [[[dx0, dy0], [dx1, dy0]], [[dx1, dy0], [dx1, dy1]], [[dx1, dy1], [dx0, dy1]], [[dx0, dy1], [dx0, dy0]], [[dx0, (dy0 + dy1) / 2], [dx1, (dy0 + dy1) / 2]]]
          .map(([a, b]) => [a, b, DOORT, 0x7a4f27]);
        const brace = 230;
        const braces = [[[dx0, dy0 + brace], [dx0 + brace, dy0]], [[dx1 - brace, dy0], [dx1, dy0 + brace]], [[dx0, dy1 - brace], [dx0 + brace, dy1]], [[dx1 - brace, dy1], [dx1, dy1 - brace]]]
          .map(([a, b]) => [a, b, FRAME, 0x7a4f27]);
        const rest = f.members.slice(0, f.outline.length); // outline only
        const rails = core.memberPositions(Math.min(heightAt(mull), heightAt(p.width))).map(b => [[mull + jamb, b], [p.width, b]]);
        g.add(planePanel(O, u, up, n, f.outline, rest.concat(extra, leaf, braces, rails), 'mesh', colour));
        return;
      }
      g.add(planePanel(O, u, up, n, f.outline, f.members, 'mesh', colour));
    });
    // wall plate on top of each eaves wall, under the roof frame
    if (w.role === 'eaves') {
      const a = new THREE.Vector3(w.origin.x * M, (core.topHeight(w.origin.x, w.origin.z, d) - plate / 2) * M, w.origin.z * M).add(n.clone().multiplyScalar(0.025));
      const ex = w.origin.x + w.dir.x * w.length, ez = w.origin.z + w.dir.z * w.length;
      const b = new THREE.Vector3(ex * M, (core.topHeight(ex, ez, d) - plate / 2) * M, ez * M).add(n.clone().multiplyScalar(0.025));
      g.add(member(a, b, 0x9a6a3c, plate * M, 0.05, n));
    }
  });
  // house-side wall plate for lean-tos and window boxes
  if (d.building === 'lean-to' || d.building === 'window-box') {
    const y = (core.topHeight(0, Z, d) - plate / 2) * M;
    g.add(member(new THREE.Vector3(0, y, Z * M - 0.025), new THREE.Vector3(X * M, y, Z * M - 0.025), 0x9a6a3c, plate * M, 0.05, new THREE.Vector3(0, 0, -1)));
  }

  // Roof: an independent frame of panels sitting on the wall plate, each spanning its whole slope
  const roofCover = d.options.roof || 'mesh';
  const slopes = core.roofSlopes(d);
  const total = slopes.reduce((s, sl) => s + sl.split.pieces.length, 0);
  let index = 0;
  slopes.forEach(s => {
    const len = Math.hypot(s.run, s.rise);
    const u = new THREE.Vector3(s.u.x, 0, s.u.z);
    const v = new THREE.Vector3(s.v.x * s.run, s.rise, s.v.z * s.run).normalize();
    let n = new THREE.Vector3().crossVectors(u, v);
    if (n.y < 0) n.negate();
    s.split.pieces.forEach(p => {
      const O = new THREE.Vector3((s.origin.x + s.u.x * p.start) * M, s.origin.y * M, (s.origin.z + s.u.z * p.start) * M);
      const f = framedPanel(p.width, () => len, null); // members every 600 mm or less, both ways
      const members = f.members;
      let cover = 'mesh';
      if (p.type === 'infill') cover = 'timber';
      else if (roofCover === 'polycarbonate') cover = 'clear';
      else if (roofCover === 'glass') cover = 'glass';
      else if (roofCover === 'part-glazed' && index < Math.ceil(total / 2)) cover = 'clear';
      index++;
      g.add(planePanel(O, u, v, n, f.outline, members, cover, p.type === 'bespoke' ? BESPOKE : timber));
    });
  });
  // ridge beam on pitched roofs
  if (ridge) {
    const y = 2400 * M + 0.03;
    const a = ridge.axis === 'x' ? new THREE.Vector3(X / 2 * M, y, 0) : new THREE.Vector3(0, y, Z / 2 * M);
    const b = ridge.axis === 'x' ? new THREE.Vector3(X / 2 * M, y, Z * M) : new THREE.Vector3(X * M, y, Z / 2 * M);
    g.add(member(a, b, 0x9a6a3c, 0.075, 0.075));
  }
  // window box: solid base
  if (d.building === 'window-box') {
    g.add(planePanel(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), up, [[0, 0], [X, 0], [X, Z], [0, Z]], [], 'timber', timber, 0));
    g.position.y = core.WINDOW_BOX.sill * M;
  }

  const all = new THREE.Group();
  all.add(g);
  all.add(buildSurroundings(d));
  all.position.set(-X / 2 * M, 0, -Z / 2 * M);
  return all;
}

// The fixed back of a house (and a garden wall for corners), placed to suit the position.
const HOUSE = { frame: 0xf7f7f2, glass: 0x5d7480, door: 0x3d5a4a, roof: 0x4a4a4a };
function box(w, h, t, material) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, t), material); }
function opening(x0, x1, y0, y1, z) {
  const grp = new THREE.Group();
  const w = (x1 - x0) * M, h = (y1 - y0) * M, cx = (x0 + x1) / 2 * M, cy = (y0 + y1) / 2 * M;
  const pane = box(w, h, 0.01, mat(y0 === 0 ? HOUSE.door : HOUSE.glass)); pane.position.set(cx, cy, z); grp.add(pane);
  const f = 0.06;
  [[w + f, f, 0, h / 2], [w + f, f, 0, -h / 2], [f, h + f, w / 2, 0], [f, h + f, -w / 2, 0]].forEach(([bw, bh, dx, dy]) => {
    const b = box(bw, bh, 0.05, mat(HOUSE.frame)); b.position.set(cx + dx, cy + dy, z - 0.01); grp.add(b);
  });
  return grp;
}
function wallMaterial(d, wMM, hMM) {
  const t = wallTexture(d.house || 'brick', d.houseColour || '#b5654a').clone();
  t.needsUpdate = true;
  t.repeat.set(wMM / 900, hMM / 600);
  return new THREE.MeshLambertMaterial({ map: t });
}
function buildSurroundings(d) {
  const g = new THREE.Group();
  const D = core.dims(d), X = D.x, Z = D.z;
  const pos = d.position;
  if (pos === 'freestanding') {
    // a plain house in the background for scale
    const zf = (Z + 3500) * M;
    const wall = box(8, 5.2, 0.2, wallMaterial(d, 8000, 5200)); wall.position.set(X / 2 * M, 2.6, zf + 0.1); g.add(wall);
    g.add(opening(X / 2 - 600, X / 2 + 600, 900, 2100, zf - 0.005));
    return g;
  }
  const zf = Z * M + 0.002;                     // front face of the house wall
  const HW = Math.max(X + 3600, 7200);
  const x0 = X / 2 - HW / 2;
  if (pos === 'side') {
    const gw = Math.max(X + 1800, 5400), gx0 = X / 2 - gw / 2;
    const wall = box(gw * M, 5.0, 0.2, wallMaterial(d, gw, 5000)); wall.position.set((gx0 + gw / 2) * M, 2.5, zf + 0.1); g.add(wall);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(gw * M, 0); tri.lineTo(gw / 2 * M, 2.4); tri.lineTo(0, 0);
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), wallMaterial(d, gw, 2400));
    gable.position.set(gx0 * M, 5.0, zf); g.add(gable);
    g.add(opening(X / 2 - 400, X / 2 + 400, 3200, 4300, zf - 0.005));
  } else {
    const wall = box(HW * M, 5.2, 0.2, wallMaterial(d, HW, 5200)); wall.position.set((x0 + HW / 2) * M, 2.6, zf + 0.1); g.add(wall);
    const eaves = box(HW * M + 0.3, 0.2, 0.5, mat(HOUSE.roof)); eaves.position.set((x0 + HW / 2) * M, 5.3, zf + 0.15); g.add(eaves);
    const ww = pos === 'window' ? Math.max(600, X - 200) : 1200;
    const wy0 = pos === 'window' ? core.WINDOW_BOX.sill + 50 : 900;
    g.add(opening(X / 2 - ww / 2, X / 2 + ww / 2, wy0, wy0 + 1150, zf - 0.005));
    g.add(opening(X + 700, X + 1600, 0, 2100, zf - 0.005));
    g.add(opening(X / 2 - 1500, X / 2 - 500, 3000, 4200, zf - 0.005));
    g.add(opening(X / 2 + 500, X / 2 + 1500, 3000, 4200, zf - 0.005));
  }
  if (pos === 'corner') {
    const len = Z + 1500, hgt = d.cornerWallHeight || 1800;
    const gw = box(0.1, hgt * M, len * M, wallMaterial(d, len, hgt));
    gw.position.set(d.cornerSide === 'right' ? X * M + 0.06 : -0.06, hgt / 2 * M, (Z - len / 2) * M); g.add(gw);
  }
  return g;
}

let lastView = null;
function render3D() {
  if (!scene) return;
  if (model) { scene.remove(model); model.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  model = buildModel(state);
  scene.add(model);
  const D = core.dims(state);
  const key = D.x + 'x' + D.z + state.position + state.building;
  if (key !== lastView) {
    lastView = key;
    const r = Math.max(D.x, D.z) * M;
    camera.position.set(r * 1.2 + 2.4, 3.0, -(r * 1.5 + 3.4));
    controls.target.set(0, state.position === 'window' ? 1.4 : 1.1, 0);
    controls.update();
  }
}

function update() { renderFit(); renderSummary(); render3D(); }

renderForm();
try { initScene(); } catch (e) {
  viewerEl.innerHTML = '<p class="designer__loading">Sorry — the 3D view couldn\'t start in this browser, but your estimate below still works.</p>';
}
update();
