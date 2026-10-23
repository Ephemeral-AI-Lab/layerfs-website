Set up LayerFS × DSH {{version}} for me: the dsh-layerfs plugin bundle in DeepSeek Harness (dsh) web, on real LayerFS.

1. In one folder, clone {{repository}} and check out commit {{commit}}. Beside it, clone https://github.com/Ephemeral-AI-Lab/layerfs as layerfs and check out commit {{layerfs.commit}} (after {{layerfs.version}}). Use exactly these commits: they are the ones this version was tested with, and layerfs.json in dsh-layerfs names the same LayerFS commit.
2. Read README.md in the dsh-layerfs checkout, the "Install" section and its "Install step by step" steps. It is the guide: follow its steps in order and for this machine's OS (macOS, Linux, or Windows; Windows uses the WSL2 setup).
3. Check what it needs first: Node 22.19 or newer, pnpm, Docker (Docker Desktop on macOS), network access, and a built deepseek-harness checkout (https://github.com/deepseek-ai/deepseek-harness) beside the other two; if there is none, clone it there and run pnpm install && pnpm run build in it. If something is missing that you cannot install, stop and tell me which.
4. Step 1, Install LayerFS: in the layerfs checkout, build layerfs-daemon and the SDK's native addon in the rust:1.85.1-bookworm image, gather them into the bundle folder, build the runtime image and note its image ID.
5. Step 2: in the dsh-layerfs checkout, run pnpm install and pnpm run build, with LAYERFS_SOURCE set to the layerfs checkout and DSH_SOURCE to the deepseek-harness checkout (absolute paths).
6. Step 3: make a fresh profile with its own DSH_HOME (not ~/.dsh) and add only dsh-layerfs with dsh's plugin command. Do not add dsh-layerfs-demo.
7. Step 4: write layerfs-host's settings into the profile's cordis.patch.yml: the image ID, plus the bundle folder on macOS or the daemon path on Linux.
8. Step 5: start dsh web with that DSH_HOME and give me the printed http://127.0.0.1:…/?token=… link.
9. Step 6: run pnpm test in the dsh-layerfs checkout, and check that GET /layerfs/status reports no missing settings.

Report what you ran and what each step returned. A long cargo build may be run again until it prints Finished, as the guide says; if anything else fails, stop and give me the exact error, and don't retry it on your own.
