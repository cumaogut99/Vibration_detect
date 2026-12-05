// Sinyal işleme yardımcıları: FFT, genlik spektrumu, zarf (Hilbert), rezonatör, gürültü.
export const TAU = Math.PI * 2;

// Yerinde radix-2 karmaşık FFT (uzunluk 2'nin kuvveti olmalı)
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h;
        const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi;
        re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

export function ifft(re, im) {
  const n = re.length;
  for (let i = 0; i < n; i++) im[i] = -im[i];
  fft(re, im);
  for (let i = 0; i < n; i++) { re[i] /= n; im[i] = -im[i] / n; }
}

// Tek taraflı genlik spektrumu (Hann penceresi, genlik düzeltmeli: tepe yüksekliği = sinüs genliği)
export function ampSpectrum(x, fs) {
  const N = x.length, re = new Float64Array(N), im = new Float64Array(N);
  let mean = 0;
  for (let i = 0; i < N; i++) mean += x[i];
  mean /= N;
  let sw = 0;
  for (let i = 0; i < N; i++) {
    const w = 0.5 - 0.5 * Math.cos(TAU * i / N);
    sw += w;
    re[i] = (x[i] - mean) * w;
  }
  fft(re, im);
  const M = N >> 1, f = new Float32Array(M), a = new Float32Array(M);
  for (let k = 0; k < M; k++) { f[k] = k * fs / N; a[k] = 2 * Math.hypot(re[k], im[k]) / sw; }
  return { f, a };
}

// Bant geçiren + Hilbert dönüşümü ile zarf: |analitik sinyal|
export function envelope(x, fs, flo, fhi) {
  const N = x.length, re = Float64Array.from(x), im = new Float64Array(N);
  fft(re, im);
  for (let k = 0; k < N; k++) {
    const fk = k * fs / N;
    if (k > 0 && k < N / 2 && fk >= flo && fk <= fhi) { re[k] *= 2; im[k] *= 2; }
    else { re[k] = 0; im[k] = 0; }
  }
  ifft(re, im);
  const e = new Float32Array(N);
  for (let i = 0; i < N; i++) e[i] = Math.hypot(re[i], im[i]);
  return e;
}

// 2. dereceden rezonatör (yapısal rezonans). Periyodik tampon için iki tur çalıştırılır.
export function resonate(x, fs, fn, zeta) {
  const w = TAU * fn, r = Math.exp(-zeta * w / fs), th = w * Math.sqrt(1 - zeta * zeta) / fs;
  const a1 = 2 * r * Math.cos(th), a2 = -r * r, N = x.length, y = new Float32Array(N);
  let y1 = 0, y2 = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < N; i++) { const v = x[i] + a1 * y1 + a2 * y2; y2 = y1; y1 = v; y[i] = v; }
  }
  return y;
}

export function maxAbs(a) { let m = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } return m; }

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(TAU * r()); }
export function hash01(k) {
  let h = Math.imul(k | 0, 0x9E3779B1);
  h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
