/* ==========================================================================
   js/app.js — 16-Slide Presentation Controller & 60fps Lifecycle Engine
   ========================================================================== */
(function (global) {
  'use strict';

  const SLIDE_META = [
    { id: 'slide1',  title: 'Güç Aktarma Hattı Genel Bakış',       desc: '3B Pistonlu Motor, Redüksiyon Dişli Kutusu (PSRU) ve 3-Palli Pervane' },
    { id: 'slide2',  title: 'Dayanım Testi vs. Arıza Tespiti',     desc: 'Titreşimin vereceği zarar ile arızanın titreşimle teşhisi ayrımı' },
    { id: 'slide3',  title: 'Canlı Kanıt: Yeşil RMS, Gizli Arıza', desc: 'Genel RMS normal sınırdayken Zarf spektrumu ile erken rulman teşhisi' },
    { id: 'slide4',  title: 'F-16 9g vs. Motor 80g Fiziği',        desc: '3B F-16 sürekli 9g manevrası vs. yüksek frekanslı mikro-salınım' },
    { id: 'slide5',  title: 'Temel Sinyal İşleme (FFT & Zarf)',    desc: '3B helezon yaylı kütle, 3 frekans sentezleyici, yan bant & zarf' },
    { id: 'slide6',  title: 'Motor 1/3: Yanma, Tekleme & Vuruntu', desc: '3B 4 silindirli motor: 0.5X misfire, 6–12 kHz knock, 1X balans' },
    { id: 'slide7',  title: 'Motor 2/3: Piston Slap & Yatak',      desc: '3B piston etek çarpması, kaymalı yatak boşluğu, 0.44X oil whirl' },
    { id: 'slide8',  title: 'Motor 3/3: Supap, TVD & Takoz',       desc: '3B 0.5X kam/supap mekanizması, burulma damperi ve yırtık takoz' },
    { id: 'slide9',  title: 'Redüksiyon Dişli Kutusu (PSRU)',      desc: '3B involüt dişliler: GMF, kırık diş yan bantları ve gear hammer' },
    { id: 'slide10', title: 'Rulmanlar & Hilbert Zarf Analizi',    desc: '3B bilyalı rulman kesiti: BPFO, BPFI (±1X), BSF, FTF & 4 evre' },
    { id: 'slide11', title: 'Pervane & İtki (Thrust) Sistemi',     desc: '3B karbon pervane: Kütle balansı (radyal) vs. Hatve hatası (eksenel)' },
    { id: 'slide12', title: 'Yardımcı Ekipmanlar',                 desc: '3B çift çarklı turboşarj, kavitasyon pompası ve kayış/alternatör' },
    { id: 'slide13', title: 'Eksiksiz Arıza Teşhis Matrisi',       desc: '29 arıza tipi — filtrelenebilir saha ve test hücresi referansı' },
    { id: 'slide14', title: '3B Sensör Yerleşim Haritası',         desc: 'S1–S6 sensör konumları, saplama montaj ve bant genişliği' },
    { id: 'slide15', title: '5 Adımlı Teşhis Akışı & Montaj',      desc: 'Sistematik test hücresi akışı ve montaj tipi bant kıyaslaması' },
    { id: 'slide16', title: 'Test Hücresi Vaka Sınavı',            desc: '4 gerçekçi arıza senaryosu ile ekiple canlı teşhis pratiği' }
  ];

  let currentIndex = 0;
  let playing = true;
  let simTime = 0;
  let lastTs = 0;

  function init() {
    SLIDE_META.forEach(m => {
      if (global.VibSlides && global.VibSlides[m.id] && global.VibSlides[m.id].init) {
        global.VibSlides[m.id].init();
      }
    });

    const ovGrid = document.getElementById('overview-grid');
    if (ovGrid) {
      ovGrid.innerHTML = SLIDE_META.map((m, idx) =>
        '<button type="button" class="ov-item" data-jump="' + idx + '">' +
          '<div class="ov-num">SLAYT ' + String(idx + 1).padStart(2, '0') + '</div>' +
          '<div class="ov-title">' + m.title + '</div>' +
          '<div class="ov-desc">' + m.desc + '</div>' +
        '</button>'
      ).join('');
    }

    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-jump]');
      if (target) {
        const idx = parseInt(target.getAttribute('data-jump'), 10);
        if (!Number.isNaN(idx)) { goTo(idx); closeOverview(); }
      }
    });

    const bindClick = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
    bindClick('btn-prev', () => goTo(currentIndex - 1));
    bindClick('btn-next', () => goTo(currentIndex + 1));
    bindClick('btn-play', togglePlay);
    bindClick('btn-theme', toggleTheme);
    bindClick('btn-grid', openOverview);
    bindClick('btn-close-overview', closeOverview);
    bindClick('btn-full', toggleFullscreen);

    const modal = document.getElementById('overview-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeOverview(); });

    document.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(currentIndex + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(currentIndex - 1); }
      else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'g' || e.key === 'G') { e.preventDefault(); toggleOverview(); }
      else if (e.key === 'Escape') { closeOverview(); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFullscreen(); }
      else if (e.key === 't' || e.key === 'T') { e.preventDefault(); toggleTheme(); }
    });

    const hashNum = parseInt((location.hash || '').replace('#', ''), 10);
    if (!Number.isNaN(hashNum) && hashNum >= 1 && hashNum <= SLIDE_META.length) {
      currentIndex = hashNum - 1;
    }

    goTo(currentIndex);
    requestAnimationFrame(loop);
  }

  function goTo(idx) {
    currentIndex = Math.max(0, Math.min(SLIDE_META.length - 1, idx));
    document.querySelectorAll('.slide').forEach((el, i) => el.classList.toggle('active', i === currentIndex));

    const counter = document.getElementById('slide-counter');
    if (counter) counter.textContent = (currentIndex + 1) + ' / ' + SLIDE_META.length;

    const prog = document.getElementById('progress-fill');
    if (prog) prog.style.width = (((currentIndex + 1) / SLIDE_META.length) * 100) + '%';

    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    if (btnPrev) btnPrev.disabled = currentIndex === 0;
    if (btnNext) btnNext.disabled = currentIndex === SLIDE_META.length - 1;

    document.querySelectorAll('.ov-item').forEach((el, i) => el.classList.toggle('current', i === currentIndex));
    try { history.replaceState(null, '', '#' + (currentIndex + 1)); } catch (_) {}
    renderCurrent();
  }

  function togglePlay() {
    playing = !playing;
    const btn = document.getElementById('btn-play');
    if (btn) btn.textContent = playing ? '⏸ Duraklat' : '▶ Oynat';
  }

  function toggleTheme() {
    const html = document.documentElement;
    const isLight = html.getAttribute('data-theme') === 'light';
    html.setAttribute('data-theme', isLight ? 'dark' : 'light');
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = isLight ? '☀ Projektör' : '🌙 Koyu';
    renderCurrent();
  }

  function openOverview() { const m = document.getElementById('overview-modal'); if (m) m.classList.add('open'); }
  function closeOverview() { const m = document.getElementById('overview-modal'); if (m) m.classList.remove('open'); }
  function toggleOverview() { const m = document.getElementById('overview-modal'); if (m) m.classList.toggle('open'); }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }

  function renderCurrent() {
    const meta = SLIDE_META[currentIndex];
    if (meta && global.VibSlides && global.VibSlides[meta.id] && global.VibSlides[meta.id].render) {
      global.VibSlides[meta.id].render(simTime);
    }
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (playing) simTime += dt;
    renderCurrent();
    requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
