// Design yours — form, estimate and 3D view. Logic lives in designer-core.js, prices in designer-prices.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const core = window.DesignerCore;
const prices = window.DesignerPrices;
const form = document.querySelector('[data-designer-form]');
const viewerEl = document.querySelector('[data-designer-viewer]');
const summaryEl = document.querySelector('[data-designer-summary]');

const state = core.normalise({
  product: 'catio', position: 'wall', building: 'lean-to', width: 2400, depth: 1200, door: 'front',
  options: {}, extras: {}, step: 'position'
});
const STEPS = [
  { key: 'position', title: 'Position' },
  { key: 'size', title: 'Size' },
  { key: 'mesh', title: 'Mesh & fixing' },
  { key: 'roof', title: 'Roof & timber' },
  { key: 'extras', title: 'Extras' },
  { key: 'summary', title: 'Summary' }
];

/* ---------------- Form ---------------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => prices.currency + n.toLocaleString('en-GB');
const BASE = window.DESIGNER_BASE || '';

function radioGroup(name, label, items, value, extraClass) {
  return `<fieldset class="designer__group${extraClass ? ' ' + extraClass : ''}"><legend>${label}</legend><div class="designer__choices">` +
    items.map(i => `<label class="designer__choice${i.note || i.figure ? ' designer__choice--card' : ''}"><input type="radio" name="${name}" value="${i.value}"${i.value === value ? ' checked' : ''}><span>${i.figure || ''}<strong>${esc(i.label)}</strong>${i.note ? `<small>${esc(i.note)}</small>` : ''}</span></label>`).join('') +
    `</div></fieldset>`;
}

// Cross-sections of the three mesh fixing methods (47 x 50 frame, mesh, staples, bead / capping)
function fixingSvg(kind) {
  const timber = '#c9955f', dark = '#5a3a1e', mesh = '#5a605e';
  let inner = '';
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
const FIX_NOTES = {
  face: 'Mesh stapled to the face of the frame. Stainless staples.',
  rebated: 'Mesh sits in a rebate, beading covers the staples.',
  capped: 'Mesh stapled across a 2x2 frame, 2x1 capping screwed over the top. Stainless screws.'
};

function optionGroup(o, extra) {
  const val = state.options[o.key] || o.choices[0].value;
  return radioGroup('option:' + o.key, esc(o.label), o.choices.map(c => {
    const price = c.price ? (c.type === 'percentPanels' ? `+${c.price}%` : c.type === 'perPanel' ? `+${money(c.price)} per panel` : c.type === 'perRoofPanel' ? `+${money(c.price)} per roof panel` : c.type === 'perPartRoof' ? `+${money(c.price)} per covered panel` : c.type === 'perMetrePerimeter' ? `+${money(c.price)} per metre` : `+${money(c.price)}`) : 'Included';
    return { value: c.value, label: c.label, note: (o.key === 'fixing' ? FIX_NOTES[c.value] + ' ' : '') + price, figure: o.key === 'fixing' ? fixingSvg(c.value) : '' };
  }), val, extra);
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

  // 1 Position
  let h = radioGroup('product', 'What are you building?', [{ value: 'catio', label: 'Catio' }, { value: 'aviary', label: 'Aviary' }], state.product);
  const positions = Object.keys(core.POSITIONS).filter(k => !(k === 'window' && state.product === 'aviary'));
  h += radioGroup('position', 'Where does it go?', positions.map(k => ({ value: k, label: core.POSITIONS[k].label, note: core.POSITIONS[k].note })), state.position, 'designer__group--cards');
  if (state.position === 'freestanding') {
    h += radioGroup('building', 'Roof style', [{ value: 'pitched', label: 'Pitched (two slopes)' }, { value: 'freestanding', label: 'Mono-pitch (one slope)' }], state.building);
  }
  h += `<p class="designer__note"><a href="${BASE}/building-types/">See the building types</a></p>`;
  html += pane('position', h);

  // 2 Size
  h = `<div class="designer__sizes">
    <label class="designer__field">Width (mm)<input type="number" name="width" min="${L.width[0]}" max="${L.width[1]}" step="50" value="${state.width}"></label>
    ${isWindow ? `<p class="designer__field">Depth<br><strong>${core.WINDOW_BOX.depth} mm</strong></p>` : `<label class="designer__field">Depth (mm)<input type="number" name="depth" min="${L.depth[0]}" max="${L.depth[1]}" step="50" value="${state.depth}"></label>`}
  </div>`;
  if (!isWindow) h += `<div class="designer__presets" aria-label="Quick sizes">${core.PRESETS.map(p => `<button type="button" class="designer__preset${p.width === state.width && p.depth === state.depth ? ' is-active' : ''}" data-preset="${p.width}x${p.depth}" title="about ${esc(p.feet)}">${esc(p.label)} <small>(${esc(p.feet)})</small></button>`).join('')}</div>`;
  h += `<p class="designer__fit" data-fit></p>
  <p class="designer__note">We work in millimetres. ${esc(core.heights(state.building))}. Width ${L.width[0]}–${L.width[1]} mm${isWindow ? '' : `, depth ${L.depth[0]}–${L.depth[1]} mm`}.${isWindow ? ' Enter the width you want along the window.' : ''}</p>`;
  if (!isWindow) {
    const doors = [{ value: 'front', label: 'Front' }];
    if (state.position !== 'corner') doors.push({ value: 'left', label: 'Left side' });
    doors.push({ value: 'right', label: 'Right side' });
    h += radioGroup('door', 'Door position', doors, state.door);
    core.optionsFor(state.product, prices).filter(o => o.step === 'size').forEach(o => { h += optionGroup(o); });
  }
  html += pane('size', h);

  // 3 Mesh & fixing
  h = '';
  core.optionsFor(state.product, prices).filter(o => o.step === 'mesh').forEach(o => { h += optionGroup(o, o.key === 'fixing' ? 'designer__group--fixing' : ''); });
  h += `<p class="designer__note">Stainless steel staples and screws throughout. Panel joints are sealed so no daylight shows between panels.</p>`;
  html += pane('mesh', h);

  // 4 Roof & timber
  h = '';
  core.optionsFor(state.product, prices).filter(o => o.step === 'roof').forEach(o => { h += optionGroup(o); });
  html += pane('roof', h);

  // 5 Extras
  h = `<div class="designer__extras">`;
  core.extrasFor(state.product, prices).forEach(x => {
    const v = state.extras[x.key];
    if (x.kind === 'qty') {
      h += `<label class="designer__extra"><span>${esc(x.label)} <small>${money(x.price)} each</small></span><input type="number" name="extra:${x.key}" min="0" max="${x.max || 10}" value="${v || 0}"></label>`;
    } else {
      h += `<label class="designer__extra designer__extra--check"><input type="checkbox" name="extra:${x.key}"${v ? ' checked' : ''}><span>${esc(x.label)} <small>${x.kind === 'perimeter' ? money(x.price) + ' per metre' : money(x.price)}</small></span></label>`;
    }
  });
  h += `</div>`;
  html += pane('extras', h);

  // 6 Summary
  html += pane('summary', `<div data-final></div>`);

  html += `<div class="designer__nav">
    ${stepIndex > 0 ? `<button type="button" class="button button--ghost" data-go="${STEPS[stepIndex - 1].key}">Back</button>` : '<span></span>'}
    ${stepIndex < STEPS.length - 1 ? `<button type="button" class="button" data-go="${STEPS[stepIndex + 1].key}">Next: ${esc(STEPS[stepIndex + 1].title)}</button>` : ''}
  </div>`;
  form.innerHTML = html;
}

function readForm(e) {
  const t = e && e.target;
  const fd = new FormData(form);
  const before = { product: state.product, position: state.position, building: state.building };
  state.product = fd.get('product') || state.product;
  state.position = fd.get('position') || state.position;
  if (fd.get('building')) state.building = fd.get('building');
  state.door = fd.get('door') || state.door;
  // Only clamp sizes once the user leaves the box (change), so typing isn't interrupted
  ['width', 'depth'].forEach(k => {
    const raw = Number(fd.get(k));
    if (raw) state[k] = core.clampSize(raw, k);
  });
  if (before.product !== state.product) { state.options = {}; if (state.product === 'aviary' && state.position === 'window') state.position = 'wall'; }
  if (before.position === 'window' && state.position !== 'window') state.depth = 1200;
  core.optionsFor(state.product, prices).forEach(o => { state.options[o.key] = fd.get('option:' + o.key) || state.options[o.key] || o.choices[0].value; });
  const extras = {};
  core.extrasFor(state.product, prices).forEach(x => {
    const el = form.elements['extra:' + x.key];
    if (!el) { extras[x.key] = state.extras[x.key]; return; }
    extras[x.key] = x.kind === 'qty' ? Math.max(0, Math.min(x.max || 10, parseInt(el.value, 10) || 0)) : el.checked;
  });
  state.extras = extras;
  Object.assign(state, core.normalise(state));
  if (before.product !== state.product || before.position !== state.position || before.building !== state.building) renderForm();
}

function goTo(step) {
  state.step = step;
  renderForm();
  update();
  const top = form.getBoundingClientRect().top;
  if (top < 0) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

form.addEventListener('change', e => {
  readForm(e);
  if (e.target.name === 'width' || e.target.name === 'depth') e.target.value = state[e.target.name];
  update();
});
form.addEventListener('input', e => {
  if (e.target.type === 'number' && (e.target.name === 'width' || e.target.name === 'depth')) return; // wait for change
  readForm(e); update();
});
form.addEventListener('click', e => {
  const nav = e.target.closest('[data-step], [data-go]');
  if (nav) { goTo(nav.dataset.step || nav.dataset.go); return; }
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  const [w, d] = b.dataset.preset.split('x').map(Number);
  state.width = core.clampSize(w, 'width');
  state.depth = core.clampSize(d, 'depth');
  form.elements.width.value = state.width;
  if (form.elements.depth) form.elements.depth.value = state.depth;
  update();
});

/* ---------------- Summary ---------------- */
function renderSummary() {
  const est = core.estimate(state, prices);
  const c = est.counts;
  const tbc = prices.confirmed ? '' : ' tbc';
  const sides = core.walls(state).map(w => {
    const label = { front: 'Front', back: 'Back', left: 'Left side', right: 'Right side' }[w.side];
    return `<li><strong>${label}:</strong> ${w.split.pieces.map(p => (p.type === 'standard' || p.type === 'half') ? String(p.width) : `<span class="designer__tag designer__tag--${p.type}">${p.width}${p.type === 'infill' ? ' timber' : ''}</span>`).join(' + ')} mm</li>`;
  }).join('');
  const body = core.specText(state, est, prices);
  const mail = `mailto:${window.DESIGNER_EMAIL}?subject=${encodeURIComponent('My ' + state.product + ' design')}&body=${encodeURIComponent(body + '\n\nMy name:\nMy postcode:\nPhotos of the space: (please attach)\n')}`;
  summaryEl.innerHTML = `
    <h2>Your design</h2>
    <p>${esc(core.POSITIONS[state.position].label)} · ${esc(core.BUILDINGS[state.building].label)} ${esc(state.product)}, ${state.width} × ${state.depth} mm · ${esc(core.heights(state.building))}</p>
    <ul class="designer__sides">${sides}</ul>
    <p><strong>${c.wall + c.door + c.roof + c.half}</strong> mesh panels, of which <strong>${c.half}</strong> are 600 mm half panels and <strong>${c.bespoke}</strong> bespoke${c.infill ? `, plus <strong>${c.infill}</strong> timber infill strip${c.infill > 1 ? 's' : ''}` : ''}.</p>
    <table class="designer__estimate">
      <tbody>${est.lines.map(l => `<tr><td>${esc(l.label)}</td><td><span class="${tbc}">${money(l.amount)}</span></td></tr>`).join('')}</tbody>
      <tfoot><tr><th>Estimated total</th><th><span class="${tbc}">${money(est.total)}</span></th></tr></tfoot>
    </table>
    <p class="designer__disclaimer">This is an estimate only. Prices are subject to an official quote after we've seen photos and measurements of your space. Bespoke panels are priced as full panels.${prices.confirmed ? '' : ' <span class="tbc">Prices shown are placeholders and not yet confirmed.</span>'}</p>
    <a class="button" href="${mail}">Send this design for a quote</a>
    <p class="designer__note">Already have a quote? <a href="${BASE}/order/">Place your order</a>.</p>`;
  const final = form.querySelector('[data-final]');
  if (final) {
    final.innerHTML = `<h3>Your spec</h3>
      <ul class="designer__spec">${body.split('\n').filter(l => l && l.indexOf('Website estimate') !== 0 && l.indexOf('My ') !== 0).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="designer__final-total">Estimated total: <strong class="${tbc}">${money(est.total)}</strong></p>
      <p class="designer__disclaimer">Estimate only, subject to an official quote. Current lead time about ${window.DESIGNER_LEAD_WEEKS || 4} weeks.</p>
      <p><a class="button" href="${mail}">Send this design for a quote</a></p>
      <p><a href="${BASE}/order/">Already have a quote? Place your order</a></p>`;
  }
}

/* ---------------- 3D view ---------------- */
let renderer, scene, camera, controls, model;
const M = 0.001; // mm -> metres
const BEAM = 0.047;
const COLORS = { standard: 0xb07a45, half: 0xb07a45, bespoke: 0xd9622b, infill: 0x8c5a2b, door: 0x7a4f27 };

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
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 8, 6); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshLambertMaterial({ color: 0xc9d6c4 }));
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

function beam(a, b, color, size = BEAM) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, len, size), new THREE.MeshLambertMaterial({ color }));
  m.position.copy(a).add(dir.multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// A flat panel given as 3D corner points (in order). Draws mesh (or solid) face plus a timber frame round the edge.
function panel(points, kind, solid) {
  const g = new THREE.Group();
  const color = COLORS[kind] || COLORS.standard;
  // face: triangle fan
  const pos = [], uv = [];
  const n = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(points[1], points[0]), new THREE.Vector3().subVectors(points[points.length - 1], points[0])).normalize();
  const u = new THREE.Vector3().subVectors(points[1], points[0]).normalize();
  const v = new THREE.Vector3().crossVectors(n, u);
  const uvOf = p => { const d = new THREE.Vector3().subVectors(p, points[0]); return [d.dot(u) / 0.05, d.dot(v) / 0.05]; };
  for (let i = 1; i < points.length - 1; i++) {
    [points[0], points[i], points[i + 1]].forEach(p => { pos.push(p.x, p.y, p.z); uv.push(...uvOf(p)); });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  let mat;
  if (solid === 'timber') mat = new THREE.MeshLambertMaterial({ color: COLORS.infill, side: THREE.DoubleSide });
  else if (solid === 'clear') mat = new THREE.MeshLambertMaterial({ color: 0xbfe3f0, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  else if (solid === 'glass') mat = new THREE.MeshLambertMaterial({ color: 0x9fd0e6, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  else if (solid === 'solid') mat = new THREE.MeshLambertMaterial({ color: 0x2f4a3a, side: THREE.DoubleSide });
  else mat = new THREE.MeshBasicMaterial({ map: scene.userData.meshTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  g.add(new THREE.Mesh(geo, mat));
  for (let i = 0; i < points.length; i++) g.add(beam(points[i], points[(i + 1) % points.length], color));
  return g;
}

// Roof height (mm) at depth z (0 = front)
function roofHeight(z, d) {
  if (d.building === 'window-box') return core.WINDOW_BOX.height;
  if (d.building === 'lean-to') return 1800 + 600 * (z / d.depth);
  if (d.building === 'freestanding') return 2400 - 600 * (z / d.depth);
  const half = d.depth / 2;
  return 1800 + 600 * (1 - Math.abs(z - half) / half);
}

const V = (x, y, z) => new THREE.Vector3(x * M, y * M, z * M);

function buildModel(d) {
  const g = new THREE.Group();
  const W = d.width, D = d.depth;
  const roofCover = (d.options || {}).roof || 'mesh';
  let doorDone = d.building === 'window-box';

  core.walls(d).forEach(wall => {
    let pos = 0;
    wall.split.pieces.forEach(p => {
      const a = pos, b = pos + p.width; pos = b;
      let pts;
      if (wall.side === 'front' || wall.side === 'back') {
        const z = wall.side === 'front' ? 0 : D, h = roofHeight(z, d);
        pts = [V(a, 0, z), V(b, 0, z), V(b, h, z), V(a, h, z)];
      } else {
        const x = wall.side === 'left' ? 0 : W;
        const top = [[b, roofHeight(b, d)]];
        if (d.building === 'pitched' && a < D / 2 && b > D / 2) top.push([D / 2, roofHeight(D / 2, d)]);
        top.push([a, roofHeight(a, d)]);
        pts = [V(x, 0, a), V(x, 0, b)].concat(top.map(t => V(x, t[1], t[0])));
      }
      const isDoor = !doorDone && wall.side === d.door && p.type !== 'infill' && p.width >= 600;
      const grp = panel(pts, p.type, p.type === 'infill' ? 'timber' : null);
      if (isDoor) {
        doorDone = true;
        const inset = 120, top = 1700;
        let dp;
        if (wall.side === 'front') dp = [V(a + inset, 0, -2), V(b - inset, 0, -2), V(b - inset, top, -2), V(a + inset, top, -2)];
        else { const x = wall.side === 'left' ? -2 : W + 2; dp = [V(x, 0, a + inset), V(x, 0, b - inset), V(x, top, b - inset), V(x, top, a + inset)]; }
        for (let i = 0; i < 4; i++) grp.add(beam(dp[i], dp[(i + 1) % 4], COLORS.door, 0.04));
      }
      g.add(grp);
    });
  });

  // Roof
  const wSplit = core.splitLength(W);
  const rows = core.roofRows(d);
  let zStart = 0, roofIndex = 0;
  const totalRoof = wSplit.pieces.length * rows.reduce((s, r) => s + r.pieces.length, 0);
  rows.forEach((row, ri) => {
    let z = ri === 0 ? 0 : D / 2;
    row.pieces.forEach(rp => {
      const z0 = z, z1 = z + rp.width; z = z1;
      let x = 0;
      wSplit.pieces.forEach(wp => {
        const x0 = x, x1 = x + wp.width; x = x1;
        const kind = (wp.type === 'infill' || rp.type === 'infill') ? 'infill' : (wp.type === 'bespoke' || rp.type === 'bespoke') ? 'bespoke' : 'standard';
        const pts = [V(x0, roofHeight(z0, d), z0), V(x1, roofHeight(z0, d), z0), V(x1, roofHeight(z1, d), z1), V(x0, roofHeight(z1, d), z1)];
        let cover = null;
        if (kind === 'infill') cover = 'timber';
        else if (roofCover === 'polycarbonate') cover = 'clear';
        else if (roofCover === 'glass') cover = 'glass';
        else if (roofCover === 'part-glazed' && roofIndex < Math.ceil(totalRoof / 2)) cover = 'clear';
        g.add(panel(pts, kind, cover));
        roofIndex++;
      });
    });
  });

  // Window box: solid base, lifted onto the sill
  if (d.building === 'window-box') {
    g.add(panel([V(0, 0, 0), V(W, 0, 0), V(W, 0, D), V(0, 0, D)], 'infill', 'timber'));
  }

  // Shelves (catio)  // Shelves (catio) along the left side
  const shelves = (d.extras || {}).shelves || 0;
  for (let i = 0; i < shelves; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.5), new THREE.MeshLambertMaterial({ color: COLORS.standard }));
    const along = (i % 2 === 0 ? 0.15 : 0.35) * D * M + Math.floor(i / 2) * 0.1;
    s.position.set(i % 2 === 0 ? 0.15 : W * M - 0.15, 0.5 + i * 0.25, Math.min(along + 0.3, D * M - 0.3));
    g.add(s);
  }

  // Safety porch (aviary) in front of the door
  if (d.product === 'aviary' && (d.extras || {}).porch) {
    const P = 1200, H = 1800;
    const ox = d.door === 'front' ? 0 : Math.max(0, W / 2 - P / 2);
    g.add(panel([V(ox, 0, -P), V(ox + P, 0, -P), V(ox + P, H, -P), V(ox, H, -P)], 'standard'));
    g.add(panel([V(ox, 0, 0), V(ox, 0, -P), V(ox, H, -P), V(ox, H, 0)], 'standard'));
    g.add(panel([V(ox + P, 0, -P), V(ox + P, 0, 0), V(ox + P, H, 0), V(ox + P, H, -P)], 'standard'));
    g.add(panel([V(ox, H, -P), V(ox + P, H, -P), V(ox + P, H, 0), V(ox, H, 0)], 'standard', 'solid'));
  }

  // Tunnel modules (catio) running out from the left side
  const tunnels = (d.extras || {}).tunnel || 0;
  for (let i = 0; i < tunnels; i++) {
    const x0 = -(i + 1) * 1200, x1 = x0 + 1200, y = 600, s = 400, z0 = D / 2 - s / 2, z1 = z0 + s;
    g.add(panel([V(x0, y, z0), V(x1, y, z0), V(x1, y + s, z0), V(x0, y + s, z0)], 'standard'));
    g.add(panel([V(x0, y, z1), V(x1, y, z1), V(x1, y + s, z1), V(x0, y + s, z1)], 'standard'));
    g.add(panel([V(x0, y + s, z0), V(x1, y + s, z0), V(x1, y + s, z1), V(x0, y + s, z1)], 'standard'));
    g.add(panel([V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], 'infill', 'timber'));
  }

  if (d.building === 'window-box') g.position.y = core.WINDOW_BOX.sill * M;
  const all = new THREE.Group();
  all.add(g);
  all.add(buildSurroundings(d));
  // centre the model
  all.position.set(-W / 2 * M, 0, -D / 2 * M);
  return all;
}

// The fixed back of a house (and a garden wall for corners), placed to suit the position.
const HOUSE = { brick: 0xd8ab8a, render: 0xe9e4da, frame: 0xf7f7f2, glass: 0x5d7480, wall: 0xb0805f, door: 0x3d5a4a };
function box(w, h, t, color) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, t), new THREE.MeshLambertMaterial({ color })); }
function opening(x0, x1, y0, y1, z, color) {
  const grp = new THREE.Group();
  const w = (x1 - x0) * M, h = (y1 - y0) * M;
  const pane = box(w, h, 0.01, color); pane.position.set((x0 + x1) / 2 * M, (y0 + y1) / 2 * M, z); grp.add(pane);
  const f = 0.06;
  [[w + f, f, 0, h / 2], [w + f, f, 0, -h / 2], [f, h + f, w / 2, 0], [f, h + f, -w / 2, 0]].forEach(([bw, bh, dx, dy]) => {
    const b = box(bw, bh, 0.05, HOUSE.frame); b.position.set((x0 + x1) / 2 * M + dx, (y0 + y1) / 2 * M + dy, z - 0.01); grp.add(b);
  });
  return grp;
}
function buildSurroundings(d) {
  const g = new THREE.Group();
  const W = d.width, D = d.depth;
  const pos = d.position;
  const gap = pos === 'freestanding' ? 3500 : 0;
  const zf = (D + gap) * M + 0.02;              // front face of the house wall
  const HW = Math.max(W + 3600, 7200);          // house width (mm)
  const x0 = W / 2 - HW / 2;                    // house left edge, centred on the building
  if (pos === 'side') {
    // gable end: wall plus triangle
    const gw = Math.max(W + 1800, 5400), gx0 = W / 2 - gw / 2;
    const wall = box(gw * M, 5.0, 0.2, HOUSE.brick); wall.position.set((gx0 + gw / 2) * M, 2.5, zf + 0.1); g.add(wall);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(gw * M, 0); tri.lineTo(gw / 2 * M, 2.4); tri.lineTo(0, 0);
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: HOUSE.brick }));
    gable.position.set(gx0 * M, 5.0, zf); g.add(gable);
    g.add(opening(W / 2 - 400, W / 2 + 400, 3200, 4300, zf - 0.005, HOUSE.glass));
  } else {
    const wall = box(HW * M, 5.2, 0.2, HOUSE.brick); wall.position.set((x0 + HW / 2) * M, 2.6, zf + 0.1); g.add(wall);
    const eaves = box(HW * M + 0.3, 0.2, 0.5, 0x4a4a4a); eaves.position.set((x0 + HW / 2) * M, 5.3, zf + 0.15); g.add(eaves);
    // ground floor window behind the building (window box: as wide as the box)
    const ww = pos === 'window' ? Math.max(600, W - 200) : 1200;
    const wy0 = pos === 'window' ? core.WINDOW_BOX.sill + 50 : 900;
    g.add(opening(W / 2 - ww / 2, W / 2 + ww / 2, wy0, wy0 + 1150, zf - 0.005, HOUSE.glass));
    // back door to one side
    g.add(opening(W + 700, W + 1600, 0, 2100, zf - 0.005, HOUSE.door));
    // first floor windows
    g.add(opening(W / 2 - 1500, W / 2 - 500, 3000, 4200, zf - 0.005, HOUSE.glass));
    g.add(opening(W / 2 + 500, W / 2 + 1500, 3000, 4200, zf - 0.005, HOUSE.glass));
  }
  if (pos === 'corner') {
    const len = D + 1500;
    const gw = box(0.1, 1.8, len * M, HOUSE.wall); gw.position.set(-0.06, 0.9, (D - len / 2) * M); g.add(gw);
  }
  return g;
}

let lastSize = null;
function render3D() {
  if (!scene) return;
  if (model) { scene.remove(model); model.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  model = buildModel(state);
  scene.add(model);
  const key = state.width + 'x' + state.depth + state.position;
  if (key !== lastSize) {
    lastSize = key;
    const r = Math.max(state.width, state.depth) * M;
    camera.position.set(r * 1.3 + 2.2, 3.0, r * -1.6 - 3.2);
    controls.target.set(0, state.position === 'window' ? 1.4 : 1.0, 0);
    controls.update();
  }
}

const FIT_TEXT = {
  standard: 'Standard size: whole 1200 mm panels, the least waste and best value.',
  half: 'Standard size: uses 600 mm half panels alongside the 1200 mm panels — no waste.',
  bespoke: 'Made to measure: includes a bespoke panel or timber strip (shown in orange). Sizes in steps of 600 mm are best value.'
};
function renderFit() {
  const el = form.querySelector('[data-fit]');
  if (el) { const f = core.sizeFit(state); el.textContent = FIT_TEXT[f]; el.className = 'designer__fit designer__fit--' + f; }
  form.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('is-active', b.dataset.preset === state.width + 'x' + state.depth));
}

function update() { renderFit(); renderSummary(); render3D(); }

renderForm();
try { initScene(); } catch (e) {
  viewerEl.innerHTML = '<p class="designer__loading">Sorry — the 3D view couldn\'t start in this browser, but your estimate below still works.</p>';
}
update();
