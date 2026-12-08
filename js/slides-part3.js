/* ==========================================================================
   js/slides-part3.js — Slides 9 to 12 (3D WebGL PBR Edition)
   9. 3D Aviation 3-Blade Variable-Pitch Propeller & Thrust Bearing Lab
   10. 3D Auxiliaries: Titanium Turbocharger, Cavitation Pump & Belt/Alternator
   11. Master Diagnostic Matrix (29 Complete Powertrain Faults)
   12. 3D Full Powertrain Sensor Placement Blueprint + Workflow + Case Studies
   ========================================================================== */
(function (global) {
  'use strict';

  const Slides = (global.VibSlides = global.VibSlides || {});

  /* ========================================================================
     SLIDE 9: 3D AVIATION 3-BLADE PROPELLER & THRUST SYSTEM LAB
     ======================================================================== */
  Slides.slide9 = {
    engRpm: 4400,
    ratio: 2.2,
    load: 0.75,
    fault: 'pitch',
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [3.4, 1.5, 4.8], target: [0.3, 0, 0], fov: 36, gridY: -2.45 });
      const M = Vib3D.mats();

      // Gearbox nose + Thrust bearing housing on left (-X)
      const noseHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 1.35, 28), M.castIron);
      noseHousing.rotation.z = Math.PI / 2;
      noseHousing.position.x = -1.65;
      view.scene.add(noseHousing);

      const thrustRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.10, 14, 32), M.brass.clone());
      thrustRing.rotation.y = Math.PI / 2;
      thrustRing.position.x = -1.0;
      view.scene.add(thrustRing);

      // Mounted Radial & Axial IEPE Sensors on thrust housing!
      const sRad = Vib3D.geo.createAccelerometer(0.85, M.anodizedCyan);
      sRad.position.set(-1.35, 0.68, 0);
      view.scene.add(sRad);

      const sAx = Vib3D.geo.createAccelerometer(0.85, M.alertAmber);
      sAx.rotation.z = -Math.PI / 2;
      sAx.position.set(-0.92, -0.45, 0.32);
      view.scene.add(sAx);

      // Rotating propeller assembly (shaft + spinner + 3 sculpted twisted blades)
      const propRoot = new THREE.Group();
      view.scene.add(propRoot);

      const propShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 2.0, 24), M.chrome);
      propShaft.rotation.z = Math.PI / 2;
      propShaft.position.x = -0.5;
      propRoot.add(propShaft);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 32), M.darkSteel);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = 0.52;
      propRoot.add(hub);

      const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.18, 32), M.aluminum);
      spinner.rotation.z = -Math.PI / 2;
      spinner.position.x = 1.32;
      propRoot.add(spinner);

      const bladeWraps = [];
      let faultMass = null;
      let crackBand = null;

      for (let b = 0; b < 3; b++) {
        const arm = new THREE.Group();
        arm.position.x = 0.58;
        arm.rotation.x = (b * Math.PI * 2) / 3;

        const blade = Vib3D.geo.createPropBlade(2.25);
        blade.rotation.y = Math.PI / 2;
        arm.add(blade);

        if (b === 0) {
          // Unbalance mass bolt on Blade 1
          faultMass = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), M.faultRed);
          faultMass.position.set(0, 1.55, 0.08);
          faultMass.visible = false;
          blade.add(faultMass);

          // Structural crack band on Blade 1
          crackBand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.14), M.faultRed);
          crackBand.position.set(0, 1.15, 0);
          crackBand.visible = false;
          blade.add(crackBand);
        }

        propRoot.add(arm);
        bladeWraps.push(blade);
      }

      // Axial thrust pulsation arrow ring
      const axialArrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 16), M.faultRed);
      axialArrow.rotation.z = -Math.PI / 2;
      axialArrow.position.set(2.35, 0, 0);
      axialArrow.visible = false;
      view.scene.add(axialArrow);

      this.view = view;
      this.parts = { propRoot, bladeWraps, faultMass, crackBand, thrustRing, axialArrow };

      // ---- CONTROLS ----
      const slRpm = document.getElementById('s9-rpm');
      const slRat = document.getElementById('s9-ratio');
      const slLoad = document.getElementById('s9-load');
      const upd = () => {
        if (slRpm) { this.engRpm = parseInt(slRpm.value, 10); const o = document.getElementById('s9-rpm-out'); if (o) o.textContent = this.engRpm + ' RPM'; }
        if (slRat) { this.ratio = parseFloat(slRat.value); const o = document.getElementById('s9-ratio-out'); if (o) o.textContent = 'i = ' + this.ratio.toFixed(2); }
        if (slLoad) { this.load = parseFloat(slLoad.value); const o = document.getElementById('s9-load-out'); if (o) o.textContent = Math.round(this.load * 100) + '% Tork'; }
        const fp = (this.engRpm / this.ratio) / 60;
        const meta = document.getElementById('s9-meta');
        if (meta) {
          meta.innerHTML =
            '<span>Pervane: ' + Math.round(this.engRpm / this.ratio) + ' RPM</span>' +
            '<span class="text-cyan">1X f<sub>p</sub> = ' + fp.toFixed(1) + ' Hz</span>' +
            '<span class="text-amber">BPF (3 pal) = ' + (3 * fp).toFixed(1) + ' Hz</span>';
        }
      };
      [slRpm, slRat, slLoad].forEach(el => { if (el) el.addEventListener('input', upd); });
      upd();

      const notes = {
        mass:   'Statik / Dinamik Kütle Dengesizliği: 1X f_p RADYAL yönde baskındır, RPM² ile büyür, ancak GAZ/TORK YÜKÜNDEN BAĞIMSIZDIR! Dinamik balans (faz + genlik vektör yöntemi) ile düzeltilir.',
        pitch:  'Aerodinamik Hatve Farkı (Blade Pitch / Track Error): Pallerden birinin açısı farklı olduğunda itki dengesizleşir → 1X f_p EKSENEL (Axial) yönde fırlar ve GAZ/TORK SÜRGÜSÜNÜ ARTIRDIKÇA hızla büyür! (Kütle balansından en kesin ayrım testi!)',
        bpf:    'Pal Geçiş Frekansı (BPF = 3×f_p): Pal uçlarının kaporta/gövde önünden geçerken yarattığı aerodinamik basınç darbesi. Pal geometrisi bozulması veya kaporta mesafesi azalmasında BPF ve 2×BPF yükselir.',
        crack:  'Pal Çatlağı / Delaminasyon / FOD / Buzlanma: Kütle kaybı veya buz birikmesi ani 1X f_p sıçraması + faz kayması yaratır. Yapısal çatlakta pal rijitliği düştüğü için pal eğilme doğal frekansı aşağı kayar ve 2X f_p artar.',
        hub:    'Pervane Göbeği (Hub) Boşluğu / Şaft Eğilmesi: 1X f_p ve 2X f_p hem radyal hem eksenel yönde yükselir; hızlanma/yavaşlamada faz açısı kararsız biçimde gezer (phase wander).',
        thrust: 'İtki (Thrust) Rulmanı Hasarı: Pervanenin tüm çekme kuvvetini karşılayan eksenel rulmanda hasar başladığında EKSENEL sensörün Zarf (Envelope) spektrumunda BPFO/BPFI belirir.'
      };

      document.querySelectorAll('[data-s9-fault]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.fault = btn.getAttribute('data-s9-fault');
          document.querySelectorAll('[data-s9-fault]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s9-note');
          if (el) el.textContent = notes[this.fault] || '';
        });
      });
    },
    render: function (t) {
      const fp = (this.engRpm / this.ratio) / 60;
      const bpf = 3 * fp;
      const rpmScale = Math.pow((this.engRpm / this.ratio) / 2000, 2);
      const load = this.load;
      const fault = this.fault;
      const theme = VibPlots.theme();

      // ---- 1. ANIMATE 3D PROPELLER ----
      if (this.view && this.parts) {
        const p = this.parts;
        const ang = t * (2.0 + (this.engRpm / 5500) * 2.8);
        p.propRoot.rotation.x = ang;

        // Visible pitch angle & blade track tilt for 'pitch' mode!
        p.bladeWraps[0].rotation.y = Math.PI / 2 + (fault === 'pitch' ? 0.45 * load : 0);
        p.bladeWraps[0].rotation.z = fault === 'pitch' ? -0.16 * load : (fault === 'crack' ? Math.sin(ang * 2) * 0.10 : 0);

        p.faultMass.visible = (fault === 'mass');
        p.crackBand.visible = (fault === 'crack');
        p.thrustRing.material.color.setHex(fault === 'thrust' ? 0xef4444 : 0xd9a74a);
        p.thrustRing.material.emissive.setHex(fault === 'thrust' ? 0x991b1b : 0x000000);

        // Physical radial vs axial shaft vibration
        let px = 0, py = 0, pz = 0;
        if (fault === 'mass') {
          py = Math.cos(ang) * 0.14 * rpmScale;
          pz = Math.sin(ang) * 0.14 * rpmScale;
        } else if (fault === 'pitch') {
          px = Math.sin(ang) * (0.06 + 0.18 * load);
        } else if (fault === 'hub') {
          px = Math.sin(ang) * 0.08;
          py = Math.cos(ang) * 0.10;
          pz = Math.sin(ang) * 0.10;
        } else if (fault === 'thrust') {
          px = Math.sin(ang * 4.2) * 0.05 * load;
        }
        p.propRoot.position.set(px, py, pz);

        p.axialArrow.visible = (fault === 'pitch' || fault === 'thrust');
        if (p.axialArrow.visible) {
          p.axialArrow.position.x = 2.25 + px * 2.2;
        }

        Vib3D.mount('three-s9', this.view);
      }

      // ---- 2. RADIAL & AXIAL SPECTRA ----
      const N = 1024;
      const fs = 1024;
      const radSig = new Float64Array(N);
      const axSig = new Float64Array(N);
      const rand = VibDSP.prng(909);
      const ph = t * 1.6;

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let r = 0.25 * Math.sin(2 * Math.PI * fp * ti + ph) + 0.18 * Math.sin(2 * Math.PI * bpf * ti);
        let a = 0.18 * Math.sin(2 * Math.PI * fp * ti + ph) + 0.22 * Math.sin(2 * Math.PI * bpf * ti);

        if (fault === 'mass') {
          r += 2.2 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph);
          a += 0.22 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph);
        } else if (fault === 'pitch') {
          a += 2.7 * load * Math.max(0.45, rpmScale) * Math.sin(2 * Math.PI * fp * ti + ph);
          r += 0.65 * load * Math.sin(2 * Math.PI * fp * ti + ph);
        } else if (fault === 'bpf') {
          a += 2.0 * load * Math.sin(2 * Math.PI * bpf * ti + ph) + 0.85 * load * Math.sin(4 * Math.PI * bpf * ti);
          r += 1.15 * load * Math.sin(2 * Math.PI * bpf * ti + ph);
        } else if (fault === 'crack') {
          r += 1.75 * rpmScale * Math.sin(2 * Math.PI * fp * ti + ph + 1.1) + 0.95 * Math.sin(4 * Math.PI * fp * ti);
          a += 0.95 * load * Math.sin(2 * Math.PI * fp * ti + ph) + 0.75 * Math.sin(2 * Math.PI * (fp * 4.4) * ti);
        } else if (fault === 'hub') {
          r += 1.4 * Math.sin(2 * Math.PI * fp * ti + ph) + 1.25 * Math.sin(4 * Math.PI * fp * ti) + 0.6 * Math.sin(6 * Math.PI * fp * ti);
          a += 1.3 * Math.sin(2 * Math.PI * fp * ti + ph) + 1.1 * Math.sin(4 * Math.PI * fp * ti);
        } else if (fault === 'thrust') {
          const bpfo = 4.2 * fp;
          a += 1.55 * load * Math.sin(2 * Math.PI * bpfo * ti) + 0.95 * load * Math.sin(4 * Math.PI * bpfo * ti) + 0.5 * Math.sin(6 * Math.PI * bpfo * ti);
          r += 0.35 * Math.sin(2 * Math.PI * bpfo * ti);
        }

        radSig[i] = r + 0.08 * VibDSP.gauss(rand);
        axSig[i] = a + 0.08 * VibDSP.gauss(rand);
      }

      const radSpec = VibDSP.spectrum(radSig, fs);
      const axSpec = VibDSP.spectrum(axSig, fs);

      const maxF = fault === 'thrust' ? fp * 11 : fp * 6.5;
      const commonMarkers = [
        { freq: fp, label: '1X fp', color: (fault === 'mass' || fault === 'pitch' || fault === 'crack') ? theme.red : theme.cyan },
        { freq: 2 * fp, label: '2X fp', color: (fault === 'hub' || fault === 'crack') ? theme.amber : theme.muted },
        { freq: bpf, label: 'BPF (3X)', color: fault === 'bpf' ? theme.red : theme.green }
      ];
      if (fault === 'thrust') commonMarkers.push({ freq: 4.2 * fp, label: 'İtki Rulm. BPFO', color: theme.red });

      VibPlots.drawSpectrum(document.getElementById('cv-s9-rad'), radSpec.freqs, radSpec.mags, {
        title: 'RADYAL Sensör Spektrumu (Yatay / Dikey — Kütle Dengesizliğine Duyarlı)',
        fMax: maxF, yMax: 3.4, xUnit: 'Hz',
        color: theme.cyan, fillColor: theme.cyanFill,
        markers: commonMarkers, badge: 'Radyal RMS: ' + radSpec.stats.rms.toFixed(2)
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s9-ax'), axSpec.freqs, axSpec.mags, {
        title: 'EKSENEL (Axial) Sensör Spektrumu — Hatve Hatası & İtki Rulmanı',
        fMax: maxF, yMax: 3.4, xUnit: 'Hz',
        color: theme.amber, fillColor: theme.amberFill,
        markers: commonMarkers, badge: 'Eksenel RMS: ' + axSpec.stats.rms.toFixed(2),
        badgeColor: axSpec.stats.rms > radSpec.stats.rms * 1.15 ? theme.red : theme.amber
      });
    }
  };

  /* ========================================================================
     SLIDE 10: 3D AUXILIARIES — TURBOCHARGER, CAVITATION PUMP, BELT/ALTERNATOR
     ======================================================================== */
  Slides.slide10 = {
    mode: 'turbo_whirl',
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [2.1, 1.4, 4.4], target: [0, 0, 0], fov: 36, gridY: -1.8 });
      const M = Vib3D.mats();

      // ---- GROUP A: TURBOCHARGER COMPRESSOR WHEEL ----
      const turboGrp = new THREE.Group();
      const volute = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.24, 16, 40), M.aluminum);
      volute.position.z = -0.18;
      turboGrp.add(volute);

      const impellerWrap = new THREE.Group();
      const impeller = Vib3D.geo.createImpeller(1.18, 12, M.titanium);
      impellerWrap.add(impeller);
      const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.8, 20), M.chrome);
      tShaft.rotation.x = Math.PI / 2;
      tShaft.position.z = -0.8;
      impellerWrap.add(tShaft);
      turboGrp.add(impellerWrap);

      const surgeRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.06, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      turboGrp.add(surgeRing);
      view.scene.add(turboGrp);

      // ---- GROUP B: CENTRIFUGAL PUMP + 3D CAVITATION BUBBLES ----
      const pumpGrp = new THREE.Group();
      pumpGrp.visible = false;
      const pumpCase = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.22, 16, 36), M.anodizedCyan);
      pumpGrp.add(pumpCase);
      const pumpWheel = Vib3D.geo.createImpeller(1.15, 6, M.brass);
      pumpGrp.add(pumpWheel);
      const bubbles = [];
      for (let i = 0; i < 24; i++) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.08 + (i % 3) * 0.04, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.78 })
        );
        pumpGrp.add(b);
        bubbles.push(b);
      }
      view.scene.add(pumpGrp);

      // ---- GROUP C: BELT & ALTERNATOR PULLEYS ----
      const beltGrp = new THREE.Group();
      beltGrp.visible = false;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.32, 28), M.steel);
      p1.rotation.x = Math.PI / 2; p1.position.x = -1.25;
      const p1m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.36), M.anodizedCyan);
      p1.add(p1m);

      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 28), M.aluminum);
      p2.rotation.x = Math.PI / 2; p2.position.x = 1.25;
      const p2m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.36), M.alertAmber);
      p2.add(p2m);

      const beltTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.24), M.rubber);
      beltTop.position.set(0, 0.72, 0); beltTop.rotation.z = -0.12;
      const beltBot = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.24), M.rubber);
      beltBot.position.set(0, -0.72, 0); beltBot.rotation.z = 0.12;
      beltGrp.add(p1, p2, beltTop, beltBot);
      view.scene.add(beltGrp);

      this.view = view;
      this.parts = { turboGrp, impellerWrap, impeller, surgeRing, pumpGrp, pumpWheel, bubbles, beltGrp, p1, p2, beltTop, beltBot };

      const notes = {
        turbo_unbal: 'Turboşarj Balanssızlığı: 60.000–150.000 RPM (1.000–2.500 Hz) aralığında döner! Motor 1X\'inden 20–40 kat yüksek frekansta keskin 1X_turbo piki verir. Yüksek bant genişlikli saplama (stud) montajlı sensör şarttır.',
        turbo_whirl: 'Turboşarj Yağ Girdabı (Sub-synchronous Oil Whirl): Tam yüzer (full-floating) kaymalı yatakta 0.42X–0.48X_turbo frekansında (ve bazen iç/dış yağ filmi 0.2X–0.3X) çok tehlikeli alt-senkron titreşim.',
        turbo_surge: 'Kompresör Surge / Stall: Hava akışının kompresörde ters dönmesiyle 5–25 Hz aralığında şiddetli düşük frekanslı eksenel darbe ve geniş bantlı aerodinamik gürültü oluşur.',
        pump_cav:    'Yağ / Yakıt / Soğutma Pompası Kavitasyonu: Emme hattı basıncı buharlaşma basıncının altına düşerse mikro kabarcıklar çökerek yüksek frekansta (2–20 kHz) rastgele darbeler üretir → Spektrumda "gürültü halısının kalkması" (raised broadband noise floor) + kanat geçiş frekansı (VPF).',
        belt_alt:    'Alternatör & Kayış/Dişli Tahrik: Kayış ekseni kaçıklığı ve aşınmada kayış geçiş frekansı f_belt = (π·D·f_r)/L ve harmonikleri; alternatör elektriksel/stator arızasında 2×f_elec (ve kutup geçiş frekansı) görülür.'
      };
      document.querySelectorAll('[data-s10-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.mode = btn.getAttribute('data-s10-mode');
          document.querySelectorAll('[data-s10-mode]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s10-note');
          if (el) el.textContent = notes[this.mode] || '';
        });
      });
    },
    render: function (t) {
      const mode = this.mode;
      const theme = VibPlots.theme();

      // ---- 1. ANIMATE 3D AUXILIARY ----
      if (this.view && this.parts) {
        const p = this.parts;
        const isPump = mode === 'pump_cav';
        const isBelt = mode === 'belt_alt';
        p.turboGrp.visible = !isPump && !isBelt;
        p.pumpGrp.visible = isPump;
        p.beltGrp.visible = isBelt;

        if (p.turboGrp.visible) {
          p.impeller.rotation.z = -t * 9.5;
          if (mode === 'turbo_whirl') {
            p.impellerWrap.position.set(Math.cos(t * 4.2) * 0.22, Math.sin(t * 4.2) * 0.22, 0);
          } else if (mode === 'turbo_unbal') {
            p.impellerWrap.position.set(Math.cos(t * 9.5) * 0.14, Math.sin(t * 9.5) * 0.14, 0);
          } else {
            p.impellerWrap.position.set(0, 0, Math.sin(t * 14) * 0.18);
          }
          if (mode === 'turbo_surge') {
            const prog = (t * 2.2) % 1;
            p.surgeRing.position.z = -0.3 + prog * 1.4;
            p.surgeRing.scale.setScalar(0.5 + prog * 0.9);
            p.surgeRing.material.opacity = (1 - prog) * 0.92;
          } else {
            p.surgeRing.material.opacity = 0;
          }
        } else if (isPump) {
          p.pumpWheel.rotation.z = -t * 4.5;
          p.bubbles.forEach((b, idx) => {
            const ang = idx * 1.7 + t * (2.5 + (idx % 4));
            const rad = 0.45 + ((idx * 0.17 + t * 0.8) % 0.82);
            b.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.25 + Math.sin(t * 12 + idx) * 0.15);
            b.scale.setScalar(0.5 + 0.7 * Math.abs(Math.sin(t * 14 + idx)));
          });
        } else if (isBelt) {
          p.p1.rotation.y = t * 4.0;
          p.p2.rotation.y = t * 6.2;
          const flap = Math.sin(t * 16) * 0.08;
          p.beltTop.position.y = 0.72 + flap;
          p.beltBot.position.y = -0.72 - flap;
        }

        Vib3D.mount('three-s10', this.view);
      }

      // ---- 2. SIGNALS & PLOTS ----
      const N = 1024;
      const fs = 8192;
      const sig = new Float64Array(N);
      const rand = VibDSP.prng(1010);
      const fTurbo = 1600;
      const ph = t * 1.5;

      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let val = 0.22 * Math.sin(2 * Math.PI * 100 * ti) + 0.1 * VibDSP.gauss(rand);
        if (mode === 'turbo_unbal') {
          val += 2.1 * Math.sin(2 * Math.PI * fTurbo * ti + ph) + 0.4 * Math.sin(4 * Math.PI * fTurbo * ti);
        } else if (mode === 'turbo_whirl') {
          val += 1.0 * Math.sin(2 * Math.PI * fTurbo * ti + ph) +
                 2.2 * Math.sin(2 * Math.PI * (0.44 * fTurbo) * ti + ph) +
                 0.45 * Math.sin(2 * Math.PI * (0.88 * fTurbo) * ti);
        } else if (mode === 'turbo_surge') {
          const burst = 0.5 + 0.5 * Math.sin(2 * Math.PI * 16 * ti + ph);
          val += 2.3 * Math.sin(2 * Math.PI * 16 * ti + ph) + burst * 1.15 * VibDSP.gauss(rand);
        } else if (mode === 'pump_cav') {
          val += 0.9 * Math.sin(2 * Math.PI * 320 * ti + ph) + 0.5 * Math.sin(2 * Math.PI * 640 * ti);
          val += Math.sin(2 * Math.PI * (2200 + 1400 * rand()) * ti) * (rand() > 0.45 ? 1.35 : 0.4) + 0.75 * VibDSP.gauss(rand);
        } else if (mode === 'belt_alt') {
          val += 1.1 * Math.sin(2 * Math.PI * 28 * ti + ph) +
                 0.85 * Math.sin(2 * Math.PI * 56 * ti) +
                 0.6 * Math.sin(2 * Math.PI * 84 * ti) +
                 1.45 * Math.sin(2 * Math.PI * 480 * ti);
        }
        sig[i] = val;
      }

      const spec = VibDSP.spectrum(sig, fs);
      const fMax = (mode === 'turbo_surge') ? 800 : (mode === 'belt_alt' ? 750 : 3800);
      const markers = [];
      if (mode === 'turbo_unbal') markers.push({ freq: fTurbo, label: '1X Turbo (96k RPM)', color: theme.red });
      if (mode === 'turbo_whirl') {
        markers.push({ freq: 0.44 * fTurbo, label: '0.44X OIL WHIRL!', color: theme.red });
        markers.push({ freq: fTurbo, label: '1X Turbo', color: theme.cyan });
      }
      if (mode === 'turbo_surge') markers.push({ freq: 16, label: '16 Hz SURGE DARBESİ!', color: theme.red });
      if (mode === 'pump_cav') {
        markers.push({ freq: 320, label: 'VPF (Kanat)', color: theme.cyan });
        markers.push({ freq: 2700, label: 'Kavitasyon Halısı (2–4+ kHz)', color: theme.red });
      }
      if (mode === 'belt_alt') {
        markers.push({ freq: 28, label: '1×f_belt', color: theme.amber });
        markers.push({ freq: 56, label: '2×f_belt', color: theme.amber });
        markers.push({ freq: 480, label: 'Alternatör 2×f_elec', color: theme.red });
      }

      VibPlots.drawWaveform(document.getElementById('cv-s10-time'), sig.subarray(0, mode === 'turbo_surge' ? 900 : 280), {
        title: 'Zaman Sinyali — Yardımcı Ekipman',
        xMax: ((mode === 'turbo_surge' ? 900 : 280) / fs) * 1000, xUnit: 'ms', color: theme.cyan
      });

      VibPlots.drawSpectrum(document.getElementById('cv-s10-fft'), spec.freqs, spec.mags, {
        title: 'Geniş Bant FFT Spektrumu (Yüksek Frekans Kapasiteli)',
        fMax, xUnit: 'Hz',
        color: mode === 'pump_cav' ? theme.amber : theme.cyan,
        fillColor: mode === 'pump_cav' ? theme.amberFill : theme.cyanFill,
        band: mode === 'pump_cav' ? [1800, 3800] : null,
        bandLabel: mode === 'pump_cav' ? 'Yükselen Gürültü Tabanı (Kavitasyon)' : null,
        markers
      });
    }
  };

  /* ========================================================================
     SLIDE 11: MASTER DIAGNOSTIC MATRIX (29 COMPLETE POWERTRAIN FAULTS)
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
    { sub: 'motor', tag: '0.5x', name: 'Supap Mekanizması (Boşluk, Kırık Yay, Kam)', freq: '0.5X (kam hızı) + 2–10 kHz oturma darbeleri', dir: 'Dikey (Silindir Kapağı)', method: 'Krank Açısı Senkron Zarf (Emme/Egzoz Penceresi)', tip: 'Darbeler krank açısında ateşleme TDC\'sine değil, tam olarak emme/egzoz supap kapanma açılarına kilitlidir!' },
    { sub: 'motor', tag: '2x', name: 'Burulma Titreşimi & Damper (TVD) Arızası', freq: 'Ateşleme orderı (1.5X, 2X, 3X) = f_torsional', dir: 'Burulma (Açısal)', method: 'Encoder / Dişli Manyetik Pickup (IAS)', tip: 'Gövde ivmeölçerinde zayıf kalabilir; krank açısındaki anlık hız salınımı ve dişli kutusu takırdamasıyla kesinleşir.' },
    { sub: 'motor', tag: '0.5x', name: 'Motor Takozu (Mount) Yırtılması & Gevşeklik', freq: '1X, 2X, 3X... + 0.5X, 1.5X alt-harmonikler', dir: 'Radyal / Dikey', method: 'Zaman Dalgası (Kesilmiş Sinüs) + Takoz Öncesi/Sonrası Oran', tip: 'Elastomer sertleştiğinde veya koptuğunda izolasyon bozulur; takozun gövde tarafındaki titreşim hızla artar.' },
    { sub: 'disli', tag: 'gmf', name: 'Çatlak / Kırık Diş (Lokal Diş Hasarı)', freq: 'GMF ± k·f_hatalı (geniş düz yan bantlar)', dir: 'Radyal & Teğetsel', method: 'TSA (Time Sync. Averaging) + Rezidüel Kurtosis / FM4', tip: 'Zaman dalgasında her turda 1 keskin darbe görülür; yan bant aralığı (Δf) arızanın pinyonda mı (f₁) çarkta mı (f₂) olduğunu söyler!' },
    { sub: 'disli', tag: 'gmf', name: 'Dişli Eksantrikliği / Salgı / Aşırı Boşluk', freq: 'GMF ± 1·f_hatalı (±2·f_hatalı) + f_hatalı', dir: 'Radyal', method: 'Yüksek Çözünürlüklü Zoom-FFT', tip: 'Kırık diş gibi geniş yan bant ailesi değil, GMF\'nin hemen yanında 1–2 güçlü simetrik yan bant üretir.' },
    { sub: 'disli', tag: 'gmf', name: 'Üniform Diş Aşınması / Yüzey Pittingi', freq: '2×GMF ve 3×GMF yükselir + Dişli Doğal Frekansı', dir: 'Radyal', method: 'FFT Trend İzleme (2×GMF / 1×GMF oranı)', tip: '1×GMF normal kalırken 2×GMF ve 3×GMF\'nin hızla büyümesi involüt diş profilinin aşındığını gösterir.' },
    { sub: 'disli', tag: 'axial', name: 'Dişli Eksen Kaçıklığı (Gear Misalignment)', freq: '2×GMF baskın + Yüksek Eksenel 1X & 2X', dir: 'Eksenel + Radyal', method: 'Eksenel/Radyal FFT + 180° Faz Testi', tip: 'Paralel kaçıklık radyal 2X, açısal kaçıklık yüksek eksenel 1X–2X ve kaplin karşısında 180° faz farkı verir.' },
    { sub: 'disli', tag: 'gmf', name: 'Avcı Diş Frekansı (Hunting Tooth — f_HT)', freq: 'f_HT = GMF·gcd(Z₁,Z₂)/(Z₁·Z₂) (çok düşük Hz)', dir: 'Radyal', method: 'Uzun Süreli Zaman Dalgası / Vuru (Beat) Analizi', tip: 'Hem pinyonda hem çarkta aynı anda lokal hasar varsa iki hasarlı diş buluştuğunda periyodik vuruş oluşur.' },
    { sub: 'disli', tag: 'hf', name: 'Gear Hammer / Boşluk Takırtısı (Tork Terslenmesi)', freq: 'Ateşleme frekansında (f_fire) geniş bant darbe treni', dir: 'Radyal / Gövde', method: 'Zarf Analizi + Yük Artırma Testi', tip: 'Rölantide/düşük yükte çok gürültülüdür; gaz açılıp sürekli tork binince ANİDEN KESİLİR (gerçek diş hasarında yükle artar!).' },
    { sub: 'rulman', tag: 'env', name: 'Rulman Dış Bilezik Hasarı (BPFO)', freq: 'BPFO ve 2×, 3× katları (yan bantsız)', dir: 'Radyal (Yük Bölgesi)', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'Dış bilezik sabit olduğu için hasar hep yük bölgesindedir → temiz BPFO harmonikleri, 1X yan bandı YOKTUR.' },
    { sub: 'rulman', tag: 'env', name: 'Rulman İç Bilezik Hasarı (BPFI)', freq: 'BPFI ± k·f_r (1X yan bantlı!)', dir: 'Radyal', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'İç bilezik döndüğünden hasar her turda yük bölgesine girip çıkar → BPFI etrafında belirgin ±1X yan bantları!' },
    { sub: 'rulman', tag: 'env', name: 'Yuvarlanma Elemanı / Bilya Hasarı (BSF)', freq: '2×BSF ± FTF yan bantları', dir: 'Radyal', method: 'Hilbert Zarf (Envelope) Spektrumu', tip: 'Bilya her kendi dönüşünde hem iç hem dış bileziğe çarptığı için genellikle 2×BSF, 1×BSF\'den daha güçlüdür.' },
    { sub: 'rulman', tag: 'env', name: 'Rulman Kafes Hasarı (FTF)', freq: 'FTF (~0.38–0.44X) + BPFO/BSF etrafında ±FTF', dir: 'Radyal', method: 'Zarf Analizi + Oil Whirl Ayrımı', tip: 'Genellikle tek başına değil, ileri evre bilya/bilezik hasarının yanında yan bant olarak belirir.' },
    { sub: 'pervane', tag: '1x', name: 'Pervane Kütle Dengesizliği (Statik/Dinamik)', freq: '1X f_p (Pervane devri)', dir: 'Radyal (Yatay/Dikey)', method: 'Pervane Takometreli 1X Genlik + Faz Balansı', tip: 'RPM² ile büyür, GAZ/TORK DEĞİŞİMİNDEN BAĞIMSIZDIR. Motor 1X\'inden redüksiyon oranı kadar düşük frekanstadır.' },
    { sub: 'pervane', tag: 'axial', name: 'Aerodinamik Pal Hatve Farkı (Pitch / Track Error)', freq: '1X f_p (EKSENEL baskın!)', dir: 'Eksenel (Axial)', method: 'Eksenel Sensör + Yük/Gaz Duyarlılık Testi', tip: 'Kütle balansından kesin farkı: Eksenel yönde baskındır ve gaz/tork arttıkça 1X f_p genliği hızla büyür!' },
    { sub: 'pervane', tag: '1x', name: 'Pal Geçiş Etkileşimi (BPF = N_pal × f_p)', freq: 'BPF (3 palli: 3×f_p) ve 2×BPF', dir: 'Eksenel & Radyal', method: 'Order Analizi (Pervane Senkron)', tip: 'Pal ucu ile gövde/kaporta aerodinamik etkileşimi veya pal geometrisi bozulmalarında yükselir.' },
    { sub: 'pervane', tag: '1x', name: 'Pal Çatlağı / Delaminasyon / FOD / Buzlanma', freq: 'Ani 1X f_p & Faz Kayması + 2X f_p', dir: 'Radyal & Eksenel', method: 'Sürekli 1X Faz-Genlik Trendi + Modal Test', tip: 'Buzlanma/FOD anlık balans ve faz sıçraması yapar; yapısal çatlak pal eğilme doğal frekansını düşürür.' },
    { sub: 'pervane', tag: 'axial', name: 'Pervane Göbeği Boşluğu & İtki (Thrust) Rulmanı', freq: '1X, 2X f_p (faz gezmesi) veya Eksenel BPFO/BPFI', dir: 'Eksenel + Radyal', method: 'Faz Kararlılığı + Eksenel Zarf Analizi', tip: 'Hub gevşekliğinde faz açısı sabit durmaz; itki rulmanı hasarı eksenel sensörün zarfında erken yakalanır.' },
    { sub: 'yardimci', tag: 'hf', name: 'Turboşarj Balanssızlığı / Oil Whirl / Sürtünme', freq: '1X_turbo (1–2.5 kHz) veya 0.43X_turbo', dir: 'Radyal (Turbo Gövdesi)', method: 'Yüksek Frekanslı Stud İvmeölçer (>10 kHz)', tip: 'Çok yüksek devri nedeniyle mıknatıslı sensörle ölçülemez; saplama montaj şarttır.' },
    { sub: 'yardimci', tag: 'hf', name: 'Turbo Surge / Pompa Kavitasyonu / Alternatör', freq: 'Surge: 5–25 Hz | Kavitasyon: 2–20 kHz halı | Alt.: 2×f_elec', dir: 'Eksenel / Radyal', method: 'Geniş Bant FFT + Gürültü Tabanı Trendi', tip: 'Kavitasyon belirli bir pik yerine yüksek frekansta tüm gürültü tabanını (halıyı) yukarı kaldırır.' }
  ];

  Slides.slide11 = {
    subFilter: 'all',
    tagFilter: 'all',
    query: '',
    init: function () {
      document.querySelectorAll('[data-s11-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.subFilter = btn.getAttribute('data-s11-sub');
          document.querySelectorAll('[data-s11-sub]').forEach(b => b.classList.toggle('active', b === btn));
          this.renderTable();
        });
      });
      document.querySelectorAll('[data-s11-tag]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.tagFilter = btn.getAttribute('data-s11-tag');
          document.querySelectorAll('[data-s11-tag]').forEach(b => b.classList.toggle('active', b === btn));
          this.renderTable();
        });
      });
      const inp = document.getElementById('s11-search');
      if (inp) {
        inp.addEventListener('input', () => {
          this.query = inp.value.trim().toLowerCase();
          this.renderTable();
        });
      }
      this.renderTable();
    },
    renderTable: function () {
      const tbody = document.getElementById('s11-tbody');
      const countEl = document.getElementById('s11-count');
      if (!tbody) return;
      const subNames = { motor: 'Pistonlu Motor', disli: 'Dişli Kutusu', rulman: 'Rulman', pervane: 'Pervane', yardimci: 'Yardımcı' };
      const subBadge = { motor: 'badge-cyan', disli: 'badge-amber', rulman: 'badge-red', pervane: 'badge-green', yardimci: 'badge-purple' };

      const rows = FAULT_DB.filter(item => {
        if (this.subFilter !== 'all' && item.sub !== this.subFilter) return false;
        if (this.tagFilter !== 'all' && item.tag !== this.tagFilter) return false;
        if (this.query) {
          const hay = (item.name + ' ' + item.freq + ' ' + item.method + ' ' + item.tip).toLowerCase();
          if (!hay.includes(this.query)) return false;
        }
        return true;
      });
      if (countEl) countEl.textContent = rows.length + ' / ' + FAULT_DB.length + ' arıza';

      tbody.innerHTML = rows.map(r =>
        '<tr>' +
          '<td><span class="mini-badge ' + subBadge[r.sub] + '">' + subNames[r.sub] + '</span></td>' +
          '<td class="fw-bold">' + r.name + '</td>' +
          '<td class="mono text-cyan">' + r.freq + '</td>' +
          '<td>' + r.dir + '</td>' +
          '<td>' + r.method + '</td>' +
          '<td class="tip-cell">' + r.tip + '</td>' +
        '</tr>'
      ).join('');
    },
    render: function () {}
  };

  /* ========================================================================
     SLIDE 12: 3D POWERTRAIN SENSOR PLACEMENT MAP + WORKFLOW + CASE STUDIES
     ======================================================================== */
  const SENSORS = [
    {
      id: 'S1', pos: [-1.85, 1.05, 0.25], label: 'S1: Silindir Bloğu / Kapak',
      axis: 'Radyal (Yatay) + Dikey', mount: 'Saplama (Stud — M6/10-32) · Bant: 15–20 kHz',
      targets: 'Detonasyon/Vuruntu (5–15 kHz), Piston Slap (1–8 kHz), Supap Oturma Darbeleri (0.5X).',
      note: 'Yüksek frekanslı darbe sinyalleri için mıknatıs veya yapışkan ped zayıflatma yapar; mutlaka saplama (stud) montaj yapılmalıdır.'
    },
    {
      id: 'S2', pos: [-1.65, -0.45, 0.85], label: 'S2: Ana Yatak / Karter Yanı',
      axis: 'Triaxial (X, Y, Z)', mount: 'Saplama veya İnce Epoksi · Bant: 5–10 kHz',
      targets: 'Krank/Biyel Balanssızlığı (1X), Tekleme (0.5X), Kaymalı Yatak Boşluğu & Oil Whirl (0.43X).',
      note: 'Yatak kepine en yakın rijit gövde yüzeyi seçilmelidir; ince kapak sacı üzerine takılmamalıdır.'
    },
    {
      id: 'S3', pos: [-0.25, -0.35, 0.72], label: 'S3: Krank Takometre / Encoder (IAS)',
      axis: 'Açısal Faz (1/rev + Dişli 60-2)', mount: 'Optik / Hall / Endüktif Pickup',
      targets: 'Faz referansı, Order takibi, Tekleme (IAS), Burulma Titreşimi & TVD Damper Arızası.',
      note: 'Takometre olmadan Order Analizi, TSA (dişli ortalama) ve dinamik balans (faz açısı) yapılamaz!'
    },
    {
      id: 'S4', pos: [0.85, 1.25, 0.15], label: 'S4: Redüksiyon Dişli Kutusu (PSRU)',
      axis: 'Triaxial (Radyal + Eksenel)', mount: 'Saplama (Stud) · Bant: 20 kHz',
      targets: 'GMF ve Yan Bantları (Çatlak diş, eksantriklik, aşınma), Dişli Kutusu Rulmanları (BPFO/BPFI zarf), Gear Hammer.',
      note: 'Giriş ve çıkış rulman yataklarına en yakın yük taşıyan gövde kaburgasına yerleştirilir.'
    },
    {
      id: 'S5', pos: [1.95, 0.85, 0.25], label: 'S5: Pervane İtki (Thrust) Yatağı',
      axis: 'Eksenel (Z) + Radyal (Y)', mount: 'Saplama / Rijit Flanj · Bant: 10 kHz',
      targets: 'Pervane Kütle Balansı (1X f_p Radyal), Hatve Hatası (1X f_p Eksenel), BPF (3×f_p), İtki Rulmanı Zarfı.',
      note: 'Eksenel eksen mutlaka ölçülmelidir; aksi halde aerodinamik hatve farkı ile kütle dengesizliği karıştırılır.'
    },
    {
      id: 'S6', pos: [-2.65, -1.05, 0.65], label: 'S6: Motor Takozu (Öncesi / Sonrası)',
      axis: 'Dikey + Yanal', mount: 'Yapıştırıcı / Blok · Bant: 1 kHz',
      targets: 'Takoz yırtılması/sertleşmesi, yapısal gevşeklik, şasiye geçen titreşim iletim oranı (Transmissibility).',
      note: 'Takozun motor tarafı ile uçak gövdesi tarafı karşılaştırılarak izolasyon performansı doğrulanır.'
    }
  ];

  Slides.slide12 = {
    activeSensor: 'S4',
    view: null,
    parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [1.5, 2.2, 6.8], target: [0.1, 0.15, 0], fov: 36, gridY: -1.4 });
      const M = Vib3D.mats();

      // Simplified sleek 3D powertrain blueprint silhouette
      const engBlock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.35, 1.35), M.castIron);
      engBlock.position.set(-1.75, -0.15, 0);
      view.scene.add(engBlock);

      for (let i = 0; i < 4; i++) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.62, 20), M.aluminum);
        cyl.position.set(-2.65 + i * 0.6, 0.72, 0);
        view.scene.add(cyl);
      }

      // Engine mounts
      for (const sz of [-0.6, 0.6]) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 16), M.rubber);
        mt.position.set(-2.65, -0.98, sz);
        view.scene.add(mt);
      }

      // TVD coupling
      const tvd = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.22, 28), M.darkSteel);
      tvd.rotation.z = Math.PI / 2;
      tvd.position.set(-0.22, -0.35, 0);
      view.scene.add(tvd);

      // Gearbox housing + internal silhouette
      const gb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 1.45), M.darkSteel);
      gb.position.set(0.85, 0.12, 0);
      view.scene.add(gb);

      // Propeller shaft + rotating 3-blade prop
      const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 20), M.chrome);
      pShaft.rotation.z = Math.PI / 2;
      pShaft.position.set(2.15, 0.52, 0);
      view.scene.add(pShaft);

      const propGrp = new THREE.Group();
      propGrp.position.set(2.95, 0.52, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.75, 24), M.aluminum);
      sp.rotation.z = -Math.PI / 2; sp.position.x = 0.32;
      propGrp.add(sp);
      for (let b = 0; b < 3; b++) {
        const arm = new THREE.Group();
        arm.rotation.x = (b * Math.PI * 2) / 3;
        const bl = Vib3D.geo.createPropBlade(1.55);
        bl.rotation.y = Math.PI / 2;
        arm.add(bl);
        propGrp.add(arm);
      }
      view.scene.add(propGrp);

      // 6 interactive 3D sensor probes + pulsing halo ring
      const probeMeshes = {};
      for (const s of SENSORS) {
        const mat = M.anodizedCyan.clone();
        const pr = Vib3D.geo.createAccelerometer(1.05, mat);
        pr.position.set(s.pos[0], s.pos[1], s.pos[2]);
        view.scene.add(pr);
        probeMeshes[s.id] = { grp: pr, mat };
      }

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.055, 12, 28),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
      );
      view.scene.add(halo);

      this.view = view;
      this.parts = { propGrp, probeMeshes, halo };

      document.querySelectorAll('[data-s12-sensor]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.activeSensor = btn.getAttribute('data-s12-sensor');
          this.updateSensorCard();
        });
      });

      document.querySelectorAll('[data-quiz-reveal]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-quiz-reveal');
          const box = document.getElementById(id);
          if (box) {
            const shown = box.classList.toggle('revealed');
            btn.textContent = shown ? 'Cevabı Gizle' : 'Tanıyı Göster';
          }
        });
      });

      this.updateSensorCard();
    },
    updateSensorCard: function () {
      const s = SENSORS.find(x => x.id === this.activeSensor) || SENSORS[0];
      document.querySelectorAll('[data-s12-sensor]').forEach(b => b.classList.toggle('active', b.getAttribute('data-s12-sensor') === s.id));
      const el = document.getElementById('s12-sensor-detail');
      if (el) {
        el.innerHTML =
          '<div class="sd-title">' + s.label + '</div>' +
          '<div class="sd-row"><strong>Eksen & Montaj:</strong> ' + s.axis + ' · <span class="text-cyan">' + s.mount + '</span></div>' +
          '<div class="sd-row"><strong>Hedef Arızalar:</strong> ' + s.targets + '</div>' +
          '<div class="sd-note">' + s.note + '</div>';
      }
    },
    render: function (t) {
      if (!this.view || !this.parts) return;
      const p = this.parts;
      p.propGrp.rotation.x = t * 2.2;

      const s = SENSORS.find(x => x.id === this.activeSensor) || SENSORS[0];
      for (const key of Object.keys(p.probeMeshes)) {
        const isSel = key === s.id;
        p.probeMeshes[key].mat.color.setHex(isSel ? 0xfbbf24 : 0x0ea5e9);
        p.probeMeshes[key].mat.emissive.setHex(isSel ? 0xb45309 : 0x0369a1);
        p.probeMeshes[key].grp.scale.setScalar(isSel ? 1.32 : 0.95);
      }

      const pulse = 0.85 + 0.35 * Math.sin(t * 6);
      p.halo.position.set(s.pos[0], s.pos[1] + 0.25, s.pos[2]);
      p.halo.scale.setScalar(pulse);
      p.halo.lookAt(this.view.camera.position);

      Vib3D.mount('three-s12', this.view);
    }
  };
})(window);
