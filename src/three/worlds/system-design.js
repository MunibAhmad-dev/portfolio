// A product as a small city of machines, with its traffic running through it. It starts as one
// server and grows a part per stop; every dot is a request that finds its own way through
// whatever is standing at that moment.
import * as THREE from 'three';
import { at, plate, rbox } from '../models';
import { along, card, clamp, hash, label, lerp, makeSparks, many, pop, smooth, v3 } from '../kit';

const bulb = (color, r = 0.07) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
const AMBER = '#ffd21f';

export default async function build({ M, set, lamp, coarse, breath }) {
  /* the ground: a drawing board */
  const step = 1.2;
  const half = 12;
  const grid = [];
  for (let i = -half; i <= half; i++) grid.push(i * step, 0, -half * step, i * step, 0, half * step, -half * step, 0, i * step, half * step, 0, i * step);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(grid, 3));
  set.add(at(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: '#8d5fa8', transparent: true, opacity: 0.2, depthWrite: false })), 0, 0.005, 0));

  const nodes = {};
  /** A thing standing on the board from stop `from` on. */
  const node = (name, from, x, z, height, title, ...parts) => {
    const g = new THREE.Group();
    const body = new THREE.Group();
    body.add(...parts);
    g.add(body);
    const tag = card(title.length * 0.2 + 0.6, 0.6, M.shell, label(title, '', { size: 0.46, align: 'center' }), { d: 0.08, r: 0.12 });
    g.add(at(tag, 0, height + 0.56, 0));
    set.add(at(g, x, 0, z));
    nodes[name] = { g, body, tag, from, x, z, height, top: v3(x, height * 0.55, z), up: 0 };
    return nodes[name];
  };

  /* visitors: a crowd of pegs */
  const PEGS = 26;
  const pegGeo = new THREE.CapsuleGeometry(0.16, 0.34, 6, 14);
  const pegs = many(pegGeo, M.card, PEGS);
  const crowd = Array.from({ length: PEGS }, (_, i) => ({ x: -5.6 - hash(i) * 2.0, z: -2.9 + (i / (PEGS - 1)) * 5.8 + (hash(i + 5) - 0.5) * 0.5 }));
  const peg = ['#cdb8e8', '#ffffff', '#ffd21f', '#e8829c'].map((c) => new THREE.Color(c));
  crowd.forEach((_, i) => pegs.setColorAt(i, peg[i % 4]));
  set.add(pegs);

  const rack = () => {
    const parts = [at(rbox(1.3, 1.9, 1.1, 0.1, M.shell), 0, 0.98, 0)];
    for (let i = 0; i < 4; i++) parts.push(at(rbox(1.06, 0.3, 0.06, 0.02, M.night), 0, 0.42 + i * 0.4, 0.54), at(bulb(AMBER, 0.05), 0.38, 0.42 + i * 0.4, 0.58));
    return parts;
  };
  const servers = [-0.75, 0.75, -2.35, 2.35].map((z, i) => {
    const n = node(`s${i}`, i === 0 ? 0 : 2, 0.2, z * 1.12, 1.95, `Server ${i + 1}`, ...rack());
    n.box = n.body.children[0];
    n.leds = n.body.children.filter((c) => c.material.isMeshBasicMaterial);
    n.alive = 1;
    n.want = 1;
    return n;
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.13, 18, 56), M.yellow);
  const balancer = node('lb', 2, -3.2, 0, 1.7, 'Load balancer', at(plate(1.7, 1.7, 0.3, 0.3, M.plum), 0, 0, 0), at(ring, 0, 1.15, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 18), M.yellow), 0, 1.15, 0));

  const drum = (mat) => [0, 1, 2].flatMap((i) => [at(new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.5, 48), mat), 0, 0.32 + i * 0.62, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.12, 48), M.night), 0, 0.63 + i * 0.62, 0)]);
  const db = node('db', 0, 6.4, 0, 2.05, 'Database', ...drum(M.green));
  node('copy', 5, 7.6, -2.7, 2.05, 'Copy', ...drum(M.lavender));
  await breath();

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), M.yellow);
  const cache = node('cache', 3, 3.4, -2.3, 1.75, 'Cache', at(plate(1.5, 1.5, 0.3, 0.28, M.crimson), 0, 0, 0), at(gem, 0, 1.2, 0));

  /* the queue: a belt of parcels and two workers at the end of it */
  const belt = node('queue', 4, 3.6, 4.1, 0.62, 'Queue', at(rbox(4.8, 0.36, 1.0, 0.14, M.graphite), 0, 0.24, 0), at(rbox(4.5, 0.05, 0.8, 0.02, M.night), 0, 0.44, 0));
  belt.tag.position.set(-1.5, 1.35, -0.3);
  const JOBS = 8;
  const parcels = many(rbox(0.36, 0.34, 0.42, 0.05, M.crimson).geometry, M.card, JOBS);
  const inks = ['#d41243', '#ffd21f', '#cdb8e8'].map((c) => new THREE.Color(c));
  for (let i = 0; i < JOBS; i++) parcels.setColorAt(i, inks[i % 3]);
  set.add(parcels);
  const workers = [3.5, 4.75].map((z, i) => {
    const arm = at(rbox(0.7, 0.16, 0.2, 0.05, M.yellow), -0.5, 0.95, 0);
    const n = node(`w${i}`, 4, 7.4, z, 1.1, 'Worker', at(rbox(0.95, 1.05, 0.8, 0.12, M.plum), 0, 0.53, 0), arm);
    n.arm = arm;
    n.tag.visible = i === 0;
    return n;
  });

  /* pipes along the ground, each standing while both its ends do */
  const pipes = [];
  const pipe = (a, b, color) => {
    const A = nodes[a];
    const B = nodes[b];
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.09), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    const len = Math.hypot(B.x - A.x, B.z - A.z);
    m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
    set.add(at(m, (A.x + B.x) / 2, 0.035, (A.z + B.z) / 2));
    pipes.push({ m, A, B, len });
  };
  servers.forEach((_, i) => { pipe('lb', `s${i}`, '#a77bc4'); pipe(`s${i}`, 'db', '#4b9d97'); pipe(`s${i}`, 'cache', '#c9496b'); });
  pipe('db', 'copy', '#cdb8e8');
  servers.forEach((_, i) => pipe(`s${i}`, 'queue', '#7c4a93'));
  await breath();

  /* the watch: a board of live numbers behind the city */
  const board = new THREE.Group();
  set.add(board);
  board.add(rbox(9.6, 4.2, 0.22, 0.1, M.graphite));
  const LIVE = 40;
  const live = many(new THREE.BoxGeometry(0.11, 1, 0.12), new THREE.MeshBasicMaterial({ toneMapped: false }), LIVE);
  const calm = new THREE.Color('#1fd1a5');
  const alarm = new THREE.Color('#ff2b5e');
  const tint = new THREE.Color();
  for (let i = 0; i < LIVE; i++) live.setColorAt(i, calm);
  board.add(at(live, 0, 0, 0.17));
  const dial = (title, sub, x) => { const g = card(2.8, 1.0, M.night, label(title, sub, { bg: '#3a1846', ink: '#ffffff', size: 0.3 }), { d: 0.08, r: 0.12 }); board.add(at(g, x, 1.32, 0.18)); return g; };
  dial('120 ms', 'Response time', -3.1);
  dial('14 jobs', 'Queue length', 0);
  dial('0.1%', 'Errors', 3.1);
  const bell = new THREE.Group();
  bell.add(card(3.5, 0.9, M.crimson, label('Response time is high', 'Message sent to Munib', { bg: '#d41243', ink: '#ffffff', size: 0.27 }), { d: 0.14, r: 0.16 }));
  board.add(bell);

  /* the traffic */
  const DOTS = coarse ? 70 : 130;
  const sparks = makeSparks(DOTS);
  set.add(sparks.points);
  const ask = new THREE.Color(AMBER);
  const answer = new THREE.Color('#ffffff');
  const quick = new THREE.Color('#ff7d9c');
  const job = new THREE.Color('#cdb8e8');
  const p = v3();
  const home = v3();
  let manual = false;

  return {
    shots: [
      { az: -28, el: 27, w: 18.5, h: 9.6, at: [0.4, 0.9, 0.4], turn: 14 },
      { az: -14, el: 22, w: 16.2, h: 7.4, at: [0, 1.0, 0], turn: 10 },
      { az: -32, el: 26, w: 15.6, h: 8.4, at: [-0.4, 0.9, 0], turn: 14 },
      { az: 24, el: 24, w: 12.8, h: 7.8, at: [2.0, 1.0, -0.4], turn: -14 },
      { az: 16, el: 24, w: 13.6, h: 7.8, at: [2.4, 0.8, 1.2], turn: 12 },
      { az: -24, el: 25, w: 14.4, h: 8.4, at: [2.3, 0.9, 0.4], turn: -14 },
      { az: -8, el: 13, w: 18.6, h: 11.0, at: [0.1, 2.8, -1.2], turn: 14 },
    ],
    /** The stop's button: switches one more server off, or on again. */
    act(on) { manual = on; },
    pose(S) {
      const idle = S.reduced ? 0 : 1;
      Object.values(nodes).forEach((n, i) => {
        // everything stands behind the title; the tour then takes it back to one server
        const later = n.from > 1 ? S.reached(n.from) : 1;
        const first = S.i === 0 ? 1 - smooth(0, 0.6, S.e) : 0;
        n.up = pop(clamp(Math.max(later, n.from > 1 ? first : 1) * 1.25 - (n.from > 1 ? (i % 4) * 0.07 : 0)));
        n.g.visible = n.up > 0.01;
        n.g.position.y = lerp(-n.height - 1.2, 0, n.up);
        n.tag.rotation.y = -0.2;
      });
      pegs.count = Math.round(lerp(S.i === 0 ? PEGS : 7, PEGS, Math.max(S.reached(2), S.i === 0 ? 1 - S.e : 0)));
      // where the city is the subject, the visitors step out and their requests begin at the balancer
      const outside = 1 - clamp(S.near(3) + S.near(4) + S.near(5));
      crowd.forEach((c, i) => pegs.userData.put(i, c.x, 0.34 + Math.abs(Math.sin(S.t * 1.6 + i * 1.7)) * 0.07 * idle, c.z, 0, 0, 0, Math.max(0.001, outside)));
      pegs.instanceMatrix.needsUpdate = true;

      /* one server goes by itself; the visitor may switch off another */
      const failing = S.i === 5;
      servers[1].want = failing && S.hold > 0.3 ? 0 : 1;
      servers[3].want = failing && manual ? 0 : 1;
      servers.forEach((n) => {
        n.alive = S.reduced ? n.want : n.alive + (n.want - n.alive) * (1 - Math.exp(-S.dt * 5));
        const down = 1 - n.alive;
        n.body.rotation.z = down * 0.09;
        n.body.position.y = down * -0.12;
        n.box.material = down > 0.5 ? M.night : M.shell;
        n.leds.forEach((l, k) => { l.material.color.set(down > 0.5 ? '#d41243' : AMBER); l.scale.setScalar(down > 0.5 ? (k ? 0.001 : 2 + Math.sin(S.t * 7) * 0.6 * idle) : 0.8 + 0.5 * Math.max(0, Math.sin(S.t * (5 + k) + k * 2 + n.z))); });
      });
      pipes.forEach(({ m, A, B, len }) => { const k = Math.min(A.up, B.up) * (A.alive ?? 1); m.visible = k > 0.02; m.scale.x = Math.max(0.001, len * clamp(k)); });
      ring.rotation.set(Math.PI / 2 + Math.sin(S.t * 0.9) * 0.3 * idle, S.t * 0.8 * idle, 0);
      gem.rotation.y = S.t * 0.9 * idle;
      gem.position.y = 1.2 + Math.sin(S.t * 1.6) * 0.07 * idle;

      const busy = nodes.queue.up;
      parcels.visible = busy > 0.02;
      for (let i = 0; i < JOBS; i++) {
        const t = ((S.reduced ? 0.1 : S.t * 0.09) + i / JOBS) % 1;
        parcels.userData.put(i, 1.45 + t * 4.5, 0.64 - (1 - clamp(busy)) * 3 + Math.sin(Math.PI * clamp((t - 0.94) / 0.06)) * 0.2, 4.1, 0, 0, 0, Math.max(0.001, smooth(0, 0.05, t) * (1 - smooth(0.95, 1, t))));
      }
      parcels.instanceMatrix.needsUpdate = true;
      workers.forEach((w, i) => { w.arm.rotation.z = Math.sin(S.t * 3.2 + i * 1.6) * 0.5 * idle; });

      /* each dot picks a visitor, a server that is up, and where its answer comes from */
      const hasLb = balancer.up > 0.6;
      const hasCache = cache.up > 0.6;
      const hasQueue = busy > 0.6;
      const alive = servers.filter((n) => n.up > 0.6 && n.alive > 0.5);
      const load = S.i === 0 ? 1 - S.e * 0.75 : S.i === 1 ? lerp(0.25, 1, S.e) : 1;
      for (let i = 0; i < DOTS; i++) {
        const pace = S.t * (0.15 + hash(i) * 0.04) + hash(i + 31);
        const trip = Math.floor(pace);
        const t = pace - trip;
        const r = hash(i * 7.3 + trip * 1.7);
        if (S.reduced ? i % 2 : i / DOTS > load) { sparks.set(i, p, 0); continue; }
        const c = crowd[Math.floor(r * 997) % pegs.count];
        const s = alive[Math.floor(hash(i + trip * 3.1) * alive.length)] ?? servers[0];
        home.set(c.x, 0.7, c.z);
        const way = !hasLb ? [home, s.top] : outside > 0.5 ? [home, balancer.top, s.top] : [balancer.top, s.top];
        const kind = hasQueue && r > 0.8 ? 'job' : hasCache && r < 0.6 ? 'cache' : 'db';
        const goal = kind === 'job' ? p.set(1.5, 0.7, 4.1).clone() : kind === 'cache' ? cache.top : db.top;
        if (kind === 'job') { // left in the queue; nobody waits for it
          along([...way, goal], t, p);
          sparks.tint(i, job);
        } else {
          const turnAt = kind === 'cache' ? 0.42 : 0.5; // a remembered answer comes back sooner
          const done = kind === 'cache' ? 0.8 : 1;
          const back = t > turnAt;
          if (t > done) { sparks.set(i, p, 0); continue; }
          along([...way, goal], back ? 1 - (t - turnAt) / (done - turnAt) : t / turnAt, p);
          sparks.tint(i, back ? (kind === 'cache' ? quick : answer) : ask);
          p.z += back ? 0.12 : -0.12;
        }
        p.y += Math.sin(t * Math.PI * 6) * 0.05 + 0.1;
        sparks.set(i, p, 0.3);
      }
      sparks.flush();

      const watch = S.reached(6);
      board.visible = watch > 0.01;
      board.position.set(0.4, lerp(-4, 5.9, pop(watch)), -5.4);
      board.rotation.x = -0.06;
      const trouble = S.i === 6 ? smooth(0.4, 0.5, S.hold) : 0;
      for (let i = 0; i < LIVE; i++) {
        const k = S.t * 1.2 + i * 0.5;
        const late = smooth(LIVE - 12, LIVE - 1, i) * trouble;
        const h = 0.5 + 0.28 * Math.sin(k) * idle + 0.2 * Math.sin(k * 2.3 + 1) * idle + late * 1.35;
        live.userData.put(i, -4.35 + i * 0.223, -1.75 + h / 2, 0, 0, 0, 0, 1, h, 1);
        live.setColorAt(i, tint.copy(calm).lerp(alarm, late));
      }
      live.instanceMatrix.needsUpdate = true;
      live.instanceColor.needsUpdate = true;
      const rang = pop(clamp((trouble - 0.6) / 0.4));
      bell.visible = rang > 0.01;
      bell.scale.setScalar(Math.max(0.001, rang));
      bell.position.set(2.9, -2.1, 0.6 + Math.sin(S.t * 9) * 0.03 * idle);

      lamp.position.set(-1, 5, 2);
      lamp.intensity = 26;
    },
  };
}
