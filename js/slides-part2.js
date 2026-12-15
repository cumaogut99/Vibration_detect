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
      const view = Vib3D.createScene({ camPos: [2.3, 1.5, 5.9], target: [0, 0.05, 0], fov: 36, gridY: -1.78 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const root = new THREE.Group();
      view.scene.add(root);

      // Crank axis = Z (viewer looks along the crank to see the slider-crank plane)
      const crankY = -0.88, rCrank = 0.40, lRod = 1.30, R = 0.50, Hp = 0.66, rMain = 0.19, clr = 0.055;
      const pinToCrown = 0.455 * Hp;
      const yRoof = crankY + rCrank + lRod + pinToCrown + 0.07;

      // Rear crankcase wall (cast) behind the mechanism
      const wall = new THREE.Shape();
      wall.moveTo(-0.95, crankY + 0.62);
      wall.lineTo(-0.95, crankY - 0.35);
      wall.absarc(0, crankY - 0.35, 0.95, Math.PI, Math.PI * 2, false);
      wall.lineTo(0.95, crankY + 0.62);
      wall.lineTo(R + 0.06, crankY + 0.62);
      wall.lineTo(R + 0.06, crankY + 0.70);
      wall.lineTo(-R - 0.06, crankY + 0.70);
      wall.lineTo(-R - 0.06, crankY + 0.62);
      wall.closePath();
      const wallGeo = new THREE.ExtrudeGeometry(wall, { depth: 0.10, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
      wallGeo.translate(0, 0, -0.78);
      root.add(new THREE.Mesh(wallGeo, M.castDark));

      // Finned cylinder barrel + head, cut away on the viewer side
      const barrel = mech.finnedBarrel({ rBore: R, wall: 0.05, rFin: R + 0.26, y0: crankY + 0.70, y1: yRoof, spigot: 0.12, cut: true, finPitch: 0.09 });
      const head = mech.finnedHead({ rBore: R, rOuter: R + 0.12, rFin: R + 0.26, y0: yRoof, h: 0.42, cut: true });
      root.add(barrel, head);

      // Crankshaft (single throw) — origin of crankGrp = main-journal centre
      const crankGrp = new THREE.Group();
      const crankSpin = new THREE.Group();
      crankGrp.add(crankSpin);
      crankSpin.add(mech.crankshaft({ rc: rCrank, rPin: 0.15, rMain, webT: 0.14, pinLen: 0.34, rBoss: 0.25, rCw: 0.52, throws: [{ z: 0, ang: 0 }], zMin: -0.70, zMax: 1.10 }));
      root.add(crankGrp);

      // Front main journal bearing: housing + bronze shell (clearance exaggerated ×20)
      const zB = 0.88;
      const housing = new THREE.Shape(); housing.absarc(0, 0, 0.34, 0, Math.PI * 2, false);
      housing.holes.push((() => { const h = new THREE.Path(); h.absarc(0, 0, rMain + clr + 0.05, 0, Math.PI * 2, true); return h; })());
      const hGeo = new THREE.ExtrudeGeometry(housing, { depth: 0.16, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 40 });
      hGeo.translate(0, crankY, zB - 0.08);
      root.add(new THREE.Mesh(hGeo, M.castAlu));
      const shell = new THREE.Shape(); shell.absarc(0, 0, rMain + clr + 0.05, 0, Math.PI * 2, false);
      shell.holes.push((() => { const h = new THREE.Path(); h.absarc(0, 0, rMain + clr, 0, Math.PI * 2, true); return h; })());
      const sGeo = new THREE.ExtrudeGeometry(shell, { depth: 0.17, bevelEnabled: false, curveSegments: 48 });
      sGeo.translate(0, crankY, zB - 0.085);
      root.add(new THREE.Mesh(sGeo, M.bronze));
      // hydrodynamic oil film (eccentric annulus rebuilt every frame)
      const oilMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
      const oil = new THREE.Mesh(new THREE.BufferGeometry(), oilMat);
      oil.position.z = zB + 0.092;
      root.add(oil);
      // housing bolts
      for (let b = 0; b < 4; b++) {
        const a = Math.PI / 4 + (b * Math.PI) / 2;
        const bolt = mech.bolt(0.022, 0, M.chrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(Math.cos(a) * 0.29, crankY + Math.sin(a) * 0.29, zB + 0.09);
        root.add(bolt);
      }

      // Piston + I-beam con-rod (pin axis Z)
      const piston = mech.piston(R * 0.985, Hp);
      root.add(piston);
      const rod = mech.conRod(lRod, 0.15, R * 0.235, 0.26);
      root.add(rod);

      // Slap contact flash on the liner wall
      const flashMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const flash = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), flashMat);
      flash.scale.set(0.35, 1.3, 1.0);
      root.add(flash);
      const brgFlash = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), flashMat.clone());
      root.add(brgFlash);

      // Side-wall accelerometer (thrust side) on the cylinder
      const sens = mech.accelerometer(1.0, M.anodizedCyan);
      sens.rotation.z = -Math.PI / 2;
      sens.position.set(R + 0.27, crankY + 0.70 + 0.75, -0.16);
      root.add(sens);

      this.view = view;
      this.theta = 0; this.lastT = null; this.prevSide = 0; this.slapAge = 9; this.slapX = 0; this.knockAge = 9; this.prevKnockSide = 0;
      this.parts = { crankGrp, crankSpin, piston, rod, flash, flashMat, brgFlash, oil, crankY, rCrank, lRod, R, rMain, clr, zB, pinToCrown };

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
        const p = this.parts, mech = Vib3D.mech;
        const dt = this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        this.theta += 2.2 * dt;
        const ang = this.theta;
        const cyc = mech.wrap(ang, 4 * Math.PI);

        // Axial piston force = gas pressure − reciprocating inertia (normalised)
        const lam = p.rCrank / p.lRod;
        const gas = cyc < 1.6 ? 3.2 * Math.exp(-Math.pow((cyc - 0.30) / 0.42, 2)) : (cyc > 3 * Math.PI ? 0.5 * Math.pow((cyc - 3 * Math.PI) / Math.PI, 3) : 0);
        const inertia = 0.9 * (Math.cos(ang) + lam * Math.cos(2 * ang));
        const Fax = gas - inertia;                                 // + pushes the piston down the bore

        // Main bearing journal centre (inside exaggerated clearance)
        let ex = 0, ey = -0.55 * p.clr;
        const loadDir = Math.atan2(-Math.cos(ang) * Fax, Math.sin(ang) * Fax * 0.4);
        if (fault === 'whirl') {
          const wa = 0.44 * ang;
          ex = 0.82 * p.clr * Math.cos(wa); ey = 0.82 * p.clr * Math.sin(wa);
        } else if (fault === 'bearing') {
          // worn bearing: journal is thrown across the clearance when the load reverses
          const side = Fax * Math.cos(ang) >= 0 ? -1 : 1;
          if (side !== this.prevKnockSide) { this.knockAge = 0; this.prevKnockSide = side; }
          const settle = Math.min(1, this.knockAge / 0.12);
          ey = side * 0.95 * p.clr * (2 * mech.smooth(settle) - 1);
          ex = 0.1 * p.clr * Math.sin(ang);
          this.knockAge += dt;
        } else {
          ex = 0.35 * p.clr * Math.cos(loadDir); ey = 0.35 * p.clr * Math.sin(loadDir) - 0.25 * p.clr;
        }
        const jx = ex, jy = p.crankY + ey;
        p.crankGrp.position.set(jx, jy, 0);
        p.crankSpin.rotation.z = -ang;

        // Oil film: bore circle (fixed) minus journal circle (eccentric)
        const sh = new THREE.Shape(); sh.absarc(0, p.crankY, p.rMain + p.clr, 0, Math.PI * 2, false);
        const hole = new THREE.Path(); hole.absarc(jx, jy, p.rMain * 1.002, 0, Math.PI * 2, true);
        sh.holes.push(hole);
        p.oil.geometry.dispose();
        p.oil.geometry = new THREE.ShapeGeometry(sh, 48);
        p.oil.material.color.setHex(fault === 'whirl' ? 0xef4444 : 0xf59e0b);

        // Slider-crank kinematics + piston secondary motion (slap)
        const pinX = jx + p.rCrank * Math.sin(ang), pinY = jy + p.rCrank * Math.cos(ang);
        const sideF = Fax * Math.tan(Math.asin(Math.max(-0.9, Math.min(0.9, (pinX) / p.lRod))));
        const cP = fault === 'slap' ? 0.045 : 0.008;               // piston-to-bore clearance (exaggerated)
        const side = sideF >= 0 ? -1 : 1;                           // wall the side-thrust presses the skirt against
        if (side !== this.prevSide) { this.prevSide = side; this.slapAge = 0; this.slapX = side; }
        this.slapAge += dt;
        const tr = Math.min(1, this.slapAge / 0.07);               // fast cross-over through the clearance
        const px = side * cP * (2 * mech.smooth(tr) - 1);
        const dy = Math.sqrt(Math.max(1e-4, p.lRod * p.lRod - (pinX - px) * (pinX - px)));
        const pisY = pinY + dy;
        p.piston.position.set(px, pisY, 0);
        p.piston.rotation.z = fault === 'slap' ? side * 0.04 * (1 - tr) : 0;
        p.rod.position.set(pinX, pinY, 0);
        p.rod.rotation.z = Math.atan2(pinX - px, dy);

        if (fault === 'slap' && this.slapAge < 0.35 && Math.abs(Fax) > 0.4) {
          p.flash.position.set(this.slapX * p.R * 0.98, pisY - 0.05, 0.06);
          p.flashMat.opacity = Math.max(0, 1 - this.slapAge / 0.35);
        } else p.flashMat.opacity *= 0.85;
        if (fault === 'bearing' && this.knockAge < 0.25) {
          p.brgFlash.position.set(jx, p.crankY + this.prevKnockSide * (p.rMain + p.clr), p.zB + 0.12);
          p.brgFlash.material.opacity = 1 - this.knockAge / 0.25;
        } else p.brgFlash.material.opacity = 0;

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
      const view = Vib3D.createScene({ camPos: [2.1, 1.0, 6.1], target: [0.25, 0.0, 0], fov: 38, gridY: -1.86 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const root = new THREE.Group();
      view.scene.add(root);

      const crankY = -0.80, rc = 0.30, L = 0.95, R = 0.36, Hp = 0.50;
      const pinToCrown = 0.455 * Hp;
      const yRoof = crankY + rc + L + pinToCrown + 0.07;
      const deck = 0.55, headH = 0.40;

      // Crankcase half shell + bulkheads (cut-away)
      const W = 0.72, vb = -0.78, tw = 0.06, rr = 0.28, uIn = R + 0.03;
      const shellPts = [[uIn, deck], [W, deck], [W, vb + rr]];
      mech.arcPts(W - rr, vb + rr, rr, 0, -Math.PI / 2, 10).slice(1).forEach(q => shellPts.push(q));
      shellPts.push([0, vb], [0, vb + tw], [W - rr, vb + tw]);
      mech.arcPts(W - rr, vb + rr, rr - tw, -Math.PI / 2, 0, 10).slice(1).forEach(q => shellPts.push(q));
      shellPts.push([W - tw, deck - tw], [uIn, deck - tw]);
      const caseG = new THREE.Group();
      caseG.position.y = crankY;
      caseG.add(mech.extrudeX(shellPts, -0.72, 0.62, M.castAlu));
      const rh = 0.19;
      const bulk = [[0, deck - tw], [W - tw, deck - tw], [W - tw, vb + tw], [0, vb + tw], [0, -rh]];
      mech.arcPts(0, 0, rh, -Math.PI / 2, Math.PI / 2, 14).slice(1).forEach(q => bulk.push(q));
      caseG.add(mech.extrudeX(bulk, -0.72, -0.60, M.castAlu), mech.extrudeX(bulk, 0.50, 0.62, M.castAlu));
      const oil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, W - 0.2), M.oilAmber);
      oil.position.set(-0.05, vb + tw + 0.04, -(W - 0.2) / 2);
      caseG.add(oil);
      root.add(caseG);

      // Crankshaft (axis X) with TVD on the nose
      const crankWrap = new THREE.Group(); crankWrap.position.y = crankY;
      const crankSpin = new THREE.Group(); crankWrap.add(crankSpin);
      const crankZ = new THREE.Group(); crankZ.rotation.y = Math.PI / 2; crankSpin.add(crankZ);
      crankZ.add(mech.crankshaft({ rc, rPin: 0.11, rMain: 0.13, webT: 0.10, pinLen: 0.24, rBoss: 0.19, rCw: 0.40, throws: [{ z: 0, ang: 0 }], zMin: -0.85, zMax: 1.22 }));
      root.add(crankWrap);

      const barrel = mech.finnedBarrel({ rBore: R, wall: 0.04, rFin: R + 0.20, y0: crankY + deck, y1: yRoof, spigot: 0.10, cut: true, finPitch: 0.08 });
      const head = mech.finnedHead({ rBore: R, rOuter: R + 0.10, rFin: R + 0.20, y0: yRoof, h: headH, cut: true });
      root.add(barrel, head);
      const piston = mech.piston(R * 0.985, Hp); piston.rotation.y = Math.PI / 2; root.add(piston);
      const rod = mech.conRod(L, 0.11, R * 0.235, 0.20); rod.rotation.y = Math.PI / 2; root.add(rod);

      // Valves, springs, bucket tappets
      const vLen = 0.62, vFace = yRoof + 0.05, tapH = 0.11, rb = 0.10, hCam = 0.075;
      const yCam = vFace + vLen + tapH + rb + 0.004;
      function makeValve(vx, mat) {
        const vg = new THREE.Group(); vg.position.set(vx, vFace, 0);
        vg.add(mech.valve(0.11, vLen, mat));
        const tap = mech.lathe([new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0.085, tapH), new THREE.Vector2(0.07, tapH), new THREE.Vector2(0.07, 0.02), new THREE.Vector2(0, 0.02)], { mat: M.journal, segs: 32, smooth: 0 });
        tap.position.y = vLen;
        vg.add(tap);
        const ret = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.025, 20), M.steel);
        ret.position.y = vLen - 0.04;
        vg.add(ret);
        root.add(vg);
        const seat = yRoof + headH - 0.02;
        const spr = mech.spring(0.062, 0.011, 4, 0.2, M.chrome);
        spr.position.set(vx, seat, 0);
        root.add(spr);
        return { vg, spr, seat };
      }
      const vIn = makeValve(-0.13, M.steel);
      const vEx = makeValve(0.13, M.heatSteel);

      // Camshaft (half crank speed) with real lobe profiles + cam towers
      const camWrap = new THREE.Group(); camWrap.position.set(0, yCam, 0);
      const camSpin = new THREE.Group(); camWrap.add(camSpin);
      const camShaft = mech.cylX(0.05, 1.35, M.journal, 20); camShaft.position.x = 0.28; camSpin.add(camShaft);
      const beta = (125 * Math.PI) / 360;                    // ±62.5° cam = 250° crank duration
      const noseIn = (465 / 2) * Math.PI / 180, noseEx = (260 / 2) * Math.PI / 180;
      for (const [lx, nose] of [[-0.13, noseIn], [0.13, noseEx]]) {
        const lobe = mech.camLobe(rb, hCam, beta, 0.11, M.journal);
        lobe.position.x = lx;
        lobe.rotation.x = Math.PI - nose;
        camSpin.add(lobe);
      }
      root.add(camWrap);
      for (const tx of [-0.36, 0.40]) {
        const tower = mech.extrudeX([[0, yCam - 0.42], [0.20, yCam - 0.42], [0.20, yCam + 0.07], [0.08, yCam + 0.07], [0, yCam + 0.07]], tx - 0.05, tx + 0.05, M.castAlu);
        root.add(tower);
      }

      // 2:1 toothed timing belt (front)
      const r1 = 0.15, r2 = 0.30, bx = 0.86;
      const belt = mech.beltDrive({ c1: [0, crankY], r1: r1 + 0.012, c2: [0, yCam], r2: r2 + 0.012, width: 0.11, thick: 0.03, ribPitch: 0.055, ribsInside: true });
      belt.group.rotation.y = Math.PI / 2; belt.group.position.x = bx;
      root.add(belt.group);
      const pulC = mech.pulley(r1, 0.12, M.steel, { markMat: M.alertAmber }); const pulCW = new THREE.Group(); pulCW.rotation.y = Math.PI / 2; pulCW.position.set(bx, crankY, 0); pulCW.add(pulC);
      const pulK = mech.pulley(r2, 0.12, M.aluminum, { spokes: 5, markMat: M.alertAmber }); const pulKW = new THREE.Group(); pulKW.rotation.y = Math.PI / 2; pulKW.position.set(bx, yCam, 0); pulKW.add(pulK);
      root.add(pulCW, pulKW);

      // Torsional vibration damper: hub — elastomer — inertia ring, with timing marks
      const tvd = new THREE.Group(); tvd.rotation.y = Math.PI / 2; tvd.position.set(1.12, crankY, 0);
      const ring = (r0, r1_, d, mat) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1_, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); sh.holes.push(h); const ge = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 48 }); ge.translate(0, 0, -d / 2); return new THREE.Mesh(ge, mat); };
      const tvdHub = new THREE.Group(); tvdHub.add(ring(0.10, 0.26, 0.10, M.steel));
      const mHub = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.02), M.ceramic); mHub.position.set(0, 0.19, 0.06); tvdHub.add(mHub);
      const tvdElast = ring(0.26, 0.30, 0.15, M.rubber.clone());
      const tvdRing = new THREE.Group(); tvdRing.add(ring(0.30, 0.45, 0.17, M.darkSteel));
      const mRing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.02), M.ceramic); mRing.position.set(0, 0.375, 0.095); tvdRing.add(mRing);
      tvd.add(tvdHub, tvdElast, tvdRing);
      root.add(tvd);

      // Elastomer engine mounts (left healthy, right one tears in the 'mount' case)
      const mounts = [];
      for (const mx of [-0.52, 0.40]) {
        const mg = new THREE.Group(); mg.position.set(mx, -1.86, -0.25);
        const plateB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.34), M.darkSteel); plateB.position.y = 0.015;
        const rub = mech.lathe([new THREE.Vector2(0, 0), new THREE.Vector2(0.15, 0), new THREE.Vector2(0.17, 0.09), new THREE.Vector2(0.15, 0.18), new THREE.Vector2(0, 0.18)], { mat: M.rubber.clone(), segs: 32, smooth: 50 });
        rub.position.y = 0.03;
        const plateT = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.03, 0.30), M.darkSteel); plateT.position.y = 0.225;
        mg.add(plateB, rub, plateT);
        view.scene.add(mg);
        mounts.push({ mg, rub, plateT });
      }

      const sens = mech.accelerometer(0.9, M.anodizedCyan);
      sens.position.set(-0.05, yRoof + headH, -0.30);
      root.add(sens);

      this.view = view;
      this.theta = 0; this.lastT = null; this.prevOpen = false; this.seatAge = 9;
      this.parts = { root, crankSpin, piston, rod, crankY, rc, L, vIn, vEx, vFace, camSpin, hCam, beta, noseIn, noseEx, belt, r1, pulC, pulK, tvdHub, tvdRing, tvdElast, mounts, yRoof };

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
        const p = this.parts, mech = Vib3D.mech;
        const dt = this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        this.theta += 2.3 * dt;
        const ang = this.theta;

        // crank-slider
        p.crankSpin.rotation.x = ang;
        const pinY = p.rc * Math.cos(ang), pinZ = p.rc * Math.sin(ang);
        const dy = Math.sqrt(p.L * p.L - pinZ * pinZ);
        p.piston.position.set(0, p.crankY + pinY + dy, 0);
        p.rod.position.set(0, p.crankY + pinY, pinZ);
        p.rod.rotation.x = Math.atan2(-pinZ, dy);

        // camshaft at exactly half crank speed (2:1 belt)
        const camAng = ang / 2;
        p.camSpin.rotation.x = camAng;
        p.pulC.rotation.z = ang;
        p.pulK.rotation.z = camAng;
        p.belt.update(p.r1 * ang, null);

        // valve lift taken from the cam lobe profile (contact under the lobe)
        const lash = fault === 'valve' ? 0.028 : 0.0;
        const rawIn = mech.camLift(camAng - p.noseIn, p.hCam, p.beta);
        let liftIn = Math.max(0, rawIn - lash);
        const open = liftIn > 0;
        if (this.prevOpen && !open) this.seatAge = 0;                // valve slams onto its seat
        this.prevOpen = open;
        this.seatAge += dt;
        if (fault === 'valve' && !open && this.seatAge < 0.3) liftIn = 0.02 * Math.exp(-this.seatAge * 14) * Math.abs(Math.sin(this.seatAge * 55));
        const liftEx = mech.camLift(camAng - p.noseEx, p.hCam, p.beta);
        for (const [v, lift] of [[p.vIn, liftIn], [p.vEx, liftEx]]) {
          v.vg.position.y = p.vFace - lift;
          v.spr.userData.setLength(Math.max(0.05, p.vFace - lift + 0.62 - 0.052 - v.seat));
        }
        p.vIn.vg.children[0].children[0].material = (fault === 'valve' && this.seatAge < 0.2) ? Vib3D.mats().faultRed : Vib3D.mats().steel;

        // TVD: elastomer couples the inertia ring to the hub
        const twistOK = 0.04 * Math.sin(2 * ang);
        const twist = fault === 'torsional' ? 0.42 * Math.sin(3 * ang) : twistOK;
        p.tvdHub.rotation.z = ang + twist;
        p.tvdRing.rotation.z = ang + (fault === 'torsional' ? 0.02 * Math.sin(ang) : twistOK * 0.4);
        p.tvdElast.rotation.z = ang + twist * 0.5;
        p.tvdElast.material.color.setHex(fault === 'torsional' ? 0xef4444 : 0x161d29);

        // engine rigid-body motion on its mounts
        let y = 0.01 * Math.sin(2 * ang), roll = 0.01 * Math.sin(2 * ang);
        if (fault === 'mount') {
          const raw = 0.16 * Math.sin(ang);
          y = Math.max(-0.03, raw);                                   // torn mount: travel clipped → truncated wave
          roll = 0.06 * Math.sin(ang + 0.6);
        }
        p.root.position.y = y;
        p.root.rotation.z = roll * 0.3;
        p.mounts.forEach((mt, k) => {
          const torn = fault === 'mount' && k === 1;
          mt.rub.userData.mesh.material.color.setHex(torn ? 0xef4444 : 0x161d29);
          mt.rub.userData.mesh.material.emissive.setHex(torn ? 0x7f1d1d : 0x000000);
          const comp = 1 + (y + (k === 0 ? -1 : 1) * roll * 0.3 * 0.5) * 1.8;
          mt.rub.scale.y = Math.max(0.6, Math.min(1.6, comp));
          mt.plateT.position.y = 0.03 + 0.18 * mt.rub.scale.y + 0.015;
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

      const M = Vib3D.mats(), mech = Vib3D.mech;
      const mod = Math.min(0.105, 4.2 / (this.z1 + this.z2));
      const a = (mod * (this.z1 + this.z2)) / 2;                 // exact involute centre distance
      const x1 = -a * 0.52, x2 = x1 + a, W = 0.55;
      const pinion = mech.gear(this.z1, mod, W, { material: M.gearPinion, holes: 5, boreR: 0.13, brokenIndex: this.fault === 'broken' ? 0 : -1 });
      pinion.position.set(x1, 0, 0);
      const bull = mech.gear(this.z2, mod, W, { material: M.gearBull, holes: 6, boreR: 0.17 });
      bull.position.set(x2, 0, 0);
      this.gearRoot.add(pinion, bull);
      const r1 = pinion.userData.rp, r2 = bull.userData.rp;

      // Shafts with journals, rear housing wall and bearing bosses
      const s1 = mech.cylZ(0.13, 2.1, M.journal, 32); s1.position.set(x1, 0, -0.25);
      const s2 = mech.cylZ(0.17, 2.1, M.steel, 32); s2.position.set(x2, 0, -0.25);
      this.gearRoot.add(s1, s2);
      const ra1 = pinion.userData.ra + 0.16, ra2 = bull.userData.ra + 0.16;
      const wall = new THREE.Shape();
      const ang = Math.asin(Math.min(0.99, (ra2 - ra1) / a));
      wall.absarc(x1, 0, ra1, Math.PI / 2 + ang, Math.PI * 1.5 - ang, false);
      wall.absarc(x2, 0, ra2, -Math.PI / 2 - ang, Math.PI / 2 + ang, false);
      wall.closePath();
      const wg = new THREE.ExtrudeGeometry(wall, { depth: 0.10, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 });
      wg.translate(0, 0, -0.95);
      this.gearRoot.add(new THREE.Mesh(wg, M.castDark));
      for (const [xx, rr] of [[x1, 0.30], [x2, 0.36]]) {
        const boss = mech.cylZ(rr, 0.28, M.castAlu, 40); boss.position.set(xx, 0, -0.75);
        const race = mech.cylZ(rr * 0.72, 0.30, M.steel, 40); race.position.set(xx, 0, -0.75);
        this.gearRoot.add(boss, race);
      }
      // accelerometer on the housing near the pinion bearing
      const sens = mech.accelerometer(1.0, M.alertAmber);
      sens.position.set(x1 - 0.05, ra1 - 0.05, -0.85);
      this.gearRoot.add(sens);

      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 18, 16),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flash.position.set(x1 + r1, 0, 0.32);
      this.gearRoot.add(flash);
      if (this.view) this.view._shadowed = false;
      this.theta = this.theta || 0;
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
        const p = this.parts, mech = Vib3D.mech;
        const dt = this.lastT === undefined || this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        this.theta = (this.theta || 0) + (0.9 + (this.rpm / 6000) * 1.3) * dt;
        const ang1 = this.theta;
        // backlash hammer: driver torque reverses at 2X firing pulses, teeth cross the backlash gap
        let lag = 0;
        if (fault === 'hammer') lag = 0.5 * (2 * mech.smooth(0.5 + 0.5 * Math.sin(ang1 * 6) * 3) - 1) * (0.05 / this.z2) * 6;
        const ang2 = mech.meshPhase(this.z2) - (ang1 * this.z1) / this.z2 + lag;
        p.pinion.rotation.z = ang1;
        p.bull.rotation.z = ang2;
        p.bull.rotation.y = fault === 'misalign' ? 0.09 : 0;
        if (fault === 'eccentric') p.bull.position.set(p.x2 + Math.cos(ang2) * 0.05, Math.sin(ang2) * 0.05, 0);
        else p.bull.position.set(p.x2, 0, 0);

        const normA1 = mech.wrap(ang1);
        const toothStep = (Math.PI * 2) / this.z1;
        const isHit = fault === 'broken' && (normA1 < toothStep * 0.6 || normA1 > Math.PI * 2 - toothStep * 0.6);
        if (isHit) { p.flash.material.opacity = 0.95; p.flash.scale.setScalar(1.3); }
        else if (fault === 'hammer') { const k = Math.abs(Math.cos(ang1 * 6)); p.flash.material.opacity = k > 0.97 ? 0.85 : p.flash.material.opacity * 0.8; p.flash.scale.setScalar(1.0); }
        else p.flash.material.opacity *= 0.8;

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
      const view = Vib3D.createScene({ camPos: [1.9, 1.5, 5.4], target: [0, -0.05, 0], fov: 37, gridY: -1.95 });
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

      const M = Vib3D.mats(), mech = Vib3D.mech;
      const Rp = 1.17;
      const rBall = Math.min(0.22 * Rp, 0.40 * Math.PI * Rp / this.nb);
      this.dOverD = rBall / Rp;
      const redBall = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xff5a5a, emissive: 0x7f1d1d, metalness: 0.6, roughness: 0.25, envMap: M.chrome.envMap });
      const brg = mech.ballBearing({
        rPitch: Rp, rBall, width: 0.72, n: this.nb, rBore: 0.58, rOuter: 1.66,
        halfCut: true,
        cageMat: this.fault === 'ftf' ? M.faultRed : M.brass,
        ballMat: (b) => (this.fault === 'bsf' && b === 0) ? redBall : M.ballMarked
      });
      this.brgRoot.add(brg.group);

      // shaft + key (inner race is a press fit and turns with it)
      const shaft = mech.cylZ(0.58, 1.3, M.journal, 48); shaft.position.z = -0.66;
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.9), M.darkSteel); key.position.set(0, 0.57, -0.45);
      brg.innerGrp.add(shaft, key);

      // radial load zone (bottom, below a downward shaft load)
      const lz = new THREE.Mesh(new THREE.RingGeometry(1.70, 1.80, 48, 1, -Math.PI * 0.80, Math.PI * 0.60), new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }));
      lz.position.z = 0.02;
      this.brgRoot.add(lz);

      // spalls: dark pitted patch with a red rim on the raceway groove bottom
      const spall = (r) => {
        const g = new THREE.Group();
        const pit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95, metalness: 0.2 }));
        pit.scale.set(1.1, 0.22, 1.35);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 24), M.faultRed);
        rim.rotation.x = Math.PI / 2; rim.scale.set(1.1, 1.35, 1);
        g.add(pit, rim);
        g.position.set(0, r, -0.06);
        return g;
      };
      if (this.fault === 'bpfo') this.brgRoot.add(spall(-(Rp + rBall * 1.02)));
      if (this.fault === 'bpfi') brg.innerGrp.add(spall(-(Rp - rBall * 1.02)));

      const impactRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.04, 12, 28),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      impactRing.position.set(0, -(Rp + rBall), 0.42);
      this.brgRoot.add(impactRing);
      if (this.view) this.view._shadowed = false;
      this.parts = { brg, impactRing, Rp, rBall };
    },
    calcFreqs: function () {
      const fr = this.rpm / 60, n = this.nb, dOverD = this.dOverD || 0.22;
      return { fr, ftf: 0.5 * fr * (1 - dOverD), bpfo: 0.5 * n * fr * (1 - dOverD), bpfi: 0.5 * n * fr * (1 + dOverD), bsf: (1 / (2 * dOverD)) * fr * (1 - dOverD * dOverD) };
    },
    updateFreqs: function () {
      const f = this.calcFreqs(), el = document.getElementById('s10b-freqs');
      if (el) el.innerHTML = '<span>f<sub>r</sub>=' + f.fr.toFixed(1) + ' Hz</span><span class="text-red">BPFO=' + f.bpfo.toFixed(1) + ' Hz</span><span class="text-amber">BPFI=' + f.bpfi.toFixed(1) + ' Hz</span><span class="text-cyan">BSF=' + f.bsf.toFixed(1) + ' Hz</span><span>FTF=' + f.ftf.toFixed(1) + ' Hz</span>';
    },
    render: function (t) {
      const f = this.calcFreqs(), fault = this.fault, stage = this.stage, theme = VibPlots.theme();

      if (this.view && this.parts) {
        const p = this.parts, mech = Vib3D.mech;
        const dt = this.lastT === undefined || this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        this.shaftAng = (this.shaftAng || 0) + (0.55 + (this.rpm / 4800) * 0.9) * dt;
        const shaftAng = this.shaftAng;
        const cageAng = p.brg.update(shaftAng);                    // FTF & BSF follow from pure rolling
        const bottom = -Math.PI / 2;
        let flash = false, fx = 0, fy = -(p.Rp + p.rBall);
        const win = 0.5 * p.rBall / p.Rp;
        for (let b = 0; b < this.nb; b++) {
          const ba = cageAng + (b * Math.PI * 2) / this.nb;
          if (fault === 'bpfo') {
            if (Math.abs(Math.atan2(Math.sin(ba - bottom), Math.cos(ba - bottom))) < win) flash = true;
          } else if (fault === 'bpfi') {
            const sa = shaftAng + bottom;
            const d = Math.abs(Math.atan2(Math.sin(ba - sa), Math.cos(ba - sa)));
            if (d < win && Math.sin(sa) < -0.2) { flash = true; fx = Math.cos(sa) * (p.Rp - p.rBall); fy = Math.sin(sa) * (p.Rp - p.rBall); }
          } else if (fault === 'bsf' && b === 0) {
            // the defect on ball #0 strikes a race twice per ball revolution
            const spin = -cageAng * (p.Rp / p.rBall + 1);
            const c = Math.cos(spin + ba);
            if (Math.abs(Math.abs(c) - 1) < 0.02) { flash = true; fx = Math.cos(ba) * (p.Rp + (c > 0 ? 1 : -1) * p.rBall); fy = Math.sin(ba) * (p.Rp + (c > 0 ? 1 : -1) * p.rBall); }
          }
        }
        if (flash) { p.impactRing.position.set(fx, fy, 0.42); p.impactRing.scale.setScalar(1.3); p.impactRing.material.opacity = 0.95; }
        else p.impactRing.material.opacity *= 0.8;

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
      const view = Vib3D.createScene({ camPos: [5.0, 1.3, 7.4], target: [-0.45, 0.0, 0], fov: 37, gridY: -2.75 });
      const M = Vib3D.mats(), mech = Vib3D.mech;
      const V2 = (x, y) => new THREE.Vector2(x, y);

      // Engine / PSRU nose case (cast) with thrust-bearing housing
      const NP = [V2(0, -2.7), V2(0.80, -2.7), V2(0.84, -2.64), V2(0.84, -2.0), V2(0.80, -1.94), V2(0.74, -1.94), V2(0.74, -1.70), V2(0.66, -1.55), V2(0.54, -1.05), V2(0.52, -0.62), V2(0.62, -0.58), V2(0.62, -0.40), V2(0.40, -0.36), V2(0.24, -0.30), V2(0, -0.30)];
      const noseCase = mech.lathe(NP, { mat: M.castDark, segs: 64, smooth: 25 });
      noseCase.rotation.z = -Math.PI / 2;
      view.scene.add(noseCase);
      const thrustRing = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.05, 14, 48), M.brass.clone());
      thrustRing.rotation.y = Math.PI / 2; thrustRing.position.x = -0.48;
      view.scene.add(thrustRing);
      for (let b = 0; b < 8; b++) {
        const a = (b * Math.PI * 2) / 8;
        const bolt = mech.bolt(0.025, 0, M.chrome);
        bolt.rotation.z = -Math.PI / 2;
        bolt.position.set(-0.40, Math.cos(a) * 0.52, Math.sin(a) * 0.52);
        view.scene.add(bolt);
      }

      // Radial (top) and axial (flange face) accelerometers
      const sRad = mech.accelerometer(1.0, M.anodizedCyan);
      sRad.position.set(-2.3, 0.84, 0);
      const sAx = mech.accelerometer(1.0, M.alertAmber);
      sAx.rotation.z = Math.PI / 2; sAx.position.set(-2.70, 0.42, 0.40);
      view.scene.add(sRad, sAx);

      // Rotating assembly: shaft flange + 3-blade constant-pitch propeller
      const propRoot = new THREE.Group();
      view.scene.add(propRoot);
      const shaft = mech.cylX(0.20, 0.5, M.journal, 32); shaft.position.x = -0.32;
      const flange = mech.cylX(0.46, 0.07, M.steel, 48); flange.position.x = -0.10;
      propRoot.add(shaft, flange);
      const prop = mech.propeller({ len: 2.25, hubR: 0.40, n: 3, spinnerLen: 0.95 });
      prop.group.position.x = 0.16;
      propRoot.add(prop.group);
      const bladeWraps = prop.blades;

      // fault props on blade #1: unbalance mass on the root, crack band at mid-span
      const faultMass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), M.faultRed);
      faultMass.position.set(0, 0.42, 0); faultMass.visible = false;
      const crackBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.12), M.faultRed);
      crackBand.position.set(0, 1.25, 0); crackBand.visible = false;
      bladeWraps[0].add(faultMass, crackBand);

      // Slipstream: swirling streaks convected aft through the disc
      const slipRings = [];
      const streakMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 90; i++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), streakMat.clone());
        m.rotation.z = Math.PI / 2;
        m.userData = { a0: (i * 2.399) % (Math.PI * 2), rr: 0.55 + ((i * 0.618) % 1) * 1.75, ph: (i * 0.137) % 1 };
        view.scene.add(m);
        slipRings.push(m);
      }

      // Thrust / axial-vibration arrow ahead of the spinner
      const axialArrow = new THREE.Group();
      const arShaft = mech.cylX(0.045, 0.7, M.faultRed, 12); arShaft.position.x = 0.35;
      const arHead = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 18), M.faultRed);
      arHead.rotation.z = -Math.PI / 2; arHead.position.x = 0.85;
      axialArrow.add(arShaft, arHead);
      axialArrow.position.set(1.45, 0, 0);
      axialArrow.visible = false;
      view.scene.add(axialArrow);

      this.view = view;
      this.parts = { propRoot, bladeWraps, faultMass, crackBand, thrustRing, axialArrow, slipRings, prop };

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
        const dt = this.lastT === undefined || this.lastT === null ? 0 : Math.max(0, Math.min(0.05, t - this.lastT));
        this.lastT = t;
        this.ang = (this.ang || 0) + (1.1 + ((this.engRpm / this.ratio) / 2500) * 1.6) * dt;
        const ang = this.ang;
        p.prop.group.rotation.x = ang;
        p.propRoot.rotation.set(0, 0, 0);
        // blade #1 pitch-angle error about its own span axis (grows with torque)
        p.bladeWraps[0].rotation.y = fault === 'pitch' ? 0.10 + 0.22 * load : 0;
        p.bladeWraps[0].rotation.z = fault === 'crack' ? Math.sin(ang * 7) * 0.035 : 0;
        p.bladeWraps[1].rotation.y = 0; p.bladeWraps[2].rotation.y = 0;
        p.faultMass.visible = (fault === 'mass');
        p.crackBand.visible = (fault === 'crack');
        p.thrustRing.material.color.setHex(fault === 'thrust' ? 0xef4444 : 0xe0ae4c);
        p.thrustRing.material.emissive.setHex(fault === 'thrust' ? 0x991b1b : 0x000000);

        // rigid-body response of the rotor (exaggerated)
        let px = 0, py = 0, pz = 0, wob = 0;
        const blade1 = ang;                                   // angular position of blade #1
        if (fault === 'mass') { py = Math.cos(blade1) * 0.05 * rpmScale; pz = Math.sin(blade1) * 0.05 * rpmScale; }
        else if (fault === 'pitch') { px = Math.sin(blade1) * (0.02 + 0.07 * load); wob = 0.03 * load; }
        else if (fault === 'hub') { py = Math.cos(blade1) * 0.03; pz = Math.sin(blade1) * 0.03; wob = 0.05; }
        else if (fault === 'thrust') { px = Math.sin(ang * 11) * 0.012 * (0.4 + load); }
        p.propRoot.position.set(px, py, pz);
        // disc wobble: axis precesses once per revolution (shaft bend / aerodynamic moment)
        p.propRoot.rotation.y = wob * Math.sin(blade1);
        p.propRoot.rotation.z = wob * Math.cos(blade1);

        p.axialArrow.visible = (fault === 'pitch' || fault === 'thrust');
        if (p.axialArrow.visible) { p.axialArrow.position.x = 1.45 + px * 3; p.axialArrow.scale.setScalar(0.8 + load * 0.5); }

        // slipstream streaks: axial speed ∝ √thrust, swirl in the rotation direction, contraction aft
        const vAx = 0.6 + 1.6 * Math.sqrt(load);
        p.slipRings.forEach((m) => {
          const u = (m.userData.ph + t * vAx * 0.28) % 1;
          const x = 0.9 - u * 4.2;
          const contract = x < 0.2 ? 0.82 + 0.18 * Math.exp((x - 0.2) * 0.8) : 1;
          const r = m.userData.rr * contract;
          const a = m.userData.a0 + ang * 0.15 + (0.9 - x) * 0.35;
          m.position.set(x, Math.cos(a) * r, Math.sin(a) * r);
          m.material.opacity = Math.sin(u * Math.PI) * (0.10 + load * 0.35);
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
