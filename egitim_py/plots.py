"""pyqtgraph ile canlı zaman sinyali ve FFT grafikleri."""
import numpy as np
import pyqtgraph as pg
from PySide6 import QtCore, QtGui

from .fmt import fmt

INK, MUTED, COBALT, ACCENT, GRID = "#0b1020", "#56607a", "#1240e0", "#d93a24", "#e7ecfa"
FONT = QtGui.QFont("DejaVu Sans", 9)


def _style(pw, title):
    pw.setBackground("w")
    pi = pw.getPlotItem()
    pi.setTitle(f"<span style='color:{INK};font-size:11pt;font-weight:600'>{title}</span>")
    pi.showGrid(x=True, y=True, alpha=0.18)
    pi.setMenuEnabled(False)
    pi.hideButtons()
    for ax in ("left", "bottom"):
        a = pi.getAxis(ax)
        a.setPen(pg.mkPen(MUTED))
        a.setTextPen(pg.mkPen(MUTED))
        a.setStyle(tickFont=FONT)
        a.enableAutoSIPrefix(False)
    pw.setMouseEnabled(x=False, y=False)
    return pi


class TimePlot(pg.PlotWidget):
    def __init__(self):
        super().__init__()
        self.pi = _style(self, "Zaman sinyali")
        self.comps = [self.plot(pen=pg.mkPen(width=1.3)) for _ in range(3)]
        self.main = self.plot(pen=pg.mkPen(COBALT, width=1.8))
        self.over = self.plot(pen=pg.mkPen(ACCENT, width=2.2))
        self.dot = pg.ScatterPlotItem(size=9, pen=pg.mkPen(COBALT, width=2), brush=pg.mkBrush("w"))
        self.addItem(self.dot)
        for c in self.comps + [self.main, self.over]:
            c.setClipToView(True)

    def set_signal(self, sig):
        self.sig = sig
        ms = sig["window"] < 0.5
        self.mul = 1000 if ms else 1
        self.pi.setLabel("bottom", "ms önce · şimdi = 0" if ms else "s önce · şimdi = 0", color=MUTED)
        self.pi.setLabel("left", sig["y_label"], color=MUTED)
        ymax = sig["peak"] * 1.15
        self.setYRange(-ymax, ymax, padding=0)
        self.setXRange(-sig["window"] * self.mul, 0, padding=0)
        comps = sig.get("comps") or []
        for i, c in enumerate(self.comps):
            c.setVisible(i < len(comps))
            if i < len(comps):
                c.setPen(pg.mkPen(sig["comp_colors"][i], width=1.3))
        self.over.setVisible(sig.get("overlay") is not None)
        self.main.setPen(pg.mkPen(COBALT, width=1.1 if sig.get("overlay") is not None else 1.8))

    def update_t(self, t):
        sig = self.sig
        fs, x = sig["fs"], sig["x"]
        N = len(x)
        n = np.arange(int(np.floor((t - sig["window"]) * fs)), int(np.ceil(t * fs)) + 1)
        idx = np.mod(n, N)
        xs = (n / fs - t) * self.mul
        self.main.setData(xs, x[idx])
        for i, c in enumerate(self.comps):
            if c.isVisible():
                c.setData(xs, sig["comps"][i][idx])
        if sig.get("overlay") is not None:
            self.over.setData(xs, sig["overlay"][idx])
        u = t * fs
        i0 = int(np.floor(u))
        fr = u - i0
        cur = x[i0 % N] * (1 - fr) + x[(i0 + 1) % N] * fr
        self.dot.setData([0], [cur])


class SpecPlot(pg.PlotWidget):
    def __init__(self):
        super().__init__()
        self.pi = _style(self, "FFT genlik spektrumu")
        self.curve = self.plot(pen=pg.mkPen(COBALT, width=1.4), fillLevel=0, brush=pg.mkBrush(18, 64, 224, 34))
        self.curve.setDownsampling(auto=True, method="peak")
        self.curve.setClipToView(True)
        self.pi.setLabel("bottom", "frekans (Hz)", color=MUTED)
        self.items = []
        self.db = False
        self.vline = pg.InfiniteLine(angle=90, pen=pg.mkPen(INK, width=1, style=QtCore.Qt.DashLine))
        self.read = pg.TextItem(color="w", fill=pg.mkBrush(INK), anchor=(0.5, 1.2))
        self.read.setFont(QtGui.QFont("DejaVu Sans", 9, QtGui.QFont.DemiBold))
        for it in (self.vline, self.read):
            it.setZValue(20)
            it.hide()
            self.addItem(it, ignoreBounds=True)
        self.scene().sigMouseMoved.connect(self._hover)

    def set_signal(self, sig, db):
        self.sig, self.db = sig, db
        f, a = sig["spec"]
        fmin, fmax = sig.get("fmin", 0), sig["fmax"]
        k0, k1 = max(1, int(fmin / f[1])), min(len(a) - 1, int(np.ceil(fmax / f[1])))
        self.f, self.a = f[k0:k1 + 1], a[k0:k1 + 1]
        amax = max(float(self.a.max()), 1e-12)
        self.amax = amax
        y = self._val(self.a)
        self.curve.setData(self.f, y, fillLevel=-60 if db else 0)
        self.pi.setTitle(f"<span style='color:{INK};font-size:11pt;font-weight:600'>{sig.get('spec_title', 'FFT')}</span>")
        self.pi.setLabel("left", "dB (en yüksek tepeye göre)" if db else f"genlik ({sig.get('unit', 'g')})", color=MUTED)
        top = 12 if db else amax * 1.4
        self.setYRange(-60 if db else 0, top, padding=0)
        self.setXRange(fmin, fmax, padding=0)
        for it in self.items:
            self.removeItem(it)
        self.items = []
        for b in sig.get("bands") or []:
            r = pg.LinearRegionItem((b["f0"], b["f1"]), movable=False, brush=pg.mkBrush(217, 58, 36, 22), pen=pg.mkPen(None))
            t = pg.TextItem(b["label"], color=ACCENT, anchor=(0.5, 0))
            t.setFont(FONT)
            t.setPos((b["f0"] + b["f1"]) / 2, top * (0.83 if not db else 1) - (0 if not db else 14))
            for it in (r, t):
                self.addItem(it, ignoreBounds=True)
                self.items.append(it)
        # işaretleyiciler: etiketler üç satıra dağıtılır, çakışan atlanır
        span = fmax - fmin
        rows = [-1e18, -1e18, -1e18]
        ms = sorted((m for m in sig.get("markers", []) if fmin <= m["f"] <= fmax), key=lambda m: m["f"])
        for m in ms:
            col = m.get("color") or (ACCENT if m.get("hot") else MUTED)
            qc = QtGui.QColor(col)
            qc.setAlpha(110 if m.get("minor") else 220)
            line = pg.InfiniteLine(pos=m["f"], angle=90, pen=pg.mkPen(qc, width=1, style=QtCore.Qt.DashLine))
            self.addItem(line, ignoreBounds=True)
            self.items.append(line)
            lab = m.get("label")
            if not lab:
                continue
            w = (len(lab) * 0.017 + 0.045) * span
            r = next((i for i in range(3) if rows[i] < m["f"] - w / 2), None)
            if r is None:
                continue
            rows[r] = m["f"] + w / 2
            hot = m.get("hot")
            t = pg.TextItem(lab, color="w" if hot else (m.get("color") or INK), anchor=(0.5, 0.5),
                            fill=pg.mkBrush(ACCENT if hot else "w"), border=pg.mkPen(col))
            t.setFont(FONT)
            t.setZValue(10)
            ytop = 12 if db else top
            t.setPos(m["f"], ytop - (0.07 + 0.1 * r) * (72 if db else top))
            self.addItem(t, ignoreBounds=True)
            self.items.append(t)

    def _val(self, a):
        return np.maximum(-60, 20 * np.log10(a / self.amax + 1e-12)) if self.db else a

    def _hover(self, pos):
        if not hasattr(self, "f") or not self.sceneBoundingRect().contains(pos):
            self.vline.hide(); self.read.hide()
            return
        vb = self.pi.vb
        fx = vb.mapSceneToView(pos).x()
        (x0, x1), _ = vb.viewRange()
        if not (x0 <= fx <= x1):
            self.vline.hide(); self.read.hide()
            return
        px = (x1 - x0) / max(1, vb.width())
        sel = np.where(np.abs(self.f - fx) <= 4 * px)[0]
        if len(sel) == 0:
            sel = [int(np.argmin(np.abs(self.f - fx)))]
        k = sel[int(np.argmax(self.a[sel]))]
        fk, ak = float(self.f[k]), float(self.a[k])
        df = self.f[1] - self.f[0] if len(self.f) > 1 else 1
        y = float(self._val(np.array([ak]))[0])
        self.vline.setPos(fk)
        self.read.setText(f"{fmt(fk, 2 if df < 1 else 0)} Hz · " + (f"{fmt(y, 1)} dB" if self.db else f"{fmt(ak, 3)} {self.sig.get('unit', 'g')}"))
        self.read.setPos(fk, y)
        self.vline.show(); self.read.show()
