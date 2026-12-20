// One iPhone app: opened up, held, speaking up, tried by testers, then checked for the App Store.
// The screen is the owner's view of OsaTech, and its sale is the one in textures.js (INV-1042).
import * as THREE from 'three';
import * as T from '../textures';
import { at, picture, rbox } from '../models';
import { along, card, clamp, handset, hash, label, lerp, makeSparks, many, pop, slab, smooth, v3, words } from '../kit';

const Y = 3.15;
const W = 2.5;
const H = 5.2;
const SOFT = '#6a5671';

const base = (ctx, w, h) => {
  ctx.fillStyle = '#f2edf6';
  ctx.fillRect(0, 0, w, h);
  const u = w / 100;
  T.text(ctx, '9:41', 9 * u, 8.6 * u, { size: 5 * u, weight: 700 });
  T.text(ctx, 'Al-Madina Store', 6 * u, 24 * u, { size: 8.4 * u, weight: 700 });
  T.text(ctx, 'Synced just now', 6 * u, 31 * u, { size: 4.8 * u, color: SOFT });
};

/** The whole screen in one picture, for phones that stay shut. */
const whole = (ctx, w, h) => {
  base(ctx, w, h);
  const u = w / 100;
  T.box(ctx, 5 * u, 38 * u, 90 * u, 38 * u, 6 * u, T.PLUM);
  T.text(ctx, 'Sales today', 12 * u, 50 * u, { size: 5.4 * u, color: '#fff' });
  T.text(ctx, 'Rs. 84,200', 12 * u, 66 * u, { size: 13 * u, weight: 700, color: '#fff' });
  T.box(ctx, 5 * u, 81 * u, 90 * u, 42 * u, 6 * u, '#fff');
  [42, 58, 47, 66, 54, 78, 94].forEach((b, i) => T.box(ctx, (12 + i * 11.2) * u, (118 - b * 0.3) * u, 7.5 * u, b * 0.3 * u, 1.5 * u, i === 6 ? T.YELLOW : '#d5c4e4'));
  [['Bilal Ahmed', '4,790'], ['Noor Hotel', '12,400'], ['Walk-in', '1,850']].forEach(([a, b], i) => {
    T.box(ctx, 5 * u, (129 + i * 18) * u, 90 * u, 15.5 * u, 4 * u, i ? '#fff' : T.YELLOW);
    T.text(ctx, a, 11 * u, (139 + i * 18) * u, { size: 5.6 * u, weight: 600 });
    T.text(ctx, b, 89 * u, (139 + i * 18) * u, { size: 6 * u, weight: 700, align: 'right' });
  });
  T.box(ctx, 5 * u, 188 * u, 90 * u, 18 * u, 9 * u, T.INK);
  T.text(ctx, 'New bill', 50 * u, 199.4 * u, { size: 6.4 * u, weight: 700, color: '#fff', align: 'center' });
};

export default async function build({ M, set, lamp, coarse, breath }) {
  const phone = new THREE.Group();
  set.add(at(phone, 0, Y, 0));

  /* the phone in slices, back to front */
  const layers = [];
  const slice = (z, apart, ...things) => {
    const g = new THREE.Group();
    g.add(...things);
    phone.add(g);
    layers.push({ g, z, apart });
    return g;
  };
  const lens = (x, y) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 36), M.steel);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.11, 36), M.black);
    g.add(ring, eye);
    g.rotation.x = Math.PI / 2;
    return at(g, x, y, -0.2);
  };
  slice(-0.07, -1.9, slab(W, H, 0.14, 0.36, M.plum), at(rbox(1.12, 1.12, 0.1, 0.05, M.plum), -0.5, 1.75, -0.1), lens(-0.76, 2.0), lens(-0.24, 1.5));
  // the part that talks to the server, and the part that remembers
  const board = slice(0, -0.85, slab(W - 0.16, H - 0.16, 0.05, 0.3, M.board));
  board.add(at(rbox(1.0, 2.9, 0.1, 0.04, M.graphite), -0.55, -0.75, 0.06), at(rbox(0.9, 0.9, 0.1, 0.04, M.yellow), 0.55, 1.2, 0.06), at(rbox(0.9, 0.62, 0.1, 0.04, M.green), 0.55, 0.2, 0.06), at(rbox(0.9, 0.44, 0.08, 0.03, M.steel), 0.55, -0.6, 0.06));
  board.add(at(words('API', 0.8, 0.34, { color: T.INK, size: 78, wide: true }), 0.55, 1.2, 0.116), at(words('Storage', 0.8, 0.3, { size: 50 }), 0.55, 0.2, 0.116), at(words('Battery', 0.8, 0.3, { size: 50 }), -0.55, -0.75, 0.116));
  const tracks = many(new THREE.BoxGeometry(1, 1, 1), M.copper, 14);
  for (let i = 0; i < 14; i++) tracks.userData.put(i, -0.95 + (i % 7) * 0.12, 1.6 + (i > 6 ? 0.4 : -0.1), 0.03, 0, 0, 0, 0.03, 0.42 + hash(i) * 0.3, 0.012);
  board.add(tracks);
  const shown = slice(0.07, 0.15, slab(W, H, 0.1, 0.36, M.steel), at(picture(W - 0.08, H - 0.08, 0.32, M.black), 0, 0, 0.054), at(picture(W - 0.2, H - 0.2, 0.26, new THREE.MeshBasicMaterial({ map: T.panel(W - 0.2, H - 0.2, base, 260), toneMapped: false })), 0, 0, 0.058));
  shown.add(at(picture(0.68, 0.11, 0.054, M.black), 0, H / 2 - 0.22, 0.062));
  await breath();

  /* the app's own parts, which lift off the screen */
  const ui = new THREE.Group();
  phone.add(ui);
  const bit = (w, h, y, side, paint, lift) => {
    const g = card(w, h, side, paint, { d: 0.06, k: 260, r: 0.09 });
    ui.add(g);
    return { g, y, lift };
  };
  const bills = [['Bilal Ahmed', '4,790'], ['Noor Hotel', '12,400'], ['Walk-in', '1,850']];
  const parts = [
    bit(2.12, 0.88, 1.2, M.plum, (ctx, w, h) => { ctx.fillStyle = T.PLUM; ctx.fillRect(0, 0, w, h); T.text(ctx, 'Sales today', w * 0.07, h * 0.33, { size: h * 0.16, color: '#fff' }); T.text(ctx, 'Rs. 84,200', w * 0.07, h * 0.76, { size: h * 0.36, weight: 700, color: '#fff' }); }, 0.95),
    bit(2.12, 0.96, 0.2, M.shell, (ctx, w, h) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); T.text(ctx, 'This week', w * 0.07, h * 0.24, { size: h * 0.14, weight: 700 }); }, 0.7),
    ...bills.map(([a, b], i) => bit(2.12, 0.36, -0.54 - i * 0.43, i ? M.shell : M.yellow, (ctx, w, h) => { ctx.fillStyle = i ? '#fff' : T.YELLOW; ctx.fillRect(0, 0, w, h); T.text(ctx, a, w * 0.06, h * 0.64, { size: h * 0.36, weight: 600 }); T.text(ctx, b, w * 0.94, h * 0.64, { size: h * 0.38, weight: 700, align: 'right' }); }, 0.5 - i * 0.08)),
    bit(2.12, 0.44, -1.98, M.night, label('New bill', '', { bg: T.INK, ink: '#fff', size: 0.4, align: 'center' }), 0.85),
  ];
  const button = parts.at(-1);
  const bars = many(rbox(0.17, 1, 0.1, 0.03, M.shell).geometry, M.shell, 7);
  [42, 58, 47, 66, 54, 78, 94].forEach((_, i) => bars.setColorAt(i, new THREE.Color(i === 6 ? '#ffd21f' : '#b48fd0')));
  parts[1].g.add(bars);

  /* the thumb: a soft disc that presses, the ring it makes, and the arc it can reach */
  const clear = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20), M.yellow);
  thumb.scale.z = 0.5;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), clear('#ffd21f', 1));
  const arcs = [1.55, 2.35, 3.15].map((r, i) => new THREE.Mesh(new THREE.RingGeometry(r - 0.035, r + 0.035, 64, 1, Math.PI * 0.5, Math.PI * 0.5), clear(['#0d7474', '#7d1773', '#d41243'][i], 1)));
  const reach = new THREE.Group();
  reach.add(...arcs);
  phone.add(thumb, ring, at(reach, W / 2, -H / 2, 0.5));

  /* what it has to say */
  const notes = [
    ['New sale, Rs. 4,790', 'Bilal Ahmed, paid in cash', '#ffd21f'],
    ['Sugar 2 kg is running low', '3 left on the shelf', '#d41243'],
    ['Today’s total: Rs. 84,200', '38 bills', '#0d7474'],
  ].map(([a, b, mark]) => {
    const g = card(3.7, 0.86, M.shell, label(a, b, { mark, size: 0.25 }), { d: 0.1, r: 0.16 });
    set.add(g);
    return g;
  });
  await breath();

  /* the testers: five more phones in a ring, each with something to say */
  const says = ['Text too small', 'Love the chart', 'Can it do Urdu?', 'Closed by itself', 'Faster than mine'];
  const crowd = says.map((s, i) => {
    const g = new THREE.Group();
    const one = handset(M, { w: 1.5, h: 3.12, d: 0.16, r: 0.22, body: [M.plum, M.steel, M.yellow, M.green, M.crimson][i], paint: whole, k: 190 });
    const said = card(2.0, 0.5, M.shell, label(s, '', { size: 0.36, align: 'center', bg: i === 3 ? '#d41243' : '#ffffff', ink: i === 3 ? '#ffffff' : T.INK }), { d: 0.08, r: 0.18 });
    g.add(one, said);
    set.add(g);
    return { g, said, a: (i / 5) * Math.PI * 2 + 0.3 };
  });
  await breath();

  /* the review: the app's tile goes through four gates, and their lamps change behind it */
  const review = new THREE.Group();
  set.add(review);
  const gates = ['Privacy', 'Sign-in', 'No crashes', 'Payments'].map((s, i) => {
    const g = new THREE.Group();
    g.add(at(rbox(0.22, 3.1, 0.34, 0.08, M.shell), -1.5, 1.55, 0), at(rbox(0.22, 3.1, 0.34, 0.08, M.shell), 1.5, 1.55, 0), at(rbox(3.22, 0.62, 0.36, 0.1, M.shell), 0, 3.2, 0));
    g.add(at(words(s, 1.9, 0.42, { color: T.INK, size: 74, align: 'left' }), 0.24, 3.2, 0.19));
    const lampOn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false }));
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.9), clear('#ffd21f', 0.16));
    sheet.material.side = THREE.DoubleSide;
    sheet.material.forceSinglePass = true;
    g.add(at(lampOn, -1.18, 3.2, 0.2), at(sheet, 0, 1.45, 0));
    review.add(at(g, 0, 0, 3.4 - i * 2.5));
    return { g, lampOn, sheet, z: 3.4 - i * 2.5 };
  });
  const tile = card(1.35, 1.35, M.plum, (ctx, w, h) => { ctx.fillStyle = T.PLUM; ctx.fillRect(0, 0, w, h); [0.3, 0.46, 0.66].forEach((b, i) => T.box(ctx, w * (0.24 + i * 0.19), h * (0.76 - b), w * 0.13, h * b, w * 0.03, i === 2 ? T.YELLOW : '#fff')); }, { d: 0.28, r: 0.28 });
  review.add(tile);
  const wait = new THREE.Color('#ffd21f');
  const pass = new THREE.Color('#1fd1a5');

  const sparks = makeSparks(coarse ? 24 : 40);
  phone.add(sparks.points);
  const wires = [0, 1, 2, 3].map((i) => [v3(-0.8 + i * 0.5, -1.4 + i * 0.9, 0.7), v3(-0.8 + i * 0.5, -1.4 + i * 0.9, -0.5), v3(0.55, i % 2 ? 1.2 : 0.2, -0.7)]);
  const p = v3();

  return {
    shots: [
      { az: -28, el: 8, w: 6.4, h: 6.2, at: [0, Y, 0], turn: 10 },
      { az: 48, el: 13, w: 6.2, h: 6.4, at: [0, Y, 0.1], turn: -16 },
      { az: -14, el: 5, w: 5.0, h: 6.4, at: [0, Y, 0], turn: 10 },
      { az: 22, el: 6, w: 5.8, h: 6.4, at: [0, Y + 0.1, 0.6], turn: -12, night: 0.4 },
      { az: -10, el: 19, w: 10.2, h: 8.0, at: [0, 2.7, 0], turn: 12 },
      { az: 38, el: 15, w: 8.8, h: 7.0, at: [0, 1.7, 0], turn: -12, night: 0.7 },
    ],
    pose(S) {
      const idle = S.reduced ? 0 : 1;
      const open = S.near(1) * lerp(0.35, 1, S.run(1, 0, 0.5)) + S.near(0) * 0.1;
      const held = S.near(2);
      const talk = S.near(3);
      const ringed = S.near(4);
      const away = S.reached(5);

      phone.position.set(0, Y + Math.sin(S.t * 0.9) * 0.05 * idle + away * 9, 0);
      phone.rotation.set(-0.04, held * -0.16 + ringed * Math.sin(S.t * 0.3) * 0.2 * idle, held * 0.05);
      phone.visible = away < 0.99;
      layers.forEach((l) => { l.g.position.z = l.z + l.apart * open; });
      const top = shown.position.z + 0.1;
      const floatUp = S.near(0) * 0.42 + S.near(1) * 1.0 + held * 0.12 + talk * 0.05;
      parts.forEach((b, i) => { b.g.position.set(0, b.y, top + b.lift * floatUp * (1 + Math.sin(S.t * 1.2 + i) * 0.04 * idle)); });
      [42, 58, 47, 66, 54, 78, 94].forEach((b, i) => {
        const tall = (b / 94) * 0.52 * (0.86 + 0.14 * Math.sin(S.t * 1.4 + i * 0.9) * idle);
        bars.userData.put(i, -0.84 + i * 0.28, -0.4 + tall / 2, 0.06, 0, 0, 0, 1, tall, 1);
      });
      bars.instanceMatrix.needsUpdate = true;

      /* press, ring, release */
      const beat = S.reduced ? 0.62 : (S.t / 2.4) % 1;
      const down = smooth(0.25, 0.38, beat) * (1 - smooth(0.5, 0.66, beat));
      button.g.position.z -= down * held * 0.08;
      thumb.visible = held > 0.02;
      thumb.position.set(0.45, -1.98, top + lerp(1.3, 0.34, down * held) + (1 - held) * 3);
      ring.visible = held > 0.02;
      const wave = smooth(0.36, 0.85, beat);
      ring.position.set(0.45, -1.98, top + 0.2);
      ring.scale.setScalar(0.2 + wave * 1.15);
      ring.material.opacity = held * (1 - wave) * (beat > 0.36 ? 1 : 0);
      reach.visible = held > 0.02;
      arcs.forEach((a, i) => { a.material.opacity = held * smooth(i * 0.2, i * 0.2 + 0.4, S.run(2, 0, 0.8)); });

      notes.forEach((g, i) => {
        const t = S.i < 3 ? 0 : S.i === 3 ? pop(clamp((S.hold - i * 0.22) / 0.26)) : 1;
        const show = t * (1 - S.reached(4)) * (S.i === 2 ? 0 : 1);
        g.visible = show > 0.01;
        g.position.set(0.25 + i * 0.12, Y + 1.5 - i * 1.02 + Math.sin(S.t * 1.1 + i) * 0.03 * idle, lerp(0.3, 1.35 + i * 0.28, show) + S.reached(4) * 4);
        g.scale.setScalar(Math.max(0.001, 0.3 + 0.7 * show));
      });

      crowd.forEach((c, i) => {
        const t = pop(clamp(ringed * 1.7 - i * 0.14));
        c.g.visible = ringed > 0.02;
        const a = c.a + (S.reduced ? 0 : S.t * 0.07);
        c.g.position.set(Math.sin(a) * 3.9, lerp(-3, 2.1 + Math.sin(S.t * 0.8 + i * 2) * 0.1 * idle, t), Math.cos(a) * 2.6 - 0.6);
        c.g.rotation.y = Math.sin(a) * 0.35;
        const said = S.reduced ? 1 : pop(clamp((S.run(4, 0.1, 0.9) * 5 - i) * 1.4)) * (S.i === 4 ? 1 : S.i < 4 ? 0 : 1);
        c.said.scale.setScalar(Math.max(0.001, said));
        c.said.position.set(0, 1.95, 0.35);
      });

      review.visible = away > 0.01;
      const go = S.run(5, 0.06, 0.82);
      const z = lerp(6, -6.2, S.reduced ? 1 : go);
      tile.position.set(0, 1.55 + Math.sin(S.t * 1.6) * 0.06 * idle, z);
      tile.rotation.y = Math.sin(S.t * 0.8) * 0.12 * idle;
      gates.forEach((g, i) => {
        g.g.position.y = lerp(-5, 0, pop(clamp(away * 1.6 - i * 0.18)));
        const through = smooth(g.z + 0.3, g.z - 0.8, z);
        g.lampOn.material.color.lerpColors(wait, pass, through);
        g.lampOn.scale.setScalar(1 + Math.sin(Math.PI * through) * 0.9);
        g.sheet.material.color.copy(g.lampOn.material.color);
        g.sheet.material.opacity = 0.14 + Math.sin(Math.PI * through) * 0.35;
      });

      /* inside: the screen asks, the board answers */
      const talkInside = S.near(1);
      sparks.points.visible = talkInside > 0.02 && !S.reduced;
      for (let i = 0; i < sparks.count; i++) {
        const lane = i % 4;
        const k = Math.floor(i / 4);
        const t = (S.t * 0.45 + lane * 0.27 - k * 0.018) % 2;
        along(wires[lane], t < 1 ? t : 2 - t, p);
        p.z *= open;
        sparks.set(i, p, 0.34 * talkInside * (1 - k / (sparks.count / 4)));
      }
      sparks.flush();
      lamp.position.set(1.5, away > 0.5 ? 3.4 : 4, away > 0.5 ? z : 3);
      lamp.intensity = talk * 22 + away * 34;
    },
  };
}
