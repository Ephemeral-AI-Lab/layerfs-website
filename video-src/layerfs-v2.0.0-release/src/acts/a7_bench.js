// Act 7: benchmarks (93.5–104.1). The benchmarks card, large on the right under the captions; its panels print,
// the "layerfs.ai/benchmarks" stamp slams on at 102.0, as the voice names it. When the captions leave it grows to the centre, and eight cameo
// critters pop around the edges and bounce on the beat until the pull-back shrinks the whole frame into the end card.
import { COL, seg, eo, ei, eio, lerp, clamp, sprite, popS, card, ring, ev } from '../kit.js';
import { drawBench, drawStamp, SIZES } from '../art.js';

const [BW, BH] = SIZES.bench;
const POS_A = { x: 1440, y: 700, s: 1.75 };   // beside the captions: x 1002–1877, y 385–1015
const POS_B = { x: 960, y: 548, s: 2.3 };     // centred once the captions are gone: x 385–1535, y 134–962
const T_GROW = [98.6, 99.4], T_BARS = [94.6, 95.8], T_JELLY = 94.2, T_STAMP = 99.7, T_CAST = 100.0;   // stamp on "layerfs.ai" (voice 98.9–103.2)
// panel highlights [t0, t1, card-px x, y, w, h]: none now (the voice no longer reads stats off the card)
const HL = [];
const STAMP = { lx: 262, ly: 340, s: 1.0, rot: -.05 };   // stamp centre in card px: on the bottom edge, over the legends only
const CAST = [ // name, feet x, feet y, height, flip
  ['axolotl', 185, 330, 84, 0], ['sprout', 250, 570, 80, 0], ['shroom', 175, 800, 80, 0], ['snail', 245, 1030, 76, 0],
  ['cloud', 1735, 330, 80, 1], ['bat', 1670, 570, 78, 1], ['cactus', 1745, 800, 84, 1], ['flame', 1675, 1030, 82, 1],
];

function place(t) {
  const u = eio(seg(t, T_GROW[0], T_GROW[1]));
  const d = t - T_STAMP, shake = d > 0 && d < .3 ? 6 * Math.exp(-d * 16) * Math.sin(d * 60) : 0;
  return { x: lerp(POS_A.x, POS_B.x, u), y: lerp(POS_A.y, POS_B.y, u) + shake, s: lerp(POS_A.s, POS_B.s, u) };
}
const at = (P, lx, ly) => [P.x + (lx - BW / 2) * P.s, P.y + (ly - BH / 2) * P.s];

export function draw(c, t) {
  const P = place(t), bars = Math.round(seg(t, T_BARS[0], T_BARS[1]) * 60) / 60;
  card(c, drawBench, { bars }, SIZES.bench, P.x, P.y, P.s, { k: 3 });

  // jelly rides the card's top edge
  const jp = popS(t, T_JELLY, .4);
  if (jp > 0) {
    const [jx, jy] = at(P, 428, 2), b = t > T_STAMP && t < T_STAMP + .5 ? Math.sin(Math.PI * seg(t, T_STAMP, T_STAMP + .5)) * 26 : 0;
    sprite(c, 'jelly', jx, jy, 46 * P.s * jp, { lift: b, sq: b > 0 ? 1.06 : 1 });
  }

  // the stamp slams on at 96
  if (t >= T_STAMP - .22) {
    const u = seg(t, T_STAMP - .22, T_STAMP), d = t - T_STAMP;
    const fall = lerp(1.9, 1, ei(u)), sq = d > 0 && d < .18 ? 1 - .14 * Math.sin(Math.PI * d / .18) : 1;
    const [sx, sy] = at(P, STAMP.lx, STAMP.ly);
    card(c, drawStamp, {}, SIZES.stamp, sx, sy, STAMP.s * P.s * fall, { k: 3, rot: STAMP.rot, a: clamp(u * 1.6), shadow: d < 0 ? .8 : 0, sx: 1 / Math.sqrt(sq), sy: sq });
    ring(c, sx, sy, t, T_STAMP, { r: 260, d: .5, col: COL.deep, a: .35, lw: 5 });
  }

  // the panel being read: an accent frame and a soft halo around it
  for (const [t0, t1, lx, ly, lw, lh] of HL) {
    const a = Math.min(eo(seg(t, t0, t0 + .3)), 1 - seg(t, t1, t1 + .35)); if (a <= 0) continue;
    const [x0, y0] = at(P, lx, ly), w = lw * P.s, h = lh * P.s, g = 1 + .02 * Math.sin(Math.PI * seg(t, t0, t0 + .45));
    c.save(); c.globalAlpha = a; c.translate(x0 + w / 2, y0 + h / 2); c.scale(g, g);
    c.shadowColor = 'rgba(47,91,181,.35)'; c.shadowBlur = 28; c.strokeStyle = COL.accent; c.lineWidth = 4;
    c.beginPath(); c.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 12); c.stroke(); c.restore();
  }

  // cameo critters around the edges, bouncing on the beat (every .5 s)
  CAST.forEach(([name, x, y, h, flip], k) => {
    const t0 = T_CAST + k * .14, ps = popS(t, t0, .35); if (ps <= 0) return;
    let lift = 0, sq = 1;
    const bt = t - (T_CAST + 1.5);   // bounces start on the beat after everyone is in
    if (bt > 0) {
      const f = (bt % .5) / .5;      // lands on each beat
      const air = seg(f, .3, 1);
      lift = Math.sin(Math.PI * air) * 22 * (1 + (k % 2) * .25);
      sq = f < .3 ? 1 - .12 * Math.sin(Math.PI * f / .3) : 1.05;
    }
    sprite(c, name, x, y, h * ps, { flip: !!flip, lift, sq });
  });
}

export function events(E) {
  for (let k = 0; k < 5; k++) ev(E, T_BARS[0] + k * .24, 'print', 1100 + k * 140, { k });
  ev(E, T_JELLY, 'pop', 1750, { k: 2 });
  ev(E, T_STAMP, 'stamp', 1350);
  ev(E, T_GROW[0], 'slide', 1200, { d: .9, v: .6 });
  for (const [t0] of HL) ev(E, t0, 'pop', 960, { k: 2, v: .35 });
  CAST.forEach(([, x], k) => ev(E, T_CAST + k * .14, 'pop', x, { k }));
}
