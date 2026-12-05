// Ders 4 — Alternatör ön rulmanı (6203): BPFO/BPFI/BSF/FTF, darbe-rezonans ve zarf analizi
import * as THREE from 'three';
import { TAU, rng, gauss, hash01, envelope, ampSpectrum } from '../dsp.js';
import { M, alongZ, glow, sensor, gridFloor } from '../mat.js';
import { fmt } from '../plots.js';

const NB = 8, DD = 6.75 / 28.5, RP = 2.0, RB = DD * RP, W = 1.0, G = RB * 1.03;
const FN = 3300, TD = 0.00055, BAND = [2300, 4500];
const freqs = f => ({ BPFO: NB / 2 * f * (1 - DD), BPFI: NB / 2 * f * (1 + DD), FTF: f / 2 * (1 - DD), BSF: f / (2 * DD) * (1 - DD * DD) });
const load = a => 0.12 + 0.88 * Math.max(0, Math.cos(a - Math.PI / 2)) ** 1.5;   // yük bölgesi üstte (kayış yukarı çeker)
const groove = y => Math.sqrt(Math.max(0, G * G - y * y));
let s = {};

// Aktif arızanın son darbesinden bu yana geçen süre ve yük katsayısı
function lastEvent(t, f, F, fault) {
  if (fault === 'dis') { const ph = NB * (F.FTF * t - 0.25), k = Math.floor(ph); return { tau: (ph - k) / F.BPFO, k, L: 1 }; }
  if (fault === 'ic') { const ph = NB * ((f - F.FTF) * t + 0.25), k = Math.floor(ph), tau = (ph - k) / F.BPFI; return { tau, k, L: load(TAU * f * (t - tau) + Math.PI / 2) }; }
  if (fault === 'bilye') { const ph = TAU * F.FTF * t * (1 + RP / RB) / Math.PI, k = Math.floor(ph), tau = (ph - k) / (2 * F.BSF); return { tau, k, L: load(TAU * F.FTF * (t - tau)) }; }
  return null;
}

export default {
  id: 'rulman',
  tab: 'Alternatör rulmanı',
  title: 'Alternatör rulmanı: darbe, rezonans ve zarf analizi',
  camera: { pos: [2.6, 2.4, 11.2], target: [0, 1.0, 0] },
  defaults: { speed: 0.003, exag: 1 },
  controls: [
    { id: 'rpm', type: 'range', label: 'Alternatör devri', min: 1800, max: 7200, step: 60, value: 3780, unit: 'd/dk' },
    { id: 'fault', type: 'select', label: 'Rulman durumu', value: 'dis', options: [['saglam', 'Sağlam rulman'], ['dis', 'Dış bilezikte çukurcuk (BPFO)'], ['ic', 'İç bilezikte çukurcuk (BPFI)'], ['bilye', 'Bilyede hasar (BSF)']] },
    { id: 'sev', type: 'range', label: 'Hasar şiddeti', min: 0.2, max: 2, step: 0.1, value: 1, unit: '×' },
    { id: 'mode', type: 'select', label: 'Spektrum türü', value: 'ham', options: [['ham', 'Ham FFT (0 – 8 kHz)'], ['zarf', 'Zarf (envelope) spektrumu']] },
  ],

  build(ctx) {
    const g = ctx.group;
    s = { balls: [], dots: [] };
    g.add(gridFloor(-4.2));
    s.house = new THREE.Group(); g.add(s.house);
    const H = s.house;

    // dış bilezik (sabit)
    const V = (x, y) => new THREE.Vector2(x, y);
    const yy = []; for (let i = 0; i <= 16; i++) yy.push(0.42 - 0.84 * i / 16);
    const Ro = RP + RB + 0.5, shO = RP + groove(0.42), shI = RP - groove(0.42);
    const outerPts = [V(Ro, -W / 2), V(Ro, W / 2), V(shO, W / 2), ...yy.map(y => V(RP + groove(y), y)), V(shO, -W / 2), V(Ro, -W / 2)];
    const outer = new THREE.Mesh(alongZ(new THREE.LatheGeometry(outerPts, 128)), Object.assign(M.steel(), { side: THREE.DoubleSide }));
    H.add(outer);
    // iç bilezik + mil + kasnak (döner)
    s.inner = new THREE.Group(); H.add(s.inner);
    const innerPts = [V(0.8, W / 2), V(shI, W / 2), ...yy.map(y => V(RP - groove(y), y)), V(shI, -W / 2), V(0.8, -W / 2), V(0.8, W / 2)];
    s.inner.add(new THREE.Mesh(alongZ(new THREE.LatheGeometry(innerPts, 128)), Object.assign(M.steel(), { side: THREE.DoubleSide })));
    const shaft = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(0.8, 0.8, 5.2, 40)), M.iron()); shaft.position.z = -0.9; s.inner.add(shaft);
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 5.2), M.paint(0x1240e0)); key.position.set(0, 0.8, -0.9); s.inner.add(key);
    const pulley = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(1.0, 1.0, 0.7, 48)), M.glass(0x3a4256, 0.35)); pulley.position.z = 1.75; s.inner.add(pulley);
    for (const z of [1.55, 1.75, 1.95]) {
      const gv = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 48), M.glass(0x3a4256, 0.45)); gv.position.z = z; s.inner.add(gv);
    }
    // kayış (yukarı çeker)
    const belt = M.glass(0x15171c, 0.32);
    for (const x of [-1.06, 1.06]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 0.6), belt); b.position.set(x, 2.3, 1.75); g.add(b); }
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.06, 6, 48, Math.PI), belt);
    wrap.rotation.z = Math.PI; wrap.scale.z = 5; wrap.position.z = 1.75; g.add(wrap);

    // kafes
    s.cage = new THREE.Group(); H.add(s.cage);
    const brass = M.brass();
    for (const z of [-0.43, 0.43]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(RP, 0.06, 10, 96), brass); ring.position.z = z; s.cage.add(ring); }
    for (let i = 0; i < NB; i++) {
      const a = (i + 0.5) * TAU / NB, br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.86), brass);
      br.position.set(RP * Math.cos(a), RP * Math.sin(a), 0); br.rotation.z = a; s.cage.add(br);
    }
    // bilyeler (her birinin dönüşünü gösteren nokta)
    for (let i = 0; i < NB; i++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(new THREE.SphereGeometry(RB, 36, 24), M.steel()));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), M.dark()); dot.position.set(RB * 0.97, 0, 0.0); b.add(dot);
      H.add(b); s.balls.push(b); s.dots.push(dot);
    }
    // hasar işaretleri
    const pit = () => new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.42), M.paint(0x7a1408, 0.2, 0.8));
    s.pitO = pit(); s.pitO.position.set(0, RP + G - 0.01, 0); H.add(s.pitO);
    s.pitI = pit(); s.pitI.position.set(0, RP - G + 0.01, 0); s.inner.add(s.pitI);
    s.lblO = ctx.label('Dış bilezik hasarı', new THREE.Vector3(0, RP + G - 0.75, 0.8), H, 'hot');
    s.lblI = ctx.label('İç bilezik hasarı', new THREE.Vector3(0.0, RP - G - 0.35, 0.6), s.inner, 'hot');
    s.lblB = ctx.label('Hasarlı bilye', new THREE.Vector3(), H, 'hot');

    // yük bölgesi
    const zone = new THREE.Mesh(new THREE.RingGeometry(Ro + 0.08, Ro + 0.24, 48, 1, Math.PI / 2 - 1.0, 2.0), new THREE.MeshBasicMaterial({ color: 0xe0412b, transparent: true, opacity: 0.4, side: THREE.DoubleSide }));
    zone.position.z = 0.52; H.add(zone);
    ctx.label('Yük bölgesi (kayış gerginliği)', new THREE.Vector3(-2.3, Ro + 0.55, 0.6), H);

    // alternatör gövdesi
    const body = new THREE.Mesh(alongZ(new THREE.CylinderGeometry(3.4, 3.4, 2.6, 64)), M.glass(0x46506a, 0.18)); body.position.z = -2.0; g.add(body);
    ctx.label('Alternatör gövdesi', new THREE.Vector3(-3.7, 0.8, -2.0), g);
    ctx.label('Kasnak (yarı saydam)', new THREE.Vector3(0, -1.45, 2.1), g);
    ctx.label('Kayış', new THREE.Vector3(-1.06, 4.4, 1.75), g);
    ctx.label('Kafes', new THREE.Vector3(RP * 0.72, -RP * 0.72, 0.55), H);
    sensor(ctx, new THREE.Vector3(1.4, Ro - 0.25, 0), H, 'y');

    s.flash = glow(0xff4020, 1.2); H.add(s.flash);
  },

  update(ctx, p) {
    s.pitO.visible = s.lblO.visible = p.fault === 'dis';
    s.pitI.visible = s.lblI.visible = p.fault === 'ic';
    s.lblB.visible = p.fault === 'bilye';
    s.dots.forEach((d, i) => {
      const bad = i === 0 && p.fault === 'bilye';
      d.material.color.set(bad ? 0xe0412b : 0x2c313c); d.scale.setScalar(bad ? 1.8 : 1);
    });
  },

  signal(p) {
    const fs = 32768, N = 32768, f = p.rpm / 60, F = freqs(f), r = rng(9), x = new Float32Array(N);
    for (let n = 0; n < N; n++) {
      const t = n / fs;
      let v = 0.06 * Math.cos(TAU * f * t) + 0.1 * gauss(r);
      const e = lastEvent(t, f, F, p.fault);
      if (e) v += p.sev * 1.7 * e.L * (0.8 + 0.4 * hash01(e.k)) * Math.exp(-e.tau / TD) * Math.sin(TAU * FN * e.tau);
      x[n] = v;
    }
    const zarf = p.mode === 'zarf';
    const env = zarf ? envelope(x, fs, BAND[0], BAND[1]) : null;
    const spec = zarf ? ampSpectrum(env, fs) : ampSpectrum(x, fs);
    let markers;
    if (!zarf) markers = [{ f, label: '1×' }];
    else {
      const flt = p.fault;
      markers = [{ f, label: '1×', minor: true }];
      if (flt === 'dis' || flt === 'saglam') [1, 2, 3, 4].forEach(k => markers.push({ f: k * F.BPFO, label: k === 1 ? 'BPFO' : `${k}×BPFO`, hot: flt === 'dis', minor: flt === 'saglam' }));
      if (flt === 'ic' || flt === 'saglam') {
        [1, 2].forEach(k => markers.push({ f: k * F.BPFI, label: k === 1 ? 'BPFI' : '2×BPFI', hot: flt === 'ic', minor: flt === 'saglam' }));
        if (flt === 'ic') [-1, 1].forEach(sg => [1, 2].forEach(k => markers.push({ f: k * F.BPFI + sg * f, label: '', hot: true, minor: true })));
      }
      if (flt === 'bilye' || flt === 'saglam') {
        markers.push({ f: 2 * F.BSF, label: '2×BSF', hot: flt === 'bilye', minor: flt === 'saglam' });
        markers.push({ f: F.FTF, label: 'FTF', hot: flt === 'bilye', minor: flt === 'saglam' });
        if (flt === 'bilye') [-1, 1].forEach(sg => markers.push({ f: 2 * F.BSF + sg * F.FTF, label: '', hot: true, minor: true }));
      }
    }
    return {
      fs, x, spec, markers, overlay: env,
      bands: zarf ? [] : [{ f0: BAND[0], f1: BAND[1], label: 'yapısal rezonans bandı' }],
      fmin: 0, fmax: zarf ? 2.6 * F.BPFI : 8000, window: 0.045,
      yLabel: zarf ? 'ivme (g) · turuncu: zarf' : 'gövde ivmesi (g)', unit: 'g',
      specTitle: zarf ? 'Zarf spektrumu — darbelerin tekrar frekansı' : 'Ham FFT — darbeler kHz rezonansını uyarır',
    };
  },

  animate(ctx, t, p) {
    const f = p.rpm / 60, F = freqs(f), th = TAU * f * t, thc = TAU * F.FTF * t;
    s.house.position.y = ctx.v(t) * 0.03;
    s.inner.rotation.z = th;
    s.cage.rotation.z = thc;
    s.balls.forEach((b, i) => {
      const be = thc + TAU * i / NB;
      b.position.set(RP * Math.cos(be), RP * Math.sin(be), 0);
      b.rotation.z = -thc * RP / RB;
    });
    s.lblB.position.set(s.balls[0].position.x * 1.32, s.balls[0].position.y * 1.32, 0.6);
    const e = lastEvent(t, f, F, p.fault);
    if (!e) { s.flash.material.opacity = 0; return; }
    const I = Math.exp(-(e.tau / ctx.speed) / 0.25) * Math.min(1, e.L * 1.2) * Math.min(1, 0.4 + 0.5 * p.sev);
    let px, py;
    if (p.fault === 'dis') { px = 0; py = RP + G; }
    else if (p.fault === 'ic') { const a = th + Math.PI / 2; px = (RP - G) * Math.cos(a); py = (RP - G) * Math.sin(a); }
    else { const b = s.balls[0], a = b.rotation.z; px = b.position.x + RB * Math.cos(a); py = b.position.y + RB * Math.sin(a); }
    s.flash.position.set(px, py, 0.6);
    s.flash.material.opacity = I;
    s.flash.scale.setScalar(0.5 + 1.1 * I);
  },

  hud(p) {
    const f = p.rpm / 60, F = freqs(f);
    return `Mil f = ${fmt(f, 1)} Hz · BPFO = ${fmt(F.BPFO, 1)} · BPFI = ${fmt(F.BPFI, 1)} · 2×BSF = ${fmt(2 * F.BSF, 1)} · FTF = ${fmt(F.FTF, 1)} Hz · rezonans ≈ ${fmt(FN)} Hz`;
  },

  lesson: `
<h3>Ders notu: rulman arıza frekansları</h3>
<p>Alternatör, krank kasnağından kayışla ~2,5–3 kat hızlı döndürülür. Kayış gerginliği ön rulmanı tek yönde yükler; bilyeler bu <b>yük bölgesinden</b> geçerken en büyük kuvveti taşır. Bir bilezikte çukurcuk (spalling) varsa her bilye üzerinden geçtiğinde küçük bir darbe oluşur. Darbelerin tekrar frekansı rulman geometrisinden hesaplanır (n bilye, d/D oranı, temas açısı 0):</p>
<div class="eq">BPFO = (n/2)·f·(1 − d/D)</div>
<div class="eq">BPFI = (n/2)·f·(1 + d/D)</div>
<div class="eq">BSF = (D/2d)·f·(1 − (d/D)²),  FTF = (f/2)·(1 − d/D)</div>
<p>6203 rulmanı: n = 8, d = 6,75 mm, D = 28,5 mm. Yani BPFO ≈ 3,05×, BPFI ≈ 4,95×, FTF ≈ 0,38× mil devri.</p>
<h3>Neden ham FFT yetmez?</h3>
<p>Her darbe çok kısadır ve rulman-gövde yapısının <b>kHz bölgesindeki rezonansını</b> çınlatır. Ham FFT'de enerji rezonans bandında bir tümsek olarak görünür; BPFO'nun kendisi neredeyse hiç görünmez. Çözüm <b>zarf analizidir</b>:</p>
<ul>
<li>Sinyali rezonans bandında süz (burada 2,3–4,5 kHz),</li>
<li>Hilbert dönüşümüyle zarfı (turuncu eğri) çıkar,</li>
<li>Zarfın FFT'sini al: darbelerin tekrar frekansı BPFO, BPFI ya da 2×BSF olarak tepeler verir.</li>
</ul>
<ul>
<li><b>Dış bilezik</b>: hasar sabit ve yük bölgesinde. Darbeler eşit, zarf spektrumunda BPFO ve harmonikleri.</li>
<li><b>İç bilezik</b>: hasar milde döner ve yük bölgesine girip çıkar. Darbe genliği 1× ile modüle olur, BPFI ± 1× yan bantları oluşur.</li>
<li><b>Bilye</b>: hasarlı bilye her dönüşünde iki bileziğe de çarpar (2×BSF), kafesle birlikte yük bölgesinde dolaşır, ± FTF yan bantları oluşur.</li>
</ul>
<div class="try"><b>Deneyin</b><ul>
<li>"Ham FFT"de rezonans tümseğine bakın, sonra "Zarf spektrumu"na geçin: BPFO tepeleri belirir.</li>
<li>İç bileziğe geçin: animasyonda darbe yük bölgesinin dışında zayıflar. Zarf spektrumunda BPFI'nin yanında ±1× yan bantlar oluşur.</li>
<li>Hasar şiddetini 0,3'e indirin: ham FFT'de iz neredeyse kaybolur, zarf spektrumu hâlâ yakalar. Erken teşhisin anahtarı budur.</li>
</ul></div>`,
};
