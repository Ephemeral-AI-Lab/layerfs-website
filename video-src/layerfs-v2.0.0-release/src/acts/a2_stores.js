// Act 2 (a2_stores), 15.7–24.0: "SQLite: one computer." → "PostgreSQL: every computer."
// 16.6–19.6 one laptop (terminal A + its store.db, SQLite) inside a dashed outline; the other three computers ghosted at
// their L24 spots, red dashed links stop short (✕). 19.0–20.0 chunks stream out of store.db; 20.0 the Store card pops up
// at L24 (PostgreSQL); 20.3–21.5 dotted links draw to all four terminals, which light up as they connect, and the
// critters pop beside them. From 22.6 on the frame is exactly layout.js L24 (act 3 starts from it: a match cut).
import { COL, MONO, seg, eo, ei, eio, lerp, clamp, TAU, popS, sprite, hop, card, route, ring, txt, rr, ev } from '../kit.js';
import { L24 } from '../layout.js';
import { drawStore, drawTerm, drawStoreDb, SIZES } from '../art.js';

const T = { frogPop: 16.75, cube: [16.9, 17.2], red: [17.6, 17.8, 18.0], redD: .35, redOut: [19.0, 19.3], stream: [19.0, 20.0],
  store: 20.0, dbOut: [20.0, 20.35], frogHop: [20.05, 20.4], routes: { A: 20.3, B: 20.7, C: 21.1, D: 21.5 }, routeD: .5, light: .3 };
const ORDER = ['A', 'B', 'C', 'D'];
const DB = { x: 172, y: 468, s: 1 };                                     // store.db card on the laptop (x 107–237, y 418–518)
const BOX = { x: 96, y: 394, w: 512, h: 254 };                           // the dashed laptop outline
const ST = L24.store, [SW, SH] = SIZES.store, STR = [ST.x - SW * ST.s / 2, ST.y - SH * ST.s / 2, SW * ST.s, SH * ST.s];
// red links from the laptop toward the three other computers: [from, toward, stop fraction, agent]
const RED = [[[608, 520], [1434, 520], .42, 'B'], [[608, 610], [1434, 830], .44, 'D'], [[430, 648], [430, 768], .62, 'C']];
// chunk stream: store.db → down past the frog, through the gap between A and C → the Store
const P0 = [222, 500], P1 = [250, 640], P2 = [330, 740];
const NCH = 10, SLOT = j => [ST.x - 2 * 30 + (j % 5) * 30, ST.y - 15 + Math.floor(j / 5) * 30];
const lightT = k => k === 'A' ? -1 : T.routes[k] + T.routeD - .1;       // when each terminal lights (A: always)
const critT = k => k === 'A' ? T.frogPop : lightT(k);

const bez = (u, p3) => { const v = 1 - u; return [0, 1].map(i => v * v * v * P0[i] + 3 * v * v * u * P1[i] + 3 * v * u * u * P2[i] + u * u * u * p3[i]); };
function dashed(c, x, y, w, h, col, a, r = 14) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 2.5; c.setLineDash([10, 8]); rr(c, x, y, w, h, r); c.stroke(); c.restore();
}
function cross(c, x, y, s, a) {
  c.save(); c.globalAlpha = a; c.fillStyle = '#fdecec'; c.strokeStyle = COL.red; c.lineWidth = 2.5;
  c.beginPath(); c.arc(x, y, 15 * s, 0, TAU); c.fill(); c.stroke();
  c.lineCap = 'round'; c.lineWidth = 3.2; const d = 6 * s; c.beginPath(); c.moveTo(x - d, y - d); c.lineTo(x + d, y + d); c.moveTo(x + d, y - d); c.lineTo(x - d, y + d); c.stroke();
  c.restore();
}

export function draw(c, t) {
  c.save();
  // 1. dotted links terminal → Store (L24.links), drawn on one by one after the Store arrives
  for (const k of ORDER) { const [p0, p1] = L24.links[k], p = eio(seg(t, T.routes[k], T.routes[k] + T.routeD)); if (p > 0) route(c, p0, p1, p); }

  // 2. the laptop outline and its label, red links that stop short (fade as PostgreSQL arrives)
  const outA = 1 - eo(seg(t, T.dbOut[0], T.dbOut[1]));
  dashed(c, BOX.x, BOX.y, BOX.w, BOX.h, '#b7bdc9', outA);
  if (outA > 0) { c.save(); c.globalAlpha = outA; txt(c, 'LAPTOP · ONE COMPUTER', BOX.x + 4, BOX.y + BOX.h + 22, { size: 16, wt: 600, col: COL.mute, ls: 1.5 }); c.restore(); }
  const redA = 1 - eo(seg(t, T.redOut[0], T.redOut[1]));
  RED.forEach(([a, b, f], i) => {
    const t0 = T.red[i], u = eo(seg(t, t0, t0 + T.redD)); if (u <= 0 || redA <= 0) return;
    const e = [lerp(a[0], b[0], f * u), lerp(a[1], b[1], f * u)];
    c.save(); c.globalAlpha = redA; c.strokeStyle = COL.red; c.lineWidth = 2.5; c.setLineDash([9, 8]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke(); c.restore();
    const xs = popS(t, t0 + T.redD, .3); if (xs > 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = 22 / L; cross(c, lerp(a[0], b[0], f + g), lerp(a[1], b[1], f + g), xs, redA); }
  });

  // 3. the Store: a dashed placeholder while chunks stream in, then the card pops up (20.0)
  const phA = eo(seg(t, T.stream[0], T.stream[0] + .3)) * (1 - seg(t, T.store, T.store + .12));
  if (phA > 0) {
    dashed(c, STR[0], STR[1], STR[2], STR[3], COL.accent, phA * .7, 16);
    c.save(); c.globalAlpha = phA; txt(c, 'POSTGRESQL', ST.x, STR[1] + 46, { size: 18, wt: 600, col: COL.accent, align: 'center', ls: 5 }); c.restore();
  }
  const ss = popS(t, T.store, .45);
  if (ss > 0) {
    const rise = (1 - eo(seg(t, T.store, T.store + .4))) * 50;
    card(c, drawStore, L24.storeState, SIZES.store, ST.x, ST.y + rise, ST.s * ss);
  }
  ring(c, ST.x, ST.y, t, T.store + .05, { r: 240, r0: 140, d: .6, lw: 5, a: .45 });

  // 4. terminals: A lit; B, C, D ghosted at their spots until their link connects
  for (const k of ORDER) {
    const d = L24.term[k], u = k === 'A' ? 1 : eo(seg(t, lightT(k), lightT(k) + T.light));
    const st = u >= 1 ? L24.termState(k) : { ...L24.termState(k), dim: .8 * (1 - u) };
    card(c, drawTerm, st, SIZES.term, d.x, d.y, d.s, { a: lerp(.7, 1, u), shadow: lerp(.3, 1, u) });
    if (k !== 'A') { const r = 1 - u; if (r > 0) dashed(c, d.x - 200 * d.s, d.y - 130 * d.s, 400 * d.s, 260 * d.s, '#c4c8d1', r * .9); }
  }

  // 5. store.db on the laptop: C48 → C49 with a local commit at 17.2; glows while it streams; shrinks away at 20.0
  const dbS = 1 - ei(seg(t, T.dbOut[0], T.dbOut[1]));
  if (dbS > 0) {
    const glow = clamp(seg(t, T.stream[0] - .2, T.stream[0]) * (1 - seg(t, T.store, T.store + .2)));
    const bump = t >= T.cube[1] ? 1 + .12 * Math.exp(-(t - T.cube[1]) * 9) * Math.cos((t - T.cube[1]) * 26) : 1;
    card(c, drawStoreDb, { count: t >= T.cube[1] ? 'C49' : 'C48', glow }, SIZES.storedb, DB.x, DB.y, DB.s * dbS * bump, { a: dbS });
  }
  ring(c, DB.x, DB.y, t, T.cube[1], { r: 70, r0: 30, d: .5 });
  // the local commit: a cobalt square hops from the terminal into store.db
  { const u = seg(t, T.cube[0], T.cube[1]); if (u > 0 && u < 1) { const x = lerp(400, DB.x + 20, eio(u)), y = lerp(560, DB.y, eio(u)) - Math.sin(Math.PI * u) * 90, s = 16; c.fillStyle = COL.accent; c.fillRect(x - s / 2, y - s / 2, s, s); } }
  // chunks stream to the Store and settle in a little grid until the card covers them
  for (let j = 0; j < NCH; j++) {
    const t0 = T.stream[0] + .05 + j * .045, u = seg(t, t0, t0 + .5); if (u <= 0) continue;
    const a = 1 - seg(t, T.store, T.store + .12); if (a <= 0) continue;
    const [x, y] = bez(eio(u), SLOT(j)), s = 14;
    c.save(); c.globalAlpha = a; c.fillStyle = COL.accent; c.fillRect(x - s / 2, y - s / 2, s, s); c.restore();
  }

  // 6. critters beside their terminals (frog first, the others as their computer connects); the frog hops at the Store's arrival
  for (const k of ORDER) {
    const [nm, x, y] = L24.critter[k], t0 = critT(k), s = popS(t, t0, .35); if (s <= 0) continue;
    let lift = (1 - eo(seg(t, t0, t0 + .3))) * 26, sq = 1;
    if (k === 'A' && t >= T.frogHop[0] && t <= T.frogHop[1] + .45) { const h = hop(t, T.frogHop[0], T.frogHop[1], [x, y], [x, y], 46); lift += h.lift; sq = h.sq; }
    sprite(c, nm, x, y, L24.critterH * s, { lift, sq });
  }
  c.restore();
}

export function events(e) {
  ev(e, T.frogPop, 'pop', L24.critter.A[1], { k: 0, v: .7 });
  ev(e, T.cube[0], 'cube', 400); ev(e, T.cube[1], 'arrive', DB.x);
  ev(e, T.red[0], 'route', 900, { d: +(T.red[2] + T.redD - T.red[0]).toFixed(2), n: 3, v: .6 });
  RED.forEach(([a, b, f], i) => ev(e, T.red[i] + T.redD, 'blink', lerp(a[0], b[0], f), { v: .8 }));
  ev(e, T.stream[0], 'data', 600, { d: +(T.stream[1] - T.stream[0]).toFixed(2) });
  ev(e, T.store - .05, 'rise', ST.x, { k: 0, big: true });
  ev(e, T.store, 'pop', ST.x, { big: true });
  ev(e, T.frogHop[0], 'hop', L24.critter.A[1], { v: .6 }); ev(e, T.frogHop[1], 'land', L24.critter.A[1], { v: .6 });
  for (const k of ORDER) ev(e, T.routes[k], 'route', (L24.links[k][0][0] + L24.links[k][1][0]) / 2, { d: T.routeD, n: 1 });
  ['B', 'C', 'D'].forEach((k, i) => ev(e, critT(k), 'pop', L24.critter[k][1], { k: i + 1 }));
}
