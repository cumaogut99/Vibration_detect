/* ==========================================================================
   js/slides-part1.js — Slides 1 to 4 (3D WebGL PBR Edition)
   1. 3D Full Aviation Powertrain (4-Cyl Engine + Reduction Gearbox + 3-Blade Prop)
   2. Qualification (Vibration Damage) vs Fault Diagnostics (Condition Monitoring)
   3. 3D F-16 9g Maneuver vs 3D Vibrating Engine Block Physics Lab
   4. 3D Oscillating Harmonic Mass-Sensor + Time / FFT / Envelope Lab
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 1: 3D FULL AVIATION POWERTRAIN (ENGINE + PSRU GEARBOX + PROPELLER)
     ======================================================================== */
  Slides.slide1 = {
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.2, 3.0, 9.6], target: [0.3, 0.3, 0], fov: 36, gridY: -1.85 });
      const M = Vib3D.mats();
      const root = new THREE.Group();
      view.scene.add(root);

      // ---- 1. FOUR-CYLINDER ENGINE ASSEMBLY (Left: x = -4.2 .. -0.8) ----
      const crankY = -0.35;
      const rCrank = 0.42;
      const lRod = 1.28;
      const cylXs = [-3.9, -2.9, -1.9, -0.9];
      const cylPhases = [0, Math.PI, Math.PI, 0];
      const fireOrder = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];

      // Lower crankcase bedplate
      const bed = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.85, 1.55), M.castIron);
      bed.position.set(-2.4, crankY - 0.65, 0);
      bed.castShadow = true;
      root.add(bed);

      // Main crankshaft rod running along X
      const crankGroup = new THREE.Group();
      crankGroup.position.set(0, crankY, 0);
      root.add(crankGroup);

      const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.2, 24), M.chrome);
      mainShaft.rotation.z = Math.PI / 2;
      mainShaft.position.x = -1.95;
      crankGroup.add(mainShaft);

      // Torsional damper flywheel (TVD) between engine & gearbox
      const tvd = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 32), M.darkSteel);
      tvd.rotation.z = Math.PI / 2;
      tvd.position.x = 0.22;
      crankGroup.add(tvd);
      const tvdRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 12, 32), M.rubber);
      tvdRing.rotation.y = Math.PI / 2;
      tvdRing.position.x = 0.22;
      crankGroup.add(tvdRing);

      const pistons = [];
      const conRods = [];
      const flames = [];

      for (let i = 0; i < 4; i++) {
        const cx = cylXs[i];
        const ph = cylPhases[i];

        // Sculpted crank webs (left & right of throw)
        const throwGrp = new THREE.Group();
        throwGrp.position.x = cx;
        throwGrp.rotation.x = ph;
        const w1 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w1.rotation.y = Math.PI / 2;
        w1.position.x = -0.22;
        const w2 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w2.rotation.y = Math.PI / 2;
        w2.position.x = 0.22;
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 18), M.chrome);
        pin.rotation.z = Math.PI / 2;
        pin.position.y = rCrank;
        throwGrp.add(w1, w2, pin);
        crankGroup.add(throwGrp);

        // Translucent cutaway cylinder liner + cooling fins
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1.55, 28, 1, true), M.glassCutaway);
        liner.position.set(cx, crankY + lRod + 0.15, 0);
        root.add(liner);

        for (let f = 0; f < 4; f++) {
          const fin = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 28), M.aluminum);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(cx, crankY + lRod + 0.35 + f * 0.16, 0);
          root.add(fin);
        }

        // Cylinder head cap + spark plug
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 24), M.aluminum);
        head.position.set(cx, crankY + lRod + 0.98, 0);
        root.add(head);

        // Machined piston
        const piston = Vib3D.geo.createPiston(0.36, 0.44);
        piston.rotation.y = Math.PI / 2;
        piston.position.set(cx, crankY + lRod, 0);
        root.add(piston);
        pistons.push(piston);

        // Connecting rod (rotates in YZ plane around X axis!)
        const rod = Vib3D.geo.createConRod(lRod, 0.18);
        rod.rotation.y = Math.PI / 2;
        rod.position.set(cx, crankY, 0);
        root.add(rod);
        conRods.push(rod);

        // Combustion glow volume inside cylinder head
        const fl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.35, 0.42, 20),
          new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.0 })
        );
        fl.position.set(cx, crankY + lRod + 0.65, 0);
        root.add(fl);
        flames.push(fl);
      }

      // ---- 2. REDUCTION GEARBOX (PSRU) AT x = 1.0 ----
      const gbX = 1.05;
      const mod = 0.085;
      const z1 = 14, z2 = 28;
      const pinion = Vib3D.geo.createGear(z1, mod, 0.46, { material: M.gearPinion });
      pinion.rotation.y = Math.PI / 2;
      pinion.position.set(gbX, crankY, 0);
      root.add(pinion);

      const bullY = crankY + (z1 * mod + z2 * mod) / 2 + 0.02;
      const bullGear = Vib3D.geo.createGear(z2, mod, 0.46, { material: M.gearBull });
      bullGear.rotation.y = Math.PI / 2;
      bullGear.position.set(gbX, bullY, 0);
      root.add(bullGear);

      // Cutaway translucent gearbox casing
      const gbCase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.15, 2.55), M.glassCutaway);
      gbCase.position.set(gbX, (crankY + bullY) / 2 + 0.25, 0);
      root.add(gbCase);

      // Output propeller shaft + thrust bearing collar
      const propShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.55, 24), M.steel);
      propShaft.rotation.z = Math.PI / 2;
      propShaft.position.set(gbX + 1.15, bullY, 0);
      root.add(propShaft);

      const thrustCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 24), M.brass);
      thrustCollar.rotation.z = Math.PI / 2;
      thrustCollar.position.set(gbX + 0.72, bullY, 0);
      root.add(thrustCollar);

      // ---- 3. 3-BLADE AVIATION PROPELLER AT x = 2.65 ----
      const propGroup = new THREE.Group();
      propGroup.position.set(gbX + 2.15, bullY, 0);
      root.add(propGroup);

      // Brushed aluminum parabolic spinner
      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.05, 32), M.aluminum);
      spinner.rotation.z = -Math.PI / 2;
      spinner.position.x = 0.48;
      propGroup.add(spinner);

      const hubDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 32), M.darkSteel);
      hubDisk.rotation.z = Math.PI / 2;
      hubDisk.position.x = -0.15;
      propGroup.add(hubDisk);

      for (let b = 0; b < 3; b++) {
        const bladeWrap = new THREE.Group();
        bladeWrap.rotation.x = (b * Math.PI * 2) / 3;
        const blade = Vib3D.geo.createPropBlade(2.15);
        blade.rotation.y = Math.PI / 2;
        bladeWrap.add(blade);
        propGroup.add(bladeWrap);
      }

      // ---- 4. GLOWING IEPE SENSOR PROBES ----
      const sEng = Vib3D.geo.createAccelerometer(0.95, M.anodizedCyan);
      sEng.position.set(-2.4, crankY + lRod + 1.08, 0);
      root.add(sEng);

      const sGb = Vib3D.geo.createAccelerometer(0.95, M.alertAmber);
      sGb.position.set(gbX, bullY + 1.38, 0);
      root.add(sGb);

      const sProp = Vib3D.geo.createAccelerometer(0.95, M.sensorGreen);
      sProp.position.set(gbX + 0.72, bullY + 0.38, 0);
      root.add(sProp);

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
        const pisY = p.crankY + pinY + dy;

        p.pistons[i].position.y = pisY;
        p.conRods[i].position.set(p.cylXs[i], p.crankY + pinY, pinZ);
        p.conRods[i].rotation.x = Math.atan2(-pinZ, dy);

        // Combustion flash right after power TDC
        const cyc = ((ang - p.fireOrder[i]) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);
        p.flames[i].material.opacity = cyc < 0.75 ? (1 - cyc / 0.75) * 0.85 : 0;
      }

      Vib3D.mount('three-hero', this.view);
    }
  };

  /* ========================================================================
     SLIDE 2: QUALIFICATION (DAMAGE) vs FAULT DIAGNOSTICS (STETHOSCOPE)
     ======================================================================== */
  Slides.slide2 = {
    mode: 'hidden_fault',
    init: function () {
      const btns = document.querySelectorAll('[data-s2-mode]');
      btns.forEach(btn => {
        btn.addEventListener('click', () => {
          Slides.slide2.mode = btn.getAttribute('data-s2-mode');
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
          sig[i] =
            1.4 * Math.sin(2 * Math.PI * 50 * ti + phase) +
            5.8 * Math.sin(2 * Math.PI * 100 * ti + phase * 2) +
            0.35 * VibDSP.gauss(rand);
        }
      } else {
        const bpfo = 138;
        const fRes = 1350;
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          let s = 0.65 * Math.sin(2 * Math.PI * 50 * ti + phase) +
                  0.45 * Math.sin(2 * Math.PI * 100 * ti + phase * 2) +
                  0.18 * VibDSP.gauss(rand);
          const period = 1 / bpfo;
          const localT = ((ti + t * 0.015) % period + period) % period;
          if (localT < 0.004) {
            s += 1.45 * Math.exp(-localT * 1100) * Math.sin(2 * Math.PI * fRes * localT);
          }
          sig[i] = s;
        }
      }

      const spec = VibDSP.spectrum(sig, fs);
      const env = VibDSP.envelope(sig, fs, 950, 1850);
      const rmsVal = spec.stats.rms * 3.1;

      const kpiRms = document.getElementById('s2-rms');
      const kpiStatus = document.getElementById('s2-status');
      const kpiDiag = document.getElementById('s2-diag');
      if (kpiRms) {
        if (mode === 'structural') {
          kpiRms.textContent = rmsVal.toFixed(1) + ' mm/s RMS';
          kpiRms.className = 'kpi-val text-red';
          kpiStatus.textContent = 'ALARM (Limit > 7.1 mm/s)';
          kpiStatus.className = 'kpi-pill pill-red';
          kpiDiag.textContent = 'Yüksek genel titreşim: 100 Hz (2X) braket rezonansı. Rulman & dişli tamamen SAĞLIKLI — bu bir yapısal dayanım/izolasyon konusudur.';
        } else {
          kpiRms.textContent = rmsVal.toFixed(1) + ' mm/s RMS';
          kpiRms.className = 'kpi-val text-green';
          kpiStatus.textContent = 'NORMAL (Limit < 4.5 mm/s)';
          kpiStatus.className = 'kpi-pill pill-green';
          kpiDiag.textContent = 'Genel RMS tamamen YEŞİL bölgede! Ancak zarf spektrumunda 138 Hz (BPFO) ve katları belirgin → Rulmanda erken çukurcuklanma (spall) YAKALANDI!';
        }
      }

      const theme = VibPlots.theme();
      VibPlots.drawSpectrum(document.getElementById('cv-s2-fft'), spec.freqs, spec.mags, {
        title: 'Standart FFT (Genel Seviye Bakışı)',
        fMax: 1800,
        xUnit: 'Hz',
        color: mode === 'structural' ? theme.red : theme.cyan,
        fillColor: mode === 'structural' ? 'rgba(239,68,68,0.18)' : theme.cyanFill,
        band: [950, 1850],
        bandLabel: 'Zarf Bandı',
        markers: mode === 'structural'
          ? [{ freq: 100, label: '2X Rezonans (100 Hz)', color: theme.red }]
          : [{ freq: 100, label: '2X Normal', color: theme.green }, { freq: 1350, label: 'Rulman Rezonans Bölgesi', color: theme.amber }],
        badge: 'RMS: ' + rmsVal.toFixed(1) + ' mm/s',
        badgeColor: mode === 'structural' ? theme.red : theme.green
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s2-env'), env.freqs, env.mags, {
        title: 'Zarf (Envelope) Spektrumu — Arıza Teşhis Stetoskopu',
        fMax: 500,
        xUnit: 'Hz',
        color: mode === 'hidden_fault' ? theme.amber : theme.green,
        fillColor: mode === 'hidden_fault' ? theme.amberFill : 'rgba(16,185,129,0.15)',
        markers: mode === 'hidden_fault'
          ? [
              { freq: 138, label: 'BPFO 138 Hz!', color: theme.red },
              { freq: 276, label: '2×BPFO', color: theme.amber },
              { freq: 414, label: '3×BPFO', color: theme.amber }
            ]
          : [],
        badge: mode === 'hidden_fault' ? 'ERKEN ARIZA TESPİTİ!' : 'ARIZA İMZASI YOK',
        badgeColor: mode === 'hidden_fault' ? theme.red : theme.green
      });
    }
  };

  /* ========================================================================
     SLIDE 3: 3D F-16 9g MANEUVER vs 3D ENGINE HIGH-G VIBRATION LAB
     ======================================================================== */
  Slides.slide3 = {
    freq: 5000,
    accelG: 50,
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [0, 2.2, 7.6], target: [0, 0.15, 0], fov: 36, gridY: -1.55 });
      const M = Vib3D.mats();

      // ---- LEFT: 3D F-16 FIGHTING FALCON IN 9g TURN ----
      const f16Wrap = new THREE.Group();
      f16Wrap.position.set(-2.35, 0.25, 0);
      f16Wrap.rotation.set(-0.22, 0.45, -0.32); // Dramatic high-g bank!
      const f16 = Vib3D.geo.createF16();
      f16Wrap.add(f16);

      // Sustained 9g upward aerodynamic lift arrows
      const liftMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      for (const ox of [-0.75, 0, 0.75]) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 12), liftMat);
        shaft.position.set(ox, 0.78, 0);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 12), liftMat);
        cone.position.set(ox, 1.38, 0);
        f16Wrap.add(shaft, cone);
      }
      view.scene.add(f16Wrap);

      // Center subtle divider plane
      const div = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 3.0, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 })
      );
      view.scene.add(div);

      // ---- RIGHT: 3D MACHINED ENGINE BLOCK + IEPE SENSOR ----
      const engGrp = new THREE.Group();
      engGrp.position.set(2.25, -0.1, 0);
      view.scene.add(engGrp);

      // Machined aluminum/cast engine block with cooling fins
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 1.25), M.castIron);
      block.castShadow = true;
      engGrp.add(block);
      for (let i = 0; i < 5; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 1.42), M.aluminum);
        fin.position.y = -0.36 + i * 0.18;
        engGrp.add(fin);
      }
      // Stud-mounted IEPE accelerometer on top
      const accel = Vib3D.geo.createAccelerometer(1.45, M.alertAmber);
      accel.position.y = 0.58;
      engGrp.add(accel);

      // Bidirectional displacement indicator ring around block
      const dispArrowUp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 14), M.sensorGreen);
      dispArrowUp.position.set(1.25, 0.45, 0);
      const dispArrowDn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 14), M.sensorGreen);
      dispArrowDn.rotation.x = Math.PI;
      dispArrowDn.position.set(1.25, -0.45, 0);
      const dispBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 12), M.sensorGreen);
      dispBar.position.set(1.25, 0, 0);
      const dispGrp = new THREE.Group();
      dispGrp.position.set(2.25, -0.1, 0);
      dispGrp.add(dispArrowUp, dispArrowDn, dispBar);
      view.scene.add(dispGrp);

      this.view = view;
      this.parts = { f16Wrap, f16, engGrp, dispGrp, dispArrowUp, dispArrowDn, dispBar };

      // Controls binding
      const slFreq = document.getElementById('s3-freq');
      const slAcc = document.getElementById('s3-acc');
      const updateFromSliders = () => {
        this.freq = Math.pow(10, parseFloat(slFreq.value));
        this.accelG = parseFloat(slAcc.value);
        this.updateReadouts();
      };
      if (slFreq) slFreq.addEventListener('input', updateFromSliders);
      if (slAcc) slAcc.addEventListener('input', updateFromSliders);

      document.querySelectorAll('[data-s3-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('data-s3-preset').split(',');
          this.freq = parseFloat(p[0]);
          this.accelG = parseFloat(p[1]);
          if (slFreq) slFreq.value = Math.log10(this.freq).toFixed(3);
          if (slAcc) slAcc.value = this.accelG;
          document.querySelectorAll('[data-s3-preset]').forEach(b => b.classList.toggle('active', b === btn));
          this.updateReadouts();
        });
      });
      this.updateReadouts();
    },
    updateReadouts: function () {
      const f = this.freq;
      const g = this.accelG;
      const aMs2 = g * 9.80665;
      const omega = 2 * Math.PI * f;
      const xMeters = aMs2 / (omega * omega);
      const vMms = (aMs2 / omega) * 1000;
      const hairRatio = (xMeters * 1e6) / 75.0;

      const elF = document.getElementById('s3-freq-out');
      const elA = document.getElementById('s3-acc-out');
      const elX = document.getElementById('s3-disp-out');
      const elV = document.getElementById('s3-vel-out');
      const elHair = document.getElementById('s3-hair-out');
      const elVerdict = document.getElementById('s3-verdict');
      const elHud = document.getElementById('s3-hud-right');

      const fStr = f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(1) + ' Hz';
      if (elF) elF.textContent = fStr;
      if (elA) elA.textContent = g.toFixed(0) + ' g';

      let dispStr;
      if (xMeters >= 1) dispStr = xMeters.toFixed(2) + ' m';
      else if (xMeters >= 1e-3) dispStr = (xMeters * 1e3).toFixed(2) + ' mm';
      else dispStr = (xMeters * 1e6).toFixed(2) + ' µm';
      if (elX) elX.textContent = dispStr;
      if (elV) elV.textContent = vMms >= 1000 ? (vMms / 1000).toFixed(2) + ' m/s' : vMms.toFixed(1) + ' mm/s';
      if (elHud) elHud.textContent = 'MOTOR BLOĞU: ' + g.toFixed(0) + 'g @ ' + fStr + ' → ±' + dispStr;

      if (elHair) {
        if (hairRatio < 0.05) elHair.textContent = '1/' + Math.round(1 / Math.max(hairRatio, 1e-6)) + ' Saç Teli';
        else if (hairRatio < 1) elHair.textContent = '%' + (hairRatio * 100).toFixed(0) + ' Saç Teli';
        else elHair.textContent = hairRatio.toFixed(1) + ' × Saç Teli';
      }

      if (elVerdict) {
        if (vMms > 120 || xMeters > 0.002) {
          elVerdict.textContent = 'YIKICI YAPISAL DEFORMASYON! Düşük frekansta yüksek g büyük yer değiştirme ve gerinim üretir.';
          elVerdict.className = 'verdict-box verdict-red';
        } else if (vMms > 25) {
          elVerdict.textContent = 'YÜKSEK GERİNİM / YORULMA RİSKİ: Orta frekansta hız (mm/s) ve gerinim belirgindir, uzun süreli çalışmada yorulma yaratır.';
          elVerdict.className = 'verdict-box verdict-amber';
        } else {
          elVerdict.textContent = 'ELASTİK MİKRO-SALINIM (MOTOR ZARAR GÖRMEZ): İvme yüksek görünse de yer değiştirme mikron altındadır; yapısal gerinim elastik sınır içinde kalır.';
          elVerdict.className = 'verdict-box verdict-green';
        }
      }
    },
    render: function (t) {
      if (!this.view) return;
      const p = this.parts;
      const M = Vib3D.mats();

      // F-16 wing bending upward under sustained 9g!
      const flex = 0.24 + Math.sin(t * 2.5) * 0.025;
      p.f16.userData.leftWing.rotation.z = -flex;
      p.f16.userData.rightWing.rotation.z = flex;
      p.f16.userData.flame.scale.set(1, 0.85 + Math.sin(t * 28) * 0.18, 1);

      // Engine block oscillation mapped logarithmically to real micron displacement
      const f = this.freq;
      const g = this.accelG;
      const xUm = ((g * 9.80665) / Math.pow(2 * Math.PI * f, 2)) * 1e6;
      const visAmp = Math.max(0.012, Math.min(0.68, Math.log10(Math.max(xUm, 0.05) + 1) * 0.17));
      const visSpeed = Math.min(48, 3.2 + Math.log10(Math.max(f, 1)) * 11);
      p.engGrp.position.y = -0.1 + Math.sin(t * visSpeed) * visAmp;

      // Color & scale displacement arrows by severity
      const arrowMat = xUm > 500 ? M.faultRed : (xUm > 30 ? M.alertAmber : M.sensorGreen);
      p.dispArrowUp.material = arrowMat;
      p.dispArrowDn.material = arrowMat;
      p.dispBar.material = arrowMat;
      const arrowScale = Math.max(0.28, visAmp * 2.2);
      p.dispGrp.scale.set(1, arrowScale, 1);

      Vib3D.mount('three-s3', this.view);
    }
  };

  /* ========================================================================
     SLIDE 4: 3D HARMONIC MASS-SENSOR + TIME / FFT / ENVELOPE LAB
     ======================================================================== */
  Slides.slide4 = {
    f1: 50, a1: 1.2,
    f2: 100, a2: 0.7,
    f3: 180, a3: 0.4,
    noise: 0.15,
    mode: 'sum',
    dB: false,
    showEnv: false,
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.8, 2.2, 4.8], target: [0, 0.1, 0], fov: 36, gridY: -1.35 });
      const M = Vib3D.mats();

      // Base anvil plate
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.24, 32), M.castIron);
      base.position.y = -1.2;
      view.scene.add(base);

      // 4 spring struts
      const springs = [];
      for (const [sx, sz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 12), M.brass);
        sp.position.set(sx, -0.6, sz);
        view.scene.add(sp);
        springs.push(sp);
      }

      // Machined aerospace test cube + sensor
      const cubeGrp = new THREE.Group();
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 1.45), M.steel);
      cube.castShadow = true;
      cubeGrp.add(cube);

      // Anodized corner frame bevels
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.18, 1.50), M.anodizedCyan);
      cubeGrp.add(trim);

      const sensor = Vib3D.geo.createAccelerometer(1.15, M.alertAmber);
      sensor.position.y = 0.58;
      cubeGrp.add(sensor);
      view.scene.add(cubeGrp);

      this.view = view;
      this.parts = { cubeGrp, springs };

      // Slider bindings
      const bind = (id, key, outId, suffix) => {
        const el = document.getElementById(id);
        const out = document.getElementById(outId);
        if (!el) return;
        const fn = () => {
          this[key] = parseFloat(el.value);
          if (out) out.textContent = (Number.isInteger(this[key]) ? this[key] : this[key].toFixed(2)) + (suffix || '');
        };
        el.addEventListener('input', fn);
        fn();
      };
      bind('s4-f1', 'f1', 's4-f1-out', ' Hz');
      bind('s4-a1', 'a1', 's4-a1-out', '');
      bind('s4-f2', 'f2', 's4-f2-out', ' Hz');
      bind('s4-a2', 'a2', 's4-a2-out', '');
      bind('s4-f3', 'f3', 's4-f3-out', ' Hz');
      bind('s4-a3', 'a3', 's4-a3-out', '');
      bind('s4-noise', 'noise', 's4-noise-out', '');

      const chkDb = document.getElementById('s4-db');
      if (chkDb) chkDb.addEventListener('change', () => { this.dB = chkDb.checked; });
      const chkEnv = document.getElementById('s4-env');
      if (chkEnv) chkEnv.addEventListener('change', () => { this.showEnv = chkEnv.checked; });

      const presets = {
        basic:   { f1: 50, a1: 1.2, f2: 120, a2: 0.7, f3: 240, a3: 0.4, noise: 0.10, mode: 'sum', showEnv: false },
        harm:    { f1: 50, a1: 1.4, f2: 100, a2: 0.9, f3: 150, a3: 0.55, noise: 0.08, mode: 'sum', showEnv: false },
        beat:    { f1: 80, a1: 1.1, f2: 86,  a2: 1.1, f3: 200, a3: 0.0, noise: 0.05, mode: 'sum', showEnv: false },
        am:      { f1: 320, a1: 1.2, f2: 35, a2: 0.85, f3: 150, a3: 0.0, noise: 0.08, mode: 'am', showEnv: false },
        impulse: { f1: 65, a1: 1.3, f2: 50,  a2: 0.6, f3: 680, a3: 0.0, noise: 0.25, mode: 'impulse', showEnv: true }
      };

      document.querySelectorAll('[data-s4-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-s4-preset');
          const pr = presets[key];
          if (!pr) return;
          Object.assign(this, pr);
          ['f1', 'a1', 'f2', 'a2', 'f3', 'a3', 'noise'].forEach(k => {
            const el = document.getElementById('s4-' + k);
            if (el) { el.value = pr[k]; el.dispatchEvent(new Event('input')); }
          });
          if (chkEnv) { chkEnv.checked = pr.showEnv; this.showEnv = pr.showEnv; }
          document.querySelectorAll('[data-s4-preset]').forEach(b => b.classList.toggle('active', b === btn));
        });
      });
    },
    render: function (t) {
      const N = 1024;
      const fs = 2048;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(404);
      const ph = t * 1.4;

      if (this.mode === 'am') {
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          const mod = 1 + this.a2 * Math.cos(2 * Math.PI * this.f2 * ti + ph);
          sig[i] = this.a1 * mod * Math.sin(2 * Math.PI * this.f1 * ti + ph * 2) +
                   this.a3 * Math.sin(2 * Math.PI * this.f3 * ti) +
                   this.noise * VibDSP.gauss(rand);
        }
      } else if (this.mode === 'impulse') {
        const period = 1 / Math.max(10, this.f1);
        const carrier = Math.max(450, this.f3);
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          const lt = ((ti + t * 0.01) % period + period) % period;
          const imp = lt < 0.006 ? this.a1 * 1.8 * Math.exp(-lt * 650) * Math.sin(2 * Math.PI * carrier * lt) : 0;
          sig[i] = imp + this.a2 * Math.sin(2 * Math.PI * this.f2 * ti + ph) + this.noise * VibDSP.gauss(rand);
        }
      } else {
        for (let i = 0; i < N; i++) {
          const ti = i / fs;
          sig[i] =
            this.a1 * Math.sin(2 * Math.PI * this.f1 * ti + ph) +
            this.a2 * Math.sin(2 * Math.PI * this.f2 * ti + ph * 1.3) +
            this.a3 * Math.sin(2 * Math.PI * this.f3 * ti + ph * 1.7) +
            this.noise * VibDSP.gauss(rand);
        }
      }

      // Animate 3D test cube in slow-motion directly from the synthesized signal!
      if (this.view && this.parts) {
        const slow = 0.05;
        const dy = 0.22 * (
          this.a1 * Math.sin(t * this.f1 * slow) +
          this.a2 * Math.sin(t * this.f2 * slow) +
          this.a3 * Math.sin(t * this.f3 * slow)
        );
        const dx = 0.10 * this.a2 * Math.cos(t * this.f2 * slow);
        this.parts.cubeGrp.position.set(dx, 0.28 + dy, 0);
        this.parts.cubeGrp.rotation.z = -dx * 0.25;
        const springScale = Math.max(0.4, 1 + dy * 0.7);
        for (const sp of this.parts.springs) {
          sp.scale.y = springScale;
          sp.position.y = -1.1 + springScale * 0.5;
        }
        Vib3D.mount('three-s4', this.view);
      }

      const spec = VibDSP.spectrum(sig, fs);
      const theme = VibPlots.theme();

      const viewLen = Math.min(N, Math.floor(fs * 0.14));
      VibPlots.drawWaveform(document.getElementById('cv-s4-time'), sig.subarray(0, viewLen), {
        title: 'Zaman Sinyali x(t) — Bileşenlerin Süperpozisyonu',
        xMax: 140,
        xUnit: 'ms',
        color: theme.cyan,
        badge: 'RMS: ' + spec.stats.rms.toFixed(2) + ' · Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      if (this.showEnv) {
        const env = VibDSP.envelope(sig, fs, 420, 960);
        VibPlots.drawSpectrum(document.getElementById('cv-s4-fft'), env.freqs, env.mags, {
          title: 'Zarf (Envelope) Spektrumu — 420–960 Hz Bandından Demodüle',
          fMax: 300,
          xUnit: 'Hz',
          dB: this.dB,
          color: theme.amber,
          fillColor: theme.amberFill,
          markers: [
            { freq: this.f1, label: 'Darbe f1=' + this.f1 + 'Hz', color: theme.red },
            { freq: this.f1 * 2, label: '2×f1', color: theme.amber },
            { freq: this.f1 * 3, label: '3×f1', color: theme.amber }
          ]
        });
      } else {
        const markers = [];
        if (this.mode === 'am') {
          markers.push({ freq: this.f1, label: 'Taşıyıcı ' + this.f1 + 'Hz', color: theme.cyan });
          markers.push({ freq: this.f1 - this.f2, label: 'f1-f2', color: theme.amber });
          markers.push({ freq: this.f1 + this.f2, label: 'f1+f2', color: theme.amber });
        } else if (this.mode === 'impulse') {
          markers.push({ freq: this.f2, label: 'f2=' + this.f2 + 'Hz', color: theme.green });
          markers.push({ freq: Math.max(450, this.f3), label: 'Rezonans Taşıyıcı', color: theme.amber });
        } else {
          if (this.a1 > 0.05) markers.push({ freq: this.f1, label: 'f1=' + this.f1 + 'Hz', color: theme.cyan });
          if (this.a2 > 0.05) markers.push({ freq: this.f2, label: 'f2=' + this.f2 + 'Hz', color: theme.amber });
          if (this.a3 > 0.05) markers.push({ freq: this.f3, label: 'f3=' + this.f3 + 'Hz', color: theme.green });
        }

        VibPlots.drawSpectrum(document.getElementById('cv-s4-fft'), spec.freqs, spec.mags, {
          title: 'FFT Frekans Spektrumu — Gizli Frekansları Ayrıştırma',
          fMax: this.mode === 'impulse' ? 950 : 480,
          xUnit: 'Hz',
          dB: this.dB,
          color: theme.cyan,
          fillColor: theme.cyanFill,
          markers
        });
      }
    }
  };
})(window);
