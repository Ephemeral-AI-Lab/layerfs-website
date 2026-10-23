// The prompt a plugin author pastes into a coding agent to design and build a plugin around
// LayerFS's JavaScript packages: it reads api/README.md (the packages' wiki) at a pinned LayerFS
// commit, picks the packages for its kind of plugin, follows LayerFS's rules, and records the
// commit in the plugin's layerfs.json, where the listing prompt (submit-prompt.ts) reads it.
// docs/plugins/README.md in the LayerFS repository carries the same text, wrapped for GitHub,
// with {{layerfs.commit}} unfilled; keep the two in step.

// The LayerFS commit plugins build on now. It must carry api/ (#428's packages), which main does
// not yet: this is the head of the #428 branch. Move it to main once #428 is merged.
export const BUILD_ON = { version: 'v1.0.0', commit: 'fb83195e9edf9c1d9fd76559b1409f5a5fedd612' };

export const buildPrompt = `Build a LayerFS plugin with me: <what it should do>.

1. Clone https://github.com/Ephemeral-AI-Lab/layerfs beside this repository and check out commit {{layerfs.commit}}. Build against that commit only, and record it in this repository as layerfs.json: { "commit": "<the 40-character SHA>" }. The listing prompt reads it from there.
2. Read api/README.md in that checkout: it maps LayerFS's JavaScript packages and links each one's guide. Decide which kind of plugin this is, and tell me before writing code:
   - a tool or skill for agents: @layerfs/agent. Agents that only have Bash use its layerfs command.
   - something that shows a project: also @layerfs/backend.
   - a host that runs projects for its users: also @layerfs/runtime.
3. Read the guides for the packages you chose, and the skill in .agents/skills/layerfs-js-sdk/. If agents will call LayerFS through the plugin, give them that skill.
4. Design within these rules:
   - Use only the packages' public calls. Never import @layerfs/agent/internal or LayerFS source files.
   - Settings are the LAYERFS_* environment names. If the host can only set its own names, map them in the plugin.
   - Store calls run in the calling process on Linux only. On macOS and Windows, start the worker with @layerfs/runtime and pass its endpoint to agents (LAYERFS_WORKER_ENDPOINT).
   - Each call is attempted once. Handle a refusal (Conflict, Busy, NoSuchSandbox, …) the way the guides say; never retry or replay a call on your own.
   - Change nothing in the LayerFS checkout. If the plugin needs something LayerFS doesn't have, stop and tell me.
5. Write a short design: which packages and calls, where each part runs, and what agents see. Wait for my OK.
6. Build it in this repository, with tests that run without Docker by default, and a README with an Install section a coding agent can follow.
7. When it works and is pushed, list it with the prompt at https://layerfs.ai/plugins/submit/.

If a step fails, stop and give me the exact error; don't retry it on your own.`;

// The prompt as the site shows it, with the commit to build on filled in.
export const buildPromptFilled = buildPrompt.replaceAll('{{layerfs.commit}}', BUILD_ON.commit);
