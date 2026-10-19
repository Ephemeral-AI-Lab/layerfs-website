// Orchestration demo model. One project, three teams of four agents, Branches forked
// recursively from main or from each other, one Sandbox per Branch, a new Workspace per
// tool call, and a read-only main that changes only by publish.
// Rendering lives in OrchestrationDemo.jsx; this file only owns state and timing.

const LEAD = { name: 'orchestrator', avatar: '/agents/cloud.png' };
const NAMES = ['crab', 'jelly', 'shroom', 'frog', 'ghost', 'flame', 'bot', 'sprout', 'axolotl', 'bat', 'snail', 'penguin'];
const PALETTE = [
  { color: '#E07A5A', text: '#B8502C', halo: 'rgba(224,122,90,0.3)' },
  { color: '#3E9B74', text: '#2E7D5B', halo: 'rgba(62,155,116,0.3)' },
  { color: '#8A6BC8', text: '#6A4DA8', halo: 'rgba(138,107,200,0.3)' },
  { color: '#D29A2E', text: '#93650F', halo: 'rgba(210,154,46,0.32)' },
  { color: '#2B8A9A', text: '#1F6B78', halo: 'rgba(43,138,154,0.3)' },
  { color: '#C8557A', text: '#A23D60', halo: 'rgba(200,85,122,0.3)' },
];
// Each tool call runs a script in its own Workspace, put together from parts: look around,
// make two changes, then check them. Each part is [command, output] steps. A read-only call
// looks around twice and checks, so its Commit reports UpToDate.
const ORIENT = [
  [['ls app', '  page.tsx  cart/  api/  checkout/'], ['cat TASK.md', '  make the cart total exact']],
  [['git log -3 --oneline', '  C41 C40 C38'], ['git diff --stat HEAD~1', '  2 files changed']],
  [['rg TODO src', '  3 matches'], ['sed -n 1,40p app/cart/total.ts', '  export function total(items) {']],
  [['wc -l app/cart/*.ts', '  412 total'], ['rg -l "price" app', '  app/cart/total.ts  app/api/order.ts']],
  [['cat package.json', '  { "name": "shop", … }'], ['npm ls --depth 0', '  next 15.1 · prisma 6.2 · zod 3.23']],
  [['git status -s', '  clean'], ['tree -L 2 lib', '  lib/  cache.ts  schema.ts  payments/']],
  [['rg "fetch\\(" app/api', '  7 matches'], ['cat app/api/order.ts', '  export async function POST(req) {']],
  [['npm run lint', '  2 warnings'], ['rg "any" lib', '  4 matches']],
  [['cat .env.example', '  DATABASE_URL=…'], ['prisma validate', '  schema is valid']],
  [['ls tests', '  cart.test.ts  api.test.ts  e2e/'], ['rg -c "it\\(" tests', '  48']],
];
const CHANGE = [
  [['sed -i s/v1/v2/ app/api/order.ts', ''], ['rg "v1/" app', '  0 matches']],
  [['pnpm add zod', '  + zod 3.23.8'], ['sed -i s/any/Order/ lib/schema.ts', '']],
  [['eslint --fix src', '  fixed 4 problems'], ['prettier -w src', '  formatted 6 files']],
  [['prisma migrate dev --name cart', '  applied 20261019_cart'], ['prisma generate', '  generated client']],
  [['mkdir -p app/checkout', ''], ['cp app/cart/page.tsx app/checkout/page.tsx', ''], ['sed -i s/Cart/Checkout/ app/checkout/page.tsx', '']],
  [['sed -i s/50/200/ lib/cache.ts', ''], ['npm run bench', '  p95 42ms → 18ms']],
  [['cp locales/en.json locales/fr.json', ''], ['npm run i18n:fill', '  filled 14 keys']],
  [['npm audit fix', '  fixed 2 packages'], ['git diff --stat', '  package-lock.json | 40 +-']],
  [['sed -i "s/price \\*/cents */" app/cart/total.ts', ''], ['npm test -- cart', '  ✓ 12 passed']],
  [['npm test -- -u', '  3 snapshots updated']],
  [['npx codemod next/async-params app', '  updated 9 files'], ['rg "params\\." app', '  0 matches']],
  [['mv lib/old.ts lib/legacy.ts', ''], ['sed -i s/old/legacy/ lib/index.ts', '']],
  [['npm run docs', '  wrote docs/api.md'], ['markdownlint docs', '  0 problems']],
  [['npm ci', '  added 812 packages in 6s'], ['npm run codegen', '  wrote lib/gql.ts']],
];
const CHECK = [
  [['tsc --noEmit', '  0 errors'], ['npm test', '  ✓ 48 passed']],
  [['npm run build', '  built in 4.1s'], ['du -sh dist', '  2.4M  dist']],
  [['npm run dev &', '  ready on :3000'], ['npm run e2e', '  ✓ 12 specs'], ['kill %1', '']],
  [['npm test', '  ✓ 51 passed'], ['npm run lint', '  0 problems']],
  [['vitest run --coverage', '  lines 87.4%']],
  [['tsc --noEmit', '  0 errors'], ['npm audit', '  found 0 vulnerabilities']],
  [['curl -s localhost:3000/api/health', '  {"ok":true}'], ['npm test -- api', '  ✓ 9 passed']],
];
const pick = (list) => list[rand(list.length)];
function makeScript() {
  const ro = Math.random() < 0.2;
  const parts = ro ? [pick(ORIENT), pick(ORIENT), pick(CHECK)] : [pick(ORIENT), pick(CHANGE), pick(CHANGE), pick(CHECK)];
  return { steps: parts.flat(), ro };
}
const FS_WRITES = [
  'write notes.md "use cents"', 'echo "- retry on 409" >> TODO.md', 'mkdir app/checkout', 'write app/flags.ts "v2 = true"',
  'mv lib/old.ts lib/legacy.ts', 'write app/cart/total.ts "cents"', 'rm app/legacy.css', 'cp .env.example .env',
  'edit README.md "## Checkout"', 'mkdir lib/payments', 'write tests/cart.test.ts "it(…)"',
];
const FILE_RE = /[\w./-]+\.\w+|[\w-]+\/[\w./-]*/;
const BLUE = '#2F5BB5', GREY = '#8A8780', INK = '#1E2533';

const rand = (n) => Math.floor(Math.random() * n);
const pad = (n) => String(n).padStart(2, '0');
const terminal = (cap, shared) => Object.assign([], { cap, q: [], shared: !!shared, typing: null, who: null, wait: 0 });

// Sandbox windows a Branch wants beside its fs terminal: 0 (20%), 1 (30%), 2 (25%), 3 (25%),
// so a Branch tab shows 1, 2, 3 or 4 terminals.
function load() {
  const r = Math.random();
  return r < 0.2 ? 0 : r < 0.5 ? 1 : r < 0.75 ? 2 : 3;
}

export function fmtBytes(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + ' GB';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + ' MB';
  return Math.round(n / 1e3) + ' KB';
}

export class Sim {
  constructor() {
    this.onChange = () => {};
    this.speed = 1; this.sub = 0;
    this.s = {
      tick: 0, hv: 0, cc: 0, next: 1, ws: 1, sb: 1, act: 0, made: 0, pool: 0, active: 'main', manual: false, mainQ: 7,
      // History: every tool call is a span (mount → unmount, with its Commit or none); fs
      // writes are instant spans; publishes add Layers to main.
      layers: ['L0'], br: {}, spans: [], pubs: [{ label: 'L0', bid: null, t: 0 }], merges: [], terms: new Set(),
      orch: terminal(11), fs: terminal(3, true),
      // Mirrors operator store.stats (StoreStatistics): byte totals plus what Init imported.
      store: { logical: 48e6, canonical: 31.2e6, stored: 9.4e6, metadata: 0.42e6, free: 0.18e6, init: { entries: 14210, files: 12480, bytes: 48e6 } },
      agents: NAMES.map((name, i) => ({ i, name, avatar: `/agents/${name}.png`, team: Math.floor(i / 4), b: null, call: null, fsUntil: 0 })),
    };
    this.orch('$ project init shop');
    this.orch('  created shop · main @ L0 · read-only', BLUE);
  }

  // One clock drives everything: each 50ms frame runs `speed` typing ticks, and every 14th
  // tick is a sim step (700ms at 1x). Terminals and history therefore stay in sync at any
  // speed, and the view still redraws at most 20 times a second.
  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.frame(), 50);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  frame() {
    for (let i = 0; i < this.speed; i++) {
      this.type();
      if (++this.sub >= 14) { this.sub = 0; this.step(); }
    }
  }
  setSpeed(k) {
    this.speed = k;
    this.onChange();
  }
  select(id) {
    this.s.active = id; this.s.manual = true;
    this.onChange();
  }

  // Terminal output is queued: a command is typed a few characters at a time, then its output appears.
  // `shown` runs when the line appears, so history records an event when its terminal prints it.
  say(term, t, color, who, shown) {
    term.q.push({ t, color: color || INK, who: who || null, shown });
    this.s.terms.add(term);
  }
  emit(term, item, instant) {
    const typed = !instant && item.t.startsWith('$ ');
    const who = typed ? item.who : null;
    const line = { t: typed ? '$ ' : item.t, full: item.t, n: 2, color: item.color, typing: typed, who, faded: false };
    term.push(line);
    while (term.length > term.cap) term.shift();
    if (typed) { term.typing = line; term.who = who; } else term.wait = 2;
    if (item.shown) { item.shown(); this.s.hv += 1; }
  }
  type() {
    const s = this.s;
    let dirty = false;
    for (const term of s.terms) {
      if (term.typing) {
        const ln = term.typing;
        ln.n = Math.min(ln.full.length, ln.n + 1 + rand(3));
        ln.t = ln.full.slice(0, ln.n);
        if (ln.n >= ln.full.length) {
          // fs terminals are shared, so each finished command keeps a faded mark of who typed it.
          ln.typing = false; ln.faded = true;
          if (!term.shared) ln.who = null;
          term.typing = null; term.wait = 4;
        }
        dirty = true;
      } else if (term.wait > 0) term.wait -= 1;
      else if (!term.q.length) { term.who = null; s.terms.delete(term); dirty = true; }
      else {
        while (term.q.length > 8) this.emit(term, term.q.shift(), true);
        this.emit(term, term.q.shift(), false);
        dirty = true;
      }
    }
    if (dirty) this.onChange();
  }
  orch(t, c, shown) { this.say(this.s.orch, t, c, LEAD, shown); }
  fsl(t, c) { this.say(this.s.fs, t, c, LEAD); }
  live(id) { return this.s.agents.filter((a) => a.call && a.call.b === id).length; }
  // Workspaces the terminals show as open: the call has printed its "$ mount".
  open(id) { return this.s.agents.filter((a) => a.call && a.call.b === id && a.call.ph).length; }
  branches(status) { return Object.values(this.s.br).filter((b) => !status || status.includes(b.status)); }

  // History keeps the last few thousand spans, enough for about half an hour of the demo.
  span(sp) {
    const s = this.s;
    s.spans.push(sp);
    if (s.spans.length > 4000) s.spans.shift();
    return sp;
  }

  fork(name, pid, team) {
    const s = this.s;
    const par = pid === 'main' ? null : s.br[pid];
    const at = par ? par.head : s.layers[s.layers.length - 1];
    const from = par ? par.name : 'main';
    const id = 'b' + s.made;
    const b = {
      id, name, k: s.made, pid: par ? par.id : 'main', t0: s.tick, t1: null, seen: false, from: from + ' @ ' + at, head: at, ...PALETTE[s.made % PALETTE.length],
      q: par ? par.q : s.mainQ, skill: Math.min(0.8, (par ? par.skill + 0.05 : 0.45) + Math.random() * 0.2),
      status: 'live', win: [null, null, null], sb: 'sb-' + pad(s.sb++), fs: terminal(6, true),
      target: load(), retarget: s.tick + 8 + rand(6), kids: 0, dirty: false, n: 0, depth: par ? par.depth + 1 : 0,
    };
    // What the terminals have printed so far: the view shows these, the logic uses head/n/q.
    b.shown = { head: at, n: 0, q: b.q };
    s.made += 1;
    s.br[id] = b;
    const crew = s.agents.filter((a) => a.team === team);
    for (const a of crew) a.b = id;
    this.orch('$ fork ' + name + ' from ' + from + ' @ ' + at);
    this.orch('  sandbox ' + b.sb + ' · ' + crew.map((a) => a.name).join(' '), '#2E7D5B', () => { b.seen = true; b.t0 = s.tick; });
    // The orchestrator writes the task through the Branch's fs terminal: straight to the Store.
    const label = 'C' + s.next++;
    this.say(b.fs, '$ write TASK.md "' + name + '"', INK, LEAD);
    this.say(b.fs, '  committed ' + label + ' · straight to the Store', '#B8502C', null,
      () => { this.land(b, label, 2e3); this.span({ bid: id, ws: 'fs', slot: 0, t0: s.tick, t1: s.tick, label, cmd: 'write TASK.md', file: 'TASK.md', agent: LEAD.name, avatar: LEAD.avatar }); });
    b.head = label; b.n += 1;
    return b;
  }

  // An idle agent of the Branch types into its fs terminal; the terminal stays with the Branch.
  fsJob(b) {
    const s = this.s;
    const idle = s.agents.filter((a) => a.b === b.id && !a.call && !(a.fsUntil > s.tick));
    if (!idle.length) return;
    const a = idle[rand(idle.length)];
    a.fsUntil = s.tick + 4;
    if (Math.random() < 0.4) {
      const cmd = FS_WRITES[rand(FS_WRITES.length)], label = 'C' + s.next++;
      this.say(b.fs, '$ ' + cmd, INK, a);
      this.say(b.fs, '  committed ' + label + ' · straight to the Store', '#B8502C', null,
        () => { this.land(b, label, 1e3 + rand(4e3)); this.span({ bid: b.id, ws: 'fs', slot: 0, t0: s.tick, t1: s.tick, label, cmd: cmd.split(' ').slice(0, 2).join(' '), file: (cmd.match(/[\w./-]+\.\w+|[\w-]+\/[\w./-]+/g) || [cmd]).pop(), agent: a.name, avatar: a.avatar }); });
      b.head = label; b.dirty = true; b.n += 1;
      return;
    }
    const reads = [
      ['ls app', '  page.tsx  cart/  api/  checkout/'], ['cat TASK.md', '  ' + b.name],
      ['log -1', '  ' + b.shown.head + ' · tests ' + b.shown.q + '/20'], ['grep -rn TODO app', '  app/cart/total.ts:12: TODO cents'],
      ['stat app/cart/total.ts', '  1.2 KB · ' + b.shown.head], ['glob app/**/*.tsx', '  23 files'],
      ['diff_files ' + b.from.split(' @ ')[1] + ' ' + b.shown.head, '  3 files changed'], ['blame app/cart/total.ts', '  crab C41 · jelly C44'],
    ];
    const [cmd, out] = reads[rand(reads.length)];
    this.say(b.fs, '$ ' + cmd, INK, a);
    this.say(b.fs, out, GREY);
  }

  freshName() {
    const k = this.s.pool++;
    const base = ['cart', 'search', 'auth', 'cache', 'api', 'ui', 'docs', 'perf'][k % 8];
    return k < 8 ? base : base + '-' + 'bcdefghijk'[(Math.floor(k / 8) - 1) % 10];
  }

  publish(b) {
    const s = this.s, label = 'L' + s.layers.length;
    s.layers.push(label);
    const head = b.head;
    b.dirty = false; s.mainQ = b.q;
    this.orch('$ publish ' + b.name);
    this.orch('  main @ ' + label + ' ← ' + b.name + ' @ ' + head, BLUE, () => {
      s.pubs.push({ label, bid: b.id, from: head, t: s.tick });
      s.store.logical += 48e6; s.store.metadata += 2e3;
    });
    this.fsl('$ ls');
    this.fsl('  main @ ' + label + ' · ' + b.name + "'s files", BLUE);
  }

  step() {
    const s = this.s, t = ++s.tick;
    if (t === 3) this.fork(this.freshName(), 'main', 0);
    if (t === 5) this.fork(this.freshName(), 'main', 1);
    if (t === 7) this.fork(this.freshName(), 'main', 2);
    if (t >= 26 && (t - 26) % 11 === 0) this.decide();
    if (t % 15 === 8) {
      const k = Math.floor(t / 15) % 3;
      if (k === 0) { this.fsl('$ echo "hi" >> README.md'); this.fsl('  ReadOnly · main changes only by publish', '#B8502C'); }
      else if (k === 1) { this.fsl('$ ls'); this.fsl('  app/  lib/  .git/  node_modules/  package.json', GREY); }
      else { this.fsl('$ du -sh'); this.fsl('  ' + fmtBytes(this.fileBytes()) + ' holds ' + fmtBytes(s.store.logical) + ' of roots', GREY); }
    }
    for (const a of s.agents) if (a.call) this.advance(a);
    for (const b of this.branches(['stopping'])) {
      if (this.live(b.id)) continue;
      b.status = 'stopped';
      this.orch('  ' + b.name + ' stopped · sandbox ' + b.sb + ' closed', GREY, () => { b.t1 = s.tick; });
    }
    for (const b of this.branches(['live'])) {
      if (!b.seen) continue; // agents start once the fork has been printed
      this.balance(b);
      if ((t + b.k * 3) % 6 === 0 && !b.fs.q.length && !b.fs.typing) this.fsJob(b);
    }
    if (!s.manual && t % 12 === 0) {
      const keys = ['main', ...this.branches(['live']).filter((b) => b.seen).map((b) => b.id)];
      s.active = keys[(keys.indexOf(s.active) + 1) % keys.length];
    }
    this.onChange();
  }

  // branch.merge: the best nested Branch with new Commits merges into its live parent,
  // which gets a merge Commit. Both keep running.
  merge() {
    const s = this.s;
    const ready = this.branches(['live']).filter((b) => b.pid !== 'main' && s.br[b.pid].status === 'live' && b.dirty);
    if (!ready.length) { this.orch('# nothing to merge yet', GREY); return; }
    const c = ready.reduce((x, y) => (y.q > x.q ? y : x)), p = s.br[c.pid];
    const label = 'C' + s.next++;
    const fromHead = c.head;
    this.orch('$ merge ' + c.name + ' into ' + p.name);
    this.orch('  ' + p.name + ' @ ' + label + ' ← ' + c.name + ' @ ' + fromHead, '#B8502C', () => {
      this.land(p, label, 1e3);
      s.merges.push({ label, from: c.id, into: p.id, fromHead, t: s.tick });
      if (s.merges.length > 500) s.merges.shift();
    });
    p.head = label; p.q = Math.max(p.q, c.q); p.dirty = true; p.n += 1; c.dirty = false;
  }

  // The orchestrator's loop: publish, expand the best (fork from it), merge a nested Branch
  // into its parent, publish, try a fresh idea from main, merge again.
  decide() {
    const s = this.s, live = this.branches(['live']);
    if (!live.length) return;
    const kind = ['publish', 'deep', 'merge', 'publish', 'fresh', 'merge'][s.act++ % 6];
    if (kind === 'merge') { this.merge(); return; }
    const best = live.reduce((x, y) => (y.q > x.q ? y : x));
    if (kind === 'publish') {
      const ready = live.filter((b) => b.dirty);
      this.orch('$ status');
      for (const b of live) this.orch('  ' + b.name.padEnd(13) + b.shown.head.padEnd(5) + 'tests ' + b.shown.q + '/20', '#5B6372');
      if (!ready.length) { this.orch('# nothing new to publish', GREY); return; }
      this.publish(ready.reduce((x, y) => (y.q > x.q ? y : x)));
      return;
    }
    if (live.length < 2) return;
    const others = live.filter((b) => b !== best && b.n >= 3);
    if (!others.length) { this.orch('# every other Branch is still young', GREY); return; }
    const weak = others.reduce((x, y) => (y.q < x.q ? y : x));
    const team = s.agents.find((a) => a.b === weak.id).team;
    weak.status = 'stopping';
    if (kind === 'deep' && best.depth < 3) {
      this.orch('# expand ' + best.name + ', stop ' + weak.name, GREY);
      this.fork(best.name + '.' + ++best.kids, best.id, team);
    } else {
      this.orch('# new idea from main, stop ' + weak.name, GREY);
      this.fork(this.freshName(), 'main', team);
    }
  }

  // Open a window (a new Workspace in the Branch's Sandbox) while the Branch wants more tool calls.
  balance(b) {
    const s = this.s;
    if (s.tick >= b.retarget) { b.target = load(); b.retarget = s.tick + 8 + rand(6); }
    if (this.live(b.id) >= b.target) return;
    const idle = s.agents.filter((a) => a.b === b.id && !a.call && !(a.fsUntil > s.tick));
    const slot = b.win.indexOf(null);
    if (!idle.length || slot < 0) return;
    const a = idle[rand(idle.length)];
    b.win[slot] = a.i;
    const script = makeScript(), ws = 'ws-' + pad(s.ws++);
    // History labels the call by the step that names a file, else its first command.
    const key = (script.steps.find(([c]) => FILE_RE.test(c) && !/^(cat|ls|wc|sed -n|tree|rg)\b/.test(c)) || script.steps.find(([c]) => FILE_RE.test(c)) || script.steps[0])[0];
    a.call = { b: b.id, p: 0, script, ws, win: slot, lines: terminal(9), base: '' };
    a.call.plan = this.plan(a, a.call);
    a.call.span = this.span({ bid: b.id, ws, slot: slot + 1, t0: s.tick, t1: null, label: null, ro: false, cmd: key, agent: a.name, avatar: a.avatar });
  }

  // A tool call's steps, one per sim step: mount, then each command with a few ticks of
  // work and its output, then status, commit and unmount.
  plan(a, c) {
    const s = this.s, b = s.br[c.b];
    const out = (t, color, shown) => this.say(c.lines, t, color, a, shown);
    const phase = (ph) => () => { c.ph = ph; };
    const steps = [
      () => out('$ mount ' + b.name, INK, phase('mount')),
      () => { c.base = b.head; out('  mounted ' + c.ws + ' in ' + b.sb + ' @ ' + b.head, BLUE, () => { c.mounted = true; }); },
    ];
    for (const [cmd, res] of c.script.steps) {
      steps.push(() => out('$ ' + cmd, INK, phase('exec')));
      for (let k = 1 + rand(4); k > 0; k--) steps.push(() => out('  …', '#9A968E'));
      steps.push(() => { if (res) out(res, '#5B6372'); });
    }
    steps.push(
      () => out('  exit 0', '#5B6372'),
      () => out('$ status', INK),
      () => out(c.script.ro ? '  clean · ' + c.ws : '  ' + (1 + rand(6)) + ' paths changed · ' + c.ws, '#5B6372'),
      () => out('$ commit', INK, phase('commit')),
      () => this.commitCall(a, c),
      () => out('$ unmount', INK, phase('unmount')),
      () => out('  unmounted · overlay deleted', '#5B6372', () => { c.mounted = false; }),
    );
    return steps;
  }

  commitCall(a, c) {
    const s = this.s, b = s.br[c.b];
    const out = (t, color, shown) => this.say(c.lines, t, color, a, shown);
    if (c.script.ro) { c.span.ro = true; out('  UpToDate · no new Commit', GREY, () => { c.committed = 'no changes'; }); return; }
    const label = 'C' + s.next++;
    const up = Math.random() < b.skill - (b.q >= 15 ? 0.3 : 0) - (b.q >= 18 ? 0.3 : 0);
    b.q = Math.max(0, Math.min(20, b.q + (up ? 1 + rand(2) : -rand(2))));
    const sp = c.span;
    out(c.base !== b.head ? '  ' + label + ' · merged onto ' + b.head : '  committed ' + label, '#B8502C', () => {
      this.land(b, label, 2e4 + rand(14e4));
      sp.label = label; sp.tc = s.tick; c.committed = label;
    });
    b.head = label; b.dirty = true; b.n += 1;
  }

  advance(a) {
    const s = this.s, c = a.call, b = s.br[c.b];
    if (c.p < c.plan.length) { c.plan[c.p++](); return; }
    // The window closes only once its last line has printed and finished typing.
    if (c.lines.q.length || c.lines.typing || c.lines.wait) return;
    b.win[c.win] = null; c.span.t1 = s.tick; a.call = null;
  }

  // A Commit has been printed: history, the Branch header and store stats catch up together.
  land(b, label, bytes) {
    const s = this.s;
    s.cc += 1;
    b.shown.head = label; b.shown.n += 1; b.shown.q = b.q;
    this.save(bytes);
  }

  // One Save: a full snapshot of logical bytes, only new content in canonical, compressed into packs.
  save(newCanonical) {
    const st = this.s.store;
    st.logical += 48e6;
    st.canonical += newCanonical;
    st.stored += Math.round(newCanonical / (2.8 + Math.random() * 0.8));
    st.metadata += 5e3 + rand(3e3);
    st.free = Math.max(0, st.free + (Math.random() < 0.5 ? -1 : 1) * rand(2e4));
  }
  fileBytes() { const st = this.s.store; return st.stored + st.metadata + st.free; }

  // The phase the call's terminal has reached, from the last command it printed.
  phase(c) { return c.ph || 'mount'; }

  chip(a) {
    const s = this.s;
    if (a.call) {
      const b = s.br[a.call.b];
      return { key: a.name, avatar: a.avatar, name: a.name, state: a.call.ws + ' ' + this.phase(a.call), busy: true, color: b.color, text: b.text, typing: !!a.call.lines.typing };
    }
    const home = s.br[a.b];
    if (home && home.fs.typing && home.fs.who === a) return { key: a.name, avatar: a.avatar, name: a.name, state: 'typing in fs', busy: true, color: home.color, text: home.text, typing: true };
    return { key: a.name, avatar: a.avatar, name: a.name, state: 'idle', busy: false, typing: false };
  }

  // Everything the view needs, computed from the current state.
  view() {
    const s = this.s;
    const active = s.br[s.active] && s.br[s.active].seen && s.br[s.active].status !== 'stopped' ? s.br[s.active] : null;
    if (!active) s.active = 'main';
    const shown = this.branches(['live', 'stopping']).filter((b) => b.seen);
    const tabs = [{ id: 'main', name: 'main', color: BLUE, meta: 'read-only', readOnly: true, dim: false }].concat(
      shown.map((b) => ({ id: b.id, name: b.name, color: b.color, meta: b.status === 'live' ? this.open(b.id) + ' ws' : 'stopping', readOnly: false, dim: b.status !== 'live' })),
    );
    // The trace view reads these in place; they change only when the tick does.
    const trace = { tick: s.tick, hv: s.hv, speed: this.speed, branches: Object.values(s.br), spans: s.spans, pubs: s.pubs, merges: s.merges };
    const st = s.store, file = this.fileBytes();
    const on = (a, id) => a.b === id || (a.call && a.call.b === id);
    const board = shown.map((b) => ({
      id: b.id, name: b.name, color: b.color, text: b.text, dim: b.status !== 'live',
      note: b.sb + ' · ' + this.open(b.id) + ' ws' + (b.status === 'live' ? '' : ' · stopping'),
      chips: s.agents.filter((a) => on(a, b.id)).map((a) => this.chip(a)),
    }));
    const pool = s.agents.filter((a) => !a.b && !a.call);
    if (pool.length) board.push({ id: 'pool', name: 'unassigned', color: '#CFC9BE', text: '#6B6964', dim: false, note: 'waiting for a fork', chips: pool.map((a) => this.chip(a)) });

    let branch = null;
    if (active) {
      const who = active.fs.typing ? active.fs.who : null;
      branch = {
        id: active.id, name: active.name, text: active.text, color: active.color, from: active.from, head: active.shown.head, n: active.shown.n, q: active.shown.q,
        status: 'sandbox ' + active.sb + ' · ' + this.open(active.id) + ' workspaces' + (active.status === 'live' ? '' : ' · stopping'),
        bench: s.agents.filter((a) => on(a, active.id)).map((a) => this.chip(a)),
        fs: { name: 'fs · ' + active.name, who, lines: this.withPrompt(active.fs) },
        wins: active.win.map((ai) => {
          const a = ai === null ? null : s.agents[ai];
          if (!a || !a.call) return null;
          return {
            key: a.call.ws, name: a.name, avatar: a.avatar, sb: active.sb, ws: a.call.ws, typing: !!a.call.lines.typing, committed: a.call.committed || '',
            mounted: !!a.call.mounted, lines: a.call.lines,
          };
        }),
      };
    }
    return {
      active: s.active, speed: this.speed, tabs, trace, branch,
      orch: s.orch, orchTyping: !!s.orch.typing, fsLines: this.withPrompt(s.fs), board,
      store: {
        logical: fmtBytes(st.logical), canonical: fmtBytes(st.canonical), stored: fmtBytes(st.stored),
        metadata: fmtBytes(st.metadata), free: fmtBytes(st.free), file: fmtBytes(file),
        dedupe: (st.logical / st.canonical).toFixed(1), compression: (st.canonical / st.stored).toFixed(2),
        storedPct: (st.stored / file) * 100, metaPct: (st.metadata / file) * 100, freePct: (st.free / file) * 100,
        entries: st.init.entries.toLocaleString('en-US'), files: st.init.files.toLocaleString('en-US'), initBytes: fmtBytes(st.init.bytes),
        layers: s.layers.length, branches: Object.keys(s.br).length,
      },
      counts: { sb: shown.length, ws: s.agents.filter((a) => a.call && a.call.mounted).length, idle: s.agents.filter((a) => !a.call).length },
      mainHead: s.pubs[s.pubs.length - 1].label, commits: s.cc, liveCount: this.branches(['live']).length,
    };
  }

  // A persistent fs terminal shows an idle prompt with a blinking cursor.
  withPrompt(term) {
    return term.typing || term.q.length ? term.slice() : term.concat([{ t: '$ ', color: INK, typing: true, who: null, prompt: true }]);
  }
}
