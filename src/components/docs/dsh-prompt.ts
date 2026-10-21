// The LayerFS × DSH install prompt: what a coding agent is told to set up the dsh-layerfs
// bundle. Shown on the LayerFS × DSH page's Install box and copied by the home page's
// "Copy to play with LayerFS on DSH" board. dsh/README.md in the LayerFS repository carries
// the same text, wrapped for GitHub.
import { GITHUB } from '../nav';

export const dshPrompt = `Set up LayerFS × DSH for me: the dsh-layerfs plugin bundle in DeepSeek Harness (dsh) web, on real LayerFS.

1. Read dsh/README.md in ${GITHUB}, the "Install" section and its "Install step by step" steps. It is the guide: follow its steps in order and for this machine's OS (macOS or Linux).
2. Check what it needs first: Node 22.19 or newer, pnpm, Docker (Docker Desktop on macOS), network access, and a built deepseek-harness checkout (https://github.com/deepseek-ai/deepseek-harness) beside the layerfs repository; if there is none, clone it there and run pnpm install && pnpm run build in it. If something is missing that you cannot install, stop and tell me which.
3. Step 1, Install LayerFS: build layerfs-daemon and the SDK's native addon in the rust:1.85.1-bookworm image, gather them into the bundle folder, build the runtime image and note its image ID.
4. Step 2: in dsh/, run pnpm install and pnpm run build, with DSH_SOURCE set to the deepseek-harness checkout's absolute path.
5. Step 3: make a fresh profile with its own DSH_HOME (not ~/.dsh) and add only dsh-layerfs with dsh's plugin command. Do not add dsh-layerfs-demo.
6. Step 4: write layerfs-host's settings into the profile's cordis.patch.yml: the image ID, plus the bundle folder on macOS or the daemon path on Linux.
7. Step 5: start dsh web with that DSH_HOME and give me the printed http://127.0.0.1:…/?token=… link.
8. Step 6: run pnpm test in dsh/, and check that GET /layerfs/status reports no missing settings.

Report what you ran and what each step returned. A long cargo build may be run again until it prints Finished, as the guide says; if anything else fails, stop and give me the exact error, and don't retry it on your own.`;
