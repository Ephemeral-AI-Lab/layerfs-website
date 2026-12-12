# LayerFS website

Astro + Tailwind CSS v4. The page is static HTML; only the orchestration demo ships
JavaScript, as a Preact island that hydrates when it scrolls into view.

```
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve dist/
```

The site is live at https://layerfs.ai (and www.layerfs.ai), served by Cloudflare Workers static
assets from `wrangler.jsonc`; only the videos pass through `worker/index.js` first, for byte
ranges (seeking, and Safari). To publish the current tree (sign in once with `npx wrangler@4 login`):

```
npm run build && npx wrangler@4 deploy
```

https://plugins.layerfs.ai is a Worker of its own that redirects every request to the home page
https://layerfs.ai/ (`redirects/plugins/`); the plugin pages were removed on 2026-12-12. It changes
only when that folder does; publish it with:

```
npx wrangler@4 deploy -c redirects/plugins/wrangler.jsonc
```

## Layout

```
src/
  pages/
    index.astro                the home page
    docs/index.astro           /docs/
    docs/core-ideas.astro      /docs/core-ideas/
    docs/concepts.astro        /docs/concepts/
    docs/sdk/index.astro       /docs/sdk/
    docs/sdk/[family].astro    /docs/sdk/<family>/ (10 SDK family pages)
    docs/sdk/cli.astro         /docs/sdk/cli/
    docs/sdk/agent.astro       /docs/sdk/agent/ (noindex redirect to /docs/sdk/cli/)
    docs/installation.astro    /docs/installation/ (installation and setup, from the LayerFS install guide)
    docs/skills.astro          /docs/skills/ (the two agent skills: add them, use them)
    docs/migration.astro       /docs/migration/ (coming from 1.1.0)
    docs/platform.astro        /docs/platform/
    docs/help.astro            /docs/help/
    docs/compare.astro         /docs/compare/ (LayerFS against git worktrees, copies, overlayfs, snapshots)
    benchmarks/index.astro     /benchmarks/
    benchmarks/fs-storage/              /benchmarks/fs-storage/ (2.0: dedupe, deltas, compression, history-growth, compact)
    benchmarks/fs-workspace-lifecycle/  /benchmarks/fs-workspace-lifecycle/ (2.0: branch-count, history-depth, concurrent-commits, repeat-cycles)
    benchmarks/fs-workspace-one-shot/   /benchmarks/fs-workspace-one-shot/ (2.0: large-file-edit, tiny-files-*, git-status, directory-ops)
    benchmarks/fs-store-calls/          /benchmarks/fs-store-calls/ (2.0: direct Store calls without mounting)
    benchmarks/fs-basic/                /benchmarks/fs-basic/ (2.0: fio, mdtest, smallfile tabs; fs-basic/<tool>/ redirect to #<tool>)
    benchmarks/<old name>/              noindex redirects from the old URLs (storage, workspace, store-calls, fio, mdtest,
                                        smallfile, fs-basic/<tool>) and the removed 1.0 / deltabox pages, via Redirect.astro
    releases/index.astro       /releases/
    changelog.astro            /changelog/ (noindex redirect to /releases/)
  layouts/Base.astro           <head>, header, footer
  components/
    Header.astro, Footer.astro
    nav.ts                     header and footer links, the current version, and the pinned 2.0 tag
    GitHubIcon.astro           the GitHub mark
    Mark.astro                 the LayerFS mark (SVG)
    main/
      Page1.astro              header, hero copy and the three animated SVG scenes
      hero/TeamScene.astro     the hero's left scene: a team passing messages (also on the GitHub preview)
      hero/SandboxScene.astro  the hero's right scene: agents building on one Sandbox
      hero/BeltScene.astro     the hero's conveyor belt from the factory to history
      Page2.astro              third page: history + terminals (demo island)
      Page3.astro              second page: ten ideas; six core cards (3 × 2), four supporting beside them from xl
      page3/ideas.ts           the core ideas' text, colours and icons, shared with the docs
      page3/Scene.astro        the animated agent scene on each card (SVG + SMIL), ideas 1–6
      page3/SceneMore.astro    the scenes of ideas 7–10, drawn inside Scene.astro's SVG
      page3/smil.ts            shared loop timing helpers for the scenes
    docs/
      nav.ts                   the docs sidebar: six sections; a one-page section's entries
                               are anchors on its page; SDK families link to pages of their own
      DocsLayout.astro         header, sidebar, page, on-this-page, previous / next
      Sidebar.astro            sections as folders, pages as files, SDK families as nested
                               folders of calls; scrolls on its own; unwritten pages say "soon"
      Toc.astro                on this page, lit as you scroll
      CopyPrompt.astro         a prompt box with a copy button
      IdeaIcon.astro           each core idea's pixel icon
      IdeaCard.astro           one core-idea card, animated scene included, for the docs
      Method.astro             one SDK call: signature, result, refusals, examples
      sdk-data.ts              build-time parser and dataset for vendored SDK docs (data/sdk/2.0.0/*.md)
      sdk-calls.ts             Work/Admin SDK family grouping, public refusal codes, skill links, formatting
      SkillRef.astro           the "Reference" line under SDK headings (pinned GitHub links)
      DocsHome.astro           /docs/: one screen from 1280×700; headline, the install prompt
                               (scrolls in its box), sections 01–06; the 14 agents float beside it
      install-prompt.ts        the install prompt (the LayerFS README's): follow docs/install/README.md on main
      InstallationPage.astro   /docs/installation/: the install guide's steps, troubleshooting and removal
      SkillsPage.astro         /docs/skills/: the agent skills, from the install guide's step 6 and the skills
      CoreIdeasPage.astro      /docs/core-ideas/: Core idea 1 to n, one card each, from ideas.ts
      IdeaProse.astro          each idea's brief and How it works
      Example.astro            one example as a terminal that types its calls, then their output
      examples.ts              each SDK operation's examples, 0–3 per call (example output)
      CallExample.astro        side-by-side Node and CLI example block
      cli-examples.ts          CLI step definitions paired with Node examples
      ConceptsPage.astro       /docs/concepts/: the concepts on one page, in seven sections
      ConflictDemo.astro       Concepts: a conflict scene above the terminal that drives it
      conflict-demos.ts        the four conflict demos' calls (Commit / Branch merge × files / .lww)
      diagrams/
        Figure.astro           a bordered diagram box that scrolls sideways on phones, with caption
        palette.ts             the diagrams' colours (site tokens and scene colours)
        ArchitectureLoop.astro Introduction: Store in the middle (history graph with moving Branch tags), four agents' computers around it (terminal with scrollback + Sandboxes); fork, mount, commit, conflict, resolve, merge, publish; timed from command length, 1×/2×
        ConflictLoop.astro     Concepts: fixing a Workspace conflict (no longer used on the page)
        ConflictScenes.astro   Concepts: the four conflict demos' scenes, shown step by step
        MachinesStores.astro   Concepts: Home, machines, Stores, Backup and read-only Doctors
        OverviewMap.astro      Concepts: Store history, a Sandbox's Workspaces, your process (no longer used on the page)
        PublishOverwrite.astro Concepts: publishing directly vs merging main in first
        SandboxWorkspace.astro Concepts: Workspace layers and one Bash call's lifecycle
        StoreOpeners.astro     Concepts: one Store file/DB, many openers, one publish lane
        WhereItRuns.astro      Platform: call routing across macOS, Linux, and Windows (SQLite & PostgreSQL)
        TwoWriters.astro       Concepts: two agents on one Branch, different vs same file
      SdkOverviewPage.astro    /docs/sdk/: CLI, @layerfs/node, @layerfs/mcp, families, conventions and errors
      SdkFamilyPage.astro      /docs/sdk/<family>/: per-family SDK reference driven by sdk-data.ts
      SdkCliPage.astro         /docs/sdk/cli/: the native layerfs CLI flags, exit codes and command index
      MigrationPage.astro      /docs/migration/: upgrading from LayerFS 1.1.0 to 2.0
      PlatformPage.astro       /docs/platform/: platforms (from SUPPORT.json), durability, concurrency, limits, unsupported, not saved
      HelpPage.astro           /docs/help/: 13 refusal codes, doctor diagnostics, FAQ, glossary
      ComparePage.astro        /docs/compare/: LayerFS against git worktrees, copies, overlayfs, snapshots
      DocHero.astro            a docs page header with floating pixel agents beside the title
      support.ts               platform support matrix loader from data/support/2.0.0/SUPPORT.json
    benchmarks/
      BenchmarksPage.astro     /benchmarks/: one card per layerfs-benchmark folder (fs-*), each a versus line, a chart
                               and a verdict from the loaders (Store vs whole-file copy; SQLite vs PostgreSQL); How we measure
      overview/Versus.astro    a card's versus line: our side, the ratio, the other side
      overview/PairBars.astro  SQLite and PostgreSQL bars per case on a log scale; timeouts hatched coral
      BenchShell.astro         header, breadcrumb, title, lede
      Chip.astro               one failure badge (TIMEOUT, FAIL), with an optional count
      report.ts                build-time parser and provenance helpers for vendored 2.0 reports under data/bench/2.0.0/
      storage.ts               2.0 loader for fs-storage suites (dedupe, deltas, compression, history-growth, compact)
      StoragePage.astro        2.0 Store bytes: Overview + one tab per fs-storage suite, charts, SQLite | PostgreSQL switch
      GrowthChart.astro        log-scale line of Store size vs raw bytes, Commit by Commit (history-growth)
      workspace.ts             2.0 loader for 4 Workspace lifecycle suites and 5 one-shot suites
      LifecyclePage.astro      fs-workspace-lifecycle: Overview + one tab per suite, phase-coloured stacked bars, K ranges, cycle line
      OneShotPage.astro        fs-workspace-one-shot: Overview + one tab per suite, phase-coloured bars, hatched TIMEOUT rows
      timing.ts                the four Workspace phases (colours) and ms formatters shared by both Workspace pages
      Redirect.astro           noindex redirect page for old benchmark URLs (keeps the #fragment)
      storeCalls.ts            2.0 loader for 4 direct Store call suites (branch-calls, history-reads, file-writes, file-reads)
      StoreCallsPage.astro     fs-store-calls: Overview + one tab per suite, call bars, expected vs measured shape, hatched TIMEOUT rows
      fio.ts                   2.0 fio report loader (SQLite, PostgreSQL)
      FsBasicPage.astro        fs-basic: Overview + fio / mdtest / smallfile tabs, tool rates and the Workspace run around them
      mdtest.ts                2.0 mdtest report loader (SQLite, PostgreSQL)
      smallfile.ts             2.0 smallfile report loader (SQLite, PostgreSQL)
    releases/
      ReleasesPage.astro       /releases/: changelog built from data/releases/
      releases.ts              release notes and preview release loader
    demo/sim.js                demo model: Branches, Sandboxes, Workspaces, call spans
    demo/OrchestrationDemo.jsx demo view (Preact): tabs, terminals, Store and Sandbox panels
    demo/Trace.jsx             history: Branch tree × time, one dot per Commit
  styles/global.css            Tailwind import, theme tokens, keyframes
data/
  sdk/2.0.0/                   vendored upstream SDK docs and source.json
  support/2.0.0/               vendored upstream SUPPORT.json
  releases/                    release notes and previews.json
  bench/2.0.0/                 vendored 2.0 reports (sqlite/, postgresql/) and source.json
public/
  agents/*.png                 the 14 pixel agents
  favicon.svg
  github-preview.png           the GitHub social preview (1280 × 640): mark, slogan, hero agent scenes
  video/layerfs-v2.0.0-release.mp4  the 2.0 release video (the 2026-12-12 cut, 960 × 544, 2:16, 11 MB; subtitles burned
                               in), and its poster (its end card): the home page's WATCH VIDEO and the 2.0 entry on /releases/
  video/layerfs-v1.0.0-release.mp4  the v1.0 release video, and its poster: the 1.0 entry on /releases/
  robots.txt                   lets search engines and AI assistants crawl and cite; points at the sitemap
video-src/
  layerfs-v2.0.0-release/      the source of the first 2.0 release video (lemo-opuscar); not part of the site build,
                               see its README
worker/
  index.js                     answers byte-range requests for the videos, which the assets layer cannot
scripts/
  vendor-sdk.mjs               vendors upstream docs/architecture/api/sdk/*.md from a git ref
  check-sdk-data.mjs           validates sdk-data.ts before astro build
  seo.mjs                      runs after astro build: sitemap.xml, llms.txt and llms-full.txt from dist/
```

Search and AI answers: every page carries a canonical link to layerfs.ai, social preview tags
(github-preview.png) and its own title and description; the home page adds schema.org data for
the project, its maker and the release video. `src/pages/404.astro` is the not-found page.

The GitHub social preview is `src/pages/github-preview.astro`, a fixed 1280 × 640 page not
linked from the site. To re-render it, build, serve `dist/` (for example
`python3 -m http.server 4401` inside it) and run headless Chrome with
`--headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1280,640
--virtual-time-budget=5000 --screenshot=public/github-preview.png
http://localhost:4401/github-preview/`. Upload the PNG in the repository's
Settings → General → Social preview; GitHub has no API for it.

Colors and fonts are Tailwind theme tokens in `src/styles/global.css`
(`bg-paper`, `text-ink`, `text-blue`, `font-mono`, …). The hero scenes use SVG
SMIL animation, so they run without JavaScript. The demo pauses while it is off
screen or the tab is hidden, and `prefers-reduced-motion` stops CSS animation.

The home page runs page 1 (hero), page 2 (the core ideas, `Page3.astro`, `#page-2`) and
page 3 (the demo, `Page2.astro`, `#page-3`); the file names predate the reorder. Page 1
fills exactly one screen (`h-dvh`) from 1024px wide and page 2 from 1024px; page 3 does
from 1280px, where the history and the terminals sit side by side, and its demo takes the
whole screen. Scrolling settles on page boundaries. Narrower
than that, the pages flow at their natural height. The hero's side scenes appear from 1280px
and are capped to the gutter beside the headline, so they never cover the text.

Each tool call runs a script of 5–11 commands (built from `ORIENT`, `CHANGE` and `CHECK` parts in `sim.js`) in its
own Workspace: mount, the commands and their output, status, commit, unmount; read-only
scripts end UpToDate. Agents also read and write through `sdk.fs` directly.

On every screen size the history is a tree, and the Upright / Sideways toggle in its
header picks how it stands; phones get the same two views (the label column narrows
from 156px to 132px). Below 1280px the panel is a set 520px tall (560px from 640px), so
the upright content, which grows with the run, scrolls inside it. Upright (the default) main stands in the middle of the panel,
time runs up it from the ground, and the Branch groups grow out to both sides once there
are two of them (the same group split as below, from 2 rows instead of 6). A fork sprouts
out of its parent slanting upward and curves up into its own column; each Branch's name
tag stands just above its head and is what you click to focus it. Times sit at the left
edge, Layer labels left of main, and Commit labels are left out (rows are too narrow),
so hover a leaf to read it in the footer. When one side outgrows half the panel the plot
widens symmetrically, so main stays centred, and the rows scroll sideways. The panel's
vertical scroll bar runs through the whole run (top is now, scroll down to go back), and
dragging up and down or ↑ ↓ move it too; on a touch screen a finger scrolls it natively. The history panes draw their scroll bars all the
time (`.scrollbars` in `global.css`), since macOS hides overlay bars until you scroll. Upright is the sideways plot turned a quarter
turn, so everything below applies to both.

Sideways, the history is a tree lying on its side, and it only shows Commits, because every tool
call commits. Rows are Branches in a tree drawn like a file explorer: main is the root,
a Branch with forks is a folder (click its icon to fold the subtree into its row), a
Branch without forks is a file, and a column on the right counts each Branch's Commits.
Guide lines leave the centre of the parent's icon and turn into the child with a
rounded corner. Rows share the panel's height.

With many Branches main moves to the middle: each Branch forked from main heads a group
(its whole subtree), and some groups sit above main, mirrored so children are above their
parent, while the rest stay below. The split turns on at 6 Branch rows and off again at 3,
so it does not flicker at the edge. A group keeps its side once it has one, and a new
group goes to the lighter side. The halves need not match: a group only moves when one
side outweighs the other by more than about a third, and then at most once every 20 ticks.

main is the middle bough of the tree: leaf green (`GREEN` in `treeArt.js`, apart from the
Branches' sea green and teal) and a little thicker than a Branch (6.5px against 3.4px).
Each Layer is a band across it where it was published, in the color of the Branch that
published it; the newest pops in. Each Branch is a bough in its own color that drops out of its parent's head at the fork and
rounds into its row. Every Commit is a leaf on it, made by a Sandbox tool call or an fs
write alike, turned up and down in light and dark shades of the Branch's color and
labelled with the file it touched when there's room. A bough ends at its head, tagged
with the Branch's name: it does not grow with time, the head slides forward when a
Commit lands. A merge (`branch.merge`) grafts the child back with a knot in the parent's
color, a publish is a dashed stem into main in the Branch's color, and a stopped
Branch is a bare grey twig with a dry leaf under its tip. Leaves keep at least 13px apart
(20px when labels fit) and never run past "now". When a Commit, merge or publish lands,
the agent behind it pops up over it for about a second. Hover lines use the same words
as the legend: "C42 · leaf on cart", "L3 · Layer band 3 on main · published from cart @ C41",
"C44 · cart.1 grafted into cart".
Time runs left to right from 0 and the view always shows 40 seconds of sim time; when
"now" reaches 92% of the width the view slides it back to 75%. Commit labels sit in two
lanes, under the line and then over it, with a halo where curves cross; labels that would
collide or be cut off are left out. Fork, merge and publish curves draw under the lines.

To explore, hover a Branch in the tree to preview its lineage (its ancestors and
everything forked from it) or click it to focus: the rest dims and only the lineage
keeps labels; a chip in the header, Escape or clicking main clears it. A stopped Branch
has an outlined icon, a grey name and an outlined head tag, and can still be focused. Drag, scroll
sideways or use ← → to move through time, End to return to now. The overview strip under
the graph shows the whole run (Commits over time, Layers as green ticks, the focused
Branch's share in its color) with a box for the part on screen; click or drag it to jump.
The 1× / 2× / 5× / 10× control on the terminals sets how fast the agents work; terminals
and history share one clock, so the history speeds up with the work, and every view
changes when its terminal prints the line. In
`npm run dev`, `window.__sim.step()` fast-forwards the demo.

The header shows the logo, a version pill that opens Releases, two page links (Docs and
Benchmarks; Benchmarks is shortened to Bench from 768px to 1024px) and a GitHub button;
below 768px a menu button opens a sheet with all of them. The footer lists them too. Links and the version live in `src/components/nav.ts`; each page has a component
folder and a route; they show a placeholder until designed.

## Benchmarks

`/benchmarks/` shows one labelled card per LayerFS 2.0 pre-release diagnostic suite, then one How we measure table. At build time, each page reads its vendored reports and computes summary totals and ratios from the recorded rows where needed:

- **2.0 pre-release diagnostics (`data/bench/2.0.0/`):** vendored markdown reports pinned by `data/bench/2.0.0/source.json` (`layerfs-benchmark @ adfa4f402`), covering SQLite (`normal`, x86_64 WSL2), and PostgreSQL 17.12 (`synchronous_commit=local`, x86_64 WSL2). Parsed by `report.ts` and the per-page loaders (`storage.ts`, `workspace.ts`, `storeCalls.ts`, `fio.ts`, `mdtest.ts`, `smallfile.ts`), including recorded failures and timeouts (`FAIL`, `TIMEOUT`, `MISSING`).
