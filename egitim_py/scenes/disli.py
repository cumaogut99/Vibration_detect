"""Ders 2 — Motora bağlı dişli kutusu: diş kavrama frekansı (GMF) ve yan bantlar."""
import math

import numpy as np

from ..dsp import TAU, resonate, max_abs
from ..engine import box, cyl, torus, gear, rz, mat, paint, glass
from ..fmt import fmt

Z1, Z2, MOD = 17, 29, 0.2
R1, R2 = MOD * Z1 / 2, MOD * Z2 / 2
X1 = -2.2
X2 = X1 + R1 + R2
P1, P2, FW = TAU / Z1, TAU / Z2, 0.7


def wrap_pi(a):
    a = np.mod(a, TAU)
    return np.where(a > math.pi, a - TAU, a)


class Disli:
    id = "disli"
    tab = "Dişli kutusu"
    title = "Dişli kutusu: diş kavrama titreşimi"
    camera = dict(pos=(4.8, 3.0, 11.0), target=(0, -0.4, -0.6))
    speed, exag = 0.003, 1.0
    controls = [
        dict(id="rpm", type="range", label="Giriş (pinyon) devri", min=600, max=3000, step=60, value=1500, unit="d/dk"),
        dict(id="fault", type="select", label="Durum", value="saglam",
             options=[("saglam", "Sağlıklı dişliler"), ("kirik", "Pinyonda kırık/çatlak diş"),
                      ("eksantrik", "Büyük dişlide eksantriklik"), ("asinma", "Diş yüzeyi aşınması")]),
        dict(id="zoom", type="select", label="FFT görünümü", value="tam",
             options=[("tam", "Tam spektrum (0 – 3,4×GMF)"), ("gmf", "GMF çevresine yakınlaş (yan bantlar)")]),
    ]

    def build(self, st):
        st.floor(-3.75)
        B = self.box = st.node()
        g = st.root
        st.mesh(B, box(10.4, 0.3, 3.2, (0, -3.6, 0)), **mat("iron"))
        house = box(10.4, 7.0, 2.4, (0, -0.1, 0))
        st.mesh(B, house, **glass("#9fb2ff", 0.08))
        st.edges(B, house, opacity=0.4)

        self.g1 = st.node(B); self.g1.pos[0] = X1
        self.g2 = st.node(B); self.g2.pos[0] = X2
        self.g1_ok = st.node(self.g1)
        self.g1_br = st.node(self.g1)
        st.mesh(self.g1_ok, gear(Z1, MOD, FW), **mat("steel"))
        st.mesh(self.g1_br, gear(Z1, MOD, FW, broken=0), **mat("steel"))
        st.mesh(self.g2, gear(Z2, MOD, FW), **paint("#9aa3ad", 0.75, 0.38))
        for gn, ln, z in ((self.g1, 4.8, -1.2), (self.g2, 4.4, 0.9)):
            st.mesh(gn, cyl(0.25, ln, "z", (0, 0, z), 32), **mat("steel"))
            st.mesh(gn, cyl(0.5, FW + 0.3, "z", res=40), **mat("iron"))
            st.mesh(gn, box(0.12, 0.6, FW + 0.34, (0, 0.3, 0)), **paint("#1240e0"))
        for x in (X1, X2):
            for z in (-1.2, 1.2):
                st.mesh(B, torus(0.41, 0.1, "z", 40).translate((x, 0, z), inplace=False), **mat("brass"))
        st.mesh(g, cyl(1.15, 2.2, "z", (X1, 0, -4.7), 64), **mat("dark"))
        st.mesh(self.g2, cyl(0.42, 0.25, "z", (0, 0, 3.15), 40), **paint("#1240e0"))

        self.mark = st.node(self.g1)
        st.mesh(self.mark, box(0.34, 0.28, 0.06, (R1 - 0.05, 0, FW / 2 + 0.05)), **paint("#e0412b", 0.1, 0.5))
        self.mark_lbl = st.label(self.mark, "Kırık diş", (R1 + 0.5, 0, FW / 2 + 0.1), "hot")
        self.flash = st.glow(B, "#ffb020", 1.0)

        st.label(B, f"Pinyon Z₁ = {Z1} (motordan)", (X1, R1 + 0.75, 0.6))
        st.label(B, f"Dişli Z₂ = {Z2} (çıkış)", (X2, R2 + 0.55, 0.6))
        st.label(B, "Kavrama noktası", (X1 + R1, -0.85, 1.0))
        st.label(g, "Motor (giriş mili)", (X1 - 1.2, 1.2, -4.7))
        st.label(B, "Çıkış mili", (X2, -0.95, 3.15))
        st.label(B, "Dişli kutusu gövdesi", (4.3, -3.0, 1.25))
        st.sensor(B, (0.3, 3.4, 0))

    def update(self, st, p):
        br = p["fault"] == "kirik"
        self.g1_ok.visible, self.g1_br.visible, self.mark.visible = not br, br, br

    def signal(self, p):
        fs = N = 16384
        f1 = p["rpm"] / 60
        f2, gmf = f1 * Z1 / Z2, Z1 * f1
        A = 1.2 * (f1 / 25)
        t = np.arange(N) / fs
        th1, th2 = TAU * f1 * t, TAU * f2 * t
        ph = Z1 * th1
        br, ecc, wear = p["fault"] == "kirik", p["fault"] == "eksantrik", p["fault"] == "asinma"
        mesh = np.cos(ph) + (0.85 if wear else 0.3) * np.cos(2 * ph + 0.6) + (0.55 if wear else 0.1) * np.cos(3 * ph + 1.3)
        am = np.ones(N)
        if ecc:
            am *= 1 + 0.55 * np.cos(th2)
        if br:
            d = wrap_pi(th1)
            am *= 1 + 1.3 * np.exp(-((d / (0.75 * P1)) ** 2))
        noise = np.random.default_rng(3).standard_normal(N)
        x = A * am * mesh + 0.12 * np.cos(th1 + 0.3) + 0.08 * np.cos(th2 + 1) + (0.3 if wear else 0.08) * noise
        if br:
            imp = np.exp(-(((d + 0.3 * P1) / (0.08 * P1)) ** 2))
            ring = resonate(imp, fs, 2400, 0.03)
            x += 1.6 * A * ring / (max_abs(ring) or 1)

        zoom = p["zoom"] == "gmf"
        markers = [dict(f=gmf, label="GMF", hot=True), dict(f=2 * gmf, label="2×GMF", hot=wear),
                   dict(f=3 * gmf, label="3×GMF", hot=wear), dict(f=f1, label="f₁"), dict(f=f2, label="f₂", hot=ecc)]
        if br:
            for k in range(1, 8):
                for sg in (-1, 1):
                    markers.append(dict(f=gmf + sg * k * f1, label=("GMF−f₁" if sg < 0 else "GMF+f₁") if k == 1 else "", hot=True, minor=k > 1))
        if ecc:
            for k in range(1, 4):
                for sg in (-1, 1):
                    markers.append(dict(f=gmf + sg * k * f2, label=("GMF−f₂" if sg < 0 else "GMF+f₂") if k == 1 else "", hot=True, minor=k > 1))
        return dict(fs=fs, x=x, markers=markers,
                    fmin=gmf - 7.5 * f1 if zoom else 0, fmax=gmf + 7.5 * f1 if zoom else 3.4 * gmf,
                    window=2.2 / f1, y_label="gövde ivmesi (g)", unit="g",
                    spec_title="FFT — GMF çevresi ve yan bantlar" if zoom else "FFT — diş kavrama frekansı ve harmonikleri")

    def animate(self, st, t, p, sig):
        f1 = p["rpm"] / 60
        th1 = TAU * f1 * t
        self.box.pos[1] = st.v(t) * 0.07
        self.g1.R = rz(th1)
        self.g2.R = rz(-th1 * Z1 / Z2 + math.pi + P2 / 2)
        q = (th1 / P1) % 1
        I = 0.55 * math.exp(-((min(q, 1 - q) / 0.14) ** 2))
        red = False
        if p["fault"] == "kirik":
            Ib = math.exp(-((float(wrap_pi(th1)) / (0.75 * P1)) ** 2))
            if Ib > 0.25:
                I, red = max(I, Ib), True
        s = 0.5 + (1.6 if red else 0.7) * I
        self.flash.set(I, pos=(X1 + R1, 0, FW / 2 + 0.15), scale=(s, s, s), color="#ff3010" if red else "#ffb020")

    def hud(self, p, t, sig):
        f1 = p["rpm"] / 60
        return (f"Giriş f₁ = {fmt(f1, 1)} Hz · çıkış f₂ = {fmt(f1 * Z1 / Z2, 2)} Hz · oran {Z2}/{Z1} · "
                f"GMF = Z₁·f₁ = {Z1} × {fmt(f1, 1)} = {fmt(Z1 * f1, 1)} Hz")

    lesson = """
<h3>Ders notu: dişliler neden titreşir?</h3>
<p>Her diş çifti kavramaya girerken yük bir dişten diğerine aktarılır ve dişlerin esnekliği periyodik olarak değişir. Bu, her diş geçişinde küçük bir darbe üretir. Saniyedeki diş geçiş sayısı <b>diş kavrama frekansıdır</b>:</p>
<p class="eq">GMF = Z₁ · f₁ = Z₂ · f₂</p>
<p>Animasyonda kavrama noktasındaki her parlama bir diş geçişidir. Sağlıklı bir dişli kutusunda spektrum GMF ve onun harmoniklerinden (2×GMF, 3×GMF) oluşur.</p>
<h3>Arıza imzaları</h3>
<ul>
<li><b>Kırık/çatlak diş</b>: hasarlı diş her pinyon devrinde bir kez kavramaya girer ve sert bir darbe yapar. Zaman sinyalinde 1/f₁ aralıklı darbeler, spektrumda GMF'nin iki yanında <b>f₁ aralıklı çok sayıda yan bant</b> (GMF ± n·f₁) oluşur. Darbe ayrıca gövdenin rezonansını (~2,4 kHz) uyarır.</li>
<li><b>Eksantriklik / mil eğikliği</b>: kavrama kuvveti dişlinin her devrinde bir kez büyüyüp küçülür (genlik modülasyonu). GMF ± f₂ yan bantları oluşur; yan bantların aralığı <b>hangi milin</b> sorunlu olduğunu gösterir.</li>
<li><b>Diş yüzeyi aşınması</b>: diş profili bozulur, kavrama düzgün sinüs olmaktan çıkar. 2×GMF ve 3×GMF büyür, gürültü tabanı yükselir.</li>
</ul>
<p>Bu projedeki redüksiyon dişlili motorda pinyon krank devrinde döner; dolayısıyla GMF bir motor order'ıdır (Z₁×).</p>
<p class="try"><b>Deneyin</b><br>
• "Pinyonda kırık diş" seçin, ardından FFT görünümünü "GMF çevresi"ne alın. Yan bantlar arasındaki mesafeyi fareyle ölçün: f₁ ≈ 25 Hz.<br>
• "Eksantriklik"e geçin: yan bantlar f₂ ≈ 14,7 Hz aralığa iner. Hasarlı dişli artık büyük dişlidir.<br>
• Kırık dişte zaman sinyaline bakın: her 40 ms'de bir (1/f₁) darbe tekrarlanır.</p>
"""
