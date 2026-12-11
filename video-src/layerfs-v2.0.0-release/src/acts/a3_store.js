// Act 3 helper: the Store card for the many-agents scene. A copy of art.js drawStore (identical pixels for the same
// state, so the L24 match cut holds) plus: a dense layer of agent lanes filling with commits (st.lanes, st.dense),
// a commit counter override (st.count) and haloed node labels so the story lanes stay legible over the crowd.
import { COL, MONO, SANS, rr, txt, grain, cross } from '../cards.js';
import { SIZES } from '../art.js';
const DARK = { main: '#244a96', cart: '#2a7268', search: '#5d4899', release: '#8f6a1e' };
const GHOST = '#8a8780', RED_D = '#b42318', RED_P = '#fdecec', GREEN_D = '#2e7d5b', GREEN_P = '#e7f4ee', ORANGE_D = '#b8502c', ORANGE_P = '#fbe9e2', BLUE_P = '#e6eef8';
const TERM_BG = '#fdfcfa', TERM_HEAD = '#f3f1ec';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v ?? 0));
const lerp = (a, b, t) => a + (b - a) * t;

function clear(c) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
function font(c, wt, size, fam = MONO) { c.font = `${wt} ${size}px ${fam}`; }
function width(c, s, wt, size, fam = MONO, ls = 0) { font(c, wt, size, fam); c.letterSpacing = ls + 'px'; const w = c.measureText(s).width; c.letterSpacing = '0px'; return w; }
// the largest size ≤ size (and ≥ min) at which s fits in maxW
function fit(c, s, maxW, wt, size, fam = MONO, min = 6, ls = 0) { let f = size; while (f > min && width(c, s, wt, f, fam, ls) > maxW) f -= 0.25; return f; }
// paper card: fill, grain, thin rule
function base(c, w, h, o = {}) {
  clear(c);
  const r = o.r ?? 14;
  c.fillStyle = o.bg || COL.card; rr(c, 0, 0, w, h, r); c.fill();
  c.save(); rr(c, 0, 0, w, h, r); c.clip(); grain(c, w, h, o.seed ?? (w * .37 + h), Math.round(w * h / 70)); c.restore();
  rule(c, w, h, o.rule || COL.line, o.lw ?? 2, r);
}
function rule(c, w, h, col, lw, r) { c.strokeStyle = col; c.lineWidth = lw; rr(c, lw / 2, lw / 2, w - lw, h - lw, Math.max(1, r - lw / 2)); c.stroke(); }
// a card-coloured wash over the print (dim / waiting)
function wash(c, w, h, a, r = 14, col = COL.card) {
  if (a <= 0.001) return;
  c.save(); c.globalAlpha = a; c.fillStyle = col; rr(c, 0, 0, w, h, r); c.fill(); c.restore();
}
// mono label in spaced caps with an accent square (like cards.js tag(), sized for small cards)
function label(c, s, x, y, size = 13, sq = COL.accent, ink = COL.ink) {
  if (sq) { c.fillStyle = sq; c.fillRect(x, y - size * .42, size * .84, size * .84); x += size * 1.4; }
  const S = s.toUpperCase();
  txt(c, S, x, y + .5, { size, col: ink, wt: 600, ls: size * .18 });
  return width(c, S, 600, size, MONO, size * .18) + (sq ? size * 1.4 : 0);
}
// a filled pill with centred text; returns its width
function pill(c, s, x, y, o = {}) {
  const size = o.size || 13, h = o.h || size + 9, w = width(c, s, o.wt || 600, size, o.font || MONO, o.ls || 0) + (o.pad ?? 16);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  c.fillStyle = o.bg; rr(c, x0, y - h / 2, w, h, o.r ?? h / 2); c.fill();
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.lw || 1.5; rr(c, x0, y - h / 2, w, h, o.r ?? h / 2); c.stroke(); }
  txt(c, s, x0 + w / 2, y + .5, { size, col: o.col || '#fff', wt: o.wt || 600, align: 'center', font: o.font || MONO, ls: o.ls || 0 });
  return w;
}
// points along a cubic Bézier
function bez(p0, p1, p2, p3, n = 28) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
// stroke the first fraction f of a polyline
function partial(c, pts, f) {
  f = cl(f); if (f <= 0) return;
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let left = L * f;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const d = seg[i - 1];
    if (d <= left) { c.lineTo(pts[i][0], pts[i][1]); left -= d; }
    else { const k = left / d; c.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)); left = 0; }
  }
  c.stroke();
}
// folder glyph (the figure's Workspace chip icon), w ≈ 1.3 h
function folder(c, x, y, h, col) {
  const u = h / 10;
  c.fillStyle = col; c.beginPath();
  c.moveTo(x, y + u); c.lineTo(x + 5 * u, y + u); c.lineTo(x + 6.5 * u, y + 2.5 * u); c.lineTo(x + 13 * u, y + 2.5 * u);
  c.lineTo(x + 13 * u, y + 10 * u); c.lineTo(x, y + 10 * u); c.closePath(); c.fill();
}
// a small database cylinder glyph
function dbGlyph(c, x, y, s, col) {
  c.strokeStyle = col; c.lineWidth = 1.6; const rx = s / 2, ry = s * .18;
  c.beginPath(); c.ellipse(x + rx, y + ry, rx, ry, 0, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(x, y + ry); c.lineTo(x, y + s - ry); c.ellipse(x + rx, y + s - ry, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + s, y + ry); c.stroke();
  c.beginPath(); c.ellipse(x + rx, y + s / 2, rx, ry, 0, 0, Math.PI); c.stroke();
}

const SX = { L1: 86, L2: 108, L3: 130, LANE: 178, s1: 245, c1: 232, c2: 400, s2: 400, c3: 488, c4: 562, ML: 480, R1: 542, L4: 592, TURN: 634 };
const SY = { ghost: 100, cart: 146, rel: 194, main: 240, search: 296, row1: 340, row2: 372 };
const EXTRA = (() => {
  const a = [];
  for (let i = 0; i < 20; i++) a.push([559 - i * 27, SY.row1]);
  for (let i = 0; i < 20; i++) a.push([46 + i * 27, SY.row2]);
  return a;
})();
const STORE_NODES_ = {
  L1: [SX.L1, SY.main], L2: [SX.L2, SY.main], L3: [SX.L3, SY.main], L4: [SX.L4, SY.main],
  c1: [SX.c1, SY.cart], c2: [SX.c2, SY.cart], c3: [SX.c3, SY.cart], c4: [SX.c4, SY.cart], s1: [SX.s1, SY.search], s2: [SX.s2, SY.search], r1: [SX.R1, SY.rel], ghost: [SX.c2, SY.ghost],
  cartTag: [SX.c2 + 12, SY.cart], searchTag: [SX.s2 + 12, SY.search], releaseTag: [SX.R1 + 32, SY.rel - 25], mainTag: [SX.L4 + 12, SY.main], mainTagStart: [SX.L1 - 16, SY.main],
  extra: EXTRA.map((p) => p.slice()),
};
const commitNode = (c, x, y, br, r = 7.5) => {
  c.fillStyle = '#fff'; c.strokeStyle = DARK[br]; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
};
const layerSq = (c, x, y, s = 12, ring = false) => {
  c.fillStyle = COL.main; rr(c, x - s / 2, y - s / 2, s, s, 2); c.fill();
  if (ring) { c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, x - s / 2, y - s / 2, s, s, 2); c.stroke(); }
};
function nodeLabel(c, x, y, id, msg, br, align = 'center') {
  const wi = width(c, id, 600, 13), wm = msg ? width(c, ' ' + msg, 500, 13) : 0, W = wi + wm;
  const x0 = align === 'center' ? x - W / 2 : align === 'right' ? x - W : x;
  halo(c, id + (msg ? ' ' + msg : ''), x0, y, { size: 13, wt: 600 });
  txt(c, id, x0, y, { size: 13, wt: 600, col: DARK[br] });
  if (msg) txt(c, ' ' + msg, x0 + wi, y, { size: 13, wt: 500, col: DARK[br] });
}
function branchTag(c, name, x, y, br, align = 'left') { return pill(c, name, x, y, { bg: COL[br], size: 13, h: 21, pad: 16, align }); }


// ---- the crowd: a fan of agent lanes forking off L3, filling with commit dots ------------------------
// one colour per Branch team (cart, search, docs, api, ui); a3_coord.js BRANCHES uses the same order
export const PAL = ['#3e9b8f', '#7b5cc4', '#e8743b', '#c75b9b', '#3f9fc4'];
export const DOT = 12.5;
export const LANES = (() => {
  const out = [], story = [100, 146, 194, 240, 296];
  for (let y = 80; y <= 394; y += 10.5) {
    if (story.some(s => Math.abs(s - y) < (s === 240 ? 13 : 8))) continue;
    const j = out.length, o = (j % 4) * 7, x1 = 182 + o;
    const fan = bez([136, 240], [160, 240], [152, y], [x1, y], 18);
    out.push({ y, fan, d0: x1 + 16 + (j % 3) * 4, col: PAL[j % PAL.length] });
  }
  for (const l of out) l.n = Math.floor((630 - l.d0) / DOT) + 1;
  return out;
})();
export const STORE_NODES = STORE_NODES_;
function dense(c, st) {
  const da = st.da ?? 1; if (!st.lp || da <= 0) return;
  c.save(); c.lineCap = 'round';
  LANES.forEach((ln, j) => {
    const fp = cl(st.lp[j]); if (fp <= 0) return;
    const nd = Math.min(ln.n, Math.max(0, Math.round(st.ld?.[j] || 0)));
    c.globalAlpha = .45 * da; c.strokeStyle = ln.col; c.lineWidth = 1.5;
    partial(c, ln.fan, fp);
    if (fp >= 1) { const x0 = ln.fan[ln.fan.length - 1][0], xe = Math.min(634, ln.d0 + Math.max(0, nd - 1) * DOT + 12); c.beginPath(); c.moveTo(x0, ln.y); c.lineTo(xe, ln.y); c.stroke(); }
    c.globalAlpha = .85 * da; c.fillStyle = ln.col;
    for (let k = 0; k < nd; k++) { c.beginPath(); c.arc(ln.d0 + k * DOT, ln.y, 2.7, 0, 7); c.fill(); }
  });
  c.restore();
}
function halo(c, s, x, y, o) { c.font = `${o.wt || 500} ${o.size || 20}px ${MONO}`; c.textAlign = o.align || 'left'; c.textBaseline = 'middle'; c.strokeStyle = COL.card; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeText(s, x, y); }

export function storeCard(c, st = {}) {
  const [W, H] = SIZES.store;
  const on = (k) => (st[k] ?? 0) >= 0.5;
  const lit = cl(st.lit ?? 1), fork = cl(st.fork), merge = cl(st.merge), publish = cl(st.publish);
  const extra = Math.round(cl(st.extra ?? 0, 0, 40));
  base(c, W, H, { r: 16, rule: on('conflict') ? COL.red : COL.line, lw: on('conflict') ? 3 : 2, seed: 11 });

  // head: PROJECT shop/api, commit count
  const lw = label(c, 'Project', 26, 34, 14);
  txt(c, 'shop/api', 26 + lw + 8, 33, { size: 26, wt: 700, font: SANS, col: COL.ink, ls: -.3 });
  const n = st.count ?? (3 + ['c1', 's1', 's2', 'c2', 'r1', 'L4'].filter(on).length + extra);
  const nw = txt(c, ' commits', W - 26, 34, { size: 13, wt: 500, col: COL.mute, align: 'right' });
  txt(c, String(n), W - 26 - nw, 34, { size: 15, wt: 600, col: COL.ink, align: 'right' });
  c.fillStyle = COL.line; c.fillRect(20, 62, W - 40, 2);
  dense(c, st);

  // branches (dimmed once published, as in the figure)
  c.save();
  c.globalAlpha = 1 - 0.5 * publish;
  c.lineCap = 'round'; c.lineWidth = 3;
  // forks leave L3 along main, then bend out to their lane (clear of the L labels)
  const forkCurve = (br) => bez([SX.L3 + 6, SY.main], [SX.L3 + 34, SY.main], [SX.L3 + 14, SY[br]], [SX.LANE, SY[br]], 30);
  if (fork > 0) {
    c.strokeStyle = COL.cart; partial(c, forkCurve('cart'), fork);
    c.strokeStyle = COL.search; partial(c, forkCurve('search'), fork);
  }
  const lane = (br, x0, x1) => { c.strokeStyle = COL[br]; c.beginPath(); c.moveTo(x0, SY[br]); c.lineTo(x1, SY[br]); c.stroke(); };
  if (fork >= 1) {
    if (on('c1')) lane('cart', SX.LANE, SX.c1 - 7);
    if (on('c2')) lane('cart', SX.c1 + 7, SX.c2 - 7);
    if (on('c3')) lane('cart', SX.c2 + 7, SX.c3 - 7);
    if (on('c4')) lane('cart', SX.c3 + 7, SX.c4 - 7);
    if (on('s1')) lane('search', SX.LANE, SX.s1 - 7);
    if (on('s2')) lane('search', SX.s1 + 7, SX.s2 - 7);
  }
  // B's refused commit, based on L3: a dashed ring above cart
  if (on('ghost')) {
    c.save(); c.strokeStyle = GHOST; c.lineWidth = 1.6; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(SX.LANE, SY.cart);
    c.bezierCurveTo(SX.LANE + 44, SY.ghost, SX.LANE + 44, SY.ghost, SX.LANE + 88, SY.ghost); c.lineTo(SX.c2 - 12, SY.ghost); c.stroke();
    if (on('c2')) { c.beginPath(); c.moveTo(SX.c2, SY.ghost + 9); c.lineTo(SX.c2, SY.cart - 9); c.stroke(); }
    c.lineWidth = 2; c.setLineDash([3, 3]); c.fillStyle = '#fff';
    c.beginPath(); c.arc(SX.c2, SY.ghost, 8, 0, 7); c.fill(); c.stroke();
    c.restore();
  }
  // merge: cart and search curve into release
  if (merge > 0) {
    for (const br of ['cart', 'search']) {
      c.strokeStyle = COL[br];
      // the lane runs on past the tip, clear of the labels, then curves into r1
      partial(c, [[SX.c2 + 8, SY[br]], ...bez([SX.ML, SY[br]], [SX.R1 - 30, SY[br]], [SX.R1 - 34, SY.rel], [SX.R1 - 9, SY.rel])], merge);
    }
  }
  // commit nodes and their labels
  if (on('c1')) { commitNode(c, SX.c1, SY.cart, 'cart'); nodeLabel(c, SX.c1, SY.cart + 22, 'c1', 'Cart UI', 'cart'); }
  if (on('c2')) { commitNode(c, SX.c2, SY.cart, 'cart'); nodeLabel(c, SX.c2, SY.cart + 22, 'c2', 'Cart totals', 'cart'); }
  if (on('c3')) { commitNode(c, SX.c3, SY.cart, 'cart'); nodeLabel(c, SX.c3, SY.cart + 22, 'c3', '', 'cart'); }
  if (on('c4')) { commitNode(c, SX.c4, SY.cart, 'cart'); nodeLabel(c, SX.c4, SY.cart + 22, 'c4', '', 'cart'); }
  if (on('s1')) { commitNode(c, SX.s1, SY.search, 'search'); nodeLabel(c, SX.s1, SY.search - 20, 's1', 'Search API', 'search'); }
  if (on('s2')) { commitNode(c, SX.s2, SY.search, 'search'); nodeLabel(c, SX.s2, SY.search - 20, 's2', 'Search box', 'search'); }
  if (on('r1')) { commitNode(c, SX.R1, SY.rel, 'release', 8); nodeLabel(c, SX.R1 + 9, SY.rel + 17, 'r1', '', 'release', 'left'); }
  // Branch tags at their tips (dimmed less than the lines, so they stay legible)
  c.globalAlpha = 1 - 0.3 * publish;
  if (fork >= 1) {
    branchTag(c, 'cart', on('c4') ? SX.c4 + 12 : on('c3') ? SX.c3 + 12 : on('c2') ? SX.c2 + 12 : on('c1') ? SX.c1 + 12 : SX.LANE + 6, SY.cart, 'cart');
    branchTag(c, 'search', on('s2') ? SX.s2 + 12 : on('s1') ? SX.s1 + 12 : SX.LANE + 6, SY.search, 'search');
  }
  if (on('r1')) branchTag(c, 'release', SX.R1 + 32, SY.rel - 25, 'release', 'center');
  c.restore();

  // conflict: red ring with a cross and the path
  if (on('conflict')) {
    c.fillStyle = RED_P; c.strokeStyle = COL.red; c.lineWidth = 2.5;
    c.beginPath(); c.arc(SX.c2, SY.ghost, 11, 0, 7); c.fill(); c.stroke();
    cross(c, SX.c2, SY.ghost, 9, RED_D, 2.6);
    halo(c, 'Conflict · /src/cart.js', SX.c2 + 19, SY.ghost + 1, { size: 13, wt: 600 });
    txt(c, 'Conflict · /src/cart.js', SX.c2 + 19, SY.ghost + 1, { size: 13, wt: 600, col: RED_D });
  }

  // main: L1..L3, publish curve, L4, then more Layers
  c.lineCap = 'butt'; c.lineWidth = 3; c.strokeStyle = COL.main;
  c.beginPath(); c.moveTo(SX.L1 - 12, SY.main); c.lineTo(on('L4') ? SX.L4 : SX.L3, SY.main); c.stroke();
  if (publish > 0) {
    c.strokeStyle = COL.release; c.lineCap = 'round';
    partial(c, bez([SX.R1 + 9, SY.rel], [SX.L4, SY.rel], [SX.L4, SY.rel], [SX.L4, SY.main - 10]), publish);
  }
  const Ls = [SX.L1, SX.L2, SX.L3];
  Ls.forEach((x, i) => { layerSq(c, x, SY.main); txt(c, 'L' + (i + 1), x, SY.main + 20, { size: 13, wt: 500, col: DARK.main, align: 'center' }); });
  if (on('L4')) { layerSq(c, SX.L4, SY.main, 14, true); txt(c, 'L4', SX.L4, SY.main + 21, { size: 13, wt: 600, col: DARK.main, align: 'center' }); }
  // main's tag: at the start of the line until main has a tip clear of the forks (L4), then at the tip
  let mainTag = on('L4') ? [SX.L4 + 12, SY.main, 'left'] : [SX.L1 - 16, SY.main, 'right'];
  if (extra > 0) {
    // main runs on to the right edge, turns down, then snakes along two rows
    c.strokeStyle = COL.main; c.lineWidth = 3; c.lineCap = 'butt'; c.lineJoin = 'round';
    const R = 14, T = SX.TURN, rows = [SY.row1, SY.row2];
    c.beginPath(); c.moveTo(SX.L4 + 7, SY.main); c.lineTo(T - R, SY.main); c.arcTo(T, SY.main, T, SY.main + R, R);
    c.lineTo(T, rows[0] - R); c.arcTo(T, rows[0], T - R, rows[0], R);
    const last = EXTRA[extra - 1];
    if (extra <= 20) c.lineTo(last[0], rows[0]);
    else { c.lineTo(30 + R, rows[0]); c.arcTo(30, rows[0], 30, rows[0] + R, R); c.lineTo(30, rows[1] - R); c.arcTo(30, rows[1], 30 + R, rows[1], R); c.lineTo(last[0], rows[1]); }
    c.stroke();
    for (let i = 0; i < extra; i++) layerSq(c, EXTRA[i][0], EXTRA[i][1], 10, i === extra - 1);
    if (extra > 20) mainTag = [last[0] + 11, last[1], 'left'];
    else if (last[0] - 60 >= 24) mainTag = [last[0] - 11, last[1], 'right'];
    else mainTag = [last[0] - 12, SY.row2, 'left'];   // row 1 is full: the tag waits where row 2 starts
    // the newest Layer's number under it
    txt(c, 'L' + (4 + extra), last[0], last[1] + (extra <= 20 ? -14 : 16), { size: 11, wt: 600, col: DARK.main, align: 'center' });
  }
  branchTag(c, 'main', mainTag[0], mainTag[1], 'main', mainTag[2]);

  // footer: Store · PostgreSQL, Branch legend
  c.fillStyle = COL.line; c.fillRect(20, H - 42, W - 40, 2);
  const pg = (st.pg ?? 1) >= 0.5, fcol = pg ? COL.ink : '#b7bdc9';
  dbGlyph(c, 26, H - 29, 16, fcol);
  const sw = txt(c, 'Store', 50, H - 20, { size: 15, wt: 600, col: fcol });
  txt(c, ' · PostgreSQL', 50 + sw, H - 20, { size: 15, wt: 500, col: pg ? COL.mute : '#c5cad4' });
  const legend = [['main', 1], ['cart', fork >= 1], ['search', fork >= 1], ['release', on('r1')]].filter((l) => l[1]);
  let lx = W - 26;
  for (let i = legend.length - 1; i >= 0; i--) {
    const nm = legend[i][0], tw = width(c, nm, 500, 12);
    txt(c, nm, lx, H - 20, { size: 12, wt: 500, col: COL.mute, align: 'right' });
    c.fillStyle = COL[nm]; c.fillRect(lx - tw - 14, H - 25, 9, 9);
    lx -= tw + 28;
  }
  if (lit < 1) { wash(c, W, H, (1 - lit) * 0.7, 16); rule(c, W, H, COL.line, 2, 16); }
}

