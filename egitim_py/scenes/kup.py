"""Ders 0 — Üç frekans bileşenli küp: Fourier fikrinin en sade hali."""
import numpy as np

from ..dsp import TAU
from ..engine import box, cyl, spring, paint, mat, feature_edges
from ..fmt import fmt

COLS = ["#e0412b", "#e69a00", "#0a9b9b"]
NAMES = ["f₁", "f₂", "f₃"]
BASE, K, NT = 2.2, 0.55, 220


class Kup:
    id = "kup"
    tab = "Küp: üç frekans"
    title = "Üç frekans bileşenli küp"
    camera = dict(pos=(0.4, 3.4, 11.0), target=(0.0, 2.0, 0))
    speed, exag = 0.15, 1.0
    controls = [
        dict(id="f1", type="range", label="f₁ frekansı", min=0.5, max=12, step=0.5, value=1, unit="Hz"),
        dict(id="a1", type="range", label="A₁ genliği", min=0, max=2, step=0.05, value=1, unit="mm"),
        dict(id="f2", type="range", label="f₂ frekansı", min=0.5, max=12, step=0.5, value=3, unit="Hz"),
        dict(id="a2", type="range", label="A₂ genliği", min=0, max=2, step=0.05, value=0.6, unit="mm"),
        dict(id="f3", type="range", label="f₃ frekansı", min=0.5, max=12, step=0.5, value=8, unit="Hz"),
        dict(id="a3", type="range", label="A₃ genliği", min=0, max=2, step=0.05, value=0.35, unit="mm"),
        dict(id="noise", type="range", label="Ölçüm gürültüsü", min=0, max=0.5, step=0.05, value=0, unit="mm"),
        dict(id="comps", type="check", label="Bileşenleri zaman grafiğinde göster", value=True),
    ]

    def build(self, st):
        st.floor(0)
        self.items = []

        def mk(x, size, color):
            n = st.node()
            n.pos[:] = (x, BASE, 0)
            cube = box(size, size, size)
            st.mesh(n, cube, **paint(color))
            st.mesh(n, feature_edges(cube), color="#0b1020", opacity=0.35, line_width=1.5, lighting=False)
            sp = st.node()
            sp.pos[:] = (x, 0, 0)
            st.mesh(sp, spring(size * 0.3, 9), **mat("steel"))
            foot = st.node()
            st.mesh(foot, cyl(size * 0.53, 0.08, "y", (x, 0.04, 0), 40), **mat("dark"))
            trail, _ = st.line(st.root, NT, color, 3)
            return dict(cube=n, spring=sp, trail=trail, x=x, size=size)

        self.main = mk(-1.4, 1.2, "#1240e0")
        self.comps = [mk(2.0 + 1.6 * i, 0.7, COLS[i]) for i in range(3)]
        paper = st.node()
        st.mesh(paper, box(4.6, 3.4, 0.01, (-4.3, BASE, -0.08)), color="white", opacity=0.6, ambient=0.4)
        st.label(st.root, "Toplam hareket x(t) = bileşenlerin toplamı", (-2.6, 4.35, 0))
        self.lbl = [st.label(st.root, "", (2.0 + 1.6 * i, 3.6 + 0.45 * (i % 2), 0)) for i in range(3)]
        st.label(st.root, "Yay (kütle-yay sistemi)", (-1.4, 0.5, 0.9))

    def update(self, st, p):
        for i in range(3):
            self.lbl[i].set_text(f"{NAMES[i]} = {fmt(p['f%d' % (i + 1)], 1)} Hz")

    def signal(self, p):
        fs, N = 256, 4096
        t = np.arange(N) / fs
        F = [p["f1"], p["f2"], p["f3"]]
        A = [p["a1"], p["a2"], p["a3"]]
        ph = [0, 0.9, 2.1]
        comps = [A[i] * np.sin(TAU * F[i] * t + ph[i]) for i in range(3)]
        x = sum(comps) + p["noise"] * np.random.default_rng(11).standard_normal(N)
        return dict(
            fs=fs, x=x, all=comps, comps=comps if p["comps"] else None, comp_colors=COLS,
            markers=[dict(f=F[i], label=f"{NAMES[i]} = {fmt(F[i], 1)} Hz", color=COLS[i]) for i in range(3)],
            fmin=0, fmax=max(F) * 1.3 + 1, window=2.0,
            y_label="yer değiştirme (mm)", unit="mm",
            spec_title="FFT: her bileşen kendi frekansında bir tepe",
        )

    def animate(self, st, t, p, sig):
        k, W = K * st.exag, sig["window"]
        u = np.linspace(0, 1, NT)

        def upd(o, arr, length):
            y = BASE + k * float(st.sample(arr, t))
            o["cube"].pos[1] = y
            o["spring"].s[1] = max(0.05, y - o["size"] / 2)
            pts = o["trail"].points
            pts[:, 0] = o["x"] - o["size"] / 2 - u * length
            pts[:, 1] = BASE + k * st.sample(arr, t - u * W)
            pts[:, 2] = 0
            o["trail"].points = pts

        upd(self.main, sig["x"], 4.5)
        for i, o in enumerate(self.comps):
            upd(o, sig["all"][i], 0.85)

    def hud(self, p, t, sig):
        return (f"x(t) = {fmt(p['a1'], 2)}·sin(2π·{fmt(p['f1'], 1)}·t) + {fmt(p['a2'], 2)}·sin(2π·{fmt(p['f2'], 1)}·t)"
                f" + {fmt(p['a3'], 2)}·sin(2π·{fmt(p['f3'], 1)}·t)  [mm]")

    lesson = """
<h3>Ders notu: titreşim = sinüslerin toplamı</h3>
<p>Mavi küp tek bir yayın üzerinde gibi görünse de hareketi üç ayrı sinüsün toplamıdır. Sağdaki üç renkli küp bu bileşenleri tek tek gösterir; mavi küpün yüksekliği her an onların yüksekliklerinin toplamıdır.</p>
<p class="eq">x(t) = A₁sin(2πf₁t) + A₂sin(2πf₂t) + A₃sin(2πf₃t)</p>
<p><b>Zaman grafiği</b> bu karmaşık hareketi gösterir: göz ile kaç bileşen olduğunu söylemek zordur. <b>FFT</b> (Hızlı Fourier Dönüşümü) aynı sinyali frekans eksenine açar: her bileşen kendi frekansında bir tepe olur ve tepe yüksekliği o bileşenin genliğine eşittir.</p>
<p>Motor arıza tespitinin özü budur: makinedeki her mekanizma (krank, dişli, rulman, rotor) kendine özgü bir frekansta titreşim üretir. FFT'de hangi frekansta tepe büyüdüğüne bakarak hangi parçanın sorunlu olduğunu buluruz.</p>
<ul>
<li><b>Frekans çözünürlüğü</b> Δf = 1/T. Burada kayıt süresi T = 16 s, yani Δf = 0,0625 Hz.</li>
<li><b>Örnekleme</b> fs = 256 Hz. Görülebilen en yüksek frekans fs/2 = 128 Hz (Nyquist).</li>
<li>Ağır çekim yalnızca animasyonu yavaşlatır; frekanslar fiziksel zamana göredir.</li>
</ul>
<p class="try"><b>Deneyin</b><br>
• A₂'yi 0 yapın: turuncu küp durur, FFT'deki f₂ tepesi kaybolur.<br>
• f₃'ü f₂'ye yaklaştırın (ör. 3 ve 3,5 Hz): zaman sinyalinde <i>vuru</i> (genliğin yavaşça büyüyüp küçülmesi) oluşur, FFT yine iki ayrı tepe gösterir.<br>
• Gürültüyü artırın: zaman sinyali bozulur ama FFT tepeleri gürültü tabanının üzerinde net kalır. Gerçek ölçümlerde FFT'nin gücü buradadır.</p>
"""
