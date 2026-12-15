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
      const view = Vib3D.createScene({ camPos: [1.9, 1.9, 8.5], target: [-0.7, 0.72, 0], fov: 34, gridY: -1.62 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const root = new THREE.Group();
      view.scene.add(root);

      const crankY = -0.35, gbX = 0.42;
      // 4-cylinder cut-away engine (crank axis = X)
      const eng = mech.inlineEngine({ n: 4, spacing: 1.0, x0: -3.75, rc: 0.38, L: 1.18, bore: 0.34, rPin: 0.115, rMain: 0.14, crankY, crankMin: -4.6, crankMax: gbX + 0.12 });
      root.add(eng.root);

      // Rear flywheel with starter ring gear
      const fly = mech.gear(64, 0.022, 0.10, { material: M.darkSteel, holes: 6, boreR: 0.14 });
      const flyW = new THREE.Group(); flyW.rotation.y = Math.PI / 2; flyW.position.set(-4.5, crankY, 0); flyW.add(fly);
      root.add(flyW);

      // PSRU reduction gearbox (cut-away), pinion on crank nose
      const psru = mech.psru({ z1: 17, z2: 34, m: 0.068, width: 0.30 });
      psru.group.position.set(gbX, crankY, 0);
      root.add(psru.group);

      // Propeller shaft, nose bearing housing & 3-blade propeller
      const shaftY = crankY + psru.a;
      const nose = mech.cylX(0.30, 0.95, M.castAlu, 40, 0.42);
      nose.position.set(gbX + 0.80, shaftY, 0);
      const flange = mech.cylX(0.36, 0.08, M.steel, 40);
      flange.position.set(gbX + 1.33, shaftY, 0);
      root.add(nose, flange);
      const prop = mech.propeller({ len: 1.95, hubR: 0.34, n: 3 });
      prop.group.position.set(gbX + 1.58, shaftY, 0);
      root.add(prop.group);

      // Stud-mounted accelerometers
      const sEng = mech.accelerometer(1.0, M.anodizedCyan);
      sEng.position.set(eng.dims.cylXs[1], eng.dims.yRoof + 0.52, -0.18);
      const sGb = mech.accelerometer(1.0, M.alertAmber);
      sGb.position.set(gbX, shaftY + psru.R2, -0.25);
      const sNose = mech.accelerometer(1.0, M.sensorGreen);
      sNose.position.set(gbX + 0.80, shaftY + 0.36, -0.05);
      root.add(sEng, sGb, sNose);

      this.view = view;
      this.parts = { eng, psru, prop, flyW };
    },
    render: function (t) {
      if (!this.view) return;
      const p = this.parts;
      const w = 3.4;
      // 2X firing-torque ripple of a 4-cylinder (instantaneous angular speed)
      const theta = w * t + 0.035 * Math.sin(2 * w * t);
      p.eng.update(theta, {});
      p.flyW.rotation.x = theta;
      const propAng = p.psru.update(theta);
      p.prop.group.rotation.x = propAng;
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

      const mech = Vib3D.mech;
      // LEFT: fighter in a sustained, coordinated 9g level turn.
      // n = 1/cos(φ) → bank φ = acos(1/9) ≈ 83.6°; lift = 9·W points to the turn centre.
      const jetPos = new THREE.Vector3(-2.15, 0.35, 0.1);
      const fwd = new THREE.Vector3(-0.94, 0, -0.34).normalize();
      const hor = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();      // horizontal, toward the camera side
      if (hor.z < 0) hor.negate();
      const bank = Math.acos(1 / 9);
      const up = new THREE.Vector3(0, Math.cos(bank), 0).addScaledVector(hor, Math.sin(bank)).normalize();
      const side = new THREE.Vector3().crossVectors(up, fwd).normalize();
      const baseQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, fwd));
      const f16Wrap = new THREE.Group();
      f16Wrap.position.copy(jetPos);
      f16Wrap.quaternion.copy(baseQ);
      const f16 = mech.jet();
      f16.scale.setScalar(0.52);
      f16Wrap.add(f16);
      view.scene.add(f16Wrap);

      // Turn geometry (visual radius): centre lies along the horizontal lift component
      const Rt = 3.2;
      const C = jetPos.clone().addScaledVector(hor, Rt);
      // rotation sign that moves a point backwards along the flight path
      const testP = jetPos.clone().sub(C).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.01).add(C);
      const back = testP.sub(jetPos).dot(fwd) < 0 ? 1 : -1;

      // Wingtip vortex / vapour trails: ribbons along the past circular path
      const trailMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending });
      const trails = [];
      const NT = 60, SMAX = 0.52;
      for (const wing of [f16.userData.leftWing, f16.userData.rightWing]) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 2 * 3), 3));
        const col = new Float32Array(NT * 2 * 3);
        for (let i = 0; i < NT; i++) { const a = Math.pow(1 - i / (NT - 1), 1.6); for (let k = 0; k < 6; k++) col[i * 6 + k] = a; }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const idx = [];
        for (let i = 0; i < NT - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        geo.setIndex(idx);
        const m = new THREE.Mesh(geo, trailMat);
        m.frustumCulled = false;
        view.scene.add(m);
        trails.push({ mesh: m, wing });
      }
      // Air-speed streaks passing on the same turn circle
      const streakGeo = new THREE.BufferGeometry();
      const NS = 34;
      streakGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 2 * 3), 3));
      const streaks = new THREE.LineSegments(streakGeo, new THREE.LineBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.45 }));
      streaks.frustumCulled = false;
      view.scene.add(streaks);
      const rnd = VibDSP.prng(44);
      const streakSeeds = [];
      for (let i = 0; i < NS; i++) streakSeeds.push({ dr: (rnd() - 0.5) * 2.6, dy: (rnd() - 0.5) * 2.0, ph: rnd() });

      // Force vectors: lift (9W, toward centre) and weight (1W, down)
      const arrow = (dir, len, color, r) => {
        const grp = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({ color });
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat); sh.position.y = len / 2;
        const cn = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 8, 14), mat); cn.position.y = len + r * 4;
        grp.add(sh, cn);
        grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        grp.position.copy(jetPos);
        return grp;
      };
      const liftArrow = arrow(up, 1.0, 0xef4444, 0.026);
      const weightArrow = arrow(new THREE.Vector3(0, -1, 0), 0.15, 0xe2e8f0, 0.022);
      view.scene.add(liftArrow, weightArrow);

      // Center translucent divider
      const div = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 3.0, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 })
      );
      view.scene.add(div);

      // RIGHT: air-cooled cylinder on its crankcase, stud-mounted IEPE accelerometer on the head
      const engGrp = new THREE.Group();
      engGrp.position.set(2.15, -0.15, 0);
      view.scene.add(engGrp);
      const ccShape = new THREE.Shape();
      ccShape.moveTo(-0.86, -0.42); ccShape.lineTo(0.86, -0.42); ccShape.lineTo(0.86, 0.02);
      ccShape.quadraticCurveTo(0.86, 0.12, 0.70, 0.12); ccShape.lineTo(-0.70, 0.12);
      ccShape.quadraticCurveTo(-0.86, 0.12, -0.86, 0.02); ccShape.closePath();
      const ccGeo = new THREE.ExtrudeGeometry(ccShape, { depth: 1.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
      ccGeo.translate(0, -0.5, -0.55);
      const crankcase = new THREE.Mesh(ccGeo, M.castDark);
      engGrp.add(crankcase);
      const bore = 0.33;
      const barrel = mech.finnedBarrel({ rBore: bore, wall: 0.06, rFin: 0.62, y0: -0.38, y1: 0.42, spigot: 0.05, cut: false, finPitch: 0.07 });
      const head = mech.finnedHead({ rBore: bore, rOuter: 0.44, rFin: 0.66, y0: 0.42, h: 0.40, cut: false, finPitch: 0.065 });
      engGrp.add(barrel, head);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + 0.3;
        const nut = mech.bolt(0.03, 0.08, M.steel);
        nut.position.set(Math.cos(a) * 0.48, -0.38, Math.sin(a) * 0.48);
        engGrp.add(nut);
      }
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 24), M.castAlu);
      boss.position.y = 0.845;
      const accel = mech.accelerometer(1.35, M.alertAmber);
      accel.position.y = 0.87;
      engGrp.add(boss, accel);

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
      this.parts = { f16Wrap, f16, engGrp, dispGrp, dispArrowUp, dispArrowDn, dispBar, baseQ, trails, streaks, streakSeeds, C, Rt, back, jetPos, fwd, hor, up };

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
      // 9g wing bending (tips flex up) + light buffet, afterburner flicker
      const buf = Math.sin(t * 23) * 0.006 + Math.sin(t * 37 + 1) * 0.004;
      p.f16.userData.leftWing.rotation.z = -0.06 - buf;
      p.f16.userData.rightWing.rotation.z = 0.06 + buf;
      const fl = 0.9 + Math.sin(t * 31) * 0.07 + Math.sin(t * 53) * 0.05;
      p.f16.userData.flame.scale.set(1, 1, fl);
      // tiny attitude buffet around the steady banked attitude
      const wob = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 2.1) * 0.012, 0, Math.sin(t * 1.7) * 0.015));
      p.f16Wrap.quaternion.copy(p.baseQ).multiply(wob);
      p.f16Wrap.updateMatrixWorld(true);
      // wingtip trails along the circular flight path
      const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3();
      for (const tr of p.trails) {
        const tip = tr.wing.userData.tip.clone();
        tr.wing.localToWorld(tip);
        const pos = tr.mesh.geometry.attributes.position;
        const NT = pos.count / 2;
        for (let i = 0; i < NT; i++) {
          const sAng = p.back * (i / (NT - 1)) * 0.52;
          v.copy(tip).sub(p.C).applyAxisAngle(Y, sAng).add(p.C);
          const wdt = 0.012 + 0.07 * (i / (NT - 1)) + 0.006 * Math.sin(t * 9 + i * 0.7);
          w.copy(p.up).multiplyScalar(wdt);
          pos.setXYZ(i * 2, v.x + w.x, v.y + w.y, v.z + w.z);
          pos.setXYZ(i * 2 + 1, v.x - w.x, v.y - w.y, v.z - w.z);
        }
        pos.needsUpdate = true;
      }
      // streaks flow past the aircraft on concentric circles
      const sp = p.streaks.geometry.attributes.position;
      p.streakSeeds.forEach((sd, i) => {
        const u = ((sd.ph + t * 0.55) % 1);
        const ang = p.back * (u - 0.35) * 1.1;
        const r0 = p.jetPos.clone().sub(p.C).normalize().multiplyScalar(p.Rt + sd.dr);
        r0.y += sd.dy;
        const a = r0.clone().applyAxisAngle(Y, ang).add(p.C);
        const b = r0.clone().applyAxisAngle(Y, ang + p.back * 0.09).add(p.C);
        if (a.x > -0.15) { a.set(0, -50, 0); b.set(0, -50, 0); }
        sp.setXYZ(i * 2, a.x, a.y, a.z); sp.setXYZ(i * 2 + 1, b.x, b.y, b.z);
      });
      sp.needsUpdate = true;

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
      const view = Vib3D.createScene({ camPos: [2.9, 2.0, 5.4], target: [0, -0.2, 0], fov: 36, gridY: -1.48 });
      const M = Vib3D.mats();

      const mech = Vib3D.mech;
      // Seismic base plate with T-slots and levelling feet
      const baseGrp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.22, 2.3), M.castDark);
      base.position.y = -1.27;
      baseGrp.add(base);
      for (const z of [-0.6, 0, 0.6]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.02, 0.07), M.blackPaint);
        slot.position.set(0, -1.155, z);
        baseGrp.add(slot);
      }
      for (const [x, z] of [[-1.2, -1.0], [1.2, -1.0], [-1.2, 1.0], [1.2, 1.0]]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 20), M.rubber);
        foot.position.set(x, -1.43, z);
        baseGrp.add(foot);
      }
      view.scene.add(baseGrp);

      // 4 helical coil springs between spring cups (real compression, not scaling)
      const springs = [];
      const yBase = -1.16, cupH = 0.06;
      for (const [sx, sz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, cupH, 28), M.steel);
        cupL.position.set(sx, yBase + cupH / 2, sz);
        view.scene.add(cupL);
        const sp = mech.spring(0.14, 0.028, 5, 0.62, M.chrome);
        sp.position.set(sx, yBase + cupH, sz);
        view.scene.add(sp);
        springs.push(sp);
      }
      // central viscous damper (body on base, rod into the payload)
      const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 24), M.blackPaint);
      dBody.position.set(0, yBase + 0.21, 0);
      const dRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 14), M.chrome);
      view.scene.add(dBody, dRod);

      // Payload: machined steel block with a bolted top plate and spring cups underneath
      const cubeGrp = new THREE.Group();
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.86, 1.52), M.steel);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 1.58), M.anodizedCyan);
      plate.position.y = 0.48;
      cubeGrp.add(cube, plate);
      for (const [sx, sz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const cupU = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, cupH, 28), M.steel);
        cupU.position.set(sx, -0.43 - cupH / 2, sz);
        cubeGrp.add(cupU);
      }
      for (const [bx, bz] of [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68], [0, -0.68], [0, 0.68], [-0.68, 0], [0.68, 0]]) {
        const b = mech.bolt(0.025, 0.04, M.chrome);
        b.position.set(bx, 0.53, bz);
        cubeGrp.add(b);
      }
      const sensor = mech.accelerometer(1.25, M.alertAmber);
      sensor.position.y = 0.53;
      cubeGrp.add(sensor);
      view.scene.add(cubeGrp);

      this.view = view;
      this.parts = { cubeGrp, springs, dRod, yBase, cupH };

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
        const P = this.parts;
        const y0 = 0.26 + dy;
        P.cubeGrp.position.set(dx, y0, 0);
        P.cubeGrp.rotation.z = -dx * 0.25;
        P.cubeGrp.updateMatrixWorld(true);
        // each spring spans base cup → payload cup (follows tilt), compressed by geometry
        const corners = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]];
        const v = new THREE.Vector3();
        P.springs.forEach((sp, i) => {
          v.set(corners[i][0], -0.43 - P.cupH, corners[i][1]);
          P.cubeGrp.localToWorld(v);
          sp.position.x = v.x;
          sp.userData.setLength(Math.max(0.2, v.y - (P.yBase + P.cupH)));
        });
        const rodBot = P.yBase + 0.34, rodTop = y0 - 0.43;
        P.dRod.scale.y = Math.max(0.1, (rodTop - rodBot) / 0.5);
        P.dRod.position.set(dx, (rodTop + rodBot) / 2, 0);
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
      const view = Vib3D.createScene({ camPos: [3.7, 2.1, 7.0], target: [0, 0.62, 0], fov: 36, gridY: -1.62 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const engRoot = new THREE.Group();
      view.scene.add(engRoot);
      const eng = mech.inlineEngine({ n: 4, spacing: 1.2, rc: 0.45, L: 1.38, bore: 0.40, crankY: -0.55, crankMin: -2.95, crankMax: 2.75 });
      engRoot.add(eng.root);

      // Rear flywheel with starter ring gear
      const fly = mech.gear(72, 0.024, 0.12, { material: M.darkSteel, holes: 6, boreR: 0.16 });
      const flyW = new THREE.Group(); flyW.rotation.y = Math.PI / 2; flyW.position.set(-2.82, -0.55, 0); flyW.add(fly);
      engRoot.add(flyW);

      // Front 60-2 trigger wheel + inductive crank pickup (IAS / angle reference)
      const trig = new THREE.Group();
      trig.position.set(2.62, -0.55, 0);
      const disc = mech.cylX(0.50, 0.035, M.steel, 64);
      trig.add(disc);
      for (let k = 0; k < 60; k++) {
        if (k >= 58) continue;
        const a = (k * Math.PI * 2) / 60;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.024), M.steel);
        tooth.position.set(0, Math.cos(a) * 0.53, Math.sin(a) * 0.53);
        tooth.rotation.x = a;
        trig.add(tooth);
      }
      engRoot.add(trig);
      const pickup = mech.cylZ(0.045, 0.32, M.blackPaint, 16);
      pickup.position.set(2.62, -0.55, 0.78);
      engRoot.add(pickup);

      // Stud-mounted knock / vibration accelerometer on cylinder #3 head
      const sensor = mech.accelerometer(1.0, M.alertAmber);
      sensor.position.set(eng.dims.cylXs[2], eng.dims.yRoof + 0.52, -0.26);
      engRoot.add(sensor);

      this.view = view;
      this.theta = 0; this.lastT = null;
      this.parts = { engRoot, eng, flyW, trig };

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
        // Integrate crank angle (slow-motion) with physically shaped speed fluctuation
        const dt = this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        const w0 = 2.4 + (this.rpm / 6000) * 3.4;
        const th = this.theta;
        let wInst = w0 * (1 + 0.05 * Math.cos(2 * th));            // healthy 2X firing ripple
        const cyc3 = Vib3D.mech.wrap(th - Math.PI, 4 * Math.PI);     // cylinder #3 fires at 180°
        if ((fault === 'misfire' || fault === 'uneven') && cyc3 < Math.PI) {
          const k = fault === 'misfire' ? 0.30 : 0.14;
          wInst -= w0 * k * sev * Math.sin(cyc3);                    // missing power stroke → speed dip (0.5X)
        }
        this.theta = th + wInst * dt;
        const ang = this.theta;

        const st = {
          misfireCyl: (fault === 'misfire' && sev > 0.3) ? 2 : -1,
          knockCyl: fault === 'knock' ? 2 : -1,
          unbalance: fault === 'unbalance'
        };
        p.eng.update(ang, st);
        p.flyW.rotation.x = ang;
        p.trig.rotation.x = ang;

        // Block motion (exaggerated for visibility): rigid-body response on the mounts
        const r = p.engRoot;
        if (fault === 'unbalance') {
          r.position.set(0, Math.cos(ang) * sev * 0.06, Math.sin(ang) * sev * 0.06);
          r.rotation.x = 0;
        } else if (fault === 'misfire' || fault === 'uneven') {
          const amp = fault === 'misfire' ? 0.05 : 0.025;
          r.position.set(0, 0.012 * Math.cos(2 * ang), 0);
          r.rotation.x = amp * sev * Math.sin(0.5 * ang - 0.4);      // 0.5X roll from torque imbalance
        } else {
          r.position.set(0, 0.012 * Math.cos(2 * ang), 0);           // inline-4 2nd-order vertical shake
          r.rotation.x = 0.006 * Math.sin(2 * ang);
        }
        if (fault === 'knock') r.position.x = 0.004 * Math.sin(ang * 90);
        else r.position.x = 0;

        const cyc = Vib3D.mech.wrap(ang, 4 * Math.PI);
        const strokes = [0, 3 * Math.PI, Math.PI, 2 * Math.PI].map(f => Vib3D.mech.strokeName(ang - f));
        const hud = document.getElementById('s6e-hud');
        if (hud) hud.textContent = 'Sıra 1-3-4-2 · KA ' + ((cyc * 180) / Math.PI).toFixed(0) + '°/720° · #1 ' + strokes[0] + ' · #3 ' + strokes[2];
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
