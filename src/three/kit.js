// Parts the service pages' worlds are built from.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures';
import { at, inked, picture, printed, rbox, roundedShape } from './models';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Arrives a little too far, then settles. */
export const pop = (x) => { const t = clamp(x); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };
/** A steady, repeatable "random" number for n. */
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ── Flat things ─────────────────────────────────────────────────────────── */

/** An upright card facing +z, w × h units, its face drawn by `paint(ctx, W, H)`. */
export function card(w, h, side, paint, { d = 0.08, r = 0.08, k = 220 } = {}) {
  const g = new THREE.Group();
  g.add(rbox(w, h, d, Math.min(d / 2.2, 0.06), side));
  if (paint) g.add(at(picture(w - 0.03, h - 0.03, r, printed(T.panel(w, h, paint, k))), 0, 0, d / 2 + 0.004));
  return g;
}

/** Words on nothing, upright. */
export function words(str, w, h, opts) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), inked(T.decal(w, h, str, opts)));
}

/** Paint a one-colour face with a title and up to one line under it. */
export const label = (title, sub, { bg = '#ffffff', ink = T.INK, size = 0.3, align = 'left', mark } = {}) => (ctx, W, H) => {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const s = H * size;
  const pad = H * 0.24;
  let x = align === 'center' ? W / 2 : pad;
  if (mark) { T.box(ctx, pad, H * 0.24, H * 0.52, H * 0.52, H * 0.14, mark); x = pad * 1.7 + H * 0.52; }
  T.text(ctx, title, x, sub ? H * 0.47 : H * 0.5 + s * 0.35, { size: s, weight: 700, color: ink, align });
  if (sub) T.text(ctx, sub, x, H * 0.77, { size: s * 0.78, weight: 500, color: ink, align });
};

/* ── A box that changes size without its corners stretching ──────────────── */

export function elastic(d, r, mat) {
  const geo = new RoundedBoxGeometry(1, 1, d, 4, r);
  const p = geo.attributes.position;
  const base = p.array.slice();
  const mesh = new THREE.Mesh(geo, mat);
  let was = '';
  mesh.userData.size = (w, h) => {
    const now = `${w.toFixed(3)} ${h.toFixed(3)}`;
    if (now === was) return;
    was = now;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      p.setXY(i, Math.sign(x) * (w / 2 - (0.5 - Math.abs(x))), Math.sign(y) * (h / 2 - (0.5 - Math.abs(y))));
    }
    p.needsUpdate = true;
    geo.computeBoundingSphere();
  };
  return mesh;
}

/* ── Phones and tablets ──────────────────────────────────────────────────── */

/** A slab with round corners and soft edges, upright, centred, `d` thick. */
export function slab(w, h, d, r, mat) {
  const b = Math.min(0.05, d / 3);
  const geo = new THREE.ExtrudeGeometry(roundedShape(w - b * 2, h - b * 2, r), { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14 });
  geo.translate(0, 0, -(d - b * 2) / 2);
  return new THREE.Mesh(geo, mat);
}

/** A phone or tablet whose screen is drawn by `paint`. `eye`: 'pill', 'dot' or nothing. */
export function handset(M, { w, h, d = 0.2, r = 0.3, body = M.steel, paint, eye = 'pill', k = 260 }) {
  const g = new THREE.Group();
  g.add(slab(w, h, d, r, body));
  g.add(at(picture(w - 0.08, h - 0.08, r - 0.04, M.black), 0, 0, d / 2 + 0.003));
  const inset = 0.2;
  if (paint) g.add(at(picture(w - inset, h - inset, r - 0.1, printed(T.panel(w - inset, h - inset, paint, k))), 0, 0, d / 2 + 0.007));
  if (eye) g.add(at(picture(eye === 'pill' ? w * 0.27 : 0.11, 0.11, 0.054, M.black), 0, h / 2 - 0.22, d / 2 + 0.011));
  g.add(at(rbox(0.05, 0.46, 0.08, 0.02, body), w / 2 + 0.012, h * 0.16, 0));
  return g;
}

/* ── Moving light ────────────────────────────────────────────────────────── */

/** Glowing dots that travel; a world places them every frame with `set`, then calls `flush`. */
export function makeSparks(count, color = '#ffd21f') {
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const tint = new Float32Array(count * 3);
  const base = new THREE.Color(color);
  for (let i = 0; i < count; i++) base.toArray(tint, i * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute vec3 aTint; uniform float uScale; varying vec3 vTint;
      void main() {
        vTint = aTint;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = aSize * uScale / -view.z;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.44, 0.3, d);
        float a = core + pow(max(0.0, 1.0 - d), 2.2) * 0.5;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vTint, vec3(1.0), core * 0.3), min(1.0, a));
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.userData.sparks = true;
  return {
    points,
    count,
    /** Put dot i at p, s units across (0 hides it). */
    set(i, p, s) { position[i * 3] = p.x; position[i * 3 + 1] = p.y; position[i * 3 + 2] = p.z; size[i] = s; },
    tint(i, c) { c.toArray(tint, i * 3); },
    flush() { ['position', 'aSize', 'aTint'].forEach((n) => { geometry.attributes[n].needsUpdate = true; }); },
  };
}

/** The point `t` of the way along a list of corners. */
export function along(pts, t, out) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
  let left = clamp(t) * total;
  for (let i = 1; i < pts.length; i++) {
    const l = pts[i].distanceTo(pts[i - 1]);
    if (left <= l || i === pts.length - 1) return out.lerpVectors(pts[i - 1], pts[i], l ? clamp(left / l) : 0);
    left -= l;
  }
  return out;
}

/* ── Many of one thing ───────────────────────────────────────────────────── */

const dummy = new THREE.Object3D();
/** An instanced mesh with a `put(i, x, y, z, rx, ry, rz, sx, sy, sz)` that places one copy. */
export function many(geo, mat, count) {
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.userData.put = (i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };
  return mesh;
}
export { RoundedBoxGeometry };
