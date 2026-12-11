// Title page for the real case (act 6b): a large title, an accent underline and a grey subtitle; no number, icon or ticks.
// Centred below the caption band.
//   chapterPage(c, ch, u, out)   u = seconds since the page started (the title is up from u = 0, as it slides in);
//                                out = 0…1 as the page leaves (it lifts and fades while the next scene builds)
import { seg, eo, eio } from '/core/lib.js';
import { COL, txt } from './cards.js';

export const CHAPTERS = [
  null,
  { n: 1, title: 'Decentralized Multiagent Coordination', sub: 'From a single machine to many decentralized computers', g: 2 },
  { n: 2, title: 'Expanded Sandbox Platforms', sub: 'Docker · Apple container · Lima · native macOS & Linux', g: 0 },
  { n: 3, title: 'Backup', sub: 'SQLite, backed up · MinIO · Cloudflare R2', g: 3 },
  { n: 4, title: 'Ultra Storage Optimization', sub: 'Already tiny · now compacted', g: 4 },
  { n: 5, title: 'A real case', sub: 'LayerFS, built in LayerFS, recursively · 3–11 Dec', g: 4 },
];
export const NCH = 5;
const Y = 600;          // title baseline centre, as the real-case title

// when the details land (seconds after the page starts): the slide-in takes .9 s, so they arrive just after it settles
export function chapterPage(c, ch, u, out = 0, land = .95) {
  const o = eio(out); if (o >= 1) return;
  c.save(); c.globalAlpha = 1 - o; c.translate(960, Y - o * 70);
  // title: fit to 1640 px
  c.font = `700 124px IS, sans-serif`; c.letterSpacing = '-2.5px'; const w0 = c.measureText(ch.title).width; c.letterSpacing = '0px';
  const fs = Math.min(124, 124 * 1640 / w0);
  txt(c, ch.title, 0, 0, { size: fs, wt: 700, font: 'IS, sans-serif', col: COL.ink, align: 'center', ls: -2.5 * fs / 124 });
  // underline draws in, subtitle and ticks follow
  const ul = eo(seg(u, land, land + .45));
  if (ul > 0) { c.fillStyle = COL.accent; c.fillRect(-120 * ul, 78, 240 * ul, 5); }
  const sa = seg(u, land + .1, land + .45);
  if (sa > 0) {
    c.save(); c.globalAlpha *= sa;
    txt(c, ch.sub, 0, 136, { size: 28, wt: 500, col: COL.mute, align: 'center', ls: .5 });
    c.restore();
  }
  c.restore();
}
