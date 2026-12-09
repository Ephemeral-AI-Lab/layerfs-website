// The install prompt: what a coding agent is told to set LayerFS up. Shown on the docs home.
import { GITHUB, TAG } from '../nav';

export const prompt = `Set up LayerFS for this project and start using it for your work.

1. Read the setup guides in ${GITHUB}/tree/${TAG} (check out tag ${TAG}):
   - ${GITHUB}/blob/${TAG}/api/README.md explains the front ends (@layerfs/node in api/node, the layerfs CLI in api/crates/layerfs-cli, and the stdio MCP server @layerfs/mcp in api/mcp) and how to build them from source (the current pre-release is source-only).
   - ${GITHUB}/blob/${TAG}/docs/versioned/2.0.0/quickstart.md explains LAYERFS_ROOT, homes, Stores, <store>/<project> names, file.* calls, host-mode Workspaces (--host) and doctors.
   - ${GITHUB}/blob/${TAG}/docs/architecture/control/machines/README.md and ${GITHUB}/blob/${TAG}/tools/linux_bundle.py document the sealed Linux bundle needed for Linux Sandbox/host mounts and VM/docker machines.
2. Check the requirements before you start:
   - macOS or Linux host (on Windows, run inside WSL2 as linux-host; native Windows has no Sandbox backend or local build). Host mode (workspace mount --host) runs as your user without Docker (loopback NFS on macOS; FUSE via setuid fusermount3 on Linux, never as root). Docker or a VM (apple-container, lima) is only needed for container/VM Sandboxes.
   - Node 22 or newer and Cargo 1.85.1 (plus OpenSSL dev headers on Linux) to build from source.
   - A local filesystem owned by you (0700 Store directories) supporting SQLite locking (ext4, xfs or btrfs on Linux; apfs or hfs on macOS) for SQLite Stores.
   If a required item is missing, stop and tell me which.
3. Build what you need from the ${TAG} checkout:
   - CLI and host daemon: cargo +1.85.1 build --release --locked -p layerfs-cli -p layerfs-daemon. On Linux, build and seal the runtime bundle with ${GITHUB}/blob/${TAG}/tools/linux_bundle.py per ${GITHUB}/blob/${TAG}/docs/architecture/control/machines/README.md (resolved from LAYERFS_BUNDLE, <runtime>/bundle/linux-<arch>/ beside bin/layerfs, or <cache>/layerfs/bundle/<version>/linux-<arch>/).
   - Node SDK: npm --prefix api run build:native (builds api/node/layerfs.node).
   - MCP server (if used): cd api/mcp && npm install --no-audit --no-fund.
   Configure only LAYERFS_ROOT (defaults to ~/.layerfs).
4. Initialize the home and import this repository into a named Store and project:
   - Run layerfs home init (or home.init()).
   - Create a Store with layerfs store create <store> (or store.create("<store>")).
   - Import this folder once with layerfs project init <store>/<project> <repo-path> (or project.init("<store>/<project>", "<repo-path>")) to create main's initial Commit.
5. Fork a Branch for your work (branch fork <store>/<project> <branch> main). From now on, use file.* (file.read, file.write, file.edit, etc.) for direct file operations, and for Bash commands mount a Workspace on your Branch (workspace mount <store>/<project> <branch> --host, or --sandbox <name>), run workspace exec, workspace commit, then workspace unmount.
6. Verify the installation and setup:
   - Run layerfs home doctor, layerfs store doctor <store>, and layerfs project doctor <store>/<project> and confirm they report ok.
   - Write a test file on your Branch with file write (or file.write) and confirm commit list <store>/<project> <branch> (or commit.list) shows the new Commit.

Report what you ran and what each step returned. If a step fails, stop and give me the exact error and fix field; don't retry it on your own.`;
