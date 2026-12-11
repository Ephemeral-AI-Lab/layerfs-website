// Act 5 helpers: a glossy, irregular coffee puddle and a flat 1.0-style mug.
import { COL, TAU, hash, clamp } from '../kit.js';

const COFFEE = '#5b3a1e', COFFEE_IN = '#74492a', COFFEE_EDGE = '#3c2411';

function shape(c, cx, cy, rx, ry, s, k = 1) {
  const N = 40, P = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, r = k * (1 + .11 * Math.sin(3 * a + s) + .07 * Math.sin(5 * a + 2.3 * s) + .04 * Math.sin(8 * a + .7 * s) + .025 * Math.sin(13 * a + s * 1.9));
    P.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  c.beginPath();
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let s0 = m(P[N - 1], P[0]); c.moveTo(s0[0], s0[1]);
  for (let i = 0; i < N; i++) { const p = P[i], q = m(P[i], P[(i + 1) % N]); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  c.closePath();
}

// puddle centred (cx, cy), radii rx × ry; seed s. o.drips (0..1) runs drips down to o.dripY + their length.
export function blob(c, cx, cy, rx, ry, s, o = {}) {
  if (rx < 1 || ry < 1) return;
  c.save();
  // splatter droplets round the edge
  for (let i = 0; i < (o.drops ?? 6); i++) {
    const a = hash(i * 3.3 + s) * TAU, rr = 1.12 + hash(i * 7.1 + s) * .3, r = 2.5 + hash(i * 1.7 + s) * 5 * clamp(rx / 80);
    c.fillStyle = COFFEE; c.beginPath(); c.arc(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr, r, 0, TAU); c.fill();
  }
  // drips running down
  const dr = o.drips || 0;
  if (dr > 0) for (let i = 0; i < (o.nd ?? 4); i++) {
    const x = cx + (hash(i * 5.9 + s) - .5) * rx * 1.3, len = (30 + hash(i * 2.3 + s) * 70) * dr, y0 = cy, y1 = (o.dripY ?? cy + ry) + len, w = 7 + hash(i + s) * 5;
    c.fillStyle = COFFEE; c.beginPath(); c.moveTo(x - w / 2, y0); c.lineTo(x + w / 2, y0); c.lineTo(x + w * .35, y1); c.arc(x, y1, w * .55, 0, Math.PI); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w * .25, y1 - len * .6, 2, len * .4);
  }
  shape(c, cx, cy, rx, ry, s); c.fillStyle = COFFEE; c.fill(); c.strokeStyle = COFFEE_EDGE; c.lineWidth = 2; c.stroke();
  if (!o.flat) { shape(c, cx - rx * .06, cy - ry * .1, rx * .74, ry * .66, s + 1.3); c.fillStyle = COFFEE_IN; c.fill(); }
  else { shape(c, cx - rx * .04, cy - ry * .06, rx * .82, ry * .7, s + 1.3); c.fillStyle = '#634022'; c.fill(); }
  // gloss: a soft streak and a sharp spark
  c.save(); c.translate(cx - rx * .32, cy - ry * .38); c.rotate(-.12); c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.ellipse(0, 0, rx * .3, Math.max(2, ry * .11), 0, 0, TAU); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(cx + rx * .05, cy - ry * .45, Math.max(2, ry * .07), 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,240,220,.25)'; c.beginPath(); c.ellipse(cx + rx * .35, cy + ry * .25, rx * .16, ry * .08, .2, 0, TAU); c.fill();
  c.restore();
}

// flat mug: bottom-left at (x - w/2, desk), turned `rot` rad about its bottom-right corner (clockwise = toward +x)
export function mug(c, x, desk, w, h, rot) {
  c.save(); c.translate(x + w / 2, desk); c.rotate(rot);
  // shadow on the desk only while upright
  if (rot < .3) { c.fillStyle = 'rgba(27,34,51,.12)'; c.beginPath(); c.ellipse(-w / 2, 2, w * .6, 6, 0, 0, TAU); c.fill(); }
  // handle (left)
  c.strokeStyle = '#d3cfc7'; c.lineWidth = 12; c.beginPath(); c.arc(-w + 2, -h * .52, h * .19, Math.PI * .5, Math.PI * 1.5); c.stroke();
  c.strokeStyle = '#f6f3ee'; c.lineWidth = 7; c.beginPath(); c.arc(-w + 2, -h * .52, h * .19, Math.PI * .5, Math.PI * 1.5); c.stroke();
  // body
  c.fillStyle = '#f6f3ee'; c.beginPath(); c.roundRect(-w, -h, w, h, [4, 4, 14, 14]); c.fill();
  c.strokeStyle = '#d3cfc7'; c.lineWidth = 2; c.stroke();
  c.fillStyle = COL.accent; c.fillRect(-w + 1, -h * .66, w - 2, 12);
  // coffee at the rim (empties as it tips)
  const full = clamp(1 - rot / .9);
  const ry = 7 + 7 * clamp(rot / 1.4);   // the mouth opens toward the viewer as it lies down
  c.fillStyle = '#f6f3ee'; c.beginPath(); c.ellipse(-w / 2, -h, w / 2, ry + 2, 0, 0, TAU); c.fill(); c.strokeStyle = '#d3cfc7'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#4a2e18'; c.beginPath(); c.ellipse(-w / 2, -h, w / 2 - 6, ry - 2, 0, 0, TAU); c.fill();
  if (full > 0) { c.globalAlpha = full; c.fillStyle = COFFEE_IN; c.beginPath(); c.ellipse(-w / 2, -h + 1, w / 2 - 7, ry - 3, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-w / 2 - 10, -h, 10, 1.6, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
  c.restore();
}
