// The install prompt: what a coding agent is told to set LayerFS up. Shown on the docs
// home and the Install page.
import { GITHUB } from '../nav';

export const prompt = `Set up LayerFS for this project and start using it for your work.

1. Read the setup guide in ${GITHUB}/tree/v1.1.0 (check out tag v1.1.0): api/README.md explains the JavaScript packages in api/ (@layerfs/agent for your scripts), their native binding and how to build them, and api/how-to-use/agent.md the SDK, the layerfs command and the environment they read (LAYERFS_HOME, LAYERFS_STORE_PATH, LAYERFS_DOCKER, LAYERFS_IMAGE, LAYERFS_VOLUME, LAYERFS_DAEMON).
2. Check the requirements before you start: a Linux host, Docker Engine, Node 20 or newer, and a local ext4, xfs or btrfs filesystem for the Store. If one is missing, stop and tell me which.
3. Build what the guide says to build and set those variables.
4. Run LayerFS.init once on this repository. It captures the whole tree, ignored files included, as main @ L0.
5. Fork a Branch for your work. From now on, use layerfs.fs for file reads and edits, and for each Bash command mount a Workspace on your Branch, exec, commit, then unmount.
6. Check it worked: write a file on your Branch and confirm list_commits shows the Commit.

Report what you ran and what each step returned. If a step fails, stop and give me the exact error; don't retry it on your own.`;
