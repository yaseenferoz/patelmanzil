/* house.js — the building: slabs, the four portions, stair core, facade, terrace, forecourt, street. */
(function () {
  const T = THREE, M = H.M, B = H.box, LV = H.LV, WH = H.WH, F = H.F;

  H.build = function (scene) {
    for (let i = 0; i < 3; i++) { const g = new T.Group(); g.name = 'lv' + i; H.levels.push(g); scene.add(g); }
    const site = new T.Group(); scene.add(site);
    ground(site);
    slabs();
    for (let lv = 0; lv < 2; lv++) {
      unit(lv, false); unit(lv, true);
      core(lv);
      fins(lv, false); fins(lv, true);
    }
    tower();
    roof();
    yard();
  };

  function plate(p, x, y, z, w, h, rot, mat) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = rot; p.add(m); return m;
  }

  /* ---------- floor slabs ---------- */
  function slabs() {
    const L0 = H.levels[0];
    B(L0, 0, 0, 3, 30, LV[0], 40, [M.frame, M.frame, M.tile, M.frame, M.frame, M.frame], 'f');
    B(L0, 11.85, LV[0], 3.5, 18.15, LV[0] + 0.02, 7, M.granite, 'n');
    const pieces = [[0, 3, 11.85, 40], [18.15, 3, 30, 40], [11.85, 16.5, 18.15, 40], [11.85, 3, 18.15, 7]];
    [[1, M.tile], [2, M.terrace]].forEach(([lv, top]) => {
      const y = LV[lv];
      pieces.forEach((q, i) => {
        const t = i === 3 ? M.granite : top;
        B(H.levels[lv], q[0], y - 0.5, q[1], q[2], y, q[3], [M.frame, M.frame, t, M.ceil, M.frame, M.frame], 'f');
      });
    });
  }

  /* ---------- one portion (2 BHK); mirrored for the right-hand portions ---------- */
  function unit(lv, mirror) {
    const g = new T.Group();
    g.position.y = LV[lv];
    if (mirror) { g.scale.x = -1; g.position.x = 30; }
    H.levels[lv].add(g);
    const W = WH, w = M.wall, wall = H.wall;
    // exterior walls
    wall(g, 'x', 0, 11.5, 3, 3.5, 0, W, w, [
      { a: 2, b: 6, s: 3.2, t: 7.4, k: 'w' },
      lv === 0 ? { a: 8.6, b: 10.8, s: 3, t: 7.4, k: 'w' } : { a: 8.3, b: 11.1, s: 0, t: 7.6, k: 'g' },
    ]);
    wall(g, 'z', 3.5, 39.5, 0, 0.5, 0, W, w, [{ a: 13.6, b: 17.4, s: 3, t: 7.4, k: 'w' }, { a: 25.4, b: 27.8, s: 3, t: 7.4, k: 'w' }]);
    wall(g, 'x', 0, 15, 39.5, 40, 0, W, w, [{ a: 3, b: 7.5, s: 3, t: 7.4, k: 'w' }, { a: 11.9, b: 13.7, s: 6.2, t: 7.8, k: 'w' }]);
    wall(g, 'z', 16.85, 39.5, 14.75, 15, 0, W, w);
    // interior walls
    wall(g, 'z', 3.5, 11.35, 7.5, 7.85, 0, W, w);
    wall(g, 'x', 0.5, 7.5, 11, 11.35, 0, W, w, [{ a: 4.7, b: 7.3, s: 0, t: 7.5 }]);
    wall(g, 'x', 0.5, 8.65, 19.5, 19.85, 0, W, w);
    wall(g, 'z', 19.85, 28.5, 8.3, 8.65, 0, W, w, [{ a: 20.2, b: 22.8, s: 0, t: 7, k: 'd', h: 'a', sw: -1, m: M.oak }]);
    wall(g, 'z', 22.15, 28.5, 11.6, 11.95, 0, W, w, [{ a: 22.9, b: 25.3, s: 0, t: 7, k: 'd', h: 'a', sw: 1, m: M.laminate }]);
    wall(g, 'x', 11.95, 14.75, 22.15, 22.5, 0, W, w);
    wall(g, 'x', 0.5, 14.75, 28.5, 28.85, 0, W, w, [{ a: 8.9, b: 11.3, s: 0, t: 7, k: 'd', h: 'b', sw: 1, m: M.oak }]);
    wall(g, 'z', 32.5, 39.5, 10.6, 10.95, 0, W, w);
    wall(g, 'x', 10.95, 14.75, 32.5, 32.85, 0, W, w, [{ a: 11.4, b: 13.8, s: 0, t: 7, k: 'd', h: 'a', sw: 1, m: M.laminate }]);
    // facade: wooden cladding strip, wall light, sunshade over the kitchen window
    B(g, 6.4, 0, 2.88, 8.0, W, 3.0, M.wood, 'n');
    B(g, 7.0, 6.4, 2.76, 7.4, 7.0, 2.88, M.strip, 'n');
    B(g, 1.6, 7.6, 2.3, 6.4, 7.8, 3.0, M.frame);
    F.unitInterior(g, lv);
    if (lv === 1) balcony(g);
  }

  function balcony(g) {
    B(g, 0.5, -0.6, 0.5, 11.5, 0, 3, [M.frame, M.frame, M.tile, M.frame, M.frame, M.frame], 'f');
    B(g, 0.5, 0, 0.5, 11.5, 3.3, 0.62, M.railGlass, 's').castShadow = false;
    B(g, 0.5, 3.3, 0.45, 11.5, 3.45, 0.67, M.steel, 'n');
    B(g, 11.38, 0, 0.62, 11.5, 3.3, 2.4, M.railGlass, 's').castShadow = false;
    B(g, 11.33, 3.3, 0.62, 11.5, 3.45, 2.4, M.steel, 'n');
    H.plant(g, 1.3, 1.5, 0.9);
    H.plant(g, 4.9, 1.2, 0.7, 0, M.terracotta);
    F.chair(g, 2.9, 1.9, Math.PI);
    F.chair(g, 6.6, 1.9, Math.PI);
    F.table(g, 4.75, 1.9, 1.4, 1.4, 2.0, M.wood, M.metal);
  }

  /* ---------- stair core: lobby, flat doors, dog-legged stair ---------- */
  function core(lv) {
    const p = H.levels[lv], y0 = LV[lv], W = WH, w = M.wall;
    H.wall(p, 'x', 11.5, 18.5, 3, 3.5, y0, W, w, lv === 0 ? [{ a: 13.25, b: 16.75, s: 0, t: 8, k: 'd2', sw: -1, m: M.wood, ang: 75 }] : [{ a: 13.6, b: 16.4, s: 3, t: 8, k: 'w' }]);
    H.wall(p, 'z', 3.5, 16.85, 11.5, 11.85, y0, W, w, [{ a: 3.8, b: 6.8, s: 0, t: 7.5, k: 'd', h: 'a', sw: -1, m: M.wood }]);
    H.wall(p, 'z', 3.5, 16.85, 18.15, 18.5, y0, W, w, [{ a: 3.8, b: 6.8, s: 0, t: 7.5, k: 'd', h: 'a', sw: 1, m: M.wood }]);
    H.wall(p, 'x', 11.85, 18.15, 16.5, 16.85, y0, W, w);
    const n = lv * 2 + 1;
    // Seen from the road, the half at x > 15 is on the left: that is Portion 1 (and 3 upstairs).
    plate(p, 11.87, y0 + 8.15, 5.3, 1.7, 0.42, Math.PI / 2, H.textTex('Portion ' + (n + 1), '#4a4f55', '#ffffff'));
    plate(p, 18.13, y0 + 8.15, 5.3, 1.7, 0.42, -Math.PI / 2, H.textTex('Portion ' + n, '#4a4f55', '#ffffff'));
    H.lampAt(p, 15, 5.2, y0 + 9.98);
    B(p, 14.5, y0 + 8.6, 16.38, 15.5, y0 + 9.1, 16.5, M.lamp, 'n');
    stairs(p, y0, lv);
    if (lv === 0) {
      // store under the upper flight, closed with a panel and a small door
      B(p, 15.15, y0, 7.0, 18.15, y0 + 8.6, 7.15, M.wall, 's');
      B(p, 15.9, y0, 6.97, 17.4, y0 + 6.5, 7.0, M.oak, 'n');
      B(p, 16.6, y0 + 3.2, 6.92, 16.7, y0 + 3.6, 6.97, M.steel, 'n');
      // letter boxes
      for (let i = 0; i < 4; i++) { const lx = 11.95 + (i % 2) * 0.6, ly = y0 + 4.0 + Math.floor(i / 2) * 0.8; B(p, lx, ly, 3.5, lx + 0.55, ly + 0.72, 3.66, M.frame, 'n'); }
    }
  }

  function rail(p, x, za, ya, zb, yb) {
    const len = Math.hypot(zb - za, yb - ya);
    const m = new T.Mesh(H.bgeo(0.12, 0.12, len), M.steel);
    m.position.set(x, (ya + yb) / 2, (za + zb) / 2);
    m.rotation.x = Math.atan2(-(yb - ya), zb - za);
    p.add(m);
  }

  function stairs(p, y0, lv) {
    const r = 10.5 / 16, tr = 0.85, sm = [M.wall, M.wall, M.granite, M.ceil, M.wall, M.wall];
    for (let k = 1; k <= 7; k++) {
      const top = y0 + k * r;
      B(p, 11.85, lv === 0 ? y0 : top - 1.1, 7 + (k - 1) * tr, 14.85, top, 7 + k * tr, sm);
    }
    B(p, 11.85, y0 + 5.25 - 0.6, 12.95, 18.15, y0 + 5.25, 16.5, [M.frame, M.frame, M.granite, M.ceil, M.frame, M.frame], 'f');
    for (let k = 1; k <= 7; k++) {
      const top = y0 + 5.25 + k * r;
      B(p, 15.15, top - 1.1, 12.95 - k * tr, 18.15, top, 12.95 - (k - 1) * tr, sm);
    }
    H.ramps.push({ x1: 11.85, x2: 14.85, z1: 7, z2: 12.95, ya: y0, yb: y0 + 5.25 });
    H.ramps.push({ x1: 15.15, x2: 18.15, z1: 7, z2: 12.95, ya: y0 + 10.5, yb: y0 + 5.25 });
    // central wall between the two flights, wall-mounted handrails
    B(p, 14.85, y0, 7, 15.15, y0 + 10.5, 12.95, M.wall, 's');
    rail(p, 12.0, 7, y0 + 3, 12.95, y0 + 8.25);
    rail(p, 18.0, 12.95, y0 + 8.25, 7, y0 + 13.5);
    rail(p, 14.75, 7, y0 + 3, 12.95, y0 + 8.25);
    rail(p, 15.25, 12.95, y0 + 8.25, 7, y0 + 13.5);
  }

  /* ---------- side fins framing the front ---------- */
  function fins(lv, mirror) {
    const g = new T.Group();
    if (mirror) { g.scale.x = -1; g.position.x = 30; }
    H.levels[lv].add(g);
    if (lv === 0) B(g, 0, 0, 0, 0.5, 11.4, 3, M.frame, 's');
    else B(g, 0, 11.4, 0.5, 0.5, 22, 3, M.frame, 's');
  }

  /* ---------- the stair tower on the front: stone piers, wooden slats, light strips ---------- */
  function tower() {
    const ys = [[0.5, 11.5], [11.5, 22], [22, 33]];
    ys.forEach(([a, b], i) => {
      const p = H.levels[i];
      B(p, 11.5, a, 2.4, 13.0, b, 3.0, M.stone, 's');
      B(p, 17.0, a, 2.4, 18.5, b, 3.0, M.stone, 's');
    });
    const p0 = H.levels[0];
    B(p0, 13.0, 9.6, 1.3, 17.0, 10.3, 3.0, M.frame);
    H.cyl(p0, 14.2, 9.5, 2.0, 0.2, 0.1, M.lamp, 14);
    H.cyl(p0, 15.8, 9.5, 2.0, 0.2, 0.1, M.lamp, 14);
    plate(p0, 12.25, 6.2, 2.38, 1.35, 0.42, Math.PI, H.textTex('Patel Manzil', '#1d1f22', '#e8c9a0'));
    B(p0, 11.55, 5.85, 2.34, 12.95, 5.9, 2.4, M.strip, 'n');
    [[1, 10.3, 22], [2, 22, 31.5]].forEach(([lv, a, b]) => {
      const p = H.levels[lv];
      for (let x = 13.15; x < 16.9; x += 0.42) B(p, x, a, 2.55, x + 0.2, b, 2.85, M.wood, 'n');
      B(p, 13.0, a, 2.45, 13.08, b, 2.6, M.strip, 'n');
      B(p, 16.92, a, 2.45, 17.0, b, 2.6, M.strip, 'n');
    });
    B(H.levels[2], 11.5, 31.5, 2.4, 18.5, 33, 3.0, M.frame);
  }

  /* ---------- terrace: parapets, balcony canopies, stair cabin, water tank ---------- */
  function roof() {
    const p = H.levels[2], y0 = LV[2], ph = 3.5;
    H.wall(p, 'x', 0, 11.5, 3, 3.5, y0, ph, M.frame);
    H.wall(p, 'x', 18.5, 30, 3, 3.5, y0, ph, M.frame);
    H.wall(p, 'z', 3.5, 39.5, 0, 0.5, y0, ph, M.wall);
    H.wall(p, 'z', 3.5, 39.5, 29.5, 30, y0, ph, M.wall);
    H.wall(p, 'x', 0, 30, 39.5, 40, y0, ph, M.wall);
    B(p, -0.05, y0 + ph, 3.5, 0.55, y0 + ph + 0.15, 40, M.frame, 'n');
    B(p, 29.45, y0 + ph, 3.5, 30.05, y0 + ph + 0.15, 40, M.frame, 'n');
    B(p, 0.55, y0 + ph, 39.45, 29.45, y0 + ph + 0.15, 40.05, M.frame, 'n');
    // canopies over the first-floor balconies (the grey frame of the elevation)
    B(p, 0, 22, 0.5, 11.5, 23, 3, M.frame);
    B(p, 18.5, 22, 0.5, 30, 23, 3, M.frame);
    B(p, 0, 22, 0.5, 0.5, 23, 3, M.frame);
    B(p, 29.5, 22, 0.5, 30, 23, 3, M.frame);
    H.cyl(p, 6, 21.9, 1.7, 0.2, 0.1, M.lamp, 14);
    H.cyl(p, 24, 21.9, 1.7, 0.2, 0.1, M.lamp, 14);
    // stair cabin
    const mh = 8.5;
    H.wall(p, 'x', 11.5, 18.5, 3, 3.5, y0, mh, M.wall);
    H.wall(p, 'z', 3.5, 16.85, 11.5, 11.85, y0, mh, M.wall, [{ a: 3.8, b: 6.8, s: 0, t: 7, k: 'd', h: 'a', sw: -1, m: M.wood }]);
    H.wall(p, 'z', 3.5, 16.85, 18.15, 18.5, y0, mh, M.wall, [{ a: 10, b: 13.5, s: 3.5, t: 6.5, k: 'w' }]);
    H.wall(p, 'x', 11.85, 18.15, 16.5, 16.85, y0, mh, M.wall, [{ a: 13.5, b: 16.5, s: 3.5, t: 6.5, k: 'w' }]);
    B(p, 11.3, y0 + mh, 2.9, 18.7, y0 + mh + 0.7, 17.05, [M.frame, M.frame, M.frame, M.ceil, M.frame, M.frame]);
    H.lampAt(p, 15, 5.2, y0 + mh - 0.02);
    H.cyl(p, 15, y0 + mh + 0.7, 11.5, 2.1, 3.6, M.tank, 24);
    H.cyl(p, 15, y0 + mh + 4.3, 11.5, 0.7, 0.3, M.tank, 16);
    // guard rail where the roof lobby meets the open flight below
    B(p, 11.85, y0, 6.95, 14.85, y0 + 3.2, 7.05, M.railGlass, 's').castShadow = false;
    B(p, 11.85, y0 + 3.2, 6.92, 14.85, y0 + 3.35, 7.08, M.steel, 'n');
    // terrace life: planters, a sit-out, solar panels
    [2.5, 6.5, 10, 20, 23.5, 27.5].forEach((x, i) => H.plant(p, x, 4.5, 1.0, y0, i % 2 ? M.terracotta : M.pot));
    const tg = H.grp(p, 0, y0, 0, 0);
    F.table(tg, 7, 27, 2.6, 2.6, 2.5, M.wood, M.metal);
    F.chair(tg, 7, 25.3, 0); F.chair(tg, 7, 28.7, Math.PI); F.chair(tg, 5.3, 27, Math.PI / 2); F.chair(tg, 8.7, 27, -Math.PI / 2);
    const solar = H.S('#1c2a48', { roughness: 0.3, metalness: 0.5 });
    for (let i = 0; i < 3; i++) {
      const sg = H.grp(p, 20.5 + i * 2.9, y0 + 1.6, 35.5, 0);
      const pnl = B(sg, -1.3, -0.05, -2, 1.3, 0.05, 2, solar); sg.rotation.x = -0.35;
      H.cyl(p, 20.5 + i * 2.9, y0, 34.2, 0.06, 1.2, M.metal, 6);
      H.cyl(p, 20.5 + i * 2.9, y0, 36.8, 0.06, 2.2, M.metal, 6);
      pnl.userData.s = 1;
    }
  }

  /* ---------- forecourt: compound wall, gate, planters, steps ---------- */
  function yard() {
    const p = H.levels[0];
    B(p, 0.5, 0, 0.4, 29.5, 0.5, 3, M.paver, 'f');
    B(p, 12.6, 0, -0.1, 17.4, 0.5, 0.4, M.paver, 'f');
    [[0.5, 12.0], [18.0, 29.5]].forEach(([a, b]) => {
      B(p, a, 0, 0, b, 3.2, 0.4, M.wall, 's');
      B(p, a, 3.2, -0.05, b, 3.4, 0.45, M.frame, 'n');
    });
    [12.0, 17.4].forEach((x) => {
      B(p, x, 0, -0.1, x + 0.6, 4.4, 0.5, M.stone, 's');
      B(p, x - 0.05, 4.4, -0.15, x + 0.65, 4.55, 0.55, M.frame, 'n');
      B(p, x + 0.12, 4.55, 0.02, x + 0.48, 5.0, 0.38, M.lamp, 'n');
    });
    // sliding gate parked open behind the left wall
    const gx1 = 7.6, gx2 = 12.0, gz1 = 0.55, gz2 = 0.7;
    B(p, gx1, 0.2, gz1, gx2, 0.35, gz2, M.metal, 's');
    B(p, gx1, 4.1, gz1, gx2, 4.25, gz2, M.metal, 'n');
    B(p, gx1, 0.2, gz1, gx1 + 0.15, 4.25, gz2, M.metal, 'n');
    B(p, gx2 - 0.15, 0.2, gz1, gx2, 4.25, gz2, M.metal, 'n');
    for (let y = 0.6; y < 4.0; y += 0.38) B(p, gx1 + 0.15, y, gz1 + 0.03, gx2 - 0.15, y + 0.2, gz2 - 0.03, M.metal, 'n');
    // planters
    const L = [M.leaf, M.leaf2, M.leaf3];
    [[1.0, 10.6], [19.4, 29.0]].forEach(([a, b]) => {
      B(p, a, 0.5, 1.0, b, 2.0, 2.4, M.oak, 's');
      B(p, a + 0.1, 2.0, 1.1, b - 0.1, 2.05, 2.3, M.trunk, 'n');
      let i = 0;
      for (let x = a + 0.7; x < b - 0.4; x += 1.15, i++) H.sph(p, x, 2.55, 1.7, 0.6 + (i % 3) * 0.12, L[i % 3], 1.3);
    });
    // entrance steps
    B(p, 13.0, 0.5, 1.7, 17.0, 1.0, 2.35, M.granite);
    B(p, 13.0, 0.5, 2.35, 17.0, 1.5, 3.0, M.granite);
    H.ramps.push({ x1: 13, x2: 17, z1: 1.7, z2: 3.0, ya: 0.5, yb: 1.5 });
  }

  /* ---------- street and garden ---------- */
  function tree(p, x, z, s) {
    H.cyl(p, x, 0, z, 0.35 * s, 7 * s, M.trunk, 10, 0.25 * s, 's');
    const L = [M.leaf, M.leaf2, M.leaf3];
    [[0, 9, 0, 3.2], [1.6, 8, 0.8, 2.4], [-1.5, 8.3, -0.6, 2.5], [0.3, 10.8, -0.4, 2.3]].forEach((q, i) => H.sph(p, x + q[0] * s, q[1] * s, z + q[2] * s, q[3] * s, L[i % 3], 0.9));
  }
  function streetlight(p, x, z) {
    H.cyl(p, x, 0.3, z, 0.18, 17, M.metal, 10, 0.12);
    B(p, x - 0.08, 17, z - 4, x + 0.08, 17.2, z, M.metal, 'n');
    B(p, x - 0.4, 16.8, z - 4.6, x + 0.4, 17.1, z - 3.4, M.lamp, 'n');
  }
  function ground(site) {
    B(site, -150, -0.2, -150, 180, 0, 200, M.grass, 'fn');
    B(site, -80, 0, -4, 110, 0.3, 0, M.paver, 'fn');
    B(site, -80, 0, -34, 110, 0.05, -4, M.asphalt, 'fn');
    B(site, -80, 0, -38, 110, 0.3, -34, M.paver, 'fn');
    for (let x = -76; x < 108; x += 10) B(site, x, 0.05, -19.15, x + 5, 0.07, -18.85, M.paint, 'n');
    [[-7, -2, 1.1], [37, -2, 1], [-12, 18, 1.3], [43, 22, 1.2], [-9, 46, 1.2], [40, 48, 1.1], [-4, -41, 1.1], [22, -42, 1.2], [50, -41, 1], [14, 52, 1.3]].forEach((t) => tree(site, t[0], t[1], t[2]));
    streetlight(site, -2, -3.2);
    streetlight(site, 33, -3.2);
  }
})();
