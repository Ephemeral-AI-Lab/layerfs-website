`dsh-layerfs` is a Cordis plugin bundle for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH). It adds LayerFS Connect's **Machines** and **Storage** (**Resources** / **Projects**) pages and **project sessions** — conversations owned by a LayerFS project where the selected local folder acts as scratch, with native DSH conversation logs and per-turn checkpoints. Normal sessions belong to DSH workspaces and retain stock behavior; DSH itself is not modified.

## What it adds

- **Sidebar → Machines.** LayerFS machines (`macos-host` / `linux-host`, Docker, Lima VMs): state, Sandboxes, Stores, spec, start/stop, add machine, and the pinned LayerFS runtime (`CLI`, `daemon`, `home`).
- **Sidebar → Resources.** Stores (SQLite and PostgreSQL), projects (including folder import), files, history and commit diffs, branches, Sandboxes, backups to buckets and restore, Store push/pull/move, home checks, and a project's **Sessions**.
- **Sidebar → Projects.** Every LayerFS project as a card holding its sessions, **New session** per project, **New empty project** / **Import project…**, and open-by-id sessions archived in a project.
- **New Session row & project sessions.** Choose **No project** for a normal workspace session or pick a LayerFS project; the local folder chooser remains visible as scratch (never checkpointed or deleted on session close/forget). Local shell commands run in scratch; project commands run through the managed `layerfs` CLI.
- **Conversation tabs & checkpoints.** Project sessions add **Files**, **History**, **Workspaces** (Sandbox), **Stats**, and LayerFS-annotated **Trajectory** tabs, plus automatic turn-end commits when files changed and **Fork** from checkpoints.

## How it works

DSH project session (the `LayerFS` preset: bash + delegation, no host filesystem tools) → `dsh-layerfs` host (bindings, `DSH_LAYERFS_*` env, receipts) → `$DSH_LAYERFS_CLI` (`layerfs` command) or `$DSH_LAYERFS_SDK` (`@layerfs/node`) → LayerFS home (`LAYERFS_ROOT`, default `~/.layerfs`) and plugin state (`<folder>/dsh`).

The plugin pins no LayerFS commit; it runs the LayerFS 2.0 runtime you build from `main` in release mode and pin in **Center → Settings → Runtime → Change…** (which writes only `{cli}` to `runtime.json`) or via `DSH_LAYERFS_CLI`.

## Recorded case: Quarry v2 (Strata)

On 2026-11-13, nine DSH agents (1 main + 8 workers across 4 lanes) built **Strata**, a ~87,000-line SQLite-compatible engine in Rust inside one LayerFS project (`qv2-store/qv2-strata`) over 13 h 22 min: 4,354 Commit records, 39 publishes to `main`, 4.93 GB SQLite Store on Docker, 1,567 tests passing, 3,166/3,166 corpus, and all 16 acceptance checks passing. See the [full build report](https://github.com/Ephemeral-AI-Lab/dsh-layerfs/blob/be047b029beae59335c50645ab8b9fd984528afe/docs/real_case/qv2-strata/README.md).

## You need

- Node ≥ 24 (`>=24.9.0`), `python3`, and DeepSeek Harness `>=0.2.2-rc.1 <0.3.0`
- LayerFS built from `main` with **`--profile release`** (via `tools/worktree.py` and `tools/linux_bundle.py`)
- Installed LayerFS build, runtime, and sandbox container images for Docker/Lima machines

## Limits

- Project execution runs on the project's machine (`macos-host` / `linux-host` support host mounts; remote machines stay inside their Sandbox). User-selected scratch folders can be shared across sessions and are never treated as disposable.
- Tracing covers the managed CLI (`$DSH_LAYERFS_CLI`) and SDK (`$DSH_LAYERFS_SDK`); direct calls to another binary are not observed, and `workspace exec` gets no invented checkpoint links.
- Restore and branch never rewrite history: a restore forks a new branch from the checkpoint and remounts it while the old branch stays.

See the [LayerFS × DSH guide](https://layerfs.ai/docs/integrations/dsh/) for the step-by-step setup and environment reference.
