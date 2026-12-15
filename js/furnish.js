/* furnish.js — furniture. Each piece is built facing local +Z around its footprint centre,
   then placed with a rotation: 0 faces +Z, PI faces -Z, PI/2 faces +X, -PI/2 faces -X. */
(function () {
  const M = H.M, B = H.box, P2 = Math.PI / 2;
  const F = (H.F = {});

  F.bed = function (p, x, z, rot, w, l, blanket) {
    const g = H.grp(p, x, 0, z, rot), hw = w / 2, hl = l / 2;
    B(g, -hw, 0.25, -hl, hw, 1.15, hl, M.wood, 's');
    B(g, -hw + 0.15, 0, -hl + 0.15, hw - 0.15, 0.25, hl - 0.15, M.woodDark, 'n');
    B(g, -hw + 0.08, 1.15, -hl + 0.1, hw - 0.08, 1.85, hl - 0.08, M.sheet);
    B(g, -hw + 0.02, 1.6, -hl + l * 0.42, hw - 0.02, 1.93, hl - 0.02, blanket);
    B(g, -hw - 0.02, 0.9, -hl + l * 0.42, -hw + 0.02, 1.93, hl - 0.02, blanket, 'n');
    B(g, hw - 0.02, 0.9, -hl + l * 0.42, hw + 0.02, 1.93, hl - 0.02, blanket, 'n');
    B(g, -hw, 0, -hl - 0.28, hw, 3.9, -hl, M.wood, 's');
    B(g, -hw + 0.2, 2.2, -hl - 0.02, hw - 0.2, 3.6, -hl + 0.06, M.sofa, 'n');
    const pw = w > 4.6 ? (w - 0.9) / 2 : w - 0.9;
    for (let i = 0; i < (w > 4.6 ? 2 : 1); i++) {
      const px = -hw + 0.45 + i * (pw + 0.0);
      B(g, px, 1.82, -hl + 0.3, px + pw - 0.1, 2.3, -hl + 1.5, M.pillow);
    }
    return g;
  };
  F.sideTable = function (p, x, z) {
    B(p, x - 0.6, 0, z - 0.55, x + 0.6, 1.9, z + 0.55, M.wood, 's');
    B(p, x - 0.55, 1.2, z + 0.55, x + 0.55, 1.24, z + 0.57, M.woodDark, 'n');
    H.cyl(p, x, 1.9, z, 0.22, 0.9, M.pillow, 14, 0.3);
  };
  F.wardrobe = function (p, x, z, rot, w, d, h) {
    const g = H.grp(p, x, 0, z, rot), hw = w / 2, hd = d / 2;
    B(g, -hw, 0, -hd, hw, h, hd, M.oak, 's');
    const n = Math.max(2, Math.round(w / 1.6));
    for (let i = 1; i < n; i++) { const xx = -hw + (i * w) / n; B(g, xx - 0.02, 0.2, hd, xx + 0.02, h - 0.2, hd + 0.02, M.woodDark, 'n'); }
    for (let i = 0; i < n; i++) { const xx = -hw + ((i + 0.5) * w) / n + (i % 2 ? -0.55 : 0.55) * (w / n) * 0.7; B(g, xx - 0.03, 3, hd, xx + 0.03, 4.4, hd + 0.08, M.steel, 'n'); }
    B(g, -hw, h - 1.4, hd, hw, h - 1.36, hd + 0.02, M.woodDark, 'n');
    return g;
  };
  F.sofa = function (p, x, z, rot, w, d, mat) {
    const g = H.grp(p, x, 0, z, rot), hw = w / 2, hd = d / 2;
    mat = mat || M.sofa;
    B(g, -hw, 0.2, -hd, hw, 1.35, hd, mat, 's');
    B(g, -hw, 0, -hd + 0.1, hw, 0.2, hd - 0.1, M.woodDark, 'n');
    B(g, -hw, 1.35, -hd, hw, 2.9, -hd + 0.75, mat);
    B(g, -hw, 1.35, -hd, -hw + 0.55, 2.15, hd, mat);
    B(g, hw - 0.55, 1.35, -hd, hw, 2.15, hd, mat);
    const n = Math.max(2, Math.round((w - 1.1) / 2));
    const cw = (w - 1.1) / n;
    for (let i = 0; i < n; i++) {
      const cx = -hw + 0.55 + i * cw;
      B(g, cx + 0.04, 1.35, -hd + 0.75, cx + cw - 0.04, 1.7, hd - 0.05, mat);
      B(g, cx + cw * 0.25, 1.7, -hd + 0.6, cx + cw * 0.75, 2.6, -hd + 0.95, i % 2 ? M.art2 : M.art1, 'n');
    }
    return g;
  };
  F.table = function (p, x, z, w, d, h, top, leg) {
    const hw = w / 2, hd = d / 2;
    B(p, x - hw, h - 0.15, z - hd, x + hw, h, z + hd, top, 's');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(p, x + sx * (hw - 0.2) - 0.08, 0, z + sz * (hd - 0.2) - 0.08, x + sx * (hw - 0.2) + 0.08, h - 0.15, z + sz * (hd - 0.2) + 0.08, leg || top, 'n');
  };
  F.chair = function (p, x, z, rot) {
    const g = H.grp(p, x, 0, z, rot);
    B(g, -0.65, 1.45, -0.6, 0.65, 1.6, 0.6, M.wood);
    B(g, -0.6, 1.6, -0.55, 0.6, 1.72, 0.5, M.sofa, 'n');
    B(g, -0.65, 1.6, -0.65, 0.65, 3.2, -0.5, M.wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, sx * 0.55 - 0.05, 0, sz * 0.5 - 0.05, sx * 0.55 + 0.05, 1.45, sz * 0.5 + 0.05, M.woodDark, 'n');
    return g;
  };
  F.tvUnit = function (p, x, z, rot, w) {
    const g = H.grp(p, x, 0, z, rot), hw = w / 2;
    B(g, -hw, 0.3, -0.6, hw, 1.6, 0.6, M.wood, 's');
    B(g, -hw + 0.1, 0.4, 0.6, hw - 0.1, 1.5, 0.62, M.woodDark, 'n');
    B(g, -hw + 0.5, 3.0, -0.56, hw - 0.5, 5.1, -0.46, M.black);
    B(g, -hw - 0.2, 2.4, -0.6, hw + 0.2, 6.4, -0.57, M.accent, 'n');
    H.plant(g, hw - 0.35, 0, 0.3, 1.6);
    return g;
  };
  F.wc = function (p, x, z, rot) {
    const g = H.grp(p, x, 0, z, rot);
    B(g, -0.7, 1.2, -1.0, 0.7, 2.9, -0.65, M.white);
    B(g, -0.25, 0, -0.65, 0.25, 1.05, 0.2, M.white);
    const bowl = H.cyl(g, 0, 0.6, 0.05, 0.55, 0.65, M.white, 18); bowl.scale.z = 1.3;
    const seat = H.cyl(g, 0, 1.25, 0.05, 0.6, 0.08, M.white, 18); seat.scale.z = 1.3;
    B(g, -0.12, 2.9, -0.95, 0.12, 2.94, -0.7, M.steel, 'n');
    g.children.forEach((c) => (c.userData.s = 1));
    return g;
  };
  F.vanity = function (p, x, z, rot, w) {
    const g = H.grp(p, x, 0, z, rot), hw = w / 2;
    B(g, -hw, 0.8, -0.95, hw, 2.6, 0.75, M.wood, 's');
    B(g, -hw, 2.6, -0.95, hw, 2.8, 0.8, M.white);
    B(g, -0.6, 2.75, -0.55, 0.6, 2.85, 0.45, M.steel, 'n');
    H.cyl(g, 0, 2.8, -0.75, 0.05, 0.6, M.steel, 8);
    B(g, -hw + 0.1, 3.6, -1.0, hw - 0.1, 6.4, -0.95, M.mirror, 'n');
    H.lampAt(g, 0, -0.75, 6.75);
    return g;
  };
  F.shower = function (p, ax, a1, a2, at, y1, head) {
    // glass screen along an axis, and a rain shower head at 'head' [x,z]
    const gl = ax === 'x' ? B(p, a1, 0.05, at - 0.03, a2, 6.8, at + 0.03, M.railGlass, 'n') : B(p, at - 0.03, 0.05, a1, at + 0.03, 6.8, a2, M.railGlass, 'n');
    gl.castShadow = false;
    if (ax === 'x') B(p, a1, 6.75, at - 0.05, a2, 6.85, at + 0.05, M.steel, 'n'); else B(p, at - 0.05, 6.75, a1, at + 0.05, 6.85, a2, M.steel, 'n');
    H.cyl(p, head[0], 7.0, head[1], 0.45, 0.06, M.steel, 18);
    H.cyl(p, head[0], 7.05, head[1], 0.03, 1.2, M.steel, 6);
  };
  F.rug = function (p, x1, z1, x2, z2, mat) { B(p, x1, 0, z1, x2, 0.035, z2, mat, 'n'); };
  F.art = function (p, ax, a1, a2, t, side, y1, y2, mat) {
    const t1 = side > 0 ? t : t - 0.08, t2 = side > 0 ? t + 0.08 : t;
    H.pb(p, ax, a1, a2, t1, t2, y1, y2, M.woodDark, 'n');
    const i1 = side > 0 ? t2 : t1 - 0.01, i2 = side > 0 ? t2 + 0.01 : t1;
    H.pb(p, ax, a1 + 0.15, a2 - 0.15, i1, i2, y1 + 0.15, y2 - 0.15, mat, 'n');
  };

  /* ---------- one portion's interior (unit-local coords, floor at y = 0) ---------- */
  F.unitInterior = function (g, lv) {
    // Kitchen: L-counter, sink under the front window, hob + chimney, fridge
    B(g, 0.5, 0, 3.5, 5.0, 2.7, 5.5, M.cabinet, 's');
    B(g, 0.5, 0, 5.5, 2.5, 2.7, 10.6, M.cabinet, 's');
    B(g, 0.5, 2.7, 3.5, 5.1, 2.85, 5.6, M.counter);
    B(g, 0.5, 2.7, 5.6, 2.6, 2.85, 10.6, M.counter);
    for (let z = 5.9; z < 10.4; z += 1.25) B(g, 2.5, 0.3, z, 2.52, 2.5, z + 1.1, M.laminate, 'n');
    for (let x = 0.8; x < 4.6; x += 1.4) B(g, x, 0.3, 5.5, x + 1.25, 2.5, 5.52, M.laminate, 'n');
    B(g, 2.6, 2.74, 3.85, 4.3, 2.87, 5.1, M.steel, 'n');
    H.cyl(g, 3.45, 2.85, 3.75, 0.05, 1.0, M.steel, 8);
    B(g, 0.85, 2.85, 7.2, 2.25, 2.9, 8.8, M.black, 'n');
    for (const dz of [7.6, 8.4]) for (const dx of [1.2, 1.9]) H.cyl(g, dx, 2.9, dz, 0.2, 0.03, M.metal, 14);
    B(g, 0.5, 6.1, 7.2, 2.3, 6.8, 8.8, M.steel);
    B(g, 0.5, 6.8, 7.7, 1.2, 9.95, 8.3, M.steel, 'n');
    B(g, 0.5, 2.85, 5.6, 0.53, 5.2, 10.6, M.bathWall, 'n');
    B(g, 0.5, 2.85, 3.5, 1.9, 5.2, 3.53, M.bathWall, 'n');
    B(g, 0.5, 5.3, 5.7, 1.65, 7.6, 7.1, M.oak);
    B(g, 0.5, 5.3, 9.0, 1.65, 7.6, 10.6, M.oak);
    B(g, 5.25, 0, 3.6, 7.4, 5.9, 5.7, M.steel, 's');
    B(g, 5.3, 4.0, 5.7, 5.36, 5.2, 5.76, M.metal, 'n');
    B(g, 5.3, 1.2, 5.7, 5.36, 3.5, 5.76, M.metal, 'n');
    H.lampAt(g, 4.3, 7.5, 9.98);

    // Entry foyer: shoe cabinet + mirror, plant
    B(g, 7.85, 0.3, 7.5, 9.0, 3.0, 10.3, M.oak, 's');
    B(g, 7.85, 0.0, 7.6, 8.95, 0.3, 10.2, M.woodDark, 'n');
    B(g, 7.85, 4.0, 8.1, 7.9, 7.0, 9.7, M.mirror, 'n');
    H.plant(g, 10.85, 10.6, 0.8);
    H.lampAt(g, 9.7, 7.2, 9.98);

    // Living / dining
    F.tvUnit(g, 2.6, 11.35 + 0.6, 0, 3.6);
    F.rug(g, 1.0, 13.1, 6.8, 16.6, M.rug);
    F.sofa(g, 3.9, 19.5 - 1.5, Math.PI, 5.6, 2.9);
    F.table(g, 3.9, 15.0, 2.8, 1.5, 1.5, M.wood, M.woodDark);
    F.table(g, 9.0, 14.5, 2.2, 3.6, 2.5, M.wood, M.woodDark);
    F.chair(g, 7.3, 13.65, P2); F.chair(g, 7.3, 15.35, P2);
    F.chair(g, 10.7, 13.65, -P2); F.chair(g, 10.7, 15.35, -P2);
    H.cyl(g, 9.0, 7.6, 14.0, 0.02, 2.4, M.metal, 6); H.cyl(g, 9.0, 7.2, 14.0, 0.45, 0.45, M.lamp, 18, 0.15);
    H.cyl(g, 9.0, 7.6, 15.0, 0.02, 2.4, M.metal, 6); H.cyl(g, 9.0, 7.2, 15.0, 0.45, 0.45, M.lamp, 18, 0.15);
    F.art(g, 'x', 2.0, 5.8, 19.5, -1, 4.6, 6.8, M.art2);
    H.plant(g, 7.7, 18.9, 1.0);
    H.plant(g, 14.2, 17.5, 0.9);
    H.fan(g, 3.9, 15.0, 10);
    H.lampAt(g, 13.1, 18.2, 9.98);

    // Bedroom
    F.bed(g, 0.5 + 0.28 + 2.9, 22.75, P2, 4.5, 5.8, M.blanket2);
    F.sideTable(g, 1.2, 25.9);
    F.wardrobe(g, 7.45, 26.85, -P2, 3.1, 1.7, 7.2);
    F.rug(g, 2.0, 19.95, 7.6, 21.2, M.rug2);
    B(g, 0.5, 0, 21.0, 0.6, 8.0, 24.5, M.wood, 'n');
    H.fan(g, 3.7, 23.2, 10);

    // Passage + wash area + common bath
    H.lampAt(g, 10.1, 24.0, 9.98);
    F.vanity(g, 14.75 - 0.95, 20.8, -P2, 1.9);
    H.tileRoom(g, 11.95, 22.5, 14.75, 28.5, 6.0, [{ s: 'x1', a: 22.9, b: 25.3 }]);
    F.wc(g, 14.75 - 1.0, 25.3, -P2);
    F.shower(g, 'x', 11.95, 13.5, 26.7, 0, [13.6, 27.6]);
    H.lampAt(g, 13.35, 25.0, 9.98);

    // Master bedroom + dressing nook
    B(g, 0.5, 0, 30.9, 0.62, 8.6, 37.3, M.wood, 'n');
    F.bed(g, 0.5 + 0.28 + 3.3, 34.1, P2, 5.0, 6.6, M.blanket);
    F.sideTable(g, 1.25, 30.85);
    F.sideTable(g, 1.25, 37.45);
    F.rug(g, 3.0, 30.3, 9.0, 38.0, M.rug);
    F.wardrobe(g, 14.75 - 0.88, 30.7, -P2, 3.4, 1.75, 7.6);
    B(g, 9.45, 0, 34.0, 10.6, 2.6, 36.6, M.wood, 's');
    B(g, 10.55, 3.4, 34.4, 10.6, 6.6, 36.2, M.mirror, 'n');
    H.plant(g, 9.9, 38.8, 0.9);
    H.fan(g, 4.6, 34.0, 10);
    H.lampAt(g, 12.6, 30.6, 9.98);

    // Attached bath
    H.tileRoom(g, 10.95, 32.85, 14.75, 39.5, 6.0, [{ s: 'z1', a: 11.4, b: 13.8 }]);
    F.wc(g, 14.75 - 1.0, 35.2, -P2);
    F.vanity(g, 10.95 + 0.95, 36.35, P2, 1.5);
    F.shower(g, 'x', 12.4, 14.75, 37.4, 0, [13.6, 38.6]);
    H.lampAt(g, 12.8, 34.4, 9.98);
  };
})();
