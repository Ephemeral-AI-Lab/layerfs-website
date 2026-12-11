// Shared 2D kit for the flat (1.0-style) film. Everything draws on a 1920×1080 Canvas 2D context in screen px.
// Acts are pure functions of t: draw(c, t) must give the same picture for the same t, in any order.
export * from '/core/lib.js';
import { clamp, lerp, seg, eio, eo, hash, TAU } from '/core/lib.js';
import { COL, MONO, SANS, rr, txt } from './cards.js';
export { COL, MONO, SANS, rr, txt };

export const W = 1920, H = 1080, PAPER = '#faf9f6', NAVY = '#121a2c', DOT = '#e6e3dd';
// caption zone (top-left) that content should leave free while a caption is up: x < 1250, y < 350
export const CAP = { x1: 1250, y1: 350 };

// ---- paper -----------------------------------------------------------------------------------------
// The 1.0 page: warm off-white with a faint 24 px dot grid. dark (0..1) blends to the night navy of 1.0's recursive section.
export function paper(c, dark = 0) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.fillStyle = DOT; for (let y = 12; y < H; y += 24) for (let x = 12; x < W; x += 24) c.fillRect(x - 1, y - 1, 2, 2);
  if (dark > 0) {
    c.globalAlpha = clamp(dark); c.fillStyle = NAVY; c.fillRect(0, 0, W, H);
    c.fillStyle = '#26314a'; for (let y = 12; y < H; y += 24) for (let x = 12; x < W; x += 24) c.fillRect(x - 1, y - 1, 2, 2);
  }
  c.restore();
}

// ---- sprites (the website critters, flat, as in 1.0) ---------------------------------------------
const SPR = {};
export const SPRITES = ['axolotl', 'bat', 'bot', 'cactus', 'cloud', 'crab', 'flame', 'frog', 'ghost', 'jelly', 'penguin', 'shroom', 'snail', 'sprout'];
export async function loadSprites() {
  await Promise.all(SPRITES.map(n => new Promise((ok, no) => { const im = new Image(); im.onload = () => { SPR[n] = im; ok(); }; im.onerror = no; im.src = `assets/agents/${n}.png`; })));
}
// Bottom-centre anchor at (x, y), height h px. o: a (alpha), flip, sq (squash: >1 tall, <1 flat), rot (rad), shadow (default on), lift (px above y)
export function sprite(c, name, x, y, h, o = {}) {
  const im = SPR[name]; if (!im) return;
  const a = o.a ?? 1; if (a <= 0 || h <= 0) return;
  const sq = o.sq ?? 1, w = h * im.width / im.height, lift = o.lift || 0;
  c.save();
  if (o.shadow !== false) { c.globalAlpha = a * .18 * clamp(1 - lift / (h * 1.5), .2, 1); c.fillStyle = '#1b2233'; c.beginPath(); c.ellipse(x, y + 2, Math.max(.1, w * .36 * (1 - lift / (h * 4))), h * .05, 0, 0, TAU); c.fill(); }
  c.globalAlpha = a; c.translate(x, y - lift); if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) / Math.sqrt(sq), sq);
  c.drawImage(im, -w / 2, -h, w, h); c.restore();
}
// A hop from p0 to p1 ([x, y]) between t0 and t1. Returns {x, y, lift, sq}; squash on take-off and landing.
export function hop(t, t0, t1, p0, p1, height = 60) {
  const u = seg(t, t0, t1), x = lerp(p0[0], p1[0], eio(u)), y = lerp(p0[1], p1[1], eio(u));
  const lift = Math.sin(Math.PI * u) * height;
  const land = t >= t1 ? Math.exp(-(t - t1) * 14) * Math.sin((t - t1) * 30) : 0, pre = t < t0 ? 0 : t < t0 + .06 ? -(t - t0) / .06 * .5 : 0;
  const sq = t < t0 || t > t1 + .4 ? 1 : (u > 0 && u < 1 ? 1.08 : 1) - land * .18 + pre * .2;
  return { x, y, lift, sq };
}
// pop-in scale with overshoot (0 before t0)
export const popS = (t, t0, d = .35) => { const u = seg(t, t0, t0 + d); if (u <= 0) return 0; const s = 1.7; const v = u - 1; return 1 + v * v * ((s + 1) * v + s); };

// ---- cards drawn by art.js (offscreen at k×, blitted with a 1.0-style soft shadow) -------------------
const POOL = new Map();
function buf(key, w, h, k) {
  let b = POOL.get(key);
  if (!b || b.w !== w || b.h !== h || b.k !== k) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); b = { cv, x: cv.getContext('2d'), w, h, k }; POOL.set(key, b); }
  return b;
}
// Draw art.js card `fn(ctx, st)` of logical size [w, h] centred at (x, y), scaled by s. o: k (render density, default 2.5), a, rot, sx, sy, shadow (0..1), key
export function card(c, fn, st, size, x, y, s = 1, o = {}) {
  const [w, h] = size, a = o.a ?? 1; if (a <= 0 || s <= 0) return;
  const b = buf(o.key || fn.name + w + 'x' + h, w, h, o.k || 2.5);
  b.x.setTransform(1, 0, 0, 1, 0, 0); b.x.clearRect(0, 0, b.cv.width, b.cv.height); b.x.setTransform(b.k, 0, 0, b.k, 0, 0);
  fn(b.x, st);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * (o.sx ?? 1), s * (o.sy ?? 1)); c.globalAlpha = a;
  const sh = o.shadow ?? 1;
  if (sh > 0) { c.shadowColor = `rgba(27,34,51,${.10 * sh})`; c.shadowBlur = 28 * s; c.shadowOffsetY = 8 * s; }
  c.drawImage(b.cv, -w / 2, -h / 2, w, h); c.restore();
}

// ---- 1.0 primitives ---------------------------------------------------------------------------------
export function softShadow(c, x, y, w, h, r = 10, a = 1) {
  c.save(); c.shadowColor = `rgba(27,34,51,${.10 * a})`; c.shadowBlur = 30; c.shadowOffsetY = 8; c.fillStyle = PAPER; rr(c, x, y, w, h, r); c.fill(); c.restore();
}
// The 1.0 Store box: pale blue panel, 3 px cobalt border, "Store" + counter in mono, a grid of chunk squares.
export function storeBox(c, x, y, w, h, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  if (o.glow) { c.shadowColor = `rgba(47,91,181,${.45 * o.glow})`; c.shadowBlur = 60 * o.glow; }
  c.fillStyle = '#e8eef9'; c.fillRect(x, y, w, h); c.shadowBlur = 0;
  c.strokeStyle = COL.accent; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  const f = o.size || 26;
  txt(c, o.label || 'Store', x + 20, y + 20 + f * .5, { size: f, wt: 600, col: COL.accent });
  if (o.count != null) txt(c, String(o.count), x + 20, y + 20 + f * 1.75, { size: f * 1.15, wt: 600, col: COL.accent });
  const n = o.chunks || 0, cs = o.cell || f * 1.05, gap = cs * .32, cols = Math.max(1, Math.floor((w - 40 + gap) / (cs + gap)));
  for (let i = 0; i < n; i++) { const cx = x + 20 + (i % cols) * (cs + gap), cy = y + 20 + f * 2.7 + Math.floor(i / cols) * (cs + gap); c.fillStyle = o.chunkCol ? o.chunkCol(i) : COL.accent; c.fillRect(cx, cy, cs, cs); }
  if (o.sub) txt(c, o.sub, x + w / 2, y + h + 22, { size: 16, wt: 500, col: COL.mute, align: 'center' });
  c.restore();
}
// A 1.0 window: white body, hairline border, title bar with a critter-less title and optional right badge.
export function win(c, x, y, w, h, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  c.shadowColor = 'rgba(27,34,51,.09)'; c.shadowBlur = 30; c.shadowOffsetY = 8; c.fillStyle = '#fdfcfa'; c.fillRect(x, y, w, h); c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = o.border || '#e4e1db'; c.lineWidth = o.bw || 1.5; c.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5);
  c.fillStyle = '#f4f2ee'; c.fillRect(x + 1.5, y + 1.5, w - 3, 44); c.fillStyle = '#e4e1db'; c.fillRect(x + 1.5, y + 45, w - 3, 1.5);
  if (o.title) txt(c, o.title, x + 18, y + 24, { size: 17, wt: 600, col: COL.ink });
  if (o.sub) txt(c, o.sub, x + 18 + (o.titleW ?? measure(c, o.title, 17, 600)) + 10, y + 24, { size: 16, wt: 500, col: COL.mute });
  if (o.badge) { c.font = '600 15px PM'; const bw = c.measureText(o.badge).width + 18; c.fillStyle = o.badgeBg || '#e8eef9'; c.fillRect(x + w - bw - 12, y + 12, bw, 24); txt(c, o.badge, x + w - bw / 2 - 12, y + 24, { size: 15, wt: 600, col: o.badgeCol || COL.accent, align: 'center' }); }
  c.restore();
}
export function measure(c, s, size, wt = 500, font = MONO) { c.font = `${wt} ${size}px ${font}`; return c.measureText(s || '').width; }
// mono pill, e.g. "mount → run → commit → unmount" steps, branch tags
export function pill(c, s, x, y, o = {}) {
  const size = o.size || 16, a = o.a ?? 1; if (a <= 0) return 0;
  c.save(); c.globalAlpha = a; c.font = `${o.wt || 600} ${size}px ${o.font || MONO}`; const w = c.measureText(s).width + size * 1.1, h = size * 1.6;
  const X = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  c.fillStyle = o.bg || COL.accent; rr(c, X, y - h / 2, w, h, o.r ?? 4); c.fill();
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = 1.5; c.stroke(); }
  txt(c, s, X + w / 2, y + .5, { size, wt: o.wt || 600, col: o.col || '#fff', align: 'center', font: o.font });
  c.restore(); return w;
}
// dotted route from p0 to p1, revealed by p (0..1); o: col, gap, r, a
export function route(c, p0, p1, p, o = {}) {
  if (p <= 0) return; const gap = o.gap || 18, r = o.r || 3.2, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.floor(L / gap);
  c.save(); c.globalAlpha = o.a ?? 1; c.fillStyle = o.col || COL.accent;
  for (let i = 0; i <= n * clamp(p); i++) { const u = i / Math.max(1, n); c.beginPath(); c.arc(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), r, 0, TAU); c.fill(); }
  c.restore();
}
// expanding landing ring
export function ring(c, x, y, t, t0, o = {}) {
  const u = seg(t, t0, t0 + (o.d || .5)); if (u <= 0 || u >= 1) return;
  c.save(); c.globalAlpha = (1 - u) * (o.a ?? .8); c.strokeStyle = o.col || COL.accent; c.lineWidth = (o.lw || 4) * (1 - u * .6);
  c.beginPath(); c.arc(x, y, (o.r0 || 8) + eo(u) * (o.r || 60), 0, TAU); c.stroke(); c.restore();
}
// typed substring: characters revealed at cps from t0
export const typed = (s, t, t0, cps = 40) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

// ---- 2D camera ----------------------------------------------------------------------------------------
// keys: [[t, cx, cy, zoom], ...] (world point at the screen centre). Eased (eio) between keys, holds before/after.
export function camAt(keys, t) {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], z: keys[0][3] };
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, x0, y0, z0] = keys[i], [t1, x1, y1, z1, e] = keys[i + 1];
    if (t <= t1) { const u = (e || eio)(seg(t, t0, t1)); return { x: lerp(x0, x1, u), y: lerp(y0, y1, u), z: z0 * Math.pow(z1 / z0, u) }; }
  }
  const k = keys[keys.length - 1]; return { x: k[1], y: k[2], z: k[3] };
}
export function applyCam(c, k) { c.setTransform(k.z, 0, 0, k.z, W / 2 - k.x * k.z, H / 2 - k.y * k.z); }
// screen-space speed of a camera (for whooshes): px/s of the centre plus zoom rate, normalised
export function camSpeed(keys, t) {
  const a = camAt(keys, t - 1 / 60), b = camAt(keys, t + 1 / 60);
  return (Math.hypot(b.x - a.x, b.y - a.y) * b.z / W + Math.abs(Math.log(b.z / a.z))) * 30;
}

// ---- sound events ---------------------------------------------------------------------------------------
// ev(list, t, type, screenX?, extra?) → pushes {t, type, pan} with pan from the screen x
export function ev(list, t, type, x = null, extra = {}) {
  const e = { t: +t.toFixed(3), type, ...extra }; if (x != null) e.pan = +clamp((x / W * 2 - 1) * .7, -.8, .8).toFixed(2); list.push(e); return e;
}
export const rnd = (i, s = 1) => hash(i * 13.17 + s * 7.31);

// ---- provider marks (Apple, Linux, Lima, Docker, MinIO, Cloudflare) ----------------------------------------
// providerIcon(c, name, cx, cy, size, o): the mark centred at (cx, cy), size px tall. Until icons.js holds a real path the
// placeholder is a rounded tile in the brand colour with the name's first letters, so layouts can be built now.
import { ICONS, BRAND } from './icons.js';
const PATHS = {};
export function providerIcon(c, name, cx, cy, size, o = {}) {
  const a = o.a ?? 1; if (a <= 0 || size <= 0) return;
  const col = o.col || BRAND[name] || COL.ink, d = ICONS[name];
  c.save(); c.globalAlpha = a;
  // square marks fill size×size; a wide wordmark (Lima) may run up to 1.6×size wide, centred on (cx, cy)
  if (d) { const p = PATHS[name] || (PATHS[name] = new Path2D(d.path)); const s = Math.min(size / d.h, 1.6 * size / d.w, size / Math.max(d.w, d.h) * (d.w > d.h * 1.3 ? 1.6 : 1)); c.translate(cx - d.w * s / 2, cy - d.h * s / 2); c.scale(s, s); c.fillStyle = col; c.fill(p, 'nonzero'); }
  else { rr(c, cx - size / 2, cy - size / 2, size, size, size * .22); c.fillStyle = col; c.fill(); txt(c, name.slice(0, 2).toUpperCase(), cx, cy + size * .03, { size: size * .42, wt: 600, col: '#fff', align: 'center' }); }
  c.restore();
}
