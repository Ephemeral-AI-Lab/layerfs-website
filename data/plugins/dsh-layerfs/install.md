Install the **dsh-layerfs** DeepSeek Harness plugin ({{version}} at {{commit}}), and a LayerFS {{layerfs.version}} runtime built from the **latest `main`** of Ephemeral-AI-Lab/layerfs, then pin that runtime and prove that it matches the remote tip.

Inputs (ask me for any that are missing, and don't guess them):

- `WORK`: an absolute folder to put the checkouts in, e.g. `~/src`.
- `DSH_PROFILE`: the DSH profile to install into (normally `web`).
- `DSH_RUNNING`: whether a `dsh web` server is running now, and how it was started (its command, cwd and `DSH_HOME`).

## Rules

- Don't modify DeepSeek Harness or LayerFS sources. `dsh-layerfs` is a DSH plugin, and LayerFS is only built here, never edited.
- Don't hand-edit the LayerFS home (found in `~/.layerfs`, or `LAYERFS_ROOT`). Only the DSH app (the Runtime → Change dialog or the host API) and the `layerfs` CLI change it.
- Build LayerFS with **`--profile release`** in every step. Both build tools default to debug, and a debug daemon makes docker Workspaces several times slower.
- Before restarting a running `dsh web`, or stopping a docker/Lima machine that has open Sandboxes or mounted Workspaces, tell me what will be interrupted and wait for my OK. Never unmount with `--discard` or remove Store contents.
- Never print the `dsh web` URL token into chat or files.
- Use Node ≥ 24. Every command that waits gets a timeout. Report failures with their output and don't retry blindly.

## Steps

1. **Plugin.** In `WORK`:
   - Clone `{{repository}}.git` (or fetch `main` and fast-forward if already cloned), check out commit `{{commit}}`, then run `npm install && node scripts/build.mjs`, `npx tsc -p tsconfig.json`, `node --test test/*.test.mjs`, and `dsh plugin --profile "$DSH_PROFILE" add link:$PWD`.
   - Unit tests must all pass.

2. **LayerFS at the tip.** Clone `https://github.com/Ephemeral-AI-Lab/layerfs` into `WORK/layerfs` if missing, fetch `origin main`, record `TIP=$(git -C "$WORK/layerfs" rev-parse origin/main)`, and add a detached worktree `WORK/layerfs-v2-tip` at `$TIP`.
   - Read `WORK/layerfs-v2-tip/AGENTS.md` and `docs/general/parallel-worktrees.md`.
   - Register the worktree with `python3 tools/worktree.py register --worktree "$WORK/layerfs-v2-tip" --owner dsh-layerfs-runtime --build-image … --runtime-image … --sandbox-image …` using the LayerFS images already on this host; keep the printed `resources.json` path as `R`.

3. **Build the host pair and SDK addon** (keep the printed sealed build folder as `B`):
   - `python3 tools/worktree.py build --resources "$R" --platform macos --profile release --features layerfs-cli/tls,layerfs-node/tls` (or `--platform linux` on Linux).

4. **Build the Linux bundle** into `$WORK/layerfs-bundles/$TIP` (keep `<dest>/<version>/linux-<arch>` holding `bundle.json` as `BUNDLE`):
   - `for s in daemon worker helper seal; do python3 tools/linux_bundle.py $s --resources "$R" --profile release --dest "$WORK/layerfs-bundles/$TIP" || break; done`

5. **Prove it matches `origin/main` in release:**
   - `"$B/layerfs" --version --json` (`commit == $TIP`, features include `machine`, `postgresql`, `tls`), `git ls-remote https://github.com/Ephemeral-AI-Lab/layerfs main` (still `$TIP`), and `grep -E '"profile"|"head"' "$BUNDLE/bundle.json"` (`"release"`, `head == $TIP`). If `main` moved during the build, restart from step 2.

6. **SDK for agents** (in `dsh-layerfs`):
   - `node scripts/install-sdk.mjs "$B"` (commit and dirty flag must match the pinned CLI).

7. **Pin.** Assemble one build folder (`bin/layerfs`, `bin/layerfs-daemon`, `bundle/linux-<arch>/`):
   - If `dsh web` is running: open DSH → LayerFS → Center → Settings → Runtime → **Change…** → Other build…, and give it the build folder (saves only the CLI path to `~/.layerfs/dsh/runtime.json`), then restart `dsh web` with my OK.
   - If not running: start `dsh web` with `DSH_LAYERFS_CLI=<build>/bin/layerfs`.

8. **Machines & verify.** For each docker or Lima machine, commit any dirty Workspace with my OK, unmount Workspaces, close Sandboxes, and stop/start the machine so it loads the new worker. Verify Runtime status shows `$TIP`, `layerfs file stat` succeeds via `~/.layerfs/dsh/bin/layerfs`, no "of another build" refusal occurs, and Logs shows `layerfs` entries.

Report `$TIP`, `B`, `BUNDLE`, `--version --json`, bundle profile/head, SDK install output, pinned runtime id, restarted machines, test results, and any skipped steps.
