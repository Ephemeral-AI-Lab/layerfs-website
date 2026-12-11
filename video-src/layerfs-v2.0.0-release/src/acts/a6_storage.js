// Act 6: storage, compaction (story 73.6–93.5; lifts in from clean paper at 73.6; the coordinator slides it out left
// into act 6b "A real case" at 93.5–94.4). 1.0 storage was already strong; 2.0 doubles down with compaction. An
// illustrative LayerFS history tree grows busy while the Store size meter stays low and green (shared layers). Branches
// are dropped (`layerfs branch remove …`) and a file is removed; in 1.0 the dropped parts stay as grey dead bytes
// ("still stored"), each adding a grey hatched band on top of the meter's green fill. On the 86 hit the
// `layerfs store compact` press comes down on the tree: everything no Branch reaches crumbles away and the band is
// squeezed out; live history packs a little lower. Then the clean tree keeps growing on main while the meter stays low.
import { W, H, COL, txt, rr, seg, eo, ei, eio, clamp, lerp, hash, TAU, sprite, popS, card, pill, route, ring, typed, ev } from '../kit.js';
import { drawMeter, SIZES } from '../art.js';

// ---- layout ----------------------------------------------------------------------------------------------
const PLATE = [230, 960, 300, 56];                      // beat 2/3: the Store plate under the meter
const METER = { x: 330, y: 700, s: 2 };                 // Store size meter, left of the tree (x 250–410, y 480–920)
const CHUNK = [COL.accent, COL.cart, COL.search, COL.release, COL.orange, COL.logo, COL.minio, COL.green];
const GHOST = '#bdb8ae', GHOST_D = '#9d978c';

// the history tree (screen px). main runs along MY; branches fork off it with a curve, run along a lane, maybe merge back.
const MY = 720, MX0 = 720, MX1 = 1500, MX2 = 1790;      // main from MX0; to MX1 first, to MX2 in the last beat
const NODES = Array.from({ length: 18 }, (_, k) => 745 + k * 60);  // square layer nodes on main (L1…L18)
const NODES_FIRST = 13;                                  // L1–L13 by 79.1; L14–L18 arrive 90.4–92.8
const BR = [
  // name, colour, fork x, lane y, commit xs, merge x (null = open), draw start, drop time (null = live)
  { name: 'cart', col: COL.cart, fork: 805, lane: 590, cm: [905, 985, 1065], merge: 1145, t0: 75.6 },
  { name: 'search', col: COL.search, fork: 865, lane: 850, cm: [965, 1045], merge: null, t0: 76.3 },
  { name: 'exp-a', col: '#d07aa0', fork: 1225, lane: 470, cm: [1325, 1405, 1485, 1565], merge: null, t0: 77.0, drop: 81.2 },
  { name: 'old-ui', col: '#5f9fd6', fork: 1165, lane: 960, cm: [1265, 1345, 1425], merge: null, t0: 77.7, drop: 82.6 },
  { name: 'release', col: COL.release, fork: 1405, lane: 590, cm: [1505, 1585], merge: null, t0: 78.7 },
];
const FILES = { node: 7, x: 1300, y: 785, w: 250, rows: ['src/app.ts', 'src/cart.ts', 'assets/demo.mp4', 'README.md'], dead: 2, t0: 79.5, rm: 83.6 };

// ---- times -------------------------------------------------------------------------------------------------
const T_PLATE = 74.45, T_METER = 74.6, T_MAIN = [74.7, 75.9], T_CLIMB = [74.8, 80.5];
const DROP = { tag: [.5, .8], ghost: [.6, 1.0], still: 1.1 }, RM = { strike: [.3, .5], ghost: [.5, .8], still: 1.0 };
const T_TENSE = [84.6, 85.9], T_DOWN = 85.68, T_PRESS = 86.0, T_LIFT = [87.2, 87.55], T_GROW = [90.4, 92.8];
const PLATE_Y = 438;                                     // the press stops just above the tree's top lane

const nodeT = k => k > 8 && k < NODES_FIRST ? 77.3 + (k - 9) * .6 : k < NODES_FIRST ? T_MAIN[0] + (NODES[k] - MX0) / (NODES[8] + 30 - MX0) * (T_MAIN[1] - T_MAIN[0]) : T_GROW[0] + (k - NODES_FIRST) * .6;

// ---- small drawings ---------------------------------------------------------------------------------------
function storePanel(c, r, o = {}) {
  const [x, y, w, h] = r;
  c.save();
  c.shadowColor = 'rgba(47,91,181,.18)'; c.shadowBlur = 24; c.shadowOffsetY = 6;
  c.fillStyle = '#e8eef9'; c.fillRect(x, y, w, h); c.shadowColor = 'transparent';
  c.strokeStyle = COL.accent; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  const f = o.f || 26;
  if (o.row) { // plate: label left, counter right, one row
    txt(c, 'Store', x + 20, y + h / 2, { size: f, wt: 600, col: COL.accent });
    if (o.count) txt(c, o.count, x + w - 20, y + h / 2, { size: f, wt: 600, col: COL.accent, align: 'right' });
  } else {
    txt(c, 'Store', x + 20, y + 20 + f * .5, { size: f, wt: 600, col: COL.accent });
    if (o.count) txt(c, o.count, x + 20, y + 20 + f * 1.75, { size: f * .8, wt: 500, col: COL.accent });
  }
  if (o.chunks) { // the deduplicated chunks: 4 of one copy's 12
    const ca = o.chunkA ?? 1;
    for (let k = 0; k < o.chunks; k++) {
      const s = 40 * (o.chunkS ? o.chunkS(k) : 1), cx = x + 50 + k * 62, cy = y + h - 62;
      c.globalAlpha = ca; c.fillStyle = CHUNK[[0, 1, 2, 3][k]]; c.fillRect(cx - s / 2 + 20, cy - s / 2 + 20, s, s);
    }
    c.globalAlpha = 1;
  }
  c.restore();
}
function mix(a, b, u) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); u = clamp(u); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; }
function bez(p0, p1, p2, p3, n = 16) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; }
function polyLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
function partial(c, p, f) {
  f = clamp(f); if (f <= 0) return; let left = polyLen(p) * f; c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length && left > 0; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= left) { c.lineTo(p[i][0], p[i][1]); left -= d; } else { const k = left / d; c.lineTo(lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)); left = 0; } }
  c.stroke();
}
function sample(p, step) { const o = []; let acc = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); while (acc <= d) { const k = acc / d; o.push([lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]); acc += step; } acc -= d; } return o; }
function hatch(c, x, y, w, h, col = 'rgba(120,112,100,.5)') { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = col; c.lineWidth = 1.3; c.beginPath(); for (let k = -h; k < w; k += 6) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore(); }

// ---- tree geometry ---------------------------------------------------------------------------------------------
for (const b of BR) {
  const last = b.cm[b.cm.length - 1];
  b.path = [...bez([b.fork, MY], [b.fork + 45, MY], [b.fork + 55, b.lane], [b.fork + 100, b.lane]), ...(b.merge ? bez([b.merge - 100, b.lane], [b.merge - 55, b.lane], [b.merge - 45, MY], [b.merge, MY]) : [[last, b.lane]])];
  b.end = b.merge || last;
  b.d = .6;
  b.ct = b.cm.map(x => b.t0 + b.d * (x - b.fork) / (b.end - b.fork));
  b.tag = b.merge ? [b.cm[1], b.lane - 30, 'center'] : [last + 20, b.lane, 'left'];
  b.ghost = b.drop ? sample(b.path.slice(1), 13) : [];
}
function mainEnd(t) {
  let e = lerp(MX0, NODES[8] + 30, eio(seg(t, T_MAIN[0], T_MAIN[1])));
  for (let k = 9; k < NODES.length; k++) e = lerp(e, NODES[k] + 30, eo(seg(t, nodeT(k) - .25, nodeT(k))));
  return e;
}
const dropG = (b, t) => b.drop ? seg(t, b.drop + DROP.ghost[0], b.drop + DROP.ghost[1]) : 0;
const crumbled = t => t >= T_PRESS;
function shiver(t, k) { const w = seg(t, T_TENSE[0], T_TENSE[0] + .5) * (t < T_PRESS ? 1 : 0); return w ? [Math.sin(t * 47 + k * 3) * 1.4 * w, Math.cos(t * 39 + k * 5) * 1.2 * w] : [0, 0]; }

function stillStored(c, x, y, t, t0, k, align = 'left') {
  const a = popS(t, t0, .35) * (1 - seg(t, T_PRESS, T_PRESS + .2)); if (a <= 0) return;
  const pulse = t > T_TENSE[0] && t < T_PRESS ? 1 + .06 * Math.max(0, Math.sin((t - T_TENSE[0]) * Math.PI * 4 + k)) : 1;
  c.save(); c.translate(x, y); c.scale(a * pulse, a * pulse); pill(c, 'still stored', 0, 0, { size: 15, bg: COL.orange, align }); c.restore();
}
function cmdPill(c, s, x, y, t, t0) {
  const a = seg(t, t0 - .05, t0) * (1 - seg(t, t0 + 2.0, t0 + 2.4)) * (1 - seg(t, T_PRESS, T_PRESS + .2)); if (a <= 0) return;
  const shown = typed(s, t, t0, 60); if (!shown) return;
  pill(c, '$ ' + shown, x, y, { size: 15, bg: COL.ink, col: '#dde2ec', a, r: 4 });
}

function drawBranch(c, b, t, k) {
  if (t < b.t0) return;
  const g = dropG(b, t); if (g > 0 && crumbled(t)) return;
  const [jx, jy] = g > 0 ? shiver(t, k) : [0, 0];
  c.save(); c.translate(jx, jy);
  const col = mix(b.col, GHOST, g);
  c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  if (g > .3) c.setLineDash([9, 7]);
  partial(c, b.path, seg(t, b.t0, b.t0 + b.d)); c.setLineDash([]);
  b.cm.forEach((x, i) => {
    const s = popS(t, b.ct[i], .3); if (s <= 0) return;
    c.save(); c.translate(x, b.lane); c.scale(s, s);
    c.fillStyle = g > .5 ? '#f1efea' : '#fff'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill();
    if (g > .5) { c.save(); c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.clip(); hatch(c, -10, -10, 20, 20); c.restore(); }
    c.strokeStyle = g > .5 ? GHOST_D : col; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.stroke(); c.restore();
  });
  // tag: pops on when the branch is drawn; a dropped branch's tag pops off and flies up
  const ta = popS(t, b.t0 + b.d, .3); let ts = ta, ty = 0;
  if (b.drop) { const u = seg(t, b.drop + DROP.tag[0], b.drop + DROP.tag[1]); ts *= 1 - u; ty = -eo(u) * 40; }
  if (ts > 0) { c.save(); c.translate(b.tag[0], b.tag[1] + ty); c.scale(ts, ts); pill(c, b.name, 0, 0, { size: 16, bg: b.col, align: b.tag[2] }); c.restore(); }
  c.restore();
  if (b.drop) {
    const up = b.lane < MY, cy = up ? b.lane - 42 : b.lane + 42;
    cmdPill(c, `layerfs branch remove ${b.name}`, b.fork + 90, cy, t, b.drop);
    stillStored(c, b.tag[0], b.lane, t, b.drop + DROP.still, k);
  }
}
function drawMain(c, t) {
  const e = mainEnd(t); if (e <= MX0) return;
  c.strokeStyle = COL.main; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(MX0, MY); c.lineTo(e, MY); c.stroke();
  const tp = popS(t, T_MAIN[0], .3); if (tp > 0) { c.save(); c.translate(MX0 - 14, MY); c.scale(tp, tp); pill(c, 'main', 0, 0, { size: 16, bg: COL.main, align: 'right' }); c.restore(); }
  NODES.forEach((x, k) => {
    const s = popS(t, nodeT(k), .3); if (s <= 0) return;
    const fresh = k >= NODES_FIRST ? Math.exp(-(t - nodeT(k)) * 3) : 0;
    c.save(); c.translate(x, MY); c.scale(s, s);
    if (fresh > .02) { c.fillStyle = `rgba(63,165,122,${.35 * fresh})`; c.fillRect(-16, -16, 32, 32); }
    c.fillStyle = COL.main; c.fillRect(-9, -9, 18, 18); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-5, -5, 10, 10); c.restore();
  });
}
// the file list on layer L10: one file is removed; in 1.0 its chunks stay
const FROW = 27, FHEAD = 34;
function fileCard(t) { const collapse = eo(seg(t, T_PRESS + .15, T_PRESS + .45)); return { h: FHEAD + FROW * (FILES.rows.length - collapse) + 10, collapse }; }
function drawFiles(c, t) {
  const s = popS(t, FILES.t0, .35); if (s <= 0) return;
  const { x, y, w } = FILES, { h, collapse } = fileCard(t), nx = NODES[FILES.node + 2];
  route(c, [nx, MY + 14], [x + 24, y], seg(t, FILES.t0 - .2, FILES.t0 + .1), { col: COL.main, gap: 11, r: 2.4, a: .7 });
  c.save(); c.translate(x, y); c.scale(s, s);
  c.shadowColor = 'rgba(27,34,51,.09)'; c.shadowBlur = 20; c.shadowOffsetY = 6; c.fillStyle = '#fdfcfa'; c.fillRect(0, 0, w, h); c.shadowColor = 'transparent';
  c.strokeStyle = '#e4e1db'; c.lineWidth = 1.5; c.strokeRect(.75, .75, w - 1.5, h - 1.5);
  c.fillStyle = '#f4f2ee'; c.fillRect(1.5, 1.5, w - 3, FHEAD - 4);
  txt(c, 'L10 · files', 14, FHEAD / 2, { size: 14, wt: 600, col: COL.ink });
  const g = seg(t, FILES.rm + RM.ghost[0], FILES.rm + RM.ghost[1]), strike = seg(t, FILES.rm + RM.strike[0], FILES.rm + RM.strike[1]), gone = crumbled(t);
  const NCH = [1, 1, 3, 1];
  FILES.rows.forEach((name, i) => {
    const dead = i === FILES.dead; if (dead && gone) return;
    const ry = FHEAD + 4 + FROW * (i - (i > FILES.dead ? collapse : 0)) + FROW / 2;
    const ink = dead ? mix(COL.ink, GHOST_D, g) : COL.ink;
    txt(c, name, 14, ry, { size: 14, wt: 500, col: ink });
    for (let q = 0; q < NCH[i]; q++) {
      const qx = w - 22 - q * 17, qy = ry - 6;
      if (dead && g > .5) { c.fillStyle = '#f1efea'; c.fillRect(qx, qy, 12, 12); hatch(c, qx, qy, 12, 12); c.strokeStyle = COL.orange; c.lineWidth = 1.5; c.setLineDash([3, 2]); c.strokeRect(qx, qy, 12, 12); c.setLineDash([]); }
      else { c.fillStyle = [COL.accent, COL.logo, COL.deep][(i + q) % 3]; c.fillRect(qx, qy, 12, 12); }
    }
    if (dead && strike > 0) { c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(10, ry + 1); c.lineTo(10 + (w * .62) * strike, ry + 1); c.stroke(); }
  });
  c.restore();
  cmdPill(c, 'rm assets/demo.mp4 && layerfs commit', x, y - 26, t, FILES.rm);
  stillStored(c, x + w + 12, y + FHEAD + 4 + FROW * 2.5, t, FILES.rm + RM.still, 9);
}
// everything no Branch reaches crumbles: ghost branch paths and rings, the removed file's chunks and row
const PIECES = (() => {
  const P = [];
  for (const b of BR) if (b.drop) {
    for (const [x, y] of b.ghost) P.push({ x, y, s: 7, col: GHOST });
    for (const x of b.cm) for (let q = 0; q < 4; q++) P.push({ x: x + (q % 2 ? 5 : -5), y: b.lane + (q > 1 ? 5 : -5), s: 9, col: q % 2 ? '#f1efea' : GHOST_D });
  }
  const ry = FILES.y + FHEAD + 4 + FROW * 2.5;
  for (let q = 0; q < 3; q++) P.push({ x: FILES.x + FILES.w - 16 - q * 17, y: ry, s: 12, col: '#e8b59b' });
  for (let q = 0; q < 9; q++) P.push({ x: FILES.x + 18 + q * 15, y: ry, s: 6, col: GHOST_D });
  P.forEach((p, k) => { p.vx = (hash(k * 3.3) - .5) * 260; p.vy = -(40 + hash(k * 7.1) * 220); p.dl = hash(k * 1.7) * .12; p.r = (hash(k * 9.1) - .5) * 14; });
  return P;
})();
function drawDebris(c, t) {
  const d = t - T_PRESS; if (d < 0 || d > 1.7) return;
  for (const p of PIECES) {
    const dd = d - p.dl; if (dd < 0) { c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); continue; }
    const x = p.x + p.vx * dd, y = p.y + p.vy * dd + 1900 * dd * dd / 2; if (y > 1120) continue;
    c.save(); c.globalAlpha = 1 - seg(dd, 1.0, 1.5); c.translate(x, y); c.rotate(dd * p.r);
    c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); c.restore();
  }
}
function plateBottom(t) {
  if (t < T_DOWN || t > T_LIFT[1]) return null;
  if (t < T_PRESS) return lerp(-80, PLATE_Y, ei(seg(t, T_DOWN, T_PRESS)));
  const d = t - T_PRESS, kick = d < .3 ? -Math.sin(Math.PI * d / .3) * 10 : 0;
  return lerp(PLATE_Y + kick, -120, ei(seg(t, T_LIFT[0], T_LIFT[1])));
}
function drawPress(c, t) {
  const yb = plateBottom(t); if (yb == null) return;
  const x0 = 720, x1 = 1820, cx = (x0 + x1) / 2, ph = 44, y = yb - ph;
  c.save();
  c.fillStyle = '#3a4357'; c.fillRect(cx - 14, -20, 28, y + 20); c.fillStyle = '#5a6479'; c.fillRect(cx - 14, -20, 6, y + 20);
  c.shadowColor = 'rgba(27,34,51,.25)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = COL.ink; c.fillRect(x0, y, x1 - x0, ph); c.shadowColor = 'transparent';
  c.fillStyle = COL.accent; c.fillRect(x0, y + ph - 7, x1 - x0, 7);
  txt(c, 'layerfs store compact', cx, y + ph / 2 - 3, { size: 19, wt: 600, col: '#dde2ec', align: 'center', ls: 1 });
  c.restore();
  // shock lines under the plate at impact
  const u = seg(t, T_PRESS, T_PRESS + .35);
  if (u > 0 && u < 1) { c.save(); c.globalAlpha = (1 - u) * .6; c.strokeStyle = COL.accent; c.lineWidth = 3; for (let k = 0; k < 9; k++) { const x = x0 + 60 + k * 122, l = 18 + 30 * eo(u); c.beginPath(); c.moveTo(x, PLATE_Y + 8 + 20 * eo(u)); c.lineTo(x, PLATE_Y + 8 + 20 * eo(u) + l); c.stroke(); } c.restore(); }
}

// the meter: live history is green and stays low (1.0 already shares every layer); each removal leaves a grey hatched
// "dead bytes" band on top of it; the press squeezes out only the band and packs live history a little lower too
const LIVE = [.08, .18, .15];                            // start, after the tree grows, after compaction
const DEAD = () => [...BR.filter(b => b.drop).map(b => b.drop + DROP.still), FILES.rm + RM.still];  // band times
const DEAD_EACH = .04;
function liveLevel(t) {
  if (t < T_PRESS) return lerp(LIVE[0], LIVE[1], eio(seg(t, T_CLIMB[0], T_CLIMB[1])));
  return lerp(LIVE[1], LIVE[2], eo(seg(t, T_PRESS + .1, T_PRESS + .5))) + .03 * seg(t, T_GROW[0], T_GROW[1]);
}
function deadLevel(t) {
  if (t >= T_PRESS + .3) return 0;
  const d = DEAD().reduce((s, t0) => s + DEAD_EACH * eo(seg(t, t0, t0 + .3)), 0);
  return d * (1 - ei(seg(t, T_PRESS, T_PRESS + .3)));
}
function drawMeterAt(c, t) {
  const pin = popS(t, T_METER, .4); if (pin <= 0) return;
  const live = Math.round(liveLevel(t) * 200) / 200, dead = deadLevel(t);
  card(c, drawMeter, { level: live, col: 'green' }, SIZES.meter, METER.x, METER.y, METER.s * pin, { k: 3, key: 'meter6' });
  if (pin < .99) return;
  const S = METER.s, L = (lx, ly) => [METER.x + (lx - 40) * S, METER.y + (ly - 110) * S];
  const [x0, yT] = L(26, 40), [, yB] = L(26, 204), th = yB - yT, yLive = yB - th * live, lx = METER.x + 100;
  // dead-bytes band: grey, hatched, on top of the live fill; a gentle shiver before the press
  if (dead > .001) {
    const jx = t > T_TENSE[0] && t < T_PRESS ? Math.sin(t * 43) * 1.2 * seg(t, T_TENSE[0], T_TENSE[0] + .4) : 0;
    const bh = th * dead;
    c.save(); rr(c, x0, yT, 28 * S, th, 6 * S); c.clip(); c.translate(jx, 0);
    c.fillStyle = '#e4e1da'; c.fillRect(x0, yLive - bh, 28 * S, bh); hatch(c, x0, yLive - bh, 28 * S, bh, 'rgba(120,112,100,.6)');
    c.fillStyle = GHOST_D; c.fillRect(x0, yLive - 1.5, 28 * S, 3); c.restore();
    const la = popS(t, DEAD()[0] + .15, .35);
    if (la > 0) { c.save(); c.translate(lx, yLive - bh / 2); c.scale(la, la); pill(c, 'dead bytes', 0, 0, { size: 15, bg: GHOST_D }); c.restore(); }
  }
  // "shared layers": the live fill's note while the tree grows (it stays with the green fill)
  const sa = seg(t, T_MAIN[1], T_MAIN[1] + .4) * (1 - seg(t, T_PRESS, T_PRESS + .2));
  if (sa > 0) { c.save(); c.globalAlpha = sa; txt(c, 'live history', lx, yLive + 22, { size: 15, wt: 600, col: COL.green }); c.restore(); }
  const tot = live + dead, col = dead > .005 ? COL.orange : COL.green;
  txt(c, Math.round(tot * 100) + '%', lx, 520, { size: 34, wt: 600, col });
  txt(c, 'Store size', lx, 556, { size: 16, wt: 500, col: COL.mute });
  const ok = popS(t, T_PRESS + .45, .35);
  if (ok > 0) { c.save(); c.translate(lx, 600); c.scale(ok, ok); pill(c, 'dead bytes reclaimed ✓', 0, 0, { size: 16, bg: COL.green }); c.restore(); }
}
export function draw(c, t) {
  const d = t - T_PRESS, shake = d > 0 && d < .45 ? 7 * Math.exp(-d * 12) * Math.sin(d * 70) : 0;
  c.save(); c.translate(0, shake);
  const pp = popS(t, T_PLATE, .35);
  if (pp > 0) { c.save(); c.translate(PLATE[0] + PLATE[2] / 2, PLATE[1] + PLATE[3] / 2); c.scale(pp, pp); c.translate(-(PLATE[0] + PLATE[2] / 2), -(PLATE[1] + PLATE[3] / 2)); storePanel(c, PLATE, { f: 22, row: true }); c.restore(); }
  drawMeterAt(c, t);
  // the tree; it squashes a little under the press
  const bump = d > 0 && d < .35 ? Math.sin(Math.PI * d / .35) * Math.exp(-d * 4) : 0;
  c.save(); c.translate(0, 1000); c.scale(1, 1 - .05 * bump); c.translate(0, -1000);
  BR.forEach((b, k) => drawBranch(c, b, t, k));
  drawMain(c, t);
  drawFiles(c, t);
  drawDebris(c, t);
  c.restore();
  drawPress(c, t);
  c.restore();
}

export function events(E) {
  ev(E, T_PLATE, 'pop', PLATE[0] + 150, { k: 0, v: .5 });
  ev(E, T_METER, 'pop', METER.x, { k: 1, v: .5 });
  ev(E, T_MAIN[0], 'route', 1000, { d: 1.0, n: 9, v: .45 });
  let k = 0;
  NODES.forEach((x, i) => { if (i > 8 && i < NODES_FIRST) ev(E, nodeT(i), 'stack', x, { k: k++ % 12, v: .35 }); });
  BR.forEach(b => { ev(E, b.t0, 'route', b.fork, { d: b.d, n: 6, v: .4 }); b.ct.forEach((ct, i) => ev(E, ct, 'pop', b.cm[i], { k: 2 + i, v: .25 })); });
  ev(E, FILES.t0, 'pop', FILES.x, { k: 5, v: .45 });
  for (const b of BR) if (b.drop) { ev(E, b.drop, 'type', b.fork + 200, { n: 27, d: .45, enter: true, v: .6 }); ev(E, b.drop + DROP.ghost[0], 'blink', b.fork + 200, { v: .6 }); ev(E, b.drop + DROP.still, 'sticker', b.tag[0], { v: .6 }); }
  ev(E, FILES.rm, 'type', FILES.x, { n: 36, d: .6, enter: true, v: .6 });
  ev(E, FILES.rm + RM.still, 'sticker', FILES.x + FILES.w, { v: .6 });
  for (const t0 of DEAD()) ev(E, t0, 'land', METER.x, { v: .4 });   // a soft grey thud as each dead band settles
  ev(E, T_PRESS, 'press', 1270);
  ev(E, T_PRESS + .05, 'debris', 1270);
  ev(E, T_PRESS + .45, 'pop', METER.x, { k: 4 });
  ev(E, T_PRESS + .5, 'tick', METER.x);
  for (let i = NODES_FIRST; i < NODES.length; i++) ev(E, nodeT(i), 'pop', NODES[i], { k: i - NODES_FIRST });
}
