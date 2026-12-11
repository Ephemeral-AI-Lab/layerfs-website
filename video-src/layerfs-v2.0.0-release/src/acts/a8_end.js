// Act 8: the end card (103.4–120). drawEnd centred and large, the "LAYERFS.AI" chip lit from the start (the
// benchmarks frame shrinks into it), rows printing from 106; the 1.0 critter parade on a rail along the bottom,
// bobbing on the beat; everyone hops once on the 116 chord. The hud fades to paper at 119–119.9.
import { W, H, COL, rr, txt, seg, eo, clamp, lerp, sprite, popS, card, hop, ev } from '../kit.js';
import { drawEnd, SIZES, END_ITEMS } from '../art.js';

const [EW, EH] = SIZES.end;
const CX = 960, CY = 470, S = 2.0;                 // card: x 220–1700, y 50–890
const T_DROP = 104.0, T_ITEMS = 106.0, STEP = .32, T_PARADE = 104.2, T_HOP = 116.0;
const TR = [103.4, 104.1];                          // main.js pull-back: this frame settles from 112 %
const SEQ = Array.from({ length: 15 }, (_, i) => i + 3); // items 3–17 print; the logo/badge (1–2) and the link row (18–19) are up from the start
const PARADE = ['snail', 'sprout', 'crab', 'jelly', 'ghost', 'frog', 'bot', 'bat', 'axolotl', 'cactus', 'cloud', 'flame'];
const RAIL = 1032, PH = 72;
const px = i => 112 + i * 154;

// the chip's rect in card px, from drawEnd's own layout (bottom row: LAYERFS.AI chip + github chip, centred, y 382, h 30)
let MC = null;
function chipLocal() {
  MC = MC || document.createElement('canvas').getContext('2d');
  const w = (s, wt, ls, pad) => { MC.font = `${wt} 13px PM, monospace`; MC.letterSpacing = ls + 'px'; const v = MC.measureText(s).width; MC.letterSpacing = '0px'; return v + pad; };
  const w1 = w('LAYERFS.AI', 600, 1.5, 26), w2 = w('github.com/Ephemeral-AI-Lab/layerfs', 500, 0, 22);
  const x = (EW - w1 - 14 - w2) / 2;
  return [x, 382 - 15, w1, 30, x + w1 + 14, w2];
}
const toScreen = ([x, y, w, h]) => [CX + (x - EW / 2) * S, CY + (y - EH / 2) * S, w * S, h * S];

export const ANCHOR = {
  // on-screen rect of the "LAYERFS.AI" chip, including main.js's 112 % → 100 % settle during the pull-back
  chip(t) {
    const r = toScreen(chipLocal()), k = t < TR[1] ? lerp(1.12, 1, eo(seg(t, TR[0], TR[1]))) : 1;
    return [W / 2 + (r[0] - W / 2) * k, H / 2 + (r[1] - H / 2) * k, r[2] * k, r[3] * k];
  },
};

function itemsAt(t) { let n = 2; for (let j = 0; j < SEQ.length; j++) if (t >= T_ITEMS + j * STEP) n = SEQ[j]; return Math.min(n, END_ITEMS); }

function rail(c) {
  c.save();
  c.fillStyle = '#e3e6ec'; c.fillRect(0, RAIL + 2, W, 28);
  c.fillStyle = '#aab2c0'; c.fillRect(0, RAIL, W, 3); c.fillRect(0, RAIL + 29, W, 2);
  for (let x = 36; x < W; x += 82) { c.fillStyle = '#faf9f6'; c.strokeStyle = '#aab2c0'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, RAIL + 16, 5.5, 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = '#c4cad6'; for (let x = 180; x < W; x += 330) c.fillRect(x, RAIL + 31, 3, 20);
  c.restore();
}

export function draw(c, t) {
  card(c, drawEnd, { n: itemsAt(t) }, SIZES.end, CX, CY, S, { k: 3 });
  // the LAYERFS.AI chip is lit before its row prints: it is where the benchmarks frame lands
  // (drawEnd's own bottom row, drawn here before its turn; identical to items 18–19)
  const L = chipLocal(), [x, y, w, h] = toScreen(L);
  if (itemsAt(t) < 18) {
    c.save(); c.fillStyle = COL.accent; rr(c, x, y, w, h, 4 * S); c.fill();
    txt(c, 'LAYERFS.AI', x + w / 2, y + h / 2 + .5 * S, { size: 13 * S, wt: 600, col: '#fff', align: 'center', ls: 1.5 * S });
    const gx = CX + (L[4] - EW / 2) * S, gw = L[5] * S;
    c.fillStyle = '#fff'; rr(c, gx, y, gw, h, 4 * S); c.fill(); c.strokeStyle = '#d5dae3'; c.lineWidth = 1.5 * S; c.stroke();
    txt(c, 'github.com/Ephemeral-AI-Lab/layerfs', gx + gw / 2, y + h / 2 + .5 * S, { size: 13 * S, wt: 500, col: COL.ink, align: 'center' });
    c.restore();
  }
  // landing pulse round the chip
  const u = seg(t, T_DROP, T_DROP + .55);
  if (u > 0 && u < 1) { const g = eo(u) * 26; c.save(); c.globalAlpha = (1 - u) * .7; c.strokeStyle = COL.accent; c.lineWidth = 4 * (1 - u) + 1; rr(c, x - g, y - g, w + 2 * g, h + 2 * g, 6 + g); c.stroke(); c.restore(); }

  // the parade
  rail(c);
  PARADE.forEach((name, i) => {
    const ps = popS(t, T_PARADE + i * .09, .35); if (ps <= 0) return;
    let lift = 0, sq = 1;
    const hb = hop(t, T_HOP + i * .012, T_HOP + .45 + i * .012, [px(i), RAIL], [px(i), RAIL], 48);
    if (t >= T_HOP - .3 && t < T_HOP + 1) { lift = hb.lift; sq = hb.sq; }
    else if (t > 105.5) { // bob on the beat, neighbours alternating
      const ph = (((t - 104) / .5 + (i % 2)) % 2 + 2) % 2;
      if (ph < 1) { lift = Math.sin(Math.PI * ph) * 9; sq = 1.04; }
      else if (ph < 1.16) sq = 1 - .1 * Math.sin(Math.PI * (ph - 1) / .16);
    }
    sprite(c, name, px(i), RAIL, PH * ps, { lift, sq });
  });
}

export function events(E) {
  ev(E, T_DROP, 'drop', CX, { big: true });
  PARADE.forEach((_, i) => ev(E, T_PARADE + i * .09, 'pop', px(i), { k: i, v: .7 }));
  SEQ.forEach((k, j) => ev(E, T_ITEMS + j * STEP, 'print', CX, { k: j }));
  ev(E, T_HOP, 'hop', CX);
  ev(E, T_HOP + .45, 'land', CX);
}
