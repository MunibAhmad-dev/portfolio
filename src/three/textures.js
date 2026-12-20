// Everything printed or shown on the machine is drawn here on canvases, so the scene needs no
// downloads beyond the project screenshots. The figures describe ONE sale (INV-1042, Rs. 4,790)
// and must agree wherever that sale turns up: screen, database record, phone.
import * as THREE from 'three';

const SANS = '"Instrument Sans Variable", "Instrument Sans", Arial, sans-serif';
const WIDE = '"Anybody Variable", "Arial Black", Arial, sans-serif';
export const INK = '#210b27';
export const PLUM = '#7d1773';
export const YELLOW = '#ffd21f';
const SOFT = '#6a5671';

export async function loadSceneFonts() {
  if (!document.fonts?.load) return;
  const wait = Promise.all([
    document.fonts.load('600 24px "Instrument Sans Variable"', 'Rs 0'),
    document.fonts.load('800 40px "Anybody Variable"', 'API'),
  ]).catch(() => {});
  // A slow font must never hold the page back.
  await Promise.race([wait, new Promise((r) => setTimeout(r, 2000))]);
}

export function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx, texture, w, h };
}

export function text(ctx, str, x, y, { size = 24, weight = 500, color = INK, align = 'left', font = SANS, stretch = 'normal' } = {}) {
  ctx.fontStretch = stretch;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function box(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A panel w × d units, drawn at `k` pixels per unit. `paint` gets pixel sizes. */
export function panel(w, d, paint, k = 300) {
  const s = surface(Math.round(w * k), Math.round(d * k));
  paint(s.ctx, s.w, s.h);
  s.texture.needsUpdate = true;
  return s.texture;
}

/* ── Interface: the till screen, split into the parts that lift off it ─────── */

export const screenBase = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = '#e8e0ef';
  ctx.fillRect(0, 0, W, H);
  box(ctx, 0, 0, W, 128, 0, '#ffffff');
  text(ctx, 'OsaTech', 62, 84, { size: 54, weight: 800, color: PLUM, font: WIDE });
  ['Sell', 'Stock', 'Khata', 'Reports'].forEach((t, i) => text(ctx, t, 560 + i * 200, 80, { size: 40, weight: i ? 500 : 700, color: i ? SOFT : INK }));
  box(ctx, W - 290, 34, 230, 62, 31, '#c9f0d8');
  text(ctx, 'Online', W - 175, 79, { size: 36, weight: 700, color: '#0b5c33', align: 'center' });
});

export const billCard = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Current sale', 54, 92, { size: 46, weight: 700 });
  text(ctx, 'INV-1042', W - 54, 92, { size: 40, color: SOFT, align: 'right' });
  [['Basmati rice 5 kg', '2,450'], ['Cooking oil 3 L', '1,980'], ['Sugar 2 kg', '360']].forEach(([n, a], i) => {
    const y = 196 + i * 116;
    ctx.fillStyle = '#e8e0ef';
    ctx.fillRect(54, y - 66, W - 108, 3);
    text(ctx, n, 54, y + 12, { size: 44, weight: 600 });
    text(ctx, a, W - 54, y + 12, { size: 44, weight: 600, align: 'right' });
  });
}, 300);

export const totalCard = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = PLUM;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Total', 48, 86, { size: 44, color: '#fff' });
  text(ctx, 'Rs. 4,790', 48, H - 56, { size: 92, weight: 800, color: '#fff' });
});

export const buttonCard = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'Complete sale', W / 2, H / 2 + 20, { size: 58, weight: 700, align: 'center' });
});

export const chartCard = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'This week', 54, 92, { size: 46, weight: 700 });
});

export const customerCard = (w, d) => panel(w, d, (ctx, W, H) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  box(ctx, 44, H / 2 - 52, 104, 104, 52, '#0d7474');
  text(ctx, 'B', 96, H / 2 + 20, { size: 56, weight: 700, color: '#fff', align: 'center' });
  text(ctx, 'Bilal Ahmed', 180, H / 2 - 4, { size: 44, weight: 700 });
  text(ctx, 'Paying cash', 180, H / 2 + 48, { size: 36, color: SOFT });
});

/* ── Labels ──────────────────────────────────────────────────────────────── */

/** White lettering on nothing, for printing on a chip or an edge. */
export function decal(w, d, title, { sub, color = '#ffffff', size = 60, k = 260, wide = false, align = 'center' } = {}) {
  return panel(w, d, (ctx, W, H) => {
    const x = align === 'center' ? W / 2 : 0;
    const opts = { weight: wide ? 800 : 600, color, align, font: wide ? WIDE : SANS };
    ctx.font = `${opts.weight} ${size}px ${opts.font}`;
    const fit = Math.min(1, (W * 0.92) / ctx.measureText(title).width);
    text(ctx, title, x, H / 2 + size * fit * (sub ? 0.08 : 0.35), { ...opts, size: size * fit });
    if (sub) text(ctx, sub, x, H / 2 + size * 0.75, { size: size * 0.42, weight: 500, color, align });
  }, k);
}

/* ── Database: the record the sale becomes ───────────────────────────────── */

export const recordCard = (w, h) => panel(w, h, (ctx, W, H) => {
  ctx.fillStyle = YELLOW;
  ctx.fillRect(0, 0, W, H);
  const rows = [['invoice', 'INV-1042'], ['total_paisa', '479000'], ['status', 'paid']];
  rows.forEach(([k, v], i) => {
    const y = H * (0.28 + i * 0.28);
    text(ctx, k, 40, y, { size: H * 0.15, weight: 500 });
    text(ctx, v, W - 40, y, { size: H * 0.17, weight: 700, align: 'right' });
  });
}, 420);

/* ── The phone ───────────────────────────────────────────────────────────── */

export function phoneScreen() {
  const s = surface(720, 1480);
  const { ctx, w, h } = s;
  ctx.fillStyle = '#f2edf6';
  ctx.fillRect(0, 0, w, h);
  text(ctx, '6:42', 56, 76, { size: 34, weight: 700 });
  text(ctx, 'Al-Madina Store', 48, 190, { size: 54, weight: 700 });
  text(ctx, 'Synced just now', 48, 244, { size: 32, color: SOFT });
  box(ctx, 40, 290, w - 80, 270, 36, PLUM);
  text(ctx, 'Sales today', 84, 360, { size: 36, color: '#fff' });
  text(ctx, 'Rs. 84,200', 84, 470, { size: 92, weight: 700, color: '#fff' });
  text(ctx, '38 bills', 84, 524, { size: 34, color: '#fff' });
  box(ctx, 40, 590, w - 80, 330, 36, '#fff');
  [42, 58, 47, 66, 54, 78, 61, 72, 69, 94].forEach((b, i, all) => {
    box(ctx, 84 + i * 56, 880 - b * 2.5, 38, b * 2.5, [9, 9, 0, 0], i === all.length - 1 ? YELLOW : '#d5c4e4');
  });
  text(ctx, 'Latest bills', 48, 1000, { size: 40, weight: 700 });
  [['Bilal Ahmed', '4,790', true], ['Noor Hotel', '12,400'], ['Walk-in', '1,850'], ['Kashif Traders', '32,000']].forEach(([n, a, hot], i) => {
    const y = 1032 + i * 116;
    box(ctx, 40, y, w - 80, 102, 26, hot ? YELLOW : '#fff');
    text(ctx, n, 78, y + 64, { size: 38, weight: 600 });
    text(ctx, a, w - 78, y + 64, { size: 40, weight: 700, align: 'right' });
  });
  s.texture.needsUpdate = true;
  return s.texture;
}

/* ── Light ───────────────────────────────────────────────────────────────── */

/** Soft round glow, tinted by the material that uses it. */
export function glow() {
  const s = surface(128, 128);
  const g = s.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,.65)');
  g.addColorStop(0.5, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  s.ctx.fillStyle = g;
  s.ctx.fillRect(0, 0, 128, 128);
  s.texture.needsUpdate = true;
  return s.texture;
}

/** Stands in for a picture that has not arrived, so its material is compiled ahead of time. */
export function blank() {
  const s = surface(2, 2);
  s.ctx.fillStyle = '#ffffff';
  s.ctx.fillRect(0, 0, 2, 2);
  s.texture.needsUpdate = true;
  return s.texture;
}
