// Ortak malzemeler ve geometri yardımcıları
import * as THREE from 'three';

export const M = {
  steel: () => new THREE.MeshStandardMaterial({ color: 0xc6ccd6, metalness: 0.9, roughness: 0.28 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.6, roughness: 0.35 }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x7a828e, metalness: 0.7, roughness: 0.45 }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x2c313c, metalness: 0.4, roughness: 0.6 }),
  rubber: () => new THREE.MeshStandardMaterial({ color: 0x1b1d22, metalness: 0, roughness: 0.9 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 0.85, roughness: 0.3 }),
  paint: (c, m = 0.15, r = 0.42) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r }),
  glass: (c = 0x8fa6ff, o = 0.14) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.2, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }),
  line: (c = 0x1240e0, o = 0.35) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o }),
};

export const alongX = geo => { geo.rotateZ(-Math.PI / 2); return geo; };   // +Y -> +X
export const alongZ = geo => { geo.rotateX(Math.PI / 2); return geo; };    // +Y -> +Z

class Helix extends THREE.Curve {
  constructor(r, turns) { super(); this.r = r; this.turns = turns; }
  getPoint(u, tg = new THREE.Vector3()) {
    const a = u * Math.PI * 2 * this.turns;
    return tg.set(this.r * Math.cos(a), u, this.r * Math.sin(a));
  }
}
export const springGeom = (r, turns) => new THREE.TubeGeometry(new Helix(r, turns), turns * 24, 0.035, 8, false);

let glowTex;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
export function glow(color, size = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  s.scale.setScalar(size); s.renderOrder = 10;
  return s;
}

// Küçük ivmeölçer: gövde + kablo çıkışı
export function sensor(ctx, pos, parent, axis = 'y', text = 'İvmeölçer') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 24), M.paint(0x1240e0, 0.3, 0.35));
  body.position.y = 0.12; g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12), M.dark());
  cap.position.y = 0.3; g.add(cap);
  if (axis === 'z') g.rotation.x = Math.PI / 2;
  if (axis === 'x') g.rotation.z = -Math.PI / 2;
  g.position.copy(pos); parent.add(g);
  ctx.label(text, new THREE.Vector3(0, 0.62, 0), g);
  return g;
}

export function gridFloor(y, size = 18) {
  const grid = new THREE.GridHelper(size, size * 2, 0x8ea2e8, 0xc9d3f5);
  grid.material.transparent = true; grid.material.opacity = 0.45; grid.position.y = y;
  return grid;
}
