/* ==========================================================================
   js/dsp.js — Real-Time Signal Processing Engine (Radix-2 FFT & Hilbert Envelope)
   Zero-dependency, deterministic, aerospace diagnostics grade
   ========================================================================== */
(function (global) {
  'use strict';

  const VibDSP = {};

  /**
   * In-place Radix-2 Cooley-Tukey FFT (inverse = true for IFFT)
   * Length N must be a power of 2.
   */
  function fftRadix2(re, im, inverse) {
    const n = re.length;
    // Bit-reversal permutation
    let j = 0;
    for (let i = 0; i < n; i++) {
      if (i < j) {
        let tr = re[i]; re[i] = re[j]; re[j] = tr;
        let ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
      let m = n >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    const sign = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const angleStep = (sign * 2 * Math.PI) / size;
      const wStepRe = Math.cos(angleStep);
      const wStepIm = Math.sin(angleStep);

      for (let start = 0; start < n; start += size) {
        let wRe = 1;
        let wIm = 0;
        for (let k = 0; k < half; k++) {
          const evenIdx = start + k;
          const oddIdx = evenIdx + half;
          const tRe = wRe * re[oddIdx] - wIm * im[oddIdx];
          const tIm = wRe * im[oddIdx] + wIm * re[oddIdx];

          re[oddIdx] = re[evenIdx] - tRe;
          im[oddIdx] = im[evenIdx] - tIm;
          re[evenIdx] += tRe;
          im[evenIdx] += tIm;

          const nextWRe = wRe * wStepRe - wIm * wStepIm;
          wIm = wRe * wStepIm + wIm * wStepRe;
          wRe = nextWRe;
        }
      }
    }

    if (inverse) {
      for (let i = 0; i < n; i++) {
        re[i] /= n;
        im[i] /= n;
      }
    }
  }

  // Cache Hanning windows by length
  const hannCache = {};
  function getHann(n) {
    if (!hannCache[n]) {
      const w = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
      }
      hannCache[n] = w;
    }
    return hannCache[n];
  }

  /**
   * Compute basic time-domain diagnostic statistics
   */
  VibDSP.stats = function (samples) {
    const n = samples.length;
    if (!n) return { mean: 0, rms: 0, peak: 0, crest: 0, kurtosis: 3 };
    let sum = 0;
    for (let i = 0; i < n; i++) sum += samples[i];
    const mean = sum / n;

    let m2 = 0;
    let m4 = 0;
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const d = samples[i] - mean;
      const d2 = d * d;
      m2 += d2;
      m4 += d2 * d2;
      const a = Math.abs(d);
      if (a > peak) peak = a;
    }
    const variance = m2 / n;
    const rms = Math.sqrt(variance);
    const crest = rms > 1e-9 ? peak / rms : 0;
    const kurtosis = variance > 1e-12 ? (m4 / n) / (variance * variance) : 3;
    return { mean, rms, peak, crest, kurtosis };
  };

  /**
   * Compute single-sided Hanning-windowed magnitude spectrum
   * Coherent gain corrected (x4/N for single-sided Hann) so A*sin gives peak ~ A
   */
  VibDSP.spectrum = function (samples, fs) {
    const n = samples.length;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    const win = getHann(n);

    // Remove DC mean first
    let mean = 0;
    for (let i = 0; i < n; i++) mean += samples[i];
    mean /= n;

    for (let i = 0; i < n; i++) {
      re[i] = (samples[i] - mean) * win[i];
    }

    fftRadix2(re, im, false);

    const half = n >> 1;
    const freqs = new Float64Array(half);
    const mags = new Float64Array(half);
    const magsDb = new Float64Array(half);
    const scale = 4.0 / n; // 2 (single-sided) * 2 (Hann coherent gain) / N

    for (let k = 0; k < half; k++) {
      freqs[k] = (k * fs) / n;
      const mag = Math.hypot(re[k], im[k]) * (k === 0 ? 2.0 / n : scale);
      mags[k] = mag;
      magsDb[k] = 20 * Math.log10(Math.max(mag, 1e-5));
    }

    return {
      freqs,
      mags,
      magsDb,
      df: fs / n,
      stats: VibDSP.stats(samples)
    };
  };

  /**
   * Compute genuine Hilbert Transform Envelope (Demodulation) Spectrum:
   * 1. FFT of raw signal
   * 2. Bandpass filter [fLow, fHigh] + analytic doubling (2*X[k] on positive freqs)
   * 3. IFFT -> analytic signal z(t)
   * 4. Envelope e(t) = |z(t)|
   * 5. Remove DC, apply Hanning window, FFT -> Envelope Spectrum
   */
  VibDSP.envelope = function (samples, fs, fLow, fHigh) {
    const n = samples.length;
    const re = new Float64Array(n);
    const im = new Float64Array(n);

    let mean = 0;
    for (let i = 0; i < n; i++) mean += samples[i];
    mean /= n;
    for (let i = 0; i < n; i++) re[i] = samples[i] - mean;

    fftRadix2(re, im, false);

    const half = n >> 1;
    const kLow = Math.max(1, Math.floor((fLow * n) / fs));
    const kHigh = Math.min(half - 1, Math.ceil((fHigh * n) / fs));

    // Zero outside [kLow, kHigh] and zero all negative frequencies
    for (let k = 0; k < n; k++) {
      if (k >= kLow && k <= kHigh) {
        // Smooth cosine taper at band edges (3 bins) to avoid ringing
        let gain = 2.0;
        if (k - kLow < 3) gain *= 0.5 * (1 - Math.cos((Math.PI * (k - kLow + 1)) / 4));
        if (kHigh - k < 3) gain *= 0.5 * (1 - Math.cos((Math.PI * (kHigh - k + 1)) / 4));
        re[k] *= gain;
        im[k] *= gain;
      } else {
        re[k] = 0;
        im[k] = 0;
      }
    }

    fftRadix2(re, im, true);

    const envTime = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      envTime[i] = Math.hypot(re[i], im[i]);
    }

    const spec = VibDSP.spectrum(envTime, fs);
    return {
      envTime,
      freqs: spec.freqs,
      mags: spec.mags,
      magsDb: spec.magsDb,
      df: spec.df
    };
  };

  /**
   * Fast deterministic PRNG (Mulberry32) for clean repeatable noise
   */
  VibDSP.prng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /**
   * Approximate Gaussian noise using Box-Muller / sum of uniforms
   */
  VibDSP.gauss = function (rand) {
    return (rand() + rand() + rand() + rand() - 2.0) * 0.866;
  };

  /* ---- Streaming helpers: signals as functions of an absolute sample index ---- */
  function hash32(k, seed) {
    let h = (k | 0) ^ Math.imul(seed | 0, 0x9E3779B1);
    h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B);
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  /** Uniform [0,1) noise tied to sample index k (same k → same value) */
  VibDSP.uniformAt = function (k, seed) { return hash32(k, seed || 1); };
  /** Approx. unit Gaussian noise tied to sample index k */
  VibDSP.noiseAt = function (k, seed) {
    seed = seed || 1;
    return (hash32(k, seed) + hash32(k, seed + 7919) + hash32(k, seed + 104729) + hash32(k, seed + 1299709) - 2.0) * 1.732;
  };

  /**
   * Sweep display for a live time record.
   * gen(k) returns the sample at absolute index k. The display window holds L samples;
   * a write cursor moves left→right, taking sweepSec seconds of presentation time
   * per window, so data visibly flows to the right like a scope/monitor sweep.
   * Returns {disp, sweep (0..1), k} where k is the newest absolute index.
   */
  VibDSP.sweep = function (gen, L, t, sweepSec) {
    // offset by a whole number of windows so every index (and every FFT record) is ≥ 0
    const off = L * Math.ceil(65536 / L);
    const K = off + Math.floor((t * L) / (sweepSec || 3));
    const c = K % L;
    const base = K - c;
    const disp = new Float64Array(L);
    for (let i = 0; i < L; i++) disp[i] = gen(i <= c ? base + i : base - L + i);
    return { disp, sweep: c / (L - 1), k: K };
  };
  /** Contiguous record of N samples ending at absolute index K (for FFT) */
  VibDSP.record = function (gen, N, K) {
    const out = new Float64Array(N);
    const k0 = K - N + 1;
    for (let i = 0; i < N; i++) out[i] = gen(k0 + i);
    return out;
  };

  global.VibDSP = VibDSP;
})(window);
