// The last thing on the page: one field of blocks, drawn in a single call, that is a sea, then a
// tunnel through the stack's colours, then a name you can push about.
//
// Three.js owns the canvas, the vertex shader moves every block, and a GSAP timeline tied to the
// scroll owns the numbers that the shader reads. Nothing is simulated, so it plays backwards too.
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { loadSceneFonts } from './textures';

gsap.registerPlugin(ScrollTrigger);

const WIDTH = 138; // of the sea, which is also the tunnel's circumference
const LENGTH = 120; // how far it reaches before it repeats
const RADIUS = WIDTH / (Math.PI * 2);
const ZONE = 46; // length of one colour in the tunnel
const NAME_W = 40;
const NAME_AT = new THREE.Vector3(0, 10.5, -20);
const FOV = 50;

const vertex = /* glsl */ `
  attribute vec4 aCell;   // x across, row from the camera, kind (0 sea, 1 name), depth layer
  attribute vec3 aTarget; // place in the name
  attribute vec4 aRand;
  uniform float uTime, uTravel, uRoll, uTwist, uAmp, uZones, uForm, uBlast, uPush, uRing, uRingAmp, uStep, uFit, uLoose;
  uniform vec3 uPointer, uPalette[5];
  flat varying vec3 vX, vY, vZ, vColor;
  varying vec3 vLocal, vWorld;
  flat varying vec3 vHalf;
  flat varying vec2 vKind; // sea or name, own light

  const float TAU = 6.2831853;

  vec4 hash(vec2 p) {
    vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
    q += dot(q, q.wzxy + 33.33);
    return fract((q.xxyz + q.yzzw) * q.zywx);
  }

  mat3 spinAbout(vec3 a, float t) {
    float s = sin(t), c = cos(t), k = 1.0 - c;
    return mat3(a.x*a.x*k + c, a.x*a.y*k + a.z*s, a.x*a.z*k - a.y*s,
                a.x*a.y*k - a.z*s, a.y*a.y*k + c, a.y*a.z*k + a.x*s,
                a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, a.z*a.z*k + c);
  }

  void main() {
    vec3 size, at;
    mat3 turn = mat3(1.0);
    float own = 0.0;

    if (aCell.z < 0.5) {
      // rows are counted from the camera and renumbered as it moves, so the nearest is always
      // drawn first and hides the rest before they cost anything
      float pitch = LENGTH / NZ;
      float row = aCell.y + floor(uTravel / pitch);
      float along = 14.0 - (aCell.y - fract(uTravel / pitch)) * pitch;
      float x = aCell.x * WIDTH;
      float u = -mod(row, NZ) / NZ * TAU;
      vec4 chance = hash(vec2(aCell.x * NX, mod(row, NZ)));
      float v = aCell.x * TAU;
      float swell = sin(u * 5.0 + v * 2.0 + uTime * 0.7) + 0.7 * sin(u * 8.0 - v * 5.0 - uTime * 0.9) + 0.5 * sin(v * 9.0 + u * 3.0 + uTime * 0.5);
      float h = uAmp * swell + (chance.x - 0.5) * 0.35;

      float near = length(vec2(x, along) - uPointer.xz);
      h += uPush * 1.6 * exp(-near * near / 26.0);
      float ring = length(vec2(x, along) - vec2(0.0, -20.0)) - uRing;
      h += uRingAmp * 3.4 * exp(-ring * ring / 9.0);

      // in the tunnel a few blocks stand proud of the wall and beat in rings
      float depth = along - uTravel;
      float beat = pow(0.5 + 0.5 * sin(depth * 0.42 + uTime * 2.2), 6.0);
      h += uZones * (step(0.9, chance.y) * (1.0 + chance.z * 4.2) + beat * 0.7);

      // bend the flat sea round until its two edges meet overhead
      float r = RADIUS / max(uRoll, 0.004);
      float a = x / r;
      a += uTwist * (along - 14.0);
      vec3 up = vec3(-sin(a), cos(a), 0.0);
      float tall = 5.0;
      at = vec3(0.0, r, along) - up * (r - h + tall * 0.5);
      turn = mat3(vec3(cos(a), sin(a), 0.0), up, vec3(0.0, 0.0, 1.0));
      size = vec3(0.9, tall, 0.9) * vec3(WIDTH / NX, 1.0, LENGTH / NZ);

      float crest = clamp(swell / 3.2 + 0.46 + uRingAmp * exp(-ring * ring / 9.0) + uPush * 0.5 * exp(-near * near / 26.0), 0.0, 1.0);
      vec3 sea = mix(uPalette[4] * 0.16, uPalette[4], smoothstep(0.1, 0.55, crest));
      sea = mix(sea, uPalette[3], smoothstep(0.5, 0.8, crest));
      sea = mix(sea, uPalette[1], smoothstep(0.8, 0.96, crest));
      float zone = floor(-depth / ZONE);
      vec3 wall = uPalette[int(mod(zone, 5.0))] * (0.22 + 0.75 * chance.w * chance.w);
      float seam = smoothstep(0.035, 0.0, abs(fract(-depth / ZONE) - 0.5) * -1.0 + 0.5);
      vColor = mix(sea, wall, uZones);
      vColor = mix(vColor, vec3(1.0, 0.86, 0.5), uZones * seam);
      own = uZones * (beat * 0.8 + seam * 1.1) + 0.25 * smoothstep(0.85, 1.0, crest) * (1.0 - uZones);
    } else {
      // loose in the tunnel, then each block finds its own place in the name
      float t = clamp(uForm * 1.75 - aRand.x * 0.35 - (aTarget.x / NAME_W + 0.5) * 0.4, 0.0, 1.0);
      t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
      float a = aRand.y * TAU + uTime * 0.15 + uTwist * 12.0;
      float r = 5.5 + aRand.z * 12.0;
      vec3 loose = vec3(cos(a) * r, RADIUS + sin(a) * r, mod(aRand.w * LENGTH + uTravel * 1.25, LENGTH) - LENGTH + 14.0);
      vec3 home = vec3(aTarget.xy * uFit, aTarget.z * uFit) + NAME_AT;

      vec3 away = normalize(aRand.yzw - vec3(0.5, 0.35, 0.3));
      float near = length(home.xy - uPointer.xy) / uFit;
      float push = uPush * exp(-near * near / 14.0);
      vec3 placed = home + away * uBlast * (7.0 + aRand.x * 20.0) * mix(0.55, 1.0, uFit)
        + vec3(normalize(home.xy - uPointer.xy + 0.001) * 1.1, -3.2 - 2.4 * aRand.x) * push * uFit;
      float arc = sin(t * 3.14159);
      at = mix(loose, placed, t) + vec3(0.0, arc * 3.0 * (aRand.y - 0.3), arc * 5.0 * aRand.z);
      float tumble = (1.0 - t) * (uTime * (0.4 + aRand.x) + aRand.y * 9.0) + uBlast * (2.0 + 5.0 * aRand.z) + push * (aRand.w - 0.5) * 3.0;
      turn = spinAbout(normalize(aRand.xyz - 0.45), tumble);
      size = vec3(uStep * 0.93) * mix(0.8 * uLoose * step(0.76, aRand.x), uFit, t); // most wait unseen: a crowd of them reads as confetti
      vColor = mix(aRand.z < 0.72 ? vec3(0.93, 0.9, 0.96) : uPalette[1], aCell.w < 0.5 ? vec3(0.93, 0.9, 0.96) : uPalette[1], smoothstep(0.35, 0.9, t));
      own = aCell.w < 0.5 ? 0.22 : 0.3;
    }

    vLocal = position * size;
    vHalf = size * 0.5;
    vX = turn[0]; vY = turn[1]; vZ = turn[2];
    vKind = vec2(aCell.z, own);
    vec3 world = turn * vLocal + at;
    vWorld = world;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uFog, uGlow, uGlowAt;
  uniform float uGlowPower, uFar, uHalo;
  flat varying vec3 vX, vY, vZ, vColor;
  varying vec3 vLocal, vWorld;
  flat varying vec3 vHalf;
  flat varying vec2 vKind;

  void main() {
    // which face this is, and a bevel drawn rather than modelled
    vec3 gap = vHalf - abs(vLocal);
    vec3 face = step(gap, min(gap.yzx, gap.zxy) + 1e-5);
    vec3 side = sign(vLocal);
    float w = min(vHalf.x, vHalf.z) * 0.3;
    vec3 n = normalize(face * side + (1.0 - face) * side * smoothstep(w, 0.0, gap) * 0.85);
    vec3 N = normalize(vX * n.x + vY * n.y + vZ * n.z);

    vec3 toEye = cameraPosition - vWorld;
    float dist = length(toEye);
    vec3 V = toEye / dist;

    float key = max(0.0, dot(N, normalize(vec3(-0.45, 0.8, 0.62))));
    float fill = 0.5 + 0.5 * N.y;
    vec3 toGlow = uGlowAt - vWorld;
    float g = length(toGlow);
    float lamp = max(0.0, dot(N, toGlow / g) * 0.8 + 0.2) * uGlowPower / (1.0 + g * g * 0.006);

    vec3 col = vColor * (0.2 + 0.32 * fill + 0.85 * key) + vColor * uGlow * lamp;
    float shine = pow(max(0.0, dot(N, normalize(V + normalize(vec3(-0.45, 0.8, 0.62))))), 48.0);
    float edge = pow(1.0 - max(0.0, dot(N, V)), 4.0);
    col += shine * 0.35 + edge * uFog * 0.5;
    if (vKind.x < 0.5) col *= 0.12 + 0.88 * exp(-(vHalf.y - vLocal.y) * 0.85); // dark between the columns
    col += vColor * vKind.y;

    float haze = 1.0 - exp(-pow(dist / uFar, 2.4));
    float off = length(V.xy);
    vec3 air = uFog + uGlow * uHalo * exp(-off * off * 42.0); // daylight at the far end
    gl_FragColor = vec4(mix(col, air, haze), 1.0);
    #include <colorspace_fragment>
  }
`;

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = position; gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0)).xyww; }
`;
const skyFragment = /* glsl */ `
  uniform vec3 uFog, uNight, uGlow;
  uniform float uHalo;
  varying vec3 vDir;
  void main() {
    float y = normalize(vDir).y;
    float off = length(normalize(vDir).xy);
    gl_FragColor = vec4(mix(uFog, uNight, smoothstep(0.0, 0.42, y)) + uGlow * uHalo * exp(-off * off * 42.0), 1.0);
    #include <colorspace_fragment>
  }
`;

/** The name as cells: one entry per filled square of a coarse raster, several layers deep. */
function nameCells(word, columns, layers) {
  const k = 8;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const font = (size) => { ctx.fontStretch = 'extra-expanded'; ctx.font = `800 ${size}px "Anybody Variable", "Arial Black", Arial, sans-serif`; };
  font(200);
  const size = (200 * columns * k) / ctx.measureText(word).width;
  canvas.width = columns * k;
  canvas.height = Math.ceil(size * 0.86);
  font(size);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(word, 0, size * 0.8);
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const rows = Math.floor(height / k);
  const found = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      let ink = 0;
      for (let y = 1; y < k; y += 2) for (let x = 1; x < k; x += 2) ink += data[((r * k + y) * width + c * k + x) * 4 + 3];
      if (ink / 16 > 118) found.push([c, r]);
    }
  }
  const top = Math.min(...found.map((f) => f[1]));
  const bottom = Math.max(...found.map((f) => f[1]));
  const step = NAME_W / columns;
  const cells = [];
  for (let z = 0; z < layers; z++) found.forEach(([c, r]) => cells.push([(c + 0.5 - columns / 2) * step, ((top + bottom) / 2 - r) * step, -z * step, z]));
  return { cells, step };
}

/**
 * @param canvas        where to draw
 * @param opts.section  the tall section whose scroll drives the timeline
 * @param opts.opening  words over the sea
 * @param opts.closing  words under the name
 * @param opts.reduced  visitor asked for less motion: the finished name, standing still
 */
export async function createFinale(canvas, { section, opening, closing, word = 'Munib', reduced = false, onReady }) {
  await loadSceneFonts();
  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 1.5);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 400);

  /* ── the blocks ── */
  const nx = coarse ? 95 : 137; // odd, so no gap between columns runs straight at the camera
  const nz = coarse ? 84 : 120;
  const { cells, step } = nameCells(word, coarse ? 92 : 132, 3);
  const count = nx * nz + cells.length;
  const cell = new Float32Array(count * 4);
  const target = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) rand[i * 4 + k] = random();
    if (i < nx * nz) cell.set([((i % nx) + 0.5) / nx - 0.5, Math.floor(i / nx), 0, 0], i * 4);
    else {
      const [x, y, z, layer] = cells[i - nx * nz];
      cell.set([0, 0, 1, layer], i * 4);
      target.set([x, y, z], i * 3);
    }
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = cube.index;
  geometry.setAttribute('position', cube.attributes.position);
  geometry.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 4));
  geometry.setAttribute('aTarget', new THREE.InstancedBufferAttribute(target, 3));
  geometry.setAttribute('aRand', new THREE.InstancedBufferAttribute(rand, 4));
  geometry.instanceCount = count;

  const color = (c) => new THREE.Color(c);
  const n = (v) => ({ value: v });
  const U = {
    uTime: n(0), uTravel: n(0), uRoll: n(0), uTwist: n(0), uAmp: n(1), uZones: n(0), uForm: n(0), uBlast: n(0), uPush: n(0),
    uRing: n(0), uRingAmp: n(0), uStep: n(step), uFit: n(1), uLoose: n(0), uPointer: n(new THREE.Vector3(0, 200, 0)),
    uPalette: n(['#cdb8e8', '#ffd21f', '#0f8f8c', '#d41243', '#7d1773'].map(color)), // the page's layers, in order
    uFog: n(color('#5a1156')), uNight: n(color('#210b27')), uGlow: n(color('#ffb51f')), uGlowAt: n(new THREE.Vector3()), uGlowPower: n(0), uHalo: n(0), uFar: n(70),
  };
  const f = (x) => x.toFixed(4);
  const material = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: { WIDTH: f(WIDTH), LENGTH: f(LENGTH), RADIUS: f(RADIUS), ZONE: f(ZONE), NAME_W: f(NAME_W), NX: f(nx), NZ: f(nz), NAME_AT: `vec3(${NAME_AT.toArray().map(f).join(',')})` },
  });
  const blocks = new THREE.Mesh(geometry, material);
  blocks.frustumCulled = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: skyVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false }));
  sky.frustumCulled = false;
  sky.renderOrder = 1; // after the blocks, so it only fills what they leave
  scene.add(blocks, sky);

  await renderer.compileAsync(scene, camera); // on the driver's own threads, so scrolling never waits

  /* ── the film: one timeline, ten units long, scrubbed by the scroll ── */
  const S = { travel: 0, roll: 0.1, twist: 0, amp: 1, zones: 0, form: 0, loose: 0, y: 6.5, z: 14, look: 4.5, bank: 0, glow: 0, halo: 0, far: 72 };
  const film = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  film
    .to(S, { travel: 34, ease: 'none', duration: 2.4 }, 0)
    .to(S, { travel: 318, ease: 'sine.inOut', duration: 5.4 }, 2.4)
    .to(S, { travel: 330, ease: 'none', duration: 2.2 }, 7.8)
    .to(S, { y: 4.6, duration: 1.6 }, 0)
    .to(S, { roll: 1, duration: 2.1 }, 1.7)
    .to(S, { y: RADIUS, look: RADIUS, duration: 1.9 }, 1.8)
    .to(S, { zones: 1, amp: 0.25, loose: 1, duration: 1.2 }, 2.4)
    .to(S, { glow: 5, far: 84, halo: 1.1, duration: 1.4 }, 2.6)
    .to(S, { twist: 0.028, duration: 1.8 }, 3)
    .to(S, { bank: 0.5, duration: 1.8, ease: 'sine.inOut' }, 2.8)
    .to(S, { bank: 0, twist: 0, duration: 1.7, ease: 'sine.inOut' }, 4.8)
    .to(S, { roll: 0.06, duration: 1.9 }, 5.9)
    .to(S, { y: 9.5, look: 7.2, z: 15, duration: 2.2 }, 5.9)
    .to(S, { zones: 0, amp: 0.5, duration: 1.4 }, 6.1)
    .to(S, { halo: 0, duration: 1.1 }, 5.9)
    .to(S, { glow: 3.2, far: 78, duration: 1.4 }, 6.4)
    .to(S, { form: 1, ease: 'none', duration: 2.6 }, 6.5)
    .to({}, { duration: 0.6 }, 9.4);
  if (!reduced) {
    film.to(opening, { yPercent: -60, autoAlpha: 0, ease: 'power2.in', duration: 0.8 }, 1.1)
      .fromTo(closing, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.7 }, 8.7);
  }

  /* ── what a hand does to it ── */
  const hand = { push: 0, x: 0, y: 0, tx: 0, ty: 0, blast: 0, ring: 0, ringAmp: 0 };
  const ray = new THREE.Raycaster();
  const wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), -NAME_AT.z);
  const hit = new THREE.Vector3();
  let restPush;
  const reach = (amount) => { gsap.to(hand, { push: amount, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }); restPush?.kill(); restPush = gsap.delayedCall(1.6, () => gsap.to(hand, { push: 0, duration: 1.4, ease: 'power2.inOut' })); };

  const onPointer = (ev) => {
    const r = canvas.getBoundingClientRect();
    hand.tx = ((ev.clientX - r.left) / r.width) * 2 - 1;
    hand.ty = 1 - ((ev.clientY - r.top) / r.height) * 2;
    reach(1);
    wake();
  };
  function knock() {
    if (knock.film?.isActive()) return;
    const ring = { ring: 46, ringAmp: 0, duration: reduced ? 0.01 : 2.2, ease: 'power1.out' };
    Object.assign(hand, { ring: 0, ringAmp: reduced ? 0 : 1 });
    knock.film = gsap.timeline({ onUpdate: wake })
      .to(hand, { blast: 1, duration: 0.9, ease: 'expo.out' }, 0)
      .to(hand, ring, 0)
      .to(hand, { blast: 0, duration: 2.2, ease: 'elastic.out(1, 0.55)' }, reduced ? 1.2 : 1.15);
  }

  /* ── drawing ── */
  let clock = 0;
  let onScreen = false;
  let running = false;
  let shown = false;
  let slow = 0;
  let last = 0;
  let aspect = 1;

  function pose() {
    camera.position.set(hand.x * 1.6 * (1 - S.roll * 0.6), S.y + hand.y * 0.8, S.z);
    camera.lookAt(0, S.look, -22);
    camera.rotateZ(S.bank);
    camera.updateMatrixWorld();
    ray.setFromCamera({ x: hand.x, y: hand.y }, camera);
    if (ray.ray.intersectPlane(wall, hit)) U.uPointer.value.copy(hit);
    U.uTime.value = clock;
    U.uTravel.value = S.travel + clock * 2.2 * (reduced ? 0 : 1);
    U.uRoll.value = S.roll; U.uTwist.value = S.twist; U.uAmp.value = S.amp; U.uZones.value = S.zones;
    U.uForm.value = S.form; U.uLoose.value = S.loose; U.uFar.value = S.far; U.uGlowPower.value = S.glow;
    U.uHalo.value = S.halo;
    U.uPush.value = hand.push; U.uBlast.value = hand.blast; U.uRing.value = hand.ring; U.uRingAmp.value = hand.ringAmp;
    U.uGlowAt.value.set(0, gsap.utils.interpolate(4, RADIUS, S.zones), gsap.utils.interpolate(-27, -62, S.zones));
  }
  function draw(_, delta) {
    if (!onScreen || document.hidden) { rest(); return; }
    const dt = Math.min(0.05, delta / 1000);
    if (!reduced) clock += dt;
    const k = 1 - Math.exp(-dt * 6);
    hand.x += (hand.tx - hand.x) * k;
    hand.y += (hand.ty - hand.y) * k;
    pose();
    renderer.render(scene, camera);
    if (!shown) { shown = true; onReady?.({ count }); }
    const gap = last ? performance.now() - last : 16;
    last = performance.now();
    if (gap < 200) slow = gap > 28 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 20 && dpr > 0.7) { slow = 0; dpr = Math.max(0.7, dpr * 0.82); resize(); }
    if (reduced && !knock.film?.isActive() && hand.push < 0.001 && Math.abs(hand.tx - hand.x) < 0.001) rest();
  }
  function wake() { if (!running && onScreen) { running = true; last = 0; gsap.ticker.add(draw); } }
  function rest() { if (running) { running = false; gsap.ticker.remove(draw); } }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // the name spans the screen it is on
    const span = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (15 - NAME_AT.z) * aspect;
    U.uFit.value = Math.min(1, (span * 0.86) / NAME_W);
    wake();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); else rest(); });
  io.observe(canvas);
  const onVisible = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVisible);
  section.addEventListener('pointermove', onPointer, { passive: true });
  section.addEventListener('pointerdown', onPointer, { passive: true });

  let trigger;
  let late;
  if (reduced) film.progress(1);
  else {
    trigger = ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.7, animation: film });
    // sections above may still change height as they load
    late = new ResizeObserver(() => { clearTimeout(late.id); late.id = setTimeout(() => ScrollTrigger.refresh(), 200); });
    late.observe(document.body);
  }
  resize();
  pose();

  return {
    knock,
    renderAt(p, t = 0) { trigger?.disable(false); film.progress(p); clock = t; pose(); renderer.render(scene, camera); },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr, count }),
    dispose() {
      rest();
      onScreen = false;
      trigger?.kill();
      film.kill();
      knock.film?.kill();
      restPush?.kill();
      gsap.killTweensOf(hand);
      ro.disconnect(); io.disconnect(); late?.disconnect(); clearTimeout(late?.id);
      document.removeEventListener('visibilitychange', onVisible);
      section.removeEventListener('pointermove', onPointer);
      section.removeEventListener('pointerdown', onPointer);
      geometry.dispose(); cube.dispose(); sky.geometry.dispose(); sky.material.dispose(); material.dispose();
      renderer.dispose();
    },
  };
}
