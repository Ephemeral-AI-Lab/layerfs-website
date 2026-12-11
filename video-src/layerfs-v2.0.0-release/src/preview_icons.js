// ?preview=icons → the six provider marks at three sizes, for checking icons.js
import { W, H, paper, providerIcon, txt, COL } from './kit.js';
import { ICONS } from './icons.js';
window.DUR = 1;
window.render = () => {
  const c = document.getElementById('stage').getContext('2d'); paper(c);
  const names = Object.keys(ICONS);
  names.forEach((n, i) => { const x = 200 + i * 300; providerIcon(c, n, x, 300, 120); providerIcon(c, n, x, 520, 60); providerIcon(c, n, x, 640, 28); txt(c, n, x, 760, { size: 24, wt: 600, col: COL.mute, align: 'center' }); });
};
await document.fonts.load('600 24px PM'); window.READY = true;
