/* ==========================================================================
   js/slides-part2.js — Slides 5 to 8 (3D WebGL PBR Edition)
   5. 3D 4-Cylinder Piston Engine (Combustion, Misfire 0.5X, Knock, Unbalance)
   6. 3D Single-Cylinder + Overhead Cam/Valves + Journal Bearing + Mounts
   7. 3D Extruded Involute Reduction Gearbox (Dynamic Z1/Z2, Broken Tooth, Hammer)
   8. 3D Rolling-Element Ball Bearing Cutaway (BPFO, BPFI ±1X, BSF, FTF)
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 5: 3D 4-CYLINDER PISTON ENGINE — COMBUSTION, MISFIRE, KNOCK, 1X
     ======================================================================== */
  Slides.slide5 = {
    rpm: 3000,
    fault: 'misfire',
    severity: 0.8,
    orderAxis: true,
    view: null,
    parts: null,
    init: function () {
      // ---- 3D ENGINE SCENE ----
      const view = Vib3D.createScene({ camPos: [3.2, 2.3, 6.2], target: [0, 0.35, 0], fov: 36, gridY: -1.65 });
      const M = Vib3D.mats();
      const engRoot = new THREE.Group();
      view.scene.add(engRoot);

      const crankY = -0.55;
      const rCrank = 0.45;
      const lRod = 1.38;
      const cylXs = [-1.8, -0.6, 0.6, 1.8];
      const cylPhases = [0, Math.PI, Math.PI, 0];
      const fireOrder = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];

      // Crankcase lower sump
      const sump = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 1.55), M.castIron);
      sump.position.set(0, crankY - 0.65, 0);
      engRoot.add(sump);

      const crankGrp = new THREE.Group();
      crankGrp.position.y = crankY;
      engRoot.add(crankGrp);

      const mainJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5.2, 24), M.chrome);
      mainJournal.rotation.z = Math.PI / 2;
      crankGrp.add(mainJournal);

      // Flywheel at rear
      const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.2, 32), M.darkSteel);
      fly.rotation.z = Math.PI / 2;
      fly.position.x = -2.55;
      crankGrp.add(fly);

      // Unbalance heavy red mass on Cyl #1 crank throw (visible only in 'unbalance' mode)
      const unbalMass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 20), M.faultRed);
      unbalMass.rotation.z = Math.PI / 2;
      unbalMass.position.set(cylXs[0], rCrank + 0.16, 0);
      unbalMass.visible = false;
      crankGrp.add(unbalMass);

      const pistons = [], rods = [], flames = [], knockRings = [], liners = [];

      for (let i = 0; i < 4; i++) {
        const cx = cylXs[i];
        const ph = cylPhases[i];

        const throwG = new THREE.Group();
        throwG.position.x = cx;
        throwG.rotation.x = ph;
        const w1 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w1.rotation.y = Math.PI / 2; w1.position.x = -0.24;
        const w2 = Vib3D.geo.createCrankWeb(rCrank, 0.11);
        w2.rotation.y = Math.PI / 2; w2.position.x = 0.24;
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.46, 18), M.chrome);
        pin.rotation.z = Math.PI / 2; pin.position.y = rCrank;
        throwG.add(w1, w2, pin);
        crankGrp.add(throwG);

        // Glass cutaway cylinder sleeve
        const linerMat = M.glassCutaway.clone();
        const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.65, 28, 1, true), linerMat);
        liner.position.set(cx, crankY + lRod + 0.18, 0);
        engRoot.add(liner);
        liners.push(liner);

        // Cooling fins
        for (let f = 0; f < 4; f++) {
          const fin = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.028, 8, 28), M.aluminum);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(cx, crankY + lRod + 0.38 + f * 0.17, 0);
          engRoot.add(fin);
        }

        // Cylinder head + spark plug
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.22, 24), M.aluminum);
        head.position.set(cx, crankY + lRod + 1.04, 0);
        engRoot.add(head);

        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), M.chrome);
        plug.position.set(cx, crankY + lRod + 1.25, 0);
        engRoot.add(plug);

        // Piston & Connecting Rod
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

        // Volumetric combustion flame glow
        const fl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.46, 20),
          new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0 })
        );
        fl.position.set(cx, crankY + lRod + 0.68, 0);
        engRoot.add(fl);
        flames.push(fl);

        // Knock shockwave ring on Cyl #3
        const kr = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.045, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
        );
        kr.rotation.x = Math.PI / 2;
        kr.position.set(cx, crankY + lRod + 0.72, 0);
        engRoot.add(kr);
        knockRings.push(kr);
      }

      // Stud-mounted knock accelerometer on Cyl #3 head
      const sensor = Vib3D.geo.createAccelerometer(0.95, M.alertAmber);
      sensor.position.set(cylXs[2], crankY + lRod + 1.15, 0.25);
      engRoot.add(sensor);

      this.view = view;
      this.parts = { engRoot, crankGrp, unbalMass, pistons, rods, flames, knockRings, liners, cylXs, cylPhases, fireOrder, crankY, rCrank, lRod };

      // ---- CONTROLS ----
      const slRpm = document.getElementById('s5-rpm');
      const slSev = document.getElementById('s5-sev');
      const chkOrd = document.getElementById('s5-order');
      const outRpm = document.getElementById('s5-rpm-out');
      const outSev = document.getElementById('s5-sev-out');

      const upd = () => {
        if (slRpm) { this.rpm = parseFloat(slRpm.value); if (outRpm) outRpm.textContent = this.rpm + ' RPM (' + (this.rpm / 60).toFixed(1) + ' Hz)'; }
        if (slSev) { this.severity = parseFloat(slSev.value); if (outSev) outSev.textContent = Math.round(this.severity * 100) + '%'; }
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

      document.querySelectorAll('[data-s5-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s5-fault');
          document.querySelectorAll('[data-s5-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s5-note');
          if (el) el.textContent = infoMap[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const f1 = this.rpm / 60;
      const sev = this.severity;
      const fault = this.fault;
      const theme = VibPlots.theme();

      // ---- 1. ANIMATE 3D ENGINE ----
      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * (2.6 + (this.rpm / 6000) * 3.8);
        p.crankGrp.rotation.x = ang;
        p.unbalMass.visible = (fault === 'unbalance');

        // Physical engine shake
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
          const pinY = p.rCrank * Math.cos(th);
          const pinZ = p.rCrank * Math.sin(th);
          const dy = Math.sqrt(Math.max(0.01, p.lRod * p.lRod - pinZ * pinZ));
          p.pistons[i].position.y = p.crankY + pinY + dy;
          p.rods[i].position.set(p.cylXs[i], p.crankY + pinY, pinZ);
          p.rods[i].rotation.x = Math.atan2(-pinZ, dy);

          // Highlight Cyl #3 liner tint if misfire/knock
          p.liners[i].material.color.setHex((i === 2 && (fault === 'misfire' || fault === 'knock')) ? 0xf87171 : 0x7dd3fc);
          p.liners[i].material.opacity = (i === 2 && (fault === 'misfire' || fault === 'knock')) ? 0.34 : 0.18;

          const cyc = ((ang - p.fireOrder[i]) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);
          if (cyc < 0.85) {
            const alpha = 1 - cyc / 0.85;
            if (fault === 'misfire' && i === 2 && sev > 0.3) {
              p.flames[i].material.opacity = 0.0;
            } else {
              p.flames[i].material.color.setHex(fault === 'knock' && i === 2 ? 0xff2222 : 0xfb923c);
              p.flames[i].material.opacity = alpha * 0.88;
            }
            if (fault === 'knock' && i === 2 && cyc < 0.65) {
              const s = 1 + (cyc / 0.65) * 1.4;
              p.knockRings[i].scale.set(s, s, 1);
              p.knockRings[i].material.opacity = (1 - cyc / 0.65) * 0.95;
            } else {
              p.knockRings[i].material.opacity = 0;
            }
          } else {
            p.flames[i].material.opacity = 0;
            p.knockRings[i].material.opacity = 0;
          }
        }

        const hud = document.getElementById('s5-hud');
        if (hud) {
          const deg = ((ang * 180) / Math.PI) % 720;
          hud.textContent = '4 Silindir · Sıra: 1-3-4-2 · KA: ' + deg.toFixed(0) + '° / 720°';
        }
        Vib3D.mount('three-s5', this.view);
      }

      // ---- 2. SYNTHESIZE SIGNAL & PLOTS ----
      const N = 1024;
      const revs = 8;
      const dur = revs / f1;
      const fs = N / dur;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(505);
      const fireAngles = [0, Math.PI, 2 * Math.PI, 3 * Math.PI];

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        const theta = 2 * Math.PI * f1 * ti;
        const cyc = theta % (4 * Math.PI);

        let val = 0.16 * Math.sin(theta) + 0.85 * Math.sin(2 * theta - 0.3) + 0.24 * Math.sin(4 * theta);
        for (let c = 0; c < 4; c++) {
          let strength = 1.0;
          if (fault === 'misfire' && c === 1) strength = Math.max(0, 1 - sev);
          if (fault === 'uneven') strength = c === 1 ? 1 - 0.55 * sev : (c === 2 ? 1 + 0.35 * sev : 1.0);
          const dAng = ((cyc - fireAngles[c]) + 4 * Math.PI) % (4 * Math.PI);
          if (dAng < 1.1) {
            val += strength * Math.pow(dAng / 0.28, 1.4) * Math.exp(-(dAng - 0.28) / 0.26) * 0.65;
          }
          if (fault === 'knock' && c === 1 && dAng > 0.14 && dAng < 0.72) {
            const kt = dAng - 0.14;
            val += sev * 2.1 * Math.exp(-kt * 6.5) * Math.sin(24 * kt);
          }
        }
        if (fault === 'unbalance') {
          val += sev * 1.9 * Math.pow(this.rpm / 3000, 2) * Math.sin(theta + 0.5);
        }
        sig[i] = val + 0.08 * VibDSP.gauss(rand);
      }

      const spec = VibDSP.spectrum(sig, fs);
      const cycleSig = sig.subarray(0, N / 4);

      VibPlots.drawWaveform(document.getElementById('cv-s5-time'), cycleSig, {
        title: 'Krank Açısına Senkron Sinyal (0° – 720° = 2 Krank Turu)',
        xMax: 720,
        xDivs: 4,
        xUnit: '°KA',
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
      VibPlots.drawSpectrum(document.getElementById('cv-s5-fft'), spec.freqs, spec.mags, {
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

  /* ========================================================================
     SLIDE 6: 3D SINGLE-CYLINDER MECHANICAL FAULTS (SLAP, BEARING, VALVES, TVD, MOUNTS)
     ======================================================================== */
  Slides.slide6 = {
    fault: 'slap',
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.8, 1.4, 5.2], target: [0, 0.35, 0], fov: 36, gridY: -2.05 });
      const M = Vib3D.mats();
      const root = new THREE.Group();
      view.scene.add(root);

      const crankY = -0.85;
      const rCrank = 0.48;
      const lRod = 1.45;

      // Elastomer engine mounts at bottom!
      const mounts = [];
      for (const sx of [-0.95, 0.95]) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 20), M.rubber.clone());
        mt.position.set(sx, -1.85, 0);
        view.scene.add(mt);
        mounts.push(mt);
      }

      // Main bronze journal bearing shell
      const brgShell = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 14, 32), M.brass);
      brgShell.position.set(0, crankY, -0.58);
      root.add(brgShell);

      // Crankshaft + TVD torsional flywheel
      const crankGrp = new THREE.Group();
      crankGrp.position.y = crankY;
      root.add(crankGrp);

      const web1 = Vib3D.geo.createCrankWeb(rCrank, 0.14);
      web1.position.z = -0.26;
      const web2 = Vib3D.geo.createCrankWeb(rCrank, 0.14);
      web2.position.z = 0.26;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 20), M.chrome);
      pin.rotation.x = Math.PI / 2;
      pin.position.y = rCrank;
      const mainAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 1.8, 24), M.chrome);
      mainAxle.rotation.x = Math.PI / 2;
      crankGrp.add(web1, web2, pin, mainAxle);

      // TVD torsional damper wheel on front of crank
      const tvdWheel = new THREE.Group();
      tvdWheel.position.set(0, crankY, 0.85);
      const tvdDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 28), M.darkSteel);
      tvdDisk.rotation.x = Math.PI / 2;
      const tvdMarker = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.20), M.alertAmber);
      tvdMarker.position.y = 0.26;
      tvdWheel.add(tvdDisk, tvdMarker);
      root.add(tvdWheel);

      // Cutaway cylinder sleeve
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.75, 32, 1, true), M.glassCutaway);
      liner.position.y = crankY + lRod + 0.18;
      root.add(liner);

      // Machined piston & I-beam con-rod
      const piston = Vib3D.geo.createPiston(0.54, 0.56);
      piston.position.y = crankY + lRod;
      root.add(piston);

      const rod = Vib3D.geo.createConRod(lRod, 0.24);
      rod.position.y = crankY;
      root.add(rod);

      // Slap impact ring on cylinder wall
      const slapRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      slapRing.rotation.y = Math.PI / 2;
      slapRing.position.set(0.62, crankY + lRod + 0.4, 0);
      root.add(slapRing);

      // ---- OVERHEAD CAMSHAFT & POPPET VALVES (0.5X SPEED) ----
      const camY = crankY + lRod + 1.65;
      const camGrp = new THREE.Group();
      camGrp.position.set(0, camY, 0);
      const camShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 20), M.steel);
      camShaft.rotation.z = Math.PI / 2;
      camGrp.add(camShaft);

      // Two eccentric cam lobes (intake & exhaust)
      for (const [lx, rot] of [[-0.32, 0], [0.32, Math.PI * 0.65]]) {
        const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.14, 20), M.brass);
        lobe.rotation.z = Math.PI / 2;
        lobe.scale.set(1, 1, 1.45);
        lobe.position.set(lx, 0, 0.08);
        const lp = new THREE.Group();
        lp.rotation.x = rot;
        lp.add(lobe);
        camGrp.add(lp);
      }
      root.add(camGrp);

      // Intake & Exhaust valves
      function makeValve(vx, mat) {
        const vg = new THREE.Group();
        vg.position.set(vx, camY - 0.42, 0);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.58, 12), mat);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.08, 20), mat);
        head.position.y = -0.30;
        const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 14, 1, true), M.steel);
        spring.position.y = 0.05;
        vg.add(stem, head, spring);
        root.add(vg);
        return vg;
      }
      const vIn = makeValve(-0.32, M.anodizedCyan);
      const vEx = makeValve(0.32, M.alertAmber);

      this.view = view;
      this.parts = { root, crankGrp, tvdWheel, piston, rod, slapRing, camGrp, vIn, vEx, mounts, crankY, rCrank, lRod, camY };

      const notes = {
        slap:      'Piston Etek Çarpması (Piston Slap): Piston TDC ve BDC geçişlerinde yan kuvvet (side thrust) yön değiştirir; aşırı silindir-piston boşluğunda gömleğe çarpar. Ateşleme TDC\'sinde en güçlü olan yüksek frekanslı darbe paketleri (1–8 kHz) ve krank açısı senkron zarf ile tespit edilir.',
        bearing:   'Ana / Biyel Kaymalı Yatak Boşluğu (Bearing Knock): Yatak boşluğu arttığında gaz ve atalet kuvveti terslenirken şaft yatak yüzeyine vurur. Spektrumda 0.5X tabanlı geniş harmonik tarağı (comb spectrum) ve yüksek darbe Kurtosis\'i oluşur.',
        whirl:     'Yağ Filmi Girdabı (Oil Whirl / Whip): Yüksek devirli kaymalı yataklarda (ana yatak, turboşarj) yağ kaması mili ortalama yağ hızında (~0.42X–0.48X) dairesel yörüngeye iter. Alt-senkron 0.43X tepe noktası ve çift döngülü mil yörüngesi (orbit) ile kesin tanı konur.',
        valve:     'Supap Mekanizması (Aşırı Boşluk / Kırık Yay / Kam Aşınması): Eksantrik mili krankın YARI hızında (0.5X) döner! Supap açılma/kapanma darbeleri krank açısı ekseninde ilgili silindirin emme/egzoz açılarında keskin yüksek frekanslı darbe olarak yakalanır.',
        torsional: 'Burulma Titreşimi & Damper (TVD) Arızası: Ateşleme tork nabzı (2X, 1.5X, 3X) krank-pervane burulma doğal frekansıyla çakışırsa krank burulma rezonansına girer. Geleneksel gövde ivmeölçerinde zor görünür; dişli/encoder üzerinden Anlık Açısal Hız (IAS) ve dişli kutusunda şiddetli yan bantlarla tespit edilir.',
        mount:     'Motor Takozu (Mount) Yırtılması & Yapısal Gevşeklik: Sertleşen veya kopan elastomer takozlarda hareket tek yönde sınırlanır (kesilmiş sinüs / truncated waveform). Çok sayıda tam ve yarım harmonik (0.5X, 1X, 1.5X, 2X, 3X...) fırlar; gövdeye geçen düşük frekanslı titreşim artar.'
      };
      document.querySelectorAll('[data-s6-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s6-fault');
          document.querySelectorAll('[data-s6-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s6-note');
          if (el) el.textContent = notes[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const fault = this.fault;
      const theme = VibPlots.theme();
      const f1 = 50;

      // ---- 1. ANIMATE 3D MECHANISM ----
      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * 3.4;
        const cyc = ((ang) % (4 * Math.PI) + 4 * Math.PI) % (4 * Math.PI);

        // Journal bearing whirl or clearance offset
        let jx = 0, jy = p.crankY;
        if (fault === 'whirl') {
          jx = Math.cos(ang * 0.44) * 0.14;
          jy += Math.sin(ang * 0.44) * 0.14;
        } else if (fault === 'bearing') {
          jy += Math.sin(ang) * 0.12;
        }
        p.crankGrp.position.set(jx, jy, 0);
        p.crankGrp.rotation.z = -ang;

        // Torsional damper twist oscillation!
        const twist = fault === 'torsional' ? Math.sin(ang * 3) * 0.42 : 0;
        p.tvdWheel.rotation.z = -ang + twist;

        // Crank-slider kinematics in XY plane
        const pinX = p.rCrank * Math.sin(ang);
        const pinY = p.rCrank * Math.cos(ang);
        const dy = Math.sqrt(Math.max(0.01, p.lRod * p.lRod - pinX * pinX));
        const pisY = jy + pinY + dy;

        const slapTilt = fault === 'slap' ? -Math.sign(Math.sin(ang)) * 0.16 : 0;
        const slapShift = fault === 'slap' ? Math.sign(Math.sin(ang)) * 0.08 : 0;
        p.piston.position.set(slapShift, pisY, 0);
        p.piston.rotation.z = slapTilt;

        p.rod.position.set(jx + pinX, jy + pinY, 0);
        p.rod.rotation.z = Math.atan2(pinX - slapShift, dy);

        // Piston slap shockwave ring right after TDC
        if (fault === 'slap' && cyc < 0.65) {
          const s = 0.6 + (cyc / 0.65) * 1.4;
          p.slapRing.position.y = pisY;
          p.slapRing.scale.set(s, s, 1);
          p.slapRing.material.opacity = (1 - cyc / 0.65) * 0.95;
        } else {
          p.slapRing.material.opacity = 0;
        }

        // Overhead camshaft (0.5X) & Valves
        p.camGrp.rotation.x = ang * 0.5;
        const inLift = (cyc > Math.PI * 2 && cyc < Math.PI * 3) ? Math.sin(cyc - Math.PI * 2) * 0.24 : 0;
        const exLift = (cyc > Math.PI && cyc < Math.PI * 2) ? Math.sin(cyc - Math.PI) * 0.24 : 0;
        const vBounce = (fault === 'valve' && Math.abs(cyc - 3 * Math.PI) < 0.35) ? Math.sin(t * 60) * 0.07 : 0;
        p.vIn.position.y = p.camY - 0.42 - inLift - vBounce;
        p.vEx.position.y = p.camY - 0.42 - exLift;

        // Torn mount bounce + red highlight
        p.root.position.y = fault === 'mount' ? Math.max(-0.04, Math.sin(ang) * 0.22) : 0;
        p.mounts.forEach(m => {
          m.material.color.setHex(fault === 'mount' ? 0xef4444 : 0x181f2c);
          m.material.emissive.setHex(fault === 'mount' ? 0x7f1d1d : 0x000000);
        });

        Vib3D.mount('three-s6', this.view);
      }

      // ---- 2. SIGNALS & PLOTS ----
      const N = 1024;
      const revs = 8;
      const dur = revs / f1;
      const fs = N / dur;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(606);
      const orbX = [], orbY = [];

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        const th = 2 * Math.PI * f1 * ti;
        const cyc = th % (4 * Math.PI);
        let val = 0.25 * Math.sin(th) + 0.45 * Math.sin(2 * th);

        if (fault === 'slap') {
          if (cyc < 0.55) val += 2.3 * Math.exp(-cyc * 10) * Math.sin(28 * cyc);
          const dBdc = ((cyc - Math.PI) + 4 * Math.PI) % (4 * Math.PI);
          if (dBdc < 0.4) val += 1.0 * Math.exp(-dBdc * 12) * Math.sin(28 * dBdc);
        } else if (fault === 'bearing') {
          for (let h = 1; h <= 10; h++) val += (0.85 / Math.sqrt(h)) * Math.sin(0.5 * h * th + h * 0.3);
          const d0 = th % Math.PI;
          if (d0 < 0.25) val += 1.8 * Math.exp(-d0 * 14) * Math.sin(24 * d0);
        } else if (fault === 'whirl') {
          val += 1.85 * Math.sin(0.44 * th) + 0.55 * Math.sin(th) + 0.28 * Math.sin(0.88 * th);
        } else if (fault === 'valve') {
          val += 0.65 * Math.sin(0.5 * th);
          const dIn = ((cyc - 3.6) + 4 * Math.PI) % (4 * Math.PI);
          const dEx = ((cyc - 9.2) + 4 * Math.PI) % (4 * Math.PI);
          if (dIn < 0.45) val += 2.1 * Math.exp(-dIn * 11) * Math.sin(30 * dIn);
          if (dEx < 0.45) val += 1.9 * Math.exp(-dEx * 11) * Math.sin(30 * dEx);
        } else if (fault === 'torsional') {
          val = 1.65 * Math.sin(2 * th) + 1.4 * Math.sin(3 * th + 0.4) + 0.7 * Math.sin(1.5 * th) + 0.45 * Math.sin(6 * th);
        } else if (fault === 'mount') {
          let raw = 1.7 * Math.sin(th) + 0.8 * Math.sin(0.5 * th) + 0.6 * Math.sin(2 * th);
          if (raw > 1.05) raw = 1.05 + (raw - 1.05) * 0.12;
          val = raw;
        }
        sig[i] = val + 0.08 * VibDSP.gauss(rand);
      }

      for (let i = 0; i < 200; i++) {
        const a = (i / 200) * Math.PI * 8;
        if (fault === 'whirl') {
          orbX.push(0.55 * Math.cos(a) + 0.85 * Math.cos(0.44 * a));
          orbY.push(0.55 * Math.sin(a) + 0.85 * Math.sin(0.44 * a));
        } else if (fault === 'bearing') {
          orbX.push(0.9 * Math.cos(a) + 0.35 * Math.cos(2 * a));
          orbY.push(0.45 * Math.sin(a) - 0.3 * Math.abs(Math.sin(a)));
        } else if (fault === 'mount') {
          let yy = 1.05 * Math.sin(a) + 0.35 * Math.sin(2 * a);
          if (yy < -0.55) yy = -0.55;
          orbX.push(0.95 * Math.cos(a));
          orbY.push(yy);
        } else {
          orbX.push(0.65 * Math.cos(a) + 0.15 * Math.cos(2 * a));
          orbY.push(0.65 * Math.sin(a) + 0.15 * Math.sin(2 * a));
        }
      }

      const spec = VibDSP.spectrum(sig, fs);
      VibPlots.drawWaveform(document.getElementById('cv-s6-time'), sig.subarray(0, N / 4), {
        title: fault === 'torsional' ? 'Anlık Açısal Hız (IAS) / Burulma Dalgası (0°–720°)' : 'Zaman / Krank Açısı Dalgası (0°–720°)',
        xMax: 720, xDivs: 4, xUnit: '°KA',
        color: fault === 'mount' ? theme.amber : theme.cyan,
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      const markerMap = {
        slap:      [{ freq: 2 * f1, label: '2X', color: theme.green }, { freq: 9 * f1, label: 'Slap Rezonans (1–8 kHz)', color: theme.red }],
        bearing:   [{ freq: 0.5 * f1, label: '0.5X', color: theme.amber }, { freq: 1 * f1, label: '1X', color: theme.cyan }, { freq: 2 * f1, label: '2X', color: theme.cyan }, { freq: 3 * f1, label: '3X', color: theme.red }, { freq: 4 * f1, label: '4X+', color: theme.red }],
        whirl:     [{ freq: 0.44 * f1, label: '0.44X OIL WHIRL!', color: theme.red }, { freq: 1 * f1, label: '1X', color: theme.cyan }],
        valve:     [{ freq: 0.5 * f1, label: '0.5X Kam Mili', color: theme.amber }, { freq: 9.5 * f1, label: 'Supap Darbe Bandı', color: theme.red }],
        torsional: [{ freq: 1.5 * f1, label: '1.5X', color: theme.amber }, { freq: 2 * f1, label: '2X Ateşleme', color: theme.cyan }, { freq: 3 * f1, label: '3X Burulma Rezonansı!', color: theme.red }],
        mount:     [{ freq: 0.5 * f1, label: '0.5X', color: theme.amber }, { freq: 1 * f1, label: '1X', color: theme.cyan }, { freq: 2 * f1, label: '2X', color: theme.red }, { freq: 3 * f1, label: '3X', color: theme.red }, { freq: 4 * f1, label: '4X', color: theme.red }]
      };

      VibPlots.drawSpectrum(document.getElementById('cv-s6-fft'), spec.freqs, spec.mags, {
        title: 'Order Spektrumu — Arıza İmzası',
        orderDivisor: f1,
        fMax: (fault === 'slap' || fault === 'valve') ? 14 : 6.5,
        xUnit: 'X',
        color: theme.cyan,
        markers: markerMap[fault] || []
      });

      VibPlots.drawOrbit(document.getElementById('cv-s6-orbit'), orbX, orbY, {
        title: fault === 'whirl' ? 'Yörünge: 0.44X İç Döngü!' : (fault === 'mount' ? 'Yörünge: Takoz Kesilmesi' : 'Mil / Yatak Yörüngesi'),
        color: (fault === 'whirl' || fault === 'bearing' || fault === 'mount') ? theme.red : theme.green,
        phaseIdx: Math.floor(t * 70)
      });
    }
  };

  /* ========================================================================
     SLIDE 7: 3D EXTRUDED INVOLUTE REDUCTION GEARBOX (PSRU)
     ======================================================================== */
  Slides.slide7 = {
    rpm: 3000,
    z1: 18,
    z2: 39,
    fault: 'broken',
    view: null,
    gearRoot: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [0.4, 2.2, 6.2], target: [0.2, 0, 0], fov: 36, gridY: -2.1 });
      const gearRoot = new THREE.Group();
      view.scene.add(gearRoot);
      this.view = view;
      this.gearRoot = gearRoot;

      const bind = (id, key, outId, suf) => {
        const el = document.getElementById(id);
        const out = document.getElementById(outId);
        if (!el) return;
        const fn = () => {
          this[key] = parseInt(el.value, 10);
          if (out) out.textContent = this[key] + (suf || '');
          this.updateMeta();
          if (key === 'z1' || key === 'z2') this.rebuildGears();
        };
        el.addEventListener('input', fn);
        fn();
      };
      bind('s7-rpm', 'rpm', 's7-rpm-out', ' RPM');
      bind('s7-z1', 'z1', 's7-z1-out', ' diş');
      bind('s7-z2', 'z2', 's7-z2-out', ' diş');

      const notes = {
        normal:    'Sağlıklı Redüksiyon Dişli Kutusu (PSRU): GMF = Z₁·f₁ = Z₂·f₂ baskındır. Çok zayıf 2×GMF ve ihmal edilebilir yan bantlar görülür.',
        broken:    'Çatlak / Kırık Pinyon Dişi: Hasarlı diş her devirde kavramaya girdiğinde keskin darbe üretir! Zaman dalgasında periyodik impulse (yüksek Kurtosis), FFT\'de GMF etrafında geniş ve düz yan bant ailesi (GMF ± k·f₁) oluşur. En kesin tespit: TSA + Rezidüel Sinyal.',
        eccentric: 'Çark Eksantrikliği / Salgı: Çark merkezi kaçık olduğunda diş kavrama derinliği her çark turunda (f₂) sinüzoidal değişir → GMF ± 1·f₂ güçlü yan bantları ve f₂ yükselmesi.',
        wear:      'Üniform Diş Aşınması / Pitting: Diş profili (involüt eğrisi) bozuldukça 2×GMF ve 3×GMF harmonikleri belirgin biçimde 1×GMF\'ye yaklaşır veya onu geçer; dişli doğal frekansı uyarılır.',
        misalign:  'Dişli Eksen Kaçıklığı: Yük diş genişliğine eşit dağılmaz → 2×GMF (ve 3×GMF) yükselir, aynı zamanda eksenel (axial) yönde 1X ve 2X artar.',
        hammer:    'Gear Hammer / Dişli Takırdaması (Tork Terslenmesi): Pistonlu motorun rölanti/düşük yükteki ateşleme tork dalgalanması (2X) dişleri boşluk (backlash) içinde ileri-geri çarptırır → Ateşleme frekansında tekrarlayan geniş bantlı darbe trenleri!'
      };
      document.querySelectorAll('[data-s7-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s7-fault');
          document.querySelectorAll('[data-s7-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s7-note');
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
      const mod = Math.min(0.11, 4.3 / (this.z1 + this.z2));
      const r1 = (this.z1 * mod) / 2;
      const r2 = (this.z2 * mod) / 2;
      const dist = r1 + r2 + mod * 0.14;
      const x1 = -dist * 0.56;
      const x2 = x1 + dist;

      const pinion = Vib3D.geo.createGear(this.z1, mod, 0.56, {
        material: M.gearPinion,
        brokenIndex: this.fault === 'broken' ? 0 : -1
      });
      pinion.position.set(x1, 0, 0);
      this.gearRoot.add(pinion);

      const bull = Vib3D.geo.createGear(this.z2, mod, 0.56, {
        material: M.gearBull,
        brokenIndex: -1
      });
      bull.position.set(x2, 0, 0);
      this.gearRoot.add(bull);

      // Machined input & output steel shafts
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.12, r1 * 0.24), Math.max(0.12, r1 * 0.24), 2.2, 24), M.chrome);
      s1.rotation.x = Math.PI / 2;
      s1.position.set(x1, 0, 0);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.16, r2 * 0.22), Math.max(0.16, r2 * 0.22), 2.2, 24), M.steel);
      s2.rotation.x = Math.PI / 2;
      s2.position.set(x2, 0, 0);
      this.gearRoot.add(s1, s2);

      // Glowing 3D impact burst sphere at mesh point
      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      flash.position.set(x1 + r1, 0, 0.22);
      this.gearRoot.add(flash);

      this.parts = { pinion, bull, flash, x1, x2, r1 };
    },
    updateMeta: function () {
      const f1 = this.rpm / 60;
      const ratio = this.z2 / this.z1;
      const f2 = f1 / ratio;
      const gmf = this.z1 * f1;
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const fht = (gmf * gcd(this.z1, this.z2)) / (this.z1 * this.z2);

      const el = document.getElementById('s7-meta');
      if (el) {
        el.innerHTML =
          '<span>f₁=' + f1.toFixed(1) + ' Hz</span>' +
          '<span>f₂=' + f2.toFixed(1) + ' Hz (i=' + ratio.toFixed(2) + ')</span>' +
          '<span class="text-amber">GMF=' + gmf.toFixed(0) + ' Hz</span>' +
          '<span>f<sub>HT</sub>=' + fht.toFixed(2) + ' Hz</span>';
      }
    },
    render: function (t) {
      const f1 = this.rpm / 60;
      const f2 = (f1 * this.z1) / this.z2;
      const gmf = this.z1 * f1;
      const fault = this.fault;
      const theme = VibPlots.theme();

      // ---- 1. ANIMATE 3D GEARS ----
      if (this.view && this.parts) {
        const p = this.parts;
        const ang1 = t * (1.4 + (this.rpm / 6000) * 1.8);
        const ang2 = -(ang1 * this.z1) / this.z2 + Math.PI / this.z2;
        const jitter = fault === 'hammer' ? Math.sin(t * 38) * 0.055 : 0;

        p.pinion.rotation.z = ang1 + jitter;
        p.bull.rotation.z = ang2;

        // Misalignment tilt or Eccentric wobble
        p.bull.rotation.y = fault === 'misalign' ? 0.12 : 0;
        if (fault === 'eccentric') {
          p.bull.position.set(p.x2 + Math.cos(ang2) * 0.14, Math.sin(ang2) * 0.14, 0);
        } else {
          p.bull.position.set(p.x2, 0, 0);
        }

        const normA1 = ((ang1 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const isHit = fault === 'broken' && (normA1 < 0.28 || normA1 > Math.PI * 2 - 0.28);
        if (isHit) {
          p.flash.material.opacity = 0.92;
          p.flash.scale.setScalar(1.3);
        } else if (fault === 'hammer') {
          p.flash.material.opacity = 0.35 + 0.45 * Math.max(0, Math.sin(t * 22));
          p.flash.scale.setScalar(1.0);
        } else {
          p.flash.material.opacity = 0;
        }

        Vib3D.mount('three-s7', this.view);
      }

      // ---- 2. SIGNALS & PLOTS ----
      const N = 2048;
      const fs = Math.max(4096, Math.ceil((gmf * 5.2) / 512) * 512);
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(707);
      const ph = t * 1.5;

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let gmfAmp = 1.0, gmf2Amp = 0.22, gmf3Amp = 0.08, fm = 0, extra = 0;

        if (fault === 'broken') {
          const per = 1 / f1;
          const lt = ((ti + t * 0.005) % per + per) % per;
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
          const fFire = 2 * f1;
          const per = 1 / fFire;
          const lt = ((ti + t * 0.005) % per + per) % per;
          if (lt < per * 0.22) extra += 2.3 * Math.exp(-lt * fFire * 18) * (Math.sin(2 * Math.PI * gmf * 1.6 * lt) + 0.7 * Math.sin(2 * Math.PI * gmf * 2.2 * lt));
        }

        sig[i] = gmfAmp * Math.sin(2 * Math.PI * gmf * ti + fm + ph) +
                 gmf2Amp * Math.sin(4 * Math.PI * gmf * ti + 2 * fm) +
                 gmf3Amp * Math.sin(6 * Math.PI * gmf * ti) +
                 extra + 0.10 * VibDSP.gauss(rand);
      }

      const spec = VibDSP.spectrum(sig, fs);
      const showN = Math.min(N, Math.max(256, Math.floor((3.0 / f1) * fs)));
      VibPlots.drawWaveform(document.getElementById('cv-s7-time'), sig.subarray(0, showN), {
        title: 'Zaman Sinyali (~3 Pinyon Turu) — Darbe & Modülasyon',
        xMax: (showN / fs) * 1000, xUnit: 'ms',
        color: fault === 'broken' || fault === 'hammer' ? theme.amber : theme.cyan,
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1) + ' · Crest: ' + spec.stats.crest.toFixed(1),
        badgeColor: spec.stats.kurtosis > 4.5 ? theme.red : theme.cyan
      });

      const markers = [{ freq: gmf, label: 'GMF', color: theme.cyan }, { freq: 2 * gmf, label: '2×GMF', color: (fault === 'wear' || fault === 'misalign') ? theme.red : theme.muted }];
      if (fault === 'broken') {
        markers.push({ freq: gmf - f1, label: '-f₁', color: theme.red });
        markers.push({ freq: gmf + f1, label: '+f₁', color: theme.red });
        markers.push({ freq: gmf + 2 * f1, label: '+2f₁', color: theme.amber });
        markers.push({ freq: gmf - 2 * f1, label: '-2f₁', color: theme.amber });
      } else if (fault === 'eccentric') {
        markers.push({ freq: gmf - f2, label: '-f₂', color: theme.amber });
        markers.push({ freq: gmf + f2, label: '+f₂', color: theme.amber });
      } else if (fault === 'wear') {
        markers.push({ freq: 3 * gmf, label: '3×GMF', color: theme.amber });
      }

      VibPlots.drawSpectrum(document.getElementById('cv-s7-fft'), spec.freqs, spec.mags, {
        title: 'Dişli Kutusu FFT Spektrumu (GMF & Yan Bantlar)',
        fMax: fault === 'wear' ? gmf * 3.3 : gmf * 2.45,
        xUnit: 'Hz',
        color: theme.cyan,
        markers
      });
    }
  };

  /* ========================================================================
     SLIDE 8: 3D ROLLING-ELEMENT BALL BEARING CUTAWAY + ENVELOPE LAB
     ======================================================================== */
  Slides.slide8 = {
    rpm: 2400,
    nb: 9,
    stage: 3,
    fault: 'bpfo',
    view: null,
    brgRoot: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [1.5, 1.3, 4.4], target: [0, 0, 0], fov: 36, gridY: -1.85 });
      const brgRoot = new THREE.Group();
      view.scene.add(brgRoot);
      this.view = view;
      this.brgRoot = brgRoot;

      const slRpm = document.getElementById('s8-rpm');
      const slNb = document.getElementById('s8-nb');
      const slStage = document.getElementById('s8-stage');

      const upd = () => {
        if (slRpm) { this.rpm = parseInt(slRpm.value, 10); const o = document.getElementById('s8-rpm-out'); if (o) o.textContent = this.rpm + ' RPM'; }
        if (slNb) { this.nb = parseInt(slNb.value, 10); const o = document.getElementById('s8-nb-out'); if (o) o.textContent = this.nb + ' bilya'; }
        if (slStage) { this.stage = parseInt(slStage.value, 10); const o = document.getElementById('s8-stage-out'); if (o) o.textContent = 'Evre ' + this.stage; }
        this.updateFreqs();
        this.rebuildBearing();
      };
      [slRpm, slNb, slStage].forEach(el => { if (el) el.addEventListener('input', upd); });

      document.querySelectorAll('[data-s8-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s8-fault');
          document.querySelectorAll('[data-s8-fault]').forEach(b => b.classList.toggle('active', b === btn));
          this.rebuildBearing();
        });
      });
      upd();
    },
    rebuildBearing: function () {
      if (!this.brgRoot) return;
      while (this.brgRoot.children.length) this.brgRoot.remove(this.brgRoot.children[0]);

      const M = Vib3D.mats();
      const rOut = 1.48, rIn = 0.86, rPitch = (rOut + rIn) / 2, rBall = (rOut - rIn) * 0.42;

      // Machined steel outer race (Extruded ring)
      const outShape = new THREE.Shape();
      outShape.absarc(0, 0, rOut + 0.22, 0, Math.PI * 2, false);
      const outHole = new THREE.Path();
      outHole.absarc(0, 0, rOut, 0, Math.PI * 2, true);
      outShape.holes.push(outHole);
      const outGeo = new THREE.ExtrudeGeometry(outShape, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, curveSegments: 40 });
      outGeo.translate(0, 0, -0.31);
      const outerRace = new THREE.Mesh(outGeo, M.darkSteel);
      this.brgRoot.add(outerRace);

      // Load zone translucent amber arc at bottom (-pi/2)
      const lzGeo = new THREE.RingGeometry(rOut + 0.25, rOut + 0.40, 24, 1, -Math.PI * 0.72, Math.PI * 0.44);
      const loadZone = new THREE.Mesh(lzGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
      this.brgRoot.add(loadZone);

      // Rotating inner race + steel shaft
      const innerGrp = new THREE.Group();
      const inShape = new THREE.Shape();
      inShape.absarc(0, 0, rIn, 0, Math.PI * 2, false);
      const inHole = new THREE.Path();
      inHole.absarc(0, 0, rIn - 0.24, 0, Math.PI * 2, true);
      inShape.holes.push(inHole);
      const inGeo = new THREE.ExtrudeGeometry(inShape, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, curveSegments: 36 });
      inGeo.translate(0, 0, -0.31);
      innerGrp.add(new THREE.Mesh(inGeo, M.steel));

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rIn - 0.24, rIn - 0.24, 1.45, 28), M.chrome);
      shaft.rotation.x = Math.PI / 2;
      innerGrp.add(shaft);
      // Keyway stripe to show inner race rotation clearly
      const keyway = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.75), M.anodizedCyan);
      keyway.position.y = rIn - 0.26;
      innerGrp.add(keyway);

      // Inner race spall crater (moves WITH inner race -> passes in/out of bottom load zone!)
      if (this.fault === 'bpfi') {
        const spall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.58), M.faultRed);
        spall.position.set(0, -rIn + 0.02, 0.04);
        innerGrp.add(spall);
      }
      this.brgRoot.add(innerGrp);

      // Outer race stationary spall crater at bottom load zone (0, -rOut)
      if (this.fault === 'bpfo') {
        const spall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.64), M.faultRed);
        spall.position.set(0, -rOut + 0.02, 0.04);
        this.brgRoot.add(spall);
      }

      // Rotating brass cage + gleaming chrome steel balls
      const cageGrp = new THREE.Group();
      const cageRing = new THREE.Mesh(
        new THREE.TorusGeometry(rPitch, 0.055, 10, 40),
        this.fault === 'ftf' ? M.faultRed : M.brass
      );
      cageRing.position.z = -0.18;
      cageGrp.add(cageRing);

      const balls = [];
      for (let b = 0; b < this.nb; b++) {
        const a = (b * Math.PI * 2) / this.nb;
        const ballMat = (this.fault === 'bsf' && b === 0) ? M.faultRed : M.chrome;
        const ball = new THREE.Mesh(new THREE.SphereGeometry(rBall, 24, 20), ballMat);
        ball.position.set(Math.cos(a) * rPitch, Math.sin(a) * rPitch, 0);
        cageGrp.add(ball);
        balls.push(ball);
      }
      this.brgRoot.add(cageGrp);

      // 3D acoustic shockwave ring on impact
      const impactRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      impactRing.position.set(0, -rOut, 0.34);
      this.brgRoot.add(impactRing);

      this.parts = { innerGrp, cageGrp, balls, impactRing, rOut, rIn };
    },
    calcFreqs: function () {
      const fr = this.rpm / 60;
      const n = this.nb;
      const dOverD = 0.22;
      const ftf = 0.5 * fr * (1 - dOverD);
      const bpfo = 0.5 * n * fr * (1 - dOverD);
      const bpfi = 0.5 * n * fr * (1 + dOverD);
      const bsf = (1 / (2 * dOverD)) * fr * (1 - dOverD * dOverD);
      return { fr, ftf, bpfo, bpfi, bsf };
    },
    updateFreqs: function () {
      const f = this.calcFreqs();
      const el = document.getElementById('s8-freqs');
      if (el) {
        el.innerHTML =
          '<span>f<sub>r</sub>=' + f.fr.toFixed(1) + ' Hz</span>' +
          '<span class="text-red">BPFO=' + f.bpfo.toFixed(1) + ' Hz</span>' +
          '<span class="text-amber">BPFI=' + f.bpfi.toFixed(1) + ' Hz</span>' +
          '<span class="text-cyan">BSF=' + f.bsf.toFixed(1) + ' Hz</span>' +
          '<span>FTF=' + f.ftf.toFixed(1) + ' Hz</span>';
      }
    },
    render: function (t) {
      const f = this.calcFreqs();
      const fault = this.fault;
      const stage = this.stage;
      const theme = VibPlots.theme();

      // ---- 1. ANIMATE 3D BEARING ----
      if (this.view && this.parts) {
        const p = this.parts;
        const shaftAng = -t * (1.5 + (this.rpm / 4800) * 2.2);
        const cageAng = shaftAng * (f.ftf / f.fr);
        p.innerGrp.rotation.z = shaftAng;
        p.cageGrp.rotation.z = cageAng;

        let flash = false;
        let fx = 0, fy = -p.rOut;
        if (fault === 'bpfo') {
          for (let b = 0; b < this.nb; b++) {
            const ba = ((cageAng + (b * Math.PI * 2) / this.nb) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            if (Math.abs(ba - Math.PI * 1.5) < 0.14) flash = true;
          }
        } else if (fault === 'bpfi') {
          const spallAng = ((shaftAng - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          fx = Math.cos(spallAng) * p.rIn;
          fy = Math.sin(spallAng) * p.rIn;
          for (let b = 0; b < this.nb; b++) {
            const ba = ((cageAng + (b * Math.PI * 2) / this.nb) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const diff = Math.abs(Math.atan2(Math.sin(ba - spallAng), Math.cos(ba - spallAng)));
            if (diff < 0.17 && Math.sin(spallAng) < -0.15) flash = true;
          }
        }

        if (flash) {
          p.impactRing.position.set(fx, fy, 0.36);
          p.impactRing.scale.setScalar(1.35);
          p.impactRing.material.opacity = 0.95;
        } else {
          p.impactRing.material.opacity *= 0.82;
        }

        Vib3D.mount('three-s8', this.view);
      }

      // ---- 2. SIGNALS & 3 PLOTS (RAW, FFT, HILBERT ENVELOPE) ----
      const N = 2048;
      const fs = 4096;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(808);
      const fRes = 1480;

      const targetFreq =
        fault === 'bpfo' ? f.bpfo :
        fault === 'bpfi' ? f.bpfi :
        fault === 'bsf'  ? 2 * f.bsf :
        fault === 'ftf'  ? f.ftf : 0;

      const impGain = fault === 'normal' ? 0 : (stage === 1 ? 0.45 : stage === 2 ? 0.95 : stage === 3 ? 1.85 : 2.2);
      const noiseFloor = stage === 4 && fault !== 'normal' ? 0.65 : 0.16;

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let val = 1.15 * Math.sin(2 * Math.PI * f.fr * ti + t) + 0.75 * Math.sin(4 * Math.PI * f.fr * ti) + noiseFloor * VibDSP.gauss(rand);
        if (targetFreq > 0) {
          const per = 1 / targetFreq;
          const lt = ((ti + t * 0.008) % per + per) % per;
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

      VibPlots.drawWaveform(document.getElementById('cv-s8-time'), sig.subarray(0, 340), {
        title: '1. Ham Zaman Sinyali (Düşük Frekanslı Motor Gürültüsü Altında Gizli)',
        xMax: 83, xUnit: 'ms', color: theme.cyan,
        badge: 'Kurtosis: ' + spec.stats.kurtosis.toFixed(1)
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s8-fft'), spec.freqs, spec.mags, {
        title: '2. Standart FFT (Rulman Frekansı Görünmez — Rezonans Taşıyıcısı 1.5 kHz)',
        fMax: 2000, xUnit: 'Hz', color: theme.cyan,
        band: [1050, 1950], bandLabel: 'Zarf Filtresi (1.05–1.95 kHz)',
        markers: [{ freq: f.fr, label: '1X', color: theme.green }, { freq: fRes, label: 'Rulman Rezonansı', color: theme.amber }]
      });

      const envMarkers = [];
      if (fault === 'bpfo') {
        envMarkers.push({ freq: f.bpfo, label: 'BPFO', color: theme.red });
        envMarkers.push({ freq: 2 * f.bpfo, label: '2×BPFO', color: theme.amber });
        envMarkers.push({ freq: 3 * f.bpfo, label: '3×BPFO', color: theme.amber });
      } else if (fault === 'bpfi') {
        envMarkers.push({ freq: f.bpfi, label: 'BPFI', color: theme.red });
        envMarkers.push({ freq: f.bpfi - f.fr, label: '-1X', color: theme.amber });
        envMarkers.push({ freq: f.bpfi + f.fr, label: '+1X', color: theme.amber });
        envMarkers.push({ freq: 2 * f.bpfi, label: '2×BPFI', color: theme.red });
      } else if (fault === 'bsf') {
        envMarkers.push({ freq: 2 * f.bsf, label: '2×BSF', color: theme.red });
        envMarkers.push({ freq: 2 * f.bsf + f.ftf, label: '+FTF', color: theme.amber });
      } else if (fault === 'ftf') {
        envMarkers.push({ freq: f.ftf, label: 'FTF', color: theme.red });
        envMarkers.push({ freq: 2 * f.ftf, label: '2×FTF', color: theme.amber });
      }

      VibPlots.drawSpectrum(document.getElementById('cv-s8-env'), env.freqs, env.mags, {
        title: '3. Hilbert Zarf (Envelope) Spektrumu — Arıza İmzası Netleşir!',
        fMax: Math.max(450, targetFreq * 3.2), xUnit: 'Hz',
        color: fault === 'normal' ? theme.green : theme.amber,
        fillColor: fault === 'normal' ? 'rgba(16,185,129,0.16)' : theme.amberFill,
        markers: envMarkers,
        badge: fault === 'bpfi' ? '±1X Yük Bölgesi Yan Bantları!' : (fault === 'bpfo' ? 'Sabit Yük → Yan Bantsız BPFO' : '')
      });
    }
  };
})(window);
