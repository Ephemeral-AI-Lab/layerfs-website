// Metadata for every benchmark suite (both 2.0 pre-release suites and 1.0 archived
// suites): tags, categories, tested LayerFS versions and run environments.
import { RELEASES } from './fsBenchPro';
import { FS_BENCH } from './fsBench';
import { DSH_DEDUP } from './dshDedup';
import { FSX } from './fsx';
import { FSSTRESS } from './fsstress';
import { PJDFSTEST } from './pjdfstest';
import { SMALLFILE, SMALLFILE_2_0 } from './smallfile';
import { MDTEST, MDTEST_2_0 } from './mdtest';
import { FIO, FIO_2_0 } from './fio';
import { BENCH_PIN } from './report';
import { DELTABOX } from './deltabox';

export type VersionState = 'measured' | 'pending' | 'none';

export interface SuiteVersion {
  version: string;
  state: VersionState;
  note: string;
  env: [string, string][];
}

export type CategoryId = 'comparison' | 'storage' | 'workspace' | 'store-calls' | 'agent' | 'correctness' | 'performance';
export type TagGroup = 'exercises' | 'origin' | 'status';
export interface Tag { label: string; group: TagGroup }

export const TAG = {
  posix: { label: 'POSIX', group: 'exercises' },
  integrity: { label: 'data integrity', group: 'exercises' },
  concurrency: { label: 'concurrency', group: 'exercises' },
  metadata: { label: 'metadata', group: 'exercises' },
  smallFiles: { label: 'small files', group: 'exercises' },
  dataIo: { label: 'data I/O', group: 'exercises' },
  mixed: { label: 'mixed workload', group: 'exercises' },
  history: { label: 'Commit & history', group: 'exercises' },
  dedup: { label: 'storage & dedup', group: 'exercises' },
  lifecycle: { label: 'lifecycle', group: 'exercises' },
  oneShot: { label: 'one-shot', group: 'exercises' },
  storeCalls: { label: 'direct Store calls', group: 'exercises' },
  standard: { label: 'industry standard', group: 'origin' },
  theirs: { label: 'Computer’s own suite', group: 'origin' },
  comparison: { label: 'vs deltabox-lite', group: 'origin' },
  ours: { label: 'LayerFS suite', group: 'origin' },
  legacy: { label: 'legacy', group: 'status' },
  archived: { label: '1.0.0 archived', group: 'status' },
  prerelease: { label: 'pre-release', group: 'status' },
} as const satisfies Record<string, Tag>;

export const CATEGORIES: { id: CategoryId; name: string; question: string }[] = [
  { id: 'comparison', name: 'Comparison', question: 'How does LayerFS 2.0 compare against another agent filesystem?' },
  { id: 'storage', name: 'Storage', question: 'How compact is the Store under dedup, deltas, compression and compact?' },
  { id: 'workspace', name: 'Workspace speed', question: 'How fast are Mount, Exec, Commit and Unmount across lifecycle and one-shot runs?' },
  { id: 'store-calls', name: 'Store calls', question: 'How fast are branch, commit and file calls without mounting a Workspace?' },
  { id: 'agent', name: 'Agent workloads', question: 'How does it do on the work agents actually do?' },
  { id: 'correctness', name: 'Correctness', question: 'Does it behave like a real filesystem?' },
  { id: 'performance', name: 'Standard tools', question: 'What are the absolute throughput and operation rates on fio, mdtest and smallfile?' },
];

export interface Suite {
  slug: string;
  name: string;
  what: string;
  against: string;
  category: CategoryId;
  tags: Tag[];
  versions: SuiteVersion[];
}

const v2Env = (notes: string): [string, string][] => [
  ['LayerFS', `pre-release main @ c85cef5569 (release build, rc.2 + 15)`],
  ['Backends', `SQLite (normal, 2026-12-02) · PostgreSQL 17.12 (synchronous_commit=local, 2026-12-03)`],
  ['Host', `built-in docker on x86_64 WSL2, 24 CPUs / 19 GiB`],
  ['Scope', notes],
  ['Benchmark', `layerfs-benchmark @ ${BENCH_PIN}`],
];

const deltaboxEnv: [string, string][] = [
  ['LayerFS', `pre-release main @ ${DELTABOX.layerfsCommit.slice(0, 10)} (workspace mount --host, SQLite normal)`],
  ['Against', `deltabox-lite 0.5.0 (${DELTABOX.deltaboxCommit.slice(0, 10)}, Landlock + seccomp) + Git 2.39.5`],
  ['Host', DELTABOX.machine],
  ['Benchmark', `layerfs-benchmark @ ${BENCH_PIN} (2026-12-07)`],
];

const fsBenchEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Against', 'Cloudflare Computer de87919a4'],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Image', 'sha256:66aeb6bb… (both sides)'],
    ['Load', '7.5 / 8.2 (1 min)'],
  ],
};

const dedupEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Against', 'Btrfs snapshots of the same trees (2026-09-09); Git 2.47.1 pack'],
    ['Store', 'Disposable · depth 16/8/8 · one construction worker'],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.0–12.6 (1 min)'],
  ],
};

const fsxEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'xfstests ltp/fsx at 22348afe338c'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '7.5–14.9 (1 min)'],
  ],
};

const stressEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'xfstests ltp/fsstress at 22348afe338c'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '5.9–6.7 (1 min)'],
  ],
};

const pjdEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'pjdfstest 85a8aea9 (classic C suite), as uid 501'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.3–15.8 (1 min)'],
  ],
};

const sfEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, Disposable Store'],
    ['Tool', 'smallfile aa2519de · 4 threads × 25,000 × 4 KiB'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.7–11.5 (1 min), three-arm run'],
  ],
  '2.0.0-pre': v2Env('smallfile · 2 threads × 256 × 4 KiB (512 files), no baseline arm'),
};

const mdEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, Disposable Store'],
    ['Tool', 'IOR mdtest f1172add · Open MPI 4.1.4, 1 and 4 procs'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '7.9–15.7 (1 min), three-arm run'],
  ],
  '2.0.0-pre': v2Env('mdtest · 1 MPI proc × 512 empty files or dirs, no baseline arm'),
};

const fioEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, Disposable Store'],
    ['Tool', 'fio 3.33 · psync, iodepth 1, 20 s per job'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.5–19.9 (1 min), three-arm run'],
  ],
  '2.0.0-pre': v2Env('fio · sync engine, iodepth 1, 1M 64M and 4k 8M jobs, no baseline arm'),
};

const proEnv: Record<string, [string, string][]> = {
  '0.1.4': [
    ['LayerFS', 'reference implementation at 9cfb4be47 (retired R9c)'],
    ['Harness', 'host Store harness, issue #98 campaign'],
    ['Image', 'sha256:42eb806f…'],
  ],
  '0.1.5': [
    ['LayerFS', 'reference implementation (retired R9c)'],
    ['Harness', 'host Store harness, issue #120 campaign; report-only release'],
  ],
  '0.1.6': [
    ['LayerFS', 'reference implementation at 823f556ca (retired R9c)'],
    ['Harness', 'final3 seed-1 matrices, --setup clone'],
    ['Host', '14 CPUs · load 6.7–8.8 (1 min)'],
    ['Image', 'layerfs-bench-infra sha256:2bd697b9… · SQLite 3.51.0'],
  ],
};

export type SuiteSlug =
  | 'deltabox'
  | 'storage'
  | 'workspace'
  | 'store-calls'
  | 'fs-bench'
  | 'dsh-dedup'
  | 'fsx'
  | 'fsstress'
  | 'pjdfstest'
  | 'smallfile'
  | 'mdtest'
  | 'fio'
  | 'fs-bench-pro';

export const SUITES: Record<SuiteSlug, Suite> = {
  deltabox: {
    slug: 'deltabox',
    category: 'comparison',
    tags: [TAG.dedup, TAG.history, TAG.comparison, TAG.prerelease],
    name: 'vs deltabox-lite',
    what: 'Head-to-head storage (T1–T5) and speed (P1–P5) against deltabox-lite 0.5.0 (+ Git 2.39.5 for history) on the same aarch64 VM.',
    against: 'deltabox-lite 0.5.0',
    versions: [
      {
        version: '2.0.0-pre',
        state: 'measured',
        note: '27dcb85dc6 · storage T1–T5 and speed P1–P5 (single sample)',
        env: deltaboxEnv,
      },
    ],
  },
  storage: {
    slug: 'storage',
    category: 'storage',
    tags: [TAG.dedup, TAG.history, TAG.ours, TAG.prerelease],
    name: 'Storage',
    what: 'Store bytes across dedupe, deltas, compression, history growth and store compact, beside whole-file unique copy-up size.',
    against: '',
    versions: [
      {
        version: '2.0.0-pre',
        state: 'measured',
        note: 'c85cef5569 · 5 suites × SQLite and PostgreSQL',
        env: v2Env('dedupe, deltas, compression, history-growth, compact (whole-file unique reference)'),
      },
    ],
  },
  workspace: {
    slug: 'workspace',
    category: 'workspace',
    tags: [TAG.lifecycle, TAG.oneShot, TAG.ours, TAG.prerelease],
    name: 'Workspace speed',
    what: 'Four lifecycle suites (branch count, history depth, concurrent commits, repeat cycles) and five one-shot suites (edits, tiny trees, git status, dir ops).',
    against: '',
    versions: [
      {
        version: '2.0.0-pre',
        state: 'measured',
        note: 'c85cef5569 · 9 suites × SQLite and PostgreSQL',
        env: v2Env('lifecycle and one-shot Workspace timings; single sample, uncontrolled caches'),
      },
    ],
  },
  'store-calls': {
    slug: 'store-calls',
    category: 'store-calls',
    tags: [TAG.storeCalls, TAG.history, TAG.ours, TAG.prerelease],
    name: 'Store calls',
    what: 'Direct CLI calls on a Store with no Sandbox or mount: branch calls, history reads, file writes and file reads.',
    against: '',
    versions: [
      {
        version: '2.0.0-pre',
        state: 'measured',
        note: 'c85cef5569 · 4 suites × SQLite and PostgreSQL',
        env: v2Env('SQLite via docker machine worker; PostgreSQL in-process from CLI'),
      },
    ],
  },
  'fs-bench': {
    slug: 'fs-bench',
    category: 'agent',
    tags: [TAG.mixed, TAG.theirs, TAG.archived],
    name: 'fs-bench',
    what: "Head to head with Cloudflare Computer on Computer's own twelve-scenario filesystem benchmark, run unchanged on the same image.",
    against: 'Cloudflare Computer',
    versions: FS_BENCH.map((r) => ({ version: r.version, state: 'measured' as const, note: `pair ${r.pair}`, env: fsBenchEnv[r.version] ?? [] })),
  },
  'dsh-dedup': {
    slug: 'dsh-dedup',
    category: 'agent',
    tags: [TAG.dedup, TAG.history, TAG.ours, TAG.archived],
    name: 'dsh-dedup',
    what: 'The whole history of a real project, 157 snapshots, kept as mountable Commits, against Btrfs snapshots of the same trees.',
    against: 'Btrfs',
    versions: DSH_DEDUP.map((r) => ({ version: r.version, state: 'measured' as const, note: `strides ${r.strides.map((s) => s.stride).join(', ')}`, env: dedupEnv[r.version] ?? [] })),
  },
  fsx: {
    slug: 'fsx',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.integrity, TAG.standard, TAG.archived],
    name: 'fsx',
    what: "xfstests' file exerciser: millions of random reads, writes, mapped I/O and truncates, every byte checked against a model.",
    versions: FSX.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.runs.length} runs`, env: fsxEnv[r.version] ?? [] })),
  },
  fsstress: {
    slug: 'fsstress',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.concurrency, TAG.history, TAG.standard, TAG.archived],
    name: 'fsstress',
    what: "xfstests' stress generator: random concurrent operations from four processes, then the Workspace committed, remounted and compared entry by entry.",
    versions: FSSTRESS.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.runs.length} runs + capture proof`, env: stressEnv[r.version] ?? [] })),
  },
  pjdfstest: {
    slug: 'pjdfstest',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.posix, TAG.standard, TAG.archived],
    name: 'pjdfstest',
    what: 'POSIX conformance: 238 test files and 8,798 assertions, LayerFS against the kernel’s own overlayfs in the same Sandbox.',
    versions: PJDFSTEST.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.summary.files} files`, env: pjdEnv[r.version] ?? [] })),
  },
  smallfile: {
    slug: 'smallfile',
    against: '',
    category: 'performance',
    tags: [TAG.smallFiles, TAG.standard, TAG.prerelease],
    name: 'smallfile',
    what: 'Small-file operation rates: create, read, stat, rename and delete 4 KiB files (2.0: 512 files on SQLite and PostgreSQL, no baseline; 1.0 archived below).',
    versions: [
      ...SMALLFILE.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.ops.length} operations (archived 1.0)`, env: sfEnv[r.version] ?? [] })),
      { version: '2.0.0-pre', state: 'measured' as const, note: `${SMALLFILE_2_0.sqlite.rows.length} operations · SQLite + PostgreSQL`, env: sfEnv['2.0.0-pre'] },
    ],
  },
  mdtest: {
    slug: 'mdtest',
    against: '',
    category: 'performance',
    tags: [TAG.metadata, TAG.standard, TAG.prerelease],
    name: 'mdtest',
    what: 'Metadata rates from the IOR suite: create, stat and remove 512 empty files or directories (2.0: SQLite and PostgreSQL, no baseline; 1.0 archived below).',
    versions: [
      ...MDTEST.map((r) => ({ version: r.version, state: 'measured' as const, note: 'files and dirs, 1 & 4 procs (archived 1.0)', env: mdEnv[r.version] ?? [] })),
      { version: '2.0.0-pre', state: 'measured' as const, note: `${MDTEST_2_0.sqlite.rows.length} cases · SQLite + PostgreSQL`, env: mdEnv['2.0.0-pre'] },
    ],
  },
  fio: {
    slug: 'fio',
    against: '',
    category: 'performance',
    tags: [TAG.dataIo, TAG.standard, TAG.prerelease],
    name: 'fio',
    what: 'Data I/O bandwidth and IOPS: 1 MiB sequential and 4 KiB random reads and writes (2.0: SQLite and PostgreSQL, no baseline; 1.0 archived below).',
    versions: [
      ...FIO.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.jobs.length} job directions (archived 1.0)`, env: fioEnv[r.version] ?? [] })),
      { version: '2.0.0-pre', state: 'measured' as const, note: `${FIO_2_0.sqlite.rows.length} jobs · SQLite + PostgreSQL`, env: fioEnv['2.0.0-pre'] },
    ],
  },
  'fs-bench-pro': {
    slug: 'fs-bench-pro',
    against: 'per-case targets',
    category: 'agent',
    tags: [TAG.history, TAG.ours, TAG.legacy, TAG.archived],
    name: 'fs-bench-pro',
    what: 'Agent filesystem workflows on a real Store: Branches, edits, dedup, history and mixed load.',
    versions: RELEASES.map((r) => ({
      version: r.version,
      state: r.measured ? ('measured' as const) : r.version === '1.0.0' ? ('pending' as const) : ('none' as const),
      note: r.measured ? `${r.rows.length} cases · ${r.campaign}` : r.against,
      env: proEnv[r.version] ?? [],
    })),
  },
};

export const current = (s: Suite) => [...s.versions].reverse().find((v) => v.state === 'measured')!;
