// What every suite's header shows, on its overview card and on its own page: the LayerFS
// versions the suite has results for, and the environment each one ran in. Only facts the
// release data or release record states; a field a record does not give is left out.
import { RELEASES } from './fsBenchPro';
import { FS_BENCH } from './fsBench';
import { DSH_DEDUP } from './dshDedup';
import { FSX } from './fsx';
import { FSSTRESS } from './fsstress';
import { PJDFSTEST } from './pjdfstest';
import { SMALLFILE } from './smallfile';
import { MDTEST } from './mdtest';
import { FIO } from './fio';

export type VersionState = 'measured' | 'pending' | 'none';

export interface SuiteVersion {
  version: string;
  state: VersionState;
  note: string; // one line: what this version's results are, or why there are none
  env: [string, string][]; // the run environment, label → value
}

export type CategoryId = 'agent' | 'correctness' | 'performance';
export type TagGroup = 'exercises' | 'origin' | 'status';
export interface Tag { label: string; group: TagGroup }

/** The tag vocabulary: what a suite exercises and where the tool comes from. What it is
 * compared with is each suite's `against`, shown as its own badge on every card. */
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
  standard: { label: 'industry standard', group: 'origin' },
  theirs: { label: 'Computer’s own suite', group: 'origin' },
  ours: { label: 'LayerFS suite', group: 'origin' },
  legacy: { label: 'legacy', group: 'status' },
} as const satisfies Record<string, Tag>;

/** Each suite sits in one category, by the question it answers. */
export const CATEGORIES: { id: CategoryId; name: string; question: string }[] = [
  { id: 'agent', name: 'Agent workloads', question: 'How does it do on the work agents actually do?' },
  { id: 'correctness', name: 'Correctness', question: 'Does it behave like a real filesystem?' },
  { id: 'performance', name: 'Performance', question: 'How fast are everyday file operations?' },
];

export interface Suite {
  slug: string;
  name: string;
  what: string;
  against: string; // what LayerFS is compared with (the badge on every card and page header)
  category: CategoryId;
  tags: Tag[];
  versions: SuiteVersion[];
}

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
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'smallfile aa2519de · 4 threads × 25,000 × 4 KiB'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.7–11.5 (1 min), three-arm run'],
  ],
};

const mdEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'IOR mdtest f1172add · Open MPI 4.1.4, 1 and 4 procs'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '7.9–15.7 (1 min), three-arm run'],
  ],
};

const fioEnv: Record<string, [string, string][]> = {
  '1.0.0': [
    ['LayerFS', 'core at main e5c7aaae05, through the JS SDK'],
    ['Tool', 'fio 3.33 · psync, iodepth 1, 20 s per job'],
    ['Baseline', 'libfuse passthrough_ll 3.14.0, a sibling container on the same VM'],
    ['Reference', "kernel overlayfs, the same Sandbox's own /tmp (no FUSE)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '6.5–19.9 (1 min), three-arm run'],
  ],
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

export const SUITES: Record<'fs-bench' | 'dsh-dedup' | 'fsx' | 'fsstress' | 'pjdfstest' | 'smallfile' | 'mdtest' | 'fio' | 'fs-bench-pro', Suite> = {
  'fs-bench': {
    slug: 'fs-bench',
    category: 'agent',
    tags: [TAG.mixed, TAG.theirs],
    name: 'fs-bench',
    what: "Head to head with Cloudflare Computer on Computer's own twelve-scenario filesystem benchmark, run unchanged on the same image.",
    against: 'Cloudflare Computer',
    versions: FS_BENCH.map((r) => ({ version: r.version, state: 'measured' as const, note: `pair ${r.pair}`, env: fsBenchEnv[r.version] ?? [] })),
  },
  'dsh-dedup': {
    slug: 'dsh-dedup',
    category: 'agent',
    tags: [TAG.dedup, TAG.history, TAG.ours],
    name: 'dsh-dedup',
    what: 'The whole history of a real project, 157 snapshots, kept as mountable Commits, against Btrfs snapshots of the same trees.',
    against: 'Btrfs',
    versions: DSH_DEDUP.map((r) => ({ version: r.version, state: 'measured' as const, note: `strides ${r.strides.map((s) => s.stride).join(', ')}`, env: dedupEnv[r.version] ?? [] })),
  },
  fsx: {
    slug: 'fsx',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.integrity, TAG.standard],
    name: 'fsx',
    what: "xfstests' file exerciser: millions of random reads, writes, mapped I/O and truncates, every byte checked against a model.",
    versions: FSX.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.runs.length} runs`, env: fsxEnv[r.version] ?? [] })),
  },
  fsstress: {
    slug: 'fsstress',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.concurrency, TAG.history, TAG.standard],
    name: 'fsstress',
    what: "xfstests' stress generator: random concurrent operations from four processes, then the Workspace committed, remounted and compared entry by entry.",
    versions: FSSTRESS.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.runs.length} runs + capture proof`, env: stressEnv[r.version] ?? [] })),
  },
  pjdfstest: {
    slug: 'pjdfstest',
    against: 'kernel overlayfs',
    category: 'correctness',
    tags: [TAG.posix, TAG.standard],
    name: 'pjdfstest',
    what: 'POSIX conformance: 238 test files and 8,798 assertions, LayerFS against the kernel’s own overlayfs in the same Sandbox.',
    versions: PJDFSTEST.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.summary.files} files`, env: pjdEnv[r.version] ?? [] })),
  },
  smallfile: {
    slug: 'smallfile',
    against: 'FUSE baseline',
    category: 'performance',
    tags: [TAG.smallFiles, TAG.standard],
    name: 'smallfile',
    what: 'Small-file operation rates: 100,000 files of 4 KiB created, read, appended, renamed and deleted by four threads.',
    versions: SMALLFILE.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.ops.length} operations`, env: sfEnv[r.version] ?? [] })),
  },
  mdtest: {
    slug: 'mdtest',
    against: 'FUSE baseline',
    category: 'performance',
    tags: [TAG.metadata, TAG.standard],
    name: 'mdtest',
    what: 'Metadata rates from the IOR suite: create, stat, open and remove files and directories with 1 and 4 MPI processes.',
    versions: MDTEST.map((r) => ({ version: r.version, state: 'measured' as const, note: 'files and directories, 1 and 4 processes', env: mdEnv[r.version] ?? [] })),
  },
  fio: {
    slug: 'fio',
    against: 'FUSE baseline',
    category: 'performance',
    tags: [TAG.dataIo, TAG.standard],
    name: 'fio',
    what: 'Data I/O: sequential and random, buffered and direct reads and writes, bandwidth, IOPS and latency.',
    versions: FIO.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.jobs.length} job directions`, env: fioEnv[r.version] ?? [] })),
  },
  'fs-bench-pro': {
    slug: 'fs-bench-pro',
    against: 'per-case targets',
    category: 'agent',
    tags: [TAG.history, TAG.ours, TAG.legacy],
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

/** The newest version with results. */
export const current = (s: Suite) => [...s.versions].reverse().find((v) => v.state === 'measured')!;
