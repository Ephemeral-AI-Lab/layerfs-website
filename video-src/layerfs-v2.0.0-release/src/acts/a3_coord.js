// Act 3 (a3_coord), 24.0–52.4: multi-agent coordination, many agents on many machines. Starts exactly on layout.js L24
// (match cut), then the camera pulls back to nine machines (laptop, Linux server, cloud VM, Docker Sandbox, …), each a
// panel of agent terminals with a critter apiece, each wired by one link to the one PostgreSQL Store.
// 28–32 a mount wave ripples across the machines; 32–35.6 a commit storm rides the links up and races the counter;
// 36.0–44.4 sync, scoped to Branches: commits keep going up, and each Branch's updates flow back down to that Branch's
// agents on every machine, in the Branch colour; 41.0 every team is up to date (each flashes in its colour);
// 44.4–51.2 a clash: the camera frames A (laptop) and B (Linux server), both on cart; both sed the same line of NOTES.md
// and commit within a breath; the Store catches it at commit (≈47.4, orange, nothing refused); 50.0 the Branch's .lww rule
// decides, newest write wins, B's commit lands merged as c4; then the cart line runs out of the Store and a pulse rides
// it off the right edge (screen y ≈ 715) into the whip-pan (51.5–52.4).
// The world is L24's screen space. Real 2.0 commands and times for the four named agents come from desk/src/film.js.
import { W, H, COL, txt, rr, sprite, hop, popS, card, route, ring, camAt, applyCam, camSpeed, ev, seg, eo, ei, eio, ss, clamp, lerp, TAU, pill, hash, SPRITES, providerIcon } from '../kit.js';
import { drawTerm, drawWsTile, SIZES } from '../art.js';
import { storeCard, STORE_NODES, LANES, DOT, PAL } from './a3_store.js';
import { L24 } from '../layout.js';

const q30 = t => Math.round(t * 30) / 30;
const H01 = (i, s = 0) => hash(i * 12.9898 + s * 78.233 + 1.7);

// ── the four named agents: the desk film's scheduler, unchanged ──
const CPS = 46, OUT = .35, GAP = .4, FLY = .75, FL2 = .45, LEAD = .15;
const ROWS = { A: [], B: [], C: [], D: [] };
const TY = [];
function run(who, at0, text, out, kind = 'ok', delay = OUT, cps = CPS) {
  const t1 = at0 + LEAD + text.length / cps;
  ROWS[who].push({ kind: 'cmd', text, at: at0, t1, cps }); TY.push([at0 + LEAD, text.length, t1 - at0 - LEAD, who]);
  const end = out ? t1 + delay : t1;
  if (out) ROWS[who].push({ kind, text: out, at: end });
  return { t1, end, next: end + GAP };
}
const MOUNT = (ws, br) => `{"workspace":"${ws}","path":"/layerfs/workspaces/${br}"}`;
export const T = {};
{
  let a = run('A', 24.3, 'layerfs branch fork shop/api cart main'); T.cart = a.t1;
  let c = run('C', 24.8, 'layerfs branch fork shop/api search main'); T.search = c.t1;
  const F = 80, seq = (who, t, list) => { for (const [text, out, key] of list) { const r = run(who, t, text, out, 'ok', .2, F); T[key] = r.end; t = r.end + .15; } return t; };
  seq('A', 27.5, [['layerfs sandbox create dev', null, 'sb:dev'], ['layerfs workspace mount shop/api cart --sandbox dev', MOUNT('dev:cart', 'cart'), 'ws:dev:cart'],
    ['layerfs sandbox create tests', null, 'sb:tests'], ['layerfs workspace mount shop/api cart --sandbox tests', MOUNT('tests:cart', 'cart'), 'ws:tests:cart'],
    ['layerfs workspace mount shop/api search --sandbox tests', MOUNT('tests:search', 'search'), 'ws:tests:search']]);
  seq('B', 28.1, [['layerfs sandbox create work', null, 'sb:work'], ['layerfs workspace mount shop/api cart --sandbox work', MOUNT('work:cart', 'cart'), 'ws:work:cart']]);
  seq('C', 27.9, [['layerfs sandbox create bench', null, 'sb:bench'], ['layerfs workspace mount shop/api search --sandbox bench', MOUNT('bench:search', 'search'), 'ws:bench:search'],
    ['layerfs sandbox create api', null, 'sb:api'], ['layerfs workspace mount shop/api search --sandbox api', MOUNT('api:search', 'search'), 'ws:api:search']]);
  seq('D', 28.4, [['layerfs sandbox create ui', null, 'sb:ui'], ['layerfs workspace mount shop/api search --sandbox ui', MOUNT('ui:search', 'search'), 'ws:ui:search']]);
  const commit = (who, at0, ws, msg, id) => run(who, at0, `layerfs workspace commit ${ws} -m "${msg}"`, `{"commit":"${id}…"}`, 'ok', FLY);
  a = commit('A', 32.5, 'dev:cart', 'Cart UI', 'c1'); T.c1 = a.t1;
  c = commit('C', 32.9, 'api:search', 'Search API', 's1'); T.s1 = c.t1;
  const d = commit('D', 33.3, 'ui:search', 'Search box', 's2'); T.s2 = d.t1;
  const c2 = commit('B', 34.0, 'work:cart', 'Cart totals', 'c2'); T.c2 = c2.t1;   // lands on the 36.0 downbeat
  // 45.3: the same line of NOTES.md, changed on two machines; both commit; .lww decides at 50.0 (newest write wins)
  const E = 80, at1 = (at0, text) => at0 + LEAD + text.length / E;
  a = run('A', 45.3, "sed -i 's/in progress/done/' NOTES.md", null, 'ok', 0, E);
  const ca = run('A', a.t1 + .08, 'layerfs workspace commit dev:cart -m "status"', '{"commit":"c3…"}', 'ok', FL2, E); T.cA = ca.t1;
  const b = run('B', 45.46, "sed -i 's/in progress/needs tests/' NOTES.md", null, 'ok', 0, E);
  const cbText = 'layerfs workspace commit work:cart -m "status"', cb0 = b.t1 + .08;
  run('B', cb0, cbText, '{"commit":"c4…","outcome":"merged","lww":["NOTES.md"]}', 'ok', 50.0 - at1(cb0, cbText), E); T.cB = at1(cb0, cbText);
  T.hit = T.cB + FL2; T.win = 50.0;   // caught ≈47.4 ("caught at commit"), .lww decides 50.0 ("the last edit wins")
}
Object.assign(T, { sync: [36.0, 44.4], caught: 41.0, mainOut: [50.55, 51.05], ride: [51.05, 51.85], storm: [32.05, 35.5], wave: 28.15 });
const typing = (who, t) => ROWS[who].some(r => r.kind === 'cmd' && t >= r.at + LEAD && t < r.t1);

// ── world geometry (L24 screen px) ──
const S = L24.store, TM = L24.term;
const toW = p => [S.x + (p[0] - 330) * S.s, S.y + (p[1] - 220) * S.s];
const SN = n => toW(STORE_NODES[n]);
const onTerm = (k, u, v) => { const m = TM[k]; return [m.x + (u - 200) * m.s, m.y + (v - 130) * m.s]; };
const TWW = 400 * .78, THH = 260 * .78;
const SRECT = [S.x - 330 * S.s, S.y - 220 * S.s, 660 * S.s, 440 * S.s];

// Sandboxes of the four named agents
const TS = 1.2, TW = SIZES.wsTile[0] * TS, BH = 44, CW = 7.8;
const SBX = [
  { name: 'dev', who: 'A', tiles: [['dev:cart', 'cart']] },
  { name: 'tests', who: 'A', tiles: [['tests:cart', 'cart'], ['tests:search', 'search']] },
  { name: 'work', who: 'B', tiles: [['work:cart', 'cart']] },
  { name: 'bench', who: 'C', tiles: [['bench:search', 'search']] },
  { name: 'api', who: 'C', tiles: [['api:search', 'search']] },
  { name: 'ui', who: 'D', tiles: [['ui:search', 'search']] },
];
const TILE = {};
for (const k of ['A', 'B', 'C', 'D']) {
  const list = SBX.filter(b => b.who === k);
  for (const b of list) { b.lw = b.name.length * CW; b.w = 10 + b.lw + 8 + b.tiles.length * TW + (b.tiles.length - 1) * 6 + 6; }
  const total = list.reduce((s, b) => s + b.w, 0) + (list.length - 1) * 10;
  let x = TM[k].x - total / 2; const y = TM[k].y + THH / 2 + 8;
  for (const b of list) { b.x = x; b.y = y; b.tiles.forEach(([n], j) => { TILE[n] = [x + 10 + b.lw + 8 + j * (TW + 6) + TW / 2, y + BH / 2]; }); x += b.w + 10; }
}

// ── the machines: panels of agents around the one PostgreSQL Store (the four named agents keep their L24 cells) ──
const PX = 580, PY = 350, NL = LANES.length;
const CX = c => 430 + PX * c, CY = r => 520 + PY * r;
// Branch teams, colours as the Store's lanes (a3_store.js PAL)
export const BRANCHES = [['cart', PAL[0]], ['search', PAL[1]], ['docs', PAL[2]], ['api', PAL[3]], ['ui', PAL[4]]];
const LANES_OF = BRANCHES.map((_, b) => LANES.map((l, j) => j).filter(j => j % BRANCHES.length === b));
// side -1: agents left of the Store (critter on the left, trunk on the right edge); link: trunk point → Store edge
const MACH = [
  { name: 'laptop', icon: 'apple', story: 'A', c: [-1, 0], r: [-2, 0], plate: [-1, 0], tint: '#edf1f8', side: -1, link: [[656, 560], [697, 560]] },
  { name: 'cloud VM', icon: 'cloud', story: 'C', c: [-1, 0], r: [1, 3], plate: [-1, 2], tint: '#e8f3f5', side: -1, link: [[656, 785.9], [697, 760]] },
  { name: 'Linux server', icon: 'linux', story: 'B', c: [2, 3], r: [-2, 0], plate: [3, 0], tint: '#f6f1e6', side: 1, link: [[1380, 560], [1323, 560]] },
  { name: 'Docker Sandbox', icon: 'docker', story: 'D', c: [2, 3], r: [1, 3], plate: [3, 2], tint: '#e9f1fb', side: 1, link: [[1380, 795.9], [1323, 760]] },
  { name: 'GPU box', icon: 'linux', c: [-3, -2], r: [-2, 3], plate: [-2, 1], tint: '#f2edf7', side: -1, link: [[-510, 713], [697, 713]] },
  { name: 'Mac mini', icon: 'apple', c: [4, 5], r: [-2, 3], plate: [4, 1], tint: '#eef0f3', side: 1, link: [[2520, 713], [1323, 713]] },
  { name: 'CI runner', icon: 'docker', c: [2, 5], r: [-5, -3], plate: [3, -3], tint: '#eaf4ee', side: 1, link: [[1380, -380], [1380, -337], [1250, -337], [1160, 441]] },
  { name: 'edge box', icon: 'linux', c: [-3, 0], r: [4, 5], plate: [-1, 4], tint: '#f7efe9', side: -1, link: [[656, 1763], [720, 1763], [860, 859]] },
  { name: 'build server', icon: 'linux', c: [2, 5], r: [4, 5], plate: [2, 4], tint: '#f3f2e7', side: 1, link: [[1380, 1763], [1300, 1763], [1160, 859]] },
];
const mkPath = pts => { const q = [pts[0]]; for (const p of pts.slice(1)) { const l = q[q.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .5) q.push(p); } const len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return { pts: q, len, L: len[len.length - 1] }; };
const BUSY = r => CY(r) + THH / 2 + 8 + BH / 2;          // the row bus runs through the Workspace chips
const WALL = [];
{
  let n = 0;
  MACH.forEach((m, mi) => {
    m.i = mi; m.trunkX = m.link[0][0]; m.agents = [];
    const inner = m.side < 0 ? (m.c[1] === 0 ? 676 : CX(m.c[1]) + 260) : (m.c[0] === 2 ? 1348 : CX(m.c[0]) - 260);
    const outer = m.side < 0 ? CX(m.c[0]) - 280 : CX(m.c[1]) + 280;
    m.rect = [Math.min(inner, outer), CY(m.r[0]) - 137, Math.abs(outer - inner), CY(m.r[1]) + 173 - (CY(m.r[0]) - 137)];
    m.linkP = mkPath(m.link);
    for (let r = m.r[0]; r <= m.r[1]; r++) for (let c = m.c[0]; c <= m.c[1]; c++) {
      if (c === m.plate[0] && r === m.plate[1]) continue;
      const x = CX(c), y = CY(r);
      const story = c === 0 && r === 0 ? 'A' : c === 2 && r === 0 ? 'B' : c === 0 && r === 1 ? 'C' : c === 2 && r === 1 ? 'D' : null;
      const id = story ? 0 : ++n, right = m.side > 0;
      const b = story ? (story === 'A' || story === 'B' ? 0 : 1) : (id + mi * 2) % BRANCHES.length;
      const tl = { x, y, r, story, id, right, m, b, d: Math.hypot((x - S.x) / PX, (y - 695) / PY) };
      tl.crit = story ? L24.critter[story][0] : SPRITES[Math.floor(H01(id, 3) * SPRITES.length)];
      tl.cp = story ? [L24.critter[story][1], L24.critter[story][2]] : [x + (right ? 225 : -225), y + 90];
      tl.col = BRANCHES[b][1];
      tl.chip = story ? TILE[SBX.find(s => s.who === story).tiles[0][0]] : [x, BUSY(r)];
      tl.up = mkPath([tl.chip, [m.trunkX, BUSY(r)], ...m.link]);
      tl.down = mkPath(tl.up.pts.slice().reverse());
      tl.L = tl.up.L;
      m.agents.push(tl); WALL.push(tl);
    }
    m.rows = [...new Set(m.agents.map(a => a.r))];
    m.trunk = [Math.min(m.link[0][1], ...m.rows.map(BUSY)), Math.max(m.link[0][1], ...m.rows.map(BUSY))];
  });
  // reveal: 4 → 16 → 48 → all, nearest first
  const rest = WALL.filter(t => !t.story).sort((a, b) => a.d - b.d);
  rest.forEach((t, i) => { t.order = i; t.pop = i < 12 ? 24.95 + i * .035 : i < 40 ? 25.7 + (i - 12) * .02 : 26.3 + (i - 40) * .012; t.stage = i < 12 ? 0 : i < 40 ? 1 : 2; });
  for (const t of WALL) {
    if (t.story) { t.pop = 0; t.mount = T['ws:' + SBX.find(b => b.who === t.story).tiles[0][0]]; continue; }
    t.mount = T.wave + t.d * .5 + H01(t.id, 5) * .18;
    t.rate = 1.1 + H01(t.id, 6) * 1.2;
  }
  for (const t of WALL) t.arrive = 1e6;   // (no publish flood in this cut)
  for (const m of MACH) { m.pop = m.story ? 24.75 : Math.min(...m.agents.map(a => a.pop)) - .15; m.nA = m.agents.length; }
}
const STORY = Object.fromEntries(WALL.filter(t => t.story).map(t => [t.story, t]));

// ── commits: the storm, then steady commits through the sync; every one rides its machine's link up to the Store ──
const FL = [];
for (const tl of WALL) {
  if (tl.story) continue;
  const lanes = LANES_OF[tl.b], n = 3 + (H01(tl.id, 8) < .5 ? 1 : 0);
  for (let k = 0; k < n; k++) { const t0 = T.storm[0] + (T.storm[1] - T.storm[0] - 1.1) * Math.pow(H01(tl.id * 3 + k, 9), .8); FL.push({ t0, tl, lane: lanes[(tl.id + k) % lanes.length], col: tl.col }); }
  for (const j of [0, 1, 2]) FL.push({ t0: 35.9 + 7.6 * H01(tl.id * 5 + j, 11), tl, lane: lanes[(tl.id + 2 + j) % lanes.length], col: tl.col });
}
for (const f of FL) { f.dur = .45 + f.tl.L / 4200; f.t1 = f.t0 + f.dur; f.from = f.tl.chip; }
{ // each commit lands on the next free dot of its Branch's lane
  const byLane = LANES.map(() => []);
  for (const f of FL) byLane[f.lane].push(f);
  byLane.forEach((list, j) => { list.sort((a, b) => a.t1 - b.t1); list.forEach((f, k) => { const kk = Math.min(k, LANES[j].n - 1); f.k = kk; f.to = toW([LANES[j].d0 + kk * DOT, LANES[j].y]); }); });
  for (const f of FL) f.P = mkPath([...f.tl.up.pts, f.to]);
}
const LAND = LANES.map((_, j) => FL.filter(f => f.lane === j).map(f => f.t1).sort((a, b) => a - b));
const LANE_ON = LANES.map((_, j) => Math.min(...WALL.filter(t => !t.story && t.b === j % BRANCHES.length).map(t => t.mount), 31));
const ALL_LAND = FL.map(f => f.t1).sort((a, b) => a - b);
const SFL = [
  { t0: T.c1, from: TILE['dev:cart'], to: SN('c1'), col: COL.cart, who: 'A' },
  { t0: T.s1, from: TILE['api:search'], to: SN('s1'), col: COL.search, who: 'C' },
  { t0: T.s2, from: TILE['ui:search'], to: SN('s2'), col: COL.search, who: 'D' },
  { t0: T.c2, from: TILE['work:cart'], to: SN('c2'), col: COL.cart, who: 'B' },
  { t0: T.cA, from: TILE['dev:cart'], to: SN('c3'), col: COL.cart, who: 'A', dur: FL2 },
  { t0: T.cB, from: TILE['work:cart'], to: [SN('c3')[0], SN('c3')[1] - 46], col: COL.cart, who: 'B', dur: FL2, hold: 1 },
];
for (const f of SFL) f.t1 = f.t0 + (f.dur || FLY);
const HOV = SFL[SFL.length - 1].to;
const countAt = (arr, t) => { let n = 0; for (const v of arr) { if (v > t) break; n++; } return n; };

// main runs out of the Store card between the rows, off the right edge
const L4P = SN('c4'), EDGE = S.x + 330 * S.s, MAIN_Y = 716;   // the cart Branch line runs on out of the Store
const MAINOUT = (() => {
  const pts = [[L4P[0], L4P[1]], [EDGE, L4P[1]], [EDGE + 46, L4P[1]]];
  const p0 = [EDGE + 46, L4P[1]], p3 = [EDGE + 130, MAIN_Y];
  for (let i = 1; i <= 16; i++) { const u = i / 16, m = 1 - u; pts.push([m * m * m * p0[0] + 3 * m * m * u * (p0[0] + 50) + 3 * m * u * u * (p3[0] - 50) + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p0[1] + 3 * m * u * u * MAIN_Y + u * u * u * MAIN_Y]); }
  pts.push([4200, MAIN_Y]);
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, len, L: len[len.length - 1], startL: len[1] };
})();
const along = (P, d) => { const { pts, len } = P; for (let i = 1; i < pts.length; i++) if (len[i] >= d) { const f = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; } return pts[pts.length - 1].slice(); };
function strokeAlong(c, P, d0, d1) { c.beginPath(); c.moveTo(...along(P, d0)); for (let i = 1; i < P.pts.length; i++) if (P.len[i] > d0 && P.len[i] < d1) c.lineTo(P.pts[i][0], P.pts[i][1]); c.lineTo(...along(P, d1)); c.stroke(); }

// ── camera ──
const EZ = u => eo(u) * ss(clamp(u / .18));
const Z0 = .58, ZW = .4, FINAL_Y = MAIN_Y - (715 - H / 2) / Z0;   // main lands at screen y 715 in the last wide frame
export const KEYS = [
  [24.0, 960, 540, 1],
  [24.6, 960, 540, 1],
  [27.4, 1010, 700, ZW, EZ],
  [31.7, 1010, 700, ZW],
  [33.0, 1010, 640, .7],
  [34.95, 1014, 640, .74],
  [36.0, 1010, 690, .46],
  [44.0, 1016, 672, .5],
  [45.2, 1010, 600, .66],
  [47.2, 1010, 600, .66],
  [50.0, 1010, 606, .71],
  [50.4, 1010, 606, .71],
  [51.2, 1010, FINAL_Y, Z0],
  [52.4, 1010, FINAL_Y, Z0],
];
export const speed = t => camSpeed(KEYS, t);
function cam(t) {
  const k = camAt(KEYS, t), d = t - T.win;
  if (d > 0 && d < .6) { const a = Math.exp(-d * 9) * 4 / k.z; k.x += Math.sin(d * 63) * a; k.y += Math.cos(d * 51) * a * .6; }
  return k;
}
const toScreen = (k, p) => [(p[0] - k.x) * k.z + W / 2, (p[1] - k.y) * k.z + H / 2];
const onScreen = (k, x, y, rx, ry) => { const [sx, sy] = toScreen(k, [x, y]); return sx + rx * k.z > -40 && sx - rx * k.z < W + 40 && sy + ry * k.z > -40 && sy - ry * k.z < H + 40; };

// ── states ──
const storyN = t => (t >= T.c1 + FLY) + (t >= T.s1 + FLY) + (t >= T.s2 + FLY) + (t >= T.c2 + FLY) + (t >= T.cA + FL2) + (t >= T.win + .2);
const DIMK = t => 1 - .75 * seg(t, 44.4, 45.1) * (1 - .6 * seg(t, 50.4, 51.2));   // everyone but A and B, 44.4–51.2
const storeSt = t => {
  const tq = q30(t);
  const story = storyN(t);
  const landed = countAt(ALL_LAND, tq);
  return { pg: 1, lit: 1, fork: +seg(tq, T.cart, T.search + .9).toFixed(2), c1: +(t >= T.c1 + FLY), s1: +(t >= T.s1 + FLY), s2: +(t >= T.s2 + FLY),
    ghost: 0, conflict: 0, c2: +(t >= T.c2 + FLY), c3: +(t >= T.cA + FL2), c4: +(t >= T.win + .2), merge: 0, r1: 0, publish: 0, L4: 0, extra: 0,
    count: landed || story ? 3 + story + Math.round(landed * 1.8) : undefined,
    lp: tq >= 28 ? LANE_ON.map(t0 => +seg(tq, t0, t0 + .6).toFixed(2)) : undefined,
    ld: tq >= 28 ? LAND.map(a => countAt(a, tq)) : undefined,
    da: +(1 - .7 * seg(tq, 44.2, 44.9) + .7 * seg(tq, 50.4, 51.0)).toFixed(2) };
};
const termRows = (who, t) => { const tq = q30(t), rows = []; for (const r of ROWS[who]) { if (tq < r.at) break; if (r.kind === 'cmd') rows.push({ kind: 'cmd', text: r.text, n: Math.min(r.text.length, Math.floor((tq - r.at - LEAD) * r.cps)) }); else rows.push({ kind: r.kind, text: r.text }); } return rows; };
const termSt = (k, t) => ({ agent: k, rows: termRows(k, t), cursor: Math.floor(q30(t) * 2 + 1e-6) % 2 });

// ── wall terminal (vector, cheap): the drawTerm card at 0.78, with its text as bars ──
function lineSpec(id, k) {
  const h = H01(id * 31 + k, 13);
  if (h < .6) return { cmd: 1, w: [42, 34 + H01(id + k, 14) * 34, 26 + H01(id + k, 15) * 30, 14 + H01(id + k, 16) * 80] };
  return { cmd: 0, w: [90 + H01(id + k, 17) * 150], col: h < .86 ? '#2a7268' : '#9aa1ad' };
}
function wallTerm(c, tl, t, a, k) {
  const x0 = tl.x - TWW / 2, y0 = tl.y - THH / 2, s = popS(t, tl.pop, .32); if (s <= 0) return;
  c.save(); c.globalAlpha = a; c.translate(tl.x, tl.y); c.scale(s, s); c.translate(-tl.x, -tl.y);
  c.fillStyle = COL.card; rr(c, x0, y0, TWW, THH, 11); c.fill();
  c.strokeStyle = COL.line; c.lineWidth = 1.6; rr(c, x0 + .8, y0 + .8, TWW - 1.6, THH - 1.6, 10.5); c.stroke();
  c.fillStyle = COL.accent; c.fillRect(x0 + 14, y0 + 12.6, 8.5, 8.5);
  if (k.z > .45) txt(c, `AGENT ${tl.id}`, x0 + 29, y0 + 17.3, { size: 10, wt: 600, col: COL.ink, ls: 1.8 });
  else { c.fillStyle = '#c9ced8'; c.fillRect(x0 + 29, y0 + 13.5, 60, 7); }
  const wx = x0 + 9.4, wy = y0 + 31.2, ww = TWW - 18.8, wh = THH - 40.6;
  c.fillStyle = '#fdfcfa'; rr(c, wx, wy, ww, wh, 5.5); c.fill();
  c.fillStyle = '#f3f1ec'; c.fillRect(wx + 1, wy + 1, ww - 2, 16);
  c.strokeStyle = '#d9dde5'; c.lineWidth = 1; rr(c, wx, wy, ww, wh, 5.5); c.stroke();
  c.fillStyle = '#d6d2c9'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(wx + 9 + i * 8, wy + 8.6, 2.3, 0, TAU); c.fill(); }
  // typing: lines arrive at the agent's rate, faster while mounting and committing
  const busy = Math.max(0, Math.min(t, 35.6) - 28) * 1.3, p = Math.max(0, (t - tl.pop - .3) * tl.rate + busy * tl.rate);
  const nDone = Math.floor(p), frac = p - nDone, MAXL = 8, first = Math.max(0, nDone + 1 - MAXL);
  for (let li = first; li <= nDone; li++) {
    const spec = lineSpec(tl.id, li), y = wy + 23 + (li - first) * 14.4, cur = li === nDone;
    let x = wx + 8, budget = cur ? (spec.cmd ? frac * 230 : 999) : 999;
    if (spec.cmd) {
      c.fillStyle = '#b5b2aa'; c.fillRect(x, y - 3, 5, 6); x += 10;
      const cols = ['#454d61', COL.accent, COL.accent, '#454d61'];
      for (let i = 0; i < 4 && budget > 0; i++) { const w = Math.min(spec.w[i], budget, wx + ww - 10 - x); if (w <= 0) break; c.fillStyle = cols[i]; c.globalAlpha = a * (i === 0 ? .62 : .5); rr(c, x, y - 2.8, w, 5.6, 2); c.fill(); x += w + 6; budget -= w + 6; }
      c.globalAlpha = a;
      if (cur && Math.floor(t * 2) % 2 === 0) { c.fillStyle = COL.ink; c.fillRect(Math.min(x, wx + ww - 14), y - 5, 6, 10); }
    } else if (!cur || frac > .3) { c.fillStyle = spec.col; c.globalAlpha = a * .55; rr(c, x, y - 2.8, Math.min(spec.w[0], ww - 20), 6.4, 2); c.fill(); c.globalAlpha = a; }
  }
  c.restore();
  // Workspace chip under the terminal
  ring(c, tl.chip[0], tl.chip[1], t, tl.mount, { col: tl.col, r: 90, lw: 2.2 / k.z, d: .55, a: .7 * a });
  const ms = popS(t, tl.mount, .32);
  if (ms > 0) {
    const [cx, cy] = tl.chip, bw = TW + 14;
    c.save(); c.globalAlpha = a; c.translate(cx, cy); c.scale(ms, ms);
    c.fillStyle = '#f3f1ec'; rr(c, -bw / 2, -BH / 2, bw, BH, 7); c.fill();
    c.setLineDash([5, 4]); c.strokeStyle = '#bfc6d4'; c.lineWidth = 1.5; rr(c, -bw / 2 + .75, -BH / 2 + .75, bw - 1.5, BH - 1.5, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#fff'; rr(c, -TW / 2, -18, TW, 36, 6); c.fill(); c.strokeStyle = tl.col; c.lineWidth = 3; rr(c, -TW / 2 + 1.5, -16.5, TW - 3, 33, 5); c.stroke();
    c.fillStyle = tl.col; c.fillRect(-TW / 2 + 9, -6, 14, 11); c.globalAlpha = a * .55; rr(c, -TW / 2 + 30, -3.5, TW - 44, 7, 2); c.fill();
    c.restore();
  }
}

// ── drawing helpers (world space) ──
function sandbox(c, b, t, a = 1) {
  const s = popS(t, T['sb:' + b.name], .35); if (s <= 0) return;
  const cx = b.x + b.w / 2, cy = b.y + BH / 2;
  c.save(); c.globalAlpha = a; c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy);
  c.fillStyle = '#f3f1ec'; rr(c, b.x, b.y, b.w, BH, 7); c.fill();
  c.setLineDash([5, 4]); c.strokeStyle = '#bfc6d4'; c.lineWidth = 1.5; rr(c, b.x + .75, b.y + .75, b.w - 1.5, BH - 1.5, 7); c.stroke(); c.setLineDash([]);
  txt(c, b.name, b.x + 10, cy + .5, { size: 13, wt: 600, col: COL.mute });
  c.restore();
  for (const [n, br] of b.tiles) {
    const ts = popS(t, T['ws:' + n], .32); if (ts <= 0) continue;
    const [x, y] = TILE[n];
    card(c, drawWsTile, { name: n, branch: br, alert: 0 }, SIZES.wsTile, x, y, TS * ts, a < 1 ? { key: 'a3ws', shadow: .35, k: 3, a } : { key: 'a3ws', shadow: .35, k: 3 });
  }
}
function cube(c, x, y, s, rot, col, a = 1) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.fillStyle = col; rr(c, -s / 2, -s / 2, s, s, s * .16); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = s * .1; rr(c, -s / 2 + s * .07, -s / 2 + s * .07, s * .86, s * .86, s * .13); c.stroke(); c.restore();
}
const flyPos = (f, u, hk = 1) => { const d = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]), h = (70 + d * .16) * hk, e = eio(u); return [lerp(f.from[0], f.to[0], e), lerp(f.from[1], f.to[1], e) - h * Math.sin(Math.PI * u)]; };
function storm(c, t, k, dk = 1) {
  const sz = 19 * Math.max(1, .55 / k.z);
  for (const f of FL) {
    if (t < f.t0 || t > f.t1 + .12) continue;
    if (t < f.t1) {
      const u = seg(t, f.t0, f.t1);
      for (let j = 3; j >= 1; j--) { const uu = u - j * .03; if (uu <= 0) continue; const p = along(f.P, eio(uu) * f.P.L); cube(c, p[0], p[1], sz * (1 - j * .16), uu * 6, f.col, (.45 - j * .1) * dk); }
      const p = along(f.P, eio(u) * f.P.L); cube(c, p[0], p[1], sz, u * 6, f.col, dk);
    } else { const u = seg(t, f.t1, f.t1 + .12); cube(c, f.to[0], f.to[1], sz * (1 - u), 0, f.col, (1 - u) * dk); }
  }
}
function storyFlights(c, t, k) {
  const sz = 16 * Math.max(1, .55 / k.z);
  for (const f of SFL) {
    if (t < f.t0 || t > f.t1 + (f.hold ? 0 : .14)) continue;
    if (t < f.t1) {
      const u = seg(t, f.t0, f.t1);
      for (let j = 4; j >= 1; j--) { const uu = u - j * .035; if (uu <= 0) continue; const p = flyPos(f, uu); cube(c, p[0], p[1], sz * (1 - j * .14), uu * 7, f.col, .5 - j * .1); }
      const p = flyPos(f, u); cube(c, p[0], p[1], sz, u * 7, f.col);
    } else if (f.bounce) {
      const u = seg(t, f.t1, f.t1 + .6), e = eo(u), x = f.to[0] + (f.from[0] - f.to[0]) * e, y = lerp(f.to[1], f.from[1], ei(u)) - 60 * Math.sin(Math.PI * u);
      cube(c, x, y, sz * (1 - .25 * u), -u * 9, COL.red, 1 - seg(u, .8, 1));
    } else { const u = seg(t, f.t1, f.t1 + .14); cube(c, f.to[0], f.to[1], sz * (1 - u), 0, f.col, 1 - u); }
  }
}
// the machines: tinted panels, a name plate each, row buses through the Workspace chips into a trunk, one thick link
// per machine to the Store.
function cloudGlyph(c, x, y, s, a) {
  c.save(); c.globalAlpha = a; c.fillStyle = '#4f86c6'; c.beginPath();
  c.arc(x - s * .22, y + s * .08, s * .24, 0, TAU); c.arc(x + .02 * s, y - s * .06, s * .32, 0, TAU); c.arc(x + s * .27, y + s * .1, s * .2, 0, TAU); c.fill();
  rr(c, x - s * .46, y + s * .06, s * .92, s * .26, s * .13); c.fill(); c.restore();
}
const panelA = (m, t) => seg(t, m.pop, m.pop + .45);
function panels(c, t, k) {
  for (const m of MACH) {
    const a = panelA(m, t) * (m.story === 'A' || m.story === 'B' ? 1 : DIMK(t)); if (a <= 0) continue;
    const [x, y, w, h] = m.rect; if (!onScreen(k, x + w / 2, y + h / 2, w / 2, h / 2)) continue;
    c.save(); c.globalAlpha = a; c.fillStyle = m.tint; rr(c, x, y, w, h, 28); c.fill();
    c.strokeStyle = 'rgba(27,34,51,.13)'; c.lineWidth = Math.max(2, 1.4 / k.z); rr(c, x, y, w, h, 28); c.stroke(); c.restore();
  }
}
function wires(c, t, k) {
  const lwB = Math.max(14, 7 / k.z), lwT = Math.max(3.5, 2.2 / k.z);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const m of MACH) {
    const a = panelA(m, t) * (m.story === 'A' || m.story === 'B' ? 1 : DIMK(t)); if (a <= 0) continue;
    // trunk and row buses
    c.globalAlpha = a * .9; c.strokeStyle = '#b9c4d9'; c.lineWidth = lwT; c.beginPath();
    c.moveTo(m.trunkX, m.trunk[0]); c.lineTo(m.trunkX, m.trunk[1]);
    for (const r of m.rows) { const xs = m.agents.filter(g => g.r === r).map(g => g.chip[0]); const far = m.side < 0 ? Math.min(...xs) : Math.max(...xs); c.moveTo(far, BUSY(r)); c.lineTo(m.trunkX, BUSY(r)); }
    c.stroke();
    // the machine's link to the Store
    c.globalAlpha = a; c.strokeStyle = '#cbd7ee'; c.lineWidth = lwB; c.beginPath(); c.moveTo(...m.link[0]); for (const p of m.link.slice(1)) c.lineTo(...p); c.stroke();
    c.strokeStyle = COL.accent; c.globalAlpha = a * .55; c.lineWidth = Math.max(2.5, 1.6 / k.z); c.stroke();
  }
  c.restore();
}
function plates(c, t, k) {
  for (const m of MACH) {
    const s = popS(t, m.pop + .15, .4); if (s <= 0) continue;
    const x = CX(m.plate[0]), y = CY(m.plate[1]) - 20;
    if (!onScreen(k, x, y, 300, 200)) continue;
    c.save(); c.globalAlpha = m.story === 'A' || m.story === 'B' ? 1 : DIMK(t); c.translate(x, y); c.scale(s, s);
    if (m.icon === 'cloud') cloudGlyph(c, 0, -78, 118, 1); else providerIcon(c, m.icon, 0, -78, 104);
    txt(c, m.name, 0, 30, { size: 56, wt: 700, col: COL.ink, align: 'center', font: 'IS, sans-serif' });
    txt(c, `${m.nA} agents`, 0, 84, { size: 26, wt: 600, col: COL.mute, align: 'center' });
    c.restore();
  }
}
function litPath(c, pts, d0, a, b) {   // stroke the part of a polyline between distances a..b (d0 = distance of pts[0])
  let d = d0; c.beginPath(); let on = false;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u0 = clamp((a - d) / L), u1 = clamp((b - d) / L);
    if (u1 > u0) { const P0 = [lerp(p[0], q[0], u0), lerp(p[1], q[1], u0)], P1 = [lerp(p[0], q[0], u1), lerp(p[1], q[1], u1)]; if (!on) c.moveTo(...P0); c.lineTo(...P1); on = true; }
    d += L;
  }
  if (on) c.stroke();
}
function termFlash(c, x, y, t, t0, col, d = .7, lw = 1) {
  const u = seg(t, t0, t0 + d); if (u <= 0 || u >= 1) return;
  const g = 6 * eo(u) * lw;
  c.save(); c.globalAlpha = (1 - u) * .9; c.strokeStyle = col; c.lineWidth = (4 * (1 - u) + 1.5) * lw; rr(c, x - TWW / 2 - g, y - THH / 2 - g, TWW + 2 * g, THH + 2 * g, 11 + g); c.stroke(); c.restore();
}
// the 1.0 Store tab with the racing counter, readable when the camera is far out
function counterTab(c, t, k, n) {
  const a = seg(k.z, .95, .7) * (1 - seg(t, 44.4, 44.9) + seg(t, 50.6, 51.0)); if (a <= 0 || n == null) return;
  const s = 1 / k.z, x = S.x, y = SRECT[1] + SRECT[3];
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a;
  const big = 'C' + n.toLocaleString('en-US'), w = Math.max(212, 36 + big.length * 23), h = 76, y0 = 14;
  c.shadowColor = 'rgba(27,34,51,.14)'; c.shadowBlur = 20; c.shadowOffsetY = 5;
  c.fillStyle = '#e8eef9'; c.fillRect(-w / 2, y0, w, h); c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = COL.accent; c.lineWidth = 3; c.strokeRect(-w / 2 + 1.5, y0 + 1.5, w - 3, h - 3);
  txt(c, 'PostgreSQL Store', -w / 2 + 16, y0 + 20, { size: 17, wt: 700, col: COL.accent });
  txt(c, big, -w / 2 + 16, y0 + 52, { size: 32, wt: 600, col: COL.accent });
  c.restore();
}

// ── critters (screen space, 78·√zoom px) ──
const HOPS = {
  A: [[T.c1 + FLY + .02, .4, null, null, 42]], C: [[T.s1 + FLY + .02, .4, null, null, 42]], D: [[T.s2 + FLY + .02, .4, null, null, 42]],
  B: [[T.c2 + FLY + .02, .4, null, null, 42]],
};
HOPS.A.push([T.cA + FL2 + .02, .36, null, null, 36], [T.win + .06, .4, null, null, 52], [T.win + .56, .36, null, null, 40]);
HOPS.B.push([T.win + .1, .4, null, null, 56], [T.win + .6, .36, null, null, 40]);
for (const tl of WALL) {
  const key = tl.story || tl.id, list = HOPS[key] || (HOPS[key] = []);
  if (!tl.story) for (const f of FL) if (f.tl === tl) list.push([f.t0 - .05, .3, null, null, 26]);
  list.sort((a, b) => a[0] - b[0]);
}
function critterAt(tl, t) {
  const key = tl.story || tl.id;
  let base = tl.cp;
  let x = base[0], y = base[1], lift = 0, sq = 1;
  for (const [t0, d, p0, p1, hgt] of HOPS[key]) {
    if (t < t0 - .07 || t > t0 + d + .45) continue;
    const h = hop(t, t0, t0 + d, p0 || base, p1 || base, hgt); x = h.x; y = h.y; lift = h.lift; sq = h.sq; break;
  }
  if (tl.story && typing(tl.story, t) && lift === 0) lift = 2.5 * Math.abs(Math.sin(t * 24));
  return { x, y, lift, sq };
}
function critters(c, t, k) {
  const zs = Math.sqrt(k.z), h = L24.critterH * zs;
  for (const tl of WALL) {
    if (!tl.story && t < tl.pop) continue;
    if (!onScreen(k, tl.cp[0], tl.cp[1] - 40, 80, 80)) continue;
    const s = critterAt(tl, t), [sx, sy] = toScreen(k, [s.x, s.y]);
    const o = { sq: s.sq, lift: s.lift * zs };
    let hh = h;
    if (tl.story !== 'A' && tl.story !== 'B') { const dk = DIMK(t); if (dk < 1) o.a = dk; }
    if (!tl.story) { const p = popS(t, tl.pop + .08, .3); hh *= p; }
    sprite(c, tl.crit, sx, sy, hh, o);
  }
}
// ── sync, scoped to Branches: a commit's update flows down only to the agents on the same Branch, on every machine ──
const SV = 2600, BEAT = .5, NB = BRANCHES.length;
for (const tl of WALL) tl.tr = tl.down.L / SV;
const PH = BRANCHES.map((_, b) => b * BEAT / NB);
const depB = (b, n) => T.sync[0] + (n > 0 ? n * BEAT + PH[b] : 0);
const NDEP = Math.floor((T.sync[1] - T.sync[0]) / BEAT);
function lastDep(tl, t) {   // departure time of the latest update that has reached this agent by t (or -1)
  if (t < T.sync[0] + tl.tr) return -1;
  const n = Math.min(NDEP, Math.floor((t - tl.tr - T.sync[0] - PH[tl.b]) / BEAT));
  return depB(tl.b, Math.max(0, n));
}
const commitsAt = t => { const tq = q30(t); const story = storyN(t); return 3 + story + Math.round(countAt(ALL_LAND, tq) * 1.8); };
const BL = BRANCHES.map((_, b) => [...FL.filter(f => f.tl.b === b).map(f => f.t1), ...(b === 0 ? [T.c1 + FLY, T.c2 + FLY] : b === 1 ? [T.s1 + FLY, T.s2 + FLY] : [])].sort((x, y) => x - y));
const branchHead = (b, t) => { let L = -1; for (const v of BL[b]) { if (v > t) break; L = v; } return L < 0 ? 3 : commitsAt(L + 1e-3); };
function syncFlow(c, t, k, dk = 1) {
  if (t < T.sync[0] || t > T.sync[1] + 2) return;
  const far = k.z < .7, r = far ? 3.6 / k.z : 4.2, sp = far ? 11 / k.z : 15;
  const vx0 = k.x - W / 2 / k.z - 20, vx1 = k.x + W / 2 / k.z + 20, vy0 = k.y - H / 2 / k.z - 20, vy1 = k.y + H / 2 / k.z + 20;
  const n1 = Math.min(NDEP, Math.floor((t - T.sync[0]) / BEAT));
  for (const tl of WALL) {
    c.fillStyle = tl.col;
    const n0 = Math.max(0, Math.floor((t - tl.tr - T.sync[0] - PH[tl.b]) / BEAT));
    for (let n = n0; n <= n1; n++) {
      const dep = depB(tl.b, n); if (dep > t) continue;
      const d = (t - dep) * SV; if (d > tl.down.L) continue;
      for (let j = 0; j < 3; j++) {
        const dd = d - j * sp; if (dd < 0) break;
        const [x, y] = along(tl.down, dd); if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
        c.globalAlpha = (j ? .4 / j : 1) * dk; c.beginPath(); c.arc(x, y, r * (1 - j * .22), 0, TAU); c.fill();
      }
    }
  }
  c.globalAlpha = 1;
}
function syncChips(c, t, k, f) {
  if (t < T.sync[0]) return;
  const caught = seg(t, T.caught, T.caught + .15) * (1 - seg(t, T.caught + 1.1, T.caught + 1.5));
  for (const tl of WALL) {
    if (t >= tl.arrive || !onScreen(k, tl.x, tl.y, TWW / 2 + 20, THH / 2 + 80)) continue;
    const dep = lastDep(tl, t); if (dep < 0) continue;
    const la = dep + tl.tr, fl = Math.exp(-(t - la) * 7), fade = (1 - seg(t, tl.arrive - .3, tl.arrive)) * (1 - seg(t, T.sync[1] + .2, T.sync[1] + .8));
    if (fade <= 0) continue;
    const [bn, bc] = BRANCHES[tl.b];
    // the Workspace chip glows in the Branch colour as an update lands
    const [cx, cy] = tl.chip;
    if (fl > .02) { c.save(); c.globalAlpha = fl * fade; c.strokeStyle = bc; c.lineWidth = 3.5 * f; rr(c, cx - TW / 2 - 8 * f, cy - 24 - 5 * f, TW + 16 * f, 48 + 10 * f, 8); c.stroke(); c.restore(); }
    // header chip: the newest commit on this agent's Branch that has reached it
    const s = popS(t, T.sync[0] + tl.tr, .3) * fade; if (s <= 0) continue;
    const x = tl.x + TWW / 2 - 12, y = tl.y - THH / 2 + 17;
    const label = caught > 0 ? `✓ ${bn} up to date` : `${bn} · C${branchHead(tl.b, dep)}`, sc = s * f * (1 + .12 * caught + .08 * fl);
    c.save(); c.translate(x, y); c.scale(sc, sc);
    pill(c, label, 0, 0, { size: 11, bg: caught > 0 ? bc : '#ffffff', col: caught > 0 ? '#fff' : bc, stroke: caught > 0 ? null : bc, align: 'right' }); c.restore();
    if (caught > 0) termFlash(c, tl.x, tl.y, t, T.caught, bc, 1.0, f);
  }
}

// ── 47–48: two machines, one line of NOTES.md; the Store catches it at commit, .lww decides: newest write wins ──
const ORANGE = '#e8743b', ORANGE_D = '#b4531f', GREEN_D = '#2a7a55';
function sPanel(c, x, y, w, h, o = {}) {
  c.save(); c.shadowColor = 'rgba(27,34,51,.14)'; c.shadowBlur = 18; c.shadowOffsetY = 4;
  c.fillStyle = o.bg || '#ffffff'; rr(c, x, y, w, h, 10); c.fill(); c.restore();
  c.strokeStyle = o.stroke || COL.line; c.lineWidth = o.lw || 1.5; rr(c, x, y, w, h, 10); c.stroke();
}
function clash(c, t, k) {
  if (t < T.hit - .1 || t > 51.2) return;
  const s = 1 / k.z, win = seg(t, T.win, T.win + .25), out = 1 - seg(t, 50.7, 51.1);
  const N3 = SN('c3'), N4 = SN('c4');
  // B's commit waits beside c3 (orange, not refused), then slides into place as c4 at 50.0
  if (t >= T.hit && t < T.win + .24) {
    const u = eio(seg(t, T.win, T.win + .22)), x = lerp(HOV[0], N4[0], u), y = lerp(HOV[1], N4[1], u), sz = 16 * Math.max(1, .55 / k.z);
    if (u < 1) {
      const g = .5 + .5 * Math.sin((t - T.hit) * 11);
      c.save(); c.globalAlpha = (1 - u) * .9; c.strokeStyle = ORANGE; c.lineWidth = 2.5 * s; c.setLineDash([5 * s, 4 * s]);
      c.beginPath(); c.moveTo(x, y + 10); c.lineTo(N3[0], N3[1] - 9); c.stroke(); c.setLineDash([]);
      c.globalAlpha = (1 - u) * (.25 + .25 * g); c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y, sz * 1.25, 0, TAU); c.fill(); c.restore();
    }
    cube(c, x, y, sz, 0, COL.cart);
  }
  ring(c, N3[0], N3[1], t, T.hit, { col: ORANGE, r: 60, lw: 4, d: .7 });
  ring(c, N3[0], N3[1], t, T.hit + .5, { col: ORANGE, r: 40, lw: 3, d: .6, a: .5 });
  ring(c, N4[0], N4[1], t, T.win + .2, { col: COL.green, r: 70, lw: 5, d: .7 });
  ring(c, N4[0], N4[1], t, T.win + .32, { col: COL.green, r: 120, lw: 3, d: .8, a: .5 });
  // the flag over the Store
  {
    const p = popS(t, T.hit, .3) * (1 - seg(t, T.win + .1, T.win + .4)); if (p > 0) {
      c.save(); c.translate(HOV[0], HOV[1] - 26 / k.z); c.scale(s * p, s * p);
      pill(c, 'same line · NOTES.md', 0, -6, { size: 15, bg: ORANGE, align: 'center' }); c.restore();
    }
    const q = popS(t, T.win + .22, .35) * out; if (q > 0) {
      c.save(); c.translate(N4[0], N4[1] - 26 / k.z); c.scale(s * q, s * q);
      pill(c, '✓ merged · .lww: newest wins', 0, -6, { size: 15, bg: COL.green, align: 'center' }); c.restore();
    }
  }
  // below the Store: the two versions of the line, with their mtimes, and the Branch's .lww rule file
  const a0 = popS(t, T.hit + .1, .35) * out; if (a0 <= 0) return;
  c.save(); c.translate(S.x, SRECT[1] + SRECT[3]); c.scale(s, s); c.globalAlpha = out;
  const W1 = 590, W2 = 210, G = 16, x0 = -(W1 + G + W2) / 2, y0 = 30;
  c.save(); c.translate(x0 + W1 / 2, y0 + 60); c.scale(a0, a0); c.translate(-(x0 + W1 / 2), -(y0 + 60));
  sPanel(c, x0, y0, W1, 120, { stroke: win > 0 ? COL.line : ORANGE, lw: 2 });
  txt(c, 'NOTES.md · line 1 · changed on two machines', x0 + 16, y0 + 20, { size: 13, wt: 600, col: win > 0 ? COL.mute : ORANGE_D });
  const rows = [['laptop', 'status: cart done', '12:04:05', 0], ['Linux server', 'status: cart needs tests', '12:04:07', 1]];
  rows.forEach(([mach, line, when, newer], i) => {
    const y = y0 + 50 + i * 38, lose = newer ? 0 : win, gain = newer ? win : 0;
    c.save(); c.globalAlpha = out * (1 - .6 * lose);
    if (gain > 0) { c.globalAlpha = out * gain * .9; c.fillStyle = '#e3f3ea'; rr(c, x0 + 8, y - 16, W1 - 16, 32, 6); c.fill(); c.globalAlpha = out; }
    c.fillStyle = win > 0 ? (newer ? COL.green : '#b9bfca') : ORANGE; c.fillRect(x0 + 14, y - 11, 4, 22);
    txt(c, mach, x0 + 28, y, { size: 13, wt: 600, col: COL.mute, font: 'IS, sans-serif' });
    const lw = txt(c, line, x0 + 140, y, { size: 15, wt: 600, col: COL.ink });
    if (lose > 0) { c.strokeStyle = COL.mute; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 138, y + 1); c.lineTo(x0 + 140 + lw * lose + 2, y + 1); c.stroke(); }
    txt(c, when, x0 + W1 - (gain > 0 ? 112 : 18), y, { size: 14, wt: 500, col: COL.mute, align: 'right' });
    c.restore();
    if (gain > 0) { c.save(); c.globalAlpha = out * gain; pill(c, 'newer ✓', x0 + W1 - 16, y, { size: 12, bg: COL.green, align: 'right' }); c.restore(); }
  });
  c.restore();
  // the rule file
  const a1 = popS(t, T.hit + .3, .35) * out;
  if (a1 > 0) {
    const x1 = x0 + W1 + G;
    c.save(); c.translate(x1 + W2 / 2, y0 + 60); c.scale(a1, a1); c.translate(-(x1 + W2 / 2), -(y0 + 60));
    sPanel(c, x1, y0, W2, 120, { stroke: win > 0 ? COL.green : COL.line, lw: 2 });
    c.fillStyle = COL.accent; c.fillRect(x1 + 16, y0 + 15, 9, 9);
    txt(c, '.lww', x1 + 32, y0 + 20, { size: 19, wt: 700, col: COL.ink });
    txt(c, 'cart · rule file', x1 + W2 - 14, y0 + 20, { size: 11, wt: 500, col: COL.mute, align: 'right' });
    const hl = Math.exp(-Math.max(0, t - T.win) * 2.5) * win;
    c.fillStyle = hl > .02 ? `rgba(63,165,122,${.25 + .4 * hl})` : COL.faint; rr(c, x1 + 12, y0 + 52, W2 - 24, 34, 6); c.fill();
    txt(c, 'NOTES.md', x1 + 24, y0 + 69, { size: 16, wt: 600, col: COL.ink });
    txt(c, 'newest write wins', x1 + 16, y0 + 104, { size: 11, wt: 500, col: COL.mute });
    c.restore();
  }
  c.restore();
}

// ── the scene ──
function scene(c, t) {
  const k = cam(t), f = Math.max(1, .9 / k.z);
  c.save(); applyCam(c, k);
  panels(c, t, k);
  wires(c, t, k);
  const dk = DIMK(t), dimmed = dk < 1;
  for (const g of Object.values(STORY)) route(c, ...L24.links[g.story], 1, dimmed && (g.story === 'C' || g.story === 'D') ? { a: dk } : undefined);
  // the wall
  for (const tl of WALL) if (!tl.story && onScreen(k, tl.x, tl.y + 40, TWW / 2 + 10, THH / 2 + 70)) wallTerm(c, tl, t, dk, k);
  plates(c, t, k);
  syncFlow(c, t, k, dk);
  // main leaves the Store (under the card)
  const mo = seg(t, T.mainOut[0], T.mainOut[1]), lwMain = Math.max(3 * S.s, 3 / k.z);
  if (mo > 0) { c.strokeStyle = COL.cart; c.lineWidth = lwMain; c.lineCap = 'butt'; strokeAlong(c, MAINOUT, MAINOUT.startL, lerp(MAINOUT.startL, MAINOUT.L, eio(mo))); }
  // the Store and the four named agents
  const st = storeSt(t);
  { // far out, the Store sits in the 1.0 pale-blue Store box so it reads as the centre of the wall
    const ff = seg(k.z, .9, .62);
    if (ff > 0) { const m = 16; c.save(); c.globalAlpha = ff; c.shadowColor = 'rgba(47,91,181,.35)'; c.shadowBlur = 50; c.fillStyle = '#e8eef9'; c.fillRect(SRECT[0] - m, SRECT[1] - m, SRECT[2] + 2 * m, SRECT[3] + 2 * m); c.shadowBlur = 0;
      c.strokeStyle = COL.accent; c.lineWidth = 3 / k.z; c.strokeRect(SRECT[0] - m, SRECT[1] - m, SRECT[2] + 2 * m, SRECT[3] + 2 * m); c.restore(); }
  }
  card(c, storeCard, st, SIZES.store, S.x, S.y, S.s);
  for (const id of ['A', 'B', 'C', 'D']) card(c, drawTerm, termSt(id, t), SIZES.term, TM[id].x, TM[id].y, TM[id].s, dimmed && (id === 'C' || id === 'D') ? { key: 'a3term', a: dk } : { key: 'a3term' });
  for (const b of SBX) sandbox(c, b, t, b.who === 'C' || b.who === 'D' ? dk : 1);
  for (const g of SFL) if (!g.hold) ring(c, g.to[0], g.to[1], t, g.t1, { col: g.col, r: 42 });
  // sync: start ring at 36.0, caught-up ring at 41.0; per-agent sync chips and flashes
  BRANCHES.forEach(([, bc], b) => {
    ring(c, S.x, S.y, t, T.sync[0] + b * .05, { col: bc, r: 520 + b * 40, lw: 3.5 / Math.min(1, k.z), d: .8, r0: 340, a: .6 });
    ring(c, S.x, S.y, t, T.caught + b * .05, { col: bc, r: 900 + b * 60, lw: 5 / Math.min(1, k.z), d: 1.0, r0: 340, a: .7 });
  });
  syncChips(c, t, k, f);
  storm(c, t, k, dk);
  storyFlights(c, t, k);
  counterTab(c, t, k, st.count ?? 3);
  clash(c, t, k);
  // a pulse rides the cart Branch line off the right edge (into the whip-pan)
  {
    const u = seg(t, T.ride[0], T.ride[1]);
    if (u > 0 && u < 1) {
      const sc = Math.max(1, 1 / k.z), dd = lerp(0, MAINOUT.L, Math.pow(u, 1.7)), tail = (150 + 260 * u) * sc;
      c.save(); c.lineCap = 'round';
      c.strokeStyle = 'rgba(62,155,143,.35)'; c.lineWidth = 9 * sc; strokeAlong(c, MAINOUT, Math.max(0, dd - tail), Math.min(dd, MAINOUT.L));
      c.strokeStyle = '#7fc4ba'; c.lineWidth = 4.5 * sc; strokeAlong(c, MAINOUT, Math.max(0, dd - tail * .45), Math.min(dd, MAINOUT.L));
      const [x, y] = along(MAINOUT, dd); c.shadowColor = 'rgba(62,155,143,.8)'; c.shadowBlur = 24; c.fillStyle = COL.cart; c.beginPath(); c.arc(x, y, 9 * sc, 0, TAU); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.5 * sc, 0, TAU); c.fill();
      c.restore();
    }
  }
  c.restore();
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); critters(c, t, k); c.restore();
}

// caption corner and footnote corner are erased from the scene with a soft mask (the paper and its dots stay)
let BUF = null, MASK = null;
function buffers() {
  if (BUF) return;
  const mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return [cv, cv.getContext('2d')]; };
  BUF = mk(); MASK = mk();
  const m = MASK[1]; m.filter = 'blur(26px)'; m.fillStyle = '#000';
  m.fillRect(-200, -200, 1225 + 200, 322 + 200); m.fillRect(1462, 1024, 700, 300);
}
export function draw(c, t) {
  if (t < 24.6) { scene(c, t); return; }   // the match cut and its hold: drawn straight onto the page
  buffers();
  const [bc, b] = BUF; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W, H);
  scene(b, t);
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.drawImage(MASK[0], 0, 0); b.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bc, 0, 0); c.restore();
}

// ── sound ──
export function events(list) {
  const sx = (t, p) => clamp(toScreen(camAt(KEYS, t), p)[0], 0, W);
  for (const [t, n, d, who] of TY) ev(list, t, 'type', sx(t, [TM[who].x, TM[who].y]), { n, d: +d.toFixed(3) });
  for (const who of Object.keys(ROWS)) for (const r of ROWS[who]) if (r.kind !== 'cmd') ev(list, r.at, 'print', sx(r.at, [TM[who].x, TM[who].y]), { err: r.kind === 'err' ? 1 : 0, v: .6 });
  ev(list, T.cart, 'rise', sx(T.cart, SN('c1')), { k: 1 }); ev(list, T.search, 'rise', sx(T.search, SN('s1')), { k: 2 });
  // wall reveal: pops climbing, one per batch of agents
  const rest = WALL.filter(t => !t.story).sort((a, b) => a.pop - b.pop);
  for (let i = 0, k = 0; i < rest.length; i += 10, k++) ev(list, rest[i].pop, 'pop', sx(rest[i].pop, [rest[i].x, rest[i].y]), { k: Math.min(k, 11), v: .8 });
  // the crowd typing
  ev(list, 25.2, 'type', W / 2, { n: 60, d: 2.6, v: .3, enter: false });
  ev(list, 28.0, 'type', W / 2, { n: 140, d: 3.8, v: .45, enter: false });
  ev(list, 32.0, 'type', W / 2, { n: 120, d: 3.4, v: .45, enter: false });
  // mount wave: Sandbox and Workspace pops of the four, then the ripple in bursts
  let pk = 0;
  for (const b of SBX) { const t0 = T['sb:' + b.name]; ev(list, t0, 'pop', sx(t0, [b.x + b.w / 2, b.y]), { k: pk++ % 6, v: .7 }); }
  const mounts = WALL.filter(t => !t.story).map(t => t.mount).sort((a, b) => a - b);
  for (let t0 = mounts[0], k = 0; t0 <= mounts[mounts.length - 1] + .01; t0 += .2, k++) ev(list, +t0.toFixed(3), 'pop', W / 2, { k: Math.min(k, 11), v: .5 });
  // commit storm: cube launches and arrivals in bursts, swelling
  for (let t0 = T.storm[0]; t0 < T.storm[1] - .2; t0 += .125) { const v = .25 + .45 * seg(t0, T.storm[0], T.storm[1] - .5); ev(list, +t0.toFixed(3), 'cube', W * (.3 + .4 * H01(t0 * 8, 1)), { v: +v.toFixed(2) }); ev(list, +(t0 + .62).toFixed(3), 'arrive', W / 2, { v: +(v * .8).toFixed(2) }); }
  for (const f of SFL) { ev(list, f.t0, 'cube', sx(f.t0, f.from)); ev(list, f.t1, 'arrive', sx(f.t1, f.to)); }
  // sync: a clear start on the 36.0 downbeat, a soft steady down-flow, the commits still going up, caught up at 41.0
  ev(list, T.sync[0], 'route', W / 2, { d: .8, n: 8 });
  for (let t0 = T.sync[0] + .5; t0 < T.sync[1]; t0 += 1) ev(list, +t0.toFixed(3), 'data', W * (.35 + .3 * H01(t0, 2)), { d: .4, v: .3 });
  for (let t0 = 36.25; t0 < 44.2; t0 += .5) { ev(list, +t0.toFixed(3), 'cube', W * (.3 + .4 * H01(t0 * 8, 3)), { v: .2 }); ev(list, +(t0 + .3).toFixed(3), 'arrive', W / 2, { v: .18 }); }
  ev(list, T.caught, 'tick', W / 2); ev(list, T.caught, 'blink', W / 2, { k: 0, v: .8 });
  // the clash: caught at the Store (soft, not an alarm), the rule card, then the 50.0 hit as .lww decides
  ev(list, T.hit, 'blink', sx(T.hit, HOV), { k: 1, v: .7 });
  ev(list, +(T.hit + .1).toFixed(3), 'pop', sx(T.hit, [S.x, S.y]), { k: 2, v: .55 });
  ev(list, +(T.hit + .3).toFixed(3), 'pop', sx(T.hit, [S.x + 300, S.y]), { k: 4, v: .55 });
  ev(list, T.win, 'merge', sx(T.win, SN('c4')), { v: 1 });
  ev(list, T.win, 'tick', sx(T.win, SN('c4')), { v: .9 });
  for (const k of ['A', 'B', 'C', 'D']) for (const [t0, d, , , hgt] of HOPS[k]) { const x = sx(t0, STORY[k].cp); ev(list, t0, 'hop', x, { v: hgt > 50 ? 1 : .7 }); ev(list, t0 + d, 'land', x, { v: .7 }); }
  ev(list, T.mainOut[0], 'route', W * .7, { d: +(T.mainOut[1] - T.mainOut[0]).toFixed(2), n: 1 });
  ev(list, T.ride[0], 'route', W * .6, { d: +(T.ride[1] - T.ride[0]).toFixed(2), n: 1 });
}
