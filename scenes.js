'use strict';
/* 九齊科技簡報：25 個場景 */
(function () {
  const { THREE, V, M, GEO, lin, rng, clamp, lerp, ease, eout, stag, tint, D2R } = E;
  const PI = Math.PI;
  const C_ACC = E.PAL.acc;
  const smooth = t => t * t * (3 - 2 * t);
  const lerpC = (m, a, b, t) => { m.color.copy(a).lerp(b, t); };
  const WHITE = lin('#f3f1ed'), ACC = lin(C_ACC), TINT = lin('#f2d6cc'), GRAYC = lin('#cbc6be');

  /* ---------- 小模型 ---------- */
  function kettle(par, sc = 1) {
    const g = new THREE.Group(); par.add(g);
    const prof = [[0, 0], [0.95, 0], [1.05, 0.14], [1.0, 1.2], [0.74, 1.56], [0.3, 1.63], [0, 1.63]].map(p => new THREE.Vector2(p[0] * sc, p[1] * sc));
    E.mesh(new THREE.LatheGeometry(prof, 36), M.white, g);
    E.cyl(1.0 * sc, 1.0 * sc, 0.12 * sc, M.graphite, g, 0, 0, 0);
    const h = E.mesh(new THREE.TorusGeometry(0.55 * sc, 0.1 * sc, 10, 28, PI), M.graphite, g, -1.0 * sc, 0.85 * sc, 0);
    h.rotation.z = PI / 2;
    const sp = E.mesh(new THREE.CylinderGeometry(0.08 * sc, 0.16 * sc, 0.9 * sc, 14), M.white, g, 1.18 * sc, 1.05 * sc, 0);
    sp.rotation.z = -PI / 4;
    E.mesh(new THREE.SphereGeometry(0.16 * sc, 14, 10), M.graphite, g, 0, 1.68 * sc, 0);
    return g;
  }
  function pillbox(par) {
    const g = new THREE.Group(); par.add(g);
    E.rbox(3.4, 0.7, 1.5, M.white, g, 0, 0, 0, 0.25);
    for (let i = 0; i < 7; i++) E.rbox(0.42, 0.12, 1.2, i === 2 ? M.acc : M.gray, g, -1.38 + i * 0.46, 0.7, 0, 0.08);
    E.cyl(0.18, 0.18, 0.06, M.graphite, g, 1.45, 0.7, 0.55);
    return g;
  }
  function charger(par) {
    const g = new THREE.Group(); par.add(g);
    E.rbox(1.3, 1.5, 1.3, M.white, g, 0, 0, 0, 0.3);
    E.box(0.1, 0.6, 0.06, M.metal, g, -0.25, 1.5, 0); E.box(0.1, 0.6, 0.06, M.metal, g, 0.25, 1.5, 0);
    const cv = new THREE.CatmullRomCurve3([V(0.5, 0.4, 0.4), V(1.4, 0.15, 0.8), V(2.2, 0.1, 0.2), V(2.6, 0.12, -0.6)]);
    E.curveTube(cv, 0.07, M.graphite, g, 30, 8);
    E.rbox(0.9, 0.18, 1.6, M.graphite, g, 3.0, 0, -0.9, 0.1);
    return g;
  }
  function ev(par) {
    const g = new THREE.Group(); par.add(g);
    E.rbox(3.6, 0.8, 1.7, M.white, g, 0, 0.35, 0, 0.35);
    E.rbox(2.0, 0.65, 1.45, M.graphite, g, -0.25, 1.1, 0, 0.3);
    [[-1.15, 0.85], [1.15, 0.85], [-1.15, -0.85], [1.15, -0.85]].forEach(([x, z]) => {
      const w = E.mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 20), M.graphite, g, x, 0.38, z); w.rotation.x = PI / 2;
    });
    return g;
  }
  function teddy(par) {
    const g = new THREE.Group(); par.add(g);
    const m = M.dark;
    E.mesh(new THREE.SphereGeometry(0.75, 20, 14), m, g, 0, 0.75, 0);
    E.mesh(new THREE.SphereGeometry(0.52, 20, 14), m, g, 0, 1.75, 0);
    E.mesh(new THREE.SphereGeometry(0.2, 12, 10), m, g, -0.36, 2.15, 0);
    E.mesh(new THREE.SphereGeometry(0.2, 12, 10), m, g, 0.36, 2.15, 0);
    return g;
  }
  function factories(par, list, mat = M.white) {
    const im = E.inst(GEO.factory, mat, list.length, par);
    list.forEach((f, i) => E.setI(im, i, f[0], 0, f[1], f[2] || 1, f[3] || 0));
    im.instanceMatrix.needsUpdate = true;
    return im;
  }
  function soundRings(par, x, z, y = 0.6, n = 3) {
    const mat = new THREE.MeshBasicMaterial({ color: ACC.clone(), transparent: true, opacity: 0.6, depthWrite: false });
    const rs = [];
    for (let i = 0; i < n; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 48), mat.clone());
      r.rotation.x = PI / 2; r.position.set(x, y, z); par.add(r); rs.push(r);
    }
    return { rs, update(t, amp = 1) { rs.forEach((r, i) => { const p = ((t * 0.45 + i / n) % 1); const s = 1.4 + p * 3.2; r.scale.set(s, s, s); r.material.opacity = (1 - p) * 0.55 * amp; r.visible = amp > 0.01; }); } };
  }
  function flowDots(par, n, mat, r = 0.18) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), mat, n);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) E.setI(im, i, 0, -50, 0, 0.0001);
    par.add(im);
    return im;
  }
  const halfRing = (r, t, h, phiStart, phiLen, mat, par) => {
    const pts = [[r - t, 0], [r + t, 0], [r + t, h], [r - t, h], [r - t, 0]].map(p => new THREE.Vector2(p[0], p[1]));
    const m = E.mesh(new THREE.LatheGeometry(pts, 64, phiStart, phiLen), mat, par);
    return m;
  };
  const L = (s, html, pos, o) => E.label(s, html, pos, o);

  /* ===== 0 封面 ===== */
  E.def({
    id: 'cover', ch: '封面', panel: 'p-cover', n: 1, orbit: 2.2, ramp: 3.2, clear: 42,
    cams: [{ t: [2, 2.4, 0], d: 30, az: 38, el: 24 }],
    build(g, s) {
      const c = E.chip({ w: 9, h: 1.1, n: 12 }); g.add(c);
      s.lines = [];
      const r = rng(9);
      for (let side = 0; side < 4; side++) {
        const dir = [V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1)][side];
        const t = V(-dir.z, 0, dir.x);
        for (let i = 0; i < 12; i++) {
          if (r() < 0.35) continue;
          const along = -3.6 + (7.2 * (i + 0.5)) / 12;
          const a = 1 + r() * 3, b = 1 + r() * 4, cc = 3 + r() * 9, sg = r() < 0.5 ? -1 : 1;
          const p0 = dir.clone().multiplyScalar(4.95).addScaledVector(t, along);
          const p1 = p0.clone().addScaledVector(dir, a);
          const p2 = p1.clone().addScaledVector(dir, b).addScaledVector(t, sg * b);
          const p3 = p2.clone().addScaledVector(dir, cc);
          s.lines.push(E.strip([p0, p1, p2, p3], 0.2, g, { y: 0.03, c1: r() < 0.32 ? C_ACC : '#a9a49c' }));
          if (r() < 0.4) { const v = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), M.decoDark); v.rotation.x = -PI / 2; v.position.set(p3.x, 0.035, p3.z); g.add(v); }
        }
      }
      // 爆炸圖：晶粒從封裝體內抬起，每支腳各有一條打線連到晶粒邊緣的焊墊（LQFP48 共 48 條）
      s.die = E.die(3.8, 0.3, 3.8, 7); s.die.position.y = 4.6; g.add(s.die);
      s.wirePts = [];
      for (let sd = 0; sd < 4; sd++) {
        const dir = [V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1)][sd], t = V(-dir.z, 0, dir.x);
        for (let i = 0; i < 12; i++) {
          const u = (i + 0.5) / 12 - 0.5;
          s.wirePts.push([dir.clone().multiplyScalar(1.75).addScaledVector(t, u * 3.2), dir.clone().multiplyScalar(4.1).addScaledVector(t, u * 7.2)]);
        }
      }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(48 * 6), 3));
      s.wires = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: lin('#b9a77a'), transparent: true, opacity: 0.45 }));
      g.add(s.wires);
      const pr = rng(4);
      for (let i = 0; i < 26; i++) {
        const a = pr() * PI * 2, d = 9 + pr() * 9;
        if (pr() < 0.5) E.rbox(0.9, 0.3, 0.45, M.white, g, Math.cos(a) * d, 0, Math.sin(a) * d, 0.06).rotation.y = pr() < 0.5 ? 0 : PI / 2;
        else E.cyl(0.35, 0.35, 0.6, M.white, g, Math.cos(a) * d, 0, Math.sin(a) * d, 20);
      }
    },
    update(s, dt, t) {
      s.die.position.y = 4.5 + Math.sin(t * 0.9) * 0.22;
      const pa = s.wires.geometry.attributes.position;
      s.wirePts.forEach(([a, b], i) => { pa.setXYZ(i * 2, a.x, s.die.position.y, a.z); pa.setXYZ(i * 2 + 1, b.x, 1.26, b.z); });
      pa.needsUpdate = true;
      const k = s.k(0);
      s.lines.forEach((st, i) => st.set(stag(k, i, s.lines.length, 0.7)));
    }
  });

  /* ===== 1 廠商簡介：沿革時間軸 ===== */
  E.def({
    id: 'profile', ch: '一、前言', panel: 'p-profile', n: 1, ramp: 3.6,
    cams: [{ t: [7, 1, 0], d: 92, az: -4, el: 64 }],
    build(g, s) {
      const Z = y => 24 - ((y - 2006.4) / (2026 - 2006.4)) * 54;
      E.rbox(3, 0.32, 62, M.white, g, 0, 0, -3, 0.6);
      s.main = E.strip([V(0, 0, 27), V(0, 0, -33)], 0.7, g, { y: 0.34 });
      s.Z0 = 27; s.Z1 = -33;
      const ev = [
        [2006.79, '2006', '10 月｜在新竹成立', 0],
        [2009.29, '2009', '4 月｜增資引進策略投資人新唐科技', -1, '新唐科技'],
        [2010.5, '2010', '在深圳設立九齊微電子', 1, '九齊微電子（深圳）'],
        [2014.92, '2014', '12 月｜登錄興櫃', 0],
        [2016.37, '2016', '5 月｜正式上櫃，代號 6494', 0],
        [2025.6, '2025', '8 月｜收購旭邦及深圳兆合微電子', 1, '旭邦・兆合']
      ];
      s.ev = ev.map((e, i) => {
        const z = Z(e[0]);
        const pm = M.white.clone();
        E.cyl(1.25, 1.25, 0.45, pm, g, 0, 0.32, z, 36);
        const hh = i === 2 ? 5.4 : 2.6;
        E.cyl(0.07, 0.07, hh, M.mid, g, 0, 0.77, z, 8);
        const o = { z, pm, br: null };
        const lft = e[1] === '2014';
        L(s, `<span class="y">${e[1]}</span>${e[2]}`, [0, 0.77 + hh + 0.1, z], { anchor: lft ? 'r' : 'l', dx: lft ? -8 : 8, cls: lft ? 'r' : '', fn: () => s.pz < z + 0.3 });
        if (e[3]) {
          const sg = e[3];
          const pts = [V(0, 0, z), V(sg * 2.5, 0, z), V(sg * 5.5, 0, z - 3), V(sg * 9, 0, z - 3)];
          o.br = E.strip(pts, 0.4, g, { y: 0.04 });
          const ch = E.chip({ w: 2.4, h: 0.5, n: 8, text: false, mat: sg < 0 ? M.dark : M.graphite });
          ch.position.set(sg * 10.8, 0, z - 3); g.add(ch);
          L(s, e[4], [sg * 10.8, 0.3, z - 1.2], { cls: 'mute c', anchor: 't', fn: () => s.pz < z - 2 });
        }
        return o;
      });
      s.pz = 99;
    },
    update(s) {
      const k = s.k(0);
      s.main.set(k);
      s.pz = lerp(s.Z0, s.Z1, k);
      s.ev.forEach(o => {
        const a = clamp((o.z - s.pz) / 2.5);
        lerpC(o.pm, WHITE, ACC, a);
        if (o.br) o.br.set(clamp((o.z - s.pz) / 5));
      });
    }
  });

  /* ===== 2 選題動機 ===== */
  E.def({
    id: 'motive', ch: '一、前言', panel: 'p-motive', n: 4,
    cams: [{ t: [2, 1, -13], d: 66, az: 0, el: 52 }],
    build(g, s) {
      E.cyl(3, 3, 0.5, M.white, g, 0, 0, 0, 48);
      const c = E.chip({ w: 3.2, h: 0.5, n: 8 }); c.position.y = 0.5; g.add(c);
      L(s, '核心問題', [0, 2, 3.4], { cls: 'mute', anchor: 't' });
      const ends = [[-16, -26, '通路設計'], [0, -30, '定價策略'], [16, -26, '產品轉型']];
      s.br = ends.map(([ex, ez, nm], i) => {
        const pts = ex === 0 ? [V(0, 0, -3), V(0, 0, ez)] : [V(0, 0, -3), V(0, 0, -6), V(ex, 0, -6 - Math.abs(ex)), V(ex, 0, ez)];
        const st = E.strip(pts, 0.55, g, { y: 0.04 });
        const pm = M.white.clone();
        E.cyl(2.4, 2.4, 0.55, pm, g, ex, 0, ez, 40);
        const ic = new THREE.Group(); ic.position.set(ex, 0.55, ez); g.add(ic);
        if (i === 0) factories(ic, [[-0.9, 0, 0.45], [0.9, 0.3, 0.45], [0, -0.7, 0.45]]);
        if (i === 1) { E.rbox(2.2, 0.25, 1.3, M.paper, ic, 0, 0, 0, 0.2); E.cyl(0.14, 0.14, 0.27, M.graphite, ic, -0.75, 0, 0, 12); }
        if (i === 2) { const a = E.chip({ w: 1, d: 0.75, h: 0.3, n: 4, type: 'sop', text: false, mat: M.dark }); a.position.set(-0.8, 0, 0); ic.add(a); const b = E.chip({ w: 1.8, h: 0.35, n: 8, text: false }); b.position.set(0.7, 0, 0); ic.add(b); }
        L(s, nm, [ex, 2.2, ez], { cls: 'mid', b: i + 1 });
        return { st, pm };
      });
    },
    update(s) {
      s.br.forEach((b, i) => { const k = s.k(i + 1); b.st.set(k); lerpC(b.pm, WHITE, ACC, k); });
    }
  });

  /* ===== 3 產業鏈 ===== */
  E.def({
    id: 'chain', ch: '二、產業概況與趨勢', panel: 'p-chain', n: 4,
    cams: [{ t: [2, 2, 0], d: 82, az: 14, el: 36 }, { t: [-25, 2, 0], d: 34, az: 22, el: 30 }, { t: [-1, 3, 0], d: 36, az: 12, el: 26 }, { t: [21, 2, 0], d: 36, az: -8, el: 30 }],
    build(g, s) {
      const xs = [-24, 0, 24];
      s.plats = xs.map(x => { const m = M.white.clone(); E.rbox(18, 0.5, 16, m, g, x, 0, 0, 0.6); return m; });
      // 上游：設計藍圖與晶片框線
      const [c, cx] = E.cv(1024, 700);
      cx.fillStyle = '#f7f5f0'; cx.fillRect(0, 0, 1024, 700);
      cx.strokeStyle = 'rgba(40,44,50,.12)'; cx.lineWidth = 1;
      for (let i = 0; i < 1024; i += 24) { cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 700); cx.stroke(); }
      for (let j = 0; j < 700; j += 24) { cx.beginPath(); cx.moveTo(0, j); cx.lineTo(1024, j); cx.stroke(); }
      cx.strokeStyle = '#2a2d32'; cx.lineWidth = 4;
      const r = rng(21);
      for (let i = 0; i < 22; i++) { let x = 80 + r() * 860, y = 80 + r() * 540; cx.beginPath(); cx.moveTo(x, y); for (let k = 0; k < 3; k++) { if (k % 2) y += (r() - 0.5) * 300; else x += (r() - 0.5) * 400; cx.lineTo(x, y); } cx.stroke(); }
      cx.fillStyle = C_ACC; cx.fillRect(420, 260, 190, 150);
      cx.strokeStyle = '#2a2d32'; cx.strokeRect(420, 260, 190, 150);
      const bp = new THREE.Mesh(new THREE.PlaneGeometry(12, 8.2), new THREE.MeshStandardMaterial({ map: E.toTex(c), roughness: 0.8 }));
      bp.rotation.x = -PI / 2; bp.position.set(-24, 0.53, 1); bp.receiveShadow = true; g.add(bp);
      const wf = new THREE.Group(); wf.position.set(-24, 4.2, 1); g.add(wf);
      const em = new THREE.LineBasicMaterial({ color: lin(C_ACC) });
      [[4, 0.4, 4, 0, 0, 0], [1.6, 0.6, 1.2, -0.8, 0.5, -0.8], [1.2, 0.5, 1.6, 1, 0.45, 0.6], [1, 0.8, 1, 0.6, 0.6, -1.2]].forEach(b => {
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(b[0], b[1], b[2])), em); e.position.set(b[3], b[4], b[5]); wf.add(e);
      });
      s.wf = wf;
      // 中游：晶圓廠
      E.rbox(11, 3.4, 7, M.white, g, 0, 0.5, -2.5, 0.3);
      for (let i = 0; i < 4; i++) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(2.75, 0); sh.lineTo(0, 1.3); sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: false }); geo.translate(-5.5 + i * 2.75, 3.9, -6);
        E.mesh(geo, M.white, g);
      }
      E.cyl(0.45, 0.5, 4, M.gray, g, 3.5, 3.9, -4.6, 20); E.cyl(0.45, 0.5, 3.2, M.gray, g, 4.8, 3.9, -4.6, 20);
      s.wafer = E.wafer(3.0, 0.14); s.wafer.position.set(0, 3.9, 3.6); g.add(s.wafer);
      E.rbox(2.4, 0.9, 1.2, M.graphite, g, 0, 0.5, 3.6, 0.2);
      // 下游：輸送帶、貨車
      E.rbox(14, 0.6, 2.4, M.graphite, g, 23, 0.5, 2.5, 0.3);
      s.belt = E.inst(E.rboxGeo(1.1, 0.3, 1.1, 0.06, 0.04), M.dark, 7, g);
      E.rbox(5, 2.6, 2.6, M.white, g, 21.5, 0.5, -4.5, 0.25);
      E.rbox(1.9, 1.9, 2.5, M.graphite, g, 25.2, 0.5, -4.5, 0.3);
      [[20, -3.2], [23, -3.2], [25.2, -3.2], [20, -5.8], [23, -5.8], [25.2, -5.8]].forEach(([x, z]) => { const w = E.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 18), M.graphite, g, x, 0.95, z); w.rotation.x = PI / 2; });
      E.rbox(2, 1.6, 2, M.gray, g, 29.5, 0.5, -4.5, 0.15); E.rbox(2, 1.6, 2, M.gray, g, 29.5, 2.1, -4.5, 0.15); E.rbox(2, 1.6, 2, M.gray, g, 29.6, 0.5, -2.3, 0.15);
      // 流動線
      const cv = new THREE.CatmullRomCurve3([V(-24, 1.6, 4.5), V(-13, 5, 6), V(0, 7.6, 3.6), V(12, 5, 6), V(18, 1.6, 2.5)]);
      E.curveTube(cv, 0.06, M.mid, g, 120, 6);
      s.cv = cv;
      s.dots = flowDots(g, 5, M.accGlow, 0.26);
      L(s, '上游｜IC 設計', [-24, 0.6, 9], { cls: 'mid', anchor: 't' });
      L(s, '中游｜晶圓製造', [0, 0.6, 9], { cls: 'mid', anchor: 't' });
      L(s, '下游｜封測與通路', [24, 0.6, 9], { cls: 'mid', anchor: 't' });
      L(s, '九齊科技在這裡', [-24, 6.4, 1], { cls: 'acc mid' });
    },
    update(s, dt, t) {
      s.plats.forEach((m, i) => lerpC(m, WHITE, TINT, s.x(i + 1)));
      s.wf.rotation.y = t * 0.3; s.wf.position.y = 4.2 + Math.sin(t) * 0.2;
      s.wafer.rotation.set(PI / 2, t * 0.6, 0);
      for (let i = 0; i < 7; i++) E.setI(s.belt, i, 16.8 + ((t * 1.2 + i * 1.8) % 12.6), 1.1, 2.5);
      s.belt.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 5; i++) { const p = s.cv.getPointAt((t * 0.12 + i / 5) % 1); E.setI(s.dots, i, p.x, p.y, p.z); }
      s.dots.instanceMatrix.needsUpdate = true;
    }
  });

  /* ===== 4 技術雙軌 ===== */
  E.def({
    id: 'tech', ch: '二、產業概況與趨勢', panel: 'p-tech', n: 3,
    cams: [{ t: [4, 3, -1], d: 76, az: 24, el: 30 }, { t: [9, 1, 5], d: 56, az: 10, el: 30 }, { t: [9, 3, 5], d: 60, az: 10, el: 38 }],
    build(g, s) {
      E.cyl(1.6, 1.6, 0.4, M.white, g, -22, 0, 0, 32);
      s.ta = E.strip([V(-22, 0, 0), V(-14, 0, -8), V(4, 0, -8)], 0.5, g, { y: 0.04 });
      s.tb = E.strip([V(-22, 0, 0), V(-16, 0, 6), V(28, 0, 6)], 0.5, g, { y: 0.04 });
      // 先進製程塔
      let y = 0;
      [[7.4, 2.2, M.graphite], [6.6, 0.25, M.acc], [6.6, 2, M.dark], [6, 0.25, M.acc], [6, 2, M.graphite], [5.4, 0.25, M.acc], [5.4, 1.8, M.dark], [4.8, 1.6, M.graphite]].forEach(([w, h, m]) => { E.rbox(w, h, w, m, g, 8, y, -10, 0.2); y += h; });
      L(s, '先進製程｜AI 極致算力', [8, y + 0.8, -10], { cls: 'mid' });
      // 成熟製程晶片列
      const specs = [[-6, { w: 1.5, d: 1.1, h: 0.4, n: 4, type: 'sop', text: false }, '4 位元'], [2.5, { w: 2.6, d: 1.4, h: 0.45, n: 8, type: 'sop', text: false }, '8 位元'], [11.5, { w: 3, d: 3, h: 0.45, n: 6, type: 'qfn', text: false }, '8 位元進階（SoC）'], [21.5, { w: 5, h: 0.6, n: 12 }, '32 位元']];
      s.chips = specs.map(([x, o, nm], i) => {
        E.rbox(7, 0.3, 5.4, M.white, g, x, 0, 6, 0.4);
        const c = E.chip(o); c.position.set(x, 0.3, 6); g.add(c);
        L(s, nm, [x, 0.4, 9.4], { anchor: 't', b: 1 });
        return c;
      });
      L(s, '成熟製程（28 奈米以上）｜MCU', [8, 0.4, 11.4], { cls: 'mid c', anchor: 't', until: 0 });
      // 軟硬體方案層
      s.glassM = new THREE.MeshStandardMaterial({ color: lin('#ffffff'), roughness: 0.3, transparent: true, opacity: 0, depthWrite: false, envMap: M.metal.envMap, envMapIntensity: 0.6 });
      s.layer = new THREE.Group(); s.layer.position.set(8, 12, 6); g.add(s.layer);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(36, 0.18, 9), s.glassM); s.layer.add(gl);
      s.edgeM = new THREE.LineBasicMaterial({ color: lin(C_ACC), transparent: true, opacity: 0 });
      s.layer.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(36, 0.18, 9)), s.edgeM));
      const gp = [];
      for (let i = -18; i <= 18; i += 2) gp.push(i, 0, -4.5, i, 0, 4.5);
      for (let j = -4.5; j <= 4.5; j += 1.5) gp.push(-18, 0, j, 18, 0, j);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
      s.gridM = new THREE.LineBasicMaterial({ color: lin(C_ACC), transparent: true, opacity: 0 });
      s.layer.add(new THREE.LineSegments(gg, s.gridM));
      L(s, '公板參考設計＋開發工具', [6, 0.3, 4.6], { cls: 'acc mid c', anchor: 'b', dy: -4, b: 2, parent: s.layer });
    },
    update(s, dt, t) {
      s.ta.set(s.k(0)); s.tb.set(s.k(1) * 0.98 + s.k(0) * 0.02);
      s.chips.forEach((c, i) => { const v = eout(stag(s.k(0), i, 4, 0.5)); c.scale.setScalar(0.3 + 0.7 * v); c.position.y = 0.3 + (1 - v) * 2 + (s.k(1) > 0.5 ? Math.sin(t * 2 + i) * 0.05 : 0); });
      const k = s.k(2);
      s.layer.position.y = lerp(12, 3.2, k);
      s.glassM.opacity = 0.5 * k; s.gridM.opacity = 0.35 * k; s.edgeM.opacity = k;
      s.layer.visible = k > 0.01;
    }
  });

  /* ===== 5 外部環境五構面 ===== */
  const ENV = ['政治與貿易', '社會文化', '科技與製造', '總體經濟', '產業競爭'];
  E.def({
    id: 'env', ch: '二、產業概況與趨勢', panel: 'p-env', n: 6,
    cams: [{ t: [0, 0, 0], d: 66, az: 20, el: 50 }].concat(ENV.map((_, i) => {
      const a = (-90 + i * 72) * D2R; const px = 11 * Math.cos(a), pz = -11 * Math.sin(a);
      return { t: [px * 0.45, 1, pz * 0.45], d: 32, az: Math.atan2(px, pz) / D2R, el: 30 };
    })),
    build(g, s) {
      E.cyl(3.2, 3.2, 0.6, M.white, g, 0, 0, 0, 40);
      const c = E.chip({ w: 3.4, h: 0.5, n: 8 }); c.position.y = 0.6; g.add(c);
      s.seg = ENV.map((nm, i) => {
        const a = (-90 + i * 72) * D2R;
        const m = M.white.clone();
        const seg = E.mesh(E.arcGeo(7.2, 14.5, a - 33 * D2R, a + 33 * D2R, 0.8), m, g);
        const px = 11 * Math.cos(a), pz = -11 * Math.sin(a);
        const ic = new THREE.Group(); ic.position.set(px, 0.8, pz); ic.rotation.y = Math.atan2(px, pz); g.add(ic);
        const o = { seg, m, ic, parts: {} };
        if (i === 0) { o.parts.a = E.rbox(1.8, 1.8, 1.8, M.graphite, ic, -1, 0, 0, 0.2); o.parts.b = E.rbox(1.8, 1.8, 1.8, M.white, ic, 1, 0, 0, 0.2); }
        if (i === 1) { o.parts.a = teddy(ic); o.parts.a.position.x = -1.3; o.parts.b = kettle(ic, 0.9); o.parts.b.position.x = 1.3; }
        if (i === 2) { E.rbox(2, 3.8, 1.4, M.graphite, ic, 0, 0, 0, 0.12); for (let k = 0; k < 7; k++) { E.box(1.7, 0.06, 0.05, M.metal, ic, 0, 0.4 + k * 0.48, 0.71); E.box(0.12, 0.12, 0.05, M.accGlow, ic, 0.65, 0.42 + k * 0.48, 0.73); } }
        if (i === 3) { const pts = []; for (let k = 0; k <= 40; k++) { const x = -2.4 + k * 0.12; pts.push(V(x, 1.3 + Math.sin(k * 0.32) * 0.9 * (k < 22 ? 1 : 1.3) - (k > 14 && k < 26 ? 0.4 : 0), 0)); } E.curveTube(new THREE.CatmullRomCurve3(pts), 0.14, M.acc, ic, 80, 8); E.rbox(5.2, 0.2, 0.8, M.gray, ic, 0, 0, 0, 0.08); }
        if (i === 4) { E.rbox(2.4, 0.25, 1.5, M.paper, ic, 0, 0, 0, 0.3); E.cyl(0.14, 0.14, 0.28, M.graphite, ic, -0.8, 0, 0, 12); const ar = E.arrow(2.2, 0.16, M.acc); ar.rotation.z = -PI / 2; ar.position.set(0.6, 3, 0); ic.add(ar); o.parts.a = ar; }
        L(s, nm, [15.8 * Math.cos(a), 1, -15.8 * Math.sin(a)], { cls: 'mid', anchor: 'c' });
        return o;
      });
    },
    update(s, dt, t) {
      s.seg.forEach((o, i) => {
        const x = s.x(i + 1);
        o.seg.scale.y = 1 + 1.8 * x;
        o.ic.position.y = 0.8 * (1 + 1.8 * x);
        lerpC(o.m, WHITE, TINT, x);
        if (i === 0) { o.parts.a.position.x = -1 - x * 1.2; o.parts.b.position.x = 1 + x * 1.2; }
        if (i === 1) { o.parts.a.scale.setScalar(1 - 0.45 * x); o.parts.b.scale.setScalar(0.8 + 0.5 * x); }
        if (i === 4) { o.parts.a.position.y = 3 - Math.abs(Math.sin(t * 1.5)) * 0.8 * x; }
      });
    }
  });

  /* ===== 6 營運表現：損益兩平面 ===== */
  E.def({
    id: 'fin', ch: '三、營運現況與核心優勢', panel: 'p-fin', n: 4, ramp: 1.6,
    cams: [{ t: [-13, 4, 0], d: 32, az: 12, el: 15 }, { t: [-6, 7, 0], d: 38, az: 8, el: 14 }, { t: [1, 8, 0], d: 42, az: 2, el: 14 }, { t: [5, 7, 0], d: 46, az: -6, el: 16 }],
    build(g, s) {
      const gm = M.glass.clone(); gm.opacity = 0.26;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(48, 16), gm); pl.rotation.x = -PI / 2; pl.position.set(0, 6, 0); g.add(pl);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(48, 16)), new THREE.LineBasicMaterial({ color: lin('#55595f'), transparent: true, opacity: 0.5 }));
      ed.rotation.x = -PI / 2; ed.position.set(0, 6, 0); g.add(ed);
      L(s, '損益兩平', [-24.5, 6, 8], { cls: 'mute', anchor: 'r' });
      const P = [V(-23, 3.8, 0), V(-16, 2.2, 0), V(-10, 5.2, 0), V(-4, 10, 0), V(6, 12, 0), V(15, 8.4, 0), V(21, 7.3, 0)];
      const cv = new THREE.CatmullRomCurve3(P, false, 'centripetal');
      s.tube = E.curveTube(cv, 0.32, M.acc, g, 300, 10);
      const sp = cv.getSpacedPoints(600);
      const uOf = q => { let bi = 0, bd = 1e9; sp.forEach((p, i) => { const d = p.distanceTo(q); if (d < bd) { bd = d; bi = i; } }); return bi / 600; };
      s.us = [P[1], P[3], P[4], P[5]].map(uOf);
      const mk = [[P[1], M.graphite], [P[3], M.acc], [P[4], M.acc], [P[5], M.dark]];
      s.marks = mk.map(([p, m]) => {
        const grp = new THREE.Group(); grp.position.copy(p); g.add(grp);
        E.mesh(new THREE.SphereGeometry(0.72, 24, 16), m, grp);
        E.cyl(0.05, 0.05, p.y, M.mid, g, p.x, 0, p.z, 8);
        return grp;
      });
      L(s, '<span class="y">2025</span>營業虧損', [P[1].x, P[1].y - 1.2, 0], { cls: 'c', anchor: 't' });
      L(s, '<span class="y">8.27 億</span>2026 上半年營收<small>年增 44%・毛利率 29%・EPS 1.98 元</small>', [P[3].x, P[3].y + 1.4, 0], { cls: 'c', b: 1 });
      L(s, '<span class="y">4.08 億</span>第三季單季營收<small>毛利率 35.5%・EPS 1.31 元</small>', [P[4].x, P[4].y + 1.4, 0], { cls: 'c', b: 2 });
      L(s, '<span class="y">−13.7%</span>10 月營收年減<small>單月 9,435 萬元</small>', [P[5].x + 1, P[5].y + 1.4, 0], { cls: 'c acc', b: 3 });
    },
    update(s) {
      const u = s.us;
      const v = u[0] * s.k(0) + (u[1] - u[0]) * s.k(1) + (u[2] - u[1]) * s.k(2) + (1 - u[2]) * s.k(3);
      E.showTube(s.tube, v);
      s.marks.forEach((m, i) => m.scale.setScalar(Math.max(0.001, eout(s.k(i)))));
    }
  });

  /* ===== 7 產品結構與規模 ===== */
  E.def({
    id: 'mix', ch: '三、營運現況與核心優勢', panel: 'p-mix', n: 5, ramp: 1.8, clear: 120,
    cams: [{ t: [-4, 1, 0], d: 46, az: 12, el: 46 }, { t: [-4, 1, 0], d: 46, az: 20, el: 46 }, { t: [14, 0.7, 7], d: 9.5, az: 22, el: 22 }, { t: [10, 0, -40], d: 104, az: 16, el: 30 }, { t: [2, 0, -6], d: 58, az: 8, el: 40 }],
    build(g, s) {
      s.dg = new THREE.Group(); g.add(s.dg);
      s.mats = [M.acc, M.graphite, M.gray];
      s.vals = null; s.segs = [];
      s.rebuild = vals => {
        s.segs.forEach(m => { m.geometry.dispose(); s.dg.remove(m); });
        s.segs = [];
        let a = PI / 2;
        const hs = [1.8, 1.25, 0.8];
        vals.forEach((v, i) => {
          const span = (v / 100) * PI * 2;
          const gp = 0.02;
          const m = E.mesh(E.arcGeo(4.4, 8, a - span + gp, a - gp, hs[i], 64), s.mats[i], s.dg);
          m.userData.mid = a - span / 2;
          s.segs.push(m);
          a -= span;
        });
      };
      s.cur = [45, 53, 2];
      s.rebuild(s.cur);
      const pos = i => { const m = s.segs[i]; const a = m.userData.mid; return V(Math.cos(a) * 10.4, 1.2, -Math.sin(a) * 10.4); };
      L(s, '', [0, 0, 0], { cls: 'big c', anchor: 'c', text: () => `${Math.round(s.cur[0])}%<small>MCU</small>`, pos: () => pos(0), until: 1 });
      L(s, '', [0, 0, 0], { cls: 'big c', anchor: 'c', text: () => `${Math.round(s.cur[1])}%<small>語音 IC</small>`, pos: () => pos(1), until: 1 });
      L(s, '', [0, 2.2, 0], { cls: 'mid c', anchor: 'c', text: () => (s.k(1) > 0.5 ? '2026<br>上半年' : '2022'), until: 1 });
      // 單顆晶片
      E.cyl(1.5, 1.5, 0.3, M.white, g, 14, 0, 7, 32);
      const tc = E.chip({ w: 1.1, d: 0.8, h: 0.35, n: 4, type: 'sop', text: false, out: 0.22 }); tc.position.set(14, 0.3, 7); g.add(tc);
      L(s, '約 NT$ 0.25', [14, 1.3, 7], { cls: 'acc mid', only: 2 });
      // 三十餘億顆的晶片海
      const NX = 120, NZ = 100;
      s.field = E.inst(new THREE.BoxGeometry(0.62, 0.2, 0.46).translate(0, 0.1, 0), M.graphite, NX * NZ, g, false);
      s.field.receiveShadow = true;
      s.fp = [];
      const r = rng(77);
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) s.fp.push([-40 + i * 0.86 + (r() - 0.5) * 0.12, -18 - j * 0.86 + (r() - 0.5) * 0.12, r() * PI, (i + (NZ - j) * 0.6) / (NX + NZ * 0.6)]);
      s.fieldDone = -1;
      L(s, '年出貨三十餘億顆', [10, 3, -40], { cls: 'big c', only: 3 });
    },
    update(s) {
      const k1 = s.k(1);
      const tgt = [lerp(45, 68, k1), lerp(53, 31, k1), lerp(2, 1, k1)];
      if (Math.abs(tgt[0] - s.cur[0]) > 0.05) { s.cur = tgt; s.rebuild(tgt); }
      const k3 = s.k(3);
      s.field.visible = k3 > 0.001;
      if (s.field.visible && Math.abs(k3 - s.fieldDone) > 0.0005) {
        s.fieldDone = k3;
        s.fp.forEach((p, i) => {
          const v = clamp((k3 * 1.6 - p[3] * 0.6) / 1);
          const e = eout(v);
          E.setI(s.field, i, p[0], (1 - e) * 22, p[1], v > 0 ? 1 : 0.0001, p[2] * (1 - e) + (i % 2 ? 0 : PI / 2) * e);
        });
        s.field.instanceMatrix.needsUpdate = true;
      }
      s.dg.rotation.y = 0;
    }
  });

  /* ===== 8 生產製造 ===== */
  E.def({
    id: 'fab', ch: '三、營運現況與核心優勢', panel: 'p-fab', n: 2,
    cams: [{ t: [-5, 1, 0], d: 38, az: 22, el: 48 }, { t: [22, 1, 0], d: 30, az: 8, el: 40 }],
    build(g, s) {
      const vals = [[50.69, '#e86a4a', '甲公司（年報未揭露名稱）'], [10.01, '#5d626b', '新唐科技'], [39.3, '#ffffff', '其他供應商']];
      let a = PI / 2;
      s.sl = vals.map(([v, col, nm], i) => {
        const span = (v / 100) * PI * 2;
        const tex = E.waferMat(col); tex.map = tex.map.clone(); tex.map.needsUpdate = true; tex.map.repeat.set(1 / 16, 1 / 16); tex.map.offset.set(0.5, 0.5);
        const geo = E.arcGeo(0.02, 8, a - span, a, 0.45, 96);
        const grp = new THREE.Group(); g.add(grp);
        E.mesh(geo, [tex, M.silicon], grp);
        const mid = a - span / 2;
        grp.userData.dir = V(Math.cos(mid), 0, -Math.sin(mid));
        L(s, `<span class="y">${v.toFixed(2)}%</span>${nm}`, [Math.cos(mid) * (i === 0 ? 5 : 10.4), i === 0 ? 3.4 : 1.2, -Math.sin(mid) * (i === 0 ? 5 : 10.4)], { cls: (i === 0 ? 'acc ' : '') + 'c', anchor: 'c', b: 0, until: 0 });
        a -= span;
        return grp;
      });
      L(s, '114 年度進貨淨額占比', [0, 0.2, 9.6], { cls: 'mute', anchor: 't', until: 0 });
      // Mask ROM 與 OTP／MTP
      E.rbox(3.6, 0.12, 2.6, M.paper, g, 21, 0, -1.5, 0.2); E.rbox(3.6, 0.12, 2.6, M.paper, g, 27, 0, -1.5, 0.2);
      s.ca = E.chip({ w: 2.6, d: 1.5, h: 0.5, n: 8, type: 'sop', mat: M.dark }); g.add(s.ca);
      s.cb = E.chip({ w: 2.6, d: 1.5, h: 0.5, n: 8, type: 'sop', mat: M.graphite }); g.add(s.cb);
      L(s, 'Mask ROM', [0, 1.4, 0], { b: 1, parent: s.ca, cls: 'mid' });
      L(s, 'OTP／MTP', [0, 1.4, 0], { b: 1, parent: s.cb, cls: 'mid acc' });
      L(s, '腳位相容・可互換', [24, 0.3, -4.4], { b: 1, cls: 'mute', anchor: 'b' });
      E.rbox(15, 0.12, 0.3, M.gray, g, 24.3, 0, 4.2, 0.05);
      s.barA = E.box(1, 0.6, 0.9, M.graphite, g, 17, 0, 3.2); s.barA.geometry.translate(0.5, 0, 0);
      s.barB = E.box(1, 0.6, 0.9, M.acc, g, 17, 0, 5.2); s.barB.geometry.translate(0.5, 0, 0);
      L(s, '約 1 個月', [30.4, 0.6, 3.2], { b: 1, anchor: 'l', dx: 6 });
      L(s, '1 週內', [20.4, 0.6, 5.2], { b: 1, anchor: 'l', dx: 6, cls: 'acc' });
      L(s, '交期', [16.6, 0.4, 4.2], { b: 1, anchor: 'r', dx: -6, cls: 'mute' });
    },
    update(s, dt, t) {
      const k0 = s.k(0);
      s.sl.forEach((grp, i) => {
        const v = eout(stag(k0, i, 3, 0.5));
        grp.position.copy(grp.userData.dir).multiplyScalar(0.35 * v);
        grp.position.y = (i === 0 ? 1.0 : 0) * v + (1 - v) * 4;
        grp.scale.setScalar(0.6 + 0.4 * v);
      });
      const k1 = s.k(1);
      const ph = (t % 6.4) / 6.4;
      const sw = k1 > 0.99 ? smooth(clamp((ph < 0.5 ? ph : 1 - ph) * 4 - 0.6)) : 0;
      s.ca.position.set(lerp(21, 27, sw), 0.12 + Math.sin(sw * PI) * 2, -1.5);
      s.cb.position.set(lerp(27, 21, sw), 0.12 + Math.sin(sw * PI) * 2.4, -1.5);
      s.ca.visible = s.cb.visible = k1 > 0.01;
      s.barA.scale.x = Math.max(0.001, 12.9 * k1); s.barB.scale.x = Math.max(0.001, 3 * k1);
    }
  });

  /* ===== 9 通路網絡 ===== */
  E.def({
    id: 'net', ch: '三、營運現況與核心優勢', panel: 'p-net', n: 4, ramp: 1.6, clear: 52,
    cams: [{ t: [0, 2, 0], d: 64, az: 16, el: 50 }, { t: [0, 0, 2], d: 68, az: 30, el: 40 }, { t: [0, 0, 2], d: 68, az: -14, el: 40 }, { t: [0, 2, 0], d: 50, az: 16, el: 58 }],
    build(g, s) {
      const r = rng(33);
      E.cyl(3.2, 3.4, 2.4, M.white, g, 0, 0, 0, 48);
      const c = E.chip({ w: 3, h: 0.5, n: 8 }); c.position.y = 2.4; g.add(c);
      const pw = E.inst(GEO.pawn, M.graphite, 18, g);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; E.setI(pw, i, Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4, 0.62); }
      // 代理商
      const top4 = [0, 1, 3, 5];
      s.ag = [];
      const AG = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + PI / 8;
        const p = V(Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5);
        const m = M.white.clone();
        E.rbox(2.4, 1.4, 2.4, m, g, p.x, 0, p.z, 0.3);
        AG.push({ p, a });
        if (top4.includes(i)) s.ag.push(m);
      }
      // 經銷商與工廠
      const DI = [], pattern = [3, 2, 3, 2, 2, 3, 2, 3];
      AG.forEach((ag, i) => {
        for (let j = 0; j < pattern[i]; j++) {
          const a = ag.a + (j - (pattern[i] - 1) / 2) * 0.24;
          const p = V(Math.cos(a) * 16, 0, Math.sin(a) * 16);
          E.cyl(0.75, 0.75, 1, M.white, g, p.x, 0, p.z, 24);
          DI.push({ p, a, ag: i });
        }
      });
      const SP = [];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2; const p = V(Math.cos(a) * 20.5, 0, Math.sin(a) * 20.5); E.rbox(1.1, 1.1, 1.1, M.graphite, g, p.x, 0, p.z, 0.15); SP.push(p); }
      const szA = 200 * D2R, sz = V(Math.cos(szA) * 28, 0, Math.sin(szA) * 28);
      const FA = [];
      for (let i = 0; i < 330; i++) {
        const a = r() * PI * 2, d = 23.5 + Math.sqrt(r()) * 11;
        const p = V(Math.cos(a) * d, 0, Math.sin(a) * d);
        if (p.distanceTo(sz) < 4.4) continue;
        FA.push([p.x, p.z, 0.5 + r() * 0.3, r() * PI * 2]);
      }
      factories(g, FA);
      const szm = M.white.clone();
      E.rbox(3.8, 1.8, 3.8, szm, g, sz.x, 0, sz.z, 0.3);
      E.box(3.9, 0.18, 3.9, M.acc, g, sz.x, 1.2, sz.z);
      const sp2 = E.inst(GEO.pawn, M.acc, 21, g);
      for (let i = 0; i < 21; i++) { const a = (i / 21) * PI * 2; E.setI(sp2, i, sz.x + Math.cos(a) * 3.2, 0, sz.z + Math.sin(a) * 3.2, 0.42); }
      // 連線
      s.links = AG.map(ag => E.strip([V(0, 0, 0), ag.p], 0.3, g, { y: 0.04 }));
      const lp = [];
      DI.forEach(d => { const a = AG[d.ag].p; lp.push(a.x, 0.06, a.z, d.p.x, 0.06, d.p.z); });
      FA.forEach((f, i) => { if (i % 2) return; const fa = Math.atan2(f[1], f[0]); let best = DI[0], bd = 9; DI.forEach(d => { const dd = Math.abs(((d.a - fa + PI * 3) % (PI * 2)) - PI); if (dd < bd) { bd = dd; best = d; } }); lp.push(best.p.x, 0.06, best.p.z, f[0], 0.06, f[1]); f.di = best; });
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      s.lineM = new THREE.LineBasicMaterial({ color: lin('#9a958e'), transparent: true, opacity: 0.45 });
      g.add(new THREE.LineSegments(lg, s.lineM));
      // 脈衝路徑
      s.paths = [];
      for (let i = 0; i < 150; i++) {
        const f = FA[Math.floor(r() * FA.length)];
        const fa = Math.atan2(f[1], f[0]);
        let di = DI[0], bd = 9; DI.forEach(d => { const dd = Math.abs(((d.a - fa + PI * 3) % (PI * 2)) - PI); if (dd < bd) { bd = dd; di = d; } });
        const ag = AG[di.ag];
        const pts = [V(0, 2.6, 0), V(ag.p.x, 1.7, ag.p.z), V(di.p.x, 1.3, di.p.z), V(f[0], 0.9, f[1])];
        const q = r();
        s.paths.push({ pts, off: r(), stop: q < 0.55 ? 2 : q < 0.8 ? 1 : 0 });
      }
      s.dots = flowDots(g, 150, M.accGlow, 0.24);
      L(s, '九齊科技<small>業務 18 人</small>', [0, 3.6, 0], { cls: 'mid c' });
      L(s, '代理商（不到 10 家）', [AG[2].p.x, 1.6, AG[2].p.z], { cls: 'c' });
      L(s, '經銷商', [DI[9].p.x, 1.2, DI[9].p.z], { cls: 'c mute' });
      L(s, '方案商', [SP[7].x, 1.3, SP[7].z], { cls: 'c mute' });
      L(s, '數百家終端工廠', [0, 1, 33], { cls: 'mid c', anchor: 't' });
      L(s, '深圳子公司<small>逾 20 人在地支援</small>', [sz.x, 2.4, sz.z], { cls: 'c', b: 3 });
      L(s, '前四大代理商<small>合計約 62% 營收</small>', [AG[0].p.x + 1, 1.8, AG[0].p.z + 2], { cls: 'acc c mid', b: 3 });
    },
    update(s, dt, t) {
      const k0 = s.k(0);
      s.links.forEach((l, i) => l.set(stag(k0, i, 8, 0.5)));
      s.ag.forEach(m => lerpC(m, WHITE, ACC, s.k(3)));
      const out = s.x(1), inn = s.x(2);
      const amp = Math.max(out, inn);
      s.dots.visible = amp > 0.01;
      if (s.dots.visible) {
        const dir = out >= inn ? 1 : -1;
        s.paths.forEach((p, i) => {
          let u = (t * 0.22 + p.off) % 1;
          let seg = u * 3;
          let sc = amp;
          if (dir < 0) {
            seg = 3 - seg;
            if (seg < p.stop) { sc = 0.0001; }
            else if (seg < p.stop + 0.35) sc *= (seg - p.stop) / 0.35;
          }
          const k = Math.min(2, Math.floor(seg)), f = seg - k;
          const q = p.pts[k].clone().lerp(p.pts[k + 1], f);
          E.setI(s.dots, i, q.x, q.y, q.z, sc);
        });
        s.dots.instanceMatrix.needsUpdate = true;
      }
    }
  });

  /* ===== 10 人力資源 ===== */
  E.def({
    id: 'people', ch: '三、營運現況與核心優勢', panel: 'p-people', n: 5, ramp: 1.8,
    cams: [{ t: [0, 1, 0], d: 34, az: 24, el: 40 }, { t: [0, 1, 0], d: 38, az: 18, el: 42 }, { t: [0, 2, -6], d: 40, az: 8, el: 34 }, { t: [-6, 1, 0], d: 22, az: 28, el: 30 }, { t: [0, 1, -2], d: 46, az: -18, el: 34 }],
    build(g, s) {
      const pm = M.white.clone(); pm.color.setRGB(1, 1, 1);
      s.im = E.inst(GEO.pawn, pm, 143, g);
      s.A = []; s.B = []; s.col = [];
      for (let i = 0; i < 143; i++) { const c = i % 13, r = Math.floor(i / 13); s.A.push(V(-9 + c * 1.5, 0, -7.5 + r * 1.5)); }
      for (let i = 0; i < 101; i++) { const c = i % 11, r = Math.floor(i / 11); s.B.push(V(-14 + c * 1.35, 0, -6.1 + r * 1.35)); s.col.push(lin(C_ACC)); }
      for (let i = 0; i < 18; i++) { const c = i % 6, r = Math.floor(i / 6); s.B.push(V(4 + c * 1.35, 0, -6.1 + r * 1.35)); s.col.push(lin('#3a3e44')); }
      for (let i = 0; i < 24; i++) { const c = i % 6, r = Math.floor(i / 6); s.B.push(V(4 + c * 1.35, 0, 1.6 + r * 1.35)); s.col.push(lin('#a49e95')); }
      const W1 = lin('#f3f1ed'), tmp = new THREE.Color();
      for (let i = 0; i < 143; i++) s.im.setColorAt(i, W1);
      s.W1 = W1; s.tmp = tmp;
      s.caps = E.inst(E.rboxGeo(0.66, 0.07, 0.66, 0.04, 0.02), M.graphite, 143, g);
      s.capIdx = []; for (let i = 0; i < 143; i++) if ((i * 7) % 5 < 2) s.capIdx.push(i);
      s.caps.count = s.capIdx.length;
      E.rbox(20, 0.8, 1.6, M.white, g, 0, 0, -11.5, 0.2);
      s.rd = E.box(1, 0.86, 1.66, M.acc, g, -10, 0, -11.5); s.rd.geometry.translate(0.5, 0, 0);
      [16, 20].forEach(p => E.box(0.08, 2.2, 0.08, M.dark, g, -10 + p * 0.2, 0, -10.6));
      L(s, '研發 101 人', [-7.3, 2.2, -7.6], { cls: 'acc mid c', b: 1, until: 2 });
      L(s, '業務 18 人', [7.4, 2, -7.4], { cls: 'mid c', b: 1, until: 2 });
      L(s, '管理 24 人', [7.4, 2, 7.6], { cls: 'mid c', anchor: 't', b: 1, until: 2 });
      L(s, '研發費用占營收 17.43%', [-6.5, 1.2, -11.5], { cls: 'acc', anchor: 'l', dx: 4, b: 2, until: 2 });
      L(s, '長期 16%–20%', [-6.4, 2.4, -10.6], { cls: 'mute', anchor: 'l', dx: 4, b: 2, until: 2 });
      L(s, '約四成具碩士學位', [-7.3, 2.6, 0], { cls: 'acc mid c', only: 3 });
    },
    update(s, dt, t) {
      const k1 = s.k(1), k3 = s.k(3);
      for (let i = 0; i < 143; i++) {
        const v = eout(stag(k1, i, 143, 0.55));
        const a = s.A[i], b = s.B[i];
        const x = lerp(a.x, b.x, v), z = lerp(a.z, b.z, v), y = Math.sin(v * PI) * 1.2;
        E.setI(s.im, i, x, y, z, 1);
        s.tmp.copy(s.W1).lerp(s.col[i], v); s.im.setColorAt(i, s.tmp);
      }
      s.im.instanceMatrix.needsUpdate = true; s.im.instanceColor.needsUpdate = true;
      s.capIdx.forEach((idx, j) => {
        const v = eout(stag(k3, j, s.capIdx.length, 0.5));
        const a = s.A[idx], b = s.B[idx], w = eout(stag(k1, idx, 143, 0.55));
        E.setI(s.caps, j, lerp(a.x, b.x, w), 1.56 + (1 - v) * 3, lerp(a.z, b.z, w), Math.max(0.001, v), 0.6);
      });
      s.caps.instanceMatrix.needsUpdate = true;
      s.caps.visible = k3 > 0.01;
      s.rd.scale.x = Math.max(0.001, 3.486 * s.k(2));
    }
  });

  /* ===== 11 三道護城河 ===== */
  E.def({
    id: 'moat', ch: '三、營運現況與核心優勢', panel: 'p-moat', n: 5,
    cams: [{ t: [0, 1, 0], d: 40, az: 30, el: 42 }, { t: [0, 1, 0], d: 34, az: 34, el: 38 }, { t: [0, 1, 0], d: 40, az: 36, el: 40 }, { t: [0, 1, 0], d: 46, az: 38, el: 42 }, { t: [0, 1, 0], d: 48, az: 0, el: 40 }],
    build(g, s) {
      E.cyl(3.4, 3.4, 0.8, M.white, g, 0, 0, 0, 48);
      const c = E.chip({ w: 3.6, h: 0.5, n: 8 }); c.position.y = 0.8; g.add(c);
      const R = [6.5, 9.5, 12.5], Hh = [2.6, 2.1, 1.7], NM = ['開發工具', '隱性成本', '轉換成本'];
      s.rings = R.map((r, i) => {
        const mv = M.white.clone(), mm = M.white.clone(); mm.transparent = true;
        const v = halfRing(r, 0.3, Hh[i], 0, PI, mv, g);
        const m = halfRing(r, 0.3, Hh[i], PI, PI, mm, g);
        const a = 42 * D2R;
        L(s, NM[i], [Math.sin(a) * r, Hh[i] + 0.5, Math.cos(a) * r], { cls: 'mid', b: i + 1 });
        return { v, m, mv, mm };
      });
      L(s, '語音 IC<small>工具護城河完整</small>', [14.5, 1, 2], { cls: 'mid acc', anchor: 'l', b: 4 });
      L(s, 'MCU<small>開發環境差異有限</small>', [-14.5, 1, 2], { cls: 'mid', anchor: 'r', b: 4 });
    },
    update(s) {
      const k4 = s.k(4);
      s.rings.forEach((o, i) => {
        const k = Math.max(0.001, eout(s.k(i + 1)));
        const hi = s.x(i + 1);
        o.v.scale.y = k; o.m.scale.y = Math.max(0.001, k * (1 - 0.72 * k4));
        lerpC(o.mv, WHITE, TINT, hi + k4 * 0.0);
        lerpC(o.mm, WHITE, TINT, hi);
        if (k4 > 0) o.mm.color.lerp(GRAYC, k4);
        o.mm.opacity = 1 - 0.55 * k4;
        o.mm.depthWrite = k4 < 0.2;
      });
    }
  });

  /* ===== 12 產業五力 ===== */
  const FORCES = [['現有同業競爭', '高', 1], ['潛在進入者', '高', 1], ['供應商議價能力', '高', 1], ['買方議價能力', '中高', 0.7], ['替代品威脅', '中', 0.45]];
  E.def({
    id: 'forces', ch: '四、核心營運挑戰與風險', panel: 'p-forces', n: 1, tone: 'night', ramp: 2.4,
    cams: [{ t: [0, 1, 0], d: 54, az: 14, el: 52 }],
    build(g, s) {
      E.cyl(3.6, 3.6, 0.8, M.white, g, 0, 0, 0, 48);
      const c = E.chip({ w: 3.6, h: 0.5, n: 8 }); c.position.y = 0.8; g.add(c);
      const tails = [];
      s.ar = FORCES.map(([nm, lv, w], i) => {
        const a = (i * 72 - 36) * D2R;
        const T = V(Math.sin(a) * 18, 1.4, Math.cos(a) * 18);
        tails.push(V(T.x, 0, T.z));
        const D = T.clone().multiplyScalar(-1).setY(0).normalize();
        const mat = w >= 1 ? M.acc : w > 0.6 ? tint(M.white, '#d9d4cc') : tint(M.white, '#8e8a84');
        const ar = E.arrow(12.4, 0.3 + 0.55 * w, mat);
        const grp = new THREE.Group(); grp.position.copy(T); grp.rotation.y = Math.atan2(-D.z, D.x); grp.add(ar); g.add(grp);
        L(s, `${nm}<small>強度　${lv}</small>`, [Math.sin(a) * 22.5, 1.2, Math.cos(a) * 22.5], { cls: 'mid c' + (w >= 1 ? ' acc' : ''), anchor: 'c' });
        return { grp, T, D };
      });
      tails.push(tails[0].clone());
      s.pent = E.strip(tails, 0.22, g, { y: 0.04, c1: '#5a5e65' });
      s.dots = flowDots(g, 15, M.accGlow, 0.22);
      L(s, '九齊科技', [0, 2.4, 0], { cls: 'c' });
    },
    update(s, dt, t) {
      const k = s.k(0);
      s.pent.set(k);
      s.ar.forEach((o, i) => { o.grp.scale.set(Math.max(0.001, eout(stag(k, i, 5, 0.6))), 1, 1); });
      s.dots.visible = k > 0.95;
      if (s.dots.visible) {
        s.ar.forEach((o, i) => { for (let j = 0; j < 3; j++) { const u = (t * 0.4 + j / 3 + i * 0.13) % 1; const p = o.T.clone().addScaledVector(o.D, u * 11); E.setI(s.dots, i * 3 + j, p.x, 1.4, p.z, Math.sin(u * PI)); } });
        s.dots.instanceMatrix.needsUpdate = true;
      }
    }
  });

  /* ===== 13 定價抉擇 ===== */
  const PH = p => (p - 60) * 0.3;
  E.def({
    id: 'price', ch: '四、核心營運挑戰與風險', panel: 'p-price', n: 4, tone: 'night', ramp: 1.4,
    cams: [{ t: [-2, 6, 1], d: 50, az: 12, el: 16 }, { t: [-1, 6, 1], d: 50, az: 8, el: 16 }, { t: [-1, 5, 1], d: 50, az: 6, el: 18 }, { t: [-1, 6, 1], d: 50, az: 12, el: 18 }],
    build(g, s) {
      E.rbox(22, 0.3, 12, M.dark, g, 0, 0, 2, 0.6);
      s.A = E.mesh(E.rboxGeo(3.4, 1, 3.4, 0.25, 0.06), M.white, g, -5, 0.3, 0);
      s.B = E.mesh(E.rboxGeo(3.4, 1, 3.4, 0.25, 0.06), tint(M.white, '#8e8a84'), g, 5, 0.3, 0);
      s.cust = new THREE.Group(); g.add(s.cust);
      factories(s.cust, [[0, 0, 0.9]], tint(M.white, '#f3f1ed'));
      s.band = new THREE.Mesh(new THREE.BoxGeometry(16, 1, 4.6), new THREE.MeshBasicMaterial({ color: lin(C_ACC), transparent: true, opacity: 0, depthWrite: false }));
      g.add(s.band);
      s.ticks = [95, 92].map(p => { const m = E.mesh(E.rboxGeo(4.2, 0.06, 4.2, 0.2, 0.02), tint(M.white, '#8e8a84'), g, -5, 0.3 + PH(p), 0); return m; });
      s.pa = 100;
      L(s, '', [-5, 0, 0], { cls: 'mid c', text: () => (s.x(3) > 0.5 ? '九齊<small>95 或 92</small>' : `九齊<small>${Math.round(s.pa)}</small>`), pos: () => V(-5, 0.3 + PH(s.pa) + 1, 0) });
      L(s, '競爭者<small>90</small>', [5, 0.3 + PH(90) + 1, 0], { cls: 'mid c', b: 1 });
      L(s, '必須低於 90<br>才搶得回來', [-5, 0.3 + PH(80) + 5.2, 0], { cls: 'acc c', only: 2 });
      L(s, '價差落在轉換門檻內<br>客戶不換', [8.4, 0.3 + PH(92), 0], { cls: 'acc', anchor: 'l', only: 3 });
      L(s, '客戶', [0, 0, 0], { cls: 'c mute', pos: () => s.cust.position.clone().add(V(0, 2.6, 0)) });
    },
    update(s, dt, t) {
      const x1 = s.x(1), x2 = s.x(2), x3 = s.x(3), k1 = s.k(1);
      s.pa = 100 - 20 * x2 - 6.5 * x3;
      s.A.scale.y = PH(s.pa);
      s.B.scale.y = Math.max(0.001, PH(90) * eout(k1));
      const cx = -5 + 10 * clamp(x1 + x2);
      const hop = Math.sin(clamp((cx + 5) / 10) * PI) * 2.2;
      s.cust.position.set(cx, 0.3 + hop, 5.6);
      s.band.visible = x3 > 0.01;
      const top = 0.3 + PH(s.pa);
      s.band.scale.y = 2.4; s.band.position.set(0, top - 1.2, 0); s.band.material.opacity = 0.2 * x3;
      s.ticks.forEach(m => { m.visible = x3 > 0.01; m.scale.set(1, 1, 1); m.material.opacity = 1; });
    }
  });

  /* ===== 14 AI 產能排擠 ===== */
  E.def({
    id: 'squeeze', ch: '四、核心營運挑戰與風險', panel: 'p-squeeze', n: 4, tone: 'night',
    warm: s => s.x(3),
    cams: [{ t: [0, 5, 0], d: 48, az: 22, el: 22 }, { t: [-3, 4, -3], d: 46, az: 32, el: 26 }, { t: [8, 3, 0], d: 34, az: 18, el: 22 }, { t: [1, 4, 0], d: 52, az: -4, el: 20 }],
    build(g, s) {
      const T = [[-13, 10, 'AI 伺服器<small>HBM・先進封裝</small>', 'acc'], [-4.5, 7.3, '高毛利產品', ''], [4, 4.6, '一般晶片', ''], [12.5, 1.9, '消費性 MCU', '']];
      s.T = T;
      T.forEach(([x, y, nm, cl], i) => {
        E.rbox(7.4, 0.7, 7, i === 0 ? tint(M.acc, '#c9452a') : M.white, g, x, y, 0, 0.3);
        [[-3, -2.8], [3, -2.8], [-3, 2.8], [3, 2.8]].forEach(([dx, dz]) => E.cyl(0.18, 0.18, y, M.mid, g, x + dx, 0, dz, 10));
        L(s, nm, [x, y + 0.9, 3.8], { cls: 'mid c ' + cl, anchor: 'b', until: 2 });
      });
      E.rbox(6.4, 0.6, 2.4, M.graphite, g, -13, 15, 0, 0.2);
      L(s, '晶圓與封測產能', [-13, 16, 0], { cls: 'mute c', until: 2 });
      const r = rng(14);
      s.pp = [];
      for (let i = 0; i < 230; i++) {
        const q = r(); const d = q < 0.58 ? 0 : q < 0.81 ? 1 : q < 0.93 ? 2 : 3;
        const sx = -13 + (r() - 0.5) * 5, sz = (r() - 0.5) * 5;
        const pts = [V(sx, 14.8, sz), V(sx, T[0][1] + 0.9, sz)];
        for (let j = 1; j <= d; j++) {
          const ex = T[j - 1][0] + 3.7, ny = T[j][1] + 0.9;
          pts.push(V(ex, T[j - 1][1] + 0.9, sz), V(ex + 1.1, ny, sz));
        }
        const last = pts[pts.length - 1];
        pts.push(V(T[d][0] + (r() - 0.3) * 4, T[d][1] + 0.9, sz));
        const cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + pts[j].distanceTo(pts[j - 1]));
        s.pp.push({ pts, cum, len: cum[cum.length - 1], off: r() * 40, d });
      }
      s.parts = E.inst(new THREE.BoxGeometry(0.34, 0.34, 0.34), M.paper, 230, g, false);
      s.parts.castShadow = false;
      // 銅
      s.cu = [];
      for (let i = 0; i < 6; i++) { const m = E.rbox(3, 0.78, 1.4, M.copper, g, -1 + (i % 2) * 0.1, 0.8 * i, -10, 0.12); s.cu.push(m); }
      L(s, '銅價兩個月上漲約五成<small>封測報價隨之漲逾五成</small>', [1, 5.6, -10], { cls: 'mid', anchor: 'l', b: 1, until: 2 });
      s.up = E.arrow(5, 0.3, M.acc); s.up.rotation.z = PI / 2; s.up.position.set(15.6, 2.6, 2); g.add(s.up);
      L(s, '九齊順勢漲價', [15.6, 8.4, 2], { cls: 'acc mid c', only: 2 });
      // 秋天
      s.leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 0.32), new THREE.MeshStandardMaterial({ color: lin('#b5562c'), side: THREE.DoubleSide, roughness: 0.8 }), 90);
      s.leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(s.leaves);
      s.lv = []; for (let i = 0; i < 90; i++) s.lv.push([(r() - 0.5) * 44, r() * 20, (r() - 0.5) * 24, r() * 10, 0.4 + r() * 0.6]);
      L(s, '<span class="y">−13.7%</span>10 月營收年減', [12.5, 4.2, 3.6], { cls: 'acc c', only: 3 });
      s.clock = 0;
    },
    update(s, dt, t) {
      const slow = 1 - 0.65 * s.x(3);
      s.clock += dt * slow;
      s.pp.forEach((p, i) => {
        const tt = (s.clock * 6.5 + p.off * p.len) % (p.len + 6);
        let sc = 1;
        let q;
        if (tt > p.len) { q = p.pts[p.pts.length - 1]; sc = Math.max(0.001, 1 - (tt - p.len) / 3); }
        else { let j = 1; while (j < p.cum.length - 1 && p.cum[j] < tt) j++; const f = (tt - p.cum[j - 1]) / (p.cum[j] - p.cum[j - 1] || 1); q = p.pts[j - 1].clone().lerp(p.pts[j], f); }
        E.setI(s.parts, i, q.x, q.y - 0.17, q.z, sc, i);
      });
      s.parts.instanceMatrix.needsUpdate = true;
      const k1 = s.k(1);
      s.cu.forEach((m, i) => { const v = i < 4 ? 1 : clamp(k1 * 2 - (i - 4)); m.scale.set(1, Math.max(0.001, v), 1); m.visible = v > 0.01; });
      const k2 = s.k(2);
      s.up.scale.set(Math.max(0.001, k2), 1, 1); s.up.visible = k2 > 0.01;
      const w = s.x(3);
      s.leaves.visible = w > 0.01;
      if (s.leaves.visible) {
        s.lv.forEach((l, i) => {
          const y = 20 - ((t * l[4] + l[3]) % 20);
          E.setI(s.leaves, i, l[0] + Math.sin(t * 0.7 + i) * 1.4, y, l[2] + Math.cos(t * 0.5 + i) * 0.8, w, t * l[4] * 2 + i);
        });
        s.leaves.instanceMatrix.needsUpdate = true;
      }
    }
  });

  /* ===== 15 區域集中 ===== */
  E.def({
    id: 'region', ch: '四、核心營運挑戰與風險', panel: 'p-region', n: 2, tone: 'night', ramp: 2,
    cams: [{ t: [0, 0, 0], d: 30, az: 18, el: 54 }, { t: [0, 0, -6], d: 48, az: 12, el: 50 }],
    build(g, s) {
      const gm = E.rboxGeo(0.98, 0.98, 0.98, 0.14, 0.06);
      s.ca = E.inst(gm, M.acc, 95, g); s.ot = E.inst(gm, M.white, 5, g);
      s.cells = []; for (let i = 0; i < 100; i++) { const c = i % 10, r = Math.floor(i / 10); s.cells.push(V(-5.4 + c * 1.2, 0, -5.4 + r * 1.2)); }
      const dest = [[-15, -17, '東南亞'], [1, -24, '印度'], [16, -17, '日韓']];
      s.tr = dest.map(([x, z, nm]) => {
        E.rbox(4.4, 0.4, 4.4, M.white, g, x, 0, z, 0.4);
        L(s, nm, [x, 0.6, z - 2.6], { cls: 'mid c', b: 1 });
        const pts = [V(4.8, 0, -6.6), V(4.8, 0, -8.5), V(x, 0, -8.5 - Math.min(Math.abs(x - 4.8), 6)), V(x, 0, z + 2.2)];
        return E.strip(pts, 0.32, g, { y: 0.04, dash: 1.4, c1: '#efece7' });
      });
      L(s, '<span class="y">逾 95%</span>最終銷往中國大陸', [-0.6, 1.6, -0.6], { cls: 'c' });
      L(s, '拓展中', [1, 0.5, -12], { cls: 'acc', b: 1 });
    },
    update(s, dt, t) {
      const k0 = s.k(0), k1 = s.k(1);
      for (let i = 0; i < 100; i++) {
        const v = eout(stag(k0, i, 100, 0.8)), p = s.cells[i];
        if (i < 95) E.setI(s.ca, i, p.x, (1 - v) * 6, p.z, Math.max(0.001, v));
        else {
          const j = i - 95, tr = s.tr[j % 3];
          let q = p.clone(), sc = v;
          if (k1 > 0.01) {
            const u = ((t * 0.12 + j * 0.37) % 1);
            const pts = tr.pts, seg = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(seg));
            const on = pts[k].clone().lerp(pts[k + 1], seg - k);
            q.lerp(on, k1); sc = v * (1 - 0.4 * k1);
          }
          E.setI(s.ot, j, q.x, q.y + (1 - v) * 6, q.z, Math.max(0.001, sc));
        }
      }
      s.ca.instanceMatrix.needsUpdate = true; s.ot.instanceMatrix.needsUpdate = true;
      s.tr.forEach((tr, i) => tr.set(stag(k1, i, 3, 0.4)));
    }
  });

  /* ===== 16 四項內部挑戰 ===== */
  E.def({
    id: 'inner', ch: '四、核心營運挑戰與風險', panel: 'p-inner', n: 5, tone: 'night',
    cams: [{ t: [-2, 3, 0], d: 60, az: 8, el: 38 }, { t: [-28, 5, 0], d: 28, az: 20, el: 18 }, { t: [-10, 1, 0], d: 32, az: 14, el: 40 }, { t: [8, 3, 0], d: 30, az: 10, el: 22 }, { t: [24, 1, 0], d: 34, az: 0, el: 44 }],
    build(g, s) {
      // 一：逐層失真
      const NM = ['終端工廠', '經銷商', '代理商', '九齊總部'];
      s.wv = NM.map((nm, i) => {
        const y = 1 + i * 3;
        const gm = M.glass.clone(); gm.opacity = 0.14;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), gm); pl.rotation.x = -PI / 2; pl.position.set(-27, y, 0); g.add(pl);
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(9, 7)), new THREE.LineBasicMaterial({ color: lin('#8e8a84'), transparent: true, opacity: 0.6 }));
        ed.rotation.x = -PI / 2; ed.position.set(-27, y, 0); g.add(ed);
        L(s, nm, [-22.2, y, 0], { cls: 'mute', anchor: 'l', dx: 6, until: 1 });
        return { y, im: flowDots(g, 56, i === 0 ? M.accGlow : tint(M.white, i === 3 ? '#d6d2cb' : '#eeeae4'), 0.13) };
      });
      E.cyl(0.05, 0.05, 10, M.mid, g, -31.5, 1, 3.5, 6);
      L(s, '資訊由下往上逐層失真', [-27, 12.4, 0], { cls: 'acc mid c', b: 1, until: 1 });
      // 二：集中
      s.agm = [];
      for (let i = 0; i < 8; i++) { const m = M.white.clone(); E.rbox(1.5, 1.2, 1.5, m, g, -9 - 5.6 + i * 1.6, 0, -2, 0.2); if (i < 4) s.agm.push(m); }
      E.rbox(12, 0.6, 1.4, tint(M.white, '#6a6e75'), g, -9, 0, 2, 0.15);
      s.c62 = E.box(1, 0.64, 1.44, M.acc, g, -15, 0, 2); s.c62.geometry.translate(0.5, 0, 0);
      L(s, '前四大代理商約 62%', [-15, 0.8, 3.4], { cls: 'acc', anchor: 't', dx: 0, b: 2, until: 2 });
      // 三：語音 IC 與 MCU
      const bars = [[9 - 4.6, 53, '#a39d94', '2022'], [9 - 2.6, 31, '#a39d94', '2026 上半年'], [9 + 2.6, 45, C_ACC, '2022'], [9 + 4.6, 68, C_ACC, '2026 上半年']];
      s.bars = bars.map(([x, v, col, yr]) => {
        const m = E.mesh(E.rboxGeo(1.6, 1, 1.6, 0.15, 0.05), tint(M.white, col), g, x, 0, 0);
        L(s, `${v}%<small>${yr}</small>`, [x, 0, 0], { cls: 'c', b: 3, until: 3, pos: () => V(x, m.scale.y + 0.4, 0) });
        return { m, h: v * 0.12 };
      });
      L(s, '語音 IC<small>工具護城河在這裡</small>', [9 - 3.6, 0, 2], { cls: 'mid c', anchor: 't', b: 3, until: 3 });
      L(s, 'MCU<small>差異化不足</small>', [9 + 3.6, 0, 2], { cls: 'mid c acc', anchor: 't', b: 3, until: 3 });
      // 四：改版延誤
      E.rbox(17, 0.14, 0.3, M.gray, g, 27, 0, 1.5, 0.05);
      s.plan = E.box(1, 0.7, 1.4, M.white, g, 19, 0, -0.6); s.plan.geometry.translate(0.5, 0, 0);
      s.delay = E.box(1, 0.7, 1.4, M.acc, g, 27, 0, -0.6); s.delay.geometry.translate(0.5, 0, 0);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 5), new THREE.MeshBasicMaterial({ color: lin('#efece7'), transparent: true, opacity: 0.5 }));
      wall.position.set(31, 2.5, -0.6); g.add(wall);
      L(s, '兩年前察覺趨勢<small>規劃縮小晶片面積、降本約 15%</small>', [19, 0.9, -1.6], { anchor: 'b', cls: 'c', b: 4 });
      L(s, '技術瓶頸<small>延誤近一年</small>', [30, 0.9, 0.8], { anchor: 't', cls: 'acc c', b: 4 });
      L(s, '2025 價格戰', [31, 5.2, -0.6], { cls: 'mute c', b: 4 });
    },
    update(s, dt, t) {
      s.wv.forEach((w, li) => {
        for (let i = 0; i < 56; i++) {
          const x = -31 + i * (8 / 55);
          const noise = li * 0.55 * (Math.sin(i * 12.9898 + t * (3 + li)) * 0.6 + Math.sin(i * 4.1 + t * 7.3) * 0.4);
          const z = Math.sin(i * 0.36 - t * 2.2 + li * 0.25) * (1.6 - li * 0.15) + noise;
          E.setI(w.im, i, x, w.y + 0.08, z, 1);
        }
        w.im.instanceMatrix.needsUpdate = true;
      });
      const k2 = s.k(2);
      s.agm.forEach(m => lerpC(m, WHITE, ACC, k2));
      s.c62.scale.x = Math.max(0.001, 7.44 * k2);
      const k3 = s.k(3);
      s.bars.forEach((b, i) => { b.m.scale.y = Math.max(0.001, b.h * eout(stag(k3, i, 4, 0.4))); });
      const k4 = s.k(4);
      s.plan.scale.x = Math.max(0.001, 8 * clamp(k4 * 1.6));
      s.delay.scale.x = Math.max(0.001, 6 * clamp(k4 * 1.6 - 0.6));
    }
  });

  /* ===== 17 客戶分層 ===== */
  E.def({
    id: 'global', ch: '五、廠商未來市場佈局', panel: 'p-global', n: 2,
    cams: [{ t: [-2, 2, -4], d: 64, az: 14, el: 48 }, { t: [-4, 1, 10], d: 50, az: 10, el: 44 }],
    build(g, s) {
      const r = rng(17);
      s.fA = []; s.fB = []; s.big = [];
      for (let i = 0; i < 40; i++) {
        const big = i < 8;
        const a = r() * PI * 2, d = 1.5 + Math.sqrt(r()) * 5.5;
        s.fA.push(V(Math.cos(a) * d, 0, Math.sin(a) * d));
        if (big) { const c = i % 4, rr = Math.floor(i / 4); s.fB.push(V(-13 + c * 2.8, 0, 8 + rr * 2.6)); }
        else s.fB.push(V(9 + (r() - 0.5) * 10, 0, 10 + (r() - 0.5) * 6));
        s.big.push(big);
      }
      s.im = E.inst(GEO.factory, M.white, 40, g);
      s.rot = s.fA.map(() => r() * PI * 2);
      const dest = [[-22, -12, '歐美日'], [-6, -25, '東南亞'], [10, -24, '印度'], [24, -10, '中南美']];
      s.tm = new THREE.MeshStandardMaterial({ color: lin('#8e8a84'), transparent: true, opacity: 1, roughness: 0.6 });
      s.arcs = dest.map(([x, z, nm]) => {
        E.rbox(5, 0.4, 5, M.white, g, x, 0, z, 0.4);
        L(s, nm, [x, 0.6, z - 2.8], { cls: 'mid c' });
        const cv = new THREE.QuadraticBezierCurve3(V(0, 1, 0), V(x * 0.5, 11, z * 0.5), V(x, 0.6, z));
        E.curveTube(cv, 0.09, s.tm, g, 60, 6);
        return cv;
      });
      s.dots = flowDots(g, 16, M.accGlow, 0.26);
      const ch = E.chip({ w: 2.6, h: 0.5, n: 8 }); ch.position.set(0, 0, 18); g.add(ch);
      s.feed = E.strip([V(0, 0, 16.4), V(0, 0, 6)], 0.4, g, { y: 0.04 });
      L(s, '九齊標準化晶片', [0, 1.2, 19.8], { cls: 'c', anchor: 't' });
      L(s, '中國大陸製造與貿易網絡', [0, 2.6, 0], { cls: 'mid c', until: 0 });
      L(s, 'Tier 1 品牌代工廠<small>高可靠度＋完整開發工具</small>', [-9, 2.8, 9.3], { cls: 'mid c', b: 1 });
      L(s, '中國自有品牌與中小型工廠<small>高性價比＋短交期 OTP</small>', [9, 2.4, 10], { cls: 'mid c acc', b: 1 });
    },
    update(s, dt, t) {
      const k1 = s.k(1);
      s.fA.forEach((a, i) => {
        const v = eout(stag(k1, i, 40, 0.5)), b = s.fB[i];
        E.setI(s.im, i, lerp(a.x, b.x, v), Math.sin(v * PI) * 1.5, lerp(a.z, b.z, v), s.big[i] ? 1.15 : 0.6, s.rot[i] * (1 - v * (s.big[i] ? 1 : 0)));
      });
      s.im.instanceMatrix.needsUpdate = true;
      s.feed.set(s.k(0));
      s.tm.opacity = 1 - 0.75 * k1;
      const amp = 1 - k1;
      s.arcs.forEach((cv, i) => { for (let j = 0; j < 4; j++) { const p = cv.getPoint((t * 0.25 + j / 4) % 1); E.setI(s.dots, i * 4 + j, p.x, p.y, p.z, Math.max(0.001, amp)); } });
      s.dots.instanceMatrix.needsUpdate = true;
    }
  });

  /* ===== 18 新興應用 ===== */
  E.def({
    id: 'apps', ch: '五、廠商未來市場佈局', panel: 'p-apps', n: 2,
    cams: [{ t: [0, 1, -2], d: 78, az: 14, el: 50 }, { t: [-5, 2, -5], d: 44, az: 12, el: 38 }],
    build(g, s) {
      const T = [[-12, -2, '智慧藥盒', 'pill', 1], [-1, 7, '充電器', 'charger'], [7, -9, '電熱水壺', 'kettle', 1], [17, 4, '電動車提示音', 'ev'],
        [-21, 9, '智慧照明與安防'], [-23, -10, '消費性小家電'], [-2, -18, '個人護理'], [15, -21, '互動式玩具'], [26, -7, '馬達控制'], [27, 13, '無線遙控'], [7, 17, '鋰電池電源管理']];
      s.tiles = T.map(([x, z, nm, md, focus]) => {
        const grp = new THREE.Group(); grp.position.set(x, 0, z); g.add(grp);
        const m = M.white.clone();
        E.rbox(5, 0.5, 5, m, grp, 0, 0, 0, 0.5);
        const top = new THREE.Group(); top.position.y = 0.5; grp.add(top);
        if (md === 'pill') pillbox(top);
        else if (md === 'charger') { const c = charger(top); c.position.x = -0.9; }
        else if (md === 'kettle') kettle(top, 1);
        else if (md === 'ev') ev(top);
        else { const c = E.chip({ w: 1.8, d: 1.2, h: 0.4, n: 4, type: 'sop', text: false, mat: M.dark }); top.add(c); }
        const ring = md ? soundRings(grp, 0, 0, 0.56) : null;
        if (focus) L(s, nm, [0, 0, 0], { cls: 'mid c', pos: () => V(x, grp.position.y + 4.2, z) });
        else L(s, nm, [x, md ? 3.4 : 2, z], { cls: md ? 'c' : 'c mute', until: 0 });
        return { grp, m, focus: !!focus, ring };
      });
      L(s, '銀髮醫療照護', [-12, 6, -2], { cls: 'acc mid c', b: 1, dy: -26 });
      L(s, '智能家電語音互動', [7, 6.4, -9], { cls: 'acc mid c', b: 1, dy: -26 });
      s.accM = M.acc;
    },
    update(s, dt, t) {
      const k1 = s.k(1);
      s.tiles.forEach((o, i) => {
        if (o.focus) { o.grp.position.y = 1.8 * eout(k1); lerpC(o.m, WHITE, TINT, k1); }
        else { o.grp.position.y = -0.2 * k1; lerpC(o.m, WHITE, GRAYC, k1); }
        if (o.ring) o.ring.update(t + i * 0.3, o.focus ? 1 : 1 - 0.8 * k1);
      });
    }
  });

  /* ===== 19 三項方案 ===== */
  E.def({
    id: 'plan', ch: '六、本組的創新解決方案', panel: 'p-plan', n: 3, ramp: 1.4,
    cams: [{ t: [-27, 4, -1], d: 40, az: 12, el: 24 }, { t: [-1, 3, -1], d: 34, az: 10, el: 22 }, { t: [31, 1, 3], d: 40, az: 8, el: 38 }],
    build(g, s) {
      // 方案一：資料庫
      const X1 = -26;
      for (let i = 0; i < 3; i++) { E.cyl(2.2, 2.2, 0.9, M.white, g, X1, i * 1.1, 0, 48); E.cyl(2.23, 2.23, 0.14, M.acc, g, X1, i * 1.1 + 0.7, 0, 48); }
      E.rbox(3, 0.4, 3, M.white, g, X1 - 9, 0, 4, 0.3); E.rbox(1.6, 1, 1.6, M.white, g, X1 - 9, 0.4, 4, 0.2);
      E.rbox(3, 0.4, 3, M.white, g, X1 + 9, 0, 4, 0.3);
      const pw = E.inst(GEO.pawn, M.graphite, 1, g); E.setI(pw, 0, X1 + 9, 0.4, 4, 1);
      s.c1 = [new THREE.QuadraticBezierCurve3(V(X1 - 9, 1.6, 4), V(X1 - 5, 6, 3), V(X1, 3.6, 0)), new THREE.QuadraticBezierCurve3(V(X1 + 9, 1.8, 4), V(X1 + 5, 6, 3), V(X1, 3.6, 0))];
      s.c1.forEach(c => E.curveTube(c, 0.05, M.mid, g, 40, 6));
      s.d1 = flowDots(g, 20, M.accGlow, 0.2);
      E.box(16, 0.08, 0.16, M.acc, g, X1, 6, -6);
      s.price = E.inst(new THREE.SphereGeometry(0.16, 10, 8), M.white.clone(), 70, g);
      s.pc = []; for (let i = 0; i < 70; i++) s.price.setColorAt(i, lin('#2a2d32'));
      s.alert = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: lin(C_ACC), transparent: true, opacity: 0, depthWrite: false }));
      s.alert.rotation.x = PI / 2; s.alert.position.set(X1, 3.4, 0); g.add(s.alert);
      L(s, '代理商報備', [X1 - 9, 0.4, 6], { cls: 'c', anchor: 't', only: 0 });
      L(s, '業務走訪', [X1 + 9, 0.4, 6], { cls: 'c', anchor: 't', only: 0 });
      L(s, '交叉核對', [X1, 4.6, 0], { cls: 'mid c', only: 0 });
      L(s, '價格警戒線', [X1 + 8.4, 6, -6], { cls: 'acc', anchor: 'l', dx: 6, only: 0 });
      L(s, '競品報價', [X1 - 8.4, 7.6, -6], { cls: 'mute', anchor: 'r', dx: -6, only: 0 });
      // 方案二：MCU 配置工具
      E.cyl(3, 3, 0.6, M.white, g, 0, 0, 0, 48);
      const c2 = E.chip({ w: 4, h: 0.6, n: 12 }); c2.position.y = 0.6; g.add(c2);
      const ui = new THREE.Group(); ui.position.set(0, 3.6, -6.5); ui.rotation.x = -0.12; g.add(ui);
      E.mesh(E.rboxGeo(11, 0.3, 6.6, 0.4, 0.08).clone().rotateX(PI / 2), M.paper, ui, 0, 0, 0);
      s.knobs = [];
      ['觸控靈敏度', '馬達轉速', '充放電保護'].forEach((nm, i) => {
        const y = 1.8 - i * 1.8;
        E.box(6, 0.12, 0.12, M.graphite, ui, 1.4, y - 0.06, 0.25);
        const kb = E.mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 24), M.acc, ui, 0, y, 0.32); kb.rotation.x = PI / 2;
        s.knobs.push(kb);
        L(s, nm, [-2.1, y, 0.3], { parent: ui, anchor: 'r', dx: -4, only: 1 });
      });
      s.code = E.inst(E.rboxGeo(0.9, 0.1, 0.14, 0.03, 0.02), M.acc, 24, g, false);
      s.moat = halfRing(5.6, 0.28, 1.8, -PI / 2, PI, M.white.clone(), g);
      L(s, '勾選參數，自動生成程式', [0, 7.4, -6.5], { cls: 'mid c', only: 1 });
      L(s, '把工具護城河延伸到 MCU', [6, 2.4, 3.6], { cls: 'acc mid', anchor: 'l', only: 1 });
      // 方案三：語音公板
      const X3 = 26;
      E.rbox(6.4, 0.26, 4.2, M.graphite, g, X3, 0.4, 0, 0.2);
      [[-2.8, -1.7], [2.8, -1.7], [-2.8, 1.7], [2.8, 1.7]].forEach(([x, z]) => E.cyl(0.14, 0.14, 0.4, M.metal, g, X3 + x, 0, z, 8));
      s.parts = [];
      const add = (o, x, z) => { o.userData.home = V(X3 + x, 0.66, z); g.add(o); s.parts.push(o); return o; };
      const cob = new THREE.Group(); E.mesh(new THREE.SphereGeometry(0.95, 40, 16, 0, PI * 2, 0, PI / 2).scale(1, 0.32, 1), M.dark, cob, 0, 0, 0); add(cob, -1.5, -0.6);
      const spk = new THREE.Group(); E.cyl(1, 1, 0.45, M.dark, spk, 0, 0, 0, 32); E.mesh(new THREE.ConeGeometry(0.85, 0.3, 32).rotateX(PI), M.metal, spk, 0, 0.6, 0); add(spk, 1.6, 0.4);
      const mem = new THREE.Group(); E.rbox(1.2, 0.35, 0.9, M.white, mem, 0, 0, 0, 0.1); add(mem, -1.4, 1.2);
      const caps = new THREE.Group(); for (let i = 0; i < 3; i++) E.cyl(0.22, 0.22, 0.6, M.white, caps, i * 0.6 - 0.6, 0, 0, 16); add(caps, 0.6, -1.4);
      s.mods = E.inst(E.rboxGeo(2.2, 0.16, 1.5, 0.1, 0.04), M.graphite, 6, g);
      s.mpath = [V(X3 + 3.6, 0.2, 0), V(X3 + 9, 0.2, 0), V(X3 + 13, 0.2, 5)];
      s.s3 = E.strip([V(X3 + 3.4, 0, 0), V(X3 + 9, 0, 0), V(X3 + 14, 0, 5)], 0.4, g, { y: 0.04 });
      factories(g, [[X3 + 13, 7.5, 0.7], [X3 + 15.5, 6, 0.7], [X3 + 15, 8.8, 0.7, 1], [X3 + 12, 9.6, 0.7, 2]]);
      L(s, '語音 IC<small>COB 晶粒直封</small>', [X3 - 1.5, 1.6, -0.6], { cls: 'c', only: 2 });
      L(s, '多國語音庫', [X3 - 1.4, 1.6, 1.4], { cls: 'c', anchor: 't', dy: 16, only: 2 });
      L(s, '低功耗公板', [X3, 0.5, 2.3], { cls: 'c mute', anchor: 't', dy: 26, only: 2 });
      L(s, '方案商標準模組 → 代理商 → 工廠', [X3 + 12, 3.2, 7.5], { cls: 'acc mid c', only: 2 });
    },
    update(s, dt, t) {
      const x0 = s.x(0), x1 = s.x(1), x2 = s.x(2);
      // 方案一
      for (let i = 0; i < 20; i++) { const c = s.c1[i % 2]; const p = c.getPoint((t * 0.35 + i / 10) % 1); E.setI(s.d1, i, p.x, p.y, p.z, Math.max(0.001, x0)); }
      s.d1.instanceMatrix.needsUpdate = true;
      const cyc = (t % 9) / 9;
      let dip = false;
      for (let i = 0; i < 70; i++) {
        const u = i / 69, x = -26 - 8 + u * 16;
        const gx = (u - cyc * 1.4 + 0.2) * 7;
        const y = 7.3 + Math.sin(u * 9 + t * 0.8) * 0.35 - 2.4 * Math.exp(-gx * gx);
        const below = y < 6;
        if (below) dip = true;
        E.setI(s.price, i, x, y, -6, 1);
        s.price.setColorAt(i, below ? lin(C_ACC) : lin('#2a2d32'));
      }
      s.price.instanceMatrix.needsUpdate = true; s.price.instanceColor.needsUpdate = true;
      const ap = (t * 1.2) % 1;
      s.alert.scale.setScalar(2.4 + ap * 4); s.alert.material.opacity = dip ? (1 - ap) * 0.8 * x0 : 0;
      // 方案二
      s.knobs.forEach((kb, i) => { kb.position.x = -1.2 + 2.6 * (1 + Math.sin(t * (0.7 + i * 0.23) + i * 2)) * x1 + 0.2; });
      for (let i = 0; i < 24; i++) { const u = (t * 0.5 + i / 24) % 1; const a = V(lerp(-3, 3, (i % 6) / 5), 3.2, -6.2), b = V(0, 1.4, 0); const p = a.lerp(b, u); p.y += Math.sin(u * PI) * 1.6; E.setI(s.code, i, p.x, p.y, p.z, Math.max(0.001, x1 * (1 - u * 0.6))); }
      s.code.instanceMatrix.needsUpdate = true;
      s.moat.scale.y = Math.max(0.001, eout(s.k(1)));
      // 方案三
      const k2 = s.k(2);
      s.parts.forEach((o, i) => { const v = eout(stag(k2, i, 4, 0.6)); o.position.copy(o.userData.home); o.position.y += (1 - v) * 7; o.rotation.y = (1 - v) * 2; o.visible = v > 0.001; });
      s.s3.set(clamp(k2 * 1.4 - 0.4));
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.18 + i / 6) % 1, seg = u * 2, k = Math.min(1, Math.floor(seg));
        const p = s.mpath[k].clone().lerp(s.mpath[k + 1], seg - k);
        E.setI(s.mods, i, p.x, p.y + 0.1, p.z, Math.max(0.001, x2 * Math.sin(u * PI) * 1.2));
      }
      s.mods.instanceMatrix.needsUpdate = true;
    }
  });

  /* ===== 20 三方價值共創 ===== */
  E.def({
    id: 'value', ch: '六、本組的創新解決方案', panel: 'p-value', n: 4,
    cams: [{ t: [0, 1, 0], d: 46, az: 0, el: 48 }, { t: [0, 1, -5], d: 36, az: 0, el: 42 }, { t: [-6, 1, 3], d: 36, az: -32, el: 40 }, { t: [6, 1, 3], d: 36, az: 32, el: 40 }],
    build(g, s) {
      const P = [V(0, 0, -11), V(-10.5, 0, 7), V(10.5, 0, 7)], NM = ['九齊科技', '代理商與方案商', '終端製造工廠'];
      s.ped = P.map((p, i) => {
        const m = M.white.clone();
        E.cyl(3.4, 3.4, 0.8, m, g, p.x, 0, p.z, 48);
        L(s, NM[i], [p.x, 3.4, p.z + (i ? 4.4 : -3.6)], { cls: 'mid c', anchor: i ? 't' : 'b' });
        return m;
      });
      const c = E.chip({ w: 2.8, h: 0.5, n: 8 }); c.position.set(P[0].x, 0.8, P[0].z); g.add(c);
      [[-1, -0.6], [0.9, -0.8], [0, 1]].forEach(([x, z]) => E.rbox(1.3, 0.9, 1.3, M.white, g, P[1].x + x, 0.8, P[1].z + z, 0.2));
      [[-0.9, 0.9], [1.2, 0.6]].forEach(([x, z]) => E.rbox(0.8, 0.8, 0.8, M.graphite, g, P[1].x + x, 0.8, P[1].z + z, 0.12));
      factories(g, [[P[2].x - 1.2, P[2].z - 0.8, 0.75], [P[2].x + 1.1, P[2].z - 1, 0.75, 0.5], [P[2].x, P[2].z + 1.1, 0.75, 1], [P[2].x + 1.6, P[2].z + 1.2, 0.6]].map(f => { const o = [f[0], f[1], f[2], f[3]]; return o; }));
      g.children[g.children.length - 1].position.y = 0.8;
      s.ed = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => {
        const A = P[a], B = P[b], d = B.clone().sub(A).normalize();
        return E.strip([A.clone().addScaledVector(d, 3.6), B.clone().addScaledVector(d, -3.6)], 0.5, g, { y: 0.04 });
      });
      s.VP = P;
      s.dots = flowDots(g, 18, M.accGlow, 0.24);
      L(s, '長期策略夥伴', [0, 0.5, 1.4], { cls: 'acc mid c', anchor: 'c' });
    },
    update(s, dt, t) {
      const k0 = s.k(0);
      s.ed.forEach((e, i) => e.set(stag(k0, i, 3, 0.5)));
      s.ped.forEach((m, i) => lerpC(m, WHITE, ACC, s.x(i + 1)));
      for (let i = 0; i < 18; i++) {
        const u = (t * 0.07 + i / 18) % 1, seg = u * 3, k = Math.floor(seg), f = seg - k;
        const A = s.VP[k], B = s.VP[(k + 1) % 3];
        const p = A.clone().lerp(B, f);
        const edge = Math.min(f, 1 - f);
        E.setI(s.dots, i, p.x, 0.5, p.z, Math.max(0.001, k0 * clamp(edge * 6)));
      }
      s.dots.instanceMatrix.needsUpdate = true;
    }
  });

  /* ===== 21 結論：俯瞰整段旅程 ===== */
  const RECAP = [[1, '公司沿革'], [3, '產業鏈'], [5, '外部環境'], [6, '營運回升'], [7, '產品結構'], [9, '通路網絡'], [10, '人力資源'], [11, '護城河'], [12, '產業五力'], [13, '價格戰'], [14, '產能排擠'], [15, '區域集中'], [16, '內部挑戰'], [17, '客戶分層'], [18, '新興應用'], [19, '三項方案'], [20, '價值共創']];
  E.def({
    id: 'concl', ch: '七、結論與未來建議', panel: 'p-concl', n: 4, fog: [900, 3600], dwell: 7,
    cams: [{ t: [0, 0, 0], d: 700, az: 10, el: 60 }],
    build(g, s) {
      const ctr = V(250, 0, -300).sub(s.P);
      s.c.cams = [0, 1, 2, 3].map(i => ({ t: [ctr.x, 0, ctr.z], d: 700 - i * 14, az: 8 + i * 4, el: 60 }));
      RECAP.forEach(([j, nm]) => L(s, nm, E.pos[j].clone().add(V(0, 8, 0)), { world: true, cls: 'mute c' }));
    }
  });

  /* ===== 22 經營建議 ===== */
  E.def({
    id: 'advice', ch: '七、結論與未來建議', panel: 'p-advice', n: 2,
    cams: [{ t: [-2, 5, -3], d: 44, az: 18, el: 22 }, { t: [6, 2, 0], d: 30, az: 14, el: 38 }],
    build(g, s) {
      E.rbox(0.8, 12, 0.8, M.white, g, -8, 0, -9, 0.12); E.rbox(0.8, 12, 0.8, M.white, g, 8, 0, -9, 0.12); E.rbox(16.8, 0.8, 0.8, M.white, g, 0, 12, -9, 0.12);
      L(s, '2026 獲利窗口期', [0, 13.6, -9], { cls: 'mid c' });
      s.steps = [];
      for (let i = 0; i < 5; i++) { const m = E.rbox(2.2, 1.2 + i * 0.8, 4, i === 4 ? M.acc : M.white, g, -12 + i * 2.3, 0, 0, 0.2); s.steps.push(m); }
      L(s, '中長期產能保障<small>＋階梯式價格協議</small>', [-7.4, 6.6, 0], { cls: 'mid c' });
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 0.4, 6)), new THREE.LineBasicMaterial({ color: lin('#55595f') }));
      outline.position.set(8, 0.5, 1); g.add(outline);
      s.die = E.die(6, 0.4, 6, 9); s.die.position.set(8, 0.3, 1); g.add(s.die);
      E.rbox(7.4, 0.3, 7.4, M.paper, g, 8, 0, 1, 0.3);
      L(s, '晶片面積縮小<small>降本約 15%</small>', [8, 2, -2.6], { cls: 'mid c acc', b: 1 });
    },
    update(s) {
      const k0 = s.k(0);
      s.steps.forEach((m, i) => { const v = eout(stag(k0, i, 5, 0.6)); m.scale.y = Math.max(0.001, v); });
      const k1 = s.k(1);
      const sc = lerp(1, 0.922, k1);
      s.die.scale.set(sc, 1, sc);
    }
  });

  /* ===== 23 訪談反思 ===== */
  E.def({
    id: 'reflect', ch: '七、結論與未來建議', panel: 'p-reflect', n: 1, dwell: 14,
    cams: [{ t: [10, 2, 0], d: 42, az: 16, el: 24 }],
    build(g, s) {
      const mx = -9;
      E.cyl(1.7, 1.9, 0.35, M.graphite, g, mx, 0, 0, 40);
      E.cyl(0.12, 0.12, 4.2, M.metal, g, mx, 0.35, 0, 12);
      const cap = new THREE.Group(); cap.position.set(mx, 5.4, 0); cap.rotation.z = 0.25; g.add(cap);
      E.cyl(0.75, 0.75, 1.6, M.metal, cap, 0, -0.8, 0, 32);
      E.mesh(new THREE.SphereGeometry(0.75, 32, 16, 0, PI * 2, 0, PI / 2), M.metal, cap, 0, 0.8, 0);
      for (let i = 0; i < 5; i++) E.mesh(new THREE.TorusGeometry(0.77, 0.035, 6, 36), M.dark, cap, 0, -0.5 + i * 0.32, 0).rotation.x = PI / 2;
      const n = 140;
      s.bars = E.inst(E.rboxGeo(0.13, 1, 0.5, 0.04, 0.02), M.white.clone(), n, g);
      s.hs = [];
      const r = rng(70);
      let h = 1;
      for (let i = 0; i < n; i++) { h = clamp(h + (r() - 0.5) * 1.2, 0.3, 3.4); s.hs.push(h); s.bars.setColorAt(i, i < 60 ? lin('#2a2d32') : lin(C_ACC)); }
      E.box(28.4, 0.06, 0.2, M.gray, g, 10, 0, 1);
      E.cyl(0.04, 0.04, 5, M.dark, g, 8, 0, 0, 6);
      L(s, '原訂 30 分鐘', [8, 5.2, 0], { cls: 'c' });
      L(s, '實際約 70 分鐘', [24, 4, 0], { cls: 'acc c' });
      L(s, '訪談錄音', [-4, 0.2, 1.2], { cls: 'mute', anchor: 't' });
    },
    update(s, dt, t) {
      const k = s.k(0);
      for (let i = 0; i < 140; i++) {
        const v = stag(k, i, 140, 0.7);
        const hh = s.hs[i] * (0.82 + 0.18 * Math.sin(t * 3 + i * 0.7)) * v;
        E.setI(s.bars, i, -4 + i * 0.2, 0, 0, 1, 0, Math.max(0.001, hh));
      }
      s.bars.instanceMatrix.needsUpdate = true;
    }
  });

  /* ===== 24 感謝 ===== */
  E.def({
    id: 'thanks', ch: '結尾', panel: 'p-thanks', n: 1, at: 0, orbit: 2.6, dwell: 12,
    cams: [{ t: [2, 2, 0], d: 46, az: -34, el: 32 }]
  });

  E.start();
})();
