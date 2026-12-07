"""3B sahne çekirdeği: basit sahne ağacı, PBR malzemeler, geometri üreticileri, etiketler.

Three.js sürümündeki Group/Mesh mantığının PyVista (VTK) karşılığıdır. Her Node yerel
konum/dönme/ölçek taşır; her karede dünya matrisleri hesaplanıp aktörlere yazılır.
"""
from __future__ import annotations

import math
import os
import tempfile

import numpy as np
import pyvista as pv
import vtk

TAU = 2 * math.pi

try:
    from matplotlib import get_data_path
    FONT = os.path.join(get_data_path(), "fonts", "ttf", "DejaVuSans.ttf")
    if not os.path.exists(FONT):
        FONT = None
except Exception:  # matplotlib yoksa VTK'nın gömülü yazı tipi kullanılır
    FONT = None


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- dönüşümler
def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


class Node:
    """Sahne ağacı düğümü (Three.js Group karşılığı)."""

    def __init__(self):
        self.children: list[Node] = []
        self.actors = []
        self.labels: list[Label] = []
        self.pos = np.zeros(3)
        self.R = np.eye(3)
        self.s = np.ones(3)
        self.visible = True

    def add(self, child: "Node") -> "Node":
        self.children.append(child)
        return child

    def matrix(self):
        M = np.eye(4)
        M[:3, :3] = self.R * self.s
        M[:3, 3] = self.pos
        return M

    def update(self, P=None, vis=True):
        M = self.matrix() if P is None else P @ self.matrix()
        v = vis and self.visible
        for a in self.actors:
            a.user_matrix = M
            a.SetVisibility(v)
        for lab in self.labels:
            lab.place(M, v)
        for c in self.children:
            c.update(M, v)


class Label:
    """Kameraya dönük metin etiketi; ayrı katmanda çizilir, böylece parçaların arkasında kalmaz."""

    def __init__(self, text, local, kind=""):
        self.a = vtk.vtkBillboardTextActor3D()
        self.local = np.r_[np.asarray(local, float), 1.0]
        self.visible = True
        tp = self.a.GetTextProperty()
        if FONT:
            tp.SetFontFamily(vtk.VTK_FONT_FILE)
            tp.SetFontFile(FONT)
        tp.SetFontSize(14 if kind == "num" else 12)
        tp.SetJustificationToCentered()
        tp.SetVerticalJustificationToCentered()
        tp.SetFrame(1)
        tp.SetBackgroundOpacity(0.93)
        self.set_text(text)
        self.set_kind(kind)

    def set_text(self, text):
        self.a.SetInput(f" {text} ")

    def set_kind(self, kind):
        tp = self.a.GetTextProperty()
        if kind == "hot":
            tp.SetColor(1, 1, 1); tp.SetBackgroundColor(*hex2rgb("#d93a24")); tp.SetFrameColor(*hex2rgb("#d93a24"))
        else:
            tp.SetColor(*hex2rgb("#0b1020")); tp.SetBackgroundColor(1, 1, 1); tp.SetFrameColor(*hex2rgb("#9fb0ee"))
        tp.SetBold(kind == "num")

    def place(self, M, vis):
        p = M @ self.local
        self.a.SetPosition(*p[:3])
        self.a.SetVisibility(vis and self.visible)


# ---------------------------------------------------------------- malzemeler
def srgb_to_linear(h):
    """PBR albedo doğrusal renk uzayında beklenir; aksi halde renkler soluk görünür."""
    return tuple(((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in hex2rgb(h))


def _pbr(color, metallic, roughness, **kw):
    return dict(color=srgb_to_linear(color), pbr=True, metallic=metallic, roughness=roughness, smooth_shading=True, split_sharp_edges=True, **kw)


MAT = {
    "steel": lambda: _pbr("#c6ccd6", 0.9, 0.28),
    "alu": lambda: _pbr("#d9dde3", 0.6, 0.35),
    "iron": lambda: _pbr("#7a828e", 0.7, 0.45),
    "dark": lambda: _pbr("#2c313c", 0.4, 0.6),
    "rubber": lambda: _pbr("#1b1d22", 0.0, 0.9),
    "brass": lambda: _pbr("#c9a35a", 0.85, 0.3),
}


def paint(color, m=0.15, r=0.42):
    return _pbr(color, m, r)


def glass(color="#8fa6ff", opacity=0.14):
    return dict(color=color, opacity=opacity, smooth_shading=True, specular=0.6, specular_power=40, ambient=0.25)


def mat(name):
    return MAT[name]()


# ---------------------------------------------------------------- geometri
_AX = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}


def box(w, h, d, center=(0, 0, 0)):
    return pv.Cube(center=center, x_length=w, y_length=h, z_length=d)


def cyl(r, h, axis="y", center=(0, 0, 0), res=48, cap=True):
    return pv.Cylinder(center=center, direction=_AX[axis], radius=r, height=h, resolution=res, capping=cap)


def _orient_from_z(mesh, axis):
    if axis == "y":
        mesh = mesh.rotate_x(-90, inplace=False)
    elif axis == "x":
        mesh = mesh.rotate_y(90, inplace=False)
    return mesh


def lathe(profile, axis="y", res=96):
    """(yarıçap, eksen-konumu) profilini eksen etrafında döndürür (Three.js LatheGeometry)."""
    pts = np.array([[r, 0.0, h] for r, h in profile])
    line = pv.lines_from_points(pts)
    m = line.extrude_rotate(resolution=res, rotation_axis=(0, 0, 1), capping=False)
    m = m.clean().triangulate()
    return _orient_from_z(m, axis).compute_normals(split_vertices=True, feature_angle=35, auto_orient_normals=False)


def frustum(r_top, r_bot, h, axis="y", res=64):
    return lathe([(0, -h / 2), (r_bot, -h / 2), (r_top, h / 2), (0, h / 2)], axis, res)


def sphere(r, center=(0, 0, 0), res=36):
    return pv.Sphere(radius=r, center=center, theta_resolution=res, phi_resolution=max(12, res * 2 // 3))


def torus(R, r, axis="z", res=64):
    m = pv.ParametricTorus(ringradius=R, crosssectionradius=r, u_res=res, v_res=max(12, res // 3), w_res=2)
    return _orient_from_z(m, axis)


def tube_path(points, r, sides=12):
    return pv.Spline(np.asarray(points, float), max(2 * len(points), 50)).tube(radius=r, n_sides=sides, capping=True)


def spring(radius, turns, wire=0.035):
    u = np.linspace(0, 1, turns * 30)
    a = u * TAU * turns
    return tube_path(np.c_[radius * np.cos(a), u, radius * np.sin(a)], wire, 10)


def extrude_poly(pts2d, depth):
    """XY düzleminde kapalı çokgeni z yönünde kalınlaştırır (ortalanmış)."""
    p = np.c_[np.asarray(pts2d, float), np.zeros(len(pts2d))]
    poly = pv.PolyData(p, faces=np.r_[len(p), np.arange(len(p))]).triangulate()
    m = poly.extrude((0, 0, depth), capping=True).translate((0, 0, -depth / 2), inplace=False)
    return m.clean().triangulate().compute_normals(split_vertices=True, feature_angle=35, auto_orient_normals=True)


def gear(Z, module, width, broken=-1, bore=0.26):
    """Basitleştirilmiş evolvent benzeri düz dişli; z ekseni boyunca kalınlık. broken: kırık diş indeksi."""
    r = module * Z / 2
    ra, rf, p = r + module, r - 1.25 * module, TAU / Z
    prof = [(rf, -0.34), (r - 0.55 * module, -0.28), (r, -0.245), (r + 0.55 * module, -0.19), (ra, -0.12),
            (ra, 0.12), (r + 0.55 * module, 0.19), (r, 0.245), (r - 0.55 * module, 0.28), (rf, 0.34), (rf, 0.5)]
    ang, rad = [], []
    for i in range(Z):
        for rr, u in prof:
            if i == broken:
                rr = min(rr, r - 0.2 * module)
            ang.append(i * p + u * p)
            rad.append(rr)
    ang, rad = np.array(ang), np.array(rad)
    n = len(ang)
    outer = np.c_[rad * np.cos(ang), rad * np.sin(ang), np.zeros(n)]
    inner = np.c_[bore * np.cos(ang), bore * np.sin(ang), np.zeros(n)]
    pts = np.vstack([outer, inner])
    i = np.arange(n)
    j = (i + 1) % n
    faces = np.c_[np.full(n, 4), i, j, n + j, n + i].ravel()
    ring = pv.PolyData(pts, faces=faces).triangulate()
    m = ring.extrude((0, 0, width), capping=True).translate((0, 0, -width / 2), inplace=False)
    return m.clean().triangulate().compute_normals(split_vertices=True, feature_angle=30, auto_orient_normals=True)


def feature_edges(mesh, angle=30):
    return mesh.extract_feature_edges(feature_angle=angle, boundary_edges=True, non_manifold_edges=False, manifold_edges=False)


def grid_lines(size=18, step=0.5):
    n = int(size / step)
    v = np.linspace(-size / 2, size / 2, n + 1)
    segs = []
    for c in v:
        segs += [[c, 0, -size / 2], [c, 0, size / 2], [-size / 2, 0, c], [size / 2, 0, c]]
    pts = np.array(segs, float)
    lines = np.c_[np.full(len(pts) // 2, 2), np.arange(0, len(pts), 2), np.arange(1, len(pts), 2)].ravel()
    return pv.PolyData(pts, lines=lines)


# ---------------------------------------------------------------- ortam
_ENV = None


def studio_cubemap():
    """Metallerin yansıtacağı yumuşak stüdyo ortamı (prosedürel küp harita)."""
    global _ENV
    if _ENV is not None:
        return _ENV
    import imageio.v2 as iio
    d = tempfile.mkdtemp(prefix="egitim_env_")
    S = 128
    yy, xx = np.mgrid[0:S, 0:S] / S
    files = []
    for face in ["px", "nx", "py", "ny", "pz", "nz"]:
        if face == "py":
            img = 0.92 - 0.25 * np.hypot(xx - 0.5, yy - 0.5)
        elif face == "ny":
            img = np.full((S, S), 0.22)
        else:
            img = 0.82 - 0.55 * yy
            if face in ("px", "pz", "nx"):
                img = np.maximum(img, ((abs(xx - 0.5) < 0.26) & (abs(yy - 0.32) < 0.13)) * 1.0)
        rgb = (np.dstack([img * 0.95, img * 0.97, img]) * 255).clip(0, 255).astype(np.uint8)
        f = os.path.join(d, face + ".png")
        iio.imwrite(f, rgb)
        files.append(f)
    _ENV = pv.cubemap_from_filenames(files)
    return _ENV


# ---------------------------------------------------------------- sahne bağlamı
class Stage:
    """Bir dersin 3B içeriğini tutar; sahne değişince her şeyi temizler."""

    def __init__(self, plotter):
        self.pl = plotter
        self.root = Node()
        self._actors = []
        self._labels = []
        self._lights = []
        self.sig = None
        self.speed = 0.1
        self.exag = 1.0
        # etiket katmanı (her zaman üstte, aynı kamera)
        self.overlay = vtk.vtkRenderer()
        self.overlay.SetLayer(1)
        self.overlay.InteractiveOff()
        self.overlay.SetActiveCamera(plotter.renderer.GetActiveCamera())
        plotter.ren_win.SetNumberOfLayers(2)
        plotter.ren_win.AddRenderer(self.overlay)

    # --- oluşturma
    def node(self, parent: Node | None = None) -> Node:
        return (parent or self.root).add(Node())

    def mesh(self, node: Node, poly, **material):
        a = self.pl.add_mesh(poly, render=False, reset_camera=False, **material)
        node.actors.append(a)
        self._actors.append(a)
        return a

    def edges(self, node, poly, color="#1240e0", opacity=0.45, width=1.5):
        return self.mesh(node, feature_edges(poly), color=color, opacity=opacity, line_width=width, lighting=False)

    def line(self, node, npts, color, width=2.5):
        poly = pv.lines_from_points(np.zeros((npts, 3)))
        a = self.mesh(node, poly, color=color, line_width=width, lighting=False)
        return poly, a

    def label(self, node, text, pos, kind=""):
        lab = Label(text, pos, kind)
        node.labels.append(lab)
        self._labels.append(lab)
        self.overlay.AddActor(lab.a)
        return lab

    def glow(self, node, color, size=1.0):
        return Glow(self, node, color, size)

    def floor(self, y, size=18):
        n = self.node()
        n.pos[1] = y
        self.mesh(n, grid_lines(size), color="#b9c6f2", line_width=1, lighting=False)
        return n

    def point_light(self, color="#ff8a2a"):
        lt = pv.Light(color=color, light_type="scene light", intensity=0.0, positional=True, cone_angle=180, attenuation_values=(1, 0.2, 0.15))
        self.pl.add_light(lt)
        self._lights.append(lt)
        return lt

    def sensor(self, node, pos, axis="y", text="İvmeölçer"):
        n = self.node(node)
        n.pos[:] = pos
        if axis == "z":
            n.R = rx(math.pi / 2)
        self.mesh(n, cyl(0.13, 0.24, "y", (0, 0.12, 0), 32), **paint("#1240e0", 0.3, 0.35))
        self.mesh(n, cyl(0.05, 0.14, "y", (0, 0.3, 0), 16), **mat("dark"))
        self.label(n, text, (0, 0.62, 0))
        return n

    # --- sinyal örnekleme (periyodik tampon, doğrusal ara değer)
    def sample(self, arr, t):
        fs = self.sig["fs"]
        N = len(arr)
        u = np.asarray(t, float) * fs
        i = np.floor(u).astype(np.int64)
        fr = u - i
        i0 = np.mod(i, N)
        i1 = np.mod(i0 + 1, N)
        return arr[i0] * (1 - fr) + arr[i1] * fr

    def x(self, t):
        return self.sample(self.sig["x"], t)

    def v(self, t):
        return self.x(t) / self.sig["peak"] * self.exag

    # --- yaşam döngüsü
    def sync(self):
        self.root.update()

    def clear(self):
        for a in self._actors:
            self.pl.remove_actor(a, render=False)
        for lab in self._labels:
            self.overlay.RemoveActor(lab.a)
        for lt in self._lights:
            self.pl.renderer.RemoveLight(lt)
        self._actors, self._labels, self._lights = [], [], []
        self.root = Node()


class Glow:
    """Parlama efekti: iç içe, ışıksız, yarı saydam küreler (yanma, diş darbesi, rulman çarpması)."""

    def __init__(self, stage: Stage, parent: Node, color, size):
        self.n = stage.node(parent)
        self.size = size
        self.layers = []
        for r, o in ((0.22, 1.0), (0.42, 0.45), (0.7, 0.16)):
            a = stage.mesh(self.n, sphere(r * size, res=24), color=color, opacity=0.0, lighting=False)
            self.layers.append((a, o))

    def set(self, intensity, pos=None, scale=None, color=None):
        if pos is not None:
            self.n.pos[:] = pos
        if scale is not None:
            self.n.s[:] = scale
        I = float(max(0.0, min(1.0, intensity)))
        for a, o in self.layers:
            a.prop.opacity = I * o
            if color is not None:
                a.prop.color = color
        self.n.visible = I > 0.01
