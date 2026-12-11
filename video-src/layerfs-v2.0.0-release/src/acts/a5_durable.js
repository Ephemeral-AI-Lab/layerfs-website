// Act 5 — durable shared history (63.7–74.5), a near miss.
// 64.4–65.1 build on clean paper (after the chapter 03 card): the laptop rises in, store.db pops (64.55) and its history
//   fills, the frog and mug pop, the dashed outline and the two "no backup" slots fade in.
// 64.95–66.6 SQLite is still here: a warm spotlight on the laptop; 65.1 it bounces, 65.25 a smiley sticker slaps onto
//   the bezel and winks (65.42), 65.6 a commit lands (C50).
// 66.05 2.0: MinIO (66.1) and Cloudflare R2 (66.3) pop into the dashed "no backup" slots; 66.5–67.4 every history
//   tile is copied up into both buckets (C50, tick 67.4).
// 66.95 the mug wobbles, 67.45 tips, 67.55 the coffee hits the laptop; its screen dies, its local copy greys out,
//   but the history is already safe: 67.8 the tiles glow in both buckets, "✓ safe". No lights-out.
// 69.9 / 71.1 the MinIO and R2 cards pulse as the voice names them. 71.4 the old laptop slides away; 72.1–72.4 a new
//   laptop drops in and restores from the buckets (72.5–73.3): C50, "✓ restored"; 73.35 a new command, and during the
//   slide out to act 6 (73.6–74.5) a new commit, C51. ANCHOR.iris = the restored store.db.
import { W, H, COL, SANS, paper, txt, rr, card, sprite, hop, popS, pill, route, ring, providerIcon, measure, seg, eo, ei, eio, ss, clamp, lerp, TAU, hash, ev } from '../kit.js';
import { drawTerm, drawStoreDb, SIZES } from '../art.js';
import { blob, mug } from './a5_spill.js';

const B = { lap: [64.4, 64.8], db: 64.55, grid: [64.65, 65.0], frog: 64.75, mug: 64.85, box: [64.4, 64.7] };   // build-in
const T = { light: [64.95, 65.35], lightOff: [66.2, 66.8], bounce: [65.1, 65.38], sticker: 65.25, wink: [65.42, 65.66], commit: [65.6, 65.88], joy: [65.9, 66.2],
  v2: 66.05, minio: 66.1, r2: 66.3, copy: [66.5, 67.02], fly: .38, wobble: 66.95, tip: 67.45, spill: 67.55, dead: 67.75, startle: [67.62, 67.98], safe: 67.8,
  leave: [71.4, 71.85], drop: [72.1, 72.4], restore: [72.5, 73.3], back: [72.5, 72.9], type: 73.35, cube: [73.75, 73.95], joy2: [73.32, 73.62] };
// layout (screen px)
const LAP = { x: 560, y: 680, s: 1.05 };
const SCR = { w: 400 * LAP.s, h: 260 * LAP.s }, PAD = 14;
const DESK = LAP.y + SCR.h / 2 + PAD + 26;
const DB = { x: 960, y: 640, s: 1.5 };
const GRID = { x: 872, y: 748, cs: 13, gap: 5, cols: 10 };
const slotXY = j => [GRID.x + (j % GRID.cols) * (GRID.cs + GRID.gap) + GRID.cs / 2, GRID.y + Math.floor(j / GRID.cols) * (GRID.cs + GRID.gap) + GRID.cs / 2];
const BOX = { x: 280, y: 500, w: 805, h: 385 };   // dashed "one laptop" outline
const BK = [{ id: 'minio', name: 'MinIO', y: 545, col: COL.minio, at: T.minio, named: 69.9 }, { id: 'cloudflare', name: 'Cloudflare R2', y: 740, col: COL.r2, at: T.r2, named: 71.1 }];
const BX = 1330, BW = 470, BH = 150;
const MUG = { x: 205, w: 80, h: 92 };
const FROG = [80, DESK];

export const dark = () => 0;   // the near miss stays in daylight
export const ANCHOR = { iris: () => [DB.x, DB.y] };

const OLD_ROWS = [
  { kind: 'cmd', text: 'layerfs workspace mount shop/api cart --sandbox dev' },
  { kind: 'ok', text: '{"workspace":"dev:cart","path":"/layerfs/workspaces/cart"}' },
  { kind: 'cmd', text: 'layerfs workspace commit dev:cart -m "Cart UI"' },
  { kind: 'ok', text: '{"commit":"c1…"}' },
];
const NEW_CMD = 'layerfs workspace commit dev:cart -m "Cart UI v2"';
function newRows(t) {
  const r = [];
  if (t >= T.restore[0]) r.push({ kind: 'note', text: 'restoring store.db from MinIO, R2…' });
  if (t >= T.restore[1]) r.push({ kind: 'ok', text: 'restored · C50' });
  if (t >= T.type) r.push({ kind: 'cmd', text: NEW_CMD, n: Math.floor((t - T.type) * 95) });
  if (t >= T.cube[1]) r.push({ kind: 'ok', text: '{"commit":"c3…"}' });
  return r;
}

// a flat laptop: bezel around the terminal card, keyboard base, store.db and its history grid beside it.
// st: rows, cursor, dead (0..1), count, lost, glow, n (commits shown in the grid), grey (0..1 local copy greyed), v2 (pill 0..),
//   db (store.db card alpha), sticker (0..), wink (0..1), a (whole laptop alpha), dbS (store.db pop scale)
function laptop(c, t, st) {
  const x0 = LAP.x - SCR.w / 2 - PAD, y0 = LAP.y - SCR.h / 2 - PAD, bw = SCR.w + PAD * 2, bh = SCR.h + PAD * 2, A = st.a ?? 1;
  c.save(); c.globalAlpha = A;
  c.save(); c.shadowColor = 'rgba(27,34,51,.12)'; c.shadowBlur = 34; c.shadowOffsetY = 10;
  c.fillStyle = '#e9e6e0'; rr(c, x0, y0, bw, bh, 16); c.fill(); c.restore();
  c.strokeStyle = '#d3cfc7'; c.lineWidth = 1.5; rr(c, x0 + .75, y0 + .75, bw - 1.5, bh - 1.5, 16); c.stroke();
  c.fillStyle = '#c9c5bd'; c.beginPath(); c.arc(LAP.x, y0 + 7, 2.2, 0, TAU); c.fill();
  card(c, drawTerm, { agent: 'A', rows: st.rows, cursor: st.cursor }, SIZES.term, LAP.x, LAP.y, LAP.s, { shadow: 0, key: 'lapTerm', a: A });
  if (st.dead > 0) {
    // the screen gives up: a few grey flickers, then dark with a calm NO SIGNAL (no red: nothing is lost)
    const sx = LAP.x - SCR.w / 2 + 2, sy = LAP.y - SCR.h / 2 + 2, sw = SCR.w - 4, sh = SCR.h - 4;
    c.save(); rr(c, sx, sy, sw, sh, 12); c.clip();
    if (st.dead < 1) { const on = Math.floor(st.dead * 7) % 2 === 0; c.fillStyle = on ? 'rgba(154,161,174,.55)' : 'rgba(27,34,51,.8)'; c.fillRect(sx, sy, sw, sh);
      for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(sx, sy + hash(i + Math.floor(st.dead * 7) * 9) * sh, sw, 3 + hash(i * 3.1) * 7); } }
    else { c.fillStyle = '#1b2233'; c.fillRect(sx, sy, sw, sh); txt(c, 'NO SIGNAL', LAP.x, LAP.y - 30, { size: 16, wt: 600, col: '#7f889e', ls: 4, align: 'center' }); }
    c.restore();
  }
  const by = y0 + bh, tw = bw + 36, bwid = bw + 76;
  c.fillStyle = '#dedad2'; c.beginPath(); c.moveTo(LAP.x - tw / 2, by); c.lineTo(LAP.x + tw / 2, by); c.lineTo(LAP.x + bwid / 2, by + 22); c.quadraticCurveTo(LAP.x + bwid / 2, by + 26, LAP.x + bwid / 2 - 6, by + 26);
  c.lineTo(LAP.x - bwid / 2 + 6, by + 26); c.quadraticCurveTo(LAP.x - bwid / 2, by + 26, LAP.x - bwid / 2, by + 22); c.closePath(); c.fill();
  c.strokeStyle = '#c9c5bd'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#c9c5bd'; rr(c, LAP.x - 44, by, 88, 7, [0, 0, 6, 6]); c.fill();
  if (st.v2 > 0) { c.save(); c.translate(x0 + 40, y0 - 2); c.scale(st.v2, st.v2); pill(c, '2.0', 0, 0, { size: 18, bg: COL.accent, font: SANS, wt: 700, r: 5, align: 'center' }); c.restore(); }
  if (st.sticker > 0) smiley(c, x0 + bw - 22, y0 + 20, st.sticker, st.wink || 0);
  // cable from the laptop to its SQLite file
  c.strokeStyle = '#cfcbc3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + bw, LAP.y + 30); c.bezierCurveTo(x0 + bw + 40, LAP.y + 30, DB.x - 140, DB.y, DB.x - 98, DB.y); c.stroke();
  card(c, drawStoreDb, { count: st.count, lost: 0, glow: st.glow }, SIZES.storedb, DB.x, DB.y, DB.s * (st.dbS ?? 1), { shadow: .8, key: 'lapDb', a: (st.db ?? 1) * A });
  // history: one square per commit
  const g = st.grey || 0;
  txt(c, 'HISTORY', GRID.x, GRID.y - 14, { size: 11, wt: 600, col: '#9aa1ae', ls: 2.4 });
  for (let j = 0; j < (st.n || 0); j++) { const [x, y] = slotXY(j); c.fillStyle = g > 0 ? mixC(j >= 50 ? COL.cart : COL.accent, '#cfd3db', g) : (j >= 50 ? COL.cart : COL.accent); c.fillRect(x - GRID.cs / 2, y - GRID.cs / 2, GRID.cs, GRID.cs); }
  c.restore();
}
const mixC = (a, b, u) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u))).join(',')})`; };

// a round smiley sticker on the bezel; s = pop scale, w = wink (0..1, the right eye closes to a curve)
function smiley(c, x, y, s, w) {
  c.save(); c.translate(x, y); c.rotate(.18); c.scale(s, s);
  c.shadowColor = 'rgba(27,34,51,.18)'; c.shadowBlur = 6; c.shadowOffsetY = 2; c.fillStyle = COL.mustard; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 19.5, 0, TAU); c.stroke();
  c.fillStyle = COL.ink; c.strokeStyle = COL.ink; c.lineCap = 'round'; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(-6.5, -4, 2.4, 3.2, 0, 0, TAU); c.fill();
  const k = Math.sin(Math.PI * clamp(w));                       // 0 open … 1 shut … 0 open
  if (k < .5) { c.beginPath(); c.ellipse(6.5, -4, 2.4, 3.2 * (1 - k * 1.6), 0, 0, TAU); c.fill(); }
  else { c.beginPath(); c.moveTo(3.5, -3.5); c.quadraticCurveTo(6.5, -6.5, 9.5, -3.5); c.stroke(); }
  c.beginPath(); c.arc(0, 2, 9, .2 * Math.PI, .8 * Math.PI); c.stroke();
  c.restore();
}

// bucket tile grid: 50 small squares in two rows of 25
const BT = { cs: 7.5, gap: 2, cols: 25, dx: 150, dy: 36 };
const bSlot = (b, j) => [BX + BT.dx + (j % BT.cols) * (BT.cs + BT.gap) + BT.cs / 2, b.y + BT.dy + Math.floor(j / BT.cols) * (BT.cs + BT.gap) + BT.cs / 2];
// when tile j leaves the laptop (copy up) and when it leaves a bucket (restore)
const upT = j => T.copy[0] + j / 50 * (T.copy[1] - T.copy[0]);
const backT = j => T.back[0] + j / 50 * (T.back[1] - T.back[0]);
// tiles that have landed in a bucket by t
const upN = t => { let n = 0; for (let j = 0; j < 50; j++) if (t >= upT(j) + T.fly) n++; return n; };
function flyTile(c, a, b, u, col, s0, s1, arch) {
  const e = eio(u), x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e) - Math.sin(Math.PI * u) * arch, s = lerp(s0, s1, e);
  c.fillStyle = col; c.save(); c.translate(x, y); c.rotate((1 - u) * .8); c.fillRect(-s / 2, -s / 2, s, s); c.restore();
}

// a backup bucket: big brand mark, BACKUP, the brand name, and the history tiles it holds
function bucket(c, t, b) {
  const p = popS(t, b.at, .45); if (p <= 0) return;
  const cy = b.y, x = BX;
  // named by the voice: a gentle swell and a soft halo in the brand colour
  const hl = Math.sin(Math.PI * seg(t, b.named, b.named + .8)), ps = p * (1 + .035 * hl);
  c.save(); c.translate(x + BW / 2, cy); c.scale(ps, ps); c.translate(-(x + BW / 2), -cy);
  if (hl > 0) { c.save(); c.globalAlpha = .3 * hl; c.strokeStyle = b.col; c.lineWidth = 12; rr(c, x - 7, cy - BH / 2 - 7, BW + 14, BH + 14, 19); c.stroke(); c.restore(); }
  // safe glow: the moment the coffee lands, the copies light up
  const sg = seg(t, T.safe - .05, T.safe + .25) * (1 - seg(t, T.safe + 1.6, T.safe + 2.4));
  c.save(); c.shadowColor = sg > 0 ? `rgba(63,165,122,${.45 * sg})` : 'rgba(27,34,51,.12)'; c.shadowBlur = 32 + 20 * sg; c.shadowOffsetY = 8 * (1 - sg); c.fillStyle = '#fdfcfa'; rr(c, x, cy - BH / 2, BW, BH, 14); c.fill(); c.restore();
  c.strokeStyle = b.col; c.lineWidth = 2.5; rr(c, x + 1.25, cy - BH / 2 + 1.25, BW - 2.5, BH - 2.5, 13); c.stroke();
  c.fillStyle = b.col; rr(c, x, cy - BH / 2, 10, BH, [14, 0, 0, 14]); c.fill();
  providerIcon(c, b.id, x + 82, cy, 92);
  txt(c, 'BACKUP', x + 150, cy - 44, { size: 13, wt: 600, col: COL.mute, ls: 3 });
  const nf = Math.min(40, 40 * (BW - 180) / Math.max(1, measure(c, b.name, 40, 700, SANS)));
  txt(c, b.name, x + 148, cy - 8, { size: nf, wt: 700, font: SANS, col: b.col, ls: -.6 });
  // the tiles: empty slots, filled as copies land; a soft pulse while they are the only safe copy
  const n = upN(t), pulse = sg > 0 ? .5 + .5 * Math.sin((t - T.safe) * 10) : 0;
  for (let j = 0; j < 50; j++) {
    const [sx, sy] = bSlot(b, j);
    c.fillStyle = j < n ? COL.accent : '#eceae4'; c.fillRect(sx - BT.cs / 2, sy - BT.cs / 2, BT.cs, BT.cs);
  }
  if (sg > 0 && n > 0) { c.save(); c.globalAlpha = sg * (.35 + .4 * pulse); c.shadowColor = COL.logo; c.shadowBlur = 16; c.fillStyle = '#9fc0f2';
    for (let j = 0; j < n; j++) { const [sx, sy] = bSlot(b, j); c.fillRect(sx - BT.cs / 2, sy - BT.cs / 2, BT.cs, BT.cs); } c.restore(); }
  const done = n >= 50, gx = BX + BT.dx + BT.cols * (BT.cs + BT.gap) + 8;
  txt(c, 'C' + n, gx, b.y + BT.dy + 5, { size: 16, wt: 600, col: done ? COL.green : COL.mute });
  // restore: the bucket lights while it hands the history back
  const rl = t >= T.restore[0] && t < T.restore[1] + .2 ? .5 + .5 * Math.sin((t - T.restore[0]) * 12) : 0;
  if (rl > 0) { c.globalAlpha = .25 * rl; c.strokeStyle = b.col; c.lineWidth = 10; rr(c, x - 4, cy - BH / 2 - 4, BW + 8, BH + 8, 17); c.stroke(); c.globalAlpha = 1; }
  // "✓ safe" tag on the bucket's top edge
  const sp = popS(t, T.safe + (b.id === 'minio' ? 0 : .12), .35) * (1 - seg(t, T.leave[0], T.leave[0] + .3));
  if (sp > 0) { c.save(); c.translate(x + BW - 70, cy - BH / 2); c.scale(sp, sp); pill(c, '✓ safe', 0, 0, { size: 17, bg: COL.green, align: 'center', font: SANS, wt: 700, r: 6 }); c.restore(); }
  c.restore();
  ring(c, x + 82, cy, t, b.at, { d: .55, r: 110, col: b.col, lw: 5 });
}

// the old laptop leaving: 0 on the desk … 1 gone below
const leaveU = t => seg(t, T.leave[0], T.leave[1]);

export function draw(c, t) {
  paper(c, 0);
  // ---- spotlight (warm, friendly) ----
  const la = eo(seg(t, T.light[0], T.light[1])) * (1 - ss(seg(t, T.lightOff[0], T.lightOff[1])));
  if (la > 0) {
    c.save(); c.globalAlpha = la;
    const cx = 700, top = 400, foot = DESK + 4;
    const gr = c.createLinearGradient(0, top, 0, foot); gr.addColorStop(0, 'rgba(242,193,78,.05)'); gr.addColorStop(1, 'rgba(242,193,78,.20)');
    c.fillStyle = gr; c.beginPath(); c.moveTo(cx - 70, top); c.lineTo(cx + 70, top); c.lineTo(cx + 470, foot); c.lineTo(cx - 470, foot); c.closePath(); c.fill();
    c.fillStyle = 'rgba(242,193,78,.26)'; c.beginPath(); c.ellipse(cx, foot, 470, 34, 0, 0, TAU); c.fill();
    c.restore();
  }
  // ---- background ----
  // the dashed "laptop" outline
  const ba = eo(seg(t, B.box[0], B.box[1]));
  c.save(); c.globalAlpha = ba; c.setLineDash([8, 7]); c.strokeStyle = '#cdd2dc'; c.lineWidth = 2; rr(c, BOX.x, BOX.y, BOX.w, BOX.h, 16); c.stroke(); c.restore();
  const backed = t >= T.copy[1] + T.fly;
  c.globalAlpha = ba; txt(c, backed ? 'LAPTOP · SQLITE · BACKED UP' : 'LAPTOP · SQLITE', BOX.x + 18, BOX.y - 18, { size: 13, wt: 600, col: backed ? COL.green : '#9aa1ae', ls: 2.6 }); c.globalAlpha = 1;
  // routes to the buckets (2.0)
  const dbOut = [DB.x + 100, DB.y], bIn = b => [BX - 8, b.y];
  for (const b of BK) { const ra = eo(seg(t, b.at + .1, b.at + .45)) * (1 - seg(t, T.leave[0], T.leave[0] + .2)) + (t >= T.drop[1] ? eo(seg(t, T.drop[1], T.drop[1] + .3)) : 0); if (ra > 0) route(c, dbOut, bIn(b), 1, { col: '#c3c8d2', a: clamp(ra), r: 2.8 }); }
  // 1.0: empty dashed slots where backups would be; 2.0 fills them
  for (const b of BK) { const a = eo(seg(t, 64.6, 65.0)) * (1 - seg(t, b.at, b.at + .2)); if (a > 0) { c.save(); c.globalAlpha = a; c.setLineDash([8, 7]); c.strokeStyle = '#cdd2dc'; c.lineWidth = 2; rr(c, BX, b.y - BH / 2, BW, BH, 14); c.stroke(); c.restore();
    txt(c, 'no backup', BX + BW / 2, b.y + 1, { size: 20, wt: 600, col: `rgba(154,161,174,${a})`, align: 'center', ls: 1 }); } }
  for (const b of BK) bucket(c, t, b);
  // frog: a happy hop at the commit, a startled one at the spill, a happy one at the restore
  const h = t < 67 ? hop(t, T.joy[0], T.joy[1], FROG, FROG, 34) : t < 71 ? hop(t, T.startle[0], T.startle[1], FROG, FROG, 46) : hop(t, T.joy2[0], T.joy2[1], FROG, FROG, 30);
  const fp = popS(t, B.frog, .35);
  if (fp > 0) sprite(c, 'frog', h.x, h.y, 84 * fp, { lift: h.lift, sq: h.sq });
  if (t > T.startle[0] - .02 && t < T.startle[0] + .8) { const a = Math.min(eo(seg(t, T.startle[0] - .02, T.startle[0] + .12)), 1 - seg(t, T.startle[0] + .6, T.startle[0] + .8)); c.globalAlpha = a; txt(c, '!', h.x + 4, h.y - 112 - h.lift, { size: 44, wt: 700, font: SANS, col: COL.orange, align: 'center' }); c.globalAlpha = 1; }
  // penguin arrives with the backups
  const pp = popS(t, 66.45, .35);
  if (pp > 0) { const ph = hop(t, T.joy2[0], T.joy2[0] + .3, [1860, 990], [1860, 990], 26); sprite(c, 'penguin', ph.x, ph.y, 80 * pp, { lift: ph.lift, sq: ph.sq, flip: true }); }

  // ---- the old laptop ----
  const u = leaveU(t);
  if (u < 1) {
    const f = u * u, px = LAP.x, py = DESK;
    // a happy bounce under the spotlight
    const bu = seg(t, T.bounce[0], T.bounce[1]), lift = Math.sin(Math.PI * bu) * 22, land = t > T.bounce[1] && t < T.bounce[1] + .3 ? Math.exp(-(t - T.bounce[1]) * 16) * Math.sin((t - T.bounce[1]) * 34) * .035 : 0;
    const ru = seg(t, B.lap[0], B.lap[1]), rise = (1 - eo(ru)) * 90;   // build-in: rises from below
    c.save(); c.translate(px + f * 70, py + f * 820 - lift + rise); c.rotate(f * .35); c.scale(1 + land, 1 - land); c.translate(-px, -py);
    const dead = t >= T.dead ? clamp((t - T.dead) / .4) : 0, grey = eo(seg(t, T.dead + .1, T.dead + .6));
    laptop(c, t, { rows: OLD_ROWS, cursor: Math.floor(t * 2) % 2 && !dead, dead, count: t < T.commit[1] ? 'C49' : 'C50', glow: +(t >= T.copy[0] && t < T.copy[1] + T.fly),
      n: t < T.commit[1] ? Math.floor(eo(seg(t, B.grid[0], B.grid[1])) * 49) : 50, grey, a: clamp(ru * 2.5), dbS: popS(t, B.db, .35), db: 1 - .55 * grey, v2: popS(t, T.v2, .35), sticker: popS(t, T.sticker, .3), wink: seg(t, T.wink[0], T.wink[1]) });
    // coffee on the screen
    const k = seg(t, T.spill + .12, T.spill + .7);
    if (k > 0) blob(c, 470, 765, 120 * eo(k), 42 * eo(k), 7, { drips: eo(seg(t, T.spill + .35, T.spill + 1.5)), dripY: 812, nd: 6, drops: 9, flat: 1 });
    c.restore();
  }
  // the desk puddle, the pour, the mug (fade away with the old laptop)
  const fa = 1 - seg(t, T.leave[0], T.leave[1]);
  c.save(); c.globalAlpha = fa;
  const pk = seg(t, T.spill, T.spill + 1.0);
  if (pk > 0 && fa > 0) { const e = eo(pk); blob(c, lerp(330, 520, e), DESK - 8, lerp(30, 280, e), lerp(10, 28, e), 11, { drops: 8, drips: eo(seg(t, T.spill + .5, T.spill + 1.6)), dripY: DESK + 6, nd: 3 }); }
  const pu = seg(t, T.tip + .1, T.tip + .75);
  if (pu > 0 && pu < 1) {
    const lip = [MUG.x + MUG.w / 2 + MUG.h * .95, DESK - MUG.w / 2], to = [470, 770];
    c.save(); c.strokeStyle = '#5b3a1e'; c.lineWidth = 18 * Math.sin(Math.PI * pu); c.lineCap = 'round'; c.beginPath(); c.moveTo(lip[0], lip[1]);
    c.quadraticCurveTo(lip[0] + 60, lip[1] - 90, lerp(lip[0], to[0], eo(pu * 1.6)), lerp(lip[1], to[1], eo(pu * 1.6))); c.stroke(); c.restore();
  }
  const wob = t > T.wobble && t < T.tip ? Math.sin((t - T.wobble) * 34) * .07 * seg(t, T.wobble, T.tip) : 0;
  const tip = ei(seg(t, T.tip, T.tip + .3)), bnc = t > T.tip + .3 && t < T.tip + .55 ? -.12 * Math.sin(Math.PI * seg(t, T.tip + .3, T.tip + .55)) : 0;
  const mp = popS(t, B.mug, .35);
  if (fa > 0 && mp > 0) { c.save(); c.translate(MUG.x, DESK); c.scale(mp, mp); c.translate(-MUG.x, -DESK); mug(c, MUG.x, DESK, MUG.w, MUG.h, wob + tip * Math.PI / 2 + bnc); c.restore(); }
  c.restore();
  // a fresh mug for the new laptop
  const nm = popS(t, T.drop[1] + .15, .35);
  if (nm > 0) { c.save(); c.translate(MUG.x, DESK); c.scale(nm, nm); c.translate(-MUG.x, -DESK); mug(c, MUG.x, DESK, MUG.w, MUG.h, 0); c.restore(); }
  // the last local commit: a square from the terminal into the history
  { const v = seg(t, T.commit[0], T.commit[1]); if (v > 0 && v < 1) { const [tx, ty] = slotXY(49), e = eio(v); c.fillStyle = COL.accent; c.fillRect(lerp(LAP.x + 60, tx, e) - 8, lerp(LAP.y, ty, e) - Math.sin(Math.PI * v) * 80 - 8, 16, 16); } }
  // copy up: every history tile flies to both buckets (the local ones stay)
  if (t >= T.copy[0] && t < T.copy[1] + T.fly) for (const b of BK) for (let j = 0; j < 50; j++) {
    const v = (t - upT(j)) / T.fly; if (v <= 0 || v >= 1) continue;
    flyTile(c, slotXY(j), bSlot(b, j), v, COL.accent, GRID.cs, BT.cs, b.id === 'minio' ? 70 : 30);
  }

  // ---- the new laptop: drops in, restores from the buckets ----
  if (t >= T.drop[0]) {
    const n = ei(seg(t, T.drop[0], T.drop[1])), dd = t - T.drop[1], sq = dd > 0 && dd < .22 ? 1 - .06 * Math.sin(Math.PI * dd / .22) : 1;
    c.save(); c.translate(LAP.x, DESK - (1 - n) * 950); c.scale(1 / Math.sqrt(sq), sq); c.translate(-LAP.x, -DESK);
    const restored = t >= T.restore[1];
    let nh = 0; for (let j = 0; j < 50; j++) if (t >= backT(j) + T.fly) nh++;
    if (t >= T.cube[1]) nh = 51;
    laptop(c, t, { rows: newRows(t), cursor: Math.floor(t * 2) % 2, dead: 0, count: t >= T.cube[1] ? 'C51' : restored ? 'C50' : '—',
      glow: +((t >= T.restore[0] && t < T.restore[1] + .4) || (t >= T.cube[1] && t < T.cube[1] + .4)), n: nh, v2: 1 });
    c.restore();
    const lu = seg(t, T.drop[1], T.drop[1] + .35);
    if (lu > 0 && lu < 1) { c.save(); c.globalAlpha = 1 - lu; c.strokeStyle = '#9aa3b5'; c.lineWidth = 3; c.lineCap = 'round';
      for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) { const x = LAP.x + sgn * (290 + eo(lu) * 40 + i * 4), y = DESK - 6 - i * 16; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sgn * (26 - i * 6), y - i * 6); c.stroke(); }
      c.restore(); }
    // restore: tiles fly back from the buckets (even from MinIO, odd from R2)
    for (let j = 0; j < 50; j++) { const v = (t - backT(j)) / T.fly; if (v <= 0 || v >= 1) continue; const b = BK[j % 2]; flyTile(c, bSlot(b, j), slotXY(j), v, b.col, BT.cs, GRID.cs, b.id === 'minio' ? 60 : 24); }
    // "restored": green ring and pill over store.db
    ring(c, DB.x, DB.y, t, T.restore[1], { d: .55, r: 120, col: COL.green, lw: 5 });
    const rp = popS(t, T.restore[1], .35);
    if (rp > 0) { c.save(); c.translate(DB.x, DB.y - 104); c.scale(rp, rp); pill(c, '✓ restored', 0, 0, { size: 18, bg: COL.green, align: 'center', font: SANS, wt: 700, r: 6 }); c.restore(); }
    const v = seg(t, T.cube[0], T.cube[1]);
    if (v > 0 && v < 1) { const [tx, ty] = slotXY(50), e = eio(v); c.fillStyle = COL.cart; c.fillRect(lerp(LAP.x + 60, tx, e) - 8, lerp(LAP.y + 30, ty, e) - Math.sin(Math.PI * v) * 80 - 8, 16, 16); }
    ring(c, DB.x, DB.y, t, T.cube[1], { d: .45, r: 80, col: COL.accent, lw: 3 });
  }
}

export function events(E) {
  // build-in: quiet
  ev(E, B.lap[0], 'slide', LAP.x, { d: .4, v: .19 });
  ev(E, B.db, 'pop', DB.x, { k: 1, v: .3 });
  ev(E, B.frog, 'pop', FROG[0], { k: 2, v: .3 });
  ev(E, B.mug, 'pop', MUG.x, { k: 3, v: .25 });
  ev(E, T.light[0], 'pulse', 700, { d: .9, v: .6 });
  ev(E, T.bounce[0], 'hop', LAP.x, { v: .5 }); ev(E, T.bounce[1], 'land', LAP.x, { v: .45 });
  ev(E, T.sticker, 'sticker', LAP.x + 200, { v: .8 });
  ev(E, T.wink[0] + .1, 'blink', LAP.x + 200, { v: 1 });
  ev(E, T.commit[0], 'cube', LAP.x, { v: .6 }); ev(E, T.commit[1], 'arrive', GRID.x, { v: .6 });
  ev(E, T.joy[0], 'hop', FROG[0], { v: .5 }); ev(E, T.joy[1], 'land', FROG[0], { v: .45 });
  ev(E, T.minio, 'pop', BX + 80, { big: true });
  ev(E, T.r2, 'pop', BX + 80, { k: 2 });
  ev(E, 66.45, 'pop', 1860, { k: 4, v: .5 });
  ev(E, T.copy[0], 'data', 1200, { d: +(T.copy[1] - T.copy[0] + T.fly - .1).toFixed(2) });
  ev(E, T.copy[1] + T.fly, 'tick', BX + 300, { v: .7 });
  ev(E, T.wobble, 'wobble', MUG.x, { d: .45, v: .7 });
  ev(E, T.spill, 'spill', MUG.x + 150, { d: 1.0, v: .85 });
  ev(E, T.startle[0], 'hop', FROG[0], { v: .55 }); ev(E, T.startle[1], 'land', FROG[0], { v: .5 });
  ev(E, T.safe, 'shipped', BX + 240, { v: .9 });
  ev(E, T.leave[0], 'slide', LAP.x, { d: .45, v: .7 });
  ev(E, T.drop[1], 'drop', LAP.x);
  ev(E, T.restore[0], 'data', 1200, { d: +(T.back[1] - T.back[0] + T.fly - .1).toFixed(2) });
  ev(E, T.restore[1], 'pop', DB.x, { k: 3 });
  for (const b of BK) ev(E, b.named, 'blink', BX + 80, { k: b.id === 'minio' ? 1 : 3, v: .45 });
  ev(E, T.joy2[0], 'hop', FROG[0], { v: .5 }); ev(E, T.joy2[1], 'land', FROG[0], { v: .5 });
  ev(E, T.joy2[0], 'hop', 1860, { v: .4 }); ev(E, T.joy2[0] + .3, 'land', 1860, { v: .4 });
  ev(E, T.type, 'type', LAP.x, { n: NEW_CMD.length, d: +(NEW_CMD.length / 95).toFixed(3) });
  ev(E, T.cube[0], 'cube', LAP.x, { v: .6 });
  ev(E, T.cube[1], 'tick', DB.x);
}
