// One shot, from the set to the screen: filmed on green, cut out, keyed, cleaned up, tracked and
// put together. The actor is drawn once per frame of a run and then cut along its own outline, so
// the line the rotoscoping stop shows really is the edge of the figure.
import * as THREE from 'three';
import * as T from '../textures';
import { at, inked, picture, printed, rbox, roundedShape } from '../models';
import { card, clamp, handset, hash, label, lerp, makeSparks, many, pop, smooth, v3, words } from '../kit';

const FRAMES = 8;
const BOX = [100, 112]; // the actor is drawn in a box this size, feet near the bottom
const TALL = 4.3; // and stands this high
const U = TALL / BOX[1];
const PLATE = [6.8, 3.9];
const CHROMA = '#1fd867';
const turnAt = (a) => [Math.sin(a), Math.cos(a)];
const rad = THREE.MathUtils.degToRad;

/* ── The actor ───────────────────────────────────────────────────────────── */

function limb(ctx, pts, width, color) {
  ctx.beginPath();
  ctx.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => ctx.lineTo(...p));
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
}
const reach = ([x, y], angle, length) => { const [s, c] = turnAt(rad(angle)); return [x + s * length, y + c * length]; };

/** Frame `i` of the run. `border` draws the same figure fatter and in one colour, for its cut edge. */
function actor(ctx, scale, i, border) {
  const phase = (i / FRAMES) * Math.PI * 2;
  ctx.save();
  ctx.scale(scale, scale);
  const c = (color) => border?.color ?? color;
  const w = (width) => width + (border?.width ?? 0) * 2;
  const hip = [47, 62 - Math.abs(Math.cos(phase)) * 3];
  const neck = [hip[0] + 8, hip[1] - 29];
  const leg = (p, color) => {
    const thigh = 40 * Math.sin(p);
    const knee = reach(hip, thigh, 19);
    const ankle = reach(knee, thigh - 14 - 64 * Math.max(0, Math.cos(p)), 19);
    limb(ctx, [hip, knee, ankle], w(9.5), c(color));
    const toe = reach(ankle, thigh - 14 - 64 * Math.max(0, Math.cos(p)) + 78, 7);
    limb(ctx, [ankle, toe], w(7), c('#d41243'));
  };
  const arm = (p, color) => {
    const shoulder = [neck[0] - 1, neck[1] + 6];
    const upper = 48 * Math.sin(p) - 6;
    const elbow = reach(shoulder, upper, 13);
    const hand = reach(elbow, upper + 84, 12);
    limb(ctx, [shoulder, elbow, hand], w(7.5), c(color));
    limb(ctx, [hand, reach(hand, upper + 84, 1.6)], w(6.5), c('#e2a273'));
  };
  arm(phase, '#d9a800');
  leg(phase + Math.PI, '#3d1b4a');
  // the scarf streams behind, then the coat over it
  const wave = (k) => Math.sin(phase + k) * 3;
  limb(ctx, [[neck[0], neck[1] + 2], [neck[0] - 13, neck[1] + 1 + wave(0)], [neck[0] - 24, neck[1] + 5 + wave(1.2)], [neck[0] - 33, neck[1] + 3 + wave(2.2)]], w(6), c('#d41243'));
  leg(phase, '#5b2d6c');
  ctx.beginPath();
  ctx.moveTo(neck[0] + 5, neck[1] + 4);
  ctx.lineTo(hip[0] + 9, hip[1] + 5);
  ctx.lineTo(hip[0] - 13 + wave(0.6) * 0.6, hip[1] + 9 + wave(1.4) * 0.7);
  ctx.lineTo(neck[0] - 7, neck[1] + 4);
  ctx.closePath();
  ctx.lineWidth = w(7);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = c('#ffd21f');
  ctx.fillStyle = c('#ffd21f');
  ctx.stroke();
  ctx.fill();
  arm(phase + Math.PI, '#f0bd00');
  limb(ctx, [[neck[0] + 1, neck[1] + 1], [neck[0] + 2, neck[1] - 4]], w(7), c('#e2a273'));
  limb(ctx, [[neck[0] - 4, neck[1] + 2], [neck[0] + 6, neck[1] + 2]], w(6), c('#d41243'));
  const head = [neck[0] + 4, neck[1] - 13];
  const disc = (x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r + (border?.width ?? 0), 0, 7); ctx.fillStyle = c(color); ctx.fill(); };
  disc(...head, 8.4, '#e2a273');
  // hair: a cap with a tuft blown back
  ctx.save();
  if (!border) { ctx.beginPath(); ctx.rect(0, 0, head[0] + 4.6, head[1] - 1.5); ctx.rect(0, 0, head[0] - 2.5, head[1] + 5); ctx.clip(); }
  disc(head[0] - 0.8, head[1] - 0.8, 9.2, '#210b27');
  ctx.restore();
  limb(ctx, [[head[0] - 4, head[1] - 6], [head[0] - 12, head[1] - 7 + wave(0.4) * 0.5]], w(5), c('#210b27'));
  ctx.restore();
}

/** Walk round the edge of whatever is drawn on a canvas, and return it as `count` even steps. */
function outline(ctx, w, h, count) {
  const { data } = ctx.getImageData(0, 0, w, h);
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 127;
  const around = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let start = 0;
  while (!on(start % w, Math.floor(start / w))) start += 1;
  const first = [start % w, Math.floor(start / w)];
  const path = [first];
  let [x, y] = first;
  let d = 0;
  for (let n = 0; n < 9000; n++) {
    let k = 0;
    d = (d + 6) % 8;
    while (k < 8 && !on(x + around[d][0], y + around[d][1])) { d = (d + 1) % 8; k += 1; }
    x += around[d][0];
    y += around[d][1];
    if (x === first[0] && y === first[1]) break;
    path.push([x, y]);
  }
  return Array.from({ length: count }, (_, i) => {
    const mid = (i / count) * path.length;
    let sx = 0;
    let sy = 0;
    for (let j = -4; j <= 4; j++) { const p = path[(Math.round(mid) + j + path.length) % path.length]; sx += p[0]; sy += p[1]; }
    return [sx / 9, sy / 9];
  });
}

/** One frame of the actor: its picture, its outline in world units, and the shape of its matte. */
function cutFrame(i) {
  const k = 2.4;
  const small = document.createElement('canvas');
  small.width = BOX[0] * k;
  small.height = BOX[1] * k;
  const sctx = small.getContext('2d', { willReadFrequently: true });
  actor(sctx, k, i, { color: '#fff', width: 1.7 });
  const edge = outline(sctx, small.width, small.height, 110).map(([x, y]) => new THREE.Vector2((x / k - BOX[0] / 2) * U, TALL - (y / k) * U));
  const map = T.panel(BOX[0] * U, TALL, (ctx, W) => actor(ctx, W / BOX[0], i), 190);
  return { edge, map, shape: new THREE.Shape(edge) };
}

/* ── The pictures ────────────────────────────────────────────────────────── */

const sky = (ctx, W, H) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b0f3a'); g.addColorStop(0.55, '#7d1773'); g.addColorStop(0.8, '#e8587a'); g.addColorStop(1, '#ffb35c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(W * 0.76, H * 0.27, H * 0.11, 0, 7); ctx.fillStyle = '#ffe9a8'; ctx.fill();
  for (let i = 0; i < 46; i++) { ctx.globalAlpha = 0.3 + hash(i) * 0.6; ctx.fillStyle = '#fff'; ctx.fillRect(hash(i + 9) * W, hash(i + 40) * H * 0.42, W * 0.0028, W * 0.0028); }
  ctx.globalAlpha = 1;
};
const city = (ctx, W, H) => {
  [['#5c2a78', 0.34, 11, 3], ['#351447', 0.25, 9, 21]].forEach(([color, tall, count, seed], row) => {
    for (let i = 0; i < count; i++) {
      const w = (W / count) * 1.06;
      const h = H * (tall * 0.7 + hash(i + seed) * tall);
      const x = (i * W) / count;
      const y = H * 0.8 - h;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 9; b++) {
        if (hash(i * 31 + a * 7 + b * 3 + seed) < 0.52 || y + H * (0.035 + b * 0.05) > H * 0.76) continue;
        ctx.fillStyle = row ? '#ffd21f' : '#c98fd6';
        ctx.fillRect(x + w * (0.15 + a * 0.19), y + H * (0.035 + b * 0.05), w * 0.1, H * 0.024);
      }
    }
  });
};
const street = (ctx, W, H) => {
  ctx.fillStyle = '#210b27';
  ctx.fillRect(0, H * 0.79, W, H * 0.21);
  ctx.fillStyle = '#4a2358';
  ctx.fillRect(0, H * 0.79, W, H * 0.025);
  for (let i = 0; i < 7; i++) T.box(ctx, W * (0.03 + i * 0.15), H * 0.905, W * 0.075, H * 0.018, 3, '#cdb8e8');
  [0.13, 0.9].forEach((x) => {
    ctx.fillStyle = '#16061b';
    ctx.fillRect(W * x, H * 0.4, W * 0.007, H * 0.4);
    ctx.fillRect(W * (x - 0.02), H * 0.4, W * 0.027, H * 0.014);
    ctx.beginPath(); ctx.arc(W * (x - 0.02), H * 0.425, H * 0.018, 0, 7); ctx.fillStyle = '#ffd21f'; ctx.fill();
  });
};
const puff = (ctx, x, y, r, color, a) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(${color} / ${a})`); g.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};
const smoke = (ctx, W, H) => { for (let i = 0; i < 26; i++) puff(ctx, hash(i) * W, H * (0.74 + hash(i + 5) * 0.2), H * (0.1 + hash(i + 8) * 0.16), '230 205 245', 0.3); };
const glow = (ctx, W, H) => { puff(ctx, W * 0.76, H * 0.27, H * 0.5, '255 220 120', 0.55); puff(ctx, W * 0.11, H * 0.43, H * 0.28, '255 210 31', 0.6); puff(ctx, W * 0.88, H * 0.43, H * 0.28, '255 210 31', 0.6); };
const rain = (ctx, W, H) => {
  ctx.strokeStyle = 'rgb(235 225 250 / .55)';
  ctx.lineWidth = W * 0.0016;
  for (let i = 0; i < 90; i++) { const x = hash(i) * W; const y = hash(i + 77) * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - H * 0.02, y + H * 0.07); ctx.stroke(); }
};
const checks = (ctx, W, H) => {
  const s = W / 8;
  for (let a = 0; a < 8; a++) for (let b = 0; b * s < H; b++) { ctx.fillStyle = (a + b) % 2 ? '#ffffff' : '#d8cfe0'; ctx.fillRect(a * s, b * s, s + 1, s + 1); }
};

export default async function build({ M, set, lamp, coarse, breath }) {
  const green = new THREE.MeshPhysicalMaterial({ color: CHROMA, roughness: 0.75 });
  const clear = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const flat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const stop = () => { const g = new THREE.Group(); set.add(g); return g; };
  const rod = (a, b, r, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 12), mat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
    return m;
  };

  /* the run, cut out frame by frame */
  const cuts = [];
  for (let i = 0; i < FRAMES; i++) { cuts.push(cutFrame(i)); await breath(); }
  const standee = (cut, deep = 0.12) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(cut.shape, { depth: deep, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2 }), M.shell);
    g.add(body);
    g.userData.body = body;
    const face = new THREE.ShapeGeometry(cut.shape);
    const p = face.attributes.position;
    for (let i = 0; i < p.count; i++) face.attributes.uv.setXY(i, p.getX(i) / (BOX[0] * U) + 0.5, p.getY(i) / TALL);
    const front = new THREE.Mesh(face, inked(cut.map));
    g.add(at(front, 0, 0, deep + 0.024));
    g.userData.front = front;
    return g;
  };
  const run = new THREE.Group(); // the same actor in every stop that has one
  const runs = cuts.map((c) => { const s = standee(c); run.add(s); return s; });
  set.add(run);
  const white = flat('#ffffff');
  await breath();

  /* 0 the set: a green sweep, a camera, a lamp and a clapper */
  const stage = stop();
  const sweep = new THREE.Shape();
  sweep.moveTo(2.6, 0); sweep.lineTo(-1.1, 0); sweep.quadraticCurveTo(-2.4, 0, -2.4, 1.3); sweep.lineTo(-2.4, 5.1);
  sweep.lineTo(-2.52, 5.1); sweep.lineTo(-2.52, 1.25); sweep.quadraticCurveTo(-2.5, -0.1, -1.1, -0.1); sweep.lineTo(2.6, -0.1);
  const cloth = new THREE.ExtrudeGeometry(sweep, { depth: 7.2, bevelEnabled: false, curveSegments: 20 });
  cloth.rotateY(-Math.PI / 2);
  cloth.translate(3.6, 0.1, 0);
  stage.add(new THREE.Mesh(cloth, green));
  stage.add(rod(v3(-3.8, 5.15, -2.46), v3(3.8, 5.15, -2.46), 0.07, M.steel), rod(v3(-3.7, 0, -2.5), v3(-3.7, 5.3, -2.5), 0.06, M.steel), rod(v3(3.7, 0, -2.5), v3(3.7, 5.3, -2.5), 0.06, M.steel));
  const crosses = many(new THREE.BoxGeometry(1, 1, 0.02), white, 24);
  for (let i = 0; i < 12; i++) [[0.3, 0.06], [0.06, 0.3]].forEach(([a, b], k) => crosses.userData.put(i * 2 + k, -2.7 + (i % 4) * 1.8, 1.75 + Math.floor(i / 4) * 1.35, -2.38, 0, 0, 0, a, b, 1));
  stage.add(crosses);

  const filmCamera = () => {
    const g = new THREE.Group();
    g.add(rbox(0.62, 0.78, 1.15, 0.1, M.graphite));
    const turned = (r, r2, l, mat, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, 28), mat); m.rotation.x = Math.PI / 2; return at(m, 0, 0, z); };
    g.add(turned(0.25, 0.25, 0.6, M.black, 0.8), turned(0.29, 0.29, 0.12, M.steel, 0.96), at(rbox(0.86, 0.62, 0.14, 0.04, M.black), 0, 0, 1.16), turned(0.2, 0.2, 0.02, M.teal, 1.24));
    const reels = [[0.34, 0.2], [0.34, -0.5]].map(([r, z]) => {
      const m = new THREE.Group();
      m.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 32), M.plum));
      for (let i = 0; i < 5; i++) { const [s, c] = turnAt((i / 5) * Math.PI * 2); m.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 14), M.shell), s * 0.2, 0, c * 0.2)); }
      m.rotation.z = Math.PI / 2;
      g.add(at(m, 0, 0.72, z));
      return m;
    });
    g.add(at(rbox(0.1, 0.1, 0.1, 0.04, M.crimson), 0.34, 0.24, -0.4));
    g.userData.reels = reels;
    return g;
  };
  const legs = (h, spread) => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const [s, c] = turnAt((i / 3) * Math.PI * 2 + 0.5); g.add(rod(v3(s * 0.08, h, c * 0.08), v3(s * spread, 0.02, c * spread), 0.045, M.graphite)); } return g; };
  const rig = new THREE.Group();
  const shooting = filmCamera();
  rig.add(legs(1.5, 0.65), at(shooting, 0, 1.85, 0));
  rig.scale.setScalar(0.92);
  stage.add(at(rig, -3.3, 0, 1.5));
  shooting.rotation.y = 0.9;
  const light = new THREE.Group();
  const soft = new THREE.Group();
  soft.add(rbox(1.5, 1.5, 0.3, 0.06, M.graphite), at(picture(1.36, 1.36, 0.05, flat('#fff3cf')), 0, 0, 0.156));
  light.add(legs(1.2, 0.7), rod(v3(0, 1.2, 0), v3(0, 3.4, 0), 0.05, M.steel), at(soft, 0, 3.7, 0));
  soft.rotation.set(0.25, -0.85, 0, 'YXZ');
  stage.add(at(light, 3.5, 0, 1.5));
  const clapper = new THREE.Group();
  const stripes = (ctx, W, H) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = T.INK; for (let i = -1; i < 7; i++) { ctx.beginPath(); ctx.moveTo((i * W) / 6, H); ctx.lineTo(((i + 0.5) * W) / 6, H); ctx.lineTo(((i + 1) * W) / 6, 0); ctx.lineTo(((i + 0.5) * W) / 6, 0); ctx.fill(); } };
  clapper.add(at(card(1.5, 0.95, M.night, (ctx, W, H) => {
    ctx.fillStyle = T.INK; ctx.fillRect(0, 0, W, H);
    [['Scene', '7'], ['Shot', '42'], ['Take', '3']].forEach(([a, b], i) => { T.text(ctx, a, W * (0.08 + i * 0.32), H * 0.3, { size: H * 0.13, color: '#cdb8e8' }); T.text(ctx, b, W * (0.08 + i * 0.32), H * 0.72, { size: H * 0.36, weight: 700, color: '#fff' }); });
  }, { d: 0.08 }), 0, 0.48, 0));
  const stick = new THREE.Group();
  stick.add(at(card(1.5, 0.2, M.shell, stripes, { d: 0.09, r: 0.03 }), 0.75, 0.1, 0));
  clapper.add(at(stick, -0.75, 0.98, 0));
  clapper.rotation.set(-0.12, -0.2, 0);
  stage.add(at(clapper, 2.0, 0.02, 1.95));
  await breath();

  /* 1 rotoscoping: the same second, eight frames deep */
  const roto = stop();
  const line = (pts, r, mat) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(p.x, p.y, 0)), true), 330, r, 6, true), mat);
    m.userData.all = m.geometry.index.count;
    return m;
  };
  const traced = cuts.map((c, i) => {
    const g = new THREE.Group();
    const matte = new THREE.Mesh(new THREE.ExtrudeGeometry(c.shape, { depth: 0.05, bevelEnabled: false }), M.shell);
    matte.userData.flat = true; // no shadows: a matte is white all over
    const drawn = line(c.edge, 0.026, flat(i ? '#cdb8e8' : '#ffd21f'));
    g.add(matte, at(drawn, 0, 0, 0.1), at(words(String(1001 + i), 0.9, 0.3, { size: 60, color: '#cdb8e8' }), -0.6, -0.12, 0.1));
    roto.add(g);
    return { g, matte, drawn };
  });
  const knots = many(rbox(0.1, 0.1, 0.06, 0.015, white).geometry, white, 37);
  const arms = many(new THREE.BoxGeometry(1, 0.018, 0.018), flat('#ffd21f'), 37);
  roto.add(knots, arms);
  const pen = new THREE.Group(); // what draws the line
  pen.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 20).rotateX(Math.PI), M.night), 0, 0.15, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 20), M.crimson), 0, 0.85, 0));
  pen.rotation.set(0.75, 0, -0.5);
  roto.add(pen);
  await breath();

  /* 2 keying: the sheet drops, the city was behind it all along */
  const plateMap = T.panel(...PLATE, (ctx, W, H) => { sky(ctx, W, H); city(ctx, W, H); street(ctx, W, H); }, 200);
  const board = (map, side = M.shell) => { const g = new THREE.Group(); g.add(rbox(PLATE[0] + 0.16, PLATE[1] + 0.16, 0.12, 0.05, side), at(picture(...PLATE, 0.06, printed(map)), 0, 0, 0.066)); return g; };
  const key = stop();
  const behind = board(plateMap);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(PLATE[0] + 0.5, PLATE[1] + 0.5, 40, 24), new THREE.MeshPhysicalMaterial({ color: CHROMA, roughness: 0.8, side: THREE.DoubleSide }));
  const rest = sheet.geometry.attributes.position.array.slice();
  const black = card(PLATE[0] + 0.2, PLATE[1] + 0.2, M.black, (ctx, W, H) => { ctx.fillStyle = '#0c0410'; ctx.fillRect(0, 0, W, H); }, { d: 0.06, k: 20 });
  key.add(at(behind, 0, 2.5, -1.3), at(sheet, 0, 2.5, -0.75), black);
  await breath();

  /* 3 removal: three things that should not be in the picture, and the patches that cover them */
  const clean = stop();
  clean.add(at(board(plateMap), 0, 2.5, -0.2));
  const mic = new THREE.Group();
  mic.add(rod(v3(0.1, 0.1, 0), v3(2.4, 2.1, 0.2), 0.05, M.graphite), at(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 8, 20).rotateZ(Math.PI / 2 - 0.15), M.crimson), -0.15, 0, 0));
  const stand = new THREE.Group();
  const bulb = new THREE.Group();
  bulb.add(rbox(0.8, 0.6, 0.35, 0.07, M.crimson), at(picture(0.66, 0.46, 0.05, flat('#fff3cf')), 0, 0, 0.18));
  stand.add(legs(0.7, 0.42), rod(v3(0, 0.7, 0), v3(0, 1.7, 0), 0.04, M.graphite), at(bulb, 0, 1.95, 0));
  const cone = new THREE.Group();
  cone.add(at(rbox(0.72, 0.08, 0.72, 0.03, M.crimson), 0, 0.04, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.28, 0.85, 28), M.crimson), 0, 0.5, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.205, 0.2, 28), M.shell), 0, 0.55, 0));
  const unwanted = [
    { g: mic, x: 0.7, y: 3.75, hole: [0.6, 3.78, 1.5, 0.8] },
    { g: stand, x: -2.2, y: 0.75, hole: [-2.2, 1.85, 1.2, 2.3] },
    { g: cone, x: 2.05, y: 0.78, hole: [2.05, 1.22, 1.1, 1.15] },
  ];
  unwanted.forEach((u) => {
    const [x, y, w, h] = u.hole;
    u.gap = at(picture(w, h, 0.14, printed(T.panel(w, h, checks, 120))), x, y, -0.126);
    const g = new THREE.ShapeGeometry(roundedShape(w, h, 0.14), 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getX(i) + x) / PLATE[0] + 0.5, (p.getY(i) + y - 2.5) / PLATE[1] + 0.5);
    u.patch = new THREE.Mesh(g, printed(plateMap));
    u.ring = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(w + 0.1, h + 0.1, 0.18), 8), flat('#ffd21f'));
    clean.add(u.gap, u.patch, u.ring, u.g);
  });
  await breath();

  /* 4 screens: a phone in a moving hand, tracked at the corners */
  const held = stop();
  const hand = new THREE.Group();
  held.add(hand);
  const PW = 2.3;
  const PH = 4.5;
  hand.add(handset(M, { w: PW, h: PH, d: 0.22, r: 0.32, body: M.steel }));
  const gw = PW - 0.2;
  const gh = PH - 0.2;
  hand.add(at(picture(gw, gh, 0.22, flat(CHROMA)), 0, 0, 0.118));
  const shown = picture(gw, gh, 0.22, printed(T.panel(gw, gh, (ctx, W, H) => {
    sky(ctx, W, H * 0.62); ctx.save(); ctx.scale(1, 0.62); city(ctx, W, H); street(ctx, W, H); ctx.restore();
    ctx.save(); ctx.translate(W * 0.2, H * 0.17); actor(ctx, (W * 0.62) / BOX[0], 1); ctx.restore();
    ctx.fillStyle = '#210b27'; ctx.fillRect(0, H * 0.62, W, H * 0.38);
    T.text(ctx, 'Now playing', W * 0.09, H * 0.7, { size: W * 0.06, color: '#cdb8e8' });
    T.text(ctx, 'Shot 42', W * 0.09, H * 0.77, { size: W * 0.14, weight: 700, color: '#fff' });
    T.box(ctx, W * 0.09, H * 0.82, W * 0.82, W * 0.025, 5, '#5b2d6c'); T.box(ctx, W * 0.09, H * 0.82, W * 0.34, W * 0.025, 5, T.YELLOW);
    ctx.beginPath(); ctx.arc(W / 2, H * 0.915, W * 0.1, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(W * 0.47, H * 0.895); ctx.lineTo(W * 0.55, H * 0.915); ctx.lineTo(W * 0.47, H * 0.935); ctx.fillStyle = T.INK; ctx.fill();
  }, 230)));
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), inked(T.panel(gw, gh, (ctx, W, H) => { ctx.fillStyle = 'rgb(255 255 255 / .16)'; ctx.beginPath(); ctx.moveTo(W * 0.45, 0); ctx.lineTo(W * 0.95, 0); ctx.lineTo(W * 0.35, H); ctx.lineTo(-W * 0.15, H); ctx.fill(); }, 60)));
  hand.add(shown, at(shine, 0, 0, 0.14));
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d99a6c', roughness: 0.6 });
  const finger = (x, y, z, len, rz, ry = 0) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, len, 8, 20), skin); m.rotation.set(0, ry, rz); return at(m, x, y, z); };
  hand.add(finger(1.12, -0.72, 0.24, 0.85, 0.62), finger(1.42, -1.75, -0.05, 1.3, 0.22));
  for (let i = 0; i < 4; i++) hand.add(finger(-1.16, 0.35 - i * 0.56, 0.0, 0.42, Math.PI / 2 - 0.1, -0.7));
  const palm = rbox(2.3, 2.5, 0.6, 0.28, skin);
  palm.rotation.z = 0.12;
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 1.0, 36), M.yellow);
  hand.add(at(palm, 0.2, -1.1, -0.46), at(sleeve, 0.4, -2.75, -0.5));
  sleeve.rotation.z = 0.14;
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => v3(x * (gw / 2 - 0.06), y * (gh / 2 - 0.06), 0.2));
  const marks = corners.map((c) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.245, 32), flat('#ffd21f')), new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.035), flat('#ffd21f')), new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.62), flat('#ffd21f')));
    hand.add(at(g, c.x, c.y, c.z));
    return g;
  });
  const net = new THREE.Group();
  for (let i = 0; i <= 6; i++) net.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.018, gh), clear('#ffd21f', 0.75)), -gw / 2 + (i * gw) / 6, 0, 0));
  for (let i = 0; i <= 10; i++) net.add(at(new THREE.Mesh(new THREE.PlaneGeometry(gw, 0.018), clear('#ffd21f', 0.75)), 0, -gh / 2 + (i * gh) / 10, 0));
  hand.add(net);
  const TRAIL = 22;
  const trail = makeSparks(TRAIL * 4);
  held.add(trail.points);
  await breath();

  /* 5 matchmoving: the street as points, the camera's path, and something new standing in it */
  const solve = stop();
  const BLOCKS = [[-4.4, -2.6, 1.7, 2.6], [-2.2, -3.4, 1.6, 3.6], [0.2, -3.8, 1.8, 2.4], [2.6, -3.3, 1.7, 4.0], [4.7, -2.3, 1.5, 2.8], [-5.2, 0.2, 1.4, 1.7], [5.4, 0.4, 1.3, 2.0]];
  const blocks = many(rbox(1, 1, 1, 0.03, M.night).geometry, M.night, BLOCKS.length);
  BLOCKS.forEach(([x, z, w, h], i) => blocks.userData.put(i, x, h / 2, z, 0, 0, 0, w, h, w));
  solve.add(blocks);
  const cloud = makeSparks(coarse ? 240 : 420);
  solve.add(cloud.points);
  const tints = ['#ffd21f', '#1fd1a5', '#ffffff'].map((c) => new THREE.Color(c));
  const spots = Array.from({ length: cloud.count }, (_, i) => {
    cloud.tint(i, tints[i % 3]);
    if (i % 5 < 2) return v3((hash(i) - 0.5) * 11.5, 0.05, (hash(i + 300) - 0.42) * 7.5);
    const [x, z, w, h] = BLOCKS[i % BLOCKS.length];
    const face = hash(i + 50) < 0.6;
    const a = (hash(i + 90) - 0.5) * w;
    return face ? v3(x + a, hash(i + 130) * h, z + w / 2 + 0.04) : hash(i) < 0.5 ? v3(x + a, h + 0.04, z + (hash(i + 7) - 0.5) * w) : v3(x - Math.sign(x || 1) * (w / 2 + 0.04), hash(i + 130) * h, z + a);
  });
  const path = new THREE.CatmullRomCurve3([v3(-4.6, 1.2, 4.4), v3(-2.4, 1.7, 5.3), v3(0.6, 2.4, 5.2), v3(3.4, 3.2, 4.2)]);
  solve.add(new THREE.Mesh(new THREE.TubeGeometry(path, 80, 0.035, 8), flat('#d41243')));
  const beads = many(new THREE.SphereGeometry(0.085, 14, 10), white, 12);
  for (let i = 0; i < 12; i++) { const p = path.getPoint(i / 11); beads.userData.put(i, p.x, p.y, p.z); }
  solve.add(beads);
  const solved = filmCamera();
  const cone4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v3(x * 1.15, y * 0.7, 3.4));
  cone4.forEach((c, i) => solved.add(rod(v3(0, 0, 1.2), c, 0.014, flat('#ffd21f')), rod(c, cone4[(i + 1) % 4], 0.014, flat('#ffd21f'))));
  solved.scale.setScalar(0.8);
  solve.add(solved);
  const robot = new THREE.Group();
  const top = new THREE.Group();
  top.add(at(rbox(1.5, 1.35, 1.0, 0.22, M.yellow), 0, 1.5, 0), at(rbox(1.15, 0.8, 0.9, 0.2, M.shell), 0, 2.65, 0), at(rbox(0.9, 0.42, 0.06, 0.03, M.black), 0, 2.68, 0.45), rod(v3(0, 3.05, 0), v3(0, 3.45, 0), 0.03, M.steel), at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 12), M.crimson), 0, 3.5, 0));
  top.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), flat('#1fd1a5')), -0.2, 2.68, 0.48), at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), flat('#1fd1a5')), 0.2, 2.68, 0.48));
  const waving = new THREE.Group();
  waving.add(at(rbox(0.34, 1.15, 0.4, 0.14, M.plum), 0, 0.5, 0));
  top.add(at(waving, 0.95, 1.95, 0), at(rbox(0.34, 1.15, 0.4, 0.14, M.plum), -0.95, 1.45, 0));
  robot.add(top, at(rbox(0.46, 0.8, 0.6, 0.14, M.plum), -0.38, 0.4, 0), at(rbox(0.46, 0.8, 0.6, 0.14, M.plum), 0.38, 0.4, 0));
  const disc = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.32, 64).rotateX(-Math.PI / 2), flat('#ffd21f'));
  solve.add(at(robot, 0.3, 0, -0.2), at(disc, 0.3, 0.03, -0.2));
  await breath();

  /* 6 the comp: seven sheets of glass that close up into one picture */
  const comp = stop();
  const glass = (paint, name, i) => {
    const g = new THREE.Group();
    if (paint) g.add(new THREE.Mesh(new THREE.PlaneGeometry(...PLATE), i ? inked(T.panel(...PLATE, paint, 190)) : printed(T.panel(...PLATE, paint, 190))));
    const [w, h] = [PLATE[0] / 2, PLATE[1] / 2];
    const bars = [[0, h, PLATE[0] + 0.05, 0.05], [0, -h, PLATE[0] + 0.05, 0.05], [-w, 0, 0.05, PLATE[1]], [w, 0, 0.05, PLATE[1]]];
    const rim = many(new THREE.BoxGeometry(1, 1, 0.05), white, 4);
    bars.forEach(([x, y, a, b], k) => rim.userData.put(k, x, y, 0, 0, 0, 0, a, b, 1));
    const tag = card(0.28 + name.length * 0.17, 0.4, M.shell, label(name, '', { size: 0.5, align: 'center' }), { d: 0.05, r: 0.1 });
    g.add(rim, at(tag, -w + (0.28 + name.length * 0.17) / 2, h + 0.26, 0));
    comp.add(g);
    g.children.forEach((c) => { c.renderOrder = i; });
    return { g, tag };
  };
  const sheets = [[sky, 'Sky'], [city, 'City'], [street, 'Street'], [glow, 'Light'], [null, 'Actor'], [smoke, 'Smoke'], [rain, 'Rain']].map(([paint, name], i) => glass(paint, name, i));

  let acting = 0; // the stop whose button is pressed
  const ease = { matte: 0, back: 0 };
  const p = v3();
  const q = v3();
  const spin = new THREE.Euler();
  const sway = (t) => [Math.sin(t * 0.9) * 0.17, Math.sin(t * 0.7 + 1) * 0.2, Math.sin(t * 1.1) * 0.06, Math.sin(t * 0.8) * 0.22, Math.sin(t * 1.3) * 0.12];

  return {
    shots: [
      { az: -24, el: 8, w: 10.2, h: 6.5, at: [0, 2.35, 0], turn: 12 },
      { az: 46, el: 10, w: 9.6, h: 6.4, at: [1.2, 2.2, -3.6], turn: -12, night: 0.3 },
      { az: -27, el: 7, w: 8.4, h: 6.2, at: [0, 2.4, -0.7], turn: 12 },
      { az: 22, el: 6, w: 8.2, h: 6.2, at: [0, 2.45, 0], turn: -12 },
      { az: -14, el: 5, w: 6.0, h: 7.4, at: [0, 2.75, 0], turn: 10, night: 0.25 },
      { az: 24, el: 25, w: 12.6, h: 8.6, at: [0, 1.6, 0.4], turn: -18, night: 0.55 },
      { az: 37, el: 9, w: 9.4, h: 6.2, at: [0, 2.6, 0], turn: -44, night: 0.2 },
    ],
    act(on, n) { acting = on ? n : 0; },
    pose(S) {
      const idle = S.reduced ? 0 : 1;
      const calm = S.reduced ? 1 : 1 - Math.exp(-S.dt * 6);
      ease.matte += ((acting === 2 ? 1 : 0) - ease.matte) * calm;
      ease.back += ((acting === 3 ? 1 : 0) - ease.back) * calm;
      const near = [0, 1, 2, 3, 4, 5, 6].map((n) => S.near(n));
      [stage, roto, key, clean, held, solve, comp].forEach((g, n) => {
        g.visible = near[n] > 0.004;
        g.position.y = n === 0 ? -smooth(0.1, 1, 1 - near[0]) * 7 : lerp(-7.5, 0, near[n] < 1 ? smooth(0.15, 1, near[n]) : 1);
      });

      /* the run itself: ten drawings a second, as animators count */
      const frame = S.reduced ? 1 : Math.floor(S.t * 10) % FRAMES;
      const inRoto = near[1];
      const inComp = near[6];
      const seen = Math.max(near[0], near[1], near[2], inComp);
      runs.forEach((r, i) => {
        r.visible = seen > 0.01 && i === (inRoto > 0.5 ? 0 : frame);
        r.userData.body.visible = inComp < 0.5; // in the finished shot there is no cut edge to see
        r.userData.front.material = ease.matte > 0.5 && near[2] > 0.5 ? white : r.userData.kept ?? (r.userData.kept = r.userData.front.material);
      });

      /* 0 */
      shooting.rotation.y = 0.9 + Math.sin(S.t * 0.6) * 0.08 * idle;
      shooting.userData.reels.forEach((r) => { r.rotation.x = -S.t * 1.6 * idle; });
      const beat = S.reduced ? 0.3 : (S.t / 3.2) % 1;
      stick.rotation.z = lerp(0.5, 0, smooth(0.42, 0.47, beat)) + smooth(0.75, 0.95, beat) * 0.5;

      /* 1 the line goes round the first frame, and the others follow it */
      const drawn = S.reduced ? 1 : S.run(1, 0, 0.62);
      traced.forEach((f, i) => {
        f.g.position.set(i * 0.36, 0.25, -i * 1.16);
        const mine = i ? clamp(S.run(1, 0.16 + i * 0.075, 0.36 + i * 0.085)) : drawn;
        f.drawn.geometry.setDrawRange(0, Math.floor((f.drawn.userData.all * mine) / 18) * 18);
        f.matte.visible = i > 0;
        const grown = i ? pop(clamp(inRoto * 1.5 - i * 0.06)) : 1;
        f.g.scale.set(1, Math.max(0.001, grown), 1);
      });
      const edge = cuts[0].edge;
      for (let i = 0; i < 37; i++) {
        const j = i * 3 % edge.length;
        const a = edge[j];
        const b = edge[(j + 2) % edge.length];
        const on = drawn > j / edge.length ? 1 : 0.001;
        knots.userData.put(i, a.x, a.y + 0.25, 0.2, 0, 0, 0, on);
        const held1 = i % 3 === 0 ? on : 0.001;
        arms.userData.put(i, a.x, a.y + 0.25, 0.19, 0, 0, Math.atan2(b.y - a.y, b.x - a.x) + Math.sin(S.t * 1.4 + i) * 0.1 * idle, 0.72 * held1, held1, held1);
      }
      knots.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
      const tip = edge[Math.min(edge.length - 1, Math.floor(drawn * edge.length))];
      pen.position.set(tip.x, tip.y + 0.25, 0.2 + smooth(0.97, 1, drawn) * 1.2);
      pen.visible = drawn < 0.995;

      /* 2 the sheet comes off its top edge and falls */
      const fall = S.i > 2 ? 1 : S.reduced ? near[2] : S.run(2, 0.12, 0.62);
      const pos = sheet.geometry.attributes.position;
      if (sheet.visible) {
        for (let i = 0; i < pos.count; i++) {
          const x = rest[i * 3];
          const y = rest[i * 3 + 1];
          const high = (y + 2.2) / 4.4;
          const down = smooth(0, 1, clamp(fall * 1.5 - (1 - high) * 0.1 - Math.abs(x) * 0.05));
          pos.setXYZ(i, x * (1 + down * 0.05), lerp(y, -2.35 + high * 0.22, down), Math.sin(x * 2.4 + S.t * 1.2 * idle) * 0.05 + Math.sin(down * Math.PI) * 0.5 * high + down * (0.2 + Math.sin(x * 5 + high * 6) * 0.14 + high * 0.5));
        }
        pos.needsUpdate = true;
        sheet.geometry.computeVertexNormals();
      }
      sheet.visible = near[2] > 0.004;
      black.position.set(0, 2.5 + (1 - ease.matte) * 8, -0.62);
      black.visible = ease.matte > 0.01;

      /* 3 lift it out, show the hole, slide the patch over */
      unwanted.forEach((u, i) => {
        const t = (S.i > 3 ? 1 : S.reduced ? 1 : S.run(3, 0.1 + i * 0.2, 0.44 + i * 0.2)) * (1 - ease.back);
        const off = smooth(0, 0.5, t);
        const cover = smooth(0.5, 1, t);
        u.g.position.set(u.x + off * (i - 1) * -0.6, u.y + off * 1.2 + Math.sin(S.t * 1.3 + i) * 0.03 * idle, 0.35 + off * 2.4);
        u.g.rotation.set(off * 0.5, off * 0.9, 0);
        u.g.scale.setScalar(Math.max(0.001, 1 - smooth(0.25, 0.5, t)));
        u.gap.visible = t > 0.12 && cover < 0.999;
        const [x, y] = u.hole;
        u.patch.visible = cover > 0.01;
        u.patch.position.set(x + (1 - cover) * [2.2, 1.6, -1.8][i], y + (1 - cover) * 0.5, -0.12 + (1 - cover) * 1.5);
        u.ring.visible = cover > 0.01 && cover < 0.985;
        u.ring.position.copy(u.patch.position);
        u.ring.position.z -= 0.006;
      });

      /* 4 the hand never holds still; the four marks never let go */
      const [rx, ry, rz, dx, dy] = S.reduced ? [0.05, 0.2, 0.04, 0, 0] : sway(S.t);
      hand.rotation.set(rx, ry, rz);
      hand.position.set(dx, 3.0 + dy, 0);
      const lock = S.i > 4 ? 1 : S.reduced ? 1 : S.run(4, 0.02, 0.3);
      marks.forEach((m, i) => {
        const t = pop(clamp(lock * 2 - i * 0.25));
        m.scale.setScalar(Math.max(0.001, t * (1 + Math.sin(S.t * 3 + i) * 0.06 * idle)));
        m.rotation.z = (1 - t) * 2;
      });
      const put = S.i > 4 ? 1 : S.reduced ? 1 : S.run(4, 0.42, 0.78);
      shown.position.set((1 - put) * -0.4, (1 - put) * 0.6, 0.128 + (1 - put) * 2.6);
      shown.scale.setScalar(lerp(0.3, 1, smooth(0, 0.6, put)));
      shown.visible = put > 0.01;
      const meshed = S.reduced ? 0 : smooth(0.2, 0.4, S.run(4, 0, 0.5)) * (1 - smooth(0.5, 1, put));
      net.visible = meshed > 0.01;
      net.position.z = 0.16 + (1 - put) * 0.25;
      net.children.forEach((c) => { c.material.opacity = 0.75 * meshed; });
      trail.points.visible = near[4] > 0.3 && !S.reduced;
      if (trail.points.visible) {
        for (let i = 0; i < trail.count; i++) {
          const ago = Math.floor(i / 4) / TRAIL;
          const [ax, ay, az, bx, by] = sway(S.t - ago * 1.7);
          p.copy(corners[i % 4]).applyEuler(spin.set(ax, ay, az));
          p.x += bx;
          p.y += 3.0 + by;
          trail.set(i, p, 0.13 * (1 - ago) * lock * near[4]);
        }
        trail.flush();
      }

      /* 5 the points come up, the camera runs its path, the robot stays where it is put */
      const found = S.i > 5 ? 1 : S.reduced ? 1 : S.run(5, 0, 0.4);
      for (let i = 0; i < cloud.count; i++) {
        const t = clamp(found * 1.6 - hash(i + 400) * 0.6);
        const blink = 0.8 + Math.sin(S.t * 2 + i) * 0.2 * idle;
        cloud.set(i, spots[i], 0.15 * t * blink * smooth(0.3, 1, near[5]));
      }
      cloud.flush();
      const along = S.reduced ? 0.6 : 0.5 - Math.cos(S.t * 0.45) * 0.46;
      path.getPoint(along, solved.position);
      solved.lookAt(set.localToWorld(q.set(0.3, 1.5 + solve.position.y, -0.2)));
      const made = S.i > 5 ? 1 : S.reduced ? 1 : pop(S.run(5, 0.45, 0.75));
      robot.scale.setScalar(Math.max(0.001, made));
      robot.rotation.y = 0.15;
      waving.rotation.z = -2.5 + Math.sin(S.t * 4) * 0.28 * idle;
      disc.scale.setScalar(Math.max(0.001, pop(clamp(made * 1.2))));

      /* 6 apart, then together */
      const shut = S.reduced ? 0.35 : S.run(6, 0.3, 0.85);
      const gap = lerp(1.0, 0.012, shut);
      sheets.forEach((s, i) => {
        s.g.position.set(0, 2.6, (i - 3) * gap);
        s.tag.visible = shut < 0.6;
        s.tag.scale.setScalar(Math.max(0.001, 1 - smooth(0.3, 0.6, shut)));
      });

      /* where the actor is in all this */
      const spot = [[0, 0.12, 0.2, 1], [0, 0.25, 0, 1], [0, 0.35, 0.1, 0.93], [0, 0.4, 0.1, 0.8], [0, 0, 0, 0.75], [0, 0, 0, 0.75], [0.1, 1.02, gap + 0.004, 0.68]];
      const a = spot[S.i];
      const b = spot[Math.min(6, S.i + 1)];
      const e = S.e;
      const hidden = S.i === 3 || S.i === 4 || S.i === 5;
      const drop = S.i === 2 ? e * -8 : hidden ? (S.i === 5 ? (1 - e) * -8 : -8) : 0;
      run.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e) + drop, lerp(a[2], b[2], e));
      run.scale.set(lerp(a[3], b[3], e), lerp(a[3], b[3], e), lerp(1, 0.05, inComp * shut) * lerp(a[3], b[3], e));
      run.children.forEach((c) => c.children.forEach((m) => { m.renderOrder = inComp > 0.5 ? 4 : 0; }));

      lamp.position.set(near[0] > 0.5 ? 2.6 : 0, 3.6, 2.6);
      lamp.intensity = near[0] * 10 + near[1] * 14 + near[5] * 26;
    },
  };
}
