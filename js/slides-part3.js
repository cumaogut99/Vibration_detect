/* ==========================================================================
   js/slides-part3.js — Slides 12 to 16 (Spacious 16-Slide High-Realism 3D Edition)
   12. 3D Auxiliaries: Dual-Wheel Turbocharger, Cavitation Pump & Belt/Alternator
   13. Master Diagnostic Matrix (29 Complete Powertrain Faults)
   14. Dedicated 3D Full Powertrain Sensor Placement Blueprint (S1–S6)
   15. Field Workflow & Mounting Bandwidth Comparison (Executive Slide)
   16. Interactive Test-Cell Case Studies (4 Real-World Cases)
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 12: 3D AUXILIARIES — DUAL-WHEEL TURBO, CAVITATION PUMP, BELT
     ======================================================================== */
  Slides.slide12 = {
    mode: 'turbo_whirl',
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.2, 1.7, 4.9], target: [0, -0.05, -0.45], fov: 37, gridY: -1.9 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const V2 = (x, y) => new THREE.Vector2(x, y);

      /* ---- A: TURBOCHARGER — compressor (cold) / CHRA (cut-away) / turbine (hot) ---- */
      const turboGrp = new THREE.Group();
      view.scene.add(turboGrp);
      const compVol = mech.volute({ R: 1.0, r0: 0.10, r1: 0.36, z: 0.10, mat: M.castAlu });
      const turbVol = mech.volute({ R: 0.92, r0: 0.10, r1: 0.33, z: -1.55, mat: M.heatSteel });
      turbVol.rotation.y = Math.PI; turbVol.position.z = -3.1;
      turboGrp.add(compVol, turbVol);
      // centre housing, cut open to show the floating bearings
      const CH = [V2(0.20, -0.25), V2(0.62, -0.25), V2(0.62, -0.32), V2(0.46, -0.40), V2(0.46, -1.05), V2(0.62, -1.12), V2(0.62, -1.22), V2(0.20, -1.22), V2(0.20, -0.25)];
      const chra = mech.lathe(CH, { mat: M.castDark, capMat: M.section, phiStart: Math.PI, phiLen: Math.PI, segs: 48, smooth: 0 });
      chra.rotation.x = Math.PI / 2;
      turboGrp.add(chra);
      const oilIn = mech.cylZ(0.07, 0.5, M.chrome, 16); oilIn.rotation.set(0, 0, 0); oilIn.position.set(0, 0.62, -0.72);
      turboGrp.add(oilIn);

      const impellerWrap = new THREE.Group();          // whirls / orbits inside the bearing clearance
      turboGrp.add(impellerWrap);
      const rotor = new THREE.Group();                 // spins
      impellerWrap.add(rotor);
      const compWheel = mech.radialWheel(0.92, 12, { splitters: true, mat: M.titanium, length: 0.72, wrap: 1.1, backsweep: -0.45 });
      compWheel.position.z = -0.18;
      const tShaft = mech.cylZ(0.085, 1.9, M.journal, 24); tShaft.position.z = -0.78;
      const turbWheel = mech.radialWheel(0.84, 11, { mat: M.hotTurbine, length: 0.60, wrap: -1.2, backsweep: 0.0, inducerTip: 0.72, exitWidth: 0.16 });
      turbWheel.rotation.y = Math.PI; turbWheel.position.z = -1.42;
      const unbalMark = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), M.faultRed);
      unbalMark.position.set(0, 0.55, -0.12);
      rotor.add(compWheel, tShaft, turbWheel, unbalMark);
      const bushes = [];
      for (const bz of [-0.50, -0.98]) {
        const bush = mech.cylZ(0.15, 0.16, M.bronze, 28); bush.position.z = bz;
        impellerWrap.add(bush);
        bushes.push(bush);
      }
      const oilFilm = mech.cylZ(0.19, 0.6, M.oilAmber, 28); oilFilm.position.z = -0.74;
      turboGrp.add(oilFilm);
      const surgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 10, 48), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      turboGrp.add(surgeRing);
      // intake air streaks drawn into the inducer
      const airStreaks = [];
      for (let i = 0; i < 40; i++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        m.rotation.x = Math.PI / 2;
        m.userData = { a: (i * 2.399) % (Math.PI * 2), r: 0.18 + ((i * 0.618) % 1) * 0.38, ph: (i * 0.173) % 1 };
        turboGrp.add(m);
        airStreaks.push(m);
      }
      const sTurbo = mech.accelerometer(0.9, M.alertAmber); sTurbo.position.set(0, 0.46, -0.72); sTurbo.rotation.z = 0;
      turboGrp.add(sTurbo);

      /* ---- B: CENTRIFUGAL PUMP — closed impeller (front shroud removed) + cavitation ---- */
      const pumpGrp = new THREE.Group();
      pumpGrp.visible = false;
      pumpGrp.rotation.y = 0.45;
      view.scene.add(pumpGrp);
      const pVol = mech.volute({ R: 1.12, r0: 0.10, r1: 0.40, z: 0.0, mat: M.castDark, keep: Math.PI * 1.15 });
      pumpGrp.add(pVol);
      const pumpWheel = new THREE.Group();
      pumpGrp.add(pumpWheel);
      const backShroud = mech.lathe([V2(0.12, -0.10), V2(1.0, -0.10), V2(1.0, -0.05), V2(0.30, -0.02), V2(0.12, 0.08), V2(0.12, -0.10)], { mat: M.bronze, segs: 64, smooth: 20 });
      backShroud.rotation.x = Math.PI / 2;
      pumpWheel.add(backShroud);
      const nV = 6, rEye = 0.34, Rimp = 1.0;
      for (let v = 0; v < nV; v++) {
        const pts = [];
        const a0 = (v * Math.PI * 2) / nV;
        for (let i = 0; i <= 16; i++) {
          const u = i / 16, r = rEye + (Rimp - rEye) * u;
          pts.push(new THREE.Vector2(r * Math.cos(a0 - 1.2 * u), r * Math.sin(a0 - 1.2 * u)));
        }
        const back = pts.slice().reverse().map((p0) => { const r = p0.length(); const n = p0.clone().normalize(); const tang = new THREE.Vector2(-n.y, n.x); return p0.clone().add(tang.multiplyScalar(0.05)); });
        const shape = new THREE.Shape(pts.concat(back));
        const vg = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
        vg.translate(0, 0, -0.05);
        pumpWheel.add(new THREE.Mesh(vg, M.bronze));
      }
      const eye = mech.cylZ(0.12, 0.34, M.chrome, 24); eye.position.z = 0.06; pumpWheel.add(eye);
      const bubbles = [];
      for (let i = 0; i < 34; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.75, envMap: M.chrome.envMap }));
        b.userData = { ph: (i * 0.137) % 1, lane: i % nV, off: ((i * 0.37) % 1) };
        pumpGrp.add(b);
        bubbles.push(b);
      }
      const pops = [];
      for (let i = 0; i < 10; i++) {
        const f = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 18), new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        pumpGrp.add(f);
        pops.push(f);
      }

      /* ---- C: POLY-V BELT DRIVE — crank pulley → alternator ---- */
      const beltGrp = new THREE.Group();
      beltGrp.visible = false;
      beltGrp.rotation.y = 0.5; beltGrp.position.z = -0.4;
      view.scene.add(beltGrp);
      const c1 = [-1.15, -0.35], R1 = 0.72, c2 = [1.25, 0.45], R2 = 0.30;
      const belt = mech.beltDrive({ c1, r1: R1 + 0.01, c2, r2: R2 + 0.01, width: 0.24, thick: 0.05, ribPitch: 0.12 });
      beltGrp.add(belt.group);
      const p1 = mech.pulley(R1, 0.26, M.steel, { spokes: 6 }); p1.position.set(c1[0], c1[1], 0);
      const p2 = mech.pulley(R2, 0.26, M.aluminum, {}); p2.position.set(c2[0], c2[1], 0);
      beltGrp.add(p1, p2);
      const altBody = mech.lathe([V2(0, -1.05), V2(0.52, -1.05), V2(0.56, -0.95), V2(0.56, -0.35), V2(0.50, -0.25), V2(0.20, -0.20), V2(0, -0.20)], { mat: M.castDark, segs: 48, smooth: 30 });
      altBody.rotation.x = Math.PI / 2; altBody.position.set(c2[0], c2[1], 0);
      beltGrp.add(altBody);
      const fan = new THREE.Group(); fan.position.set(c2[0], c2[1], -0.24);
      for (let f = 0; f < 10; f++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.08), M.darkSteel); const a = (f * Math.PI * 2) / 10; bl.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0); bl.rotation.z = a - Math.PI / 2; bl.rotation.y = 0.5; fan.add(bl); }
      beltGrp.add(fan);
      const sAlt = mech.accelerometer(0.9, M.anodizedCyan); sAlt.position.set(c2[0], c2[1] + 0.56, -0.7);
      beltGrp.add(sAlt);

      this.view = view;
      this.parts = { turboGrp, impellerWrap, rotor, compWheel, turbWheel, surgeRing, airStreaks, bushes, oilFilm, unbalMark, pumpGrp, pumpWheel, bubbles, pops, beltGrp, belt, p1, p2, fan, R1, R2, nV, rEye, Rimp };

      const notes = {
        turbo_unbal: 'Turboşarj balanssızlığı: Rotor 60 000–150 000 RPM (1–2.5 kHz) hızında döner; motor 1X\'inin 20–40 katında keskin bir 1X_turbo piki verir. Geniş bantlı, saplama montajlı sensör gerekir.',
        turbo_whirl: 'Turboşarj yağ girdabı: Yüzer kaymalı yatakta 0.42X–0.48X_turbo bölgesinde alt-senkron titreşim oluşur.',
        turbo_surge: 'Kompresör surge / stall: Akış kompresörde geri döndüğünde 5–25 Hz aralığında düşük frekanslı eksenel darbeler ve geniş bantlı gürültü görülür.',
        pump_cav:    'Pompa kavitasyonu: Emme basıncı buhar basıncının altına inerse kabarcıklar çökerek 2–20 kHz bölgesinde rastgele darbeler üretir; spektrumda gürültü tabanı yükselir.',
        belt_alt:    'Alternatör ve kayış tahriki: Kayış aşınması veya kaçıklıkta kayış frekansı f_belt = π·D·f_r / L ve harmonikleri; alternatör stator arızasında 2×f_elec görülür.'
      };
      const setNote = () => { const el = document.getElementById('s12a-note'); if (el) el.textContent = notes[this.mode] || ''; };
      setNote();
      document.querySelectorAll('[data-s12a-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.mode = btn.getAttribute('data-s12a-mode');
          document.querySelectorAll('[data-s12a-mode]').forEach(b => b.classList.toggle('active', b === btn));
          setNote();
        });
      });
    },
    render: function (t) {
      const mode = this.mode, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts;
        const isPump = mode === 'pump_cav', isBelt = mode === 'belt_alt';
        p.turboGrp.visible = !isPump && !isBelt;
        p.pumpGrp.visible = isPump;
        p.beltGrp.visible = isBelt;

        if (p.turboGrp.visible) {
          const spin = t * 13.0;                                   // strobed: true speed ~100 000 rpm
          p.rotor.rotation.z = spin;
          p.unbalMark.visible = mode === 'turbo_unbal';
          let ox = 0, oy = 0, oz = 0;
          if (mode === 'turbo_whirl') { const w = 0.44 * spin; ox = Math.cos(w) * 0.045; oy = Math.sin(w) * 0.045; }
          else if (mode === 'turbo_unbal') { ox = Math.cos(spin + Math.PI / 2) * 0.03; oy = Math.sin(spin + Math.PI / 2) * 0.03; }
          else if (mode === 'turbo_surge') { oz = 0.04 * Math.sin(t * 9.0); }
          p.impellerWrap.position.set(ox, oy, oz);
          p.oilFilm.material.color.setHex(mode === 'turbo_whirl' ? 0xef4444 : 0xd98a12);
          p.bushes.forEach((b, k) => { b.rotation.z = spin * 0.3; });   // floating bush turns at a fraction of shaft speed

          const surge = mode === 'turbo_surge';
          const cyc = (t * 1.6) % 1;
          const reverse = surge && cyc > 0.55;                       // flow reversal phase of the surge cycle
          if (surge && reverse) {
            const k = (cyc - 0.55) / 0.45;
            p.surgeRing.position.z = 0.55 + k * 1.0;
            p.surgeRing.scale.setScalar(0.6 + k * 0.9);
            p.surgeRing.material.opacity = (1 - k) * 0.95;
          } else p.surgeRing.material.opacity = 0;
          p.airStreaks.forEach((m) => {
            const u = (m.userData.ph + t * (reverse ? -0.9 : 0.75)) % 1;
            const uu = u < 0 ? u + 1 : u;
            const z = 1.6 - uu * 1.25;
            const a = m.userData.a + (reverse ? 0 : uu * 0.8);
            m.position.set(Math.cos(a) * m.userData.r, Math.sin(a) * m.userData.r, z);
            m.material.opacity = Math.sin(uu * Math.PI) * (reverse ? 0.75 : 0.45);
            m.material.color.setHex(reverse ? 0xff6b6b : 0x7dd3fc);
          });
        } else if (isPump) {
          const w = t * 3.2;
          p.pumpWheel.rotation.z = -w;
          // vapour bubbles: born at the vane suction side near the eye (lowest pressure),
          // grow while convected outward, implode where pressure recovers
          let popIdx = 0;
          p.pops.forEach(f => { f.material.opacity *= 0.82; });
          p.bubbles.forEach((b) => {
            const u = (b.userData.ph + t * 0.55) % 1;
            const r = p.rEye + 0.02 + u * 0.42;
            const a0 = (b.userData.lane * Math.PI * 2) / p.nV - w - 1.2 * ((r - p.rEye) / (p.Rimp - p.rEye)) + 0.16 + b.userData.off * 0.25;
            b.position.set(Math.cos(a0) * r, Math.sin(a0) * r, 0.04 + b.userData.off * 0.1);
            const collapse = u > 0.78;
            const sz = collapse ? Math.max(0.05, (1 - (u - 0.78) / 0.1)) : 0.5 + u * 1.2;
            b.scale.setScalar(Math.max(0.01, sz));
            b.visible = !(collapse && sz <= 0.05);
            if (collapse && u < 0.84 && popIdx < p.pops.length) {
              const f = p.pops[popIdx++];
              f.position.copy(b.position);
              f.scale.setScalar(1 + (u - 0.78) * 30);
              f.material.opacity = 0.9;
            }
          });
        } else if (isBelt) {
          const w1 = t * 2.2;
          const w2 = (w1 * p.R1) / p.R2;                              // equal belt surface speed
          p.p1.rotation.z = w1; p.p2.rotation.z = w2; p.fan.rotation.z = w2;
          p.p2.rotation.y = 0.05;                                     // pulley misalignment
          const fb = 7.5;                                             // span transverse mode (strobed)
          p.belt.update(w1 * (p.R1 + 0.01), (k, u) => (k === 1 ? 0.07 : 0.035) * Math.sin(Math.PI * u) * Math.sin(t * fb + k));
        }
        Vib3D.mount('three-s12a', this.view);
      }

      const N = 1024, fs = 8192, fTurbo = 1600;
      const gen = k => {
        const ti = k / fs, g = VibDSP.noiseAt(k, 1010);
        let val = 0.22 * Math.sin(2 * Math.PI * 100 * ti) + 0.1 * g;
        if (mode === 'turbo_unbal') val += 2.1 * Math.sin(2 * Math.PI * fTurbo * ti) + 0.4 * Math.sin(4 * Math.PI * fTurbo * ti);
        else if (mode === 'turbo_whirl') val += 1.0 * Math.sin(2 * Math.PI * fTurbo * ti) + 2.2 * Math.sin(2 * Math.PI * (0.44 * fTurbo) * ti) + 0.45 * Math.sin(2 * Math.PI * (0.88 * fTurbo) * ti);
        else if (mode === 'turbo_surge') { const burst = 0.5 + 0.5 * Math.sin(2 * Math.PI * 16 * ti); val += 2.3 * Math.sin(2 * Math.PI * 16 * ti) + burst * 1.15 * VibDSP.noiseAt(k, 1011); }
        else if (mode === 'pump_cav') {
          const blk = Math.floor(k / 24), u = VibDSP.uniformAt(blk, 1012), fb = 2200 + 1400 * VibDSP.uniformAt(blk, 1013);
          val += 0.9 * Math.sin(2 * Math.PI * 320 * ti) + 0.5 * Math.sin(2 * Math.PI * 640 * ti) + Math.sin(2 * Math.PI * fb * ti) * (u > 0.45 ? 1.35 : 0.4) + 0.75 * VibDSP.noiseAt(k, 1014);
        }
        else if (mode === 'belt_alt') val += 1.1 * Math.sin(2 * Math.PI * 28 * ti) + 0.85 * Math.sin(2 * Math.PI * 56 * ti) + 0.6 * Math.sin(2 * Math.PI * 84 * ti) + 1.45 * Math.sin(2 * Math.PI * 480 * ti);
        return val;
      };
      const L = mode === 'turbo_surge' ? 900 : 280;
      const sw = VibDSP.sweep(gen, L, t, mode === 'turbo_surge' ? 4.0 : 3.0);
      const sig = VibDSP.record(gen, N, sw.k);

      const spec = VibDSP.spectrum(sig, fs);
      const fMax = (mode === 'turbo_surge') ? 800 : (mode === 'belt_alt' ? 750 : 3800);
      const markers = [];
      if (mode === 'turbo_unbal') markers.push({ freq: fTurbo, label: '1X turbo (96k RPM)', color: theme.red });
      if (mode === 'turbo_whirl') markers.push({ freq: 0.44 * fTurbo, label: '0.44X yağ girdabı', color: theme.red }, { freq: fTurbo, label: '1X turbo', color: theme.cyan });
      if (mode === 'turbo_surge') markers.push({ freq: 16, label: '16 Hz surge', color: theme.red });
      if (mode === 'pump_cav') markers.push({ freq: 320, label: 'VPF (kanat)', color: theme.cyan }, { freq: 2700, label: 'Kavitasyon bandı (2–4 kHz)', color: theme.red });
      if (mode === 'belt_alt') markers.push({ freq: 28, label: '1×f_belt', color: theme.amber }, { freq: 56, label: '2×f_belt', color: theme.amber }, { freq: 480, label: 'Alternatör 2×f_elec', color: theme.red });

      VibPlots.drawWaveform(document.getElementById('cv-s12a-time'), sw.disp, {
        title: 'Zaman sinyali',
        sweep: sw.sweep,
        xMax: (L / fs) * 1000, xUnit: 'ms', color: theme.cyan
      });
      VibPlots.drawSpectrum(document.getElementById('cv-s12a-fft'), spec.freqs, spec.mags, {
        title: 'Geniş bant FFT spektrumu',
        fMax, xUnit: 'Hz',
        color: mode === 'pump_cav' ? theme.amber : theme.cyan,
        fillColor: mode === 'pump_cav' ? theme.amberFill : theme.cyanFill,
        band: mode === 'pump_cav' ? [1800, 3800] : null,
        bandLabel: mode === 'pump_cav' ? 'Yükselen gürültü tabanı' : null,
        markers
      });
    }
  };

  /* ========================================================================
     SLIDE 13: MASTER DIAGNOSTIC MATRIX (29 COMPLETE POWERTRAIN FAULTS)
     ======================================================================== */
  const FAULT_DB = [
    { sub: 'motor', tag: '0.5x', name: 'Tek Silindir Teklemesi (Misfire)', freq: '0.5X, 1X, 1.5X, 2.5X (yarım orderlar)', dir: 'Radyal / Burulma', method: 'Order Analizi + IAS (Anlık Açısal Hız)', tip: '4 zamanlı motorda her 2 turda 1 eksik yanma → 0.5X fırlar; sağlıklı motorda 2X (4 sil.) veya 3X (6 sil.) baskındır.' },
    { sub: 'motor', tag: '0.5x', name: 'Dengesiz Silindir Basıncı / Enjektör-Buji Farkı', freq: '0.5X, 1X artışı; ateşleme harmoniği bozulur', dir: 'Radyal / Burulma', method: 'Krank Açısı Senkronizasyon + IAS', tip: 'Misfire kadar keskin olmasa da silindirler arası tork farkı 0.5X tabanını belirgin yükseltir.' },
    { sub: 'motor', tag: 'hf', name: 'Detonasyon / Vuruntu (Knock)', freq: '5 – 15 kHz (silindir akustik rezonans modu)', dir: 'Radyal (Blok Yanı)', method: 'Crank-Angle Pencereleme (TDC+5°..40°) + Bandpass/Zarf', tip: 'Sadece yanma TDC\'sinden hemen sonra dar pencerede yüksek frekanslı sönümlü çınlama (ringing) verir.' },
    { sub: 'motor', tag: '1x', name: 'Krank / Piston-Biyel Kütle Dengesizliği', freq: '1X baskın (RPM² ile artar)', dir: 'Radyal (Yatay/Dikey)', method: 'Order FFT + Faz Ölçümü', tip: '0.5X üretmez; sadece 1X radyal genlik devrin karesiyle artar ve faz açısı kararlıdır.' },
    { sub: 'motor', tag: '2x', name: '2. Derece Atalet Kuvveti / Eğilmiş Krank', freq: '2X (ve 1X eksenel)', dir: 'Dikey Radyal & Eksenel', method: 'Radyal + Eksenel Faz Karşılaştırması', tip: 'Sıralı 4 silindirde 2X doğal olarak mevcuttur; ani artışı veya eksenel 1X/2X krank eğilmesini gösterir.' },
    { sub: 'motor', tag: 'hf', name: 'Piston Etek Çarpması (Piston Slap)', freq: '1 – 8 kHz darbeler (0.5X / 1X tekrarlı)', dir: 'Radyal (Silindir Yan Duvarı)', method: 'Krank Açısı Zarf + STFT (Zaman-Frekans)', tip: 'Ateşleme TDC geçişinde yan kuvvet terslenirken gömleğe vurur; soğuk motorda daha şiddetlidir.' },
    { sub: 'motor', tag: 'hf', name: 'Piston Pimi / Biyel Küçük Uç Boşluğu', freq: '1X harmonikleri + TDC/BDC çift darbe', dir: 'Radyal', method: 'Krank Açısı Zaman Dalgası + Kurtosis', tip: 'Hem TDC hem BDC\'de çift vuruş (double knock) karakteristiği verir; yük azaldığında belirginleşebilir.' },
    { sub: 'motor', tag: '0.5x', name: 'Ana / Biyel Kaymalı Yatak Aşınması & Boşluğu', freq: '0.5X, 1X, 1.5X, 2X, 3X... (harmonik tarağı)', dir: 'Radyal', method: 'Zaman Dalgası + Harmonik Tarağı + Yağ Analizi', tip: 'Aşırı boşlukta yük terslenirken vuruntu oluşur; 0.5X bazlı geniş harmonik ailesi ve artan darbe gürültüsü görülür.' },
    { sub: 'motor', tag: '0.5x', name: 'Yağ Filmi Girdabı (Oil Whirl / Whip)', freq: '0.42X – 0.48X (alt-senkron)', dir: 'Radyal (X-Y)', method: 'Mil Yörüngesi (Orbit) + FFT', tip: 'Kesinlikle 0.50X değil 0.42–0.48X aralığındadır! Orbit grafiğinde iç içe çift döngü görünür.' },
    { sub: 'motor', tag: '0.5x', name: 'Supap Mekanizması (Boşluk, Kırık Yay, Kam)', freq: '0.5X (kam hızı) + 2–10 kHz oturma darbeleri', dir: 'Dikey (Silindir Kapağı)', method: 'Krank Açısı Senkron Zarf (Emme/Egzoz Penceresi)', tip: 'Darbeler krank açısında ateşleme TDC\'sine değil, tam olarak emme/egzoz supap kapanma açılarına kilitlidir.' },
    { sub: 'motor', tag: '2x', name: 'Burulma Titreşimi & Damper (TVD) Arızası', freq: 'Ateşleme orderı (1.5X, 2X, 3X) = f_torsional', dir: 'Burulma (Açısal)', method: 'Encoder / Dişli Manyetik Pickup (IAS)', tip: 'Gövde ivmeölçerinde zayıf kalabilir; krank açısındaki anlık hız salınımı ve dişli kutusu takırdamasıyla kesinleşir.' },
    { sub: 'motor', tag: '0.5x', name: 'Motor Takozu (Mount) Yırtılması & Gevşeklik', freq: '1X, 2X, 3X... + 0.5X, 1.5X alt-harmonikler', dir: 'Radyal / Dikey', method: 'Zaman Dalgası (Kesilmiş Sinüs) + Takoz Öncesi/Sonrası Oran', tip: 'Elastomer sertleştiğinde veya koptuğunda izolasyon bozulur; takozun gövde tarafındaki titreşim hızla artar.' },
    { sub: 'disli', tag: 'gmf', name: 'Çatlak / Kırık Diş (Lokal Diş Hasarı)', freq: 'GMF ± k·f_hatalı (geniş düz yan bantlar)', dir: 'Radyal & Teğetsel', method: 'TSA (Time Sync. Averaging) + Rezidüel Kurtosis / FM4', tip: 'Zaman dalgasında her turda 1 keskin darbe görülür; yan bant aralığı (Δf) arızanın pinyonda mı (f₁) çarkta mı (f₂) olduğunu gösterir.' },
    { sub: 'disli', tag: 'gmf', name: 'Dişli Eksantrikliği / Salgı / Aşırı Boşluk', freq: 'GMF ± 1·f_hatalı (±2·f_hatalı) + f_hatalı', dir: 'Radyal', method: 'Yüksek Çözünürlüklü Zoom-FFT', tip: 'Kırık diş gibi geniş yan bant ailesi değil, GMF\'nin hemen yanında 1–2 güçlü simetrik yan bant üretir.' },
    { sub: 'disli', tag: 'gmf', name: 'Üniform Diş Aşınması / Yüzey Pittingi', freq: '2×GMF ve 3×GMF yükselir + Dişli Doğal Frekansı', dir: 'Radyal', method: 'FFT Trend İzleme (2×GMF / 1×GMF oranı)', tip: '1×GMF normal kalırken 2×GMF ve 3×GMF\'nin hızla büyümesi involüt diş profilinin aşındığını gösterir.' },
    { sub: 'disli', tag: 'axial', name: 'Dişli Eksen Kaçıklığı (Gear Misalignment)', freq: '2×GMF baskın + Yüksek Eksenel 1X & 2X', dir: 'Eksenel + Radyal', method: 'Eksenel/Radyal FFT + 180° Faz Testi', tip: 'Paralel kaçıklık radyal 2X, açısal kaçıklık yüksek eksenel 1X–2X ve kaplin karşısında 180° faz farkı verir.' },
    { sub: 'disli', tag: 'gmf', name: 'Avcı Diş Frekansı (Hunting Tooth — f_HT)', freq: 'f_HT = GMF·gcd(Z₁,Z₂)/(Z₁·Z₂) (çok düşük Hz)', dir: 'Radyal', method: 'Uzun Süreli Zaman Dalgası / Vuru (Beat) Analizi', tip: 'Hem pinyonda hem çarkta aynı anda lokal hasar varsa iki hasarlı diş buluştuğunda periyodik vuruş oluşur.' },
    { sub: 'disli', tag: 'hf', name: 'Gear Hammer / Boşluk Takırtısı (Tork Terslenmesi)', freq: 'Ateşleme frekansında (f_fire) geniş bant darbe treni', dir: 'Radyal / Gövde', method: 'Zarf Analizi + Yük Artırma Testi', tip: 'Rölantide/düşük yükte çok gürültülüdür; gaz açılıp sürekli tork binince aniden kesilir (gerçek diş hasarında yükle artar).' },
    { sub: 'rulman', tag: 'env', name: 'Rulman Dış Bilezik Hasarı (BPFO)', freq: 'BPFO ve 2×, 3× katları (yan bantsız)', dir: 'Radyal (Yük Bölgesi)', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'Dış bilezik sabit olduğu için hasar hep yük bölgesindedir → temiz BPFO harmonikleri, 1X yan bandı yoktur.' },
    { sub: 'rulman', tag: 'env', name: 'Rulman İç Bilezik Hasarı (BPFI)', freq: 'BPFI ± k·f_r (1X yan bantlı)', dir: 'Radyal', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'İç bilezik döndüğünden hasar her turda yük bölgesine girip çıkar → BPFI etrafında belirgin ±1X yan bantları.' },
    { sub: 'rulman', tag: 'env', name: 'Yuvarlanma Elemanı / Bilya Hasarı (BSF)', freq: '2×BSF ± FTF yan bantları', dir: 'Radyal', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'Bilya her kendi dönüşünde hem iç hem dış bileziğe çarptığı için genellikle 2×BSF, 1×BSF\'den daha güçlüdür.' },
    { sub: 'rulman', tag: 'env', name: 'Rulman Kafes Hasarı (FTF)', freq: 'FTF (~0.38–0.44X) + BPFO/BSF etrafında ±FTF', dir: 'Radyal', method: 'Zarf Analizi + Oil Whirl Ayrımı', tip: 'Genellikle tek başına değil, ileri evre bilya/bilezik hasarının yanında yan bant olarak belirir.' },
    { sub: 'pervane', tag: '1x', name: 'Pervane Kütle Dengesizliği (Statik/Dinamik)', freq: '1X f_p (Pervane devri)', dir: 'Radyal (Yatay/Dikey)', method: 'Pervane Takometreli 1X Genlik + Faz Balansı', tip: 'RPM² ile büyür, gaz/tork değişiminden bağımsızdır. Motor 1X\'inden redüksiyon oranı kadar düşük frekanstadır.' },
    { sub: 'pervane', tag: 'axial', name: 'Aerodinamik Pal Hatve Farkı (Pitch / Track Error)', freq: '1X f_p (eksenel baskın)', dir: 'Eksenel (Axial)', method: 'Eksenel Sensör + Yük/Gaz Duyarlılık Testi', tip: 'Kütle balansından kesin farkı: Eksenel yönde baskındır ve gaz/tork arttıkça 1X f_p genliği hızla büyür.' },
    { sub: 'pervane', tag: '1x', name: 'Pal Geçiş Etkileşimi (BPF = N_pal × f_p)', freq: 'BPF (3 palli: 3×f_p) ve 2×BPF', dir: 'Eksenel & Radyal', method: 'Order Analizi (Pervane Senkron)', tip: 'Pal ucu ile gövde/kaporta aerodinamik etkileşimi veya pal geometrisi bozulmalarında yükselir.' },
    { sub: 'pervane', tag: '1x', name: 'Pal Çatlağı / Delaminasyon / FOD / Buzlanma', freq: 'Ani 1X f_p & Faz Kayması + 2X f_p', dir: 'Radyal & Eksenel', method: 'Sürekli 1X Faz-Genlik Trendi + Modal Test', tip: 'Buzlanma/FOD anlık balans ve faz sıçraması yapar; yapısal çatlak pal eğilme doğal frekansını düşürür.' },
    { sub: 'pervane', tag: 'axial', name: 'Pervane Göbeği Boşluğu & İtki (Thrust) Rulmanı', freq: '1X, 2X f_p (faz gezmesi) veya Eksenel BPFO/BPFI', dir: 'Eksenel + Radyal', method: 'Faz Kararlılığı + Eksenel Zarf Analizi', tip: 'Hub gevşekliğinde faz açısı sabit durmaz; itki rulmanı hasarı eksenel sensörün zarfında erken yakalanır.' },
    { sub: 'yardimci', tag: 'hf', name: 'Turboşarj Balanssızlığı / Oil Whirl / Sürtünme', freq: '1X_turbo (1–2.5 kHz) veya 0.43X_turbo', dir: 'Radyal (Turbo Gövdesi)', method: 'Yüksek Frekanslı Stud İvmeölçer (>10 kHz)', tip: 'Çok yüksek devri nedeniyle mıknatıslı sensörle ölçülemez; saplama montaj şarttır.' },
    { sub: 'yardimci', tag: 'hf', name: 'Turbo Surge / Pompa Kavitasyonu / Alternatör', freq: 'Surge: 5–25 Hz | Kavitasyon: 2–20 kHz halı | Alt.: 2×f_elec', dir: 'Eksenel / Radyal', method: 'Geniş Bant FFT + Gürültü Tabanı Trendi', tip: 'Kavitasyon belirli bir pik yerine yüksek frekansta tüm gürültü tabanını (halıyı) yukarı kaldırır.' }
  ];

  Slides.slide13 = {
    subFilter: 'all', tagFilter: 'all', query: '',
    init: function () {
      document.querySelectorAll('[data-s13-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.subFilter = btn.getAttribute('data-s13-sub');
          document.querySelectorAll('[data-s13-sub]').forEach(b => b.classList.toggle('active', b === btn));
          this.renderTable();
        });
      });
      document.querySelectorAll('[data-s13-tag]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.tagFilter = btn.getAttribute('data-s13-tag');
          document.querySelectorAll('[data-s13-tag]').forEach(b => b.classList.toggle('active', b === btn));
          this.renderTable();
        });
      });
      const inp = document.getElementById('s13-search');
      if (inp) inp.addEventListener('input', () => { this.query = inp.value.trim().toLowerCase(); this.renderTable(); });
      this.renderTable();
    },
    renderTable: function () {
      const tbody = document.getElementById('s13-tbody'), countEl = document.getElementById('s13-count');
      if (!tbody) return;
      const subNames = { motor: 'Pistonlu Motor', disli: 'Dişli Kutusu', rulman: 'Rulman', pervane: 'Pervane', yardimci: 'Yardımcı' };
      const subBadge = { motor: 'badge-cyan', disli: 'badge-amber', rulman: 'badge-red', pervane: 'badge-green', yardimci: 'badge-purple' };

      const rows = FAULT_DB.filter(item => {
        if (this.subFilter !== 'all' && item.sub !== this.subFilter) return false;
        if (this.tagFilter !== 'all' && item.tag !== this.tagFilter) return false;
        if (this.query && !(item.name + ' ' + item.freq + ' ' + item.method + ' ' + item.tip).toLowerCase().includes(this.query)) return false;
        return true;
      });
      if (countEl) countEl.textContent = rows.length + ' / ' + FAULT_DB.length + ' arıza';
      tbody.innerHTML = rows.map(r =>
        '<tr><td><span class="mini-badge ' + subBadge[r.sub] + '">' + subNames[r.sub] + '</span></td>' +
        '<td class="fw-bold">' + r.name + '</td>' +
        '<td class="mono text-cyan">' + r.freq + '</td>' +
        '<td>' + r.dir + '</td><td>' + r.method + '</td>' +
        '<td class="tip-cell">' + r.tip + '</td></tr>'
      ).join('');
    },
    render: function () {}
  };

  /* ========================================================================
     SLIDE 14: DEDICATED 3D POWERTRAIN SENSOR PLACEMENT MAP (S1–S6)
     ======================================================================== */
  const SENSORS = [
    { id: 'S2', label: 'S2 · Ana yatak / karter yanı', axis: 'Üç eksenli (X, Y, Z)', mount: 'Saplama veya ince epoksi · 5–10 kHz', targets: 'Krank/biyel balansızlığı (1X), tekleme (0.5X), kaymalı yatak boşluğu, yağ filmi girdabı (0.44X).', note: 'Yatak kepine en yakın rijit gövde yüzeyi seçilir; ince sac kapakların üzerine bağlanmaz.' },
    { id: 'S3', label: 'S3 · Takometre dişlisi ve pickup (açısal)', axis: 'Açısal konum ve anlık açısal hız (IAS)', mount: 'Endüktif / Hall pickup · dişli motor ile redüktör arasındaki şaftta', targets: 'Faz referansı, order takibi, silindir bazında tekleme (IAS), burulma titreşimi ve TVD arızası.', note: 'Açısal titreşim ivmeölçerle ölçülemez: her diş geçişinin süresinden anlık hız hesaplanır. Dişli redüktörden önce olduğu için krank tarafının burulmasını doğrudan görür; order analizi, TSA ve balans fazı da bu referansa dayanır.' },
    { id: 'S4', label: 'S4 · Redüksiyon dişli kutusu', axis: 'Radyal + eksenel (şafta paralel eksen ayrıca kaydedilir)', mount: 'Saplama · 20 kHz', targets: 'GMF = 29·f_k ve yan bantları (çatlak diş, eksantriklik, aşınma), dişli kutusu rulmanları (zarf), diş vuruntusu; eksenel kanalda pervane hatve hatası ve itki rulmanı.', note: 'Eksenel kanal pervane şaftı ekseni boyunca bağlanır. Kütle balansızlığı radyal kanalda, hatve hatası ve itki yükü eksenel kanalda görünür; iki kanal karıştırılmamalıdır.' },
    { id: 'S6', label: 'S6 · Motor takozu (önce / sonra)', axis: 'Dikey + yanal', mount: 'Yapıştırma blok · 1 kHz', targets: 'Takoz yırtılması veya sertleşmesi, yapısal gevşeklik, gövdeye iletilen titreşim oranı.', note: 'Takozun motor tarafı ile gövde tarafı karşılaştırılarak yalıtım performansı doğrulanır.' }
  ];

  Slides.slide14 = {
    activeSensor: 'S4', view: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.6, 2.7, 10.6], target: [-0.75, 0.3, 0], fov: 36, gridY: -1.62 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const crankY = -0.35, gbX = 1.3, tachX = 0.35;
      const paint = M.castAlu.clone(); paint.color.setHex(0x283038); paint.roughness = 0.62; paint.metalness = 0.35;
      const eng = mech.inlineEngine({ n: 4, spacing: 1.0, x0: -3.75, rc: 0.38, L: 1.18, bore: 0.34, rPin: 0.115, rMain: 0.14, crankY, crankMin: -4.6, crankMax: gbX + 0.12, cut: false, blockMat: paint });
      view.scene.add(eng.root);
      eng.root.traverse(o => { if (o.isMesh && o.material === M.castAlu) o.material = paint; });
      const fly = mech.gear(64, 0.022, 0.10, { material: M.darkSteel, holes: 6, boreR: 0.14 });
      const flyW = new THREE.Group(); flyW.rotation.y = Math.PI / 2; flyW.position.set(-4.5, crankY, 0); flyW.add(fly);
      view.scene.add(flyW);

      // takometre dişlisi (60-2) motor ile redüktör arasında + pickup
      const tach = new THREE.Group();
      tach.position.set(tachX, crankY, 0);
      tach.add(mech.cylX(0.40, 0.035, M.steel, 64));
      for (let k = 0; k < 58; k++) {
        const a = (k * Math.PI * 2) / 60;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.06, 0.022), M.steel);
        tooth.position.set(0, Math.cos(a) * 0.43, Math.sin(a) * 0.43);
        tooth.rotation.x = a;
        tach.add(tooth);
      }
      view.scene.add(tach);
      const shaft = mech.cylX(0.1, gbX - tachX + 0.5, M.journal, 24);
      shaft.position.set((gbX + tachX) / 2 - 0.2, crankY, 0);
      view.scene.add(shaft);

      // üç dişli redüktör (29 / 31 / 49), kapalı gövde
      const tr = mech.gearTrain3({ z: [29, 31, 49], m: 0.025, width: 0.3, collinear: true, housing: 'closed', housingMat: paint });
      tr.group.rotation.y = Math.PI / 2;
      tr.group.position.set(gbX, crankY, 0);
      view.scene.add(tr.group);
      const shaftY = crankY + tr.d;
      const nose = mech.cylX(0.26, 0.75, paint, 40, 0.36); nose.position.set(gbX + tr.hw + 0.42, shaftY, 0);
      view.scene.add(nose);
      const prop = mech.propeller({ len: 1.95, hubR: 0.32, n: 3 });
      prop.group.position.set(gbX + tr.hw + 1.0, shaftY, 0);
      view.scene.add(prop.group);
      const propGrp = prop.group;

      const d = eng.dims;
      for (const mx of [d.xa + 0.35, d.xb - 0.35]) for (const mz of [-0.55, 0.55]) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.22, 20), M.rubber);
        mt.position.set(mx, crankY + d.vb - 0.11, mz);
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), M.darkSteel);
        pl.position.set(mx, crankY + d.vb - 0.24, mz);
        view.scene.add(mt, pl);
      }

      const topGb = shaftY + tr.gears[2].userData.ra + 0.17;
      const anchors = {
        S2: { pos: [(d.cylXs[1] + d.cylXs[2]) / 2, crankY - 0.25, d.W], rot: [Math.PI / 2, 0, 0] },
        S3: { pos: [tachX, crankY + 0.62, 0], rot: [0, 0, 0] },
        S4: { pos: [gbX, topGb, 0], rot: [0, 0, 0] },
        S6: { pos: [d.xa + 0.35, crankY + d.vb - 0.22, 0.85], rot: [0, 0, 0] }
      };
      const probeMeshes = {};
      for (const sn of SENSORS) {
        const a = anchors[sn.id];
        sn.pos = a.pos;
        const mat = M.anodizedCyan.clone();
        let pr;
        if (sn.id === 'S3') {
          pr = new THREE.Group();
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 18), M.blackPaint);
          body.position.y = 0.05;
          const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 6), mat);
          capM.position.y = 0.12;
          pr.add(body, capM);
        } else pr = mech.accelerometer(1.15, mat);
        pr.position.set(a.pos[0], a.pos[1], a.pos[2]);
        pr.rotation.set(a.rot[0], a.rot[1], a.rot[2]);
        view.scene.add(pr);
        probeMeshes[sn.id] = { grp: pr, mat };
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.03, 12, 36), new THREE.MeshBasicMaterial({ color: 0xf2c14e }));
      view.scene.add(halo);

      // eksenel ok (mavi): pervane şaftı ekseni boyunca
      const axMat = new THREE.MeshBasicMaterial({ color: 0x4f97e0 });
      const axial = new THREE.Group();
      const axBar = mech.cylX(0.03, 1.2, axMat, 12);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 16), axMat); c1.rotation.z = -Math.PI / 2; c1.position.x = 0.68;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 16), axMat); c2.rotation.z = Math.PI / 2; c2.position.x = -0.68;
      axial.add(axBar, c1, c2);
      axial.position.set(gbX + tr.hw + 0.45, shaftY + 0.62, 0);
      view.scene.add(axial);
      // açısal ok (turuncu): krank ekseni çevresinde, takometre dişlisinde
      const anMat = new THREE.MeshBasicMaterial({ color: 0xe0782a });
      const angular = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 48, Math.PI * 1.2), anMat);
      arc.rotation.y = Math.PI / 2;
      arc.rotation.x = -Math.PI * 0.1;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 16), anMat);
      const ta = Math.PI * 1.1;
      tip.position.set(0, 0.62 * Math.sin(ta), 0.62 * Math.cos(ta));
      tip.rotation.x = ta + Math.PI;
      angular.add(arc, tip);
      angular.position.set(tachX - 0.15, crankY, 0);
      view.scene.add(angular);

      const mkLabel = (txt, x, y, z) => {
        const cv = document.createElement('canvas');
        let c = cv.getContext('2d'); c.font = '600 40px Segoe UI, Calibri, Arial, sans-serif';
        const W = Math.ceil(c.measureText(txt).width) + 52; cv.width = W; cv.height = 80;
        c = cv.getContext('2d');
        c.fillStyle = 'rgba(255,255,255,0.94)'; c.fillRect(0, 0, W, 80);
        c.fillStyle = '#1f4e79'; c.fillRect(0, 0, 12, 80);
        c.fillStyle = '#1d2733'; c.font = '600 40px Segoe UI, Calibri, Arial, sans-serif'; c.textBaseline = 'middle';
        c.fillText(txt, 30, 42);
        const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }));
        sp.scale.set(0.296 * W / 80, 0.296, 1); sp.renderOrder = 10; sp.position.set(x, y, z);
        view.scene.add(sp);
      };
      mkLabel('Takometre dişlisi', tachX - 0.55, crankY - 1.3, 0.6);
      mkLabel('Redüktör 29/31/49', gbX + 0.9, crankY - 1.05, 0.9);
      mkLabel('Motor', -2.2, crankY + 2.55, 0.4);
      this.view = view;
      this.parts = { propGrp, probeMeshes, halo, eng, tr, flyW, tach, axial, angular, axBase: axial.position.x };

      document.querySelectorAll('[data-s14-sensor]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeSensor = btn.getAttribute('data-s14-sensor');
          this.updateSensorCard();
        });
      });
      this.updateSensorCard();
    },
    updateSensorCard: function () {
      const s = SENSORS.find(x => x.id === this.activeSensor) || SENSORS[0];
      document.querySelectorAll('[data-s14-sensor]').forEach(b => b.classList.toggle('active', b.getAttribute('data-s14-sensor') === s.id));
      const el = document.getElementById('s14-sensor-detail');
      if (el) {
        el.innerHTML =
          '<div class="sd-title">' + s.label + '</div>' +
          '<div class="sd-row"><strong>Ölçülen:</strong> ' + s.axis + '</div>' +
          '<div class="sd-row"><strong>Montaj ve bant:</strong> ' + s.mount + '</div>' +
          '<div class="sd-row"><strong>Hedef arızalar:</strong> ' + s.targets + '</div>' +
          '<div class="sd-note">' + s.note + '</div>';
      }
    },
    render: function (t) {
      if (!this.view || !this.parts) return;
      const p = this.parts;
      // inline-4: two firings per revolution → 2X crank speed ripple
      const dtS = this.lastT === undefined || this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
      this.lastT = t;
      this.thetaS = (this.thetaS || 0) + 2.6 * (1 + 0.06 * Math.cos(2 * (this.thetaS || 0))) * dtS;
      const theta = this.thetaS;
      p.eng.update(theta, {});
      p.flyW.rotation.x = theta;
      p.tach.rotation.x = theta;
      p.propGrp.rotation.x = p.tr.update(theta);
      p.axial.position.x = p.axBase + 0.08 * Math.sin(t * 4);
      p.angular.rotation.x = 0.25 * Math.sin(t * 3);
      const s = SENSORS.find(x => x.id === this.activeSensor) || SENSORS[0];
      for (const key of Object.keys(p.probeMeshes)) {
        const isSel = key === s.id;
        p.probeMeshes[key].mat.color.setHex(isSel ? 0xf2c14e : 0x4f97e0);
        p.probeMeshes[key].mat.emissive.setHex(isSel ? 0x6b4a00 : 0x0b2d55);
        p.probeMeshes[key].grp.scale.setScalar(isSel ? 1.3 : 1.0);
      }
      p.halo.position.set(s.pos[0], s.pos[1] + 0.3, s.pos[2]);
      p.halo.lookAt(this.view.camera.position);
      Vib3D.mount('three-s14', this.view);
    }
  };

  /* ========================================================================
     SLIDE 15: 5-STEP WORKFLOW & MOUNTING BANDWIDTH (EXECUTIVE)
     ======================================================================== */
  Slides.slide15 = { init: function () {}, render: function () {} };

  /* ========================================================================
     SLIDE 16: 4 INTERACTIVE TEST-CELL CASE STUDIES (QUIZ)
     ======================================================================== */
  Slides.slide16 = {
    init: function () {
      document.querySelectorAll('[data-quiz-reveal]').forEach(btn => {
        btn.addEventListener('click', () => {
          const box = document.getElementById(btn.getAttribute('data-quiz-reveal'));
          if (box) {
            const shown = box.classList.toggle('revealed');
            btn.textContent = shown ? 'Tanıyı Gizle' : 'Tanıyı Göster';
          }
        });
      });
    },
    render: function () {}
  };
})(window);
