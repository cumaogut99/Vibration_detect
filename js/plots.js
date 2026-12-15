/* ==========================================================================
   js/plots.js — High-DPI Aerospace Signal Plotter (Waveform, FFT, Envelope, Orbit)
   Supports Dark Telemetry & Light Projector themes seamlessly
   ========================================================================== */
(function (global) {
  'use strict';

  const VibPlots = {};

  function getTheme() {
    return {
      bg: '#ffffff',
      bgSubtle: '#f6f7f9',
      grid: 'rgba(28, 32, 38, 0.08)',
      gridStrong: 'rgba(28, 32, 38, 0.30)',
      axis: '#3c434d',
      text: '#1c2026',
      muted: '#6a717c',
      cyan: '#1f5fa8',
      cyanFill: 'rgba(31, 95, 168, 0.10)',
      amber: '#c0611a',
      amberFill: 'rgba(192, 97, 26, 0.10)',
      red: '#b3261e',
      green: '#2e7d32',
      purple: '#5b3f8c',
      badgeBg: 'rgba(255, 255, 255, 0.92)',
      badgeBorder: 'rgba(28, 32, 38, 0.18)'
    };
  }

  VibPlots.theme = getTheme;

  /**
   * Prepare canvas for crisp HiDPI rendering
   */
  VibPlots.prepCanvas = function (canvas) {
    if (!canvas) return null;
    const w = Math.max(100, Math.floor(canvas.clientWidth));
    const h = Math.max(60, Math.floor(canvas.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.5, global.VibStageScale || 1);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, theme: getTheme() };
  };

  /**
   * Draw Time-Domain or Crank-Angle-Domain Waveform
   */
  VibPlots.drawWaveform = function (canvas, samples, opts) {
    const p = VibPlots.prepCanvas(canvas);
    if (!p) return;
    const { ctx, w, h, theme } = p;
    opts = opts || {};

    const padL = 56, padR = 18, padT = 34, padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    // Background
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const y = padT + (ph * i) / 4;
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + pw, y);
    }
    const vDivs = opts.xDivs || 6;
    for (let i = 0; i <= vDivs; i++) {
      const x = padL + (pw * i) / vDivs;
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ph);
    }
    ctx.stroke();

    ctx.strokeStyle = theme.gridStrong;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();

    // Zero line
    const zeroY = padT + ph / 2;
    ctx.strokeStyle = theme.gridStrong;
    ctx.beginPath();
    ctx.moveTo(padL, zeroY);
    ctx.lineTo(padL + pw, zeroY);
    ctx.stroke();

    // Determine Y scale
    let maxVal = opts.yMax || 0;
    if (!maxVal) {
      for (let i = 0; i < samples.length; i++) {
        const a = Math.abs(samples[i]);
        if (a > maxVal) maxVal = a;
      }
      maxVal = Math.max(maxVal * 1.18, 0.5);
    }

    // Optional vertical markers (e.g. TDC angles or impact positions)
    if (opts.vMarkers && opts.xMax) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.font = '600 12px Segoe UI, Calibri, Arial, sans-serif';
      for (const m of opts.vMarkers) {
        const mx = padL + (m.x / opts.xMax) * pw;
        if (mx < padL || mx > padL + pw) continue;
        ctx.strokeStyle = m.color || theme.amber;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, padT);
        ctx.lineTo(mx, padT + ph);
        ctx.stroke();
        if (m.label) {
          ctx.fillStyle = m.color || theme.amber;
          if (mx < padL + 28) {
            ctx.textAlign = 'left';
            ctx.fillText(m.label, mx + 4, padT + ph - 5);
          } else if (mx > padL + pw - 28) {
            ctx.textAlign = 'right';
            ctx.fillText(m.label, mx - 4, padT + ph - 5);
          } else {
            ctx.textAlign = 'center';
            ctx.fillText(m.label, mx, padT + ph - 5);
          }
        }
      }
      ctx.restore();
    }

    // Optional secondary trace (e.g., envelope overlay)
    if (opts.overlay && opts.overlay.length === samples.length) {
      ctx.strokeStyle = opts.overlayColor || theme.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const len = opts.overlay.length;
      let pen0 = false;
      for (let i = 0; i < len; i++) {
        const u = i / (len - 1);
        if (typeof opts.sweep === 'number' && u > opts.sweep && u < opts.sweep + 0.025) { pen0 = false; continue; }
        const x = padL + u * pw;
        const y = zeroY - (opts.overlay[i] / maxVal) * (ph * 0.46);
        if (!pen0) { ctx.moveTo(x, y); pen0 = true; } else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Main trace. With opts.sweep (0..1) the record is drawn like a sweeping
    // monitor: new data is written left→right up to the cursor, a short blank
    // gap follows, and the rest is the previous sweep.
    ctx.strokeStyle = opts.color || theme.cyan;
    ctx.lineWidth = opts.lineWidth || 1.5;
    ctx.beginPath();
    const len = samples.length;
    const step = Math.max(1, Math.floor(len / Math.max(pw * 2, 400)));
    const hasSweep = typeof opts.sweep === 'number';
    const gap = 0.025;
    let pen = false;
    for (let i = 0; i < len; i += step) {
      const u = i / (len - 1);
      if (hasSweep && u > opts.sweep && u < opts.sweep + gap) { pen = false; continue; }
      const x = padL + u * pw;
      const y = zeroY - (samples[i] / maxVal) * (ph * 0.46);
      if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (hasSweep) {
      const cx = padL + opts.sweep * pw;
      ctx.strokeStyle = theme.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();
    }

    // Playhead cursor if provided (0..1)
    if (typeof opts.cursor === 'number') {
      const cx = padL + ((opts.cursor % 1 + 1) % 1) * pw;
      ctx.strokeStyle = theme.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, padT);
      ctx.lineTo(cx, padT + ph);
      ctx.stroke();
    }

    // Axes labels
    ctx.fillStyle = theme.muted;
    ctx.font = '400 12.5px Segoe UI, Calibri, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('+' + maxVal.toFixed(1), padL - 6, padT + 9);
    ctx.fillText('0', padL - 6, zeroY + 4);
    ctx.fillText('-' + maxVal.toFixed(1), padL - 6, padT + ph);

    ctx.textAlign = 'center';
    const xMax = opts.xMax || 100;
    const xUnit = opts.xUnit || 'ms';
    for (let i = 0; i <= vDivs; i++) {
      const val = (xMax * i) / vDivs;
      const x = padL + (pw * i) / vDivs;
      const txt = i === vDivs ? val.toFixed(0) + ' ' + xUnit : val.toFixed(0);
      ctx.fillText(txt, i === vDivs ? x - 12 : x, h - 8);
    }

    // Title
    ctx.fillStyle = theme.text;
    ctx.font = '600 15px Segoe UI, Calibri, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'Zaman Sinyali', padL, 20);

    // Optional metric badge (RMS / Kurtosis)
    if (opts.badge) {
      ctx.font = '600 12.5px Segoe UI, Calibri, Arial, sans-serif';
      const tw = ctx.measureText(opts.badge).width + 14;
      const bx = w - padR - tw;
      const by = 5;
      ctx.fillStyle = theme.bgSubtle;
      ctx.fillRect(bx, by, tw, 21);
      ctx.fillStyle = opts.badgeColor || theme.cyan;
      ctx.textAlign = 'left';
      ctx.fillText(opts.badge, bx + 7, by + 14);
    }
  };

  /**
   * Draw Frequency / Order / Envelope Spectrum with smart non-overlapping callout labels
   */
  VibPlots.drawSpectrum = function (canvas, freqs, mags, opts) {
    const p = VibPlots.prepCanvas(canvas);
    if (!p) return;
    const { ctx, w, h, theme } = p;
    opts = opts || {};

    const padL = 56, padR = 18, padT = 34, padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    const isDb = !!opts.dB;
    const xScale = opts.orderDivisor ? 1 / opts.orderDivisor : 1; // Hz -> Order
    const xUnit = opts.xUnit || (opts.orderDivisor ? 'X (Order)' : 'Hz');
    const fMaxDisp = opts.fMax || freqs[freqs.length - 1] * xScale;
    const fMinDisp = opts.fMin || 0, fSpan = fMaxDisp - fMinDisp;
    const toX = f => padL + ((f - fMinDisp) / fSpan) * pw;

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const y = padT + (ph * i) / 4;
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + pw, y);
    }
    const xDivs = opts.xDivs || 6;
    for (let i = 0; i <= xDivs; i++) {
      const x = padL + (pw * i) / xDivs;
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + ph);
    }
    ctx.stroke();

    ctx.strokeStyle = theme.gridStrong;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();

    // Optional shaded resonance / bandpass region
    if (opts.band) {
      const x1 = padL + Math.max(0, Math.min(1, (opts.band[0] * xScale - fMinDisp) / fSpan)) * pw;
      const x2 = padL + Math.max(0, Math.min(1, (opts.band[1] * xScale - fMinDisp) / fSpan)) * pw;
      ctx.fillStyle = theme.amberFill;
      ctx.fillRect(x1, padT, Math.max(2, x2 - x1), ph);
      if (opts.bandLabel) {
        ctx.fillStyle = theme.amber;
        ctx.font = '600 12px Segoe UI, Calibri, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(opts.bandLabel, (x1 + x2) / 2, padT + ph - 6);
      }
    }

    // Y range
    let yMax = opts.yMax || 0;
    const dbFloor = -60;
    const dbCeil = 15;
    if (!isDb && !yMax) {
      for (let i = 1; i < freqs.length; i++) {
        if (freqs[i] * xScale > fMaxDisp) break;
        if (freqs[i] * xScale < fMinDisp) continue;
        if (mags[i] > yMax) yMax = mags[i];
      }
      yMax = Math.max(yMax * 1.25, 0.5);
    }

    function valToY(v) {
      if (isDb) {
        const db = 20 * Math.log10(Math.max(v, 1e-5));
        const norm = (db - dbFloor) / (dbCeil - dbFloor);
        return padT + ph - Math.max(0, Math.min(1, norm)) * ph;
      }
      const norm = v / yMax;
      return padT + ph - Math.max(0, Math.min(1, norm)) * ph;
    }

    // Draw spectrum curve + filled area
    const lineColor = opts.color || theme.cyan;
    const fillColor = opts.fillColor || theme.cyanFill;

    ctx.beginPath();
    ctx.moveTo(padL, padT + ph);
    let lastX = padL;
    for (let i = 1; i < freqs.length; i++) {
      const fx = freqs[i] * xScale;
      if (fx > fMaxDisp) break;
      if (fx < fMinDisp) continue;
      const x = toX(fx);
      const y = valToY(mags[i]);
      ctx.lineTo(x, y);
      lastX = x;
    }
    ctx.lineTo(lastX, padT + ph);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    ctx.beginPath();
    for (let i = 1; i < freqs.length; i++) {
      const fx = freqs[i] * xScale;
      if (fx > fMaxDisp) break;
      if (fx < fMinDisp) continue;
      const x = toX(fx);
      const y = valToY(mags[i]);
      if (i === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.65;
    ctx.stroke();

    // Markers (Fault frequency indicators)
    if (opts.markers && opts.markers.length) {
      const placed = [];
      ctx.font = '600 12px Segoe UI, Calibri, Arial, sans-serif';
      for (const m of opts.markers) {
        const fx = m.freq * xScale;
        if (fx <= fMinDisp || fx > fMaxDisp) continue;
        const mx = toX(fx);
        const col = m.color || theme.amber;

        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(mx, padT + 4);
        ctx.lineTo(mx, padT + ph);
        ctx.stroke();
        ctx.restore();

        if (m.label) {
          const tw = ctx.measureText(m.label).width + 10;
          let lx = Math.max(padL + 2, Math.min(padL + pw - tw - 2, mx - tw / 2));
          let ly = padT + 3;
          let shifted = true;
          let guard = 0;
          while (shifted && guard < 6) {
            shifted = false;
            guard++;
            for (const prev of placed) {
              const overlapX = lx < prev.x + prev.w + 5 && lx + tw + 5 > prev.x;
              const overlapY = Math.abs(ly - prev.y) < 20;
              if (overlapX && overlapY) {
                ly += 20;
                shifted = true;
              }
            }
          }
          if (ly < padT + ph - 20) {
            placed.push({ x: lx, y: ly, w: tw });
            ctx.fillStyle = theme.badgeBg;
            ctx.fillRect(lx, ly, tw, 17);
            ctx.fillStyle = col;
            ctx.textAlign = 'center';
            ctx.fillText(m.label, lx + tw / 2, ly + 12.5);
          }
        }
      }
    }

    // Y Axis labels
    ctx.fillStyle = theme.muted;
    ctx.font = '400 12.5px Segoe UI, Calibri, Arial, sans-serif';
    ctx.textAlign = 'right';
    if (isDb) {
      ctx.fillText(dbCeil + ' dB', padL - 6, padT + 9);
      ctx.fillText(((dbCeil + dbFloor) / 2).toFixed(0), padL - 6, padT + ph / 2 + 4);
      ctx.fillText(dbFloor + ' dB', padL - 6, padT + ph);
    } else {
      ctx.fillText(yMax.toFixed(1), padL - 6, padT + 9);
      ctx.fillText((yMax / 2).toFixed(1), padL - 6, padT + ph / 2 + 4);
      ctx.fillText('0', padL - 6, padT + ph);
    }

    // X Axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= xDivs; i++) {
      const val = fMinDisp + (fSpan * i) / xDivs;
      const x = padL + (pw * i) / xDivs;
      const numStr = val >= 100 ? val.toFixed(0) : (val % 1 === 0 ? val.toFixed(0) : val.toFixed(1));
      const txt = i === xDivs ? numStr + ' ' + xUnit : numStr;
      ctx.fillText(txt, i === xDivs ? x - 18 : x, h - 8);
    }

    // Title
    ctx.fillStyle = theme.text;
    ctx.font = '600 15px Segoe UI, Calibri, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'FFT Spektrumu', padL, 20);

    if (opts.badge) {
      ctx.font = '600 12.5px Segoe UI, Calibri, Arial, sans-serif';
      const tw = ctx.measureText(opts.badge).width + 14;
      const bx = w - padR - tw;
      const by = 5;
      ctx.fillStyle = theme.bgSubtle;
      ctx.fillRect(bx, by, tw, 21);
      ctx.fillStyle = opts.badgeColor || lineColor;
      ctx.textAlign = 'left';
      ctx.fillText(opts.badge, bx + 7, by + 14);
    }
  };

  /**
   * Draw Shaft Center Orbit Plot (X-Y Lissajous)
   */
  VibPlots.drawOrbit = function (canvas, xs, ys, opts) {
    const p = VibPlots.prepCanvas(canvas);
    if (!p) return;
    const { ctx, w, h, theme } = p;
    opts = opts || {};

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 + 6;
    const r = Math.min(w, h - 24) * 0.38;

    // Clearance circle
    ctx.strokeStyle = theme.gridStrong;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshairs
    ctx.strokeStyle = theme.grid;
    ctx.beginPath();
    ctx.moveTo(cx - r - 8, cy); ctx.lineTo(cx + r + 8, cy);
    ctx.moveTo(cx, cy - r - 8); ctx.lineTo(cx, cy + r + 8);
    ctx.stroke();

    // Scale
    const maxR = opts.maxR || 1.6;
    ctx.strokeStyle = opts.color || theme.cyan;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < xs.length; i++) {
      const px = cx + (xs[i] / maxR) * r;
      const py = cy - (ys[i] / maxR) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current shaft dot
    if (xs.length) {
      const idx = Math.floor((opts.phaseIdx || 0) % xs.length);
      const px = cx + (xs[idx] / maxR) * r;
      const py = cy - (ys[idx] / maxR) * r;
      ctx.fillStyle = theme.amber;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = theme.text;
    ctx.font = '600 15px Segoe UI, Calibri, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'Mil Yörüngesi (Orbit)', 12, 20);
  };

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  VibPlots.roundRect = roundRect;
  global.VibPlots = VibPlots;
})(window);
