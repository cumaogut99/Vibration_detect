"""Ders 3 — Turbo şarj rotoru: dengesizlik (1×), eksen kaçıklığı (2×), yağ girdabı (~0,43×)."""
import math

import numpy as np
import pyvista as pv

from ..dsp import TAU
from ..engine import box, cyl, frustum, sphere, torus, extrude_poly, rx, mat, paint, glass
from ..fmt import fmt

NT, WHIRL = 320, 0.43


def orbit(t, p):
    """Mil merkezinin yörüngesi (birimsiz). Sinyal ve animasyon aynı modeli kullanır."""
    th = TAU * p["rpm"] / 60 * np.asarray(t, float)
    u = p["unb"] / 2
    y, z = u * np.cos(th), u * np.sin(th)
    if p["whirl"]:
        a = WHIRL * th + 1
        y, z = y + 0.55 * np.cos(a), z + 0.55 * np.sin(a)
    if p["mis"]:
        y, z = y + 0.35 * np.cos(2 * th + 0.3), z + 0.12 * np.sin(2 * th + 0.3)
    return y, z


def wheel(hub, blade_pts, n_blades):
    blade = extrude_poly(blade_pts, 0.035)
    parts = [hub] + [blade.rotate_x(math.degrees(i * TAU / n_blades), inplace=False) for i in range(n_blades)]
    return pv.merge(parts)


class Turbo:
    id = "turbo"
    tab = "Turbo dengesizliği"
    title = "Turbo şarj rotoru: dengesizlik ve yörünge"
    camera = dict(pos=(4.7, 2.3, 6.4), target=(0.2, 0.1, 0))
    speed, exag = 0.0004, 1.0
    controls = [
        dict(id="rpm", type="range", label="Turbo devri", min=42000, max=108000, step=600, value=90000, unit="d/dk"),
        dict(id="unb", type="range", label="Dengesizlik U", min=0, max=2, step=0.1, value=1.0, unit="g·mm"),
        dict(id="mis", type="check", label="Eksen kaçıklığı / eğik mil (2×)", value=False),
        dict(id="whirl", type="check", label="Yatakta yağ girdabı (alt-senkron)", value=False),
    ]

    def build(self, st):
        st.floor(-2.2)
        H = self.house = st.node()
        st.mesh(H, cyl(0.62, 2.0, "x", res=56, cap=False), **glass("#8fa6ff", 0.22))
        for x in (-0.7, 0.7):
            st.mesh(H, torus(0.22, 0.07, "x", 40).translate((x, 0, 0), inplace=False), **mat("brass"))
        st.mesh(H, torus(1.55, 0.5, "x", 72).translate((1.65, 0, 0), inplace=False), **glass("#7ea0ff", 0.12))
        st.mesh(H, torus(1.45, 0.55, "x", 72).translate((-1.75, 0, 0), inplace=False), **glass("#ff9a50", 0.12))
        st.mesh(H, cyl(0.8, 1.1, "x", (2.85, 0, 0), 56, cap=False), **glass("#7ea0ff", 0.1))
        st.mesh(H, cyl(0.85, 1.0, "x", (-2.9, 0, 0), 56, cap=False), **glass("#ff9a50", 0.1))
        st.mesh(H, box(1.4, 1.4, 1.2, (0, -1.35, 0)), **glass("#8fa6ff", 0.1))
        st.sensor(H, (0, 0.62, 0))

        self.rot = st.node(H)
        self.spin = st.node(self.rot)
        S = self.spin
        st.mesh(S, cyl(0.13, 5.0, "x", res=32), **mat("steel"))
        comp = wheel(pv.merge([frustum(0.28, 1.0, 0.9, "x").translate((1.75, 0, 0), inplace=False),
                               cyl(1.06, 0.06, "x", (1.3, 0, 0), 64)]),
                     [(1.32, 0.9), (1.32, 1.04), (1.6, 0.97), (2.0, 0.84), (2.25, 0.8), (2.25, 0.3), (1.8, 0.52)], 12)
        st.mesh(S, comp, **mat("alu"))
        st.mesh(S, cyl(0.16, 0.2, "x", (2.32, 0, 0), 6), **mat("steel"))
        turb = wheel(frustum(0.95, 0.3, 0.8, "x").translate((-1.8, 0, 0), inplace=False),
                     [(-1.38, 0.92), (-1.38, 1.02), (-1.8, 0.98), (-2.2, 0.82), (-2.25, 0.32), (-1.8, 0.6)], 11)
        st.mesh(S, turb, **paint("#7d6a55", 0.8, 0.35))
        a = TAU / 24
        self.um = st.node(S)
        st.mesh(self.um, sphere(0.1), **paint("#e0412b", 0.2, 0.4))
        self.um.pos[:] = (1.45, 0.93 * math.cos(a), 0.93 * math.sin(a))
        self.um_lbl = st.label(S, "Dengesizlik kütlesi", (1.45, 1.35 * math.cos(a), 1.35 * math.sin(a)), "hot")

        self.trail, _ = st.line(H, NT, "#e0412b", 3)
        st.mesh(H, torus(0.3, 0.006, "x", 64).translate((2.56, 0, 0), inplace=False), color="#1240e0", opacity=0.6, lighting=False)

        st.label(H, "Kompresör çarkı (soğuk taraf)", (1.8, 2.25, 0.4))
        st.label(H, "Türbin çarkı (egzoz tarafı)", (-1.9, 2.2, 0.4))
        st.label(H, "Yüzer burç yataklar", (0, -0.6, 0.75))
        st.label(H, "Mil ucu yörüngesi (orbit)", (2.7, -0.55, 0.2))

    def update(self, st, p):
        vis = p["unb"] > 0.05
        self.um.visible = self.um_lbl.visible = vis
        self.um.s[:] = 0.5 + 0.5 * p["unb"]

    def signal(self, p):
        fs = N = 65536
        f = p["rpm"] / 60
        th = TAU * f * np.arange(N) / fs
        u = p["unb"] / 2
        x = 2.2 * (f / 1500) ** 2 * (u + 0.04) * np.cos(th + 0.25)
        if p["whirl"]:
            x += 1.1 * np.cos(WHIRL * th + 1)
        if p["mis"]:
            x += 1.5 * np.cos(2 * th + 0.3) + 0.35 * np.cos(3 * th + 0.8)
        x += 0.06 * np.random.default_rng(17).standard_normal(N)
        markers = [dict(f=WHIRL * f, label="≈0,43× girdap", hot=p["whirl"], minor=not p["whirl"]),
                   dict(f=f, label="1× dengesizlik", hot=p["unb"] > 0.05),
                   dict(f=2 * f, label="2× kaçıklık", hot=p["mis"]),
                   dict(f=3 * f, label="3×", minor=True)]
        return dict(fs=fs, x=x, markers=markers, fmin=0, fmax=3.3 * f, window=5 / f,
                    y_label="yatak gövdesi ivmesi (g)", unit="g", spec_title="FFT — dönme frekansı (1×) ve katları")

    def animate(self, st, t, p, sig):
        f = p["rpm"] / 60
        k = 0.2 * st.exag
        self.house.pos[1] = st.v(t) * 0.05
        oy, oz = orbit(t, p)
        self.rot.pos[:] = (0, oy * k, oz * k)
        self.spin.R = rx(TAU * f * t)
        a, b = orbit(t - np.linspace(0, 6 / f, NT), p)
        pts = self.trail.points
        pts[:, 0], pts[:, 1], pts[:, 2] = 2.56, a * k, b * k
        self.trail.points = pts

    def hud(self, p, t, sig):
        f = p["rpm"] / 60
        w = TAU * f
        F = p["unb"] * 1e-6 * w * w
        return f"{fmt(p['rpm'])} d/dk → 1× = {fmt(f)} Hz · dönen kuvvet F = U·ω² = {fmt(p['unb'], 1)} g·mm × ({fmt(w)} rad/s)² ≈ {fmt(F)} N"

    lesson = """
<h3>Ders notu: dengesizlik</h3>
<p>Rotorun kütle merkezi dönme ekseniyle çakışmıyorsa her devirde yön değiştiren bir merkezkaç kuvveti oluşur. Kuvvet açısal hızın <b>karesiyle</b> büyür:</p>
<p class="eq">F = U · ω²,   U = m · e  (g·mm)</p>
<p>Turbo şarj rotorları 90 000 d/dk üzerinde döner. Bu hızda yalnızca 1 g·mm'lik dengesizlik yaklaşık 89 N'luk dönen bir kuvvet üretir; aynı dengesizlik 3000 d/dk'da 0,1 N bile değildir. Bu yüzden turbo çarkları çok hassas balanslanır. Bir kanattaki aşınma, yabancı madde çarpması (FOD) veya karbon birikimi dengeyi hızla bozar.</p>
<ul>
<li><b>İmza</b>: spektrumda baskın <b>1×</b> tepesi. Genlik devrin karesiyle artar, faz sabittir.</li>
<li><b>Yörünge (orbit)</b>: mil merkezi her devirde bir daire çizer (ileri yönde senkron dönüş). Animasyondaki kırmızı iz mil ucunun yolunu gösterir; mavi halka referanstır.</li>
</ul>
<h3>Ayırt edilmesi gerekenler</h3>
<ul>
<li><b>Eksen kaçıklığı / eğik mil</b>: devir başına iki kez yüklenme, <b>2×</b> (ve 3×) bileşen. Yörünge daireden "fasulye/8" biçimine döner.</li>
<li><b>Yağ girdabı (oil whirl)</b>: yüzer burç yataklarda yağ filmi mili devrin yaklaşık <b>0,4–0,48 katı</b> hızla döndürür. Alt-senkron bir tepe çıkar ve yörüngede iç içe ilmekler görülür. Genliği artıyorsa yatak aşınması veya düşük yağ basıncı düşünülmelidir.</li>
</ul>
<p>Turbo titreşimi doğrudan ölçülmesi zor olduğundan sensör genelde yatak gövdesine konur. Turbo devri motor devrinin tam katı değildir; order analizi burada turbo hız sensörüyle yapılır.</p>
<p class="try"><b>Deneyin</b><br>
• Dengesizliği 0'dan 2 g·mm'ye çıkarın: 1× tepesi doğrusal büyür. Devri 60 000'den 108 000'e çıkarın: aynı dengesizlikte 1× genliği ~3,2 kat artar.<br>
• Yağ girdabını açın: 1×'in solunda ~0,43× tepesi ve yörüngede ilmekler oluşur.<br>
• Eksen kaçıklığını açın, dengesizliği 0 yapın: yalnızca 2× baskın kalır. Tanı 1×/2× oranına dayanır.</p>
"""
