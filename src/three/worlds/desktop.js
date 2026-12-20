// A shop counter: it comes out of a box, scans, prints, survives a cut cable and locks with a
// key. The bill on every surface is the one in textures.js: INV-1042, Rs. 4,790.
import * as THREE from 'three';
import * as T from '../textures';
import { at, picture, plate, printed, rbox } from '../models';
import { along, card, clamp, hash, label, lerp, makeSparks, pop, smooth, v3, words } from '../kit';

const TOP = 0.36; // the counter's surface
const ITEMS = [['Basmati rice 5 kg', '2,450'], ['Cooking oil 3 L', '1,980'], ['Sugar 2 kg', '360']];
const SW = 4.9;
const SH = 3.0;

const till = (ctx, w, h) => {
  ctx.fillStyle = '#e8e0ef';
  ctx.fillRect(0, 0, w, h);
  T.box(ctx, 0, 0, w, h * 0.13, 0, '#ffffff');
  T.text(ctx, 'OsaTech', w * 0.03, h * 0.088, { size: h * 0.055, weight: 800, color: T.PLUM });
  ['Sell', 'Stock', 'Khata', 'Reports'].forEach((t, i) => T.text(ctx, t, w * (0.3 + i * 0.11), h * 0.085, { size: h * 0.042, weight: i ? 500 : 700 }));
  T.box(ctx, w * 0.03, h * 0.18, w * 0.56, h * 0.76, 18, '#ffffff');
  T.text(ctx, 'Current sale', w * 0.055, h * 0.26, { size: h * 0.05, weight: 700 });
  T.text(ctx, 'INV-1042', w * 0.565, h * 0.26, { size: h * 0.042, align: 'right', color: '#6a5671' });
  T.box(ctx, w * 0.62, h * 0.18, w * 0.35, h * 0.4, 18, T.PLUM);
  T.text(ctx, 'Total', w * 0.65, h * 0.27, { size: h * 0.05, color: '#fff' });
  T.box(ctx, w * 0.62, h * 0.64, w * 0.35, h * 0.14, 18, T.YELLOW);
  T.text(ctx, 'Complete sale', w * 0.795, h * 0.73, { size: h * 0.052, weight: 700, align: 'center' });
  T.box(ctx, w * 0.62, h * 0.82, w * 0.35, h * 0.12, 18, '#ffffff');
  T.text(ctx, 'Hold bill', w * 0.795, h * 0.9, { size: h * 0.045, weight: 600, align: 'center' });
};

const PAPER = 2.9;
const receipt = (ctx, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const s = w * 0.072;
  T.text(ctx, 'Al-Madina Store', w / 2, w * 0.2, { size: s * 1.3, weight: 800, align: 'center' });
  T.text(ctx, 'INV-1042', w / 2, w * 0.34, { size: s, align: 'center' });
  const rule = (y) => { for (let x = w * 0.08; x < w * 0.9; x += 14) ctx.fillRect(x, y, 8, 3); };
  ctx.fillStyle = T.INK;
  rule(w * 0.43);
  ITEMS.forEach(([n, p], i) => { const y = w * (0.6 + i * 0.16); T.text(ctx, n, w * 0.08, y, { size: s }); T.text(ctx, p, w * 0.92, y, { size: s, weight: 700, align: 'right' }); });
  rule(w * 1.02);
  T.text(ctx, 'Total', w * 0.08, w * 1.22, { size: s * 1.3, weight: 700 });
  T.text(ctx, 'Rs. 4,790', w * 0.92, w * 1.22, { size: s * 1.3, weight: 700, align: 'right' });
  T.text(ctx, 'Paid in cash', w * 0.08, w * 1.4, { size: s });
  ctx.fillStyle = T.INK;
  for (let x = w * 0.14, i = 0; x < w * 0.86; i++) { const b = 3 + Math.floor(hash(i) * 4) * 3; ctx.fillRect(x, w * 1.62, b, w * 0.36); x += b + 4 + Math.floor(hash(i + 70) * 3) * 3; }
  T.text(ctx, 'Thank you', w / 2, w * 2.2, { size: s * 1.2, weight: 700, align: 'center' });
};

export default async function build({ M, set, lamp, breath }) {
  const shop = new THREE.Group();
  set.add(shop);
  /* every piece knows its place, so it can go into the box and come out of it */
  const pieces = [];
  const piece = (x, y, z, turn = 0) => {
    const g = new THREE.Group();
    shop.add(g);
    pieces.push({ g, x, y, z, turn, i: pieces.length });
    return g;
  };
  const counter = plate(11.4, 4.8, TOP, 0.4, M.shell);
  shop.add(counter);

  const monitor = piece(-0.9, TOP, -0.9);
  monitor.add(plate(2.0, 1.3, 0.1, 0.25, M.graphite), at(rbox(0.42, 1.2, 0.2, 0.08, M.graphite), 0, 0.6, -0.1));
  const head = at(new THREE.Group(), 0, 2.4, 0.1);
  head.rotation.x = -0.07;
  head.add(rbox(SW + 0.26, SH + 0.26, 0.2, 0.09, M.graphite), at(picture(SW + 0.12, SH + 0.12, 0.08, M.black), 0, 0, 0.103), at(picture(SW, SH, 0.04, printed(T.panel(SW, SH, till, 240))), 0, 0, 0.108));
  monitor.add(head);
  const lines = ITEMS.map(([n, p]) => {
    const g = card(2.56, 0.42, M.shell, (ctx, w, h) => { ctx.fillStyle = '#f2edf6'; ctx.fillRect(0, 0, w, h); T.text(ctx, n, w * 0.04, h * 0.63, { size: h * 0.36, weight: 600 }); T.text(ctx, p, w * 0.96, h * 0.63, { size: h * 0.38, weight: 700, align: 'right' }); }, { d: 0.06, k: 260 });
    head.add(g);
    return g;
  });
  const sums = ['0', '2,450', '4,430', '4,790'].map((s) => {
    const w = words(`Rs. ${s}`, 1.6, 0.62, { size: 92, align: 'left' });
    head.add(at(w, 1.48, 0.16, 0.13));
    return w;
  });
  await breath();

  const printer = piece(3.0, TOP, -0.75, -0.12);
  printer.add(at(rbox(1.5, 1.1, 1.5, 0.14, M.graphite), 0, 0.55, 0), at(rbox(1.2, 0.12, 0.2, 0.03, M.black), 0, 1.08, 0.12), at(rbox(1.5, 0.14, 0.04, 0.02, M.yellow), 0, 0.28, 0.75));
  const paperGeo = new THREE.PlaneGeometry(1, 1, 1, 46);
  const paper = new THREE.Mesh(paperGeo, new THREE.MeshStandardMaterial({ map: T.panel(1.05, PAPER, receipt, 300), side: THREE.DoubleSide, roughness: 0.8 }));
  printer.add(at(paper, 0, 1.1, 0.12));
  let fed = -1;
  function feed(len) {
    if (Math.abs(len - fed) < 0.002) return;
    fed = len;
    const p = paperGeo.attributes.position;
    const uv = paperGeo.attributes.uv;
    let y = 0;
    let z = 0;
    let a = 0.04; // the paper leans forward more the further it is from the slot
    const n = p.count / 2 - 1;
    const ds = len / n;
    for (let k = 0; k <= n; k++) {
      [0, 1].forEach((s) => { const v = k * 2 + s; p.setXYZ(v, (s - 0.5) * 1.05, y, z); uv.setXY(v, s, 1 - (len - k * ds) / PAPER); });
      a += ds * (0.12 + 0.62 * Math.max(0, k * ds - 0.9));
      y += Math.cos(a) * ds;
      z += Math.sin(a) * ds;
    }
    p.needsUpdate = true;
    uv.needsUpdate = true;
    paperGeo.computeVertexNormals();
  }
  feed(0.3);

  const drawer = piece(3.0, 0, 0.7, 0);
  drawer.add(at(rbox(2.2, 0.62, 0.12, 0.05, M.plum), 0, 0.68, 0.98));
  const tray = new THREE.Group();
  tray.add(at(plate(2.04, 1.6, 0.06, 0.06, M.night), 0, 0.42, 0.1), at(rbox(2.2, 0.56, 0.1, 0.04, M.plum), 0, 0.64, 0.92));
  [-0.66, 0, 0.66].forEach((x, i) => {
    for (let k = 0; k < 4; k++) tray.add(at(plate(0.54, 0.78, 0.035, 0.03, [M.green, M.lavender, M.crimson][i]), x, 0.49 + k * 0.04, -0.22));
    const coin = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24);
    for (let k = 0; k < 4; k++) tray.add(at(new THREE.Mesh(coin, M.yellow), x + (hash(i * 9 + k) - 0.5) * 0.14, 0.52 + k * 0.055, 0.5));
  });
  drawer.add(tray);
  drawer.children[0].visible = false;

  const scanner = piece(-4.35, TOP, 0.2, 0.5);
  const beamEnd = new THREE.Group();
  scanner.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 36), M.graphite), 0, 0.06, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 16), M.steel), 0, 0.8, 0));
  beamEnd.add(rbox(0.6, 0.36, 0.86, 0.12, M.yellow), at(rbox(0.46, 0.2, 0.05, 0.02, M.black), 0, 0, 0.43));
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), new THREE.MeshBasicMaterial({ color: '#ff2b4e', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false }));
  beam.geometry.translate(0, -0.85, 0);
  const bp = beam.geometry.attributes.position;
  for (let i = 0; i < bp.count; i++) if (bp.getY(i) > -0.1) bp.setX(i, bp.getX(i) * 0.25);
  beam.rotation.x = -Math.PI / 2 + 0.1;
  beamEnd.add(at(beam, 0, 0, 0.46));
  beamEnd.rotation.x = 0.62;
  scanner.add(at(beamEnd, 0, 1.62, 0.1));
  const goods = [[0.95, 1.25, 0.5, M.lavender, '#cdb8e8'], [0.75, 1.15, 0.75, M.yellow, '#ffd21f'], [0.85, 0.75, 0.6, M.crimson, '#d41243']].map(([w, h, d, mat, bg], i) => {
    const g = new THREE.Group();
    g.add(at(rbox(w, h, d, 0.1, mat), 0, h / 2, 0));
    const ink = i === 2 ? '#ffffff' : T.INK;
    g.add(at(picture(w * 0.84, h * 0.8, 0.06, printed(T.panel(w * 0.84, h * 0.8, (ctx, cw, ch) => {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
      const [a, ...b] = ITEMS[i][0].split(' ');
      T.text(ctx, a, cw / 2, ch * 0.24, { size: cw * 0.17, weight: 800, color: ink, align: 'center' });
      T.text(ctx, b.join(' '), cw / 2, ch * 0.4, { size: cw * 0.14, weight: 600, color: ink, align: 'center' });
      T.box(ctx, cw * 0.16, ch * 0.54, cw * 0.68, ch * 0.34, 6, '#fff');
      ctx.fillStyle = T.INK;
      for (let x = cw * 0.22, k = 0; x < cw * 0.76; k++) { const s = 2 + Math.floor(hash(k + i * 40) * 3) * 2; ctx.fillRect(x, ch * 0.59, s, ch * 0.24); x += s + 3 + Math.floor(hash(k + 200) * 2) * 3; }
    }, 260))), 0, h / 2, d / 2 + 0.005));
    shop.add(g);
    return g;
  });
  await breath();

  /* the box it all arrives in */
  const box = new THREE.Group();
  set.add(box);
  const bw = 3.6;
  const bh = 2.3;
  const bd = 2.8;
  box.add(at(rbox(bw, 0.08, bd, 0.03, M.carton), 0, 0.04, 0), at(rbox(bw, bh, 0.08, 0.03, M.carton), 0, bh / 2, bd / 2), at(rbox(bw, bh, 0.08, 0.03, M.carton), 0, bh / 2, -bd / 2), at(rbox(0.08, bh, bd, 0.03, M.carton), -bw / 2, bh / 2, 0), at(rbox(0.08, bh, bd, 0.03, M.carton), bw / 2, bh / 2, 0));
  box.add(at(words('OsaTech Setup', 2.9, 0.6, { color: T.INK, size: 120, wide: true }), 0, bh * 0.56, bd / 2 + 0.05), at(words('Windows 10 and 11', 2.9, 0.4, { color: T.INK, size: 56 }), 0, bh * 0.32, bd / 2 + 0.05));
  const flaps = [1, -1].map((s) => {
    const hinge = at(new THREE.Group(), 0, bh, (s * bd) / 2);
    hinge.add(at(rbox(bw, 0.06, bd / 2, 0.025, M.carton), 0, 0, (-s * bd) / 4));
    box.add(hinge);
    return { hinge, s };
  });
  const inside = v3(0, 1.0, 1.0);

  /* the line to the cloud, which comes apart in the middle */
  const cloud = new THREE.Group();
  [0, 1, 2].forEach((i) => cloud.add(at(rbox(2.0, 0.52, 1.4, 0.1, M.shell), 0, i * 0.6, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false })), 0.75, i * 0.6, 0.71)));
  cloud.add(at(words('Cloud', 1.2, 0.36, { color: T.INK, size: 78, wide: true, align: 'left' }), -0.2, 1.2, 0.71));
  set.add(cloud);
  const A = v3(1.6, TOP + 0.5, -1.4);
  const mid = v3(3.6, 3.3, -1.6);
  const B = v3(4.6, 4.9, -1.5);
  const tube = (pts) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 12), M.lavender); const g = new THREE.Group(); g.add(m); set.add(g); return g; };
  const low = tube([A, v3(2.5, 1.5, -1.9), v3(3.3, 2.4, -1.8), mid]);
  const high = tube([mid, v3(3.9, 4.0, -1.5), B]);
  const plugA = rbox(0.26, 0.4, 0.26, 0.06, M.yellow);
  const plugB = rbox(0.3, 0.4, 0.3, 0.06, M.yellow);
  low.add(at(plugA, mid.x, mid.y - 0.1, mid.z));
  high.add(at(plugB, mid.x, mid.y + 0.26, mid.z));
  const waiting = Array.from({ length: 5 }, (_, i) => {
    const g = card(1.9, 0.44, M.yellow, label(`INV-${1043 + i}`, '', { bg: '#ffd21f', size: 0.42 }), { d: 0.1 });
    set.add(g);
    return g;
  });
  const route = [v3(0, 1.4, 1.4), A, v3(2.5, 1.5, -1.9), v3(3.3, 2.4, -1.8), mid, v3(3.9, 4.0, -1.5), B];
  const sparks = makeSparks(36);
  set.add(sparks.points);
  await breath();

  /* the licence: a key, the lock it fits, and a copy of the records sliding out to keep */
  const vault = new THREE.Group();
  set.add(vault);
  const block = at(rbox(4.4, 3.4, 1.5, 0.26, M.shell), -0.2, 1.9, 0);
  const plateFace = at(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 56), M.steel), -1.1, 1.9, 0.78);
  plateFace.rotation.x = Math.PI / 2;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false }));
  vault.add(block, plateFace, at(rbox(0.2, 0.5, 0.05, 0.02, M.black), -1.1, 1.9, 0.87), at(led, 1.5, 3.1, 0.78), at(words('This computer', 2.2, 0.34, { color: T.INK, size: 64, align: 'left' }), 0.0, 3.1, 0.76));
  const gold = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.17, 20, 48), M.yellow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.1, 24), M.yellow);
  shaft.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 2;
  gold.add(at(bow, 0, 0, 1.95), at(shaft, 0, 0, 0.5), at(rbox(0.12, 0.42, 0.2, 0.03, M.yellow), 0, -0.2, -0.35), at(rbox(0.12, 0.32, 0.16, 0.03, M.yellow), 0, -0.16, -0.05));
  vault.add(gold);
  const copy = card(1.7, 1.5, M.green, (ctx, w, h) => { ctx.fillStyle = '#0d7474'; ctx.fillRect(0, 0, w, h); T.text(ctx, 'Backup', w * 0.1, h * 0.28, { size: h * 0.17, weight: 800, color: '#fff' }); T.text(ctx, 'Sales, stock,', w * 0.1, h * 0.62, { size: h * 0.12, color: '#fff' }); T.text(ctx, 'customers', w * 0.1, h * 0.79, { size: h * 0.12, color: '#fff' }); }, { d: 0.3, r: 0.1 });
  vault.add(copy);
  vault.add(at(rbox(1.95, 1.75, 0.08, 0.03, M.black), 0.85, 1.65, 0.74));
  const wait = new THREE.Color('#ffd21f');
  const pass = new THREE.Color('#1fd1a5');
  const p = v3();
  /* how much of the counter each stop needs, and which pieces it can do without */
  const spans = [[-5.7, 5.7], [-5.7, 5.7], [-5.6, 2.1], [1.2, 4.9], [-3.9, 5.0], [-3.9, 5.0]];
  const spare = [[], [], [printer, drawer], [monitor, scanner], [scanner], [scanner]];

  return {
    shots: [
      { az: -26, el: 15, w: 12.0, h: 6.2, at: [0, 2.0, 0], turn: 10 },
      { az: 22, el: 18, w: 10.6, h: 6.8, at: [0, 2.0, 0.2], turn: -10 },
      { az: -20, el: 15, w: 8.6, h: 5.8, at: [-1.75, 1.95, 0.2], turn: 10 },
      { az: -18, el: 17, w: 5.8, h: 5.9, at: [3.0, 2.0, 0.3], turn: 14 },
      { az: -10, el: 11, w: 10.4, h: 7.6, at: [1.2, 2.9, 0], turn: -10, night: 0.85 },
      { az: 30, el: 12, w: 7.2, h: 6.0, at: [0, 1.9, 0.5], turn: -14, night: 0.3 },
    ],
    pose(S) {
      const idle = S.reduced ? 0 : 1;
      const gone = S.reached(5);
      shop.visible = gone < 0.99;
      shop.position.y = -gone * 9;

      /* into the box on the way to stop 1, out of it while that stop plays */
      const boxed = S.near(1);
      const out = S.run(1, 0.22, 0.95);
      pieces.forEach((c) => {
        const n = c.i / pieces.length;
        const away = S.i === 0 ? smooth(n * 0.4, n * 0.4 + 0.5, S.e) : S.i === 1 ? 1 - pop(clamp(out * 1.9 - n * 0.9)) : 0;
        const idleHere = lerp(spare[S.i].includes(c.g) ? 1 : 0, spare[Math.min(5, S.i + 1)].includes(c.g) ? 1 : 0, S.e);
        c.g.position.set(lerp(c.x, inside.x, away), lerp(c.y, inside.y, away) - idleHere * 5 + Math.sin(Math.PI * clamp(away)) * 2.6, lerp(c.z, inside.z, away));
        c.g.rotation.y = c.turn + away * 2.4;
        c.g.scale.setScalar(Math.max(0.001, lerp(1, 0.1, away) * (1 - idleHere)));
        c.g.visible = away < 0.985 && idleHere < 0.985;
      });
      const [left, right] = [0, 1].map((k) => lerp(spans[S.i][k], spans[Math.min(5, S.i + 1)][k], S.e));
      counter.scale.x = (right - left) / 11.4;
      counter.position.x = (left + right) / 2;
      counter.position.y = -boxed * (1 - out) * 1.2;
      box.visible = boxed > 0.02 && S.i <= 1;
      box.position.set(0, lerp(-3.2, TOP, boxed) - (S.i === 1 ? S.run(1, 0.82, 1) * 3.6 : 0), 1.0);
      flaps.forEach((f) => { f.hinge.rotation.x = f.s * S.run(1, 0.06, 0.24) * 2.1; });

      /* scan: goods slide under the beam, and each one lands on the bill */
      const scanning = S.near(2);
      const run = S.i < 2 ? (S.i === 0 ? 1 : 0) : S.i === 2 ? (S.reduced ? 1 : S.hold / 0.86) : 1;
      let count = 0;
      goods.forEach((g, i) => {
        const t = run * 3.3 - i;
        const there = Math.max(scanning, S.near(0));
        g.visible = there > 0.02;
        const x = S.i === 0 || (S.i === 1 && S.e < 0.01) ? -3.1 + i * 1.15 : lerp(-6.6, -1.0 + i * 0.2, smooth(0, 1, t * 0.72));
        g.position.set(x - (S.i === 0 ? S.e * 8 : 0), TOP + Math.sin(Math.PI * clamp(t * 0.72)) * 0.25, 1.15 + i * 0.12 + (S.i >= 2 ? smooth(0.75, 1.4, t) * 0.5 : 0));
        g.rotation.y = (S.i === 0 ? -0.2 + i * 0.2 : lerp(0.9, 0.1, smooth(0, 1, t)));
        g.scale.setScalar(Math.max(0.001, there));
        if (t > 0.72) count = i + 1;
        const on = S.i === 0 ? 1 : pop(clamp((t - 0.7) * 3.2));
        lines[i].visible = on > 0.01;
        lines[i].position.set(-0.93, 0.48 - i * 0.5, 0.15 + (1 - on) * 1.6 + scanning * 0.14);
        lines[i].scale.setScalar(Math.max(0.001, on));
      });
      if (S.i === 0) count = 3;
      sums.forEach((w, i) => { w.visible = i === count; });
      const hit = S.reduced ? 0.5 : Math.max(0, Math.cos((run * 3.3 - 0.62) * Math.PI * 2)) ** 4;
      beam.visible = scanning > 0.1 || S.i === 0;
      beam.material.opacity = 0.22 + hit * 0.5 * scanning;

      /* print, and the drawer */
      const print = S.i < 3 ? 0 : S.run(3, 0.06, 0.66);
      feed(S.i === 0 ? 1.5 : lerp(0.3, PAPER, print * (1 - S.reached(4))));
      const till2 = S.i < 3 ? 0 : S.run(3, 0.5, 0.78) * (1 - S.reached(4));
      tray.position.z = till2 * 1.15;

      /* the cut */
      const off = S.near(4);
      const cut = S.i !== 4 ? 0 : smooth(0.1, 0.18, S.hold) * (1 - smooth(0.6, 0.7, S.hold));
      const line = S.i === 4 ? off : S.reached(4) * (1 - gone);
      [cloud, low, high].forEach((g) => { g.visible = line > 0.02; });
      cloud.position.set(4.9, lerp(10, 4.9, line) + Math.sin(S.t * 0.8) * 0.06 * idle, -1.5);
      high.position.set(cut * 0.35, lerp(5, 0, line) + cut * 0.5, 0);
      low.position.y = lerp(-5, 0, line);
      low.rotation.z = -cut * 0.1;
      waiting.forEach((g, i) => {
        const born = S.i < 4 ? 0 : S.i > 4 ? 1 : S.reduced ? 1 : pop(clamp((S.hold - 0.16 - i * 0.075) / 0.07));
        const sent = S.i < 4 ? 0 : S.i > 4 ? 1 : S.reduced ? 0 : clamp((S.hold - 0.7 - i * 0.04) / 0.16);
        g.visible = off > 0.02 && born > 0.01 && sent < 0.99;
        if (sent > 0) along(route, smooth(0, 1, sent), p); else p.set(0.6, 0, 1.4);
        g.position.set(p.x, sent > 0 ? p.y + (1 - sent) * i * 0.5 * (1 - sent) : TOP + 0.3 + i * 0.5 + (1 - born) * 1.2, p.z);
        g.scale.setScalar(Math.max(0.001, born * (1 - smooth(0.1, 0.9, sent) * 0.65)));
        g.rotation.y = -0.1;
      });
      const flow = off * (1 - cut) * idle;
      sparks.points.visible = off > 0.02 && idle > 0;
      for (let i = 0; i < sparks.count; i++) {
        if (cut > 0.05 && i < 12) { // the loose end
          const t = (S.t * 1.8 + hash(i)) % 1;
          p.set(mid.x + (hash(i + 3) - 0.5) * 1.6 * t, mid.y + 0.1 + t * 0.7 - t * t * 1.9, mid.z + (hash(i + 5) - 0.5) * t);
          sparks.set(i, p, 0.2 * cut * (1 - t));
        } else {
          const t = (S.t * 0.28 + i / sparks.count) % 1;
          along(route, 0.2 + t * 0.8, p);
          sparks.set(i, p, 0.3 * flow * Math.sin(Math.PI * t));
        }
      }
      sparks.flush();

      vault.visible = gone > 0.01;
      vault.position.y = lerp(-6, 0, pop(gone));
      const into = S.run(5, 0.04, 0.34);
      const turn = S.run(5, 0.36, 0.52);
      gold.position.set(-1.1, 1.9, lerp(2.9, 0.75, into));
      gold.rotation.z = turn * Math.PI * 0.5 + (1 - into) * Math.sin(S.t * 1.2) * 0.12 * idle;
      plateFace.rotation.y = turn * Math.PI * 0.5;
      led.material.color.lerpColors(wait, pass, S.run(5, 0.5, 0.56));
      copy.position.set(0.85, 1.65, lerp(0.5, 1.85, S.run(5, 0.6, 0.86)));

      lamp.position.set(2, 4, 2.5);
      lamp.intensity = off * 30 + gone * 18;
    },
  };
}
