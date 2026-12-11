// LIB=<library> node tools/camspeed.mjs [out.json] → per-frame whoosh driver [t, speed, 0] from window.SPEED(t) (transitions + act cameras)
import fs from 'fs';
const LIB = process.env.LIB || process.env.HOME + '/lemo-opuscar';
const { openDemo, closeServer } = await import(LIB + '/core/render/page.mjs');
const dir = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const { browser, page } = await openDemo(dir);
const out = await page.evaluate(() => { const r = []; for (let f = 1; f <= Math.round(window.DUR * 30); f++) { const t = f / 30; r.push([+t.toFixed(3), +window.SPEED(t).toFixed(3), 0]); } return r; });
fs.writeFileSync(process.argv[2] || dir + '/out/camspeed.json', JSON.stringify(out));
console.log('frames', out.length, 'max', Math.max(...out.map(x => x[1])).toFixed(2));
await browser.close(); closeServer();
