// Act 1 (a1_recap), 5.8–16.6: "Last time: six ideas." The 1.0 recap card, large, centred under the caption.
// Ideas pop in 6.6–8.1; 9.0 "not yet" stickers slap onto the two promises and the rest dim; 12.0 they flip to
// "shipped ✓" and everything lights up. The frog sits on the card's top edge and reacts; 13.0 it hops over the
// Decentralized Agents tile, which the zoom-through (15.7–16.6) dives into.
import { COL, MONO, seg, eo, ei, eio, lerp, clamp, popS, sprite, hop, card, txt, rr, ev, measure } from '../kit.js';
import { drawRecap, SIZES } from '../art.js';

const [RW, RH] = SIZES.recap;
const CX = 960, CY = 612, S = 1.8;                        // card centre and scale on screen (x 492–1428, y 306–918): centred between the captions and the subtitles
const T = { idea0: 6.6, ideaStep: .3, frogPop: 8.55, promise: 9.0, slap: [9.0, 9.12], real: 12.0, realD: .45, frogJoy: 12.05, frogMove: 13.0, focus: 15.05 };
const PROMISES = [1, 4];
const ORANGE_P = '#fbe9e2', ORANGE_D = '#b8502c';

// recap tile geometry (art.js drawRecap): local px → screen
const GX = 20, GY = 98, GAP = 12, TW = (RW - 40 - 2 * GAP) / 3, TH = (RH - GY - 18 - GAP) / 2;
const tileL = i => [GX + (i % 3) * (TW + GAP), GY + Math.floor(i / 3) * (TH + GAP), TW, TH];
const sx = lx => CX + (lx - RW / 2) * S, sy = ly => CY + (ly - RH / 2) * S;
const tileS = i => { const [x, y, w, h] = tileL(i); return [sx(x), sy(y), w * S, h * S]; };
const ideaT = i => T.idea0 + i * T.ideaStep;
const TOP = sy(0);                                          // the card's top edge on screen
const FROG = { a: [sx(424), TOP], b: [sx(262), TOP] };      // over tile 3 (right), then over tile 2 (Decentralized Agents)

export const ANCHOR = { zoom: () => tileS(1) };

function recap(c, st, o = {}) { card(c, drawRecap, st, SIZES.recap, CX, CY, S, o); }

// the "not yet" sticker of art.js, drawn in local units (for the slap)
function stickerNotYet(c) {
  c.rotate(-0.12);
  c.font = `600 12.5px ${MONO}`; const w = c.measureText('not yet').width + 18, h = 22;
  c.fillStyle = ORANGE_P; rr(c, -w / 2, -h / 2, w, h, 4); c.fill();
  c.strokeStyle = COL.orange; c.lineWidth = 1.8; rr(c, -w / 2, -h / 2, w, h, 4); c.stroke();
  txt(c, 'not yet', -w / 2 + 9, .5, { size: 12.5, wt: 600, col: ORANGE_D });
  return w;
}

export function draw(c, t) {
  c.save();
  // shown count, with the newest tile popping in (overlay clipped to its tile, scaled about its centre)
  let shown = 0; for (let i = 0; i < 6; i++) if (t >= ideaT(i)) shown = i + 1;
  const popping = shown > 0 && t < ideaT(shown - 1) + T.ideaStep;
  const promiseA = eo(seg(t, T.promise, T.promise + .3)), real = eio(seg(t, T.real, T.real + T.realD));
  const st = n => ({ shown: n, promise: 0, real: 0 });
  if (promiseA < 1) recap(c, st(popping ? shown - 1 : shown));
  if (popping) {
    const i = shown - 1, [x, y, w, h] = tileS(i), s = popS(t, ideaT(i), T.ideaStep);
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(s, s); c.translate(-(x + w / 2), -(y + h / 2));
    c.beginPath(); c.rect(x - 2, y - 2, w + 4, h + 4); c.clip(); recap(c, st(shown), { shadow: 0, key: 'recapPop' }); c.restore();
  }
  if (promiseA > 0) recap(c, { shown: 6, promise: 1, real }, { a: promiseA, shadow: promiseA, key: 'recapP' });

  // slap: each sticker drops from large onto its tile; until it lands, its resting spot is covered
  PROMISES.forEach((i, k) => {
    const t0 = T.slap[k], u = seg(t, t0, t0 + .18); if (t < t0 - .001 || u >= 1) return;
    const [x, y] = tileL(i), px = sx(x + TW - 44), py = sy(y + 22);
    c.save(); c.translate(px, py); c.scale(S, S); c.rotate(-0.12); c.fillStyle = '#f7f8fb'; c.fillRect(-42, -15, 84, 30); c.restore();
    const s = lerp(2.6, 1, ei(u));
    c.save(); c.globalAlpha = clamp(u * 2.5); c.translate(px + (1 - u) * 30, py - (1 - u) * 40); c.scale(S * s, S * s); c.rotate(.25 * (1 - u)); stickerNotYet(c); c.restore();
  });
  // slap impact: a small orange burst
  PROMISES.forEach((i, k) => {
    const t0 = T.slap[k] + .18, u = seg(t, t0, t0 + .3); if (u <= 0 || u >= 1) return;
    const [x, y] = tileL(i), px = sx(x + TW - 44), py = sy(y + 22);
    c.save(); c.strokeStyle = COL.orange; c.lineWidth = 3; c.globalAlpha = 1 - u; c.lineCap = 'round';
    for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2 + .3, r0 = 62 + eo(u) * 20, r1 = r0 + 16 * (1 - u); c.beginPath(); c.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0 * .6); c.lineTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1 * .6); c.stroke(); }
    c.restore();
  });
  // 12.0: every tile lights up, a green ring runs out from each, staggered
  for (let i = 0; i < 6; i++) {
    const t0 = T.real + .1 + i * .06, u = seg(t, t0, t0 + .55); if (u <= 0 || u >= 1) continue;
    const [x, y, w, h] = tileS(i), g = eo(u) * 16;
    c.save(); c.globalAlpha = (1 - u) * .9; c.strokeStyle = COL.green; c.lineWidth = 4 * (1 - u) + 1;
    rr(c, x - g, y - g, w + 2 * g, h + 2 * g, 14 + g); c.stroke(); c.restore();
  }
  // 15.05: the Decentralized Agents tile is picked out in cobalt (the zoom dives into it)
  const f = eo(seg(t, T.focus, T.focus + .35));
  if (f > 0) {
    const [x, y, w, h] = tileS(1), g = 6;
    c.save(); c.globalAlpha = f; c.strokeStyle = COL.accent; c.lineWidth = 4.5;
    rr(c, x - g, y - g, w + 2 * g, h + 2 * g, 16); c.stroke(); c.restore();
  }

  // the frog on the top edge
  const fs = popS(t, T.frogPop, .35);
  if (fs > 0) {
    let p = { x: FROG.a[0], y: FROG.a[1], lift: 0, sq: 1 }, flip = false;
    if (t >= T.promise && t < T.real) {              // startled by the stickers: a jump back, then a slow wobble
      const h = hop(t, T.promise + .05, T.promise + .32, FROG.a, [FROG.a[0] + 16, TOP], 34); p = h;
      if (t > T.promise + .32) p.x = FROG.a[0] + 16;
    } else if (t >= T.real && t < T.frogMove) {      // joy: two hops in place
      const h1 = hop(t, T.frogJoy, T.frogJoy + .34, [FROG.a[0] + 16, TOP], FROG.a, 58);
      const h2 = hop(t, T.frogJoy + .5, T.frogJoy + .84, FROG.a, FROG.a, 42);
      p = t < T.frogJoy + .5 ? h1 : h2;
    } else if (t >= T.frogMove) { p = hop(t, T.frogMove, T.frogMove + .55, FROG.a, FROG.b, 70); flip = t < T.frogMove + .55 ? true : false; }
    sprite(c, 'frog', p.x, p.y, 84 * fs, { lift: p.lift + (1 - eo(seg(t, T.frogPop, T.frogPop + .3))) * 30, sq: p.sq, flip });
    // a small "!" when startled
    const ex = seg(t, T.promise + .08, T.promise + .9); if (ex > 0 && ex < 1) {
      c.save(); c.globalAlpha = Math.min(1, ex * 6, (1 - ex) * 4); txt(c, '!', FROG.a[0] + 70, TOP - 96 - eo(ex) * 8, { size: 44, wt: 700, font: 'IS, sans-serif', col: COL.orange, align: 'center' }); c.restore();
    }
  }
  c.restore();
}

export function events(e) {
  for (let i = 0; i < 6; i++) { const [x, , w] = tileS(i); ev(e, ideaT(i), 'pop', x + w / 2, { k: i }); }
  ev(e, T.frogPop, 'pop', FROG.a[0], { k: 6, v: .6 });
  PROMISES.forEach((i, k) => { const [x, , w] = tileS(i); ev(e, T.slap[k] + .17, 'sticker', x + w / 2); });
  ev(e, T.promise + .05, 'hop', FROG.a[0], { v: .6 }); ev(e, T.promise + .32, 'land', FROG.a[0], { v: .6 });
  PROMISES.forEach((i, k) => { const [x, , w] = tileS(i); ev(e, T.real + k * .12, 'shipped', x + w / 2); });
  for (const [a, b] of [[T.frogJoy, T.frogJoy + .34], [T.frogJoy + .5, T.frogJoy + .84], [T.frogMove, T.frogMove + .55]]) { ev(e, a, 'hop', FROG.a[0]); ev(e, b, 'land', FROG.a[0]); }
  ev(e, T.focus, 'blink', tileS(1)[0] + tileS(1)[2] / 2);
}
