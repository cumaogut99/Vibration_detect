/* ==========================================================================
   js/engine3d.js — Shared Studio-Grade Three.js PBR Engine & Aerospace CAD Kit
   100% offline (uses vendor/three.min.js + vendor/OrbitControls.js)
   Single shared WebGLRenderer -> zero context exhaustion, silky 60 FPS
   ========================================================================== */
(function (global) {
  'use strict';

  const Vib3D = {};
  let renderer = null;
  let envMap = null;
  let activeHost = null;
  let activeControls = null;
  let activeView = null;

  /**
   * Generate a procedural studio HDR-like reflection environment map (no external HDR file needed!)
   * Gives machined steel, chrome balls, aluminum pistons, and brass cages realistic metallic reflections.
   */
  function buildStudioEnv(rend) {
    const pmrem = new THREE.PMREMGenerator(rend);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b1220);

    // Overhead studio softboxes
    const panels = [
      { pos: [0, 12, 0],   rot: [Math.PI / 2, 0, 0],  size: [18, 12], col: 0xffffff },
      { pos: [12, 5, 8],   rot: [0, -Math.PI / 2, 0], size: [12, 8],  col: 0xbae6fd },
      { pos: [-12, 4, 6],  rot: [0, Math.PI / 2, 0],  size: [12, 8],  col: 0xfde68a },
      { pos: [0, 2, -12],  rot: [0, 0, 0],            size: [16, 6],  col: 0x38bdf8 },
      { pos: [0, -10, 0],  rot: [-Math.PI / 2, 0, 0], size: [22, 22], col: 0x1e293b }
    ];
    for (const p of panels) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: p.col, side: THREE.DoubleSide })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      envScene.add(m);
    }
    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  function ensureRenderer() {
    if (renderer) return renderer;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    envMap = buildStudioEnv(renderer);
    return renderer;
  }

  /**
   * Shared PBR Material Library
   */
  Vib3D.mats = function () {
    ensureRenderer();
    if (Vib3D._mats) return Vib3D._mats;
    Vib3D._mats = {
      steel:       new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.88, roughness: 0.24, envMap }),
      darkSteel:   new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.34, envMap }),
      chrome:      new THREE.MeshStandardMaterial({ color: 0xe8eef5, metalness: 0.96, roughness: 0.08, envMap }),
      aluminum:    new THREE.MeshStandardMaterial({ color: 0xd5dde6, metalness: 0.82, roughness: 0.26, envMap }),
      castIron:    new THREE.MeshStandardMaterial({ color: 0x263245, metalness: 0.55, roughness: 0.58, envMap }),
      brass:       new THREE.MeshStandardMaterial({ color: 0xd9a74a, metalness: 0.88, roughness: 0.26, envMap }),
      gearPinion:  new THREE.MeshStandardMaterial({ color: 0x8ea4be, metalness: 0.88, roughness: 0.24, envMap }),
      gearBull:    new THREE.MeshStandardMaterial({ color: 0xc5a265, metalness: 0.85, roughness: 0.27, envMap }),
      anodizedCyan:new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.78, roughness: 0.26, envMap }),
      titanium:    new THREE.MeshStandardMaterial({ color: 0xc2cedb, metalness: 0.90, roughness: 0.19, envMap }),
      carbon:      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.30, roughness: 0.34, envMap }),
      tipYellow:   new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.15, roughness: 0.35, envMap }),
      rubber:      new THREE.MeshStandardMaterial({ color: 0x181f2c, metalness: 0.05, roughness: 0.88 }),
      jetBody:     new THREE.MeshStandardMaterial({ color: 0x7a8a9e, metalness: 0.48, roughness: 0.42, envMap }),
      jetDark:     new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.58, roughness: 0.45, envMap }),
      canopyGold:  new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.12, envMap, transparent: true, opacity: 0.85 }),
      glassCutaway:new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
      faultRed:    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.85, metalness: 0.4, roughness: 0.35, envMap }),
      alertAmber:  new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.65, metalness: 0.4, roughness: 0.35, envMap }),
      sensorGreen: new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.35, envMap })
    };
    return Vib3D._mats;
  };

  /**
   * Create a ready-lit aerospace 3D scene + camera + default camera pose
   */
  Vib3D.createScene = function (opts) {
    ensureRenderer();
    opts = opts || {};
    const scene = new THREE.Scene();
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(opts.fov || 38, 16 / 9, 0.05, 200);
    const camPos = opts.camPos || [0, 3.2, 8.5];
    const target = opts.target || [0, 0, 0];
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(target[0], target[1], target[2]);

    // Studio 3-point aerospace lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(7, 11, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rim.position.set(-9, 6, -7);
    scene.add(rim);

    const bounce = new THREE.DirectionalLight(0xfbbf24, 0.45);
    bounce.position.set(4, -6, 5);
    scene.add(bounce);

    // Optional subtle technical floor grid
    if (opts.grid !== false) {
      const gridY = typeof opts.gridY === 'number' ? opts.gridY : -2.6;
      const grid = new THREE.GridHelper(18, 24, 0x334155, 0x1e293b);
      grid.position.y = gridY;
      grid.material.transparent = true;
      grid.material.opacity = 0.35;
      scene.add(grid);
    }

    return {
      scene,
      camera,
      defaultCamPos: camPos.slice(),
      defaultTarget: target.slice()
    };
  };

  /**
   * Mount the shared WebGLRenderer into the active slide's host element
   */
  Vib3D.mount = function (hostId, view) {
    const host = document.getElementById(hostId);
    if (!host || !view) return;
    ensureRenderer();

    if (activeHost !== host) {
      host.appendChild(renderer.domElement);
      activeHost = host;
    }

    if (activeView !== view) {
      if (activeControls) {
        activeControls.dispose();
        activeControls = null;
      }
      activeView = view;
      activeControls = new THREE.OrbitControls(view.camera, renderer.domElement);
      activeControls.enableDamping = true;
      activeControls.dampingFactor = 0.08;
      activeControls.target.set(view.defaultTarget[0], view.defaultTarget[1], view.defaultTarget[2]);
      activeControls.minDistance = 1.8;
      activeControls.maxDistance = 30;
      activeControls.update();

      // Double-click resets camera cleanly
      renderer.domElement.ondblclick = () => {
        if (!activeView || !activeControls) return;
        activeView.camera.position.set(
          activeView.defaultCamPos[0],
          activeView.defaultCamPos[1],
          activeView.defaultCamPos[2]
        );
        activeControls.target.set(
          activeView.defaultTarget[0],
          activeView.defaultTarget[1],
          activeView.defaultTarget[2]
        );
        activeControls.update();
      };
    }

    // Theme-matched crisp studio background
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    view.scene.background = new THREE.Color(isLight ? 0xeef3f9 : 0x0a1120);

    // Resize smoothly to host container
    const rect = host.getBoundingClientRect();
    const w = Math.max(120, Math.floor(rect.width));
    const h = Math.max(90, Math.floor(rect.height));
    const curSize = renderer.getSize(new THREE.Vector2());
    if (curSize.x !== w || curSize.y !== h) {
      renderer.setSize(w, h, false);
      view.camera.aspect = w / h;
      view.camera.updateProjectionMatrix();
    }

    if (activeControls) activeControls.update();
    renderer.render(view.scene, view.camera);
  };

  /* ========================================================================
     AEROSPACE PROCEDURAL 3D CAD GEOMETRY BUILDERS
     ======================================================================== */
  Vib3D.geo = {};

  /**
   * Build a realistic machined 3D spur gear with involute-profile teeth,
   * hub boss, recessed web, lightening holes, and optional chipped/broken red tooth.
   */
  Vib3D.geo.createGear = function (teeth, moduleSize, thickness, opts) {
    opts = opts || {};
    const M = Vib3D.mats();
    const pitchR = (teeth * moduleSize) / 2;
    const addendum = moduleSize * 0.92;
    const dedendum = moduleSize * 1.12;
    const rOut = pitchR + addendum;
    const rRoot = Math.max(0.15, pitchR - dedendum);
    const brokenIdx = typeof opts.brokenIndex === 'number' ? opts.brokenIndex : -1;

    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;

    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.14;
      const a2 = a0 + step * 0.26;
      const a3 = a0 + step * 0.48;
      const a4 = a0 + step * 0.60;
      const a5 = a0 + step * 0.78;
      const isBroken = (i === brokenIdx);
      const rTip = isBroken ? pitchR - dedendum * 0.35 : rOut;
      const rMid = isBroken ? pitchR - dedendum * 0.45 : pitchR + addendum * 0.2;

      const pts = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
        [Math.cos(a2) * rMid,  Math.sin(a2) * rMid],
        [Math.cos(a2 + step * 0.04) * rTip, Math.sin(a2 + step * 0.04) * rTip],
        [Math.cos(a3 - step * 0.04) * rTip, Math.sin(a3 - step * 0.04) * rTip],
        [Math.cos(a3) * rMid,  Math.sin(a3) * rMid],
        [Math.cos(a4) * rRoot, Math.sin(a4) * rRoot],
        [Math.cos(a5) * rRoot, Math.sin(a5) * rRoot]
      ];
      for (let j = 0; j < pts.length; j++) {
        if (i === 0 && j === 0) shape.moveTo(pts[j][0], pts[j][1]);
        else shape.lineTo(pts[j][0], pts[j][1]);
      }
    }
    shape.closePath();

    // Central shaft bore hole
    const boreR = Math.max(0.12, pitchR * 0.24);
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(bore);

    // Aerospace lightening holes for larger gears
    if (pitchR > 0.95) {
      const holeCount = 6;
      const holeRingR = pitchR * 0.56;
      const holeR = pitchR * 0.14;
      for (let h = 0; h < holeCount; h++) {
        const ha = (h * Math.PI * 2) / holeCount;
        const hp = new THREE.Path();
        hp.absarc(Math.cos(ha) * holeRingR, Math.sin(ha) * holeRingR, holeR, 0, Math.PI * 2, true);
        shape.holes.push(hp);
      }
    }

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: Math.min(0.035, thickness * 0.12),
      bevelSize: Math.min(0.025, moduleSize * 0.15),
      bevelSegments: 2,
      curveSegments: 12
    });
    extrude.translate(0, 0, -thickness / 2);

    const group = new THREE.Group();
    const gearMesh = new THREE.Mesh(extrude, opts.material || M.gearPinion);
    gearMesh.castShadow = true;
    gearMesh.receiveShadow = true;
    group.add(gearMesh);

    // Machined hub collar
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(boreR * 1.55, boreR * 1.55, thickness * 1.38, 28),
      M.darkSteel
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    // Glowing cracked/chipped tooth indicator if broken
    if (brokenIdx >= 0) {
      const ba = brokenIdx * step + step * 0.37;
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(moduleSize * 1.1, moduleSize * 0.9, thickness * 1.08),
        M.faultRed
      );
      chip.position.set(Math.cos(ba) * (pitchR - dedendum * 0.2), Math.sin(ba) * (pitchR - dedendum * 0.2), 0);
      chip.rotation.z = ba;
      group.add(chip);
    }

    group.userData = { pitchR, teeth };
    return group;
  };

  /**
   * Build a realistic machined aluminum piston with 3 ring grooves, steel rings & wrist pin
   */
  Vib3D.geo.createPiston = function (r, h) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.99, h, 32), M.aluminum);
    body.castShadow = true;
    g.add(body);

    // Piston crown dome rim
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h * 0.12, 32), M.chrome);
    crown.position.y = h * 0.54;
    g.add(crown);

    // 3 compression/oil rings
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.005, r * 0.032, 8, 32),
        i === 2 ? M.brass : M.darkSteel
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h * (0.32 - i * 0.14);
      g.add(ring);
    }

    // Wrist pin (gudgeon pin)
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 1.82, 20), M.chrome);
    pin.rotation.x = Math.PI / 2;
    pin.position.y = -h * 0.12;
    g.add(pin);

    return g;
  };

  /**
   * Build a realistic forged I-beam connecting rod
   */
  Vib3D.geo.createConRod = function (length, rBig) {
    const M = Vib3D.mats();
    const g = new THREE.Group();
    rBig = rBig || 0.24;
    const rSmall = rBig * 0.58;

    // Big-end cap (at y = 0)
    const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(rBig, rBig, 0.22, 24), M.steel);
    bigEnd.rotation.x = Math.PI / 2;
    g.add(bigEnd);

    // Small-end eye (at y = length)
    const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(rSmall, rSmall, 0.20, 20), M.steel);
    smallEnd.rotation.x = Math.PI / 2;
    smallEnd.position.y = length;
    g.add(smallEnd);

    // Forged tapered shank (I-beam flanges)
    const shankH = Math.max(0.2, length - rBig - rSmall + 0.12);
    const shank = new THREE.Mesh(new THREE.BoxGeometry(rBig * 0.72, shankH, 0.14), M.darkSteel);
    shank.position.y = length * 0.5;
    g.add(shank);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(rBig * 0.34, shankH * 0.92, 0.18), M.steel);
    rib.position.y = length * 0.5;
    g.add(rib);

    return g;
  };

  /**
   * Build sculpted aviation crankshaft counterweights for 1 crank throw
   */
  Vib3D.geo.createCrankWeb = function (rCrank, thick) {
    const M = Vib3D.mats();
    const shape = new THREE.Shape();
    // Counterweight fan opposite the crankpin (+Y is crankpin, -Y is counterweight)
    shape.absarc(0, rCrank, 0.20, 0, Math.PI, false);
    shape.lineTo(-0.34, -0.05);
    shape.absarc(0, -0.05, 0.44, Math.PI, Math.PI * 2, false);
    shape.lineTo(0.20, rCrank);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    geo.translate(0, 0, -thick / 2);
    const mesh = new THREE.Mesh(geo, M.darkSteel);
    mesh.castShadow = true;
    return mesh;
  };

  /**
   * Build a sculpted, airfoil-twisted 3D aviation propeller blade (extends along +Y)
   */
  Vib3D.geo.createPropBlade = function (length) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    // Blade root cuff (machined steel)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.38, 20), M.steel);
    cuff.position.y = 0.22;
    g.add(cuff);

    // Sculpted airfoil stations built via custom BufferGeometry loft
    const stations = 18;
    const profilePts = 14;
    const positions = [];
    const indices = [];

    for (let s = 0; s <= stations; s++) {
      const u = s / stations; // 0 (root) -> 1 (tip)
      const y = 0.36 + u * (length - 0.36);
      const chord = (0.19 + Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.25) * (1 - 0.32 * u * u);
      const thick = chord * (0.28 * (1 - u * 0.65));
      const twist = (0.72 - u * 0.52); // aerodynamic blade twist!
      const cosT = Math.cos(twist), sinT = Math.sin(twist);

      for (let p = 0; p < profilePts; p++) {
        const a = (p / profilePts) * Math.PI * 2;
        // Teardrop airfoil cross-section
        const lx = Math.cos(a) * chord * 0.5;
        const lz = Math.sin(a) * thick * 0.5 * (0.85 - 0.35 * Math.cos(a));
        const rx = lx * cosT - lz * sinT;
        const rz = lx * sinT + lz * cosT;
        positions.push(rx, y, rz);
      }
    }

    for (let s = 0; s < stations; s++) {
      for (let p = 0; p < profilePts; p++) {
        const nextP = (p + 1) % profilePts;
        const a = s * profilePts + p;
        const b = s * profilePts + nextP;
        const c = (s + 1) * profilePts + nextP;
        const d = (s + 1) * profilePts + p;
        indices.push(a, b, c, a, c, d);
      }
    }

    const bladeGeo = new THREE.BufferGeometry();
    bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    bladeGeo.setIndex(indices);
    bladeGeo.computeVertexNormals();

    const bladeMesh = new THREE.Mesh(bladeGeo, M.carbon);
    bladeMesh.castShadow = true;
    g.add(bladeMesh);

    // Aerospace high-visibility yellow tip stripe
    const tipBand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.045), M.tipYellow);
    tipBand.position.y = length - 0.14;
    tipBand.rotation.y = 0.22;
    g.add(tipBand);

    return g;
  };

  /**
   * Build a sleek 3D F-16 Fighting Falcon with separately flexing left/right wings
   */
  Vib3D.geo.createF16 = function () {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    // Fuselage body
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.3, 20), M.jetBody);
    fuse.rotation.x = Math.PI / 2;
    g.add(fuse);

    // Pointed radome nose cone
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 20), M.jetDark);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 1.62;
    g.add(nose);

    // Iconic gold-tinted F-16 bubble canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), M.canopyGold);
    canopy.scale.set(0.85, 0.72, 2.6);
    canopy.position.set(0, 0.15, 0.58);
    g.add(canopy);

    // Ventral chin intake
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.65), M.jetDark);
    intake.position.set(0, -0.18, 0.45);
    g.add(intake);

    // Exhaust nozzle + glowing afterburner
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.42, 20), M.darkSteel);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -1.32;
    g.add(nozzle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.85, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.z = -1.92;
    g.add(flame);

    // Tall vertical tail fin
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.85, 0);
    finShape.lineTo(0.22, 0.78);
    finShape.lineTo(-0.08, 0.78);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.04, bevelEnabled: false });
    finGeo.translate(-0.4, 0, -0.02);
    const fin = new THREE.Mesh(finGeo, M.jetBody);
    fin.rotation.y = Math.PI / 2;
    fin.position.set(0, 0.16, -0.92);
    g.add(fin);

    // Swept left & right wings (pivoted at wing roots so they visibly flex under 9g!)
    function makeWing(side) {
      const wg = new THREE.Group();
      wg.position.set(side * 0.18, 0, -0.05);
      const ws = new THREE.Shape();
      ws.moveTo(0, 0.58);
      ws.lineTo(side * 1.42, -0.18);
      ws.lineTo(side * 1.42, -0.45);
      ws.lineTo(0, -0.52);
      ws.closePath();
      const wGeo = new THREE.ExtrudeGeometry(ws, { depth: 0.045, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 });
      wGeo.rotateX(-Math.PI / 2);
      const wMesh = new THREE.Mesh(wGeo, M.jetBody);
      wg.add(wMesh);

      // Wingtip rail + AIM-9 missile
      const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 10), M.aluminum);
      missile.rotation.x = Math.PI / 2;
      missile.position.set(side * 1.44, 0, 0.25);
      wg.add(missile);

      // Wing-root 9g stress glow sphere
      const stress = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55 })
      );
      stress.position.set(side * 0.08, 0.02, 0);
      wg.add(stress);
      return wg;
    }

    const leftWing = makeWing(-1);
    const rightWing = makeWing(1);
    g.add(leftWing, rightWing);

    // Horizontal tailplanes
    for (const side of [-1, 1]) {
      const hs = new THREE.Shape();
      hs.moveTo(0, 0.22);
      hs.lineTo(side * 0.72, -0.12);
      hs.lineTo(side * 0.72, -0.28);
      hs.lineTo(0, -0.22);
      hs.closePath();
      const hGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: false });
      hGeo.rotateX(-Math.PI / 2);
      const hMesh = new THREE.Mesh(hGeo, M.jetDark);
      hMesh.position.set(side * 0.16, -0.02, -0.98);
      g.add(hMesh);
    }

    g.userData = { leftWing, rightWing, flame };
    return g;
  };

  /**
   * Build a realistic stainless-steel hex IEPE industrial accelerometer sensor
   */
  Vib3D.geo.createAccelerometer = function (scale, mat) {
    const M = Vib3D.mats();
    scale = scale || 1;
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.10 * scale, 6), M.steel);
    base.position.y = 0.05 * scale;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * scale, 0.16 * scale, 0.26 * scale, 18), mat || M.alertAmber);
    body.position.y = 0.22 * scale;
    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.08 * scale, 0.14 * scale, 12), M.chrome);
    conn.position.y = 0.41 * scale;
    g.add(base, body, conn);
    return g;
  };

  /**
   * Build a realistic 3D turbocharger radial compressor impeller wheel
   */
  Vib3D.geo.createImpeller = function (radius, numBlades, mat) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    // Contoured hub cone
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.56, radius * 0.72, 28), mat || M.titanium);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);

    // Backplate disk
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.10, 32), M.darkSteel);
    plate.rotation.x = Math.PI / 2;
    plate.position.z = -radius * 0.34;
    g.add(plate);

    // Nose nut
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.16, radius * 0.18, radius * 0.18, 6), M.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = radius * 0.42;
    g.add(nut);

    // Swept compressor blades (main + splitter)
    for (let i = 0; i < numBlades; i++) {
      const isSplitter = i % 2 === 1;
      const a = (i * Math.PI * 2) / numBlades;
      const bLen = radius * (isSplitter ? 0.55 : 0.78);
      const bH = radius * (isSplitter ? 0.34 : 0.58);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(bLen, 0.04, bH), mat || M.titanium);
      const pivot = new THREE.Group();
      pivot.rotation.z = a;
      blade.position.set(radius * 0.52, 0, isSplitter ? -radius * 0.12 : 0.0);
      blade.rotation.x = 0.42; // aerodynamic sweep
      blade.rotation.z = -0.22;
      pivot.add(blade);
      g.add(pivot);
    }

    return g;
  };

  global.Vib3D = Vib3D;
})(window);
