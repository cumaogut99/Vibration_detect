/* ==========================================================================
   js/slides-part4.js — Çatlak tespiti ve "zorluklar ve sınırlar" slaytları
   ========================================================================== */
(function (global) {
  'use strict';
  const Slides = (global.VibSlides = global.VibSlides || {});
  const FONT = "'Segoe UI', Calibri, Arial, sans-serif";

  // Edge-crack compliance function (Dimarogonas) for crack depth ratio s = a/h
  function crackF(s) {
    const c = [0, 0, 1.862, -3.95, 16.375, -37.226, 76.81, -126.9, 172.0, -143.97, 66.56];
    let v = 0;
    for (let i = 2; i < c.length; i++) v += c[i] * Math.pow(s, i);
    return v;
  }

  /* ========================================================================
     ÇATLAK TESPİTİ
     ======================================================================== */
  Slides.slideCrack = {
    mode: 'blade', depth: 0.30,
    init: function () {
      const sl = document.getElementById('s13c-depth'), out = document.getElementById('s13c-depth-out');
      if (sl) {
        const fn = () => { this.depth = parseFloat(sl.value); if (out) out.textContent = this.depth.toFixed(2); this.updateText(); };
        sl.addEventListener('input', fn); fn();
      }
      document.querySelectorAll('[data-s13c-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.mode = btn.getAttribute('data-s13c-mode');
          document.querySelectorAll('[data-s13c-mode]').forEach(b => b.classList.toggle('active', b === btn));
          this.updateText();
        });
      });
      this.updateText();
    },
    /** natural-frequency ratios of a root-cracked cantilever, modes 1–3 */
    ratios: function () {
      const F = crackF(this.depth), C = 3 * 5.346 * 0.08;
      return [1.0, 0.45, 0.2].map(w => Math.sqrt(1 / (1 + C * w * F)));
    },
    updateText: function () {
      const r = this.ratios(), d1 = (1 - r[0]) * 100;
      const meta = document.getElementById('s13c-meta'), note = document.getElementById('s13c-note');
      if (this.mode === 'blade') {
        const f0 = [62, 389, 1089];
        if (meta) meta.innerHTML = '<span>1. mod: ' + f0[0] + ' → ' + (f0[0] * r[0]).toFixed(1) + ' Hz</span><span>2. mod: ' + f0[1] + ' → ' + (f0[1] * r[1]).toFixed(0) + ' Hz</span><span>3. mod: ' + f0[2] + ' → ' + (f0[2] * r[2]).toFixed(0) + ' Hz</span><span class="' + (d1 > 2 ? 'text-red' : 'text-muted') + '">Δf₁ = %' + d1.toFixed(1) + '</span>';
        if (note) note.innerHTML = d1 < 2
          ? 'Frekans düşüşü %' + d1.toFixed(1) + ': sıcaklık ve montaj kaynaklı doğal saçılma (yaklaşık %1–2) içinde kalır. <strong>Bu derinlikte çatlak titreşimle güvenilir şekilde ayırt edilemez.</strong> Penetrant, girdap akımı veya ultrasonik muayene gerekir.'
          : 'Frekans düşüşü %' + d1.toFixed(1) + ': saçılmanın üzerinde. Sağlam pal veya parçanın referans darbe testiyle karşılaştırıldığında çatlak <strong>şüphesi</strong> doğar; yeri ve boyutu NDT ile doğrulanır. Sönümün artması da ikinci bir belirtidir.';
      } else {
        const k = crackF(this.depth);
        if (meta) meta.innerHTML = '<span>Rijitlik asimetrisi ≈ %' + Math.min(60, 100 * (1 - 1 / (1 + 1.283 * k))).toFixed(0) + '</span><span>2X tepe: kritik hızın yarısında</span>';
        if (note) note.innerHTML = 'Yatay şaftta kendi ağırlığı alt lifleri çekmeye sokar: çatlak altta açılır, üstte kapanır (“nefes alır”). Rijitlik turda iki kez değiştiği için <strong>2X bileşeni</strong> oluşur ve kalkış/duruşta kritik hızın yarısında belirgin tepe yapar. Pistonlu motorda 2X ateşleme frekansı da olduğundan bu belirti çoğu zaman <strong>maskelenir</strong>; trend ve kalkış/duruş kaydı gerekir.';
      }
    },
    render: function (t) {
      if (this.mode === 'blade') { this.drawBeam(t); this.drawFRF(); }
      else { this.drawShaft(t); this.drawRunup(); }
    },
    drawBeam: function (t) {
      const P = VibPlots.prepCanvas(document.getElementById('cv-s13c-shape'));
      if (!P) return;
      const { ctx, w, h, theme } = P;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = theme.text; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'left';
      ctx.fillText('Konsol pal, kökte kenar çatlağı — 1. mod titreşimi (abartılı)', 16, 22);
      const x0 = 90, x1 = w - 60, yc = h * 0.55, th = 26, Lb = x1 - x0;
      // clamp
      ctx.fillStyle = '#9aa1aa'; ctx.fillRect(x0 - 40, yc - 70, 40, 140);
      ctx.strokeStyle = '#6a717c'; ctx.lineWidth = 1;
      for (let y = yc - 70; y < yc + 70; y += 12) { ctx.beginPath(); ctx.moveTo(x0 - 40, y + 12); ctx.lineTo(x0 - 28, y); ctx.stroke(); }
      const r = this.ratios()[0];
      const amp = 34 * Math.sin(t * 2 * Math.PI * 0.9 * r);
      const beta = 1.875;
      const phi = u => { const b = beta * u; return (Math.cosh(b) - Math.cos(b)) - 0.734 * (Math.sinh(b) - Math.sin(b)); };
      const phiTip = phi(1);
      const yOf = u => yc - amp * phi(u) / phiTip;
      // beam body
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const u = i / 60; ctx.lineTo(x0 + u * Lb, yOf(u) - th / 2); }
      for (let i = 60; i >= 0; i--) { const u = i / 60; ctx.lineTo(x0 + u * Lb, yOf(u) + th / 2); }
      ctx.closePath();
      ctx.fillStyle = '#c9ced5'; ctx.fill(); ctx.strokeStyle = '#4a515b'; ctx.lineWidth = 1.2; ctx.stroke();
      // crack notch at root, top edge
      const a = this.depth * th, cx = x0 + 0.05 * Lb, cy = yOf(0.05) - th / 2;
      if (a > 0.5) {
        const open = 1 + Math.max(0, -amp) / 25;
        ctx.beginPath(); ctx.moveTo(cx - 2.5 * open, cy); ctx.lineTo(cx, cy + a); ctx.lineTo(cx + 2.5 * open, cy); ctx.closePath();
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = theme.red; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = theme.red; ctx.font = '13px ' + FONT; ctx.fillText('çatlak a/h = ' + this.depth.toFixed(2), cx + 8, cy - 10);
      }
      // hammer + accelerometer
      ctx.fillStyle = '#4a515b'; ctx.fillRect(x1 - 40, yOf(0.95) + th / 2 + 4, 14, 10);
      ctx.fillStyle = theme.muted; ctx.font = '13px ' + FONT;
      ctx.fillText('ivmeölçer', x1 - 70, yOf(0.95) + th / 2 + 30);
      ctx.fillText('darbe çekici ile uyarılır, serbest titreşim ölçülür', 16, h - 14);
    },
    drawFRF: function () {
      const r = this.ratios(), f0 = [62, 389, 1089];
      const freqs = [], hHealthy = [], hCrack = [];
      const z0 = 0.012, zc = 0.012 + 0.03 * this.depth;
      for (let f = 1; f <= 1300; f += 0.5) {
        freqs.push(f);
        let a = 0, b = 0;
        f0.forEach((fn, i) => {
          const wgt = [1, 0.55, 0.35][i];
          const q = f / fn; a += wgt / Math.sqrt((1 - q * q) ** 2 + (2 * z0 * q) ** 2);
          const fc = fn * r[i], qc = f / fc; b += wgt / Math.sqrt((1 - qc * qc) ** 2 + (2 * zc * qc) ** 2);
        });
        hHealthy.push(a); hCrack.push(b);
      }
      const theme = VibPlots.theme();
      const cv = document.getElementById('cv-s13c-plot');
      VibPlots.drawSpectrum(cv, freqs, hCrack, {
        title: 'Darbe testi frekans cevabı: sağlam (gri) ve çatlak (mavi)', fMax: 1300, xDivs: 5, xUnit: 'Hz', dB: true, color: theme.cyan, fillColor: 'rgba(0,0,0,0)',
        markers: [{ freq: f0[0] * r[0], label: '1. mod', color: theme.cyan }, { freq: f0[1] * r[1], label: '2. mod', color: theme.cyan }, { freq: f0[2] * r[2], label: '3. mod', color: theme.cyan }]
      });
      this.overlay(cv, freqs, hHealthy, 1300);
    },
    /** draw the healthy reference on top of a drawSpectrum (dB) plot */
    overlay: function (cv, freqs, mags, fMax) {
      const P = { ctx: cv.getContext('2d'), w: cv.clientWidth, h: cv.clientHeight };
      const padL = 56, padR = 18, padT = 34, padB = 28, pw = P.w - padL - padR, ph = P.h - padT - padB;
      const ctx = P.ctx;
      ctx.save(); ctx.strokeStyle = 'rgba(90,96,105,0.75)'; ctx.lineWidth = 1.3; ctx.setLineDash([5, 3]); ctx.beginPath();
      freqs.forEach((f, i) => {
        const db = 20 * Math.log10(Math.max(mags[i], 1e-5)), n = (db + 60) / 75;
        const x = padL + (f / fMax) * pw, y = padT + ph - Math.max(0, Math.min(1, n)) * ph;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke(); ctx.restore();
    },
    drawShaft: function (t) {
      const P = VibPlots.prepCanvas(document.getElementById('cv-s13c-shape'));
      if (!P) return;
      const { ctx, w, h, theme } = P;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = theme.text; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'left';
      ctx.fillText('Dönen şaft kesiti: çatlak her turda açılıp kapanır', 16, 22);
      const cx = w * 0.32, cy = h * 0.55, R = Math.min(w, h) * 0.30;
      const ang = t * 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = '#c9ced5'; ctx.fill(); ctx.strokeStyle = '#4a515b'; ctx.lineWidth = 1.4; ctx.stroke();
      // crack: chord from the surface inward, direction = ang
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const open = Math.max(0, dy);               // canvas y down: crack at the bottom → tension → open
      const a = this.depth * 2 * R;
      const px = cx + dx * R, py = cy + dy * R, qx = cx + dx * (R - a), qy = cy + dy * (R - a);
      const nx = -dy, ny = dx, gw = 1 + 7 * open;
      ctx.beginPath(); ctx.moveTo(px + nx * gw, py + ny * gw); ctx.lineTo(qx, qy); ctx.lineTo(px - nx * gw, py - ny * gw); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = theme.red; ctx.lineWidth = 1.6; ctx.stroke();
      // gravity / tension labels
      ctx.fillStyle = theme.muted; ctx.font = '13px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText('üst lifler: basma (çatlak kapalı)', cx, cy - R - 12);
      ctx.fillText('alt lifler: çekme (çatlak açık)', cx, cy + R + 22);
      ctx.textAlign = 'left';
      // stiffness trace vs rotation angle
      const gx = w * 0.62, gw2 = w * 0.33, gy = cy, gh = R * 0.9;
      ctx.strokeStyle = theme.gridStrong; ctx.beginPath(); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy + gh * 0.3); ctx.lineTo(gx + gw2, gy + gh * 0.3); ctx.stroke();
      ctx.strokeStyle = theme.cyan; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const u = i / 100, ph = u * 4 * Math.PI, k = 1 - 0.6 * this.depth * Math.max(0, Math.sin(ph));
        const x = gx + u * gw2, y = gy - gh * 0.7 * k;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const um = ((ang / (4 * Math.PI)) % 1 + 1) % 1;
      ctx.fillStyle = theme.red; ctx.beginPath(); ctx.arc(gx + um * gw2, gy - gh * 0.7 * (1 - 0.6 * this.depth * Math.max(0, Math.sin(ang))), 4, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = theme.muted; ctx.fillText('eğilme rijitliği', gx + 4, gy - gh - 4);
      ctx.fillText('2 tur →', gx + gw2 - 44, gy + gh * 0.3 + 16);
    },
    drawRunup: function () {
      const k = crackF(this.depth), asym = Math.min(0.6, 1 - 1 / (1 + 1.283 * k));
      const rs = [], one = [], two = [], twoH = [];
      for (let r = 0.02; r <= 1.4; r += 0.005) {
        rs.push(r);
        const z = 0.05;
        const h1 = (r * r) / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2);
        const r2 = 2 * r;
        const h2 = 1 / Math.sqrt((1 - r2 * r2) ** 2 + (2 * z * r2) ** 2);
        one.push(0.25 * h1);
        two.push(0.04 * h2 + 1.6 * asym * h2 * 0.6);
        twoH.push(0.04 * h2);
      }
      const theme = VibPlots.theme();
      const cv = document.getElementById('cv-s13c-plot');
      VibPlots.drawSpectrum(cv, rs, two, {
        title: 'Kalkışta 2X genliği: sağlam (kesikli) ve çatlak (kırmızı)', fMax: 1.4, xUnit: 'N / N_kritik', color: theme.red, fillColor: 'rgba(179,38,30,0.08)', yMax: Math.max(1.2, 0.04 / 0.1 + 1.6 * asym * 6),
        markers: [{ freq: 0.5, label: '½ kritik hız', color: theme.red }, { freq: 1.0, label: 'kritik hız (1X)', color: theme.muted }]
      });
      const ctx = cv.getContext('2d'), w = cv.clientWidth, h = cv.clientHeight;
      const padL = 56, padR = 18, padT = 34, padB = 28, pw = w - padL - padR, ph = h - padT - padB;
      const yMax = Math.max(1.2, 0.04 / 0.1 + 1.6 * asym * 6);
      ctx.save(); ctx.setLineDash([5, 3]); ctx.strokeStyle = 'rgba(90,96,105,0.8)'; ctx.lineWidth = 1.3; ctx.beginPath();
      rs.forEach((r, i) => { const x = padL + (r / 1.4) * pw, y = padT + ph - Math.min(1, twoH[i] / yMax) * ph; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();
    }
  };

  /* ========================================================================
     ZORLUKLAR VE SINIRLAR
     ======================================================================== */
  Slides.slideHard = {
    bg: 1,
    init: function () {
      const sl = document.getElementById('s17-bg'), out = document.getElementById('s17-bg-out');
      if (sl) { const fn = () => { this.bg = parseFloat(sl.value); if (out) out.textContent = '%' + Math.round(this.bg * 100); }; sl.addEventListener('input', fn); fn(); }
      // fixed pseudo-random order amplitudes for the engine spectrum
      const rnd = VibDSP.prng(1717);
      this.orderAmp = [];
      for (let k = 1; k <= 26; k++) this.orderAmp.push(0.15 + rnd() * 0.5);
      this.noiseA = []; this.noiseB = [];
      for (let i = 0; i <= 1000; i++) { this.noiseA.push(rnd()); this.noiseB.push(rnd()); }
    },
    render: function (t) {
      const theme = VibPlots.theme();
      const freqs = [], a = [], b = [];
      const bpfo = 143, f1m = 24.7, f1e = 40;
      const peak = (f, f0, A, wd) => A * Math.exp(-0.5 * ((f - f0) / wd) ** 2);
      const flick = 0.85 + 0.15 * Math.sin(t * 2.3);
      for (let i = 0; i <= 1000; i++) {
        const f = i * 0.5;
        freqs.push(f);
        // electric-motor driven pump: 1X, 2X, vane pass and the bearing tone
        let va = 0.015 + 0.01 * this.noiseA[i] + peak(f, f1m, 0.9, 0.6) + peak(f, 2 * f1m, 0.35, 0.6) + peak(f, 6 * f1m, 0.25, 0.6) + peak(f, 100, 0.12, 0.6);
        va += peak(f, bpfo, 0.18, 0.7) + peak(f, 2 * bpfo, 0.09, 0.7);
        a.push(va);
        // piston engine: half orders everywhere + combustion broadband, same bearing tone
        let vb = peak(f, bpfo, 0.18, 0.7) + peak(f, 2 * bpfo, 0.09, 0.7);
        let bgv = (0.08 + 0.06 * this.noiseB[i]) * (1 + 0.6 * Math.exp(-f / 180));
        for (let k = 1; k <= 26; k++) {
          const fo = k * 0.5 * f1e;
          const amp = (k % 4 === 0 ? 1.4 : (k % 2 === 0 ? 0.7 : 0.35)) * this.orderAmp[k - 1] * flick;
          bgv += peak(f, fo, amp, 1.4);
        }
        vb += this.bg * bgv;
        b.push(vb);
      }
      VibPlots.drawSpectrum(document.getElementById('cv-s17-a'), freqs, a, {
        title: 'Elektrik motorlu pompa — rulman hasarı', fMax: 500, xDivs: 5, xUnit: 'Hz', yMax: 1.2, color: theme.cyan,
        markers: [{ freq: f1m, label: '1X', color: theme.muted }, { freq: bpfo, label: 'BPFO', color: theme.red }, { freq: 2 * bpfo, label: '2×BPFO', color: theme.red }]
      });
      VibPlots.drawSpectrum(document.getElementById('cv-s17-b'), freqs, b, {
        title: 'Pistonlu motor — aynı rulman hasarı', fMax: 500, xDivs: 5, xUnit: 'Hz', yMax: 1.2, color: theme.amber, fillColor: theme.amberFill,
        markers: [{ freq: bpfo, label: 'BPFO (3.5X ile çakışıyor)', color: theme.red }]
      });
    }
  };
})(window);
