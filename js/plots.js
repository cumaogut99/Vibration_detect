/* ==========================================================================
   js/plots.js — High-DPI Aerospace Signal Plotter (Waveform, FFT, Envelope, Orbit)
   Supports Dark Telemetry & Light Projector themes seamlessly
   ========================================================================== */
(function (global) {
  'use strict';

  const VibPlots = {};

  function getTheme() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      return {
        bg: '#ffffff',
        bgSubtle: '#f8fafc',
        grid: 'rgba(15, 23, 42, 0.08)',
        gridStrong: 'rgba(15, 23, 42, 0.18)',
        axis: '#475569',
        text: '#0f172a',
        muted: '#64748b',
        cyan: '#0284c7',
        cyanFill: 'rgba(2, 132, 199, 0.14)',
        amber: '#d97706',
        amberFill: 'rgba(217, 119, 6, 0.16)',
        red: '#dc2626',
        green: '#059669',
        purple: '#7c3aed',
        badgeBg: 'rgba(241, 245, 249, 0.92)',
        badgeBorder: 'rgba(15, 23, 42, 0.14)'
      };
    }
    return {
      bg: '#0c1322',
      bgSubtle: '#111a2e',
      grid: 'rgba(148, 163, 184, 0.10)',
      gridStrong: 'rgba(148, 163, 184, 0.24)',
      axis: '#94a3b8',
      text: '#f1f5f9',
      muted: '#94a3b8',
      cyan: '#38bdf8',
      cyanFill: 'rgba(56, 189, 248, 0.18)',
      amber: '#fbbf24',
      amberFill: 'rgba(251, 191, 36, 0.18)',
      red: '#f87171',
      green: '#34d399',
      purple: '#a78bfa',
      badgeBg: 'rgba(15, 23, 42, 0.85)',
      badgeBorder: 'rgba(148, 163, 184, 0.22)'
    };
  }

  VibPlots.theme = getTheme;

  /**
   * Prepare canvas for crisp HiDPI rendering
   */
  VibPlots.prepCanvas = function (canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(100, Math.floor(rect.width));
    const h = Math.max(60, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    const padL = 44, padR = 14, padT = 26, padB = 24;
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
      ctx.font = '600 9.5px system-ui, -apple-system, sans-serif';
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
      for (let i = 0; i < len; i++) {
        const x = padL + (i / (len - 1)) * pw;
        const y = zeroY - (opts.overlay[i] / maxVal) * (ph * 0.46);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Main trace
    ctx.strokeStyle = opts.color || theme.cyan;
    ctx.lineWidth = opts.lineWidth || 1.6;
    ctx.beginPath();
    const len = samples.length;
    const step = Math.max(1, Math.floor(len / Math.max(pw * 2, 400)));
    for (let i = 0; i < len; i += step) {
      const x = padL + (i / (len - 1)) * pw;
      const y = zeroY - (samples[i] / maxVal) * (ph * 0.46);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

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
    ctx.font = '500 10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('+' + maxVal.toFixed(1), padL - 5, padT + 7);
    ctx.fillText('0', padL - 5, zeroY + 3);
    ctx.fillText('-' + maxVal.toFixed(1), padL - 5, padT + ph);

    ctx.textAlign = 'center';
    const xMax = opts.xMax || 100;
    const xUnit = opts.xUnit || 'ms';
    for (let i = 0; i <= vDivs; i++) {
      const val = (xMax * i) / vDivs;
      const x = padL + (pw * i) / vDivs;
      const txt = i === vDivs ? val.toFixed(0) + ' ' + xUnit : val.toFixed(0);
      ctx.fillText(txt, i === vDivs ? x - 8 : x, h - 7);
    }

    // Title
    ctx.fillStyle = theme.text;
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'Zaman Sinyali', padL, 16);

    // Optional metric badge (RMS / Kurtosis)
    if (opts.badge) {
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Consolas, monospace';
      const tw = ctx.measureText(opts.badge).width + 12;
      const bx = w - padR - tw;
      const by = 4;
      ctx.fillStyle = theme.badgeBg;
      ctx.strokeStyle = theme.badgeBorder;
      ctx.lineWidth = 1;
      roundRect(ctx, bx, by, tw, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = opts.badgeColor || theme.cyan;
      ctx.textAlign = 'left';
      ctx.fillText(opts.badge, bx + 6, by + 12);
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

    const padL = 44, padR = 14, padT = 28, padB = 24;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    const isDb = !!opts.dB;
    const xScale = opts.orderDivisor ? 1 / opts.orderDivisor : 1; // Hz -> Order
    const xUnit = opts.xUnit || (opts.orderDivisor ? 'X (Order)' : 'Hz');
    const fMaxDisp = opts.fMax || freqs[freqs.length - 1] * xScale;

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

    // Optional shaded resonance / bandpass region
    if (opts.band) {
      const x1 = padL + Math.max(0, Math.min(1, (opts.band[0] * xScale) / fMaxDisp)) * pw;
      const x2 = padL + Math.max(0, Math.min(1, (opts.band[1] * xScale) / fMaxDisp)) * pw;
      ctx.fillStyle = theme.amberFill;
      ctx.fillRect(x1, padT, Math.max(2, x2 - x1), ph);
      if (opts.bandLabel) {
        ctx.fillStyle = theme.amber;
        ctx.font = '600 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(opts.bandLabel, (x1 + x2) / 2, padT + ph - 5);
      }
    }

    // Y range
    let yMax = opts.yMax || 0;
    const dbFloor = -60;
    const dbCeil = 15;
    if (!isDb && !yMax) {
      for (let i = 1; i < freqs.length; i++) {
        if (freqs[i] * xScale > fMaxDisp) break;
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
      const x = padL + (fx / fMaxDisp) * pw;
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
      const x = padL + (fx / fMaxDisp) * pw;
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
      ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Consolas, monospace';
      for (const m of opts.markers) {
        const fx = m.freq * xScale;
        if (fx <= 0 || fx > fMaxDisp) continue;
        const mx = padL + (fx / fMaxDisp) * pw;
        const col = m.color || theme.amber;

        // Vertical dashed guide
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(mx, padT + 4);
        ctx.lineTo(mx, padT + ph);
        ctx.stroke();
        ctx.restore();

        // Label pill with robust multi-pass collision shift
        if (m.label) {
          const tw = ctx.measureText(m.label).width + 8;
          let lx = Math.max(padL + 2, Math.min(padL + pw - tw - 2, mx - tw / 2));
          let ly = padT + 3;
          let shifted = true;
          let guard = 0;
          while (shifted && guard < 6) {
            shifted = false;
            guard++;
            for (const prev of placed) {
              const overlapX = lx < prev.x + prev.w + 3 && lx + tw + 3 > prev.x;
              const overlapY = Math.abs(ly - prev.y) < 15.5;
              if (overlapX && overlapY) {
                ly += 15.5;
                shifted = true;
              }
            }
          }
          if (ly < padT + ph - 18) {
            placed.push({ x: lx, y: ly, w: tw });
            ctx.fillStyle = theme.badgeBg;
            ctx.strokeStyle = col;
            ctx.lineWidth = 1;
            roundRect(ctx, lx, ly, tw, 13.5, 3);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.textAlign = 'center';
            ctx.fillText(m.label, lx + tw / 2, ly + 10);
          }
        }
      }
    }

    // Y Axis labels
    ctx.fillStyle = theme.muted;
    ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textAlign = 'right';
    if (isDb) {
      ctx.fillText(dbCeil + ' dB', padL - 5, padT + 7);
      ctx.fillText(((dbCeil + dbFloor) / 2).toFixed(0), padL - 5, padT + ph / 2 + 3);
      ctx.fillText(dbFloor + ' dB', padL - 5, padT + ph);
    } else {
      ctx.fillText(yMax.toFixed(1), padL - 5, padT + 7);
      ctx.fillText((yMax / 2).toFixed(1), padL - 5, padT + ph / 2 + 3);
      ctx.fillText('0', padL - 5, padT + ph);
    }

    // X Axis labels
    ctx.textAlign = 'center';
    for (let i = 0; i <= xDivs; i++) {
      const val = (fMaxDisp * i) / xDivs;
      const x = padL + (pw * i) / xDivs;
      const numStr = val >= 100 ? val.toFixed(0) : (val % 1 === 0 ? val.toFixed(0) : val.toFixed(1));
      const txt = i === xDivs ? numStr + ' ' + xUnit : numStr;
      ctx.fillText(txt, i === xDivs ? x - 14 : x, h - 7);
    }

    // Title
    ctx.fillStyle = theme.text;
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'FFT Spektrumu', padL, 16);

    if (opts.badge) {
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Consolas, monospace';
      const tw = ctx.measureText(opts.badge).width + 12;
      const bx = w - padR - tw;
      const by = 4;
      ctx.fillStyle = theme.badgeBg;
      ctx.strokeStyle = theme.badgeBorder;
      ctx.lineWidth = 1;
      roundRect(ctx, bx, by, tw, 17, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = opts.badgeColor || lineColor;
      ctx.textAlign = 'left';
      ctx.fillText(opts.badge, bx + 6, by + 12);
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
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.title || 'Mil Yörüngesi (Orbit)', 10, 16);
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
