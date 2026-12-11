// Printed card faces for the LayerFS 2.0 desk film. Every function draws at logical px (the film's
// context is already scaled 3.4×), clears its canvas first and is deterministic for a given state.
// Look: the LayerFS website figure (ArchitectureLoop.astro) and the 1.0 film, as flat paper print.
import { COL, MONO, SANS, rr, txt, grain, tick, cross } from './cards.js';

export const SIZES = { store: [660, 440], term: [400, 260], storedb: [130, 100], bucket: [160, 60], recap: [520, 340], tent: [300, 120], quote: [260, 180], meter: [80, 220], bench: [500, 360], stamp: [300, 70], end: [740, 420], trayTab: [130, 36], wsTile: [85, 30] };

// ---- shared print helpers -------------------------------------------------------------------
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

// ---- logo -----------------------------------------------------------------------------------
// desk/assets/logo.svg as Path2D, in a size × size box with its top-left at (x, y)
const LOGO_A = new Path2D('M88.5 22 L111.5 22 L170 135 L148.5 135 L100 49.5 L51.5 135 L30 135 Z');
const LOGO_V = new Path2D('M27 161 L57 161 L100 117 L143 161 L173 161');
export function drawLogo(c, x, y, size) {
  c.save(); c.translate(x, y); c.scale(size / 200, size / 200);
  c.fillStyle = COL.logo; c.strokeStyle = COL.logo; c.lineWidth = 2; c.lineJoin = 'round'; c.fill(LOGO_A); c.stroke(LOGO_A);
  c.strokeStyle = COL.accent; c.lineWidth = 10.5; c.lineCap = 'round'; c.stroke(LOGO_V);
  c.fillStyle = COL.accent;
  for (const [cx, cy] of [[100, 117], [27, 161], [173, 161]]) { c.beginPath(); c.arc(cx, cy, 15.5, 0, 7); c.fill(); }
  c.restore();
}
// 'Layer' in ink + 'FS' in blue, vertically centred on y; returns width
function wordmark(c, x, y, size) {
  txt(c, 'Layer', x, y, { size, wt: 700, font: SANS, col: COL.ink, ls: -size * .02 });
  const a = width(c, 'Layer', 700, size, SANS, -size * .02);
  txt(c, 'FS', x + a, y, { size, wt: 700, font: SANS, col: COL.accent, ls: -size * .02 });
  return a + width(c, 'FS', 700, size, SANS, -size * .02);
}
function wordW(c, size) { return width(c, 'Layer', 700, size, SANS, -size * .02) + width(c, 'FS', 700, size, SANS, -size * .02); }

// ---- Store: project shop/api, its history like `git log --graph` ----------------------------
const SX = { L1: 86, L2: 108, L3: 130, LANE: 178, s1: 245, c1: 232, c2: 400, s2: 400, ML: 480, R1: 542, L4: 592, TURN: 634 };
const SY = { ghost: 100, cart: 146, rel: 194, main: 240, search: 296, row1: 340, row2: 372 };
const EXTRA = (() => {
  const a = [];
  for (let i = 0; i < 20; i++) a.push([559 - i * 27, SY.row1]);
  for (let i = 0; i < 20; i++) a.push([46 + i * 27, SY.row2]);
  return a;
})();
export const STORE_NODES = {
  L1: [SX.L1, SY.main], L2: [SX.L2, SY.main], L3: [SX.L3, SY.main], L4: [SX.L4, SY.main],
  c1: [SX.c1, SY.cart], c2: [SX.c2, SY.cart], s1: [SX.s1, SY.search], s2: [SX.s2, SY.search], r1: [SX.R1, SY.rel], ghost: [SX.c2, SY.ghost],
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
  txt(c, id, x0, y, { size: 13, wt: 600, col: DARK[br] });
  if (msg) txt(c, ' ' + msg, x0 + wi, y, { size: 13, wt: 500, col: DARK[br] });
}
function branchTag(c, name, x, y, br, align = 'left') { return pill(c, name, x, y, { bg: COL[br], size: 13, h: 21, pad: 16, align }); }

export function drawStore(c, st = {}) {
  const [W, H] = SIZES.store;
  const on = (k) => (st[k] ?? 0) >= 0.5;
  const lit = cl(st.lit ?? 1), fork = cl(st.fork), merge = cl(st.merge), publish = cl(st.publish);
  const extra = Math.round(cl(st.extra ?? 0, 0, 40));
  base(c, W, H, { r: 16, rule: on('conflict') ? COL.red : COL.line, lw: on('conflict') ? 3 : 2, seed: 11 });

  // head: PROJECT shop/api, commit count
  const lw = label(c, 'Project', 26, 34, 14);
  txt(c, 'shop/api', 26 + lw + 8, 33, { size: 26, wt: 700, font: SANS, col: COL.ink, ls: -.3 });
  const n = 3 + ['c1', 's1', 's2', 'c2', 'r1', 'L4'].filter(on).length + extra;
  const nw = txt(c, ' commits', W - 26, 34, { size: 13, wt: 500, col: COL.mute, align: 'right' });
  txt(c, String(n), W - 26 - nw, 34, { size: 15, wt: 600, col: COL.ink, align: 'right' });
  c.fillStyle = COL.line; c.fillRect(20, 62, W - 40, 2);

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
  if (on('c2')) { commitNode(c, SX.c2, SY.cart, 'cart'); nodeLabel(c, SX.c2, SY.cart + 22, 'c2', 'Cart totals · merged', 'cart'); }
  if (on('s1')) { commitNode(c, SX.s1, SY.search, 'search'); nodeLabel(c, SX.s1, SY.search - 20, 's1', 'Search API', 'search'); }
  if (on('s2')) { commitNode(c, SX.s2, SY.search, 'search'); nodeLabel(c, SX.s2, SY.search - 20, 's2', 'Search box', 'search'); }
  if (on('r1')) { commitNode(c, SX.R1, SY.rel, 'release', 8); nodeLabel(c, SX.R1 + 9, SY.rel + 17, 'r1', '', 'release', 'left'); }
  // Branch tags at their tips (dimmed less than the lines, so they stay legible)
  c.globalAlpha = 1 - 0.3 * publish;
  if (fork >= 1) {
    branchTag(c, 'cart', on('c2') ? SX.c2 + 12 : on('c1') ? SX.c1 + 12 : SX.LANE + 6, SY.cart, 'cart');
    branchTag(c, 'search', on('s2') ? SX.s2 + 12 : on('s1') ? SX.s1 + 12 : SX.LANE + 6, SY.search, 'search');
  }
  if (on('r1')) branchTag(c, 'release', SX.R1 + 32, SY.rel - 25, 'release', 'center');
  c.restore();

  // conflict: red ring with a cross and the path
  if (on('conflict')) {
    c.fillStyle = RED_P; c.strokeStyle = COL.red; c.lineWidth = 2.5;
    c.beginPath(); c.arc(SX.c2, SY.ghost, 11, 0, 7); c.fill(); c.stroke();
    cross(c, SX.c2, SY.ghost, 9, RED_D, 2.6);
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

// ---- Terminals --------------------------------------------------------------------------------
const AGENTS = { A: ['laptop', 'laptop'], B: ['Linux server', 'linux-server'], C: ['cloud VM', 'cloud-vm'], D: ['Docker Sandbox', 'docker'] };
const T_SIZE = 13.5, T_LH = 18.5;
// figure-style token colours for a command
function cmdTokens(cmd) {
  const parts = cmd.match(/"[^"]*"?|\S+|\s+/g) || [];
  let word = 0;
  return parts.map((p) => {
    if (/^\s+$/.test(p)) return { t: p, col: COL.ink, wt: 500 };
    const i = word++;
    if (i === 0) return { t: p, col: COL.ink, wt: 600 };
    if (i <= 2) return { t: p, col: COL.accent, wt: 500 };
    if (p.startsWith('-')) return { t: p, col: GHOST, wt: 500 };
    if (p.startsWith('"')) return { t: p, col: DARK.cart, wt: 500 };
    return { t: p, col: COL.ink, wt: 500 };
  });
}
function jsonTokens(s) {
  return (s.match(/"[^"]*":|[^"]+|"[^"]*"?/g) || [s]).map((p) => ({ t: p, col: p.endsWith('":') ? GHOST : DARK.cart, wt: 500 }));
}
// styled runs → wrapped lines of styled chars; continuation lines get `indent` spaces
function wrapRuns(runs, cols, indent = 2) {
  const ch = [];
  for (const r of runs) for (const k of r.t) ch.push({ k, col: r.col, wt: r.wt });
  const lines = [];
  let i = 0, first = true;
  while (i < ch.length) {
    const room = first ? cols : cols - indent;
    let end = Math.min(ch.length, i + room);
    if (end < ch.length) {
      let sp = -1;
      for (let j = end - 1; j > i + room * 0.4; j--) if (ch[j] && (ch[j].k === ' ' || ch[j].k === ',' || (ch[j].k === '/' && ch[j + 1] && ch[j + 1].k !== '"'))) { sp = j; break; }
      if (sp > 0) end = sp + 1;
    }
    let line = ch.slice(i, end);
    while (line.length && line[line.length - 1].k === ' ' && end < ch.length) line = line.slice(0, -1);
    lines.push({ chars: line, indent: first ? 0 : indent });
    i = end; while (i < ch.length && ch[i].k === ' ' && !first) i++;
    first = false;
  }
  if (!lines.length) lines.push({ chars: [], indent: 0 });
  return lines;
}
export function drawTerm(c, st = {}) {
  const [W, H] = SIZES.term;
  const id = st.agent || 'A', [comp, host] = AGENTS[id] || AGENTS.A;
  const alert = (st.alert ?? 0) >= 0.5;
  base(c, W, H, { r: 14, rule: alert ? COL.red : COL.line, lw: alert ? 3.5 : 2, seed: 20 + id.charCodeAt(0) });
  label(c, `Agent ${id} · ${comp}`, 18, 22, 13);
  // terminal window
  const wx = 12, wy = 40, ww = W - 24, wh = H - 52;
  c.fillStyle = TERM_BG; rr(c, wx, wy, ww, wh, 7); c.fill();
  c.save(); rr(c, wx, wy, ww, wh, 7); c.clip(); c.fillStyle = TERM_HEAD; c.fillRect(wx, wy, ww, 22); c.restore();
  c.fillStyle = COL.line; c.fillRect(wx, wy + 22, ww, 1.2);
  c.strokeStyle = '#d9dde5'; c.lineWidth = 1.2; rr(c, wx, wy, ww, wh, 7); c.stroke();
  for (let k = 0; k < 3; k++) { c.fillStyle = '#d6d2c9'; c.beginPath(); c.arc(wx + 12 + k * 10, wy + 11, 3, 0, 7); c.fill(); }
  txt(c, `agent-${id.toLowerCase()}@${host}: ~/shop`, wx + ww / 2, wy + 11.5, { size: 11.5, wt: 500, col: GHOST, align: 'center' });
  if (alert) pill(c, 'exit 125', wx + ww - 8, wy + 11, { bg: RED_P, col: RED_D, size: 10.5, h: 15, pad: 10, r: 3, align: 'right' });
  // rows → wrapped lines, keep the last ones that fit
  const cw = width(c, 'M', 500, T_SIZE), x0 = wx + 10, cols = Math.floor((ww - 20) / cw);
  const top = wy + 22 + 6, maxLines = Math.floor((wh - 22 - 10) / T_LH);
  const lines = [];
  const rows = st.rows || [];
  rows.forEach((row, ri) => {
    let runs;
    if (row.kind === 'cmd') {
      const text = row.n === undefined ? row.text : row.text.slice(0, Math.max(0, Math.round(row.n)));
      runs = [{ t: '$ ', col: GHOST, wt: 500 }, ...cmdTokens(text)];
    } else if (row.kind === 'err') runs = [{ t: row.text, col: RED_D, wt: 600 }];
    else if (row.kind === 'note') runs = [{ t: row.text, col: COL.mute, wt: 500 }];
    else runs = /^[{[]/.test(row.text) ? jsonTokens(row.text) : [{ t: row.text, col: GREEN_D, wt: 500 }];
    const wl = wrapRuns(runs, cols, row.kind === 'cmd' ? 2 : 1);
    wl.forEach((l, k) => lines.push({ ...l, row: ri, lastOfRow: k === wl.length - 1, kind: row.kind }));
  });
  const cursor = (st.cursor ?? 0) >= 0.5;
  const lastRow = rows[rows.length - 1];
  const promptLine = cursor && (!lastRow || lastRow.kind !== 'cmd');
  if (promptLine) lines.push({ chars: [{ k: '$', col: GHOST, wt: 500 }, { k: ' ', col: GHOST, wt: 500 }], indent: 0, prompt: true, lastOfRow: true, row: rows.length });
  const shown = lines.slice(Math.max(0, lines.length - maxLines));
  shown.forEach((l, i) => {
    const y = top + T_LH * (i + 0.5);
    let x = x0 + l.indent * cw;
    // draw in runs of one style
    let j = 0;
    while (j < l.chars.length) {
      let k = j; let s = '';
      while (k < l.chars.length && l.chars[k].col === l.chars[j].col && l.chars[k].wt === l.chars[j].wt) s += l.chars[k++].k;
      txt(c, s, x + j * cw, y, { size: T_SIZE, wt: l.chars[j].wt, col: l.chars[j].col });
      j = k;
    }
    const isCursorLine = cursor && l.lastOfRow && (l.prompt || (!promptLine && l.row === rows.length - 1));
    if (isCursorLine) { c.fillStyle = COL.ink; c.globalAlpha = .8; c.fillRect(x + l.chars.length * cw + 1, y - T_SIZE * .55, cw * .85, T_SIZE * 1.1); c.globalAlpha = 1; }
  });
  const dim = cl(st.dim);
  if (dim > 0) { wash(c, W, H, dim * 0.72, 14); rule(c, W, H, COL.line, 2, 14); }
}

// ---- store.db (SQLite) ------------------------------------------------------------------------
export function drawStoreDb(c, st = {}) {
  const [W, H] = SIZES.storedb, lost = (st.lost ?? 0) >= 0.5, glow = cl(st.glow);
  clear(c);
  const F = 20; // folded corner
  const shape = () => { c.beginPath(); c.moveTo(8, 0); c.lineTo(W - F, 0); c.lineTo(W, F); c.lineTo(W, H - 8); c.arcTo(W, H, W - 8, H, 8); c.lineTo(8, H); c.arcTo(0, H, 0, H - 8, 8); c.lineTo(0, 8); c.arcTo(0, 0, 8, 0, 8); c.closePath(); };
  c.fillStyle = lost ? RED_P : COL.card; shape(); c.fill();
  c.save(); shape(); c.clip(); grain(c, W, H, 31, 200); c.restore();
  c.strokeStyle = lost ? COL.red : glow > 0 ? COL.accent : '#d5dae3'; c.lineWidth = lost ? 2.5 : 2 + glow * 2; c.save(); shape(); c.clip(); shape(); c.lineWidth *= 2; c.stroke(); c.restore();
  if (glow > 0 && !lost) { c.save(); c.globalAlpha = glow * .35; c.strokeStyle = COL.logo; c.lineWidth = 8; shape(); c.clip(); shape(); c.stroke(); c.restore(); }
  c.fillStyle = lost ? '#f6c9c5' : COL.line; c.beginPath(); c.moveTo(W - F, 0); c.lineTo(W - F, F - 3); c.arcTo(W - F, F, W - F + 3, F, 3); c.lineTo(W, F); c.closePath(); c.fill();
  const ink = lost ? RED_D : COL.ink, sub = lost ? COL.red : COL.mute;
  txt(c, 'store.db', 12, 20, { size: 15, wt: 600, col: ink });
  txt(c, 'SQLITE', 12, 39, { size: 10.5, wt: 600, col: sub, ls: 2 });
  c.fillStyle = lost ? '#f2b8b2' : COL.line; c.fillRect(12, 52, W - 24, 1.5);
  const count = st.count ?? 'C50';
  txt(c, count, 12, 76, { size: 30, wt: 700, font: SANS, col: lost ? RED_D : COL.accent, ls: -.5 });
  txt(c, 'commits', W - 12, 82, { size: 10.5, wt: 500, col: sub, align: 'right' });
}

// ---- backup bucket label ----------------------------------------------------------------------
export function drawBucket(c, st = {}) {
  const [W, H] = SIZES.bucket, name = st.name || 'MinIO';
  const col = /r2|cloudflare/i.test(name) ? COL.r2 : COL.minio;
  base(c, W, H, { r: 9, seed: name.length * 7 });
  c.fillStyle = col; rr(c, 0, 0, 8, H, [9, 0, 0, 9]); c.fill();
  txt(c, 'BACKUP', 20, 17, { size: 10, wt: 600, col: COL.mute, ls: 2 });
  const f = fit(c, name, W - 30, 700, 22, SANS, 12);
  txt(c, name, 20, 40, { size: f, wt: 700, font: SANS, col, ls: -.2 });
}

// ---- recap: LayerFS 1.0, six ideas -------------------------------------------------------------
// icons: the website's idea glyphs (layerfs-website src/components/main/page3/ideas.ts), 8×8 grid
export const IDEAS = [
  ['Ephemeral', 'Computing', '#E07A5A', 'M1 2h1v1H1zM2 3h1v1H2zM3 4h1v1H3zM2 5h1v1H2zM1 6h1v1H1zM5 6h3v1H5z'],
  ['Decentralized', 'Agents', '#2F5BB5', 'M0 0h2v2H0zM6 0h2v2H6zM0 6h2v2H0zM6 6h2v2H6zM3 3h2v2H3zM2 2h1v1H2zM5 2h1v1H5zM2 5h1v1H2zM5 5h1v1H5z'],
  ['Multiagent', 'Coordination', '#1E2533', 'M1 1h2v2H1zM5 1h2v2H5zM2 3h1v2H2zM5 3h1v2H5zM3 5h2v1H3zM3 6h2v2H3z'],
  ['Recursive', 'Filesystem', '#1F4590', 'M0 3h2v2H0zM2 3h2v1H2zM3 1h1v6H3zM4 1h2v1H4zM4 6h2v1H4zM6 0h2v2H6zM6 5h2v2H6z'],
  ['Ultra Storage', 'Optimization', '#B8502C', 'M0 1h8v1H0zM0 4h5v1H0zM0 7h2v1H0z'],
  ['Instant', 'Bootstrap', '#3E9B74', 'M3 0h2v1H3zM2 1h4v1H2zM1 2h6v4H1zM2 6h1v2H2zM5 6h1v2H5z'],
].map(([a, b, col, d]) => ({ a, b, col, path: new Path2D(d) }));
const PROMISES = [1, 4];
function sticker(c, x, y, real, flip = 1) {
  // a small tilted sticker; flip (0..1) squashes it vertically for the flip animation
  c.save(); c.translate(x, y); c.rotate(-0.12); c.scale(1, Math.max(0.05, flip));
  const s = real ? 'shipped' : 'not yet', col = real ? COL.green : COL.orange, d = real ? GREEN_D : ORANGE_D, bg = real ? GREEN_P : ORANGE_P;
  const tw = width(c, s, 600, 12.5), w = tw + (real ? 34 : 18), h = 22;
  c.fillStyle = bg; rr(c, -w / 2, -h / 2, w, h, 4); c.fill();
  c.strokeStyle = col; c.lineWidth = 1.8; rr(c, -w / 2, -h / 2, w, h, 4); c.stroke();
  txt(c, s, -w / 2 + 9, 0.5, { size: 12.5, wt: 600, col: d });
  if (real) tick(c, w / 2 - 12, 0, 10, d, 2.2);
  c.restore();
}
export function drawRecap(c, st = {}) {
  const [W, H] = SIZES.recap;
  const shown = Math.round(cl(st.shown ?? 6, 0, 6)), promise = (st.promise ?? 0) >= 0.5, real = cl(st.real);
  base(c, W, H, { r: 16, seed: 41 });
  label(c, 'LayerFS 1.0', 24, 30, 14);
  txt(c, 'Six ideas', 24, 60, { size: 24, wt: 700, font: SANS, col: COL.ink, ls: -.3 });
  txt(c, 'last release', W - 24, 31, { size: 12, wt: 500, col: COL.mute, align: 'right' });
  c.fillStyle = COL.line; c.fillRect(20, 84, W - 40, 2);
  const gx = 20, gy = 98, gap = 12, tw = (W - 40 - 2 * gap) / 3, th = (H - gy - 18 - gap) / 2;
  IDEAS.forEach((idea, i) => {
    const x = gx + (i % 3) * (tw + gap), y = gy + Math.floor(i / 3) * (th + gap);
    if (i >= shown) {
      c.save(); c.strokeStyle = '#dde2ea'; c.lineWidth = 1.5; c.setLineDash([5, 5]); rr(c, x + 1, y + 1, tw - 2, th - 2, 9); c.stroke(); c.restore();
      return;
    }
    const isP = PROMISES.includes(i);
    const dimA = promise && !isP ? lerp(0.32, 1, real) : 1;
    c.save(); c.globalAlpha = dimA;
    c.fillStyle = '#f7f8fb'; rr(c, x, y, tw, th, 9); c.fill();
    if (promise && isP) {
      c.save(); c.lineWidth = 2.5;
      if (real < 0.5) { c.strokeStyle = COL.orange; c.setLineDash([7, 5]); } else c.strokeStyle = COL.green;
      rr(c, x + 1.25, y + 1.25, tw - 2.5, th - 2.5, 9); c.stroke(); c.restore();
    } else { c.strokeStyle = COL.line; c.lineWidth = 1.5; rr(c, x + .75, y + .75, tw - 1.5, th - 1.5, 9); c.stroke(); }
    c.save(); c.translate(x + 14, y + 14); c.scale(3.6, 3.6); c.fillStyle = idea.col; c.fill(idea.path); c.restore();
    txt(c, String(i + 1).padStart(2, '0'), x + tw - 12, y + 18, { size: 11, wt: 500, col: COL.mute, align: 'right' });
    txt(c, idea.a, x + 14, y + th - 38, { size: 16, wt: 600, font: SANS, col: COL.ink, ls: -.1 });
    txt(c, idea.b, x + 14, y + th - 18, { size: 16, wt: 600, font: SANS, col: COL.ink, ls: -.1 });
    c.restore();
    if (promise && isP) sticker(c, x + tw - 44, y + 22, real >= 0.5, Math.abs(Math.cos(Math.PI * real)));
  });
}

// ---- title tent face ------------------------------------------------------------------------------
export function drawTent(c) {
  const [W, H] = SIZES.tent;
  base(c, W, H, { r: 10, seed: 51 });
  const ls = 82, size = 50, gap = 12, tot = ls + gap + wordW(c, size), x = (W - tot) / 2;
  drawLogo(c, x, (H - ls) / 2 - 2, ls);
  wordmark(c, x + ls + gap, H / 2 + 2, size);
}

// ---- the 1.0 card: 10 copies take 0.31 of one ----------------------------------------------------
export function drawQuote(c) {
  const [W, H] = SIZES.quote;
  base(c, W, H, { r: 12, seed: 61 });
  c.fillStyle = ORANGE_D; c.fillRect(18, 18, 10, 10);
  txt(c, 'LAYERFS 1.0', 36, 23.5, { size: 11, wt: 600, col: COL.ink, ls: 2 });
  txt(c, 'stored size, in copies', 18, 48, { size: 11, wt: 500, col: COL.mute });
  txt(c, '0.31×', 15, 88, { size: 46, wt: 600, col: COL.green, ls: -1 });
  const nw = width(c, '0.31×', 600, 46, MONO, -1);
  // red tilted wtf??? sticker
  const sw = width(c, 'wtf???', 600, 15) + 16;
  c.save(); c.translate(Math.min(15 + nw + 12 + sw / 2, W - 12 - sw / 2), 78); c.rotate(-0.16);
  c.fillStyle = RED_P; rr(c, -sw / 2, -13, sw, 26, 3); c.fill();
  c.strokeStyle = COL.red; c.lineWidth = 2; rr(c, -sw / 2, -13, sw, 26, 3); c.stroke();
  txt(c, 'wtf???', 0, 0.5, { size: 15, wt: 600, col: RED_D, align: 'center' });
  c.restore();
  c.fillStyle = COL.line; c.fillRect(18, 120, W - 36, 1.5);
  let x = 18; const y = 146, s = 19;
  x += txt(c, '10 copies take ', x, y, { size: s, wt: 600, font: SANS, col: COL.ink, ls: -.3 });
  x += txt(c, '0.31', x, y, { size: s, wt: 700, font: SANS, col: COL.green, ls: -.3 });
  txt(c, ' of one.', x, y, { size: s, wt: 600, font: SANS, col: COL.ink, ls: -.3 });
}

// ---- SIZE meter --------------------------------------------------------------------------------
export function drawMeter(c, st = {}) {
  const [W, H] = SIZES.meter, level = cl(st.level), col = st.col === 'green' ? COL.green : COL.orange;
  base(c, W, H, { r: 10, seed: 71 });
  txt(c, 'SIZE', W / 2 + 1, 22, { size: 13, wt: 600, col: COL.ink, align: 'center', ls: 2.5 });
  const tx = 26, ty = 40, tw = 28, th = H - ty - 16;
  c.fillStyle = COL.faint; rr(c, tx, ty, tw, th, 6); c.fill();
  if (level > 0) { const fh = Math.max(6, th * level); c.save(); rr(c, tx, ty, tw, th, 6); c.clip(); c.fillStyle = col; c.fillRect(tx, ty + th - fh, tw, fh); c.restore(); }
  c.strokeStyle = '#d5dae3'; c.lineWidth = 1.5; rr(c, tx, ty, tw, th, 6); c.stroke();
  c.fillStyle = '#c4cad6';
  for (let i = 0; i <= 8; i++) { const y = ty + 4 + (th - 8) * i / 8; c.fillRect(tx + tw + 5, y - .6, i % 4 === 0 ? 10 : 6, 1.4); }
}

// ---- benchmarks: the website's five panels, real numbers -------------------------------------------
// Source: layerfs-website src/components/benchmarks/BenchmarksPage.astro + its loaders, data
// data/bench/2.0.0 (layerfs-benchmark @ adfa4f402, LayerFS c85cef5569). See desk/BENCH-DATA.md.
const BENCH = {
  storage: [['dedupe', 6.31], ['deltas', 10.6], ['compress', 50.4], ['history', 16.9], ['compact', 14.7]], // Store as % of whole-file copy
  life: { n: ['1', '100', '1000'], sq: [31, 49.7, 51.1], pg: [107.5, 132.2, 135.2] }, // mount ms, branch-count B2
  one: [[70.4, 142.4], [67.1, 159.8], [2452, 2740.9], [2276.6, 2734.4], [73.5, 277.5], null, // big file E1–E5
    [7741.9, 9052.2], [23832.6, -1], [7688.2, 10408.5], null, // read T1–T3 (PG T2 timeout)
    [70.5, 252.5], [4643.6, 4291.9], [29560.4, 29596.8], null, // write T4–T6
    [-1, -1], null, // git T7 timeout on both
    [60.6, 193.5], [2898.1, 2690.4], [84.9, 199.3]], // dirs N1–N3
  calls: [[7.5, 71.2], [7.7, 97.7], [65.3, 926.7], [10.1, 73.1], [4.2, 76.3], null,
    [48.9, 1187.6], [202.6, 7150.1], [453.8, 773.4], [4.4, 26.5], [3.9, 64.7], [442.7, 471.4], null,
    [25.9, 183.6], [17, 136.8], [1569.6, 5637.1], [20.9, 105.2], [182.4, 250.9], [40.5, 100.5], [14.9, 89.8], [15.5, 93.6], [214.7, 1048.3], [82.8, 139.6], null,
    [15.9, 25.4], [12.5, 45.1], [7.4, 25.4], [11.3, 26.4], [-1, -1], [-1, -1]],
  tools: [
    ['fio', '421 · 335', 'MiB/s', [[421.1, 335.1], [279.5, 130.6], [46.2, 50.6], [62.5, 35.7]]],
    ['mdtest', '4,490 · 5,290', 'ops/s', [[4490, 5290], [1245640.2, 1418417.2], [7717.8, 7309.9], [4010, 6487.4], [1012009.3, 1329711.2], [5016.7, 8464.2]]],
    ['smallfile', '6,785 · 5,998', 'files/s', [[6785.1, 5997.9], [8739.7, 6416.4], [26840.2, 16440], [5054.5, 3425.9], [6277.9, 6585.2]]],
  ],
};
const BAR_B = COL.accent, BAR_G = '#c9c7c1';
function hatch(c, x, y, w, h) {
  c.save(); c.fillStyle = ORANGE_P; c.fillRect(x, y, w, h); c.strokeStyle = '#e07a5a'; c.lineWidth = 1;
  c.strokeRect(x + .5, y + .5, w - 1, h - 1);
  c.beginPath(); c.rect(x, y, w, h); c.clip(); c.beginPath();
  for (let k = -h; k < w; k += 4) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore();
}
function panel(c, x, y, w, h, title, sub) {
  c.fillStyle = '#ffffff'; rr(c, x, y, w, h, 8); c.fill();
  c.strokeStyle = COL.line; c.lineWidth = 1.5; rr(c, x, y, w, h, 8); c.stroke();
  txt(c, title, x + 10, y + 16, { size: 15, wt: 600, font: SANS, col: COL.ink, ls: -.1 });
  if (sub) txt(c, sub, x + 10, y + 32, { size: 9.5, wt: 500, col: COL.mute });
}
function head(c, x, y, big, cap, col = COL.accent) {
  const bw = txt(c, big, x, y, { size: 22, wt: 700, font: SANS, col, ls: -.4 });
  if (cap) txt(c, cap, x + bw + 6, y + 2, { size: 9.5, wt: 500, col: COL.mute });
}
// paired log-scale columns, gaps where the list has null
function pairCols(c, x, y, w, h, list, g) {
  const lo = Math.log10(2), hi = Math.log10(40000);
  const nPairs = list.filter(Boolean).length, nGaps = list.filter((p) => !p).length;
  const unit = w / (nPairs * 2.6 + nGaps * 1.4), bw = unit;
  let cx = x;
  c.fillStyle = COL.line; c.fillRect(x, y + h, w, 1.2);
  for (const p of list) {
    if (!p) { cx += unit * 1.4; continue; }
    p.forEach((v, k) => {
      const bx = cx + k * bw;
      if (v < 0) hatch(c, bx, y + h * .1, bw, h * .9 * g + .01);
      else { const bh = Math.max(1.5, (Math.log10(v) - lo) / (hi - lo) * h) * g; c.fillStyle = k ? BAR_G : BAR_B; c.fillRect(bx, y + h - bh, bw, bh); }
    });
    cx += unit * 2.6;
  }
}
function legend(c, x, y, items) {
  for (const [s, col, hatched] of items) {
    if (hatched) hatch(c, x, y - 4, 8, 8); else { c.fillStyle = col; c.fillRect(x, y - 4, 8, 8); }
    x += 12 + txt(c, s, x + 12, y, { size: 9, wt: 500, col: COL.mute }) + 10;
  }
}
export function drawBench(c, st = {}) {
  const [W, H] = SIZES.bench, bars = cl(st.bars ?? 1);
  const g = (i) => { const t = cl((bars - i * 0.1) / 0.6); return 1 - (1 - t) ** 3; };
  base(c, W, H, { r: 14, seed: 81 });
  label(c, 'Benchmarks', 20, 26, 14);
  txt(c, 'LayerFS 2.0 · layerfs-benchmark', W - 20, 27, { size: 11, wt: 500, col: COL.mute, align: 'right' });
  c.fillStyle = COL.line; c.fillRect(16, 46, W - 32, 2);
  const px = 16, top = 58, gap = 10, pw = (W - 32 - 2 * gap) / 3, ph = 148;

  // 1 Storage: Store vs whole-file copy (SQLite), cases summed per suite
  let x = px, y = top;
  panel(c, x, y, pw, ph, 'Storage', 'vs whole-file copy');
  head(c, x + 10, y + 52, '30.1×', 'smaller');
  BENCH.storage.forEach(([nm, p], i) => {
    const ry = y + 72 + i * 11.6, bx = x + 60, bw = pw - 60 - 36;
    txt(c, nm, x + 10, ry, { size: 9.5, wt: 500, col: COL.ink });
    c.fillStyle = '#e4e2dc'; c.fillRect(bx, ry + 1, bw, 4);
    c.fillStyle = BAR_B; c.fillRect(bx, ry - 4, Math.max(1.5, bw * p / 100 * g(0)), 4.5);
    txt(c, (p < 10 ? p.toFixed(1) : Math.round(p)) + '%', x + pw - 8, ry, { size: 9.5, wt: 600, col: COL.ink, align: 'right' });
  });
  legend(c, x + 10, y + ph - 9, [['Store', BAR_B], ['copy', '#e4e2dc']]);

  // 2 Lifecycle: mount time against Branch count
  x = px + pw + gap;
  panel(c, x, y, pw, ph, 'Lifecycle', 'mount vs Branch count');
  head(c, x + 10, y + 52, '≤1.6×', 'mount time');
  {
    const cx0 = x + 30, cx1 = x + pw - 40, cy0 = y + 66, cy1 = y + 112, max = 150;
    const X = (i) => cx0 + (cx1 - cx0) * i / 2, Y = (v) => cy1 - (v / max) * (cy1 - cy0);
    c.fillStyle = '#eceae4'; for (const v of [0, 50, 100, 150]) c.fillRect(cx0 - 4, Y(v), cx1 - cx0 + 8, 1);
    for (const v of [0, 100]) txt(c, String(v), cx0 - 7, Y(v), { size: 8.5, wt: 500, col: GHOST, align: 'right' });
    BENCH.life.n.forEach((s, i) => txt(c, s, X(i), cy1 + 10, { size: 8.5, wt: 500, col: COL.mute, align: 'center' }));
    const gg = g(1);
    for (const [vals, col] of [[BENCH.life.pg, '#9c9a94'], [BENCH.life.sq, BAR_B]]) {
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
      vals.forEach((v, i) => { const yy = Y(v * gg); i ? c.lineTo(X(i), yy) : c.moveTo(X(i), yy); }); c.stroke();
      vals.forEach((v, i) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(i), Y(v * gg), 2.6, 0, 7); c.fill(); c.stroke(); });
      txt(c, Math.round(vals[2]) + ' ms', X(2) + 6, Y(vals[2] * gg), { size: 9, wt: 600, col });
    }
  }
  legend(c, x + 10, y + ph - 9, [['SQLite', BAR_B], ['PostgreSQL', BAR_G]]);

  // 3 One-shot: mount + exec + commit + unmount totals
  x = px + 2 * (pw + gap);
  panel(c, x, y, pw, ph, 'One-shot', 'mount → exec → commit');
  head(c, x + 10, y + 52, '1.15×', 'less time');
  pairCols(c, x + 10, y + 68, pw - 20, 52, BENCH.one, g(2));
  legend(c, x + 10, y + ph - 9, [['SQLite', BAR_B], ['PG', BAR_G], ['timeout', 0, 1]]);

  // 4 Store calls: no mount
  const y2 = top + ph + gap, ph2 = H - y2 - 14, w4 = 186;
  x = px;
  panel(c, x, y2, w4, ph2, 'Store calls', 'direct calls, no mount');
  head(c, x + 10, y2 + 52, '4.51×', 'less time');
  pairCols(c, x + 10, y2 + 68, w4 - 20, 40, BENCH.calls, g(3));
  legend(c, x + 10, y2 + ph2 - 9, [['SQLite', BAR_B], ['PostgreSQL', BAR_G]]);

  // 5 Standard tools: fio, mdtest, smallfile rates (higher is better)
  x = px + w4 + gap; const w5 = W - 16 - x;
  panel(c, x, y2, w5, ph2, 'Standard tools', 'rates, higher is better');
  txt(c, 'SQLite · PostgreSQL', x + w5 - 10, y2 + 16, { size: 9, wt: 500, col: COL.mute, align: 'right' });
  BENCH.tools.forEach(([tool, nums, unit, cases], i) => {
    const ry = y2 + 47 + i * 24;
    c.fillStyle = '#eceae4'; if (i) c.fillRect(x + 10, ry - 12, w5 - 20, 1);
    txt(c, tool, x + 10, ry + 1, { size: 10.5, wt: 600, col: COL.ink });
    txt(c, nums, x + 76, ry - 2, { size: 10, wt: 600, col: COL.ink });
    txt(c, unit, x + 76, ry + 8, { size: 8, wt: 500, col: GHOST });
    const bx = x + 166, bw = x + w5 - 10 - bx, unitW = bw / (cases.length * 3);
    cases.forEach(([a, b], k) => {
      const m = Math.max(a, b), gg = g(4), hh = 17;
      const cx = bx + k * unitW * 3;
      c.fillStyle = BAR_B; const ha = hh * a / m * gg; c.fillRect(cx, ry + 8 - ha, unitW, ha);
      c.fillStyle = BAR_G; const hb = hh * b / m * gg; c.fillRect(cx + unitW, ry + 8 - hb, unitW, hb);
    });
  });
  txt(c, 'SQLite leads on 8 of 15 rates', x + 10, y2 + ph2 - 9, { size: 9, wt: 500, col: COL.mute });
}

// ---- layerfs.ai/benchmarks stamp (ink only, transparent paper) -------------------------------------
export function drawStamp(c) {
  const [W, H] = SIZES.stamp, ink = COL.deep;
  clear(c);
  c.save(); c.translate(W / 2, H / 2); c.rotate(-0.035); c.translate(-W / 2, -H / 2);
  c.strokeStyle = ink; c.lineWidth = 3.5; rr(c, 4, 4, W - 8, H - 8, 10); c.stroke();
  c.lineWidth = 1.5; rr(c, 10, 10, W - 20, H - 20, 6); c.stroke();
  const f = fit(c, 'layerfs.ai/benchmarks', W - 52, 600, 24, MONO, 12);
  txt(c, 'layerfs.ai/benchmarks', W / 2, H / 2 + 1, { size: f, wt: 600, col: ink, align: 'center' });
  c.restore();
  // worn ink: deterministic small voids
  c.save(); c.globalCompositeOperation = 'destination-out';
  let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { c.globalAlpha = .25 + rnd() * .5; c.beginPath(); c.arc(rnd() * W, rnd() * H, .4 + rnd() * 1.2, 0, 7); c.fill(); }
  c.restore();
}

// ---- end card ---------------------------------------------------------------------------------------
export const END_ITEMS = 19;
function chip(c, s, x, y, o = {}) {
  return pill(c, s, x, y, { size: o.size || 13, h: o.h || 26, pad: o.pad || 18, r: 4, bg: o.bg || '#fff', col: o.col || COL.ink, stroke: o.stroke, lw: 1.5, wt: o.wt || 600, font: o.font || MONO, ls: o.ls || 0, align: o.align });
}
function chipW(c, s, o = {}) { return width(c, s, o.wt || 600, o.size || 13, o.font || MONO, o.ls || 0) + (o.pad || 18); }
export function drawEnd(c, st = {}) {
  const [W, H] = SIZES.end, n = Math.round(cl(st.n ?? END_ITEMS, 0, END_ITEMS));
  const has = (k) => n >= k;
  base(c, W, H, { r: 18, seed: 91 });
  // 1–2 logo, wordmark, badge
  const ls = 84, ws = 66, gap = 14, bw = 168, bgap = 18;
  const tot = ls + gap + wordW(c, ws) + bgap + bw, x0 = (W - tot) / 2, ty = 66;
  if (has(1)) { drawLogo(c, x0, ty - ls / 2 - 4, ls); wordmark(c, x0 + ls + gap, ty + 2, ws); }
  if (has(2)) {
    const bx = x0 + ls + gap + wordW(c, ws) + bgap, by = ty - 34;
    c.fillStyle = COL.green; rr(c, bx, by, bw, 68, 8); c.fill();
    c.strokeStyle = '#2f8a63'; c.lineWidth = 2; rr(c, bx + 4, by + 4, bw - 8, 60, 5); c.stroke();
    txt(c, 'v2.0', bx + bw / 2, by + 28, { size: 36, wt: 700, font: SANS, col: '#fff', align: 'center', ls: -.5 });
    txt(c, 'OFFICIAL RELEASE', bx + bw / 2, by + 54, { size: 10.5, wt: 600, col: '#fff', align: 'center', ls: 2 });
  }
  // 3 tagline
  if (has(3)) {
    const s = 27, a = 'Ephemeral Workspaces. ', b = 'Durable Shared History.';
    const wa = width(c, a, 600, s, SANS, -.4), wb = width(c, b, 600, s, SANS, -.4), x = (W - wa - wb) / 2;
    txt(c, a, x, 136, { size: s, wt: 600, font: SANS, col: COL.ink, ls: -.4 });
    txt(c, b, x + wa, 136, { size: s, wt: 600, font: SANS, col: COL.accent, ls: -.4 });
  }
  if (has(4)) { c.fillStyle = COL.line; c.fillRect(30, 164, W - 60, 2); }
  // 4–15 three columns: stores, sandboxes, backups
  const colX = [44, 300, 552], ly = 186, r1 = 216, r2 = 248;
  const head = (s, x) => label(c, s, x, ly, 12);
  if (has(4)) head('Stores', colX[0]);
  if (has(5)) chip(c, 'SQLite · local', colX[0], r1, { stroke: '#d5dae3' });
  if (has(6)) chip(c, 'PostgreSQL · distributed', colX[0], r2, { stroke: '#d5dae3' });
  if (has(7)) head('Sandboxes', colX[1]);
  const sb = [['Docker', 0, 0], ['macOS', 0, 1], ['Linux', 0, 2], ['Apple container', 1, 0], ['Lima', 1, 1]];
  const rowX = [colX[1], colX[1]];
  sb.forEach(([s, row], i) => {
    const w = chipW(c, s);
    if (has(8 + i)) chip(c, s, rowX[row], row ? r2 : r1, { stroke: '#d5dae3' });
    rowX[row] += w + 8;
  });
  if (has(13)) head('Backups', colX[2]);
  if (has(14)) chip(c, 'MinIO', colX[2], r1, { stroke: COL.minio, col: COL.minio, font: SANS, size: 14.5, wt: 700 });
  if (has(15)) chip(c, 'Cloudflare R2', colX[2], r2, { stroke: COL.r2, col: COL.r2, font: SANS, size: 14.5, wt: 700 });
  if (has(16)) {
    c.fillStyle = COL.line; c.fillRect(30, 280, W - 60, 2);
    const s = 19, t = 'LayerFS × DeepSeek Harness', tw = width(c, t, 600, s, SANS), lw = 24, x = (W - lw - 10 - tw) / 2;
    drawLogo(c, x, 302 - lw / 2 - 1, lw);
    txt(c, t, x + lw + 10, 303, { size: s, wt: 600, font: SANS, col: COL.ink });
  }
  if (has(17)) {
    const o = { bg: BLUE_P, col: COL.deep, ls: 1.5, size: 13 };
    const w1 = chipW(c, 'OPEN SOURCE', o), w2 = chipW(c, 'MIT', o), x = (W - w1 - 10 - w2) / 2;
    chip(c, 'OPEN SOURCE', x, 340, o); chip(c, 'MIT', x + w1 + 10, 340, o);
  }
  {
    const o1 = { bg: COL.accent, col: '#fff', ls: 1.5, size: 13, h: 30, pad: 26 }, o2 = { stroke: '#d5dae3', size: 13, h: 30, pad: 22, wt: 500 };
    const g1 = 'LAYERFS.AI', g2 = 'github.com/Ephemeral-AI-Lab/layerfs';
    const w1 = chipW(c, g1, o1), w2 = chipW(c, g2, o2), x = (W - w1 - 14 - w2) / 2;
    if (has(18)) chip(c, g1, x, 382, o1);
    if (has(19)) chip(c, g2, x + w1 + 14, 382, o2);
  }
}

// ---- Sandbox tray tab and Workspace tile ---------------------------------------------------------------
export function drawTrayTab(c, st = {}) {
  const [W, H] = SIZES.trayTab, name = st.name || 'dev', be = st.backend || 'Docker';
  base(c, W, H, { r: 6, seed: name.length * 3 + be.length, rule: '#d5dae3', lw: 1.5 });
  const one = `${name} · ${be}`;
  if (width(c, one, 600, 13.5) <= W - 16) {
    const a = txt(c, name, (W - width(c, one, 600, 13.5)) / 2, H / 2, { size: 13.5, wt: 600, col: COL.ink });
    txt(c, ' · ' + be, (W - width(c, one, 600, 13.5)) / 2 + a, H / 2, { size: 13.5, wt: 600, col: COL.accent });
  } else {
    // two lines: name over backend
    const f = Math.min(12, fit(c, be, W - 16, 600, 12, MONO, 8));
    txt(c, name, W / 2, 11, { size: 11, wt: 600, col: COL.ink, align: 'center' });
    txt(c, be, W / 2, 25.5, { size: f, wt: 600, col: COL.accent, align: 'center' });
  }
}
export function drawWsTile(c, st = {}) {
  const [W, H] = SIZES.wsTile, name = st.name || 'dev:cart', br = st.branch === 'search' ? 'search' : 'cart';
  const alert = (st.alert ?? 0) >= 0.5, col = alert ? COL.red : COL[br], dk = alert ? RED_D : DARK[br];
  clear(c);
  c.fillStyle = alert ? RED_P : '#fff'; rr(c, 0, 0, W, H, 5); c.fill();
  c.strokeStyle = col; c.lineWidth = 2.5; rr(c, 1.25, 1.25, W - 2.5, H - 2.5, 4); c.stroke();
  folder(c, 6, H / 2 - 5, 9.5, col);
  const f = fit(c, name, W - 27, 600, 12, MONO, 7, -0.3);
  txt(c, name, 22, H / 2 + .5, { size: f, wt: 600, col: dk, ls: -0.3 });
}
