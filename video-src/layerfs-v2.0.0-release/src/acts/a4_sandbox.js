// Act 4 — sandboxes (51.5–64.4). Six Sandbox trays (3×2). Each tray is a little stack: the host plate at the bottom,
// a box layer (Docker container, or a VM) above it, and the Workspace tiles inside the box. Tabs carry the provider icon.
// 52.4–53.3 build on clean paper (after the chapter 02 card): the Store pops, the six trays rise in 0.08 s apart, their
// Workspace tiles and owners pop. 52.4–55.9 every tray is Docker. 56.0 / 56.5: two trays flip to Apple container and Lima (their box becomes a "VM").
// 59.0 / 59.5 the big moment: dev → macOS and work → Linux, native: the box lifts away, the Workspace drops straight onto
// the host plate (cobalt, "no VM"), the tray pops larger with a cobalt outline while the others dim.
// 60–63 the mount → run → commit → unmount strips step on the beat (secondary); commits fly to the Store. 62.2 penguin.
import { W, H, COL, PAPER, txt, rr, card, sprite, hop, popS, route, ring, storeBox, measure, providerIcon, seg, eo, ei, eio, clamp, lerp, TAU, ev } from '../kit.js';
import { drawWsTile, SIZES } from '../art.js';

const BUILD = 52.4, STEP0 = 60.0, STEP1 = 63.0, PENG = 62.2, NATIVE = [59.0, 59.5];
const TW = 360, TH = 250, COLS = [520, 910, 1300], ROWS = [436, 756];   // tray centre x per column, tray top y per row
const PROV = {
  docker: { label: 'Docker', icon: 'docker', kind: 'container' },
  applec: { label: 'Apple container', icon: 'apple', kind: 'vm' },
  lima: { label: 'Lima', icon: 'lima', kind: 'vm' },
  macos: { label: 'macOS', icon: 'apple', kind: 'native', host: 'macOS host' },
  linux: { label: 'Linux', icon: 'linux', kind: 'native', host: 'Linux host' },
};
const TRAYS = [
  { name: 'dev', who: 'frog', tiles: [['dev:cart', 'cart']], to: 'macos', at: NATIVE[0] },
  { name: 'tests', who: 'frog', tiles: [['tests:cart', 'cart'], ['tests:search', 'search']], to: 'applec', at: 56.0 },
  { name: 'work', who: 'ghost', tiles: [['work:cart', 'cart']], to: 'linux', at: NATIVE[1] },
  { name: 'bench', who: 'crab', tiles: [['bench:search', 'search']], to: 'lima', at: 56.5 },
  { name: 'api', who: 'crab', tiles: [['api:search', 'search']], to: 'docker' },
  { name: 'ui', who: 'bot', tiles: [['ui:search', 'search']], to: 'docker' },
].map((tr, k) => ({ ...tr, k, col: k % 3, x: COLS[k % 3], top: ROWS[Math.floor(k / 3)], native: PROV[tr.to].kind === 'native' }));
// build-in: the Store first, then each tray rises in; its tiles and owner follow
const STORE_IN = BUILD, TRAY0 = BUILD + .1, TRAY_STEP = .08, TRAY_D = .3;
for (const tr of TRAYS) { tr.inT = TRAY0 + tr.k * TRAY_STEP; tr.tileT = tr.tiles.map((_, j) => tr.inT + .12 + j * .08); }
const STORE = { x: 1610, y: 456, w: 240, h: 360 }, C0 = 38;
const STEPS = ['mount', 'run', 'commit', 'unmount'];
const provAt = (tr, t) => (tr.at != null && t >= tr.at + .2) ? tr.to : 'docker';
const stepAt = (tr, t) => { if (t < STEP0 || t >= STEP1) return -1; const b = Math.floor((t - STEP0) / .5 + 1e-6) - tr.col; return b < 0 ? -1 : b % 4; };
const FLY = .6;
const COMMITS = []; for (let k = 0; k < 6; k++) for (let cyc = 0; cyc < 2; cyc++) { const t0 = STEP0 + ((k % 3) + 2 + cyc * 4) * .5; if (t0 < STEP1) COMMITS.push({ k, t0 }); }
COMMITS.sort((a, b) => a.t0 - b.t0 || a.k - b.k); COMMITS.forEach((m, i) => { m.i = i; });
const nearCommit = (tr, t, a, b) => COMMITS.filter(m => m.k === tr.k).map(m => m.t0).find(t0 => t > t0 + a && t < t0 + b);
const slot = i => { const cs = 26 * 1.05, gap = cs * .32, cols = Math.floor((STORE.w - 40 + gap) / (cs + gap)); return [STORE.x + 20 + (i % cols) * (cs + gap) + cs / 2, STORE.y + 20 + 26 * 2.7 + Math.floor(i / cols) * (cs + gap) + cs / 2]; };
// emphasis of the native trays (0..1) and the dimming of the rest during the native moment
const nativeE = (tr, t) => tr.native ? clamp(popS(t, tr.at, .45)) : 0;
const dimRest = t => eo(seg(t, 59.0, 59.3)) * (1 - eo(seg(t, 60.1, 60.6)));

// tab: provider icon + "name · Provider", flips on its vertical axis between providers
function tab(c, tr, t) {
  const ft = tr.at ?? 1e9, f = seg(t, ft, ft + .4), p = PROV[provAt(tr, t)], nat = p.kind === 'native';
  const size = 15, isz = 26, iw = p.icon === 'lima' ? isz * 1.6 : isz, tw = measure(c, tr.name, size, 600) + measure(c, ' · ', size, 500) + measure(c, p.label, size, 600), w = 14 + iw + 10 + tw + 16, h = 46;
  const x = tr.x - TW / 2 + 14, cy = tr.top, sx = Math.max(.02, Math.abs(Math.cos(Math.PI * eio(f)))), lift = Math.sin(Math.PI * f) * 10;
  c.save(); c.translate(x + w / 2, cy - lift); c.scale(sx, 1); c.translate(-w / 2, 0);
  c.save(); c.shadowColor = 'rgba(27,34,51,.10)'; c.shadowBlur = 16; c.shadowOffsetY = 4; c.fillStyle = '#fdfcfa'; rr(c, 0, -h / 2, w, h, 8); c.fill(); c.restore();
  c.strokeStyle = nat ? COL.accent : '#d5dae3'; c.lineWidth = nat ? 2.5 : 1.5; rr(c, 0, -h / 2, w, h, 8); c.stroke();
  providerIcon(c, p.icon, 14 + iw / 2, 0, isz);
  let xx = 14 + iw + 10;
  xx += txt(c, tr.name, xx, 1, { size, wt: 600, col: COL.ink }); xx += txt(c, ' · ', xx, 1, { size, wt: 500, col: COL.mute });
  txt(c, p.label, xx, 1, { size, wt: 600, col: nat ? COL.accent : p.kind === 'vm' ? '#4d566a' : COL.ink });
  // "Docker was the only Sandbox": an orange outline on every Docker tab until 56
  const oa = p.label === 'Docker' ? eo(seg(t, 52.9, 53.4)) * (1 - seg(t, 55.9, 56.2)) : 0;
  if (oa > 0) { c.globalAlpha = oa; c.strokeStyle = COL.orange; c.lineWidth = 2.5; rr(c, -5, -h / 2 - 5, w + 10, h + 10, 11); c.stroke(); }
  c.restore();
  const ru = seg(t, ft + .38, ft + .85);
  if (ru > 0 && ru < 1) { const g = eo(ru) * 24; c.save(); c.globalAlpha = 1 - ru; c.strokeStyle = COL.accent; c.lineWidth = 3; rr(c, x - g / 2, cy - h / 2 - g / 2, w + g, h + g, 8 + g / 3); c.stroke(); c.restore(); }
}

function tray(c, tr, t) {
  const x0 = tr.x - TW / 2, y0 = tr.top, e = nativeE(tr, t), pk = provAt(tr, t), p = PROV[pk];
  // body
  c.save(); c.shadowColor = `rgba(27,34,51,${.09 + .08 * e})`; c.shadowBlur = 30 + 20 * e; c.shadowOffsetY = 8; c.fillStyle = '#fdfcfa'; rr(c, x0, y0, TW, TH, 10); c.fill(); c.restore();
  c.strokeStyle = e > 0 ? COL.accent : '#e1ded7'; c.lineWidth = e > 0 ? 3 : 1.5; rr(c, x0 + .75, y0 + .75, TW - 1.5, TH - 1.5, 10); c.stroke();
  // host plate
  const py = y0 + 160, ph = 28, nat = tr.native && t >= tr.at + .25, hu = tr.native ? eo(seg(t, tr.at + .25, tr.at + .55)) : 0;
  c.fillStyle = '#eceae4'; rr(c, x0 + 22, py, TW - 44, ph, 5); c.fill();
  txt(c, 'host', x0 + 34, py + ph / 2 + .5, { size: 12, wt: 600, col: '#9aa1ae', ls: 2 });
  if (hu > 0) {
    c.save(); c.globalAlpha = hu; c.fillStyle = '#e8eef9'; rr(c, x0 + 22, py, TW - 44, ph, 5); c.fill(); c.strokeStyle = COL.accent; c.lineWidth = 2; c.stroke();
    providerIcon(c, p.icon === 'docker' ? 'apple' : PROV[tr.to].icon, x0 + 40, py + ph / 2, 17);
    txt(c, PROV[tr.to].host, x0 + 56, py + ph / 2 + .5, { size: 14, wt: 600, col: COL.accent });
    // "no VM" chip
    c.font = '600 13px PM'; const cw = c.measureText('no VM').width + 16; c.fillStyle = COL.green; rr(c, x0 + TW - 30 - cw, py + 4, cw, ph - 8, 4); c.fill();
    txt(c, 'no VM', x0 + TW - 30 - cw / 2, py + ph / 2 + .5, { size: 13, wt: 600, col: '#fff', align: 'center' });
    c.restore();
  }
  // the box layer between host and Workspaces: container (Docker) or VM; the native trays lose it
  const bx = x0 + 28, by = y0 + 50, bw = TW - 56, bh = 104;
  const gone = tr.native ? eo(seg(t, tr.at, tr.at + .45)) : 0, bump = tr.at != null && !tr.native ? Math.sin(Math.PI * seg(t, tr.at, tr.at + .4)) * 6 : 0;
  if (gone < 1) {
    const kind = tr.native ? 'container' : p.kind;
    c.save(); c.globalAlpha = 1 - gone; c.translate(0, -gone * 46);
    const vm = kind === 'vm';
    c.fillStyle = vm ? '#efede8' : '#edf5fc'; rr(c, bx - bump, by - bump, bw + bump * 2, bh + bump * 2, 7); c.fill();
    c.strokeStyle = vm ? '#a9a497' : '#9fc6ea'; c.lineWidth = vm ? 2.5 : 2; if (!vm) c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    txt(c, vm ? 'VM' : 'container', bx + 12, by + 15, { size: 12, wt: 600, col: vm ? '#6f6a5e' : '#4b8fc8', ls: 2 });
    // a short stem: the box sits on the host
    c.fillStyle = vm ? '#a9a497' : '#9fc6ea'; c.fillRect(bx + bw / 2 - 1, by + bh, 2, py - by - bh);
    c.restore();
  }
  // native: the host's own mark, large, where the box used to be
  if (tr.native) { const mu = popS(t, tr.at + .35, .4); if (mu > 0) providerIcon(c, PROV[tr.to].icon, tr.x, y0 + 80, 50 * mu); }
  // Workspace tiles: in the box, or straight on the host plate once native
  const nt = tr.tiles.length, s = 1.55, tw = SIZES.wsTile[0] * s, gap = 16;
  const drop = tr.native ? seg(t, tr.at + .05, tr.at + .4) : 0, land = tr.native ? t - tr.at - .4 : -1;
  const yIn = by + bh / 2 + 6, yHost = py - SIZES.wsTile[1] * s / 2 - 2;
  tr.tiles.forEach(([name, br], j) => {
    let pp = popS(t, tr.tileT[j], .35); if (pp <= 0) return;
    const cx = tr.x + (j - (nt - 1) / 2) * (tw + gap);
    let cy = lerp(yIn, yHost, ei(drop)); if (land > 0 && land < .25) cy -= Math.sin(Math.PI * land / .25) * 7;
    const ct = nearCommit(tr, t, -.05, .3); if (ct != null) cy -= Math.sin(Math.PI * seg(t, ct - .05, ct + .3)) * 8;
    // unmount: the Workspace goes (dashed ghost), the next mount brings it back
    const b = Math.floor((t - STEP0) / .5 + 1e-6) - tr.col, si = stepAt(tr, t), bt = STEP0 + (b + tr.col) * .5;
    let a = 1;
    if (si === 3) { const u = seg(t, bt, bt + .25); a = 1 - eo(u); pp *= 1 - .25 * eo(u); }
    else if (si === 0 && b >= 4) { pp *= popS(t, bt, .3); a = clamp(seg(t, bt, bt + .3) * 3); }
    if (a < 1) { c.save(); c.globalAlpha = 1 - a; c.setLineDash([5, 4]); c.strokeStyle = '#c3c8d2'; c.lineWidth = 2; rr(c, cx - tw / 2, cy - 23, tw, 46, 7); c.stroke(); c.restore(); }
    if (pp > 0 && a > 0) card(c, drawWsTile, { name, branch: br }, SIZES.wsTile, cx, cy, s * pp, { shadow: .6, a });
  });
  // step strip (secondary)
  const sa = eo(seg(t, STEP0 - .3, STEP0 + .05)) * (1 - seg(t, 63.3, 63.6) * .55) * .9;
  if (sa > 0) {
    const si = stepAt(tr, t), f = 15, aw = measure(c, ' → ', f, 500), ws = STEPS.map(w => measure(c, w, f, 600)), tot = ws.reduce((a, b) => a + b, 0) + aw * 3;
    let x = tr.x - tot / 2; const y = y0 + 218;
    c.save(); c.globalAlpha = sa;
    STEPS.forEach((w, j) => {
      const on = j === si, bt = on ? (t - STEP0) % .5 : 1;
      txt(c, w, x, y, { size: f, wt: 600, col: on ? COL.accent : si >= 0 && j < si ? '#5d6577' : '#a3a9b6' });
      if (on) { c.fillStyle = COL.accent; c.fillRect(x, y + 12, ws[j] * eo(clamp(bt / .14)), 2.5); }
      x += ws[j]; if (j < 3) { txt(c, ' → ', x, y, { size: f, wt: 500, col: '#b9bec8' }); x += aw; }
    });
    c.restore();
  }
  tab(c, tr, t);
  // owner critter on the top edge
  const pc = popS(t, tr.inT + .2, .3);
  if (pc > 0) { const ct = nearCommit(tr, t, -.01, .7) ?? (tr.native && t > tr.at - .01 && t < tr.at + .7 ? tr.at : 0); const h = hop(t, ct, ct + .3, [x0 + TW - 32, y0], [x0 + TW - 32, y0], 18); sprite(c, tr.who, x0 + TW - 32, y0, 40 * pc, { lift: h.lift, sq: h.sq, flip: tr.col === 0 }); }
}

export function draw(c, t) {
  const dm = dimRest(t);
  const order = [...TRAYS.filter(tr => !tr.native), ...TRAYS.filter(tr => tr.native)];
  for (const tr of order) {
    const e = nativeE(tr, t), sc = 1 + .08 * e, cyT = tr.top + TH / 2;
    // build-in: rise from 50 px below with a soft pop
    const bu = seg(t, tr.inT, tr.inT + TRAY_D); if (bu <= 0) continue;
    const bs = bu < 1 ? lerp(.7, 1, popS(t, tr.inT, TRAY_D)) : 1, by = (1 - eo(bu)) * 50;
    c.save(); c.translate(tr.x, cyT + by); c.scale(sc * bs, sc * bs); c.translate(-tr.x, -cyT);
    tray(c, tr, t);
    c.restore();
    if (!tr.native && dm > 0) { c.save(); c.globalAlpha = .55 * dm; c.fillStyle = PAPER; c.fillRect(tr.x - TW / 2 - 8, tr.top - 40, TW + 16, TH + 48); c.restore(); }
    if (tr.native) { const u = seg(t, tr.at + .3, tr.at + .9); if (u > 0 && u < 1) { const g = eo(u) * 40; c.save(); c.globalAlpha = (1 - u) * .8; c.strokeStyle = COL.accent; c.lineWidth = 4 * (1 - u) + 1; rr(c, tr.x - TW / 2 - g, tr.top - g, TW + g * 2, TH + g * 2, 12 + g / 3); c.stroke(); c.restore(); } }
  }

  // the Store (1.0 box): the trays' commits land in it
  const landed = COMMITS.filter(m => t >= m.t0 + FLY).length, last = COMMITS.filter(m => t >= m.t0 + FLY).pop();
  const glow = last ? .45 * (1 - seg(t, last.t0 + FLY, last.t0 + FLY + .4)) : 0;
  const sp = popS(t, STORE_IN, .35); if (sp <= 0) return;
  c.save(); c.translate(STORE.x + STORE.w / 2, STORE.y + STORE.h / 2); c.scale(sp, sp); c.translate(-(STORE.x + STORE.w / 2), -(STORE.y + STORE.h / 2));
  storeBox(c, STORE.x, STORE.y, STORE.w, STORE.h, { count: 'C' + (C0 + landed), chunks: 6 + landed, sub: 'PostgreSQL', glow, chunkCol: i => i < 6 ? COL.accent : COL[TRAYS[COMMITS[i - 6].k].tiles[0][1]] });
  c.restore();
  for (const m of COMMITS) {
    const tr = TRAYS[m.k], u = seg(t, m.t0, m.t0 + FLY), col = COL[tr.tiles[0][1]];
    const from = [tr.x + 40, tr.top + 100], to = slot(6 + m.i);
    const at = v => { const e = eio(v); return [lerp(from[0], to[0], e), lerp(from[1], to[1], e) - Math.sin(Math.PI * v) * (80 + tr.k % 3 * 15)]; };
    if (u > 0 && u < 1) {
      c.save(); c.fillStyle = col;
      for (let g = 3; g >= 1; g--) { const [x, y] = at(Math.max(0, u - g * .05)); c.globalAlpha = .18 * (4 - g); c.fillRect(x - 6, y - 6, 12, 12); }
      const [x, y] = at(u); c.globalAlpha = 1; c.translate(x, y); c.rotate(u * 3); c.fillRect(-10, -10, 20, 20); c.restore();
    }
    ring(c, to[0], to[1], t, m.t0 + FLY, { d: .4, r: 34, lw: 3, col });
  }

  // penguin: pops beside the Store and waddles off right, toward act 5
  const p = popS(t, PENG, .35);
  if (p > 0) {
    const a = [1700, 990], b = [1790, 990], d = [1900, 990];
    const h1 = hop(t, 62.8, 63.15, a, b, 34), h2 = hop(t, 63.3, 63.65, b, d, 34), h = t < 63.3 ? h1 : h2;
    sprite(c, 'penguin', h.x, h.y, 78 * p, { lift: h.lift, sq: h.sq });
  }
}

export function events(E) {
  // build-in: quiet
  ev(E, STORE_IN, 'pop', STORE.x + 120, { k: 0, v: .35 });
  for (const tr of TRAYS) ev(E, tr.inT + TRAY_D * .6, 'stack', tr.x, { k: tr.k, v: .3 });
  let k = 0; for (const tr of TRAYS) tr.tileT.forEach(tt => ev(E, tt, 'pop', tr.x, { k: k++, v: .3 }));
  // 56 / 56.5: Apple container and Lima
  for (const tr of TRAYS) if (tr.at != null && !tr.native) { ev(E, tr.at, 'flip', tr.x, { k: tr.k }); ev(E, tr.at + .4, 'pop', tr.x, { k: 3 + tr.k }); }
  // 59 / 59.5: native macOS and Linux
  TRAYS.filter(tr => tr.native).forEach((tr, i) => { ev(E, tr.at, 'flip', tr.x, { k: i + 4 }); ev(E, tr.at, 'pop', tr.x, i ? { k: 6 } : { big: true }); ev(E, tr.at + .4, 'land', tr.x); });
  for (let b = 0; b < 6; b++) ev(E, STEP0 + b * .5, 'blink', 1100, { k: b % 4, v: .7 });
  for (const t0 of [...new Set(COMMITS.map(m => m.t0))]) { const ms = COMMITS.filter(m => m.t0 === t0); ev(E, t0 + .02, 'cube', TRAYS[ms[0].k].x, { v: .6 }); ev(E, t0 + FLY, 'arrive', STORE.x + 120, { v: .6 }); }
  ev(E, PENG, 'pop', 1700, { k: 7 });
  ev(E, 62.8, 'hop', 1720); ev(E, 63.15, 'land', 1790); ev(E, 63.3, 'hop', 1800); ev(E, 63.65, 'land', 1900);
}
