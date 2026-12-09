// Shared by the two Workspace speed pages (LifecyclePage, OneShotPage): the four CLI calls a
// Workspace row times, with one colour each, and the millisecond formatter.
import type { WorkspaceRow } from './workspace';

export const PHASES = [
  { key: 'mountMs', name: 'Mount', color: '#2F5BB5', what: 'attach a Workspace to a Branch' },
  { key: 'execMs', name: 'Exec', color: '#C9C3B8', what: 'run the test’s own command (not LayerFS overhead)' },
  { key: 'commitMs', name: 'Commit', color: '#2E7D5B', what: 'record what changed as a new Commit' },
  { key: 'unmountMs', name: 'Unmount', color: '#9DB4E0', what: 'detach the Workspace' },
] as const;

export type Timed = Pick<WorkspaceRow, 'mountMs' | 'execMs' | 'commitMs' | 'unmountMs'>;
export const total = (r: Timed) => PHASES.reduce((n, p) => n + (r[p.key] ?? 0), 0);
export const ms = (v: number | null | undefined) =>
  v == null ? '—' : v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1);
/** Seconds for big values, ms otherwise: 24,488 → "24.5 s", 813.7 → "813.7 ms". */
export const dur = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${v.toFixed(1)} ms`);
