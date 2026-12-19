// The machine behind the page: a computer whose layers come apart, with one sale running
// through them, that ends up as the devices it ships on and then a deck of projects.
//
// Scroll drives two numbers. `q` is the chapter: chapter i holds while q is in [i, i+0.5] and
// travels to the next while q is in [i+0.5, i+1]. `d` is the position in the project deck.
// Apart from the small running sale, the set is a pure function of those two, so scrolling
// back plays it backwards.
import * as THREE from 'three';
import * as T from './textures';
import { studioEnvironment } from './studio';
import {
  makeMaterials, buildInterface, buildApi, buildDatabase, buildChassis, buildRods,
  buildScanner, buildStand, buildLaptop, buildPhone, buildDeck, CARD_H, LANE_IN, LANE_OUT,
} from './models';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const rad = THREE.MathUtils.degToRad;
const breath = () => new Promise((r) => setTimeout(r)); // lets the page scroll between heavy steps
const FOV = 26;

const DATABASE = 4;
const SECURITY = 5; // the chapter in which the stack is inspected
const DEVICES = 6; // ... in which it becomes a monitor
export const DECK = 7; // ... in which the deck is on stage

/* One camera stop per chapter. az/el: the angle it looks from, w/h: the size that must fit,
   side: which half of a wide screen the machine takes (the words take the other), y: the
   height of chassis, database, API and interface, turn: how far it orbits while it holds. */
const SHOTS = [
  { az: -33, el: 25, w: 7.5, h: 6.0, side: 0, turn: 10, y: [-1.75, -1.0, 0.3, 1.2] },
  { az: 32, el: 19, w: 8.0, h: 9.3, side: 1, turn: -12, y: [-3.7, -2.3, 0.4, 2.5] },
  { az: 22, el: 41, w: 7.0, h: 5.4, side: -1, turn: -16, y: [-13, -12, -10, -0.2] },
  { az: -28, el: 48, w: 7.2, h: 5.2, side: 1, turn: 14, y: [-13, -10, -0.2, 9] },
  { az: 24, el: 33, w: 7.2, h: 5.4, side: -1, turn: -14, y: [-11, -0.7, 9, 12] },
  { az: -27, el: 21, w: 9.5, h: 7.9, side: 1, turn: 10, y: [-2.95, -1.75, 0.3, 1.95] },
  { az: 15, el: 9, w: 10.2, h: 5.9, side: -1, turn: -8, y: [-1.2, -0.74, 0.26, 0.86] },
  { az: -25, el: 11, w: 6.7, h: 6.5, side: 1, turn: 0, y: [-1.2, -0.74, 0.26, 0.86] },
];

// where the inspection gate starts and stops, just outside the open stack
const GATE_TOP = 3.1;
const GATE_END = -4.15;

/**
 * @param canvas       target canvas (transparent; the page paints the backdrop)
 * @param opts.reduced visitor asked for less motion
 * @param opts.covers  screenshot urls for the project deck, in order
 * @param opts.laptop  screenshot url for the laptop
 * @param opts.solo    just the four layers, closed by setLocks() rather than scroll
 * @param opts.onReady called once the first frame is on screen
 */
export async function createMachine(canvas, { reduced = false, covers = [], laptop, solo = false, onReady } = {}) {
  await T.loadSceneFonts();

  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.8);

  const scene = new THREE.Scene();
  await breath();
  scene.environment = studioEnvironment(renderer);
  await breath();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
  const M = makeMaterials();
  // decoded off the main thread and sent to the GPU one per frame, so scrolling never waits
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'flipY' });
  const arrived = [];
  const picture = (url, done) => loader.load(url, (bitmap) => {
    const t = new THREE.Texture(bitmap);
    t.flipY = false; // already turned over by the loader
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    arrived.push([t, done]);
    wake();
  });

  /* ── the set ── */
  const ui = buildInterface(M);
  await breath();
  const api = buildApi(M);
  await breath();
  const db = buildDatabase(M);
  await breath();
  const chassis = buildChassis(M);
  const rods = buildRods(M);
  const layers = [chassis.group, db.group, api.group, ui.group];
  const stack = new THREE.Group(); // tips up to become the monitor
  stack.add(...layers, rods);
  const devices = new THREE.Group();
  devices.add(stack);
  scene.add(devices);

  let stand, book, phone, deck, scanner;
  if (!solo) {
    scanner = buildScanner(M, layers);
    devices.add(scanner.gate);
    stand = buildStand(M);
    const blank = T.blank();
    book = buildLaptop(M, blank);
    if (laptop) picture(laptop, (t) => book.traverse((o) => { if (o.material?.map === blank) o.material.map = t; }));
    phone = buildPhone(M);
    devices.add(stand, book, phone);
    deck = buildDeck(M, covers.length);
    scene.add(deck.group);
  }
  scene.traverse((o) => {
    if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; }
  });

  stand?.traverse((o) => { o.receiveShadow = false; }); // light between the record cards would stripe it

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: '#210b27', opacity: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  devices.add(floor);

  /* ── the running sale: a spark with a tail, and the lines it falls along ── */
  const spark = T.glow();
  const glint = (scale, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: '#ffd21f', transparent: true, opacity, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(scale);
    s.userData.scale = scale;
    stack.add(s);
    return s;
  };
  const tail = Array.from({ length: 16 }, (_, i) => glint(0.62 * (1 - i / 18), 1 - i / 17));
  const traffic = api.lanes.map(() => glint(0.3, 0.95));
  const wireMat = new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.8, toneMapped: false });
  const wireGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);
  wireGeo.translate(0, 0.5, 0);
  const wires = [0, 1].map(() => { const m = new THREE.Mesh(wireGeo, wireMat); stack.add(m); return m; });

  /* ── light ── */
  const key = new THREE.DirectionalLight('#fff6ec', 2.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  key.position.set(-5, 12, 8);
  const rim = new THREE.DirectionalLight('#ffffff', 0.9);
  rim.position.set(7, 4, -8);
  const bounce = new THREE.HemisphereLight('#ffffff', '#7d1773', 0.7); // the backdrop's colour, coming back up
  const ember = new THREE.PointLight('#ffc21a', 0, 12, 1.5);
  // lights stay at the root: hiding one with its group would make every material recompile
  scene.add(key, key.target, rim, bounce, ember);

  /* ── state ── */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const size = { w: 1, h: 1 };
  let narrow = false;
  let slot = { cx: 0.5, cy: 0.5, fw: 0.5, fh: 0.4 }; // where the hero leaves room, in screen fractions
  let q = 0;
  let goal = 0;
  let d = 0;
  let dGoal = 0;
  let intro = reduced || solo ? 1 : 0;
  let clock = 0;
  let coversAsked = false;
  const locks = [0, 0, 0]; // solo: interface, API, database
  const lockGoal = [0, 0, 0];
  let spin = 0;
  let spinGoal = 0;

  const frameFor = (shot, index) => {
    if (solo) return { cx: 0.5, cy: 0.5, fw: 0.86, fh: 0.86 };
    if (index === 0) return slot;
    if (narrow && index === SECURITY) return { cx: 0.5, cy: 0.295, fw: 0.92, fh: 0.38 }; // the gate needs air below it
    if (narrow) return { cx: 0.5, cy: index === DECK ? 0.335 : 0.315, fw: index === DEVICES ? 0.86 : 0.92, fh: 0.46 };
    return { cx: 0.5 + shot.side * 0.23, cy: index === DECK ? 0.53 : 0.5, fw: 0.5, fh: 0.84 };
  };

  const along = (pts, t, out) => {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
    let left = clamp(t) * total;
    for (let i = 1; i < pts.length; i++) {
      const l = pts[i].distanceTo(pts[i - 1]);
      if (left <= l || i === pts.length - 1) return out.lerpVectors(pts[i - 1], pts[i], l ? clamp(left / l) : 0);
      left -= l;
    }
    return out;
  };
  const DROP_X = 2.2;
  const DROP_Z = 1.25;
  /** Where the sale is at time t (0..1) of its trip from the button to the record. */
  function saleAt(t, out) {
    const yUi = layers[3].position.y + 0.3;
    const yApi = layers[2].position.y;
    const yDb = layers[1].position.y;
    if (t < 0.24) return out.set(DROP_X, lerp(yUi, yApi + 0.42, smooth(0, 0.24, t)), DROP_Z);
    if (t < 0.42) { along(api.lanes[LANE_IN], (t - 0.24) / 0.18, out); out.y += yApi; return out; }
    if (t < 0.5) { out.copy(api.lanes[LANE_IN].at(-1)).lerp(api.lanes[LANE_OUT].at(-1), (t - 0.42) / 0.08); out.y += yApi + 0.24 * Math.sin(((t - 0.42) / 0.08) * Math.PI); return out; }
    if (t < 0.66) { along(api.lanes[LANE_OUT], 1 - (t - 0.5) / 0.16, out); out.y += yApi; return out; }
    const r = db.recordAt;
    return out.set(r.x, lerp(yApi, yDb + r.y, smooth(0.66, 0.9, t)), r.z);
  }

  function pose() {
    const last = SHOTS.length - 1;
    const i = Math.min(Math.floor(q), last);
    const f = q - i;
    const hold = reduced ? 0.5 : clamp(f * 2);
    const trans = i < last ? clamp(f * 2 - 1) : 0;
    const A = SHOTS[i];
    const B = SHOTS[Math.min(i + 1, last)];
    const e = smooth(0, 1, trans);
    const near = (n) => (i === n ? 1 - e : i + 1 === n ? e : 0); // 1 while chapter n is on stage

    /* layers: each starts a little after its neighbour, so a move ripples through the stack. They
       leave from the top and come back from the bottom, or they would pass through each other;
       the final closing is done in step. */
    const order = (k) => (i === DATABASE ? k : i === SECURITY ? 0 : 3 - k);
    const shut = [0, 0, 0, 0];
    layers.forEach((g, k) => {
      let y = lerp(A.y[k], B.y[k], smooth(0, 1, trans * 1.24 - order(k) * 0.08));
      if (solo) {
        const gap = [0, 1.15, 1.0, 1.0];
        for (let n = 1; n <= k; n++) shut[k] += gap[n] * (1 - locks[3 - n]);
        y = SHOTS[DEVICES].y[k] + shut[k] - 1.2 * (1 - (locks[0] + locks[1] + locks[2]) / 3);
      }
      if (intro < 1) { const t = clamp(intro * 1.6 - k * 0.2); y += (1 - t) ** 3 * (7 + k * 1.5); }
      g.position.y = y;
      g.visible = Math.abs(y) < 8.5 || intro < 1;
    });
    if (!solo && !reduced) {
      const breathe = near(0) + near(1) * 1.5;
      layers.forEach((g, k) => { g.position.y += Math.sin(clock * 0.9 + k * 0.7) * 0.05 * breathe; });
    }
    rods.position.y = layers[0].position.y + 0.1;
    const close = 1 - clamp(near(2) + near(3) + near(DATABASE)); // out of the way while one layer fills the view
    rods.visible = close > 0.02;
    rods.children.forEach((c) => c.scale.set(close, 1, close));
    rods.scale.y = Math.max(0.1, layers[3].position.y - rods.position.y + 0.08);

    /* interface: its parts lift off, the week's bars grow, then the button goes down */
    const lift = solo ? 0 : near(2) * (i === 2 ? smooth(0, 0.35, hold) * 0.75 + 0.25 : 0.25) + near(1) * 0.25 + near(0) * 0.08;
    const press = i === 2 ? smooth(0.6, 0.68, hold) * (1 - smooth(0.74, 0.86, hold)) : 0;
    ui.parts.forEach((p) => { p.g.position.y = p.y + p.lift * lift; });
    ui.button.position.y -= press * Math.max(0, ui.parts.at(-1).lift * lift - 0.02);
    const grown = solo || i > 2 ? 1 : i < 2 ? 0.25 + 0.2 * e * (i === 1) : lerp(0.45, 1, smooth(0.1, 0.55, hold));
    ui.bars.forEach((b) => { b.scale.y = Math.max(0.02, b.userData.v * grown * 0.95); b.position.y = 0.07 + b.scale.y / 2; });

    /* database: the cards part and the sale's record stands up */
    const open = solo ? 0 : i === 4 ? smooth(0.1, 0.5, hold) * (1 - smooth(0, 0.4, trans)) : 0;
    db.pose(open, clock, reduced ? 0 : near(4) * 0.9 + near(1) * 0.6 + (solo ? 0.5 : 0));

    /* security: a gate of light travels down the stack, and each layer it has passed puts out a
       tag naming what was tested there, its lamp turning once the check is done */
    if (scanner) {
      const run = reduced ? 0.5 : i === SECURITY ? smooth(0, 1, clamp((hold - 0.03) / 0.8)) * 0.35 + clamp((hold - 0.03) / 0.8) * 0.65 : 0;
      const y = lerp(GATE_TOP, GATE_END, run);
      const enter = i === DATABASE ? 1 - smooth(0.45, 1, trans) : 0;
      scanner.gate.position.y = y + enter * 8;
      scanner.gate.scale.setScalar(Math.max(0.001, 1 - smooth(-3.4, GATE_END, y))); // folds away under the chassis
      scanner.sheet.material.opacity = 0.3 * (1 - enter);
      scanner.gate.visible = near(SECURITY) > 0.02 && y > GATE_END + 0.01;
      scanner.tags.forEach((tag, k) => {
        const past = i !== SECURITY ? 0 : reduced ? 2 : layers[k].position.y - y;
        tag.pose(smooth(0.05, 0.95, past) * (1 - smooth(0, 0.3, trans)), smooth(0.9, 1.3, past));
      });
    }

    /* the sale itself */
    const flow = reduced ? 0 : solo ? smooth(0.2, 1, spin / (Math.PI * 2)) * (spinGoal - spin > 0.02 ? 1 : 0.7) : clamp(near(1) + near(2) * (narrow ? 0 : 0.9) + near(3) + near(4));
    const beat = (clock / 3.4) % 1.16;
    tail.forEach((s, n) => {
      const t = beat - n * 0.0085;
      s.visible = flow > 0.05 && t > 0 && t < 1;
      if (s.visible) { saleAt(t, s.position); s.scale.setScalar(s.userData.scale * flow * (1 - smooth(0.94, 1, t))); }
    });
    const busy = reduced ? 0 : near(3) + near(1) * 0.7;
    traffic.forEach((s, n) => {
      s.visible = busy > 0.05;
      if (!s.visible) return;
      const t = (clock * 0.42 + n * 0.37) % 2;
      along(api.lanes[n], t < 1 ? t : 2 - t, s.position);
      s.position.y += layers[2].position.y;
      s.scale.setScalar(s.userData.scale * busy);
    });
    api.cpu.scale.y = 1 + 0.18 * flow * Math.exp(-(((beat - 0.46) / 0.05) ** 2));
    const span = (w, x, z, from, to) => {
      w.visible = flow > 0.05 && to - from > 0.6;
      w.position.set(x, from, z);
      w.scale.set(flow, Math.max(0.01, to - from), flow);
    };
    span(wires[0], DROP_X, DROP_Z, layers[2].position.y + 0.4, layers[3].position.y);
    span(wires[1], db.recordAt.x, db.recordAt.z, layers[1].position.y + 0.9, layers[2].position.y);

    /* devices: the closed stack tips up on a stand, laptop and phone come in beside it */
    if (!solo) {
      const up = i === SECURITY ? smooth(0.3, 1, trans) : i >= DEVICES ? 1 : 0;
      const leave = i === DEVICES ? smooth(0, 0.85, trans) : i > DEVICES ? 1 : 0;
      stack.rotation.x = up * (Math.PI / 2 - 0.1);
      stack.position.y = up * 0.95;
      devices.position.y = leave * 12;
      devices.visible = leave < 1;
      const rise = (o, from) => { const t = smooth(from, 1, up); o.visible = t > 0.01; return (1 - t) * -6; };
      stand.position.set(0, -2.3 + rise(stand, 0.5), -0.3);
      book.position.set(-3.55, -2.3 + rise(book, 0.35), 1.9);
      book.rotation.y = 0.42;
      phone.position.set(3.5, -0.96 + rise(phone, 0.45), 1.7);
      phone.rotation.set(-0.1, -0.34, 0);
      floor.position.y = -2.3;
      floor.material.opacity = 0.24 * smooth(0.6, 1, up);
      floor.visible = up > 0.6;

      /* deck: the front screen tips forward and drops away, the rest step up */
      const come = i === DEVICES ? smooth(0.15, 1, trans) : i >= DECK ? 1 : 0;
      deck.group.visible = come > 0;
      if (come > 0) {
        const n = Math.floor(d);
        const at = n + smooth(0.22, 0.78, d - n);
        deck.cards.forEach(({ g }, k) => {
          const r = k - at;
          g.visible = r > -0.98 && r < 6.5;
          if (!g.visible) return;
          const gone = Math.max(0, -r);
          const back = Math.max(0, r);
          const tip = gone * 1.5;
          const enter = (1 - smooth(0, 1, come * 1.5 - back * 0.12)) * -9;
          g.rotation.set(tip, 0, 0);
          g.position.set(
            back * 0.52 - 0.5,
            -CARD_H / 2 + Math.cos(tip) * (CARD_H / 2) - gone * gone * 7 + back * 0.42 - 0.35 + enter,
            Math.sin(tip) * (CARD_H / 2) + gone * 1.2 - back * 1.5,
          );
        });
      }
    } else {
      stack.rotation.y = spin;
      floor.visible = false;
    }

    /* camera: fit the shot into its part of the screen */
    const a = frameFor(A, i);
    const b = frameFor(B, Math.min(i + 1, last));
    const cx = lerp(a.cx, b.cx, e);
    const cy = lerp(a.cy, b.cy, e);
    const tan = Math.tan(rad(FOV / 2));
    const reach = (s, fr) => Math.max(s.w / (2 * tan * camera.aspect * fr.fw), s.h / (2 * tan * fr.fh));
    const dist = solo ? reach({ w: 7.4, h: 7.2 }, a) : lerp(reach(A, a), reach(B, b), e) * (1 + Math.sin(Math.PI * trans) * 0.06);
    const turn = reduced ? 0 : A.turn * (hold - 0.5) * (1 - e) - B.turn * 0.5 * e;
    const az = rad((solo ? -28 : lerp(A.az, B.az, e) + turn) + pointer.x * 7 + (1 - intro) ** 2 * -50);
    const el = rad((solo ? 22 : lerp(A.el, B.el, e)) + pointer.y * -4);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(size.w, size.h, (0.5 - cx) * size.w, (0.5 - cy) * size.h, size.w, size.h);

    /* light: the studio dims for the open stack, so the sale is what you see */
    const night = solo ? 0 : near(1);
    key.intensity = lerp(2.4, 0.75, night);
    rim.intensity = lerp(0.9, 1.6, night);
    scene.environmentIntensity = lerp(0.62, 0.26, night);
    ember.intensity = night * 46;
    ember.position.set(0.6, (layers[2].position.y + layers[3].position.y) / 2, 0.4);
  }

  function askCovers() {
    if (coversAsked || solo) return;
    coversAsked = true;
    covers.forEach((url, k) => picture(url, (t) => {
      const m = deck.cards[k].face.material;
      m.map = t;
      m.color.set('#ffffff');
    }));
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    narrow = w < 900 || w / h < 1.05;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    size.w = w;
    size.h = h;
    wake();
  }

  /* Draw only while something moves; a page at rest costs no battery. */
  let raf = 0;
  let onScreen = true;
  let lastT = 0;
  let restless = 0;
  let slow = 0;
  let shown = false;

  function frame(now) {
    raf = 0;
    const gap = lastT ? now - lastT : 16;
    const dt = Math.min(0.05, gap / 1000);
    lastT = now;
    if (intro < 1) intro = Math.min(1, intro + dt / 1.8);
    q = reduced ? goal : q + (goal - q) * ease(dt, 8);
    if (Math.abs(goal - q) < 0.0004) q = goal;
    d = reduced ? dGoal : d + (dGoal - d) * ease(dt, 9);
    if (Math.abs(dGoal - d) < 0.0004) d = dGoal;
    pointer.x += (pointer.tx - pointer.x) * ease(dt, 4);
    pointer.y += (pointer.ty - pointer.y) * ease(dt, 4);
    let locking = 0;
    locks.forEach((l, k) => { locks[k] = reduced ? lockGoal[k] : l + (lockGoal[k] - l) * ease(dt, 6); locking += Math.abs(lockGoal[k] - locks[k]); });
    spin = reduced ? spinGoal : spin + (spinGoal - spin) * ease(dt, 2.2);
    if (intro === 1) askCovers();
    const next = arrived.shift();
    if (next) { renderer.initTexture(next[0]); next[1](next[0]); }
    const alive = !reduced && (solo || q < 4.9); // the sale keeps running while the machine is open
    const moving = alive || arrived.length > 0 || intro < 1 || q !== goal || d !== dGoal || locking > 0.002 || spinGoal - spin > 0.002
      || Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.004;
    clock += dt;
    pose();
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady?.(); }

    // step the resolution down on machines that cannot keep up
    if (gap < 200) slow = gap > 30 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && dpr > 0.85) { slow = 0; dpr = Math.max(0.85, dpr * 0.8); resize(); }

    restless = moving ? 12 : restless - 1;
    if (restless > 0) schedule();
    else lastT = 0;
  }
  function schedule() { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { restless = 12; schedule(); }

  // shaders build on the driver's own threads, and the drawn textures go to the GPU one by one
  await renderer.compileAsync(scene, camera);
  const maps = new Set();
  scene.traverse((o) => [].concat(o.material ?? []).forEach((m) => { if (m.map) maps.add(m.map); }));
  for (const map of maps) { renderer.initTexture(map); await breath(); }

  const onPointer = (ev) => {
    if (reduced || ev.pointerType === 'touch') return;
    pointer.tx = (ev.clientX / innerWidth) * 2 - 1;
    pointer.ty = 1 - (ev.clientY / innerHeight) * 2;
    wake();
  };
  const onVisible = () => { lastT = 0; wake(); };
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisible);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) onVisible();
  });
  io.observe(canvas);

  // draw everything once, seen or not, so no shader, texture or model is first met mid-scroll
  pose();
  const hidden = [];
  scene.traverse((o) => { hidden.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  renderer.setSize(64, 64, false);
  renderer.render(scene, camera);
  hidden.forEach(([o, visible, culled]) => { o.visible = visible; o.frustumCulled = culled; });
  resize();

  return {
    setProgress(chapter, card = 0) { goal = clamp(chapter, 0, DECK + 0.5); dGoal = clamp(card, 0, Math.max(0, covers.length - 1)); wake(); },
    /** Where the hero leaves room for the machine, as fractions of the canvas. */
    setSlot(next) { slot = next; wake(); },
    /** Colour the light that comes back off the page's backdrop. */
    setBackdrop(color) { bounce.groundColor.set(color); wake(); },
    /** solo: close the gaps under the interface, API and database layers. */
    setLocks(name, email, message) { [name, email, message].forEach((on, k) => { lockGoal[k] = on ? 1 : 0; }); wake(); },
    /** solo: one full turn with the lamp green, for a message that went out. */
    celebrate() { spinGoal += Math.PI * 2; chassis.led.material.color.set('#2ce386'); wake(); },
    /** Draw one exact frame now; used to check the set. */
    renderAt(chapter, card = 0, time) {
      goal = q = chapter; dGoal = d = card; intro = 1;
      if (time !== undefined) clock = time;
      askCovers();
      pose();
      renderer.render(scene, camera);
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr }),
    dispose() {
      cancelAnimationFrame(raf);
      onScreen = false;
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisible);
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
