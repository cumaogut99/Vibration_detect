"""Ders 4 — Alternatör ön rulmanı (6203): BPFO/BPFI/BSF/FTF, darbe-rezonans ve zarf analizi."""
import math

import numpy as np
import pyvista as pv

from ..dsp import TAU, hash01, envelope, amp_spectrum
from ..engine import box, cyl, sphere, torus, lathe, tube_path, rz, mat, paint, glass
from ..fmt import fmt

NB, DD, RP = 8, 6.75 / 28.5, 2.0
RB = DD * RP
W = 1.0
G = RB * 1.03
FN, TD, BAND = 3300.0, 0.00055, (2300.0, 4500.0)


def freqs(f):
    return dict(BPFO=NB / 2 * f * (1 - DD), BPFI=NB / 2 * f * (1 + DD), FTF=f / 2 * (1 - DD), BSF=f / (2 * DD) * (1 - DD * DD))


def load(a):
    """Yük bölgesi üstte (kayış yukarı çeker)."""
    return 0.12 + 0.88 * np.maximum(0, np.cos(a - math.pi / 2)) ** 1.5


def groove(y):
    return math.sqrt(max(0.0, G * G - y * y))


def last_event(t, f, F, fault):
    """Aktif arızanın son darbesinden bu yana geçen süre (tau), olay no (k) ve yük katsayısı (L)."""
    t = np.asarray(t, float)
    if fault == "dis":
        ph = NB * (F["FTF"] * t - 0.25)
        k = np.floor(ph)
        return (ph - k) / F["BPFO"], k, np.ones_like(t)
    if fault == "ic":
        ph = NB * ((f - F["FTF"]) * t + 0.25)
        k = np.floor(ph)
        tau = (ph - k) / F["BPFI"]
        return tau, k, load(TAU * f * (t - tau) + math.pi / 2)
    if fault == "bilye":
        ph = TAU * F["FTF"] * t * (1 + RP / RB) / math.pi
        k = np.floor(ph)
        tau = (ph - k) / (2 * F["BSF"])
        return tau, k, load(TAU * F["FTF"] * (t - tau))
    return None


class Rulman:
    id = "rulman"
    tab = "Alternatör rulmanı"
    title = "Alternatör rulmanı: darbe, rezonans ve zarf analizi"
    camera = dict(pos=(2.6, 2.4, 11.2), target=(0, 1.0, 0))
    speed, exag = 0.003, 1.0
    controls = [
        dict(id="rpm", type="range", label="Alternatör devri", min=1800, max=7200, step=60, value=3780, unit="d/dk"),
        dict(id="fault", type="select", label="Rulman durumu", value="dis",
             options=[("saglam", "Sağlam rulman"), ("dis", "Dış bilezikte çukurcuk (BPFO)"),
                      ("ic", "İç bilezikte çukurcuk (BPFI)"), ("bilye", "Bilyede hasar (BSF)")]),
        dict(id="sev", type="range", label="Hasar şiddeti", min=0.2, max=2, step=0.1, value=1.0, unit="×"),
        dict(id="mode", type="select", label="Spektrum türü", value="ham",
             options=[("ham", "Ham FFT (0 – 8 kHz)"), ("zarf", "Zarf (envelope) spektrumu")]),
    ]

    def build(self, st):
        st.floor(-4.2)
        g = st.root
        H = self.house = st.node()
        ys = np.linspace(0.42, -0.42, 17)
        Ro, shO, shI = RP + RB + 0.5, RP + groove(0.42), RP - groove(0.42)
        outer = [(Ro, -W / 2), (Ro, W / 2), (shO, W / 2)] + [(RP + groove(y), y) for y in ys] + [(shO, -W / 2), (Ro, -W / 2)]
        inner = [(0.8, W / 2), (shI, W / 2)] + [(RP - groove(y), y) for y in ys] + [(shI, -W / 2), (0.8, -W / 2), (0.8, W / 2)]
        st.mesh(H, lathe(outer, "z", 128), **mat("steel"))

        self.inner = st.node(H)
        I = self.inner
        st.mesh(I, lathe(inner, "z", 128), **mat("steel"))
        st.mesh(I, cyl(0.8, 5.2, "z", (0, 0, -0.9), 48), **mat("iron"))
        st.mesh(I, box(0.22, 0.12, 5.2, (0, 0.8, -0.9)), **paint("#1240e0"))
        st.mesh(I, cyl(1.0, 0.7, "z", (0, 0, 1.75), 56), **glass("#3a4256", 0.35))
        for z in (1.55, 1.75, 1.95):
            st.mesh(I, torus(1.0, 0.05, "z", 56).translate((0, 0, z), inplace=False), **glass("#3a4256", 0.45))
        # kayış (yukarı çeker)
        belt = glass("#15171c", 0.32)
        for x in (-1.06, 1.06):
            st.mesh(g, box(0.1, 4.6, 0.6, (x, 2.3, 1.75)), **belt)
        arc = np.linspace(math.pi, TAU, 40)
        st.mesh(g, tube_path(np.c_[1.06 * np.cos(arc), 1.06 * np.sin(arc), np.full(40, 1.75)], 0.07), **belt)

        # kafes
        self.cage = st.node(H)
        parts = [torus(RP, 0.06, "z", 96).translate((0, 0, z), inplace=False) for z in (-0.43, 0.43)]
        for i in range(NB):
            a = (i + 0.5) * TAU / NB
            parts.append(box(0.1, 0.18, 0.86).rotate_z(math.degrees(a), inplace=False).translate((RP * math.cos(a), RP * math.sin(a), 0), inplace=False))
        st.mesh(self.cage, pv.merge(parts), **mat("brass"))

        # bilyeler (dönüşü gösteren nokta ile)
        self.balls, self.dots = [], []
        for i in range(NB):
            b = st.node(H)
            st.mesh(b, sphere(RB, res=40), **mat("steel"))
            dot = st.node(b)
            d_ok = st.mesh(dot, sphere(0.075, (RB * 0.97, 0, 0), 14), **mat("dark"))
            self.balls.append(b)
            self.dots.append((dot, d_ok))
        self.bad_dot = st.node(self.balls[0])
        st.mesh(self.bad_dot, sphere(0.13, (RB * 0.93, 0, 0), 16), **paint("#e0412b", 0.1, 0.5))

        # hasar işaretleri
        self.pitO = st.node(H)
        st.mesh(self.pitO, box(0.34, 0.05, 0.42, (0, RP + G - 0.01, 0)), **paint("#7a1408", 0.2, 0.8))
        self.pitI = st.node(I)
        st.mesh(self.pitI, box(0.34, 0.05, 0.42, (0, RP - G + 0.01, 0)), **paint("#7a1408", 0.2, 0.8))
        self.lblO = st.label(self.pitO, "Dış bilezik hasarı", (0, RP + G - 0.75, 0.8), "hot")
        self.lblI = st.label(self.pitI, "İç bilezik hasarı", (0, RP - G - 0.35, 0.6), "hot")
        self.lblB = st.label(H, "Hasarlı bilye", (0, 0, 0), "hot")

        # yük bölgesi yayı
        za = np.linspace(math.pi / 2 - 1.0, math.pi / 2 + 1.0, 48)
        st.mesh(H, tube_path(np.c_[(Ro + 0.16) * np.cos(za), (Ro + 0.16) * np.sin(za), np.full(48, 0.52)], 0.07),
                color="#e0412b", opacity=0.45, lighting=False)
        st.label(H, "Yük bölgesi (kayış gerginliği)", (-2.3, Ro + 0.55, 0.6))

        st.mesh(g, cyl(3.4, 2.6, "z", (0, 0, -2.0), 72), **glass("#46506a", 0.18))
        st.label(g, "Alternatör gövdesi", (-3.7, 0.8, -2.0))
        st.label(g, "Kasnak (yarı saydam)", (0, -1.45, 2.1))
        st.label(g, "Kayış", (-1.06, 4.4, 1.75))
        st.label(H, "Kafes", (RP * 0.72, -RP * 0.72, 0.55))
        st.sensor(H, (1.4, Ro - 0.25, 0))
        self.flash = st.glow(H, "#ff4020", 0.75)

    def update(self, st, p):
        flt = p["fault"]
        self.pitO.visible = flt == "dis"
        self.pitI.visible = flt == "ic"
        self.lblB.visible = self.bad_dot.visible = flt == "bilye"

    def signal(self, p):
        fs = N = 32768
        f = p["rpm"] / 60
        F = freqs(f)
        t = np.arange(N) / fs
        x = 0.06 * np.cos(TAU * f * t) + 0.1 * np.random.default_rng(9).standard_normal(N)
        ev = last_event(t, f, F, p["fault"])
        if ev is not None:
            tau, k, Lf = ev
            x += p["sev"] * 1.7 * Lf * (0.8 + 0.4 * hash01(k)) * np.exp(-tau / TD) * np.sin(TAU * FN * tau)
        zarf = p["mode"] == "zarf"
        env = envelope(x, fs, *BAND) if zarf else None
        spec = amp_spectrum(env if zarf else x, fs)

        flt = p["fault"]
        if not zarf:
            markers = [dict(f=f, label="1×")]
        else:
            markers = [dict(f=f, label="1×", minor=True)]
            if flt in ("dis", "saglam"):
                markers += [dict(f=k * F["BPFO"], label="BPFO" if k == 1 else f"{k}×BPFO", hot=flt == "dis", minor=flt == "saglam") for k in (1, 2, 3, 4)]
            if flt in ("ic", "saglam"):
                markers += [dict(f=k * F["BPFI"], label="BPFI" if k == 1 else "2×BPFI", hot=flt == "ic", minor=flt == "saglam") for k in (1, 2)]
                if flt == "ic":
                    markers += [dict(f=k * F["BPFI"] + sg * f, label="", hot=True, minor=True) for k in (1, 2) for sg in (-1, 1)]
            if flt in ("bilye", "saglam"):
                markers += [dict(f=2 * F["BSF"], label="2×BSF", hot=flt == "bilye", minor=flt == "saglam"),
                            dict(f=F["FTF"], label="FTF", hot=flt == "bilye", minor=flt == "saglam")]
                if flt == "bilye":
                    markers += [dict(f=2 * F["BSF"] + sg * F["FTF"], label="", hot=True, minor=True) for sg in (-1, 1)]
        return dict(fs=fs, x=x, spec=spec, markers=markers, overlay=env,
                    bands=[] if zarf else [dict(f0=BAND[0], f1=BAND[1], label="yapısal rezonans bandı")],
                    fmin=0, fmax=2.6 * F["BPFI"] if zarf else 8000, window=0.045,
                    y_label="ivme (g) · turuncu: zarf" if zarf else "gövde ivmesi (g)", unit="g",
                    spec_title="Zarf spektrumu — darbelerin tekrar frekansı" if zarf else "Ham FFT — darbeler kHz rezonansını uyarır")

    def animate(self, st, t, p, sig):
        f = p["rpm"] / 60
        F = freqs(f)
        th, thc = TAU * f * t, TAU * F["FTF"] * t
        self.house.pos[1] = st.v(t) * 0.03
        self.inner.R = rz(th)
        self.cage.R = rz(thc)
        spin = -thc * RP / RB
        for i, b in enumerate(self.balls):
            be = thc + TAU * i / NB
            b.pos[:] = (RP * math.cos(be), RP * math.sin(be), 0)
            b.R = rz(spin)
        b0 = self.balls[0].pos
        self.lblB.local[:3] = (b0[0] * 1.32, b0[1] * 1.32, 0.6)
        ev = last_event(t, f, F, p["fault"])
        if ev is None:
            self.flash.set(0)
            return
        tau, _, Lf = (float(v) for v in ev)
        I = math.exp(-(tau / st.speed) / 0.25) * min(1, Lf * 1.2) * min(1, 0.4 + 0.5 * p["sev"])
        if p["fault"] == "dis":
            px, py = 0.0, RP + G
        elif p["fault"] == "ic":
            a = th + math.pi / 2
            px, py = (RP - G) * math.cos(a), (RP - G) * math.sin(a)
        else:
            px, py = b0[0] + RB * math.cos(spin), b0[1] + RB * math.sin(spin)
        s = 0.5 + 1.1 * I
        self.flash.set(I, pos=(px, py, 0.6), scale=(s, s, s))

    def hud(self, p, t, sig):
        f = p["rpm"] / 60
        F = freqs(f)
        return (f"Mil f = {fmt(f, 1)} Hz · BPFO = {fmt(F['BPFO'], 1)} · BPFI = {fmt(F['BPFI'], 1)} · "
                f"2×BSF = {fmt(2 * F['BSF'], 1)} · FTF = {fmt(F['FTF'], 1)} Hz · rezonans ≈ {fmt(FN)} Hz")

    lesson = """
<h3>Ders notu: rulman arıza frekansları</h3>
<p>Alternatör, krank kasnağından kayışla ~2,5–3 kat hızlı döndürülür. Kayış gerginliği ön rulmanı tek yönde yükler; bilyeler bu <b>yük bölgesinden</b> geçerken en büyük kuvveti taşır. Bir bilezikte çukurcuk (spalling) varsa her bilye üzerinden geçtiğinde küçük bir darbe oluşur. Darbelerin tekrar frekansı rulman geometrisinden hesaplanır (n bilye, d/D oranı, temas açısı 0):</p>
<p class="eq">BPFO = (n/2)·f·(1 − d/D)<br>BPFI = (n/2)·f·(1 + d/D)<br>BSF = (D/2d)·f·(1 − (d/D)²),  FTF = (f/2)·(1 − d/D)</p>
<p>6203 rulmanı: n = 8, d = 6,75 mm, D = 28,5 mm. Yani BPFO ≈ 3,05×, BPFI ≈ 4,95×, FTF ≈ 0,38× mil devri.</p>
<h3>Neden ham FFT yetmez?</h3>
<p>Her darbe çok kısadır ve rulman-gövde yapısının <b>kHz bölgesindeki rezonansını</b> çınlatır. Ham FFT'de enerji rezonans bandında bir tümsek olarak görünür; BPFO'nun kendisi neredeyse hiç görünmez. Çözüm <b>zarf analizidir</b>:</p>
<ul>
<li>Sinyali rezonans bandında süz (burada 2,3–4,5 kHz),</li>
<li>Hilbert dönüşümüyle zarfı (turuncu eğri) çıkar,</li>
<li>Zarfın FFT'sini al: darbelerin tekrar frekansı BPFO, BPFI ya da 2×BSF olarak tepeler verir.</li>
</ul>
<ul>
<li><b>Dış bilezik</b>: hasar sabit ve yük bölgesinde. Darbeler eşit, zarf spektrumunda BPFO ve harmonikleri.</li>
<li><b>İç bilezik</b>: hasar milde döner ve yük bölgesine girip çıkar. Darbe genliği 1× ile modüle olur, BPFI ± 1× yan bantları oluşur.</li>
<li><b>Bilye</b>: hasarlı bilye her dönüşünde iki bileziğe de çarpar (2×BSF), kafesle birlikte yük bölgesinde dolaşır, ± FTF yan bantları oluşur.</li>
</ul>
<p class="try"><b>Deneyin</b><br>
• "Ham FFT"de rezonans tümseğine bakın, sonra "Zarf spektrumu"na geçin: BPFO tepeleri belirir.<br>
• İç bileziğe geçin: animasyonda darbe yük bölgesinin dışında zayıflar. Zarf spektrumunda BPFI'nin yanında ±1× yan bantlar oluşur.<br>
• Hasar şiddetini 0,3'e indirin: ham FFT'de iz neredeyse kaybolur, zarf spektrumu hâlâ yakalar. Erken teşhisin anahtarı budur.</p>
"""
