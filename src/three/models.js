// The machine, modelled in code: four layers that stack into one computer, the devices it
// becomes, and the deck of project screens. y is up; each layer is built around its own origin
// with its underside at y = 0. Every build* returns a group plus the parts that move.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures';

export const W = 6.4;
export const D = 4.2;

export function makeMaterials() {
  const std = (color, roughness, extra) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, ...extra });
  return {
    shell: std('#f5f1f8', 0.34, { clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    shellDim: std('#d9cfe2', 0.5),
    board: std('#2a0f32', 0.55, { clearcoat: 0.3, clearcoatRoughness: 0.5, envMapIntensity: 0.45 }),
    black: std('#120617', 0.2, { clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.5 }),
    graphite: std('#33203a', 0.5, { clearcoat: 0.3, clearcoatRoughness: 0.5, envMapIntensity: 0.55 }),
    steel: std('#d4ccd9', 0.26, { metalness: 0.95 }),
    copper: std('#e8a06a', 0.3, { metalness: 0.9 }),
    yellow: std('#ffd21f', 0.38, { clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    plum: std('#7d1773', 0.36, { clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    teal: std('#0d7474', 0.4, { clearcoat: 0.4 }),
    card: std('#ffffff', 0.7),
  };
}

export const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const rbox = (w, h, d, r, mat) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
export const printed = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
export const inked = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });

export function roundedShape(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Plate lying flat, rounded in plan with a softened edge. Underside at y = 0. */
export function plate(w, d, h, r, mat) {
  const b = Math.min(0.035, h / 4);
  const s = roundedShape(w - b * 2, d - b * 2, r);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return new THREE.Mesh(g, mat);
}

/** Flat picture with rounded corners, facing +z. */
export function picture(w, h, r, mat) {
  const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 8);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return new THREE.Mesh(g, mat);
}
/** The same picture lying face up. */
export function lying(w, d, r, mat) {
  const m = picture(w, d, r, mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}
/** A word printed on a layer's front edge. */
function edgeLabel(str, y, z, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.26), inked(T.decal(2.6, 0.26, str, { color, size: 58, align: 'left', wide: true })));
  return at(m, -W / 2 + 1.72, y, z + 0.004);
}

/* ── 1. Interface ────────────────────────────────────────────────────────── */

export function buildInterface(M) {
  const group = new THREE.Group();
  group.add(plate(W, D, 0.26, 0.34, M.shell));
  group.add(at(lying(W - 0.2, D - 0.2, 0.26, M.black), 0, 0.262, 0));
  const sw = W - 0.36;
  const sd = D - 0.36;
  group.add(at(lying(sw, sd, 0.18, printed(T.screenBase(sw, sd))), 0, 0.266, 0));
  group.add(edgeLabel('Interface', 0.13, D / 2, '#210b27'));

  // the parts of the screen that lift away from it: [w, d, x, z, texture, lift]
  const parts = [];
  const part = (w, d, x, z, map, lift, side = M.shell) => {
    const g = new THREE.Group();
    g.add(plate(w, d, 0.07, 0.09, side));
    g.add(at(lying(w - 0.02, d - 0.02, 0.085, printed(map)), 0, 0.072, 0));
    at(g, x, 0.27, z);
    group.add(g);
    parts.push({ g, lift, y: 0.27 });
    return g;
  };
  part(3.36, 1.78, -1.16, -0.42, T.billCard(3.36, 1.78), 0.34);
  const chart = part(3.36, 1.16, -1.16, 1.16, T.chartCard(3.36, 1.16), 0.28);
  part(2.1, 0.78, 1.7, -0.92, T.customerCard(2.1, 0.78), 0.34);
  part(2.1, 1.0, 1.7, 0.08, T.totalCard(2.1, 1.0), 0.6, M.plum);
  const button = part(2.1, 0.78, 1.7, 1.35, T.buttonCard(2.1, 0.78), 0.9, M.yellow);

  // the week's takings, as real bars standing on the card
  const bars = [0.3, 0.46, 0.38, 0.62, 0.5, 0.8, 1].map((v, i, all) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.2, 1, 0.2, 3, 0.03), i === all.length - 1 ? M.yellow : M.plum);
    chart.add(at(b, -1.2 + i * 0.4, 0.07, 0.16));
    b.userData.v = v;
    return b;
  });
  return { group, parts, bars, button };
}

/* ── 2. API ──────────────────────────────────────────────────────────────── */

/** Which chips the sale passes through: in at Sales, out past Roles. */
export const LANE_IN = 5;
export const LANE_OUT = 1;
const CHIPS = [
  { name: 'Sign-in', x: -2.25, z: -1.12, w: 1.2, d: 0.72 },
  { name: 'Roles', x: -2.25, z: 0.05, w: 1.2, d: 0.72 },
  { name: 'Rate limit', x: -2.25, z: 1.2, w: 1.2, d: 0.72 },
  { name: 'Licences', x: 2.25, z: -1.12, w: 1.2, d: 0.72 },
  { name: 'Stock', x: 2.25, z: 0.05, w: 1.2, d: 0.72 },
  { name: 'Sales', x: 2.25, z: 1.2, w: 1.2, d: 0.72 },
];

export function buildApi(M) {
  const group = new THREE.Group();
  group.add(plate(W, D, 0.24, 0.34, M.board));
  group.add(edgeLabel('API', 0.12, D / 2, '#ffffff'));
  const top = 0.24;

  const cpu = new THREE.Group();
  cpu.add(plate(1.66, 1.66, 0.1, 0.1, M.steel));
  cpu.add(at(plate(1.34, 1.34, 0.16, 0.1, M.yellow), 0, 0.08, 0));
  cpu.add(at(lying(1.3, 1.3, 0.08, inked(T.decal(1.3, 1.3, 'API', { sub: 'Node.js', color: '#210b27', size: 128, wide: true }))), 0, 0.245, 0));
  group.add(at(cpu, 0, top, 0));

  const pins = [];
  const segs = [];
  const lanes = [];
  CHIPS.forEach((c) => {
    group.add(at(plate(c.w, c.d, 0.16, 0.06, M.black), c.x, top, c.z));
    group.add(at(lying(c.w - 0.06, c.d - 0.1, 0.02, inked(T.decal(c.w - 0.06, c.d - 0.1, c.name, { size: 62 }))), c.x, top + 0.165, c.z));
    for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => pins.push([c.x - 0.45 + i * 0.15, top + 0.04, c.z + s * (c.d / 2 + 0.035)]));
    // five parallel traces from the chip to the processor, with a 45° bend
    const dir = Math.sign(-c.x);
    for (let i = -2; i <= 2; i++) {
      const z0 = c.z + i * 0.1;
      const z1 = (c.z === 0.05 ? 0 : Math.sign(c.z) * 0.52) + i * 0.065;
      const x0 = c.x + dir * c.w / 2;
      const x1 = -dir * 0.83;
      const bend = Math.abs(z1 - z0);
      const mid = x0 + dir * (Math.abs(x1 - x0) - bend) * (0.32 + (2 + i * Math.sign(c.z || 1)) * 0.09);
      const pts = [[x0, z0], [mid, z0], [mid + dir * bend, z1], [x1, z1]];
      for (let k = 0; k < 3; k++) segs.push([pts[k], pts[k + 1]]);
      if (i === 0) lanes.push(pts.map(([x, z]) => new THREE.Vector3(x, top + 0.05, z)));
    }
  });

  const dummy = new THREE.Object3D();
  const many = (geo, mat, list, place) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((v, i) => { dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); place(v); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    group.add(m);
  };
  many(new THREE.BoxGeometry(1, 0.016, 0.032), M.copper, segs, ([a, b]) => {
    dummy.position.set((a[0] + b[0]) / 2, top + 0.004, (a[1] + b[1]) / 2);
    dummy.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    dummy.scale.x = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03;
  });
  many(new THREE.BoxGeometry(0.06, 0.07, 0.1), M.steel, pins, (p) => dummy.position.set(...p));
  // small parts fore and aft of the processor
  const bits = [];
  for (let i = 0; i < 9; i++) [-1, 1].forEach((s) => bits.push([-0.96 + i * 0.24, top + 0.05, s * 1.62]));
  many(new RoundedBoxGeometry(0.12, 0.1, 0.2, 2, 0.02), M.shellDim, bits, (p) => dummy.position.set(...p));
  [[-0.7, -1.28], [-0.3, -1.28], [0.3, -1.28], [0.7, -1.28]].forEach(([x, z]) => {
    group.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 28), M.plum), x, top + 0.15, z));
    group.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 28), M.steel), x, top + 0.305, z));
  });
  return { group, lanes, cpu };
}

/* ── 3. Database ─────────────────────────────────────────────────────────── */

const TRAYS = ['sales', 'customers', 'stock'];
export const CARDS = 24;
export const RECORD_ROW = 14;

export function buildDatabase(M) {
  const group = new THREE.Group();
  group.add(plate(W, D, 0.24, 0.34, M.shell));
  group.add(edgeLabel('Database', 0.12, D / 2, '#210b27'));
  const tw = 1.86;
  const td = 3.5;
  const xs = [-2, 0, 2];
  xs.forEach((x, i) => {
    const wall = new THREE.Group();
    wall.add(at(rbox(0.05, 0.5, td, 0.02, M.teal), -tw / 2, 0.47, 0));
    wall.add(at(rbox(0.05, 0.5, td, 0.02, M.teal), tw / 2, 0.47, 0));
    wall.add(at(rbox(tw + 0.05, 0.5, 0.05, 0.02, M.teal), 0, 0.47, -td / 2));
    wall.add(at(rbox(tw + 0.05, 0.5, 0.06, 0.02, M.teal), 0, 0.47, td / 2));
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), inked(T.decal(1.5, 0.34, TRAYS[i], { size: 70 })));
    wall.add(at(label, 0, 0.47, td / 2 + 0.034));
    group.add(at(wall, x, 0, 0));
  });

  const cards = new THREE.InstancedMesh(new RoundedBoxGeometry(1.66, 0.68, 0.045, 2, 0.02), M.card, CARDS * 3);
  const tint = new THREE.Color();
  const shades = ['#ffffff', '#eadff3', '#d5c4e4', '#f6f0fa', '#bfa8d6'];
  for (let i = 0; i < CARDS * 3; i++) cards.setColorAt(i, tint.set(shades[(i * 7 + (i >> 2)) % shades.length]));
  cards.frustumCulled = false;
  group.add(cards);

  // the sale, filed as one yellow card
  const record = new THREE.Group();
  record.add(rbox(1.66, 0.94, 0.05, 0.02, M.yellow));
  record.add(at(picture(1.62, 0.9, 0.02, printed(T.recordCard(1.62, 0.9))), 0, 0, 0.027));
  group.add(record);

  const dummy = new THREE.Object3D();
  const rowZ = (r) => td / 2 - 0.2 - (r * (td - 0.4)) / (CARDS - 1);
  /** `open` 0..1 parts the cards and lifts the record; `t` is a clock for the ripple. */
  function pose(open, t, ripple) {
    for (let i = 0; i < CARDS * 3; i++) {
      const tray = (i / CARDS) | 0;
      const r = i % CARDS;
      const gap = tray === 0 ? r - RECORD_ROW : 99;
      const wave = ripple * Math.max(0, Math.sin(t * 1.3 - r * 0.32 - tray * 1.1)) ** 6;
      // rows in front of the record lean towards the viewer to show it
      const part = tray === 0 && gap < 0 ? open * Math.max(0, 1 + gap / 9) : 0;
      dummy.position.set(xs[tray], 0.6 + wave * 0.1, rowZ(r));
      dummy.rotation.set(-0.2 + wave * 0.14 + part * 0.85, 0, 0);
      dummy.updateMatrix();
      cards.setMatrixAt(i, dummy.matrix);
    }
    cards.instanceMatrix.needsUpdate = true;
    record.position.set(xs[0], 0.6 + open * 0.95, rowZ(RECORD_ROW) + 0.07 + open * 0.1);
    record.rotation.x = -0.2 - open * 0.1;
    record.scale.setScalar(1 + open * 0.28);
  }
  pose(0, 0, 0);
  return { group, pose, record, recordAt: new THREE.Vector3(xs[0], 0.95, rowZ(RECORD_ROW)) };
}

/* ── 4. Chassis ──────────────────────────────────────────────────────────── */

export function buildChassis(M) {
  const group = new THREE.Group();
  group.add(plate(W, D, 0.42, 0.34, M.graphite));
  group.add(at(plate(W - 0.5, D - 0.5, 0.05, 0.2, M.black), 0, 0.4, 0));
  const name = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.26), inked(T.decal(2.6, 0.26, 'Munib Ahmad', { size: 58, align: 'left', wide: true })));
  group.add(at(name, -W / 2 + 1.72, 0.21, D / 2 + 0.004));
  [0.7, 1.05, 1.4].forEach((x) => group.add(at(rbox(0.24, 0.1, 0.03, 0.012, M.black), x, 0.21, D / 2)));
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 12), new THREE.MeshBasicMaterial({ color: '#ffd21f', toneMapped: false }));
  group.add(at(led, 2.6, 0.21, D / 2));
  // the two sides are vented
  const vents = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.2, 0.05), M.black, 44);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 44; i++) {
    dummy.position.set(i < 22 ? W / 2 : -W / 2, 0.21, -1.5 + (i % 22) * 0.143);
    dummy.updateMatrix();
    vents.setMatrixAt(i, dummy.matrix);
  }
  group.add(vents);
  return { group, led };
}

/** The four steel rods every layer slides on. */
export function buildRods(M) {
  const group = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.045, 0.045, 1, 20);
  geo.translate(0, 0.5, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => group.add(at(new THREE.Mesh(geo, M.steel), x * (W / 2 - 0.2), 0, z * (D / 2 - 0.2))));
  return group;
}

/* ── Security: the gate the stack is inspected by ────────────────────────── */

/** In layer order, from the chassis up: what gets tested there. */
const CHECKS = ['TLS and headers', 'Exposed records', 'Access control', 'Script injection'];
const TAG_W = 2.75;
const TAG_D = 0.62;

export function buildScanner(M, layers) {
  const gate = new THREE.Group();
  const w = W + 1.1;
  const d = D + 1.5;
  const ring = roundedShape(w, d, 0.5);
  ring.holes.push(roundedShape(w - 0.36, d - 0.36, 0.36));
  const geo = new THREE.ExtrudeGeometry(ring, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2);
  gate.add(new THREE.Mesh(geo, M.shell));
  const sheet = lying(w - 0.36, d - 0.36, 0.36, new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false }));
  gate.add(at(sheet, 0, 0.06, 0));

  // each tag is a drawer in its layer's front edge that slides out, then hangs to face you
  const waiting = new THREE.Color('#ffd21f');
  const passed = new THREE.Color('#12a594');
  const tags = layers.map((layer, k) => {
    const g = new THREE.Group();
    g.add(at(plate(TAG_W, TAG_D, 0.1, 0.1, M.shell), 0, 0, TAG_D / 2));
    const word = lying(TAG_W - 0.62, TAG_D - 0.06, 0.02, inked(T.decal(TAG_W - 0.62, TAG_D - 0.06, CHECKS[k], { color: '#210b27', size: 76, align: 'left' })));
    g.add(at(word, 0.24, 0.104, TAG_D / 2));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), new THREE.MeshBasicMaterial({ color: waiting, toneMapped: false }));
    g.add(at(lamp, -TAG_W / 2 + 0.3, 0.1, TAG_D / 2));
    layer.add(g);
    return {
      pose(out, done) {
        g.visible = out > 0.01;
        g.position.set(1.5, 0.08, D / 2 - TAG_D - 0.05 + Math.min(1, out * 1.6) * (TAG_D + 0.07));
        g.rotation.x = Math.max(0, out - 0.5) * 2 * 1.05;
        lamp.material.color.lerpColors(waiting, passed, done);
      },
    };
  });
  return { gate, sheet, tags };
}

/* ── Devices ─────────────────────────────────────────────────────────────── */

export function buildStand(M) {
  const g = new THREE.Group();
  g.add(plate(2.5, 1.7, 0.1, 0.3, M.shell));
  g.add(at(rbox(0.62, 2.5, 0.2, 0.08, M.shell), 0, 1.25, -0.45));
  return g;
}

export function buildLaptop(M, map) {
  const g = new THREE.Group();
  g.add(plate(3.5, 2.3, 0.12, 0.16, M.steel));
  g.add(at(lying(3.1, 1.05, 0.06, M.black), 0, 0.123, -0.38));
  g.add(at(lying(1.2, 0.66, 0.06, M.shellDim), 0, 0.123, 0.68));
  const lid = at(new THREE.Group(), 0, 0.12, -1.1);
  lid.rotation.x = -0.24;
  lid.add(at(rbox(3.5, 2.22, 0.08, 0.04, M.steel), 0, 1.11, 0));
  lid.add(at(picture(3.42, 2.14, 0.06, M.black), 0, 1.11, 0.042));
  lid.add(at(picture(3.24, 1.903, 0.03, printed(map)), 0, 1.13, 0.046));
  g.add(lid);
  return g;
}

export function buildPhone(M) {
  const g = new THREE.Group();
  g.add(rbox(1.3, 2.6, 0.14, 0.07, M.steel));
  g.add(at(picture(1.24, 2.54, 0.13, M.black), 0, 0, 0.073));
  g.add(at(picture(1.18, 2.426, 0.11, printed(T.phoneScreen())), 0, 0, 0.077));
  return g;
}

/* ── The deck of projects ────────────────────────────────────────────────── */

export const CARD_W = 6;
export const CARD_H = 3.64;

export function buildDeck(M, count) {
  const group = new THREE.Group();
  const body = new RoundedBoxGeometry(CARD_W, CARD_H, 0.16, 4, 0.07);
  const cards = Array.from({ length: count }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(body, M.shell));
    const face = picture(CARD_W - 0.16, CARD_H - 0.16, 0.06, new THREE.MeshBasicMaterial({ map: T.blank(), color: '#d5c4e4', toneMapped: false }));
    g.add(at(face, 0, 0, 0.083));
    group.add(g);
    return { g, face };
  });
  return { group, cards };
}
