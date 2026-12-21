/* ==========================================================================
   js/slides-part1.js — Slides 1 to 6 (Spacious 16-Slide High-Realism 3D Edition)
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
          kpiStatus.textContent = 'ALARM (sınır 7.1 mm/s)';
          kpiStatus.className = 'kpi-pill pill-red';
          kpiDiag.textContent = 'Genel titreşim yüksek: 100 Hz (2X) braket rezonansı. Rulman ve dişliler sağlam; bu bir yapısal dayanım ve yalıtım konusudur, arıza değil.';
        } else {
          kpiRms.textContent = rmsVal.toFixed(1) + ' mm/s RMS';
          kpiRms.className = 'kpi-val text-green';
          kpiStatus.textContent = 'NORMAL (sınır 4.5 mm/s)';
          kpiStatus.className = 'kpi-pill pill-green';
          kpiDiag.textContent = 'Genel RMS normal bölgede. Zarf spektrumunda ise 138 Hz (BPFO) ve katları belirgin: rulman dış bileziğinde erken çukurcuklanma (spall) başlamış.';
        }
      }

      const theme = VibPlots.theme();
      VibPlots.drawSpectrum(document.getElementById('cv-s3-fft'), spec.freqs, spec.mags, {
        title: 'Standart FFT spektrumu',
        fMax: 1800, xUnit: 'Hz',
        color: mode === 'structural' ? theme.red : theme.cyan,
        fillColor: mode === 'structural' ? 'rgba(179,38,30,0.10)' : theme.cyanFill,
        band: [950, 1850], bandLabel: 'Zarf bandı 950–1850 Hz',
        markers: mode === 'structural'
          ? [{ freq: 100, label: '2X rezonans', color: theme.red }]
          : [{ freq: 100, label: '2X Normal', color: theme.green }, { freq: 1350, label: 'Rulman rezonans bölgesi', color: theme.amber }],
        badge: 'RMS: ' + rmsVal.toFixed(1) + ' mm/s',
        badgeColor: mode === 'structural' ? theme.red : theme.green
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s3-env'), env.freqs, env.mags, {
        title: 'Zarf (envelope) spektrumu',
        fMax: 500, xUnit: 'Hz',
        color: mode === 'hidden_fault' ? theme.amber : theme.green,
        fillColor: mode === 'hidden_fault' ? theme.amberFill : 'rgba(46,125,50,0.10)',
        markers: mode === 'hidden_fault'
          ? [{ freq: 138, label: 'BPFO 138 Hz', color: theme.red }, { freq: 276, label: '2×BPFO', color: theme.amber }, { freq: 414, label: '3×BPFO', color: theme.amber }]
          : [],
        badge: mode === 'hidden_fault' ? 'Rulman arıza imzası var' : 'Arıza imzası yok',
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
      const view = Vib3D.createScene({ camPos: [0, 2.1, 8.4], target: [0, 0.15, 0], fov: 35, gridY: -1.55 });
      const M = Vib3D.mats();

      const mech = Vib3D.mech;
      // LEFT: fighter in a sustained, coordinated 9g level turn.
      // n = 1/cos(φ) → bank φ = acos(1/9) ≈ 83.6°; lift = 9·W points to the turn centre.
      const jetPos = new THREE.Vector3(-1.95, 0.35, 0.1);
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

      // RIGHT: engine block held still; a steel bracket is bolted to its side face.
      // The root is fixed, the free end (carrying an accessory + accelerometer) oscillates,
      // so the bracket bends and the bending stress is largest at the bolted root.
      const engGrp = new THREE.Group();
      engGrp.position.set(0.95, -0.35, 0);
      engGrp.scale.setScalar(0.72);
      view.scene.add(engGrp);
      const ccShape = new THREE.Shape();
      ccShape.moveTo(-0.86, -0.42); ccShape.lineTo(0.86, -0.42); ccShape.lineTo(0.86, 0.02);
      ccShape.quadraticCurveTo(0.86, 0.12, 0.70, 0.12); ccShape.lineTo(-0.70, 0.12);
      ccShape.quadraticCurveTo(-0.86, 0.12, -0.86, 0.02); ccShape.closePath();
      const ccGeo = new THREE.ExtrudeGeometry(ccShape, { depth: 1.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
      ccGeo.translate(0, -0.5, -0.55);
      engGrp.add(new THREE.Mesh(ccGeo, M.castDark));
      const top = mech.waterCooledTop({ xs: [0], R: 0.33, yDeck: -0.38, yTop: 0.42, headH: 0.36, coverH: 0.22, cut: false, xa: -0.62, xb: 0.62, halfDepth: 0.5 });
      engGrp.add(top);
      // hatched ground hint under the block: the block does not move in this picture
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.0), M.darkSteel);
      pad.position.set(0.95, -1.06, 0);
      view.scene.add(pad);

      // bracket: root plate bolted to the crankcase side face
      const rootX = 0.95 + 0.92 * 0.72, rootY = -0.42, bL = 1.45, bT = 0.07, bW = 0.42, NSEG = 60;
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.56), M.steel);
      flange.position.set(rootX + 0.025, rootY, 0);
      view.scene.add(flange);
      for (const by of [-0.13, 0.13]) for (const bz of [-0.18, 0.18]) {
        const bolt = mech.cylX(0.035, 0.05, M.darkSteel, 6);
        bolt.position.set(rootX + 0.07, rootY + by, bz);
        view.scene.add(bolt);
      }
      const bGeo = new THREE.BoxGeometry(bL, bT, bW, NSEG, 1, 1);
      bGeo.translate(bL / 2, 0, 0);
      const bPos = bGeo.attributes.position;
      const bBase = Float32Array.from(bPos.array);
      const bCol = new Float32Array(bPos.count * 3);
      bGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
      const bMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.05, roughness: 0.6 });
      const bracket = new THREE.Mesh(bGeo, bMat);
      bracket.position.set(rootX + 0.05, rootY, 0);
      view.scene.add(bracket);
      // accessory at the free end (e.g. a pump / box) with the accelerometer on it
      const tipGrp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 0.38), M.castAlu);
      box.position.y = 0.175;
      tipGrp.add(box);
      const accel = mech.accelerometer(0.9, M.alertAmber);
      accel.position.y = 0.32;
      tipGrp.add(accel);
      view.scene.add(tipGrp);
      // ghost marks of the extreme tip positions
      const ghostMat = new THREE.MeshBasicMaterial({ color: 0xd9dee5, transparent: true, opacity: 0.55 });
      const gUp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.012), ghostMat);
      const gDn = gUp.clone();
      view.scene.add(gUp, gDn);

      this.view = view;
      this.parts = { f16Wrap, f16, engGrp, bracket, bPos, bBase, bCol, bL, rootX, rootY, tipGrp, gUp, gDn, baseQ, trails, streaks, streakSeeds, C, Rt, back, jetPos, fwd, hor, up };

      const slFreq = document.getElementById('s4p-freq');
      const slAcc = document.getElementById('s4p-acc');
      this.hold = 'acc';
      this.velMms = 15.6; this.dispUm = 0.5;
      // slider meaning depends on which quantity is held constant
      const sliderToVal = v => this.hold === 'acc' ? v : (this.hold === 'vel' ? v * 2 : Math.pow(10, v / 50));
      const valToSlider = val => this.hold === 'acc' ? val : (this.hold === 'vel' ? val / 2 : 50 * Math.log10(val));
      const syncSlider = () => {
        const lab = document.getElementById('s4p-acc-label');
        if (lab) lab.textContent = this.hold === 'acc' ? 'Sabit ivme a' : (this.hold === 'vel' ? 'Sabit hız v' : 'Sabit yer değiştirme x');
        const val = this.hold === 'acc' ? this.accelG : (this.hold === 'vel' ? this.velMms : this.dispUm);
        if (slAcc) slAcc.value = Math.max(1, Math.min(150, valToSlider(val)));
      };
      const updateFromSliders = () => {
        this.freq = Math.pow(10, parseFloat(slFreq.value));
        const v = sliderToVal(parseFloat(slAcc.value));
        if (this.hold === 'acc') this.accelG = v; else if (this.hold === 'vel') this.velMms = v; else this.dispUm = v;
        this.updateReadouts();
      };
      if (slFreq) slFreq.addEventListener('input', updateFromSliders);
      if (slAcc) slAcc.addEventListener('input', updateFromSliders);

      document.querySelectorAll('[data-s4p-hold]').forEach(btn => {
        btn.addEventListener('click', () => {
          // keep the current physical state, change only what stays constant when f moves
          const k = this.kin();
          this.hold = btn.getAttribute('data-s4p-hold');
          this.accelG = k.aG; this.velMms = k.vMms; this.dispUm = k.xUm;
          document.querySelectorAll('[data-s4p-hold]').forEach(b => b.classList.toggle('active', b === btn));
          syncSlider();
          this.updateReadouts();
        });
      });

      document.querySelectorAll('[data-s4p-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('data-s4p-preset').split(',');
          this.hold = 'acc';
          document.querySelectorAll('[data-s4p-hold]').forEach(b => b.classList.toggle('active', b.getAttribute('data-s4p-hold') === 'acc'));
          this.freq = parseFloat(p[0]);
          this.accelG = parseFloat(p[1]);
          if (slFreq) slFreq.value = Math.log10(this.freq).toFixed(3);
          syncSlider();
          document.querySelectorAll('[data-s4p-preset]').forEach(b => b.classList.toggle('active', b === btn));
          this.updateReadouts();
        });
      });
      syncSlider();
      this.updateReadouts();
    },
    /** root bending stress [MPa] of the example bracket for tip deflection xM [m]:
        steel, L = 100 mm, t = 3 mm → σ = 3·E·(t/2)·x / L² = 90 MPa per mm */
    rootStress: function (xM) { return 3 * 200e3 * 1.5 * (xM * 1e3) / (100 * 100); },
    /** current a [g], v [mm/s], x [µm] from the held quantity and f */
    kin: function () {
      const w = 2 * Math.PI * this.freq;
      let aMs2, vMs, xM;
      if (this.hold === 'vel') { vMs = this.velMms / 1000; aMs2 = vMs * w; xM = vMs / w; }
      else if (this.hold === 'disp') { xM = this.dispUm * 1e-6; aMs2 = xM * w * w; vMs = xM * w; }
      else { aMs2 = this.accelG * 9.80665; vMs = aMs2 / w; xM = aMs2 / (w * w); }
      return { aG: aMs2 / 9.80665, vMms: vMs * 1000, xUm: xM * 1e6, xM };
    },
    updateReadouts: function () {
      const f = this.freq, k = this.kin();
      const xMeters = k.xM, vMms = k.vMms, g = k.aG;
      const fStr = f >= 1000 ? (f / 1000).toFixed(2) + ' kHz' : f.toFixed(1) + ' Hz';
      const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      set('s4p-freq-out', fStr);
      const gStr = g >= 100 ? g.toFixed(0) + ' g' : (g >= 1 ? g.toFixed(1) + ' g' : g.toFixed(3) + ' g');
      let dispStr;
      if (xMeters >= 1) dispStr = xMeters.toFixed(2) + ' m';
      else if (xMeters >= 1e-3) dispStr = (xMeters * 1e3).toFixed(2) + ' mm';
      else dispStr = (xMeters * 1e6).toFixed(2) + ' µm';
      const vStr = vMms >= 1000 ? (vMms / 1000).toFixed(2) + ' m/s' : vMms.toFixed(1) + ' mm/s';
      set('s4p-acc-out', this.hold === 'acc' ? gStr : (this.hold === 'vel' ? vStr : dispStr));
      set('s4p-disp-out', dispStr);
      set('s4p-vel-out', vStr);
      set('s4p-acc2-out', gStr);
      const sig = this.rootStress(xMeters);
      const sigStr = sig >= 1000 ? '> 1000 MPa' : (sig >= 1 ? sig.toFixed(0) + ' MPa' : sig.toFixed(3) + ' MPa');
      set('s4p-hud-right', 'Sağ: braket ucu ' + gStr + ' · ' + fStr + ' → ±' + dispStr);
      set('s4p-sig-out', sigStr);

      const notes = {
        acc: '<strong>İvme sabitken</strong> x = a/(2πf)²: frekans 10 kat artarsa yer değiştirme 100 kat azalır. Bu ters orantı yalnızca ivme sabit kaldığında geçerlidir.',
        vel: '<strong>Hız sabitken</strong> x = v/(2πf) ve a = 2πf·v: frekans artınca yer değiştirme 1/f ile azalır, ivme f ile artar. Titreşim hızı titreşim enerjisiyle ilişkilidir (½mv²); bu yüzden ISO genel şiddet sınırları mm/s cinsindendir.',
        disp: '<strong>Yer değiştirme sabitken</strong> a = (2πf)²·x: frekans artınca ivme f² ile büyür. Örneğin eksantriklik gibi geometrik bir zorlama genliği sabit tutar; devir arttıkça ivme hızla yükselir.'
      };
      const hn = document.getElementById('s4p-hold-note');
      if (hn) hn.innerHTML = notes[this.hold] + ' Üç büyüklük arasındaki bağıntı her zaman aynıdır; hangisinin sabit kalacağını titreşimin kaynağı belirler.';

      const elV = document.getElementById('s4p-verdict');
      if (elV) {
        if (f < 5) {
          elV.textContent = 'Bu kadar düşük frekansta aynı ivme metrelerce yer değiştirme demektir; böyle bir salınım braketi kırar. Uçaktaki 9g ise salınım değil, sürekli bir yüktür.';
          elV.className = 'verdict-box verdict-red';
        } else if (sig > 200) {
          elV.textContent = 'Kök gerilmesi ' + sigStr + ': örnek çelik braketin yorulma sınırının (≈200 MPa) üzerinde. Bu genlikte çatlak kökte başlar.';
          elV.className = 'verdict-box verdict-red';
        } else if (sig > 50) {
          elV.textContent = 'Kök gerilmesi ' + sigStr + ': kırmaz ama milyonlarca çevrimde yorulmaya katkı yapar.';
          elV.className = 'verdict-box verdict-amber';
        } else {
          elV.textContent = 'Kök gerilmesi ' + sigStr + ': uç yalnızca ±' + dispStr + ' eğiliyor. İvme yüksek görünse de gerilme yorulma sınırının çok altında.';
          elV.className = 'verdict-box verdict-green';
        }
      }
      this.drawCurve();
    },
    drawCurve: function () {
      const p = VibPlots.prepCanvas(document.getElementById('cv-s4p-curve'));
      if (!p) return;
      const { ctx, w, h, theme } = p;
      const padL = 56, padR = 18, padT = 30, padB = 26, pw = w - padL - padR, ph = h - padT - padB;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      const fx = f => padL + (Math.log10(f) / 4) * pw;          // 1 Hz … 10 kHz
      const yDec = 8;                                            // 8 decades of relative amplitude
      const fy = r => padT + ph * (1 - (Math.log10(r) + yDec / 2) / yDec);
      ctx.strokeStyle = theme.grid; ctx.lineWidth = 1; ctx.beginPath();
      for (let d = 0; d <= 4; d++) { ctx.moveTo(fx(Math.pow(10, d)), padT); ctx.lineTo(fx(Math.pow(10, d)), padT + ph); }
      for (let d = 0; d <= yDec; d += 2) { const y = padT + ph * d / yDec; ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); }
      ctx.stroke();
      ctx.strokeStyle = theme.gridStrong; ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
      // relative amplitude vs f, normalised to 1 at the current frequency
      const f0 = this.freq;
      const ex = { acc: { a: 0, v: -1, x: -2 }, vel: { a: 1, v: 0, x: -1 }, disp: { a: 2, v: 1, x: 0 } }[this.hold];
      const lines = [
        { k: 'x', col: theme.cyan, lab: 'Yer değiştirme x' },
        { k: 'v', col: theme.green, lab: 'Hız v' },
        { k: 'a', col: theme.red, lab: 'İvme a' }
      ];
      ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, pw, ph); ctx.clip();
      lines.forEach(L => {
        ctx.strokeStyle = L.col; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const f = Math.pow(10, (i / 80) * 4);
          const r = Math.pow(f / f0, ex[L.k]);
          const X = fx(f), Y = fy(r);
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.stroke();
      });
      ctx.restore();
      ctx.setLineDash([4, 3]); ctx.strokeStyle = theme.muted; ctx.beginPath(); ctx.moveTo(fx(f0), padT); ctx.lineTo(fx(f0), padT + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = "12.5px 'Segoe UI', Calibri, Arial, sans-serif"; ctx.fillStyle = theme.muted; ctx.textAlign = 'center';
      ['1', '10', '100', '1k', '10k Hz'].forEach((t, d) => ctx.fillText(t, Math.min(fx(Math.pow(10, d)), padL + pw - 20), h - 8));
      ctx.textAlign = 'left'; ctx.fillStyle = theme.text; ctx.font = "600 15px 'Segoe UI', Calibri, Arial, sans-serif";
      ctx.fillText('Seçili frekansa göre bağıl genlik (log–log)', padL, 20);
      ctx.font = "13px 'Segoe UI', Calibri, Arial, sans-serif";
      const slope = e => e === 0 ? 'sabit' : (e > 0 ? '∝ f' + (e === 2 ? '²' : '') : '∝ 1/f' + (e === -2 ? '²' : ''));
      // legend box (bottom-left, where the curves meet the frame least)
      const lx = padL + 10, ly = padT + ph - 76;
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(lx - 4, ly - 4, 232, 70);
      ctx.strokeStyle = theme.grid; ctx.strokeRect(lx - 4, ly - 4, 232, 70);
      lines.forEach((L, i) => {
        const yy = ly + 12 + i * 21;
        ctx.strokeStyle = L.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx + 4, yy - 4); ctx.lineTo(lx + 26, yy - 4); ctx.stroke();
        ctx.fillStyle = theme.text; ctx.fillText(L.lab + ' ' + slope(ex[L.k]), lx + 34, yy);
      });
      ctx.save(); ctx.translate(16, padT + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillStyle = theme.muted;
      ctx.fillText('bağıl genlik (log)', 0, 0); ctx.restore();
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

      // tip deflection (visual, log-compressed) and real root stress
      const k = this.kin(), sigma = this.rootStress(k.xM);
      const visAmp = Math.max(0.006, Math.min(0.42, Math.log10(Math.max(k.xUm, 0.05) + 1) * 0.11));
      const visSpeed = Math.min(48, 3.2 + Math.log10(Math.max(this.freq, 1)) * 11);
      const yTip = Math.sin(t * visSpeed) * visAmp;
      const r = Math.min(1.2, sigma / 200);                      // fraction of the fatigue limit
      const pos = p.bPos, base = p.bBase, col = p.bCol;
      const c0 = [0.06, 0.075, 0.095], c1 = [0.78, 0.30, 0.0], c2 = [0.62, 0.0, 0.0];
      for (let i = 0; i < pos.count; i++) {
        const x0 = base[i * 3], s = x0 / p.bL;
        const y = yTip * (3 * s * s - s * s * s) / 2;           // cantilever deflection shape
        const slope = yTip * (6 * s - 3 * s * s) / (2 * p.bL);
        pos.setXYZ(i, x0 - base[i * 3 + 1] * slope, base[i * 3 + 1] + y, base[i * 3 + 2]);
        const u = Math.min(1, r * (1 - s));                      // bending stress ∝ (1 − s)
        let cc;
        if (u < 0.5) { const q = u / 0.5; cc = [c0[0] + (c1[0] - c0[0]) * q, c0[1] + (c1[1] - c0[1]) * q, c0[2] + (c1[2] - c0[2]) * q]; }
        else { const q = (u - 0.5) / 0.5; cc = [c1[0] + (c2[0] - c1[0]) * q, c1[1] + (c2[1] - c1[1]) * q, c1[2] + (c2[2] - c1[2]) * q]; }
        col[i * 3] = cc[0]; col[i * 3 + 1] = cc[1]; col[i * 3 + 2] = cc[2];
      }
      pos.needsUpdate = true; p.bracket.geometry.attributes.color.needsUpdate = true;
      p.bracket.geometry.computeVertexNormals();
      const tipX = p.rootX + 0.05 + p.bL - 0.15;
      p.tipGrp.position.set(tipX, p.rootY + yTip * (3 * 0.81 - 0.729) / 2 + 0.035, 0);
      p.tipGrp.rotation.z = Math.atan(yTip * 2.97 / (2 * p.bL));
      p.gUp.position.set(tipX + 0.22, p.rootY + visAmp, 0.25);
      p.gDn.position.set(tipX + 0.22, p.rootY - visAmp, 0.25);

      Vib3D.mount('three-s4p', this.view);
      this.drawCurve();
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

      this.on = { 1: true, 2: true, 3: true };
      document.querySelectorAll('[data-s5s-on]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-s5s-on');
          this.on[k] = !this.on[k];
          btn.classList.toggle('active', this.on[k]);
          btn.classList.toggle('off', !this.on[k]);
          btn.textContent = 'f' + '₀₁₂₃'[k] + (this.on[k] ? ' açık' : ' kapalı');
        });
      });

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
      const N = 1024, fs = 2048, TWO = 2 * Math.PI;
      const e1 = this.on[1] ? 1 : 0, e2 = this.on[2] ? 1 : 0, e3 = this.on[3] ? 1 : 0;
      const a1 = this.a1, a2 = this.a2, a3 = this.a3, f1 = this.f1, f2 = this.f2, f3 = this.f3, mode = this.mode, nz = this.noise;
      // deterministic part as a function of continuous time
      const clean = ti => {
        if (mode === 'am') {
          return e1 * a1 * (1 + e2 * a2 * Math.cos(TWO * f2 * ti)) * Math.sin(TWO * f1 * ti) + e3 * a3 * Math.sin(TWO * f3 * ti + 1.3);
        }
        if (mode === 'impulse') {
          const period = 1 / Math.max(10, f1), carrier = Math.max(450, f3);
          const lt = ((ti % period) + period) % period;
          const imp = lt < 0.006 ? e1 * a1 * 1.8 * Math.exp(-lt * 650) * Math.sin(TWO * carrier * lt) : 0;
          return imp + e2 * a2 * Math.sin(TWO * f2 * ti);
        }
        return e1 * a1 * Math.sin(TWO * f1 * ti) + e2 * a2 * Math.sin(TWO * f2 * ti + 0.7) + e3 * a3 * Math.sin(TWO * f3 * ti + 1.3);
      };
      const gen = k => clean(k / fs) + nz * VibDSP.noiseAt(k, 404);
      const L = Math.floor(fs * 0.14), sweepSec = 3.5;
      const sw = VibDSP.sweep(gen, L, t, sweepSec);
      const sig = VibDSP.record(gen, N, sw.k);

      if (this.view && this.parts) {
        // the mass follows the same (slowed-down) signal that is being plotted, vertical axis only
        const tSig = (t * L) / sweepSec / fs;
        const dy = 0.17 * clean(tSig);
        const P = this.parts;
        const y0 = 0.26 + dy;
        P.cubeGrp.position.set(0, y0, 0);
        P.cubeGrp.rotation.set(0, 0, 0);
        P.cubeGrp.updateMatrixWorld(true);
        P.springs.forEach(sp => sp.userData.setLength(Math.max(0.2, (y0 - 0.43 - P.cupH) - (P.yBase + P.cupH))));
        const rodBot = P.yBase + 0.34, rodTop = y0 - 0.43;
        P.dRod.scale.y = Math.max(0.1, (rodTop - rodBot) / 0.5);
        P.dRod.position.set(0, (rodTop + rodBot) / 2, 0);
        Vib3D.mount('three-s5s', this.view);
      }

      const spec = VibDSP.spectrum(sig, fs), theme = VibPlots.theme();
      VibPlots.drawWaveform(document.getElementById('cv-s5s-time'), sw.disp, {
        title: 'Zaman sinyali x(t) — bileşenlerin toplamı',
        xMax: 140, xUnit: 'ms', color: theme.cyan, sweep: sw.sweep, yMax: 3.2,
        badge: 'RMS ' + spec.stats.rms.toFixed(2) + ' · kurtosis ' + spec.stats.kurtosis.toFixed(1)
      });

      if (this.showEnv) {
        const env = VibDSP.envelope(sig, fs, 420, 960);
        VibPlots.drawSpectrum(document.getElementById('cv-s5s-fft'), env.freqs, env.mags, {
          title: 'Zarf spektrumu (420–960 Hz bandından)',
          fMax: 300, xUnit: 'Hz', dB: this.dB, color: theme.amber, fillColor: theme.amberFill,
          markers: [{ freq: this.f1, label: 'darbe tekrarı f₁', color: theme.red }, { freq: this.f1 * 2, label: '2×f1', color: theme.amber }]
        });
      } else {
        const markers = [];
        if (this.mode === 'am') {
          markers.push({ freq: this.f1, label: 'taşıyıcı f₁', color: theme.cyan }, { freq: this.f1 - this.f2, label: 'f₁−f₂', color: theme.amber }, { freq: this.f1 + this.f2, label: 'f₁+f₂', color: theme.amber });
        } else if (this.mode === 'impulse') {
          markers.push({ freq: this.f2, label: 'f₂', color: theme.green }, { freq: Math.max(450, this.f3), label: 'rezonans', color: theme.amber });
        } else {
          if (this.a1 > 0.05 && this.on[1]) markers.push({ freq: this.f1, label: 'f₁ = ' + this.f1 + ' Hz', color: theme.cyan });
          if (this.a2 > 0.05 && this.on[2]) markers.push({ freq: this.f2, label: 'f₂ = ' + this.f2 + ' Hz', color: theme.amber });
          if (this.a3 > 0.05 && this.on[3]) markers.push({ freq: this.f3, label: 'f₃ = ' + this.f3 + ' Hz', color: theme.green });
        }
        VibPlots.drawSpectrum(document.getElementById('cv-s5s-fft'), spec.freqs, spec.mags, {
          title: 'FFT genlik spektrumu',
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
      sensor.position.set(eng.dims.cylXs[2], eng.dims.coverTop, -0.3);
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
        normal:    'Sağlam dört silindirli, dört zamanlı motor: 2X (ateşleme ve ikinci derece atalet kuvveti) ve 4X baskındır; 0.5X yarım order’lar neredeyse sıfırdır.',
        misfire:   '3. silindirde tekleme: çevrim 720° (iki tur) sürdüğü için eksik ateşleme iki turda bir tekrarlanır ve 0.5X, 1.5X, 2.5X yarım order’ları yükselir. En duyarlı doğrulama krank anlık hızıdır (IAS).',
        uneven:    'Silindirler arası basınç farkı (enjektör veya buji): tork farkı 0.5X ve 1X bileşenlerini yükseltir, 2X ateşleme harmoniğinin dengesi bozulur.',
        knock:     'Vuruntu (detonasyon): üst ölü noktadan hemen sonra kendiliğinden tutuşma, yanma odasının akustik rezonansını (6–12 kHz) uyarır. Krank açısı penceresi ve yüksek geçiren filtre/zarf ile yakalanır.',
        unbalance: 'Krank veya piston-biyel kütle dengesizliği: radyal yönde 1X tepe oluşur, genlik devrin karesiyle büyür; 0.5X görülmez.'
      };
      { const el0 = document.getElementById('s6e-note'); if (el0) el0.textContent = infoMap[this.fault]; }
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

      const N = 1024, revs = 8, fs = N / (revs / f1);
      const fireAngles = [0, Math.PI, 2 * Math.PI, 3 * Math.PI];

      const gen = k => {
        const ti = k / fs, theta = 2 * Math.PI * f1 * ti, cyc = theta % (4 * Math.PI);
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
        return val + 0.08 * VibDSP.noiseAt(k, 505);
      };
      // 256 samples = 720° crank angle; the window always starts at cylinder-1 TDC
      const sw = VibDSP.sweep(gen, N / 4, t, 3.0);
      const sig = VibDSP.record(gen, N, sw.k);

      const spec = VibDSP.spectrum(sig, fs);
      VibPlots.drawWaveform(document.getElementById('cv-s6e-time'), sw.disp, {
        title: 'Krank açısına senkron sinyal (0°–720°)',
        sweep: sw.sweep,
        xMax: 720, xDivs: 4, xUnit: '°KA',
        color: fault === 'knock' ? theme.red : theme.cyan,
        vMarkers: [
          { x: 0, label: 'Sil 1 TDC', color: theme.cyan },
          { x: 180, label: fault === 'misfire' ? 'Sil 3 tekleme' : (fault === 'knock' ? 'Sil 3 vuruntu' : 'Sil 3 TDC'), color: (fault === 'misfire' || fault === 'knock') ? theme.red : theme.muted },
          { x: 360, label: 'Sil 4 TDC', color: theme.cyan },
          { x: 540, label: 'Sil 2 TDC', color: theme.cyan }
        ],
        badge: 'f₁ = ' + f1.toFixed(1) + ' Hz · ateşleme = ' + (2 * f1).toFixed(1) + ' Hz'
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
