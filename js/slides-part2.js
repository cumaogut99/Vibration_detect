/* ==========================================================================
   js/slides-part2.js — Slides 7 to 11 (Spacious 16-Slide High-Realism 3D Edition)
   7. Piston Engine 2/3: 3D Piston Slap, Journal Bearing & 0.44X Oil Whirl + Orbit
   8. Piston Engine 3/3: 3D Overhead Valves/Cam (0.5X), Helical Springs, TVD & Mounts
   9. Reduction Gearbox (PSRU): 3D Extruded Involute Gears, GMF & Sidebands
   10. Rolling-Element Bearings: LatheGeometry Raceways + Hilbert Envelope
   11. Aviation Propeller: Carbon Twisted Blades + Mass vs Pitch Error (Axial/Torque)
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 7: PISTON ENGINE 2/3 — PISTON SLAP, JOURNAL BEARING & OIL WHIRL
     ======================================================================== */
  Slides.slide7 = {
    fault: 'slap', // 'slap' | 'bearing' | 'whirl'
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.5, 1.2, 4.6], target: [0, 0.2, 0], fov: 35, gridY: -1.65 });
      const M = Vib3D.mats();
      const root = new THREE.Group();
      view.scene.add(root);

      const crankY = -0.82, rCrank = 0.50, lRod = 1.48;

      // Split bronze main journal bearing shell + translucent hydrodynamic oil film!
      const brgShell = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 16, 36), M.brass);
      brgShell.position.set(0, crankY, -0.58);
      const oilFilm = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 32), M.oilFilm);
      oilFilm.position.set(0, crankY, -0.52);
      root.add(brgShell, oilFilm);

      // Crankshaft assembly
      const crankGrp = new THREE.Group();
      crankGrp.position.y = crankY;
      root.add(crankGrp);

      const web1 = Vib3D.geo.createCrankWeb(rCrank, 0.14); web1.position.z = -0.26;
      const web2 = Vib3D.geo.createCrankWeb(rCrank, 0.14); web2.position.z = 0.26;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.56, 22), M.chrome);
      pin.rotation.x = Math.PI / 2; pin.position.y = rCrank;
      const mainAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 28), M.chrome);
      mainAxle.rotation.x = Math.PI / 2;
      crankGrp.add(web1, web2, pin, mainAxle);

      // Cutaway honed cylinder liner + aluminum cooling ribs
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.75, 36, 1, true), M.glassCutaway);
      liner.position.y = crankY + lRod + 0.18;
      root.add(liner);
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.028, 8, 36), M.aluminum);
        fin.rotation.x = Math.PI / 2;
        fin.position.y = crankY + lRod - 0.15 + f * 0.26;
        root.add(fin);
      }

      // Machined aluminum piston + forged H-beam con-rod
      const piston = Vib3D.geo.createPiston(0.55, 0.58);
      piston.position.y = crankY + lRod;
      root.add(piston);

      const rod = Vib3D.geo.createConRod(lRod, 0.25);
      rod.position.y = crankY;
      root.add(rod);

      // Side-wall knock shockwave ring for Piston Slap
      const slapRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.05, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      slapRing.rotation.y = Math.PI / 2;
      slapRing.position.set(0.64, crankY + lRod + 0.35, 0);
      root.add(slapRing);

      // Side accelerometer on cylinder wall
      const sens = Vib3D.geo.createAccelerometer(0.95, M.anodizedCyan);
      sens.rotation.z = -Math.PI / 2;
      sens.position.set(0.70, crankY + lRod + 0.45, 0);
      root.add(sens);

      this.view = view;
      this.parts = { crankGrp, piston, rod, slapRing, oilFilm, crankY, rCrank, lRod };

      const notes = {
        slap:    'Piston Etek Çarpması (Piston Slap): Piston TDC ve BDC geçişlerinde yan kuvvet yön değiştirir; aşırı silindir-piston boşluğunda gömleğe çarpar. Ateşleme TDC\'sine kilitli 1–8 kHz darbe paketleri ve krank açısı zarf analiziyle kesin tespit edilir.',
        bearing: 'Ana / Biyel Kaymalı Yatak Boşluğu (Bearing Knock): Yatak boşluğu büyüdüğünde gaz ve atalet kuvveti terslenirken şaft yatak yüzeyine vurur. 0.5X tabanlı geniş harmonik tarağı (comb spectrum) ve yüksek darbe Kurtosis\'i görülür.',
        whirl:   'Yağ Filmi Girdabı (Oil Whirl / Whip): Yüksek devirli kaymalı yataklarda yağ kaması mili ortalama yağ akış hızında (~0.42X–0.48X) dairesel yörüngeye iter. Alt-senkron 0.44X piki ve iç içe çift döngülü Orbit yörüngesiyle yakalanır.'
      };
      document.querySelectorAll('[data-s7-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s7-fault');
          document.querySelectorAll('[data-s7-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s7-note');
          if (el) el.textContent = notes[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const fault = this.fault, theme = VibPlots.theme(), f1 = 50;

      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * 3.4;
        const cyc = ((ang) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);

        let jx = 0, jy = p.crankY;
        if (fault === 'whirl') {
          jx = Math.cos(ang * 0.44) * 0.16;
          jy += Math.sin(ang * 0.44) * 0.16;
        } else if (fault === 'bearing') {
          jy += Math.sin(ang) * 0.14;
        }
        p.crankGrp.position.set(jx, jy, 0);
        p.crankGrp.rotation.z = -ang;
        p.oilFilm.material.color.setHex(fault === 'whirl' ? 0xef4444 : 0xf59e0b);

        const pinX = p.rCrank * Math.sin(ang), pinY = p.rCrank * Math.cos(ang);
        const dy = Math.sqrt(Math.max(0.01, p.lRod * p.lRod - pinX * pinX));
        const pisY = jy + pinY + dy;

        const slapTilt = fault === 'slap' ? -Math.sign(Math.sin(ang)) * 0.16 : 0;
        const slapShift = fault === 'slap' ? Math.sign(Math.sin(ang)) * 0.085 : 0;
        p.piston.position.set(slapShift, pisY, 0);
        p.piston.rotation.z = slapTilt;
        p.rod.position.set(jx + pinX, jy + pinY, 0);
        p.rod.rotation.z = Math.atan2(pinX - slapShift, dy);

        if (fault === 'slap' && cyc < 0.65) {
          const s = 0.6 + (cyc / 0.65) * 1.45;
          p.slapRing.position.y = pisY;
          p.slapRing.scale.set(s, s, 1);
          p.slapRing.material.opacity = (1 - cyc / 0.65) * 0.95;
        } else p.slapRing.material.opacity = 0;

        Vib3D.mount('three-s7', this.view);
      }

      const N = 1024, fs = N / (8 / f1), sig = new Float64Array(N), rand = VibDSP.prng(607);
      const orbX = [], orbY = [];
      for (let i = 0; i < N; i++) {
        const ti = i / fs, th = 2 * Math.PI * f1 * ti, cyc = th % (4 * Math.PI);
        let val = 0.25 * Math.sin(th) + 0.45 * Math.sin(2 * th);
        if (fault === 'slap') {
          if (cyc < 0.55) val += 2.3 * Math.exp(-cyc * 10) * Math.sin(28 * cyc);
          const dBdc = ((cyc - Math.PI) + 4 * Math.PI) % (4 * Math.PI);
          if (dBdc < 0.4) val += 1.0 * Math.exp(-dBdc * 12) * Math.sin(28 * dBdc);
        } else if (fault === 'bearing') {
          for (let h = 1; h <= 10; h++) val += (0.85 / Math.sqrt(h)) * Math.sin(0.5 * h * th + h * 0.3);
          const d0 = th % Math.PI;
          if (d0 < 0.25) val += 1.8 * Math.exp(-d0 * 14) * Math.sin(24 * d0);
        } else {
          val += 1.9 * Math.sin(0.44 * th) + 0.55 * Math.sin(th) + 0.28 * Math.sin(0.88 * th);
        }
        sig[i] = val + 0.08 * VibDSP.gauss(rand);
      }
      for (let i = 0; i < 200; i++) {
        const a = (i / 200) * Math.PI * 8;
        if (fault === 'whirl') { orbX.push(0.55 * Math.cos(a) + 0.85 * Math.cos(0.44 * a)); orbY.push(0.55 * Math.sin(a) + 0.85 * Math.sin(0.44 * a)); }
        else if (fault === 'bearing') { orbX.push(0.9 * Math.cos(a) + 0.35 * Math.cos(2 * a)); orbY.push(0.45 * Math.sin(a) - 0.3 * Math.abs(Math.sin(a))); }
        else { orbX.push(0.65 * Math.cos(a) + 0.15 * Math.cos(2 * a)); orbY.push(0.65 * Math.sin(a) + 0.15 * Math.sin(2 * a)); }
      }

      const spec = VibDSP.spectrum(sig, fs);
      const markers = fault === 'slap'
        ? [{ freq: 2 * f1, label: '2X', color: theme.green }, { freq: 9 * f1, label: 'Slap Rezonans (1–8 kHz)', color: theme.red }]
        : (fault === 'bearing'
          ? [{ freq: 0.5 * f1, label: '0.5X', color: theme.amber }, { freq: 1 * f1, label: '1X', color: theme.cyan }, { freq: 2 * f1, label: '2X', color: theme.cyan }, { freq: 3 * f1, label: '3X', color: theme.red }, { freq: 4 * f1, label: '4X+', color: theme.red }]
          : [{ freq: 0.44 * f1, label: '0.44X OIL WHIRL!', color: theme.red }, { freq: 1 * f1, label: '1X', color: theme.cyan }]);

      VibPlots.drawSpectrum(document.getElementById('cv-s7-fft'), spec.freqs, spec.mags, {
        title: 'Order Spektrumu — Arıza İmzası',
        orderDivisor: f1, fMax: fault === 'slap' ? 14 : 6.5, xUnit: 'X',
        color: theme.cyan, markers
      });
      VibPlots.drawOrbit(document.getElementById('cv-s7-orbit'), orbX, orbY, {
        title: fault === 'whirl' ? 'Mil Yörüngesi: 0.44X Çift İç Döngü!' : (fault === 'bearing' ? 'Yatak Yörüngesi: Boşluk Vuruntusu' : 'Mil Yörüngesi (Normal)'),
        color: fault === 'slap' ? theme.green : theme.red,
        phaseIdx: Math.floor(t * 70)
      });
    }
  };

  /* ========================================================================
     SLIDE 8: PISTON ENGINE 3/3 — VALVETRAIN (0.5X), TORSIONAL TVD & MOUNTS
     ======================================================================== */
  Slides.slide8 = {
    fault: 'valve', // 'valve' | 'torsional' | 'mount'
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.1, 1.4, 6.0], target: [0, -0.05, 0], fov: 36, gridY: -1.75 });
      const M = Vib3D.mats();
      const root = new THREE.Group();
      view.scene.add(root);

      // Elastomer engine isolation mounts at bottom
      const mounts = [];
      for (const sx of [-1.15, 1.15]) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.34, 24), M.rubber.clone());
        mt.position.set(sx, -1.52, 0);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 24), M.steel);
        cap.position.set(sx, -1.33, 0);
        view.scene.add(mt, cap);
        mounts.push(mt);
      }

      // Engine frame base + TVD Torsional Damper at front
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 1.35), M.castIron);
      block.position.y = -0.95;
      root.add(block);

      const tvdWheel = new THREE.Group();
      tvdWheel.position.set(0, -0.95, 0.88);
      const tvdInner = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.20, 32), M.steel);
      tvdInner.rotation.x = Math.PI / 2;
      const tvdElast = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 12, 32), M.rubber.clone());
      const tvdOuter = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.11, 14, 36), M.darkSteel);
      const tvdMark = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.26), M.alertAmber);
      tvdMark.position.y = 0.28;
      tvdWheel.add(tvdInner, tvdElast, tvdOuter, tvdMark);
      root.add(tvdWheel);

      // ---- OVERHEAD CAMSHAFT + TRUE 3D HELICAL COIL SPRINGS + POPPET VALVES ----
      const camY = 1.25;
      const camGrp = new THREE.Group();
      camGrp.position.y = camY;
      const camShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.2, 24), M.chrome);
      camShaft.rotation.z = Math.PI / 2;
      camGrp.add(camShaft);

      for (const [lx, rot] of [[-0.55, 0], [0.55, Math.PI * 0.65]]) {
        const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 24), M.brass);
        lobe.rotation.z = Math.PI / 2;
        lobe.scale.set(1, 1, 1.48);
        lobe.position.set(lx, 0, 0.10);
        const lp = new THREE.Group();
        lp.rotation.x = rot;
        lp.add(lobe);
        camGrp.add(lp);
      }
      root.add(camGrp);

      // Aluminum cylinder head bridge
      const headDeck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.26, 1.15), M.aluminum);
      headDeck.position.y = 0.15;
      root.add(headDeck);

      function makeValve(vx, mat) {
        const vg = new THREE.Group();
        vg.position.set(vx, 0.58, 0);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.92, 16), mat);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.09, 24), mat);
        head.position.y = -0.46;
        const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 20), M.steel);
        retainer.position.y = 0.34;
        vg.add(stem, head, retainer);
        root.add(vg);

        // TRUE 3D Helical Valve Spring sitting on headDeck!
        const sp = Vib3D.geo.createCoilSpring(0.17, 0.58, 5, 0.032, M.chrome);
        sp.position.set(vx, 0.58, 0);
        root.add(sp);
        return { vg, sp };
      }

      const vIn = makeValve(-0.55, M.anodizedCyan);
      const vEx = makeValve(0.55, M.alertAmber);

      this.view = view;
      this.parts = { root, camGrp, vIn, vEx, tvdWheel, tvdElast, mounts };

      const notes = {
        valve:     'Supap Mekanizması (Aşırı Boşluk / Kırık Yay / Kam Aşınması): Eksantrik mili krankın YARI hızında (0.5X) döner! Supap oturma/sıçrama darbeleri krank açısında emme/egzoz kapanma anlarına kilitli yüksek frekanslı darbeler üretir.',
        torsional: 'Burulma Titreşimi & TVD Damper Arızası: Ateşleme tork nabzı (2X, 1.5X, 3X) burulma doğal frekansıyla çakışırsa krank burulma rezonansına girer! Dişli/encoder üzerinden Anlık Açısal Hız (IAS) ve dişli kutusu yan bantlarıyla tespit edilir.',
        mount:     'Motor Takozu (Mount) Yırtılması & Yapısal Gevşeklik: Sertleşen veya kopan elastomer takozda hareket tek yönde sınırlanır (kesilmiş sinüs / truncated waveform). 0.5X, 1X, 1.5X, 2X, 3X... çoklu harmonikler fırlar!'
      };
      document.querySelectorAll('[data-s8m-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s8m-fault');
          document.querySelectorAll('[data-s8m-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s8m-note');
          if (el) el.textContent = notes[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const fault = this.fault, theme = VibPlots.theme(), f1 = 50;

      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * 3.4;
        const cyc = ((ang) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);

        p.camGrp.rotation.x = ang * 0.5;
        const inLift = (cyc > Math.PI * 2 && cyc < Math.PI * 3) ? Math.sin(cyc - Math.PI * 2) * 0.30 : 0;
        const exLift = (cyc > Math.PI && cyc < Math.PI * 2) ? Math.sin(cyc - Math.PI) * 0.30 : 0;
        const bounce = (fault === 'valve' && Math.abs(cyc - 3 * Math.PI) < 0.38) ? Math.sin(t * 58) * 0.09 : 0;

        p.vIn.vg.position.y = 0.58 - inLift - bounce;
        p.vIn.sp.scale.y = Math.max(0.48, 1 - (inLift + bounce) * 1.1);
        p.vIn.sp.position.y = 0.28 + p.vIn.sp.scale.y * 0.30;

        p.vEx.vg.position.y = 0.58 - exLift;
        p.vEx.sp.scale.y = Math.max(0.48, 1 - exLift * 1.1);
        p.vEx.sp.position.y = 0.28 + p.vEx.sp.scale.y * 0.30;

        const twist = fault === 'torsional' ? Math.sin(ang * 3) * 0.48 : 0;
        p.tvdWheel.rotation.z = -ang + twist;
        p.tvdElast.material.color.setHex(fault === 'torsional' ? 0xef4444 : 0x161d29);

        p.root.position.y = fault === 'mount' ? Math.max(-0.04, Math.sin(ang) * 0.26) : 0;
        p.mounts.forEach(m => {
          m.material.color.setHex(fault === 'mount' ? 0xef4444 : 0x161d29);
          m.material.emissive.setHex(fault === 'mount' ? 0x7f1d1d : 0x000000);
        });

        Vib3D.mount('three-s8m', this.view);
      }

      const N = 1024, fs = N / (8 / f1), sig = new Float64Array(N), rand = VibDSP.prng(608);
      for (let i = 0; i < N; i++) {
        const ti = i / fs, th = 2 * Math.PI * f1 * ti, cyc = th % (4 * Math.PI);
        let val = 0.25 * Math.sin(th) + 0.45 * Math.sin(2 * th);
        if (fault === 'valve') {
          val += 0.65 * Math.sin(0.5 * th);
          const dIn = ((cyc - 3.6) + 4 * Math.PI) % (4 * Math.PI);
          const dEx = ((cyc - 9.2) + 4 * Math.PI) % (4 * Math.PI);
          if (dIn < 0.45) val += 2.1 * Math.exp(-dIn * 11) * Math.sin(30 * dIn);
          if (dEx < 0.45) val += 1.9 * Math.exp(-dEx * 11) * Math.sin(30 * dEx);
        } else if (fault === 'torsional') {
          val = 1.65 * Math.sin(2 * th) + 1.45 * Math.sin(3 * th + 0.4) + 0.72 * Math.sin(1.5 * th) + 0.45 * Math.sin(6 * th);
        } else {
          let raw = 1.75 * Math.sin(th) + 0.82 * Math.sin(0.5 * th) + 0.6 * Math.sin(2 * th);
          if (raw > 1.02) raw = 1.02 + (raw - 1.02) * 0.12;
          val = raw;
        }
        sig[i] = val + 0.08 * VibDSP.gauss(rand);
      }

      const spec = VibDSP.spectrum(sig, fs);
      VibPlots.drawWaveform(document.getElementById('cv-s8m-time'), sig.subarray(0, N / 4), {
        title: fault === 'torsional' ? 'Anlık Açısal Hız (IAS) / Burulma Dalgası (0°–720°)' : 'Zaman / Krank Açısı Dalgası (0°–720°)',
        xMax: 720, xDivs: 4, xUnit: '°KA',
        color: fault === 'mount' ? theme.amber : theme.cyan,
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      const markers = fault === 'valve'
        ? [{ freq: 0.5 * f1, label: '0.5X Kam Mili', color: theme.amber }, { freq: 9.5 * f1, label: 'Supap Darbe Bandı', color: theme.red }]
        : (fault === 'torsional'
          ? [{ freq: 1.5 * f1, label: '1.5X', color: theme.amber }, { freq: 2 * f1, label: '2X Ateşleme', color: theme.cyan }, { freq: 3 * f1, label: '3X Burulma Rezonansı!', color: theme.red }]
          : [{ freq: 0.5 * f1, label: '0.5X', color: theme.amber }, { freq: 1 * f1, label: '1X', color: theme.cyan }, { freq: 2 * f1, label: '2X', color: theme.red }, { freq: 3 * f1, label: '3X', color: theme.red }, { freq: 4 * f1, label: '4X', color: theme.red }]);

      VibPlots.drawSpectrum(document.getElementById('cv-s8m-fft'), spec.freqs, spec.mags, {
        title: 'Order Spektrumu — Arıza İmzası',
        orderDivisor: f1, fMax: fault === 'valve' ? 14 : 6.5, xUnit: 'X',
        color: theme.cyan, markers
      });
    }
  };

  /* ========================================================================
     SLIDE 9: 3D EXTRUDED INVOLUTE REDUCTION GEARBOX (PSRU)
     ======================================================================== */
  Slides.slide9 = {
    rpm: 3000, z1: 18, z2: 39, fault: 'broken', view: null, gearRoot: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [0.4, 2.0, 5.9], target: [0.2, 0, 0], fov: 35, gridY: -2.05 });
      const gearRoot = new THREE.Group();
      view.scene.add(gearRoot);
      this.view = view;
      this.gearRoot = gearRoot;

      const bind = (id, key, outId, suf) => {
        const el = document.getElementById(id), out = document.getElementById(outId);
        if (!el) return;
        const fn = () => {
          this[key] = parseInt(el.value, 10);
          if (out) out.textContent = this[key] + (suf || '');
          this.updateMeta();
          if (key === 'z1' || key === 'z2') this.rebuildGears();
        };
        el.addEventListener('input', fn); fn();
      };
      bind('s9g-rpm', 'rpm', 's9g-rpm-out', ' RPM');
      bind('s9g-z1', 'z1', 's9g-z1-out', ' diş');
      bind('s9g-z2', 'z2', 's9g-z2-out', ' diş');

      const notes = {
        normal:    'Sağlıklı Redüksiyon Dişli Kutusu (PSRU): GMF = Z₁·f₁ = Z₂·f₂ baskındır. Çok zayıf 2×GMF ve ihmal edilebilir yan bantlar görülür.',
        broken:    'Çatlak / Kırık Pinyon Dişi: Hasarlı diş her devirde kavramaya girdiğinde keskin darbe üretir! Zaman dalgasında periyodik impulse (yüksek Kurtosis), FFT\'de GMF etrafında geniş yan bant ailesi (GMF ± k·f₁) oluşur. En kesin tespit: TSA + Rezidüel Sinyal.',
        eccentric: 'Çark Eksantrikliği / Salgı: Çark merkezi kaçık olduğunda diş kavrama derinliği her çark turunda (f₂) sinüzoidal değişir → GMF ± 1·f₂ güçlü yan bantları ve f₂ yükselmesi.',
        wear:      'Üniform Diş Aşınması / Pitting: Diş profili (involüt eğrisi) bozuldukça 2×GMF ve 3×GMF harmonikleri belirgin biçimde yükselir; dişli doğal frekansı uyarılır.',
        misalign:  'Dişli Eksen Kaçıklığı: Yük diş genişliğine eşit dağılmaz → 2×GMF yükselir, eksenel yönde 1X ve 2X artar.',
        hammer:    'Gear Hammer / Dişli Takırdaması (Tork Terslenmesi): Pistonlu motorun düşük yükteki ateşleme tork dalgalanması (2X) dişleri boşluk (backlash) içinde çarptırır → Gaz açılınca kesilir!'
      };
      document.querySelectorAll('[data-s9g-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s9g-fault');
          document.querySelectorAll('[data-s9g-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s9g-note');
          if (el) el.textContent = notes[this.fault] || '';
          this.rebuildGears();
        });
      });
      this.rebuildGears();
    },
    rebuildGears: function () {
      if (!this.gearRoot) return;
      while (this.gearRoot.children.length) this.gearRoot.remove(this.gearRoot.children[0]);

      const M = Vib3D.mats();
      const mod = Math.min(0.11, 4.35 / (this.z1 + this.z2));
      const r1 = (this.z1 * mod) / 2, r2 = (this.z2 * mod) / 2;
      const dist = r1 + r2 + mod * 0.14;
      const x1 = -dist * 0.56, x2 = x1 + dist;

      const pinion = Vib3D.geo.createGear(this.z1, mod, 0.58, { material: M.gearPinion, brokenIndex: this.fault === 'broken' ? 0 : -1 });
      pinion.position.set(x1, 0, 0);
      const bull = Vib3D.geo.createGear(this.z2, mod, 0.58, { material: M.gearBull, brokenIndex: -1 });
      bull.position.set(x2, 0, 0);
      this.gearRoot.add(pinion, bull);

      // Machined steel shafts + rear bearing pillow blocks
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.13, r1 * 0.24), Math.max(0.13, r1 * 0.24), 2.3, 28), M.chrome);
      s1.rotation.x = Math.PI / 2; s1.position.set(x1, 0, 0);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.17, r2 * 0.22), Math.max(0.17, r2 * 0.22), 2.3, 28), M.steel);
      s2.rotation.x = Math.PI / 2; s2.position.set(x2, 0, 0);
      const pb1 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.28, r1 * 0.45), Math.max(0.28, r1 * 0.45), 0.36, 24), M.castIron);
      pb1.rotation.x = Math.PI / 2; pb1.position.set(x1, 0, -0.82);
      const pb2 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.36, r2 * 0.38), Math.max(0.36, r2 * 0.38), 0.36, 24), M.castIron);
      pb2.rotation.x = Math.PI / 2; pb2.position.set(x2, 0, -0.82);
      this.gearRoot.add(s1, s2, pb1, pb2);

      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 18, 16),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      flash.position.set(x1 + r1, 0, 0.25);
      this.gearRoot.add(flash);
      this.parts = { pinion, bull, flash, x1, x2, r1 };
    },
    updateMeta: function () {
      const f1 = this.rpm / 60, ratio = this.z2 / this.z1, f2 = f1 / ratio, gmf = this.z1 * f1;
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const fht = (gmf * gcd(this.z1, this.z2)) / (this.z1 * this.z2);
      const el = document.getElementById('s9g-meta');
      if (el) el.innerHTML = '<span>f₁=' + f1.toFixed(1) + ' Hz</span><span>f₂=' + f2.toFixed(1) + ' Hz (i=' + ratio.toFixed(2) + ')</span><span class="text-amber">GMF=' + gmf.toFixed(0) + ' Hz</span><span>f<sub>HT</sub>=' + fht.toFixed(2) + ' Hz</span>';
    },
    render: function (t) {
      const f1 = this.rpm / 60, f2 = (f1 * this.z1) / this.z2, gmf = this.z1 * f1, fault = this.fault, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts;
        const ang1 = t * (1.4 + (this.rpm / 6000) * 1.8);
        const ang2 = -(ang1 * this.z1) / this.z2 + Math.PI / this.z2;
        p.pinion.rotation.z = ang1 + (fault === 'hammer' ? Math.sin(t * 38) * 0.055 : 0);
        p.bull.rotation.z = ang2;
        p.bull.rotation.y = fault === 'misalign' ? 0.13 : 0;
        if (fault === 'eccentric') p.bull.position.set(p.x2 + Math.cos(ang2) * 0.14, Math.sin(ang2) * 0.14, 0);
        else p.bull.position.set(p.x2, 0, 0);

        const normA1 = ((ang1 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const isHit = fault === 'broken' && (normA1 < 0.28 || normA1 > Math.PI * 2 - 0.28);
        if (isHit) { p.flash.material.opacity = 0.92; p.flash.scale.setScalar(1.3); }
        else if (fault === 'hammer') { p.flash.material.opacity = 0.35 + 0.45 * Math.max(0, Math.sin(t * 22)); p.flash.scale.setScalar(1.0); }
        else p.flash.material.opacity = 0;

        Vib3D.mount('three-s9g', this.view);
      }

      const N = 2048, fs = Math.max(4096, Math.ceil((gmf * 5.2) / 512) * 512), sig = new Float64Array(N), rand = VibDSP.prng(707), ph = t * 1.5;
      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let gmfAmp = 1.0, gmf2Amp = 0.22, gmf3Amp = 0.08, fm = 0, extra = 0;
        if (fault === 'broken') {
          const per = 1 / f1, lt = ((ti + t * 0.005) % per + per) % per;
          if (lt < per * 0.14) extra += 2.6 * Math.exp(-lt * f1 * 28) * Math.sin(2 * Math.PI * gmf * 1.35 * lt);
          gmfAmp = 1.0 + 0.55 * Math.cos(2 * Math.PI * f1 * ti) + 0.35 * Math.cos(4 * Math.PI * f1 * ti) + 0.22 * Math.cos(6 * Math.PI * f1 * ti);
        } else if (fault === 'eccentric') {
          gmfAmp = 1.0 + 0.65 * Math.sin(2 * Math.PI * f2 * ti + ph);
          fm = 0.5 * Math.sin(2 * Math.PI * f2 * ti + ph);
          extra += 0.55 * Math.sin(2 * Math.PI * f2 * ti + ph);
        } else if (fault === 'wear') {
          gmf2Amp = 1.15; gmf3Amp = 0.65;
          extra += 0.35 * Math.sin(2 * Math.PI * (gmf * 1.45) * ti) * (1 + 0.4 * Math.sin(2 * Math.PI * f1 * ti));
        } else if (fault === 'misalign') {
          gmf2Amp = 1.3; gmfAmp = 0.9 + 0.3 * Math.cos(2 * Math.PI * f1 * ti);
          extra += 0.7 * Math.sin(2 * Math.PI * f1 * ti) + 0.55 * Math.sin(4 * Math.PI * f1 * ti);
        } else if (fault === 'hammer') {
          const fFire = 2 * f1, per = 1 / fFire, lt = ((ti + t * 0.005) % per + per) % per;
          if (lt < per * 0.22) extra += 2.3 * Math.exp(-lt * fFire * 18) * (Math.sin(2 * Math.PI * gmf * 1.6 * lt) + 0.7 * Math.sin(2 * Math.PI * gmf * 2.2 * lt));
        }
        sig[i] = gmfAmp * Math.sin(2 * Math.PI * gmf * ti + fm + ph) + gmf2Amp * Math.sin(4 * Math.PI * gmf * ti + 2 * fm) + gmf3Amp * Math.sin(6 * Math.PI * gmf * ti) + extra + 0.10 * VibDSP.gauss(rand);
      }

      const spec = VibDSP.spectrum(sig, fs);
      const showN = Math.min(N, Math.max(256, Math.floor((3.0 / f1) * fs)));
      VibPlots.drawWaveform(document.getElementById('cv-s9g-time'), sig.subarray(0, showN), {
        title: 'Zaman Sinyali (~3 Pinyon Turu) — Darbe & Modülasyon',
        xMax: (showN / fs) * 1000, xUnit: 'ms',
        color: fault === 'broken' || fault === 'hammer' ? theme.amber : theme.cyan,
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1) + ' · Crest: ' + spec.stats.crest.toFixed(1),
        badgeColor: spec.stats.kurtosis > 4.5 ? theme.red : theme.cyan
      });

      const markers = [{ freq: gmf, label: 'GMF', color: theme.cyan }, { freq: 2 * gmf, label: '2×GMF', color: (fault === 'wear' || fault === 'misalign') ? theme.red : theme.muted }];
      if (fault === 'broken') markers.push({ freq: gmf - f1, label: '-f₁', color: theme.red }, { freq: gmf + f1, label: '+f₁', color: theme.red }, { freq: gmf + 2 * f1, label: '+2f₁', color: theme.amber }, { freq: gmf - 2 * f1, label: '-2f₁', color: theme.amber });
      else if (fault === 'eccentric') markers.push({ freq: gmf - f2, label: '-f₂', color: theme.amber }, { freq: gmf + f2, label: '+f₂', color: theme.amber });
      else if (fault === 'wear') markers.push({ freq: 3 * gmf, label: '3×GMF', color: theme.amber });

      VibPlots.drawSpectrum(document.getElementById('cv-s9g-fft'), spec.freqs, spec.mags, {
        title: 'Dişli Kutusu FFT Spektrumu (GMF & Yan Bantlar)',
        fMax: fault === 'wear' ? gmf * 3.3 : gmf * 2.45, xUnit: 'Hz', color: theme.cyan, markers
      });
    }
  };

  /* ========================================================================
     SLIDE 10: 3D PRECISION LATHEGEOMETRY BALL BEARING + HILBERT ENVELOPE
     ======================================================================== */
  Slides.slide10 = {
    rpm: 2400, nb: 9, stage: 3, fault: 'bpfo', view: null, brgRoot: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [1.5, 1.2, 4.3], target: [0, 0, 0], fov: 35, gridY: -1.85 });
      const brgRoot = new THREE.Group();
      view.scene.add(brgRoot);
      this.view = view;
      this.brgRoot = brgRoot;

      const slRpm = document.getElementById('s10b-rpm');
      const slNb = document.getElementById('s10b-nb');
      const slStage = document.getElementById('s10b-stage');
      const upd = () => {
        if (slRpm) { this.rpm = parseInt(slRpm.value, 10); const o = document.getElementById('s10b-rpm-out'); if (o) o.textContent = this.rpm + ' RPM'; }
        if (slNb) { this.nb = parseInt(slNb.value, 10); const o = document.getElementById('s10b-nb-out'); if (o) o.textContent = this.nb + ' bilya'; }
        if (slStage) { this.stage = parseInt(slStage.value, 10); const o = document.getElementById('s10b-stage-out'); if (o) o.textContent = 'Evre ' + this.stage; }
        this.updateFreqs();
        this.rebuildBearing();
      };
      [slRpm, slNb, slStage].forEach(el => { if (el) el.addEventListener('input', upd); });

      document.querySelectorAll('[data-s10b-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s10b-fault');
          document.querySelectorAll('[data-s10b-fault]').forEach(b => b.classList.toggle('active', b === btn));
          this.rebuildBearing();
        });
      });
      upd();
    },
    rebuildBearing: function () {
      if (!this.brgRoot) return;
      while (this.brgRoot.children.length) this.brgRoot.remove(this.brgRoot.children[0]);

      const M = Vib3D.mats();
      const rOut = 1.48, rIn = 0.86, rPitch = (rOut + rIn) / 2, rBall = (rOut - rIn) * 0.44;

      // TRUE LATHEGEOMETRY CONCAVE OUTER & INNER RACEWAYS!
      const outerRace = Vib3D.geo.createBearingRace(rOut - 0.04, rOut + 0.24, 0.72, false, M.darkSteel);
      this.brgRoot.add(outerRace);

      const lzGeo = new THREE.RingGeometry(rOut + 0.27, rOut + 0.42, 28, 1, -Math.PI * 0.72, Math.PI * 0.44);
      this.brgRoot.add(new THREE.Mesh(lzGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.58 })));

      const innerGrp = new THREE.Group();
      innerGrp.add(Vib3D.geo.createBearingRace(rIn - 0.24, rIn + 0.04, 0.72, true, M.steel));
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rIn - 0.24, rIn - 0.24, 1.5, 32), M.chrome);
      shaft.rotation.x = Math.PI / 2;
      const keyway = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.78), M.anodizedCyan);
      keyway.position.y = rIn - 0.25;
      innerGrp.add(shaft, keyway);

      if (this.fault === 'bpfi') {
        const spall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.62), M.faultRed);
        spall.position.set(0, -rIn + 0.01, 0.05);
        innerGrp.add(spall);
      }
      this.brgRoot.add(innerGrp);

      if (this.fault === 'bpfo') {
        const spall = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.68), M.faultRed);
        spall.position.set(0, -rOut + 0.01, 0.05);
        this.brgRoot.add(spall);
      }

      // Riveted 2-piece undulating brass ribbon cage + gleaming chrome steel balls
      const cageGrp = new THREE.Group();
      const cageMat = this.fault === 'ftf' ? M.faultRed : M.brass;
      const cageBack = new THREE.Mesh(new THREE.TorusGeometry(rPitch, 0.065, 12, 44), cageMat);
      cageBack.position.z = -0.22;
      cageGrp.add(cageBack);

      for (let b = 0; b < this.nb; b++) {
        const a = (b * Math.PI * 2) / this.nb;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(rBall, 28, 24), (this.fault === 'bsf' && b === 0) ? M.faultRed : M.chrome);
        ball.position.set(Math.cos(a) * rPitch, Math.sin(a) * rPitch, 0);
        cageGrp.add(ball);

        // Brass cage rivet pin between balls
        const ra = a + Math.PI / this.nb;
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.36, 10), cageMat);
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(Math.cos(ra) * rPitch, Math.sin(ra) * rPitch, -0.05);
        cageGrp.add(rivet);
      }
      this.brgRoot.add(cageGrp);

      const impactRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.30, 0.048, 12, 28),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      impactRing.position.set(0, -rOut, 0.38);
      this.brgRoot.add(impactRing);
      this.parts = { innerGrp, cageGrp, impactRing, rOut, rIn };
    },
    calcFreqs: function () {
      const fr = this.rpm / 60, n = this.nb, dOverD = 0.22;
      return { fr, ftf: 0.5 * fr * (1 - dOverD), bpfo: 0.5 * n * fr * (1 - dOverD), bpfi: 0.5 * n * fr * (1 + dOverD), bsf: (1 / (2 * dOverD)) * fr * (1 - dOverD * dOverD) };
    },
    updateFreqs: function () {
      const f = this.calcFreqs(), el = document.getElementById('s10b-freqs');
      if (el) el.innerHTML = '<span>f<sub>r</sub>=' + f.fr.toFixed(1) + ' Hz</span><span class="text-red">BPFO=' + f.bpfo.toFixed(1) + ' Hz</span><span class="text-amber">BPFI=' + f.bpfi.toFixed(1) + ' Hz</span><span class="text-cyan">BSF=' + f.bsf.toFixed(1) + ' Hz</span><span>FTF=' + f.ftf.toFixed(1) + ' Hz</span>';
    },
    render: function (t) {
      const f = this.calcFreqs(), fault = this.fault, stage = this.stage, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts;
        const shaftAng = -t * (1.5 + (this.rpm / 4800) * 2.2);
        const cageAng = shaftAng * (f.ftf / f.fr);
        p.innerGrp.rotation.z = shaftAng;
        p.cageGrp.rotation.z = cageAng;

        let flash = false, fx = 0, fy = -p.rOut;
        if (fault === 'bpfo') {
          for (let b = 0; b < this.nb; b++) {
            const ba = ((cageAng + (b * Math.PI * 2) / this.nb) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            if (Math.abs(ba - Math.PI * 1.5) < 0.14) flash = true;
          }
        } else if (fault === 'bpfi') {
          const spallAng = ((shaftAng - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          fx = Math.cos(spallAng) * p.rIn; fy = Math.sin(spallAng) * p.rIn;
          for (let b = 0; b < this.nb; b++) {
            const ba = ((cageAng + (b * Math.PI * 2) / this.nb) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const diff = Math.abs(Math.atan2(Math.sin(ba - spallAng), Math.cos(ba - spallAng)));
            if (diff < 0.17 && Math.sin(spallAng) < -0.15) flash = true;
          }
        }
        if (flash) { p.impactRing.position.set(fx, fy, 0.40); p.impactRing.scale.setScalar(1.35); p.impactRing.material.opacity = 0.95; }
        else p.impactRing.material.opacity *= 0.82;

        Vib3D.mount('three-s10b', this.view);
      }

      const N = 2048, fs = 4096, sig = new Float64Array(N), rand = VibDSP.prng(808), fRes = 1480;
      const targetFreq = fault === 'bpfo' ? f.bpfo : fault === 'bpfi' ? f.bpfi : fault === 'bsf' ? 2 * f.bsf : fault === 'ftf' ? f.ftf : 0;
      const impGain = fault === 'normal' ? 0 : (stage === 1 ? 0.45 : stage === 2 ? 0.95 : stage === 3 ? 1.85 : 2.2);
      const noiseFloor = stage === 4 && fault !== 'normal' ? 0.65 : 0.16;

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let val = 1.15 * Math.sin(2 * Math.PI * f.fr * ti + t) + 0.75 * Math.sin(4 * Math.PI * f.fr * ti) + noiseFloor * VibDSP.gauss(rand);
        if (targetFreq > 0) {
          const per = 1 / targetFreq, lt = ((ti + t * 0.008) % per + per) % per;
          if (lt < 0.0045) {
            let loadMod = 1.0;
            if (fault === 'bpfi') loadMod = 0.25 + 0.75 * Math.max(0, Math.cos(2 * Math.PI * f.fr * ti));
            if (fault === 'bsf') loadMod = 0.35 + 0.65 * Math.max(0, Math.cos(2 * Math.PI * f.ftf * ti));
            val += impGain * loadMod * Math.exp(-lt * 1050) * Math.sin(2 * Math.PI * fRes * lt);
          }
        }
        sig[i] = val;
      }

      const spec = VibDSP.spectrum(sig, fs);
      const env = VibDSP.envelope(sig, fs, 1050, 1950);

      VibPlots.drawSpectrum(document.getElementById('cv-s10b-fft'), spec.freqs, spec.mags, {
        title: '1. Standart FFT (Rulman Frekansı Gizli · 1.5 kHz Rezonans)',
        fMax: 2000, xUnit: 'Hz', color: theme.cyan,
        band: [1050, 1950], bandLabel: 'Zarf Filtresi (1.05–1.95 kHz)',
        markers: [{ freq: f.fr, label: '1X', color: theme.green }, { freq: fRes, label: 'Rulman Rezonansı', color: theme.amber }],
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      const envMarkers = [];
      if (fault === 'bpfo') envMarkers.push({ freq: f.bpfo, label: 'BPFO', color: theme.red }, { freq: 2 * f.bpfo, label: '2×BPFO', color: theme.amber }, { freq: 3 * f.bpfo, label: '3×BPFO', color: theme.amber });
      else if (fault === 'bpfi') envMarkers.push({ freq: f.bpfi, label: 'BPFI', color: theme.red }, { freq: f.bpfi - f.fr, label: '-1X', color: theme.amber }, { freq: f.bpfi + f.fr, label: '+1X', color: theme.amber }, { freq: 2 * f.bpfi, label: '2×BPFI', color: theme.red });
      else if (fault === 'bsf') envMarkers.push({ freq: 2 * f.bsf, label: '2×BSF', color: theme.red }, { freq: 2 * f.bsf + f.ftf, label: '+FTF', color: theme.amber });
      else if (fault === 'ftf') envMarkers.push({ freq: f.ftf, label: 'FTF', color: theme.red }, { freq: 2 * f.ftf, label: '2×FTF', color: theme.amber });

      VibPlots.drawSpectrum(document.getElementById('cv-s10b-env'), env.freqs, env.mags, {
        title: '2. Hilbert Zarf (Envelope) Spektrumu — Arıza İmzası Netleşir!',
        fMax: Math.max(450, targetFreq * 3.2), xUnit: 'Hz',
        color: fault === 'normal' ? theme.green : theme.amber,
        fillColor: fault === 'normal' ? 'rgba(16,185,129,0.16)' : theme.amberFill,
        markers: envMarkers,
        badge: fault === 'bpfi' ? '±1X Yük Bölgesi Yan Bantları!' : (fault === 'bpfo' ? 'Yan Bantsız Temiz BPFO' : '')
      });
    }
  };

  /* ========================================================================
     SLIDE 11: 3D AVIATION 3-BLADE CARBON PROPELLER & THRUST SYSTEM
     ======================================================================== */
  Slides.slide11 = {
    engRpm: 4400, ratio: 2.2, load: 0.75, fault: 'pitch', view: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.3, 1.4, 4.7], target: [0.3, 0, 0], fov: 35, gridY: -2.45 });
      const M = Vib3D.mats();

      const noseHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.88, 1.38, 32), M.castIron);
      noseHousing.rotation.z = Math.PI / 2; noseHousing.position.x = -1.65;
      view.scene.add(noseHousing);

      const thrustRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.11, 16, 36), M.brass.clone());
      thrustRing.rotation.y = Math.PI / 2; thrustRing.position.x = -0.98;
      view.scene.add(thrustRing);

      const sRad = Vib3D.geo.createAccelerometer(0.90, M.anodizedCyan);
      sRad.position.set(-1.35, 0.70, 0);
      const sAx = Vib3D.geo.createAccelerometer(0.90, M.alertAmber);
      sAx.rotation.z = -Math.PI / 2; sAx.position.set(-0.90, -0.45, 0.34);
      view.scene.add(sRad, sAx);

      const propRoot = new THREE.Group();
      view.scene.add(propRoot);

      const propShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 2.0, 28), M.chrome);
      propShaft.rotation.z = Math.PI / 2; propShaft.position.x = -0.5;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.44, 36), M.darkSteel);
      hub.rotation.z = Math.PI / 2; hub.position.x = 0.52;
      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.24, 36), M.aluminum);
      spinner.rotation.z = -Math.PI / 2; spinner.position.x = 1.35;
      propRoot.add(propShaft, hub, spinner);

      const bladeWraps = [];
      let faultMass = null, crackBand = null;
      for (let b = 0; b < 3; b++) {
        const arm = new THREE.Group();
        arm.position.x = 0.58;
        arm.rotation.x = (b * Math.PI * 2) / 3;
        const blade = Vib3D.geo.createPropBlade(2.28);
        blade.rotation.y = Math.PI / 2;
        arm.add(blade);
        if (b === 0) {
          faultMass = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), M.faultRed);
          faultMass.position.set(0, 1.55, 0.09); faultMass.visible = false;
          crackBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.14), M.faultRed);
          crackBand.position.set(0, 1.15, 0); crackBand.visible = false;
          blade.add(faultMass, crackBand);
        }
        propRoot.add(arm);
        bladeWraps.push(blade);
      }

      // Translucent slipstream airflow rings moving back from propeller!
      const slipRings = [];
      for (let r = 0; r < 3; r++) {
        const sr = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.018, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 })
        );
        sr.rotation.y = Math.PI / 2;
        view.scene.add(sr);
        slipRings.push(sr);
      }

      const axialArrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.44, 18), M.faultRed);
      axialArrow.rotation.z = -Math.PI / 2; axialArrow.position.set(2.38, 0, 0); axialArrow.visible = false;
      view.scene.add(axialArrow);

      this.view = view;
      this.parts = { propRoot, bladeWraps, faultMass, crackBand, thrustRing, axialArrow, slipRings };

      const slRpm = document.getElementById('s11p-rpm');
      const slRat = document.getElementById('s11p-ratio');
      const slLoad = document.getElementById('s11p-load');
      const upd = () => {
        if (slRpm) { this.engRpm = parseInt(slRpm.value, 10); const o = document.getElementById('s11p-rpm-out'); if (o) o.textContent = this.engRpm + ' RPM'; }
        if (slRat) { this.ratio = parseFloat(slRat.value); const o = document.getElementById('s11p-ratio-out'); if (o) o.textContent = 'i = ' + this.ratio.toFixed(2); }
        if (slLoad) { this.load = parseFloat(slLoad.value); const o = document.getElementById('s11p-load-out'); if (o) o.textContent = Math.round(this.load * 100) + '% Tork'; }
        const fp = (this.engRpm / this.ratio) / 60;
        const meta = document.getElementById('s11p-meta');
        if (meta) meta.innerHTML = '<span>Pervane: ' + Math.round(this.engRpm / this.ratio) + ' RPM</span><span class="text-cyan">1X f<sub>p</sub> = ' + fp.toFixed(1) + ' Hz</span><span class="text-amber">BPF (3 pal) = ' + (3 * fp).toFixed(1) + ' Hz</span>';
      };
      [slRpm, slRat, slLoad].forEach(el => { if (el) el.addEventListener('input', upd); });
      upd();

      const notes = {
        mass:   'Statik / Dinamik Kütle Dengesizliği: 1X f_p RADYAL yönde baskındır, RPM² ile büyür, ancak GAZ/TORK YÜKÜNDEN BAĞIMSIZDIR! Dinamik balans ile düzeltilir.',
        pitch:  'Aerodinamik Hatve Farkı (Blade Pitch / Track Error): Pallerden birinin açısı farklı olduğunda itki dengesizleşir → 1X f_p EKSENEL yönde fırlar ve GAZ/TORK SÜRGÜSÜNÜ ARTIRDIKÇA hızla büyür!',
        bpf:    'Pal Geçiş Frekansı (BPF = 3×f_p): Pal uçlarının kaporta/gövde önünden geçerken yarattığı aerodinamik basınç darbesi. BPF ve 2×BPF yükselir.',
        crack:  'Pal Çatlağı / Delaminasyon / FOD / Buzlanma: Ani 1X f_p & faz kayması + pal eğilme doğal frekansında düşüş ve 2X f_p artışı.',
        hub:    'Pervane Göbeği Boşluğu / Şaft Eğilmesi: 1X ve 2X f_p hem radyal hem eksenel yükselir; faz açısı kararsız biçimde gezer (phase wander).',
        thrust: 'İtki (Thrust) Rulmanı Hasarı: Çekme yükünü taşıyan eksenel rulmanda hasar başladığında EKSENEL sensörün Zarf spektrumunda BPFO/BPFI belirir.'
      };
      document.querySelectorAll('[data-s11p-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s11p-fault');
          document.querySelectorAll('[data-s11p-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s11p-note');
          if (el) el.textContent = notes[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const fp = (this.engRpm / this.ratio) / 60, bpf = 3 * fp, rpmScale = Math.pow((this.engRpm / this.ratio) / 2000, 2);
      const load = this.load, fault = this.fault, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * (2.0 + (this.engRpm / 5500) * 2.8);
        p.propRoot.rotation.x = ang;
        p.bladeWraps[0].rotation.y = Math.PI / 2 + (fault === 'pitch' ? 0.45 * load : 0);
        p.bladeWraps[0].rotation.z = fault === 'pitch' ? -0.16 * load : (fault === 'crack' ? Math.sin(ang * 2) * 0.10 : 0);
        p.faultMass.visible = (fault === 'mass');
        p.crackBand.visible = (fault === 'crack');
        p.thrustRing.material.color.setHex(fault === 'thrust' ? 0xef4444 : 0xe0ae4c);
        p.thrustRing.material.emissive.setHex(fault === 'thrust' ? 0x991b1b : 0x000000);

        let px = 0, py = 0, pz = 0;
        if (fault === 'mass') { py = Math.cos(ang) * 0.14 * rpmScale; pz = Math.sin(ang) * 0.14 * rpmScale; }
        else if (fault === 'pitch') { px = Math.sin(ang) * (0.06 + 0.18 * load); }
        else if (fault === 'hub') { px = Math.sin(ang) * 0.08; py = Math.cos(ang) * 0.10; pz = Math.sin(ang) * 0.10; }
        else if (fault === 'thrust') { px = Math.sin(ang * 4.2) * 0.05 * load; }
        p.propRoot.position.set(px, py, pz);

        p.axialArrow.visible = (fault === 'pitch' || fault === 'thrust');
        if (p.axialArrow.visible) p.axialArrow.position.x = 2.28 + px * 2.2;

        // Animate aerodynamic slipstream rings flowing back proportional to throttle/load!
        p.slipRings.forEach((sr, idx) => {
          const u = ((t * (0.7 + load * 1.1) + idx / 3) % 1);
          sr.position.x = 0.55 - u * 2.8;
          sr.material.opacity = Math.sin(u * Math.PI) * (0.12 + load * 0.25);
        });

        Vib3D.mount('three-s11p', this.view);
      }

      const N = 1024, fs = 1024, radSig = new Float64Array(N), axSig = new Float64Array(N), rand = VibDSP.prng(909), ph = t * 1.6;
      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let r = 0.25 * Math.sin(2 * Math.PI * fp * ti + ph) + 0.18 * Math.sin(2 * Math.PI * bpf * ti);
        let a = 0.18 * Math.sin(2 * Math.PI * fp * ti + ph) + 0.22 * Math.sin(2 * Math.PI * bpf * ti);
        if (fault === 'mass') { r += 2.2 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph); a += 0.22 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph); }
        else if (fault === 'pitch') { a += 2.7 * load * Math.max(0.45, rpmScale) * Math.sin(2 * Math.PI * fp * ti + ph); r += 0.65 * load * Math.sin(2 * Math.PI * fp * ti + ph); }
        else if (fault === 'bpf') { a += 2.0 * load * Math.sin(2 * Math.PI * bpf * ti + ph) + 0.85 * load * Math.sin(4 * Math.PI * bpf * ti); r += 1.15 * load * Math.sin(2 * Math.PI * bpf * ti + ph); }
        else if (fault === 'crack') { r += 1.75 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph + 1.1) + 0.95 * Math.sin(4 * Math.PI * fp * ti); a += 0.95 * load * Math.sin(2 * Math.PI * fp * ti + ph) + 0.75 * Math.sin(2 * Math.PI * (fp * 4.4) * ti); }
        else if (fault === 'hub') { r += 1.4 * Math.sin(2 * Math.PI * fp * ti + ph) + 1.25 * Math.sin(4 * Math.PI * fp * ti) + 0.6 * Math.sin(6 * Math.PI * fp * ti); a += 1.3 * Math.sin(2 * Math.PI * fp * ti + ph) + 1.1 * Math.sin(4 * Math.PI * fp * ti); }
        else if (fault === 'thrust') { const bpfo = 4.2 * fp; a += 1.55 * load * Math.sin(2 * Math.PI * bpfo * ti) + 0.95 * load * Math.sin(4 * Math.PI * bpfo * ti) + 0.5 * Math.sin(6 * Math.PI * bpfo * ti); r += 0.35 * Math.sin(2 * Math.PI * bpfo * ti); }
        radSig[i] = r + 0.08 * VibDSP.gauss(rand); axSig[i] = a + 0.08 * VibDSP.gauss(rand);
      }

      const radSpec = VibDSP.spectrum(radSig, fs), axSpec = VibDSP.spectrum(axSig, fs);
      const maxF = fault === 'thrust' ? fp * 11 : fp * 6.5;
      const commonMarkers = [
        { freq: fp, label: '1X fp', color: (fault === 'mass' || fault === 'pitch' || fault === 'crack') ? theme.red : theme.cyan },
        { freq: 2 * fp, label: '2X fp', color: (fault === 'hub' || fault === 'crack') ? theme.amber : theme.muted },
        { freq: bpf, label: 'BPF (3X)', color: fault === 'bpf' ? theme.red : theme.green }
      ];
      if (fault === 'thrust') commonMarkers.push({ freq: 4.2 * fp, label: 'İtki Rulm. BPFO', color: theme.red });

      VibPlots.drawSpectrum(document.getElementById('cv-s11p-rad'), radSpec.freqs, radSpec.mags, {
        title: 'RADYAL Sensör Spektrumu — Kütle Dengesizliğine Duyarlı',
        fMax: maxF, yMax: 3.4, xUnit: 'Hz', color: theme.cyan, fillColor: theme.cyanFill,
        markers: commonMarkers, badge: 'Radyal RMS: ' + radSpec.stats.rms.toFixed(2)
      });
      VibPlots.drawSpectrum(document.getElementById('cv-s11p-ax'), axSpec.freqs, axSpec.mags, {
        title: 'EKSENEL (Axial) Sensör Spektrumu — Hatve Hatası & İtki Rulmanı',
        fMax: maxF, yMax: 3.4, xUnit: 'Hz', color: theme.amber, fillColor: theme.amberFill,
        markers: commonMarkers, badge: 'Eksenel RMS: ' + axSpec.stats.rms.toFixed(2),
        badgeColor: axSpec.stats.rms > radSpec.stats.rms * 1.15 ? theme.red : theme.amber
      });
    }
  };
})(window);
