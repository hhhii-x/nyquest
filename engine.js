'use strict';
/* 九齊科技簡報：3D 引擎（場景管理、鏡頭飛行、訊號線、標籤、共用模型） */
window.E = (function () {
  const $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const eout = t => 1 - Math.pow(1 - t, 3);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D2R = Math.PI / 180;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // 錯開：v 為 0..1，第 i 個（共 n 個）在 spread 範圍內依序開始
  const stag = (v, i, n, spread = 0.6) => clamp((v - (n > 1 ? (i / (n - 1)) * spread : 0)) / (1 - spread));

  const PAL = {
    bg: '#e8e5e0', bgN: '#16181b', warm: '#2a1f18',
    board: '#e2dfd9', boardN: '#23262a',
    trace: '#cdc8c0', traceN: '#3a3e44',
    acc: '#d9401f'
  };

  /* ---------- 渲染器 ---------- */
  let R = null, ok = true;
  const canvas = $('#gl');
  try {
    R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { ok = false; }
  if (!ok || !R) {
    $('#load').textContent = '此裝置無法顯示 3D 場景，仍可用方向鍵瀏覽文字內容。';
  }
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 4000);
  const bgCol = new THREE.Color(PAL.bg);
  scene.background = bgCol;
  scene.fog = new THREE.Fog(PAL.bg, 90, 330);
  if (ok) {
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    R.outputEncoding = THREE.sRGBEncoding;
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  /* ---------- 環境光照（給金屬反射用） ---------- */
  function makeEnv() {
    if (!ok) return null;
    const pm = new THREE.PMREMGenerator(R);
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.41, 0.4), side: THREE.BackSide })));
    const pan = (w, h, x, y, z, rx, ry, c) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
    };
    pan(14, 10, 0, 4.9, 0, Math.PI / 2, 0, new THREE.Color(2.6, 2.55, 2.5));
    pan(8, 4, -9.9, 1.5, 0, 0, Math.PI / 2, new THREE.Color(1.7, 1.65, 1.6));
    pan(6, 3, 9.9, 2, 2, 0, -Math.PI / 2, new THREE.Color(1.2, 1.22, 1.28));
    pan(20, 20, 0, -4.9, 0, Math.PI / 2, 0, new THREE.Color(0.16, 0.16, 0.17));
    const rt = pm.fromScene(s, 0.035);
    pm.dispose();
    return rt.texture;
  }
  const env = makeEnv();

  /* ---------- 材質 ---------- */
  const std = (h, r = 0.6, m = 0, x = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(h), roughness: r, metalness: m }, x));
  const M = {
    white: std('#f3f1ed', 0.55),
    paper: std('#fbfaf7', 0.7),
    graphite: std('#2a2d32', 0.42, 0.05),
    dark: std('#3c4046', 0.5),
    gray: std('#bcb7af', 0.6),
    mid: std('#8e8a84', 0.6),
    acc: std(PAL.acc, 0.45),
    metal: std('#d6d3ce', 0.28, 1, { envMap: env, envMapIntensity: 1 }),
    copper: std('#c27a44', 0.32, 1, { envMap: env, envMapIntensity: 1.1 }),
    silicon: std('#59616d', 0.25, 0.55, { envMap: env, envMapIntensity: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: lin('#ffffff'), roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, envMap: env, depthWrite: false, side: THREE.DoubleSide }),
    accGlow: new THREE.MeshBasicMaterial({ color: lin(PAL.acc) }),
    deco: std('#f0eee9', 0.6),
    decoDark: std('#c9c4bc', 0.6)
  };
  const tint = (mat, h) => { const m = mat.clone(); m.color = lin(h); return m; };

  /* ---------- 幾何工具 ---------- */
  function rrect(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    r = Math.min(r, w / 2 - 1e-3, d / 2 - 1e-3);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  const geoCache = {};
  function rboxGeo(w, h, d, r = 0.25, b = 0.07) {
    const key = [w, h, d, r, b].map(v => v.toFixed(3)).join();
    if (geoCache[key]) return geoCache[key];
    b = Math.min(b, h / 2.2, w / 4, d / 4);
    const g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, d - 2 * b, Math.max(0.002, r - b)), {
      depth: Math.max(0.002, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5
    });
    g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
    return (geoCache[key] = g);
  }
  function arcGeo(r0, r1, a0, a1, h, seg = 48) {
    const s = new THREE.Shape();
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
    g.rotateX(-Math.PI / 2);
    return g;
  }
  function merge(parts) {
    const gs = parts.map(g => (g.index ? g.toNonIndexed() : g));
    let n = 0; gs.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
    let o = 0;
    gs.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.BufferAttribute(P, 3));
    r.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    return r;
  }
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const rbox = (w, h, d, mat, parent, x = 0, y = 0, z = 0, r) => mesh(rboxGeo(w, h, d, r === undefined ? Math.min(w, d) * 0.08 : r, Math.min(0.08, h * 0.3)), mat, parent, x, y, z);
  const box = (w, h, d, mat, parent, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat, parent, x, y, z);
  const cyl = (rt, rb, h, mat, parent, x = 0, y = 0, z = 0, seg = 40) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), mat, parent, x, y, z);

  function factoryGeo() {
    const parts = [new THREE.BoxGeometry(2, 1, 1.4).translate(0, 0.5, 0)];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.667, 0); s.lineTo(0, 0.42); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false });
      g.translate(-1 + i * 0.667, 1, -0.7); parts.push(g);
    }
    parts.push(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10).translate(0.72, 1.45, 0.42));
    return merge(parts);
  }
  function pawnGeo() {
    const pts = [[0, 0], [0.42, 0], [0.42, 0.07], [0.3, 0.15], [0.22, 0.45], [0.17, 0.92], [0.27, 1.0], [0.13, 1.07], [0, 1.08]].map(p => new THREE.Vector2(p[0], p[1]));
    return merge([new THREE.LatheGeometry(pts, 18), new THREE.SphereGeometry(0.24, 16, 12).translate(0, 1.31, 0)]);
  }
  const GEO = {};
  GEO.factory = factoryGeo();
  GEO.pawn = pawnGeo();

  /* ---------- 貼圖 ---------- */
  const texCache = {};
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function toTex(c, srgb = true) {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.encoding = THREE.sRGBEncoding;
    if (ok) t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    return t;
  }
  function markTex(txt) {
    if (texCache['m' + txt]) return texCache['m' + txt];
    const [c, g] = cv(512, 128);
    g.fillStyle = '#ffffff'; g.font = '600 62px "Helvetica Neue", Helvetica, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 256, 66);
    return (texCache['m' + txt] = toTex(c));
  }
  function dieTex(seed = 5) {
    const k = 'd' + seed; if (texCache[k]) return texCache[k];
    const r = rng(seed); const [c, g] = cv(512, 512);
    g.fillStyle = '#323a46'; g.fillRect(0, 0, 512, 512);
    // 記憶體陣列
    const blocks = [[40, 40, 190, 150, 'mem'], [250, 40, 220, 110, 'logic'], [40, 210, 120, 260, 'logic'], [180, 210, 150, 120, 'mem'], [350, 170, 120, 160, 'ana'], [180, 350, 290, 120, 'logic']];
    blocks.forEach(([x, y, w, h, t]) => {
      g.fillStyle = t === 'mem' ? '#46526a' : t === 'ana' ? '#5b5a66' : '#3b4555';
      g.fillRect(x, y, w, h);
      if (t === 'mem') {
        g.strokeStyle = 'rgba(160,175,200,.35)'; g.lineWidth = 1;
        for (let i = x; i < x + w; i += 6) { g.beginPath(); g.moveTo(i + 0.5, y); g.lineTo(i + 0.5, y + h); g.stroke(); }
        for (let j = y; j < y + h; j += 6) { g.beginPath(); g.moveTo(x, j + 0.5); g.lineTo(x + w, j + 0.5); g.stroke(); }
      } else {
        for (let i = 0; i < 60; i++) {
          g.fillStyle = `rgba(${150 + r() * 60},${160 + r() * 50},${180 + r() * 50},${0.15 + r() * 0.3})`;
          g.fillRect(x + r() * w * 0.9, y + r() * h * 0.9, 4 + r() * 22, 3 + r() * 12);
        }
      }
    });
    g.strokeStyle = 'rgba(190,200,215,.25)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = 30 + r() * 450; g.beginPath(); g.moveTo(30, y); g.lineTo(480, y); g.stroke(); }
    g.fillStyle = '#c9c1b3';
    for (let i = 0; i < 16; i++) {
      const p = 26 + i * 29;
      g.fillRect(p, 8, 14, 14); g.fillRect(p, 490, 14, 14); g.fillRect(8, p, 14, 14); g.fillRect(490, p, 14, 14);
    }
    return (texCache[k] = toTex(c));
  }
  function waferTex() {
    // 8 吋晶圓上的小型 MCU／語音 IC 晶粒約 1.8–2.6 萬顆，所以格線要非常細
    if (texCache.w) return texCache.w;
    const [c, g] = cv(2048, 2048);
    const gr = g.createLinearGradient(0, 0, 2048, 2048);
    gr.addColorStop(0, '#eef0f3'); gr.addColorStop(0.45, '#c9ced6'); gr.addColorStop(0.55, '#d9dde3'); gr.addColorStop(1, '#eceef1');
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 2048);
    g.save(); g.beginPath(); g.arc(1024, 1024, 960, 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(60,70,88,.5)'; g.lineWidth = 1.6;
    for (let i = 0; i <= 2048; i += 12) { g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, 2048); g.stroke(); }
    for (let i = 0; i <= 2048; i += 9) { g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(2048, i + 0.5); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(70,80,95,.3)'; g.lineWidth = 10; g.beginPath(); g.arc(1024, 1024, 975, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#9aa0a8'; g.beginPath(); g.moveTo(1004, 2048); g.lineTo(1024, 2010); g.lineTo(1044, 2048); g.fill();
    const t = toTex(c); t.anisotropy = 8;
    return (texCache.w = t);
  }
  function glowTex() {
    if (texCache.g) return texCache.g;
    const [c, g] = cv(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,120,80,0.95)'); gr.addColorStop(0.25, 'rgba(240,80,40,0.45)'); gr.addColorStop(1, 'rgba(230,70,30,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (texCache.g = toTex(c));
  }
  function boardTex() {
    const [c, g] = cv(1024, 1024);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 1;
    for (let i = 0; i <= 1024; i += 32) {
      g.beginPath(); g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, 1024); g.stroke();
      g.beginPath(); g.moveTo(0, i + 0.5); g.lineTo(1024, i + 0.5); g.stroke();
    }
    const r = rng(11);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 34; k++) {
      let x = 64 + Math.round(r() * 28) * 32, y = 64 + Math.round(r() * 28) * 32;
      g.strokeStyle = 'rgba(0,0,0,.075)'; g.lineWidth = 2 + Math.round(r() * 3);
      g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        const d = Math.floor(r() * 4), L = (2 + Math.floor(r() * 5)) * 32;
        if (d === 0) x += L; else if (d === 1) y += L; else if (d === 2) { x += L; y += L; } else { x += L; y -= L; }
        g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
    }
    const t = toTex(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  /* ---------- 共用模型 ---------- */
  function chip(o = {}) {
    // 封裝外型依實際規格簡化：SOP／QFP 為鷗翼腳（往外、下彎、平貼板面），QFN 無外伸腳、底部側邊露出焊墊
    const w = o.w || 4, d = o.d || w, h = o.h || 0.6, type = o.type || 'qfp', n = o.n || 8;
    const lift = o.lift === undefined ? (type === 'qfn' ? 0.02 : 0.14) : o.lift;
    const g = new THREE.Group();
    const body = mesh(rboxGeo(w, h, d, Math.min(w, d) * 0.04, 0.04), o.mat || M.graphite, g, 0, lift, 0);
    g.userData.body = body;
    if (typeof o.text === 'string') {
      const tw = Math.min(w, d * 2.2) * 0.66;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(tw, tw / 4), new THREE.MeshBasicMaterial({ map: markTex(o.text), transparent: true, opacity: 0.4, depthWrite: false, color: lin('#d8d4cc') }));
      pl.rotation.x = -Math.PI / 2; pl.position.y = lift + h + 0.006; g.add(pl);
    }
    const dot = new THREE.Mesh(new THREE.CircleGeometry(Math.min(w, d) * 0.05, 20), new THREE.MeshBasicMaterial({ color: lin('#4d5157') }));
    dot.rotation.x = -Math.PI / 2; dot.position.set(-w / 2 + Math.min(w, d) * 0.14, lift + h + 0.007, d / 2 - Math.min(w, d) * 0.14); g.add(dot);
    if (n <= 0) return g;
    const sides = type === 'sop' ? [1, 3] : [0, 1, 2, 3];
    const pinW = Math.min(0.24, (Math.min(w, d) * 0.8) / n * 0.5);
    const ob = new THREE.Object3D(); ob.rotation.order = 'YZX';
    const dirs = [V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1)];
    if (type === 'qfn') {
      const pad = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.09, pinW), M.metal, sides.length * n);
      let k = 0;
      sides.forEach(sd => {
        const dir = dirs[sd], t = V(-dir.z, 0, dir.x), half = sd % 2 === 0 ? w / 2 : d / 2, L = sd % 2 === 0 ? d : w;
        for (let i = 0; i < n; i++) {
          const along = -0.38 * L + (0.76 * L * (i + 0.5)) / n;
          ob.rotation.set(0, -Math.atan2(dir.z, dir.x), 0);
          ob.position.copy(dir).multiplyScalar(half - 0.09).addScaledVector(t, along); ob.position.y = lift + 0.04;
          ob.updateMatrix(); pad.setMatrixAt(k++, ob.matrix);
        }
      });
      g.add(pad);
      return g;
    }
    const out = o.out || 0.36, th = 0.055;
    const a = out * 0.3, f = out * 0.38, y1 = lift + h * 0.42, y3 = th / 2;
    const dx = out - a - f, dy = y1 - y3, sl = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const cnt = sides.length * n;
    const s1 = new THREE.InstancedMesh(new THREE.BoxGeometry(a + 0.02, th, pinW), M.metal, cnt);
    const s2 = new THREE.InstancedMesh(new THREE.BoxGeometry(sl + 0.03, th, pinW), M.metal, cnt);
    const s3 = new THREE.InstancedMesh(new THREE.BoxGeometry(f, th, pinW), M.metal, cnt);
    s1.castShadow = s2.castShadow = s3.castShadow = true;
    let k = 0;
    sides.forEach(sd => {
      const dir = dirs[sd], t = V(-dir.z, 0, dir.x), half = sd % 2 === 0 ? w / 2 : d / 2, L = sd % 2 === 0 ? d : w;
      const ry = -Math.atan2(dir.z, dir.x);
      for (let i = 0; i < n; i++) {
        const along = -0.4 * L + (0.8 * L * (i + 0.5)) / n;
        ob.rotation.set(0, ry, 0);
        ob.position.copy(dir).multiplyScalar(half + a / 2).addScaledVector(t, along); ob.position.y = y1;
        ob.updateMatrix(); s1.setMatrixAt(k, ob.matrix);
        ob.position.copy(dir).multiplyScalar(half + out - f / 2).addScaledVector(t, along); ob.position.y = y3;
        ob.updateMatrix(); s3.setMatrixAt(k, ob.matrix);
        ob.rotation.set(0, ry, -ang);
        ob.position.copy(dir).multiplyScalar(half + a + dx / 2).addScaledVector(t, along); ob.position.y = (y1 + y3) / 2;
        ob.updateMatrix(); s2.setMatrixAt(k, ob.matrix);
        k++;
      }
    });
    g.add(s1, s2, s3);
    return g;
  }
  function die(w, h, d, seed) {
    const top = new THREE.MeshStandardMaterial({ map: dieTex(seed), roughness: 0.28, metalness: 0.45, envMap: env, envMapIntensity: 1 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), [M.silicon, M.silicon, top, M.silicon, M.silicon, M.silicon]);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function waferMat(hex = '#ffffff') {
    return new THREE.MeshStandardMaterial({ map: waferTex(), color: lin(hex), roughness: 0.2, metalness: 0.55, envMap: env, envMapIntensity: 1.1 });
  }
  function wafer(r, h = 0.16) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96).translate(0, h / 2, 0), [M.silicon, waferMat(), M.silicon]);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function arrow(len, rad, mat) {
    const head = Math.min(len * 0.32, rad * 4.2);
    const g = merge([
      new THREE.CylinderGeometry(rad, rad, len - head, 24).rotateZ(-Math.PI / 2).translate((len - head) / 2, 0, 0),
      new THREE.ConeGeometry(rad * 2.3, head, 32).rotateZ(-Math.PI / 2).translate(len - head / 2, 0, 0)
    ]);
    const m = new THREE.Mesh(g, mat); m.castShadow = true;
    return m;
  }
  function inst(geo, mat, count, parent, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < count; i++) setI(m, i, 0, -50, 0, 0.0001);
    if (parent) parent.add(m);
    return m;
  }
  const _o = new THREE.Object3D();
  function setI(im, i, x, y, z, s = 1, ry = 0, sy) {
    _o.position.set(x, y, z); _o.rotation.set(0, ry, 0);
    _o.scale.set(s, sy === undefined ? s : sy, s);
    _o.updateMatrix(); im.setMatrixAt(i, _o.matrix);
  }
  // 平面帶（貼在板上的線路），帶距離屬性
  function stripGeo(pts, width, y = 0.04) {
    const pos = [], dist = [], idx = [];
    let acc = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      let dir;
      if (i === 0) dir = pts[1].clone().sub(p);
      else if (i === pts.length - 1) dir = p.clone().sub(pts[i - 1]);
      else dir = p.clone().sub(pts[i - 1]).normalize().add(pts[i + 1].clone().sub(p).normalize());
      dir.y = 0; dir.normalize();
      const n = V(-dir.z, 0, dir.x);
      let w = width / 2;
      if (i > 0 && i < pts.length - 1) {
        const a = p.clone().sub(pts[i - 1]).setY(0).normalize();
        w = w / Math.max(0.35, n.dot(V(-a.z, 0, a.x)));
      }
      if (i > 0) acc += p.distanceTo(pts[i - 1]);
      pos.push(p.x + n.x * w, (p.y || 0) + y, p.z + n.z * w, p.x - n.x * w, (p.y || 0) + y, p.z - n.z * w);
      dist.push(acc, acc);
      if (i > 0) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('d', new THREE.Float32BufferAttribute(dist, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.userData.len = acc;
    return g;
  }
  function traceMat(c0 = PAL.trace, c1 = PAL.acc) {
    return new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { p: { value: 0 }, c0: { value: lin(c0) }, c1: { value: lin(c1) }, dash: { value: 0 } }]),
      vertexShader: 'attribute float d;varying float vD;\n#include <fog_pars_vertex>\nvoid main(){vD=d;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float p;uniform float dash;uniform vec3 c0;uniform vec3 c1;varying float vD;\n#include <fog_pars_fragment>\nvoid main(){if(dash>0.0&&mod(vD,dash)>dash*0.55)discard;float lit=step(vD,p);vec3 col=mix(c0,c1,lit);float head=smoothstep(p-5.0,p,vD)*lit;col=mix(col,vec3(1.0,0.78,0.7),head*0.5);gl_FragColor=vec4(col,1.0);\n#include <encodings_fragment>\n#include <fog_fragment>\n}',
      fog: true, side: THREE.DoubleSide
    });
  }
  // 線路：回傳 {mesh, mat, len, set(p)}，p 為 0..1
  function strip(pts, width, parent, o = {}) {
    const geo = stripGeo(pts, width, o.y);
    const mat = traceMat(o.c0 || PAL.trace, o.c1 || PAL.acc);
    if (o.dash) mat.uniforms.dash.value = o.dash;
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = false;
    if (parent) parent.add(m);
    const len = geo.userData.len;
    const api = { mesh: m, mat, len, pts, set(p) { mat.uniforms.p.value = p * len + (p >= 1 ? 1 : 0) - (p <= 0 ? 1 : 0); } };
    api.set(o.p || 0);
    return api;
  }
  function curveTube(curve, r, mat, parent, seg = 120, rs = 10) {
    const g = new THREE.TubeGeometry(curve, seg, r, rs, false);
    const m = mesh(g, mat, parent, 0, 0, 0, true);
    m.userData.per = rs * 6; m.userData.seg = seg;
    return m;
  }
  const showTube = (m, u) => m.geometry.setDrawRange(0, Math.floor(clamp(u) * m.userData.seg) * m.userData.per);

  /* ---------- 場景定義 ---------- */
  const SC = [];
  const def = cfg => SC.push(cfg);

  /* ---------- 標籤 ---------- */
  const LB = [];
  const lbBox = $('#labels');
  function label(s, html, pos, o = {}) {
    const el = document.createElement('div');
    el.className = 'lb ' + (o.cls || '');
    el.innerHTML = html;
    lbBox.appendChild(el);
    const L = { el, s, p: Array.isArray(pos) ? V(pos[0], pos[1], pos[2]) : pos, parent: o.world ? null : (o.parent || null), b: o.b === undefined ? 0 : o.b, until: o.until === undefined ? 99 : o.until, only: o.only, fn: o.fn, anchor: o.anchor || 'b', on: false, dx: o.dx || 0, dy: o.dy || 0, worldPos: !!o.world, text: o.text, pos: o.pos, h: html };
    LB.push(L);
    return L;
  }

  /* ---------- 世界 ---------- */
  let world = null;
  const traces = [];
  const S = [];
  let POS = [];
  let N = 0;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d2c8, 0.62);
  const sun = new THREE.DirectionalLight(0xfff4e8, 0.56);
  const pulse = new THREE.Group();
  let pulseLight = null;
  let boardMat = null;

  function routePts(A, B, j) {
    const dx = B.x - A.x, dz = B.z - A.z;
    if (Math.abs(dz) < 1 || Math.abs(dx) < 1) {
      const alongX = Math.abs(dz) < 1;
      const L = alongX ? dx : dz, s = Math.sign(L), o = j;
      const P = t => (alongX ? V(A.x + L * t, 0, A.z) : V(A.x, 0, A.z + L * t));
      const off = (p, k) => (alongX ? V(p.x, 0, p.z + k) : V(p.x + k, 0, p.z));
      const m = P(0.32), n = P(0.68);
      const m2 = alongX ? V(m.x + s * Math.abs(o), 0, m.z + o) : V(m.x + o, 0, m.z + s * Math.abs(o));
      const n2 = alongX ? V(n.x - s * Math.abs(o), 0, n.z + o) : V(n.x + o, 0, n.z - s * Math.abs(o));
      return [A.clone(), m, m2, n2, n, B.clone()];
    }
    const sx = Math.sign(dx), sz = Math.sign(dz), d = Math.min(Math.abs(dx), Math.abs(dz));
    if (Math.abs(dx) >= Math.abs(dz)) return [A.clone(), V(B.x - sx * d, 0, A.z), B.clone()];
    return [A.clone(), V(A.x, 0, B.z - sz * d), B.clone()];
  }
  function polyAt(pts, cum, s) {
    if (s <= 0) return pts[0].clone();
    for (let i = 1; i < pts.length; i++) {
      if (s <= cum[i]) { const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return pts[i - 1].clone().lerp(pts[i], t); }
    }
    return pts[pts.length - 1].clone();
  }

  function build() {
    N = SC.length;
    // 站點位置：蛇行排列
    const pos = [];
    let k = 0;
    SC.forEach((c, i) => {
      if (c.at !== undefined) { pos.push(pos[c.at].clone()); return; }
      const r = Math.floor(k / 5), col = k % 5;
      pos.push(V((r % 2 ? 4 - col : col) * 125, 0, -r * 135));
      k++;
    });
    POS = pos;
    world = new THREE.Group(); scene.add(world);
    // 板子
    const bt = boardTex(); bt.repeat.set(36, 36);
    boardMat = new THREE.MeshStandardMaterial({ color: lin(PAL.board), map: bt, roughness: 0.92, metalness: 0 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2880, 2880), boardMat);
    board.rotation.x = -Math.PI / 2; board.position.set(250, 0, -270); board.receiveShadow = true;
    world.add(board);
    // 燈光
    scene.add(hemi); scene.add(sun); scene.add(sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 260;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    // 脈衝
    pulse.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), M.accGlow));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, opacity: 0.9 }));
    sp.scale.set(6, 6, 1); pulse.add(sp);
    pulseLight = new THREE.PointLight(lin(PAL.acc), 0, 26, 2);
    pulse.add(pulseLight); pulse.visible = false; scene.add(pulse);

    // 站點之間的訊號線
    for (let i = 0; i < N - 1; i++) {
      const pts = routePts(pos[i], pos[i + 1], (i % 2 ? -1 : 1) * 14);
      const st = strip(pts, 0.55, world, { y: 0.035 });
      const cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + pts[j].distanceTo(pts[j - 1]));
      // 端點焊墊
      [pts[0], pts[pts.length - 1]].forEach(p => { const v = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), M.decoDark); v.rotation.x = -Math.PI / 2; v.position.set(p.x, 0.03, p.z); world.add(v); });
      traces.push({ pts, cum, len: cum[cum.length - 1], st, p: 0 });
    }
    // 場景物件
    SC.forEach((c, i) => {
      const g = new THREE.Group(); g.position.copy(pos[i]); world.add(g);
      const n = c.n || 1;
      const s = {
        i, c, g, P: pos[i], n, kv: new Array(n).fill(0), kt: new Array(n).fill(0), xv: new Array(n).fill(0), xt: new Array(n).fill(0),
        k(j) { return ease(this.kv[Math.min(j, this.n - 1)]); }, r(j) { return this.kv[Math.min(j, this.n - 1)]; },
        x(j) { return ease(this.xv[Math.min(j, this.n - 1)]); }, on: false, t: 0, panel: document.getElementById(c.panel)
      };
      S.push(s);
      if (c.build) c.build(g, s);
    });
    decorate(pos);
    world.updateMatrixWorld(true);
  }

  // 板上的裝飾零件
  function decorate(pos) {
    const r = rng(42);
    const kinds = [
      { geo: rboxGeo(0.9, 0.28, 0.45, 0.06, 0.05), mat: M.deco },
      { geo: new THREE.CylinderGeometry(0.32, 0.32, 0.55, 18).translate(0, 0.275, 0), mat: M.deco },
      { geo: rboxGeo(1.8, 0.32, 1.8, 0.08, 0.05), mat: M.decoDark },
      { geo: rboxGeo(1.4, 0.26, 0.6, 0.05, 0.04), mat: M.decoDark }
    ];
    const clearR = SC.map(c => c.clear || 48);
    const segs = [];
    traces.forEach(t => { for (let j = 1; j < t.pts.length; j++) segs.push([t.pts[j - 1], t.pts[j]]); });
    const segD = (p, a, b) => {
      const ab = b.clone().sub(a), ap = p.clone().sub(a);
      const t = clamp(ap.dot(ab) / (ab.lengthSq() || 1));
      return a.clone().addScaledVector(ab, t).distanceTo(p);
    };
    kinds.forEach((kd, ki) => {
      const want = [900, 500, 260, 420][ki];
      const im = inst(kd.geo, kd.mat, want, world, true);
      let n = 0, tries = 0;
      while (n < want && tries < want * 12) {
        tries++;
        const p = V(-180 + r() * 860, 0, 170 - r() * 880);
        if (pos.some((q, i) => q.distanceTo(p) < clearR[i])) continue;
        if (segs.some(sg => segD(p, sg[0], sg[1]) < 3.2)) continue;
        // 成群出現
        const grp = 1 + Math.floor(r() * 5), rot = r() < 0.5 ? 0 : Math.PI / 2;
        for (let g = 0; g < grp && n < want; g++) {
          setI(im, n++, p.x + (rot ? g * 1.3 : 0), 0, p.z + (rot ? 0 : g * 1.3), 1, rot);
        }
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
    });
  }

  /* ---------- 導覽狀態 ---------- */
  let cur = 0, beat = 0, flight = null, auto = false, dwell = 0, dwellMax = 6;
  let ptKey = '', ptTop = 0;
  const cb = { T: V(), d: 40, az: 30, el: 30 };
  let night = 0, warm = 0, fogN = 90, fogF = 330, offX = 0, offY = 0, time = 0;
  let W = innerWidth, H = innerHeight;

  function frame(j, b) {
    const c = SC[j].cams || [{ t: [0, 0, 0], d: 40, az: 25, el: 32 }];
    const f = c[Math.min(b, c.length - 1)];
    const T = S[j].P.clone().add(V(f.t[0], f.t[1], f.t[2]));
    return { T, d: f.d, az: f.az, el: f.el };
  }
  const angDiff = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };

  function setTargets() {
    S.forEach((s, j) => {
      for (let i = 0; i < s.n; i++) {
        s.kt[i] = j < cur ? 1 : j === cur ? (beat >= i ? 1 : 0) : 0;
        s.xt[i] = j < cur ? (i === s.n - 1 ? 1 : 0) : j === cur ? (beat === i ? 1 : 0) : 0;
      }
      s.on = j === cur;
    });
    // 回到起點的最後一站：第一站維持完成狀態
    const back = SC[cur].at;
    if (back !== undefined) { const s = S[back]; for (let i = 0; i < s.n; i++) { s.kt[i] = 1; } }
  }

  function startFlight(to, tr, dir) {
    const from = { T: cb.T.clone(), d: cb.d, az: cb.az, el: cb.el };
    let dur, lift = 0, elift = 0, offA, offB;
    if (tr) {
      const a = dir > 0 ? tr.pts[0] : tr.pts[tr.pts.length - 1], b = dir > 0 ? tr.pts[tr.pts.length - 1] : tr.pts[0];
      offA = from.T.clone().sub(a); offB = to.T.clone().sub(b);
      dur = clamp(1.9 + tr.len / 140, 2.4, 4.8);
      lift = Math.min(46, tr.len * 0.16); elift = 9;
    } else {
      const dist = from.T.distanceTo(to.T);
      dur = clamp(1.3 + dist / 120, 1.4, 4.2);
      lift = Math.min(60, dist * 0.2); elift = dist > 30 ? 8 : 0;
    }
    if (RM) dur = 0.01;
    flight = { from, to, tr, dir, t: 0, dur, lift, elift, offA, offB };
  }

  function go(j, b = 0) {
    j = clamp(j, 0, N - 1) | 0;
    const s = S[j]; b = clamp(b, 0, s.n - 1) | 0;
    if (j === cur) {
      if (b === beat) return;
      beat = b;
      const f = frame(cur, beat);
      startFlight(f, null, 0);
    } else {
      const from = cur;
      cur = j; beat = b;
      let tr = null, dir = 0;
      if (j === from + 1) { tr = traces[from]; dir = 1; } else if (j === from - 1) { tr = traces[j]; dir = -1; }
      startFlight(frame(j, b), tr, dir);
    }
    setTargets(); ui(); dwell = 0;
    try { history.replaceState(null, '', '#scene-' + (cur + 1)); } catch (e) { /* 忽略 */ }
  }
  function next() {
    if (flight && flight.t < 0.35) return;
    const s = S[cur];
    if (beat < s.n - 1) go(cur, beat + 1);
    else if (cur < N - 1) go(cur + 1, 0);
    else setAuto(false);
  }
  function prev() {
    if (flight && flight.t < 0.35) return;
    if (beat > 0) go(cur, beat - 1);
    else if (cur > 0) go(cur - 1, S[cur - 1].n - 1);
  }
  function setAuto(v) { auto = v; dwell = 0; $('#bPlay').setAttribute('aria-pressed', v ? 'true' : 'false'); $('#bPlay').textContent = v ? '暫停' : '自動播放'; }

  /* ---------- 介面 ---------- */
  const prog = $('#prog');
  let progEls = [];
  function buildHud() {
    prog.innerHTML = SC.map((c, i) => `<i data-i="${i}" title="${c.ch || ''}"></i>`).join('');
    progEls = [...prog.children];
    prog.addEventListener('click', e => { const i = e.target.dataset && e.target.dataset.i; if (i !== undefined) { e.stopPropagation(); go(+i, 0); } });
  }
  let lastPanel = null;
  function ui() {
    const s = S[cur];
    progEls.forEach((el, i) => { el.className = i < cur ? 'done' : i === cur ? 'cur' : ''; });
    $('#chap').textContent = SC[cur].ch || '';
    $('#cnt').textContent = (cur + 1) + ' / ' + N;
    if (lastPanel !== s.panel) {
      if (lastPanel) lastPanel.classList.remove('on');
      if (s.panel) s.panel.classList.add('on');
      lastPanel = s.panel;
    }
    if (s.panel) {
      s.panel.querySelectorAll('[data-b]').forEach(el => el.classList.toggle('on', +el.dataset.b <= beat));
      s.panel.querySelectorAll('[data-o]').forEach(el => el.classList.toggle('on', +el.dataset.o === beat));
    }
    S.forEach((q, j) => { if (q.panel && j !== cur && q.panel !== s.panel) q.panel.classList.remove('on'); });
    // 自動播放停留時間：依新出現文字長度
    let chars = 0;
    if (s.panel) {
      const fresh = beat === 0 ? [s.panel] : [...s.panel.querySelectorAll(`[data-b="${beat}"],[data-o="${beat}"]`)];
      fresh.forEach(el => { chars += el.textContent.replace(/\s+/g, '').length; });
    }
    dwellMax = clamp(3.2 + chars / 8.5, 5.5, 16);
    if (SC[cur].dwell) dwellMax = Math.max(dwellMax, SC[cur].dwell);
  }

  /* ---------- 輸入 ---------- */
  let idleT = 0;
  function poke() { idleT = 0; document.body.classList.remove('idle'); }
  function bindInput() {
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'Enter')) return; next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
      else if (k === 'Home') go(0, 0);
      else if (k === 'End') go(N - 1, 0);
      else if (k === 'p' || k === 'P') setAuto(!auto);
      else if (k === 'f' || k === 'F') fs();
      else return;
      poke();
    });
    $('#bNext').addEventListener('click', e => { e.stopPropagation(); next(); });
    $('#bPrev').addEventListener('click', e => { e.stopPropagation(); prev(); });
    $('#bPlay').addEventListener('click', e => { e.stopPropagation(); setAuto(!auto); });
    $('#bFs').addEventListener('click', e => { e.stopPropagation(); fs(); });
    canvas.addEventListener('click', () => { next(); poke(); });
    let tx = null, ty = null;
    addEventListener('touchstart', e => { const t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; poke(); }, { passive: true });
    addEventListener('touchend', e => {
      if (tx === null) return; const t = e.changedTouches[0]; const dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
    }, { passive: true });
    let wAcc = 0, wLock = 0;
    addEventListener('wheel', e => {
      const now = performance.now(); if (now < wLock) return;
      wAcc += e.deltaY;
      if (Math.abs(wAcc) > 90) { wAcc > 0 ? next() : prev(); wAcc = 0; wLock = now + 1100; }
    }, { passive: true });
    addEventListener('mousemove', poke);
    addEventListener('resize', resize);
  }
  function fs() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* 不支援時略過 */ }
  }
  function resize() {
    W = innerWidth; H = innerHeight;
    if (ok) R.setSize(W, H, false);
    cam.aspect = W / H;
  }

  /* ---------- 每幀 ---------- */
  const tmpV = V();
  const BGL = new THREE.Color(PAL.bg), BGN = new THREE.Color(PAL.bgN), BGW = new THREE.Color(PAL.warm);
  const BL = lin(PAL.board), BN = lin(PAL.boardN);
  const TL = lin(PAL.trace), TN = lin(PAL.traceN);
  const DL = lin('#f0eee9'), DN = lin('#34373c'), DDL = lin('#c9c4bc'), DDN = lin('#2c2f33');
  const SUNC = new THREE.Color(0xfff4e8), SUNW = new THREE.Color(0xffa060);

  function tick(dt) {
    time += dt;
    // 鏡頭飛行
    if (flight) {
      const f = flight;
      f.t += dt / f.dur;
      const u = clamp(f.t), e = ease(u);
      if (f.tr) {
        const s = (f.dir > 0 ? e : 1 - e) * f.tr.len;
        const q = polyAt(f.tr.pts, f.tr.cum, s);
        cb.T.copy(q).add(f.offA.clone().lerp(f.offB, e));
        pulse.visible = true; pulse.position.set(q.x, 0.55, q.z);
        pulseLight.intensity = 2.2 * Math.sin(Math.PI * u);
        f.tr.p = f.dir > 0 ? e : 1 - e;
      } else {
        cb.T.copy(f.from.T).lerp(f.to.T, e);
      }
      const bump = Math.sin(Math.PI * e);
      cb.d = lerp(f.from.d, f.to.d, e) + bump * f.lift;
      cb.az = f.from.az + angDiff(f.from.az, f.to.az) * e;
      cb.el = lerp(f.from.el, f.to.el, e) + bump * f.elift;
      if (u >= 1) { flight = null; pulse.visible = false; pulseLight.intensity = 0; }
    } else {
      const o = SC[cur].orbit;
      if (o && !RM) cb.az += o * dt;
    }
    // 線路進度
    traces.forEach((t, i) => {
      if (flight && flight.tr === t) { t.st.set(t.p); return; }
      const tg = i < cur ? 1 : 0;
      t.p += clamp(tg - t.p, -dt * 2, dt * 2);
      t.st.set(t.p);
    });
    // 場景數值
    S.forEach(s => {
      const rate = dt / (s.c.ramp || 1.3);
      for (let i = 0; i < s.n; i++) {
        s.kv[i] += clamp(s.kt[i] - s.kv[i], -rate * 1.6, rate);
        s.xv[i] += clamp(s.xt[i] - s.xv[i], -rate * 1.6, rate);
      }
      if (s.on) s.t += dt;
    });
    // 只更新鏡頭附近的場景
    S.forEach(s => { if (s.c.update && (s.on || s.P.distanceTo(cb.T) < 190)) s.c.update(s, dt, time); });

    // 色調
    const scn = SC[cur];
    const nt = scn.tone === 'night' ? 1 : 0;
    const wt = scn.warm ? scn.warm(S[cur]) : 0;
    night += (nt - night) * (1 - Math.exp(-dt * 1.4));
    warm += (wt - warm) * (1 - Math.exp(-dt * 1.2));
    bgCol.copy(BGL).lerp(BGN, night).lerp(BGW, warm * 0.85);
    scene.fog.color.copy(bgCol);
    boardMat.color.copy(BL).lerp(BN, night);
    M.deco.color.copy(DL).lerp(DN, night);
    M.decoDark.color.copy(DDL).lerp(DDN, night);
    traces.forEach(t => t.st.mat.uniforms.c0.value.copy(TL).lerp(TN, night));
    hemi.intensity = lerp(0.62, 0.34, night) * (1 - warm * 0.25);
    sun.intensity = lerp(0.56, 0.78, night);
    sun.color.copy(SUNC).lerp(SUNW, warm);
    document.body.classList.toggle('night', night > 0.5);
    const fg = scn.fog || [90, 330];
    fogN += (fg[0] - fogN) * (1 - Math.exp(-dt * 1.5));
    fogF += (fg[1] - fogF) * (1 - Math.exp(-dt * 1.5));
    scene.fog.near = fogN; scene.fog.far = fogF;

    // 畫面偏移（讓出左側文字區）
    const narrow = W < 860 || W / H < 1;
    const side = scn.side === undefined ? 'left' : scn.side;
    const tX = !narrow && side === 'left' ? W * 0.17 : 0;
    const tY = narrow && side ? H * 0.2 : 0;
    offX += (tX - offX) * (1 - Math.exp(-dt * 2.5));
    offY += (tY - offY) * (1 - Math.exp(-dt * 2.5));
    cam.aspect = W / H;
    cam.setViewOffset(W, H, -offX, offY, W, H);

    // 鏡頭位置
    const asp = W / H;
    const ds = asp < 1.3 ? Math.min(2.1, 1.3 / asp) : 1;
    const dr = RM ? 0 : 1;
    const d = cb.d * ds * (1 + Math.sin(time * 0.21) * 0.012 * dr);
    const az = (cb.az + Math.sin(time * 0.13) * 1.6 * dr) * D2R, el = clamp(cb.el, 3, 89) * D2R;
    cam.position.set(cb.T.x + d * Math.cos(el) * Math.sin(az), cb.T.y + d * Math.sin(el), cb.T.z + d * Math.cos(el) * Math.cos(az));
    cam.lookAt(cb.T);
    cam.far = Math.max(1200, d * 4);
    cam.near = clamp(d * 0.02, 0.5, 20); // 遠景提高近平面，避免深度精度不足造成表面閃爍
    cam.updateProjectionMatrix();
    // 影子跟著鏡頭
    const sh = clamp(cb.d * 0.9, 50, 140);
    const scam = sun.shadow.camera;
    if (Math.abs(scam.right - sh) > 1) { scam.left = -sh; scam.right = sh; scam.top = sh; scam.bottom = -sh; scam.updateProjectionMatrix(); }
    sun.target.position.copy(cb.T).setY(0);
    sun.position.copy(cb.T).add(tmpV.set(48, 92, 34));

    // 標籤
    const showL = !flight || flight.t > 0.82;
    const panelEdge = !narrow && side === 'left' && S[cur].panel ? Math.max(W * 0.05, 28) + Math.min(W * 0.35, 600) + 12 : 0;
    let bottomEdge = H;
    if (narrow && S[cur].panel) {
      const key = cur + ':' + W + ':' + H;
      if (ptKey !== key) { ptKey = key; const r = S[cur].panel.getBoundingClientRect(); ptTop = r.top > 0 && r.top < H ? r.top : H; }
      bottomEdge = ptTop - 8;
    }
    const cand = [];
    LB.forEach(L => {
      const s = L.s;
      let vis = showL && s.on && beat >= L.b && beat <= L.until && (L.only === undefined || L.only === beat);
      if (vis && L.fn) vis = L.fn(s);
      if (vis) {
        if (L.text) { const h = L.text(s); if (h !== L.h) { L.h = h; L.el.innerHTML = h; L.w = 0; } }
        tmpV.copy(L.pos ? L.pos(s) : L.p);
        if (L.parent) L.parent.localToWorld(tmpV); else if (!L.worldPos) tmpV.add(s.P);
        tmpV.project(cam);
        if (tmpV.z > 1 || Math.abs(tmpV.x) > 1.2 || Math.abs(tmpV.y) > 1.2) vis = false;
        else {
          if (!L.w || L.wW !== W) { L.w = L.el.offsetWidth; L.hh = L.el.offsetHeight; L.wW = W; }
          let x = (tmpV.x * 0.5 + 0.5) * W + L.dx;
          const y = (-tmpV.y * 0.5 + 0.5) * H + L.dy;
          const a = L.anchor;
          let lx = a === 'l' ? x : a === 'r' ? x - L.w : x - L.w / 2;
          const ty0 = a === 'b' ? -L.hh : a === 't' ? 0 : -L.hh / 2;
          // 水平方向留在畫面內
          const minX = (panelEdge || 0) + 6, maxX = W - 10;
          if (lx + L.w > maxX) { const d = lx + L.w - maxX; if (d < L.w * 0.9) { x -= d; lx -= d; } else vis = false; }
          if (vis && lx < minX) {
            const d = minX - lx;
            if (panelEdge && d > L.w * 0.35) vis = false; else { x += d; lx += d; }
          }
          if (vis) {
            const cls = L.el.className;
            const pr = /\bbig\b/.test(cls) ? 3 : /\bmid\b/.test(cls) ? 2 : /\bmute\b/.test(cls) ? 0 : 1;
            cand.push({ L, x, y, lx, ty0, pr });
          }
        }
      }
      if (!vis && L.on) { L.on = false; L.el.classList.remove('on'); }
    });
    // 避免標籤互相重疊：重要的先放，其餘上下錯開，錯不開的次要標籤隱藏
    cand.sort((p, q) => q.pr - p.pr);
    const placed = [];
    const M2 = 8;
    cand.forEach(c => {
      const L = c.L, w = L.w, h = L.hh;
      let oy = 0, ok = false;
      for (let it = 0; it < 8; it++) {
        const t = c.y + c.ty0 + oy, b = t + h;
        let hit = null;
        for (const r of placed) if (c.lx < r.r + M2 && c.lx + w > r.l - M2 && t < r.b + M2 && b > r.t - M2) { hit = r; break; }
        if (!hit) { ok = true; break; }
        const up = hit.t - M2 - b, dn = hit.b + M2 - t;
        oy += (Math.abs(up) <= Math.abs(dn) && t + up > 8) || b + dn > bottomEdge ? up : dn;
      }
      const top = c.y + c.ty0 + oy;
      if (!ok || top < 4 || top + h > bottomEdge || (Math.abs(oy) > h * 2.6 && c.pr === 0)) {
        if (L.on) { L.on = false; L.el.classList.remove('on'); }
        return;
      }
      if (!L.on) L.oy = oy; else L.oy += (oy - (L.oy || 0)) * Math.min(1, dt * 9);
      placed.push({ l: c.lx, r: c.lx + w, t: c.y + c.ty0 + L.oy, b: c.y + c.ty0 + L.oy + h });
      L.el.style.transform = `translate(${c.lx.toFixed(1)}px,${(c.y + c.ty0 + L.oy).toFixed(1)}px)`;
      if (!L.on) { L.on = true; L.el.classList.add('on'); }
    });

    // 自動播放
    if (auto && !flight) {
      dwell += dt;
      if (dwell > dwellMax) { dwell = 0; next(); }
    }
    idleT += dt;
    if (idleT > 3.2) document.body.classList.add('idle');
  }

  let last = performance.now(), started = false;
  let errs = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try {
      tick(dt);
      if (ok) R.render(scene, cam);
    } catch (e) { errs++; window.__lastErr = [cur, beat, String(e && e.stack || e)]; window.__errN = errs; if (errs < 3) console.error(e && e.stack ? e.stack : e); }
  }

  function start() {
    if (started) return; started = true;
    buildHud(); resize(); bindInput();
    if (ok) build(); else { N = SC.length; SC.forEach((c, i) => S.push({ i, c, P: V(), n: c.n || 1, kv: [], kt: [], xv: [], xt: [], k() { return 1; }, r() { return 1; }, x() { return 1; }, panel: document.getElementById(c.panel) })); }
    const m = /scene-(\d+)/.exec(location.hash);
    cur = m ? clamp(+m[1] - 1, 0, N - 1) : 0; beat = 0;
    const f = frame(cur, 0);
    cb.T.copy(f.T); cb.d = f.d + 30; cb.az = f.az - 25; cb.el = f.el + 14;
    startFlight(f, null, 0);
    if (flight) flight.dur = RM ? 0.01 : 3.2;
    traces.forEach((t, i) => { t.p = i < cur ? 1 : 0; });
    setTargets(); ui();
    requestAnimationFrame(t => { last = t; loop(t); });
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 2500))]).then(() => {
      setTimeout(() => { $('#start').classList.add('off'); $('#hint').classList.add('on'); setTimeout(() => $('#hint').classList.remove('on'), 6000); }, 300);
    });
  }

  return {
    THREE, V, M, PAL, GEO, lin, rng, clamp, lerp, ease, eout, stag, tint, D2R, RM,
    def, start, label, chip, die, wafer, waferMat, arrow, inst, setI, strip, stripGeo, curveTube, showTube,
    rbox, box, cyl, mesh, rboxGeo, arcGeo, merge, dieTex, markTex, cv, toTex,
    get S() { return S; }, get pos() { return POS; }, _R: R, _cam: cam, go: (j, b) => go(j, b), _adv(sec) { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) tick(1 / 30); R.render(scene, cam); return n; }, get cur() { return cur; }, get beat() { return beat; }, traces, scene
  };
})();
