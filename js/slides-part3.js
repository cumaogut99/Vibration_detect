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
      const view = Vib3D.createScene({ camPos: [2.5, 1.5, 4.4], target: [0, 0, -0.15], fov: 35, gridY: -1.8 });
      const M = Vib3D.mats();

      // ---- GROUP A: DUAL-WHEEL TURBOCHARGER (COLD TITANIUM COMPRESSOR + HOT EXHAUST TURBINE!) ----
      const turboGrp = new THREE.Group();
      // Cutaway cold aluminum compressor scroll
      const volute = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.25, 18, 44, Math.PI * 1.65), M.aluminum);
      volute.position.z = 0.25;
      turboGrp.add(volute);

      // Center bronze bearing cartridge
      const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 28), M.castIron);
      chra.rotation.x = Math.PI / 2;
      chra.position.z = -0.42;
      turboGrp.add(chra);

      // Rotating rotor assembly (cold compressor + floating shaft + glowing hot exhaust turbine!)
      const impellerWrap = new THREE.Group();
      const compWheel = Vib3D.geo.createImpeller(1.18, 12, M.titanium);
      compWheel.position.z = 0.35;
      const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.2, 24), M.chrome);
      tShaft.rotation.x = Math.PI / 2;
      tShaft.position.z = -0.40;
      const turbWheel = Vib3D.geo.createImpeller(1.06, 10, M.hotTurbine);
      turbWheel.rotation.y = Math.PI;
      turbWheel.position.z = -1.18;
      impellerWrap.add(compWheel, tShaft, turbWheel);
      turboGrp.add(impellerWrap);

      const surgeRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.08, 0.065, 12, 36),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 })
      );
      turboGrp.add(surgeRing);
      view.scene.add(turboGrp);

      // ---- GROUP B: CENTRIFUGAL PUMP + 3D CAVITATION BUBBLES ----
      const pumpGrp = new THREE.Group();
      pumpGrp.visible = false;
      const pumpCase = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.24, 18, 40), M.anodizedCyan);
      const pumpWheel = Vib3D.geo.createImpeller(1.18, 6, M.brass);
      pumpGrp.add(pumpCase, pumpWheel);
      const bubbles = [];
      for (let i = 0; i < 28; i++) {
        const b = new THREE.Mesh(
          new THREE.SphereGeometry(0.08 + (i % 3) * 0.04, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.78 })
        );
        pumpGrp.add(b);
        bubbles.push(b);
      }
      view.scene.add(pumpGrp);

      // ---- GROUP C: RIBBED V-BELT & ALTERNATOR PULLEYS ----
      const beltGrp = new THREE.Group();
      beltGrp.visible = false;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.34, 32), M.steel);
      p1.rotation.x = Math.PI / 2; p1.position.x = -1.28;
      p1.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.38), M.anodizedCyan));

      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.34, 32), M.aluminum);
      p2.rotation.x = Math.PI / 2; p2.position.x = 1.28;
      p2.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.38), M.alertAmber));

      const beltTop = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.085, 0.26), M.rubber);
      beltTop.position.set(0, 0.74, 0); beltTop.rotation.z = -0.12;
      const beltBot = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.085, 0.26), M.rubber);
      beltBot.position.set(0, -0.74, 0); beltBot.rotation.z = 0.12;
      beltGrp.add(p1, p2, beltTop, beltBot);
      view.scene.add(beltGrp);

      this.view = view;
      this.parts = { turboGrp, impellerWrap, compWheel, turbWheel, surgeRing, pumpGrp, pumpWheel, bubbles, beltGrp, p1, p2, beltTop, beltBot };

      const notes = {
        turbo_unbal: 'Turboşarj Balanssızlığı: 60.000–150.000 RPM (1.000–2.500 Hz) aralığında döner! Motor 1X\'inden 20–40 kat yüksek frekansta keskin 1X_turbo piki verir. Yüksek bant genişlikli saplama (stud) montajlı sensör şarttır.',
        turbo_whirl: 'Turboşarj Yağ Girdabı (Sub-synchronous Oil Whirl): Tam yüzer (full-floating) kaymalı yatakta 0.42X–0.48X_turbo frekansında (ve bazen iç/dış yağ filmi 0.2X–0.3X) çok tehlikeli alt-senkron titreşim.',
        turbo_surge: 'Kompresör Surge / Stall: Hava akışının kompresörde ters dönmesiyle 5–25 Hz aralığında şiddetli düşük frekanslı eksenel darbe ve geniş bantlı aerodinamik gürültü oluşur.',
        pump_cav:    'Yağ / Yakıt / Soğutma Pompası Kavitasyonu: Emme hattı basıncı buharlaşma basıncının altına düşerse mikro kabarcıklar çökerek yüksek frekansta (2–20 kHz) rastgele darbeler üretir → Spektrumda "gürültü halısının kalkması" (raised noise floor)!',
        belt_alt:    'Alternatör & Kayış/Dişli Tahrik: Kayış ekseni kaçıklığı ve aşınmada kayış geçiş frekansı f_belt = (π·D·f_r)/L ve harmonikleri; alternatör elektriksel/stator arızasında 2×f_elec görülür.'
      };
      document.querySelectorAll('[data-s12a-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.mode = btn.getAttribute('data-s12a-mode');
          document.querySelectorAll('[data-s12a-mode]').forEach(b => b.classList.toggle('active', b === btn));
          const el = document.getElementById('s12a-note');
          if (el) el.textContent = notes[this.mode] || '';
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
          p.compWheel.rotation.z = -t * 9.5;
          p.turbWheel.rotation.z = t * 9.5;
          if (mode === 'turbo_whirl') p.impellerWrap.position.set(Math.cos(t * 4.2) * 0.22, Math.sin(t * 4.2) * 0.22, 0);
          else if (mode === 'turbo_unbal') p.impellerWrap.position.set(Math.cos(t * 9.5) * 0.14, Math.sin(t * 9.5) * 0.14, 0);
          else p.impellerWrap.position.set(0, 0, Math.sin(t * 14) * 0.18);

          if (mode === 'turbo_surge') {
            const prog = (t * 2.2) % 1;
            p.surgeRing.position.z = 0.2 + prog * 1.4;
            p.surgeRing.scale.setScalar(0.5 + prog * 0.9);
            p.surgeRing.material.opacity = (1 - prog) * 0.92;
          } else p.surgeRing.material.opacity = 0;
        } else if (isPump) {
          p.pumpWheel.rotation.z = -t * 4.5;
          p.bubbles.forEach((b, idx) => {
            const ang = idx * 1.7 + t * (2.5 + (idx % 4));
            const rad = 0.45 + ((idx * 0.17 + t * 0.8) % 0.84);
            b.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.26 + Math.sin(t * 12 + idx) * 0.15);
            b.scale.setScalar(0.5 + 0.7 * Math.abs(Math.sin(t * 14 + idx)));
          });
        } else if (isBelt) {
          p.p1.rotation.y = t * 4.0; p.p2.rotation.y = t * 6.2;
          const flap = Math.sin(t * 16) * 0.08;
          p.beltTop.position.y = 0.74 + flap; p.beltBot.position.y = -0.74 - flap;
        }
        Vib3D.mount('three-s12a', this.view);
      }

      const N = 1024, fs = 8192, sig = new Float64Array(N), rand = VibDSP.prng(1010), fTurbo = 1600, ph = t * 1.5;
      for (let i = 0; i < N; i++) {
        const ti = i / fs;
        let val = 0.22 * Math.sin(2 * Math.PI * 100 * ti) + 0.1 * VibDSP.gauss(rand);
        if (mode === 'turbo_unbal') val += 2.1 * Math.sin(2 * Math.PI * fTurbo * ti + ph) + 0.4 * Math.sin(4 * Math.PI * fTurbo * ti);
        else if (mode === 'turbo_whirl') val += 1.0 * Math.sin(2 * Math.PI * fTurbo * ti + ph) + 2.2 * Math.sin(2 * Math.PI * (0.44 * fTurbo) * ti + ph) + 0.45 * Math.sin(2 * Math.PI * (0.88 * fTurbo) * ti);
        else if (mode === 'turbo_surge') { const burst = 0.5 + 0.5 * Math.sin(2 * Math.PI * 16 * ti + ph); val += 2.3 * Math.sin(2 * Math.PI * 16 * ti + ph) + burst * 1.15 * VibDSP.gauss(rand); }
        else if (mode === 'pump_cav') { val += 0.9 * Math.sin(2 * Math.PI * 320 * ti + ph) + 0.5 * Math.sin(2 * Math.PI * 640 * ti) + Math.sin(2 * Math.PI * (2200 + 1400 * rand()) * ti) * (rand() > 0.45 ? 1.35 : 0.4) + 0.75 * VibDSP.gauss(rand); }
        else if (mode === 'belt_alt') val += 1.1 * Math.sin(2 * Math.PI * 28 * ti + ph) + 0.85 * Math.sin(2 * Math.PI * 56 * ti) + 0.6 * Math.sin(2 * Math.PI * 84 * ti) + 1.45 * Math.sin(2 * Math.PI * 480 * ti);
        sig[i] = val;
      }

      const spec = VibDSP.spectrum(sig, fs);
      const fMax = (mode === 'turbo_surge') ? 800 : (mode === 'belt_alt' ? 750 : 3800);
      const markers = [];
      if (mode === 'turbo_unbal') markers.push({ freq: fTurbo, label: '1X Turbo (96k RPM)', color: theme.red });
      if (mode === 'turbo_whirl') markers.push({ freq: 0.44 * fTurbo, label: '0.44X OIL WHIRL!', color: theme.red }, { freq: fTurbo, label: '1X Turbo', color: theme.cyan });
      if (mode === 'turbo_surge') markers.push({ freq: 16, label: '16 Hz SURGE DARBESİ!', color: theme.red });
      if (mode === 'pump_cav') markers.push({ freq: 320, label: 'VPF (Kanat)', color: theme.cyan }, { freq: 2700, label: 'Kavitasyon Halısı (2–4+ kHz)', color: theme.red });
      if (mode === 'belt_alt') markers.push({ freq: 28, label: '1×f_belt', color: theme.amber }, { freq: 56, label: '2×f_belt', color: theme.amber }, { freq: 480, label: 'Alternatör 2×f_elec', color: theme.red });

      VibPlots.drawWaveform(document.getElementById('cv-s12a-time'), sig.subarray(0, mode === 'turbo_surge' ? 900 : 280), {
        title: 'Zaman Sinyali — Yardımcı Ekipman',
        xMax: ((mode === 'turbo_surge' ? 900 : 280) / fs) * 1000, xUnit: 'ms', color: theme.cyan
      });
      VibPlots.drawSpectrum(document.getElementById('cv-s12a-fft'), spec.freqs, spec.mags, {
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
    { id: 'S1', pos: [-1.85, 1.05, 0.25], label: 'S1: Silindir Bloğu / Kapak', axis: 'Radyal (Yatay) + Dikey', mount: 'Saplama (Stud — M6/10-32) · Bant: 15–20 kHz', targets: 'Detonasyon/Vuruntu (5–15 kHz), Piston Slap (1–8 kHz), Supap Oturma Darbeleri (0.5X).', note: 'Yüksek frekanslı darbe sinyalleri için mıknatıs veya yapışkan ped zayıflatma yapar; mutlaka saplama (stud) montaj yapılmalıdır.' },
    { id: 'S2', pos: [-1.65, -0.45, 0.85], label: 'S2: Ana Yatak / Karter Yanı', axis: 'Triaxial (X, Y, Z)', mount: 'Saplama veya İnce Epoksi · Bant: 5–10 kHz', targets: 'Krank/Biyel Balanssızlığı (1X), Tekleme (0.5X), Kaymalı Yatak Boşluğu & Oil Whirl (0.44X).', note: 'Yatak kepine en yakın rijit gövde yüzeyi seçilmelidir; ince kapak sacı üzerine takılmamalıdır.' },
    { id: 'S3', pos: [-0.25, -0.35, 0.72], label: 'S3: Krank Takometre / Encoder (IAS)', axis: 'Açısal Faz (1/rev + Dişli 60-2)', mount: 'Optik / Hall / Endüktif Pickup', targets: 'Faz referansı, Order takibi, Tekleme (IAS), Burulma Titreşimi & TVD Damper Arızası.', note: 'Takometre olmadan Order Analizi, TSA (dişli ortalama) ve dinamik balans (faz açısı) yapılamaz!' },
    { id: 'S4', pos: [0.85, 1.25, 0.15], label: 'S4: Redüksiyon Dişli Kutusu (PSRU)', axis: 'Triaxial (Radyal + Eksenel)', mount: 'Saplama (Stud) · Bant: 20 kHz', targets: 'GMF ve Yan Bantları (Çatlak diş, eksantriklik, aşınma), Dişli Kutusu Rulmanları (BPFO/BPFI zarf), Gear Hammer.', note: 'Giriş ve çıkış rulman yataklarına en yakın yük taşıyan gövde kaburgasına yerleştirilir.' },
    { id: 'S5', pos: [1.95, 0.85, 0.25], label: 'S5: Pervane İtki (Thrust) Yatağı', axis: 'Eksenel (Z) + Radyal (Y)', mount: 'Saplama / Rijit Flanj · Bant: 10 kHz', targets: 'Pervane Kütle Balansı (1X f_p Radyal), Hatve Hatası (1X f_p Eksenel), BPF (3×f_p), İtki Rulmanı Zarfı.', note: 'Eksenel eksen mutlaka ölçülmelidir; aksi halde aerodinamik hatve farkı ile kütle dengesizliği karıştırılır.' },
    { id: 'S6', pos: [-2.65, -1.05, 0.65], label: 'S6: Motor Takozu (Öncesi / Sonrası)', axis: 'Dikey + Yanal', mount: 'Yapıştırıcı / Blok · Bant: 1 kHz', targets: 'Takoz yırtılması/sertleşmesi, yapısal gevşeklik, şasiye geçen titreşim iletim oranı (Transmissibility).', note: 'Takozun motor tarafı ile uçak gövdesi tarafı karşılaştırılarak izolasyon performansı doğrulanır.' }
  ];

  Slides.slide14 = {
    activeSensor: 'S4', view: null, parts: null,
    init: function () {
      const view = Vib3D.createScene({ camPos: [1.6, 2.5, 8.6], target: [0.15, 0.1, 0], fov: 36, gridY: -1.4 });
      const M = Vib3D.mats();

      const engBlock = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.38, 1.38), M.castIron);
      engBlock.position.set(-1.75, -0.15, 0);
      view.scene.add(engBlock);

      for (let i = 0; i < 4; i++) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.66, 24), M.aluminum);
        cyl.position.set(-2.65 + i * 0.6, 0.74, 0);
        view.scene.add(cyl);
      }
      for (const sz of [-0.6, 0.6]) {
        const mt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.36, 18), M.rubber);
        mt.position.set(-2.65, -0.98, sz);
        view.scene.add(mt);
      }

      const tvd = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.22, 32), M.darkSteel);
      tvd.rotation.z = Math.PI / 2; tvd.position.set(-0.22, -0.35, 0);
      const gb = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.18, 1.48), M.darkSteel);
      gb.position.set(0.85, 0.12, 0);
      const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 1.65, 24), M.chrome);
      pShaft.rotation.z = Math.PI / 2; pShaft.position.set(2.15, 0.52, 0);
      view.scene.add(tvd, gb, pShaft);

      const propGrp = new THREE.Group();
      propGrp.position.set(2.95, 0.52, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.78, 28), M.aluminum);
      sp.rotation.z = -Math.PI / 2; sp.position.x = 0.34;
      propGrp.add(sp);
      for (let b = 0; b < 3; b++) {
        const arm = new THREE.Group();
        arm.rotation.x = (b * Math.PI * 2) / 3;
        const bl = Vib3D.geo.createPropBlade(1.62);
        bl.rotation.y = Math.PI / 2;
        arm.add(bl); propGrp.add(arm);
      }
      view.scene.add(propGrp);

      const probeMeshes = {};
      for (const s of SENSORS) {
        const mat = M.anodizedCyan.clone();
        const pr = Vib3D.geo.createAccelerometer(1.15, mat);
        pr.position.set(s.pos[0], s.pos[1], s.pos[2]);
        view.scene.add(pr);
        probeMeshes[s.id] = { grp: pr, mat };
      }

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.06, 12, 28),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.92 })
      );
      view.scene.add(halo);

      this.view = view;
      this.parts = { propGrp, probeMeshes, halo };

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
          '<div class="sd-row"><strong>Eksenler:</strong> ' + s.axis + '</div>' +
          '<div class="sd-row"><strong>Montaj &amp; Bant Genişliği:</strong> <span class="text-cyan">' + s.mount + '</span></div>' +
          '<div class="sd-row"><strong>Hedef Arızalar:</strong> ' + s.targets + '</div>' +
          '<div class="sd-note"><strong>Mühendislik Notu:</strong> ' + s.note + '</div>';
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
        p.probeMeshes[key].grp.scale.setScalar(isSel ? 1.35 : 0.95);
      }
      p.halo.position.set(s.pos[0], s.pos[1] + 0.25, s.pos[2]);
      p.halo.scale.setScalar(0.85 + 0.35 * Math.sin(t * 6));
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
