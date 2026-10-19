# Page 3 pitch topics

The full list of candidate topics for the website's third page (the pitch page of
core ideas). Only a few become the page; the rest stay here for docs, talks and
later pages. Brainstormed 2026-10-19.

Status keys:

- **ok**: the claim matches the product today.
- **reword**: true in spirit, but the wording overclaims.
- **needs number**: true, but needs a measured receipt before it goes on the page.
- **verify**: a claim about other projects that we have not checked.

## Recommended page: four pillars

Economics now leads the page (see [Economics](#economics-why-layerfs-cuts-compute-cost));
the four pillars below explain how the saving is possible. Working titles here;
the proposed wording is in [Pillar wording options](#pillar-wording-options).

| # | Pillar | Built from | Status |
|---|---|---|---|
| 0 | Economics: fs vs Sandbox (lead) | T4, B8, T2, T3 | needs number |
| 1 | The tool call is the unit | T2, T3, T5, T9 | ok |
| 2 | Every change is history | T1, T6, B3, B4 | reword (T1) |
| 3 | The whole project, instantly | T8, B1 | ok; verify the comparison |
| 4 | Ten agents, about one copy | T7 | needs number |

The fs vs Sandbox split (T4) is no longer a separate pillar: it is how the
Economics pillar makes its case. File work goes through `fs` with no container;
only commands pay for a Sandbox.

### 1. The tool call is the unit

Agents spend most of a task thinking, not running commands. LayerFS mounts a
complete Workspace only for the length of one Bash tool call, commits what
changed and unmounts. An idle agent holds no mount and no overlay. Other agent
filesystems give each task a long-lived workspace; we think the tool call is
the right grain for many agents.

- Proof on the site: page 2's demo, where windows open and close with load.
- Cloudflare's Computer post supports the idea: its goal is to need a container
  for under 10% of an agent's work. It gives no thinking-vs-computing time
  split, so do not quote one.

### 2. Every change is history

Every tool call that changes files becomes a Commit, tagged with the agent and
the Workspace it ran in. Branches are cheap worktrees you can fork from any
Commit, so you can blame, diff, replay or branch off any step.

- Wording: "every change is recorded", not "every tool call is recorded". A
  read-only call ends `UpToDate` with no Commit; auditing calls is separate
  from history.

### 3. The whole project, instantly

A Workspace is the full project, including `.git`, ignored files,
`node_modules`, build output and caches. Mounting binds the committed root
without copying or scanning the tree, so a new Workspace per tool call is cheap.
Agents never wait on a reinstall.

- Comparison claim (others skip ignored files to save space) is unverified.
  State our side only, unless we cite a source.

### 4. Ten agents, about one copy

Content-addressed storage, content-defined chunking, delta encoding and
copy-on-write overlays. Ten agents that run `npm install` store the packages
about once, and compression can put the stored total below the size of one
raw copy.

- Needs a measured receipt from `store.stats`: `dedupe = logical / canonical`
  and `compression = canonical / stored`. Quote real numbers or none.

## Built page (2026-10-19)

`src/components/main/Page3.astro`, heading "Six ideas, one filesystem.", one
card per idea in this order:

| # | Idea | Claim on the card | Bullets under the scene |
|---|---|---|---|
| 1 | Ephemeral Computing | Compute exists only while a command runs. | • **Compute:** Agents spend ~80% thinking, ~10% in Bash.<br>• **FS:** Each file tool call is one atomic Store op.<br>• **Sandbox:** Each Bash tool call mounts an ephemeral workspace, then commits. |
| 2 | Decentralized Agents | Agents on different computers share one serverless Store. | • **Shared storage:** Every agent commits to one Store, with no DB server.<br>• **Distributed computing:** Each agent runs on its own computer. |
| 3 | Multiagent Coordination | One project, many branches. One branch, many agents. | • **Commits:** Every tool call is a commit on its branch.<br>• **Conflict:** A same-file clash is refused with Conflict.<br>• **Blame:** Each line names the step that wrote it. |
| 4 | Recursive Filesystem | Fork recursively any commit, at any depth. | • **Zero cost:** A fork is metadata and copies no files.<br>• **Recursive:** A filesystem for RSI agents and recursive exploration for RL training. |
| 5 | Ultra Storage Optimization | 10 copies compress into 0.31. | • **Dedup:** Each content chunk is stored once.<br>• **Compression:** The stored chunks shrink further.<br>• **Ratio:** 10 copies → 1.05 dedup → 0.31 compression wtf??? |
| 6 | Instant Bootstrap | Dependencies come with every mount. No wasting time for re-installation. | • **Git / other AgentFS:** Drops ignored files; reinstalls.<br>• **LayerFS:** Ignored files stay in every commit.<br>• **Comparison:** ~5 min to install vs 0.05 s to mount. |

Cards read left to right, top row first (owner order).

The compute split on card 1 (~80% thinking, ~20% compute, ~10% Bash) is the
owner's working estimate; no trace receipt backs it yet.

Open before publishing: the storage figure (10× → ≈1× → 0.3×) is labelled
illustrative on the page until a `store.stats` receipt replaces it, and the
storage claim itself depends on that receipt.

## Concept names (round 3, current direction)

Instead of feature titles, coin a few named ideas the reader remembers, like
"Ephemeral Computing". Each needs a one-line meaning and, where possible, a
formula or number. Brainstormed 2026-10-19 from the owner's three seeds (marked
*seed*).

### Recommended frame: three named ideas

| Idea | One line | Number to show | Built from |
|---|---|---|---|
| **Ephemeral Computing** *seed* | Compute exists only while a command runs; files and history stay. | sandbox-hours `≈ u × N × T` vs `N × T` | Economics, T2, T4, T5, T9 |
| **Shared State** *seed* | Many agents, on many machines, read and write one versioned project state. | agents vs Store files: N → 1 | T1, T6, B2, B3, B7 |
| **Sub-copy Storage** *seed* | Ten copies of a project cost less than one raw copy. | 10 copies = 0.3 copies | T7 |

Optional fourth: **Instant Worlds** (the whole project, ignored files included,
mounted with no clone or install; T8, B1).

### All candidates

Compute

- **Ephemeral Computing** *seed*: compute appears for one command and is gone.
- **Ephemeral compute, lasting state**: the pairing as a tagline.
- **Think free, run paid**: inference time holds no sandbox.
- **Just-in-time sandboxes**: a sandbox per command, not per agent.
- **Compute-less edits**: file reads and edits never touch a container.

State

- **Shared State** *seed* ("shared state from distributed" agents): one state,
  many writers, no copies to sync.
- **One state, many agents**: the same idea as a sentence.
- **Step history**: every agent step is a commit you can open.
- **Branchable worlds**: fork the whole project state from any step.
- **Merge without locks**: agents don't wait on each other; stale work merges
  when no file changed on both sides.

Storage

- **Sub-copy Storage** *seed*: `10 copies = 0.3`.
- **Negative marginal copy**: the eleventh copy costs almost nothing.
- **Free forks**: a branch costs only what it changes.

Bootstrap

- **Instant Worlds**: a complete, real project at mount time.
- **Zero-start workspaces**: no clone, no install, no warm-up.

### Cautions for these names

- "10 copies = 0.3" must come from one `store.stats` receipt: `logical` for ten
  copies vs `stored`. Dedupe alone gives about 1 copy; the rest is
  `compression = canonical / stored` (about 3.3× here). Quote the measured value,
  not 0.3, if it differs.
- "Shared state from distributed agents": today every opener of the Store
  shares one Linux kernel and a local filesystem. Say "many agents" or "many
  workspaces", not "distributed machines", unless the deployment supports it.
- Avoid "persistent" or "durable" state; the only Store profile allowed now is
  Disposable. "Lasting", "versioned" or "shared" are safe.
- "Ephemeral Computing" fits the Ephemeral AI Lab name. Check that the term is
  not already a trademark or product name before using it as a heading.

## Pillar wording options

The ideas stay; only the titles change. Each title is a short claim a reader can
repeat.

### Round 2 (current)

Rules: plain words a non-user understands, no SDK names (`fs`, Workspace, Bash)
in the title, one idea per title, the same short sentence shape across the
page. The body text under each title carries the product terms.

| Pillar | Pick | Alternative | Subline under the title |
|---|---|---|---|
| Economics: fs vs Sandbox | **Only commands need a computer.** | Edits go straight to storage. Commands get a sandbox. | File reads and edits write straight to the Store. A sandbox mounts only to run a command. |
| Tool call is the unit | **A fresh workspace for every command.** | Mounted for the command, gone after it. | Each Bash call mounts the full project, commits what changed and unmounts. |
| Every change is history | **Every agent step is a commit.** | Undo, compare or branch from any step. | Each change records the agent and call that made it. Fork from any commit. |
| Whole project, instantly | **The whole project, ready instantly.** | Nothing to clone. Nothing to install. | `node_modules`, `.git` and ignored files are already there when a workspace mounts. |
| Ten agents, one copy | **Ten agents, one copy on disk.** | Shared bytes are stored once. | Deduplication and compression keep shared files stored once. |

### Round 1 (rejected)

| Pillar | Option A | Option B | Option C |
|---|---|---|---|
| Economics: fs vs Sandbox | Files don't need a computer. | Edit through fs. Pay for compute only when Bash runs. | No container for a file edit. |
| Tool call is the unit | One tool call, one Workspace. | Mount per command, not per task. | Compute only while Bash runs. |
| Every change is history | Git for every agent step. | Nothing an agent changes is lost. | Blame any line on any agent. |
| Whole project, instantly | node_modules included. Zero setup. | Everything git ignores, already there. | The real project, every call. |
| Ten agents, one copy | Ten installs, one copy. | Agents share bytes, not disks. | Store it once. |

## Economics: why LayerFS cuts compute cost

Lead the page with this; the other pillars explain how it is possible.

### The argument

The SDK has two halves. `fs` (read, grep, edit, write and the rest) goes straight
to the Store: no container, no mount. `sandbox` mounts a Workspace only to run a
command. Most agent tool calls are file reads and edits, so most calls need no
compute at all.

An agent's wall time is mostly model inference: reading, planning, writing the
next tool call. Its commands (build, test, install) run for a small share of
that time. A sandbox per task is held for the whole task, so it sits idle while
the agent thinks. LayerFS makes a Workspace cheap enough to mount for one
command and drop at the end, so compute is occupied only while a command runs.

### The model (variables, not marketing numbers)

| Symbol | Meaning |
|---|---|
| `N` | agents running |
| `T` | a task's wall time |
| `u` | share of `T` spent running commands (Bash) |
| `m` | mount + commit + unmount time per call |
| `c` | Sandbox (command) calls per task; `fs` calls add no sandbox time |

- **Sandbox per task:** sandbox time `≈ N × T`.
- **Workspace per tool call:** sandbox time `≈ N × (u × T + c × m)`.
- **Saving:** about `1 / (u + c·m/T)`. With small `m`, it approaches `1 / u`.
- **Fleet size:** you need about as many sandboxes as commands running at
  once (`≈ N × u` plus headroom), not one per agent.

Example only, clearly labelled on the page: if commands take 10% of a task's
wall time and mounts are negligible, a per-call fleet needs about a tenth of the
sandbox-hours, and 100 agents share about 10 to 15 sandboxes.

### Savings that stack on top

1. **No setup per task.** Mounting binds the committed root, including
   `node_modules` and `.git`, so no clone or install runs at the start of a
   task. That is compute a per-task sandbox pays every time.
2. **Idle agents cost storage, not compute.** An agent waiting on its model
   holds no mount and no overlay.
3. **Failed attempts are cheap.** A fork is metadata. A stopped Branch frees its
   Sandbox and keeps its history, at the cost of the bytes it actually changed.
4. **Storage scales with change, not agents.** Deduplication and compression
   store ten installs at about one copy's cost.

### What we must not claim

- LayerFS does not run commands; the Sandbox or the agent's executor does. The
  saving comes from the pattern LayerFS makes cheap (a Workspace per call). Say
  "LayerFS lets you", not "LayerFS runs".
- The Cloudflare post's figure is a goal of needing a container for under 10%
  of an agent's work. It is not a measured split of thinking vs computing time.
- "Most tool calls are file reads and edits" also needs a measured share of
  `fs` vs `sandbox` calls from traces before it goes on the page.
- Publish `u`, `m` and the saving only from measurements. The SDK's per-call
  trace (`LAYERFS_TRACE`, one JSON line per call) can supply `u` and `m` from
  real agent runs.

## All topics

### From the brainstorm (your list)

| ID | Topic | Pitch line | Status | Rank |
|---|---|---|---|---|
| T5 | Workspace per tool call, not per task | Multi-agent work needs per-call isolation, not per-task sandboxes | ok | 1 |
| T9 | No Sandbox per task; mount per Bash call | Same as T5, said from the resource side | ok | 1 (merge into T5) |
| T2 | Mount only for Bash | Compute exists only while a command runs | ok | 2 (merge into pillar 1) |
| T3 | Agents think more than they compute | Cloudflare frames it as containers for under 10% of the work | reword | 2 (supporting evidence) |
| T7 | CAS + CDC + delta + COW | Ten installs, about one copy, compressed | needs number | 3 |
| T8 | Ignored files included | Instant bootstrap of a full, real project | verify (comparison) | 4 |
| T1 | Every tool call recorded | Every change becomes a Commit | reword | 5 |
| T4 | fs vs Sandbox split | File operations go straight to the Store with no container | ok | 6 |
| T6 | Branch = worktree | Forking is metadata only; fork from any Commit | ok | 7 |

### New ideas

| ID | Topic | Pitch line | Status |
|---|---|---|---|
| B1 | Fast bootstrap | Mount binds the committed root; no tree copy, scan or install | ok |
| B2 | No locks between agents | A stale Workspace merges onto the new head when no file changed on both sides | ok |
| B3 | Read-only main, publish to integrate | Main changes only by publish, so integration is one deliberate step | ok |
| B4 | Blame and diff per agent | `fs.blame`, `diff_commits`, `diff_branches` answer "which agent changed this line" | ok |
| B5 | Search, not just parallelism | Cheap recursive forks let an orchestrator try many approaches and keep the best | ok (demo shows it) |
| B6 | Bring your own executor | Any process that sees the mount uses ordinary file calls; LayerFS supervises no commands | ok |
| B7 | One Store file | All history lives in one SQLite file: one thing to copy, move or inspect | ok |
| B8 | Pay for compute only while it runs | Idle agents cost storage, not containers; now the Economics pillar | needs number (measure `u`, `m`) |
| B9 | Big files, small edits | Edit cost independent of file size through the mount | verify against current product |
| B10 | Real POSIX Workspace | Permissions, symlinks, stable identity, coherent caches over FUSE | ok |
| B11 | Observable by default | Per-call traces and timings | verify scope before claiming |

### Cautions for any page copy

- "Durable" in the hero tagline: the only Store profile the project currently
  allows is Disposable. Decide whether "Durable Shared History" means
  persistence or immutable history before page 3 repeats it.
- Name other projects only with a citation. Otherwise state what LayerFS does.
- Every number on the page needs a source: a `store.stats` receipt or a
  benchmark report.
