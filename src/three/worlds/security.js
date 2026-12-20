// A permitted test, start to finish: the signed scope, the map, the doors, the report, and the
// vault that shuts again once the fix is in.
import * as THREE from 'three';
import * as T from '../textures';
import { at, lying, rbox, roundedShape } from '../models';
import { card, clamp, hash, label, lerp, makeSparks, many, pop, smooth, v3, words } from '../kit';

const TAU = Math.PI * 2;
const clear = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true });
const bulb = (r = 0.12) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false }));

export default async function build({ M, set, lamp, coarse, breath }) {
  const wait = new THREE.Color('#ffd21f');
  const pass = new THREE.Color('#1fd1a5');
  const p = v3();

  /* ── the vault ── */
  const vault = new THREE.Group();
  set.add(vault);
  const R = 2.25;
  const CY = 3.0;
  const hole = roundedShape(7.4, 6.0, 0.5);
  const cut = new THREE.Path();
  cut.absarc(0, 0, R + 0.12, 0, TAU, true);
  hole.holes.push(cut);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(hole, { depth: 1.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 48 }), M.shell);
  vault.add(at(wall, 0, CY + 0.08, -1.2));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R + 0.2, 0.13, 18, 80), M.steel);
  vault.add(at(lip, 0, CY + 0.08, 0.06));
  const round = (r, d, mat, seg = 72) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, seg), mat); m.rotation.x = Math.PI / 2; return m; };
  const hinge = at(new THREE.Group(), -R - 0.35, CY + 0.08, 0.1);
  const door = at(new THREE.Group(), R + 0.35, 0, 0);
  hinge.add(door, at(rbox(0.36, 1.5, 0.5, 0.12, M.steel), 0.05, 1.0, 0.05), at(rbox(0.36, 1.5, 0.5, 0.12, M.steel), 0.05, -1.0, 0.05));
  vault.add(hinge);
  door.add(at(round(R, 0.55, M.graphite), 0, 0, 0), at(round(R - 0.3, 0.66, M.plum), 0, 0, 0.02), at(round(R - 0.95, 0.76, M.graphite), 0, 0, 0.04));
  const bolts = Array.from({ length: 12 }, (_, i) => {
    const g = new THREE.Group();
    g.rotation.z = (i / 12) * TAU + 0.13;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 20), M.steel);
    const stud = round(0.13, 0.1, M.steel, 20);
    g.add(b, at(stud, 0, R - 0.62, 0.38));
    door.add(g);
    return b;
  });
  const wheel = at(new THREE.Group(), 0, 0, 0.75);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.1, 16, 64), M.yellow), round(0.24, 0.4, M.yellow, 32));
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); g.rotation.z = (i / 5) * TAU; g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 14), M.yellow), 0, 0.42, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), M.yellow), 0, 0.98, 0)); wheel.add(g); }
  door.add(wheel);
  const led = at(bulb(0.15), 3.05, CY + 2.35, 0.12);
  vault.add(led);
  // what it keeps: shelves of records, lit from inside
  const shelf = many(rbox(0.42, 0.34, 0.5, 0.05, M.lavender).geometry, M.lavender, 48);
  const shades = ['#cdb8e8', '#ffd21f', '#f2edf6', '#0d7474'].map((c) => new THREE.Color(c));
  for (let i = 0; i < 48; i++) { shelf.userData.put(i, -1.75 + (i % 8) * 0.5, CY - 1.15 + Math.floor(i / 8) * 0.48, -2.3 + hash(i) * 0.22); shelf.setColorAt(i, shades[hash(i + 5) > 0.82 ? 1 : hash(i + 9) > 0.7 ? 2 : 0]); }
  vault.add(shelf, at(rbox(5.4, 5.4, 0.2, 0.06, M.night), 0, CY, -2.7));
  await breath();

  /* ── permission: a page, a stamp, and the line on the floor ── */
  const scope = new THREE.Group();
  set.add(scope);
  const page = card(2.7, 3.5, M.shell, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    T.text(ctx, 'Scope of testing', w * 0.08, h * 0.12, { size: h * 0.058, weight: 800 });
    [['Test', 'shop.example.com'], ['', 'api.example.com'], ['Not', 'payment provider'], ['', 'other people’s data'], ['When', '9 to 17 March']].forEach(([a, b], i) => {
      const y = h * (0.24 + i * 0.085);
      T.text(ctx, a, w * 0.08, y, { size: h * 0.04, weight: 700, color: a === 'Not' ? '#d41243' : '#0d7474' });
      T.text(ctx, b, w * 0.28, y, { size: h * 0.04, weight: 500 });
    });
    ctx.fillStyle = '#210b27'; ctx.fillRect(w * 0.08, h * 0.88, w * 0.5, 3);
    T.text(ctx, 'Owner', w * 0.08, h * 0.935, { size: h * 0.034, color: '#6a5671' });
    ctx.strokeStyle = '#7d1773'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.85);
    ctx.bezierCurveTo(w * 0.16, h * 0.72, w * 0.2, h * 0.9, w * 0.25, h * 0.81); ctx.bezierCurveTo(w * 0.3, h * 0.74, w * 0.3, h * 0.9, w * 0.37, h * 0.82); ctx.bezierCurveTo(w * 0.42, h * 0.78, w * 0.46, h * 0.86, w * 0.54, h * 0.79); ctx.stroke();
  }, { d: 0.1, k: 260 });
  const seal = new THREE.Group();
  const disc = round(0.52, 0.12, M.yellow, 48);
  seal.add(disc, at(words('Yes', 0.8, 0.46, { color: T.INK, size: 92, wide: true }), 0, 0, 0.07));
  page.add(seal);
  scope.add(page);
  const ringGeo = new THREE.RingGeometry(2.75, 2.92, 120, 1);
  const ring = new THREE.Mesh(ringGeo, clear('#ffd21f', 1));
  ring.rotation.x = -Math.PI / 2;
  const pool = lying(5.5, 5.5, 2.74, clear('#ffd21f', 0.16));
  scope.add(at(ring, 1.1, 0.03, 0.6), at(pool, 1.1, 0.02, 0.6));
  const houses = [
    ['Shop', 0.3, 1.5, 1.5, 1], ['API', 2.3, 0.6, 2.0, 1], ['Admin', 0.6, -0.5, 1.2, 1],
    ['Payments', 5.2, -0.6, 1.7, 0], ['Email', 4.6, 2.6, 1.1, 0], ['Partner', -3.9, 2.4, 1.3, 0], ['Hosting', 3.6, -3.2, 2.2, 0],
  ].map(([name, x, z, h, inScope]) => {
    const g = new THREE.Group();
    const b = at(rbox(1.15, h, 1.15, 0.12, inScope ? M.shell : M.night), 0, h / 2, 0);
    g.add(b, at(words(name, 1.05, 0.34, { color: inScope ? T.INK : '#ffffff', size: 66 }), 0, h - 0.32, 0.59));
    scope.add(at(g, x, 0, z));
    return { g, inScope, h };
  });
  await breath();

  /* ── the map: a city of blocks, and a sweep that finds the ones facing out ── */
  const map = new THREE.Group();
  set.add(map);
  const SIDE = coarse ? 11 : 15;
  const city = many(rbox(0.56, 1, 0.56, 0.06, M.night).geometry, M.card, SIDE * SIDE);
  map.add(city);
  const dark = new THREE.Color('#4a2459');
  const lit = new THREE.Color('#b987d8');
  const tint = new THREE.Color();
  const plots = Array.from({ length: SIDE * SIDE }, (_, i) => {
    const x = ((i % SIDE) - (SIDE - 1) / 2) * 0.72;
    const z = (Math.floor(i / SIDE) - (SIDE - 1) / 2) * 0.72;
    return { x, z, h: 0.18 + hash(i + 11) ** 3 * 1.5, a: (Math.atan2(x, z) + TAU) % TAU, r: Math.hypot(x, z) };
  });
  for (let i = 0; i < plots.length; i++) city.setColorAt(i, dark);
  const wedge = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40, 0, 0.7), clear('#ffd21f', 0.3));
  wedge.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 - 0.7); // it trails the hand
  const hand = rbox(0.05, 0.05, 5.6, 0.02, new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false }));
  const sweep = new THREE.Group();
  sweep.add(wedge, at(hand, 0, 0, 2.8));
  map.add(at(sweep, 0, 1.75, 0));
  const flags = [['Sign-in page', -2.6, 1.9], ['API', 2.4, 2.4], ['Uploads', 2.9, -1.5], ['Old admin', -1.9, -2.3]].map(([name, x, z], i) => {
    const hot = i === 3;
    const g = new THREE.Group();
    g.add(at(rbox(0.06, 2.3, 0.06, 0.02, M.steel), 0, 1.15, 0), at(card(2.0, 0.56, hot ? M.yellow : M.shell, label(name, '', { bg: hot ? '#ffd21f' : '#ffffff', size: 0.42, align: 'center' }), { d: 0.1, r: 0.12 }), 0, 2.5, 0));
    map.add(at(g, x, 0, z));
    return { g, a: (Math.atan2(x, z) + TAU) % TAU };
  });
  await breath();

  /* ── the doors ── */
  const street = new THREE.Group();
  set.add(street);
  const DOORS = ['Sign-in', 'Access control', 'Input', 'Rate limit', 'TLS'];
  const doors = DOORS.map((name, i) => {
    const g = new THREE.Group();
    const a = (i - 2) * 0.34;
    at(g, Math.sin(a) * 7.2, 0, 7.2 - Math.cos(a) * 7.2);
    g.rotation.y = -a;
    g.add(at(rbox(0.2, 3.5, 0.5, 0.07, M.shell), -0.98, 1.75, 0), at(rbox(0.2, 3.5, 0.5, 0.07, M.shell), 0.98, 1.75, 0), at(rbox(2.16, 0.66, 0.52, 0.09, M.shell), 0, 3.6, 0));
    g.add(at(words(name, 1.75, 0.44, { color: T.INK, size: 66 }), 0, 3.6, 0.27), at(rbox(1.8, 3.2, 0.06, 0.02, M.black), 0, 1.65, -0.3));
    const leaf = at(new THREE.Group(), -0.87, 0, 0);
    leaf.add(at(rbox(1.72, 3.22, 0.16, 0.05, M.plum), 0.86, 1.63, 0), at(rbox(1.2, 1.05, 0.05, 0.02, M.night), 0.86, 2.35, 0.07), at(rbox(1.2, 1.05, 0.05, 0.02, M.night), 0.86, 0.95, 0.07), at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 12), M.yellow), 1.52, 1.6, 0.16));
    const light = at(bulb(0.1), 0, 4.1, 0.1);
    g.add(leaf, light);
    street.add(g);
    return { g, leaf, light, pos: g.position.clone(), a };
  });
  const WEAK = 1;
  const sparks = makeSparks(coarse ? 70 : 120);
  set.add(sparks.points);
  await breath();

  /* ── the report ── */
  const report = new THREE.Group();
  set.add(report);
  const lines = (title, rows, accent) => (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    T.box(ctx, 0, 0, w, h * 0.16, 0, accent);
    T.text(ctx, title, w * 0.07, h * 0.105, { size: h * 0.058, weight: 800, color: '#fff' });
    rows.forEach((r, i) => T.text(ctx, r, w * 0.07, h * (0.26 + i * 0.085), { size: h * 0.042, weight: i % 4 === 0 ? 700 : 500 }));
  };
  const sheets = [
    ['Fixes', ['What to change', 'Check the owner on the server', 'before sending an order back.', 'One rule, in one place.', 'Then', 'Add a test that asks for', 'somebody else’s order.'], '#0d7474'],
    ['Steps to see it', ['1. Sign in as customer A', 'Open one of your orders.', 'Note the number in the address.', '', '2. Sign in as customer B', 'Ask for that same number.', 'The order of A is shown.'], '#7d1773'],
    ['Finding 1 of 4', ['One customer can read', 'another customer’s orders.', '', '', 'Where', 'Order details, in the API', '', ''], '#d41243'],
  ].map(([t, r, a]) => { const g = card(3.0, 3.9, M.shell, lines(t, r, a), { d: 0.07, k: 250 }); report.add(g); return g; });
  const grade = card(1.9, 0.66, M.yellow, label('Serious', '', { bg: '#ffd21f', size: 0.46, align: 'center' }), { d: 0.12, r: 0.16 });
  sheets[2].add(at(grade, -0.36, 0.08, 0.09));
  const envelope = at(new THREE.Group(), 0, 0, 0);
  envelope.add(rbox(4.0, 2.3, 0.1, 0.04, M.crimson));
  report.add(envelope);

  return {
    shots: [
      { az: -30, el: 9, w: 9.6, h: 6.8, at: [-0.4, 3.0, 0.3], turn: 10 },
      { az: 18, el: 23, w: 11.8, h: 7.4, at: [0.8, 1.7, 0.2], turn: -10 },
      { az: -28, el: 34, w: 14.2, h: 9.4, at: [0, 0.7, 0], turn: 24, night: 0.7 },
      { az: 10, el: 9, w: 11.2, h: 6.6, at: [0, 2.0, 1.4], turn: -14 },
      { az: -20, el: 6, w: 10.4, h: 6.0, at: [0, 2.6, 0], turn: 10, night: 0.2 },
      { az: 24, el: 7, w: 8.8, h: 7.2, at: [0, 3.0, 0.2], turn: -16, night: 0.6 },
    ],
    pose(S) {
      const idle = S.reduced ? 0 : 1;

      /* the vault stands ajar at the start, and shuts at the end */
      const here = Math.max(S.near(0), S.near(5));
      vault.visible = here > 0.01;
      vault.position.y = (1 - pop(here)) * -8;
      const shut = S.i === 5 ? smooth(0.08, 0.42, S.hold) : 0;
      const locked = S.i === 5 ? smooth(0.42, 0.56, S.hold) : 0;
      hinge.rotation.y = -(1 - shut) * (1.12 + Math.sin(S.t * 0.5) * 0.05 * idle);
      bolts.forEach((b) => { b.position.y = lerp(R - 0.5, R - 0.16, locked); });
      wheel.rotation.z = (S.i === 0 ? Math.sin(S.t * 0.4) * 0.5 * idle : 0) + smooth(0.36, 0.62, S.i === 5 ? S.hold : 0) * -TAU * 0.9;
      led.material.color.lerpColors(wait, pass, S.i === 5 ? smooth(0.6, 0.66, S.hold) : 0);
      led.scale.setScalar(1 + (S.i === 5 ? Math.sin(Math.PI * smooth(0.58, 0.8, S.hold)) * 1.1 : 0));

      const ask = S.near(1);
      scope.visible = ask > 0.01;
      const drawn = S.run(1, 0.3, 0.6);
      page.position.set(-2.35, lerp(8, 2.3 + Math.sin(S.t * 0.9) * 0.04 * idle, ask), 0.2);
      page.rotation.set(-0.05, 0.2, 0);
      const stamp = S.run(1, 0.14, 0.28);
      seal.visible = stamp > 0.01;
      seal.position.set(0.78, -1.2, lerp(1.8, 0.12, stamp));
      seal.rotation.z = -0.2;
      ringGeo.setDrawRange(0, Math.floor(120 * drawn) * 6);
      ring.visible = pool.visible = ask > 0.3;
      ring.material.opacity = ask;
      pool.material.opacity = 0.18 * S.run(1, 0.55, 0.75) * ask;
      houses.forEach((h, i) => {
        h.g.position.y = lerp(-h.h - 0.5, 0, pop(clamp(ask * 1.7 - i * 0.1)));
        if (h.inScope) h.g.position.y += S.run(1, 0.55, 0.75) * 0.22;
      });

      const look = S.near(2);
      map.visible = look > 0.01;
      if (map.visible) {
        const angle = S.reduced ? TAU * 0.98 : S.i === 2 ? S.hold * TAU * 1.12 : S.i > 2 ? TAU * 0.98 : 0;
        const spin = angle % TAU;
        sweep.rotation.y = spin;
        sweep.visible = look > 0.4;
        wedge.material.opacity = 0.28 * look;
        plots.forEach((c, i) => {
          const behind = (spin - c.a + TAU) % TAU;
          const glow = c.r < 5.7 ? Math.exp(-behind * 1.5) : 0;
          const h = c.h * pop(clamp(look * 1.8 - c.r * 0.13)) + glow * 0.12 + 0.02;
          city.userData.put(i, c.x, h / 2, c.z, 0, 0, 0, 1, h, 1);
          city.setColorAt(i, tint.copy(dark).lerp(lit, glow));
        });
        city.instanceMatrix.needsUpdate = true;
        city.instanceColor.needsUpdate = true;
        flags.forEach((f) => {
          const found = S.i < 2 ? 0 : S.i > 2 || S.reduced ? 1 : pop(clamp((angle - f.a) / 0.5));
          f.g.visible = found > 0.01;
          f.g.position.y = lerp(-3, 0, found * look);
          f.g.rotation.y = -0.42 + S.pointer.x * 0.1;
        });
      }

      /* tries run at every door and come back, until one gives */
      const test = S.near(3);
      street.visible = test > 0.01;
      const gives = S.i < 3 ? 0 : S.run(3, 0.5, 0.66);
      doors.forEach((d, i) => {
        d.g.position.y = lerp(-5, 0, pop(clamp(test * 1.7 - i * 0.13)));
        d.leaf.rotation.y = i === WEAK ? -gives * 1.05 : 0;
        const done = S.i < 3 ? 0 : S.run(3, 0.18 + i * 0.07, 0.24 + i * 0.07);
        d.light.material.color.lerpColors(wait, pass, i === WEAK ? 0 : done);
        d.light.scale.setScalar(i === WEAK ? 1 + gives * (0.9 + Math.sin(S.t * 6) * 0.3 * idle) : 1);
      });
      const guard = S.i === 5 ? smooth(0.66, 0.74, S.hold) : 0;
      const tries = Math.max(test, guard) * idle;
      sparks.points.visible = tries > 0.02;
      if (sparks.points.visible) {
        for (let i = 0; i < sparks.count; i++) {
          const t = (S.t * 0.55 + hash(i)) % 1;
          if (guard > 0) { // the same tries again, at a closed door
            const a = hash(i + 2) * TAU;
            const r = hash(i + 4) * 1.9;
            const out = t < 0.6 ? lerp(7, 0.75, t / 0.6) : lerp(0.75, 3.2, (t - 0.6) / 0.4);
            const wide = t < 0.6 ? 1 : 1 + (t - 0.6) * 3;
            p.set(Math.cos(a) * r * wide, CY + Math.sin(a) * r * wide, out);
            sparks.set(i, p, 0.2 * guard * (1 - smooth(0.6, 1, t)));
            continue;
          }
          const k = i % DOORS.length;
          const d = doors[k];
          const open = k === WEAK && gives > 0.5;
          const ox = (hash(i + 2) - 0.5) * 1.2;
          const oy = 0.7 + hash(i + 4) * 2;
          const far = open ? lerp(6, -2.5, t) : t < 0.6 ? lerp(6, 0.2, t / 0.6) : lerp(0.2, 2.6, (t - 0.6) / 0.4);
          const drop = open ? 0 : Math.max(0, t - 0.6) ** 2 * 5;
          const side = ox * (open ? 0.6 : t < 0.6 ? 1 : 1 + (t - 0.6) * 3);
          p.set(d.pos.x + Math.cos(d.a) * side - Math.sin(d.a) * far, oy - drop, d.pos.z + Math.sin(d.a) * side + Math.cos(d.a) * far);
          sparks.set(i, p, 0.19 * test * Math.min(1, t * 8) * (open ? 1 - smooth(0.7, 0.95, t) : 1 - smooth(0.6, 1, t)));
        }
        sparks.flush();
      }

      const tell = S.near(4);
      report.visible = tell > 0.01;
      const fan = S.i < 4 ? 0 : S.i > 4 ? 1 : pop(clamp((S.hold - 0.06) / 0.4));
      sheets.forEach((g, i) => {
        const k = i - 1;
        g.position.set(k * -lerp(0.12, 3.08, fan), lerp(-5, 2.55, tell) + Math.abs(k) * -0.16 * fan + Math.sin(S.t * 0.8 + i) * 0.04 * idle, i * 0.26 + fan * (i === 2 ? 0.3 : 0));
        g.rotation.set(-0.04, k * fan * 0.2, k * fan * 0.05);
      });
      const bang = S.i < 4 ? 0 : S.i > 4 ? 1 : pop(clamp((S.hold - 0.5) / 0.14));
      grade.scale.setScalar(Math.max(0.001, bang));
      envelope.position.set(0, lerp(-6, 0.95, tell), -0.35);

      lamp.position.set(0, here > 0.5 ? CY : 3.2, here > 0.5 ? -1.5 : 3);
      lamp.intensity = S.near(0) * 42 + (S.near(5) * (1 - shut)) * 42 + look * 14 + tell * 10;
    },
  };
}
