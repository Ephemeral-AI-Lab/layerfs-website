import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Sim } from './sim.js';
import Trace, { sameStep } from './Trace.jsx';

// Page 2's two heroes: a trace of every agent tool call per Branch and the terminals that made
// it. Hovering a call in the trace highlights the terminal that ran it, and hovering a terminal
// highlights its calls, so each isolated step can be traced to its Commit.

const SHADOW = 'shadow-[0_1px_0_#E2DED6,0_12px_32px_rgba(30,37,51,0.06)]';
const SPEEDS = [1, 2, 5, 10];

// A terminal line: typed text, a blinking cursor while typing, and the typist beside the cursor.
function Line({ line }) {
  return (
    <div class="flex-none truncate" style={{ color: line.color }}>
      {line.t}
      {line.typing && <span class="ml-px inline-block h-[13px] w-[7px] animate-blink bg-ink align-[-2px]" />}
      {line.who && (
        <img
          src={line.who.avatar}
          alt=""
          class={`ml-1.5 inline-block h-[15px] w-5 object-contain align-[-3px] ${line.typing ? 'animate-bob' : ''}`}
          style={{ opacity: line.faded ? 0.55 : 1 }}
        />
      )}
    </div>
  );
}

// Lines fill from the top like a terminal; once the box is full the oldest scroll off the top.
function Lines({ lines }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  });
  return (
    <div ref={box} class="relative flex min-h-0 flex-1 flex-col overflow-hidden px-2.5 py-1.5 font-mono text-[12.5px] leading-[1.6]">
      {lines.map((l, k) => <Line key={k} line={l} />)}
    </div>
  );
}

// A faint LayerFS stamp behind a terminal's output: the mark (as in Mark.astro), the name,
// and up to two lines saying what this terminal is (its Sandbox and Workspace, say).
function Watermark({ lines = [] }) {
  const mono = 'IBM Plex Mono, monospace';
  const h = 224 + lines.length * 30;
  return (
    <div class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <svg viewBox={`0 0 320 ${h}`} class="h-[76%] max-h-60 min-h-12 w-auto">
        <g transform="translate(60 -10)" opacity="0.1">
          <path d="M88.5 22 L111.5 22 L170 135 L148.5 135 L100 49.5 L51.5 135 L30 135 Z" fill="#93B1E0" stroke="#93B1E0" stroke-width="2" stroke-linejoin="round" />
          <path d="M27 161 L57 161 L100 117 L143 161 L173 161" fill="none" stroke="#2F5BB5" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="100" cy="117" r="15.5" fill="#2F5BB5" />
          <circle cx="27" cy="161" r="15.5" fill="#2F5BB5" />
          <circle cx="173" cy="161" r="15.5" fill="#2F5BB5" />
        </g>
        <text x="160" y="214" text-anchor="middle" font-family={mono} font-size="36" font-weight="600" fill="#2F5BB5" opacity="0.16">LayerFS</text>
        {lines.map((l, k) => (
          <text key={k} x="160" y={248 + k * 30} text-anchor="middle" font-family={mono} font-size="24" font-weight="500" fill="#2F5BB5" opacity="0.2">{l}</text>
        ))}
      </svg>
    </div>
  );
}

function FsIcon({ color = '#2F5BB5' }) {
  return (
    <svg width="18" height="18" viewBox="-1 -1 10 10" shape-rendering="crispEdges" aria-hidden="true" class="flex-none">
      <rect x="-1" y="-1" width="10" height="10" fill={color} />
      <path fill="#FFFFFF" d="M1 1h6v1H1zM1 3h6v1H1zM1 5h6v1H1zM6 6h1v1H6z" />
    </svg>
  );
}

function Tag({ tone = 'grey', children }) {
  const tones = { grey: 'bg-[#F0EEE8] text-muted', blue: 'bg-blue-pale text-blue', coral: 'bg-coral-pale text-coral-text' };
  return <span class={`min-w-0 truncate px-1.5 py-0.5 ${tones[tone]}`}>{children}</span>;
}

// One terminal window. `lit` outlines it when a history row it wrote is hovered.
function Term({ head, lines, lit, onHover, stamp, minH = 'min-h-[176px]', grow = false }) {
  return (
    <div
      onMouseEnter={onHover}
      onMouseLeave={() => onHover && onHover(null)}
      class={`flex ${minH} ${grow ? 'flex-1' : ''} min-w-0 flex-col rounded-card border bg-term transition-shadow lg:min-h-0 ${lit ? 'border-blue shadow-[0_0_0_2px_#2F5BB5]' : 'border-line'}`}
    >
      <div class="flex items-center gap-2 overflow-hidden rounded-t-[7px] border-b border-line bg-term-head px-2.5 py-1.5 font-mono text-xs whitespace-nowrap">{head}</div>
      <div class="relative flex min-h-0 flex-1 flex-col">
        <Watermark lines={stamp} />
        <Lines lines={lines} />
      </div>
    </div>
  );
}

function Chip({ c }) {
  return (
    <div
      class="flex items-center gap-1.5 rounded-ui border py-[2px] pr-2 pl-1 font-mono text-[11.5px]"
      style={c.busy ? { borderColor: c.color, background: '#FFFFFF' } : { borderColor: '#E2DED6', opacity: 0.7 }}
    >
      <img src={c.avatar} alt="" class={`h-[16px] w-[20px] object-contain ${c.typing ? 'animate-bob' : ''}`} />
      <span class="text-ink">{c.name}</span>
      <span style={{ color: c.busy ? c.text : '#8A8780' }}>{c.state}</span>
    </div>
  );
}

// Store totals as backend.store.project.get_storage reports them, for the whole project.
function StorePanel({ s, commits }) {
  const tile = (value, label, tone) => (
    <div class="flex min-w-0 flex-col rounded-ui border border-line-2 bg-white px-2 py-1">
      <span class="truncate font-mono text-[10.5px] leading-tight text-faint">{label}</span>
      <span class={`truncate font-mono text-[15px] font-medium leading-snug ${tone}`}>{value}</span>
    </div>
  );
  return (
    <div class="flex flex-none flex-col rounded-card border border-line bg-term">
      <div class="flex items-center gap-2 rounded-t-[7px] border-b border-line bg-term-head px-2.5 py-1.5 font-mono text-xs">
        <FsIcon />
        <span class="font-medium">get_storage</span>
        <span class="-mr-2 ml-auto" />
        <Tag tone="coral">main · read-only</Tag>
      </div>
      <div class="flex flex-col gap-1.5 px-2.5 py-2">
        <div class="grid grid-cols-2 gap-1.5 2xl:grid-cols-4">
          {tile(s.dedupe + '×', 'dedupe', 'text-blue')}
          {tile(s.compression + '×', 'compression', 'text-coral-text')}
          {tile(s.stored, 'stored', 'text-ink')}
          {tile(s.file, 'file', 'text-ink')}
        </div>
        <div class="flex h-1.5 bg-[#E6EBF5]" role="img" aria-label={`file: stored ${s.stored}, metadata ${s.metadata}, free ${s.free}`}>
          <span class="bg-blue" style={{ width: s.storedPct + '%' }} />
          <span class="bg-coral" style={{ width: s.metaPct + '%' }} />
          <span class="bg-[#C9D0DB]" style={{ width: s.freePct + '%' }} />
        </div>
        <div class="truncate font-mono text-[11px] text-muted" title={`init ${s.entries} entries · ${s.files} files · ${s.initBytes} · ${commits} commits · ${s.layers} layers`}>
          logical <b class="font-medium text-ink">{s.logical}</b> · canonical <b class="font-medium text-ink">{s.canonical}</b> · <span class="text-coral-text">metadata</span> {s.metadata} · free {s.free} · {commits} commits · {s.layers} layers
        </div>
      </div>
    </div>
  );
}

// One card per Branch Sandbox: the agents in it, and the Workspace each one has mounted right now.
function AgentBoard({ v }) {
  const cards = v.board.filter((r) => r.id !== 'pool');
  const pool = v.board.find((r) => r.id === 'pool');
  return (
    <div class="flex min-h-[320px] flex-1 flex-col rounded-card border border-line bg-white lg:min-h-0">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-[7px] border-b border-line bg-term-head px-2.5 py-1.5 font-mono text-xs text-faint">
        <span class="font-medium text-ink">sandboxes</span>
        <span>{v.counts.sb}</span>
        <span class="-mr-2 ml-auto" />
        <Tag tone="blue">{v.counts.ws} workspaces mounted</Tag>
        <span>{v.counts.idle} idle</span>
      </div>
      {/* the Sandboxes sit on a sand floor; white cards keep the text off the texture */}
      <div class="sand-floor grid min-h-0 flex-1 last:rounded-b-[7px] auto-rows-min grid-cols-[repeat(auto-fill,minmax(170px,1fr))] content-start gap-2 overflow-y-auto p-2">
        {cards.length === 0 && <div class="col-span-full py-6 text-center font-mono text-xs text-[#8C6A3A]">no Branch yet · the orchestrator forks one from main</div>}
        {cards.map((r) => (
          <div key={r.id} class="card-drop flex min-w-0 flex-col rounded-ui border bg-white transition-opacity" style={{ borderColor: r.color, opacity: r.dim ? 0.55 : 1 }}>
            <div class="flex items-center gap-2 rounded-t-[5px] px-2 py-1 font-mono text-[12.5px]" style={{ background: r.color + '1A' }}>
              <span class="h-2.5 w-2.5 flex-none" style={{ background: r.color }} />
              <span class="truncate font-medium" style={{ color: r.text }}>{r.name}</span>
              <span class="ml-auto flex-none text-[11px] text-faint">{r.note}</span>
            </div>
            <div class="flex flex-col">
              {r.chips.map((c) => (
                <div key={c.key} class="flex items-center gap-1.5 border-t border-line-2 px-1.5 py-[3px] font-mono text-[12px]" style={{ opacity: c.busy ? 1 : 0.6 }}>
                  <img src={c.avatar} alt="" class={`h-[20px] w-[24px] flex-none object-contain ${c.typing ? 'animate-bob' : ''}`} />
                  <span class="truncate text-ink">{c.name}</span>
                  <span
                    class="ml-auto flex-none px-1 py-px text-[10.5px]"
                    style={c.busy ? { background: c.color + '1F', color: c.text } : { background: '#F0EEE8', color: '#8A8780' }}
                  >
                    {c.state}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {pool && (
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-b-[7px] border-t border-[#E4D6B8] bg-[#EFE3C8] px-2.5 py-1.5 font-mono text-[11px] text-[#8C6A3A]">
          <span>unassigned</span>
          {pool.chips.map((c) => <img key={c.key} src={c.avatar} alt={c.name} title={c.name} class="h-[18px] w-[22px] object-contain opacity-70" />)}
        </div>
      )}
    </div>
  );
}

// main is read-only: the project and Branch terminal on the left, Store totals and agent
// management on the right.
function MainPanel({ v }) {
  return (
    <div class="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {/* left: the Sandboxes; right: the Store on top and the orchestrator working on it */}
      <AgentBoard v={v} />
      <div class="flex min-h-0 min-w-0 flex-col gap-3">
        <StorePanel s={v.store} commits={v.commits} />
        <Term
          minH="min-h-[260px]"
          grow
          lines={v.orch}
          stamp={['project · branch']}
          head={
            <>
              <img src="/agents/cloud.png" alt="" class={`h-[18px] w-5 object-contain ${v.orchTyping ? 'animate-bob' : ''}`} />
              <span class="font-medium">orchestrator</span>
              <span class="-mr-2 ml-auto" />
              <Tag tone="blue">project · branch</Tag>
            </>
          }
        />
      </div>
    </div>
  );
}

function BranchPanel({ b, hov, setHov }) {
  return (
    <div class="flex min-h-0 flex-1 flex-col gap-2.5 p-3">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[12.5px] text-muted">
        <span class="font-medium" style={{ color: b.text }}>{b.name}</span>
        <span>from {b.from}</span>
        <span>head {b.head}</span>
        <span>{b.n} commits · tests {b.q}/20</span>
        <span class="ml-auto bg-[#F0EEE8] px-2 py-0.5">{b.status}</span>
      </div>
      <div class="flex flex-wrap gap-1.5">{b.bench.map((c) => <Chip key={c.key} c={c} />)}</div>
      <div class="grid min-h-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:flex-1 lg:grid-rows-2">
        <Term
          lines={b.fs.lines}
          stamp={['fs · ' + b.name, 'direct to Store']}
          lit={sameStep(hov, 'fs', b.id)}
          onHover={(h) => setHov(h === null ? null : { ws: 'fs', bid: b.id })}
          head={
            <>
              <FsIcon color={b.color} />
              {b.fs.who && <img src={b.fs.who.avatar} alt="" class="h-[18px] w-[22px] animate-bob object-contain" />}
              <span class="font-medium">fs · {b.name}</span>
              <span class="min-w-0 truncate text-ghost">{b.fs.who ? b.fs.who.name + ' typing…' : 'persistent'}</span>
              <span class="-mr-2 ml-auto" />
              <Tag>direct to Store</Tag>
            </>
          }
        />
        {b.wins.map((w, k) =>
          w ? (
            <Term
              key={w.key}
              lines={w.lines}
              stamp={['sandbox ' + w.sb, 'workspace ' + w.ws + (w.mounted ? '' : w.committed ? ' · unmounted' : ' · mounting')]}
              lit={sameStep(hov, w.ws, b.id)}
              onHover={(h) => setHov(h === null ? null : { ws: w.ws, bid: b.id })}
              head={
                <>
                  <img src={w.avatar} alt="" class={`h-[18px] w-[22px] object-contain ${w.typing ? 'animate-bob' : ''}`} />
                  <span class="font-medium">{w.name}</span>
                  <span class="min-w-0 truncate text-ghost">sandbox {w.sb}</span>
                  <span class="-mr-2 ml-auto" />
                  {w.committed && <Tag tone={w.committed.startsWith('C') ? 'coral' : 'grey'}>→ {w.committed}</Tag>}
                  <Tag tone={w.mounted ? 'blue' : 'grey'}>{w.ws}{w.mounted ? ' · mounted' : ''}</Tag>
                </>
              }
            />
          ) : (
            <div key={'empty' + k} class="hidden min-h-[176px] items-center justify-center rounded-card border border-dashed border-[#E4E0D8] font-mono text-[11.5px] text-ghost sm:flex lg:min-h-0">
              opens on the next tool call
            </div>
          ),
        )}
      </div>
    </div>
  );
}

export default function OrchestrationDemo() {
  const sim = useMemo(() => new Sim(), []);
  // Dev only: lets a browser console fast-forward the demo (window.__sim.step()).
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__sim = sim;
  const [, redraw] = useState(0);
  const [hov, setHov] = useState(null);
  // Below lg, History and the terminals take turns: a switch shows one, and tapping a Commit
  // in History opens the terminals (lit where that Commit was made). From lg up both show.
  const [pane, setPane] = useState('history');
  const root = useRef(null);
  const tabRefs = useRef({});

  // Run only while the demo is on screen and the page is visible.
  useEffect(() => {
    sim.onChange = () => redraw((n) => n + 1);
    let onScreen = false;
    const sync = () => (onScreen && !document.hidden ? sim.start() : sim.stop());
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { rootMargin: '200px' });
    io.observe(root.current);
    document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); sim.stop(); };
  }, [sim]);

  const v = sim.view();
  const pick = (id) => sim.select(id);
  const onTabKey = (e, k) => {
    const n = v.tabs.length;
    const to = e.key === 'ArrowRight' ? (k + 1) % n : e.key === 'ArrowLeft' ? (k - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(v.tabs[to].id);
    tabRefs.current[v.tabs[to].id]?.focus();
  };

  return (
    <div ref={root} class="flex flex-wrap items-stretch gap-4 lg:h-full lg:flex-nowrap">
      <div role="group" aria-label="Show" class="flex w-full overflow-hidden rounded-ui border border-line bg-white lg:hidden">
        {[['history', 'History'], ['terminals', 'Terminals']].map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={pane === k}
            onClick={() => setPane(k)}
            class={`min-h-10 flex-1 cursor-pointer border-0 font-mono text-[13px] tracking-[0.04em] uppercase ${pane === k ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-blue'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Trace t={v.trace} active={v.active} hov={hov} setHov={setHov} onPick={pick} onOpen={() => setPane('terminals')} head={{ main: v.mainHead, commits: v.commits }} hide={pane !== 'history'} />
      <section aria-label="Terminals" class={`flex min-w-0 flex-[999_1_560px] flex-col rounded-card border border-line bg-white lg:h-full lg:flex-1 ${pane !== 'terminals' ? 'max-lg:hidden' : ''} ${SHADOW}`}>
        <div class="flex min-h-12 items-end rounded-t-[7px] border-b border-line bg-tab">
        <div role="tablist" aria-label="Branches" class="flex min-w-0 flex-1 flex-wrap items-end gap-1 px-2 pt-2">
          {v.tabs.map((t, k) => {
            const on = t.id === v.active;
            return (
              <button
                key={t.id}
                ref={(el) => (tabRefs.current[t.id] = el)}
                type="button"
                role="tab"
                id={'tab-' + t.id}
                aria-selected={on}
                aria-controls="branch-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => pick(t.id)}
                onKeyDown={(e) => onTabKey(e, k)}
                class={`-mb-px flex min-h-10 cursor-pointer items-center gap-2 rounded-t-ui border border-b-0 px-3 py-2 font-mono text-[13px] text-ink ${on ? 'border-line bg-white' : 'border-transparent bg-transparent hover:bg-white/60'}`}
                style={{ opacity: t.dim ? 0.55 : 1 }}
              >
                <span class="h-2 w-2" style={{ background: t.color }} />
                {t.name}
                <span class={`px-1.5 py-px text-[11.5px] ${t.readOnly ? 'bg-coral-pale text-coral-text' : 'bg-[#F0EEE8] text-faint'}`}>{t.meta}</span>
              </button>
            );
          })}
        </div>
        {/* How fast the agents work. Terminals and history share one clock, so the history
            speeds up with the work. */}
        <div role="group" aria-label="Work speed" class="mx-2 mb-2 flex flex-none self-end rounded-ui overflow-hidden border border-line bg-white">
          {SPEEDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={v.speed === k}
              onClick={() => sim.setSpeed(k)}
              class={`min-h-7 cursor-pointer border-0 px-2 font-mono text-[11.5px] ${v.speed === k ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-blue'}`}
            >
              {k}×
            </button>
          ))}
        </div>
        </div>
        <div id="branch-panel" role="tabpanel" aria-labelledby={'tab-' + v.active} class="flex min-h-0 flex-1 flex-col">
          {v.branch ? <BranchPanel b={v.branch} hov={hov} setHov={setHov} /> : <MainPanel v={v} />}
        </div>
      </section>
    </div>
  );
}
