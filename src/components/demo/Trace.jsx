import { memo } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BLUE, GREEN, GREEN_DARK, INK, TWIG, DRY, LEAD, LEAF, at, shade, short } from './treeArt.js';

// History drawn as a tree, standing upright or lying on its side. main is the middle bough,
// green and a little thicker than the rest, with a band for each Layer in the color of the
// Branch that published it. Each Branch is a bough in its own color, in a nested,
// collapsible tree of rows; every Commit is a leaf on it, whether a Sandbox tool call or an
// fs write made it. A bough ends at its head, tagged with the Branch's name: it does not
// grow with time, the head moves forward when a Commit lands. A fork drops out of the
// parent's head and rounds into its row; a merge grafts the child back with a knot, a
// publish is a dashed stem into the trunk, and a stopped Branch is a bare twig.
// When a Commit lands, the agent that made it pops up above it. To explore, hover or click
// a Branch to light its lineage (and label its Commits), and drag, scroll, use ← → or the
// overview strip underneath to move through the whole run.

export const sameStep = (hov, ws, bid) => !!hov && !!ws && hov.ws === ws && (ws !== 'fs' || hov.bid === bid);

const SEC = 0.7; // seconds per sim tick
// The history shows a fixed WINDOW of sim time. It runs on the work's clock, so when the
// work speeds up (the 1x-10x control on the terminals), the history moves faster with it.
const WINDOW = 40;
const MAIN_H = 46, MAIN_Y = 30, ROW_MIN = 40, ROW_MAX = 60, OV_H = 34, AXIS_H = 20;
const GRID = [5, 10, 30, 60, 120, 300, 600, 1800];
// Branch tree geometry: each level indents one icon column; a child's guide leaves the
// centre of its parent's icon and turns into the child with a rounded corner.
const TREE_X = 8, INDENT = 14, ICON = 12, RAIL = '#CFC9BE';
const iconX = (level) => TREE_X + level * INDENT;

// 12px explorer icons: main is the root, a Branch with forks a folder (open or folded),
// a Branch without forks a file. A stopped Branch's icon is only outlined.
function Glyph({ kind, color, hollow }) {
  const fill = hollow ? '#FFFFFF' : color;
  const line = { stroke: color, 'stroke-width': hollow ? 1.2 : 0, 'stroke-linejoin': 'round' };
  if (kind === 'root') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <rect x="0.5" y="0.5" width="11" height="11" rx="2" fill={color} />
        <path d="M7.5 3L4.5 9" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" />
      </svg>
    );
  }
  if (kind === 'file') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2.5 1H7.5L10 3.5V11H2.5Z" fill={fill} {...line} />
        <path d="M7.5 1V3.5H10" fill="none" stroke={hollow ? color : '#FFFFFF'} stroke-width="1" stroke-opacity={hollow ? 1 : 0.7} />
      </svg>
    );
  }
  if (kind === 'open') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M1 2H4.5L5.5 3H10V5H1Z" fill={fill} opacity={hollow ? 1 : 0.55} {...line} />
        <path d="M2.2 5.2H11.5L10 10.5H0.7Z" fill={fill} {...line} />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 2H4.5L5.5 3H11V10.5H1Z" fill={fill} {...line} />
      {!hollow && <path d="M1 4.5H11" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1" />}
    </svg>
  );
}
const DROP = 34, MAIN_TH = 6.5; // main is a little thicker than a Branch's 3.4
// A fork leaves its parent at the fork point, drops, and rounds into the child's row.
const drop = (x, y0, y1) => `M${x} ${y0}C${x} ${y0 + (y1 - y0) * 0.8} ${x + DROP * 0.3} ${y1} ${x + DROP} ${y1}`;
// Upright, a Branch sprouts the way a bough does: out of its parent slanting upward, then
// curving up into its own column; SPROUT is how far up that takes.
const SPROUT = 58;
const sprout = (x, y0, y1) => `M${x} ${y0}C${x + SPROUT * 0.5} ${y0 + (y1 - y0) * 0.3} ${x + SPROUT * 0.6} ${y1} ${x + SPROUT} ${y1}`;
// A merge or publish leaves the child's head at x0, runs along its row and rises into the
// square at x.
const rise = (x0, x, y0, y1) => {
  const d = Math.max(8, Math.min(DROP, x - x0));
  return `M${Math.min(x0, x - d)} ${y0}L${x - d} ${y0}C${x - d * 0.3} ${y0} ${x} ${y0 + (y1 - y0) * 0.8} ${x} ${y1}`;
};
const clock = (t) => {
  const sec = Math.round(t * SEC);
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
};

// Rows in tree order. A collapsed Branch keeps its descendants' blocks in its own row;
// a stopped Branch leaves the tree once it has scrolled out of view with all its descendants.
// Each Branch forked from main heads a group (its whole subtree), and `place` says which
// groups sit above main; those are mirrored, children above their parent, so every Branch
// stays next to the one it forked from. Rows share the panel's height (ROW_MIN–ROW_MAX
// each); r.c is a row's line.
function layout(branches, collapsed, start, boxH, place) {
  const kids = {};
  // A Branch joins the tree once the orchestrator's terminal has printed its fork.
  for (const b of branches) if (b.seen) (kids[b.pid] ||= []).push(b);
  const seen = new Map();
  const visible = (b) => {
    if (!seen.has(b.id)) seen.set(b.id, b.t1 === null || b.t1 >= start || (kids[b.id] || []).some(visible));
    return seen.get(b.id);
  };
  const hide = (pid, into) => {
    for (const k of kids[pid] || []) { into.hides.push(k.id); hide(k.id, into); }
  };
  const build = (b, depth, out) => {
    const row = { id: b.id, b, depth, kids: (kids[b.id] || []).length, hidden: 0, hides: [] };
    out.push(row);
    if (collapsed[b.id]) { hide(b.id, row); row.hidden = row.hides.length; }
    else for (const k of (kids[b.id] || []).filter(visible)) build(k, depth + 1, out);
  };
  const groups = (kids.main || []).filter(visible).map((b) => {
    const out = [];
    build(b, 0, out);
    return { id: b.id, rows: out, n: out.length };
  });
  const up = place(groups);
  const above = groups.filter((g) => up.has(g.id)).flatMap((g) => g.rows).reverse();
  for (const r of above) r.up = true;
  const rows = [...above, { id: 'main', depth: -1 }, ...groups.filter((g) => !up.has(g.id)).flatMap((g) => g.rows)];
  const rowOf = {};
  rows.forEach((r, i) => { rowOf[r.id] = i; for (const id of r.hides || []) rowOf[id] = i; });
  const h = Math.max(ROW_MIN, Math.min(ROW_MAX, Math.floor((boxH - MAIN_H) / Math.max(1, rows.length - 1))));
  let y = 0;
  for (const r of rows) {
    r.y = y;
    r.h = r.id === 'main' ? MAIN_H : h;
    r.c = r.id === 'main' ? y + MAIN_Y : y + Math.round(h / 2);
    y += r.h;
  }
  return { rows, rowOf, height: y, mi: rowOf.main };
}

// Splitting the tree around main. It turns on at SPLIT_ON Branch rows and off again at
// SPLIT_OFF, so it does not flicker at the edge. A group keeps its side once given one;
// a new group goes to the lighter side. Sides need not match: a group moves only when one
// side outweighs the other by more than about a third, and then at most once per COOLDOWN.
const SPLIT_ON = 6, SPLIT_OFF = 3, COOLDOWN = 20;
function placeGroups(st, groups, tick, on = SPLIT_ON, off = SPLIT_OFF) {
  const total = groups.reduce((a, g) => a + g.n, 0);
  if (!st.split && total >= on) st.split = true;
  else if (st.split && total <= off) { st.split = false; st.of = {}; }
  if (!st.split) return new Set();
  const load = { up: 0, down: 0 };
  for (const g of groups) if (st.of[g.id]) load[st.of[g.id]] += g.n;
  for (const g of groups) {
    if (st.of[g.id]) continue;
    st.of[g.id] = load.up < load.down ? 'up' : 'down';
    load[st.of[g.id]] += g.n;
  }
  const diff = Math.abs(load.up - load.down);
  if (diff > Math.max(2, total * 0.35) && tick - st.last >= COOLDOWN) {
    const heavy = load.up > load.down ? 'up' : 'down';
    // move the group that evens the sides best without tipping them the other way
    let best = null;
    for (const g of groups) {
      if (st.of[g.id] !== heavy || g.n >= diff) continue;
      if (!best || Math.abs(diff - 2 * g.n) < Math.abs(diff - 2 * best.n)) best = g;
    }
    if (best) { st.of[best.id] = heavy === 'up' ? 'down' : 'up'; st.last = tick; }
  }
  return new Set(groups.filter((g) => st.of[g.id] === 'up').map((g) => g.id));
}

function Trace({ t, active, hov, setHov, onPick, head }) {
  const wrap = useRef(null);
  const [w, setW] = useState(320);
  const [anchor, setAnchor] = useState(null); // left edge in ticks while panned; null follows now
  const [collapsed, setCollapsed] = useState({});
  const [tip, setTip] = useState(null);
  const sides = useRef({ split: false, of: {}, last: -Infinity }); // which groups sit above main
  const [focus, setFocus] = useState(null); // the clicked Branch whose lineage is lit
  const [peek, setPeek] = useState(null); // the hovered Branch, previewing its lineage
  const ov = useRef(false); // dragging in the overview
  const drag = useRef(null);
  const box = useRef(null);
  const [boxH, setBoxH] = useState(300);
  const [boxW, setBoxW] = useState(520);
  const lastPx = useRef(0);
  const scroll = useRef({ set: 0, top: 0, user: false }); // upright: the sideways scroll we set, and whether the viewer took over
  const base = useRef({ left: 0 }); // the live window's left edge

  // The history is a tree standing upright (time runs up main, Branches grow out to both
  // sides) or lying on its side; the header toggles between them on every screen size.
  // narrow (below 640px) only narrows the label column.
  const [narrow, setNarrow] = useState(false);
  const [view, setView] = useState('upright');
  const upright = view === 'upright';
  const pickView = (v) => { sides.current = { split: false, of: {}, last: -Infinity }; scroll.current.user = false; setView(v); };
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (!box.current) return undefined;
    const rh = new ResizeObserver(([e]) => { setBoxH(Math.round(e.contentRect.height)); setBoxW(Math.round(e.contentRect.width)); });
    rh.observe(box.current);
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, Math.round(e.contentRect.width))));
    if (!upright && wrap.current) ro.observe(wrap.current);
    return () => { ro.disconnect(); rh.disconnect(); };
  }, [narrow, upright]);

  // History is drawn left to right: the window's left edge stays put while "now" moves
  // right. When now reaches 92% of the width, the window slides forward to put it at 75%,
  // so little of the view is empty future.
  const now = t.tick + 1;
  const bs = base.current;
  const span = WINDOW / SEC;
  if (now > bs.left + span * 0.92 || now < bs.left) bs.left = Math.max(0, now - span * 0.75);
  // tl is the time axis's length on screen: the width lying down, the height upright.
  // Upright, time 0 sits GROUND px above the bottom edge, so the base of the trunk stands
  // on something, and forks take FD px of time to reach their column.
  const GROUND = 14;
  const tl = upright ? Math.max(120, boxH - GROUND) : w;
  const FD = upright ? SPROUT : DROP;
  const px = tl / span;
  const live = anchor === null;
  const start = live ? bs.left : anchor;
  const right = start + span;
  const detail = px > 4; // room for Commit labels (lanes drop the ones that would collide)
  const dense = px < 2.5; // Commits become ticks
  const inView = (a, b) => b >= start - 2 && a <= right + 2;
  // Upright, the tree always grows to both sides of the trunk once there are two groups.
  const { rows, rowOf, height, mi } = layout(t.branches, collapsed, start, upright ? boxW : boxH, (groups) =>
    upright ? placeGroups(sides.current, groups, t.tick, 2, 1) : placeGroups(sides.current, groups, t.tick));
  const MC = rows[mi].c; // main's line
  // Upright, the plot is the sideways one turned a quarter turn: time runs up, rows run
  // left to right. The plot is as wide as twice its longer side, so the trunk is always in
  // the middle; when a side outgrows half the panel, the rows scroll sideways.
  const UW = Math.max(boxW, 2 * Math.max(MC, height - MC) + 24);
  const off = upright ? Math.round(UW / 2 - MC) : 0;
  const Y0 = upright ? -off : 0, Y1 = upright ? UW - off : height; // the plot's row extent
  // Upright, the rows scroll sideways once a side outgrows the panel; the trunk stays in
  // the middle of the view until the viewer scrolls the rows themselves.
  useEffect(() => {
    const el = box.current, sc = scroll.current;
    if (!upright || !el || sc.user) return;
    sc.set = Math.max(0, Math.round((el.scrollWidth - el.clientWidth) / 2));
    el.scrollLeft = sc.set;
  }, [upright, UW, boxW]);
  // Upright, the panel also scrolls through time: its content is as tall as the run so far,
  // the top is the live window and scrolling down goes back. The plot itself stays put
  // (sticky) and redraws for the scrolled-to window; panning by drag, keys or the overview
  // moves the scroll bar to match.
  const CH = Math.round((bs.left + span) * px) + GROUND; // the content's height upright
  const wantTop = Math.max(0, Math.round((bs.left - (anchor ?? bs.left)) * px));
  useEffect(() => {
    const el = box.current, sc = scroll.current;
    if (!upright || !el || Math.abs(el.scrollTop - wantTop) <= 1) return;
    sc.top = wantTop;
    el.scrollTop = wantTop;
  });
  const onScroll = (e) => {
    const el = e.currentTarget, sc = scroll.current;
    if (Math.abs(el.scrollLeft - sc.set) > 1) sc.user = true;
    if (Math.abs(el.scrollTop - sc.top) > 1) { sc.top = el.scrollTop; panTo(bs.left - el.scrollTop / px); }
  };

  const shift = -start * px;
  // Slide when the window pages forward, but jump when the width changes.
  // Animations run at the demo's playback speed, like everything else.
  const k = t.speed || 1;
  const glide = live && Math.abs(lastPx.current - px) < 1e-6 ? `transform ${600 / k}ms ease-out` : 'none';
  useEffect(() => { lastPx.current = px; });
  const tickGlide = Math.abs(lastPx.current - px) < 1e-6 ? `transform ${700 / k}ms linear` : 'none';

  // Panning moves the left edge; reaching the live window again resumes following.
  const panTo = (left) => {
    const next = Math.max(0, left);
    setAnchor(next >= bs.left ? null : next);
  };
  // Dragging along the time axis pans: sideways to the right goes back in time, upright
  // downward goes forward. The pointer is captured only once a drag starts, so a click
  // still reaches the leaf or tag under it. Upright, a finger scrolls the panel natively
  // (time up and down, rows sideways), so touch does not drag.
  const onDown = (e) => {
    if (e.button !== 0 || (upright && e.pointerType === 'touch')) return;
    drag.current = { x: e.clientX, y: e.clientY, start, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dt = upright ? -(e.clientY - d.y) : e.clientX - d.x;
    if (!d.moved && Math.abs(dt) > 3) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
    if (d.moved) panTo(d.start - dt / px);
  };
  const onUp = () => { setTimeout(() => (drag.current = null), 0); };
  const onWheel = (e) => {
    if (upright) return; // upright, the wheel scrolls the rows natively
    const dx = e.shiftKey ? e.deltaY : e.deltaX;
    if (!dx || Math.abs(e.deltaX) < Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    panTo(start + dx / px);
  };
  const byId = Object.fromEntries(t.branches.map((b) => [b.id, b]));
  // Focus: a clicked (or hovered) Branch lights its lineage, its ancestors up to main and
  // everything forked from it. The rest dims, and only the lineage keeps Commit labels.
  const fid = peek && byId[peek] ? peek : focus && byId[focus] ? focus : null;
  const lineage = new Set();
  if (fid) {
    for (let id = fid; id && id !== 'main'; id = byId[id]?.pid) lineage.add(id);
    lineage.add('main');
    const down = (id) => { for (const b of t.branches) if (b.pid === id && !lineage.has(b.id)) { lineage.add(b.id); down(b.id); } };
    down(fid);
  }
  const lit = (id) => !fid || lineage.has(id);
  const choose = (id) => {
    if (id === 'main') { setFocus(null); onPick('main'); return; }
    setFocus(focus === id ? null : id);
    if (byId[id]?.status !== 'stopped') onPick(id);
  };
  const click = (bid) => { if (!drag.current?.moved) { setFocus(bid); if (byId[bid]?.status !== 'stopped') onPick(bid); } };
  const onKey = (e) => {
    const back = upright ? 'ArrowDown' : 'ArrowLeft', fwd = upright ? 'ArrowUp' : 'ArrowRight';
    if (e.key === back || e.key === fwd) { e.preventDefault(); panTo(start + (e.key === back ? -1 : 1) * span / 4); }
    else if (e.key === 'End') { e.preventDefault(); setAnchor(null); }
    else if (e.key === 'Escape') setFocus(null);
  };

  // Grid lines every "nice" interval at least ~70px apart; a time label never sits under "now".
  const step = (GRID.find((g) => (g / SEC) * px >= 70) || 3600) / SEC;
  const grid = [];
  for (let g = Math.ceil(start / step) * step; g <= right; g += step) grid.push(g);
  const underNow = (g) => (upright ? Math.abs(g - now) * px < 14 : g * px + 31 > now * px - 1 && g * px + 3 < now * px + 33);

  const commits_ = t.spans.filter((sp) => sp.label && inView(at(sp), at(sp)) && rowOf[sp.bid] !== undefined);
  const merges_ = t.merges.filter((m) => inView(m.t, m.t) && rowOf[m.from] !== undefined && rowOf[m.into] !== undefined);
  // Squares on one line are strung like beads: at least BEAD px apart and after the fork's
  // curve, so Commits that land in the same tick sit side by side instead of on top of each
  // other, and never past "now".
  const xOf = {}, lines = {}, side = {};
  const BEAD = detail ? 20 : 13;
  if (!dense) {
    for (const sp of commits_) (lines[rowOf[sp.bid]] ||= []).push({ key: sp.label, t: at(sp), text: short(sp) });
    for (const m of merges_) (lines[rowOf[m.into]] ||= []).push({ key: m.label, t: m.t, text: 'merge' });
    for (const [k, list] of Object.entries(lines)) {
      const b = rows[k].b;
      list.sort((a, b) => a.t - b.t);
      let prev = b ? b.t0 * px + FD + 6 - BEAD : -Infinity;
      list.forEach((e, n) => { prev = xOf[e.key] = Math.max(e.t * px, prev + BEAD); side[e.key] = n % 2; });
      let next = now * px;
      for (let i = list.length - 1; i >= 0; i--) { next = xOf[list[i].key] = Math.min(xOf[list[i].key], next); next -= BEAD; }
    }
  }
  const xAt = (key, tk) => xOf[key] ?? tk * px;
  // Labels take one of two lanes, under the line first, then over it, and are left out
  // when neither has room or they would be cut off at the edge of the view.
  const L = start * px + 2, R = start * px + tl - 2;
  const lane = {};
  if (detail && !upright) { // upright, a row is too narrow for labels; hover shows them
    for (const [k, list] of Object.entries(lines)) {
      if (!lit(rows[k].id)) continue;
      const ends = [-Infinity, -Infinity];
      for (const e of list) {
        const x = xOf[e.key], half = e.text.length * 3 + 2;
        if (x - half < L || x + half > R) continue;
        const j = x - half >= ends[0] + 6 ? 0 : x - half >= ends[1] + 6 ? 1 : -1;
        if (j < 0) continue;
        ends[j] = x + half; lane[e.key] = j;
      }
    }
  }
  // Where each Commit, merge and Layer sits, and each row's head: its newest one.
  const posOf = {}, headX = {};
  const reach = (k, x) => { if (k !== undefined && !(headX[k] >= x)) headX[k] = x; };
  for (const pb of t.pubs) { posOf[pb.label] = pb.t * px; reach(mi, pb.t * px); }
  for (const sp of t.spans) if (sp.label) { const x = xAt(sp.label, at(sp)); posOf[sp.label] = x; reach(rowOf[sp.bid], x); }
  for (const m of t.merges) { const x = xAt(m.label, m.t); posOf[m.label] = x; reach(rowOf[m.into], x); }
  // A fork leaves the parent's head at the time, or the fork time if that has not printed yet.
  const forkX = (b) => Math.min(posOf[b.from.split(' @ ')[1]] ?? Infinity, b.t0 * px);
  const headOf = (i) => (rows[i].b ? Math.max(headX[i] ?? 0, forkX(rows[i].b) + FD) : headX[mi] ?? 0);
  const slide = `${600 / k}ms ease-out`;
  // Curves sit under the lines: thin and faint, bold for the focused lineage.
  const curve = (id) => (dense ? { w: 1.5, o: 0.4 } : !fid ? { w: 2, o: 0.6 } : lineage.has(id) ? { w: 2.5, o: 0.9 } : { w: 1.5, o: 0.15 });
  const halo = (i) => (rows[i].id === active ? '#F3F6FC' : '#FFFFFF');

  // Fresh events pop their agent for about a second (the animation fades it by then).
  const pops = [];
  if (!dense) {
    for (const sp of commits_) if (t.tick - at(sp) < 2 && lit(rows[rowOf[sp.bid]].id)) {
      pops.push({ key: sp.label, x: xAt(sp.label, at(sp)), y: rows[rowOf[sp.bid]].c, avatar: sp.avatar });
    }
    for (const m of merges_) if (t.tick - m.t < 2) {
      pops.push({ key: m.label, x: xAt(m.label, m.t), y: rows[rowOf[m.into]].c, avatar: LEAD, tag: 'merge', color: byId[m.from].color });
    }
    for (const pb of t.pubs) if (pb.bid && t.tick - pb.t < 2) {
      pops.push({ key: pb.label, x: pb.t * px, y: upright ? MC : MC - 8, avatar: LEAD, tag: 'publish ' + pb.label, color: GREEN_DARK });
    }
  }

  // Overview: the whole run in one strip. Bars count Commits over time (the focused Branch's
  // share in its color), blue ticks are Layers, and the box is the part the graph shows.
  // Dragging the box (or clicking anywhere) moves the graph there.
  const ovW = upright ? Math.max(120, boxW - (narrow ? 132 : 156)) : w;
  const total = Math.max(now, span), sx = ovW / total;
  const nb = Math.max(1, Math.floor(ovW / 4)), bw = ovW / nb;
  const bins = new Array(nb).fill(0), own = new Array(nb).fill(0);
  for (const sp of t.spans) {
    if (!sp.label) continue;
    const i = Math.min(nb - 1, Math.floor((at(sp) * sx) / bw));
    bins[i] += 1;
    if (sp.bid === fid) own[i] += 1;
  }
  const peakBin = Math.max(3, ...bins);
  const ovTo = (e) => { const r = e.currentTarget.getBoundingClientRect(); panTo((e.clientX - r.left) / sx - span / 2); };
  const ovDown = (e) => { if (e.button !== 0) return; ov.current = true; e.currentTarget.setPointerCapture(e.pointerId); ovTo(e); };
  const ovMove = (e) => { if (ov.current) ovTo(e); };
  const ovUp = () => { ov.current = false; };

  const live_ = t.branches.filter((b) => b.status === 'live').length;
  const commits = head.commits;
  const mono = 'IBM Plex Mono, monospace';

  // The plot, drawn lying down in time × rows; upright turns it a quarter turn, and text
  // and tags turn back so they read left to right.
  const plot = (
    <>
        {rows.map((r) => r.id === active && <rect key={'a' + r.id} x="0" y={r.y} width={tl} height={r.h} fill="#F3F6FC" />)}
        {!upright && rows.map((r) => <line key={'l' + r.id} x1="0" x2={w} y1={r.y + r.h - 0.5} y2={r.y + r.h - 0.5} stroke="#ECE9E2" />)}
        <g style={{ transform: `translateX(${shift}px)`, transition: glide }}>
          {grid.map((g) => <line key={'g' + g} x1={g * px} x2={g * px} y1={Y0} y2={Y1} stroke="#F1EEE8" />)}
          {/* upright, the times sit at the plot's left edge, just above their grid line */}
          {upright && grid.map((g) => !underNow(g) && (
            <text key={'gt' + g} transform={`translate(${g * px} ${Y0 + 4}) rotate(90)`} y="-3" font-size="10" font-family={mono} fill="#8A8780">{clock(g)}</text>
          ))}
          <g style={{ transform: `translateX(${now * px}px)`, transition: tickGlide }}>
            <line x1="0" x2="0" y1={Y0} y2={Y1} stroke="#1E2533" stroke-opacity="0.35" stroke-dasharray="2 3" />
            {upright && <text transform={`translate(0 ${Y0 + 4}) rotate(90)`} y="-3" font-size="10" font-weight="600" font-family={mono} fill="#1E2533">now</text>}
          </g>

          {/* curves first, under every line: forks drop out of the parent's head,
              merges and publishes rise from the child's head */}
          {rows.map((r) => {
            if (!r.b) return null;
            const c = curve(r.id);
            const bare = r.b.status === 'stopped';
            return <path key={'f' + r.id} d={(upright ? sprout : drop)(forkX(r.b), rows[rowOf[r.b.pid]].c, r.c)} fill="none" stroke={bare ? TWIG : shade(r.b.color, -0.12)} stroke-width={c.w + 0.5} opacity={c.o} stroke-linecap="round" />;
          })}
          {!dense && merges_.map((m) => {
            const kf = rowOf[m.from], ki = rowOf[m.into];
            if (kf === ki) return null;
            const x = xAt(m.label, m.t), c = curve(m.from);
            return <path key={'mr' + m.label} d={rise(posOf[m.fromHead] ?? x - DROP, x, rows[kf].c, rows[ki].c)} fill="none" stroke={byId[m.from].color} stroke-width={c.w} opacity={c.o} />;
          })}
          {!dense && t.pubs.map((pb) => {
            const kb = pb.bid ? rowOf[pb.bid] : undefined;
            if (kb === undefined || !inView(pb.t, pb.t)) return null;
            const x = pb.t * px, c = curve(pb.bid);
            return <path key={'pr' + pb.label} d={rise(posOf[pb.from] ?? x - DROP, x, rows[kb].c, MC)} fill="none" stroke={byId[pb.bid].color} stroke-width={Math.min(2.2, c.w)} opacity={Math.max(c.o, 0.3)} stroke-dasharray="4 3" />;
          })}

          {/* boughs end at their head: they do not grow with time. A stopped Branch is a bare twig */}
          {rows.map((r, i) => {
            if (!r.b) return null;
            const x0 = forkX(r.b) + FD, bare = r.b.status === 'stopped';
            const th = r.depth === 0 ? 3.4 : 2.6;
            return <rect key={'b' + r.id} x={x0} y={r.c - th / 2} height={th} rx={th / 2} fill={bare ? TWIG : shade(r.b.color, -0.12)} opacity={lit(r.id) ? 0.9 : 0.15} style={{ width: Math.max(0, headOf(i) - x0) + 'px', transition: `width ${slide}, opacity 200ms` }} />;
          })}

          {/* main is the middle bough, green and a little thicker than the Branches. Each Layer is
              a band across it where it was published, in the color of the Branch that
              published it; the newest one pops in */}
          {(() => {
            const end = headOf(mi) + 14, rings = [];
            rings.push(<rect key="main" x="0" y={MC - MAIN_TH / 2} height={MAIN_TH} rx={MAIN_TH / 2} fill={GREEN} style={{ width: Math.max(0, end) + 'px', transition: `width ${slide}` }} />);
            t.pubs.forEach((pb, j) => {
              const x0 = pb.t * px;
              if (x0 < L - 4 || x0 > R + 4) return;
              const color = pb.bid && byId[pb.bid] ? byId[pb.bid].color : GREEN_DARK;
              rings.push(
                <rect
                  key={'ring' + pb.label}
                  x={x0 - 2}
                  y={MC - MAIN_TH / 2 - 3}
                  width="4"
                  height={MAIN_TH + 6}
                  rx="1.5"
                  fill={color}
                  stroke="#FFFFFF"
                  stroke-width="1"
                  class={pb.bid && t.tick - pb.t < 3 ? 'coin-pop' : undefined}
                  onMouseEnter={() => setTip({ ...pb, ring: j + 1 })}
                  onMouseLeave={() => setTip(null)}
                />,
              );
            });
            const top = MC - MAIN_TH / 2 - 6;
            for (const pb of t.pubs) {
              const x = pb.t * px;
              if (x + 4 < L || x > R) continue;
              const color = pb.bid && byId[pb.bid] ? byId[pb.bid].text : GREEN_DARK;
              // upright, a Layer's label sits left of main, level with its band
              rings.push(upright ? (
                <text key={'rl' + pb.label} transform={`translate(${Math.max(x, L + 6)} ${top}) rotate(90)`} y="3.5" text-anchor="end" font-size="10" font-family={mono} font-weight="600" fill={color} style={{ pointerEvents: 'none' }}>{pb.label}</text>
              ) : (
                <text key={'rl' + pb.label} x={Math.max(x + 2, L + 2)} y={Math.max(rows[mi].y + 10, top)} font-size="10" font-family={mono} font-weight="600" fill={color} style={{ pointerEvents: 'none' }}>{pb.label}</text>
              ));
            }
            return rings;
          })()}

          {/* merges graft the child back: a knot in the parent's color with the child's at its heart */}
          {merges_.map((m) => {
            const ki = rowOf[m.into], x = xAt(m.label, m.t), py = rows[ki].c;
            const on = tip && tip.label === m.label, into = byId[m.into];
            return (
              <g key={m.label} opacity={lit(rows[ki].id) ? 1 : 0.3} onMouseEnter={() => setTip({ ...m, merge: true })} onMouseLeave={() => setTip(null)} onClick={() => click(m.into)}>
                {dense ? (
                  <rect x={x - 1.5} y={py - 7} width="3" height="14" fill={into.color} />
                ) : (
                  <g transform={`translate(${x} ${py})`}>
                    <g class={t.tick - m.t < 3 ? 'coin-pop' : undefined}>
                      <circle r="6.5" fill="#FFFFFF" stroke={on ? INK : shade(into.color, -0.12)} stroke-width="2.4" />
                      <circle r="2.8" fill={byId[m.from].color} />
                    </g>
                  </g>
                )}
              </g>
            );
          })}

          {/* Commits are leaves, one each, from a Sandbox tool call or an fs write alike, turning
              up and down along the bough in light and dark shades of its color */}
          {commits_.map((sp) => {
            const ki = rowOf[sp.bid], r = rows[ki], b = byId[sp.bid];
            const x = xAt(sp.label, at(sp)), y = r.c;
            const on = sameStep(hov, sp.ws, sp.bid);
            const enter = () => { setTip(sp); setHov({ ws: sp.ws, bid: sp.bid }); };
            const leave = () => { setTip(null); setHov(null); };
            return (
              <g key={sp.label} opacity={!lit(r.id) ? 0.3 : r.id !== sp.bid ? 0.55 : 1} onMouseEnter={enter} onMouseLeave={leave} onClick={() => click(sp.bid)}>
                {dense ? (
                  <rect x={x - 1} y={y - 6} width="2.5" height="12" fill={on ? INK : b.status === 'stopped' ? DRY : b.color} />
                ) : (
                  <g transform={`translate(${x - 4} ${y}) rotate(${side[sp.label] ? 38 : -38})`}>
                    <g class={t.tick - at(sp) < 3 ? 'coin-pop' : undefined}>
                      <path
                        d={LEAF}
                        fill={b.status === 'stopped' ? DRY : shade(b.color, [0, 0.22, -0.14][Number(sp.label.slice(1)) % 3])}
                        stroke={on ? INK : 'none'}
                        stroke-width={on ? 1.6 : 0}
                      />
                      <path d="M1.5 0H12" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.9" stroke-linecap="round" />
                    </g>
                  </g>
                )}
              </g>
            );
          })}

          {/* labels over everything they cross, with a halo in the row's color */}
          {Object.entries(lines).map(([ki, list]) => list.map((e) => lane[e.key] !== undefined && (
            <text
              key={'t' + e.key}
              x={xOf[e.key]}
              y={rows[ki].c + (lane[e.key] ? -10 : 18)}
              text-anchor="middle"
              font-size="10"
              font-family={mono}
              fill="#5F5D58"
              stroke={halo(ki)}
              stroke-width="3"
              stroke-linejoin="round"
              paint-order="stroke"
              style={{ pointerEvents: 'none' }}
            >
              {e.text}
            </text>
          )))}

          {/* a stopped Branch drops one dry leaf under its tip */}
          {!dense && rows.map((r, i) => r.b && r.b.status === 'stopped' && headX[i] !== undefined && headX[i] >= L && headX[i] <= R && (
            <g key={'fall' + r.id} transform={`translate(${headX[i] + 4} ${r.c + 13}) rotate(14)`} style={{ pointerEvents: 'none' }}>
              <path d={LEAF} fill={DRY} />
            </g>
          ))}

          {/* each line's head: the Branch's name just past its newest square, sliding
              forward as Commits land; outlined once the Branch has stopped */}
          {!dense && rows.map((r, i) => {
            const hx = r.b ? headOf(i) : headOf(mi) + 8;
            if (hx < L - 4 || hx > R) return null;
            const name = r.b ? r.b.name : 'main', color = r.b ? r.b.color : GREEN_DARK, stopped = r.b && r.b.status === 'stopped';
            // upright, the tag stands just above the head, reads left to right and focuses the Branch
            const tw = name.length * 6.2 + 7;
            if (upright) return (
              <g key={'h' + r.id} opacity={lit(r.id) ? 1 : 0.35} style={{ transform: `translate(${hx + 6}px, ${r.c}px)`, transition: `transform ${slide}`, cursor: 'pointer' }}
                onClick={() => { if (!drag.current?.moved) choose(r.id); }} onMouseEnter={() => setPeek(r.b ? r.id : null)} onMouseLeave={() => setPeek(null)}>
                <title>{r.b ? (focus === r.id ? 'Show every Branch' : 'Focus ' + name) + ' · forked from ' + r.b.from + ' · ' + r.b.shown.n + ' commits' : 'main · show every Branch'}</title>
                <g transform="rotate(90)">
                  <rect x={-tw / 2} y="-13.5" width={tw} height="13" rx="2" fill={stopped ? '#FFFFFF' : color} stroke={color} stroke-width={focus === r.id ? 2 : 1} />
                  <text x={-tw / 2 + 3.5} y="-3.5" font-size="10" font-weight="600" font-family={mono} fill={stopped ? (r.b.text || color) : '#FFFFFF'}>{name}</text>
                </g>
              </g>
            );
            return (
              <g key={'h' + r.id} opacity={lit(r.id) ? 1 : 0.35} style={{ transform: `translate(${hx + 9}px, ${r.c - 7}px)`, transition: `transform ${slide}`, pointerEvents: 'none' }}>
                <rect x="0.5" y="0.5" width={name.length * 6.2 + 7} height="13" rx="2" fill={stopped ? '#FFFFFF' : color} stroke={color} />
                <text x="4" y="10.5" font-size="10" font-weight="600" font-family={mono} fill={stopped ? (r.b.text || color) : '#FFFFFF'}>{name}</text>
              </g>
            );
          })}

          {/* the agent behind each new Commit, merge or publish pops up over it */}
          {pops.map((p) => (
            <g key={'pop' + p.key} transform={`translate(${p.x} ${p.y})`} style={{ pointerEvents: 'none' }}>
              <g transform={upright ? 'rotate(90)' : undefined}><g class="agent-pop">
                {p.tag && (
                  <>
                    <rect x="12" y="-29" width={p.tag.length * 6.2 + 8} height="14" fill={p.color} />
                    <text x="16" y="-19" font-size="10" font-weight="600" font-family={mono} fill="#FFFFFF">{p.tag}</text>
                  </>
                )}
                <image href={p.avatar} x="-11" y="-32" width="22" height="20" preserveAspectRatio="xMidYMax meet" style={{ imageRendering: 'pixelated' }} />
              </g></g>
            </g>
          ))}
        </g>
    </>
  );
  // The timeline pane: drag, use the arrow keys or the overview to move through time.
  const pane = {
    tabIndex: 0,
    'aria-label': upright
      ? 'History, upright. Up and down arrows move through time, End returns to now, Escape clears the focus.'
      : 'History timeline. Left and right arrows move through time, End returns to now, Escape clears the focus.',
    class: `relative min-w-0 flex-1 cursor-grab ${upright ? 'touch-auto' : 'touch-pan-y'} select-none outline-none focus-visible:shadow-[inset_0_0_0_2px_#2F5BB5] active:cursor-grabbing`,
    onPointerDown: onDown,
    onPointerMove: onMove,
    onPointerUp: onUp,
    onPointerCancel: onUp,
    onWheel,
    onKeyDown: onKey,
  };

  return (
    <section aria-label="History" class="flex min-w-0 flex-[1_1_440px] flex-col border border-line bg-white shadow-[0_1px_0_#E2DED6,0_12px_32px_rgba(30,37,51,0.06)] xl:h-full xl:flex-[0_1_40%]">
      <div class="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-tab px-3.5 py-2 font-mono text-xs text-faint">
        <span class="font-medium tracking-[0.06em] text-ink">HISTORY</span>
        <span style={{ color: GREEN_DARK }}>main @ {head.main}</span>
        <span>{commits.toLocaleString('en-US')} commits · {live_} live</span>
        <div class="ml-auto flex items-center gap-2">
          {focus && byId[focus] && (
            <button
              type="button"
              onClick={() => setFocus(null)}
              title="Show every Branch"
              class="flex cursor-pointer items-center gap-1.5 border bg-white px-1.5 py-0.5 font-mono text-[11px]"
              style={{ borderColor: byId[focus].color, color: byId[focus].text }}
            >
              <span class="h-2 w-2" style={{ background: byId[focus].color }} />
              {byId[focus].name}
              <span class="text-muted" aria-hidden="true">✕</span>
            </button>
          )}
          {/* the tree standing upright or lying on its side */}
          <div role="group" aria-label="History view" class="flex border border-line bg-white">
            {[['upright', 'Upright', 'M6 11V1M6 6L2.5 3M6 8L9.5 5'], ['sideways', 'Sideways', 'M1 6H11M6 6L3 2.5M8 6L5 9.5']].map(([v, label, d]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => pickView(v)}
                class={`flex cursor-pointer items-center gap-1 border-0 px-1.5 py-0.5 font-mono text-[11px] ${view === v ? 'bg-ink text-white' : 'bg-transparent text-muted hover:text-ink'}`}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <>
        {/* a set height below xl: upright, the content grows with the run, so the panel must not */}
        <div class="relative flex h-[520px] flex-none flex-col sm:h-[560px] xl:h-auto xl:min-h-0 xl:flex-1">
          {/* time axis (lying down; upright, the times sit at the plot's left edge) */}
          {!upright && (
            <div class="flex flex-none border-b border-line-2">
              <div class="w-[132px] flex-none border-r border-line-2 px-2 font-mono text-[10.5px] leading-5 text-ghost sm:w-[156px]">Branches</div>
              <svg class="block flex-1 overflow-hidden" height={AXIS_H} width={w} aria-hidden="true">
                <g style={{ transform: `translateX(${shift}px)`, transition: glide }}>
                  {grid.map((g) => !underNow(g) && (
                    <text key={g} x={g * px + 3} y={14} font-size="10" font-family={mono} fill="#8A8780">{clock(g)}</text>
                  ))}
                  <g style={{ transform: `translateX(${now * px}px)`, transition: tickGlide }}>
                    <text x="4" y={14} font-size="10" font-weight="600" font-family={mono} fill="#1E2533">now</text>
                  </g>
                </g>
              </svg>
            </div>
          )}

          <div ref={box} onScroll={upright ? onScroll : undefined} class={`relative min-h-0 flex-1 ${upright ? 'overflow-auto' : 'overflow-x-hidden overflow-y-auto overscroll-contain'} scrollbars`}>
            {upright ? (
              // Upright: main is the trunk, time runs up it, Branches grow out to both sides.
              <div ref={wrap} {...pane} style={{ width: UW + 'px', height: CH + 'px' }}>
                <svg width={UW} height={tl + GROUND} class="sticky top-0 block" role="img" aria-label="Commits over time, per Branch" style={{ '--coin-d': 0.45 / k + 's', '--pop-d': 1.05 / k + 's' }}>
                  <g transform={`matrix(0 -1 1 0 ${off} ${tl})`}>{plot}</g>
                  {/* the ground the trunk stands on, while the start of the run is in view */}
                  {start < 1 && (
                    <>
                      <rect x="0" y={tl} width={UW} height={GROUND} fill="#F6EEDD" />
                      <line x1="0" x2={UW} y1={tl + 0.5} y2={tl + 0.5} stroke="#E4D6B8" />
                    </>
                  )}
                </svg>
              </div>
            ) : (
            <div class="flex" style={{ height: height + 'px' }}>
              {/* Branch tree, drawn like a file explorer: main is the root, a Branch with forks is
                  a folder (click its icon to fold it), a Branch without forks is a file, and the
                  column on the right counts each Branch's Commits. Hover a Branch to preview its
                  lineage, click its name to focus it. */}
              <div class="relative w-[132px] flex-none border-r border-line-2 sm:w-[156px]" onMouseLeave={() => setPeek(null)}>
                <svg class="pointer-events-none absolute top-0 left-0 z-[1]" width="156" height={height} aria-hidden="true">
                  {rows.map((r) => {
                    if (!r.b) return null;
                    // above main the tree is mirrored, so the guide leaves the parent's icon upward
                    const p = rows[rowOf[r.b.pid]], lv = r.depth + 1, u = r.c < p.c ? -1 : 1;
                    const x = iconX(lv - 1) + ICON / 2, y0 = p.c + u * (ICON / 2 + 2), x1 = iconX(lv) - 3;
                    return <path key={'g' + r.id} d={`M${x} ${y0}V${r.c - 4 * u}Q${x} ${r.c} ${x + 4} ${r.c}H${x1}`} fill="none" stroke={RAIL} stroke-width="1" />;
                  })}
                </svg>
                {rows.map((r) => {
                  const isMain = r.id === 'main', lv = isMain ? 0 : r.depth + 1;
                  const stopped = !isMain && r.b.status === 'stopped';
                  const name = isMain ? 'main' : r.b.name;
                  return (
                    <div
                      key={r.id}
                      class={`relative flex border-b border-line-2 ${isMain ? 'items-start' : 'items-center'} ${active === r.id ? 'bg-[#F3F6FC]' : ''}`}
                      style={{ height: r.h + 'px', paddingLeft: iconX(lv) + 'px', paddingTop: isMain ? MAIN_Y - 9 + 'px' : 0 }}
                    >
                      <div class="flex h-[18px] min-w-0 flex-1 items-center gap-1.5 pr-2 transition-opacity" style={{ opacity: lit(r.id) ? 1 : 0.35 }}>
                        {r.kids && !isMain ? (
                          <button
                            type="button"
                            aria-expanded={!collapsed[r.id]}
                            aria-label={(collapsed[r.id] ? 'Expand ' : 'Collapse ') + name}
                            onClick={() => setCollapsed({ ...collapsed, [r.id]: !collapsed[r.id] })}
                            class="relative z-[1] flex h-[18px] w-3 flex-none cursor-pointer items-center border-0 bg-transparent p-0"
                          >
                            <Glyph kind={collapsed[r.id] ? 'folder' : 'open'} color={r.b.color} hollow={stopped} />
                          </button>
                        ) : (
                          <span class="relative z-[1] flex h-[18px] w-3 flex-none items-center">
                            <Glyph kind={isMain ? 'root' : 'file'} color={isMain ? GREEN : r.b.color} hollow={stopped} />
                          </span>
                        )}
                        <button
                          type="button"
                          aria-pressed={!isMain && focus === r.id}
                          onClick={() => choose(r.id)}
                          onMouseEnter={() => setPeek(isMain ? null : r.id)}
                          onFocus={() => setPeek(isMain ? null : r.id)}
                          onBlur={() => setPeek(null)}
                          title={isMain ? 'main · read-only · show every Branch' : (focus === r.id ? 'Show every Branch' : 'Focus ' + name) + ' · forked from ' + r.b.from + ' · ' + r.b.shown.n + ' commits' + (stopped ? ' · stopped' : '')}
                          class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left font-mono text-[12px]"
                        >
                          <span
                            class={`truncate font-medium ${!isMain && focus === r.id ? 'underline decoration-2 underline-offset-4' : ''}`}
                            style={{ color: isMain ? GREEN_DARK : stopped ? '#8A8780' : r.b.text }}
                          >
                            {name}
                          </span>
                          {isMain && <span class="truncate text-[10.5px] text-coral-text">read-only</span>}
                          {r.hidden > 0 && <span class="flex-none bg-[#F0EEE8] px-1 text-[10px] text-muted">+{r.hidden}</span>}
                          {!isMain && <span class="ml-auto flex-none pl-1 text-[10px] text-ghost tabular-nums">{r.b.shown.n}</span>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Timeline: drag, scroll sideways or use ← → to move through time; End returns to now */}
              <div ref={wrap} {...pane}>
                <svg width={w} height={height} class="block" role="img" aria-label="Commits over time, per Branch" style={{ '--coin-d': 0.45 / k + 's', '--pop-d': 1.05 / k + 's' }}>{plot}</svg>
              </div>
            </div>
            )}
          </div>
          {!live && (
            <button
              type="button"
              onClick={() => setAnchor(null)}
              class="absolute right-4 bottom-3 min-h-9 cursor-pointer border border-[#C9D6EE] bg-white px-3 py-1.5 font-mono text-xs text-blue shadow-[0_4px_12px_rgba(30,37,51,0.1)] hover:border-blue"
            >
              Jump to now
            </button>
          )}
        </div>

        {/* overview of the whole run; the box is the graph's window */}
        <div class="flex flex-none border-t border-line-2">
          <div class="flex w-[132px] flex-none flex-col justify-center border-r border-line-2 px-2 font-mono text-[10px] leading-[1.35] text-ghost sm:w-[156px]">
            <span class="text-faint">Overview</span>
            <span>{upright ? 'drag · ↑ ↓ · End' : 'drag · ← → · End'}</span>
          </div>
          <svg
            width={ovW}
            height={OV_H}
            class="block flex-1 cursor-pointer touch-none select-none"
            role="slider"
            aria-label="Position in history"
            aria-valuemin={0}
            aria-valuemax={Math.round(total * SEC)}
            aria-valuenow={Math.round(start * SEC)}
            aria-valuetext={clock(start) + ' to ' + clock(right)}
            onPointerDown={ovDown}
            onPointerMove={ovMove}
            onPointerUp={ovUp}
            onPointerCancel={ovUp}
          >
            <rect width={ovW} height={OV_H} fill="#FAF9F6" />
            {bins.map((n, i) => n > 0 && <rect key={'o' + i} x={i * bw + 0.5} y={OV_H - 4 - (n / peakBin) * (OV_H - 14)} width={Math.max(1, bw - 1)} height={(n / peakBin) * (OV_H - 14)} fill="#D6D1C7" />)}
            {fid && fid !== 'main' && own.map((n, i) => n > 0 && <rect key={'f' + i} x={i * bw + 0.5} y={OV_H - 4 - (n / peakBin) * (OV_H - 14)} width={Math.max(1, bw - 1)} height={(n / peakBin) * (OV_H - 14)} fill={byId[fid].color} />)}
            {t.pubs.map((pb) => <rect key={'ol' + pb.label} x={pb.t * sx - 1} y="2" width="2" height="6" fill={GREEN} />)}
            <line x1={now * sx} x2={now * sx} y1="0" y2={OV_H} stroke={INK} stroke-opacity="0.5" stroke-dasharray="2 2" />
            <rect x={Math.max(0.75, start * sx)} y="0.75" width={Math.max(6, Math.min(ovW - 1.5, span * sx - 1.5))} height={OV_H - 1.5} fill="rgba(47,91,181,0.08)" stroke={BLUE} stroke-width="1.5" />
          </svg>
        </div>
      </>

      <div class="flex min-h-[54px] flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-2 px-3.5 py-2 font-mono text-[11.5px] text-faint">
        {tip && tip.ring ? (
          <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <b class="font-semibold" style={{ color: GREEN_DARK }}>{tip.label}</b>
            {tip.bid ? (
              <span>
                Layer band {tip.ring} on <span style={{ color: GREEN_DARK }}>main</span> · published from{' '}
                <span style={{ color: byId[tip.bid]?.text }}>{byId[tip.bid]?.name ?? 'a Branch'} @ {tip.from}</span>
              </span>
            ) : (
              <span>the first band on <span style={{ color: GREEN_DARK }}>main</span> · project init</span>
            )}
            {tip.bid && <span class="bg-blue-pale px-1 text-blue">branch.publish</span>}
          </span>
        ) : tip && tip.merge ? (
          <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <img src={LEAD} alt="" class="h-4 w-5 object-contain" />
            <b class="font-semibold text-ink">{tip.label}</b>
            <span>
              <span style={{ color: byId[tip.from]?.text }}>{byId[tip.from]?.name} @ {tip.fromHead}</span> grafted into{' '}
              <span style={{ color: byId[tip.into]?.text }}>{byId[tip.into]?.name}</span>
            </span>
            <span class="bg-coral-pale px-1 text-coral-text">branch.merge</span>
            <span class="text-muted">orchestrator</span>
          </span>
        ) : tip ? (
          <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <img src={tip.avatar} alt="" class="h-4 w-5 object-contain" />
            <b class="font-semibold text-ink">{tip.label}</b>
            <span>leaf on <span style={{ color: byId[tip.bid]?.text }}>{byId[tip.bid]?.name}</span></span>
            <span class={tip.ws === 'fs' ? 'bg-[#F0EEE8] px-1 text-muted' : 'bg-blue-pale px-1 text-blue'}>{tip.ws === 'fs' ? 'fs write · direct to Store' : 'tool call · ' + tip.ws}</span>
            <span class="text-muted">{tip.agent}</span>
            <span class="text-ink">{tip.cmd}</span>
          </span>
        ) : (
          <>
            <span class="w-full text-ghost">main is the green middle bough; each publish adds a Layer band</span>
            <span class="flex items-center gap-1.5">
              <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true"><rect y="3" width="22" height="6" rx="3" fill={GREEN} /><rect x="9" y="0.5" width="4" height="11" rx="1.5" fill="#E07A5A" stroke="#FFFFFF" /></svg>
              Layer · a band on main
            </span>
            <span class="flex items-center gap-1.5">
              <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true"><path d={LEAF} transform="translate(1 6) rotate(-20)" fill="#E07A5A" /><path d={LEAF} transform="translate(12 6) rotate(20)" fill="#3E9B74" /></svg>
              Commit · a leaf
            </span>
            <span class="flex items-center gap-1.5"><svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M2 1C2 9 5 10 19 10" fill="none" stroke="#8A6BC8" stroke-width="2.6" stroke-linecap="round" /></svg>Branch · a bough</span>
            <span class="flex items-center gap-1.5"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="#FFFFFF" stroke="#C99A3E" stroke-width="2.2" /><circle cx="7" cy="7" r="2.2" fill="#E07A5A" /></svg>merge · grafts back</span>
            <span class="flex items-center gap-1.5"><span class="w-[16px] border-t-2 border-dashed border-[#3E9B74]" />publish · adds a band</span>
            <span class="flex items-center gap-1.5"><svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M1 5H16" stroke={TWIG} stroke-width="2.4" stroke-linecap="round" /><path d={LEAF} transform="translate(11 9) rotate(14) scale(0.6)" fill={DRY} /></svg>stopped · bare twig</span>
            {!upright && <span class="hidden items-center gap-1.5 sm:flex"><Glyph kind="folder" color="#8A6BC8" />Branch with forks</span>}
            <span class="hidden text-ghost sm:inline">{upright ? 'click a name tag to focus its Branch' : 'click a Branch to focus it'}</span>
          </>
        )}
      </div>
    </section>
  );
}

// The demo re-renders on every typed character; the trace only needs to when the tick moves,
// a terminal prints a history event (hv), or the hover changes.
export default memo(Trace, (a, b) => a.t.tick === b.t.tick && a.t.hv === b.t.hv && a.t.speed === b.t.speed && a.hov === b.hov && a.active === b.active && a.t.branches.length === b.t.branches.length);
