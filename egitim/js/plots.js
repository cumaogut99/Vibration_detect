// Zaman sinyali ve FFT çizimi (Canvas 2D). Renkler CSS değişkenlerinden çözülür.
export const TH = {};
const KEYS = ['ink', 'muted', 'line', 'card', 'cobalt', 'accent', 'grid', 'zone'];
let probe;
export function refreshTheme() {
  if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe); }
  for (const k of KEYS) { probe.style.color = `var(--${k})`; TH[k] = getComputedStyle(probe).color; }
}

const FONT = 'Inter, system-ui, sans-serif';
const HEAD = '"Space Grotesk", Inter, sans-serif';

function prep(cv) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}

export function niceStep(range, n) {
  const raw = range / Math.max(1, n), mag = 10 ** Math.floor(Math.log10(raw)), r = raw / mag;
  return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
}
export function fmt(v, d = 0) {
  return Number(v).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
}
const decFor = step => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));

function header(g, w, title, right) {
  g.font = `600 14px ${HEAD}`; g.fillStyle = TH.ink; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillText(title, 12, 18);
  if (right) { g.font = `12px ${FONT}`; g.fillStyle = TH.muted; g.textAlign = 'right'; g.fillText(right, w - 12, 18); }
}

function yAxis(g, L, R, w, Y, lo, hi, nTicks, unitFmt) {
  const st = niceStep(hi - lo, nTicks), d = decFor(st);
  g.font = `11px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) {
    const y = Math.round(Y(v)) + 0.5;
    g.strokeStyle = TH.grid; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y); g.lineTo(w - R, y); g.stroke();
    g.fillStyle = TH.muted; g.fillText(unitFmt ? unitFmt(v, d) : fmt(v, d), L - 6, y);
  }
}

// o: {x, fs, t, win, peak, comps, compColors, overlay, title, yLabel}
export function drawTime(cv, o) {
  const { g, w, h } = prep(cv);
  const L = 48, R = 12, T = 28, B = 26, pw = w - L - R, ph = h - T - B;
  if (pw < 40 || ph < 30) return;
  header(g, w, o.title || 'Zaman sinyali', o.yLabel);
  const ymax = o.peak * 1.15, Y = v => T + ph / 2 - v / ymax * ph / 2;
  yAxis(g, L, R, w, Y, -ymax, ymax, ph < 140 ? 2 : 4);

  const ms = o.win < 0.5, mul = ms ? 1000 : 1, t0 = o.t - o.win;
  const X = tt => L + (tt - t0) / o.win * pw;
  const st = niceStep(o.win * mul, pw < 360 ? 3 : 6), d = decFor(st);
  const unitTxt = ms ? 'ms önce · şimdi = 0' : 's önce · şimdi = 0';
  g.font = `11px ${FONT}`;
  const lim = w - R - g.measureText(unitTxt).width - 22;
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let v = -Math.floor(o.win * mul / st) * st; v <= 1e-9; v += st) {
    const x = Math.round(L + pw + v / mul / o.win * pw) + 0.5;
    g.strokeStyle = TH.grid; g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + ph); g.stroke();
    if (x < lim) { g.fillStyle = TH.muted; g.fillText(fmt(Math.abs(v) < 1e-9 ? 0 : v, d), x, T + ph + 6); }
  }
  g.textAlign = 'right'; g.fillStyle = TH.muted; g.fillText(unitTxt, w - R, T + ph + 6);

  const N = o.x.length, fs = o.fs, n0 = Math.floor(t0 * fs), n1 = Math.ceil(o.t * fs);
  const at = (a, n) => a[((n % N) + N) % N];
  g.save(); g.beginPath(); g.rect(L, T - 2, pw, ph + 4); g.clip();
  const series = (a, color, lw) => {
    g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath();
    const cnt = n1 - n0;
    if (cnt <= pw * 2) {
      for (let n = n0; n <= n1; n++) { const x = X(n / fs), y = Y(at(a, n)); n === n0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    } else {
      const per = cnt / pw;
      for (let px = 0; px < pw; px++) {
        const a0 = n0 + Math.floor(px * per), a1 = n0 + Math.floor((px + 1) * per);
        let mn = Infinity, mx = -Infinity;
        for (let n = a0; n <= a1; n++) { const v = at(a, n); if (v < mn) mn = v; if (v > mx) mx = v; }
        g.moveTo(L + px + 0.5, Y(mx)); g.lineTo(L + px + 0.5, Y(mn) + 0.5);
      }
    }
    g.stroke();
  };
  if (o.comps) o.comps.forEach((c, i) => series(c, o.compColors[i], 1.3));
  series(o.x, TH.cobalt, o.overlay ? 1.1 : 1.6);
  if (o.overlay) series(o.overlay, TH.accent, 2);
  g.restore();

  // "şimdi" imleci
  const u = o.t * fs, i = Math.floor(u), fr = u - i, cur = at(o.x, i) * (1 - fr) + at(o.x, i + 1) * fr;
  g.fillStyle = TH.card; g.strokeStyle = TH.cobalt; g.lineWidth = 2;
  g.beginPath(); g.arc(L + pw, Y(cur), 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
}

// o: {f, a, fmin, fmax, markers:[{f,label,hot,color,minor}], bands:[{f0,f1,label}], db, hover, title, unit}
export function drawSpec(cv, o) {
  const { g, w, h } = prep(cv);
  const L = 48, R = 12, T = 28, B = 26, pw = w - L - R, ph = h - T - B;
  if (pw < 40 || ph < 30) return;
  header(g, w, o.title || 'FFT genlik spektrumu', o.db ? 'dB (en yüksek tepeye göre)' : `genlik (${o.unit})`);
  const { f, a } = o, df = f[1], span = o.fmax - o.fmin;
  const k0 = Math.max(1, Math.floor(o.fmin / df)), k1 = Math.min(a.length - 1, Math.ceil(o.fmax / df));
  let amax = 1e-12;
  for (let k = k0; k <= k1; k++) if (a[k] > amax) amax = a[k];
  const val = o.db ? v => Math.max(-60, 20 * Math.log10(v / amax + 1e-12)) : v => v;
  const lo = o.db ? -60 : 0, hi = o.db ? 12 : amax * 1.32;
  const X = fr => L + (fr - o.fmin) / span * pw, Y = v => T + ph - (v - lo) / (hi - lo) * ph;
  yAxis(g, L, R, w, Y, lo, o.db ? 0 : hi, ph < 140 ? 2 : 4);

  const st = niceStep(span, pw < 360 ? 4 : 8), d = decFor(st);
  g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `11px ${FONT}`;
  const lim = w - R - g.measureText('frekans (Hz)').width - 22;
  for (let v = Math.ceil(o.fmin / st) * st; v <= o.fmax + 1e-9; v += st) {
    const x = Math.round(X(v)) + 0.5;
    g.strokeStyle = TH.grid; g.beginPath(); g.moveTo(x, T); g.lineTo(x, T + ph); g.stroke();
    if (x < lim) { g.fillStyle = TH.muted; g.fillText(fmt(v, d), x, T + ph + 6); }
  }
  g.textAlign = 'right'; g.fillText('frekans (Hz)', w - R, T + ph + 6.1);

  g.save(); g.beginPath(); g.rect(L, T - 2, pw, ph + 4); g.clip();
  for (const b of o.bands || []) {
    const x0 = X(b.f0), x1 = X(b.f1);
    g.fillStyle = TH.accent; g.globalAlpha = 0.09; g.fillRect(x0, T, x1 - x0, ph); g.globalAlpha = 1;
    g.fillStyle = TH.accent; g.font = `500 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText(b.label, (x0 + x1) / 2, T + 30);
  }
  // spektrum çizgisi: piksel başına tepe (dar tepeler kaybolmasın)
  const pts = [];
  if (k1 - k0 > pw) {
    for (let px = 0; px <= pw; px++) {
      const ka = Math.max(k0, Math.floor((o.fmin + px / pw * span) / df)), kb = Math.min(k1, Math.floor((o.fmin + (px + 1) / pw * span) / df));
      let m = 0; for (let k = ka; k <= Math.max(ka, kb); k++) if (a[k] > m) m = a[k];
      pts.push([L + px, Y(val(m))]);
    }
  } else for (let k = k0; k <= k1; k++) pts.push([X(f[k]), Y(val(a[k]))]);
  g.beginPath(); g.moveTo(pts[0][0], T + ph);
  pts.forEach(p => g.lineTo(p[0], p[1]));
  g.lineTo(pts[pts.length - 1][0], T + ph); g.closePath();
  g.fillStyle = TH.cobalt; g.globalAlpha = 0.13; g.fill(); g.globalAlpha = 1;
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.strokeStyle = TH.cobalt; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke();

  // işaretleyiciler (beklenen arıza frekansları)
  const rows = [-1e9, -1e9, -1e9];
  const ms = (o.markers || []).filter(m => m.f >= o.fmin && m.f <= o.fmax).sort((p, q) => p.f - q.f);
  g.font = `500 11px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  for (const m of ms) {
    const x = Math.round(X(m.f)) + 0.5, col = m.color || (m.hot ? TH.accent : TH.muted);
    g.strokeStyle = col; g.globalAlpha = m.minor ? 0.45 : 0.85; g.setLineDash([3, 3]); g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, m.label ? T + 8 : T + ph * 0.35); g.lineTo(x, T + ph); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    if (!m.label) continue;
    const tw = g.measureText(m.label).width + 10;
    let r = rows.findIndex(e => e < x - tw / 2 - 2);
    if (r < 0) continue;
    rows[r] = x + tw / 2;
    const y = T + 8 + r * 17, xl = Math.min(Math.max(x, L + tw / 2), L + pw - tw / 2);
    g.fillStyle = m.hot ? TH.accent : TH.card; g.strokeStyle = col; g.lineWidth = 1;
    g.beginPath(); g.roundRect(xl - tw / 2, y - 8, tw, 16, 3); g.fill(); g.stroke();
    g.fillStyle = m.hot ? '#fff' : (m.color || TH.ink); g.fillText(m.label, xl, y + 0.5);
  }
  g.restore();

  // fareyle okuma
  if (o.hover != null && o.hover >= L && o.hover <= L + pw) {
    const fr = o.fmin + (o.hover - L) / pw * span;
    let kb = Math.round(fr / df);
    const rad = Math.max(2, Math.round(4 * span / pw / df));
    for (let k = Math.max(k0, kb - rad); k <= Math.min(k1, kb + rad); k++) if (a[k] > a[kb]) kb = k;
    kb = Math.min(Math.max(kb, k0), k1);
    const x = X(f[kb]), y = Y(val(a[kb]));
    g.strokeStyle = TH.ink; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(x + 0.5, T); g.lineTo(x + 0.5, T + ph); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = TH.accent; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
    const txt = `${fmt(f[kb], df < 1 ? 2 : 0)} Hz · ${o.db ? fmt(val(a[kb]), 1) + ' dB' : fmt(a[kb], 3) + ' ' + o.unit}`;
    g.font = `600 12px ${FONT}`; const tw = g.measureText(txt).width + 14;
    const bx = Math.min(Math.max(x - tw / 2, L), L + pw - tw);
    g.fillStyle = TH.ink; g.beginPath(); g.roundRect(bx, T + ph - 26, tw, 20, 4); g.fill();
    g.fillStyle = TH.card; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, bx + 7, T + ph - 16);
  }
}
