// One app on a great many phones: every size of them, a list that only draws what is seen, a
// signal that drops, a security tool, and an update that spreads a few phones at a time.
import * as THREE from 'three';
import * as T from '../textures';
import { at, rbox, roundedShape } from '../models';
import { card, clamp, handset, hash, label, lerp, makeSparks, many, pop, RoundedBoxGeometry, smooth, v3, words } from '../kit';

const Y = 2.75;
const GOODS = [['Basmati rice', 42], ['Cooking oil', 18], ['Sugar', 3], ['Black tea', 26], ['Flour', 55], ['Milk powder', 12], ['Salt', 70], ['Red lentils', 31], ['Soap', 48], ['Matches', 90]];

/** The stock screen, laid out for whatever space it is given. */
const stock = (ctx, w, h) => {
  const u = Math.min(w, 460) / 100;
  ctx.fillStyle = '#f2edf6';
  ctx.fillRect(0, 0, w, h);
  T.box(ctx, 0, 0, w, 34 * u, 0, '#0d7474');
  T.text(ctx, 'Stock', 7 * u, 27 * u, { size: 11 * u, weight: 700, color: '#fff' });
  const cols = w / u > 190 ? 3 : w / u > 130 ? 2 : 1;
  const gap = 4 * u;
  const cw = (w - gap * (cols + 1)) / cols;
  const ch = cols > 1 ? 34 * u : 19 * u;
  for (let i = 0; 38 * u + Math.floor(i / cols) * (ch + gap) < h; i++) {
    const [name, n] = GOODS[i % GOODS.length];
    const x = gap + (i % cols) * (cw + gap);
    const y = 39 * u + Math.floor(i / cols) * (ch + gap);
    T.box(ctx, x, y, cw, ch, 4 * u, n < 5 ? '#ffd21f' : '#ffffff');
    T.text(ctx, name, x + 6 * u, y + (cols > 1 ? 13 : 12) * u, { size: 6.6 * u, weight: 600 });
    if (cols > 1) T.text(ctx, `${n} left`, x + 6 * u, y + 26 * u, { size: 8.4 * u, weight: 700 });
    else T.text(ctx, String(n), x + cw - 6 * u, y + 12 * u, { size: 7.4 * u, weight: 700, align: 'right' });
  }
};

const recon = (ctx, w, h) => {
  const u = w / 100;
  ctx.fillStyle = '#210b27';
  ctx.fillRect(0, 0, w, h);
  T.text(ctx, 'ReconX', 7 * u, 28 * u, { size: 12 * u, weight: 800, color: '#fff' });
  T.text(ctx, 'example.com', 7 * u, 38 * u, { size: 6 * u, color: '#cdb8e8' });
  T.box(ctx, 6 * u, 182 * u, 88 * u, 20 * u, 10 * u, '#ffd21f');
  T.text(ctx, 'Run checks', 50 * u, 194.6 * u, { size: 7 * u, weight: 700, align: 'center' });
};

export default async function build({ M, set, lamp, coarse, breath }) {
  /* the crowd: a field of phones, one draw for the bodies and one for the screens */
  const side = coarse ? 13 : 15;
  const N = side * side;
  const bodies = many(new RoundedBoxGeometry(0.74, 1.5, 0.1, 1, 0.045), M.night, N);
  const pane = new THREE.ShapeGeometry(roundedShape(0.64, 1.4, 0.07), 3);
  pane.translate(0, 0, 0.054);
  const faces = many(pane, new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  bodies.userData.flat = true;
  const field = new THREE.Group();
  field.add(bodies, faces);
  set.add(field);
  const seats = Array.from({ length: N }, (_, i) => {
    const x = (i % side) - (side - 1) / 2;
    const z = Math.floor(i / side) - (side - 1) / 2;
    const scale = 0.72 + hash(i) * 0.6;
    return { x: x * 1.26 + (hash(i + 50) - 0.5) * 0.25, z: z * 1.26 + (hash(i + 90) - 0.5) * 0.3, scale, r: Math.hypot(x, z) / (side * 0.7), turn: (hash(i + 7) - 0.5) * 0.5, luck: hash(i + 400) };
  });
  const old = ['#8bb7b6', '#5f9c9b', '#b4d2d0', '#3f8988'].map((c) => new THREE.Color(c));
  const fresh = new THREE.Color('#ffd21f');
  const flash = new THREE.Color('#ffffff');
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) faces.setColorAt(i, old[i % 4]);
  await breath();

  /* the family: five real sizes of the same app */
  const family = [
    { w: 1.5, h: 2.7, x: -4.5, z: 0.7, body: M.crimson, eye: '' },
    { w: 3.9, h: 2.7, x: 4.7, z: -0.7, body: M.graphite, eye: 'dot' },
    { w: 1.85, h: 3.95, x: -2.35, z: 0, body: M.steel, eye: 'dot' },
    { w: 1.62, h: 3.4, x: 2.15, z: 0.8, body: M.yellow, eye: 'dot' },
  ].map((f) => {
    const g = handset(M, { ...f, d: 0.17, r: 0.2, paint: stock, k: 230 });
    set.add(g);
    return { ...f, g };
  });
  const hero = handset(M, { w: 2.35, h: 5.0, d: 0.2, r: 0.28, body: M.plum, eye: 'dot', paint: stock });
  set.add(hero);
  await breath();

  /* the long list: rows that run through an open frame, real only while they are inside it */
  const ROWS = 46;
  const list = new THREE.Group();
  set.add(at(list, 0, Y + 0.1, 0));
  const edge = new THREE.Group();
  edge.add(at(rbox(0.16, 5.1, 0.3, 0.07, M.steel), -1.3, 0, 0), at(rbox(0.16, 5.1, 0.3, 0.07, M.steel), 1.3, 0, 0), at(rbox(2.76, 0.2, 0.3, 0.07, M.steel), 0, 2.5, 0), at(rbox(2.76, 0.2, 0.3, 0.07, M.steel), 0, -2.5, 0));
  list.add(edge);
  const real = Array.from({ length: 10 }, (_, i) => {
    const [name, n] = GOODS[i % GOODS.length];
    const g = card(2.26, 0.46, n < 5 ? M.yellow : M.shell, (ctx, w, h) => { ctx.fillStyle = n < 5 ? '#ffd21f' : '#fff'; ctx.fillRect(0, 0, w, h); T.text(ctx, name, w * 0.06, h * 0.64, { size: h * 0.38, weight: 600 }); T.text(ctx, String(n), w * 0.94, h * 0.64, { size: h * 0.42, weight: 700, align: 'right' }); }, { d: 0.1 });
    list.add(g);
    return g;
  });
  const ghosts = many(rbox(2.26, 0.46, 0.06, 0.028, M.night).geometry, new THREE.MeshBasicMaterial({ color: '#8d5fa8', transparent: true, opacity: 0.24, depthWrite: false, toneMapped: false }), ROWS);
  ghosts.userData.flat = true;
  list.add(ghosts);
  await breath();

  /* no signal: bars that fall, bills that wait, and the server they are waiting for */
  const mast = new THREE.Group();
  set.add(mast);
  const on = new THREE.Color('#ffd21f');
  const off = new THREE.Color('#0a5151');
  const bars = [0.5, 0.85, 1.2, 1.55].map((h, i) => {
    const b = rbox(0.34, 1, 0.34, 0.06, M.yellow.clone());
    mast.add(b);
    return { b, h, x: i * 0.46 - 0.7 };
  });
  const server = new THREE.Group();
  [0, 1, 2].forEach((i) => {
    server.add(at(rbox(1.9, 0.5, 1.3, 0.09, M.shell), 0, 0.3 + i * 0.58, 0));
    server.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false })), 0.7, 0.3 + i * 0.58, 0.66));
    server.add(at(rbox(0.7, 0.09, 0.03, 0.01, M.night), -0.4, 0.3 + i * 0.58, 0.65));
  });
  set.add(server);
  const bills = Array.from({ length: 6 }, (_, i) => {
    const g = card(1.7, 0.5, M.yellow, label(`Bill ${1043 + i}`, '', { bg: '#ffd21f', size: 0.4 }), { d: 0.12 });
    set.add(g);
    return g;
  });

  /* ReconX: the phone in a sweep of rings, and three answers */
  const tool = handset(M, { w: 2.2, h: 4.65, d: 0.2, r: 0.28, body: M.black, eye: 'dot', paint: recon });
  set.add(tool);
  const rings = Array.from({ length: 4 }, () => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 72), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true }));
    set.add(r);
    return r;
  });
  const answers = [['DNS', 'Found, 4 records'], ['TLS certificate', 'Valid, 61 days left'], ['Security headers', '2 of 6 are missing']].map(([a, b], i) => {
    const g = card(2.9, 0.8, M.shell, label(a, b, { mark: i === 2 ? '#ffd21f' : '#12a594', size: 0.26 }), { d: 0.1, r: 0.14 });
    set.add(g);
    return g;
  });
  const share = ['1%', '10%', '50%', '100%'].map((s) => { const w = words(s, 7, 2.6, { size: 600, wide: true }); set.add(w); return w; });

  const sparks = makeSparks(40);
  set.add(sparks.points);
  const p = v3();

  return {
    shots: [
      { az: -18, el: 15, w: 11, h: 6.8, at: [0, 2.2, 0], turn: 10 },
      { az: 12, el: 8, w: 12.6, h: 6.2, at: [0.7, 2.1, 0], turn: -12 },
      { az: -38, el: 9, w: 6.2, h: 7.4, at: [0, Y, 0], turn: 14, night: 0.6 },
      { az: 18, el: 13, w: 9.6, h: 6.6, at: [0, 2.5, 0], turn: -10 },
      { az: -20, el: 7, w: 7.8, h: 6.4, at: [0.3, Y, 0], turn: 12, night: 0.3 },
      { az: 0, el: 36, w: 23, h: 14, at: [0, 1.0, 0], turn: 16 },
    ],
    pose(S) {
      const idle = S.reduced ? 0 : 1;
      const crowd = Math.max(S.near(0), S.reached(5));
      const spread = S.run(5, 0.04, 0.9);
      field.visible = crowd > 0.01;
      if (field.visible) {
        // the update goes out from the middle: lucky ones first, then everybody
        const part = spread < 0.25 ? spread * 0.16 : spread < 0.5 ? lerp(0.04, 0.16, (spread - 0.25) * 4) : spread < 0.75 ? lerp(0.16, 0.6, (spread - 0.5) * 4) : lerp(0.6, 1.05, (spread - 0.75) * 4);
        const last5 = S.reached(5);
        seats.forEach((s, i) => {
          const wave = Math.sin(s.r * 7 - S.t * 1.3) * 0.16 * idle;
          const order = s.luck * 0.45 + s.r * 0.55;
          const got = last5 > 0.5 ? smooth(0, 0.05, part - order) : 0;
          const up = lerp(-3.2, 0.9 + wave, pop(clamp(crowd * 1.8 - s.r * 0.7))) + got * 0.35;
          const gone = S.near(0) * (s.z > 1 || Math.hypot(s.x, s.z - 1) < 1.6 ? 1 : 0); // room for the one in front, and the words
          const full = Math.max(0.001, s.scale * (1 - gone));
          const tip = -0.5 * (1 - last5) - 0.85 * last5;
          bodies.userData.put(i, s.x, up, s.z, tip, s.turn, 0, full);
          faces.userData.put(i, s.x, up, s.z, tip, s.turn, 0, full);
          tint.copy(old[i % 4]).lerp(fresh, got);
          const ping = got * (1 - smooth(0.05, 0.16, part - order));
          faces.setColorAt(i, tint.lerp(flash, ping * 0.8));
        });
        bodies.instanceMatrix.needsUpdate = true;
        faces.instanceMatrix.needsUpdate = true;
        faces.instanceColor.needsUpdate = true;
      }
      share.forEach((w, i) => {
        const now = S.reached(5) > 0.6 ? Math.min(3, Math.floor(spread * 4)) : -1;
        w.visible = i === now;
        w.position.set(0, 5.4, -8);
        w.rotation.x = -0.3;
        w.material.opacity = smooth(0.6, 1, S.reached(5));
      });

      const fam = S.near(1);
      family.forEach((f, i) => {
        const t = pop(clamp(fam * 1.7 - i * 0.15));
        f.g.visible = fam > 0.01;
        f.g.position.set(f.x, lerp(-3.5, f.h / 2 + 0.12, t), f.z);
        f.g.rotation.set(-0.08, f.x * -0.07, 0);
      });
      const here = S.near(0) + fam + S.near(3);
      hero.visible = here > 0.01;
      const no = S.near(3);
      const small = fam * 0.12 + no * 0.1;
      hero.scale.setScalar(1 - small);
      hero.position.set(lerp(0.12, 0, S.near(0)) - no * 2.3, lerp(8.5, 2.75 - small * 2.5 + S.near(0) * 0.25 + Math.sin(S.t * 0.9) * 0.04 * idle, clamp(here)), fam * 0.35 + S.near(0) * 1.1);
      hero.rotation.set(-0.08, no * 0.35 + S.near(0) * Math.sin(S.t * 0.4) * 0.14 * idle, 0);

      /* the list keeps running; a row is only a real card while it crosses the frame */
      const long = S.near(2);
      list.visible = long > 0.01;
      if (list.visible) {
        list.scale.setScalar(Math.max(0.001, pop(long)));
        const pitch = 0.54;
        const roll = S.reduced ? 0.2 : S.t * 1.5 + S.run(2, 0, 1) * 6;
        const first = Math.floor(roll / pitch);
        for (let i = 0; i < ROWS; i++) {
          const k = first + i - Math.floor(ROWS / 2);
          const y = k * pitch - roll;
          const inside = smooth(2.75, 2.3, Math.abs(y));
          ghosts.userData.put(i, 0, y, 0, 0, 0, 0, inside > 0.5 ? 0.001 : 1 - Math.abs(y) * 0.02);
        }
        ghosts.instanceMatrix.needsUpdate = true;
        real.forEach((g) => { g.visible = false; });
        for (let k = first - 5; k <= first + 6; k++) {
          const y = k * pitch - roll;
          if (Math.abs(y) > 2.5) continue;
          const g = real[((k % real.length) + real.length) % real.length];
          g.visible = true;
          const inside = smooth(2.5, 2.05, Math.abs(y));
          g.position.set(0, y, 0.05 + inside * 0.22);
          g.scale.setScalar(0.9 + inside * 0.1);
        }
      }

      /* the signal goes at a quarter, comes back past the middle */
      const lost = S.i < 3 ? 0 : S.i > 3 ? 0 : smooth(0.1, 0.2, S.hold) * (1 - smooth(0.58, 0.68, S.hold));
      mast.visible = no > 0.01;
      mast.position.set(2.9, lerp(-3, 2.5, no), 0);
      bars.forEach((b, i) => {
        const level = 1 - smooth(i === 0 ? 0.75 : 0.15, i === 0 ? 1 : 0.6, lost * 1.4 - (3 - i) * 0.12);
        b.b.scale.y = Math.max(0.12, b.h * level);
        b.b.position.set(b.x, b.b.scale.y / 2, 0);
        b.b.material.color.lerpColors(off, on, level);
      });
      server.visible = no > 0.01;
      server.position.set(2.9, lerp(-4, 0, no), 0);
      bills.forEach((g, i) => {
        const born = S.i < 3 ? 0 : S.i > 3 ? 1 : pop(clamp((S.hold - 0.16 - i * 0.06) / 0.08));
        const sent = S.i < 3 ? 0 : S.i > 3 ? 1 : smooth(0, 1, clamp((S.hold - 0.66 - i * 0.04) / 0.12));
        g.visible = no > 0.02 && born > 0.01 && sent < 0.995;
        const y = 0.42 + i * 0.58;
        g.position.set(lerp(lerp(-2.3, -0.25, born), 2.9, sent), lerp(y, 1.2, sent) + Math.sin(Math.PI * sent) * 1.5 + Math.sin(Math.PI * born) * 0.2, lerp(0.7, 0.2, sent));
        g.rotation.y = 0.2 * (1 - sent);
        g.scale.setScalar(Math.max(0.001, born * (1 - smooth(0.8, 1, sent) * 0.9)));
      });

      const spy = S.near(4);
      tool.visible = spy > 0.01;
      tool.position.set(-1.35, lerp(-4, Y + Math.sin(S.t * 0.9) * 0.05 * idle, spy), 0);
      tool.rotation.set(-0.05, 0.3, 0);
      rings.forEach((r, i) => {
        const t = S.reduced ? (i + 1) / 4 : (S.t * 0.22 + i / 4) % 1;
        r.visible = spy > 0.02;
        r.position.set(-1.35, Y, -0.35);
        r.rotation.y = 0.3;
        r.scale.setScalar(1.2 + t * 4.6);
        r.material.opacity = spy * (1 - t) * 0.85;
      });
      answers.forEach((g, i) => {
        const t = S.i < 4 ? 0 : S.i > 4 ? 1 : pop(clamp((S.hold - 0.12 - i * 0.17) / 0.16));
        g.visible = spy > 0.02 && t > 0.01;
        g.position.set(lerp(-0.8, 1.85, t), Y + 1.15 - i * 1.15, 0.6 + i * 0.1);
        g.rotation.y = -0.1;
        g.scale.setScalar(Math.max(0.001, t * spy));
      });

      /* the server's line while it is up */
      const line = no * (1 - lost) * idle;
      sparks.points.visible = line > 0.02;
      for (let i = 0; i < sparks.count; i++) {
        const t = (S.t * 0.5 + i / sparks.count) % 1;
        p.set(lerp(-1.2, 2.0, t), 1.3 + Math.sin(Math.PI * t) * 1.5, 0.1);
        sparks.set(i, p, 0.3 * line * Math.sin(Math.PI * t));
      }
      sparks.flush();
      lamp.position.set(1.5, 4.5, 3.5);
      lamp.intensity = long * 26 + spy * 20;
    },
  };
}
