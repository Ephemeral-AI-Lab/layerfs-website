// MOCK DATA ONLY. These two suites have not run; every number here is invented to show
// how their pages will look. Pages built from this file carry a "mock data" banner, and
// the index marks their cards the same way. Replace each with its suite's release CSVs.

export const MOCK_SUITES = [
  {
    slug: 'mount-bootstrap',
    name: 'Mount bootstrap',
    agent: 'flame',
    what: 'The per-tool-call cost: mount a Workspace, read, commit, unmount.',
    families: ['cold mount', 'repeat mount', 'first read', 'commit', 'unmount'],
    headline: 'p50 mount 38 ms · overlay file 96 KB',
  },
  {
    slug: 'store-growth',
    name: 'Store growth',
    agent: 'sprout',
    what: 'What the Store keeps as Commits pile up: dedup, deltas and large files.',
    families: ['1k Commits', 'forked Branches', 'large file edits', 'tiny files'],
    headline: 'stores 1.9 GB of 6.0 GB written',
  },
] as const;

// Mount bootstrap: one tool call split into its phases, in ms, cold and repeated mounts.
export const MOCK_PHASES = ['mount', 'first read', 'commit', 'unmount'] as const;
export const MOCK_CALLS = [
  { label: 'cold mount, 10k files', ms: [61, 18, 22, 6] },
  { label: 'repeat mount, 10k files', ms: [38, 4, 21, 5] },
  { label: 'cold mount, 200k files', ms: [74, 26, 24, 7] },
  { label: 'repeat mount, 200k files', ms: [41, 5, 23, 6] },
];
// 120 repeated mounts, ms, for the distribution strip.
export const MOCK_MOUNTS = Array.from({ length: 120 }, (_, i) => Math.round(32 + 9 * Math.abs(Math.sin(i * 1.7)) + (i % 17 === 0 ? 14 : 0)));

// Store growth: bytes written and bytes the Store keeps, every 100 Commits.
export const MOCK_GROWTH = Array.from({ length: 11 }, (_, i) => ({
  commits: i * 100,
  written: i * 0.6, // GB
  stored: 0.35 + i * 0.155, // GB
}));
export const MOCK_SCENARIOS = [
  { label: '1k Commits, small edits', written: '6.0 GB', stored: '1.9 GB', ratio: '3.2×', wall: '41 s' },
  { label: '32 forked Branches', written: '3.1 GB', stored: '0.4 GB', ratio: '7.8×', wall: '18 s' },
  { label: 'large file, 200 edits', written: '20.0 GB', stored: '2.6 GB', ratio: '7.7×', wall: '64 s' },
  { label: '100k tiny files', written: '0.8 GB', stored: '0.5 GB', ratio: '1.6×', wall: '22 s' },
];
