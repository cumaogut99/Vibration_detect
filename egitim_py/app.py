"""Titreşimle arıza tespiti — etkileşimli eğitim (PySide6 + PyVista + pyqtgraph).

Çalıştırma:  python -m egitim_py            (pencere)
             python -m egitim_py --scene rulman --set fault=ic --set mode=zarf
             python -m egitim_py --scene piston --record piston.mp4 --seconds 12
"""
from __future__ import annotations

import argparse
import math
import os
import sys
import time

os.environ.setdefault("QT_API", "pyside6")

import numpy as np  # noqa: E402
import pyqtgraph as pg  # noqa: E402
from PySide6 import QtCore, QtGui, QtWidgets  # noqa: E402
from pyvistaqt import QtInteractor  # noqa: E402

from .dsp import amp_spectrum, max_abs  # noqa: E402
from .engine import Stage, studio_cubemap  # noqa: E402
from .fmt import fmt  # noqa: E402
from .plots import SpecPlot, TimePlot  # noqa: E402
from .scenes import SCENES  # noqa: E402

COBALT = "#1240e0"
QSS = f"""
QMainWindow, QWidget#body {{ background: #ffffff; }}
QFrame#strip {{ background: {COBALT}; }}
QLabel#h1 {{ color: white; font-size: 22pt; font-weight: 600; }}
QLabel#sub {{ color: #d9e2ff; font-size: 10.5pt; }}
QTabBar::tab {{ color: #dfe6ff; background: transparent; padding: 10px 18px; font-size: 11pt; border: 0; }}
QTabBar::tab:selected {{ background: white; color: #0b1020; border-top-left-radius: 6px; border-top-right-radius: 6px; }}
QTabBar::tab:hover:!selected {{ background: rgba(255,255,255,0.12); }}
QLabel#title {{ font-size: 16pt; font-weight: 600; color: #0b1020; }}
QLabel#hud, QLabel#clock {{ color: #56607a; font-size: 9.5pt; }}
QWidget#view {{ background: #eef2ff; }}
QWidget#panel {{ background: #ffffff; }}
QPushButton {{ min-height: 36px; padding: 0 16px; font-weight: 600; border-radius: 6px; border: 1px solid {COBALT}; background: {COBALT}; color: white; }}
QPushButton#ghost {{ background: white; color: {COBALT}; }}
QPushButton:focus {{ outline: 2px solid #d93a24; }}
QLabel[class="val"] {{ color: {COBALT}; font-weight: 600; }}
QComboBox {{ min-height: 34px; padding: 0 8px; border: 1px solid #d9e0f5; border-radius: 6px; }}
QSlider::groove:horizontal {{ height: 4px; background: #d9e0f5; border-radius: 2px; }}
QSlider::sub-page:horizontal {{ background: {COBALT}; border-radius: 2px; }}
QSlider::handle:horizontal {{ background: {COBALT}; width: 16px; height: 16px; margin: -6px 0; border-radius: 8px; }}
QTextBrowser {{ border: 0; font-size: 10.5pt; }}
QLabel#sect {{ font-size: 12.5pt; font-weight: 600; color: #0b1020; margin-top: 8px; }}
"""
LESSON_CSS = """
h3 { font-size: 13pt; margin-top: 14px; margin-bottom: 4px; color: #0b1020; }
p, li { color: #0b1020; line-height: 140%; }
p.eq { background-color: #eef2ff; font-size: 11pt; font-weight: 600; padding: 6px; }
p.try { background-color: #eef2ff; padding: 6px; }
"""


class Window(QtWidgets.QMainWindow):
    def __init__(self, scene_id=None, preset=None):
        super().__init__()
        self.setWindowTitle("Titreşimle arıza tespiti — eğitim")
        self.resize(1500, 950)
        self.preset = preset or {}
        self.playing, self.speed, self.exag, self.db = True, 0.1, 1.0, False
        self.t = 0.0
        self.writer = None
        self.dirty = False

        body = QtWidgets.QWidget(objectName="body")
        self.setCentralWidget(body)
        outer = QtWidgets.QVBoxLayout(body)
        outer.setContentsMargins(0, 0, 0, 0)
        outer.setSpacing(0)

        strip = QtWidgets.QFrame(objectName="strip")
        sl = QtWidgets.QVBoxLayout(strip)
        sl.setContentsMargins(20, 12, 20, 0)
        sl.setSpacing(2)
        sl.addWidget(QtWidgets.QLabel("Titreşimle arıza tespiti", objectName="h1"))
        sub = QtWidgets.QLabel("Pistonlu motor ve yardımcı ekipmanında mekanizma, zaman sinyali ve FFT yan yana: her hareketi ağır çekimde izleyin, parametreyi değiştirin, spektrumdaki izini görün.", objectName="sub")
        sub.setWordWrap(True)
        sl.addWidget(sub)
        self.tabs = QtWidgets.QTabBar()
        self.tabs.setDrawBase(False)
        self.tabs.setExpanding(False)
        for s in SCENES:
            self.tabs.addTab(s.tab)
        sl.addWidget(self.tabs)
        outer.addWidget(strip)

        split = QtWidgets.QSplitter(QtCore.Qt.Horizontal)
        outer.addWidget(split, 1)

        # sol: 3B görünüm + grafikler
        left = QtWidgets.QSplitter(QtCore.Qt.Vertical)
        view = QtWidgets.QWidget(objectName="view")
        vl = QtWidgets.QVBoxLayout(view)
        vl.setContentsMargins(16, 10, 16, 8)
        vl.setSpacing(2)
        self.title = QtWidgets.QLabel(objectName="title")
        self.hud = QtWidgets.QLabel(objectName="hud")
        self.hud.setWordWrap(True)
        vl.addWidget(self.title)
        vl.addWidget(self.hud)
        self.pl = QtInteractor(view, auto_update=False, multi_samples=8)
        self.pl.set_background("#eef2ff")
        try:
            self.pl.set_environment_texture(studio_cubemap())
        except Exception:  # ortam haritası desteklenmezse ışıklarla devam
            pass
        self.pl.camera.view_angle = 38
        vl.addWidget(self.pl.interactor, 1)
        self.clock = QtWidgets.QLabel(objectName="clock")
        vl.addWidget(self.clock)
        left.addWidget(view)
        plots = QtWidgets.QWidget()
        pl_l = QtWidgets.QHBoxLayout(plots)
        pl_l.setContentsMargins(12, 8, 12, 12)
        self.tplot, self.splot = TimePlot(), SpecPlot()
        pl_l.addWidget(self.tplot)
        pl_l.addWidget(self.splot)
        left.addWidget(plots)
        left.setStretchFactor(0, 3)
        left.setStretchFactor(1, 2)
        split.addWidget(left)

        # sağ: kontroller + ders notu
        panel = QtWidgets.QSplitter(QtCore.Qt.Vertical, objectName="panel")
        ctrl_host = QtWidgets.QWidget(objectName="panel")
        self.ctrl = QtWidgets.QVBoxLayout(ctrl_host)
        self.ctrl.setContentsMargins(16, 14, 16, 8)
        scroll = QtWidgets.QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QtWidgets.QFrame.NoFrame)
        scroll.setWidget(ctrl_host)
        panel.addWidget(scroll)
        self.lesson = QtWidgets.QTextBrowser()
        self.lesson.document().setDefaultStyleSheet(LESSON_CSS)
        self.lesson.document().setDocumentMargin(16)
        panel.addWidget(self.lesson)
        panel.setSizes([470, 430])
        panel.setMinimumWidth(380)
        split.addWidget(panel)
        split.setStretchFactor(0, 1)
        split.setSizes([1100, 420])

        self._build_globals()
        self.param_box = QtWidgets.QWidget()
        self.param_l = QtWidgets.QVBoxLayout(self.param_box)
        self.param_l.setContentsMargins(0, 0, 0, 0)
        self.ctrl.addWidget(self.param_box)
        self.ctrl.addStretch(1)

        self.stage = Stage(self.pl)
        self.tabs.currentChanged.connect(lambda i: self.switch(SCENES[i].id))
        QtGui.QShortcut(QtGui.QKeySequence("Space"), self, activated=self.toggle_play)

        ids = [s.id for s in SCENES]
        idx = ids.index(scene_id) if scene_id in ids else 0
        self.tabs.blockSignals(True)
        self.tabs.setCurrentIndex(idx)
        self.tabs.blockSignals(False)
        self.switch(SCENES[idx].id)

        self.last = time.perf_counter()
        self.timer = QtCore.QTimer(self)
        self.timer.timeout.connect(self.tick)

    # ------------------------------------------------------------ kontroller
    def _row(self, layout, label, widget, value_label=None):
        row = QtWidgets.QWidget()
        g = QtWidgets.QGridLayout(row)
        g.setContentsMargins(0, 4, 0, 4)
        g.setVerticalSpacing(2)
        g.addWidget(QtWidgets.QLabel(label), 0, 0)
        if value_label is not None:
            value_label.setProperty("class", "val")
            value_label.setAlignment(QtCore.Qt.AlignRight)
            g.addWidget(value_label, 0, 1)
        g.addWidget(widget, 1, 0, 1, 2)
        layout.addWidget(row)
        return row

    def _build_globals(self):
        btns = QtWidgets.QHBoxLayout()
        self.btn_play = QtWidgets.QPushButton("Duraklat")
        self.btn_play.clicked.connect(self.toggle_play)
        rew = QtWidgets.QPushButton("Başa sar", objectName="ghost")
        rew.clicked.connect(lambda: setattr(self, "t", 0.0))
        self.btn_rec = QtWidgets.QPushButton("Video kaydet", objectName="ghost")
        self.btn_rec.clicked.connect(self.toggle_record)
        for b in (self.btn_play, rew, self.btn_rec):
            btns.addWidget(b)
        self.ctrl.addLayout(btns)
        self.o_speed = QtWidgets.QLabel()
        self.s_speed = QtWidgets.QSlider(QtCore.Qt.Horizontal, minimum=0, maximum=400)
        self.s_speed.valueChanged.connect(lambda v: self._set_speed(10 ** (v / 100 - 4)))
        self._row(self.ctrl, "Ağır çekim", self.s_speed, self.o_speed)
        self.o_exag = QtWidgets.QLabel()
        self.s_exag = QtWidgets.QSlider(QtCore.Qt.Horizontal, minimum=0, maximum=30)
        self.s_exag.valueChanged.connect(lambda v: self._set_exag(v / 10))
        self._row(self.ctrl, "Titreşim büyütme (görsel)", self.s_exag, self.o_exag)
        self.c_db = QtWidgets.QCheckBox("FFT'yi dB ölçekte göster")
        self.c_db.toggled.connect(self._set_db)
        self.ctrl.addWidget(self.c_db)

    @staticmethod
    def fmt_speed(s):
        return "gerçek hız (1×)" if s >= 0.995 else f"1/{fmt(1 / s, 1 if 1 / s < 10 else 0)} hız"

    def _set_speed(self, s):
        self.speed = s
        self.o_speed.setText(self.fmt_speed(s))

    def _set_exag(self, e):
        self.exag = e
        self.stage.exag = e
        self.o_exag.setText(f"{fmt(e, 1)}×")

    def _set_db(self, on):
        self.db = on
        self.splot.set_signal(self.sig, self.db)

    def toggle_play(self):
        self.playing = not self.playing
        self.btn_play.setText("Duraklat" if self.playing else "Oynat")

    def _build_params(self, sc):
        while self.param_l.count():
            w = self.param_l.takeAt(0).widget()
            if w:
                w.deleteLater()
        h = QtWidgets.QLabel("Parametreler", objectName="sect")
        self.param_l.addWidget(h)
        self.rows = {}
        for c in sc.controls:
            cid = c["id"]
            if c["type"] == "range":
                n = round((c["max"] - c["min"]) / c["step"])
                sl = QtWidgets.QSlider(QtCore.Qt.Horizontal, minimum=0, maximum=n)
                sl.setValue(round((self.p[cid] - c["min"]) / c["step"]))
                out = QtWidgets.QLabel()
                dec = len(str(c["step"]).split(".")[1]) if "." in str(c["step"]) else 0

                def on(v, c=c, out=out, dec=dec):
                    val = c["min"] + v * c["step"]
                    self.p[c["id"]] = round(val, 6)
                    out.setText(f"{fmt(val, dec)} {c.get('unit', '')}".strip())
                    self._changed()
                sl.valueChanged.connect(on)
                on(sl.value())
                self.rows[cid] = self._row(self.param_l, c["label"], sl, out)
            elif c["type"] == "select":
                cb = QtWidgets.QComboBox()
                for v, t in c["options"]:
                    cb.addItem(t, v)
                cb.setCurrentIndex([v for v, _ in c["options"]].index(self.p[cid]))
                cb.currentIndexChanged.connect(lambda i, c=c, cb=cb: (self.p.__setitem__(c["id"], cb.itemData(i)), self._changed()))
                self.rows[cid] = self._row(self.param_l, c["label"], cb)
            else:
                ch = QtWidgets.QCheckBox(c["label"])
                ch.setChecked(bool(self.p[cid]))
                ch.toggled.connect(lambda on, c=c: (self.p.__setitem__(c["id"], on), self._changed()))
                self.param_l.addWidget(ch)
                self.rows[cid] = ch
        self._sync_visibility()

    def _sync_visibility(self):
        for c in self.sc.controls:
            if "show" in c and c["id"] in self.rows:
                self.rows[c["id"]].setVisible(bool(c["show"](self.p)))

    def _changed(self):
        self.dirty = True
        if hasattr(self, "rows"):
            self._sync_visibility()

    # ------------------------------------------------------------ sahne
    def switch(self, sid):
        sc = next(s for s in SCENES if s.id == sid)
        self.sc = sc
        self.stage.clear()
        self.p = {c["id"]: c["value"] for c in sc.controls}
        for k, v in self.preset.items():
            if k in self.p:
                ctl = next(c for c in sc.controls if c["id"] == k)
                self.p[k] = (v.lower() in ("1", "true", "evet")) if ctl["type"] == "check" else float(v) if ctl["type"] == "range" else v
        self.preset = {}
        sc.build(self.stage)
        cam = self.pl.camera
        cam.position, cam.focal_point, cam.up = sc.camera["pos"], sc.camera["target"], (0, 1, 0)
        self.t = 0.0
        self.s_speed.setValue(round((math.log10(sc.speed) + 4) * 100))
        self.s_exag.setValue(round(sc.exag * 10))
        self._set_speed(sc.speed)
        self._set_exag(sc.exag)
        self.title.setText(sc.title)
        self.lesson.setHtml(sc.lesson)
        self._build_params(sc)
        self.recompute()
        self.render_frame()

    def recompute(self):
        sc = self.sc
        if hasattr(sc, "update"):
            sc.update(self.stage, self.p)
        sig = sc.signal(self.p)
        sig["x"] = np.asarray(sig["x"], float)
        sig["peak"] = max_abs(sig["x"]) or 1.0
        sig["T"] = len(sig["x"]) / sig["fs"]
        if sig.get("spec") is None:
            sig["spec"] = amp_spectrum(sig["x"], sig["fs"])
        self.sig = sig
        self.stage.sig = sig
        self.tplot.set_signal(sig)
        self.splot.set_signal(sig, self.db)

    # ------------------------------------------------------------ döngü
    def render_frame(self):
        sig = self.sig
        tw = self.t % sig["T"]
        self.sc.animate(self.stage, tw, self.p, sig)
        self.stage.sync()
        r = self.pl.renderer
        r.ResetCameraClippingRange()
        cam = r.GetActiveCamera()
        n, f = cam.GetClippingRange()
        cam.SetClippingRange(max(0.02, n * 0.3), f * 2)
        self.pl.render()
        self.tplot.update_t(self.t)
        self.hud.setText(self.sc.hud(self.p, tw, sig))
        self.clock.setText(f"Fiziksel zaman t = {fmt(self.t, 4 if self.t < 1 else 3)} s · {self.fmt_speed(self.speed)}"
                           "      Sürükle: döndür · Tekerlek: yakınlaş · Boşluk: oynat/duraklat")

    def tick(self, dt=None):
        now = time.perf_counter()
        if dt is None:
            dt = min(0.05, now - self.last)
        self.last = now
        if self.dirty:
            self.dirty = False
            self.recompute()
        if self.playing:
            self.t += dt * self.speed
        self.render_frame()
        if self.writer is not None:
            self.writer.append_data(self.grab_rgb())

    def grab_rgb(self):
        img = self.screen().grabWindow(self.winId()).toImage().convertToFormat(QtGui.QImage.Format_RGB888)
        w, h = img.width() // 2 * 2, img.height() // 2 * 2
        arr = np.frombuffer(img.constBits(), np.uint8, img.sizeInBytes()).reshape(img.height(), img.bytesPerLine())
        return arr[:h, : img.width() * 3].reshape(h, img.width(), 3)[:, :w].copy()

    def toggle_record(self):
        if self.writer is not None:
            self.writer.close()
            self.writer = None
            self.btn_rec.setText("Video kaydet")
            return
        path, _ = QtWidgets.QFileDialog.getSaveFileName(self, "Videoyu kaydet", f"{self.sc.id}.mp4", "MP4 video (*.mp4)")
        if path:
            self.start_writer(path, 30)
            self.btn_rec.setText("Kaydı durdur")

    def start_writer(self, path, fps):
        try:
            import imageio.v2 as iio
            self.writer = iio.get_writer(path, fps=fps, codec="libx264", quality=8, macro_block_size=2)
        except Exception as e:  # imageio-ffmpeg kurulu değilse
            QtWidgets.QMessageBox.warning(self, "Video kaydı", f"Video yazılamadı: {e}\npip install imageio imageio-ffmpeg")
            self.writer = None


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m egitim_py", description="Titreşimle arıza tespiti — etkileşimli eğitim")
    ap.add_argument("--scene", choices=[s.id for s in SCENES], help="açılışta gösterilecek ders")
    ap.add_argument("--set", action="append", default=[], metavar="ad=değer", help="parametre ön ayarı, ör. fault=misfire")
    ap.add_argument("--record", metavar="DOSYA.mp4", help="pencereyi kaydedip çık (sabit 30 fps)")
    ap.add_argument("--seconds", type=float, default=10, help="kayıt süresi (s)")
    ap.add_argument("--shot", metavar="DOSYA.png", help="ekran görüntüsü alıp çık")
    ap.add_argument("--size", default="1500x950", help="pencere boyutu, ör. 1920x1080")
    a = ap.parse_args(argv)

    pg.setConfigOptions(antialias=True)
    app = QtWidgets.QApplication.instance() or QtWidgets.QApplication(sys.argv)
    app.setFont(QtGui.QFont("DejaVu Sans", 10))
    app.setStyleSheet(QSS)
    preset = dict(kv.split("=", 1) for kv in a.set)
    win = Window(a.scene, preset)
    w, h = (int(v) for v in a.size.lower().split("x"))
    win.resize(w, h)
    win.show()

    if a.record or a.shot:
        frames = max(1, int(a.seconds * 30)) if a.record else 45
        for _ in range(10):
            app.processEvents()
        if a.record:
            win.start_writer(a.record, 30)
        for _ in range(frames):
            win.tick(1 / 30)
            app.processEvents()
        if win.writer is not None:
            win.writer.close()
        if a.shot:
            img = win.grab_rgb()
            QtGui.QImage(img.data, img.shape[1], img.shape[0], img.shape[1] * 3, QtGui.QImage.Format_RGB888).save(a.shot)
        win.pl.close()
        return 0

    win.timer.start(16)
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
