import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ampSpectrum, maxAbs } from './dsp.js';
import { drawTime, drawSpec, refreshTheme, TH, fmt } from './plots.js';
import kup from './scenes/kup.js';
import piston from './scenes/piston.js';
import disli from './scenes/disli.js';
import turbo from './scenes/turbo.js';
import rulman from './scenes/rulman.js';

const SCENES = [kup, piston, disli, turbo, rulman];
const $ = id => document.getElementById(id);

// ---------- Three.js temel kurulum ----------
const host = $('three');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.className = 'labels';
host.appendChild(labels.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.HemisphereLight(0xffffff, 0x6070a0, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(6, 10, 8);
scene.add(sun);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;

// ---------- Durum ----------
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { cur: null, group: null, ctx: null, p: {}, sig: null, t: 0, playing: !reduce, speed: 0.1, exag: 1, db: false, hover: null, dirty: false };

function sampleArr(a, t) {
  const N = a.length, u = t * S.sig.fs, i = Math.floor(u), fr = u - i;
  const i0 = ((i % N) + N) % N, i1 = (i0 + 1) % N;
  return a[i0] * (1 - fr) + a[i1] * fr;
}

function makeCtx(group) {
  return {
    THREE, group,
    get speed() { return S.speed; },
    get exag() { return S.exag; },
    sample: (a, t) => sampleArr(a, t),
    x: t => sampleArr(S.sig.x, t),
    v: t => sampleArr(S.sig.x, t) / S.sig.peak * S.exag,
    label(text, pos, parent = group, cls = '') {
      const d = document.createElement('div');
      d.className = 'lbl ' + cls; d.textContent = text;
      const o = new CSS2DObject(d); o.position.copy(pos); parent.add(o);
      return o;
    },
  };
}

function disposeGroup(g) {
  g.traverse(o => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
  });
  scene.remove(g);
}

// ---------- Sekmeler ----------
$('tabs').innerHTML = SCENES.map(s => `<a href="#${s.id}" data-id="${s.id}">${s.tab}</a>`).join('');

function switchScene(id) {
  const sc = SCENES.find(s => s.id === id) || SCENES[0];
  if (S.group) disposeGroup(S.group);
  S.cur = sc;
  S.p = Object.fromEntries(sc.controls.map(c => [c.id, c.value]));
  S.group = new THREE.Group();
  scene.add(S.group);
  S.ctx = makeCtx(S.group);
  S.sig = null;
  sc.build(S.ctx, S.p);
  camera.position.set(...sc.camera.pos);
  controls.target.set(...sc.camera.target);
  fitFov();
  controls.update();
  S.speed = sc.defaults.speed; S.exag = sc.defaults.exag; S.t = 0;
  $('gSpeed').value = Math.log10(S.speed); $('gExag').value = S.exag;
  syncGlobals();
  $('sTitle').textContent = sc.title;
  $('lesson').innerHTML = sc.lesson;
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.id === sc.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelector(`#tabs a[data-id="${sc.id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  renderControls(sc);
  recompute();
}

function renderControls(sc) {
  $('controls').innerHTML = '<h3>Parametreler</h3>' + sc.controls.map(c => {
    if (c.type === 'range') return `<label class="row" data-c="${c.id}"><span>${c.label}</span><output id="o_${c.id}"></output><input type="range" id="c_${c.id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${S.p[c.id]}"></label>`;
    if (c.type === 'select') return `<label class="row" data-c="${c.id}"><span>${c.label}</span><select id="c_${c.id}">${c.options.map(([v, t]) => `<option value="${v}"${v === S.p[c.id] ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return `<label class="row chk" data-c="${c.id}"><input type="checkbox" id="c_${c.id}"${S.p[c.id] ? ' checked' : ''}><span>${c.label}</span></label>`;
  }).join('');
  sc.controls.forEach(c => {
    const el = $('c_' + c.id);
    el.addEventListener(c.type === 'range' ? 'input' : 'change', () => {
      S.p[c.id] = c.type === 'check' ? el.checked : c.type === 'range' ? +el.value : el.value;
      syncOutputs(); S.dirty = true;
    });
  });
  syncOutputs();
}

function syncOutputs() {
  for (const c of S.cur.controls) {
    if (c.type === 'range') {
      const v = S.p[c.id], d = (String(c.step).split('.')[1] || '').length;
      $('o_' + c.id).textContent = (c.fmt ? c.fmt(v) : fmt(v, d)) + (c.unit ? ' ' + c.unit : '');
    }
    const row = document.querySelector(`[data-c="${c.id}"]`);
    if (row) row.hidden = c.show ? !c.show(S.p) : false;
  }
}

function recompute() {
  const sc = S.cur;
  if (sc.update) sc.update(S.ctx, S.p);
  const sig = sc.signal(S.p);
  sig.peak = maxAbs(sig.x) || 1;
  sig.T = sig.x.length / sig.fs;
  if (!sig.spec) sig.spec = ampSpectrum(sig.x, sig.fs);
  S.sig = sig;
  redrawSpec();
}

// ---------- Genel kontroller ----------
const fmtSpeed = s => s >= 0.995 ? 'gerçek hız (1×)' : `1/${fmt(1 / s, 1 / s < 10 ? 1 : 0)} hız`;
function syncGlobals() {
  $('oSpeed').textContent = fmtSpeed(S.speed);
  $('oExag').textContent = fmt(S.exag, 1) + '×';
  $('play').textContent = S.playing ? 'Duraklat' : 'Oynat';
}
$('gSpeed').addEventListener('input', e => { S.speed = 10 ** +e.target.value; syncGlobals(); });
$('gExag').addEventListener('input', e => { S.exag = +e.target.value; syncGlobals(); });
$('gDb').addEventListener('change', e => { S.db = e.target.checked; redrawSpec(); });
$('play').addEventListener('click', () => { S.playing = !S.playing; syncGlobals(); });
$('rewind').addEventListener('click', () => { S.t = 0; });
window.addEventListener('keydown', e => {
  if (e.code === 'Space' && !['INPUT', 'SELECT', 'BUTTON', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
    e.preventDefault(); S.playing = !S.playing; syncGlobals();
  }
});

// ---------- Grafikler ----------
const cvTime = $('cvTime'), cvSpec = $('cvSpec');
function redrawSpec() {
  if (!S.sig) return;
  const g = S.sig;
  drawSpec(cvSpec, { f: g.spec.f, a: g.spec.a, fmin: g.fmin || 0, fmax: g.fmax, markers: g.markers, bands: g.bands, db: S.db, hover: S.hover, title: g.specTitle, unit: g.unit || 'g' });
}
const hov = e => { const r = cvSpec.getBoundingClientRect(); S.hover = e.clientX - r.left; redrawSpec(); };
cvSpec.addEventListener('pointermove', hov);
cvSpec.addEventListener('pointerdown', hov);
cvSpec.addEventListener('pointerleave', () => { S.hover = null; redrawSpec(); });

// ---------- Tema ----------
function applyTheme() {
  refreshTheme();
  scene.background = new THREE.Color(TH.zone);
  redrawSpec();
}
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// ---------- Boyutlandırma ----------
function fitFov() {
  const a = camera.aspect;
  camera.fov = a < 1.25 ? Math.min(70, 38 * (1.25 / a) ** 0.75) : 38;
  camera.updateProjectionMatrix();
}
const roView = new ResizeObserver(() => {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; fitFov();
});
roView.observe(host);
const roPlots = new ResizeObserver(() => redrawSpec());
roPlots.observe(cvSpec);

// ---------- Döngü ----------
let last = performance.now(), first = true;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S.dirty) { S.dirty = false; recompute(); }
  if (S.playing) S.t += dt * S.speed;
  const sig = S.sig;
  if (S.cur && sig) {
    const tw = ((S.t % sig.T) + sig.T) % sig.T; // tampon periyodik: mekanizma ve sinyal aynı zamanı kullanır
    S.cur.animate(S.ctx, tw, S.p, sig);
    $('sHud').textContent = S.cur.hud ? S.cur.hud(S.p, tw, sig) : '';
    $('tClock').textContent = `Fiziksel zaman t = ${fmt(S.t, S.t < 1 ? 4 : 3)} s · ${fmtSpeed(S.speed)}`;
    drawTime(cvTime, { x: sig.x, fs: sig.fs, t: S.t, win: sig.window, peak: sig.peak, comps: sig.comps, compColors: sig.compColors, overlay: sig.overlay, title: sig.timeTitle, yLabel: sig.yLabel });
  }
  controls.update();
  renderer.render(scene, camera);
  labels.render(scene, camera);
  if (first) { first = false; $('loading').remove(); }
  requestAnimationFrame(frame);
}

function route() { switchScene(location.hash.slice(1) || SCENES[0].id); }
window.addEventListener('hashchange', route);
applyTheme();
route();
document.fonts?.ready.then(redrawSpec);
requestAnimationFrame(frame);
