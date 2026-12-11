// Flat (1.0-style) LayerFS 2.0 film: ten acts, each a pure draw(c, t) in STORY time, joined by a different transition at every act change.
// Film time = story time. (Inserts (INS) could add held time; there are none now. (the scene slides away onto a clean chapter page, which then
// lifts away while the next act builds) and one 2 s breath inside chapter 01. Chapter 05 (the real case) opens inside act 7 itself.
// ?act=k renders act k alone (no transitions) for any t — for working on one act. ?nosub hides captions.
import { W, H, paper, loadSprites, seg, eio, eo, ei, clamp, lerp, TAU, COL } from './kit.js';
import { makeHud, setDark } from './hud.js';
import { CHAPTERS, chapterPage } from './chapter.js';
import * as A0 from './acts/a0_open.js';
import * as A1 from './acts/a1_recap.js';
import * as A2 from './acts/a2_stores.js';
import * as A3 from './acts/a3_coord.js';
import * as A4 from './acts/a4_sandbox.js';
import * as A5 from './acts/a5_durable.js';
import * as A6 from './acts/a6_storage.js';
import * as A6B from './acts/a6b_case.js';
import * as A7 from './acts/a7_bench.js';
import * as A8 from './acts/a8_end.js';

// the real case (act 7) adds 16 s of story; acts 8 and 9 (benchmarks, end) run 16 s later than they were written
const CASE = 16, STORY = 120 + CASE;
// inserts: [story time, seconds, kind, chapter, frozen lead]. The act change at that story time happens across the insert.
export const INS = [];   // no inserts now: film time = story time (kept so the time map stays in one place)
const SLIDE = .9, PLIFT = .7;
export const DUR = STORY + INS.reduce((a, i) => a + i[1], 0);
// film → [story time, insert or null, seconds into it]; story → film (an instant at an insert's start plays after it)
export function toStory(F) { let off = 0; for (const h of INS) { const fs = h[0] + off; if (F < fs) break; if (F < fs + h[1]) return [h[0], h, F - fs]; off += h[1]; } return [F - off, null, 0]; }
export const toFilm = s => s + INS.filter(h => s >= h[0]).reduce((a, h) => a + h[1], 0);
const shifted = (A, off) => ({
  draw: (c, t) => A.draw(c, t - off), dark: A.dark && (t => A.dark(t - off)), speed: A.speed && (t => A.speed(t - off)),
  events: A.events && (ev => { const e = []; A.events(e); for (const x of e) ev.push({ ...x, t: x.t + off }); }),
  ANCHOR: A.ANCHOR && Object.fromEntries(Object.entries(A.ANCHOR).map(([k, f]) => [k, t => f(t - off)])),
});
// guard: a negative radius from an overshooting ease must not stop the render
{ const P = CanvasRenderingContext2D.prototype, el = P.ellipse, ar = P.arc; P.ellipse = function (x, y, rx, ry, ...r) { return el.call(this, x, y, Math.max(0, rx), Math.max(0, ry), ...r); }; P.arc = function (x, y, rr, ...r) { return ar.call(this, x, y, Math.max(0, rr), ...r); }; }
const ACTS = [A0, A1, A2, A3, A4, A5, A6, A6B, shifted(A7, CASE), shifted(A8, CASE)];
// Act changes. [from-act, start, end, effect, speed peak for the whoosh]
export const TR = [
  [0, 5.8, 6.6, 'pushUp', 2.4],      // title slides up, the recap card rises from below
  [1, 15.7, 16.6, 'slideLeft', 2.0], // the page slides away left, the next scene comes in from the right
  [2, 24.0, 24.0, 'cut', 0],         // match cut: act 2 ends on act 3's first layout
  [3, 51.5, 52.4, 'slideLeft', 2.0], // slide onto clean paper; the Sandbox scene builds from 52.4
  [4, 63.7, 64.4, 'slideLeft', 2.0], // slide onto clean paper; the SQLite laptop builds from 64.4
  [5, 73.6, 74.5, 'slideLeft', 2.0], // slide onto clean paper; the storage scene builds from 74.45
  [6, 93.5, 94.4, 'slideLeft', 2.0], // the storage page slides away left, the real case slides in from the right
  [7, 109.5, 110.6, 'tiles', 1.4],   // the page turns over in tiles, a diagonal wave
  [8, 119.4, 120.1, 'pullBack', 2.2],// the benchmarks page shrinks into the end card's link chip
];

const q = new URLSearchParams(location.search), SOLO = q.has('act') ? +q.get('act') : null;
const stage = document.getElementById('stage'), S = stage.getContext('2d');
const mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return [cv, cv.getContext('2d')]; };
const [bA, cA] = mk(), [bB, cB] = mk();

function drawAct(k, c, t) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; paper(c, 0); c.save(); ACTS[k].draw(c, t); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; }
const actAt = t => { let k = 0; for (const [a, t0, t1] of TR) if (t >= (t0 + t1) / 2) k = a + 1; return k; };
const trAt = t => TR.find(([, t0, t1]) => t1 > t0 && t >= t0 && t < t1);
const darkAt = t => { const k = SOLO ?? actAt(t); return ACTS[k].dark ? ACTS[k].dark(t) : 0; };

function compose(fx, p, a, b, t, from) {
  const c = S; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; paper(c, 0);
  if (fx === 'pushUp') { const u = eio(p); c.drawImage(a, 0, -u * H); c.drawImage(b, 0, (1 - u) * H); }
  else if (fx === 'slideLeft') { const u = eio(p); c.drawImage(a, -u * W, 0); c.save(); c.shadowColor = 'rgba(27,34,51,.18)'; c.shadowBlur = 40; c.drawImage(b, (1 - u) * W, 0); c.restore(); }
  else if (fx === 'zoomThrough') {
    const r = (ACTS[from].ANCHOR?.zoom?.(t)) || [W / 2 - 200, H / 2 - 120, 400, 240];
    const u = ei(seg(p, 0, .75)), s = lerp(1, Math.min(W / r[2], H / r[3]) * 1.05, u), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-lerp(W / 2, cx, eio(seg(p, 0, .6))), -lerp(H / 2, cy, eio(seg(p, 0, .6)))); c.drawImage(a, 0, 0); c.restore();
    const v = eo(seg(p, .55, 1)); if (v > 0) { c.globalAlpha = v; const s2 = lerp(.9, 1, v); c.drawImage(b, W / 2 * (1 - s2), H / 2 * (1 - s2), W * s2, H * s2); c.globalAlpha = 1; }
  }
  else if (fx === 'whip') {
    const u = eio(p), off = u * W; const blur = Math.sin(Math.PI * p);
    for (let i = 4; i >= 0; i--) { c.globalAlpha = i ? .16 * blur : 1; const d = i * 34 * blur; c.drawImage(a, -off + d, 0); c.drawImage(b, W - off + d, 0); }
    c.globalAlpha = 1;
  }
  else if (fx === 'flip') {
    const sx = Math.cos(Math.PI * eio(p)), img = p < .5 ? a : b, k = Math.abs(sx), lift = 1 + .05 * Math.sin(Math.PI * p);
    c.save(); c.translate(W / 2, H / 2); c.scale(Math.max(.002, k), lift); c.shadowColor = 'rgba(27,34,51,.18)'; c.shadowBlur = 50; c.drawImage(img, -W / 2, -H / 2); c.shadowBlur = 0;
    c.globalAlpha = (1 - k) * .35; c.fillStyle = '#1b2233'; c.fillRect(-W / 2, -H / 2, W, H); c.restore();
  }
  else if (fx === 'iris') {
    const o = (ACTS[from].ANCHOR?.iris?.(t)) || [W / 2, H / 2], R = Math.hypot(Math.max(o[0], W - o[0]), Math.max(o[1], H - o[1])), r = ei(p) * R * 1.02 + 2;
    c.drawImage(a, 0, 0); c.save(); c.beginPath(); c.arc(o[0], o[1], r, 0, TAU); c.clip(); c.drawImage(b, 0, 0); c.restore();
    c.save(); c.strokeStyle = COL.accent; c.lineWidth = 6 * (1 - p) + 1; c.globalAlpha = 1 - p * .6; c.beginPath(); c.arc(o[0], o[1], r, 0, TAU); c.stroke(); c.restore();
  }
  else if (fx === 'tiles') {
    const NX = 12, NY = 7, tw = W / NX, th = H / NY;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const d = (i + j) / (NX + NY - 2) * .6, u = seg(p, d, d + .4), img = u < .5 ? a : b, sy = Math.abs(Math.cos(Math.PI * u));
      const x = i * tw, y = j * th, h2 = th * Math.max(.001, sy);
      c.drawImage(img, x, y, tw, th, x, y + (th - h2) / 2, tw, h2);
      if (u > 0 && u < 1) { c.globalAlpha = (1 - sy) * .25; c.fillStyle = '#1b2233'; c.fillRect(x, y + (th - h2) / 2, tw, h2); c.globalAlpha = 1; }
    }
  }
  else if (fx === 'pullBack') {
    const r = (ACTS[from + 1].ANCHOR?.chip?.(t)) || [W / 2 - 120, H - 200, 240, 40];
    const s2 = lerp(1.12, 1, eo(p)); c.drawImage(b, W / 2 * (1 - s2), H / 2 * (1 - s2), W * s2, H * s2);
    const u = eio(seg(p, 0, .85)), w = lerp(W, r[2], u), h = lerp(H, r[2] * H / W, u), x = lerp(0, r[0] + r[2] / 2 - w / 2, u), y = lerp(0, r[1] + r[3] / 2 - h / 2, u);
    c.save(); c.globalAlpha = 1 - seg(p, .7, 1); c.shadowColor = 'rgba(27,34,51,.25)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 10 * u; c.drawImage(a, x, y, w, h); c.restore();
  }
  c.globalAlpha = 1;
}

// an insert: chapter opener (frozen outgoing act slides away left, the chapter page slides in) or a breath (frozen frame, a slow push)
const [bP, cP] = mk();
function drawInsert(h, u) {
  const [s0, d, kind, n, lead] = h;
  if (kind === 'breath') {
    const z = 1 + .022 * Math.sin(Math.PI * eio(u / d)); drawAct(actAt(s0), cA, s0);
    S.setTransform(1, 0, 0, 1, 0, 0); paper(S, 0); S.save(); S.translate(W / 2, H / 2); S.scale(z, z); S.drawImage(bA, -W / 2, -H / 2); S.restore(); return;
  }
  const from = actAt(s0) - 1, p = seg(u, lead, lead + SLIDE), up = u - lead;
  cP.setTransform(1, 0, 0, 1, 0, 0); cP.globalAlpha = 1; paper(cP, 0); chapterPage(cP, CHAPTERS[n], Math.max(0, up));
  if (p >= 1) { S.setTransform(1, 0, 0, 1, 0, 0); S.drawImage(bP, 0, 0); return; }
  drawAct(from, cA, s0 - .001); compose('slideLeft', p, bA, bP, s0, from);
}
// after a chapter insert: the page lifts and fades over the next act as it builds on clean paper
function drawLift(t) {
  const h = INS.find(h => h[2] === 'chap' && t >= h[0] && t < h[0] + PLIFT); if (!h) return;
  const v = (t - h[0]) / PLIFT, up = h[1] - h[4] + (t - h[0]);
  S.save(); S.globalAlpha = 1 - eo(v); paper(S, 0); S.restore();
  chapterPage(S, CHAPTERS[h[3]], up, v);
}
const hud = makeHud();
window.render = F => {
  if (SOLO != null) { setDark(darkAt(F)); drawAct(SOLO, S, F); hud.render(toFilm(F)); return; }
  const [t, h, u] = toStory(F);
  setDark(h ? 0 : darkAt(t));
  if (h) drawInsert(h, u);
  else {
    const tr = trAt(t);
    if (tr) { const [from, t0, t1, fx] = tr; drawAct(from, cA, t); drawAct(from + 1, cB, t); compose(fx, seg(t, t0, t1), bA, bB, t, from); }
    else drawAct(actAt(t), S, t);
    drawLift(t);
  }
  hud.render(F);
};
// whoosh driver for foley: transition bursts plus any act's own camera speed
window.SPEED = F => {
  const [t, h] = toStory(F); if (h) return 0;
  let s = 0; for (const [, t0, t1, , pk] of TR) if (t1 > t0 && t >= t0 && t < t1) s = Math.max(s, pk * Math.sin(Math.PI * seg(t, t0, t1)) ** 2);
  const k = actAt(t); if (ACTS[k].speed) s = Math.max(s, ACTS[k].speed(t));
  return s;
};
window.DUR = DUR;
window.TEXTS = t => { window.render(t); return hud.texts(); };
const ev = []; for (const A of ACTS) if (A.events) A.events(ev);
for (const e of ev) e.t = +toFilm(e.t).toFixed(3);
// each chapter opener: the slide away, the chime as the details land, a soft slide as the page lifts
for (const h of INS) if (h[2] === 'chap') { const f = toFilm(h[0]) - h[1]; ev.push({ t: +(f + h[4] + .02).toFixed(3), type: 'slide', v: .5 }, { t: +(f + h[4] + .95).toFixed(3), type: 'shipped', v: .45 }, { t: +(f + h[1] + .02).toFixed(3), type: 'slide', v: .25 }); }
// lift the quiet accents the mix flagged as buried
const LIFT = { flip: 2, blink: 2.2, data: 1.5, slide: 1.8, rise: 1.5, wobble: 1.5 };
for (const e of ev) if (LIFT[e.type]) e.v = +((e.v ?? 1) * LIFT[e.type]).toFixed(2);
ev.sort((a, b) => a.t - b.t);
window.EV = ev;
await Promise.all([document.fonts.load('600 76px IS'), document.fonts.load('500 20px PM'), document.fonts.load('600 20px PM'), document.fonts.load('400 20px IS'), document.fonts.load('700 20px IS'), loadSprites()]);
await document.fonts.ready;
window.READY = true;
if (q.has('play')) (await import('./player.js')).startPlayer(window.render, DUR, TR.map(([, t0, t1]) => toFilm((t0 + t1) / 2)));
