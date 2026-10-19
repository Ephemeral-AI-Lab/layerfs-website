// The history tree's art (Trace.jsx): colors, the leaf a Commit is drawn as, and the
// words a Commit is labelled with.

export const BLUE = '#2F5BB5', INK = '#1E2533', TWIG = '#B9B2A6', DRY = '#D3CDC2';
// main is a leaf green, apart from the Branches' sea green and teal
export const GREEN = '#5C9A3C', GREEN_DARK = '#3F7524';
export const LEAD = '/agents/cloud.png';
// A Commit is a leaf: anchored on its bough at 0,0, pointing along +x, turned up or down.
export const LEAF = 'M0 0Q7 -7.5 15 0Q7 7.5 0 0Z';
// When a Commit landed.
export const at = (sp) => sp.tc ?? sp.t0;
// A lighter (k > 0) or darker (k < 0) shade of a hex color, so leaves are not one flat tone.
export const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
};
// What a Commit touched, for its label: the file it names (`sed -i … api.ts` → api.ts),
// else the command itself (`npm test`).
const FILE = /[\w./-]+\.\w+|[\w-]+\/[\w./-]*/g;
export const short = (sp) => sp.file || (sp.cmd.match(FILE) || []).pop() || sp.cmd.split(' ').slice(0, 2).join(' ');
