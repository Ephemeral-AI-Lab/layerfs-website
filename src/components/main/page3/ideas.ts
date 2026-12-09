// The core ideas behind LayerFS: the page 2 cards (Page3.astro) and the docs Core ideas
// page both read this list, in this order. Each id needs a scene in Scene.astro (1 to 6) or
// SceneMore.astro (7 on). Figures in it are illustrative until a store.stats or trace
// receipt backs them (see docs/page3-topics.md).
// `supporting` ideas back the core ones: page 2 shows them as a compact row under the core cards.
export type Idea = { id: IdeaId; title: string; claim: string; points: [string, string][]; color: string; path: string; supporting?: true };
export type IdeaId =
  | 'ephemeral' | 'decentralized' | 'coordination' | 'recursive' | 'storage' | 'bootstrap'
  | 'checkpoints' | 'immutable' | 'lww' | 'bigfile';

export const ideas: Idea[] = [
  {
    id: 'ephemeral',
    title: 'Ephemeral Computing',
    claim: 'Compute exists only while a command runs.',
    points: [
      ['Compute', 'Agents spend ~80% thinking, ~10% in Bash.'],
      ['FS', 'Each file tool call is one atomic Store op.'],
      ['Sandbox', 'Each Bash tool call mounts an ephemeral workspace, then commits.'],
    ],
    color: '#E07A5A',
    path: 'M1 2h1v1H1zM2 3h1v1H2zM3 4h1v1H3zM2 5h1v1H2zM1 6h1v1H1zM5 6h3v1H5z',
  },
  {
    id: 'decentralized',
    title: 'Decentralized Agents',
    claim: 'Agents on one host or across machines share one Store.',
    points: [
      ['Shared storage', 'One Store: serverless SQLite locally, or PostgreSQL across machines.'],
      ['Distributed computing', 'Each agent runs in its own Sandbox or computer.'],
    ],
    color: '#2F5BB5',
    path: 'M0 0h2v2H0zM6 0h2v2H6zM0 6h2v2H0zM6 6h2v2H6zM3 3h2v2H3zM2 2h1v1H2zM5 2h1v1H5zM2 5h1v1H2zM5 5h1v1H5z',
  },
  {
    id: 'coordination',
    title: 'Multiagent Coordination',
    claim: 'One project, many branches. One branch, many agents.',
    points: [
      ['Commits', 'Every tool call is a commit on its branch.'],
      ['Conflict', 'A same-file clash is refused with Conflict.'],
      ['Blame', 'Each line names the step that wrote it.'],
    ],
    color: '#1E2533',
    path: 'M1 1h2v2H1zM5 1h2v2H5zM2 3h1v2H2zM5 3h1v2H5zM3 5h2v1H3zM3 6h2v2H3z',
  },
  {
    id: 'recursive',
    title: 'Recursive Filesystem',
    claim: 'Fork recursively any commit, at any depth.',
    points: [
      ['Zero cost', 'A fork is metadata and copies no files.'],
      ['Recursive', 'A filesystem for RSI agents and recursive exploration for RL training.'],
    ],
    color: '#1F4590',
    path: 'M0 3h2v2H0zM2 3h2v1H2zM3 1h1v6H3zM4 1h2v1H4zM4 6h2v1H4zM6 0h2v2H6zM6 5h2v2H6z',
  },
  {
    id: 'storage',
    title: 'Ultra Storage Optimization',
    claim: '10 copies compress into 0.31 (LayerFS 1.0.0).',
    points: [
      ['Dedup', 'Each content chunk is stored once.'],
      ['Compression', 'The stored chunks shrink further.'],
      ['Ratio (1.0.0)', '10 copies → 1.05 dedup → 0.31 compression wtf???'],
    ],
    color: '#B8502C',
    path: 'M0 1h8v1H0zM0 4h5v1H0zM0 7h2v1H0z',
  },
  {
    id: 'bootstrap',
    title: 'Instant Bootstrap',
    claim: 'Dependencies come with every mount. No wasting time for re-installation.',
    points: [
      ['Git / other AgentFS', 'Drops ignored files; reinstalls.'],
      ['LayerFS', 'Ignored files stay in every commit.'],
      ['Comparison', '~5 min to install vs 0.05 s to mount.'],
    ],
    color: '#3E9B74',
    path: 'M3 0h2v1H3zM2 1h4v1H2zM1 2h6v4H1zM2 6h1v2H2zM5 6h1v2H5z',
  },
  {
    id: 'checkpoints',
    supporting: true,
    title: 'Auto Checkpoints',
    claim: 'Every step an agent takes is a checkpoint to return to.',
    points: [
      ['Every call', 'Each file call is a commit; each Bash call commits when it ends.'],
      ['No noise', 'A call that changes nothing commits nothing.'],
      ['Rewind', 'Fork from any checkpoint and read any file as it was.'],
    ],
    color: '#7B61C9',
    path: 'M1 0h1v8H1zM2 0h5v1H2zM2 1h4v1H2zM2 2h5v1H2z',
  },
  {
    id: 'immutable',
    supporting: true,
    title: 'Append-only Objects',
    claim: 'Saved objects are never rewritten; store.compact reclaims dead bytes.',
    points: [
      ['Content-addressed', 'An object is named by the hash of its bytes.'],
      ['Sealed', 'A written pack is never updated in place; compaction rebuilds to reclaim.'],
      ['Safe to share', 'Branches share objects; readers never wait for the writer.'],
    ],
    color: '#2A6E52',
    path: 'M2 0h4v1H2zM1 1h1v3H1zM6 1h1v3H6zM0 4h8v4H0z',
  },
  {
    id: 'lww',
    supporting: true,
    title: 'Conflict Rules (.lww)',
    claim: 'Name the files that should never conflict. The newest edit wins.',
    points: [
      ['/.lww', 'Gitignore-style rules at the root of the tree.'],
      ['Newer wins', 'A matched file changed on both sides takes the newer edit.'],
      ['For', 'Lockfiles, build output and caches.'],
    ],
    color: '#C99A0E',
    path: 'M0 1h3v1H0zM0 6h3v1H0zM3 2h1v1H3zM3 5h1v1H3zM4 3h4v2H4z',
  },
  {
    id: 'bigfile',
    supporting: true,
    title: 'Big File, Small Edit',
    claim: 'An edit costs the size of the edit, not the size of the file.',
    points: [
      ['Overlay', 'A write keeps only the bytes it wrote.'],
      ['Commit', 'Only the edited extents and their tree path are rebuilt.'],
      ['Storage', 'The rest of the file is shared with its old version.'],
    ],
    color: '#D9468C',
    path: 'M0 2h8v1H0zM0 5h8v1H0zM0 3h1v2H0zM7 3h1v2H7zM3 1h2v6H3z',
  },
];

export const idea = (id: IdeaId) => ideas.find((i) => i.id === id)!;
export const coreIdeas = ideas.filter((i) => !i.supporting);
export const supportingIdeas = ideas.filter((i) => i.supporting);
