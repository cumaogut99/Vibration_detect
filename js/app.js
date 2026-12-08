/* ==========================================================================
   js/app.js — Presentation Deck Controller & 60fps Lifecycle Engine
   ========================================================================== */
(function (global) {
  'use strict';

  const SLIDE_META = [
    { id: 'slide1',  title: 'Güç Aktarma Hattı Genel Bakış',      desc: 'Pistonlu motor, redüksiyon dişli kutusu ve pervane etkileşimli mimari' },
    { id: 'slide2',  title: 'Dayanım Testi vs. Arıza Teşhisi',    desc: 'Titreşimin vereceği zarar ile arızanın titreşimle tespiti ayrımı' },
    { id: 'slide3',  title: 'F-16 9g vs. Motor 80g Fiziği',       desc: '0 Hz sürekli manevra ivmesi ile yüksek frekanslı salınım farkı' },
    { id: 'slide4',  title: 'Temel Sinyal İşleme (FFT & Zarf)',   desc: '3 bileşenli sentezleyici, yan bantlar ve zarf demodülasyonu' },
    { id: 'slide5',  title: 'Pistonlu Motor 1: Yanma & Tekleme',  desc: '1-3-4-2 ateşleme, 0.5X misfire, 6–12 kHz vuruntu (knock), 1X balans' },
    { id: 'slide6',  title: 'Pistonlu Motor 2: Mekanik Arızalar', desc: 'Piston slap, kaymalı yatak, oil whirl, supap, burulma TVD, takoz' },
    { id: 'slide7',  title: 'Redüksiyon Dişli Kutusu (PSRU)',     desc: 'GMF, kırık diş yan bantları, eksantriklik, aşınma, gear hammer' },
    { id: 'slide8',  title: 'Rulmanlar & Zarf (Envelope)',        desc: 'BPFO, BPFI (±1X yük bölgesi), BSF, FTF ve 4 hasar evresi' },
    { id: 'slide9',  title: 'Pervane & İtki Sistemi',             desc: 'Kütle dengesizliği vs. hatve hatası (eksenel & tork testi), BPF' },
    { id: 'slide10', title: 'Yardımcı Ekipmanlar',                desc: 'Turboşarj (oil whirl, surge), pompa kavitasyonu, alternatör/kayış' },
    { id: 'slide11', title: 'Eksiksiz Arıza Teşhis Matrisi',      desc: '29 arıza tipi — filtrelenebilir saha ve test hücresi başucu rehberi' },
    { id: 'slide12', title: 'Sensör Haritası & Vaka Sınavı',      desc: '6 sensör yerleşimi, 5 adımlı teşhis akışı ve 3 gerçekçi vaka' }
  ];

  let currentIndex = 0;
  let playing = true;
  let simTime = 0;
  let lastTs = 0;

  function init() {
    // Initialize every slide module once
    SLIDE_META.forEach(m => {
      if (global.VibSlides && global.VibSlides[m.id] && global.VibSlides[m.id].init) {
        global.VibSlides[m.id].init();
      }
    });

    // Build Overview Modal grid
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

    // Bind jump triggers (hero cards + overview grid)
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-jump]');
      if (target) {
        const idx = parseInt(target.getAttribute('data-jump'), 10);
        if (!Number.isNaN(idx)) {
          goTo(idx);
          closeOverview();
        }
      }
    });

    // Navigation buttons
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const btnPlay = document.getElementById('btn-play');
    const btnTheme = document.getElementById('btn-theme');
    const btnGrid = document.getElementById('btn-grid');
    const btnFull = document.getElementById('btn-full');
    const btnCloseOv = document.getElementById('btn-close-overview');
    const modal = document.getElementById('overview-modal');

    if (btnPrev) btnPrev.addEventListener('click', () => goTo(currentIndex - 1));
    if (btnNext) btnNext.addEventListener('click', () => goTo(currentIndex + 1));
    if (btnPlay) btnPlay.addEventListener('click', togglePlay);
    if (btnTheme) btnTheme.addEventListener('click', toggleTheme);
    if (btnGrid) btnGrid.addEventListener('click', openOverview);
    if (btnCloseOv) btnCloseOv.addEventListener('click', closeOverview);
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeOverview(); });
    if (btnFull) btnFull.addEventListener('click', toggleFullscreen);

    // Keyboard shortcuts for smooth presentation control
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

    // Hash deep-linking (#1 .. #12)
    const hashNum = parseInt((location.hash || '').replace('#', ''), 10);
    if (!Number.isNaN(hashNum) && hashNum >= 1 && hashNum <= SLIDE_META.length) {
      currentIndex = hashNum - 1;
    }

    goTo(currentIndex);
    requestAnimationFrame(loop);
  }

  function goTo(idx) {
    currentIndex = Math.max(0, Math.min(SLIDE_META.length - 1, idx));
    const slides = document.querySelectorAll('.slide');
    slides.forEach((el, i) => el.classList.toggle('active', i === currentIndex));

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

    // Trigger immediate render so slide appears crisp with zero blank frame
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

  function openOverview() {
    const modal = document.getElementById('overview-modal');
    if (modal) modal.classList.add('open');
  }
  function closeOverview() {
    const modal = document.getElementById('overview-modal');
    if (modal) modal.classList.remove('open');
  }
  function toggleOverview() {
    const modal = document.getElementById('overview-modal');
    if (modal) modal.classList.toggle('open');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen && document.exitFullscreen();
    }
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
    if (playing) {
      simTime += dt;
    }
    renderCurrent();
    requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
