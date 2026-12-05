// Ders 0 — Üç frekans bileşenli küp: Fourier fikrinin en sade hali
import * as THREE from 'three';
import { TAU, rng, gauss } from '../dsp.js';
import { M, springGeom, gridFloor } from '../mat.js';
import { fmt } from '../plots.js';

const COLS = ['#e0412b', '#e69a00', '#0a9b9b'];
const NAMES = ['f₁', 'f₂', 'f₃'];
const BASE = 2.2, K = 0.55, NT = 220;
let s = {};

export default {
  id: 'kup',
  tab: 'Küp: üç frekans',
  title: 'Üç frekans bileşenli küp',
  camera: { pos: [0.6, 3.6, 13.2], target: [0.3, 1.9, 0] },
  defaults: { speed: 0.15, exag: 1 },
  controls: [
    { id: 'f1', type: 'range', label: 'f₁ frekansı', min: 0.5, max: 12, step: 0.5, value: 1, unit: 'Hz' },
    { id: 'a1', type: 'range', label: 'A₁ genliği', min: 0, max: 2, step: 0.05, value: 1, unit: 'mm' },
    { id: 'f2', type: 'range', label: 'f₂ frekansı', min: 0.5, max: 12, step: 0.5, value: 3, unit: 'Hz' },
    { id: 'a2', type: 'range', label: 'A₂ genliği', min: 0, max: 2, step: 0.05, value: 0.6, unit: 'mm' },
    { id: 'f3', type: 'range', label: 'f₃ frekansı', min: 0.5, max: 12, step: 0.5, value: 8, unit: 'Hz' },
    { id: 'a3', type: 'range', label: 'A₃ genliği', min: 0, max: 2, step: 0.05, value: 0.35, unit: 'mm' },
    { id: 'noise', type: 'range', label: 'Ölçüm gürültüsü', min: 0, max: 0.5, step: 0.05, value: 0, unit: 'mm' },
    { id: 'comps', type: 'check', label: 'Bileşenleri zaman grafiğinde göster', value: true },
  ],

  build(ctx) {
    const g = ctx.group;
    s = {};
    g.add(gridFloor(0));
    const mk = (x, size, color) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), M.paint(color));
      cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), M.line(0x0b1020, 0.35)));
      cube.position.set(x, BASE, 0); g.add(cube);
      const spring = new THREE.Mesh(springGeom(size * 0.3, 9), M.steel());
      spring.position.set(x, 0, 0); g.add(spring);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.5, size * 0.56, 0.08, 32), M.dark());
      foot.position.set(x, 0.04, 0); g.add(foot);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3));
      const trail = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
      trail.frustumCulled = false; g.add(trail);
      return { cube, spring, trail, x, size };
    };
    s.main = mk(-1.4, 1.2, '#1240e0');
    s.comps = [mk(2.0, 0.7, COLS[0]), mk(3.6, 0.7, COLS[1]), mk(5.2, 0.7, COLS[2])];
    // kaydedici kağıdı
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.55 }));
    paper.position.set(-4.3, BASE, -0.05); g.add(paper);
    ctx.label('Toplam hareket x(t) = bileşenlerin toplamı', new THREE.Vector3(-2.6, 4.35, 0));
    s.lbl = [0, 1, 2].map(i => ctx.label('', new THREE.Vector3(2.0 + 1.6 * i, 3.75, 0)));
    ctx.label('Yay (kütle-yay sistemi)', new THREE.Vector3(-1.4, 0.5, 0.9));
  },

  update(ctx, p) {
    [0, 1, 2].forEach(i => {
      s.lbl[i].element.textContent = `${NAMES[i]} = ${fmt(p['f' + (i + 1)], 1)} Hz`;
      s.lbl[i].element.style.borderColor = COLS[i];
    });
  },

  signal(p) {
    const fs = 256, N = 4096, r = rng(11), ph = [0, 0.9, 2.1];
    const F = [p.f1, p.f2, p.f3], A = [p.a1, p.a2, p.a3];
    const all = [0, 1, 2].map(() => new Float32Array(N)), x = new Float32Array(N);
    for (let n = 0; n < N; n++) {
      const t = n / fs; let sum = 0;
      for (let i = 0; i < 3; i++) { const v = A[i] * Math.sin(TAU * F[i] * t + ph[i]); all[i][n] = v; sum += v; }
      x[n] = sum + p.noise * gauss(r);
    }
    return {
      fs, x, all,
      comps: p.comps ? all : null, compColors: COLS,
      markers: F.map((f, i) => ({ f, label: `${NAMES[i]} = ${fmt(f, 1)} Hz`, color: COLS[i] })),
      fmin: 0, fmax: Math.max(...F) * 1.3 + 1, window: 2,
      yLabel: 'yer değiştirme (mm)', unit: 'mm',
      specTitle: 'FFT: her bileşen kendi frekansında bir tepe',
    };
  },

  animate(ctx, t, p, sig) {
    const k = K * ctx.exag, W = sig.window;
    const upd = (o, arr, len) => {
      const y = BASE + k * ctx.sample(arr, t);
      o.cube.position.y = y;
      o.spring.scale.y = Math.max(0.05, y - o.size / 2);
      const pos = o.trail.geometry.attributes.position.array;
      for (let j = 0; j < NT; j++) {
        const u = j / (NT - 1);
        pos[3 * j] = o.x - o.size / 2 - u * len;
        pos[3 * j + 1] = BASE + k * ctx.sample(arr, t - u * W);
        pos[3 * j + 2] = 0;
      }
      o.trail.geometry.attributes.position.needsUpdate = true;
    };
    upd(s.main, sig.x, 4.5);
    s.comps.forEach((o, i) => upd(o, sig.all[i], 0.85));
  },

  hud: p => `x(t) = ${fmt(p.a1, 2)}·sin(2π·${fmt(p.f1, 1)}·t) + ${fmt(p.a2, 2)}·sin(2π·${fmt(p.f2, 1)}·t) + ${fmt(p.a3, 2)}·sin(2π·${fmt(p.f3, 1)}·t)  [mm]`,

  lesson: `
<h3>Ders notu: titreşim = sinüslerin toplamı</h3>
<p>Mavi küp tek bir yayın üzerinde gibi görünse de hareketi üç ayrı sinüsün toplamıdır. Sağdaki üç renkli küp bu bileşenleri tek tek gösterir; mavi küpün yüksekliği her an onların yüksekliklerinin toplamıdır.</p>
<div class="eq">x(t) = A₁sin(2πf₁t) + A₂sin(2πf₂t) + A₃sin(2πf₃t)</div>
<p><b>Zaman grafiği</b> bu karmaşık hareketi gösterir: göz ile kaç bileşen olduğunu söylemek zordur. <b>FFT</b> (Hızlı Fourier Dönüşümü) aynı sinyali frekans eksenine açar: her bileşen kendi frekansında bir tepe olur ve tepe yüksekliği o bileşenin genliğine eşittir.</p>
<p>Motor arıza tespitinin özü budur: makinedeki her mekanizma (krank, dişli, rulman, rotor) kendine özgü bir frekansta titreşim üretir. FFT'de hangi frekansta tepe büyüdüğüne bakarak hangi parçanın sorunlu olduğunu buluruz.</p>
<ul>
<li><b>Frekans çözünürlüğü</b> Δf = 1/T. Burada kayıt süresi T = 16 s, yani Δf = 0,0625 Hz.</li>
<li><b>Örnekleme</b> fs = 256 Hz. Görülebilen en yüksek frekans fs/2 = 128 Hz (Nyquist).</li>
<li>Ağır çekim yalnızca animasyonu yavaşlatır; frekanslar fiziksel zamana göredir.</li>
</ul>
<div class="try"><b>Deneyin</b><ul>
<li>A₂'yi 0 yapın: turuncu küp durur, FFT'deki f₂ tepesi kaybolur.</li>
<li>f₃'ü f₂'ye yaklaştırın (ör. 3 ve 3,5 Hz): zaman sinyalinde <i>vuru</i> (genliğin yavaşça büyüyüp küçülmesi) oluşur, FFT yine iki ayrı tepe gösterir.</li>
<li>Gürültüyü artırın: zaman sinyali bozulur ama FFT tepeleri gürültü tabanının üzerinde net kalır. Gerçek ölçümlerde FFT'nin gücü buradadır.</li>
</ul></div>`,
};
