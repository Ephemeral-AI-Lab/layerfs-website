// Act 0 (a0_open), 0–6.6: the 1.0 logo moment, quicker. The mark builds (blue line with dots draws, the light-blue
// caret drops in), "LayerFS" types beside it, 2.8 the green "v2.0 OFFICIAL RELEASE" stamp pops.
// 2.95–3.4 the lock-up shrinks and rises a little; 2.9–4.3 eight agents (critters in round chips, each with a tiny
// machine badge) drift in and gather round it. 4.35–5.5 git worktree folders (wt-1…, each with a "target/" tag) drop
// onto a pile beside the logo while a disk bar fills toward red; 5.56–5.86 the pile snaps into one small LayerFS Store
// chip and the bar drops back to green, just as the push-up into act 1 starts (5.8).
import { W, H, COL, SANS, MONO, seg, eo, eio, ei, back, lerp, clamp, TAU, popS, sprite, txt, rr, ev, ring, providerIcon, hash } from '../kit.js';
import { drawLogo } from '../art.js';

// desk/assets/logo.svg (200×200 box)
const LOGO_A = new Path2D('M88.5 22 L111.5 22 L170 135 L148.5 135 L100 49.5 L51.5 135 L30 135 Z');
const V = [[27, 161], [57, 161], [100, 117], [143, 161], [173, 161]];
const VL = (() => { const s = [0]; for (let i = 1; i < V.length; i++) s.push(s[i - 1] + Math.hypot(V[i][0] - V[i - 1][0], V[i][1] - V[i - 1][1])); return s; })();
const DOTS = [[0, 27, 161], [2, 100, 117], [4, 173, 161]];   // [vertex index, x, y]

// timeline
const T = { line: [0.25, 1.0], caret: [0.95, 1.4], move: [1.45, 2.0], type: 2.02, cps: 11, slide: [2.62, 2.92], pill: 2.88, settle: [3.0, 3.5],
  agents: 2.9, agStep: .12, agD: .62, wt: 4.3, wtStep: .15, wtD: .3, snap: [5.56, 5.86], chip: 5.8, drain: [5.62, 5.98] };
const WORD = 'LayerFS', WS = 190, LS = -WS * .025;           // wordmark size and tracking
const LOGO0 = 400, LOGO1 = 238, Y0 = 600;                     // logo box size at the start and in the lock-up; lock-up centre line
const PILL = { w: 286, h: 150, gap: 54 };
// after the settle the lock-up is drawn scaled by LK.s about its own centre, which moves to (LK.x, LK.y)
const LK = { s: .76, x: 880, y: 530 };
// agents: critter, ring colour, machine badge, angle (deg) on the ellipse round the lock-up
const AG = [['frog', COL.green, 'laptop', 192], ['ghost', COL.search, 'linux', 163], ['crab', COL.orange, 'cloud', 136], ['bot', COL.accent, 'apple', 111],
  ['penguin', COL.ink, 'server', 87], ['jelly', COL.release, 'laptop', 63], ['axolotl', COL.cart, 'cloud', 38], ['snail', COL.mustard, 'linux', 12]];
const ELL = { rx: 650, ry: 300 };
const agPos = i => { const a = AG[i][3] * Math.PI / 180; return [LK.x + Math.cos(a) * ELL.rx, LK.y + Math.sin(a) * ELL.ry]; };
// worktree pile beside the lock-up (right), disk bar right of it
const PILE = { x: 1650, base: 905, step: 50, fw: 150, fh: 64, n: 7 };
const DISK = { x: 1812, y0: 905, y1: 585, w: 30 };

function logo(c, cx, cy, size, t) {
  // cx, cy: centre of the mark's content (x 27..173, y 22..161 → centre 100, 91.5)
  const k = size / 200;
  c.save(); c.translate(cx - 100 * k, cy - 91.5 * k); c.scale(k, k);
  // caret drops in from above with a little bounce
  const u = seg(t, T.caret[0], T.caret[1]);
  if (u > 0) {
    const y = (1 - back(u, 2.2)) * -150;
    c.save(); c.globalAlpha = clamp(u * 3); c.translate(0, y);
    c.fillStyle = COL.logo; c.strokeStyle = COL.logo; c.lineWidth = 2; c.lineJoin = 'round'; c.fill(LOGO_A); c.stroke(LOGO_A); c.restore();
  }
  // the blue line draws on, dots pop as it reaches them
  const p = eio(seg(t, T.line[0], T.line[1])) * VL[VL.length - 1];
  if (p > 0) {
    c.strokeStyle = COL.accent; c.lineWidth = 10.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(V[0][0], V[0][1]);
    for (let i = 1; i < V.length; i++) { if (VL[i] <= p) c.lineTo(V[i][0], V[i][1]); else { const f = (p - VL[i - 1]) / (VL[i] - VL[i - 1]); c.lineTo(lerp(V[i - 1][0], V[i][0], f), lerp(V[i - 1][1], V[i][1], f)); break; } }
    c.stroke();
  }
  for (const [i, x, y] of DOTS) {
    const td = T.line[0] + (i === 0 ? 0 : dotTime(i)), s = popS(t, td, .3);
    if (s <= 0) continue;
    c.fillStyle = COL.accent; c.beginPath(); c.arc(x, y, 15.5 * s, 0, TAU); c.fill();
  }
  c.restore();
}
// when the eased line head reaches vertex i (invert eio numerically; pure)
function dotTime(i) {
  const goal = VL[i] / VL[VL.length - 1]; let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (eio(m) < goal) lo = m; else hi = m; }
  return lo * (T.line[1] - T.line[0]);
}
function wordW(c, s) { c.font = `700 ${WS}px ${SANS}`; c.letterSpacing = LS + 'px'; const w = c.measureText(s).width; c.letterSpacing = '0px'; return w; }

function pill(c, x, y, s, rot) {
  if (s <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const { w, h } = PILL;
  c.shadowColor = 'rgba(27,34,51,.16)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
  c.fillStyle = COL.green; rr(c, -w / 2, -h / 2, w, h, 16); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; rr(c, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 10); c.stroke();
  txt(c, 'v2.0', 0, -14, { size: 104, wt: 700, font: SANS, col: '#fff', align: 'center', ls: -3 });
  txt(c, 'OFFICIAL RELEASE', 0, 46, { size: 21, wt: 600, font: MONO, col: '#fff', align: 'center', ls: 4.5 });
  c.restore();
}

// ---- agents ------------------------------------------------------------------------------------
// tiny machine glyphs (navy ink), centred at (0, 0), about 20 px
function machine(c, kind) {
  c.fillStyle = COL.ink; c.strokeStyle = COL.ink; c.lineJoin = 'round'; c.lineCap = 'round';
  if (kind === 'laptop') { c.lineWidth = 2.4; rr(c, -8, -8, 16, 11, 2); c.stroke(); c.fillRect(-11, 5, 22, 3); }
  else if (kind === 'server') { for (const y of [-9, -1.5, 6]) { c.lineWidth = 2; rr(c, -8, y - 3, 16, 6.5, 1.5); c.stroke(); c.fillStyle = COL.green; c.fillRect(3, y - .8, 2.6, 2.6); c.fillStyle = COL.ink; } }
  else if (kind === 'cloud') { c.beginPath(); c.arc(-4.5, 2, 5, Math.PI * .5, Math.PI * 1.5); c.arc(1, -3, 6.5, Math.PI * 1.05, Math.PI * 1.95); c.arc(6, 2, 5, -Math.PI * .5, Math.PI * .5); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.font = `700 6.5px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VM', .8, 2.4); }
  else providerIcon(c, kind, 0, 0, 19);
}
// one agent chip: white disc, coloured ring, the critter inside, machine badge lower right
function chip(c, i, x, y, s, a) {
  const [nm, col, kind] = AG[i], R = 40;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  c.save(); c.shadowColor = 'rgba(27,34,51,.14)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = '#fdfcfa'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R - 2, 0, TAU); c.stroke();
  c.save(); c.beginPath(); c.arc(0, 0, R - 4, 0, TAU); c.clip(); sprite(c, nm, 0, 25, 50, { shadow: false }); c.restore();
  // badge
  c.save(); c.translate(R * .74, R * .74);
  c.shadowColor = 'rgba(27,34,51,.16)'; c.shadowBlur = 8; c.shadowOffsetY = 2; c.fillStyle = '#fff'; rr(c, -15, -15, 30, 30, 8); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = '#dfe2e8'; c.lineWidth = 1.5; rr(c, -15, -15, 30, 30, 8); c.stroke();
  machine(c, kind); c.restore();
  c.restore();
}
const agT = i => T.agents + i * T.agStep;
function agents(c, t) {
  AG.forEach((_, i) => {
    const t0 = agT(i), u = seg(t, t0, t0 + T.agD); if (u <= 0) return;
    const [x1, y1] = agPos(i), a = AG[i][3] * Math.PI / 180;
    // drift in from further out along the same direction, with a soft overshoot and a lazy wave
    const e = back(u, 1.4), far = 1 - e;
    const x = x1 + Math.cos(a) * 420 * far, y = y1 + Math.sin(a) * 200 * far + Math.sin(u * Math.PI) * -18;
    // settled: a gentle float
    const hp = 0, bob = u >= 1 ? Math.sin((t - t0) * 2.6 + i * 1.3) * 3.5 : 0;
    chip(c, i, x, y + bob - hp, lerp(.6, 1.12, eo(u)), clamp(u * 3));
  });
}

// ---- worktree pile and disk bar -------------------------------------------------------------------
const wtT = k => T.wt + k * T.wtStep;
function folderAt(c, k, x, y, rot, s, a) {
  const { fw, fh } = PILE;
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.save(); c.shadowColor = 'rgba(27,34,51,.16)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
  // back flap with the tab
  c.fillStyle = '#d9a52f'; c.beginPath(); c.moveTo(-fw / 2, -fh / 2 + 4); c.lineTo(-fw / 2, -fh / 2 - 6); c.quadraticCurveTo(-fw / 2, -fh / 2 - 10, -fw / 2 + 4, -fh / 2 - 10);
  c.lineTo(-fw / 2 + 46, -fh / 2 - 10); c.lineTo(-fw / 2 + 56, -fh / 2); c.lineTo(fw / 2, -fh / 2); c.lineTo(fw / 2, -fh / 2 + 4); c.closePath(); c.fill();
  c.fillStyle = COL.mustard; rr(c, -fw / 2, -fh / 2, fw, fh, 6); c.fill(); c.restore();
  c.strokeStyle = 'rgba(160,112,20,.35)'; c.lineWidth = 1.5; rr(c, -fw / 2 + .75, -fh / 2 + .75, fw - 1.5, fh - 1.5, 6); c.stroke();
  txt(c, 'wt-' + (k + 1), -fw / 2 + 14, -3, { size: 19, wt: 600, col: COL.ink });
  // "target/" tag
  c.font = `600 12px ${MONO}`; const tw = c.measureText('target/').width + 12;
  c.fillStyle = COL.orange; rr(c, fw / 2 - tw - 8, fh / 2 - 23, tw, 17, 4); c.fill();
  txt(c, 'target/', fw / 2 - 8 - tw / 2, fh / 2 - 14, { size: 12, wt: 600, col: '#fff', align: 'center' });
  c.restore();
}
function pile(c, t) {
  if (t < T.wt - .05) return;
  const snap = seg(t, T.snap[0], T.snap[1]);
  // how many have landed, for the sway and the disk
  let landed = 0; for (let k = 0; k < PILE.n; k++) if (t >= wtT(k) + T.wtD) landed++;
  const sway = Math.sin((t - T.wt) * 7.5) * .012 * landed * (1 - snap);
  for (let k = 0; k < PILE.n; k++) {
    const t0 = wtT(k), u = seg(t, t0, t0 + T.wtD); if (u <= 0) continue;
    const jit = (hash(k * 2.3 + 1) - .5) * .09, off = (hash(k * 5.7) - .5) * 26;
    // resting place: stacked, leaning more the higher it is
    const rx = PILE.x + off + sway * k * 40, ry = PILE.base - PILE.fh / 2 - k * PILE.step, rrot = jit + sway * k;
    let x, y, rot, s = 1, a = 1;
    if (u < 1) {
      // dropped in from above the frame, turning as it falls
      const e = ei(u);
      x = rx + (1 - e) * (hash(k * 9.1) - .5) * 120; y = lerp(-90, ry, e); rot = (1 - e) * (hash(k * 4.4) - .5) * 1.4 + rrot;
    } else {
      const land = t - (t0 + T.wtD), sq = land < .2 ? Math.exp(-land * 18) * Math.sin(land * 40) * .05 : 0;
      x = rx; y = ry; rot = rrot; s = 1 + sq;
    }
    if (snap > 0) {
      // top first: each folder is pulled into the chip, shrinking
      const d = (PILE.n - 1 - k) / PILE.n * .45, v = ei(seg(snap, d, d + .55));
      x = lerp(x, PILE.x, v); y = lerp(y, PILE.base - 40, v); s *= lerp(1, .15, v); rot *= 1 - v; a = 1 - seg(v, .7, 1);
    }
    if (a > 0) folderAt(c, k, x, y, rot, s, a);
  }
  // the LayerFS Store chip
  const cs = popS(t, T.chip, .4);
  if (cs > 0) {
    const cx = PILE.x, cy = PILE.base - 40, w = 196, h = 76;
    c.save(); c.translate(cx, cy); c.scale(cs, cs);
    c.save(); c.shadowColor = 'rgba(47,91,181,.28)'; c.shadowBlur = 26; c.shadowOffsetY = 6; c.fillStyle = '#e8eef9'; rr(c, -w / 2, -h / 2, w, h, 12); c.fill(); c.restore();
    c.strokeStyle = COL.accent; c.lineWidth = 3; rr(c, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 11); c.stroke();
    drawLogo(c, -w / 2 + 12, -26, 54);
    txt(c, 'Store', -w / 2 + 76, -9, { size: 24, wt: 600, col: COL.accent });
    txt(c, 'LAYERFS', -w / 2 + 77, 17, { size: 11.5, wt: 600, col: COL.mute, ls: 2.6 });
    c.restore();
    ring(c, cx, cy, t, T.chip, { d: .5, r: 120, col: COL.accent, lw: 4 });
  }
  // the disk bar: fills a step per folder, green → orange → red, a nervous jiggle near the top; drains on the snap
  const ba = clamp(seg(t, T.wt - .05, T.wt + .2));
  let f = .1; for (let k = 0; k < PILE.n; k++) f += .12 * eo(seg(t, wtT(k) + T.wtD - .05, wtT(k) + T.wtD + .15));
  f = lerp(f, .14, eio(seg(t, T.drain[0], T.drain[1])));
  const hot = clamp((f - .35) / .55), jig = f > .75 ? Math.sin(t * 60) * 1.6 * (f - .75) / .2 : 0;
  const col = hot < .5 ? mixC(COL.green, COL.mustard, hot * 2) : mixC(COL.mustard, COL.red, (hot - .5) * 2);
  const { x, y0, y1, w } = DISK, L = y0 - y1;
  c.save(); c.globalAlpha = ba; c.translate(jig, 0);
  c.fillStyle = '#eceae4'; rr(c, x - w / 2, y1, w, L, w / 2); c.fill();
  c.strokeStyle = '#d6d3cc'; c.lineWidth = 2; rr(c, x - w / 2, y1, w, L, w / 2); c.stroke();
  c.save(); rr(c, x - w / 2, y1, w, L, w / 2); c.clip(); c.fillStyle = col; c.fillRect(x - w / 2, y0 - L * f, w, L * f);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w / 2 + 6, y0 - L * f + 6, 5, Math.max(0, L * f - 12)); c.restore();
  txt(c, 'DISK', x, y0 + 24, { size: 13, wt: 600, col: COL.mute, ls: 2.6, align: 'center' });
  c.restore();
}
const mixC = (a, b, u) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u))).join(',')})`; };

export function draw(c, t) {
  c.save();
  // the settle: shrink a little about the lock-up's centre and rise
  const su = eio(seg(t, T.settle[0], T.settle[1]));
  if (su > 0) { const k = lerp(1, LK.s, su); c.translate(lerp(W / 2, LK.x, su), lerp(Y0, LK.y, su)); c.scale(k, k); c.translate(-W / 2, -Y0); }
  // lock-up geometry: [mark][gap][LayerFS][gap][pill], centred; before the pill it is centred without it
  const markW = 146 / 200 * LOGO1, gap1 = 46, ww = wordW(c, WORD);
  const wNo = markW + gap1 + ww, wAll = wNo + PILL.gap + PILL.w;
  const sl = eio(seg(t, T.slide[0], T.slide[1]));
  const x0 = lerp(W / 2 - wNo / 2, W / 2 - wAll / 2, sl);
  const mv = eio(seg(t, T.move[0], T.move[1]));
  const markCx = lerp(W / 2, x0 + markW / 2, mv), size = lerp(LOGO0, LOGO1, mv);
  // the mark: content centred on (markCx, Y0); its baseline dots sit a little below the word's centre
  logo(c, markCx, lerp(Y0 - 10, Y0 - 6, mv), size, t);

  // wordmark types beside the mark
  const n = clamp(Math.floor((t - T.type) * T.cps), 0, WORD.length);
  const wx = x0 + markW + gap1, wy = Y0 + 4;
  if (n > 0 && mv >= 1) {
    const s = WORD.slice(0, n), a = s.slice(0, 5), b = s.slice(5);
    txt(c, a, wx, wy, { size: WS, wt: 700, font: SANS, col: COL.ink, ls: LS });
    if (b) txt(c, b, wx + wordW(c, 'Layer'), wy, { size: WS, wt: 700, font: SANS, col: COL.accent, ls: LS });
  }
  // text cursor while typing
  const tEnd = T.type + WORD.length / T.cps;
  if (t > T.type - .2 && t < tEnd + .25 && mv >= 1) {
    const cx = wx + (n > 0 ? wordW(c, WORD.slice(0, n)) + 8 : 0);
    if (t < tEnd || Math.floor((t - tEnd) * 4) % 2 === 0) { c.fillStyle = COL.accent; c.fillRect(cx, wy - WS * .36, 9, WS * .74); }
  }

  // v2.0 pill
  pill(c, x0 + wNo + PILL.gap + PILL.w / 2, Y0 + 6, popS(t, T.pill, .42), -0.035 * eo(seg(t, T.pill, T.pill + .5)));

  c.restore();
  agents(c, t);
  pile(c, t);
}

export function events(e) {
  ev(e, T.line[0], 'route', W / 2, { d: +(T.line[1] - T.line[0]).toFixed(2), n: 3, v: .7 });
  DOTS.forEach(([i], k) => ev(e, T.line[0] + (i === 0 ? 0 : dotTime(i)), 'pop', W / 2 + (k - 1) * 80, { k, v: .6 }));
  ev(e, T.caret[1] - .12, 'land', W / 2);
  ev(e, T.type, 'type', W / 2, { n: WORD.length, d: +(WORD.length / T.cps).toFixed(2), enter: false });
  ev(e, T.pill, 'pop', 1400, { big: true });
  ev(e, T.settle[0], 'slide', W / 2, { d: +(T.settle[1] - T.settle[0]).toFixed(2), v: .35 });
  AG.forEach((_, i) => ev(e, agT(i) + T.agD * .55, 'pop', agPos(i)[0], { k: i, v: .4 }));
  for (let k = 0; k < PILE.n; k++) ev(e, wtT(k) + T.wtD, 'stack', PILE.x, { k, v: .55 });
  ev(e, T.snap[0], 'merge', PILE.x, { v: .6 });
  ev(e, T.chip, 'pop', PILE.x, { k: 2, v: .7 });
}
