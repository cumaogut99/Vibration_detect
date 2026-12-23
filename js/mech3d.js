/* ==========================================================================
   js/mech3d.js — Engineering-grade procedural mechanical parts & kinematics
   - Revolved parts with crisp profile edges + red cut-away section faces
   - True involute spur gears (20° pressure angle) with correct mesh phasing
   - I-beam connecting rod, counter-weighted crankshaft, ring-grooved piston
   - Finned air-cooled cylinder barrel & head, poppet valves, valve springs
   - Deep-groove ball bearing with rolling kinematics (cage FTF, ball spin BSF)
   - Twisted airfoil propeller blade (constant geometric pitch), ogive spinner
   - Swept 3D compressor / turbine wheels, centrifugal pump, belt drive
   ========================================================================== */
(function (global) {
  'use strict';

  const V = global.Vib3D;
  const TAU = Math.PI * 2;
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const mech = (V.mech = {});
  const M = () => V.mats();

  /* ------------------------------------------------------------------ */
  /*  Generic helpers                                                    */
  /* ------------------------------------------------------------------ */
  mech.wrap = function (a, period) {
    period = period || TAU;
    return ((a % period) + period) % period;
  };
  mech.smooth = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

  /**
   * Revolve a 2D profile (x = radius, y = height) about the Y axis.
   * Each profile segment gets its own vertex ring (crisp machined edges),
   * joints flatter than `smoothDeg` are blended (smooth domes / fillets).
   */
  function revolveGeo(profile, segs, phiStart, phiLen, smoothDeg) {
    const n = profile.length;
    const pos = [], uv = [], idx = [];
    let vAcc = 0;
    for (let k = 0; k < n - 1; k++) {
      const a = profile[k], b = profile[k + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const base = pos.length / 3;
      for (let j = 0; j <= segs; j++) {
        const phi = phiStart + (j / segs) * phiLen;
        const s = Math.sin(phi), c = Math.cos(phi);
        pos.push(a.x * s, a.y, a.x * c, b.x * s, b.y, b.x * c);
        uv.push(j / segs * 2, vAcc, j / segs * 2, vAcc + segLen);
      }
      vAcc += segLen;
      for (let j = 0; j < segs; j++) {
        const i0 = base + j * 2;
        idx.push(i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const nrm = geo.attributes.normal;
    const cosT = Math.cos(((smoothDeg === undefined ? 32 : smoothDeg) * Math.PI) / 180);
    const ring = (segs + 1) * 2;
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    for (let k = 1; k < n - 1; k++) {
      const p0 = profile[k - 1], p1 = profile[k], p2 = profile[k + 1];
      const d1 = V2(p1.x - p0.x, p1.y - p0.y), d2 = V2(p2.x - p1.x, p2.y - p1.y);
      const l1 = d1.length(), l2 = d2.length();
      if (l1 < 1e-9 || l2 < 1e-9) continue;
      if (d1.dot(d2) / (l1 * l2) < cosT) continue;
      for (let j = 0; j <= segs; j++) {
        const ia = (k - 1) * ring + j * 2 + 1, ib = k * ring + j * 2;
        tmp.fromBufferAttribute(nrm, ia);
        tmp2.fromBufferAttribute(nrm, ib);
        if (tmp.dot(tmp2) < 0) tmp2.negate();
        tmp.add(tmp2).normalize();
        nrm.setXYZ(ia, tmp.x, tmp.y, tmp.z);
        const sgn = tmp2.dot(tmp) >= 0 ? 1 : -1;
        nrm.setXYZ(ib, tmp.x * sgn, tmp.y * sgn, tmp.z * sgn);
      }
    }
    return geo;
  }

  /**
   * Lathe part. Options: segs, phiStart, phiLen (partial = cut-away), mat,
   * capMat (section colour on the cut planes, requires closed profile).
   */
  mech.lathe = function (profile, opts) {
    opts = opts || {};
    const phiStart = opts.phiStart !== undefined ? opts.phiStart : 0;
    const phiLen = opts.phiLen !== undefined ? opts.phiLen : TAU;
    const segs = Math.max(4, Math.round((opts.segs || 56) * phiLen / TAU));
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(revolveGeo(profile, segs, phiStart, phiLen, opts.smooth), opts.mat || M().steel);
    g.add(mesh);
    if (phiLen < TAU - 1e-6 && opts.capMat !== null) {
      const shape = new THREE.Shape(profile.map(p => V2(p.x, p.y)));
      for (const phi of [phiStart, phiStart + phiLen]) {
        const cg = new THREE.ShapeGeometry(shape);
        cg.rotateY(phi - Math.PI / 2);
        g.add(new THREE.Mesh(cg, opts.capMat || M().section));
      }
    }
    g.userData.mesh = mesh;
    return g;
  };

  /**
   * Extrude a closed (u, v) polygon along +X from x0 to x1, where u >= 0 maps to z = -u
   * (the half behind the cut plane z = 0). Edges lying on u = 0 receive section overlays.
   */
  mech.extrudeX = function (pts, x0, x1, mat, capMat) {
    const g = new THREE.Group();
    const shape = new THREE.Shape(pts.map(p => V2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: 10 });
    geo.rotateY(Math.PI / 2);
    geo.translate(x0, 0, 0);
    g.add(new THREE.Mesh(geo, mat));
    if (capMat !== null) {
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        if (Math.abs(p[0]) < 1e-6 && Math.abs(q[0]) < 1e-6 && Math.abs(q[1] - p[1]) > 1e-4) {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, Math.abs(q[1] - p[1])), capMat || M().section);
          pl.position.set((x0 + x1) / 2, (p[1] + q[1]) / 2, 0.003);
          g.add(pl);
        }
      }
    }
    return g;
  };

  function arcPts(cx, cy, r, a0, a1, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return out;
  }
  mech.arcPts = arcPts;

  function circlePath(cx, cy, r, clockwise) {
    const p = new THREE.Path();
    p.absarc(cx, cy, r, 0, TAU, !!clockwise);
    return p;
  }

  /** Cylinder whose axis lies along X / Z instead of Y */
  mech.cylX = function (r, len, mat, seg, r2) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 !== undefined ? r2 : r, r, len, seg || 32), mat);
    m.rotation.z = -Math.PI / 2;
    return m;
  };
  mech.cylZ = function (r, len, mat, seg, r2) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 !== undefined ? r2 : r, r, len, seg || 32), mat);
    m.rotation.x = Math.PI / 2;
    return m;
  };

  /** Hex bolt / nut along +Y with its base at y = 0 */
  mech.bolt = function (r, len, mat) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.75, r * 1.75, r * 1.25, 6), mat || M().chrome);
    head.position.y = r * 0.62;
    g.add(head);
    if (len > 0) {
      const shank = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat || M().chrome);
      shank.position.y = -len / 2;
      g.add(shank);
    }
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Helical compression spring with closed & ground ends (cached)      */
  /* ------------------------------------------------------------------ */
  const springCache = {};
  mech.springGeo = function (rMean, rWire, nActive, length) {
    const L = Math.max(rWire * 2 * (nActive + 2.2), length);
    const key = [rMean, rWire, nActive, L.toFixed(3)].join('|');
    if (springCache[key]) return springCache[key];
    const T = nActive + 2;
    const pe = rWire * 2.05;
    const pa = (L - 2 * rWire - 2 * pe) / nActive;
    const pts = [];
    const steps = Math.ceil(T * 20);
    for (let i = 0; i <= steps; i++) {
      const tt = (i / steps) * T;
      let h;
      if (tt < 1) h = tt * pe;
      else if (tt > T - 1) h = pe + nActive * pa + (tt - (T - 1)) * pe;
      else h = pe + (tt - 1) * pa;
      const a = tt * TAU;
      pts.push(new THREE.Vector3(Math.cos(a) * rMean, rWire + h, Math.sin(a) * rMean));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, rWire, 8, false);
    springCache[key] = geo;
    return geo;
  };
  /** Spring mesh along +Y from y=0; call .userData.setLength(L) to compress */
  mech.spring = function (rMean, rWire, nActive, length, mat) {
    const mesh = new THREE.Mesh(mech.springGeo(rMean, rWire, nActive, length), mat || M().chrome);
    mesh.userData.setLength = function (L) {
      const q = Math.round(L / 0.008) * 0.008;
      mesh.geometry = mech.springGeo(rMean, rWire, nActive, q);
    };
    return mesh;
  };

  /* ------------------------------------------------------------------ */
  /*  Piston (pin axis = Z, origin at wrist-pin centre)                  */
  /* ------------------------------------------------------------------ */
  mech.piston = function (R, H, opts) {
    opts = opts || {};
    const mm = M();
    const g = new THREE.Group();
    const top = 0.42 * H, bot = -0.58 * H;
    const gw = 0.042 * H, gd = 0.065 * R;
    const ringYs = [top - 0.11 * H, top - 0.205 * H, top - 0.31 * H];
    const P = [];
    P.push(V2(0, top + 0.035 * H));
    for (let i = 1; i <= 6; i++) { const u = i / 6; P.push(V2(R * 0.82 * u, top + 0.035 * H * (1 - u * u))); }
    P.push(V2(R * 0.95, top));
    P.push(V2(R, top - 0.03 * H));
    for (const y of ringYs) {
      P.push(V2(R, y + gw / 2)); P.push(V2(R - gd, y + gw / 2));
      P.push(V2(R - gd, y - gw / 2)); P.push(V2(R, y - gw / 2));
    }
    P.push(V2(R * 0.996, bot + 0.04 * H));
    P.push(V2(R * 0.985, bot));
    P.push(V2(R * 0.88, bot));
    P.push(V2(R * 0.88, top - 0.30 * H));
    P.push(V2(R * 0.55, top - 0.24 * H));
    P.push(V2(0, top - 0.22 * H));
    g.add(mech.lathe(P, { mat: opts.mat || mm.castAlu, segs: 56, smooth: 25 }));

    // Compression rings (2) + oil-control ring, sitting in their grooves
    ringYs.forEach((y, i) => {
      const rp = [V2(R - gd * 0.85, y - gw * 0.42), V2(R + 0.003, y - gw * 0.42), V2(R + 0.003, y + gw * 0.42), V2(R - gd * 0.85, y + gw * 0.42), V2(R - gd * 0.85, y - gw * 0.42)];
      g.add(mech.lathe(rp, { mat: i === 2 ? mm.bronze : mm.darkSteel, segs: 56, smooth: 0 }));
    });

    // Pin bosses + hollow chromed wrist pin
    for (const s of [-1, 1]) {
      const boss = mech.cylZ(R * 0.30, R * 0.42, mm.castAlu, 24);
      boss.position.set(0, 0, s * R * 0.62);
      g.add(boss);
    }
    const pinP = [V2(R * 0.12, -R * 0.86), V2(R * 0.235, -R * 0.86), V2(R * 0.235, R * 0.86), V2(R * 0.12, R * 0.86), V2(R * 0.12, -R * 0.86)];
    const pin = mech.lathe(pinP, { mat: mm.journal, segs: 28, smooth: 0 });
    pin.rotation.x = Math.PI / 2;
    g.add(pin);
    g.userData = { top, bot, H, R };
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  I-beam connecting rod (thickness along Z, big end at origin,       */
  /*  small end at +Y = L)                                               */
  /* ------------------------------------------------------------------ */
  mech.conRod = function (L, rPin, rWrist, T, opts) {
    opts = opts || {};
    const mm = M();
    const g = new THREE.Group();
    const rB = rPin * 1.06, rS = rWrist * 1.08;
    const oB = rB * 1.58, oS = rS * 1.62;
    const wB = oB * 0.62, wS = oS * 0.70;
    const yb = Math.sqrt(oB * oB - wB * wB);
    const ys = L - Math.sqrt(oS * oS - wS * wS);

    function outline() {
      const s = new THREE.Shape();
      s.moveTo(wB, yb);
      s.lineTo(wS, ys);
      const aR = Math.atan2(ys - L, wS), aL = Math.atan2(ys - L, -wS);
      s.absarc(0, L, oS, aR, aL + TAU, false);
      s.lineTo(-wB, yb);
      const bL = Math.atan2(yb, -wB), bR = Math.atan2(yb, wB);
      s.absarc(0, 0, oB, bL, bR + TAU, false);
      return s;
    }
    const matRod = opts.mat || mm.forged;

    // Thin central web
    const web = outline();
    web.holes.push(circlePath(0, 0, rB, true), circlePath(0, L, rS, true));
    const webT = T * 0.42;
    const webGeo = new THREE.ExtrudeGeometry(web, { depth: webT, bevelEnabled: false, curveSegments: 28 });
    webGeo.translate(0, 0, -webT / 2);
    g.add(new THREE.Mesh(webGeo, matRod));

    // Flanges along both beam edges (I-section) + full-thickness eyes
    const fl = 0.30 * wS;
    const extr = (shape, depth, bevel) => {
      const ge = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 2, curveSegments: 28 });
      ge.translate(0, 0, -depth / 2);
      return new THREE.Mesh(ge, matRod);
    };
    for (const sx of [-1, 1]) {
      const fs = new THREE.Shape();
      fs.moveTo(sx * wB, yb - 0.02);
      fs.lineTo(sx * wS, ys + 0.02);
      fs.lineTo(sx * (wS - fl), ys + 0.02);
      fs.lineTo(sx * (wB - fl * 1.2), yb - 0.02);
      g.add(extr(fs, T * 0.96, T * 0.02));
    }
    const eyeB = new THREE.Shape(); eyeB.absarc(0, 0, oB, 0, TAU, false); eyeB.holes.push(circlePath(0, 0, rB, true));
    const eyeS = new THREE.Shape(); eyeS.absarc(0, L, oS, 0, TAU, false); eyeS.holes.push(circlePath(0, L, rS, true));
    g.add(extr(eyeB, T * 0.96, T * 0.02), extr(eyeS, T * 0.78, T * 0.02));

    // Bearing shells (tri-metal big-end shell, bronze small-end bush)
    const shell = new THREE.Shape(); shell.absarc(0, 0, rB, 0, TAU, false); shell.holes.push(circlePath(0, 0, rPin * 1.003, true));
    const shellM = new THREE.Mesh(new THREE.ExtrudeGeometry(shell, { depth: T * 0.97, bevelEnabled: false, curveSegments: 32 }), mm.bronze);
    shellM.geometry.translate(0, 0, -T * 0.485);
    const bush = new THREE.Shape(); bush.absarc(0, L, rS, 0, TAU, false); bush.holes.push(circlePath(0, L, rWrist * 1.003, true));
    const bushM = new THREE.Mesh(new THREE.ExtrudeGeometry(bush, { depth: T * 0.80, bevelEnabled: false, curveSegments: 28 }), mm.bronze);
    bushM.geometry.translate(0, 0, -T * 0.40);
    g.add(shellM, bushM);

    // Big-end cap split line + two cap bolts with nuts
    const split = new THREE.Mesh(new THREE.BoxGeometry(oB * 2.04, 0.008, T * 0.985), mm.blackPaint);
    g.add(split);
    const bx = (rB + oB) / 2;
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(rPin * 0.16, rPin * 0.16, oB * 1.25, 10), mm.chrome);
      b.position.set(sx * bx, -oB * 0.18, 0);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(rPin * 0.30, rPin * 0.30, rPin * 0.28, 6), mm.chrome);
      nut.position.set(sx * bx, -oB * 0.82, 0);
      g.add(b, nut);
    }
    g.userData = { oB, oS, rB, rS };
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Counter-weighted crankshaft along Z                                */
  /*  throws: [{ z, ang }], pin at +Y when ang = 0                       */
  /* ------------------------------------------------------------------ */
  mech.crankWebShape = function (rc, rBoss, rCw, alpha) {
    const pts = [];
    const tR = [rBoss, rc];
    pts.push([tR[0], tR[1]]);
    arcPts(0, rc, rBoss, 0, Math.PI, 14).forEach(p => pts.push(p));
    const a0 = Math.PI + alpha, a1 = TAU - alpha;
    arcPts(0, 0, rCw, a0, a1, 30).forEach(p => pts.push(p));
    return new THREE.Shape(pts.map(p => V2(p[0], p[1])));
  };

  mech.crankshaft = function (o) {
    const mm = M();
    const g = new THREE.Group();
    const rc = o.rc, rPin = o.rPin, rMain = o.rMain, webT = o.webT, pinLen = o.pinLen;
    const rBoss = o.rBoss || rPin * 1.65, rCw = o.rCw || rc * 1.22, alpha = o.alpha !== undefined ? o.alpha : 0.42;
    const webShape = mech.crankWebShape(rc, rBoss, rCw, alpha);
    const webGeo = new THREE.ExtrudeGeometry(webShape, { depth: webT, bevelEnabled: true, bevelSize: webT * 0.12, bevelThickness: webT * 0.12, bevelSegments: 2, curveSegments: 18 });
    webGeo.translate(0, 0, -webT / 2);
    const throws = [];
    for (const th of o.throws) {
      const tg = new THREE.Group();
      tg.rotation.z = th.ang;
      tg.position.z = th.z;
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(webGeo, o.webMat || mm.forged);
        w.position.z = s * (pinLen / 2 + webT / 2);
        tg.add(w);
      }
      const pin = mech.cylZ(rPin, pinLen + webT * 0.5, mm.journal, 28);
      pin.position.y = rc;
      // oil-feed drilling
      const hole = new THREE.Mesh(new THREE.CircleGeometry(rPin * 0.18, 12), mm.blackPaint);
      hole.position.set(0, rc + rPin + 0.002, 0);
      hole.rotation.x = -Math.PI / 2;
      tg.add(pin, hole);
      g.add(tg);
      throws.push(tg);
    }
    const z0 = o.zMin, z1 = o.zMax;
    const main = mech.cylZ(rMain, z1 - z0, mm.journal, 32);
    main.position.z = (z0 + z1) / 2;
    g.add(main);
    g.userData = { throws };
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Air-cooled finned cylinder barrel (lathe about Y)                  */
  /* ------------------------------------------------------------------ */
  mech.finnedBarrel = function (o) {
    const mm = M();
    const rI = o.rBore, rO = o.rBore + o.wall, rF = o.rFin, y0 = o.y0, y1 = o.y1;
    const P = [V2(rI, y0 - (o.spigot || 0)), V2(rO - 0.012, y0 - (o.spigot || 0)), V2(rO - 0.012, y0), V2(rO + 0.07, y0), V2(rO + 0.07, y0 + 0.05), V2(rO, y0 + 0.07)];
    const fStart = o.finStart !== undefined ? o.finStart : y0 + 0.16;
    const pitch = o.finPitch || 0.085;
    const ft = pitch * 0.42;
    for (let y = fStart; y + ft < y1 - 0.02; y += pitch) {
      P.push(V2(rO, y)); P.push(V2(rF, y + ft * 0.32)); P.push(V2(rF, y + ft * 0.68)); P.push(V2(rO, y + ft));
    }
    P.push(V2(rO, y1)); P.push(V2(rI, y1)); P.push(V2(rI, y0 - (o.spigot || 0)));
    const g = mech.lathe(P, { mat: o.mat || mm.castAlu, capMat: o.cut ? mm.section : null, phiStart: o.cut ? Math.PI / 2 : 0, phiLen: o.cut ? Math.PI : TAU, segs: 64, smooth: 0 });
    // honed steel liner inside the aluminium barrel
    const LP = [V2(rI - 0.012, y0 - (o.spigot || 0)), V2(rI + 0.001, y0 - (o.spigot || 0)), V2(rI + 0.001, y1), V2(rI - 0.012, y1), V2(rI - 0.012, y0 - (o.spigot || 0))];
    g.add(mech.lathe(LP, { mat: mm.liner, capMat: o.cut ? mm.darkSteel : null, phiStart: o.cut ? Math.PI / 2 : 0, phiLen: o.cut ? Math.PI : TAU, segs: 64, smooth: 0 }));
    return g;
  };

  /** Finned cylinder head with shallow pent-roof chamber, roof at y0 */
  mech.finnedHead = function (o) {
    const mm = M();
    const rI = o.rBore, rO = o.rOuter, rF = o.rFin, y0 = o.y0, h = o.h;
    const P = [V2(0, y0 + 0.07), V2(rI * 0.55, y0 + 0.055), V2(rI * 0.9, y0 + 0.02), V2(rI, y0), V2(rO, y0)];
    const pitch = o.finPitch || 0.075, ft = pitch * 0.42;
    for (let y = y0 + 0.05; y + ft < y0 + h - 0.06; y += pitch) {
      P.push(V2(rO, y)); P.push(V2(rF, y + ft * 0.3)); P.push(V2(rF, y + ft * 0.7)); P.push(V2(rO, y + ft));
    }
    P.push(V2(rO, y0 + h - 0.03)); P.push(V2(rO - 0.03, y0 + h)); P.push(V2(0, y0 + h)); P.push(V2(0, y0 + 0.07));
    return mech.lathe(P, { mat: o.mat || mm.castAlu, capMat: o.cut ? mm.section : null, phiStart: o.cut ? Math.PI / 2 : 0, phiLen: o.cut ? Math.PI : TAU, segs: 64, smooth: 30 });
  };

  /** Poppet valve; origin at valve face (bottom), stem along +Y */
  mech.valve = function (rHead, len, mat) {
    const rs = rHead * 0.22;
    const P = [V2(0, 0), V2(rHead * 0.98, 0), V2(rHead, 0.012), V2(rHead * 0.84, rHead * 0.17)];
    for (let i = 1; i <= 7; i++) {
      const u = i / 7;
      P.push(V2(rs + (rHead * 0.84 - rs) * Math.pow(1 - u, 2.2), rHead * 0.17 + u * rHead * 0.75));
    }
    P.push(V2(rs, len - 0.03)); P.push(V2(rs * 0.92, len)); P.push(V2(0, len));
    return mech.lathe(P, { mat: mat || M().steel, segs: 28, smooth: 35 });
  };

  /* ------------------------------------------------------------------ */
  /*  Inline 4-stroke engine (crank axis = X, cylinders +Y, cut z>0)     */
  /* ------------------------------------------------------------------ */
  // Valve events in cycle radians (0 = firing TDC, 720° cycle)
  const DEG = Math.PI / 180;
  const EV = { exOpen: 135 * DEG, exDur: 250 * DEG, inOpen: 345 * DEG, inDur: 250 * DEG };
  mech.valveLift = function (cyc, open, dur) {
    const d = mech.wrap(cyc - open, 4 * Math.PI);
    if (d > dur) return 0;
    const s = Math.sin((Math.PI * d) / dur);
    return s * s;
  };
  mech.strokeName = function (cyc) {
    const c = mech.wrap(cyc, 4 * Math.PI);
    return c < Math.PI ? 'GÜÇ (İş)' : c < 2 * Math.PI ? 'EGZOZ' : c < 3 * Math.PI ? 'EMME' : 'SIKIŞTIRMA';
  };

  mech.inlineEngine = function (o) {
    o = o || {};
    const mm = M();
    const n = o.n || 4;
    const sp = o.spacing || 1.2;
    const rc = o.rc || 0.45, L = o.L || 1.38, R = o.bore || 0.40;
    const crankY = o.crankY !== undefined ? o.crankY : -0.55;
    const cut = o.cut !== false;
    const phases = o.phases || [0, Math.PI, Math.PI, 0];
    const fireAt = o.fireAt || [0, 3 * Math.PI, Math.PI, 2 * Math.PI];
    const x0 = o.x0 !== undefined ? o.x0 : -((n - 1) * sp) / 2;
    const cylXs = [];
    for (let i = 0; i < n; i++) cylXs.push(x0 + i * sp);

    const root = new THREE.Group();
    const Hp = R * 1.38;
    const pinToCrown = 0.42 * Hp + 0.035 * Hp;
    const roofRel = rc + L + pinToCrown + 0.07;
    const deckRel = 0.78;
    const yRoof = crankY + roofRel;

    const rPin = o.rPin || 0.13, rMain = o.rMain || 0.16, webT = 0.12, pinLen = 0.30;
    /* --- crankcase (half shell behind cut plane) --- */
    const W = R + 0.48, vb = -(rc * 1.25 + 0.42), t = 0.06, rr = 0.34;
    const xa = cylXs[0] - sp * 0.55, xb = cylXs[n - 1] + sp * 0.55;
    const uIn = R + 0.03;
    const shellPts = [[uIn, deckRel], [W, deckRel]];
    shellPts.push([W, vb + rr]);
    arcPts(W - rr, vb + rr, rr, 0, -Math.PI / 2, 10).slice(1).forEach(p => shellPts.push(p));
    shellPts.push([0, vb], [0, vb + t], [W - rr, vb + t]);
    arcPts(W - rr, vb + rr, rr - t, -Math.PI / 2, 0, 10).slice(1).forEach(p => shellPts.push(p));
    shellPts.push([W - t, deckRel - t], [uIn, deckRel - t]);
    const caseGrp = new THREE.Group();
    caseGrp.position.y = crankY;
    if (cut) {
      caseGrp.add(mech.extrudeX(shellPts, xa, xb, mm.castAlu));
      const rh = (o.rMain || 0.16) * 1.42;
      const bulk = [[0, deckRel - t], [W - t, deckRel - t], [W - t, vb + t], [0, vb + t], [0, -rh]];
      arcPts(0, 0, rh, -Math.PI / 2, Math.PI / 2, 14).slice(1).forEach(p => bulk.push(p));
      const bulkXs = [xa];
      for (let i = 0; i < n - 1; i++) bulkXs.push((cylXs[i] + cylXs[i + 1]) / 2 - 0.06);
      bulkXs.push(xb - 0.12);
      bulkXs.forEach((bx, k) => {
        caseGrp.add(mech.extrudeX(bulk, bx, bx + 0.12, mm.castAlu));
        const sh = [];
        arcPts(0, 0, rh, -Math.PI / 2, Math.PI / 2, 14).forEach(p => sh.push(p));
        arcPts(0, 0, rMain * 1.03, Math.PI / 2, -Math.PI / 2, 14).forEach(p => sh.push(p));
        caseGrp.add(mech.extrudeX(sh, bx - 0.005, bx + 0.125, mm.bronze));
      });
      // oil in the sump
      const oil = new THREE.Mesh(new THREE.BoxGeometry(xb - xa - 0.02, 0.10, W - rr * 0.6), mm.oilAmber);
      oil.position.set((xa + xb) / 2, vb + t + 0.05, -(W - rr * 0.6) / 2 - 0.01);
      caseGrp.add(oil);
      // end walls & front/back flange face rims
    } else {
      const full = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, deckRel - vb, W * 2), mm.castAlu);
      full.position.set((xa + xb) / 2, (deckRel + vb) / 2, 0);
      caseGrp.add(full);
    }
    // case flange bolts along the deck
    for (let x = xa + 0.18; x < xb - 0.1; x += 0.36) {
      const b = mech.bolt(0.022, 0, mm.chrome);
      b.position.set(x, deckRel, -(W - 0.07));
      caseGrp.add(b);
    }
    root.add(caseGrp);

    /* --- crankshaft --- */
    const crankWrap = new THREE.Group();
    crankWrap.position.y = crankY;
    const crankSpin = new THREE.Group();
    crankWrap.add(crankSpin);
    const crankZ = new THREE.Group();
    crankZ.rotation.y = Math.PI / 2;
    crankSpin.add(crankZ);
    // in crankZ local frame: z_local = -x_world? (Ry(pi/2): local z -> world x)
    const throwsDef = cylXs.map((cx, i) => ({ z: cx, ang: 0 }));
    const cs = mech.crankshaft({
      rc, rPin, rMain, webT, pinLen, rBoss: rPin * 1.7, rCw: rc * 1.22,
      throws: throwsDef, zMin: (o.crankMin !== undefined ? o.crankMin : xa - 0.25), zMax: (o.crankMax !== undefined ? o.crankMax : xb + 0.25)
    });
    // orient each throw: world pin direction = Rx(phase) * (+Y)
    cs.userData.throws.forEach((tg, i) => { tg.rotation.z = phases[i]; });
    crankZ.add(cs);
    root.add(crankWrap);

    /* --- water-cooled block and head --- */
    const top = mech.waterCooledTop({ xs: cylXs, R, yDeck: crankY + deckRel, yTop: yRoof, headH: 0.52, cut, xa, xb, halfDepth: R + 0.24, mat: o.blockMat });
    root.add(top);
    const W2 = top.userData.W2;

    /* --- cylinders --- */
    const cyl = [];
    const springs = [];
    cylXs.forEach((cx, i) => {
      const headH = 0.52;

      // pistons & rods
      const piston = mech.piston(R * 0.985, Hp);
      piston.rotation.y = Math.PI / 2;
      root.add(piston);
      const rod = mech.conRod(L, rPin, R * 0.235, 0.24);
      rod.rotation.y = Math.PI / 2;
      root.add(rod);

      // valves (intake toward -x, exhaust toward +x in each cylinder)
      const valves = {};
      for (const [key, dx, mat] of [['in', -0.17, mm.steel], ['ex', 0.17, mm.heatSteel]]) {
        const vg = new THREE.Group();
        vg.position.set(cx + dx * R / 0.40, yRoof + 0.055, 0);
        const valve = mech.valve(0.12 * R / 0.40, 0.78, mat);
        vg.add(valve);
        root.add(vg);
        const sprBase = yRoof + headH - 0.06;
        const spr = mech.spring(0.075 * R / 0.40, 0.012, 4, 0.20, mm.chrome);
        spr.position.set(vg.position.x, sprBase, 0);
        root.add(spr);
        const ret = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.03, 18), mm.steel);
        root.add(ret);
        // rocker arm pivoting about X behind the stem
        const rk = new THREE.Group();
        rk.position.set(vg.position.x, yRoof + 0.055 + 0.78 + 0.045, -0.16);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.40), mm.forged);
        arm.position.z = 0.02;
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 14), mm.journal);
        pad.rotation.z = Math.PI / 2; pad.position.set(0, -0.03, 0.16);
        arm.add(pad);
        rk.add(arm);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.10, 0.06), mm.castAlu);
        post.position.set(vg.position.x - Math.sign(dx) * 0.06, yRoof + headH + 0.05, -0.16);
        const shaft = mech.cylX(0.022, 0.16, mm.journal, 12);
        shaft.position.set(vg.position.x, rk.position.y, -0.16);
        root.add(rk, post, shaft);
        valves[key] = { vg, spr, ret, rk, base: vg.position.y, sprBase };
      }

      // spark plug (rear, dual ignition rear plug) + ignition lead
      const plug = new THREE.Group();
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.16, 14), mm.ceramicPlug);
      ins.position.y = 0.12;
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 6), mm.chrome);
      hex.position.y = 0.03;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 14), mm.blackPaint);
      cap.position.y = 0.25;
      plug.add(ins, hex, cap);
      plug.position.set(cx, yRoof + 0.30, -(W2 - 0.02));
      plug.rotation.x = -1.25;
      root.add(plug);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xbfe7ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      spark.position.set(cx, yRoof + 0.05, -R * 0.55);
      root.add(spark);

      // exhaust stub (rear)
      const exCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx + 0.17, yRoof + 0.16, -(W2 - 0.05)),
        new THREE.Vector3(cx + 0.20, yRoof + 0.12, -(W2 + 0.22)),
        new THREE.Vector3(cx + 0.22, yRoof - 0.25, -(W2 + 0.40)),
        new THREE.Vector3(cx + 0.22, crankY + deckRel - 0.35, -(W2 + 0.42))
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(exCurve, 24, 0.055, 12, false), mm.heatSteel));

      // combustion chamber gas volume (scaled each frame) + flash light
      const gasMat = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const gas = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.965, R * 0.965, 1, 40, 1, false), gasMat);
      gas.position.x = cx;
      root.add(gas);
      const light = new THREE.PointLight(0xff8a3a, 0, 2.6, 2);
      light.position.set(cx, yRoof - 0.1, 0.25);
      root.add(light);
      const knockMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const knock = new THREE.Mesh(new THREE.TorusGeometry(R * 0.5, 0.02, 8, 40), knockMat);
      knock.rotation.x = Math.PI / 2;
      knock.position.x = cx;
      root.add(knock);

      cyl.push({ cx, piston, rod, valves, gas, gasMat, light, spark, knock, knockMat, plug });
    });

    // Counterweight-unbalance marker (hidden by default) on throw #1
    const unbal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 20), mm.faultRed);
    unbal.rotation.z = Math.PI / 2;
    unbal.position.set(cylXs[0] - 0.21 - 0.14, 0, 0);
    unbal.visible = false;
    crankSpin.add(unbal);

    const dims = { crankY, rc, L, R, Hp, yRoof, deckRel, W, vb, xa, xb, cylXs, sp, rMain, W2, headTop: yRoof + 0.52, coverTop: yRoof + 0.92 };

    function update(theta, st) {
      st = st || {};
      crankSpin.rotation.x = theta;
      unbal.position.y = rc + 0.04;
      unbal.visible = !!st.unbalance;
      for (let i = 0; i < n; i++) {
        const c = cyl[i];
        const th = theta + phases[i];
        const pinY = rc * Math.cos(th), pinZ = rc * Math.sin(th);
        const dy = Math.sqrt(Math.max(1e-4, L * L - pinZ * pinZ));
        const pistonY = crankY + pinY + dy;
        c.piston.position.set(c.cx, pistonY, 0);
        c.rod.position.set(c.cx, crankY + pinY, pinZ);
        c.rod.rotation.x = Math.atan2(-pinZ, dy);

        const cyc = mech.wrap(theta - fireAt[i], 4 * Math.PI);
        // valves
        for (const key of ['in', 'ex']) {
          const v = c.valves[key];
          const lift = key === 'in' ? mech.valveLift(cyc, EV.inOpen, EV.inDur) : mech.valveLift(cyc, EV.exOpen, EV.exDur);
          const ly = lift * 0.085;
          v.vg.position.y = v.base - ly;
          const top = v.base - ly + 0.78;
          v.ret.position.set(v.vg.position.x, top - 0.06, 0);
          v.spr.userData.setLength(Math.max(0.05, top - 0.075 - v.sprBase));
          v.rk.rotation.x = Math.asin(Math.min(0.9, ly / 0.16));
        }
        // chamber gas
        const crownY = pistonY + pinToCrown * 0.92;
        const hgt = Math.max(0.02, yRoof + 0.03 - crownY);
        c.gas.scale.y = hgt;
        c.gas.position.y = crownY + hgt / 2;
        const misfire = st.misfireCyl === i;
        const knockOn = st.knockCyl === i;
        let col = 0x000000, op = 0, li = 0;
        if (cyc < Math.PI) {
          if (misfire) { col = 0x3b82f6; op = 0.16 * (1 - cyc / Math.PI); }
          else {
            const I = Math.exp(-cyc / 0.75);
            const cc = new THREE.Color(0xff5a14).lerp(new THREE.Color(0xfff1c2), Math.max(0, I - 0.35));
            col = cc.getHex(); op = 0.18 + 0.75 * I; li = 3.2 * I;
            if (knockOn && cyc > 0.08 && cyc < 0.9) { col = 0xffd1d1; op = 0.65 + 0.35 * Math.abs(Math.sin(cyc * 60)); li = 4.5; }
          }
        } else if (cyc < 2 * Math.PI) { col = misfire ? 0x5b7fb8 : 0x8a6a52; op = 0.30 * (1 - (cyc - Math.PI) / Math.PI); }
        else if (cyc < 3 * Math.PI) { col = 0x38bdf8; op = 0.10 + 0.10 * Math.sin(cyc - 2 * Math.PI); }
        else { col = 0x3b82f6; op = 0.08 + 0.22 * ((cyc - 3 * Math.PI) / Math.PI); }
        c.gasMat.color.setHex(col);
        c.gasMat.opacity = op;
        c.light.intensity = li;
        c.light.color.setHex(knockOn ? 0xff5050 : 0xff8a3a);
        const sparkOn = !misfire && (cyc > 4 * Math.PI - 0.22 || cyc < 0.04);
        c.spark.material.opacity = sparkOn ? 1 : 0;
        // detonation pressure waves bouncing in the chamber
        if (knockOn && cyc > 0.08 && cyc < 1.2) {
          const k = (cyc - 0.08) / 1.12;
          const s = 0.4 + ((k * 5) % 1) * 1.5;
          c.knock.scale.set(s, s, 1);
          c.knock.position.y = crownY + hgt * 0.5;
          c.knockMat.opacity = (1 - k) * 0.95;
        } else c.knockMat.opacity = 0;
      }
    }

    return { root, cyl, crankWrap, crankSpin, update, dims, fireAt, phases, unbal };
  };


  /* ------------------------------------------------------------------ */
  /*  Water-cooled cylinder block + head (cylinders along X, bores on Y) */
  /*  Cut mode keeps the half z <= 0 and shows liners and coolant.       */
  /* ------------------------------------------------------------------ */
  let waterMat = null;
  mech.waterMat = function () {
    if (!waterMat) waterMat = new THREE.MeshStandardMaterial({ color: 0x1f63b0, roughness: 0.18, metalness: 0.0, side: THREE.DoubleSide });
    return waterMat;
  };
  mech.waterCooledTop = function (o) {
    const mm = M();
    const xs = o.xs, R = o.R, yDeck = o.yDeck, yTop = o.yTop, headH = o.headH || 0.52;
    const cut = o.cut !== false;
    const W2 = o.halfDepth || R + 0.24;
    const xa = o.xa, xb = o.xb;
    const sp = xs.length > 1 ? xs[1] - xs[0] : 4 * R;
    const rL = R + 0.035;                                   // wet liner outer radius
    const rJ = Math.min(R + 0.15, sp / 2 - 0.05);           // water-jacket outer radius
    const spig = o.spigot !== undefined ? o.spigot : 0.10;
    const blockMat = o.mat || mm.castAlu;
    const water = mech.waterMat();
    const g = new THREE.Group();
    const H = yTop - yDeck;
    const lathe = (pts, mat, cap) => mech.lathe(pts.map(q => V2(q[0], q[1])), {
      mat, capMat: cut ? cap : null, phiStart: cut ? Math.PI / 2 : 0, phiLen: cut ? Math.PI : TAU, segs: 64, smooth: 0
    });

    if (cut) {
      // block half with semicircular bores open toward the cut plane
      const sh = new THREE.Shape();
      sh.moveTo(xa, 0);
      xs.forEach(cx => {
        sh.lineTo(cx - rJ, 0);
        for (let i = 1; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; sh.lineTo(cx + rJ * Math.cos(a), rJ * Math.sin(a)); }
      });
      sh.lineTo(xb, 0); sh.lineTo(xb, -W2); sh.lineTo(xa, -W2); sh.lineTo(xa, 0);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false, curveSegments: 12 });
      geo.rotateX(Math.PI / 2);          // (x, v, e) -> (x, -e, v)
      geo.translate(0, yTop, 0);
      g.add(new THREE.Mesh(geo, blockMat));
      // section faces on the cut plane between the bores
      const edges = [xa];
      xs.forEach(cx => { edges.push(cx - rJ, cx + rJ); });
      edges.push(xb);
      for (let i = 0; i < edges.length; i += 2) {
        const w = edges[i + 1] - edges[i];
        if (w < 1e-3) continue;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mm.section);
        pl.position.set((edges[i] + edges[i + 1]) / 2, (yDeck + yTop) / 2, 0.003);
        g.add(pl);
      }
    } else {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, H, 2 * W2), blockMat);
      blk.position.set((xa + xb) / 2, (yDeck + yTop) / 2, 0);
      g.add(blk);
      // core plugs on the side
      xs.forEach(cx => {
        const cp = mech.cylZ(0.07, 0.02, mm.steel, 20);
        cp.position.set(cx, yDeck + H * 0.45, W2 + 0.005);
        g.add(cp);
      });
    }

    xs.forEach(cx => {
      // wet liner, coolant jacket and the jacket's closed ends
      const liner = lathe([[R, yDeck - spig], [rL, yDeck - spig], [rL, yTop], [R, yTop]], mm.liner, mm.darkSteel);
      const jacket = lathe([[rL, yDeck + 0.10], [rJ, yDeck + 0.10], [rJ, yTop - 0.06], [rL, yTop - 0.06]], water, water);
      const lo = lathe([[rL, yDeck], [rJ, yDeck], [rJ, yDeck + 0.10], [rL, yDeck + 0.10]], blockMat, mm.section);
      const hi = lathe([[rL, yTop - 0.06], [rJ, yTop - 0.06], [rJ, yTop], [rL, yTop]], blockMat, mm.section);
      [liner, jacket, lo, hi].forEach(m => { m.position.x = cx; g.add(m); });
    });

    // cylinder head with pent-roof chambers (profile in x–y, extruded behind the cut plane)
    const hp = [[xa, yTop]];
    xs.forEach(cx => {
      hp.push([cx - R, yTop], [cx - R * 0.9, yTop + 0.02], [cx - R * 0.5, yTop + 0.055], [cx, yTop + 0.07],
        [cx + R * 0.5, yTop + 0.055], [cx + R * 0.9, yTop + 0.02], [cx + R, yTop]);
    });
    hp.push([xb, yTop], [xb, yTop + headH], [xa, yTop + headH]);
    const hShape = new THREE.Shape(hp.map(q => V2(q[0], q[1])));
    const depth = cut ? W2 : 2 * W2;
    const hGeo = new THREE.ExtrudeGeometry(hShape, { depth, bevelEnabled: false });
    hGeo.translate(0, 0, -W2);
    g.add(new THREE.Mesh(hGeo, blockMat));
    if (cut) {
      const cap = new THREE.Mesh(new THREE.ShapeGeometry(hShape), mm.section);
      cap.position.z = 0.003;
      g.add(cap);
      // coolant passages in the head section
      const passage = (x0, y0, w, h) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), water);
        m.position.set(x0, y0, 0.006);
        g.add(m);
      };
      xs.forEach(cx => {
        passage(cx - R * 0.78, yTop + 0.24, 0.10, 0.18);
        passage(cx + R * 0.78, yTop + 0.24, 0.10, 0.18);
      });
      passage((xa + xb) / 2, yTop + headH - 0.11, xb - xa - 0.16, 0.06);
      // transfer holes block → head
      xs.forEach(cx => { passage(cx - (rL + rJ) / 2, yTop + 0.02, (rJ - rL) * 0.7, 0.05); passage(cx + (rL + rJ) / 2, yTop + 0.02, (rJ - rL) * 0.7, 0.05); });
    }

    // rocker cover
    const cH = o.coverH || 0.40, ct = 0.035, c0 = yTop + headH;
    if (cut) {
      const cp = [[0, c0], [W2 - 0.04, c0], [W2 - 0.04, c0 + cH - 0.08], [W2 - 0.12, c0 + cH], [0, c0 + cH], [0, c0 + cH - ct],
        [W2 - 0.14, c0 + cH - ct], [W2 - 0.04 - ct, c0 + cH - 0.09], [W2 - 0.04 - ct, c0], [0, c0]];
      g.add(mech.extrudeX(cp.slice(0, -1), xa + 0.04, xb - 0.04, mm.castDark));
    } else {
      const cv = new THREE.Mesh(new THREE.BoxGeometry(xb - xa - 0.08, cH, 2 * (W2 - 0.04)), mm.castDark);
      cv.position.set((xa + xb) / 2, c0 + cH / 2, 0);
      g.add(cv);
    }
    // coolant outlet pipe along the back of the head with hose to the front
    const pipeZ = -(W2 + 0.09);
    const pipe = mech.cylX(0.06, xb - xa - 0.2, mm.steel, 20);
    pipe.position.set((xa + xb) / 2, yTop + headH * 0.55, pipeZ);
    g.add(pipe);
    xs.forEach(cx => {
      const st = mech.cylZ(0.04, 0.12, mm.steel, 14);
      st.position.set(cx, yTop + headH * 0.55, -(W2 + 0.04));
      g.add(st);
    });
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(xb - 0.1, yTop + headH * 0.55, pipeZ),
      new THREE.Vector3(xb + 0.18, yTop + headH * 0.5, pipeZ + 0.05),
      new THREE.Vector3(xb + 0.26, yTop + 0.1, pipeZ + 0.2),
      new THREE.Vector3(xb + 0.22, yDeck + 0.15, -0.35)
    ]), 30, 0.055, 12, false), mm.blackPaint);
    g.add(hose);
    g.userData = { W2, rJ, rL };
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Involute spur gear (axis = Z)                                      */
  /* ------------------------------------------------------------------ */
  mech.gear = function (z, m, width, opts) {
    opts = opts || {};
    const mm = M();
    const alpha = 20 * DEG;
    const rp = (z * m) / 2, rb = rp * Math.cos(alpha), ra = rp + m, rf = rp - 1.25 * m;
    const inv = a => Math.tan(a) - a;
    const half = Math.PI / (2 * z) - (opts.backlash || 0.012) / z;
    const invP = inv(alpha);
    const rStart = Math.max(rb, rf);
    const N = 9;
    const flank = [];
    for (let i = 0; i <= N; i++) {
      const r = rStart + (ra - rStart) * (i / N);
      const ar = Math.acos(Math.min(1, rb / r));
      flank.push([r, half + invP - inv(ar)]);
    }
    const broken = opts.brokenIndex;
    const pts = [];
    const step = TAU / z;
    for (let k = 0; k < z; k++) {
      const c = k * step;
      const isBroken = k === broken;
      const fl = isBroken ? flank.filter(f => f[0] <= rp - 0.15 * m) : flank;
      // root fillet from previous gap centre
      const gapA = c - step / 2;
      pts.push([rf * Math.cos(gapA), rf * Math.sin(gapA)]);
      const baseAng = c - flank[0][1];
      if (rf < rb) pts.push([rf * Math.cos(baseAng - 0.02 * step), rf * Math.sin(baseAng - 0.02 * step)]);
      for (const f of fl) pts.push([f[0] * Math.cos(c - f[1]), f[0] * Math.sin(c - f[1])]);
      if (isBroken) {
        const rt = fl[fl.length - 1][0];
        const a1 = fl[fl.length - 1][1];
        pts.push([(rt - 0.18 * m) * Math.cos(c - a1 * 0.3), (rt - 0.18 * m) * Math.sin(c - a1 * 0.3)]);
        pts.push([(rt + 0.05 * m) * Math.cos(c + a1 * 0.2), (rt + 0.05 * m) * Math.sin(c + a1 * 0.2)]);
      } else {
        const aTip = flank[N][1];
        for (let j = 1; j < 4; j++) { const a = c - aTip + (2 * aTip * j) / 4; pts.push([ra * Math.cos(a), ra * Math.sin(a)]); }
      }
      for (let i = fl.length - 1; i >= 0; i--) pts.push([fl[i][0] * Math.cos(c + fl[i][1]), fl[i][0] * Math.sin(c + fl[i][1])]);
      if (rf < rb) pts.push([rf * Math.cos(c + flank[0][1] + 0.02 * step), rf * Math.sin(c + flank[0][1] + 0.02 * step)]);
    }
    const shape = new THREE.Shape(pts.map(p => V2(p[0], p[1])));
    const g = new THREE.Group();
    const mat = opts.material || mm.gearPinion;
    const rRimIn = rf - 1.8 * m;
    const rHub = Math.max(opts.boreR ? opts.boreR * 1.9 : 0.12, rp * 0.28);
    const boreR = opts.boreR || Math.max(0.07, rp * 0.16);
    const bevel = Math.min(0.012, m * 0.12);
    const ext = (s, d) => {
      const ge = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 24 });
      ge.translate(0, 0, -d / 2);
      return ge;
    };
    if (rRimIn > rHub * 1.45) {
      shape.holes.push(circlePath(0, 0, rRimIn, true));
      g.add(new THREE.Mesh(ext(shape, width - 2 * bevel), mat));
      const web = new THREE.Shape(); web.absarc(0, 0, rRimIn + 0.01, 0, TAU, false);
      web.holes.push(circlePath(0, 0, rHub - 0.01, true));
      const nh = opts.holes !== undefined ? opts.holes : 6;
      const rr = (rRimIn + rHub) / 2, hr = Math.min((rRimIn - rHub) * 0.32, rr * Math.sin(Math.PI / nh) * 0.62);
      for (let h = 0; h < nh; h++) web.holes.push(circlePath(Math.cos((h * TAU) / nh) * rr, Math.sin((h * TAU) / nh) * rr, hr, true));
      g.add(new THREE.Mesh(ext(web, width * 0.34), mat));
      const hub = new THREE.Shape(); hub.absarc(0, 0, rHub, 0, TAU, false); hub.holes.push(circlePath(0, 0, boreR, true));
      g.add(new THREE.Mesh(ext(hub, width * 1.12), mat));
    } else {
      shape.holes.push(circlePath(0, 0, boreR, true));
      g.add(new THREE.Mesh(ext(shape, width - 2 * bevel), mat));
    }
    // keyway marker so rotation is readable
    const key = new THREE.Mesh(new THREE.BoxGeometry(boreR * 0.5, boreR * 0.5, width * 1.14), mm.blackPaint);
    key.position.y = boreR * 0.95;
    g.add(key);
    if (broken !== undefined && broken >= 0) {
      const c = broken * step;
      const crack = new THREE.Mesh(new THREE.BoxGeometry(m * 0.55, m * 0.07, width * 1.02), mm.faultRed);
      crack.position.set(Math.cos(c) * (rp - 0.2 * m), Math.sin(c) * (rp - 0.2 * m), 0);
      crack.rotation.z = c + Math.PI / 2;
      g.add(crack);
    }
    g.userData = { rp, ra, rf, z, m };
    return g;
  };
  /** Rotation offset so gear 2 (at +X of gear 1) meshes with gear 1 at angle 0 */
  mech.meshPhase = function (z2) { return Math.PI - Math.PI / z2; };


  /* ------------------------------------------------------------------ */
  /*  Three spur-gear reduction: crank gear → idler → propeller gear     */
  /*  Local frame: gear axes = Z, crank gear at origin, prop gear at     */
  /*  (0, d); the idler sits beside the line (dog-leg layout).           */
  /* ------------------------------------------------------------------ */
  mech.gearTrain3 = function (o) {
    o = o || {};
    const mm = M();
    const z = o.z || [29, 31, 49];
    const m = o.m || 0.04, w = o.width || 0.3;
    const a12 = (m * (z[0] + z[1])) / 2, a23 = (m * (z[1] + z[2])) / 2;
    // collinear: all three centres on one straight line (crank — idler — propeller)
    const d = o.collinear ? (a12 + a23) : (o.d || 0.82 * (a12 + a23));
    const h = (a12 * a12 - a23 * a23 + d * d) / (2 * d);
    const e = Math.sqrt(Math.max(0, a12 * a12 - h * h)) * (o.side || 1);
    const C = [new THREE.Vector2(0, 0), new THREE.Vector2(e, h), new THREE.Vector2(0, d)];
    const br = o.broken || {};
    const mats = o.mats || [mm.gearPinion, mm.steel, mm.gearBull];
    const gears = z.map((zz, i) => {
      const g = mech.gear(zz, m, w, { material: mats[i], holes: i === 1 ? 0 : (i === 0 ? 5 : 6), boreR: o.boreR ? o.boreR[i] : [0.1, 0.08, 0.14][i], brokenIndex: br[i] !== undefined ? br[i] : -1 });
      g.position.set(C[i].x, C[i].y, 0);
      return g;
    });
    const g = new THREE.Group();
    gears.forEach(x => g.add(x));
    // tooth phasing: a tooth of A facing B meets a gap of B facing A
    const pitch = zz => TAU / zz;
    const dir = (A, B) => Math.atan2(B.y - A.y, B.x - A.x);
    const frac = v => v - Math.floor(v);
    const ph0 = [0, 0, 0];
    const pA = frac((dir(C[0], C[1]) - ph0[0]) / pitch(z[0]));
    ph0[1] = dir(C[1], C[0]) - (pA + 0.5) * pitch(z[1]);
    const pB = frac((dir(C[1], C[2]) - ph0[1]) / pitch(z[1]));
    ph0[2] = dir(C[2], C[1]) - (pB + 0.5) * pitch(z[2]);
    const ratio = z[2] / z[0];
    /** theta = crank angle; lag = optional backlash angles [idler, prop]; returns prop angle */
    function update(theta, lag) {
      lag = lag || [0, 0];
      gears[0].rotation.z = ph0[0] + theta;
      gears[1].rotation.z = ph0[1] - (theta * z[0]) / z[1] + lag[0];
      gears[2].rotation.z = ph0[2] + (theta * z[0]) / z[2] + lag[1];
      return (theta * z[0]) / z[2];
    }
    // housing outline = convex hull of the three tip circles + clearance
    function hull(clear) {
      const pts = [];
      gears.forEach((gg, i) => { const r = gg.userData.ra + clear; for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU; pts.push([C[i].x + r * Math.cos(a), C[i].y + r * Math.sin(a)]); } });
      pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const cross = (O, A, B) => (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]);
      const lo = [], up = [];
      for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    const hw = w / 2 + 0.14;
    if (o.housing === 'closed') {
      const sh = new THREE.Shape(hull(0.12).map(q => V2(q[0], q[1])));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 2 * hw, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      geo.translate(0, 0, -hw);
      g.add(new THREE.Mesh(geo, o.housingMat || mm.castAlu));
      // bearing bosses on both faces
      C.forEach((c, i) => {
        for (const sz of [-1, 1]) {
          const b = mech.cylZ([0.2, 0.15, 0.26][i] * (m / 0.04), 0.08, o.housingMat || mm.castAlu, 32);
          b.position.set(c.x, c.y, sz * (hw + 0.06));
          g.add(b);
        }
      });
    } else if (o.housing === 'rear') {
      const sh = new THREE.Shape(hull(0.14).map(q => V2(q[0], q[1])));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      geo.translate(0, 0, -hw - 0.35);
      g.add(new THREE.Mesh(geo, o.housingMat || mm.castDark));
      C.forEach((c, i) => {
        const rr = [0.22, 0.16, 0.3][i] * (m / 0.05);
        const boss = mech.cylZ(rr, 0.28, mm.castAlu, 40); boss.position.set(c.x, c.y, -hw - 0.18);
        const race = mech.cylZ(rr * 0.72, 0.30, mm.steel, 40); race.position.set(c.x, c.y, -hw - 0.18);
        const shaft = mech.cylZ([0.1, 0.08, 0.14][i] * (m / 0.05) * 1.05, w + 0.7, i === 1 ? mm.journal : mm.steel, 32); shaft.position.set(c.x, c.y, -0.1);
        g.add(boss, race, shaft);
      });
    }
    // rolling-element bearings on both sides of the crank and idler gears (as in the real unit)
    if (o.bearings) {
      [0, 1].forEach(i => {
        const rp = gears[i].userData.rp;
        const rO = rp * (i === 0 ? 0.70 : 0.66), rI = rp * 0.36, bw = w * 0.62;
        for (const sz of [-1, 1]) {
          const bg = new THREE.Group();
          bg.position.set(C[i].x, C[i].y, sz * (w / 2 + bw / 2 + 0.015));
          const outer = mech.lathe([V2(rO * 0.80, -bw / 2), V2(rO - 0.012, -bw / 2), V2(rO, -bw / 2 + 0.012), V2(rO, bw / 2 - 0.012), V2(rO - 0.012, bw / 2), V2(rO * 0.80, bw / 2)], { mat: mm.steel, segs: 64, smooth: 0 });
          const inner = mech.lathe([V2(rI, -bw / 2), V2(rI + (rO - rI) * 0.30, -bw / 2), V2(rI + (rO - rI) * 0.30, bw / 2), V2(rI, bw / 2)], { mat: mm.journal, segs: 64, smooth: 0 });
          const seal = mech.lathe([V2(rI + (rO - rI) * 0.30, 0), V2(rO * 0.80, 0)], { mat: mm.sealBlue || mm.anodizedCyan, segs: 64, smooth: 0 });
          seal.position.z = sz * (bw / 2 - 0.004);
          outer.rotation.x = inner.rotation.x = seal.rotation.x = Math.PI / 2;
          bg.add(outer, inner, seal);
          g.add(bg);
        }
      });
    }
    return { group: g, gears, centers: C, update, ratio, d, a12, a23, hw, z };
  };

  /* ------------------------------------------------------------------ */
  /*  Deep-groove ball bearing (axis = Z) with true rolling kinematics   */
  /* ------------------------------------------------------------------ */
  mech.ballBearing = function (o) {
    const mm = M();
    const Rp = o.rPitch, rBall = o.rBall, w = o.width, nb = o.n;
    const rg = rBall * 1.04, ch = Math.min(0.03, w * 0.05);
    const g = new THREE.Group();
    // inner race (groove on OD)
    const rBore = o.rBore, rShI = Rp - rBall * 0.62;
    const bI = Math.acos(Math.min(0.999, (Rp - rShI) / rg));
    const PI_ = [V2(rBore, -w / 2), V2(rShI - ch, -w / 2), V2(rShI, -w / 2 + ch), V2(rShI, -rg * Math.sin(bI))];
    for (let i = 1; i < 18; i++) { const a = Math.PI + bI - (2 * bI * i) / 18; PI_.push(V2(Rp + rg * Math.cos(a), rg * Math.sin(a))); }
    PI_.push(V2(rShI, rg * Math.sin(bI)), V2(rShI, w / 2 - ch), V2(rShI - ch, w / 2), V2(rBore, w / 2), V2(rBore, -w / 2));
    const half = !!o.halfCut;
    if (half) {
      PI_.length = 0;
      PI_.push(V2(rBore, -w / 2), V2(rShI - ch, -w / 2), V2(rShI, -w / 2 + ch), V2(rShI, -rg * Math.sin(bI)));
      for (let i = 1; i <= 10; i++) { const a = Math.PI + bI - (bI * i) / 10; PI_.push(V2(Rp + rg * Math.cos(a), rg * Math.sin(a))); }
      PI_.push(V2(rBore, 0), V2(rBore, -w / 2));
    }
    const inner = mech.lathe(PI_, { mat: o.innerMat || mm.steel, segs: 72, smooth: 40 });
    inner.rotation.x = Math.PI / 2;
    // outer race (groove on ID), optional cut-away sector
    const rOut = o.rOuter, rShO = Rp + rBall * 0.62;
    const bO = Math.acos(Math.min(0.999, (rShO - Rp) / rg));
    const PO = [V2(rOut, -w / 2), V2(rShO + ch, -w / 2), V2(rShO, -w / 2 + ch), V2(rShO, -rg * Math.sin(bO))];
    for (let i = 1; i < 18; i++) { const a = -bO + (2 * bO * i) / 18; PO.push(V2(Rp + rg * Math.cos(a), rg * Math.sin(a))); }
    PO.push(V2(rShO, rg * Math.sin(bO)), V2(rShO, w / 2 - ch), V2(rShO + ch, w / 2), V2(rOut, w / 2), V2(rOut, -w / 2));
    if (half) {
      PO.length = 0;
      PO.push(V2(rOut, -w / 2), V2(rShO + ch, -w / 2), V2(rShO, -w / 2 + ch), V2(rShO, -rg * Math.sin(bO)));
      for (let i = 1; i <= 10; i++) { const a = -bO + (bO * i) / 10; PO.push(V2(Rp + rg * Math.cos(a), rg * Math.sin(a))); }
      PO.push(V2(rOut, 0), V2(rOut, -w / 2));
    }
    const cutA = o.cutSector || 0;
    const outer = mech.lathe(PO, { mat: o.outerMat || mm.darkSteel, segs: 72, smooth: 40, phiStart: cutA ? cutA : 0, phiLen: TAU - cutA, capMat: cutA ? mm.section : null });
    outer.rotation.x = Math.PI / 2;
    outer.rotation.y = o.cutRot || 0;
    g.add(outer);

    const innerGrp = new THREE.Group();
    innerGrp.add(inner);
    g.add(innerGrp);
    if (half) {
      // red section faces on the cut plane (z = 0)
      const capI = new THREE.Mesh(new THREE.RingGeometry(rBore, Rp - rg, 72, 1), mm.section);
      const capO = new THREE.Mesh(new THREE.RingGeometry(Rp + rg, rOut, 72, 1), mm.section);
      capI.position.z = capO.position.z = 0.001;
      innerGrp.add(capI);
      g.add(capO);
    }

    // balls with a painted meridian stripe (so the BSF spin is visible)
    const sg = new THREE.SphereGeometry(rBall, 36, 28);
    const cols = [];
    const pa = sg.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i) / rBall, y = pa.getY(i) / rBall;
      const stripe = Math.abs(x) < 0.16 && y > -0.2;
      cols.push(stripe ? 0.18 : 1, stripe ? 0.2 : 1, stripe ? 0.24 : 1);
    }
    sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    sg.rotateX(Math.PI / 2); // stripe meridian contains the bearing axis
    const cageGrp = new THREE.Group();
    const balls = [];
    for (let b = 0; b < nb; b++) {
      const a = (b * TAU) / nb;
      const ball = new THREE.Mesh(sg, o.ballMat ? o.ballMat(b) : mm.ballMarked);
      ball.position.set(Math.cos(a) * Rp, Math.sin(a) * Rp, 0);
      cageGrp.add(ball);
      balls.push(ball);
    }
    // two-piece pressed cage: rings either side + bridges between pockets
    const cageMat = o.cageMat || mm.brass;
    for (const s of (half ? [-1] : [-1, 1])) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Rp, rBall * 0.12, 8, 96), cageMat);
      ring.scale.z = 0.6;
      ring.position.z = s * rBall * 0.92;
      cageGrp.add(ring);
    }
    for (let b = 0; b < nb; b++) {
      const a = ((b + 0.5) * TAU) / nb;
      const br = new THREE.Mesh(new THREE.BoxGeometry(rBall * 0.26, rBall * 0.34, half ? rBall * 1.0 : rBall * 1.9), cageMat);
      br.position.set(Math.cos(a) * Rp, Math.sin(a) * Rp, half ? -rBall * 0.5 : 0);
      br.rotation.z = a;
      cageGrp.add(br);
      const rv = new THREE.Mesh(new THREE.CylinderGeometry(rBall * 0.09, rBall * 0.09, half ? rBall * 1.1 : rBall * 2.1, 8), mm.chrome);
      rv.rotation.x = Math.PI / 2;
      rv.position.copy(br.position);
      cageGrp.add(rv);
    }
    g.add(cageGrp);

    const dOverD = rBall / Rp;
    function update(shaftAng) {
      innerGrp.rotation.z = shaftAng;
      const cageAng = shaftAng * 0.5 * (1 - dOverD);
      cageGrp.rotation.z = cageAng;
      const spin = -cageAng * (Rp / rBall + 1);
      for (const b of balls) b.rotation.z = spin;
      return cageAng;
    }
    return { group: g, innerGrp, cageGrp, balls, update, dOverD, rShI, rShO };
  };

  /* ------------------------------------------------------------------ */
  /*  Propeller blade (span +Y, chord X, thickness Z), constant pitch    */
  /* ------------------------------------------------------------------ */
  mech.propBlade = function (len, o) {
    o = o || {};
    const mm = M();
    const g = new THREE.Group();
    const r0 = o.hubR || 0.38;
    const pitch = o.pitch || len * 1.9;
    const ST = 36, PP = 28;
    const pos = [], col = [], idx = [];
    const black = new THREE.Color(o.color || 0x07090c), yellow = new THREE.Color(0xf5c518), white = new THREE.Color(0xe9edf2), metal = new THREE.Color(0x9aa5b1);
    for (let s = 0; s <= ST; s++) {
      const u = s / ST;
      const y = 0.18 + u * (len - 0.18);
      const r = r0 + y;
      const shank = mech.smooth((u - 0.03) / 0.14);
      const chordA = 0.24 + 0.36 * Math.sin(Math.pow(Math.min(1, u * 1.05), 0.55) * Math.PI * 0.92);
      const chord = (1 - shank) * 0.15 + shank * chordA * (1 - 0.45 * Math.pow(u, 4));
      const tc = (1 - shank) * 1.0 + shank * (0.20 - 0.12 * u);
      const beta = (1 - shank) * 0.95 + shank * Math.atan(pitch / (TAU * r));
      const cb = Math.cos(beta), sb = Math.sin(beta);
      const tipRound = u > 0.94 ? Math.sqrt(Math.max(0.05, 1 - Math.pow((u - 0.94) / 0.062, 2))) : 1;
      for (let p = 0; p < PP; p++) {
        const a = (p / PP) * TAU;
        // Clark-Y-like section blended with round shank
        const xc = 0.5 * (1 - Math.cos(a));         // 0 (LE) .. 1 (TE) .. 0
        const upper = a < Math.PI;
        const yt = 5 * 0.12 * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1036 * xc ** 4) / 0.12;
        const camber = 0.35 * (1 - (2 * xc - 1) ** 2);
        let lx = (xc - 0.32) * chord * tipRound;
        let lz = (upper ? (yt + camber * 0.3) : (-yt * 0.55 + camber * 0.3)) * tc * chord * tipRound;
        if (shank < 1) {
          const ca = Math.cos(a + Math.PI), sa = Math.sin(a + Math.PI);
          lx = lx * shank + ca * 0.075 * (1 - shank);
          lz = lz * shank + sa * 0.075 * (1 - shank);
        }
        pos.push(lx * cb - lz * sb, y, lx * sb + lz * cb);
        let c = black;
        if (u > 0.93) c = yellow; else if (u > 0.905) c = white;
        else if (u > 0.25 && xc < 0.06) c = metal;
        col.push(c.r, c.g, c.b);
      }
    }
    for (let s = 0; s < ST; s++) {
      for (let p = 0; p < PP; p++) {
        const q = (p + 1) % PP;
        const a = s * PP + p, b = s * PP + q, c = (s + 1) * PP + q, d = (s + 1) * PP + p;
        idx.push(a, b, c, a, c, d);
      }
    }
    // tip cap
    const tipC = pos.length / 3;
    let cx = 0, cz = 0;
    for (let p = 0; p < PP; p++) { cx += pos[(ST * PP + p) * 3]; cz += pos[(ST * PP + p) * 3 + 2]; }
    pos.push(cx / PP, len + 0.005, cz / PP); col.push(yellow.r, yellow.g, yellow.b);
    for (let p = 0; p < PP; p++) idx.push(ST * PP + p, ST * PP + ((p + 1) % PP), tipC);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const blade = new THREE.Mesh(geo, mm.propBlade);
    g.add(blade);
    // root ferrule & clamp
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.26, 24), mm.steel);
    fer.position.y = 0.10;
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 24), mm.darkSteel);
    clamp.position.y = 0.02;
    g.add(fer, clamp);
    return g;
  };

  /** Ogive spinner along +X, base at x = 0 */
  mech.spinner = function (R, Lz, mat) {
    const P = [V2(0, 0)];
    P.push(V2(R * 0.98, 0));
    for (let i = 0; i <= 20; i++) {
      const s = i / 20;
      P.push(V2(R * Math.pow(1 - s * s, 0.62), s * Lz));
    }
    const sp = mech.lathe(P, { mat: mat || M().aluminum, segs: 56, smooth: 40 });
    sp.rotation.z = -Math.PI / 2;
    return sp;
  };

  /** Complete propeller: axis X, blades rotate about X; returns {group, blades, arms} */
  mech.propeller = function (o) {
    const mm = M();
    const g = new THREE.Group();
    const nb = o.n || 3, len = o.len || 2.2, hubR = o.hubR || 0.42;
    const hub = mech.cylX(hubR, 0.40, mm.darkSteel, 40);
    hub.position.x = 0;
    const bulk = mech.cylX(hubR * 1.03, 0.04, mm.aluminum, 40);
    bulk.position.x = 0.22;
    const sp = mech.spinner(hubR * 1.03, o.spinnerLen || hubR * 2.4, mm.aluminum);
    sp.position.x = 0.24;
    g.add(hub, bulk, sp);
    const arms = [], blades = [];
    for (let b = 0; b < nb; b++) {
      const arm = new THREE.Group();
      arm.rotation.x = (b * TAU) / nb;
      const pitchG = new THREE.Group(); // blade pitch-change axis (span = Y)
      pitchG.position.y = hubR * 0.80;
      const blade = mech.propBlade(len, { hubR: hubR * 0.8, pitch: o.pitch });
      blade.rotation.y = Math.PI / 2;
      pitchG.add(blade);
      arm.add(pitchG);
      g.add(arm);
      arms.push(arm);
      blades.push(pitchG);
    }
    for (let b = 0; b < 6; b++) {
      const bolt = mech.bolt(0.022, 0, mm.chrome);
      bolt.rotation.z = Math.PI / 2;
      const a = (b * TAU) / 6 + 0.3;
      bolt.position.set(-0.2, Math.cos(a) * hubR * 0.6, Math.sin(a) * hubR * 0.6);
      bolt.rotation.z = -Math.PI / 2;
      g.add(bolt);
    }
    return { group: g, arms, blades };
  };

  /* ------------------------------------------------------------------ */
  /*  Thin swept blade surface (closed solid) for radial wheels          */
  /*  fn(s, k) -> [r, z, theta]                                          */
  /* ------------------------------------------------------------------ */
  function thinBlade(fn, ns, nk, thick) {
    const pos = [], idx = [];
    const grid = (side) => {
      const base = pos.length / 3;
      for (let i = 0; i <= ns; i++) {
        for (let j = 0; j <= nk; j++) {
          const [r, zz, th] = fn(i / ns, j / nk);
          const dth = (side * thick * 0.5) / Math.max(0.05, r);
          pos.push(r * Math.cos(th + dth), r * Math.sin(th + dth), zz);
        }
      }
      return base;
    };
    const A = grid(1), B = grid(-1);
    const id = (base, i, j) => base + i * (nk + 1) + j;
    for (let i = 0; i < ns; i++) {
      for (let j = 0; j < nk; j++) {
        idx.push(id(A, i, j), id(A, i + 1, j), id(A, i + 1, j + 1), id(A, i, j), id(A, i + 1, j + 1), id(A, i, j + 1));
        idx.push(id(B, i, j), id(B, i + 1, j + 1), id(B, i + 1, j), id(B, i, j), id(B, i, j + 1), id(B, i + 1, j + 1));
      }
    }
    for (let i = 0; i < ns; i++) { // tip edge j = nk
      idx.push(id(A, i, nk), id(B, i, nk), id(B, i + 1, nk), id(A, i, nk), id(B, i + 1, nk), id(A, i + 1, nk));
    }
    for (const i of [0, ns]) {
      for (let j = 0; j < nk; j++) idx.push(id(A, i, j), id(B, i, j), id(B, i, j + 1), id(A, i, j), id(B, i, j + 1), id(A, i, j + 1));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Centrifugal compressor / radial turbine wheel (axis = Z, inducer toward +Z)
   * with full + splitter blades swept along the hub meridian.
   */
  mech.radialWheel = function (R, nBlades, o) {
    o = o || {};
    const mm = M();
    const g = new THREE.Group();
    const Lz = o.length || R * 0.85;
    const r0 = R * 0.22, rt = R * (o.inducerTip || 0.64), bExit = R * (o.exitWidth || 0.12);
    const hub = (s) => { const p = s * Math.PI / 2; return [r0 + (R - r0) * (1 - Math.cos(p)), Lz * (1 - Math.sin(p))]; };
    const shr = (s) => { const p = s * Math.PI / 2; return [rt + (R - rt) * (1 - Math.cos(p)), bExit + (Lz - bExit) * (1 - Math.sin(p))]; };
    const HP = [V2(0, Lz + 0.02)];
    for (let i = 0; i <= 24; i++) { const [r, zz] = hub(i / 24); HP.push(V2(r, zz)); }
    HP.push(V2(R, -0.03)); HP.push(V2(R * 0.55, -0.08)); HP.push(V2(0, -0.08));
    const hubM = mech.lathe(HP, { mat: o.mat || mm.titanium, segs: 64, smooth: 30 });
    hubM.rotation.x = Math.PI / 2;
    g.add(hubM);
    const wrap = o.wrap !== undefined ? o.wrap : 1.05;
    const back = o.backsweep !== undefined ? o.backsweep : -0.35;
    const thick = o.thick || R * 0.022;
    for (let b = 0; b < nBlades; b++) {
      const splitter = o.splitters && (b % 2 === 1);
      const th0 = (b * TAU) / nBlades;
      const sStart = splitter ? 0.42 : 0;
      const geo = thinBlade((s, k) => {
        const ss = sStart + s * (1 - sStart);
        const h = hub(ss), sh = shr(ss);
        const r = h[0] + (sh[0] - h[0]) * k;
        const zz = h[1] + (sh[1] - h[1]) * k;
        const th = th0 + wrap * Math.pow(1 - ss, 2) * (1 + 0.35 * k) + back * ss * ss;
        return [r, zz, th];
      }, 26, 6, thick);
      g.add(new THREE.Mesh(geo, o.mat || mm.titanium));
    }
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(r0 * 0.75, r0 * 0.75, r0 * 0.7, 6), mm.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = Lz + 0.05;
    g.add(nut);
    g.userData = { R, Lz };
    return g;
  };

  /** Spiral volute (scroll) around Z; keeps the rear half of each section */
  mech.volute = function (o) {
    const mm = M();
    const Rb = o.R, rc0 = o.r0, rc1 = o.r1, z0 = o.z || 0, NA = 72, NS = 22;
    const pos = [], idx = [];
    const span = TAU * 0.94;
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * span;
      const rc = rc0 + (rc1 - rc0) * (i / NA);
      const Rc = Rb + rc;
      for (let j = 0; j <= NS; j++) {
        const q = -Math.PI * 0.15 + (j / NS) * (o.keep || Math.PI * 1.15);
        const rr = Rc + rc * Math.cos(q);
        const zz = z0 - rc * Math.sin(q);
        pos.push(rr * Math.cos(a), rr * Math.sin(a), zz);
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) {
      const a = i * (NS + 1) + j, b = a + NS + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, o.mat || mm.castAlu));
    // discharge pipe tangent to the scroll end
    const aEnd = span;
    const rEnd = Rb + rc1;
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(rEnd * Math.cos(aEnd), rEnd * Math.sin(aEnd), z0),
      new THREE.Vector3(rEnd * Math.cos(aEnd) - Math.sin(aEnd) * 1.2, rEnd * Math.sin(aEnd) + Math.cos(aEnd) * 1.2, z0)
    );
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 4, rc1, 24, false), o.mat || mm.castAlu);
    g.add(pipe);
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Open belt drive in the XY plane (two pulleys) with moving ribs     */
  /* ------------------------------------------------------------------ */
  mech.beltDrive = function (o) {
    const mm = M();
    const c1 = new THREE.Vector2(o.c1[0], o.c1[1]), c2 = new THREE.Vector2(o.c2[0], o.c2[1]);
    const r1 = o.r1, r2 = o.r2, wid = o.width || 0.22, thick = o.thick || 0.05;
    const dvec = c2.clone().sub(c1), d = dvec.length(), phi = Math.atan2(dvec.y, dvec.x);
    const al = Math.acos((r1 - r2) / d);
    const segs = [
      { type: 'arc', c: c1, r: r1, a0: phi + al, a1: phi - al + TAU },
      { type: 'line', p0: c1.clone().add(V2(Math.cos(phi - al), Math.sin(phi - al)).multiplyScalar(r1)), p1: c2.clone().add(V2(Math.cos(phi - al), Math.sin(phi - al)).multiplyScalar(r2)) },
      { type: 'arc', c: c2, r: r2, a0: phi - al, a1: phi + al },
      { type: 'line', p0: c2.clone().add(V2(Math.cos(phi + al), Math.sin(phi + al)).multiplyScalar(r2)), p1: c1.clone().add(V2(Math.cos(phi + al), Math.sin(phi + al)).multiplyScalar(r1)) }
    ];
    let total = 0;
    segs.forEach(s => { s.len = s.type === 'arc' ? s.r * (s.a1 - s.a0) : s.p0.distanceTo(s.p1); s.start = total; total += s.len; });
    function sample(sv, flap) {
      sv = mech.wrap(sv, total);
      for (let k = 0; k < segs.length; k++) {
        const s = segs[k];
        if (sv <= s.start + s.len || k === segs.length - 1) {
          const u = Math.min(1, (sv - s.start) / s.len);
          if (s.type === 'arc') {
            const a = s.a0 + (s.a1 - s.a0) * u;
            const n = V2(Math.cos(a), Math.sin(a));
            return { p: s.c.clone().add(n.clone().multiplyScalar(s.r)), n, t: V2(-n.y, n.x) };
          }
          const t = s.p1.clone().sub(s.p0).normalize();
          const n = V2(t.y, -t.x);
          const p = s.p0.clone().lerp(s.p1, u);
          if (flap) p.add(n.clone().multiplyScalar(flap(k, u)));
          return { p, n, t };
        }
      }
    }
    const NP = 260;
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(NP * 4 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const idx = [];
    for (let i = 0; i < NP; i++) {
      const a = i * 4, b = ((i + 1) % NP) * 4;
      // inner, outer surfaces and two edges (vertex order: in-front, in-back, out-front, out-back)
      idx.push(a, b, b + 1, a, b + 1, a + 1);
      idx.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
      idx.push(a, a + 2, b + 2, a, b + 2, b);
      idx.push(a + 1, b + 1, b + 3, a + 1, b + 3, a + 3);
    }
    geo.setIndex(idx);
    const belt = new THREE.Mesh(geo, o.mat || mm.beltRubber);
    const g = new THREE.Group();
    g.add(belt);
    const nRib = Math.round(total / (o.ribPitch || 0.16));
    const ribGeo = new THREE.BoxGeometry(0.035, thick * 0.9, wid * 1.0);
    const ribs = [];
    for (let i = 0; i < nRib; i++) {
      const rib = new THREE.Mesh(ribGeo, o.ribMat || mm.blackPaint);
      g.add(rib);
      ribs.push(rib);
    }
    function update(travel, flap) {
      for (let i = 0; i < NP; i++) {
        const sp = sample((i / NP) * total, flap);
        const pi = sp.p, po = sp.p.clone().add(sp.n.clone().multiplyScalar(thick));
        const k = i * 12;
        posArr[k] = pi.x; posArr[k + 1] = pi.y; posArr[k + 2] = wid / 2;
        posArr[k + 3] = pi.x; posArr[k + 4] = pi.y; posArr[k + 5] = -wid / 2;
        posArr[k + 6] = po.x; posArr[k + 7] = po.y; posArr[k + 8] = wid / 2;
        posArr[k + 9] = po.x; posArr[k + 10] = po.y; posArr[k + 11] = -wid / 2;
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      for (let i = 0; i < nRib; i++) {
        const sp = sample(travel + (i * total) / nRib, flap);
        const p = sp.p.clone().add(sp.n.clone().multiplyScalar(o.ribsInside ? -thick * 0.35 : thick * 1.05));
        ribs[i].position.set(p.x, p.y, 0);
        ribs[i].rotation.z = Math.atan2(sp.t.y, sp.t.x);
      }
    }
    update(0, null);
    return { group: g, update, total, segs };
  };

  /** Toothed / grooved pulley (axis Z) */
  mech.pulley = function (r, wid, mat, o) {
    o = o || {};
    const mm = M();
    const g = new THREE.Group();
    const P = [V2(r * 0.80, -wid / 2 - 0.03), V2(r * 1.08, -wid / 2 - 0.03), V2(r * 1.08, -wid / 2), V2(r, -wid / 2 + 0.01), V2(r, wid / 2 - 0.01), V2(r * 1.08, wid / 2), V2(r * 1.08, wid / 2 + 0.03), V2(r * 0.80, wid / 2 + 0.03), V2(r * 0.80, -wid / 2 - 0.03)];
    const body = mech.lathe(P, { mat: mat || mm.steel, segs: 64, smooth: 0 });
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const spokes = o.spokes || 0;
    if (spokes) {
      for (let s = 0; s < spokes; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 0.85, r * 0.16, wid * 0.4), mat || mm.steel);
        const a = (s * TAU) / spokes;
        sp.position.set(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0);
        sp.rotation.z = a;
        g.add(sp);
      }
    } else {
      const disc = mech.cylZ(r * 0.98, wid * 0.35, mat || mm.steel, 48);
      g.add(disc);
    }
    const hub = mech.cylZ(r * 0.26, wid * 1.4, mm.darkSteel, 24);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, r * 0.55, wid * 1.12), o.markMat || mm.alertAmber);
    mark.position.y = r * 0.6;
    g.add(hub, mark);
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  Cam lobe (axis X): polar profile r = rb + L(phi), nose at +Y       */
  /* ------------------------------------------------------------------ */
  mech.camLift = function (phi, h, beta) {
    const a = Math.atan2(Math.sin(phi), Math.cos(phi));
    if (Math.abs(a) >= beta) return 0;
    const c = Math.cos((Math.PI * a) / (2 * beta));
    return h * c * c;
  };
  mech.camLobe = function (rb, h, beta, width, mat) {
    const pts = [];
    const N = 120;
    for (let i = 0; i < N; i++) {
      const phi = (i / N) * TAU;
      const r = rb + mech.camLift(phi, h, beta);
      pts.push(V2(-Math.sin(phi) * r, Math.cos(phi) * r));
    }
    const shape = new THREE.Shape(pts);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 4 });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(Math.PI / 2);
    return new THREE.Mesh(geo, mat || M().journal);
  };

  /* ------------------------------------------------------------------ */
  /*  Accelerometer (IEPE, stud mounted) — base on y = 0, axis +Y        */
  /* ------------------------------------------------------------------ */
  mech.accelerometer = function (scale, bodyMat) {
    const mm = M();
    const s = scale || 1;
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.11 * s, 0.07 * s, 6), mm.steel);
    base.position.y = 0.035 * s;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.09 * s, 0.17 * s, 24), bodyMat || mm.alertAmber);
    body.position.y = 0.155 * s;
    const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.045 * s, 0.07 * s, 14), mm.chrome);
    conn.position.y = 0.27 * s;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.30 * s, 0), new THREE.Vector3(0, 0.40 * s, 0.02 * s), new THREE.Vector3(0.12 * s, 0.46 * s, 0.06 * s), new THREE.Vector3(0.32 * s, 0.44 * s, 0.10 * s)
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.017 * s, 8, false), mm.rubber);
    g.add(base, body, conn, cable);
    g.userData.body = body;
    return g;
  };

  /* ------------------------------------------------------------------ */
  /*  PSRU reduction gearbox: pinion on crank nose, bull gear above,     */
  /*  cut-away cast housing. Gear axes along X.                          */
  /* ------------------------------------------------------------------ */
  mech.psru = function (o) {
    const mm = M();
    const g = new THREE.Group();
    const z1 = o.z1 || 17, z2 = o.z2 || 34, m = o.m || 0.068, w = o.width || 0.30;
    const a = (m * (z1 + z2)) / 2;
    const pin = mech.gear(z1, m, w, { material: mm.gearPinion, holes: 0, boreR: o.bore1 || 0.10, brokenIndex: o.brokenIndex });
    const bull = mech.gear(z2, m, w, { material: mm.gearBull, boreR: o.bore2 || 0.14 });
    const pinW = new THREE.Group(); pinW.rotation.y = Math.PI / 2; pinW.add(pin);
    const bullW = new THREE.Group(); bullW.rotation.y = Math.PI / 2; bullW.position.y = a; bullW.add(bull);
    g.add(pinW, bullW);
    const R1 = pin.userData.ra + 0.13, R2 = bull.userData.ra + 0.11, t = 0.05;
    const hw = w / 2 + 0.16;
    const outer = (dr) => {
      const p = [];
      arcPts(0, a, R2 - dr, Math.PI / 2, 0, 22).forEach(q => p.push(q));
      arcPts(0, 0, R1 - dr, 0, -Math.PI / 2, 14).forEach(q => p.push(q));
      return p;
    };
    if (o.cut !== false) {
      const band = outer(0).concat(outer(t).reverse());
      g.add(mech.extrudeX(band, -hw, hw, mm.castAlu));
      const rn1 = (o.bore1 || 0.10) * 1.9, rn2 = (o.bore2 || 0.14) * 1.7;
      const plate = outer(0);
      plate.push([0, -rn1]);
      arcPts(0, 0, rn1, -Math.PI / 2, Math.PI / 2, 12).slice(1).forEach(q => plate.push(q));
      plate.push([0, a - rn2]);
      arcPts(0, a, rn2, -Math.PI / 2, Math.PI / 2, 12).slice(1).forEach(q => plate.push(q));
      g.add(mech.extrudeX(plate, -hw - 0.06, -hw, mm.castAlu), mech.extrudeX(plate, hw, hw + 0.06, mm.castAlu));
      // bearing bosses (half rings) on the rear plate
      for (const [yc, rr] of [[0, rn1], [a, rn2]]) {
        const ring = [];
        arcPts(0, yc, rr * 1.35, -Math.PI / 2, Math.PI / 2, 14).forEach(q => ring.push(q));
        arcPts(0, yc, rr, Math.PI / 2, -Math.PI / 2, 14).forEach(q => ring.push(q));
        g.add(mech.extrudeX(ring, hw + 0.06, hw + 0.16, mm.castAlu));
      }
    } else {
      const shape = new THREE.Shape(outer(0).concat(outer(0).reverse().map(q => [-q[0], q[1]])).map(q => V2(q[0], q[1])));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 2 * hw + 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      geo.translate(0, 0, -(hw + 0.06));
      geo.rotateY(Math.PI / 2);
      g.add(new THREE.Mesh(geo, mm.castAlu));
    }
    function update(theta) {
      pin.rotation.z = theta + Math.PI / 2;
      bull.rotation.z = mech.meshPhase(z2) + Math.PI / 2 - (theta * z1) / z2;
      return -(theta * z1) / z2;
    }
    return { group: g, pinion: pin, bull, a, update, ratio: z2 / z1, R2, hw };
  };

  /* ------------------------------------------------------------------ */
  /*  Generic single-engine delta-wing fighter                           */
  /*  Body axes: nose +Z, canopy +Y, span X. Origin ≈ centre of gravity. */
  /* ------------------------------------------------------------------ */
  mech.jet = function () {
    const mm = M();
    const g = new THREE.Group();
    const body = mm.jetBody, dark = mm.jetDark;

    // Fuselage: lathe about Y, then turned so the nose points +Z; slightly flattened
    const FP = [[0, 2.48], [0.012, 2.42], [0.05, 2.28], [0.10, 2.05], [0.15, 1.78], [0.195, 1.45], [0.228, 1.1], [0.252, 0.7],
                [0.266, 0.2], [0.27, -0.4], [0.266, -1.0], [0.25, -1.45], [0.232, -1.82], [0.222, -1.98], [0, -1.98]];
    const fuse = mech.lathe(FP.map(q => V2(q[0], q[1])), { mat: body, segs: 48, smooth: 40 });
    fuse.rotation.x = Math.PI / 2;
    fuse.scale.set(1.08, 1, 0.94);
    g.add(fuse);
    // dark radome tip
    const radome = mech.lathe([[0, 2.48], [0.012, 2.42], [0.05, 2.28], [0.10, 2.05], [0.118, 1.95], [0, 1.95]].map(q => V2(q[0] * 1.012, q[1])), { mat: dark, segs: 40, smooth: 40 });
    radome.rotation.x = Math.PI / 2;
    g.add(radome);
    const pitot = mech.cylZ(0.008, 0.30, mm.chrome, 8, 0.004);
    pitot.position.z = 2.6;
    g.add(pitot);

    // Dorsal spine behind the canopy
    const spine = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.9, 8, 20), body);
    spine.rotation.x = Math.PI / 2;
    spine.scale.set(0.85, 1, 0.75);
    spine.position.set(0, 0.17, -0.25);
    g.add(spine);

    // Bubble canopy + seat/helmet
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 20), mm.canopyGold);
    canopy.scale.set(0.82, 0.86, 3.2);
    canopy.position.set(0, 0.23, 1.22);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 28, Math.PI), dark);
    frame.position.set(0, 0.2, 0.92);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), mm.ceramic);
    helmet.position.set(0, 0.3, 1.12);
    g.add(helmet, canopy, frame);

    // Ventral chin intake (rounded box) with a dark mouth
    const ir = new THREE.Shape();
    const iw = 0.17, ih = 0.11, rr = 0.06;
    ir.moveTo(-iw + rr, -ih); ir.lineTo(iw - rr, -ih); ir.quadraticCurveTo(iw, -ih, iw, -ih + rr);
    ir.lineTo(iw, ih); ir.lineTo(-iw, ih); ir.lineTo(-iw, -ih + rr); ir.quadraticCurveTo(-iw, -ih, -iw + rr, -ih);
    const ig = new THREE.ExtrudeGeometry(ir, { depth: 1.35, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 6 });
    ig.translate(0, 0, -0.5);
    const intake = new THREE.Mesh(ig, body);
    intake.position.set(0, -0.26, 0);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(iw * 1.8, ih * 1.6), new THREE.MeshBasicMaterial({ color: 0x05070a }));
    mouth.position.set(0, -0.26, 0.868);
    g.add(intake, mouth);

    // Thin wing / surface from a planform (x,z) with tapered thickness
    function surface(pl, th, mat, taperAxis, taperLen) {
      const sh = new THREE.Shape(pl.map(q => V2(q[0], q[1])));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: th * 0.45, bevelThickness: th * 0.45, bevelSegments: 2 });
      geo.translate(0, 0, -th / 2);
      geo.rotateX(Math.PI / 2); // shape y -> -z ... fix below
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        // after rotateX(+90°): (x, y, z) -> (x, -z, y)
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const k = 1 - 0.65 * Math.min(1, Math.abs(taperAxis === 'x' ? x : y) / taperLen);
        pos.setXYZ(i, x, y * k, z);
      }
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }
    // planform points are [x, z] (z toward nose)
    const wings = [];
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(side * 0.22, -0.04, 0);
      const pl = [[0, 0.45], [side * 1.48, -0.92], [side * 1.48, -1.22], [0, -1.30]];
      if (side < 0) pl.reverse();
      wg.add(surface(pl, 0.05, body, 'x', 1.6));
      // LERX blending forward into the fuselage
      const lx = [[0, 1.30], [side * 0.18, 0.75], [side * 0.36, 0.25], [0, 0.0]];
      if (side < 0) lx.reverse();
      wg.add(surface(lx, 0.03, body, 'x', 1));
      // wingtip rail + missile
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.7), dark);
      rail.position.set(side * 1.50, 0, -0.95);
      const ms = mech.cylZ(0.032, 0.82, mm.ceramic, 14);
      ms.position.set(side * 1.50, 0, -0.85);
      const mt = mech.cylZ(0.032, 0.11, dark, 14, 0.001);
      mt.position.set(side * 1.50, 0, -0.385);
      wg.add(rail, ms, mt);
      for (let k = 0; k < 4; k++) {
        const fn = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.12, 0.09), dark);
        fn.position.set(side * 1.50, 0, -1.2);
        fn.rotation.z = k * Math.PI / 4 + Math.PI / 4;
        wg.add(fn);
      }
      wg.userData.tip = new THREE.Vector3(side * 1.50, 0, -1.25);
      g.add(wg);
      wings.push(wg);

      // all-moving stabilators with slight anhedral
      const sg = new THREE.Group();
      sg.position.set(side * 0.22, -0.02, -1.55);
      sg.rotation.z = -side * 0.08;
      const sp = [[0, 0.12], [side * 0.86, -0.42], [side * 0.86, -0.62], [0, -0.55]];
      if (side < 0) sp.reverse();
      sg.add(surface(sp, 0.03, body, 'x', 1));
      g.add(sg);
      // ventral fins
      const vf = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.35), body);
      vf.position.set(side * 0.16, -0.28, -1.5);
      vf.rotation.z = side * 0.4;
      g.add(vf);
    }

    // Vertical tail (planform in z,y, extruded in x)
    const fsh = new THREE.Shape([V2(-0.95, 0), V2(-1.95, 0), V2(-2.2, 1.0), V2(-1.92, 1.0)].map(v => V2(v.x, v.y)));
    const fgeo = new THREE.ExtrudeGeometry(fsh, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    fgeo.translate(0, 0, -0.0175);
    fgeo.rotateY(-Math.PI / 2); // shape x -> z, extrusion -> x
    const fin = new THREE.Mesh(fgeo, body);
    fin.position.y = 0.2;
    g.add(fin);

    // Variable nozzle (petals) + afterburner glow
    const NP = [[0.215, -1.96], [0.205, -2.12], [0.18, -2.34], [0.168, -2.34], [0.19, -2.12], [0.198, -1.98]];
    const noz = mech.lathe(NP.map(q => V2(q[0], q[1])), { mat: mm.heatSteel || mm.darkSteel, segs: 24, smooth: 0 });
    noz.rotation.x = Math.PI / 2;
    g.add(noz);
    const flame = new THREE.Group();
    const fo = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.1, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    fo.rotation.x = -Math.PI / 2; fo.position.z = -0.55;
    const fc = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.62, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    fc.rotation.x = -Math.PI / 2; fc.position.z = -0.31;
    const diamonds = [];
    for (let k = 0; k < 3; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.06 - k * 0.012, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      d.scale.z = 1.8; d.position.z = -0.2 - k * 0.24;
      flame.add(d); diamonds.push(d);
    }
    flame.add(fo, fc);
    flame.position.z = -2.34;
    g.add(flame);

    g.userData = { leftWing: wings[0], rightWing: wings[1], flame, diamonds };
    return g;
  };
})(window);
