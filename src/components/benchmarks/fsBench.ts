// fs-bench results, read at build time from each release's CSVs (copied unchanged into
// data/fs-bench/v<version>/, mirroring benchmark/data/fs-bench in the LayerFS repo). One
// release is one pair: Cloudflare Computer's frozen fs-bench.sh run once against pinned
// Computer and once against LayerFS core. Numbers are copied, never recomputed.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/fs-bench/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface Scenario {
  scenario: string;
  warm: boolean; // own-write warm: the scenario reads or rewrites what it just wrote
  computer: number; // ns, one sample
  layerfs: number; // ns, one sample
  ratio: number; // computer ÷ layerfs, as recorded
  winner: 'layerfs-core' | 'computer-upstream';
}

export interface EnvRow {
  field: string;
  computer: string;
  layerfs: string;
}

export interface FsBenchRelease {
  version: string;
  pair: string;
  commit: string; // the LayerFS source the pair measured
  scenarios: Scenario[];
  env: EnvRow[];
}

function release(version: string, pair: string, commit: string): FsBenchRelease {
  return {
    version,
    pair,
    commit,
    scenarios: csv(version, 'benchmark-performance').map((r) => ({
      scenario: r.scenario,
      warm: r.cache_state === 'own-write warm',
      computer: Number(r.computer_upstream_ns),
      layerfs: Number(r.layerfs_core_ns),
      ratio: Number(r.computer_over_layerfs),
      winner: r.winner as Scenario['winner'],
    })),
    env: csv(version, 'environment').map((r) => ({ field: r.field, computer: r.computer_upstream, layerfs: r.layerfs_core })),
  };
}

export const FS_BENCH = [release('1.0.0', '20261019T195401Z', 'e5c7aaae05')];

export const latestFsBench = () => FS_BENCH[FS_BENCH.length - 1];

export function summary(r: FsBenchRelease) {
  const computer = r.scenarios.reduce((a, s) => a + s.computer, 0);
  const layerfs = r.scenarios.reduce((a, s) => a + s.layerfs, 0);
  const wins = r.scenarios.filter((s) => s.winner === 'layerfs-core').length;
  return { computer, layerfs, ratio: computer / layerfs, wins, total: r.scenarios.length };
}

export const ms = (ns: number) => {
  const v = ns / 1e6;
  return v < 10 ? v.toFixed(1) + ' ms' : v < 1000 ? Math.round(v) + ' ms' : (v / 1000).toFixed(2) + ' s';
};
