// Captions: a large tight sans headline, no section label or icon,
// top-left. Lines rise into view from behind a mask and leave upward the same way, as in the 1.0 film.
// Colour marks: {b:…} blue, {o:…} orange, {g:…} green, {r:…} red.
import { seg, eo, ei, clamp } from '/core/lib.js';
import { COL } from './cards.js';
import { NAVY } from './kit.js';
import { SUBS } from './subs.js';

const MARK = { b: COL.accent, o: COL.orange, g: COL.green, r: COL.red };
const X = 150, YL = 143, Y1 = 165, LH = 88, FS = 76;   // Y1 raised from 250 once the section label went

// [t0, t1, label, line1, line2?] in film time (= story time). An entry that repeats the previous line1 keeps it in place and adds line2.
export const CAPS = [
  [1.0, 2.9, '', 'Hello, we’re {b:back.}'],
  [2.9, 6.3, '', 'Many agents, {b:together.}', 'No more {o:worktree and Rust build pain.}'],
  [6.6, 9.0, 'LayerFS 1.0', 'Last time: {b:six ideas.}'],
  [9.0, 11.9, 'LayerFS 1.0', 'Last time: {b:six ideas.}', 'Some were {o:promises.}'],
  [12.0, 15.1, 'LayerFS 1.0', '2.0 makes them {g:real.}'],
  [16.6, 19.6, 'Decentralized Multiagent Coordination', 'SQLite: {b:one computer.}'],
  [20.0, 23.6, 'Decentralized Multiagent Coordination', 'PostgreSQL: {b:every computer.}'],
  [24.5, 27.6, 'Decentralized Multiagent Coordination', 'Many agents, {b:many computers.}', '{b:One project.}'],
  [28.0, 31.6, 'Decentralized Multiagent Coordination', 'One shared history,', '{g:always in sync.}'],
  [32.0, 36.0, 'Decentralized Multiagent Coordination', 'Every tool call, {b:recorded.}'],
  [36.0, 44.6, 'Decentralized Multiagent Coordination', 'Every tool call, {b:recorded.}', 'Same Branch: {g:seen at once.}'],
  [44.6, 46.7, 'Decentralized Multiagent Coordination', 'Worried about {o:conflicts?}'],
  [46.8, 52.3, 'Decentralized Multiagent Coordination', 'Caught at {b:tool call time.}', '{g:Last-writer-wins} rule to coordinate.'],
  [52.4, 55.6, 'Expanded Sandbox Platforms', 'Docker was the {o:only} Sandbox.'],
  [56.0, 58.7, 'Expanded Sandbox Platforms', 'Now: {b:Apple container} and {b:Lima.}'],
  [59.0, 64.3, 'Expanded Sandbox Platforms', 'Most importantly, new options:', 'run {b:natively} on {b:macOS or Linux.}'],
  [64.6, 66.4, 'Backup', 'Think we forgot about {b:SQLite?}'],
  [66.4, 67.7, 'Backup', 'Think we forgot about {b:SQLite?}', 'Now with {g:backups.}'],
  [67.8, 69.7, 'Backup', 'Your data, {g:safe.}'],
  [69.8, 72.3, 'Backup', '{b:MinIO} or {b:Cloudflare R2.}'],
  [72.4, 74.2, 'Backup', 'New laptop? {g:Restore.}'],
  [74.3, 76.5, 'Ultra Storage Optimization', 'Now, what does all', 'that history {o:cost?}'],
  [76.6, 80.3, 'Ultra Storage Optimization', '1.0: storage already', '{g:strongly optimized.}'],
  [80.4, 85.9, 'Ultra Storage Optimization', 'Dropped Branches?', 'Bytes {o:still stored.}'],
  [86.0, 89.6, 'Ultra Storage Optimization', '2.0 {g:doubles down:}', '{g:compaction.}'],
  [90.0, 93.4, 'Ultra Storage Optimization', 'Live history kept.', '{g:Dead bytes gone.}'],
  [96.8, 105.9, 'Real Case', 'LayerFS, built in {b:LayerFS,} recursively.', '{b:186 Branches,} {b:2,603 commits.}'],
  [106.0, 109.4, 'Real Case', 'All in {g:2.1 GiB:}', 'smaller than one worktree’s {o:Rust build.}'],
  [110.6, 112.7, 'Benchmarks', 'We built our own', '{b:benchmarks.}'],
  [112.8, 114.6, 'Benchmarks', 'Speed, storage,', 'and {g:correctness.}'],
];
export const NOTES = [[24.0, 51.4, 'illustrative · real 2.0 commands'], [64.4, 73.2, 'illustrative'], [74.5, 93.4, 'illustrative']];
export const FADE = [135.0, 135.9];
// caption ink switches to light while the picture is dark (act 5's lights-out); main.js sets this per frame
let DARK = 0; export const setDark = d => { DARK = d; };

const parse = s => { const out = []; let i = 0; const re = /\{([bogr]):([^}]*)\}/g; let m; while ((m = re.exec(s))) { if (m.index > i) out.push([s.slice(i, m.index), null]); out.push([m[2], MARK[m[1]]]); i = re.lastIndex; } if (i < s.length) out.push([s.slice(i), null]); return out; };
export const plain = s => s.replace(/\{[bogr]:([^}]*)\}/g, '$1');
const mix = (a, b, u) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };

export function makeHud() {
  const cv = document.getElementById('hud'), c = cv.getContext('2d');
  const clean = new URLSearchParams(location.search).has('nosub'), subs = !new URLSearchParams(location.search).has('nosubtitles');   // burned-in subtitles are on; ?nosubtitles hides them
  const boxes = [];
  // one headline line, masked: rises in over .45 s, leaves upward over .35 s
  function line(s, y, pin, pout) {
    const off = (1 - eo(pin)) * FS * 1.15 - ei(pout) * FS * 1.15; if (pin <= 0 || pout >= 1) return 0;
    c.save(); c.beginPath(); c.rect(0, y - FS * 1.0, 1920, FS * 1.32); c.clip();
    c.font = `600 ${FS}px IS`; c.letterSpacing = '-2.4px'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const ink = mix('#1b2233', '#eef1f7', DARK);
    let xx = X; for (const [txt, col] of parse(s)) { c.fillStyle = col || ink; c.fillText(txt, xx, y + off); xx += c.measureText(txt).width; }
    c.letterSpacing = '0px'; c.restore(); return xx - X;
  }
  function render(t) {
    c.clearRect(0, 0, 1920, 1080); boxes.length = 0;
    const fa = seg(t, FADE[0], FADE[1]);
    if (clean) { if (fa > 0) { c.fillStyle = `rgba(250,249,246,${eo(fa)})`; c.fillRect(0, 0, 1920, 1080); } return; }
    CAPS.forEach((k, i) => {
      const [t0, t1, label, l1, l2] = k, prev = CAPS[i - 1], next = CAPS[i + 1];
      const cont = prev && prev[3] === l1 && Math.abs(prev[1] - t0) < .05, goes = !(next && next[3] === l1 && Math.abs(next[0] - t1) < .05);
      if (t < t0 - .01 || t > t1 + .4) return;
      const pin = cont ? 1 : seg(t, t0, t0 + .45), pout = goes ? seg(t, t1, t1 + .35) : 0;
      const w1 = line(l1, Y1, pin, pout);
      let w2 = 0; if (l2) w2 = line(l2, Y1 + LH, seg(t, t0, t0 + .45), pout);
      boxes.push({ id: 'cap' + i, text: plain(l1) + (l2 ? ' ' + plain(l2) : ''), x0: X, y0: Y1 - FS, x1: X + Math.max(w1, w2), y1: Y1 + 20 + (l2 ? LH : 0) });
    });
    for (const [t0, t1, s] of NOTES) {
      const a = Math.min(eo(seg(t, t0, t0 + .4)), 1 - seg(t, t1, t1 + .4)); if (a <= 0) continue;
      c.globalAlpha = a * .8; c.font = '500 17px PM'; c.fillStyle = DARK > .5 ? '#8c96ab' : COL.mute; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.letterSpacing = '1.5px'; c.fillText(s, 1920 - 72, 1080 - 30); c.letterSpacing = '0px'; c.textAlign = 'left'; c.globalAlpha = 1;
    }
    if (subs) drawSubs(t);
    if (fa > 0) { c.fillStyle = `rgba(250,249,246,${eo(fa)})`; c.fillRect(0, 0, 1920, 1080); }
  }
  // subtitles: bottom centre, ink on a soft paper band; fade .15 s in and out.
  // Two places have only a narrow free strip, so there a two-line cue plays as two one-line halves, placed in the strip:
  // under the Sandbox cards (52.4–64.4) and between the end card and the critter parade (from 119.4).
  const ONE = [[51.5, 64.4, 1072], [119.4, 999, 946]];   // [t0, t1, band bottom]
  function drawSubs(t) {
    const k = SUBS.find(([a, b]) => t >= a - .15 && t < b + .15); if (!k) return;
    let [a, b, ...ls] = k; const z = ONE.find(([z0, z1]) => a >= z0 && a < z1);
    if (z && ls.length > 1) { const m = a + (b - a) * ls[0].length / (ls[0].length + ls[1].length); if (t < m) { b = m; ls = [ls[0]]; } else { a = m; ls = [ls[1]]; } }
    const al = Math.min(1, seg(t, a - .15, a), 1 - seg(t, b, b + .15)); if (al <= 0) return;
    const LHs = 44, bottom = z ? z[2] : 1046, yl = bottom - 14, yf = yl - (ls.length - 1) * LHs;
    c.save(); c.globalAlpha = al; c.font = '500 34px IS'; c.letterSpacing = '-.3px'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const w = Math.max(...ls.map(l => c.measureText(l).width));
    c.fillStyle = 'rgba(250,249,246,.9)'; c.shadowColor = 'rgba(27,34,51,.12)'; c.shadowBlur = 16; c.beginPath(); c.roundRect(960 - w / 2 - 24, yf - 36, w + 48, yl + 14 - (yf - 36), 12); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#1b2233'; ls.forEach((l, i) => c.fillText(l, 960, yf + i * LHs));
    c.restore();
  }
  return { render, texts: () => boxes.slice() };
}
