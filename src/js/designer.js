// Design yours — form, estimate and 3D view. Logic lives in designer-core.js, prices in designer-prices.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const core = window.DesignerCore;
const prices = window.DesignerPrices;
const form = document.querySelector('[data-designer-form]');
const viewerEl = document.querySelector('[data-designer-viewer]');
const summaryEl = document.querySelector('[data-designer-summary]');

const state = {
  product: 'catio', building: 'lean-to', width: 2400, depth: 1200, door: 'front',
  options: {}, extras: {}
};

/* ---------------- Form ---------------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => prices.currency + n.toLocaleString('en-GB');

function radioGroup(name, label, items, value) {
  return `<fieldset class="designer__group"><legend>${label}</legend><div class="designer__choices">` +
    items.map(i => `<label class="designer__choice"><input type="radio" name="${name}" value="${i.value}"${i.value === value ? ' checked' : ''}><span>${esc(i.label)}</span></label>`).join('') +
    `</div></fieldset>`;
}

function renderForm() {
  const L = core.LIMITS;
  let html = '';
  html += `<div class="designer__step"><h2 class="designer__step-title"><span>1</span> Choose</h2>`;
  html += radioGroup('product', 'What are you building?', [{ value: 'catio', label: 'Catio' }, { value: 'aviary', label: 'Aviary' }], state.product);
  html += radioGroup('building', 'Building type', Object.keys(core.BUILDINGS).map(k => ({ value: k, label: core.BUILDINGS[k].label })), state.building);
  html += `<p class="designer__note"><a href="${window.DESIGNER_BASE || ''}/building-types/">What's the difference?</a></p></div>`;

  html += `<div class="designer__step"><h2 class="designer__step-title"><span>2</span> Size</h2>`;
  html += `<div class="designer__sizes">
    <label class="designer__field">Width (mm)<input type="number" name="width" min="${L.width[0]}" max="${L.width[1]}" step="50" value="${state.width}"></label>
    <label class="designer__field">Depth (mm)<input type="number" name="depth" min="${L.depth[0]}" max="${L.depth[1]}" step="50" value="${state.depth}"></label>
  </div>
  <div class="designer__presets" aria-label="Quick sizes">${core.PRESETS.map(p => `<button type="button" class="designer__preset${p.width === state.width && p.depth === state.depth ? ' is-active' : ''}" data-preset="${p.width}x${p.depth}" title="about ${esc(p.feet)}">${esc(p.label)} <small>(${esc(p.feet)})</small></button>`).join('')}</div>
  <p class="designer__fit" data-fit></p>
  <p class="designer__note">${esc(core.heights(state.building))}. Width ${L.width[0]}–${L.width[1]} mm, depth ${L.depth[0]}–${L.depth[1]} mm.</p>`;
  html += radioGroup('door', 'Door position', [{ value: 'front', label: 'Front' }, { value: 'left', label: 'Left side' }, { value: 'right', label: 'Right side' }], state.door);
  html += `</div>`;

  html += `<div class="designer__step"><h2 class="designer__step-title"><span>3</span> Build options</h2>`;
  core.optionsFor(state.product, prices).forEach(o => {
    const val = state.options[o.key] || o.choices[0].value;
    html += `<label class="designer__field">${esc(o.label)}<select name="option:${o.key}">` +
      o.choices.map(c => `<option value="${c.value}"${c.value === val ? ' selected' : ''}>${esc(c.label)}</option>`).join('') + `</select></label>`;
  });
  html += `</div>`;

  html += `<div class="designer__step"><h2 class="designer__step-title"><span>4</span> Extras</h2><div class="designer__extras">`;
  core.extrasFor(state.product, prices).forEach(x => {
    const v = state.extras[x.key];
    if (x.kind === 'qty') {
      html += `<label class="designer__extra"><span>${esc(x.label)}</span><input type="number" name="extra:${x.key}" min="0" max="${x.max || 10}" value="${v || 0}"></label>`;
    } else {
      html += `<label class="designer__extra designer__extra--check"><input type="checkbox" name="extra:${x.key}"${v ? ' checked' : ''}><span>${esc(x.label)}</span></label>`;
    }
  });
  html += `</div></div>`;
  form.innerHTML = html;
}

function readForm(e) {
  const t = e && e.target;
  const fd = new FormData(form);
  const productBefore = state.product;
  state.product = fd.get('product') || 'catio';
  state.building = fd.get('building') || 'lean-to';
  state.door = fd.get('door') || 'front';
  // Only clamp sizes once the user leaves the box (change), so typing isn't interrupted
  ['width', 'depth'].forEach(k => {
    const raw = Number(fd.get(k));
    if (raw) state[k] = core.clampSize(raw, k);
  });
  core.optionsFor(state.product, prices).forEach(o => { state.options[o.key] = fd.get('option:' + o.key) || o.choices[0].value; });
  const extras = {};
  core.extrasFor(state.product, prices).forEach(x => {
    const el = form.elements['extra:' + x.key];
    if (!el) return;
    extras[x.key] = x.kind === 'qty' ? Math.max(0, Math.min(x.max || 10, parseInt(el.value, 10) || 0)) : el.checked;
  });
  state.extras = extras;
  if (state.product !== productBefore || (t && (t.name === 'building'))) {
    if (state.product !== productBefore) state.options = {};
    renderForm();
  }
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
    <p>${esc(core.BUILDINGS[state.building].label)} ${esc(state.product)}, ${state.width} × ${state.depth} mm · ${esc(core.heights(state.building))}</p>
    <ul class="designer__sides">${sides}</ul>
    <p><strong>${c.wall + c.door + c.roof + c.half}</strong> mesh panels, of which <strong>${c.half}</strong> are 600 mm half panels and <strong>${c.bespoke}</strong> bespoke${c.infill ? `, plus <strong>${c.infill}</strong> timber infill strip${c.infill > 1 ? 's' : ''}` : ''}.</p>
    <table class="designer__estimate">
      <tbody>${est.lines.map(l => `<tr><td>${esc(l.label)}</td><td><span class="${tbc}">${money(l.amount)}</span></td></tr>`).join('')}</tbody>
      <tfoot><tr><th>Estimated total</th><th><span class="${tbc}">${money(est.total)}</span></th></tr></tfoot>
    </table>
    <p class="designer__disclaimer">This is an estimate only. Prices are subject to an official quote after we've seen photos and measurements of your space. Bespoke panels are priced as full panels.${prices.confirmed ? '' : ' <span class="tbc">Prices shown are placeholders and not yet confirmed.</span>'}</p>
    <a class="button" href="${mail}">Send this design for a quote</a>
    <p class="designer__note">Already have a quote? <a href="${window.DESIGNER_BASE || ''}/order/">Place your order</a>.</p>`;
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
  else if (solid === 'solid') mat = new THREE.MeshLambertMaterial({ color: 0x2f4a3a, side: THREE.DoubleSide });
  else mat = new THREE.MeshBasicMaterial({ map: scene.userData.meshTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  g.add(new THREE.Mesh(geo, mat));
  for (let i = 0; i < points.length; i++) g.add(beam(points[i], points[(i + 1) % points.length], color));
  return g;
}

// Roof height (mm) at depth z (0 = front)
function roofHeight(z, d) {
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
  let doorDone = false;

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
        else if (roofCover === 'full-clear') cover = 'clear';
        else if ((roofCover === 'part-clear' || roofCover === 'part-solid') && roofIndex < Math.ceil(totalRoof / 2)) cover = roofCover === 'part-clear' ? 'clear' : 'solid';
        g.add(panel(pts, kind, cover));
        roofIndex++;
      });
    });
  });

  // House wall for lean-to
  if (d.building === 'lean-to') {
    const house = new THREE.Mesh(new THREE.BoxGeometry((W + 1200) * M, 3000 * M, 0.2), new THREE.MeshLambertMaterial({ color: 0xe9e4da }));
    house.position.set(W / 2 * M, 1.5, D * M + 0.12); g.add(house);
  }

  // Shelves (catio) along the left side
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

  // centre the model
  g.position.set(-W / 2 * M, 0, -D / 2 * M);
  return g;
}

let lastSize = null;
function render3D() {
  if (!scene) return;
  if (model) { scene.remove(model); model.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  model = buildModel(state);
  scene.add(model);
  const key = state.width + 'x' + state.depth;
  if (key !== lastSize) {
    lastSize = key;
    const r = Math.max(state.width, state.depth) * M;
    camera.position.set(r * 1.0 + 1.2, 2.4, r * -1.25 - 1.6);
    controls.target.set(0, 1.0, 0);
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

form.addEventListener('click', e => {
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  const [w, d] = b.dataset.preset.split('x').map(Number);
  state.width = core.clampSize(w, 'width');
  state.depth = core.clampSize(d, 'depth');
  form.elements.width.value = state.width;
  form.elements.depth.value = state.depth;
  update();
});

function update() { renderFit(); renderSummary(); render3D(); }

renderForm();
try { initScene(); } catch (e) {
  viewerEl.innerHTML = '<p class="designer__loading">Sorry — the 3D view couldn\'t start in this browser, but your estimate below still works.</p>';
}
update();
