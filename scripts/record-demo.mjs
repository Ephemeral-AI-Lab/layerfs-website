// Film the page 3 demo (history + terminals) for the LayerFS README: headless Chrome over the
// DevTools protocol, the page at `--width`×`--height` CSS px and `--scale` device pixels per px,
// the demo switched to `--speed`× as soon as it loads, and every screencast frame saved as a PNG
// with its timestamp (frames.txt, for ffmpeg's concat demuxer).
//
//   (Chrome running with --remote-debugging-port=9333 and the site served at --url)
//   node scripts/record-demo.mjs --out <dir> --seconds 25
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values: o } = parseArgs({
  options: {
    out: { type: 'string' },
    url: { type: 'string', default: 'http://localhost:4401/#page-3' },
    port: { type: 'string', default: '9333' },
    width: { type: 'string', default: '1280' },
    height: { type: 'string', default: '720' },
    scale: { type: 'string', default: '2' },
    speed: { type: 'string', default: '10' },
    seconds: { type: 'string', default: '25' },
  },
});
if (!o.out) throw new Error('--out is required');
mkdirSync(o.out, { recursive: true });

const targets = await (await fetch(`http://localhost:${o.port}/json/list`)).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let id = 0;
const waiting = new Map();
const handlers = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && waiting.has(m.id)) {
    const { resolve, reject } = waiting.get(m.id);
    waiting.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  } else if (m.method && handlers.has(m.method)) handlers.get(m.method)(m.params);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +o.width, height: +o.height, deviceScaleFactor: +o.scale, mobile: false });
const loaded = new Promise((r) => handlers.set('Page.loadEventFired', r));
await send('Page.navigate', { url: o.url });
await loaded;
// Fonts first, then the speed: the demo starts on screen at 1× and runs at 10× from here.
await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
await send('Runtime.evaluate', { expression: "document.getElementById('page-3').scrollIntoView()" });
// The demo is an island that hydrates once on screen; click until the speed shows as pressed.
const press = `(() => { const b = [...document.querySelectorAll('[aria-label="Work speed"] button')].find((b) => b.textContent.trim() === '${o.speed}×'); if (!b) return false; if (b.getAttribute('aria-pressed') !== 'true') b.click(); return b.getAttribute('aria-pressed') === 'true'; })()`;
let pressed = false;
for (let k = 0; k < 50 && !pressed; k++) {
  pressed = (await send('Runtime.evaluate', { expression: press, returnByValue: true })).result.value;
  if (!pressed) await sleep(100);
}
if (!pressed) throw new Error(`the ${o.speed}× button never took`);

const frames = [];
handlers.set('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const file = `f${String(frames.length).padStart(5, '0')}.png`;
  writeFileSync(join(o.out, file), Buffer.from(data, 'base64'));
  frames.push({ file, t: metadata.timestamp });
  await send('Page.screencastFrameAck', { sessionId });
});
await send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: +o.width * +o.scale, maxHeight: +o.height * +o.scale });
await sleep(+o.seconds * 1000);
await send('Page.stopScreencast');
await sleep(300);

// Each frame lasts until the next one; the last gets the average.
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? frames[i + 1].t - frames[i].t : (frames.at(-1).t - frames[0].t) / Math.max(1, frames.length - 1);
  lines.push(`file '${frames[i].file}'`, `duration ${d.toFixed(4)}`);
}
lines.push(`file '${frames.at(-1).file}'`);
writeFileSync(join(o.out, 'frames.txt'), lines.join('\n') + '\n');
console.log(`${frames.length} frames over ${(frames.at(-1).t - frames[0].t).toFixed(1)} s`);
ws.close();
