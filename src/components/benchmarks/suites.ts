// What every suite's header shows, on its overview card and on its own page: the LayerFS
// versions the suite has results for, and the environment each one ran in. Only facts the
// release data or release record states; a field a record does not give is left out.
import { RELEASES } from './fsBenchPro';
import { FS_BENCH } from './fsBench';
import { DSH_DEDUP } from './dshDedup';
import { FSX } from './fsx';

export type VersionState = 'measured' | 'pending' | 'none';

export interface SuiteVersion {
  version: string;
  state: VersionState;
  note: string; // one line: what this version's results are, or why there are none
  env: [string, string][]; // the run environment, label → value
}

export interface Suite {
  slug: string;
  name: string;
  what: string;
  against?: string; // the system a head-to-head suite compares LayerFS with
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
    ['Reference', "the same Sandbox's own disk (overlayfs /tmp)"],
    ['Host', 'arm64 Mac · Docker Desktop, linux/arm64, 8 CPUs, 8.3 GB'],
    ['Load', '7.5–14.9 (1 min)'],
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

export const SUITES: Record<'fs-bench' | 'dsh-dedup' | 'fsx' | 'fs-bench-pro', Suite> = {
  'fs-bench': {
    slug: 'fs-bench',
    name: 'fs-bench',
    what: "Head to head with Cloudflare Computer on Computer's own twelve-scenario filesystem benchmark, run unchanged on the same image.",
    against: 'Cloudflare Computer',
    versions: FS_BENCH.map((r) => ({ version: r.version, state: 'measured' as const, note: `pair ${r.pair}`, env: fsBenchEnv[r.version] ?? [] })),
  },
  'dsh-dedup': {
    slug: 'dsh-dedup',
    name: 'dsh-dedup',
    what: 'The whole history of a real project, 157 snapshots, kept as mountable Commits, against Btrfs snapshots of the same trees.',
    against: 'Btrfs',
    versions: DSH_DEDUP.map((r) => ({ version: r.version, state: 'measured' as const, note: `strides ${r.strides.map((s) => s.stride).join(', ')}`, env: dedupEnv[r.version] ?? [] })),
  },
  fsx: {
    slug: 'fsx',
    name: 'fsx',
    what: "xfstests' file exerciser: millions of random reads, writes, mapped I/O and truncates, every byte checked against a model.",
    versions: FSX.map((r) => ({ version: r.version, state: 'measured' as const, note: `${r.runs.length} runs`, env: fsxEnv[r.version] ?? [] })),
  },
  'fs-bench-pro': {
    slug: 'fs-bench-pro',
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
