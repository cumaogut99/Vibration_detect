/* ==========================================================================
   js/slides-part1.js — Slides 1 to 6 (Spacious 16-Slide High-Realism 3D Edition)
   1. 3D Full Aviation Powertrain (Hero)
   2. Qualification vs Diagnostics Concept (Executive)
   3. Live Stethoscope Proof (Green Overall RMS + Hidden Bearing Fault)
   4. 3D F-16 9g Maneuver vs 3D Engine Block Physics Lab
   5. 3D Helical-Spring Shaker Rig + Signal Processing Lab
   6. 3D 4-Cylinder Piston Engine (Combustion, Misfire 0.5X, Knock, Unbalance)
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 1: 3D FULL AVIATION POWERTRAIN (ENGINE + PSRU + CARBON PROPELLER)
     ======================================================================== */
  Slides.slide1 = {
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.0, 2.7, 9.2], target: [0.25, 0.3, 0], fov: 35, gridY: -1.85 });
      const M = Vib3D.mats();
      const root = new THREE.Group();
      view.scene.add(root);

      const crankY = -0.35;
      const rCrank = 0.42;
      const lRod = 1.28;
      const cylXs = [-3.9, -2.9, -1.9, -0.9];
      const cylPhases = [0, Math.PI, Math.PI, 0];
      const fireOrder = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];

      // Cast crankcase bedplate + perimeter flange bolts
      const bed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 1.6), M.castIron);
      bed.position.set(-2.4, crankY - 0.65, 0);
      bed.castShadow = true;
      root.add(bed);

      for (let bx = -4.2; bx <= -0.6; bx += 0.6) {
        for (const bz of [-0.72, 0.72]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 6), M.chrome);
          bolt.position.set(bx, crankY - 0.19, bz);
          root.add(bolt);
        }
      }

      const crankGroup = new THREE.Group();
      crankGroup.position.set(0, crankY, 0);
      root.add(crankGroup);

      const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 5.3, 28), M.chrome);
      mainShaft.rotation.z = Math.PI / 2;
      mainShaft.position.x = -1.95;
      crankGroup.add(mainShaft);

      // Torsional damper flywheel (TVD)
      const tvd = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.24, 36), M.darkSteel);
      tvd.rotation.z = Math.PI / 2;
      tvd.position.x = 0.22;
      const tvdRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.065, 14, 36), M.rubber);
      tvdRing.rotation.y = Math.PI / 2;
      tvdRing.position.x = 0.22;
      crankGroup.add(tvd, tvdRing);

      const pistons = [], conRods = [], flames = [];

      for (let i = 0; i < 4; i++) {
        const cx = cylXs[i];
        const ph = cylPhases[i];

        const throwGrp = new THREE.Group();
        throwGrp.position.x = cx;
        throwGrp.rotation.x = ph;
        const w1 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w1.rotation.y = Math.PI / 2; w1.position.x = -0.23;
        const w2 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w2.rotation.y = Math.PI / 2; w2.position.x = 0.23;
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.44, 20), M.chrome);
        pin.rotation.z = Math.PI / 2; pin.position.y = rCrank;
        throwGrp.add(w1, w2, pin);
        crankGroup.add(throwGrp);

        // Glass cutaway cylinder sleeve + 5 aluminum cooling fins
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1.56, 32, 1, true), M.glassCutaway);
        liner.position.set(cx, crankY + lRod + 0.15, 0);
        root.add(liner);

        for (let f = 0; f < 5; f++) {
          const fin = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.022, 8, 32), M.aluminum);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(cx, crankY + lRod + 0.28 + f * 0.14, 0);
          root.add(fin);
        }

        // Cylinder head + ceramic spark plug
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 28), M.aluminum);
        head.position.set(cx, crankY + lRod + 1.00, 0);
        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.28, 12), M.ceramic);
        plug.position.set(cx, crankY + lRod + 1.24, 0);
        root.add(head, plug);

        const piston = Vib3D.geo.createPiston(0.36, 0.44);
        piston.rotation.y = Math.PI / 2;
        piston.position.set(cx, crankY + lRod, 0);
        root.add(piston);
        pistons.push(piston);

        const rod = Vib3D.geo.createConRod(lRod, 0.18);
        rod.rotation.y = Math.PI / 2;
        rod.position.set(cx, crankY, 0);
        root.add(rod);
        conRods.push(rod);

        const fl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.35, 0.44, 20),
          new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.0 })
        );
        fl.position.set(cx, crankY + lRod + 0.65, 0);
        root.add(fl);
        flames.push(fl);
      }

      // ---- REDUCTION GEARBOX (PSRU) ----
      const gbX = 1.05;
      const mod = 0.085;
      const z1 = 14, z2 = 28;
      const pinion = Vib3D.geo.createGear(z1, mod, 0.48, { material: M.gearPinion });
      pinion.rotation.y = Math.PI / 2;
      pinion.position.set(gbX, crankY, 0);
      root.add(pinion);

      const bullY = crankY + (z1 * mod + z2 * mod) / 2 + 0.02;
      const bullGear = Vib3D.geo.createGear(z2, mod, 0.48, { material: M.gearBull });
      bullGear.rotation.y = Math.PI / 2;
      bullGear.position.set(gbX, bullY, 0);
      root.add(bullGear);

      const gbCase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.2, 2.6), M.glassCutaway);
      gbCase.position.set(gbX, (crankY + bullY) / 2 + 0.25, 0);
      root.add(gbCase);

      const propShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.55, 28), M.chrome);
      propShaft.rotation.z = Math.PI / 2;
      propShaft.position.set(gbX + 1.15, bullY, 0);
      root.add(propShaft);

      const thrustCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.30, 28), M.brass);
      thrustCollar.rotation.z = Math.PI / 2;
      thrustCollar.position.set(gbX + 0.72, bullY, 0);
      root.add(thrustCollar);

      // ---- 3-BLADE CARBON PROPELLER ----
      const propGroup = new THREE.Group();
      propGroup.position.set(gbX + 2.15, bullY, 0);
      root.add(propGroup);

      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.12, 36), M.aluminum);
      spinner.rotation.z = -Math.PI / 2;
      spinner.position.x = 0.50;
      const hubDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 36), M.darkSteel);
      hubDisk.rotation.z = Math.PI / 2;
      hubDisk.position.x = -0.15;
      propGroup.add(spinner, hubDisk);

      for (let b = 0; b < 3; b++) {
        const bladeWrap = new THREE.Group();
        bladeWrap.rotation.x = (b * Math.PI * 2) / 3;
        const blade = Vib3D.geo.createPropBlade(2.22);
        blade.rotation.y = Math.PI / 2;
        bladeWrap.add(blade);
        propGroup.add(bladeWrap);
      }

      // 3 Stud-mounted IEPE accelerometers with coaxial cables
      const sEng = Vib3D.geo.createAccelerometer(0.95, M.anodizedCyan);
      sEng.position.set(-2.4, crankY + lRod + 1.10, 0.22);
      const sGb = Vib3D.geo.createAccelerometer(0.95, M.alertAmber);
      sGb.position.set(gbX, bullY + 1.42, 0);
      const sProp = Vib3D.geo.createAccelerometer(0.95, M.sensorGreen);
      sProp.position.set(gbX + 0.72, bullY + 0.40, 0);
      root.add(sEng, sGb, sProp);

      this.view = view;
      this.parts = { crankGroup, pistons, conRods, flames, pinion, bullGear, propGroup, cylXs, cylPhases, fireOrder, crankY, rCrank, lRod };
    },
    render: function (t) {
      if (!this.view) return;
      const p = this.parts;
      const ang = t * 3.8;
      p.crankGroup.rotation.x = ang;
      p.pinion.rotation.x = ang;
      p.bullGear.rotation.x = -ang * (14 / 28) + Math.PI / 28;
      p.propGroup.rotation.x = -ang * (14 / 28);

      for (let i = 0; i < 4; i++) {
        const th = ang + p.cylPhases[i];
        const pinY = p.rCrank * Math.cos(th);
        const pinZ = p.rCrank * Math.sin(th);
        const dy = Math.sqrt(Math.max(0.01, p.lRod * p.lRod - pinZ * pinZ));
        p.pistons[i].position.y = p.crankY + pinY + dy;
        p.conRods[i].position.set(p.cylXs[i], p.crankY + pinY, pinZ);
        p.conRods[i].rotation.x = Math.atan2(-pinZ, dy);

        const cyc = ((ang - p.fireOrder[i]) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);
        p.flames[i].material.opacity = cyc < 0.75 ? (1 - cyc / 0.75) * 0.88 : 0;
      }

      Vib3D.mount('three-hero', this.view);
    }
  };

  /* ========================================================================
     SLIDE 2: EXECUTIVE CONCEPT COMPARISON (NO CRAMPED PLOTS HERE!)
     ======================================================================== */
  Slides.slide2 = { init: function () {}, render: function () {} };

  /* ========================================================================
     SLIDE 3: LIVE STETHOSCOPE PROOF (GREEN OVERALL RMS + HIDDEN BEARING FAULT)
     ======================================================================== */
  Slides.slide3 = {
    mode: 'hidden_fault',
    init: function () {
      const btns = document.querySelectorAll('[data-s3-mode]');
      btns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.mode = btn.getAttribute('data-s3-mode');
          btns.forEach(b => b.classList.toggle('active', b === btn));
        });
      });
    },
    render: function (t) {
      const N = 1024;
      const fs = 4096;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(2026);
      const mode = this.mode;
      const phase = t * 1.6;

      if (mode === 'structural') {
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          sig[i] = 1.4 * Math.sin(2 * Math.PI * 50 * ti + phase) + 5.8 * Math.sin(2 * Math.PI * 100 * ti + phase * 2) + 0.35 * VibDSP.gauss(rand);
        }
      } else {
        const bpfo = 138, fRes = 1350;
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          let s = 0.65 * Math.sin(2 * Math.PI * 50 * ti + phase) + 0.45 * Math.sin(2 * Math.PI * 100 * ti + phase * 2) + 0.18 * VibDSP.gauss(rand);
          const period = 1 / bpfo;
          const localT = ((ti + t * 0.015) % period + period) % period;
          if (localT < 0.004) s += 1.45 * Math.exp(-localT * 1100) * Math.sin(2 * Math.PI * fRes * localT);
          sig[i] = s;
        }
      }

      const spec = VibDSP.spectrum(sig, fs);
      const env = VibDSP.envelope(sig, fs, 950, 1850);
      const rmsVal = spec.stats.rms * 3.1;

      const kpiRms = document.getElementById('s3-rms');
      const kpiStatus = document.getElementById('s3-status');
      const kpiDiag = document.getElementById('s3-diag');
      if (kpiRms) {
        if (mode === 'structural') {
          kpiRms.textContent = rmsVal.toFixed(1) + ' mm/s RMS';
          kpiRms.className = 'kpi-val text-red';
          kpiStatus.textContent = 'ALARM (Limit > 7.1 mm/s)';
          kpiStatus.className = 'kpi-pill pill-red';
          kpiDiag.textContent = 'Yüksek genel titreşim: 100 Hz (2X) braket rezonansı. Rulman ve dişli tamamen SAĞLIKLI — bu bir yapısal dayanım/izolasyon konusudur.';
        } else {
          kpiRms.textContent = rmsVal.toFixed(1) + ' mm/s RMS';
          kpiRms.className = 'kpi-val text-green';
          kpiStatus.textContent = 'NORMAL (Limit < 4.5 mm/s)';
          kpiStatus.className = 'kpi-pill pill-green';
          kpiDiag.textContent = 'Genel RMS tamamen YEŞİL bölgede! Ancak Zarf (Envelope) spektrumunda 138 Hz (BPFO) ve katları fırlamış → Rulmanda erken çukurcuklanma (spall) YAKALANDI!';
        }
      }

      const theme = VibPlots.theme();
      VibPlots.drawSpectrum(document.getElementById('cv-s3-fft'), spec.freqs, spec.mags, {
        title: '1. Standart FFT (Genel Seviye Bakışı)',
        fMax: 1800, xUnit: 'Hz',
        color: mode === 'structural' ? theme.red : theme.cyan,
        fillColor: mode === 'structural' ? 'rgba(239,68,68,0.18)' : theme.cyanFill,
        band: [950, 1850], bandLabel: 'Zarf Bandı (950–1850 Hz)',
        markers: mode === 'structural'
          ? [{ freq: 100, label: '2X Rezonans (100 Hz)', color: theme.red }]
          : [{ freq: 100, label: '2X Normal', color: theme.green }, { freq: 1350, label: 'Rulman Rezonans Bölgesi', color: theme.amber }],
        badge: 'RMS: ' + rmsVal.toFixed(1) + ' mm/s',
        badgeColor: mode === 'structural' ? theme.red : theme.green
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s3-env'), env.freqs, env.mags, {
        title: '2. Zarf (Envelope) Spektrumu — Arıza Teşhis Stetoskopu',
        fMax: 500, xUnit: 'Hz',
        color: mode === 'hidden_fault' ? theme.amber : theme.green,
        fillColor: mode === 'hidden_fault' ? theme.amberFill : 'rgba(16,185,129,0.15)',
        markers: mode === 'hidden_fault'
          ? [{ freq: 138, label: 'BPFO 138 Hz!', color: theme.red }, { freq: 276, label: '2×BPFO', color: theme.amber }, { freq: 414, label: '3×BPFO', color: theme.amber }]
          : [],
        badge: mode === 'hidden_fault' ? 'ERKEN ARIZA TESPİTİ!' : 'ARIZA İMZASI YOK',
        badgeColor: mode === 'hidden_fault' ? theme.red : theme.green
      });
    }
  };

  /* ========================================================================
     SLIDE 4: 3D F-16 9g MANEUVER vs 3D ENGINE HIGH-G VIBRATION LAB
     ======================================================================== */
  Slides.slide4 = {
    freq: 5000,
    accelG: 50,
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [0, 2.0, 7.2], target: [0, 0.15, 0], fov: 35, gridY: -1.55 });
      const M = Vib3D.mats();

      // LEFT: 3D F-16 FIGHTING FALCON IN 9g TURN
      const f16Wrap = new THREE.Group();
      f16Wrap.position.set(-2.25, 0.25, 0);
      f16Wrap.rotation.set(-0.20, 0.48, -0.30);
      const f16 = Vib3D.geo.createF16();
      f16Wrap.add(f16);

      // Sustained 9g upward aerodynamic lift arrows
      const liftMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      for (const ox of [-0.78, 0, 0.78]) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.05, 14), liftMat);
        shaft.position.set(ox, 0.78, 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 14), liftMat);
        cone.position.set(ox, 1.38, 0);
        f16Wrap.add(shaft, cone);
      }
      view.scene.add(f16Wrap);

      // Center translucent divider
      const div = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 3.0, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 })
      );
      view.scene.add(div);

      // RIGHT: 3D FINNED AVIATION CYLINDER BLOCK + STUD-MOUNTED IEPE SENSOR
      const engGrp = new THREE.Group();
      engGrp.position.set(2.15, -0.15, 0);
      view.scene.add(engGrp);

      const crankcase = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.75, 1.25), M.castIron);
      crankcase.position.y = -0.35;
      engGrp.add(crankcase);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.85, 32), M.aluminum);
      barrel.position.y = 0.35;
      engGrp.add(barrel);

      for (let i = 0; i < 6; i++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.045, 32), M.aluminum);
        fin.position.y = 0.06 + i * 0.125;
        engGrp.add(fin);
      }

      const accel = Vib3D.geo.createAccelerometer(1.45, M.alertAmber);
      accel.position.y = 0.78;
      engGrp.add(accel);

      // Bidirectional displacement indicator
      const dispArrowUp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 14), M.sensorGreen);
      dispArrowUp.position.set(1.22, 0.48, 0);
      const dispArrowDn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 14), M.sensorGreen);
      dispArrowDn.rotation.x = Math.PI;
      dispArrowDn.position.set(1.22, -0.48, 0);
      const dispBar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.90, 12), M.sensorGreen);
      dispBar.position.set(1.22, 0, 0);
      const dispGrp = new THREE.Group();
      dispGrp.position.set(2.15, -0.1, 0);
      dispGrp.add(dispArrowUp, dispArrowDn, dispBar);
      view.scene.add(dispGrp);

      this.view = view;
      this.parts = { f16Wrap, f16, engGrp, dispGrp, dispArrowUp, dispArrowDn, dispBar };

      const slFreq = document.getElementById('s4p-freq');
      const slAcc = document.getElementById('s4p-acc');
      const updateFromSliders = () => {
        this.freq = Math.pow(10, parseFloat(slFreq.value));
        this.accelG = parseFloat(slAcc.value);
        this.updateReadouts();
      };
      if (slFreq) slFreq.addEventListener('input', updateFromSliders);
      if (slAcc) slAcc.addEventListener('input', updateFromSliders);

      document.querySelectorAll('[data-s4p-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('data-s4p-preset').split(',');
          this.freq = parseFloat(p[0]);
          this.accelG = parseFloat(p[1]);
          if (slFreq) slFreq.value = Math.log10(this.freq).toFixed(3);
          if (slAcc) slAcc.value = this.accelG;
          document.querySelectorAll('[data-s4p-preset]').forEach(b => b.classList.toggle('active', b === btn));
          this.updateReadouts();
        });
      });
      this.updateReadouts();
    },
    updateReadouts: function () {
      const f = this.freq, g = this.accelG;
      const aMs2 = g * 9.80665;
      const omega = 2 * Math.PI * f;
      const xMeters = aMs2 / (omega * omega);
      const vMms = (aMs2 / omega) * 1000;
      const hairRatio = (xMeters * 1e6) / 75.0;
      const fStr = f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(1) + ' Hz';

      const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      set('s4p-freq-out', fStr);
      set('s4p-acc-out', g.toFixed(0) + ' g');

      let dispStr;
      if (xMeters >= 1) dispStr = xMeters.toFixed(2) + ' m';
      else if (xMeters >= 1e-3) dispStr = (xMeters * 1e3).toFixed(2) + ' mm';
      else dispStr = (xMeters * 1e6).toFixed(2) + ' µm';
      set('s4p-disp-out', dispStr);
      set('s4p-vel-out', vMms >= 1000 ? (vMms / 1000).toFixed(2) + ' m/s' : vMms.toFixed(1) + ' mm/s');
      set('s4p-hud-right', 'SAĞ: MOTOR BLOĞU ' + g.toFixed(0) + 'g @ ' + fStr + ' → ±' + dispStr);

      if (hairRatio < 0.05) set('s4p-hair-out', '1/' + Math.round(1 / Math.max(hairRatio, 1e-6)) + ' Saç Teli');
      else if (hairRatio < 1) set('s4p-hair-out', '%' + (hairRatio * 100).toFixed(0) + ' Saç Teli');
      else set('s4p-hair-out', hairRatio.toFixed(1) + ' × Saç Teli');

      const elV = document.getElementById('s4p-verdict');
      if (elV) {
        if (vMms > 120 || xMeters > 0.002) {
          elV.textContent = 'YIKICI YAPISAL DEFORMASYON! Düşük frekansta yüksek g büyük yer değiştirme ve gerinim üretir.';
          elV.className = 'verdict-box verdict-red';
        } else if (vMms > 25) {
          elV.textContent = 'YÜKSEK GERİNİM / YORULMA RİSKİ: Orta frekansta hız (mm/s) ve gerinim belirgindir, uzun süreli çalışmada yorulma yaratır.';
          elV.className = 'verdict-box verdict-amber';
        } else {
          elV.textContent = 'ELASTİK MİKRO-SALINIM (MOTOR ZARAR GÖRMEZ): İvme yüksek görünse de yer değiştirme mikron altındadır; yapısal gerinim elastik sınır içinde kalır.';
          elV.className = 'verdict-box verdict-green';
        }
      }
    },
    render: function (t) {
      if (!this.view) return;
      const p = this.parts, M = Vib3D.mats();
      const flex = 0.25 + Math.sin(t * 2.5) * 0.025;
      p.f16.userData.leftWing.rotation.z = -flex;
      p.f16.userData.rightWing.rotation.z = flex;
      p.f16.userData.flame.scale.set(1, 0.86 + Math.sin(t * 28) * 0.16, 1);

      const xUm = ((this.accelG * 9.80665) / Math.pow(2 * Math.PI * this.freq, 2)) * 1e6;
      const visAmp = Math.max(0.012, Math.min(0.68, Math.log10(Math.max(xUm, 0.05) + 1) * 0.17));
      const visSpeed = Math.min(48, 3.2 + Math.log10(Math.max(this.freq, 1)) * 11);
      p.engGrp.position.y = -0.15 + Math.sin(t * visSpeed) * visAmp;

      const arrowMat = xUm > 500 ? M.faultRed : (xUm > 30 ? M.alertAmber : M.sensorGreen);
      p.dispArrowUp.material = arrowMat;
      p.dispArrowDn.material = arrowMat;
      p.dispBar.material = arrowMat;
      p.dispGrp.scale.set(1, Math.max(0.28, visAmp * 2.2), 1);

      Vib3D.mount('three-s4p', this.view);
    }
  };

  /* ========================================================================
     SLIDE 5: 3D HELICAL-SPRING SHAKER RIG + FUNDAMENTAL SIGNAL LAB
     ======================================================================== */
  Slides.slide5 = {
    f1: 50, a1: 1.2, f2: 100, a2: 0.7, f3: 180, a3: 0.4, noise: 0.15,
    mode: 'sum', dB: false, showEnv: false, view: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.9, 2.2, 4.9], target: [0, 0.15, 0], fov: 36, gridY: -1.4 });
      const M = Vib3D.mats();

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.24, 36), M.castIron);
      base.position.y = -1.25;
      view.scene.add(base);

      // 4 TRUE 3D HELICAL COIL SPRINGS!
      const springs = [];
      for (const [sx, sz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const sp = Vib3D.geo.createCoilSpring(0.14, 1.0, 6, 0.032, M.chrome);
        sp.position.set(sx, -0.62, sz);
        view.scene.add(sp);
        springs.push(sp);
      }

      const cubeGrp = new THREE.Group();
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.05, 1.52), M.steel);
      cube.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.16, 1.58), M.anodizedCyan);
      const sensor = Vib3D.geo.createAccelerometer(1.25, M.alertAmber);
      sensor.position.y = 0.54;
      cubeGrp.add(cube, trim, sensor);
      view.scene.add(cubeGrp);

      this.view = view;
      this.parts = { cubeGrp, springs };

      const bind = (id, key, outId, suffix) => {
        const el = document.getElementById(id), out = document.getElementById(outId);
        if (!el) return;
        const fn = () => {
          this[key] = parseFloat(el.value);
          if (out) out.textContent = (Number.isInteger(this[key]) ? this[key] : this[key].toFixed(2)) + (suffix || '');
        };
        el.addEventListener('input', fn); fn();
      };
      bind('s5s-f1', 'f1', 's5s-f1-out', ' Hz'); bind('s5s-a1', 'a1', 's5s-a1-out', '');
      bind('s5s-f2', 'f2', 's5s-f2-out', ' Hz'); bind('s5s-a2', 'a2', 's5s-a2-out', '');
      bind('s5s-f3', 'f3', 's5s-f3-out', ' Hz'); bind('s5s-a3', 'a3', 's5s-a3-out', '');
      bind('s5s-noise', 'noise', 's5s-noise-out', '');

      const chkDb = document.getElementById('s5s-db');
      if (chkDb) chkDb.addEventListener('change', () => { this.dB = chkDb.checked; });
      const chkEnv = document.getElementById('s5s-env');
      if (chkEnv) chkEnv.addEventListener('change', () => { this.showEnv = chkEnv.checked; });

      const presets = {
        basic:   { f1: 50, a1: 1.2, f2: 120, a2: 0.7, f3: 240, a3: 0.4, noise: 0.10, mode: 'sum', showEnv: false },
        harm:    { f1: 50, a1: 1.4, f2: 100, a2: 0.9, f3: 150, a3: 0.55, noise: 0.08, mode: 'sum', showEnv: false },
        beat:    { f1: 80, a1: 1.1, f2: 86,  a2: 1.1, f3: 200, a3: 0.0, noise: 0.05, mode: 'sum', showEnv: false },
        am:      { f1: 320, a1: 1.2, f2: 35, a2: 0.85, f3: 150, a3: 0.0, noise: 0.08, mode: 'am', showEnv: false },
        impulse: { f1: 65, a1: 1.3, f2: 50,  a2: 0.6, f3: 680, a3: 0.0, noise: 0.25, mode: 'impulse', showEnv: true }
      };
      document.querySelectorAll('[data-s5s-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pr = presets[btn.getAttribute('data-s5s-preset')];
          if (!pr) return;
          Object.assign(this, pr);
          ['f1', 'a1', 'f2', 'a2', 'f3', 'a3', 'noise'].forEach(k => {
            const el = document.getElementById('s5s-' + k);
            if (el) { el.value = pr[k]; el.dispatchEvent(new Event('input')); }
          });
          if (chkEnv) { chkEnv.checked = pr.showEnv; this.showEnv = pr.showEnv; }
          document.querySelectorAll('[data-s5s-preset]').forEach(b => b.classList.toggle('active', b === btn));
        });
      });
    },
    render: function (t) {
      const N = 1024, fs = 2048, sig = new Float64Array(N), rand = VibDSP.prng(404), ph = t * 1.4;
      if (this.mode === 'am') {
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          sig[i] = this.a1 * (1 + this.a2 * Math.cos(2 * Math.PI * this.f2 * ti + ph)) * Math.sin(2 * Math.PI * this.f1 * ti + ph * 2) +
                   this.a3 * Math.sin(2 * Math.PI * this.f3 * ti) + this.noise * VibDSP.gauss(rand);
        }
      } else if (this.mode === 'impulse') {
        const period = 1 / Math.max(10, this.f1), carrier = Math.max(450, this.f3);
        for (let i = 0; i < N; i++) {
          const ti = i / fs, lt = ((ti + t * 0.01) % period + period) % period;
          const imp = lt < 0.006 ? this.a1 * 1.8 * Math.exp(-lt * 650) * Math.sin(2 * Math.PI * carrier * lt) : 0;
          sig[i] = imp + this.a2 * Math.sin(2 * Math.PI * this.f2 * ti + ph) + this.noise * VibDSP.gauss(rand);
        }
      } else {
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          sig[i] = this.a1 * Math.sin(2 * Math.PI * this.f1 * ti + ph) + this.a2 * Math.sin(2 * Math.PI * this.f2 * ti + ph * 1.3) +
                   this.a3 * Math.sin(2 * Math.PI * this.f3 * ti + ph * 1.7) + this.noise * VibDSP.gauss(rand);
        }
      }

      if (this.view && this.parts) {
        const slow = 0.05;
        const dy = 0.22 * (this.a1 * Math.sin(t * this.f1 * slow) + this.a2 * Math.sin(t * this.f2 * slow) + this.a3 * Math.sin(t * this.f3 * slow));
        const dx = 0.10 * this.a2 * Math.cos(t * this.f2 * slow);
        this.parts.cubeGrp.position.set(dx, 0.26 + dy, 0);
        this.parts.cubeGrp.rotation.z = -dx * 0.25;
        const spScale = Math.max(0.45, 1 + dy * 0.72);
        for (const sp of this.parts.springs) {
          sp.scale.y = spScale;
          sp.position.y = -1.14 + spScale * 0.5;
        }
        Vib3D.mount('three-s5s', this.view);
      }

      const spec = VibDSP.spectrum(sig, fs), theme = VibPlots.theme();
      VibPlots.drawWaveform(document.getElementById('cv-s5s-time'), sig.subarray(0, Math.floor(fs * 0.14)), {
        title: 'Zaman Sinyali x(t) — Bileşenlerin Süperpozisyonu',
        xMax: 140, xUnit: 'ms', color: theme.cyan,
        badge: 'RMS: ' + spec.stats.rms.toFixed(2) + ' · Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      if (this.showEnv) {
        const env = VibDSP.envelope(sig, fs, 420, 960);
        VibPlots.drawSpectrum(document.getElementById('cv-s5s-fft'), env.freqs, env.mags, {
          title: 'Zarf (Envelope) Spektrumu — 420–960 Hz Demodülasyonu',
          fMax: 300, xUnit: 'Hz', dB: this.dB, color: theme.amber, fillColor: theme.amberFill,
          markers: [{ freq: this.f1, label: 'Darbe f1=' + this.f1 + 'Hz', color: theme.red }, { freq: this.f1 * 2, label: '2×f1', color: theme.amber }]
        });
      } else {
        const markers = [];
        if (this.mode === 'am') {
          markers.push({ freq: this.f1, label: 'Taşıyıcı ' + this.f1 + 'Hz', color: theme.cyan }, { freq: this.f1 - this.f2, label: 'f1-f2', color: theme.amber }, { freq: this.f1 + this.f2, label: 'f1+f2', color: theme.amber });
        } else if (this.mode === 'impulse') {
          markers.push({ freq: this.f2, label: 'f2=' + this.f2 + 'Hz', color: theme.green }, { freq: Math.max(450, this.f3), label: 'Rezonans Taşıyıcı', color: theme.amber });
        } else {
          if (this.a1 > 0.05) markers.push({ freq: this.f1, label: 'f1=' + this.f1 + 'Hz', color: theme.cyan });
          if (this.a2 > 0.05) markers.push({ freq: this.f2, label: 'f2=' + this.f2 + 'Hz', color: theme.amber });
          if (this.a3 > 0.05) markers.push({ freq: this.f3, label: 'f3=' + this.f3 + 'Hz', color: theme.green });
        }
        VibPlots.drawSpectrum(document.getElementById('cv-s5s-fft'), spec.freqs, spec.mags, {
          title: 'FFT Frekans Spektrumu — Gizli Frekansları Ayrıştırma',
          fMax: this.mode === 'impulse' ? 950 : 480, xUnit: 'Hz', dB: this.dB,
          color: theme.cyan, fillColor: theme.cyanFill, markers
        });
      }
    }
  };

  /* ========================================================================
     SLIDE 6: 3D 4-CYLINDER PISTON ENGINE — COMBUSTION, MISFIRE, KNOCK, 1X
     ======================================================================== */
  Slides.slide6 = {
    rpm: 3000, fault: 'misfire', severity: 0.8, orderAxis: true, view: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.2, 2.2, 6.0], target: [0, 0.35, 0], fov: 35, gridY: -1.65 });
      const M = Vib3D.mats();
      const engRoot = new THREE.Group();
      view.scene.add(engRoot);

      const crankY = -0.55, rCrank = 0.45, lRod = 1.38;
      const cylXs = [-1.8, -0.6, 0.6, 1.8];
      const cylPhases = [0, Math.PI, Math.PI, 0];
      const fireOrder = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];

      const sump = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.85, 1.6), M.castIron);
      sump.position.set(0, crankY - 0.65, 0);
      engRoot.add(sump);

      const crankGrp = new THREE.Group();
      crankGrp.position.y = crankY;
      engRoot.add(crankGrp);

      const mainJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 5.3, 28), M.chrome);
      mainJournal.rotation.z = Math.PI / 2;
      crankGrp.add(mainJournal);

      const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.22, 36), M.darkSteel);
      fly.rotation.z = Math.PI / 2;
      fly.position.x = -2.58;
      crankGrp.add(fly);

      const unbalMass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 22), M.faultRed);
      unbalMass.rotation.z = Math.PI / 2;
      unbalMass.position.set(cylXs[0], rCrank + 0.18, 0);
      unbalMass.visible = false;
      crankGrp.add(unbalMass);

      const pistons = [], rods = [], flames = [], knockRings = [], liners = [];

      for (let i = 0; i < 4; i++) {
        const cx = cylXs[i], ph = cylPhases[i];
        const throwG = new THREE.Group();
        throwG.position.x = cx;
        throwG.rotation.x = ph;
        const w1 = Vib3D.geo.createCrankWeb(rCrank, 0.12);
        w1.rotation.y = Math.PI / 2; w1.position.x = -0.24;
        const w2 = Vib3D.geo.createCrankWeb(rCrank, 0.12);
        w2.rotation.y = Math.PI / 2; w2.position.x = 0.24;
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.46, 20), M.chrome);
        pin.rotation.z = Math.PI / 2; pin.position.y = rCrank;
        throwG.add(w1, w2, pin);
        crankGrp.add(throwG);

        const linerMat = M.glassCutaway.clone();
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.66, 32, 1, true), linerMat);
        liner.position.set(cx, crankY + lRod + 0.18, 0);
        engRoot.add(liner);
        liners.push(liner);

        for (let f = 0; f < 5; f++) {
          const fin = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.024, 8, 32), M.aluminum);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(cx, crankY + lRod + 0.30 + f * 0.15, 0);
          engRoot.add(fin);
        }

        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.24, 28), M.aluminum);
        head.position.set(cx, crankY + lRod + 1.05, 0);
        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.34, 14), M.ceramic);
        plug.position.set(cx, crankY + lRod + 1.30, 0);
        engRoot.add(head, plug);

        const piston = Vib3D.geo.createPiston(0.40, 0.46);
        piston.rotation.y = Math.PI / 2;
        piston.position.set(cx, crankY + lRod, 0);
        engRoot.add(piston);
        pistons.push(piston);

        const rod = Vib3D.geo.createConRod(lRod, 0.19);
        rod.rotation.y = Math.PI / 2;
        rod.position.set(cx, crankY, 0);
        engRoot.add(rod);
        rods.push(rod);

        const fl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.46, 20),
          new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0 })
        );
        fl.position.set(cx, crankY + lRod + 0.68, 0);
        engRoot.add(fl);
        flames.push(fl);

        const kr = new THREE.Mesh(
          new THREE.TorusGeometry(0.34, 0.048, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
        );
        kr.rotation.x = Math.PI / 2;
        kr.position.set(cx, crankY + lRod + 0.72, 0);
        engRoot.add(kr);
        knockRings.push(kr);
      }

      const sensor = Vib3D.geo.createAccelerometer(0.95, M.alertAmber);
      sensor.position.set(cylXs[2], crankY + lRod + 1.18, 0.28);
      engRoot.add(sensor);

      this.view = view;
      this.parts = { engRoot, crankGrp, unbalMass, pistons, rods, flames, knockRings, liners, cylXs, cylPhases, fireOrder, crankY, rCrank, lRod };

      const slRpm = document.getElementById('s6e-rpm');
      const slSev = document.getElementById('s6e-sev');
      const chkOrd = document.getElementById('s6e-order');
      const upd = () => {
        if (slRpm) { this.rpm = parseFloat(slRpm.value); const o = document.getElementById('s6e-rpm-out'); if (o) o.textContent = this.rpm + ' RPM (' + (this.rpm / 60).toFixed(1) + ' Hz)'; }
        if (slSev) { this.severity = parseFloat(slSev.value); const o = document.getElementById('s6e-sev-out'); if (o) o.textContent = Math.round(this.severity * 100) + '%'; }
      };
      if (slRpm) slRpm.addEventListener('input', upd);
      if (slSev) slSev.addEventListener('input', upd);
      if (chkOrd) chkOrd.addEventListener('change', () => { this.orderAxis = chkOrd.checked; });
      upd();

      const infoMap = {
        normal:    'Sağlıklı 4 zamanlı 4 silindirli motor: 2X (ateşleme + 2. derece atalet kuvveti) ve 4X baskındır. 0.5X yarım order\'ları neredeyse sıfırdır.',
        misfire:   'Silindir #3 Teklemesi (Misfire): 4 zamanlı çevrim 720° (2 tur) sürdüğü için eksik ateşleme her 2 turda 1 kez olur → 0.5X, 1X, 1.5X, 2.5X yarım order\'ları fırlar! Krank hız dalgalanması (IAS) en hassas doğrulamadır.',
        uneven:    'Dengesiz Silindir Basıncı / Enjektör-Buji Farkı: Silindirler arası tork farkı 0.5X ve 1X bileşenlerini yükseltir; 2X ana ateşleme harmonik dengesi bozulur.',
        knock:     'Detonasyon / Vuruntu (Knock): Üst Ölü Nokta (TDC) hemen sonrasında kontrolsüz kendiliğinden tutuşma yanma odası akustik rezonansını (6–12 kHz) uyarır. Crank-Angle pencereleme + yüksek bant geçiren filtre/zarf ile yakalanır.',
        unbalance: 'Krank / Piston-Biyel Kütle Dengesizliği: Radyal yönde keskin 1X tepe değeri oluşur ve genlik devrin karesiyle (RPM²) büyür. 0.5X görülmez.'
      };
      document.querySelectorAll('[data-s6e-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s6e-fault');
          document.querySelectorAll('[data-s6e-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s6e-note');
          if (el) el.textContent = infoMap[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const f1 = this.rpm / 60, sev = this.severity, fault = this.fault, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * (2.6 + (this.rpm / 6000) * 3.8);
        p.crankGrp.rotation.x = ang;
        p.unbalMass.visible = (fault === 'unbalance');

        if (fault === 'unbalance') {
          p.engRoot.position.set(0, Math.cos(ang) * sev * 0.16, Math.sin(ang) * sev * 0.16);
          p.engRoot.rotation.x = Math.sin(ang) * sev * 0.05;
        } else if (fault === 'misfire') {
          p.engRoot.position.set(0, Math.sin(ang * 0.5) * sev * 0.12, 0);
          p.engRoot.rotation.x = Math.sin(ang * 0.5) * sev * 0.08;
        } else {
          p.engRoot.position.set(0, Math.sin(ang * 2) * 0.025, 0);
          p.engRoot.rotation.x = 0;
        }

        for (let i = 0; i < 4; i++) {
          const th = ang + p.cylPhases[i];
          const pinY = p.rCrank * Math.cos(th), pinZ = p.rCrank * Math.sin(th);
          const dy = Math.sqrt(Math.max(0.01, p.lRod * p.lRod - pinZ * pinZ));
          p.pistons[i].position.y = p.crankY + pinY + dy;
          p.rods[i].position.set(p.cylXs[i], p.crankY + pinY, pinZ);
          p.rods[i].rotation.x = Math.atan2(-pinZ, dy);

          p.liners[i].material.color.setHex((i === 2 && (fault === 'misfire' || fault === 'knock')) ? 0xf87171 : 0x93c5fd);
          p.liners[i].material.opacity = (i === 2 && (fault === 'misfire' || fault === 'knock')) ? 0.34 : 0.17;

          const cyc = ((ang - p.fireOrder[i]) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);
          if (cyc < 0.85) {
            const alpha = 1 - cyc / 0.85;
            if (fault === 'misfire' && i === 2 && sev > 0.3) p.flames[i].material.opacity = 0;
            else {
              p.flames[i].material.color.setHex(fault === 'knock' && i === 2 ? 0xff2222 : 0xfb923c);
              p.flames[i].material.opacity = alpha * 0.90;
            }
            if (fault === 'knock' && i === 2 && cyc < 0.65) {
              const s = 1 + (cyc / 0.65) * 1.4;
              p.knockRings[i].scale.set(s, s, 1);
              p.knockRings[i].material.opacity = (1 - cyc / 0.65) * 0.95;
            } else p.knockRings[i].material.opacity = 0;
          } else {
            p.flames[i].material.opacity = 0;
            p.knockRings[i].material.opacity = 0;
          }
        }
        const hud = document.getElementById('s6e-hud');
        if (hud) hud.textContent = '4 Silindir · Sıra: 1-3-4-2 · KA: ' + (((ang * 180) / Math.PI) % 720).toFixed(0) + '° / 720°';
        Vib3D.mount('three-s6e', this.view);
      }

      const N = 1024, revs = 8, fs = N / (revs / f1), sig = new Float64Array(N), rand = VibDSP.prng(505);
      const fireAngles = [0, Math.PI, 2 * Math.PI, 3 * Math.PI];

      for (let i = 0; i < N; i++) {
        const ti = i / fs, theta = 2 * Math.PI * f1 * ti, cyc = theta % (4 * Math.PI);
        let val = 0.16 * Math.sin(theta) + 0.85 * Math.sin(2 * theta - 0.3) + 0.24 * Math.sin(4 * theta);
        for (let c = 0; c < 4; c++) {
          let strength = 1.0;
          if (fault === 'misfire' && c === 1) strength = Math.max(0, 1 - sev);
          if (fault === 'uneven') strength = c === 1 ? 1 - 0.55 * sev : (c === 2 ? 1 + 0.35 * sev : 1.0);
          const dAng = ((cyc - fireAngles[c]) + 4 * Math.PI) % (4 * Math.PI);
          if (dAng < 1.1) val += strength * Math.pow(dAng / 0.28, 1.4) * Math.exp(-(dAng - 0.28) / 0.26) * 0.65;
          if (fault === 'knock' && c === 1 && dAng > 0.14 && dAng < 0.72) {
            const kt = dAng - 0.14;
            val += sev * 2.1 * Math.exp(-kt * 6.5) * Math.sin(24 * kt);
          }
        }
        if (fault === 'unbalance') val += sev * 1.9 * Math.pow(this.rpm / 3000, 2) * Math.sin(theta + 0.5);
        sig[i] = val + 0.08 * VibDSP.gauss(rand);
      }

      const spec = VibDSP.spectrum(sig, fs);
      VibPlots.drawWaveform(document.getElementById('cv-s6e-time'), sig.subarray(0, N / 4), {
        title: 'Krank Açısına Senkron Sinyal (0° – 720°)',
        xMax: 720, xDivs: 4, xUnit: '°KA',
        color: fault === 'knock' ? theme.red : theme.cyan,
        cursor: (t * 0.45) % 1,
        vMarkers: [
          { x: 0, label: 'Sil 1 TDC', color: theme.cyan },
          { x: 180, label: fault === 'misfire' ? 'Sil 3 TEKLEME!' : (fault === 'knock' ? 'Sil 3 VURUNTU!' : 'Sil 3 TDC'), color: (fault === 'misfire' || fault === 'knock') ? theme.red : theme.muted },
          { x: 360, label: 'Sil 4 TDC', color: theme.cyan },
          { x: 540, label: 'Sil 2 TDC', color: theme.cyan }
        ],
        badge: 'f₁=' + f1.toFixed(1) + ' Hz · Ateşleme=' + (2 * f1).toFixed(1) + ' Hz'
      });

      const markers = [
        { freq: 0.5 * f1, label: '0.5X', color: (fault === 'misfire' || fault === 'uneven') ? theme.red : theme.muted },
        { freq: 1.0 * f1, label: '1X', color: fault === 'unbalance' ? theme.red : theme.cyan },
        { freq: 1.5 * f1, label: '1.5X', color: fault === 'misfire' ? theme.amber : theme.muted },
        { freq: 2.0 * f1, label: '2X (Ateşleme)', color: theme.green },
        { freq: 2.5 * f1, label: '2.5X', color: fault === 'misfire' ? theme.amber : theme.muted },
        { freq: 4.0 * f1, label: '4X', color: theme.cyan }
      ];

      const maxOrder = fault === 'knock' ? 18 : 6.5;
      VibPlots.drawSpectrum(document.getElementById('cv-s6e-fft'), spec.freqs, spec.mags, {
        title: this.orderAxis ? 'Order Spektrumu (Motor Devrine Normalize)' : 'Frekans Spektrumu (Hz)',
        orderDivisor: this.orderAxis ? f1 : 0,
        fMax: this.orderAxis ? maxOrder : maxOrder * f1,
        xUnit: this.orderAxis ? 'X' : 'Hz',
        color: fault === 'normal' ? theme.green : theme.cyan,
        band: fault === 'knock' ? [11 * f1, 17 * f1] : null,
        bandLabel: fault === 'knock' ? 'Vuruntu Rezonans Bandı' : null,
        markers: fault === 'knock'
          ? [{ freq: 2 * f1, label: '2X', color: theme.green }, { freq: 14.5 * f1, label: 'Knock (6-12 kHz)', color: theme.red }]
          : markers.filter(m => m.color !== theme.muted || m.label === '2X (Ateşleme)' || m.label === '1X')
      });
    }
  };
})(window);
