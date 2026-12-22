/* ==========================================================================
   js/app.js — Sunum denetleyicisi: 16:9 ölçekleme, gezinme, animasyon döngüsü
   ========================================================================== */
(function (global) {
  'use strict';

  // DOM order of <section class="slide"> must match this list.
  const SLIDE_META = [
    { id: 'cover',      title: 'Kapak' },
    { id: 'slide2',     title: 'Dayanım testi ve arıza tespiti' },
    { id: 'slide3',     title: 'Genel RMS ve zarf analizi' },
    { id: 'slide4',     title: 'İvme, hız ve yer değiştirme' },
    { id: 'slide5',     title: 'Zaman sinyali, FFT ve zarf' },
    { id: 'slide6',     title: 'Motor 1/3: ateşleme, tekleme, vuruntu' },
    { id: 'slide7',     title: 'Motor 2/3: piston ve kaymalı yatak' },
    { id: 'slide8',     title: 'Motor 3/3: supap, burulma, takoz' },
    { id: 'slide9',     title: 'Redüksiyon dişli kutusu (29/31/49)' },
    { id: 'slide10',    title: 'Rulmanlar ve zarf analizi' },
    { id: 'slide11',    title: 'Pervane' },
    { id: 'slide12',    title: 'Yardımcı ekipmanlar' },
    { id: 'slideCrack', title: 'Titreşimle çatlak tespiti' },
    { id: 'slide13',    title: 'Arıza teşhis matrisi' },
    { id: 'slide14',    title: 'Sensör yerleşimi' },
    { id: 'slideHard',  title: 'Zorluklar ve sınırlar' },
    { id: 'slide16',    title: 'Vaka çalışmaları' },
    { id: 'thanks',     title: 'Teşekkürler' }
  ];
  const COURSE = 'Pistonlu Uçak Motorlarında Titreşimle Arıza Tespiti';

  let currentIndex = 0;
  let playing = true;
  let simTime = 0;
  let lastTs = 0;

  function fitDeck() {
    const deck = document.getElementById('deck');
    if (!deck) return;
    const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    deck.style.transform = 'scale(' + s + ')';
    global.VibStageScale = s;
  }

  function addFooters() {
    const slides = document.querySelectorAll('.slide');
    slides.forEach((el, i) => {
      if (el.classList.contains('cover')) return;
      const f = document.createElement('footer');
      f.className = 'slide-footer';
      f.innerHTML = '<span>' + COURSE + '</span><span>' + (SLIDE_META[i] ? SLIDE_META[i].title : '') +
        '</span><span class="sf-right"><span class="sf-num">' + (i + 1) + ' / ' + slides.length + '</span><img class="sf-logo" src="assets/tei-logo.png" onerror="this.onerror=null;this.src=\'assets/tei-logo.svg\'" alt="TEI"></span>';
      el.appendChild(f);
    });
  }

  function init() {
    fitDeck();
    window.addEventListener('resize', fitDeck);
    addFooters();

    SLIDE_META.forEach(m => {
      const s = global.VibSlides && global.VibSlides[m.id];
      if (s && s.init) s.init();
    });

    const ovGrid = document.getElementById('overview-grid');
    if (ovGrid) {
      ovGrid.innerHTML = SLIDE_META.map((m, idx) =>
        '<button type="button" class="ov-item" data-jump="' + idx + '">' +
          '<div class="ov-num">' + (idx + 1) + '</div>' +
          '<div class="ov-title">' + m.title + '</div>' +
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
    bindClick('btn-grid', openOverview);
    bindClick('btn-close-overview', closeOverview);
    bindClick('btn-full', toggleFullscreen);

    const modal = document.getElementById('overview-modal');
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeOverview(); });

    let dockTimer = null;
    document.addEventListener('mousemove', (e) => {
      if (e.clientY < window.innerHeight - 120) return;
      document.body.classList.add('dock-visible');
      clearTimeout(dockTimer);
      dockTimer = setTimeout(() => document.body.classList.remove('dock-visible'), 2500);
    });
    document.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(currentIndex + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(currentIndex - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(SLIDE_META.length - 1); }
      else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'g' || e.key === 'G') { e.preventDefault(); toggleOverview(); }
      else if (e.key === 'Escape') { closeOverview(); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFullscreen(); }
    });

    const hashNum = parseInt((location.hash || '').replace('#', ''), 10);
    if (!Number.isNaN(hashNum) && hashNum >= 1 && hashNum <= SLIDE_META.length) currentIndex = hashNum - 1;

    goTo(currentIndex);
    requestAnimationFrame(loop);
  }

  function goTo(idx) {
    currentIndex = Math.max(0, Math.min(SLIDE_META.length - 1, idx));
    document.querySelectorAll('.slide').forEach((el, i) => el.classList.toggle('active', i === currentIndex));
    const counter = document.getElementById('slide-counter');
    if (counter) counter.textContent = (currentIndex + 1) + ' / ' + SLIDE_META.length;
    document.querySelectorAll('.ov-item').forEach((el, i) => el.classList.toggle('current', i === currentIndex));
    try { history.replaceState(null, '', '#' + (currentIndex + 1)); } catch (_) {}
    renderCurrent();
  }

  function togglePlay() {
    playing = !playing;
    const btn = document.getElementById('btn-play');
    if (btn) btn.textContent = playing ? 'Durdur' : 'Oynat';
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
    const s = meta && global.VibSlides && global.VibSlides[meta.id];
    if (s && s.render) s.render(simTime);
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
