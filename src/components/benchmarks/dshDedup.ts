// dsh-dedup results, read at build time from each release's CSVs (copied unchanged into
// data/dsh-dedup/v<version>/, mirroring benchmark/data/dsh-dedup in the LayerFS repo). A
// Workspace walks the 157-checkpoint DeepSeek-harness history at stride 10, 3 and 1,
// committing every state through the JS SDK; the closed Store is weighed against a Git
// pack of the same trees. Numbers are copied, never recomputed.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/dsh-dedup/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};
const n = (v: string) => (v === '' ? NaN : Number(v));

export interface Stride {
  stride: number;
  states: number;
  commits: number;
  logical: number;
  allocated: number; // the closed Store, allocated bytes
  payload: number;
  metadata: number;
  other: number; // allocated − payload − metadata, as recorded
  gitPack: number;
  gitIndex: number;
  oldInprocess: number; // 2026-10-07 in-process history result
  oldCeiling: number;
  withinOldCeiling: boolean;
  deltaPct: number;
  initMs: number;
  commitMs: number;
  commitMeanMs: number;
  commitMaxMs: number;
  applyMs: number;
  verifyHistoryMs: number;
  history: string; // "156/156"
  gitRepackMs: number;
  perState: { state: number; logical: number; commitMs: number; newStored: number }[];
}

// The September Btrfs runs on the same 157 checkpoints (btrfs-reference.csv, copied from
// docs/research/layerfs-vs-btrfs-157 in the LayerFS repo): a read-only snapshot per
// checkpoint, counted as `btrfs filesystem usage` Used plus any dedupe tool's own state.
export interface BtrfsRow {
  system: string;
  configuration: string;
  used: number;
  state: number;
  combined: number;
  verified: number;
  completed: boolean;
}

export interface DshDedupRelease {
  version: string;
  commit: string;
  strides: Stride[];
  btrfs: BtrfsRow[];
  env: Record<string, string>;
}

function release(version: string, commit: string): DshDedupRelease {
  const perf = Object.fromEntries(csv(version, 'benchmark-performance').map((r) => [r.stride, r]));
  return {
    version,
    commit,
    strides: csv(version, 'benchmark-storage').map((r) => {
      const p = perf[r.stride];
      return {
        stride: n(r.stride),
        states: n(r.states),
        commits: n(p.commits),
        logical: n(r.logical_bytes),
        allocated: n(r.store_allocated_bytes),
        payload: n(r.store_payload_bytes),
        metadata: n(r.store_metadata_bytes),
        other: n(r.store_other_bytes),
        gitPack: n(r.git_pack_bytes),
        gitIndex: n(r.git_index_bytes),
        oldInprocess: n(r.old_inprocess_20261007_bytes),
        oldCeiling: n(r.old_approved_ceiling_bytes),
        withinOldCeiling: r.within_old_ceiling === 'True',
        deltaPct: n(r.delta_vs_old_pct),
        initMs: n(p.init_ms),
        commitMs: n(p.commit_ms_total),
        commitMeanMs: n(p.commit_ms_mean),
        commitMaxMs: n(p.commit_ms_max),
        applyMs: n(p.apply_ms_total),
        verifyHistoryMs: n(p.verify_history_ms_total),
        history: p.history_verified,
        gitRepackMs: n(p.git_repack_ms),
        perState: csv(version, `s${r.stride}/states`).map((s) => ({
          state: n(s.state),
          logical: n(s.logical_bytes),
          commitMs: n(s.commit_ms),
          newStored: n(s.newStored),
        })),
      };
    }),
    btrfs: csv(version, 'btrfs-reference').map((r) => ({
      system: r.system,
      configuration: r.configuration,
      used: n(r.filesystem_used_bytes),
      state: n(r.external_state_bytes),
      combined: n(r.combined_bytes),
      verified: n(r.verified_states),
      completed: r.completed === 'yes',
    })),
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const DSH_DEDUP = [release('1.0.0', 'e5c7aaae05')];

export const latestDshDedup = () => DSH_DEDUP[DSH_DEDUP.length - 1];

export const mb = (b: number) => (b / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB';
export const gb = (b: number) => (b / 1e9).toFixed(2) + ' GB';
export const sec = (ms: number) => (ms / 1000).toFixed(1) + ' s';
export const git = (s: Stride) => s.gitPack + s.gitIndex;
