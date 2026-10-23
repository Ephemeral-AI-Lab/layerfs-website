// The prompt a plugin author pastes into a coding agent in their plugin's repository: it
// generates the listing's four files, runs docs/plugins/script/plugin_check.py and, after the author's yes,
// opens the pull request. docs/plugins/README.md in the LayerFS repository carries the same text,
// wrapped for GitHub; keep the two in step.

export const submitPrompt = `Submit this plugin to the LayerFS plugin listings for me: generate its listing files and open a pull request to https://github.com/Ephemeral-AI-Lab/layerfs.

1. Read https://github.com/Ephemeral-AI-Lab/layerfs/blob/main/docs/plugins/README.md. It is the guide: every file, field and rule.
2. Gather the facts from this repository: name, a one-line summary, authors, license, the GitHub repository URL (git remote), the version (package.json, Cargo.toml, pyproject.toml or the latest tag), the platforms it runs on, which LayerFS parts it uses, and how to install it (its README). The commit to list is HEAD: check that it is pushed (git status, git log origin/HEAD..HEAD). The LayerFS commit is "commit" in this repository's layerfs.json, the one it was built and tested with; if there is no layerfs.json, ask me for it. Never guess a commit.
3. Fork and clone LayerFS: gh repo fork Ephemeral-AI-Lab/layerfs --clone, then in the clone create a branch named add-plugin-<id>.
4. Copy docs/plugins/template/ to plugins/<id>/ (a–z, 0–9 and dashes). If plugins/<id>/ already exists, this is a new version: add it at the top of versions in its plugin.json and update the other files only where they changed.
5. Fill in the four files from what you gathered, replacing every <…>:
   - plugin.json: the fields, 1 to 6 tags, and the version with both commits.
   - README.md: the display page, from ## headings down, from this repository's README. Image links must be https:// links to files in this repository at the listed commit.
   - install.md: the steps an agent follows to install it, using {{layerfs.commit}}, {{commit}}, {{version}} and {{repository}}; it stops on any error.
   - logo.svg or logo.png: this repository's logo if it is square and under 64 KB. Otherwise ask me for one; never keep the template's logo.
6. Run python3 docs/plugins/script/plugin_check.py --online plugins/<id> in the clone and fix every problem it reports until it prints ok. Change nothing outside plugins/<id>/.
7. Show me the four files and the checker's output, and wait for my yes.
8. Then commit with the message "Add plugin: <name>", push the branch to my fork, and open the pull request with gh pr create --repo Ephemeral-AI-Lab/layerfs --title "Add plugin: <name>", its body saying what the plugin does and that plugin_check passes. Give me the pull request's link.

If a step fails, stop and give me the exact error; don't retry it on your own.`;
