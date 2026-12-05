// Ders 1 — Sıralı 4 silindirli, 4 zamanlı motor: krank-biyel-piston ve blok titreşimi
import * as THREE from 'three';
import { TAU, rng, gauss, resonate, maxAbs } from '../dsp.js';
import { M, alongX, glow, sensor, gridFloor } from '../mat.js';
import { fmt } from '../plots.js';

const R = 0.5, L = 1.7, LAM = R / L;
const XS = [-1.95, -0.65, 0.65, 1.95];
const PH = [0, Math.PI, Math.PI, 0];                 // krank muylusu açıları (1-4 aynı, 2-3 aynı)
const FIRE = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];  // ateşleme sırası 1-3-4-2 (720° çevrim içinde)
const CYC = 4 * Math.PI;
const pistonY = a => R * Math.cos(a) + Math.sqrt(L * L - R * R * Math.sin(a) ** 2);
function firePhase(psi, k) {           // ateşlemeden bu yana krank açısı (rad), -2π..2π
  let d = ((psi - FIRE[k]) % CYC + CYC) % CYC;
  return d > TAU ? d - CYC : d;
}
const gasPulse = d => Math.exp(-(((d - 0.26) / 0.32) ** 2));
let s = {};

export default {
  id: 'piston',
  tab: 'Piston ve krank',
  title: 'Piston-krank mekanizması ve blok titreşimi',
  camera: { pos: [5.6, 3.6, 9.4], target: [0, 1.05, 0] },
  defaults: { speed: 0.02, exag: 1 },
  controls: [
    { id: 'rpm', type: 'range', label: 'Motor devri', min: 600, max: 3000, step: 60, value: 1200, unit: 'd/dk' },
    { id: 'fault', type: 'select', label: 'Durum', value: 'saglam', options: [['saglam', 'Sağlıklı motor'], ['misfire', 'Tekleme (misfire)'], ['unbalance', 'Krank/volan dengesizliği']] },
    { id: 'cyl', type: 'select', label: 'Tekleyen silindir', value: '3', options: [['1', 'Silindir 1'], ['2', 'Silindir 2'], ['3', 'Silindir 3'], ['4', 'Silindir 4']], show: p => p.fault === 'misfire' },
  ],

  build(ctx) {
    const g = ctx.group;
    s = { rods: [], pis: [], fl: [], num: [] };
    g.add(gridFloor(-1.95));
    s.eng = new THREE.Group(); g.add(s.eng);
    const E = s.eng;

    // motor takozları
    for (const x of [-2.1, 2.1]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.55, 24), M.rubber());
      m.position.set(x, -1.68, 0); g.add(m);
    }
    // blok (yarı saydam), yağ karteri, silindir kapağı
    const box = (w, h, d, y, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.y = y; E.add(m); return m; };
    const crankcase = box(5.4, 2.0, 1.9, -0.3, M.glass(0x9fb2ff, 0.12));
    const upper = box(5.4, 2.05, 1.3, 1.725, M.glass(0x9fb2ff, 0.12));
    for (const m of [crankcase, upper]) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), M.line(0x1240e0, 0.45)));
    box(5.0, 0.4, 1.6, -1.5, M.dark());
    box(5.4, 0.55, 1.3, 3.02, M.iron());
    box(5.0, 0.3, 1.0, 3.45, M.paint(0x1240e0, 0.3, 0.35));
    XS.forEach((x, k) => {
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 1.75, 40, 1, true), M.glass(0xb8c6ff, 0.2));
      liner.position.set(x, 1.875, 0); E.add(liner);
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 12), M.alu());
      plug.position.set(x, 3.75, 0); E.add(plug);
      s.num[k] = ctx.label(`${k + 1}`, new THREE.Vector3(x, 3.02, 0.75), E, 'num');
    });

    // krank mili
    s.crank = new THREE.Group(); E.add(s.crank);
    const steel = M.steel(), iron = M.iron();
    s.crank.add(new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.17, 0.17, 6.6, 24)), steel));
    XS.forEach((x, k) => {
      const phi = PH[k];
      const pin = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 24)), steel);
      pin.position.set(x, R * Math.cos(phi), R * Math.sin(phi)); s.crank.add(pin);
      for (const dx of [-0.28, 0.28]) {
        const web = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.2, 0.62), iron);
        web.position.set(x + dx, 0.1 * Math.cos(phi), 0.1 * Math.sin(phi)); web.rotation.x = phi; s.crank.add(web);
      }
    });
    const fly = new THREE.Mesh(alongX(new THREE.CylinderGeometry(1.05, 1.05, 0.18, 64)), iron);
    fly.position.x = -3.15; s.crank.add(fly);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.12), M.paint(0xe0412b));
    mark.position.set(-3.15, 0.92, 0); s.crank.add(mark);
    const pul = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 40)), M.dark());
    pul.position.x = 3.1; s.crank.add(pul);
    s.fly = fly;

    // biyeller ve pistonlar
    XS.forEach((x, k) => {
      const rod = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, L, 0.1), steel); body.position.y = L / 2; rod.add(body);
      rod.add(new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 24)), steel));
      const small = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 20)), steel); small.position.y = L; rod.add(small);
      E.add(rod); s.rods[k] = rod;
      const pis = new THREE.Group();
      pis.add(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.62, 40), M.alu()));
      for (const yy of [0.18, 0.24]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.442, 0.012, 6, 40), M.dark());
        ring.rotation.x = Math.PI / 2; ring.position.y = yy; pis.add(ring);
      }
      E.add(pis); s.pis[k] = pis;
      const fl = glow(0xff7a18, 1); E.add(fl); s.fl[k] = fl;
    });
    s.light = new THREE.PointLight(0xff8a2a, 0, 5, 1.5); E.add(s.light);

    ctx.label('Piston', new THREE.Vector3(0.75, 0, 0.3), s.pis[3]);
    ctx.label('Biyel', new THREE.Vector3(0.25, L * 0.45, 0.1), s.rods[3]);
    ctx.label('Krank mili', new THREE.Vector3(3.55, -0.55, 0.4), E);
    ctx.label('Volan', new THREE.Vector3(-3.2, -1.35, 0.5), E);
    ctx.label('Silindir no.', new THREE.Vector3(-3.55, 3.02, 0.75), E);
    ctx.label('Motor takozu', new THREE.Vector3(2.1, -1.95, 0.6), g);
    sensor(ctx, new THREE.Vector3(1.3, -0.4, 0.95), E, 'z');
  },

  update(ctx, p) {
    s.num.forEach((l, k) => { l.element.className = 'lbl num' + (p.fault === 'misfire' && +p.cyl === k + 1 ? ' hot' : ''); l.element.textContent = `${k + 1}` + (p.fault === 'misfire' && +p.cyl === k + 1 ? ' · tekliyor' : ''); });
  },

  signal(p) {
    const fs = 4096, N = 8192, f = p.rpm / 60, w = TAU * f, ks = (f / 20) ** 2;
    const mis = p.fault === 'misfire' ? +p.cyl - 1 : -1, r = rng(5);
    const pulse = new Float32Array(N), healthy = new Float32Array(N), x = new Float32Array(N);
    for (let n = 0; n < N; n++) {
      const th = w * n / fs, psi = th % CYC;
      let inert = 0, gas = 0, gasH = 0;
      for (let k = 0; k < 4; k++) {
        const a = th + PH[k];
        inert += Math.cos(a) + LAM * Math.cos(2 * a);   // 1. dereceler birbirini götürür, 2. dereceler toplanır
        const gp = gasPulse(firePhase(psi, k));
        gas += (k === mis ? 0.05 : 1) * gp; gasH += gp;
      }
      pulse[n] = gas; healthy[n] = gasH;
      x[n] = 0.75 * ks * inert / (4 * LAM) + 0.5 * (gas - 0.9);
      if (p.fault === 'unbalance') x[n] += 0.55 * ks * Math.cos(th + 0.4);
    }
    const ring = resonate(pulse, fs, 680, 0.05), norm = maxAbs(resonate(healthy, fs, 680, 0.05)) || 1;
    let mean = 0;
    for (let n = 0; n < N; n++) { x[n] += 0.3 * ring[n] / norm + 0.04 * gauss(r); mean += x[n] / N; }
    for (let n = 0; n < N; n++) x[n] -= mean;

    const mf = p.fault === 'misfire';
    const ords = [[1, '1×'], [2, '2× ateşleme'], [4, '4×'], [6, '6×'], [8, '8×']];
    if (mf) ords.push([0.5, '½×'], [1.5, '1½×'], [2.5, '2½×'], [3.5, '']);
    const hotH = mf ? [0.5, 1, 1.5, 2.5, 3.5] : p.fault === 'unbalance' ? [1] : [2];
    const markers = ords.map(([o, l]) => ({ f: o * f, label: l, hot: hotH.includes(o), minor: !hotH.includes(o) && o !== 2 }));
    return {
      fs, x, markers, fmin: 0, fmax: 8.6 * f, window: 4 / f,
      yLabel: 'blok dikey ivmesi (g)', unit: 'g',
      specTitle: 'FFT — tepeler motor devrinin katları (order)',
    };
  },

  animate(ctx, t, p) {
    const f = p.rpm / 60, th = TAU * f * t, psi = th % CYC, mis = p.fault === 'misfire' ? +p.cyl - 1 : -1;
    s.eng.position.y = ctx.v(t) * 0.16;
    s.crank.rotation.x = th;
    let best = 0, bk = 0;
    XS.forEach((x, k) => {
      const a = th + PH[k], yp = R * Math.cos(a), zp = R * Math.sin(a), ypis = pistonY(a);
      s.rods[k].position.set(x, yp, zp);
      s.rods[k].rotation.x = Math.atan2(-zp, ypis - yp);
      s.pis[k].position.set(x, ypis + 0.12, 0);
      const d = firePhase(psi, k);
      let I = d >= 0 && d < 2 ? Math.exp(-d / 0.45) : 0;
      if (k === mis) I = 0;
      const fl = s.fl[k];
      fl.material.opacity = I; fl.position.set(x, ypis + 0.12 + 0.36, 0); fl.scale.setScalar(0.5 + 0.7 * I);
      if (I > best) { best = I; bk = k; }
    });
    s.light.intensity = best * 6;
    s.light.position.set(XS[bk], 2.6, 0.4);
  },

  hud(p, t) {
    const f = p.rpm / 60, th = TAU * f * t, deg = v => Math.round(((v * 180 / Math.PI) % 360 + 360) % 360);
    const cyc = Math.round(((th % CYC) * 180 / Math.PI)) % 720;
    let firing = '';
    for (let k = 0; k < 4; k++) { const d = firePhase(th % CYC, k); if (d >= 0 && d < Math.PI) firing = `güç zamanında: silindir ${k + 1}`; }
    return `${fmt(p.rpm)} d/dk = ${fmt(f, 1)} Hz · krank açısı ${deg(th)}° · çevrim ${cyc}°/720° · ${firing} · ateşleme sırası 1-3-4-2`;
  },

  lesson: `
<h3>Ders notu: krank mekanizması neden titreşir?</h3>
<p>Piston her devirde iki kez durup yön değiştirir. Bu ivmelenme, bloğa <b>atalet kuvveti</b> olarak geri döner. Biyel sonlu uzunlukta olduğundan piston hareketi saf sinüs değildir:</p>
<div class="eq">a<sub>piston</sub> ≈ −rω²·(cos θ + λ·cos 2θ),  λ = r/l</div>
<ul>
<li><b>1. derece (1×)</b>: sıralı 4 silindirde 1-4 ve 2-3 pistonları zıt yönde hareket eder, 1× kuvvetler birbirini götürür.</li>
<li><b>2. derece (2×)</b>: cos 2θ terimleri dört silindirde de aynı fazdadır ve toplanır. Sıralı 4 silindirli motorun karakteristik dikey titreşimi budur; genliği devrin karesiyle artar.</li>
<li><b>Yanma</b>: 4 zamanlı motor her silindiri 720°'de bir ateşler. 4 silindirde devir başına 2 ateşleme olur, yani ateşleme frekansı <b>2×</b>'tir. Gaz kuvvetleri bloğu tork yönünde iter ve 2×, 4×, 6× harmoniklerini üretir.</li>
</ul>
<p><b>Order (derece) analizi</b>: frekans devire bölünür, order = f / f<sub>devir</sub>. Devir değişse de arıza imzası aynı order'da kalır; bu yüzden motor spektrumları order ekseninde okunur. Grafikteki etiketler order'dır.</p>
<h3>Arıza imzaları</h3>
<ul>
<li><b>Tekleme (misfire)</b>: bir silindir yanmazsa sinyalin periyodu 1 devirden 2 devire (720°) uzar. Spektrumda <b>½×, 1½×, 2½×…</b> yarım order'ları ortaya çıkar. Zaman sinyalinde her iki devirde bir eksik darbe görülür.</li>
<li><b>Krank/volan dengesizliği</b>: dönen kütle merkezden kaçıktır, <b>1×</b> tepesi büyür ve genliği devrin karesiyle artar.</li>
</ul>
<div class="try"><b>Deneyin</b><ul>
<li>Durumu "Tekleme" yapın: 3. silindirde alev sönmesini izleyin, FFT'de ½× ailesinin belirdiğine bakın.</li>
<li>Devri 1200'den 2400'e çıkarın: tepeler sağa kayar ama order etiketleriyle hizalı kalır. 2× genliğinin ~4 kat arttığını görün (ω²).</li>
<li>dB ölçeğini açın: küçük yarım order'lar ve yapısal rezonansın izleri daha net görünür.</li>
</ul></div>`,
};
