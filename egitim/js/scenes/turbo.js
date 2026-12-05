// Ders 3 — Turbo şarj rotoru: dengesizlik (1×), eksen kaçıklığı (2×), yağ girdabı (~0,43×)
import * as THREE from 'three';
import { TAU, rng, gauss } from '../dsp.js';
import { M, alongX, sensor, gridFloor } from '../mat.js';
import { fmt } from '../plots.js';

const NT = 320, WHIRL = 0.43;
let s = {};

// Mil merkezinin yörüngesi (birimsiz). Sinyal ve animasyon aynı modeli kullanır.
function orbit(t, p) {
  const f = p.rpm / 60, th = TAU * f * t, u = p.unb / 2;
  let y = u * Math.cos(th), z = u * Math.sin(th);
  if (p.whirl) { const a = WHIRL * th + 1; y += 0.55 * Math.cos(a); z += 0.55 * Math.sin(a); }
  if (p.mis) { y += 0.35 * Math.cos(2 * th + 0.3); z += 0.12 * Math.sin(2 * th + 0.3); }
  return [y, z];
}

function bladeGeom(pts) {
  const sh = new THREE.Shape();
  pts.forEach(([x, r], i) => i ? sh.lineTo(x, r) : sh.moveTo(x, r));
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false });
  geo.translate(0, 0, -0.0175);
  return geo;
}

export default {
  id: 'turbo',
  tab: 'Turbo dengesizliği',
  title: 'Turbo şarj rotoru: dengesizlik ve yörünge',
  camera: { pos: [6.0, 2.9, 8.2], target: [0.2, -0.2, 0] },
  defaults: { speed: 0.0004, exag: 1 },
  controls: [
    { id: 'rpm', type: 'range', label: 'Turbo devri', min: 42000, max: 108000, step: 600, value: 90000, unit: 'd/dk' },
    { id: 'unb', type: 'range', label: 'Dengesizlik U', min: 0, max: 2, step: 0.1, value: 1, unit: 'g·mm' },
    { id: 'mis', type: 'check', label: 'Eksen kaçıklığı / eğik mil (2×)', value: false },
    { id: 'whirl', type: 'check', label: 'Yatakta yağ girdabı (alt-senkron)', value: false },
  ],

  build(ctx) {
    const g = ctx.group;
    s = {};
    g.add(gridFloor(-2.2));
    s.house = new THREE.Group(); g.add(s.house);
    const H = s.house;

    // yatak gövdesi ve salyangozlar (yarı saydam)
    const ch = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.62, 0.62, 2.0, 48, 1, true)), M.glass(0x8fa6ff, 0.22)); H.add(ch);
    for (const x of [-0.7, 0.7]) {
      const brg = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 12, 32), M.brass());
      brg.rotation.y = Math.PI / 2; brg.position.x = x; H.add(brg);
    }
    const cv = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.5, 24, 72), M.glass(0x7ea0ff, 0.12));
    cv.rotation.y = Math.PI / 2; cv.position.x = 1.65; H.add(cv);
    const tv = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.55, 24, 72), M.glass(0xff9a50, 0.12));
    tv.rotation.y = Math.PI / 2; tv.position.x = -1.75; H.add(tv);
    const inlet = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.8, 0.8, 1.1, 48, 1, true)), M.glass(0x7ea0ff, 0.1));
    inlet.position.x = 2.85; H.add(inlet);
    const outlet = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.85, 0.85, 1.0, 48, 1, true)), M.glass(0xff9a50, 0.1));
    outlet.position.x = -2.9; H.add(outlet);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.2), M.glass(0x8fa6ff, 0.1)); foot.position.y = -1.35; H.add(foot);
    sensor(ctx, new THREE.Vector3(0, 0.62, 0), H);

    // rotor: yörünge (s.rot) + dönüş (s.spin)
    s.rot = new THREE.Group(); H.add(s.rot);
    s.spin = new THREE.Group(); s.rot.add(s.spin);
    const SP = s.spin;
    SP.add(new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.13, 0.13, 5.0, 24)), M.steel()));
    // kompresör çarkı (alüminyum)
    const alu = M.alu();
    const chub = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.28, 1.0, 0.9, 48)), alu); chub.position.x = 1.75; SP.add(chub);
    const cback = new THREE.Mesh(alongX(new THREE.CylinderGeometry(1.06, 1.06, 0.06, 48)), alu); cback.position.x = 1.3; SP.add(cback);
    const cb = bladeGeom([[1.32, 0.9], [1.32, 1.04], [1.6, 0.97], [2.0, 0.84], [2.25, 0.8], [2.25, 0.3], [1.8, 0.52]]);
    for (let i = 0; i < 12; i++) {
      const pv = new THREE.Group(); pv.rotation.x = i * TAU / 12;
      const bl = new THREE.Mesh(cb, alu); bl.rotation.y = 0; pv.add(bl); SP.add(pv);
    }
    const nut = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 6)), M.steel()); nut.position.x = 2.32; SP.add(nut);
    // türbin çarkı (Inconel)
    const inc = M.paint(0x7d6a55, 0.8, 0.35);
    const thub = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.95, 0.3, 0.8, 48)), inc); thub.position.x = -1.8; SP.add(thub);
    const tb = bladeGeom([[-1.38, 0.92], [-1.38, 1.02], [-1.8, 0.98], [-2.2, 0.82], [-2.25, 0.32], [-1.8, 0.6]]);
    for (let i = 0; i < 11; i++) {
      const pv = new THREE.Group(); pv.rotation.x = i * TAU / 11;
      pv.add(new THREE.Mesh(tb, inc)); SP.add(pv);
    }
    // dengesizlik kütlesi
    const a = TAU / 24;
    s.um = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), M.paint(0xe0412b, 0.2, 0.4));
    s.um.position.set(1.45, 0.93 * Math.cos(a), 0.93 * Math.sin(a)); SP.add(s.um);
    s.umLbl = ctx.label('Dengesizlik kütlesi', new THREE.Vector3(1.45, 1.35 * Math.cos(a), 1.35 * Math.sin(a)), SP, 'hot');

    // mil ucu yörünge izi
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3));
    s.trail = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe0412b }));
    s.trail.frustumCulled = false; H.add(s.trail);
    const ref = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.006, 6, 64), M.line(0x1240e0, 0.6));
    ref.rotation.y = Math.PI / 2; ref.position.x = 2.56; H.add(ref);

    ctx.label('Kompresör çarkı (soğuk taraf)', new THREE.Vector3(1.8, 2.25, 0.4), H);
    ctx.label('Türbin çarkı (egzoz tarafı)', new THREE.Vector3(-1.9, 2.2, 0.4), H);
    ctx.label('Yüzer burç yataklar', new THREE.Vector3(0, -0.6, 0.75), H);
    ctx.label('Mil ucu yörüngesi (orbit)', new THREE.Vector3(2.7, -0.55, 0.2), H);
  },

  update(ctx, p) {
    s.um.visible = p.unb > 0.05; s.umLbl.visible = s.um.visible;
    s.um.scale.setScalar(0.5 + 0.5 * p.unb);
  },

  signal(p) {
    const fs = 65536, N = 65536, f = p.rpm / 60, r = rng(17), x = new Float32Array(N), u = p.unb / 2;
    const ku = 2.2 * (f / 1500) ** 2;
    for (let n = 0; n < N; n++) {
      const th = TAU * f * n / fs;
      let v = ku * (u + 0.04) * Math.cos(th + 0.25);
      if (p.whirl) v += 1.1 * Math.cos(WHIRL * th + 1);
      if (p.mis) v += 1.5 * Math.cos(2 * th + 0.3) + 0.35 * Math.cos(3 * th + 0.8);
      x[n] = v + 0.06 * gauss(r);
    }
    const markers = [
      { f: WHIRL * f, label: '≈0,43× girdap', hot: p.whirl, minor: !p.whirl },
      { f, label: '1× dengesizlik', hot: p.unb > 0.05 },
      { f: 2 * f, label: '2× kaçıklık', hot: p.mis },
      { f: 3 * f, label: '3×', hot: false, minor: true },
    ];
    return {
      fs, x, markers, fmin: 0, fmax: 3.3 * f, window: 5 / f,
      yLabel: 'yatak gövdesi ivmesi (g)', unit: 'g',
      specTitle: 'FFT — dönme frekansı (1×) ve katları',
    };
  },

  animate(ctx, t, p, sig) {
    const f = p.rpm / 60, th = TAU * f * t, k = 0.2 * ctx.exag;
    s.house.position.y = ctx.v(t) * 0.05;
    const [oy, oz] = orbit(t, p);
    s.rot.position.set(0, oy * k, oz * k);
    s.spin.rotation.x = th;
    const W = 6 / f, pos = s.trail.geometry.attributes.position.array;
    for (let j = 0; j < NT; j++) {
      const [a, b] = orbit(t - j / (NT - 1) * W, p);
      pos[3 * j] = 2.56; pos[3 * j + 1] = a * k; pos[3 * j + 2] = b * k;
    }
    s.trail.geometry.attributes.position.needsUpdate = true;
  },

  hud(p) {
    const f = p.rpm / 60, w = TAU * f, F = p.unb * 1e-6 * w * w;
    return `${fmt(p.rpm)} d/dk → 1× = ${fmt(f)} Hz · dönen kuvvet F = U·ω² = ${fmt(p.unb, 1)} g·mm × (${fmt(w)} rad/s)² ≈ ${fmt(F)} N`;
  },

  lesson: `
<h3>Ders notu: dengesizlik</h3>
<p>Rotorun kütle merkezi dönme ekseniyle çakışmıyorsa her devirde yön değiştiren bir merkezkaç kuvveti oluşur. Kuvvet açısal hızın <b>karesiyle</b> büyür:</p>
<div class="eq">F = U · ω²,   U = m · e  (g·mm)</div>
<p>Turbo şarj rotorları 90 000 d/dk üzerinde döner. Bu hızda yalnızca 1 g·mm'lik dengesizlik yaklaşık 89 N'luk dönen bir kuvvet üretir; aynı dengesizlik 3000 d/dk'da 0,1 N bile değildir. Bu yüzden turbo çarkları çok hassas balanslanır. Bir kanattaki aşınma, yabancı madde çarpması (FOD) veya karbon birikimi dengeyi hızla bozar.</p>
<ul>
<li><b>İmza</b>: spektrumda baskın <b>1×</b> tepesi. Genlik devrin karesiyle artar, faz sabittir.</li>
<li><b>Yörünge (orbit)</b>: mil merkezi her devirde bir daire çizer (ileri yönde senkron dönüş). Animasyondaki kırmızı iz mil ucunun yolunu gösterir; mavi halka referanstır.</li>
</ul>
<h3>Ayırt edilmesi gerekenler</h3>
<ul>
<li><b>Eksen kaçıklığı / eğik mil</b>: devir başına iki kez yüklenme, <b>2×</b> (ve 3×) bileşen. Yörünge daireden "fasulye/8" biçimine döner.</li>
<li><b>Yağ girdabı (oil whirl)</b>: yüzer burç yataklarda yağ filmi mili devrin yaklaşık <b>0,4–0,48 katı</b> hızla döndürür. Alt-senkron bir tepe çıkar ve yörüngede iç içe ilmekler görülür. Genliği artıyorsa yatak aşınması veya düşük yağ basıncı düşünülmelidir.</li>
</ul>
<p>Turbo titreşimi doğrudan ölçülmesi zor olduğundan sensör genelde yatak gövdesine konur. Turbo devri motor devrinin tam katı değildir; order analizi burada turbo hız sensörüyle yapılır.</p>
<div class="try"><b>Deneyin</b><ul>
<li>Dengesizliği 0'dan 2 g·mm'ye çıkarın: 1× tepesi doğrusal büyür. Devri 60 000'den 108 000'e çıkarın: aynı dengesizlikte 1× genliği ~3,2 kat artar.</li>
<li>Yağ girdabını açın: 1×'in solunda ~0,43× tepesi ve yörüngede ilmekler oluşur.</li>
<li>Eksen kaçıklığını açın, dengesizliği 0 yapın: yalnızca 2× baskın kalır. Tanı 1×/2× oranına dayanır.</li>
</ul></div>`,
};
