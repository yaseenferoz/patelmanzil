/* app.js — renderer, lighting, overview / walk / guided-tour modes, collisions, minimap, labels. */
(function () {
  const $ = (id) => document.getElementById(id);
  const fail = (m) => { const l = $('loadMsg'); if (l) l.textContent = m; };
  if (typeof THREE === 'undefined') { fail('Could not load the 3D engine. Check the internet connection and reload.'); return; }
  try { start(); } catch (e) { console.error(e); fail('Something went wrong while building the model: ' + e.message); }

  function start() {
    const T = THREE, M = H.M, LV = H.LV, C = H.C, V3 = T.Vector3;
    const P2 = Math.PI / 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const EYE = 5.3;

    /* ---------- renderer, scene, lights ---------- */
    const view = $('view');
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    view.appendChild(renderer.domElement);
    const cv = renderer.domElement;

    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(50, 1, 0.1, 2500);
    function skyTex(top, mid, bottom) {
      const c = document.createElement('canvas'); c.width = 4; c.height = 256;
      const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
    }
    const skyDay = skyTex('#6fa6d6', '#bcd6ea', '#e6eef2'), skyNight = skyTex('#060a18', '#16203d', '#2b3352');
    scene.background = skyDay;
    scene.fog = new T.Fog(C('#d9e5ee'), 220, 900);

    const hemi = new T.HemisphereLight(C('#e3efff'), C('#cdb894'), 0.62); scene.add(hemi);
    const amb = new T.AmbientLight(C('#ffffff'), 0.16); scene.add(amb);
    const sun = new T.DirectionalLight(C('#fff1dc'), 1.15);
    sun.position.set(-25, 85, -60); sun.target.position.set(15, 0, 20);
    scene.add(sun, sun.target);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 240 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    const camLight = new T.PointLight(C('#fff0dc'), 0, 38, 1.4); scene.add(camLight);
    const nightLights = [[15, 8.6, 1.2, 1.1, 26], [12.3, 5.2, -0.6, 0.6, 14], [17.7, 5.2, -0.6, 0.6, 14]].map((q) => {
      const l = new T.PointLight(C('#ffc98a'), 0, q[4], 1.5); l.position.set(q[0], q[1], q[2]); scene.add(l); l.userData.k = q[3]; return l;
    });

    H.build(scene);
    scene.updateMatrixWorld(true);

    /* ---------- colliders and walkable floors ---------- */
    const coll = [], floors = [], bb = new T.Box3();
    scene.traverse((o) => {
      if (!o.isMesh || !(o.userData.s || o.userData.f)) return;
      bb.setFromObject(o);
      if (o.userData.s) coll.push([bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z]);
      if (o.userData.f) floors.push([bb.min.x, bb.min.z, bb.max.x, bb.max.z, bb.max.y]);
    });
    H.extraColl.forEach((c) => coll.push(c));
    function floorAt(x, z, fy) {
      let best = null;
      for (const f of floors) if (x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3]) { const y = f[4]; if (y <= fy + 1.15 && y >= fy - 1.3 && (best === null || y > best)) best = y; }
      for (const r of H.ramps) if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) { const y = r.ya + ((r.yb - r.ya) * (z - r.z1)) / (r.z2 - r.z1); if (y <= fy + 1.15 && y >= fy - 1.3 && (best === null || y > best)) best = y; }
      return best;
    }
    function blocked(x, z, fy) {
      const R = 0.7, y1 = fy + 0.45, y2 = fy + 5.9;
      for (const c of coll) {
        if (c[4] < y1 || c[1] > y2) continue;
        const dx = x - clamp(x, c[0], c[3]), dz = z - clamp(z, c[2], c[5]);
        if (dx * dx + dz * dz < R * R) return true;
      }
      return false;
    }

    /* ---------- rooms (unit-local for portion 1; mirrored for 2 and 4) ---------- */
    const fmt = (v) => { let f = Math.floor(v + 1 / 24), i = Math.round((v - f) * 12); if (i === 12) { f++; i = 0; } return f + "'" + i + '"'; };
    const unitRooms = [
      { n: 'Kitchen', r: [0.5, 3.5, 7.5, 11], sp: [6.0, 8.2, -P2], lab: 1 },
      { n: 'Entry foyer', r: [7.85, 3.5, 11.5, 11.35], sp: [10.3, 8.6, 0] },
      { n: 'Living / dining', r: [0.5, 11.35, 11.5, 19.5], sp: [9.7, 11.0, -0.8], lab: 1 },
      { n: 'Living / dining', r: [11.5, 16.85, 14.75, 19.5], hide: 1 },
      { n: 'Bedroom', r: [0.5, 19.85, 8.3, 28.5], sp: [7.55, 22.2, -P2], lab: 1 },
      { n: 'Passage', r: [8.65, 19.5, 11.6, 28.5], sp: [10.1, 20.6, 0], w: 1 },
      { n: 'Wash area', r: [11.95, 19.5, 14.75, 22.15], hide: 1 },
      { n: 'Common bath', r: [11.95, 22.5, 14.75, 28.5], sp: [12.85, 23.4, 0] },
      { n: 'Master bedroom', r: [0.5, 28.85, 10.6, 39.5], sp: [9.0, 30.3, -0.93], lab: 1 },
      { n: 'Master bedroom', r: [10.6, 28.85, 14.75, 32.5], hide: 1 },
      { n: 'Attached bath', r: [10.95, 32.85, 14.75, 39.5], sp: [12.0, 33.8, 0] },
      { n: 'Balcony', r: [0.5, 0.5, 11.5, 3], sp: [6.0, 1.8, Math.PI], lab: 1, up: 1 },
    ];
    const dimOf = (q) => (q.w ? fmt(q.r[2] - q.r[0]) + ' wide' : fmt(q.r[2] - q.r[0]) + ' × ' + fmt(q.r[3] - q.r[1]));
    // From the road, the mirrored half (x 15–30) is on the left, as Portion 1 is in the drawing.
    const portions = [{ n: 1, lv: 0, m: 1 }, { n: 2, lv: 0, m: 0 }, { n: 3, lv: 1, m: 1 }, { n: 4, lv: 1, m: 0 }];
    const rooms = []; // world: {n, d, lv, x1,z1,x2,z2, portion}
    rooms.push({ n: 'Entrance lobby', d: 'opens to portions 1 and 2', lv: 0, x1: 11.85, z1: 3.5, x2: 18.15, z2: 7 });
    rooms.push({ n: 'First-floor lobby', d: 'opens to portions 3 and 4', lv: 1, x1: 11.85, z1: 3.5, x2: 18.15, z2: 7 });
    rooms.push({ n: 'Staircase', d: "dog-legged, 3'0\" flights", lv: 0, x1: 11.85, z1: 7, x2: 18.15, z2: 16.5 });
    rooms.push({ n: 'Staircase', d: 'up to the terrace', lv: 1, x1: 11.85, z1: 7, x2: 18.15, z2: 16.5 });
    rooms.push({ n: 'Stair cabin', d: 'door to the terrace', lv: 2, x1: 11.85, z1: 3.5, x2: 18.15, z2: 16.5 });
    portions.forEach((pt) => unitRooms.forEach((q) => {
      if (q.up && pt.lv === 0) return;
      const x1 = pt.m ? 30 - q.r[2] : q.r[0], x2 = pt.m ? 30 - q.r[0] : q.r[2];
      rooms.push({ n: q.n, d: dimOf(q), lv: pt.lv, x1, z1: q.r[1], x2, z2: q.r[3], portion: pt.n });
    }));
    rooms.push({ n: 'Terrace', d: 'open roof with stair cabin', lv: 2, x1: 0.5, z1: 3.5, x2: 29.5, z2: 39.5 });
    rooms.push({ n: 'Front garden', d: 'paved forecourt with planters', lv: 0, x1: 0.5, z1: -0.1, x2: 29.5, z2: 3 });
    const lvOf = (fy) => (fy > 20 ? 2 : fy > 9.5 ? 1 : 0);
    function roomAt(x, z, fy) {
      const lv = lvOf(fy);
      for (const r of rooms) if (r.lv === lv && x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
      if (z < 0 && z >= -4 && x > 5 && x < 25) return { n: 'At the main gate', d: 'walk ahead to go inside' };
      if (z < -4 && z > -34) return { n: 'On the road', d: '30 ft wide' };
      return { n: 'Outside', d: 'around the plot' };
    }
    $('sizes').innerHTML = unitRooms.filter((q) => !q.hide).map((q) => '<dt>' + q.n + '</dt><dd>' + dimOf(q) + (q.up ? ' (first floor)' : '') + '</dd>').join('');

    /* ---------- jump targets ---------- */
    const jumps = [];
    const J = (group, label, x, z, yaw, fy) => jumps.push({ group, label, x, z, yaw, fy });
    J('Outside', 'Street', 15, -12, 0, 0.05);
    J('Outside', 'Main gate', 15, -1.8, 0, 0.3);
    J('Outside', 'Entrance lobby', 15, 5.0, 0, LV[0]);
    portions.forEach((pt) => unitRooms.forEach((q) => {
      if (!q.sp || (q.up && pt.lv === 0)) return;
      J('Portion ' + pt.n + (pt.lv ? ' · first floor' : ' · ground floor'), q.n, pt.m ? 30 - q.sp[0] : q.sp[0], q.sp[1], pt.m ? -q.sp[2] : q.sp[2], LV[pt.lv]);
    }));
    J('Shared', 'First-floor lobby', 15, 5.0, 0, LV[1]);
    J('Shared', 'Terrace', 6, 20, 2.6, LV[2]);
    const sel = $('jump');
    const groups = [...new Set(jumps.map((j) => j.group))];
    sel.innerHTML = '<option value="" selected disabled>Choose a room…</option>' + groups.map((g) => '<optgroup label="' + g + '">' + jumps.map((j, i) => (j.group === g ? '<option value="' + i + '">' + j.label + '</option>' : '')).join('') + '</optgroup>').join('');
    const jumpTo = (label) => jumps.find((j) => j.label === label);
    const roomJump = (pt, name) => jumps.find((j) => j.group.indexOf('Portion ' + pt.n + ' ') === 0 && j.label === name);
    // quick buttons: the lobby, each portion's living room, the terrace
    const chipList = [['Main gate', jumpTo('Main gate')], ['Lobby', jumpTo('Entrance lobby')]]
      .concat(portions.map((p) => ['Portion ' + p.n, roomJump(p, 'Living / dining')]))
      .concat([['Upper lobby', jumpTo('First-floor lobby')], ['Terrace', jumpTo('Terrace')]]);
    $('chips').innerHTML = chipList.map((c, i) => '<button id="chip' + i + '" data-i="' + i + '">' + c[0] + '</button>').join('');
    $('chips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) teleport(chipList[+b.dataset.i][1]); });

    /* ---------- guided tour ---------- */
    // Portion 1 / 3 stops are written in the unit's own coordinates, then mirrored to x 15–30.
    const mx = (s) => Object.assign({}, s, { e: [30 - s.e[0], s.e[1], s.e[2]], l: [30 - s.l[0], s.l[1], s.l[2]] });
    const stops = [
      { n: 'From the road', e: [15, 5.5, -24], l: [15, 14, 10], t: 'A 30 × 40 ft plot on a 30 ft road. Two floors hold four mirror-image 2 BHK portions, and the stone-and-slat tower in the middle carries the entrance and the stairs.' },
      { n: 'Main gate and forecourt', e: [15, 5.6, -2.2], l: [15, 5.2, 6], t: 'A sliding gate opens onto a paved forecourt with raised planters. Two steps lead up to the plinth and the main door under the canopy.' },
      { n: 'Entrance lobby', e: [12.5, 6.6, 6.6], l: [18.4, 6.9, 4.3], t: 'The redesigned entrance. Portion 1 opens on the left and Portion 2 on the right, straight off the lobby, so ground-floor residents never use the stairs.' },
      mx({ n: 'Portion 1 · entry foyer', e: [10.4, 6.8, 4.7], l: [4.5, 5.0, 16.5], t: 'A foyer with a shoe cabinet and mirror. The kitchen is on the left and the living/dining room opens straight ahead.' }),
      mx({ n: 'Kitchen', e: [6.4, 6.8, 10.2], l: [1.4, 4.2, 5.2], t: "7'0\" × 7'6\". L-shaped granite counter with the sink under the front window, a hob with chimney, overhead cabinets and a fridge space." }),
      mx({ n: 'Living / dining', e: [9.8, 6.8, 11.0], l: [2.5, 4.0, 17.5], t: "11'0\" × 8'2\", opening into the foyer and the space behind the stair core. Sofa set, TV wall, a four-seat dining table and a side window." }),
      mx({ n: 'Living, towards the TV', e: [7.6, 6.8, 18.9], l: [2.0, 4.6, 11.8], t: 'The view from the sofa side: the TV wall sits on the kitchen wall, with the kitchen opening and dining table beside it.' }),
      mx({ n: 'Bedroom', e: [7.7, 6.8, 20.6], l: [1.0, 3.6, 25.0], t: "7'10\" × 8'8\". Double bed against the side wall, wardrobe, bedside table and a window." }),
      mx({ n: 'Passage and common bath', e: [9.9, 6.8, 19.6], l: [13.6, 4.4, 25.5], t: "A 2'11\" passage links the bedrooms. The wash basin sits outside the common bath (2'10\" × 6'0\"), which has a WC and a shower." }),
      mx({ n: 'Master bedroom', e: [9.6, 6.8, 29.4], l: [2.0, 3.6, 35.0], t: "10'1\" × 10'8\" with a dressing nook. Queen bed on a wood-panelled wall, dresser, rear window and wardrobe." }),
      mx({ n: 'Attached bath', e: [11.9, 6.8, 33.3], l: [13.6, 3.2, 38.8], t: "3'10\" × 6'8\". Vanity with mirror, WC, and a glass-screened shower under a high window." }),
      { n: 'Staircase', e: [14.6, 6.6, 3.8], l: [13.2, 8.8, 13], t: '16 risers of about 7⅞ in. per floor, in two 3 ft flights around a mid landing. The stair carries on to the terrace.' },
      mx({ n: 'First-floor lobby', e: [17.3, 17.3, 6.4], l: [11.0, 15.6, 5.0], t: 'Portion 3 opens on the left and Portion 4 on the right. The next flight continues up to the terrace.' }),
      mx({ n: 'Portion 3 · balcony', e: [7.0, 17.3, 2.2], l: [-4, 13, -20], t: "First-floor portions add a front balcony, 11'0\" × 2'6\", with a glass railing, reached through a sliding door from the foyer." }),
      mx({ n: 'Portion 3 · living / dining', e: [9.8, 17.3, 11.0], l: [2.5, 14.5, 17.5], t: 'The upper portions repeat the ground-floor layout room for room.' }),
      { n: 'Roof terrace', e: [9.5, 27.8, 34.5], l: [15, 26.5, 6], t: 'The shared terrace: stair cabin with the water tank on top, a sit-out, planters and solar panels.' },
      { n: "Bird's-eye view", e: [-40, 64, -36], l: [15, 8, 20], t: 'The whole house from above. Switch to Overview to cut away floors, or Walk to explore on your own.', walk: false },
    ];

    /* ---------- state ---------- */
    let mode = 'orbit', floorSel = 'all', night = false;
    const orb = { t: new V3(15, 10, 18), th: -2.55, ph: 1.08, r: 95 };
    const goal = { t: orb.t.clone(), th: orb.th, ph: orb.ph, r: orb.r };
    const P = { x: 15, z: -1.8, fy: 0.3 };
    const look = { yaw: 0, pitch: -0.05 };
    let auto = null; // automatic walk: { pts: [[x,z],…], face, endYaw, stall, my }
    let eyeY = P.fy + EYE;
    const tour = { i: 0, playing: true, t0: 0, start: 0, dur: 8, eye: new V3(), drift: 0 };

    /* ---------- labels ---------- */
    const labelBox = $('labels');
    let labels = [];
    function setLabels(list) {
      labelBox.innerHTML = '';
      labels = list.map((q) => {
        const el = document.createElement(q.j ? 'button' : 'div');
        el.className = 'lbl' + (q.big ? ' big' : '') + (q.j ? ' go' : '');
        const b = document.createElement('b'); b.textContent = q.t; el.appendChild(b);
        if (q.s) { const s = document.createElement('span'); s.textContent = q.s; el.appendChild(s); }
        if (q.j) { el.title = 'Walk into ' + q.t; el.onclick = () => (q.j.enter ? enterHouse() : teleport(q.j)); }
        labelBox.appendChild(el);
        return { el, p: new V3(q.p[0], q.p[1], q.p[2]) };
      });
    }
    function floorLabels(f) {
      if (f === 'all') return [
        { t: 'Main door', s: 'click to go inside', p: [15, 7, 2.2], j: { enter: 1 } },
        { t: 'Stair tower', s: 'entrance to all 4 portions', p: [15, 34, 2.7] },
        { t: 'Road', s: '30 ft wide', p: [15, 0.5, -19] },
      ];
      if (f === '2') return [
        { t: 'Stair cabin', s: 'walk onto the terrace', p: [15, 28, 3.2], j: jumpTo('Terrace') },
        { t: 'Water tank', p: [15, 36, 11.5] },
        { t: 'Solar panels', p: [23.4, 25, 35.5] },
        { t: 'Sit-out', p: [7, 26.5, 27] },
      ];
      const lv = +f, out = [];
      portions.filter((p) => p.lv === lv).forEach((p) => out.push({ t: 'Portion ' + p.n, s: (lv ? 'first floor' : 'ground floor') + ' · go in', big: 1, p: [p.m ? 24 : 6, LV[lv] + (lv ? 1 : 0.5), lv ? 1.4 : -1.2], j: roomJump(p, 'Living / dining') }));
      unitRooms.filter((q) => q.lab && !q.up).forEach((q) => portions.filter((p) => p.lv === lv).forEach((pt) => {
        const cx = (q.r[0] + q.r[2]) / 2;
        out.push({ t: q.n, s: dimOf(q), p: [pt.m ? 30 - cx : cx, LV[lv] + 1, (q.r[1] + q.r[3]) / 2], j: roomJump(pt, q.n) });
      }));
      out.push({ t: lv ? 'Upper lobby' : 'Entrance lobby', p: [15, LV[lv] + 1, 5.2], j: jumpTo(lv ? 'First-floor lobby' : 'Entrance lobby') });
      out.push({ t: 'Stairs', p: [15, LV[lv] + 6, 12] });
      return out;
    }
    const pv = new V3();
    function updateLabels() {
      if (!labels.length) return;
      const w = view.clientWidth, h = view.clientHeight;
      for (const L of labels) {
        pv.copy(L.p).project(cam);
        if (pv.z > 1 || pv.z < -1) { L.el.style.display = 'none'; continue; }
        L.el.style.display = '';
        L.el.style.transform = 'translate(' + ((pv.x + 1) / 2) * w + 'px,' + ((1 - pv.y) / 2) * h + 'px) translate(-50%,-50%)';
      }
    }

    /* ---------- floors / visibility ---------- */
    function showLevels(n) { H.levels.forEach((g, i) => (g.visible = i <= n)); renderer.shadowMap.needsUpdate = true; }
    function setFloor(f) {
      floorSel = f;
      document.querySelectorAll('#floors button').forEach((b) => b.classList.toggle('on', b.dataset.f === f));
      const pre = { all: [10, 95, 1.08], 0: [2, 72, 0.6], 1: [12.5, 72, 0.6], 2: [23, 80, 0.85] }[f];
      goal.t.set(15, pre[0], 20); goal.r = pre[1]; goal.ph = pre[2];
      if (mode === 'orbit') { showLevels(f === '0' ? 0 : f === '1' ? 1 : 2); setLabels(floorLabels(f)); }
    }

    /* ---------- modes ---------- */
    function setMode(m) {
      mode = m;
      document.body.className = 'm-' + m;
      document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
      $('pOrbit').hidden = m !== 'orbit';
      $('pWalk').hidden = m !== 'walk';
      $('side').hidden = m === 'tour';
      $('tourCard').hidden = m !== 'tour';
      $('mini').hidden = m === 'orbit';
      $('goIn').hidden = m !== 'orbit';
      if (m !== 'walk') { auto = null; marker.visible = false; }
      if (m === 'walk' && !toastShown) {
        toastShown = true;
        const t = $('toast');
        t.textContent = coarse ? 'Tap the floor to walk there · drag to look around · or use the joystick' : 'Click the floor to walk there · drag to look around · or use W A S D';
        t.hidden = false;
        setTimeout(() => (t.hidden = true), 6000);
      }
      $('joy').style.display = m === 'walk' && coarse ? 'block' : 'none';
      cam.fov = m === 'orbit' ? 50 : 72; cam.updateProjectionMatrix();
      if (m === 'orbit') setFloor(floorSel); else { showLevels(2); setLabels([]); }
      if (m === 'tour') { tour.playing = !reduced; playBtn(); goStop(tour.i, true); }
      if (m === 'walk') { eyeY = P.fy + EYE; hereKey = ''; }
      setLightsForMode();
      sizeMini();
    }
    let toastShown = false;
    function teleport(j) {
      if (!j) return;
      const f = floorAt(j.x, j.z, j.fy);
      P.x = j.x; P.z = j.z; P.fy = f === null ? j.fy : f;
      look.yaw = j.yaw; look.pitch = -0.08; eyeY = P.fy + EYE;
      auto = null;
      if (mode !== 'walk') go('walk');
    }
    // Walk in from the gate, through the main door and lobby, into Portion 1.
    function enterHouse() {
      teleport(jumpTo('Main gate'));
      walkTo([[15, 4.4], [19.4, 5.3], [20.0, 11.2]], true, 0.8);
    }
    function walkTo(pts, face, endYaw, my) {
      auto = { pts: pts.map((p) => p.slice()), face: !!face, endYaw, stall: 0, time: 0, my };
    }
    $('goIn').onclick = enterHouse;

    /* ---------- tour ---------- */
    const fade = $('fade');
    function goStop(i, instant) {
      tour.i = clamp(i, 0, stops.length - 1);
      const s = stops[tour.i];
      const apply = () => {
        tour.eye.set(s.e[0], s.e[1], s.e[2]);
        const d = [s.l[0] - s.e[0], s.l[1] - s.e[1], s.l[2] - s.e[2]];
        look.yaw = Math.atan2(d[0], d[2]); look.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        tour.t0 = performance.now() / 1000;
        $('tName').textContent = s.n;
        $('tText').textContent = s.t;
        $('tStep').textContent = tour.i + 1 + ' / ' + stops.length;
      };
      tour.start = performance.now() / 1000;
      if (instant || reduced) { apply(); return; }
      fade.style.opacity = 1;
      setTimeout(() => { apply(); fade.style.opacity = 0; }, 360);
    }
    function playBtn() { $('tPlay').textContent = tour.playing ? 'Pause' : 'Play'; }
    $('tPrev').onclick = () => goStop(tour.i - 1);
    $('tNext').onclick = () => goStop(tour.i + 1);
    $('tPlay').onclick = () => { tour.playing = !tour.playing; if (tour.playing) { if (tour.i === stops.length - 1) goStop(0); tour.start = performance.now() / 1000; } playBtn(); };
    $('tWalk').onclick = () => {
      const s = stops[tour.i];
      const f = s.walk === false ? null : floorAt(s.e[0], s.e[2], s.e[1] - EYE);
      if (f === null) teleport(jumps[0]);
      else { P.x = s.e[0]; P.z = s.e[2]; P.fy = f; eyeY = f + EYE; go('walk'); }
    };

    /* ---------- input ---------- */
    const ptrs = new Map();
    let pinch = 0, mid = null, btn = 0, press = null;
    function pan(dx, dy) {
      const s = goal.r * 0.0016;
      goal.t.x += (-Math.cos(orb.th) * dx - Math.sin(orb.th) * dy) * s;
      goal.t.z += (Math.sin(orb.th) * dx - Math.cos(orb.th) * dy) * s;
      goal.t.x = clamp(goal.t.x, -25, 55); goal.t.z = clamp(goal.t.z, -35, 65);
    }
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      btn = e.button;
      press = ptrs.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      if (mode === 'tour' && tour.playing) { tour.playing = false; playBtn(); }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (mode === 'orbit' && pinch > 0) { goal.r = clamp((goal.r * pinch) / Math.max(d, 1), 12, 260); pan(m.x - mid.x, m.y - mid.y); }
        pinch = d; mid = m;
        return;
      }
      if (mode === 'orbit') {
        if (btn === 2 || e.shiftKey) pan(dx, dy);
        else { goal.th -= dx * 0.006; goal.ph = clamp(goal.ph - dy * 0.005, 0.12, 1.5); }
      } else {
        look.yaw += dx * 0.0045; look.pitch = clamp(look.pitch + dy * 0.0035, -1.25, 1.25);
      }
    });
    const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; };
    cv.addEventListener('pointerup', (e) => {
      const p = press; press = null;
      up(e);
      if (mode !== 'walk' || !p || p.id !== e.pointerId || btn !== 0) return;
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 7 && performance.now() - p.t < 450) clickWalk(e.clientX, e.clientY);
    });
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'orbit') goal.r = clamp(goal.r * Math.exp(e.deltaY * 0.0012), 12, 260); }, { passive: false });

    const keys = new Set();
    window.addEventListener('keydown', (e) => {
      if (e.target && /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return;
      keys.add(e.code);
      if (mode === 'walk' && /Arrow|Space/.test(e.code)) e.preventDefault();
      if (mode === 'tour') { if (e.code === 'ArrowRight') goStop(tour.i + 1); if (e.code === 'ArrowLeft') goStop(tour.i - 1); }
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
    window.addEventListener('blur', () => keys.clear());

    const joyEl = $('joy'), knob = $('knob'), joy = { x: 0, y: 0, id: null };
    function joyMove(e) {
      const r = joyEl.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const m = r.width / 2 - 12, d = Math.hypot(dx, dy);
      if (d > m) { dx *= m / d; dy *= m / d; }
      joy.x = dx / m; joy.y = dy / m;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    joyEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
    joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
    const joyEnd = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
    joyEl.addEventListener('pointerup', joyEnd);
    joyEl.addEventListener('pointercancel', joyEnd);

    /* ---------- walking ---------- */
    function tryAt(x, z, stuck) {
      if (x < -70 || x > 100 || z < -36 || z > 90) return false;
      const f = floorAt(x, z, P.fy);
      if (f === null) return false;
      if (!stuck && blocked(x, z, f)) return false;
      P.x = x; P.z = z; P.fy = f; return true;
    }
    function moveBy(dx, dz) {
      const stuck = blocked(P.x, P.z, P.fy);
      if (tryAt(P.x + dx, P.z + dz, stuck)) return;
      // slide round corners (door jambs): try the step turned by about 35°
      for (const a of [0.6, -0.6]) {
        const c = Math.cos(a), s = Math.sin(a);
        if (tryAt(P.x + (dx * c - dz * s) * 0.8, P.z + (dx * s + dz * c) * 0.8, stuck)) return;
      }
      // slide along walls
      const L = Math.hypot(dx, dz);
      if (Math.abs(dx) > 0.2 * L && tryAt(P.x + dx, P.z, stuck)) return;
      if (Math.abs(dz) > 0.2 * L) tryAt(P.x, P.z + dz, stuck);
    }
    function walkStep(dt) {
      let f = 0, s = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
      if (keys.has('KeyD')) s += 1;
      if (keys.has('KeyA')) s -= 1;
      if (keys.has('ArrowLeft') || keys.has('KeyQ')) look.yaw += 1.9 * dt;
      if (keys.has('ArrowRight') || keys.has('KeyE')) look.yaw -= 1.9 * dt;
      f -= joy.y; s += joy.x;
      const len = Math.hypot(f, s);
      if (len > 1) { f /= len; s /= len; }
      if (len > 0.05) {
        auto = null;
        const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 13 : 6.5) * dt;
        const sy = Math.sin(look.yaw), cy = Math.cos(look.yaw);
        const dx = (sy * f - cy * s) * sp, dz = (cy * f + sy * s) * sp;
        const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
        for (let i = 0; i < n; i++) moveBy(dx / n, dz / n);
      } else if (auto) autoStep(dt);
      marker.visible = !!(auto && !auto.face && auto.pts.length);
      if (marker.visible) {
        const t = auto.pts[auto.pts.length - 1], k = 1 + 0.12 * Math.sin(performance.now() / 160);
        marker.position.set(t[0], (auto.my === undefined ? P.fy : auto.my) + 0.06, t[1]);
        marker.scale.set(k, k, k);
      }
      eyeY += (P.fy + EYE - eyeY) * Math.min(1, dt * 12);
      cam.position.set(P.x, eyeY, P.z);
      aim(cam.position, look.yaw, look.pitch);
    }
    const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
    function autoStep(dt) {
      auto.time += dt;
      if (!auto.pts.length) {
        // arrived: turn to face the room, then stop
        if (auto.endYaw === undefined) { auto = null; return; }
        look.yaw = turnTo(look.yaw, auto.endYaw, dt * 4);
        if (Math.abs(Math.atan2(Math.sin(auto.endYaw - look.yaw), Math.cos(auto.endYaw - look.yaw))) < 0.02 || auto.time > 20) auto = null;
        return;
      }
      const t = auto.pts[0], dx = t[0] - P.x, dz = t[1] - P.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { auto.pts.shift(); auto.stall = 0; return; }
      const step = Math.min(d, 6.5 * dt), ux = dx / d, uz = dz / d, x0 = P.x, z0 = P.z;
      const n = Math.max(1, Math.ceil(step / 0.25));
      for (let i = 0; i < n; i++) moveBy((ux * step) / n, (uz * step) / n);
      const moved = Math.hypot(P.x - x0, P.z - z0);
      auto.stall = moved < step * 0.3 ? auto.stall + dt : 0;
      if (auto.face) { look.yaw = turnTo(look.yaw, Math.atan2(ux, uz), dt * 5); look.pitch += (-0.06 - look.pitch) * Math.min(1, dt * 4); }
      if (auto.stall > 0.4 || auto.time > 20) auto = null;
    }
    const marker = new T.Mesh(new T.RingGeometry(0.35, 0.55, 40), new T.MeshBasicMaterial({ color: C('#d9853f'), transparent: true, opacity: 0.95, depthWrite: false }));
    marker.rotation.x = -Math.PI / 2; marker.visible = false; marker.renderOrder = 2; scene.add(marker);

    // Click or tap a spot to walk there.
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function clickWalk(cx, cy) {
      const r = cv.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      ray.far = 120;
      const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh && h.object !== marker && !(h.object.material && h.object.material.transparent));
      if (!hit) return;
      let tx = hit.point.x, tz = hit.point.z, my;
      const floorish = hit.face && Math.abs(hit.face.normal.y) > 0.7 && hit.point.y < eyeY;
      if (floorish) my = hit.point.y;
      else {
        const dx = ray.ray.direction.x, dz = ray.ray.direction.z, hl = Math.hypot(dx, dz) || 1;
        tx -= (dx / hl) * 0.9; tz -= (dz / hl) * 0.9;
      }
      if (Math.hypot(tx - P.x, tz - P.z) < 0.4) return;
      walkTo([[tx, tz]], false, undefined, my);
    }
    const tgt = new V3();
    function aim(pos, yaw, pitch) {
      tgt.set(pos.x + Math.sin(yaw) * Math.cos(pitch), pos.y + Math.sin(pitch), pos.z + Math.cos(yaw) * Math.cos(pitch));
      cam.lookAt(tgt);
    }

    /* ---------- HUD + minimap ---------- */
    let hereKey = '';
    function updateHere() {
      const r = roomAt(P.x, P.z, P.fy);
      const k = r.n + (r.portion || '');
      if (k === hereKey) return;
      hereKey = k;
      $('here').firstElementChild.textContent = r.n;
      $('here').lastElementChild.textContent = (r.portion ? 'Portion ' + r.portion + ' · ' : '') + (r.d || '');
    }
    const mini = $('mini'), mctx = mini.getContext('2d');
    const MX0 = -2, MX1 = 32, MZ0 = -5, MZ1 = 41;
    let ms = 4, mcache = [];
    function sizeMini() {
      if (mini.hidden) return;
      const r = mini.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!r.width) return;
      mini.width = Math.round(r.width * dpr); mini.height = Math.round(r.height * dpr);
      ms = mini.width / (MX1 - MX0);
      mcache = [0, 1, 2].map(drawLevel);
    }
    // Drawn as seen from above with the road at the bottom: world +x runs to the left.
    const mpt = (x, z) => [(MX1 - x) * ms, (MZ1 - z) * ms];
    function drawLevel(lv) {
      const c = document.createElement('canvas'); c.width = mini.width; c.height = mini.height;
      const g = c.getContext('2d');
      g.fillStyle = '#dfe6d8'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#5a5f66'; const ry = mpt(0, -4)[1]; g.fillRect(0, ry, c.width, c.height - ry);
      g.fillStyle = lv === 2 ? '#d6d0c4' : '#efe7d8';
      const [ax, ay] = mpt(30, 40); g.fillRect(ax, ay, 30 * ms, (lv === 0 ? 40 : 37) * ms);
      const fills = { 'Common bath': '#c9dbe2', 'Attached bath': '#c9dbe2', 'Kitchen': '#eadcc2', 'Staircase': '#c8c2b8', 'Entrance lobby': '#b9b3a9', 'First-floor lobby': '#b9b3a9', 'Balcony': '#d9e6ea', 'Front garden': '#cfc9bd', 'Stair cabin': '#c8c2b8' };
      rooms.forEach((r) => { if (r.lv !== lv || !fills[r.n]) return; const [x, y] = mpt(r.x2, r.z2); g.fillStyle = fills[r.n]; g.fillRect(x, y, (r.x2 - r.x1) * ms, (r.z2 - r.z1) * ms); });
      g.fillStyle = '#2b2f34';
      coll.forEach((q) => { if (q[1] > LV[lv] + 4 || q[4] < LV[lv] + 1.6) return; if ((q[3] - q[0]) * (q[5] - q[2]) > 60) return; const [x, y] = mpt(q[3], q[5]); g.fillRect(x, y, Math.max(1, (q[3] - q[0]) * ms), Math.max(1, (q[5] - q[2]) * ms)); });
      g.fillStyle = '#ffffff'; g.font = '700 ' + Math.round(ms * 2.2) + 'px Manrope, sans-serif'; g.textAlign = 'center';
      portions.filter((p) => p.lv === Math.min(lv, 1) && lv < 2).forEach((p) => { const [x, y] = mpt(p.m ? 22.5 : 7.5, lv ? 1.2 : -2.2); g.fillStyle = '#2b2f34'; g.fillText('P' + p.n, x, y + ms); });
      return c;
    }
    function drawMini() {
      if (mini.hidden || !mcache.length) return;
      const lv = lvOf(mode === 'tour' ? tour.eye.y - EYE : P.fy);
      const x = mode === 'tour' ? tour.eye.x : P.x, z = mode === 'tour' ? tour.eye.z : P.z;
      mctx.drawImage(mcache[lv], 0, 0);
      const [px, py] = mpt(x, z), yaw = look.yaw + (mode === 'tour' ? tour.drift : 0);
      mctx.save(); mctx.translate(px, py); mctx.rotate(Math.atan2(-Math.cos(yaw), -Math.sin(yaw)));
      const s = ms * 1.4;
      mctx.fillStyle = 'rgba(180,105,47,.25)'; mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, s * 4, -0.6, 0.6); mctx.fill();
      mctx.fillStyle = '#b4692f'; mctx.strokeStyle = '#fff'; mctx.lineWidth = Math.max(1.5, ms * 0.3);
      mctx.beginPath(); mctx.moveTo(s * 1.4, 0); mctx.lineTo(-s, s * 0.9); mctx.lineTo(-s * 0.5, 0); mctx.lineTo(-s, -s * 0.9); mctx.closePath(); mctx.fill(); mctx.stroke();
      mctx.restore();
    }
    mini.addEventListener('click', (e) => {
      const r = mini.getBoundingClientRect();
      const x = MX1 - ((e.clientX - r.left) / r.width) * (MX1 - MX0), z = MZ1 - ((e.clientY - r.top) / r.height) * (MZ1 - MZ0);
      const lv = lvOf(mode === 'tour' ? tour.eye.y - EYE : P.fy);
      for (const guess of lv === 0 ? [LV[0], 0.3, 0.05, 0] : [LV[lv]]) {
        const f = floorAt(x, z, guess);
        if (f !== null && !blocked(x, z, f)) { teleport({ x, z, fy: f, yaw: mode === 'tour' ? look.yaw : look.yaw }); return; }
      }
    });

    /* ---------- day / night ---------- */
    function setLightsForMode() {
      camLight.intensity = mode === 'orbit' ? (night ? 0.2 : 0) : night ? 0.85 : 0.32;
    }
    function setNight(on) {
      night = on;
      scene.background = on ? skyNight : skyDay;
      scene.fog.color.copy(C(on ? '#141b30' : '#d9e5ee'));
      hemi.intensity = on ? 0.2 : 0.62; hemi.color.copy(C(on ? '#7f8fc4' : '#e3efff'));
      sun.intensity = on ? 0.14 : 1.15; sun.color.copy(C(on ? '#9fb4ff' : '#fff1dc'));
      amb.intensity = on ? 0.3 : 0.16; amb.color.copy(C(on ? '#ffcf9a' : '#ffffff'));
      M.lamp.emissiveIntensity = on ? 2.4 : 0.25;
      M.strip.emissiveIntensity = on ? 2.8 : 0.6;
      M.glass.emissiveIntensity = on ? 0.5 : 0;
      nightLights.forEach((l) => (l.intensity = on ? l.userData.k : 0));
      renderer.toneMappingExposure = on ? 1.25 : 1.1;
      setLightsForMode();
      $('night').classList.toggle('on', on);
      $('night').setAttribute('aria-pressed', on);
      $('night').textContent = on ? 'Day' : 'Night';
      renderer.shadowMap.needsUpdate = true;
    }
    $('night').onclick = () => setNight(!night);

    /* ---------- wiring + hash routes ---------- */
    const routes = { overview: ['orbit', 'all'], 'ground-floor': ['orbit', '0'], 'first-floor': ['orbit', '1'], terrace: ['orbit', '2'], walk: ['walk'], tour: ['tour'] };
    function go(name) { if (location.hash.slice(1) === name) applyHash(); else location.hash = name; }
    function applyHash() {
      let h = location.hash.slice(1);
      const m = /^tour-(\d+)$/.exec(h);
      if (m) { tour.i = clamp(+m[1] - 1, 0, stops.length - 1); h = 'tour'; }
      const r = routes[h] || routes.overview;
      if (r[0] === 'orbit') { floorSel = r[1]; setMode('orbit'); } else setMode(r[0]);
    }
    window.addEventListener('hashchange', applyHash);
    $('modes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const m = b.dataset.m; go(m === 'orbit' ? ({ all: 'overview', 0: 'ground-floor', 1: 'first-floor', 2: 'terrace' })[floorSel] : m); });
    $('floors').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go({ all: 'overview', 0: 'ground-floor', 1: 'first-floor', 2: 'terrace' }[b.dataset.f]); });
    sel.addEventListener('change', () => { const j = jumps[+sel.value]; sel.value = ''; sel.blur(); if (j) teleport(j); });
    $('infoBtn').onclick = () => { const i = $('info'); i.hidden = !i.hidden; $('infoBtn').setAttribute('aria-expanded', !i.hidden); };

    /* ---------- resize + loop ---------- */
    function resize() {
      const w = view.clientWidth || window.innerWidth, h = view.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      document.documentElement.style.setProperty('--hdr', Math.round($('top').getBoundingClientRect().bottom + 10) + 'px');
      sizeMini();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(view);
    resize();
    applyHash();
    setNight(false);

    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000, 0, 0.05); last = Math.max(last, now);
      const t = now / 1000;
      if (!reduced) H.fans.forEach((f) => (f.rotation.y += dt * 4));
      if (mode === 'orbit') {
        const k = 1 - Math.exp(-dt * 9);
        orb.t.lerp(goal.t, k); orb.th += (goal.th - orb.th) * k; orb.ph += (goal.ph - orb.ph) * k; orb.r += (goal.r - orb.r) * k;
        const sp = Math.sin(orb.ph);
        cam.position.set(orb.t.x + orb.r * sp * Math.sin(orb.th), orb.t.y + orb.r * Math.cos(orb.ph), orb.t.z + orb.r * sp * Math.cos(orb.th));
        cam.lookAt(orb.t);
        updateLabels();
      } else if (mode === 'walk') {
        walkStep(dt);
        updateHere();
        drawMini();
      } else {
        tour.drift = reduced ? 0 : 0.1 * Math.sin((t - tour.t0) * 0.35);
        cam.position.copy(tour.eye);
        aim(cam.position, look.yaw + tour.drift, look.pitch);
        const prog = clamp((t - tour.start) / tour.dur, 0, 1);
        $('tBar').style.width = (tour.playing ? prog * 100 : 0) + '%';
        if (tour.playing && prog >= 1) {
          if (tour.i < stops.length - 1) goStop(tour.i + 1); else { tour.playing = false; playBtn(); }
        }
        drawMini();
      }
      camLight.position.copy(cam.position);
      renderer.render(scene, cam);
    }
    renderer.shadowMap.needsUpdate = true;
    requestAnimationFrame(frame);
    const ld = $('load'); if (ld) ld.remove();
  }
})();
