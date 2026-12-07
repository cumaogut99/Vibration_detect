"""Ders 1 — Sıralı 4 silindirli, 4 zamanlı motor: krank-biyel-piston ve blok titreşimi."""
import math

import numpy as np
import pyvista as pv

from ..dsp import TAU, resonate, max_abs
from ..engine import box, cyl, torus, rx, mat, paint, glass
from ..fmt import fmt

R, L = 0.5, 1.7
LAM = R / L
XS = [-1.95, -0.65, 0.65, 1.95]
PH = np.array([0, math.pi, math.pi, 0])                       # krank muylusu açıları
FIRE = np.array([0, 3 * math.pi, math.pi, 2 * math.pi])       # ateşleme sırası 1-3-4-2
CYC = 4 * math.pi


def piston_y(a):
    return R * np.cos(a) + np.sqrt(L * L - R * R * np.sin(a) ** 2)


def fire_phase(psi, k):
    """Ateşlemeden bu yana geçen krank açısı (rad), -2π..2π."""
    d = np.mod(psi - FIRE[k], CYC)
    return np.where(d > TAU, d - CYC, d)


def gas_pulse(d):
    return np.exp(-(((d - 0.26) / 0.32) ** 2))


class Piston:
    id = "piston"
    tab = "Piston ve krank"
    title = "Piston-krank mekanizması ve blok titreşimi"
    camera = dict(pos=(5.6, 3.6, 9.4), target=(0, 1.05, 0))
    speed, exag = 0.02, 1.0
    controls = [
        dict(id="rpm", type="range", label="Motor devri", min=600, max=3000, step=60, value=1200, unit="d/dk"),
        dict(id="fault", type="select", label="Durum", value="saglam",
             options=[("saglam", "Sağlıklı motor"), ("misfire", "Tekleme (misfire)"), ("unbalance", "Krank/volan dengesizliği")]),
        dict(id="cyl", type="select", label="Tekleyen silindir", value="3",
             options=[(str(i), f"Silindir {i}") for i in range(1, 5)], show=lambda p: p["fault"] == "misfire"),
    ]

    def build(self, st):
        st.floor(-1.95)
        E = self.eng = st.node()
        g = st.root
        for x in (-2.1, 2.1):
            st.mesh(g, cyl(0.35, 0.55, "y", (x, -1.68, 0), 32), **mat("rubber"))
        # blok (yarı saydam), karter, silindir kapağı
        for w, h, d, y in ((5.4, 2.0, 1.9, -0.3), (5.4, 2.05, 1.3, 1.725)):
            b = box(w, h, d, (0, y, 0))
            st.mesh(E, b, **glass("#9fb2ff", 0.12))
            st.edges(E, b)
        st.mesh(E, box(5.0, 0.4, 1.6, (0, -1.5, 0)), **mat("dark"))
        st.mesh(E, box(5.4, 0.55, 1.3, (0, 3.02, 0)), **mat("iron"))
        st.mesh(E, box(5.0, 0.3, 1.0, (0, 3.45, 0)), **paint("#1240e0", 0.3, 0.35))
        self.num = []
        for k, x in enumerate(XS):
            st.mesh(E, cyl(0.47, 1.75, "y", (x, 1.875, 0), 48, cap=False), **glass("#b8c6ff", 0.2))
            st.mesh(E, cyl(0.07, 0.35, "y", (x, 3.75, 0), 16), **mat("alu"))
            self.num.append(st.label(E, str(k + 1), (x, 3.02, 0.75), "num"))
        st.label(E, "Silindir no.", (-3.55, 3.02, 0.75))

        # krank mili: parçalar tek gövdede birleştirilir
        self.crank = st.node(E)
        parts_s, parts_i = [cyl(0.17, 6.6, "x", res=32)], []
        for k, x in enumerate(XS):
            phi = PH[k]
            parts_s.append(cyl(0.15, 0.44, "x", (x, R * math.cos(phi), R * math.sin(phi)), 32))
            for dx in (-0.28, 0.28):
                web = box(0.13, 1.2, 0.62).rotate_x(math.degrees(phi), inplace=False)
                parts_i.append(web.translate((x + dx, 0.1 * math.cos(phi), 0.1 * math.sin(phi)), inplace=False))
        parts_i.append(cyl(1.05, 0.18, "x", (-3.15, 0, 0), 72))
        st.mesh(self.crank, pv.merge(parts_s), **mat("steel"))
        st.mesh(self.crank, pv.merge(parts_i), **mat("iron"))
        st.mesh(self.crank, box(0.2, 0.18, 0.12, (-3.15, 0.92, 0)), **paint("#e0412b"))
        st.mesh(self.crank, cyl(0.42, 0.26, "x", (3.1, 0, 0), 48), **mat("dark"))

        # biyeller ve pistonlar
        rod_geo = pv.merge([box(0.13, L, 0.1, (0, L / 2, 0)), cyl(0.24, 0.18, "x", res=32), cyl(0.13, 0.16, "x", (0, L, 0), 24)])
        ring_geo = pv.merge([torus(0.442, 0.012, "y", 48).translate((0, y, 0), inplace=False) for y in (0.18, 0.24)])
        self.rods, self.pis, self.fl = [], [], []
        for k in range(4):
            rod = st.node(E)
            st.mesh(rod, rod_geo, **mat("steel"))
            pis = st.node(E)
            st.mesh(pis, cyl(0.44, 0.62, "y", res=48), **mat("alu"))
            st.mesh(pis, ring_geo, **mat("dark"))
            self.rods.append(rod)
            self.pis.append(pis)
            self.fl.append(st.glow(E, "#ff7a18", 1.0))
        self.light = st.point_light("#ff8a2a")

        st.label(self.pis[3], "Piston", (0.75, 0, 0.3))
        st.label(self.rods[3], "Biyel", (0.25, L * 0.45, 0.1))
        st.label(E, "Krank mili", (3.55, -0.55, 0.4))
        st.label(E, "Volan", (-3.2, -1.35, 0.5))
        st.label(g, "Motor takozu", (2.1, -1.95, 0.6))
        st.sensor(E, (1.3, -0.4, 0.95), "z")

    def update(self, st, p):
        for k, lab in enumerate(self.num):
            bad = p["fault"] == "misfire" and int(p["cyl"]) == k + 1
            lab.set_text(f"{k + 1}" + (" · tekliyor" if bad else ""))
            lab.set_kind("hot" if bad else "num")

    def signal(self, p):
        fs, N = 4096, 8192
        f = p["rpm"] / 60
        th = TAU * f * np.arange(N) / fs
        psi = np.mod(th, CYC)
        ks = (f / 20) ** 2
        mis = int(p["cyl"]) - 1 if p["fault"] == "misfire" else -1
        inert = sum(np.cos(th + PH[k]) + LAM * np.cos(2 * (th + PH[k])) for k in range(4))  # 1. dereceler sıfırlanır
        pulses = [gas_pulse(fire_phase(psi, k)) for k in range(4)]
        healthy = sum(pulses)
        gas = sum((0.05 if k == mis else 1.0) * pulses[k] for k in range(4))
        x = 0.75 * ks * inert / (4 * LAM) + 0.5 * gas
        if p["fault"] == "unbalance":
            x += 0.55 * ks * np.cos(th + 0.4)
        ring = resonate(gas, fs, 680, 0.05)
        x += 0.3 * ring / (max_abs(resonate(healthy, fs, 680, 0.05)) or 1)
        x += 0.04 * np.random.default_rng(5).standard_normal(N)
        x -= x.mean()

        mf = p["fault"] == "misfire"
        ords = [(1, "1×"), (2, "2× ateşleme"), (4, "4×"), (6, "6×"), (8, "8×")]
        if mf:
            ords += [(0.5, "½×"), (1.5, "1½×"), (2.5, "2½×"), (3.5, "")]
        hot = [0.5, 1, 1.5, 2.5, 3.5] if mf else [1] if p["fault"] == "unbalance" else [2]
        markers = [dict(f=o * f, label=l, hot=o in hot, minor=(o not in hot and o != 2)) for o, l in ords]
        return dict(fs=fs, x=x, markers=markers, fmin=0, fmax=8.6 * f, window=4 / f,
                    y_label="blok dikey ivmesi (g)", unit="g",
                    spec_title="FFT — tepeler motor devrinin katları (order)")

    def animate(self, st, t, p, sig):
        f = p["rpm"] / 60
        th = TAU * f * t
        psi = th % CYC
        mis = int(p["cyl"]) - 1 if p["fault"] == "misfire" else -1
        self.eng.pos[1] = st.v(t) * 0.16
        self.crank.R = rx(th)
        best, bk = 0.0, 0
        for k, x in enumerate(XS):
            a = th + PH[k]
            yp, zp = R * math.cos(a), R * math.sin(a)
            ypis = float(piston_y(a))
            self.rods[k].pos[:] = (x, yp, zp)
            self.rods[k].R = rx(math.atan2(-zp, ypis - yp))
            self.pis[k].pos[:] = (x, ypis + 0.12, 0)
            d = float(fire_phase(psi, k))
            I = math.exp(-d / 0.45) if 0 <= d < 2 else 0.0
            if k == mis:
                I = 0.0
            self.fl[k].set(I, pos=(x, ypis + 0.12 + 0.36, 0), scale=(0.5 + 0.7 * I,) * 3)
            if I > best:
                best, bk = I, k
        self.light.intensity = best * 2.5
        self.light.position = (XS[bk], 2.6 + self.eng.pos[1], 0.4)

    def hud(self, p, t, sig):
        f = p["rpm"] / 60
        th = TAU * f * t
        deg = round(math.degrees(th) % 360)
        cyc = round(math.degrees(th % CYC)) % 720
        firing = ""
        for k in range(4):
            d = float(fire_phase(th % CYC, k))
            if 0 <= d < math.pi:
                mis = p["fault"] == "misfire" and int(p["cyl"]) == k + 1
                firing = f" · güç zamanında: silindir {k + 1}" + (" (ateşlemedi!)" if mis else "")
        return f"{fmt(p['rpm'])} d/dk = {fmt(f, 1)} Hz · krank açısı {deg}° · çevrim {cyc}°/720°{firing} · ateşleme sırası 1-3-4-2"

    lesson = """
<h3>Ders notu: krank mekanizması neden titreşir?</h3>
<p>Piston her devirde iki kez durup yön değiştirir. Bu ivmelenme, bloğa <b>atalet kuvveti</b> olarak geri döner. Biyel sonlu uzunlukta olduğundan piston hareketi saf sinüs değildir:</p>
<p class="eq">a<sub>piston</sub> ≈ −rω²·(cos θ + λ·cos 2θ),  λ = r/l</p>
<ul>
<li><b>1. derece (1×)</b>: sıralı 4 silindirde 1-4 ve 2-3 pistonları zıt yönde hareket eder, 1× kuvvetler birbirini götürür.</li>
<li><b>2. derece (2×)</b>: cos 2θ terimleri dört silindirde de aynı fazdadır ve toplanır. Sıralı 4 silindirli motorun karakteristik dikey titreşimi budur; genliği devrin karesiyle artar.</li>
<li><b>Yanma</b>: 4 zamanlı motor her silindiri 720°'de bir ateşler. 4 silindirde devir başına 2 ateşleme olur, yani ateşleme frekansı <b>2×</b>'tir. Gaz kuvvetleri bloğu tork yönünde iter ve 2×, 4×, 6× harmoniklerini üretir.</li>
</ul>
<p><b>Order (derece) analizi</b>: frekans devire bölünür, order = f / f<sub>devir</sub>. Devir değişse de arıza imzası aynı order'da kalır; bu yüzden motor spektrumları order ekseninde okunur. Grafikteki etiketler order'dır.</p>
<h3>Arıza imzaları</h3>
<ul>
<li><b>Tekleme (misfire)</b>: bir silindir yanmazsa sinyalin periyodu 1 devirden 2 devire (720°) uzar. Spektrumda <b>½×, 1½×, 2½×…</b> yarım order'ları ortaya çıkar. Zaman sinyalinde her iki devirde bir eksik darbe görülür.</li>
<li><b>Krank/volan dengesizliği</b>: dönen kütle merkezden kaçıktır, <b>1×</b> tepesi büyür ve genliği devrin karesiyle artar.</li>
</ul>
<p class="try"><b>Deneyin</b><br>
• Durumu "Tekleme" yapın: 3. silindirde alev sönmesini izleyin, FFT'de ½× ailesinin belirdiğine bakın.<br>
• Devri 1200'den 2400'e çıkarın: tepeler sağa kayar ama order etiketleriyle hizalı kalır. 2× genliğinin ~4 kat arttığını görün (ω²).<br>
• dB ölçeğini açın: küçük yarım order'lar ve yapısal rezonansın izleri daha net görünür.</p>
"""
