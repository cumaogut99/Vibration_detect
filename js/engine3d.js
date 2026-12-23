/* ==========================================================================
   js/engine3d.js — Ultra-Realistic Offline Three.js PBR Studio & Aerospace CAD Kit
   Procedural brushed-metal & carbon-fiber textures, LatheGeometry raceways,
   true 3D helical springs, sculpted twisted blades, studio HDR reflections
   ========================================================================== */
(function (global) {
  'use strict';

  const Vib3D = {};
  let renderer = null;
  let envMap = null;
  let activeHost = null;
  let activeControls = null;
  let activeView = null;

  /* ---- PROCEDURAL OFFLINE PBR TEXTURES (ZERO EXTERNAL IMAGES) ---- */
  function makeBrushedTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 112 + Math.floor((Math.sin(y * 1.7) * 0.5 + Math.cos(y * 7.3) * 0.5) * 28);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.fillRect(0, y, 256, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  /** Sand-cast surface: multi-octave value noise (used as bump + roughness map) */
  function makeCastTexture() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const ctx = c.getContext('2d'), img = ctx.createImageData(N, N);
    const rnd = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const val = (x, y, f, s) => {
      const X = x / f, Y = y / f, x0 = Math.floor(X), y0 = Math.floor(Y), tx = X - x0, ty = Y - y0, P = N / f;
      const g = (i, j) => rnd(((i % P) + P) % P, ((j % P) + P) % P, s);
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = 0.55 * val(x, y, 32, 1) + 0.33 * val(x, y, 8, 2) + 0.12 * val(x, y, 2, 3);
      const k = Math.floor(165 + v * 70), i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = k; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function makeCarbonTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18212f';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = alt ? '#2a374c' : '#111827';
        ctx.fillRect(x, y, 7, 7);
        ctx.fillStyle = alt ? '#364660' : '#1e293b';
        ctx.fillRect(x, y, 7, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 22);
    return tex;
  }

  /* ---- PROCEDURAL STUDIO HDR REFLECTION ENVIRONMENT ---- */
  function buildStudioEnv(rend) {
    const pmrem = new THREE.PMREMGenerator(rend);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x1d2024);

    // Overhead softbox strips + warm/cool studio light cards for realistic CAD metal highlights
    const panels = [
      { pos: [0, 14, 2],   rot: [Math.PI / 2, 0, 0],  size: [20, 8],  col: 0xffffff },
      { pos: [0, 14, -7],  rot: [Math.PI / 2, 0, 0],  size: [18, 4],  col: 0xf2f2f2 },
      { pos: [14, 5, 6],   rot: [0, -Math.PI / 2, 0], size: [14, 10], col: 0xd8dde3 },
      { pos: [-14, 4, 5],  rot: [0, Math.PI / 2, 0],  size: [14, 10], col: 0xf0e6d2 },
      { pos: [0, 2, -14],  rot: [0, 0, 0],            size: [18, 7],  col: 0x8a939e },
      { pos: [0, -10, 0],  rot: [-Math.PI / 2, 0, 0], size: [26, 26], col: 0x2a2d32 }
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
    const rt = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    return rt.texture;
  }

  function ensureRenderer() {
    if (renderer) return renderer;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    envMap = buildStudioEnv(renderer);
    return renderer;
  }

  /* ---- STUDIO POST-PROCESSING: MSAA HDR beauty → SSAO (half res) → ACES + sRGB ---- */
  const Post = { enabled: true, ready: false, strength: 1.0 };
  function fsQuad(material) {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    return { render: (r) => r.render(mesh, cam), mesh };
  }
  function initPost(r) {
    if (Post.ready) return;
    if (!r.capabilities.isWebGL2 || !THREE.SSAOShader) { Post.enabled = false; return; }
    Post.beauty = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    const dtex = new THREE.DepthTexture();
    dtex.type = THREE.UnsignedIntType;
    Post.normal = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: dtex });
    Post.ao = new THREE.WebGLRenderTarget(4, 4);
    Post.blur = new THREE.WebGLRenderTarget(4, 4);
    Post.normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    // hemisphere sample kernel, denser near the centre
    const kernel = [];
    for (let i = 0; i < 24; i++) {
      const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()).normalize();
      let sc = i / 24; sc = 0.1 + 0.9 * sc * sc;
      kernel.push(v.multiplyScalar(sc * (0.3 + 0.7 * Math.random())));
    }
    const nd = new Float32Array(16);
    for (let i = 0; i < 16; i++) nd[i] = Math.random() * 2 - 1;
    const noise = new THREE.DataTexture(nd, 4, 4, THREE.RedFormat, THREE.FloatType);
    noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.needsUpdate = true;
    const S = THREE.SSAOShader;
    Post.ssaoMat = new THREE.ShaderMaterial({
      defines: Object.assign({}, S.defines, { KERNEL_SIZE: 24 }),
      uniforms: THREE.UniformsUtils.clone(S.uniforms),
      vertexShader: S.vertexShader, fragmentShader: S.fragmentShader, blending: THREE.NoBlending
    });
    const u = Post.ssaoMat.uniforms;
    u.tNormal.value = Post.normal.texture; u.tDepth.value = Post.normal.depthTexture;
    u.tNoise.value = noise; u.kernel.value = kernel;
    const B = THREE.SSAOBlurShader;
    Post.blurMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(B.uniforms), vertexShader: B.vertexShader, fragmentShader: B.fragmentShader });
    Post.blurMat.uniforms.tDiffuse.value = Post.ao.texture;
    Post.compMat = new THREE.ShaderMaterial({
      uniforms: { tBeauty: { value: Post.beauty.texture }, tAO: { value: Post.blur.texture }, strength: { value: Post.strength }, vignette: { value: 0.22 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: [
        'uniform sampler2D tBeauty; uniform sampler2D tAO; uniform float strength; uniform float vignette; varying vec2 vUv;',
        'void main(){',
        '  vec4 c = texture2D(tBeauty, vUv);',
        '  float ao = texture2D(tAO, vUv).r;',
        '  c.rgb *= mix(1.0, ao, strength);',
        '  vec2 q = vUv - 0.5; c.rgb *= 1.0 - vignette * dot(q, q) * 1.6;',
        '  gl_FragColor = vec4(c.rgb, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <encodings_fragment>',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    });
    Post.compMat.toneMapped = true;
    Post.qSSAO = fsQuad(Post.ssaoMat); Post.qBlur = fsQuad(Post.blurMat); Post.qComp = fsQuad(Post.compMat);
    Post.ready = true;
  }
  function renderPost(r, scene, camera, wPx, hPx) {
    const P = Post;
    if (P.beauty.width !== wPx || P.beauty.height !== hPx) {
      P.beauty.setSize(wPx, hPx);
      const hw = Math.max(2, wPx >> 1), hh = Math.max(2, hPx >> 1);
      P.normal.setSize(hw, hh); P.ao.setSize(hw, hh); P.blur.setSize(hw, hh);
      P.ssaoMat.uniforms.resolution.value.set(hw, hh);
      P.blurMat.uniforms.resolution.value.set(hw, hh);
    }
    // 1. HDR beauty with MSAA
    r.setRenderTarget(P.beauty); r.clear(); r.render(scene, camera);
    // 2. normals + depth of opaque, lit geometry only
    const hidden = [];
    scene.traverse(o => {
      if (!o.visible) return;
      const m = o.material;
      if (o.isSprite || o.isLine || o.isPoints || (m && (m.transparent || m.isMeshBasicMaterial || m.isShadowMaterial))) { o.visible = false; hidden.push(o); }
    });
    const bg = scene.background, fog = scene.fog;
    scene.background = null; scene.fog = null; scene.overrideMaterial = P.normalMat;
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    r.setClearColor(0x7777ff, 1);
    r.setRenderTarget(P.normal); r.clear(); r.render(scene, camera);
    r.setClearColor(cc, ca);
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
    hidden.forEach(o => { o.visible = true; });
    // 3. SSAO + blur
    const u = P.ssaoMat.uniforms;
    u.cameraNear.value = camera.near; u.cameraFar.value = camera.far;
    u.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
    u.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
    const dist = camera.position.length();
    u.kernelRadius.value = 0.05 * dist;
    u.minDistance.value = 0.0004; u.maxDistance.value = 0.015;
    r.setRenderTarget(P.ao); P.qSSAO.render(r);
    r.setRenderTarget(P.blur); P.qBlur.render(r);
    // 4. composite with tone mapping to the screen
    r.setRenderTarget(null); P.qComp.render(r);
  }
  Vib3D._post = Post;
  Vib3D.setQuality = function (on) { Post.enabled = !!on && Post.ready; };
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'q' || e.key === 'Q') && !e.ctrlKey && !e.metaKey && !e.altKey) Post.enabled = Post.ready && !Post.enabled;
  });

  /**
   * Studio PBR Material Library with procedural bump & weave maps
   */
  Vib3D.mats = function () {
    ensureRenderer();
    if (Vib3D._mats) return Vib3D._mats;
    const brush = makeBrushedTexture();
    const carbonTex = makeCarbonTexture();
    const castTex = makeCastTexture();

    Vib3D._mats = {
      steel:       new THREE.MeshStandardMaterial({ color: 0xc2ceda, metalness: 0.90, roughness: 0.22, bumpMap: brush, bumpScale: 0.006, envMap }),
      darkSteel:   new THREE.MeshStandardMaterial({ color: 0x4b5a6e, metalness: 0.84, roughness: 0.30, bumpMap: brush, bumpScale: 0.008, envMap }),
      chrome:      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.98, roughness: 0.06, envMap }),
      aluminum:    new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.85, roughness: 0.24, bumpMap: brush, bumpScale: 0.005, envMap }),
      castIron:    new THREE.MeshStandardMaterial({ color: 0x263347, metalness: 0.5, roughness: 0.75, bumpMap: castTex, bumpScale: 0.003, roughnessMap: castTex, envMap }),
      brass:       new THREE.MeshStandardMaterial({ color: 0xe0ae4c, metalness: 0.90, roughness: 0.22, bumpMap: brush, bumpScale: 0.005, envMap }),
      copper:      new THREE.MeshStandardMaterial({ color: 0xc87544, metalness: 0.88, roughness: 0.25, envMap }),
      ceramic:     new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.05, roughness: 0.16, envMap }),
      gearPinion:  new THREE.MeshStandardMaterial({ color: 0x94aec9, metalness: 0.90, roughness: 0.20, bumpMap: brush, bumpScale: 0.006, envMap }),
      gearBull:    new THREE.MeshStandardMaterial({ color: 0xd1a862, metalness: 0.86, roughness: 0.24, bumpMap: brush, bumpScale: 0.006, envMap }),
      anodizedCyan:new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.80, roughness: 0.24, envMap }),
      titanium:    new THREE.MeshStandardMaterial({ color: 0xcad6e3, metalness: 0.92, roughness: 0.16, bumpMap: brush, bumpScale: 0.004, envMap }),
      hotTurbine:  new THREE.MeshStandardMaterial({ color: 0x7c4a38, emissive: 0x6b1f08, emissiveIntensity: 0.45, metalness: 0.78, roughness: 0.38, envMap }),
      carbon:      new THREE.MeshStandardMaterial({ map: carbonTex, metalness: 0.35, roughness: 0.30, envMap }),
      tipYellow:   new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.12, roughness: 0.32, envMap }),
      tipRed:      new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.15, roughness: 0.32, envMap }),
      rubber:      new THREE.MeshStandardMaterial({ color: 0x161d29, metalness: 0.05, roughness: 0.88 }),
      jetBody:     new THREE.MeshStandardMaterial({ color: 0x8294a8, metalness: 0.52, roughness: 0.38, bumpMap: brush, bumpScale: 0.004, envMap }),
      jetDark:     new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.62, roughness: 0.40, envMap }),
      canopyGold:  new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.08, envMap, transparent: true, opacity: 0.84 }),
      glassCutaway:new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, metalness: 0.12, roughness: 0.10, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false }),
      oilFilm:     new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.15, roughness: 0.12, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
      faultRed:    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.95, metalness: 0.35, roughness: 0.30, envMap }),
      alertAmber:  new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.65, metalness: 0.40, roughness: 0.30, envMap }),
      sensorGreen: new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x065f46, emissiveIntensity: 0.60, metalness: 0.40, roughness: 0.30, envMap }),
      // --- Realistic cutaway / casting materials ---
      section:     new THREE.MeshStandardMaterial({ color: 0x520c05, metalness: 0.05, roughness: 0.70, envMap, envMapIntensity: 0.4 }),
      liner:       new THREE.MeshStandardMaterial({ color: 0x5d6876, metalness: 0.85, roughness: 0.28, envMap }),
      castAlu:     new THREE.MeshStandardMaterial({ color: 0x8f98a3, metalness: 0.6, roughness: 0.78, bumpMap: castTex, bumpScale: 0.0025, roughnessMap: castTex, envMap }),
      castDark:    new THREE.MeshStandardMaterial({ color: 0x3a4556, metalness: 0.5, roughness: 0.72, bumpMap: castTex, bumpScale: 0.0025, roughnessMap: castTex, envMap }),
      forged:      new THREE.MeshStandardMaterial({ color: 0x8c97a5, metalness: 0.88, roughness: 0.34, envMap }),
      journal:     new THREE.MeshStandardMaterial({ color: 0xe6ebf1, metalness: 1.0, roughness: 0.10, envMap }),
      bronze:      new THREE.MeshStandardMaterial({ color: 0xb5833a, metalness: 0.90, roughness: 0.30, envMap }),
      heatSteel:   new THREE.MeshStandardMaterial({ color: 0x7b6656, metalness: 0.82, roughness: 0.36, envMap }),
      blackPaint:  new THREE.MeshStandardMaterial({ color: 0x1b2029, metalness: 0.25, roughness: 0.50, envMap }),
      beltRubber:  new THREE.MeshStandardMaterial({ color: 0x1c2129, metalness: 0.05, roughness: 0.78 }),
      ceramicPlug: new THREE.MeshStandardMaterial({ color: 0xf1f1ee, metalness: 0.05, roughness: 0.28, envMap }),
      oilAmber:    new THREE.MeshPhysicalMaterial({ color: 0xd98a12, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false, envMap }),
      propBlade:   new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.42, envMap }),
      ballMarked:  new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, metalness: 0.98, roughness: 0.08, envMap })
    };
    // Lathe / extrude / cut geometry is rendered from both sides with correct lighting.
    Object.values(Vib3D._mats).forEach(m => { if (!m.transparent || m === Vib3D._mats.oilAmber) m.side = THREE.DoubleSide; });
    return Vib3D._mats;
  };

  let _floorMat = null, _backdrop = null;
  function studioFloorMat() {
    if (_floorMat) return _floorMat;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const img = x.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = 120 + Math.floor(Math.random() * 30); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30);
    _floorMat = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.9, metalness: 0.0, roughnessMap: t, envMapIntensity: 0.06 });
    return _floorMat;
  }
  function studioBackdrop() {
    if (_backdrop) return _backdrop;
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#454a52'); g.addColorStop(0.55, '#2e3237'); g.addColorStop(1, '#202327');
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    _backdrop = new THREE.CanvasTexture(c); _backdrop.encoding = THREE.sRGBEncoding;
    return _backdrop;
  }

  /**
   * Create studio-lit 3D scene with crisp shadows & subtle aerospace pedestal grid
   */
  Vib3D.createScene = function (opts) {
    ensureRenderer();
    opts = opts || {};
    const scene = new THREE.Scene();
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(opts.fov || 36, 16 / 9, 0.1, 60);
    const camPos = opts.camPos || [0, 3.0, 8.0];
    const target = opts.target || [0, 0, 0];
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(target[0], target[1], target[2]);

    const hemi = new THREE.HemisphereLight(0xeef1f4, 0x2a2d32, 0.38);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff8ee, 1.45);
    key.position.set(7, 12, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 40;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xc9d3de, 0.75);
    rim.position.set(-9, 6, -8);
    scene.add(rim);

    const warmFill = new THREE.DirectionalLight(0xf3e3c6, 0.42);
    warmFill.position.set(5, -5, 6);
    scene.add(warmFill);

    // Studio floor: a real, slightly rough surface that receives shadows and ambient
    // occlusion, fading into the backdrop gradient through fog.
    const gridY = typeof opts.gridY === 'number' ? opts.gridY : -2.4;
    if (opts.grid !== false) {
      const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), studioFloorMat());
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = gridY;
      floor.receiveShadow = true;
      floor.userData.isFloor = true;
      scene.add(floor);
    }
    scene.background = studioBackdrop();
    scene.fog = new THREE.Fog(0x24272c, 16, 34);
    scene.userData.key = key;
    scene.add(key.target);

    return {
      scene,
      camera,
      defaultCamPos: camPos.slice(),
      defaultTarget: target.slice()
    };
  };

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
      activeControls.minDistance = 1.6;
      activeControls.maxDistance = 28;
      activeControls.update();

      renderer.domElement.ondblclick = () => {
        if (!activeView || !activeControls) return;
        activeView.camera.position.set(activeView.defaultCamPos[0], activeView.defaultCamPos[1], activeView.defaultCamPos[2]);
        activeControls.target.set(activeView.defaultTarget[0], activeView.defaultTarget[1], activeView.defaultTarget[2]);
        activeControls.update();
      };
    }

    if (!view._fitted) {
      view._fitted = true;
      const box = new THREE.Box3();
      view.scene.traverse(o => { if (o.isMesh && !o.userData.isFloor && o.visible && !(o.material && o.material.isShadowMaterial)) box.expandByObject(o); });
      const key = view.scene.userData.key;
      if (key && !box.isEmpty()) {
        const c = box.getCenter(new THREE.Vector3()), rad = Math.min(9, box.getBoundingSphere(new THREE.Sphere()).radius * 1.05);
        key.target.position.copy(c);
        key.position.copy(c).add(new THREE.Vector3(0.45, 0.8, 0.55).normalize().multiplyScalar(rad * 3 + 4));
        const sc = key.shadow.camera;
        sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.near = 0.5; sc.far = rad * 6 + 10;
        sc.updateProjectionMatrix();
        key.shadow.radius = 4;
      }
    }
    if (!view._shadowed) {
      view._shadowed = true;
      view.scene.traverse(o => {
        if (o.isMesh && o.material && !o.material.transparent && !(o.material.isMeshBasicMaterial) && !(o.material.isShadowMaterial)) {
          o.castShadow = true; o.receiveShadow = true;
        }
      });
    }


    const w = Math.max(120, Math.floor(host.clientWidth));
    const h = Math.max(90, Math.floor(host.clientHeight));
    const pr = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.5, global.VibStageScale || 1);
    if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) renderer.setPixelRatio(pr);
    const curSize = renderer.getSize(new THREE.Vector2());
    if (curSize.x !== w || curSize.y !== h || view.camera.aspect !== w / h) {
      renderer.setSize(w, h, false);
      view.camera.aspect = w / h;
      view.camera.updateProjectionMatrix();
    }

    if (activeControls) activeControls.update();
    initPost(renderer);
    if (Post.enabled && Post.ready) renderPost(renderer, view.scene, view.camera, Math.round(w * pr), Math.round(h * pr));
    else renderer.render(view.scene, view.camera);
  };

  /* ========================================================================
     HIGH-REALISM AEROSPACE CAD GEOMETRY BUILDERS
     ======================================================================== */
  Vib3D.geo = {};

  /**
   * True 3D Helical Coil Spring (TubeGeometry along a 3D Helix Curve!)
   */
  Vib3D.geo.createCoilSpring = function (radius, height, turns, wireRadius, mat) {
    const M = Vib3D.mats();
    const pts = [];
    const segs = turns * 18;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, (u - 0.5) * height, Math.sin(a) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, segs, wireRadius || 0.025, 8, false);
    const mesh = new THREE.Mesh(geo, mat || M.chrome);
    mesh.castShadow = true;
    return mesh;
  };

  /**
   * Machined 3D Spur Gear with Involute-style beveled teeth, recessed web,
   * lightening holes, hub boss, bolts, and optional chipped red cracked tooth.
   */
  Vib3D.geo.createGear = function (teeth, moduleSize, thickness, opts) {
    opts = opts || {};
    const M = Vib3D.mats();
    const pitchR = (teeth * moduleSize) / 2;
    const addendum = moduleSize * 0.94;
    const dedendum = moduleSize * 1.15;
    const rOut = pitchR + addendum;
    const rRoot = Math.max(0.16, pitchR - dedendum);
    const brokenIdx = typeof opts.brokenIndex === 'number' ? opts.brokenIndex : -1;

    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;

    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.13;
      const a2 = a0 + step * 0.25;
      const a3 = a0 + step * 0.49;
      const a4 = a0 + step * 0.61;
      const a5 = a0 + step * 0.78;
      const isBroken = (i === brokenIdx);
      const rTip = isBroken ? pitchR - dedendum * 0.35 : rOut;
      const rMid = isBroken ? pitchR - dedendum * 0.45 : pitchR + addendum * 0.24;

      const pts = [
        [Math.cos(a0) * rRoot, Math.sin(a0) * rRoot],
        [Math.cos(a1) * rRoot, Math.sin(a1) * rRoot],
        [Math.cos(a2) * rMid,  Math.sin(a2) * rMid],
        [Math.cos(a2 + step * 0.05) * rTip, Math.sin(a2 + step * 0.05) * rTip],
        [Math.cos(a3 - step * 0.05) * rTip, Math.sin(a3 - step * 0.05) * rTip],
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

    const boreR = Math.max(0.14, pitchR * 0.24);
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(bore);

    if (pitchR > 0.90) {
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
      bevelThickness: Math.min(0.04, thickness * 0.12),
      bevelSize: Math.min(0.028, moduleSize * 0.15),
      bevelSegments: 3,
      curveSegments: 14
    });
    extrude.translate(0, 0, -thickness / 2);

    const group = new THREE.Group();
    const gearMesh = new THREE.Mesh(extrude, opts.material || M.gearPinion);
    gearMesh.castShadow = true;
    gearMesh.receiveShadow = true;
    group.add(gearMesh);

    // Recessed precision hub collar + 4 retention hex bolts
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(boreR * 1.65, boreR * 1.65, thickness * 1.38, 32),
      M.darkSteel
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    for (let b = 0; b < 4; b++) {
      const ba = (b * Math.PI) / 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, thickness * 1.5, 6), M.chrome);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(ba) * boreR * 1.25, Math.sin(ba) * boreR * 1.25, 0);
      group.add(bolt);
    }

    if (brokenIdx >= 0) {
      const ba = brokenIdx * step + step * 0.37;
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(moduleSize * 1.15, moduleSize * 0.92, thickness * 1.10),
        M.faultRed
      );
      chip.position.set(Math.cos(ba) * (pitchR - dedendum * 0.18), Math.sin(ba) * (pitchR - dedendum * 0.18), 0);
      chip.rotation.z = ba;
      group.add(chip);
    }

    group.userData = { pitchR, teeth };
    return group;
  };

  /**
   * Machined LatheGeometry Ball Bearing Raceway (true concave curved groove!)
   */
  Vib3D.geo.createBearingRace = function (rInner, rOuter, width, grooveOnOuter, mat) {
    const M = Vib3D.mats();
    const hw = width / 2;
    const ch = 0.04;
    const gd = 0.085; // concave ball groove depth
    const pts = [];

    if (grooveOnOuter) {
      // Inner race: flat inner bore, concave ball groove on outer surface!
      pts.push(new THREE.Vector2(rInner, -hw + ch));
      pts.push(new THREE.Vector2(rInner + ch, -hw));
      pts.push(new THREE.Vector2(rOuter - ch, -hw));
      pts.push(new THREE.Vector2(rOuter, -hw + ch));
      pts.push(new THREE.Vector2(rOuter, -hw * 0.52));
      pts.push(new THREE.Vector2(rOuter - gd * 0.72, -hw * 0.25));
      pts.push(new THREE.Vector2(rOuter - gd, 0));
      pts.push(new THREE.Vector2(rOuter - gd * 0.72, hw * 0.25));
      pts.push(new THREE.Vector2(rOuter, hw * 0.52));
      pts.push(new THREE.Vector2(rOuter, hw - ch));
      pts.push(new THREE.Vector2(rOuter - ch, hw));
      pts.push(new THREE.Vector2(rInner + ch, hw));
      pts.push(new THREE.Vector2(rInner, hw - ch));
      pts.push(new THREE.Vector2(rInner, -hw + ch));
    } else {
      // Outer race: concave ball groove on inner bore, flat outer rim!
      pts.push(new THREE.Vector2(rInner, -hw + ch));
      pts.push(new THREE.Vector2(rInner, -hw * 0.52));
      pts.push(new THREE.Vector2(rInner + gd * 0.72, -hw * 0.25));
      pts.push(new THREE.Vector2(rInner + gd, 0));
      pts.push(new THREE.Vector2(rInner + gd * 0.72, hw * 0.25));
      pts.push(new THREE.Vector2(rInner, hw * 0.52));
      pts.push(new THREE.Vector2(rInner, hw - ch));
      pts.push(new THREE.Vector2(rInner + ch, hw));
      pts.push(new THREE.Vector2(rOuter - ch, hw));
      pts.push(new THREE.Vector2(rOuter, hw - ch));
      pts.push(new THREE.Vector2(rOuter, -hw + ch));
      pts.push(new THREE.Vector2(rOuter - ch, -hw));
      pts.push(new THREE.Vector2(rInner + ch, -hw));
      pts.push(new THREE.Vector2(rInner, -hw + ch));
    }

    const geo = new THREE.LatheGeometry(pts, 48);
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat || M.steel);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  /**
   * Forged Machined Aluminum Piston with 3 Ring Lands, Oil Scraper Ring & Wrist Pin
   */
  Vib3D.geo.createPiston = function (r, h) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.99, h, 36), M.aluminum);
    body.castShadow = true;
    g.add(body);

    // Sculpted piston crown valve-relief pockets + dome
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.90, r, h * 0.14, 36), M.chrome);
    crown.position.y = h * 0.55;
    g.add(crown);

    for (let i = 0; i < 3; i++) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(r * 0.985, r * 0.022, 8, 36), M.rubber);
      groove.rotation.x = Math.PI / 2;
      groove.position.y = h * (0.34 - i * 0.14);
      g.add(groove);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.008, r * 0.032, 10, 36),
        i === 2 ? M.brass : M.darkSteel
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h * (0.34 - i * 0.14);
      g.add(ring);
    }

    // Hollow wrist pin + bronze bushing boss
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, r * 1.88, 22), M.chrome);
    pin.rotation.x = Math.PI / 2;
    pin.position.y = -h * 0.12;
    g.add(pin);

    return g;
  };

  /**
   * Forged H-Beam Connecting Rod with Big-End Cap Bolts & Bronze Small-End Bushing
   */
  Vib3D.geo.createConRod = function (length, rBig) {
    const M = Vib3D.mats();
    const g = new THREE.Group();
    rBig = rBig || 0.24;
    const rSmall = rBig * 0.58;

    const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(rBig, rBig, 0.24, 28), M.steel);
    bigEnd.rotation.x = Math.PI / 2;
    g.add(bigEnd);

    // Big-end cap split flange + 2 ARP-style cap bolts
    const capFlange = new THREE.Mesh(new THREE.BoxGeometry(rBig * 2.45, rBig * 0.55, 0.18), M.darkSteel);
    g.add(capFlange);
    for (const sx of [-1, 1]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, rBig * 1.15, 8), M.chrome);
      bolt.position.set(sx * rBig * 1.05, -rBig * 0.25, 0);
      g.add(bolt);
    }

    // Small-end eye with bronze bushing
    const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(rSmall, rSmall, 0.22, 22), M.steel);
    smallEnd.rotation.x = Math.PI / 2;
    smallEnd.position.y = length;
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(rSmall * 0.72, rSmall * 0.72, 0.24, 20), M.brass);
    bushing.rotation.x = Math.PI / 2;
    bushing.position.y = length;
    g.add(smallEnd, bushing);

    // Forged tapered H-beam shank
    const shankH = Math.max(0.2, length - rBig - rSmall + 0.14);
    const web = new THREE.Mesh(new THREE.BoxGeometry(rBig * 0.76, shankH, 0.11), M.darkSteel);
    web.position.y = length * 0.5;
    const fl1 = new THREE.Mesh(new THREE.BoxGeometry(rBig * 0.22, shankH * 0.94, 0.19), M.steel);
    fl1.position.set(-rBig * 0.34, length * 0.5, 0);
    const fl2 = new THREE.Mesh(new THREE.BoxGeometry(rBig * 0.22, shankH * 0.94, 0.19), M.steel);
    fl2.position.set(rBig * 0.34, length * 0.5, 0);
    g.add(web, fl1, fl2);

    return g;
  };

  /**
   * Sculpted Aviation Crankshaft Counterweight Web
   */
  Vib3D.geo.createCrankWeb = function (rCrank, thick) {
    const M = Vib3D.mats();
    const shape = new THREE.Shape();
    shape.absarc(0, rCrank, 0.21, 0, Math.PI, false);
    shape.lineTo(-0.36, -0.05);
    shape.absarc(0, -0.05, 0.48, Math.PI, Math.PI * 2, false);
    shape.lineTo(0.21, rCrank);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3
    });
    geo.translate(0, 0, -thick / 2);
    const mesh = new THREE.Mesh(geo, M.darkSteel);
    mesh.castShadow = true;
    return mesh;
  };

  /**
   * Sculpted Twisted Airfoil Carbon-Fiber Aviation Propeller Blade (+leading-edge metallic strip + tip stripes)
   */
  Vib3D.geo.createPropBlade = function (length) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    // Machined blade root ferrule & retention clamp collar
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.40, 24), M.steel);
    cuff.position.y = 0.22;
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.12, 24), M.darkSteel);
    clamp.position.y = 0.12;
    g.add(cuff, clamp);

    const stations = 22;
    const profilePts = 18;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let s = 0; s <= stations; s++) {
      const u = s / stations;
      const y = 0.38 + u * (length - 0.38);
      const chord = (0.19 + Math.sin(Math.pow(u, 0.68) * Math.PI) * 0.28) * (1 - 0.30 * u * u);
      const thick = chord * (0.28 * (1 - u * 0.68));
      const twist = (0.76 - u * 0.56);
      const cosT = Math.cos(twist), sinT = Math.sin(twist);

      for (let p = 0; p < profilePts; p++) {
        const a = (p / profilePts) * Math.PI * 2;
        const lx = Math.cos(a) * chord * 0.5;
        const lz = Math.sin(a) * thick * 0.5 * (0.86 - 0.36 * Math.cos(a));
        const rx = lx * cosT - lz * sinT;
        const rz = lx * sinT + lz * cosT;
        positions.push(rx, y, rz);
        uvs.push(p / profilePts, u);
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
    bladeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bladeGeo.setIndex(indices);
    bladeGeo.computeVertexNormals();

    const bladeMesh = new THREE.Mesh(bladeGeo, M.carbon);
    bladeMesh.castShadow = true;
    g.add(bladeMesh);

    // High-visibility aviation double tip stripes (yellow + red)
    const tipY = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.048), M.tipYellow);
    tipY.position.y = length - 0.11;
    tipY.rotation.y = 0.22;
    const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.050), M.tipRed);
    tipR.position.y = length - 0.24;
    tipR.rotation.y = 0.24;
    g.add(tipY, tipR);

    return g;
  };

  /**
   * Sleek High-Detail 3D F-16 Fighting Falcon with Pilot Canopy, LERX Strakes, Flexing Wings & Missiles
   */
  Vib3D.geo.createF16 = function () {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 2.35, 24), M.jetBody);
    fuse.rotation.x = Math.PI / 2;
    g.add(fuse);

    // Blended LERX strakes along forward fuselage
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 1.35), M.jetBody);
    strake.position.set(0, 0.02, 0.45);
    g.add(strake);

    // Pointed radome + pitot needle
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.02, 24), M.jetDark);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 1.66;
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.35, 8), M.chrome);
    pitot.rotation.x = Math.PI / 2;
    pitot.position.z = 2.28;
    g.add(nose, pitot);

    // Cockpit tub + Pilot helmet + Iconic gold-tinted F-16 frameless bubble canopy
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), M.ceramic);
    helmet.position.set(0, 0.16, 0.65);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), M.canopyGold);
    canopy.scale.set(0.86, 0.74, 2.75);
    canopy.position.set(0, 0.16, 0.60);
    g.add(helmet, canopy);

    // Smiling ventral chin intake
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.75), M.jetDark);
    intake.position.set(0, -0.19, 0.42);
    g.add(intake);

    // Variable afterburner exhaust nozzle + double-cone shock diamonds
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.46, 24), M.darkSteel);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -1.35;
    g.add(nozzle);

    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.95, 18),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 })
    );
    flameOuter.rotation.x = -Math.PI / 2;
    flameOuter.position.z = -2.02;
    const flameCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.58, 16),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.92 })
    );
    flameCore.rotation.x = -Math.PI / 2;
    flameCore.position.z = -1.84;
    g.add(flameOuter, flameCore);

    // Tall F-16 vertical tail fin + rudder stripe
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.92, 0);
    finShape.lineTo(0.24, 0.84);
    finShape.lineTo(-0.08, 0.84);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
    finGeo.translate(-0.42, 0, -0.022);
    const fin = new THREE.Mesh(finGeo, M.jetBody);
    fin.rotation.y = Math.PI / 2;
    fin.position.set(0, 0.18, -0.94);
    g.add(fin);

    // Swept left & right wings pivoted at wing roots with visible 9g FEA stress glow
    function makeWing(side) {
      const wg = new THREE.Group();
      wg.position.set(side * 0.20, 0, -0.05);
      const ws = new THREE.Shape();
      ws.moveTo(0, 0.62);
      ws.lineTo(side * 1.48, -0.18);
      ws.lineTo(side * 1.48, -0.48);
      ws.lineTo(0, -0.54);
      ws.closePath();
      const wGeo = new THREE.ExtrudeGeometry(ws, { depth: 0.048, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
      wGeo.rotateX(-Math.PI / 2);
      wg.add(new THREE.Mesh(wGeo, M.jetBody));

      // AIM-9 Sidewinder wingtip missile
      const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 12), M.ceramic);
      missile.rotation.x = Math.PI / 2;
      missile.position.set(side * 1.50, 0, 0.26);
      const mTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.10, 12), M.darkSteel);
      mTip.rotation.x = Math.PI / 2;
      mTip.position.set(side * 1.50, 0, 0.69);
      wg.add(missile, mTip);

      // Wing-root 9g structural bending stress halo
      const stress = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 16),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.62 })
      );
      stress.scale.set(1.3, 0.7, 1.8);
      stress.position.set(side * 0.10, 0.02, 0);
      wg.add(stress);
      return wg;
    }

    const leftWing = makeWing(-1);
    const rightWing = makeWing(1);
    g.add(leftWing, rightWing);

    // Horizontal stabilators
    for (const side of [-1, 1]) {
      const hs = new THREE.Shape();
      hs.moveTo(0, 0.24);
      hs.lineTo(side * 0.78, -0.12);
      hs.lineTo(side * 0.78, -0.30);
      hs.lineTo(0, -0.24);
      hs.closePath();
      const hGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.032, bevelEnabled: false });
      hGeo.rotateX(-Math.PI / 2);
      const hMesh = new THREE.Mesh(hGeo, M.jetDark);
      hMesh.position.set(side * 0.18, -0.02, -1.02);
      g.add(hMesh);
    }

    g.userData = { leftWing, rightWing, flame: flameOuter };
    return g;
  };

  /**
   * Realistic Stainless-Steel Hex IEPE Accelerometer + Braided Coaxial Pigtail
   */
  Vib3D.geo.createAccelerometer = function (scale, mat) {
    const M = Vib3D.mats();
    scale = scale || 1;
    const g = new THREE.Group();
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.07 * scale, 0.08 * scale, 12), M.chrome);
    stud.position.y = -0.02 * scale;
    const hexBase = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.19 * scale, 0.11 * scale, 6), M.steel);
    hexBase.position.y = 0.06 * scale;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.155 * scale, 0.165 * scale, 0.28 * scale, 22), mat || M.alertAmber);
    body.position.y = 0.24 * scale;
    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.085 * scale, 0.14 * scale, 14), M.chrome);
    conn.position.y = 0.44 * scale;
    // Short coaxial cable curve exiting connector
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.50 * scale, 0),
      new THREE.Vector3(0.08 * scale, 0.66 * scale, 0.04 * scale),
      new THREE.Vector3(0.24 * scale, 0.68 * scale, 0.10 * scale)
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 10, 0.026 * scale, 8, false), M.rubber);
    g.add(stud, hexBase, body, conn, cable);
    return g;
  };

  /**
   * Sculpted Curved-Blade 3D Turbocharger / Pump Radial Impeller Wheel
   */
  Vib3D.geo.createImpeller = function (radius, numBlades, mat) {
    const M = Vib3D.mats();
    const g = new THREE.Group();

    // Contoured LatheGeometry hub profile (authentic parabolic turbo hub!)
    const hubPts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const r = radius * (0.16 + 0.84 * Math.pow(u, 2.2));
      const y = (0.5 - u) * radius * 0.72;
      hubPts.push(new THREE.Vector2(r, y));
    }
    hubPts.push(new THREE.Vector2(0.01, -radius * 0.36));
    const hubGeo = new THREE.LatheGeometry(hubPts, 32);
    hubGeo.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(hubGeo, mat || M.titanium));

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.14, radius * 0.17, radius * 0.20, 6), M.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = radius * 0.42;
    g.add(nut);

    // Curved twisted main + splitter impeller blades
    for (let i = 0; i < numBlades; i++) {
      const isSplitter = i % 2 === 1;
      const a = (i * Math.PI * 2) / numBlades;
      const bLen = radius * (isSplitter ? 0.56 : 0.82);
      const bH = radius * (isSplitter ? 0.36 : 0.62);
      const bShape = new THREE.Shape();
      bShape.moveTo(0, 0);
      bShape.quadraticCurveTo(bLen * 0.45, bH * 0.95, bLen, bH * 0.35);
      bShape.lineTo(bLen, 0);
      bShape.closePath();
      const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: 0.032, bevelEnabled: false });
      bGeo.translate(radius * (isSplitter ? 0.40 : 0.16), -radius * 0.34, -0.016);
      const blade = new THREE.Mesh(bGeo, mat || M.titanium);
      blade.rotation.x = Math.PI / 2;
      blade.rotation.y = -0.35; // swept backsweep curve!
      const pivot = new THREE.Group();
      pivot.rotation.z = a;
      pivot.add(blade);
      g.add(pivot);
    }

    return g;
  };

  global.Vib3D = Vib3D;
})(window);
