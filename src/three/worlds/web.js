// A website getting made: grey boxes, then a design, then every screen size, then what happens
// behind a button, then a wall of the real ones.
import * as THREE from 'three';
import * as T from '../textures';
import { at, picture, rbox } from '../models';
import { along, card, clamp, elastic, hash, label, lerp, makeSparks, pop, smooth, v3 } from '../kit';
import { PROJECTS } from '../../content';

const Y = 2.9; // how high the window floats
const WIDE = { w: 7.2, h: 4.9 };
const SLIM = { w: 2.75, h: 5.3 };

/** Where each project hangs: [row, column], leaving the middle for the window itself. */
const SEATS = [[2, -1], [2, 1], [1, 0], [3, 0], [1, -1], [1, 1], [3, -1], [3, 1], [0, 0], [0, -1], [0, 1], [4, -0.5], [4, 0.5]];

/** A rug, drawn from a seed: borders, diamonds and a fringe. */
function rug(ctx, x, y, w, h, [a, b, c], n) {
  const box = (p, fill) => T.box(ctx, x + p, y + p, w - p * 2, h - p * 2, 4, fill);
  box(0, a); box(w * 0.045, c); box(w * 0.07, b); box(w * 0.12, a);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + w * 0.14, y + w * 0.14, w * 0.72, h - w * 0.28);
  ctx.clip();
  const s = (w * 0.72) / n;
  for (let i = -1; i <= n; i++) {
    for (let j = -1; j < (h / s); j++) {
      const cx = x + w * 0.14 + (i + 0.5 + (j % 2) / 2) * s;
      const cy = y + w * 0.14 + j * s * 0.5 + s * 0.5;
      [[0.48, c], [0.3, b], [0.12, c]].forEach(([r, f]) => {
        ctx.fillStyle = f;
        ctx.beginPath();
        ctx.moveTo(cx, cy - s * r); ctx.lineTo(cx + s * r, cy); ctx.lineTo(cx, cy + s * r); ctx.lineTo(cx - s * r, cy);
        ctx.fill();
      });
    }
  }
  ctx.restore();
}
const RUGS = [['#7d1773', '#ffd21f', '#f2edf6'], ['#0d7474', '#f2edf6', '#210b27'], ['#d41243', '#210b27', '#ffd21f'], ['#210b27', '#cdb8e8', '#d41243']];

const product = (name, price, r) => (ctx, W, H) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#eee6f4';
  ctx.fillRect(0, 0, W, H * 0.7);
  rug(ctx, W * 0.24, H * 0.07, W * 0.52, H * 0.56, RUGS[r], 3);
  T.text(ctx, name, W * 0.06, H * 0.87, { size: H * 0.1, weight: 700 });
  T.text(ctx, price, W * 0.94, H * 0.87, { size: H * 0.1, weight: 600, align: 'right' });
};

/** The plan's version of a part: a grey box with a line or a cross in it. */
const plan = (kind) => (ctx, W, H) => {
  ctx.fillStyle = '#efe9f4';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#8d7799';
  ctx.lineWidth = 7;
  ctx.setLineDash([22, 14]);
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.setLineDash([]);
  if (kind === 'picture') { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(W - 10, H - 10); ctx.moveTo(W - 10, 10); ctx.lineTo(10, H - 10); ctx.stroke(); }
  if (kind === 'words') [0.28, 0.5, 0.72].forEach((y, i) => T.box(ctx, W * 0.08, H * y - H * 0.05, W * [0.8, 0.84, 0.5][i], H * 0.1, 8, '#b7a5c2'));
  if (kind === 'line') T.box(ctx, W * 0.14, H * 0.4, W * 0.72, H * 0.2, 8, '#b7a5c2');
};

export default async function build({ M, set, photo, lamp, breath }) {
  const site = new THREE.Group();
  set.add(site);
  const frame = elastic(0.2, 0.09, M.shell);
  const glass = elastic(0.02, 0.009, M.night);
  site.add(frame, at(glass, 0, 0, 0.1));

  // [wide x, y], [slim x, y, scale], size, plan, design
  const parts = [
    { p: [-2.6, 2.02], s: [-0.72, 2.27, 0.8], w: 1.4, h: 0.4, plan: 'line', paint: label('Your shop', '', { bg: '#7d1773', ink: '#ffffff', size: 0.44, align: 'center' }) },
    { p: [0.82, 2.02], s: [0.76, 2.27, 0.18], w: 5.0, h: 0.4, plan: 'line', paint: (ctx, W, H) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ['New in', 'Rugs', 'Runners', 'Delivery', 'Basket 2'].forEach((t, i) => T.text(ctx, t, W * (0.1 + i * 0.2), H * 0.64, { size: H * 0.36, weight: 600, align: 'center' })); } },
    { p: [1.45, 0.72], s: [0, 1.35, 0.64], w: 3.75, h: 1.95, plan: 'picture', paint: (ctx, W, H) => { ctx.fillStyle = '#cdb8e8'; ctx.fillRect(0, 0, W, H); rug(ctx, W * 0.06, H * 0.12, W * 0.4, H * 1.1, RUGS[2], 4); rug(ctx, W * 0.53, -H * 0.2, W * 0.4, H * 1.06, RUGS[1], 4); } },
    { p: [-1.95, 1.08], s: [0, 0.17, 0.87], w: 2.7, h: 1.22, plan: 'words', paint: (ctx, W, H) => { ctx.fillStyle = '#210b27'; ctx.fillRect(0, 0, W, H); ctx.fontKerning = 'normal'; T.text(ctx, 'Rugs for', W * 0.07, H * 0.44, { size: H * 0.31, weight: 800, color: '#fff' }); T.text(ctx, 'every room', W * 0.07, H * 0.78, { size: H * 0.31, weight: 800, color: '#ffd21f' }); } },
    { p: [-2.45, 0.02], s: [0, -0.72, 1.3], w: 1.7, h: 0.5, plan: 'line', lift: 1, paint: label('Order now', '', { bg: '#ffd21f', size: 0.42, align: 'center' }) },
    { p: [-2.28, -1.38], s: [-0.6, -1.72, 0.52], w: 2.12, h: 1.75, plan: 'picture', paint: product('Moon', 'Rs. 9,500', 0) },
    { p: [0, -1.38], s: [0.6, -1.72, 0.52], w: 2.12, h: 1.75, plan: 'picture', paint: product('Tide', 'Rs. 7,200', 1) },
    { p: [2.28, -1.38], s: [-0.6, -2.72, 0.0], w: 2.12, h: 1.75, plan: 'picture', paint: product('Ember', 'Rs. 11,800', 3) },
  ].map((c, i) => {
    const g = card(c.w, c.h, c.lift ? M.yellow : M.shell, c.paint, { d: 0.09 });
    const back = card(c.w, c.h, M.shell, plan(c.plan), { d: 0.02, k: 130 });
    back.rotation.y = Math.PI;
    back.position.z = -0.04;
    g.add(back);
    site.add(g);
    return { ...c, g, i };
  });
  await breath();

  /* behind the button: what one press sets off, one plate after another */
  const rows = [
    ['Payment taken', 'Rs. 9,500 by card', '#0d7474', M.green],
    ['Stock lowered', 'Moon, 12 to 11', '#7d1773', M.plum],
    ['Email sent', 'Order 2081 is confirmed', '#d41243', M.crimson],
  ];
  const plates = rows.map(([a, b, ink, side], i) => {
    const g = new THREE.Group();
    g.add(card(3.6, 1.2, side, label(a, b, { mark: ink, size: 0.23 }), { d: 0.14 }));
    set.add(g);
    return at(g, 1.9 + i * 1.15, 0, -2.4 - i * 1.4);
  });
  const sparks = makeSparks(26);
  set.add(sparks.points);

  /* the wall: every finished project, on a curve round the window */
  const wall = new THREE.Group();
  set.add(wall);
  const back = rbox(3.5, 2.12, 0.12, 0.05, M.shell).geometry;
  const screens = PROJECTS.map((p, i) => {
    const [row, col] = SEATS[i];
    const g = new THREE.Group();
    g.add(new THREE.Mesh(back, M.shell));
    const material = new THREE.MeshBasicMaterial({ map: T.blank(), color: '#d5c4e4', toneMapped: false });
    photo(`/work/${p.image}.webp`, material);
    g.add(at(picture(3.36, 1.975, 0.05, material), 0, 0, 0.064));
    const a = col * 0.235;
    const r = 17;
    wall.add(at(g, Math.sin(a) * r, 10.9 - row * 2.42, r - Math.cos(a) * r - 1.2));
    g.rotation.y = -a;
    return { g, y: g.position.y, i };
  });
  const p = v3();
  const path = [v3(-2.45, Y + 0.02, 0.5), v3(-2.45, Y + 0.02, -1.2), v3(2.0, Y + 1.2, -2.4), v3(3.05, Y - 0.3, -3.8), v3(4.2, Y - 1.8, -5.2)];
  return {
    shots: [
      { az: -24, el: 12, w: 9.4, h: 6.2, at: [0, 2.9, 0], turn: 8 },
      { az: -30, el: 14, w: 8.4, h: 6.8, at: [0, 2.9, 0.4], turn: 14 },
      { az: 24, el: 8, w: 8.2, h: 6.2, at: [0, 2.9, 0], turn: -14 },
      { az: -16, el: 7, w: 8.2, h: 6.6, at: [0, 2.9, 0], turn: 10 },
      { az: 52, el: 17, w: 12.6, h: 7.0, at: [1.9, 2.7, -1.9], turn: -8, night: 0.8 },
      { az: -4, el: 3, w: 12.6, h: 12.6, at: [0, 6.0, 0], turn: 12 },
    ],
    pose(S) {
      const slim = S.run(3, 0.2, 0.62) * (1 - S.reached(4));
      const wallIn = S.reached(5);
      frame.userData.size(lerp(WIDE.w, SLIM.w, slim), lerp(WIDE.h, SLIM.h, slim));
      glass.userData.size(lerp(WIDE.w - 0.16, SLIM.w - 0.16, slim), lerp(WIDE.h - 0.16, SLIM.h - 0.16, slim));
      const bob = S.reduced ? 0 : Math.sin(S.t * 0.8) * 0.05;
      const s = lerp(1, 0.47, wallIn);
      site.scale.setScalar(s);
      site.position.set(0, lerp(Y, 6.06, wallIn) + bob * (1 - wallIn), lerp(0, -1.14, wallIn));

      const planned = S.reached(1) * (1 - S.run(2, 0, 0.001));
      const landed = S.i === 0 ? 0 : S.run(1, 0, 0.7);
      parts.forEach((c) => {
        const n = c.i / (parts.length - 1);
        // the boxes hang apart, come down into the grid, and later turn over to their design
        const apart = S.i === 0 ? 1 : 1 - smooth(n * 0.45, n * 0.45 + 0.5, landed);
        const turned = S.i === 2 ? smooth(n * 0.5, n * 0.5 + 0.42, clamp(S.hold / 0.72)) : 1 - planned;
        const flip = S.i === 0 ? 1 - smooth(n * 0.4, n * 0.4 + 0.6, S.e) : S.i === 1 ? 0 : turned;
        const step = smooth(n * 0.25, n * 0.25 + 0.75, slim);
        const out = S.i === 0 ? 0.35 + 0.75 * hash(c.i + 3) : 0.35 + 1.6 * hash(c.i + 3) * apart;
        const wave = S.reduced ? 0 : Math.sin(S.t * 1.1 + c.i * 1.3) * 0.06 * apart;
        c.g.position.set(
          lerp(c.p[0], c.s[0], step) + (S.i === 1 ? (hash(c.i + 9) - 0.5) * 1.5 * apart : 0),
          lerp(c.p[1], c.s[1], step) + wave,
          0.17 + (S.i <= 1 ? out * (S.i === 0 ? 1 : apart) : 0) + Math.sin(Math.PI * step) * (0.4 + n * 0.5) + Math.sin(Math.PI * (S.i === 2 ? flip : 0)) * c.w * 0.45,
        );
        c.g.rotation.y = Math.PI * (1 - flip);
        c.g.scale.setScalar(Math.max(0.001, lerp(1, c.s[2], step)));
      });

      /* one press, again and again, and what it sets off */
      const deep = S.near(4);
      const beat = S.reduced ? 0.9 : (S.t / 3.6) % 1;
      const press = deep * Math.exp(-(((beat - 0.06) / 0.04) ** 2));
      parts[4].g.position.z += deep * 0.5 - press * 0.45;
      const reachedBy = (z) => { const k = [0.4, 0.62, 0.84][z]; return S.reduced ? 1 : smooth(k - 0.05, k + 0.03, beat) * (1 - smooth(0.96, 1, beat)); };
      plates.forEach((g, i) => {
        const show = pop(clamp(deep * 1.5 - i * 0.18));
        g.visible = deep > 0.02;
        g.position.y = lerp(-2, Y + 1.2 - i * 1.5, show) + reachedBy(i) * 0.22;
        g.scale.setScalar(1 + reachedBy(i) * 0.06);
      });
      sparks.points.visible = deep > 0.02;
      for (let i = 0; i < sparks.count; i++) {
        const t = (beat - 0.08 - i * 0.006) / 0.78;
        along(path, t, p);
        sparks.set(i, p, t > 0 && t < 1 && !S.reduced ? 0.55 * deep * (1 - i / sparks.count) : 0);
      }
      sparks.flush();
      lamp.intensity = deep * 40;
      lamp.position.set(2.5, 4.6, -2);

      wall.visible = wallIn > 0.01;
      screens.forEach((w) => {
        const t = pop(clamp(wallIn * 1.9 - hash(w.i + 20) * 0.85));
        w.g.position.y = lerp(w.y - 13, w.y, t) + (S.reduced ? 0 : Math.sin(S.t * 0.7 + w.i) * 0.04);
      });
    },
  };
}
