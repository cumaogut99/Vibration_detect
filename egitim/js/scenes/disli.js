// Ders 2 — Motora bağlı dişli kutusu: diş kavrama frekansı (GMF) ve yan bantlar
import * as THREE from 'three';
import { TAU, rng, gauss, resonate, maxAbs } from '../dsp.js';
import { M, alongZ, glow, sensor, gridFloor } from '../mat.js';
import { fmt } from '../plots.js';

const Z1 = 17, Z2 = 29, MOD = 0.2, R1 = MOD * Z1 / 2, R2 = MOD * Z2 / 2, C = R1 + R2;
const X1 = -2.2, X2 = X1 + C, P1 = TAU / Z1, P2 = TAU / Z2, FW = 0.7;
const wrapPi = a => { a = ((a % TAU) + TAU) % TAU; return a > Math.PI ? a - TAU : a; };
let s = {};

// Basitleştirilmiş evolvent benzeri diş profili; broken >= 0 ise o diş kırık (kısa)
function gearGeom(Z, broken = -1, holes = 0) {
  const r = MOD * Z / 2, ra = r + MOD, rf = r - 1.25 * MOD, p = TAU / Z, sh = new THREE.Shape();
  const prof = [[rf, -0.34], [r - 0.55 * MOD, -0.28], [r, -0.245], [r + 0.55 * MOD, -0.19], [ra, -0.12],
    [ra, 0.12], [r + 0.55 * MOD, 0.19], [r, 0.245], [r - 0.55 * MOD, 0.28], [rf, 0.34]];
  let first = true;
  for (let i = 0; i < Z; i++) {
    const c = i * p;
    for (const [rr, u] of prof) {
      const R = i === broken ? Math.min(rr, r - 0.2 * MOD) : rr, a = c + u * p;
      if (first) { sh.moveTo(R * Math.cos(a), R * Math.sin(a)); first = false; } else sh.lineTo(R * Math.cos(a), R * Math.sin(a));
    }
    const am = c + 0.5 * p; sh.lineTo(rf * Math.cos(am), rf * Math.sin(am));
  }
  sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.26, 0, TAU, true); sh.holes.push(hole);
  for (let i = 0; i < holes; i++) {
    const a = i * TAU / holes, h = new THREE.Path();
    h.absarc(1.45 * Math.cos(a), 1.45 * Math.sin(a), 0.42, 0, TAU, true); sh.holes.push(h);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: FW, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1, curveSegments: 10 });
  geo.translate(0, 0, -FW / 2);
  return geo;
}

export default {
  id: 'disli',
  tab: 'Dişli kutusu',
  title: 'Dişli kutusu: diş kavrama titreşimi',
  camera: { pos: [5.5, 3.4, 12.5], target: [0, -0.6, -0.6] },
  defaults: { speed: 0.003, exag: 1 },
  controls: [
    { id: 'rpm', type: 'range', label: 'Giriş (pinyon) devri', min: 600, max: 3000, step: 60, value: 1500, unit: 'd/dk' },
    { id: 'fault', type: 'select', label: 'Durum', value: 'saglam', options: [['saglam', 'Sağlıklı dişliler'], ['kirik', 'Pinyonda kırık/çatlak diş'], ['eksantrik', 'Büyük dişlide eksantriklik'], ['asinma', 'Diş yüzeyi aşınması']] },
    { id: 'zoom', type: 'select', label: 'FFT görünümü', value: 'tam', options: [['tam', 'Tam spektrum (0 – 3,4×GMF)'], ['gmf', 'GMF çevresine yakınlaş (yan bantlar)']] },
  ],

  build(ctx) {
    const g = ctx.group;
    s = {};
    g.add(gridFloor(-3.75));
    s.box = new THREE.Group(); g.add(s.box);
    const B = s.box;
    const base = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.3, 3.2), M.iron()); base.position.y = -3.6; B.add(base);
    const house = new THREE.Mesh(new THREE.BoxGeometry(10.4, 7.0, 2.4), M.glass(0x9fb2ff, 0.08));
    house.position.y = -0.1; B.add(house);
    house.add(new THREE.LineSegments(new THREE.EdgesGeometry(house.geometry), M.line(0x1240e0, 0.4)));

    s.g1 = new THREE.Mesh(gearGeom(Z1), M.steel()); s.g1.position.x = X1; B.add(s.g1);
    s.g2 = new THREE.Mesh(gearGeom(Z2, -1, 5), M.paint(0x9aa3ad, 0.75, 0.38)); s.g2.position.x = X2; B.add(s.g2);
    for (const [gear, len, z] of [[s.g1, 4.8, -1.2], [s.g2, 4.4, 0.9]]) {
      const shaft = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(0.25, 0.25, len, 24)), M.steel());
      shaft.position.z = z; gear.add(shaft);
      const hub = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(0.5, 0.5, FW + 0.3, 32)), M.iron()); gear.add(hub);
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, FW + 0.34), M.paint(0x1240e0)); key.position.y = 0.3; gear.add(key);
    }
    for (const [x, rr] of [[X1, 0.25], [X2, 0.25]]) for (const z of [-1.2, 1.2]) {
      const brg = new THREE.Mesh(new THREE.TorusGeometry(rr + 0.16, 0.1, 12, 32), M.brass());
      brg.position.set(x, 0, z); B.add(brg);
    }
    const motor = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 40)), M.dark());
    motor.position.set(X1, 0, -4.7); g.add(motor);
    const coup = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 32)), M.paint(0x1240e0));
    coup.position.set(0, 0, 3.15); s.g2.add(coup);
    ctx.label('Çıkış mili', new THREE.Vector3(X2, -0.95, 3.15), B);

    // kırık diş işareti (pinyonla döner)
    s.mark = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.06), M.paint(0xe0412b, 0.1, 0.5));
    s.mark.position.set(R1 - 0.05, 0, FW / 2 + 0.05); s.g1.add(s.mark);
    s.markLbl = ctx.label('Kırık diş', new THREE.Vector3(R1 + 0.5, 0, FW / 2 + 0.1), s.g1, 'hot');

    s.flash = glow(0xffb020, 1); s.flash.position.set(X1 + R1, 0, FW / 2 + 0.15); B.add(s.flash);

    ctx.label(`Pinyon Z₁ = ${Z1} (motordan)`, new THREE.Vector3(X1, R1 + 0.75, 0.6), B);
    ctx.label(`Dişli Z₂ = ${Z2} (çıkış)`, new THREE.Vector3(X2, R2 + 0.55, 0.6), B);
    ctx.label('Kavrama noktası', new THREE.Vector3(X1 + R1, -0.85, 1.0), B);
    ctx.label('Motor (giriş mili)', new THREE.Vector3(X1 - 1.2, 1.2, -4.7), g);
    ctx.label('Dişli kutusu gövdesi', new THREE.Vector3(4.3, -3.0, 1.25), B);
    sensor(ctx, new THREE.Vector3(0.3, 3.4, 0), B);
    s.broken = null;
  },

  update(ctx, p) {
    const br = p.fault === 'kirik';
    if (br !== s.broken) {
      s.g1.geometry.dispose(); s.g1.geometry = gearGeom(Z1, br ? 0 : -1);
      s.broken = br;
    }
    s.mark.visible = br; s.markLbl.visible = br;
  },

  signal(p) {
    const fs = 16384, N = 16384, f1 = p.rpm / 60, f2 = f1 * Z1 / Z2, gmf = Z1 * f1, A = 1.2 * (f1 / 25);
    const r = rng(3), x = new Float32Array(N), imp = new Float32Array(N);
    const br = p.fault === 'kirik', ecc = p.fault === 'eksantrik', wear = p.fault === 'asinma';
    for (let n = 0; n < N; n++) {
      const t = n / fs, th1 = TAU * f1 * t, th2 = TAU * f2 * t, ph = Z1 * th1;
      const mesh = Math.cos(ph) + (wear ? 0.85 : 0.3) * Math.cos(2 * ph + 0.6) + (wear ? 0.55 : 0.1) * Math.cos(3 * ph + 1.3);
      let am = 1;
      if (ecc) am *= 1 + 0.55 * Math.cos(th2);
      if (br) {
        const d = wrapPi(th1);
        am *= 1 + 1.3 * Math.exp(-((d / (0.75 * P1)) ** 2));
        imp[n] = Math.exp(-(((d + 0.3 * P1) / (0.08 * P1)) ** 2));
      }
      x[n] = A * am * mesh + 0.12 * Math.cos(th1 + 0.3) + 0.08 * Math.cos(th2 + 1) + (wear ? 0.3 : 0.08) * gauss(r);
    }
    if (br) {
      const ring = resonate(imp, fs, 2400, 0.03), m = maxAbs(ring) || 1;
      for (let n = 0; n < N; n++) x[n] += 1.6 * A * ring[n] / m;
    }
    const zoom = p.zoom === 'gmf';
    const markers = [
      { f: gmf, label: 'GMF', hot: true },
      { f: 2 * gmf, label: '2×GMF', hot: wear },
      { f: 3 * gmf, label: '3×GMF', hot: wear },
      { f: f1, label: 'f₁' }, { f: f2, label: 'f₂', hot: ecc },
    ];
    if (br) for (let k = 1; k <= 7; k++) for (const sg of [-1, 1]) markers.push({ f: gmf + sg * k * f1, label: k === 1 ? (sg < 0 ? 'GMF−f₁' : 'GMF+f₁') : '', hot: true, minor: k > 1 });
    if (ecc) for (let k = 1; k <= 3; k++) for (const sg of [-1, 1]) markers.push({ f: gmf + sg * k * f2, label: k === 1 ? (sg < 0 ? 'GMF−f₂' : 'GMF+f₂') : '', hot: true, minor: k > 1 });
    return {
      fs, x, markers,
      fmin: zoom ? gmf - 7.5 * f1 : 0, fmax: zoom ? gmf + 7.5 * f1 : 3.4 * gmf,
      window: 2.2 / f1, yLabel: 'gövde ivmesi (g)', unit: 'g',
      specTitle: zoom ? 'FFT — GMF çevresi ve yan bantlar' : 'FFT — diş kavrama frekansı ve harmonikleri',
    };
  },

  animate(ctx, t, p) {
    const f1 = p.rpm / 60, th1 = TAU * f1 * t;
    s.box.position.y = ctx.v(t) * 0.07;
    s.g1.rotation.z = th1;
    s.g2.rotation.z = -th1 * Z1 / Z2 + Math.PI + P2 / 2;
    const q = ((th1 / P1) % 1 + 1) % 1, dist = Math.min(q, 1 - q);
    let I = 0.55 * Math.exp(-((dist / 0.14) ** 2)), red = false;
    if (p.fault === 'kirik') {
      const Ib = Math.exp(-((wrapPi(th1) / (0.75 * P1)) ** 2));
      if (Ib > 0.25) { I = Math.max(I, Ib); red = true; }
    }
    s.flash.material.opacity = I;
    s.flash.material.color.set(red ? 0xff3010 : 0xffb020);
    s.flash.scale.setScalar(0.5 + (red ? 1.6 : 0.7) * I);
  },

  hud(p) {
    const f1 = p.rpm / 60, f2 = f1 * Z1 / Z2;
    return `Giriş f₁ = ${fmt(f1, 1)} Hz · çıkış f₂ = ${fmt(f2, 2)} Hz · oran ${Z2}/${Z1} · GMF = Z₁·f₁ = ${Z1} × ${fmt(f1, 1)} = ${fmt(Z1 * f1, 1)} Hz`;
  },

  lesson: `
<h3>Ders notu: dişliler neden titreşir?</h3>
<p>Her diş çifti kavramaya girerken yük bir dişten diğerine aktarılır ve dişlerin esnekliği periyodik olarak değişir. Bu, her diş geçişinde küçük bir darbe üretir. Saniyedeki diş geçiş sayısı <b>diş kavrama frekansıdır</b>:</p>
<div class="eq">GMF = Z₁ · f₁ = Z₂ · f₂</div>
<p>Animasyonda kavrama noktasındaki her parlama bir diş geçişidir. Sağlıklı bir dişli kutusunda spektrum GMF ve onun harmoniklerinden (2×GMF, 3×GMF) oluşur.</p>
<h3>Arıza imzaları</h3>
<ul>
<li><b>Kırık/çatlak diş</b>: hasarlı diş her pinyon devrinde bir kez kavramaya girer ve sert bir darbe yapar. Zaman sinyalinde 1/f₁ aralıklı darbeler, spektrumda GMF'nin iki yanında <b>f₁ aralıklı çok sayıda yan bant</b> (GMF ± n·f₁) oluşur. Darbe ayrıca gövdenin rezonansını (~2,4 kHz) uyarır.</li>
<li><b>Eksantriklik / mil eğikliği</b>: kavrama kuvveti dişlinin her devrinde bir kez büyüyüp küçülür (genlik modülasyonu). GMF ± f₂ yan bantları oluşur; yan bantların aralığı <b>hangi milin</b> sorunlu olduğunu gösterir.</li>
<li><b>Diş yüzeyi aşınması</b>: diş profili bozulur, kavrama düzgün sinüs olmaktan çıkar. 2×GMF ve 3×GMF büyür, gürültü tabanı yükselir.</li>
</ul>
<p>Bu projedeki redüksiyon dişlili motorda pinyon krank devrinde döner; dolayısıyla GMF bir motor order'ıdır (Z₁×).</p>
<div class="try"><b>Deneyin</b><ul>
<li>"Pinyonda kırık diş" seçin, ardından FFT görünümünü "GMF çevresi"ne alın. Yan bantlar arasındaki mesafeyi fareyle ölçün: f₁ ≈ 25 Hz.</li>
<li>"Eksantriklik"e geçin: yan bantlar f₂ ≈ 14,7 Hz aralığa iner. Hasarlı dişli artık büyük dişlidir.</li>
<li>Kırık dişte zaman sinyaline bakın: her 40 ms'de bir (1/f₁) darbe tekrarlanır.</li>
</ul></div>`,
};
