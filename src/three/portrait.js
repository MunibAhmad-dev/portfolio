// A photograph as a sculpted bust of points. /munib-points.webp holds five panels side by side:
// the picture; its depth (light is near); marks (red: how closely to dot it, green: the rim where
// front meets back, blue: a soft outline that says which way is out); then the colour and depth of
// the back, which no photograph shows and which was made up to match. The points gather as the
// section scrolls in, turning as they do, follow the cursor, and blow away as it scrolls out.
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const FOV = 28;
const DISTANCE = 4.6;

const vertex = /* glsl */ `
  attribute vec3 aInk, aNormal;
  attribute vec4 aRand;
  uniform float uLive, uTime, uIn, uOut, uPush, uDot, uAspect, uTurn, uSide;
  uniform vec2 uPointer;
  uniform vec3 uShade;
  varying vec3 vColor;

  // a smooth swirling wind: cheap sines standing in for curl noise
  vec3 wind(vec3 p) {
    return vec3(
      sin(p.y * 2.1 + uTime * 0.31) + cos(p.z * 3.3 - p.y * 1.4),
      sin(p.z * 2.4 - uTime * 0.23) + cos(p.x * 2.9 + p.z * 1.7),
      sin(p.x * 2.2 + uTime * 0.27) + cos(p.y * 3.1 - p.x * 1.2)) * 0.5;
  }
  mat2 turn(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

  void main() {
    vec3 p = position;
    float light = dot(aInk, vec3(0.3, 0.59, 0.11));

    // never quite still, and a few always coming loose from the foot
    p += aNormal * sin(uTime * 0.9 + aRand.x * 6.283 + p.y * 4.0) * 0.004;
    float loose = step(0.9, aRand.w) * smoothstep(-0.45, -0.95, position.y) * uLive;
    float fall = fract(uTime * (0.05 + aRand.x * 0.05) + aRand.y);
    p += vec3((aRand.x - 0.5) * 0.5, -0.42, (aRand.z - 0.5) * 0.4) * fall * fall * loose;

    // out: a front crosses the face from the far side, and whatever it passes is carried off
    float front = (uSide * p.x * 0.55 + p.y * 0.35) * 0.5 + 0.5; // 1 goes first
    float gone = clamp(uOut * 2.1 - (1.0 - front) * 0.95 - aRand.x * 0.22, 0.0, 1.25);
    float carried = gone * gone;
    p += wind(p * 0.9 + aRand.xyz * 0.35) * carried * (0.5 + aRand.y * 0.9);
    p += vec3(uSide * (0.9 + aRand.z * 2.4), 0.25 + aRand.w * 0.9 - aRand.y * 0.7, (aRand.w - 0.25) * 2.2) * carried;

    // in: from a loose spiral to its own place
    float t = clamp(uIn * 1.7 - aRand.y * 0.45 - length(position.xy) * 0.2, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    vec3 far = vec3(position.x * 2.4 + (aRand.x - 0.5) * 2.6, position.y * 1.9 + (aRand.z - 0.5) * 2.0 - 0.5, (aRand.w - 0.6) * 4.0);
    far.xz = turn(2.2 + aRand.y) * far.xz;
    p = mix(far, p, t);

    p.xz = turn(uTurn * (1.0 - min(1.0, gone))) * p.xz;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * view;

    // the cursor parts the points and lights them
    vec2 away = (clip.xy / clip.w - uPointer) * vec2(uAspect, 1.0);
    float near = uPush * exp(-dot(away, away) / 0.014) * t;
    view.xy += normalize(away + 1e-4) * near * (0.02 + 0.06 * aRand.x);
    view.z += near * 0.35 * aRand.y;
    gl_Position = projectionMatrix * view;

    // the photograph's own colours, its shadows lifted to plum so dark hair shows on the dark page
    float l = smoothstep(0.0, 0.5, light);
    vec3 tone = aInk * 1.3 + uShade * (1.0 - l) * 0.3;
    vec3 n = aNormal;
    n.xz = turn(uTurn) * n.xz;
    float lit = max(0.0, dot(n, normalize(vec3(0.6 + uPointer.x * uPush, 0.5 + uPointer.y * uPush * 0.5, 0.75))));
    tone *= 0.58 + 0.72 * lit + pow(lit, 14.0) * 0.22; // lit like a sculpture, so it reads as round
    tone += vec3(1.0, 0.56, 0.02) * pow(max(0.0, dot(n, vec3(0.97, 0.22, 0.0))), 3.0) * 0.5; // a warm edge
    tone += vec3(0.66, 0.02, 0.28) * pow(max(0.0, dot(n, vec3(-0.97, 0.22, 0.0))), 3.0) * 0.6; // and a cool one
    float scan = exp(-pow((p.y + 1.6 - mod(uTime * 0.42, 5.2)) / 0.03, 2.0)) * t * (1.0 - min(1.0, gone));
    tone += vec3(1.0, 0.75, 0.2) * (scan * 0.5 + near * 0.35);
    vec3 spark = aRand.z > 0.6 ? vec3(1.0, 0.62, 0.02) : aRand.z > 0.25 ? vec3(0.69, 0.48, 0.85) : vec3(1.0);
    vColor = mix(tone, spark, clamp(carried * 0.8, 0.0, 0.85) * step(0.35, aRand.w));

    float size = uDot * (0.72 + 0.36 * l) * (0.85 + 0.3 * aRand.x);
    size *= mix(0.55, 1.0, t) * (1.0 + carried * 0.9) * (1.0 - smoothstep(0.85, 1.25, gone));
    // what faces away is hidden by the rest of the head, until the head comes apart
    float facing = smoothstep(-0.02, 0.16, dot(n, normalize(-view.xyz)));
    size *= mix(1.0, facing, t * (1.0 - min(1.0, gone * 3.0)));
    gl_PointSize = size / -view.z;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.4, 0.5, d);
    if (a < 0.4) discard;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;

const load = (url) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`Could not load ${url}`));
  image.src = url;
});

/** Scatter `count` points over the bust: its front, the rim that joins front to back, and its back. */
async function scatter(image, count) {
  const w = image.naturalWidth / 5;
  const h = image.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w * 5;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, w * 5, h);
  const read = (panel, x, y, channel = 0) => data[(Math.min(h - 1, Math.max(0, y)) * w * 5 + panel * w + Math.min(w - 1, Math.max(0, x))) * 4 + channel] / 255;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const ink = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);
  const tint = new THREE.Color();
  const DEEP = 1.156; // the depth panels cover this much, in the same units as x and y
  let n = 0;
  let since = performance.now();
  for (const [side, share] of [['front', 0.64], ['rim', 0.78], ['back', 1]]) {
    const until = Math.floor(count * share);
    for (let k = 1; n < until && k < count * 60; k++) {
      if (k % 512 === 0 && performance.now() - since > 5) { // a few milliseconds a frame, so the page keeps scrolling
        await new Promise((done) => setTimeout(done, 8));
        since = performance.now();
      }
      // a sequence that fills the plane without clumps, thinned by the marks
      const u = (k * 0.7548776662466927 + Math.random() * 0.002) % 1;
      const v = (k * 0.5698402909980532 + Math.random() * 0.002) % 1;
      const x = Math.floor(u * w);
      const y = Math.floor(v * h);
      const wanted = side === 'rim' ? read(2, x, y, 1) : side === 'front' ? read(2, x, y) : Math.min(0.5, read(2, x, y));
      if (wanted < 0.1 || wanted < Math.random()) continue;
      const deep = side === 'rim' ? Math.random() : side === 'front' ? 1 : 0; // 1 at the front, 0 at the back
      const z = read(1, x, y) * deep + read(4, x, y) * (1 - deep) + (Math.random() - 0.5) * 0.004;
      position.set([(u - 0.506) * 2 * (w / h), 1 - v * 2, z * DEEP - DEEP / 2], n * 3);
      let dx;
      let dy;
      let dz;
      if (side === 'rim') {
        dx = (read(2, x - 5, y, 2) - read(2, x + 5, y, 2)) * 4;
        dy = (read(2, x, y + 5, 2) - read(2, x, y - 5, 2)) * 4;
        dz = (deep - 0.5) * 0.9;
      } else {
        const panel = side === 'front' ? 1 : 4;
        const way = side === 'front' ? 1 : -1;
        const slope = (DEEP * h) / 2 / 6; // six pixels apart, in units of x and y
        dx = (read(panel, x - 3, y) - read(panel, x + 3, y)) * slope * way;
        dy = (read(panel, x, y + 3) - read(panel, x, y - 3)) * slope * way;
        dz = way;
      }
      const len = Math.hypot(dx, dy, dz) || 1;
      normal.set([dx / len, dy / len, dz / len], n * 3);
      const from = deep > 0.6 ? 0 : 3;
      tint.setRGB(read(from, x, y), read(from, x, y, 1), read(from, x, y, 2), THREE.SRGBColorSpace).toArray(ink, n * 3);
      for (let r = 0; r < 4; r++) rand[n * 4 + r] = Math.random();
      n += 1;
    }
  }
  return { position, normal, ink, rand, n };
}

/**
 * @param canvas       where to draw (transparent)
 * @param opts.track   the tall element the canvas is pinned in; its scroll drives everything
 * @param opts.reduced visitor asked for less motion: the portrait, gathered and still
 */
export async function createPortrait(canvas, { track, reduced = false, onReady }) {
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const image = await load('/munib-points.webp');
  const { position, normal, ink, rand, n } = await scatter(image, coarse ? 38000 : 84000);

  await new Promise(requestAnimationFrame);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, coarse ? 2 : 1.6);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 30);
  camera.position.z = DISTANCE;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position.subarray(0, n * 3), 3));
  geometry.setAttribute('aNormal', new THREE.BufferAttribute(normal.subarray(0, n * 3), 3));
  geometry.setAttribute('aInk', new THREE.BufferAttribute(ink.subarray(0, n * 3), 3));
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand.subarray(0, n * 4), 4));
  const u = (value) => ({ value });
  const U = {
    uLive: u(reduced ? 0 : 1), uTime: u(0), uIn: u(0), uOut: u(0), uPush: u(0), uDot: u(10), uAspect: u(1), uTurn: u(0), uSide: u(1),
    uPointer: u(new THREE.Vector2(9, 9)),
    uShade: u(new THREE.Color('#7a3a86')),
  };
  const material = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: true });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const S = { in: 0, out: 0, spin: -2.5, turn: -0.5 };
  const hand = { x: 0, y: 0, tx: 0, ty: 0, push: 0 };
  const size = { w: 1, h: 1, wide: true };
  let clock = 1.5;
  let onScreen = false;
  let running = false;
  let shown = false;
  let last = 0;
  let slow = 0;
  let calm;

  function pose() {
    U.uTime.value = clock;
    U.uIn.value = S.in;
    U.uOut.value = S.out;
    U.uPush.value = hand.push;
    U.uTurn.value = S.spin * (1 - S.in) ** 1.5 + S.turn + hand.x * 0.45 + (reduced ? 0 : Math.sin(clock * 0.5) * 0.09);
    points.rotation.x = 0.03 - hand.y * 0.14;
    U.uPointer.value.set(hand.x, hand.y);
  }
  function draw(_, delta) {
    if (!onScreen || document.hidden) { rest(); return; }
    const dt = Math.min(0.05, delta / 1000);
    if (!reduced) clock += dt;
    const k = 1 - Math.exp(-dt * 7);
    hand.x += (hand.tx - hand.x) * k;
    hand.y += (hand.ty - hand.y) * k;
    pose();
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady?.({ count: n }); }
    const now = performance.now();
    const gap = last ? now - last : 16;
    last = now;
    if (gap < 200) slow = gap > 28 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 20 && dpr > 0.8) { slow = 0; dpr = Math.max(0.8, dpr * 0.82); resize(); }
    if (reduced && hand.push < 0.001 && Math.abs(hand.tx - hand.x) < 0.001) rest();
  }
  function wake() { if (!running && onScreen) { running = true; last = 0; gsap.ticker.add(draw); } }
  function rest() { if (running) { running = false; gsap.ticker.remove(draw); } }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    Object.assign(size, { w, h, wide: w >= 900 && w / h > 1.05 });
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // beside the words on a wide screen, filling a narrow one
    const span = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DISTANCE;
    points.scale.setScalar(size.wide ? Math.min(0.94, (span * camera.aspect * 0.4) / 1.56) : Math.min(0.94, (span * camera.aspect * 0.92) / 1.56));
    camera.setViewOffset(w, h, size.wide ? w * 0.27 : 0, size.wide ? -h * 0.025 : -h * 0.02, w, h);
    U.uAspect.value = camera.aspect;
    U.uDot.value = h * dpr * 0.0118 * points.scale.x * (coarse ? 1.25 : 1);
    wake();
  }

  const onPointer = (ev) => {
    const r = canvas.getBoundingClientRect();
    hand.tx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    hand.ty = 1 - ((ev.clientY - r.top) / r.height) * 2;
    gsap.to(hand, { push: 1, duration: 0.4, overwrite: 'auto' });
    calm?.kill();
    calm = gsap.delayedCall(1.2, () => gsap.to(hand, { push: 0, duration: 1.2, ease: 'power2.inOut' }));
    wake();
  };
  const onVisible = () => { if (!document.hidden) wake(); };
  const area = track.parentElement;
  area.addEventListener('pointermove', onPointer, { passive: true });
  area.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', onVisible);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); else rest(); });

  let film = [];
  if (reduced) Object.assign(S, { in: 1, turn: -0.35 });
  else {
    film = [
      gsap.to(S, { in: 1, ease: 'none', scrollTrigger: { trigger: track, start: 'top 80%', end: 'top 2%', scrub: 0.6 } }),
      gsap.to(S, { turn: 0.5, ease: 'none', scrollTrigger: { trigger: track, start: 'top 80%', end: 'bottom 190%', scrub: 0.6 } }),
      gsap.to(S, { out: 1, ease: 'none', scrollTrigger: { trigger: track, start: 'bottom 195%', end: 'bottom 100%', scrub: 0.6 } }),
    ];
  }
  resize();
  await renderer.compileAsync(scene, camera);
  io.observe(canvas);

  return {
    stats: () => ({ points: n, dpr, in: S.in, out: S.out }),
    dispose() {
      rest();
      onScreen = false;
      film.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); });
      calm?.kill();
      gsap.killTweensOf(hand);
      ro.disconnect(); io.disconnect();
      area.removeEventListener('pointermove', onPointer);
      area.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', onVisible);
      geometry.dispose(); material.dispose(); renderer.dispose();
    },
  };
}
