"""Sinyal işleme: genlik spektrumu, zarf (Hilbert), yapısal rezonatör, yardımcılar."""
import numpy as np
from scipy.signal import lfilter

TAU = 2 * np.pi


def amp_spectrum(x, fs):
    """Tek taraflı genlik spektrumu (periyodik Hann, genlik düzeltmeli: tepe = sinüs genliği)."""
    x = np.asarray(x, float)
    N = len(x)
    w = 0.5 - 0.5 * np.cos(TAU * np.arange(N) / N)
    X = np.fft.rfft((x - x.mean()) * w)
    a = 2 * np.abs(X) / w.sum()
    f = np.fft.rfftfreq(N, 1 / fs)
    return f[: N // 2], a[: N // 2]


def envelope(x, fs, flo, fhi):
    """Bant geçiren + Hilbert dönüşümüyle zarf: |analitik sinyal|."""
    N = len(x)
    X = np.fft.fft(x)
    f = np.fft.fftfreq(N, 1 / fs)
    H = np.zeros(N)
    k = np.arange(N)
    H[(k > 0) & (k < N // 2) & (f >= flo) & (f <= fhi)] = 2.0
    return np.abs(np.fft.ifft(X * H))


def resonate(x, fs, fn, zeta):
    """2. dereceden rezonatör; periyodik tampon için iki tur çalıştırılır (sürekli rejim)."""
    w = TAU * fn
    r = np.exp(-zeta * w / fs)
    th = w * np.sqrt(1 - zeta ** 2) / fs
    y = lfilter([1.0], [1.0, -2 * r * np.cos(th), r * r], np.r_[x, x])
    return y[len(x):]


def hash01(k):
    """Olay indeksine bağlı tekrarlanabilir 0..1 sayı (darbe genliği saçılımı)."""
    v = np.sin(np.asarray(k, float) * 12.9898 + 78.233) * 43758.5453
    return v - np.floor(v)


def max_abs(a):
    return float(np.max(np.abs(a))) if len(a) else 0.0
