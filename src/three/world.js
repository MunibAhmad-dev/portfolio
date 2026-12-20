// The engine under the service pages. A world is a set plus one camera shot per stop; this file
// gives it a renderer, light, and the scroll. Scroll drives one number, `q`: stop i holds while q
// is in [i, i+0.5] and travels to the next while q is in [i+0.5, i+1]. Stop 0 is the page's title.
import * as THREE from 'three';
import * as T from './textures';
import { studioEnvironment } from './studio';
import { makeMaterials } from './models';
import { clamp, lerp, smooth } from './kit';

const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const rad = THREE.MathUtils.degToRad;
const breath = () => new Promise((r) => setTimeout(r));
const FOV = 26;

/**
 * @param canvas       target canvas (transparent; the page paints the backdrop)
 * @param opts.build   async (ctx) => ({ shots, pose, act? }): the world itself
 * @param opts.reduced visitor asked for less motion
 * @param opts.onReady called once the first frame is on screen
 *
 * A shot is { az, el: the angle it looks from; w, h: the size that must fit; at: what it looks
 * at; turn: how far it orbits while it holds; night: 0..1, how far the studio light goes down }.
 */
export async function createWorld(canvas, { build, reduced = false, onReady }) {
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
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 160);
  const M = makeMaterials();
  const glossy = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, ...extra });
  Object.assign(M, {
    crimson: glossy('#d41243'),
    lavender: glossy('#cdb8e8'),
    green: glossy('#12a594'),
    night: glossy('#3a1846', { roughness: 0.5, envMapIntensity: 0.6 }),
    carton: glossy('#c98f5a', { roughness: 0.8, clearcoat: 0 }),
  });

  /* pictures from the site, decoded off the main thread and sent to the GPU one per frame */
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'flipY' });
  const arrived = [];
  const photo = (url, material) => loader.load(url, (bitmap) => {
    const t = new THREE.Texture(bitmap);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    arrived.push([t, material]);
    wake();
  });

  const set = new THREE.Group();
  scene.add(set);
  const key = new THREE.DirectionalLight('#fff6ec', 2.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight('#ffffff', 0.9);
  const bounce = new THREE.HemisphereLight('#ffffff', '#7d1773', 0.7);
  const lamp = new THREE.PointLight('#ffc21a', 0, 16, 1.5); // each world may move and light this one
  scene.add(key, key.target, rim, bounce, lamp);

  const world = await build({ M, set, photo, lamp, coarse, breath });
  const { shots } = world;
  scene.traverse((o) => {
    if (o.isMesh && !o.material.isMeshBasicMaterial && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; }
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ color: '#210b27', opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const sparks = [];
  scene.traverse((o) => { if (o.userData.sparks) sparks.push(o.material); });

  /* ── state ── */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const size = { w: 1, h: 1 };
  let narrow = false;
  let q = 0;
  let goal = 0;
  let intro = reduced ? 1 : 0;
  let clock = 3;
  const last = shots.length - 1;
  const look = new THREE.Vector3();
  const lookB = new THREE.Vector3();
  const S = { i: 0, hold: 0, trans: 0, e: 0, t: 0, dt: 0, intro: 1, reduced, narrow: false, pointer };
  /** 1 while stop n is on stage. */
  S.near = (n) => (S.i === n ? 1 - S.e : S.i + 1 === n ? S.e : 0);
  /** 0 before stop n, 1 from the moment it is reached on. */
  S.reached = (n) => (S.i >= n ? 1 : S.i + 1 === n ? S.e : 0);
  /** How far stop n has played, between a and b of its stay. */
  S.run = (n, a = 0, b = 1) => (S.i > n ? 1 : S.i < n ? 0 : smooth(a, b, S.hold));

  // wide: words on the left for odd stops, on the right for even ones; narrow: words below
  const frameFor = (index) => {
    if (index === 0) return narrow ? { cx: 0.5, cy: 0.48, fw: 0.94, fh: 0.4 } : { cx: 0.5, cy: 0.54, fw: 0.9, fh: 0.58 };
    if (narrow) return { cx: 0.5, cy: 0.34, fw: 0.92, fh: 0.42 };
    return { cx: index % 2 ? 0.72 : 0.28, cy: 0.48, fw: 0.53, fh: 0.8 };
  };

  function pose() {
    const i = Math.min(Math.floor(q), last);
    const f = q - i;
    S.i = i; S.t = clock; S.narrow = narrow; S.intro = intro;
    S.hold = reduced ? 0.85 : clamp(f * 2);
    S.trans = i < last ? clamp(f * 2 - 1) : 0;
    S.e = smooth(0, 1, S.trans);
    world.pose(S);

    const A = shots[i];
    const B = shots[Math.min(i + 1, last)];
    const a = frameFor(i);
    const b = frameFor(Math.min(i + 1, last));
    const { e, trans, hold } = S;
    const tan = Math.tan(rad(FOV / 2));
    const reach = (s, fr) => Math.max(s.w / (2 * tan * camera.aspect * fr.fw), s.h / (2 * tan * fr.fh));
    const dist = lerp(reach(A, a), reach(B, b), e) * (1 + Math.sin(Math.PI * trans) * 0.1);
    const turn = reduced ? 0 : (A.turn ?? 0) * (hold - 0.5) * (1 - e) - (B.turn ?? 0) * 0.5 * e;
    const az = rad(lerp(A.az, B.az, e) + turn + pointer.x * 6 + (1 - intro) ** 3 * -60);
    const el = rad(Math.max(1, lerp(A.el, B.el, e) + pointer.y * -3 + (1 - intro) ** 3 * 20));
    look.fromArray(A.at).lerp(lookB.fromArray(B.at), e);
    camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist).add(look);
    camera.lookAt(look);
    camera.setViewOffset(size.w, size.h, (0.5 - lerp(a.cx, b.cx, e)) * size.w, (0.5 - lerp(a.cy, b.cy, e)) * size.h, size.w, size.h);

    // the light and its shadow follow the shot, so the shadow map is spent on what is seen
    const r = lerp(Math.max(A.w, A.h), Math.max(B.w, B.h), e) * 0.85;
    key.position.set(look.x - r * 0.75, look.y + r * 1.7, look.z + r * 1.15);
    key.target.position.copy(look);
    const c = key.shadow.camera;
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 5 });
    c.updateProjectionMatrix();
    rim.position.set(look.x + 7, look.y + 4, look.z - 8);
    const night = lerp(A.night ?? 0, B.night ?? 0, e);
    key.intensity = lerp(2.4, 1.15, night);
    rim.intensity = lerp(0.9, 1.7, night);
    scene.environmentIntensity = lerp(0.62, 0.36, night);
    sparks.forEach((m) => { m.uniforms.uScale.value = (size.h * dpr) / (2 * tan); });
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    narrow = w < 900 || w / h < 1.05;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    Object.assign(size, { w, h });
    wake();
  }

  let raf = 0;
  let onScreen = true;
  let lastT = 0;
  let slow = 0;
  let shown = false;
  let restless = 0;
  function frame(now) {
    raf = 0;
    const gap = lastT ? now - lastT : 16;
    const dt = Math.min(0.05, gap / 1000);
    lastT = now;
    if (intro < 1) intro = Math.min(1, intro + dt / 1.6);
    q = reduced ? goal : q + (goal - q) * ease(dt, 8);
    if (Math.abs(goal - q) < 0.0004) q = goal;
    pointer.x += (pointer.tx - pointer.x) * ease(dt, 4);
    pointer.y += (pointer.ty - pointer.y) * ease(dt, 4);
    const next = arrived.shift();
    if (next) { renderer.initTexture(next[0]); next[1].map = next[0]; next[1].color.set('#ffffff'); }
    if (!reduced) clock += dt;
    S.dt = dt;
    pose();
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady?.(); }
    if (gap < 200) slow = gap > 30 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && dpr > 0.85) { slow = 0; dpr = Math.max(0.85, dpr * 0.8); resize(); }
    restless -= 1;
    if (!reduced || restless > 0 || arrived.length) schedule(); // a world is never quite still
    else lastT = 0;
  }
  function schedule() { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { restless = 12; schedule(); }

  const onPointer = (ev) => {
    if (reduced || ev.pointerType === 'touch') return;
    pointer.tx = (ev.clientX / innerWidth) * 2 - 1;
    pointer.ty = 1 - (ev.clientY / innerHeight) * 2;
  };
  const onVisible = () => { lastT = 0; wake(); };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) onVisible();
  });

  // as in machine.js: shaders first, then textures one by one, then everything drawn once unseen
  pose();
  await renderer.compileAsync(scene, camera);
  const maps = new Set();
  scene.traverse((o) => [].concat(o.material ?? []).forEach((m) => { if (m.map) maps.add(m.map); }));
  for (const map of maps) { renderer.initTexture(map); await breath(); }
  const hidden = [];
  scene.traverse((o) => { hidden.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  renderer.setSize(64, 64, false);
  renderer.render(scene, camera);
  hidden.forEach(([o, visible, culled]) => { o.visible = visible; o.frustumCulled = culled; });

  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisible);
  ro.observe(canvas);
  io.observe(canvas);
  resize();

  return {
    setProgress(next) { goal = clamp(next, 0, last + 0.5); wake(); },
    setBackdrop(color) { bounce.groundColor.set(color); wake(); },
    /** The stop's own button, where it has one. */
    act(on, stop) { world.act?.(on, stop); wake(); },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr, q }),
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
      renderer.forceContextLoss(); // pages come and go, and a browser only allows a few at once
    },
  };
}
