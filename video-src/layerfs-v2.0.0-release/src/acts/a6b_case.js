// Act 6b: "A real case" (story time 93.5–110.6; slid in from act 6 at 93.5–94.4, tiles out at 109.5–110.6).
// Measured, not illustrative. The shared chapter 05 page ("A real case", chapter.js), then project
// lab/layerfs: 186 Branches (every task Branch kept, like as many worktrees) and 2,603 commits fan out from main, fold
// into one Store card that fits in 2.1 GiB, then two bars to true scale: the whole Store (2.1 GiB = 2.25 GB) first,
// then one worktree + its Rust build (measured 3, 8 and 24 GB on this Mac) grows long past it. Hold to the tiles.
import { COL, txt, seg, eo, eio, clamp, lerp, hash, TAU, popS, pill, ev } from '../kit.js';
import { chapterPage, CHAPTERS } from '../chapter.js';

// ---- times (story) -----------------------------------------------------------------------------------------
const T_TITLE_OUT = [96.55, 96.95];      // voice "Let's look at a real case." 94.5–96.5
const T_FAN = [96.8, 101.0], T_COUNT = 101.2;              // "…186 branches" 100.3–101.4
const T_DOTS = 101.8;                                      // "twenty-six hundred commits, every one kept" 101.6–103.9
const T_FOLD = [104.6, 105.1], T_CARD = 104.9, T_GIB = 105.4;   // "all in two gigabytes" 105.1–106.3
const T_BARS0 = 106.15, T_BAR2 = [106.4, 106.75], T_BAR1 = [107.2, 108.8];  // "Smaller than one worktree's Rust build" 106.6–108.7

// ---- the fan: project lab/layerfs, 186 Branches, 2,603 commits ----------------------------------------------
const NB = 186, FAN = { mx0: 150, mx1: 720, my: 700 };
const FB = Array.from({ length: NB }, (_, i) => {   // each Branch: fork on main, tip (worktree folder) on a staggered column
  const u = i / (NB - 1), fx = 190 + hash(i * 3.7) * 500;
  const tx = 1230 + (i % 3) * 42 + (hash(i * 5.1) - .5) * 6, ty = 420 + u * 560;
  const col = [COL.main, COL.cart, COL.search, COL.release, '#5f9fd6', '#d07aa0'][Math.floor(hash(i * 9.3) * 6)];
  return { fx, tx, ty, col, t0: T_FAN[0] + hash(i * 1.9) * (T_FAN[1] - T_FAN[0] - .45) };
});
const fanPt = (b, u) => { const p0 = [b.fx, FAN.my], p1 = [b.fx + 260, FAN.my], p2 = [b.tx - 300, b.ty], p3 = [b.tx, b.ty], v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; };
function folderIcon(c, x, y, s, col) { c.fillStyle = col; c.fillRect(x - s * .5, y - s * .3, s, s * .65); c.fillRect(x - s * .5, y - s * .42, s * .42, s * .16); }
const STC = { x: 1000, y: 690, w: 520, h: 320 };     // the Store card the fan folds into
function drawFan(c, t) {
  const f = eio(seg(t, T_FOLD[0], T_FOLD[1])); if (f >= 1) return;
  const ox = 760, oy = FAN.my, s = lerp(1, .06, f);
  c.save(); c.globalAlpha = 1 - seg(f, .6, 1);
  c.translate(lerp(ox, STC.x, f), lerp(oy, STC.y, f)); c.scale(s, s); c.translate(-ox, -oy);
  // main
  const ml = eo(seg(t, T_TITLE_OUT[0], T_FAN[0] + .3)), me = lerp(FAN.mx0, FAN.mx1, ml); if (ml <= 0) { c.restore(); return; }
  c.strokeStyle = COL.main; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(FAN.mx0, FAN.my); c.lineTo(me, FAN.my); c.stroke();
  // Branches: thin curves, tipped with a tiny worktree folder
  c.lineWidth = 1.2;
  for (const b of FB) {
    const u = eo(seg(t, b.t0, b.t0 + .45)); if (u <= 0) continue;
    c.strokeStyle = b.col; c.globalAlpha = (1 - seg(f, .6, 1)) * .55; c.beginPath();
    const n = Math.max(2, Math.ceil(18 * u)); for (let k = 0; k <= n; k++) { const [x, y] = fanPt(b, u * k / n); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    if (u >= 1) { c.globalAlpha = 1 - seg(f, .6, 1); const ps = popS(t, b.t0 + .45, .25); if (ps > 0) folderIcon(c, b.tx + 8, b.ty, 9 * ps, b.col); }
  }
  c.globalAlpha = 1 - seg(f, .6, 1);
  // commits stream along the Branches
  const sa = seg(t, T_DOTS, T_DOTS + .3);
  if (sa > 0) for (let k = 0; k < 46; k++) {
    const b = FB[Math.floor(hash(k * 7.3) * NB)], ph = ((t - T_DOTS) * (.55 + hash(k * 2.2) * .5) + hash(k * 4.4)) % 1;
    const [x, y] = fanPt(b, ph); c.fillStyle = '#fff'; c.strokeStyle = b.col; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill(); c.stroke();
  }
  // fork dots on main
  c.fillStyle = COL.main; for (let k = 0; k < 10; k++) if (190 + k * 52 < me) c.fillRect(190 + k * 52 - 6, FAN.my - 6, 12, 12);
  c.restore();
  // counter + commits label (right of the tips); they leave with the fold
  c.save(); c.globalAlpha = 1 - seg(t, T_FOLD[0], T_FOLD[0] + .3);
  const n = Math.round(NB * (1 - Math.pow(1 - seg(t, T_FAN[0] + .1, T_COUNT), 1.6)));
  if (t >= T_FAN[0]) {
    const ca = seg(t, T_FAN[0], T_FAN[0] + .3), land = t > T_COUNT ? 1 + .07 * Math.sin(Math.PI * seg(t, T_COUNT, T_COUNT + .3)) : 1;
    c.save(); c.globalAlpha *= ca;
    const tg = popS(t, T_FAN[0] + .25, .35);   // persistent: which case this is
    if (tg > 0) { c.save(); c.translate(1404, 478); c.scale(tg, tg); pill(c, 'real case · project lab/layerfs', 0, 0, { size: 16, bg: '#e8eef9', col: COL.deep, stroke: '#c9d6ee' }); c.restore(); }
    c.save(); c.translate(1400, 560); c.scale(land, land);
    const w = txt(c, String(n), 0, 0, { size: 76, wt: 700, font: 'IS, sans-serif', col: COL.accent, ls: -1.5 });
    txt(c, ' Branches', w, 6, { size: 40, wt: 600, font: 'IS, sans-serif', col: COL.ink, ls: -.6 });
    c.restore();
    const ww = txt(c, '= ' + n + ' worktrees', 1404, 628, { size: 26, wt: 600, col: n === NB ? COL.ink : COL.mute });
    folderIcon(c, 1404 + ww + 22, 626, 22, COL.release);
    c.restore();
  }
  const la = seg(t, T_DOTS, T_DOTS + .35);
  if (la > 0) { c.globalAlpha *= la; c.fillStyle = '#fff'; c.strokeStyle = COL.accent; c.lineWidth = 2.5; c.beginPath(); c.arc(1414, 730, 7, 0, TAU); c.fill(); c.stroke(); txt(c, '2,603 commits · every one kept', 1432, 730, { size: 22, wt: 600, col: COL.ink }); }
  c.restore();
}
function drawStoreCard(c, t) {
  const p = popS(t, T_CARD, .4), out = eio(seg(t, T_BARS0 - .15, T_BARS0 + .2)); if (p <= 0 || out >= 1) return;
  const { x, y, w, h } = STC;
  c.save(); c.translate(x, y); c.scale(p * (1 - out * .4), p * (1 - out * .4)); c.globalAlpha = 1 - out; c.translate(-w / 2, -h / 2);
  c.shadowColor = 'rgba(47,91,181,.18)'; c.shadowBlur = 28; c.shadowOffsetY = 8; c.fillStyle = '#e8eef9'; c.fillRect(0, 0, w, h); c.shadowColor = 'transparent';
  c.strokeStyle = COL.accent; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
  txt(c, 'Store', 30, 44, { size: 30, wt: 600, col: COL.accent });
  txt(c, 'fits in', 32, 106, { size: 24, wt: 500, col: COL.mute });
  const sp = popS(t, T_GIB, .4);
  if (sp > 0) { c.save(); c.translate(28, 184); c.scale(sp, sp); txt(c, '2.1 GiB', 0, 0, { size: 112, wt: 700, font: 'IS, sans-serif', col: COL.green, ls: -1.5 }); c.restore(); }
  txt(c, 'on disk · 186 Branches · 2,603 commits', 32, 272, { size: 18, wt: 500, col: COL.ink });
  c.restore();
}

// ---- two bars to true scale: the whole Store (2.1 GiB = 2.25 GB) first, then one worktree + its Rust build (3–24 GB)
const BAR = { x0: 200, x1: 1740, gb: 24, yg: 610, yo: 870, h: 64 };
const gx = gb => BAR.x0 + (BAR.x1 - BAR.x0) * gb / BAR.gb;
function drawBars(c, t) {
  const a = seg(t, T_BARS0, T_BARS0 + .3); if (a <= 0) return;
  const la = seg(t, T_BAR1[0] - .35, T_BAR1[0]);
  c.save(); c.globalAlpha = a;
  // Store bar (green), lands with a small settle
  const u = seg(t, T_BAR2[0], T_BAR2[1]), g2 = u <= 0 ? 0 : u < 1 ? eo(u) * 1.08 : 1 + .08 * Math.exp(-(t - T_BAR2[1]) * 9) * Math.cos((t - T_BAR2[1]) * 26);
  const e2 = BAR.x0 + (gx(2.25) - BAR.x0) * g2;
  txt(c, 'All 186 Branches · 2,603 commits', BAR.x0, BAR.yg - 64, { size: 32, wt: 600, font: 'IS, sans-serif', col: COL.ink, ls: -.4 });
  if (g2 > 0) {
    c.fillStyle = COL.green; c.fillRect(BAR.x0, BAR.yg - BAR.h / 2, e2 - BAR.x0, BAR.h);
    const vp = popS(t, T_BAR2[1], .4);
    if (vp > 0) { c.save(); c.translate(gx(3) + 28, BAR.yg + 2); c.scale(vp, vp); txt(c, '2.1 GiB', 0, 0, { size: 60, wt: 700, font: 'IS, sans-serif', col: COL.green, ls: -1 }); c.restore();
      c.save(); c.globalAlpha = a * seg(t, T_BAR2[1] + .2, T_BAR2[1] + .5); txt(c, 'the whole Store, on disk', gx(3) + 270, BAR.yg + 8, { size: 20, wt: 500, col: COL.mute }); c.restore(); }
  }
  // worktree bar (orange): solid to 3 GB, lighter to 24 GB; ticks at the measured 3, 8, 24 GB
  if (la > 0) {
    c.save(); c.globalAlpha = a * la;
    txt(c, 'One worktree + its Rust build', BAR.x0, BAR.yo - 64, { size: 32, wt: 600, font: 'IS, sans-serif', col: COL.ink, ls: -.4 });
    const mp = popS(t, T_BAR1[0], .35);
    if (mp > 0) { c.save(); c.translate(BAR.x1, 470); c.scale(mp, mp); pill(c, 'measured', 0, 0, { size: 15, bg: '#e8eef9', col: COL.deep, align: 'right', stroke: '#c9d6ee' }); c.restore(); }
    c.restore();
  }
  const g1 = eio(seg(t, T_BAR1[0], T_BAR1[1])), e1 = lerp(BAR.x0, BAR.x1, g1);
  if (g1 > 0) {
    c.fillStyle = '#f6c9b0'; c.fillRect(BAR.x0, BAR.yo - BAR.h / 2, e1 - BAR.x0, BAR.h);
    c.fillStyle = COL.orange; c.fillRect(BAR.x0, BAR.yo - BAR.h / 2, Math.min(e1, gx(3)) - BAR.x0, BAR.h);
    for (const v of [3, 8, 24]) { if (e1 < gx(v) - 1) continue; const x = gx(v); c.fillStyle = '#b8502c'; c.fillRect(x - 1.5, BAR.yo - BAR.h / 2 - 8, 3, BAR.h + 16); txt(c, v + ' GB', x, BAR.yo + BAR.h / 2 + 26, { size: 19, wt: 600, col: '#b8502c', align: v === 24 ? 'right' : 'center' }); }
    const vl = seg(t, T_BAR1[1] - .15, T_BAR1[1] + .15);
    if (vl > 0) { c.save(); c.globalAlpha = a * vl; txt(c, '3–24 GB', BAR.x1, BAR.yo - 64, { size: 32, wt: 700, font: 'IS, sans-serif', col: COL.orange, align: 'right' }); c.restore(); }
    // once the orange bar passes 3 GB, a dashed 3 GB mark echoes on the green row: the whole Store ends short of it
    const dl = e1 >= gx(3) ? seg(t, T_BAR1[0] + .1, T_BAR1[0] + .4) : 0;
    if (dl > 0) { c.save(); c.globalAlpha = a * dl * .7; c.strokeStyle = '#b8502c'; c.lineWidth = 1.5; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(gx(3), BAR.yg - BAR.h / 2 - 10); c.lineTo(gx(3), BAR.yg + BAR.h / 2 + 10); c.stroke(); c.restore();
      txt(c, '3 GB', gx(3), BAR.yg + BAR.h / 2 + 26, { size: 17, wt: 600, col: '#b8502c', align: 'center' }); }
  }
  c.fillStyle = '#d5dae3'; c.fillRect(BAR.x0 - 2, BAR.yg - BAR.h / 2 - 14, 3, lerp(BAR.h + 28, BAR.yo - BAR.yg + BAR.h + 28, eo(la)));
  c.restore();
}
// title card: the shared chapter 05 page (chapter.js); up from the slide-in at 93.5, details land at u .95; lifts and fades
function drawTitle(c, t) {
  chapterPage(c, CHAPTERS[5], t - 93.5, seg(t, T_TITLE_OUT[0], T_TITLE_OUT[1]));
}

export function draw(c, t) {
  drawTitle(c, t);
  drawFan(c, t);
  drawStoreCard(c, t);
  drawBars(c, t);
}

export function events(E) {
  ev(E, 93.5 + .95, 'pop', 960, { k: 1, v: .35 });   // the underline draws in (chapter page details land at u .95)
  ev(E, T_TITLE_OUT[0], 'slide', 960, { d: .35, v: .3 });
  for (let k = 0; k < 8; k++) ev(E, T_FAN[0] + .3 + k * .48, 'tick', 1400, { v: .3 });
  ev(E, T_COUNT, 'pop', 1400, { k: 3, v: .4 });
  ev(E, T_DOTS, 'data', 800, { d: .9, v: .45 });
  ev(E, T_FOLD[0], 'slide', 900, { d: .5, v: .55 });
  ev(E, T_FOLD[1] - .1, 'stack', STC.x, { k: 2, v: .6 });
  ev(E, T_GIB, 'pop', STC.x, { k: 4, v: .7 });
  ev(E, T_BAR2[0], 'rise', 400, { k: 3, v: .5 });
  ev(E, T_BAR2[1], 'pop', 400, { k: 5, v: .5 });
  ev(E, T_BAR1[0], 'pop', 1700, { k: 1, v: .35 });
  ev(E, T_BAR1[0], 'rise', 960, { k: 0, v: .6 });
  for (const v of [3, 8, 24]) ev(E, T_BAR1[0] + (T_BAR1[1] - T_BAR1[0]) * invEio(v / BAR.gb), 'tick', gx(v), { v: .35 });
}
// time fraction at which eio reaches y (for the tick sounds as the orange bar passes 3, 8, 24 GB)
function invEio(y) { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; eio(m) < y ? lo = m : hi = m; } return hi; }
