/* core.js — shared helpers, procedural textures, materials, wall/opening builders.
   Units: 1 = 1 foot. X = plot width (0..30), Z = plot depth (0 = road side, 40 = rear), Y = up. */
window.H = {};
(function () {
  const T = THREE;
  const C = (h) => new T.Color(h).convertSRGBToLinear();
  H.C = C;
  H.LV = [1.5, 12, 22.5];      // finished floor levels: ground, first, roof
  H.WH = 10;                    // clear wall height per floor
  H.levels = [];                // one group per level (for cut-away views)
  H.ramps = [];                 // walkable stair ramps
  H.extraColl = [];             // invisible colliders [x1,y1,z1,x2,y2,z2]
  H.fans = [];
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- procedural textures ---------- */
  function ctex(size, draw, rx, ry) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    draw(g, size);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    t.repeat.set(rx, ry === undefined ? rx : ry);
    return t;
  }
  function speck(g, s, n, cols, size) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = Math.random() * 0.5;
      const r = rnd(size * 0.3, size);
      g.fillRect(rnd(0, s), rnd(0, s), r, r);
    }
    g.globalAlpha = 1;
  }
  function grid(g, s, n, col, w) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const p = (i * s) / n;
      g.fillRect(p, 0, w, s);
      g.fillRect(0, p, s, w);
    }
  }
  function veins(g, s, col, n) {
    g.strokeStyle = col; g.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      g.beginPath(); let x = rnd(0, s), y = 0; g.moveTo(x, y);
      while (y < s) { x += rnd(-16, 16); y += rnd(8, 22); g.lineTo(x, y); }
      g.stroke();
    }
  }
  function grain(g, s, base, dark, light) {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = Math.random() < 0.5 ? dark : light;
      g.globalAlpha = rnd(0.08, 0.3);
      const x = rnd(0, s), w = rnd(1, 4);
      g.fillRect(x, 0, w, s);
    }
    g.globalAlpha = 0.18; g.strokeStyle = dark;
    for (let i = 0; i < 8; i++) {
      g.beginPath(); const x = rnd(0, s); g.moveTo(x, 0);
      for (let y = 0; y <= s; y += 16) g.lineTo(x + Math.sin(y / 30 + i) * 6, y);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  const tex = (H.tex = {});
  tex.tile = ctex(256, (g, s) => { g.fillStyle = '#ece4d5'; g.fillRect(0, 0, s, s); veins(g, s, 'rgba(160,140,110,.16)', 7); speck(g, s, 600, ['#dccfb9', '#f7f1e6'], 3); grid(g, s, 1, '#cdbfa6', 2); }, 0.5);
  tex.granite = ctex(256, (g, s) => { g.fillStyle = '#3b3835'; g.fillRect(0, 0, s, s); speck(g, s, 2600, ['#6b6560', '#1e1c1a', '#8a837c', '#4c4540'], 3); grid(g, s, 1, '#2a2826', 2); }, 0.5);
  tex.bathF = ctex(128, (g, s) => { g.fillStyle = '#c4d3da'; g.fillRect(0, 0, s, s); speck(g, s, 300, ['#b3c4cc', '#d6e2e8'], 2); grid(g, s, 1, '#eef3f5', 3); }, 1);
  tex.bathW = ctex(128, (g, s) => { g.fillStyle = '#e8f0f3'; g.fillRect(0, 0, s, s); veins(g, s, 'rgba(120,150,165,.12)', 3); g.fillStyle = '#c8d6dc'; g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s); g.fillRect(0, s / 2, s, 2); }, 1);
  tex.wood = ctex(256, (g, s) => grain(g, s, '#a8693a', '#5c3417', '#c98d55'), 0.35);
  tex.oak = ctex(256, (g, s) => grain(g, s, '#c9a274', '#8a6238', '#e2c39a'), 0.35);
  tex.grass = ctex(256, (g, s) => { g.fillStyle = '#6c9446'; g.fillRect(0, 0, s, s); speck(g, s, 4000, ['#5a8238', '#7fa955', '#4c7230', '#8fb862'], 3); }, 0.08);
  tex.asphalt = ctex(256, (g, s) => { g.fillStyle = '#41454a'; g.fillRect(0, 0, s, s); speck(g, s, 5000, ['#2f3236', '#55595e', '#3a3d41'], 2); }, 0.1);
  tex.paver = ctex(128, (g, s) => { g.fillStyle = '#bdb7ad'; g.fillRect(0, 0, s, s); speck(g, s, 600, ['#a9a397', '#cfc9bf'], 3); g.fillStyle = '#8f897f'; g.fillRect(0, 0, s, 3); g.fillRect(0, 0, 3, s / 2); g.fillRect(s / 2, s / 2, 3, s / 2); g.fillRect(0, s / 2, s, 3); }, 1);
  tex.stone = ctex(256, (g, s) => {
    const cols = ['#55575a', '#4a4c4f', '#626467', '#3f4144', '#5b5d60'];
    let y = 0;
    while (y < s) { const h = rnd(10, 22); let x = 0; while (x < s) { const w = rnd(30, 90); g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x, y, w - 2, h - 2); x += w; } y += h; }
    speck(g, s, 1200, ['#2e3033', '#77797c'], 2);
  }, 0.4);
  tex.terrace = ctex(128, (g, s) => { g.fillStyle = '#d7d1c5'; g.fillRect(0, 0, s, s); speck(g, s, 500, ['#c6bfb2', '#e4dfd5'], 3); grid(g, s, 1, '#b9b2a5', 2); }, 1);

  /* ---------- materials ---------- */
  function S(hex, o) { const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o || {})); m.color = C(hex); return m; }
  H.S = S;
  const M = (H.M = {
    wall: S('#f3efe7', { roughness: 0.95 }),
    accent: S('#e7dccb', { roughness: 0.95 }),
    frame: S('#4a4f55', { roughness: 0.7 }),
    ceil: S('#fbfaf6', { roughness: 1 }),
    stone: S('#ffffff', { map: tex.stone, roughness: 0.8 }),
    tile: S('#ffffff', { map: tex.tile, roughness: 0.32 }),
    granite: S('#ffffff', { map: tex.granite, roughness: 0.25 }),
    bathFloor: S('#ffffff', { map: tex.bathF, roughness: 0.35 }),
    bathWall: S('#ffffff', { map: tex.bathW, roughness: 0.22 }),
    wood: S('#ffffff', { map: tex.wood, roughness: 0.55 }),
    oak: S('#ffffff', { map: tex.oak, roughness: 0.6 }),
    woodDark: S('#4b3020', { roughness: 0.6 }),
    metal: S('#2a2c2f', { roughness: 0.45, metalness: 0.5 }),
    steel: S('#c6cacf', { roughness: 0.3, metalness: 0.85 }),
    white: S('#f7f7f4', { roughness: 0.18 }),
    laminate: S('#ebe5db', { roughness: 0.5 }),
    cabinet: S('#e6dfd3', { roughness: 0.45 }),
    counter: S('#2b2927', { roughness: 0.2 }),
    black: S('#141516', { roughness: 0.3 }),
    sofa: S('#cdc2b2', { roughness: 0.95 }),
    sofa2: S('#7b8b8c', { roughness: 0.95 }),
    sheet: S('#f4f1ea', { roughness: 0.95 }),
    blanket: S('#8c6a4c', { roughness: 0.95 }),
    blanket2: S('#5f7381', { roughness: 0.95 }),
    pillow: S('#ffffff', { roughness: 0.95 }),
    rug: S('#b9a78c', { roughness: 1 }),
    rug2: S('#87949a', { roughness: 1 }),
    art1: S('#c98a4e', { roughness: 0.9 }),
    art2: S('#47676e', { roughness: 0.9 }),
    grass: S('#ffffff', { map: tex.grass, roughness: 1 }),
    asphalt: S('#ffffff', { map: tex.asphalt, roughness: 0.95 }),
    paver: S('#ffffff', { map: tex.paver, roughness: 0.9 }),
    terrace: S('#ffffff', { map: tex.terrace, roughness: 0.9 }),
    paint: S('#f2f2ee', { roughness: 0.8 }),
    leaf: S('#4a8738', { roughness: 0.85 }),
    leaf2: S('#68a548', { roughness: 0.85 }),
    leaf3: S('#3b6b30', { roughness: 0.85 }),
    pot: S('#d9d3c9', { roughness: 0.7 }),
    terracotta: S('#b4643a', { roughness: 0.8 }),
    trunk: S('#6b4a33', { roughness: 0.9 }),
    tank: S('#22272b', { roughness: 0.6 }),
    glass: new T.MeshStandardMaterial({ color: C('#a7c8d4'), transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2, depthWrite: false, emissive: C('#ffb768'), emissiveIntensity: 0 }),
    railGlass: new T.MeshStandardMaterial({ color: C('#bcd9e2'), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    mirror: S('#c3d3d9', { roughness: 0.08, metalness: 0.15 }),
    lamp: new T.MeshStandardMaterial({ color: C('#fffaf0'), emissive: C('#ffd59a'), emissiveIntensity: 0.25, roughness: 0.4 }),
    strip: new T.MeshStandardMaterial({ color: C('#ffe1b0'), emissive: C('#ffb45c'), emissiveIntensity: 0.6, roughness: 0.4 }),
  });

  /* ---------- geometry helpers ---------- */
  const geos = {};
  // Box geometry whose UVs are scaled to feet, so textures tile at true size.
  function bgeo(w, h, d) {
    const k = w.toFixed(2) + ',' + h.toFixed(2) + ',' + d.toFixed(2);
    if (geos[k]) return geos[k];
    const g = new T.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0], uv.getY(j) * dims[f][1]); }
    return (geos[k] = g);
  }
  H.bgeo = bgeo;
  // flags: s = solid (collider), f = walkable floor (top face), n = casts no shadow
  H.box = function (p, x1, y1, z1, x2, y2, z2, mat, fl) {
    fl = fl || '';
    if (x2 < x1) [x1, x2] = [x2, x1];
    if (y2 < y1) [y1, y2] = [y2, y1];
    if (z2 < z1) [z1, z2] = [z2, z1];
    const m = new T.Mesh(bgeo(x2 - x1, y2 - y1, z2 - z1), mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = fl.indexOf('n') < 0; m.receiveShadow = true;
    if (fl.indexOf('s') >= 0) m.userData.s = 1;
    if (fl.indexOf('f') >= 0) m.userData.f = 1;
    p.add(m);
    return m;
  };
  H.cyl = function (p, x, y, z, r, h, mat, seg, rTop, fl) {
    const m = new T.Mesh(new T.CylinderGeometry(rTop === undefined ? r : rTop, r, h, seg || 18), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
    if (fl && fl.indexOf('s') >= 0) m.userData.s = 1;
    p.add(m); return m;
  };
  const sphG = new T.SphereGeometry(1, 14, 10);
  H.sph = function (p, x, y, z, r, mat, sy) {
    const m = new T.Mesh(sphG, mat); m.position.set(x, y, z); m.scale.set(r, r * (sy || 1), r);
    m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
  };
  H.grp = function (p, x, y, z, rot) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot || 0; p.add(g); return g;
  };
  // A box given by a range along a wall axis and a range across it.
  function pb(p, ax, s1, s2, c1, c2, y1, y2, mat, fl) {
    return ax === 'x' ? H.box(p, s1, y1, c1, s2, y2, c2, mat, fl) : H.box(p, c1, y1, s1, c2, y2, s2, mat, fl);
  }
  H.pb = pb;

  /* ---------- walls with openings ----------
     ax: 'x' (wall runs along X) or 'z'. a1..a2 along the axis, t1..t2 across (thickness).
     ops: [{a,b,s,t,k}] a..b along axis, s = sill height, t = head height (relative to y0).
     k: 'w' window, 'd' door, 'd2' double door, 'g' sliding glass door, undefined = plain opening. */
  H.wall = function (p, ax, a1, a2, t1, t2, y0, h, mat, ops) {
    ops = (ops || []).slice().sort((u, v) => u.a - v.a);
    const seg = (s1, s2, ya, yb) => { if (s2 - s1 > 0.01 && yb - ya > 0.01) pb(p, ax, s1, s2, t1, t2, ya, yb, mat, 's'); };
    let c = a1;
    for (const o of ops) {
      seg(c, o.a, y0, y0 + h);
      seg(o.a, o.b, y0, y0 + o.s);
      seg(o.a, o.b, y0 + o.t, y0 + h);
      c = o.b;
      if (o.k) H.opening(p, ax, o, t1, t2, y0);
    }
    seg(c, a2, y0, y0 + h);
  };

  H.opening = function (p, ax, o, t1, t2, y0) {
    const a = o.a, b = o.b, ys = y0 + o.s, yt = y0 + o.t, tm = (t1 + t2) / 2, f = 0.14;
    if (o.k === 'w' || o.k === 'g') {
      const fm = M.metal;
      pb(p, ax, a, b, tm - 0.12, tm + 0.12, ys, ys + f, fm, 'n');
      pb(p, ax, a, b, tm - 0.12, tm + 0.12, yt - f, yt, fm, 'n');
      pb(p, ax, a, a + f, tm - 0.12, tm + 0.12, ys, yt, fm, 'n');
      pb(p, ax, b - f, b, tm - 0.12, tm + 0.12, ys, yt, fm, 'n');
      if (o.k === 'g') {
        const mid = (a + b) / 2;
        pb(p, ax, mid - 0.07, mid + 0.07, tm - 0.1, tm + 0.1, ys, yt, fm, 'n');
        const gl = pb(p, ax, a + f, mid, tm - 0.03, tm + 0.03, ys + f, yt - f, M.glass, 'n'); gl.castShadow = false;
        // the sliding leaf, parked open behind the fixed one
        const gl2 = pb(p, ax, a + f, mid + 0.1, t1 - 0.1, t1 - 0.04, ys + f, yt - f, M.glass, 'n'); gl2.castShadow = false;
        pb(p, ax, mid + 0.05, mid + 0.15, t1 - 0.12, t1 - 0.02, ys + f, yt - f, fm, 'n');
      } else {
        if (b - a > 3) pb(p, ax, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, tm - 0.1, tm + 0.1, ys, yt, fm, 'n');
        const gl = pb(p, ax, a + f, b - f, tm - 0.03, tm + 0.03, ys + f, yt - f, M.glass, 'n'); gl.castShadow = false;
        pb(p, ax, a - 0.12, b + 0.12, t1 - 0.12, t2 + 0.12, ys - 0.1, ys, M.granite, 'n');
      }
      return;
    }
    if (o.k === 'd' || o.k === 'd2') {
      const jm = M.woodDark;
      pb(p, ax, a, a + 0.15, t1 - 0.04, t2 + 0.04, ys, yt, jm, 'n');
      pb(p, ax, b - 0.15, b, t1 - 0.04, t2 + 0.04, ys, yt, jm, 'n');
      pb(p, ax, a, b, t1 - 0.04, t2 + 0.04, yt - 0.15, yt, jm, 'n');
      const mid = (a + b) / 2;
      const leaves = o.k === 'd2' ? [[a + 0.15, mid, 'a'], [mid, b - 0.15, 'b']] : [[a + 0.15, b - 0.15, o.h || 'a']];
      for (const L of leaves) leaf(p, ax, L[0], L[1], L[2], o.sw || 1, o.ang === undefined ? 78 : o.ang, ys, yt - 0.15, t1, t2, o.m || M.wood);
    }
  };

  function leaf(p, ax, la, lb, hg, sw, ang, y1, y2, t1, t2, mat) {
    const V = T.Vector3, w = lb - la;
    const u = ax === 'x' ? new V(1, 0, 0) : new V(0, 0, 1);
    const n = ax === 'x' ? new V(0, 0, 1) : new V(1, 0, 0);
    const d = u.clone().multiplyScalar(hg === 'a' ? 1 : -1);
    const A = (ang * Math.PI) / 180;
    const dir = d.multiplyScalar(Math.cos(A)).add(n.clone().multiplyScalar(sw * Math.sin(A)));
    const along = hg === 'a' ? la : lb, across = sw > 0 ? t2 : t1;
    const hx = ax === 'x' ? along : across, hz = ax === 'x' ? across : along;
    const g = new T.Group();
    g.position.set(hx + dir.x * (w / 2) + n.x * sw * 0.08, (y1 + y2) / 2, hz + dir.z * (w / 2) + n.z * sw * 0.08);
    g.rotation.y = Math.atan2(-dir.z, dir.x);
    const m = new T.Mesh(bgeo(w, y2 - y1, 0.14), mat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const hy = y1 + 3.4 - (y1 + y2) / 2;
    const hd = new T.Mesh(bgeo(0.4, 0.07, 0.34), M.steel); hd.position.set(w / 2 - 0.35, hy, 0); g.add(hd);
    p.add(g);
  }

  /* ---------- small fixtures ---------- */
  H.lampAt = function (p, x, z, y) { H.cyl(p, x, y - 0.1, z, 0.6, 0.1, M.lamp, 20).castShadow = false; };
  H.fan = function (p, x, z, y) {
    H.cyl(p, x, y - 0.9, z, 0.05, 0.9, M.steel, 8);
    const g = H.grp(p, x, y - 1.05, z, 0);
    H.cyl(g, 0, 0, 0, 0.35, 0.3, M.paint, 16);
    for (let i = 0; i < 3; i++) {
      const arm = H.grp(g, 0, 0.12, 0, (i * Math.PI * 2) / 3);
      H.box(arm, 0.3, -0.03, -0.22, 2.4, 0.03, 0.22, M.paint, 'n');
    }
    H.fans.push(g);
  };
  H.plant = function (p, x, z, s, y0, potMat) {
    s = s || 1; y0 = y0 || 0;
    H.cyl(p, x, y0, z, 0.45 * s, 1.1 * s, potMat || M.pot, 16, 0.55 * s);
    const L = [M.leaf, M.leaf2, M.leaf3];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      H.sph(p, x + Math.cos(a) * 0.3 * s, y0 + (1.6 + (i % 3) * 0.45) * s, z + Math.sin(a) * 0.3 * s, (0.55 + (i % 2) * 0.15) * s, L[i % 3], 1.25);
    }
  };
  // Tile a bathroom: floor overlay and wall tiles up to height h, leaving door gaps.
  H.tileRoom = function (p, x1, z1, x2, z2, h, doors) {
    const e = 0.03;
    H.box(p, x1, 0, z1, x2, 0.02, z2, M.bathFloor, 'n');
    const sides = { x1: ['z', z1, z2, x1, x1 + e], x2: ['z', z1, z2, x2 - e, x2], z1: ['x', x1, x2, z1, z1 + e], z2: ['x', x1, x2, z2 - e, z2] };
    for (const k in sides) {
      const [ax, a1, a2, t1, t2] = sides[k];
      let c = a1;
      (doors || []).filter((d) => d.s === k).sort((u, v) => u.a - v.a).forEach((d) => { if (d.a > c) pb(p, ax, c, d.a, t1, t2, 0.02, h, M.bathWall, 'n'); c = d.b; });
      if (a2 > c) pb(p, ax, c, a2, t1, t2, 0.02, h, M.bathWall, 'n');
    }
  };
  // Text plate as a canvas texture
  H.textTex = function (text, bg, fg, w, h, font) {
    const c = document.createElement('canvas'); c.width = w || 512; c.height = h || 128;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.font = font || '700 64px Manrope, Segoe UI, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return new T.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
})();
