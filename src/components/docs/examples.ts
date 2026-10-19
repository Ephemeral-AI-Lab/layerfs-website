// The examples of each SDK operation, shown inside its block on the docs SDK page
// (Method.astro): zero to three per call. Each is a short script, one numbered step per
// call with a comment saying what it does, and the output each step prints. Calls and
// result fields follow sdk/js and the SDK page's reference; the values are examples with
// shortened ids, and no number here is a measurement.

export type Step = { say: string; call?: string; out?: string };
export type Example = { title: string; steps: Step[] };

export const opExamples: Record<string, Example[]> = {
  'project.init': [
    {
      title: 'Init once, then reuse',
      steps: [
        {
          say: 'Init reads the source tree once, ignored files included, and makes it main\'s first Layer.',
          call: 'await layerfs.project.init("/work/shop")',
          out: '{ kind: "Initialized", project: "shop", layer: "324a…", root: "e34e…", store: "…" }',
        },
        {
          say: 'A second Init of the same name is refused. The project already exists: use it.',
          call: 'await layerfs.project.init("/work/shop")',
          out: 'LayerFSError: Exists',
        },
        {
          say: 'Later clients, in any process, find the project without reading the source again.',
          call: 'const later = new LayerFS("shop")\nawait later.project.list_branches()',
          out: '{ items: [{ name: "main", id: null, head: null, … }], hasMore: false }',
        },
      ],
    },
  ],

  'project.list_branches': [
    {
      title: 'Check for a Branch before forking',
      steps: [
        {
          say: 'Branches come in pages, main first.',
          call: 'const page = await layerfs.project.list_branches(50, 0)',
          out: '{ items: [{ name: "main", … }, { name: "cart", base: "324a…", head: "c3c2…", forkedFrom: … }], hasMore: false }',
        },
        {
          say: 'Fork only if the name is free; forking a taken name is refused.',
          call: 'if (!page.items.some((b) => b.name === "search")) {\n  await layerfs.branch.fork("search")\n}',
          out: '{ kind: "Forked", branch: "search", head: null }',
        },
      ],
    },
  ],

  'branch.fork': [
    {
      title: 'Fork from main',
      steps: [
        {
          say: 'A fork from main starts at its newest Layer and has no Commit yet.',
          call: 'await layerfs.branch.fork("cart")',
          out: '{ kind: "Forked", branch: "cart", base: "324a…", head: null }',
        },
        {
          say: 'Its first write makes its first Commit.',
          call: 'await layerfs.fs.write("cart", "/NOTES.md", "Cart rewrite\\n", "Add notes")',
          out: '{ kind: "Committed", head: "c1a0…" }',
        },
      ],
    },
    {
      title: 'Fork a fork, or any Commit',
      steps: [
        {
          say: 'Fork from another Branch\'s head. Nothing is copied, at any depth.',
          call: 'await layerfs.branch.fork("cart.1", "cart")',
          out: '{ kind: "Forked", branch: "cart.1", base: "324a…", head: "c3c2…" }',
        },
        {
          say: 'Or from an older Commit, to try again from an earlier step.',
          call: 'await layerfs.branch.fork("cart.retry", "c1a0…")',
          out: '{ kind: "Forked", branch: "cart.retry", head: "c1a0…" }',
        },
      ],
    },
    {
      title: 'A name that is taken',
      steps: [
        {
          say: 'Branch names are unique, and main is reserved.',
          call: 'await layerfs.branch.fork("cart")\nawait layerfs.branch.fork("main")',
          out: 'LayerFSError: NameTaken\n← LayerFSError: ReservedName',
        },
      ],
    },
  ],

  'branch.list_commits': [
    {
      title: 'Page through history',
      steps: [
        {
          say: 'Commits come newest first, along first parents.',
          call: 'const p1 = await layerfs.branch.list_commits("cart", 2, 0)',
          out: '{ items: [{ id: "c3c2…", message: "Add the route" }, { id: "c2b1…", message: "Tax 8%" }], hasMore: true }',
        },
        {
          say: 'Ask for the next page at pagePos + items.length.',
          call: 'await layerfs.branch.list_commits("cart", 2, 2)',
          out: '{ items: [{ id: "c1a0…", message: "Add notes" }], hasMore: false }',
        },
      ],
    },
  ],

  'branch.diff_commits': [
    {
      title: 'What did the last step change?',
      steps: [
        {
          say: 'Take the two newest Commits.',
          call: 'const log = await layerfs.branch.list_commits("cart", 2, 0)\nconst [newest, previous] = log.items',
          out: 'c3c2… "Add the route" · c2b1… "Tax 8%"',
        },
        {
          say: 'Diff them: each changed path with its kind and line hunks.',
          call: 'await layerfs.branch.diff_commits(previous.id, newest.id)',
          out: '{ items: [\n  { path: "/src/routes/cart.js", kind: "Added", … },\n  { path: "/src/basket.js", kind: "Removed", … } ], hasMore: false }',
        },
      ],
    },
  ],

  'branch.diff_branches': [
    {
      title: 'List a big change by path',
      steps: [
        {
          say: 'hunks: false lists paths without their contents, so a page fills with paths.',
          call: 'const d = await layerfs.branch.diff_branches("main", "cart", 200, 0,\n  { hunks: false })',
          out: '{ items: [{ path: "/src/cart.js", kind: "Modified", hunks: null }, … 200 ], hasMore: true, nextCursor: "/src/k.js" }',
        },
        {
          say: 'Pass nextCursor back to resume after the last path, instead of re-walking the first pages.',
          call: 'await layerfs.branch.diff_branches("main", "cart", 200, 0,\n  { hunks: false, cursor: d.nextCursor })',
          out: '{ items: [ … 37 ], hasMore: false }',
        },
      ],
    },
  ],

  'branch.merge': [
    {
      title: 'A fast-forward',
      steps: [
        {
          say: 'cart.1 forked from cart and added a Commit; cart hasn\'t moved since.',
        },
        {
          say: 'One side already holds the other, so the merge just takes the newer head. A and b are left as they were.',
          call: 'await layerfs.branch.merge("cart", "cart.1", "cart.next", "Keep cart.1")',
          out: '{ kind: "Merged", fastForward: true, branch: "cart.next", head: "c4d3…" }',
        },
      ],
    },
    {
      title: 'Bring main in before publishing',
      steps: [
        {
          say: 'main gained a Layer since cart forked, and both changed different files.',
        },
        {
          say: 'A three-way merge against the merge base; a clean result is one Commit with two parents.',
          call: 'await layerfs.branch.merge("cart", "main", "cart-release", "Merge main")',
          out: '{ kind: "Merged", fastForward: false, branch: "cart-release", head: "c5e4…", conflicts: [], lww: [] }',
        },
      ],
    },
    {
      title: 'A conflict creates nothing',
      steps: [
        {
          say: 'Both sides changed the same lines of src/cart.js.',
          call: 'await layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
          out: 'LayerFSError: Conflict\n  detail: { sources, mergeBase: "c3c2…", conflicts: [{ path: "/src/cart.js", … }], lww: [] }',
        },
        {
          say: 'Make the sides agree on those lines (here cart.b takes cart.a\'s), then merge again.',
          call: 'await layerfs.fs.edit("cart.b", "/src/cart.js", …)\nawait layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
          out: '{ kind: "Merged", fastForward: false, branch: "cart.ab", … }',
        },
      ],
    },
  ],

  'branch.publish': [
    {
      title: 'Publish a Branch',
      steps: [
        {
          say: 'The Branch\'s head becomes main\'s next Layer.',
          call: 'await layerfs.branch.publish("cart-release")',
          out: '{ kind: "Added", publishedLayer: { id: "l2d0…" }, basedOn: "l1c3…", overwroteCount: 0 }',
        },
        {
          say: 'New work forks from the new Layer.',
          call: 'await layerfs.branch.fork("cart-2")',
          out: '{ kind: "Forked", branch: "cart-2", base: "l2d0…", head: null }',
        },
      ],
    },
    {
      title: 'Publishing overwrites',
      steps: [
        {
          say: 'search was published as L1 after cart forked from L0. Publishing cart directly skips L1, and says so.',
          call: 'await layerfs.branch.publish("cart")',
          out: '{ kind: "Added", overwroteCount: 1, overwrote: [{ id: "l1c3…", … }], overwroteHasMore: false }',
        },
        {
          say: 'To keep it, merge main into the Branch first, then publish the merge.',
          call: 'await layerfs.branch.merge("cart", "main", "cart-release")\nawait layerfs.branch.publish("cart-release")',
          out: '{ kind: "Added", overwroteCount: 0 }',
        },
      ],
    },
    {
      title: 'Publish an earlier Commit',
      steps: [
        {
          say: 'Name a Commit to publish it instead of the head.',
          call: 'await layerfs.branch.publish("cart", "c2b1…")',
          out: '{ kind: "Added", source: { branch: "cart", commit: "c2b1…" }, … }',
        },
      ],
    },
  ],

  'fs.read': [
    {
      title: 'Read a long file in windows',
      steps: [
        {
          say: 'A read returns up to 2000 lines. A longer file says where the next window starts.',
          call: 'await layerfs.fs.read("cart", "/src/cart.js")',
          out: '{ text: "…", startLine: 1, endLine: 2000, truncated: true, nextLine: 2001, size: 91204 }',
        },
        {
          say: 'Ask again from nextLine until it is null.',
          call: 'await layerfs.fs.read("cart", "/src/cart.js", 2001)',
          out: '{ text: "…", startLine: 2001, endLine: 2400, truncated: false, nextLine: null }',
        },
      ],
    },
    {
      title: 'A few lines, at any ref',
      steps: [
        {
          say: 'Lines are 1-based and inclusive. The ref can be a Branch, main, a Commit or a Layer.',
          call: 'await layerfs.fs.read("c2b1…", "/src/cart.js", 1, 5)',
          out: '{ text: "import …\\n…", startLine: 1, endLine: 5, truncated: false }',
        },
      ],
    },
    {
      title: 'Not a text file',
      steps: [
        {
          say: 'A file with NUL bytes or invalid UTF-8 is refused. Use a Sandbox command for binary work.',
          call: 'await layerfs.fs.read("cart", "/public/logo.png")',
          out: 'LayerFSError: Binary',
        },
      ],
    },
  ],

  'fs.grep': [
    {
      title: 'Find every use of a name',
      steps: [
        {
          say: 'Search the contents under a folder. Each match gives its path, line and text.',
          call: 'await layerfs.fs.grep("cart", "TAX", "/src")',
          out: '{ items: [{ path: "/src/cart.js", line: 3, text: "const TAX = 0.07;" },\n  { path: "/src/checkout.js", line: 12, text: "total * (1 + TAX)" }], hasMore: false, skipped: [] }',
        },
      ],
    },
  ],

  'fs.glob': [
    {
      title: 'Collect every file of a kind',
      steps: [
        {
          say: '** matches any number of folders, including none.',
          call: 'const page = await layerfs.fs.glob("cart", "src/**/*.js", "/", 1000, 0)',
          out: '{ items: ["/src/cart.js", "/src/routes/cart.js", "/src/server.js"], hasMore: false }',
        },
        {
          say: 'Results are pages: while hasMore is true, ask again at pagePos + items.length.',
          call: 'if (page.hasMore) {\n  await layerfs.fs.glob("cart", "src/**/*.js", "/", 1000, page.items.length)\n}',
        },
      ],
    },
  ],

  'fs.diff_files': [
    {
      title: 'One file, two refs',
      steps: [
        {
          say: 'Compare a file on main with the same file on a Branch.',
          call: 'await layerfs.fs.diff_files("main", "/src/cart.js", "cart", "/src/cart.js")',
          out: '{ kind: "Text", contentEqual: false, hunks: [{ op: "-", text: "const TAX = 0.07;" }, { op: "+", text: "const TAX = 0.08;" }] }',
        },
      ],
    },
  ],

  'fs.blame': [
    {
      title: 'Who wrote each line',
      steps: [
        {
          say: 'Each line names the Commit, and so the tool call, that last changed it.',
          call: 'await layerfs.fs.blame("cart", "/src/cart.js")',
          out: '{ lines: [\n  { n: 1, text: "import …", commit: "c1a0…", message: "Add cart" },\n  { n: 3, text: "const TAX = 0.08;", commit: "c2b1…", message: "Tax 8%" }, … ], versions: 3 }',
        },
      ],
    },
  ],

  'fs.write': [
    {
      title: 'Write, then write the same again',
      steps: [
        {
          say: 'A write creates or replaces the whole file, as one Commit.',
          call: 'await layerfs.fs.write("cart", "/src/routes/cart.js", "export default {};\\n", "Add route")',
          out: '{ kind: "Committed", branch: "cart", head: "c4d3…" }',
        },
        {
          say: 'Writing what is already there changes nothing, so no Commit is made.',
          call: 'await layerfs.fs.write("cart", "/src/routes/cart.js", "export default {};\\n")',
          out: '{ kind: "UpToDate", branch: "cart", head: "c4d3…" }',
        },
      ],
    },
  ],

  'fs.edit': [
    {
      title: 'Replace one exact match',
      steps: [
        {
          say: 'oldText must appear exactly once. The edit is one Commit.',
          call: 'await layerfs.fs.edit("cart", "/src/cart.js",\n  "const TAX = 0.07;", "const TAX = 0.08;", "Tax 8%")',
          out: '{ kind: "Committed", branch: "cart", head: "c2b1…" }',
        },
      ],
    },
    {
      title: 'No match, or more than one',
      steps: [
        {
          say: 'Text that isn\'t there is refused.',
          call: 'await layerfs.fs.edit("cart", "/src/cart.js", "const TAX = 0.07;", "…")',
          out: 'LayerFSError: NoMatch',
        },
        {
          say: 'So is text that appears more than once. Read the file again and widen oldText until it\'s unique.',
          call: 'await layerfs.fs.edit("cart", "/src/cart.js", "qty", "quantity")',
          out: 'LayerFSError: AmbiguousMatch',
        },
      ],
    },
    {
      title: 'Another agent got there first',
      steps: [
        {
          say: 'Agent A edits cart.js and lands.',
          call: 'await a.fs.edit("cart", "/src/cart.js", "price * qty", "cents(price) * qty")',
          out: '{ kind: "Committed", head: "c7a6…" }',
        },
        {
          say: 'Agent B changes the same file from an older head. Refused; nothing is committed or retried.',
          call: 'await b.fs.edit("cart", "/src/cart.js", "price * qty", "price * quantity")',
          out: 'LayerFSError: Conflict\n  detail: { conflicts: ["/src/cart.js"], head: "c7a6…" }',
        },
        {
          say: 'B reads the new head and edits again.',
          call: 'await b.fs.read("cart", "/src/cart.js")\nawait b.fs.edit("cart", "/src/cart.js",\n  "cents(price) * qty", "cents(price) * quantity")',
          out: '{ kind: "Committed", head: "c8b7…" }',
        },
      ],
    },
  ],

  'fs.apply': [
    {
      title: 'Several changes, one Commit',
      steps: [
        {
          say: 'apply runs the changes in order and publishes once.',
          call: 'await layerfs.fs.apply("cart", [\n  { op: "mkdir", path: "/src/routes" },\n  { op: "write", path: "/src/routes/cart.js", content: "export default {};\\n" },\n  { op: "mv", from: "/src/basket.js", to: "/src/legacy/basket.js" },\n], "Add the route")',
          out: '{ kind: "Committed", head: "c3c2…" }',
        },
      ],
    },
    {
      title: 'All or nothing',
      steps: [
        {
          say: 'If any change fails, none land. detail.index is the zero-based change that failed.',
          call: 'await layerfs.fs.apply("cart", [\n  { op: "write", path: "/a.txt", content: "a" },\n  { op: "rm", path: "/missing.txt" },\n])',
          out: 'LayerFSError: NoSuchPath\n  detail: { index: 1 }',
        },
      ],
    },
  ],

  'fs.rm': [
    {
      title: 'Remove, and still read the old version',
      steps: [
        {
          say: 'rm removes a file or a whole folder as one Commit.',
          call: 'await layerfs.fs.rm("cart", "/src/legacy", "Drop legacy code")',
          out: '{ kind: "Committed", head: "c5e4…" }',
        },
        {
          say: 'Older Commits still have it.',
          call: 'await layerfs.fs.read("c4d3…", "/src/legacy/basket.js")',
          out: '{ text: "…", startLine: 1, … }',
        },
      ],
    },
  ],

  'sandbox.create': [
    {
      title: 'Create a Sandbox for an agent',
      steps: [
        {
          say: 'A named container with its own daemon, for one project and one image. Extra volumes mount read-only.',
          call: 'await layerfs.sandbox.create("builder", "shop", process.env.LAYERFS_IMAGE, {\n  volumes: [{ volume: "pnpm-store", target: "/pnpm" }],\n})',
          out: '"builder"',
        },
        {
          say: 'Names are unique in the LayerFS home. Reuse the Sandbox instead of creating it again.',
          call: 'await layerfs.sandbox.create("builder", "shop", process.env.LAYERFS_IMAGE)',
          out: 'LayerFSError: Exists',
        },
      ],
    },
  ],

  'sandbox.mount': [
    {
      title: 'Mount a Branch',
      steps: [
        {
          say: 'Each mount is a new Workspace with its own path. It binds the whole tree without copying it.',
          call: 'await layerfs.sandbox.mount("builder", "cart")\nawait layerfs.sandbox.mount("builder", "search")',
          out: '"/workspaces/1"\n← "/workspaces/2"',
        },
        {
          say: 'main can\'t be mounted. Fork it and mount the fork.',
          call: 'await layerfs.sandbox.mount("builder", "main")',
          out: 'LayerFSError: NoSuchBranch',
        },
      ],
    },
  ],

  'sandbox.exec': [
    {
      title: 'Run a command',
      steps: [
        {
          say: 'The command runs with bash -c in the Workspace. Bound it with timeout: LayerFS never stops a command itself.',
          call: 'await layerfs.sandbox.exec(id, path, "timeout 110 npm test 2>&1", "Run tests")',
          out: '{ kind: "exit:0", exitCode: 0, stdout: "# pass 3 …", stderr: "", truncated: false }',
        },
        {
          say: 'A run makes no history. Commit afterwards to save what it changed.',
          call: 'await layerfs.sandbox.commit(id, path, "npm test")',
          out: '{ kind: "UpToDate", head: "c3c2…" }',
        },
      ],
    },
    {
      title: 'Big output',
      steps: [
        {
          say: 'Send long output to a file in /tmp, outside the Workspace, so it isn\'t committed.',
          call: 'await layerfs.sandbox.exec(id, path,\n  "timeout 110 npm run build >/tmp/build.log 2>&1; echo $? >/tmp/build.code")',
          out: '{ kind: "exit:0", exitCode: 0, stdout: "" }',
        },
        {
          say: 'Then read just the end of it.',
          call: 'await layerfs.sandbox.exec(id, path,\n  "cat /tmp/build.code; tail -n 60 /tmp/build.log")',
          out: '{ exitCode: 0, stdout: "0\\n… built in 4.2s" }',
        },
      ],
    },
  ],

  'sandbox.status': [
    {
      title: 'Has the Branch moved?',
      steps: [
        {
          say: 'Another agent committed to cart while this Workspace was mounted.',
          call: 'await layerfs.sandbox.status(id, path)',
          out: '{ base: "c4d3…", branchHead: "c5e4…", headMovedSinceMount: true, branch: "cart", … }',
        },
        {
          say: 'Nothing to do yet: the next Commit merges with the new head.',
        },
      ],
    },
  ],

  'sandbox.commit': [
    {
      title: 'Commit what a command changed',
      steps: [
        {
          say: 'The Commit saves the whole Workspace as it stands, including files from background processes.',
          call: 'await layerfs.sandbox.exec(id, path, "timeout 110 npm install dayjs")\nawait layerfs.sandbox.commit(id, path, "Add dayjs")',
          out: '{ kind: "Committed", head: "c4d3…", commit: { message: "Add dayjs", … } }',
        },
        {
          say: 'With nothing changed, it answers UpToDate and makes no Commit.',
          call: 'await layerfs.sandbox.commit(id, path, "Again")',
          out: '{ kind: "UpToDate", head: "c4d3…" }',
        },
      ],
    },
    {
      title: 'The head moved meanwhile',
      steps: [
        {
          say: 'Another agent committed to cart. This Commit changed other files, so it merges and lands on top.',
          call: 'await layerfs.sandbox.commit(id, path, "Tax 9%")',
          out: '{ kind: "Committed", head: "c6f5…", merged: { from: "c4d3…", head: "c5e4…" } }',
        },
      ],
    },
    {
      title: 'A conflict in a Workspace',
      steps: [
        {
          say: 'The same file changed on the new head. Nothing is published; marker blocks are written into the file.',
          call: 'await layerfs.sandbox.commit(id, path, "Rename qty")',
          out: 'LayerFSError: Conflict\n  detail: { head: "c8b7…", conflicts: [{ path: "/src/cart.js", kind: "content", … }] }',
        },
        {
          say: 'Fix the markers with ordinary commands. A Commit is refused while a complete marker block remains.',
          call: 'await layerfs.sandbox.exec(id, path, "…edit src/cart.js…")\nawait layerfs.sandbox.commit(id, path, "Rename qty")',
          out: '{ kind: "Committed", head: "c9c8…" }',
        },
      ],
    },
  ],

  'sandbox.unmount': [
    {
      title: 'Uncommitted changes',
      steps: [
        {
          say: 'Unmounting with changes not yet committed is refused, so nothing is lost by accident.',
          call: 'await layerfs.sandbox.unmount(id, path)',
          out: 'LayerFSError: Dirty\n  detail: { changed: ["/scratch.txt"] }',
        },
        {
          say: 'Commit them, or discard them on purpose.',
          call: 'await layerfs.sandbox.unmount(id, path, true)',
          out: '{ kind: "Unmounted" }',
        },
      ],
    },
  ],

  'sandbox.close': [
    {
      title: 'Close when the agent is done',
      steps: [
        {
          say: 'Close is refused while a Workspace is still mounted.',
          call: 'await layerfs.sandbox.close("builder")',
          out: 'LayerFSError: MountsActive',
        },
        {
          say: 'Unmount every Workspace, then close. The container stops and the name is free again.',
          call: 'await layerfs.sandbox.unmount("builder", "/workspaces/1")\nawait layerfs.sandbox.close("builder")',
          out: '{ kind: "Unmounted" }\n← { kind: "Closed" }',
        },
      ],
    },
  ],
};
