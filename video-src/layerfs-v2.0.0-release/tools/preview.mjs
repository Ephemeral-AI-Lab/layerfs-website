// node flat/tools/preview.mjs [port] → serves the library root with this film mounted at /@film/ (live preview: /@film/index.html?play)
import path from 'path';
const LIB = process.env.LIB || process.env.HOME + '/lemo-opuscar';
const { serve, pageURL } = await import(LIB + '/core/render/serve.mjs');
const dir = path.resolve(decodeURIComponent(new URL('..', import.meta.url).pathname));
const port = +(process.argv[2] || 4317);
pageURL(LIB, port, dir);
await serve(LIB, port);
console.log(`preview: http://127.0.0.1:${port}/@film/index.html?play`);
