// The examples of examples.ts as layerfs commands: for each call, and each of its examples
// by title, one entry per step, in the same order. CallExample.astro shows the SDK script on
// top and plays these in the terminal below it, and refuses to build when the two stop
// lining up. `cmd` is one or more command lines (a line ending in \ or inside a heredoc
// continues the one before); `out` is what the command prints: one line of JSON on stdout,
// or the refusal's JSON on stderr followed by `exit 125`. `say` replaces the step's comment
// only where the command differs from the SDK call. A step with only `say` is narration.
// Commands follow the command table in api/how-to-use/agent.md (cli-calls.ts) on the #428
// branch at fb83195e9e, with LAYERFS_PROJECT set to shop; values are examples with
// shortened ids, as in examples.ts.

export type CliStep = { cmd?: string; out?: string; say?: string };

const W = '1:/workspaces/1';

export const cliExamples: Record<string, Record<string, CliStep[]>> = {
  'LayerFS.init': {
    'Init once, then open': [
      {
        cmd: 'layerfs init shop /work/shop',
        out: '{"kind":"Initialized","project":"shop","layer":"324a…","root":"e34e…","store":"/layerfs-store/global/store.sqlite"}',
      },
      {
        cmd: 'layerfs init shop /work/shop',
        out: '{"code":"Exists","message":"…","detail":null}\nexit 125',
      },
      {
        say: 'Every later command opens the project itself, without reading the source again.',
        cmd: 'layerfs project list_branches',
        out: '{"items":[{"name":"main","id":null,"head":null,…}],"hasMore":false,"nextPagePos":null}',
      },
    ],
  },

  'project.list_branches': {
    'Check for a Branch before forking': [
      {
        cmd: 'layerfs project list_branches --page-size 50',
        out: '{"items":[{"name":"main",…},{"name":"cart","base":"324a…","head":"c3c2…","forkedFrom":…}],"hasMore":false,…}',
      },
      {
        cmd: 'layerfs project list_branches | jq -e \'.items[] | select(.name == "search")\' >/dev/null \\\n  || layerfs branch fork search',
        out: '{"kind":"Forked","branch":"search","head":null,…}',
      },
    ],
  },

  'branch.fork': {
    'Fork from main': [
      { cmd: 'layerfs branch fork cart', out: '{"kind":"Forked","branch":"cart","base":"324a…","head":null}' },
      { cmd: 'printf \'Cart rewrite\\n\' | layerfs fs write cart /NOTES.md -m "Add notes"', out: '{"kind":"Committed","branch":"cart","head":"c1a0…",…}' },
    ],
    'Fork a fork, or any Commit': [
      { cmd: 'layerfs branch fork cart.1 cart', out: '{"kind":"Forked","branch":"cart.1","base":"324a…","head":"c3c2…"}' },
      { cmd: 'layerfs branch fork cart.retry c1a0…', out: '{"kind":"Forked","branch":"cart.retry","head":"c1a0…",…}' },
    ],
    'A name that is taken': [
      {
        cmd: 'layerfs branch fork cart\nlayerfs branch fork main',
        out: '{"code":"NameTaken","message":"…"}\nexit 125\n{"code":"ReservedName","message":"…"}\nexit 125',
      },
    ],
  },

  'branch.list_commits': {
    'Page through history': [
      {
        cmd: 'layerfs branch list_commits cart --page-size 2',
        out: '{"items":[{"id":"c3c2…","message":"Add the route",…},{"id":"c2b1…","message":"Tax 8%",…}],"hasMore":true,"nextPagePos":2}',
      },
      {
        say: 'Ask for the next page at nextPagePos.',
        cmd: 'layerfs branch list_commits cart --page-size 2 --page-pos 2',
        out: '{"items":[{"id":"c1a0…","message":"Add notes",…}],"hasMore":false,"nextPagePos":null}',
      },
    ],
  },

  'branch.diff_commits': {
    'What did the last step change?': [
      {
        cmd: 'layerfs branch list_commits cart --page-size 2 \\\n  | jq -r \'.items[] | "\\(.id) \\(.message)"\'',
        out: 'c3c2… Add the route\nc2b1… Tax 8%',
      },
      {
        cmd: 'layerfs branch diff_commits c2b1… c3c2…',
        out: '{"items":[{"path":"/src/routes/cart.js","kind":"Added",…},{"path":"/src/basket.js","kind":"Removed",…}],"hasMore":false,…}',
      },
    ],
  },

  'branch.diff_branches': {
    'List a big change by path': [
      {
        say: '--no-hunks lists paths without their contents, so a page fills with paths.',
        cmd: 'layerfs branch diff_branches main cart --page-size 200 --no-hunks',
        out: '{"items":[{"path":"/src/cart.js","kind":"Modified","hunks":null},… 200],"hasMore":true,"nextCursor":"/src/k.js"}',
      },
      {
        say: 'Pass nextCursor back as --cursor to resume after the last path, instead of re-walking the first pages.',
        cmd: 'layerfs branch diff_branches main cart --page-size 200 --no-hunks --cursor /src/k.js',
        out: '{"items":[… 37],"hasMore":false,…}',
      },
    ],
  },

  'branch.merge': {
    'A fast-forward': [
      {},
      {
        cmd: 'layerfs branch merge cart cart.1 cart.next -m "Keep cart.1"',
        out: '{"kind":"Merged","fastForward":true,"branch":"cart.next","head":"c4d3…",…}',
      },
    ],
    'Bring main in before publishing': [
      {},
      {
        cmd: 'layerfs branch merge cart main cart-release -m "Merge main"',
        out: '{"kind":"Merged","fastForward":false,"branch":"cart-release","head":"c5e4…","conflicts":[],"lww":[],…}',
      },
    ],
    'A conflict creates nothing': [
      {
        cmd: 'layerfs branch merge cart.a cart.b cart.ab',
        out: '{"code":"Conflict","message":"…","detail":{"sources":…,"mergeBase":"c3c2…","conflicts":[{"path":"/src/cart.js",…}],"lww":[]}}\nexit 125',
      },
      {
        cmd: 'layerfs fs edit cart.b /src/cart.js --old-from b.txt --new-from a.txt\nlayerfs branch merge cart.a cart.b cart.ab',
        out: '{"kind":"Committed","branch":"cart.b",…}\n{"kind":"Merged","fastForward":false,"branch":"cart.ab",…}',
      },
    ],
  },

  'branch.publish': {
    'Publish a Branch': [
      {
        cmd: 'layerfs branch publish cart-release',
        out: '{"kind":"Added","publishedLayer":{"id":"l2d0…"},"basedOn":"l1c3…","overwroteCount":0,…}',
      },
      { cmd: 'layerfs branch fork cart-2', out: '{"kind":"Forked","branch":"cart-2","base":"l2d0…","head":null}' },
    ],
    'Publishing overwrites': [
      {
        cmd: 'layerfs branch publish cart',
        out: '{"kind":"Added","overwroteCount":1,"overwrote":[{"id":"l1c3…",…}],"overwroteHasMore":false,…}',
      },
      {
        cmd: 'layerfs branch merge cart main cart-release\nlayerfs branch publish cart-release',
        out: '{"kind":"Merged",…}\n{"kind":"Added","overwroteCount":0,…}',
      },
    ],
    'Publish an earlier Commit': [
      {
        cmd: 'layerfs branch publish cart c2b1…',
        out: '{"kind":"Added","source":{"branch":"cart","commit":"c2b1…"},…}',
      },
    ],
  },

  'fs.read': {
    'Read a long file in windows': [
      {
        cmd: 'layerfs fs read cart /src/cart.js',
        out: '{"kind":"ok","text":"…","startLine":1,"endLine":2000,"truncated":true,"nextLine":2001,"size":91204,…}',
      },
      {
        cmd: 'layerfs fs read cart /src/cart.js --start-line 2001',
        out: '{"kind":"ok","text":"…","startLine":2001,"endLine":2400,"truncated":false,"nextLine":null,…}',
      },
    ],
    'A few lines, at any ref': [
      {
        say: 'Lines are 1-based and inclusive; jq -r prints just the text.',
        cmd: 'layerfs fs read c2b1… /src/cart.js --start-line 1 --end-line 5 | jq -r .text',
        out: 'import …\n…',
      },
    ],
    'Not a text file': [
      { cmd: 'layerfs fs read cart /public/logo.png', out: '{"code":"Binary","message":"…"}\nexit 125' },
    ],
  },

  'fs.grep': {
    'Find every use of a name': [
      {
        cmd: 'layerfs fs grep cart TAX /src',
        out: '{"items":[{"path":"/src/cart.js","line":3,"text":"const TAX = 0.07;"},{"path":"/src/checkout.js","line":12,"text":"total * (1 + TAX)"}],"hasMore":false,"skipped":[]}',
      },
    ],
  },

  'fs.glob': {
    'Collect every file of a kind': [
      {
        say: '** matches any number of folders, including none. Quote the pattern so the shell leaves it alone.',
        cmd: 'layerfs fs glob cart \'src/**/*.js\' / --page-size 1000',
        out: '{"items":["/src/cart.js","/src/routes/cart.js","/src/server.js"],"hasMore":false,"nextPagePos":null}',
      },
      {
        say: 'While hasMore is true, ask again at nextPagePos.',
        cmd: 'layerfs fs glob cart \'src/**/*.js\' / --page-size 1000 --page-pos 1000',
      },
    ],
  },

  'fs.diff_files': {
    'One file, two refs': [
      {
        cmd: 'layerfs fs diff_files main /src/cart.js cart /src/cart.js',
        out: '{"kind":"Text","contentEqual":false,"hunks":[{"op":"-","text":"const TAX = 0.07;"},{"op":"+","text":"const TAX = 0.08;"}],…}',
      },
    ],
  },

  'fs.blame': {
    'Who wrote each line': [
      {
        cmd: 'layerfs fs blame cart /src/cart.js --text',
        out: 'lines:\n  n: 1  text: import …  commit: c1a0…  message: Add cart\n  n: 3  text: const TAX = 0.08;  commit: c2b1…  message: Tax 8%\n  …\nversions: 3',
        say: 'Each line names the Commit, and so the tool call, that last changed it. --text prints it for reading.',
      },
    ],
  },

  'fs.write': {
    'Write, then write the same again': [
      {
        say: 'A write takes the file from stdin and replaces the whole file, as one Commit.',
        cmd: 'printf \'export default {};\\n\' | layerfs fs write cart /src/routes/cart.js -m "Add route"',
        out: '{"kind":"Committed","branch":"cart","head":"c4d3…",…}',
      },
      {
        cmd: 'printf \'export default {};\\n\' | layerfs fs write cart /src/routes/cart.js',
        out: '{"kind":"UpToDate","branch":"cart","head":"c4d3…",…}',
      },
    ],
  },

  'fs.edit': {
    'Replace one exact match': [
      {
        say: '--old must appear exactly once. The edit is one Commit.',
        cmd: 'layerfs fs edit cart /src/cart.js \\\n  --old "const TAX = 0.07;" --new "const TAX = 0.08;" -m "Tax 8%"',
        out: '{"kind":"Committed","branch":"cart","head":"c2b1…",…}',
      },
    ],
    'No match, or more than one': [
      {
        cmd: 'layerfs fs edit cart /src/cart.js --old "const TAX = 0.07;" --new "…"',
        out: '{"code":"NoMatch","message":"…"}\nexit 125',
      },
      {
        say: 'So is text that appears more than once. Read the file again and widen --old until it\'s unique.',
        cmd: 'layerfs fs edit cart /src/cart.js --old qty --new quantity',
        out: '{"code":"AmbiguousMatch","message":"…"}\nexit 125',
      },
    ],
    'Another agent got there first': [
      {
        cmd: 'layerfs fs edit cart /src/cart.js --old "price * qty" --new "cents(price) * qty"   # agent A',
        out: '{"kind":"Committed","head":"c7a6…",…}',
      },
      {
        cmd: 'layerfs fs edit cart /src/cart.js --old "price * qty" --new "price * quantity"     # agent B',
        out: '{"code":"Conflict","message":"…","detail":{"conflicts":["/src/cart.js"],"head":"c7a6…"}}\nexit 125',
      },
      {
        cmd: 'layerfs fs read cart /src/cart.js > /tmp/cart.json                                 # agent B\nlayerfs fs edit cart /src/cart.js \\\n  --old "cents(price) * qty" --new "cents(price) * quantity"',
        out: '{"kind":"Committed","head":"c8b7…",…}',
      },
    ],
  },

  'fs.apply': {
    'Several changes, one Commit': [
      {
        say: 'apply reads its changes as JSON from stdin, runs them in order and publishes once.',
        cmd: 'layerfs fs apply cart -m "Add the route" <<\'EOF\'\n[{ "op": "mkdir", "path": "/src/routes" },\n { "op": "write", "path": "/src/routes/cart.js", "content": "export default {};\\n" },\n { "op": "mv", "from": "/src/basket.js", "to": "/src/legacy/basket.js" }]\nEOF',
        out: '{"kind":"Committed","head":"c3c2…",…}',
      },
    ],
    'All or nothing': [
      {
        cmd: 'echo \'[{"op":"write","path":"/a.txt","content":"a"},{"op":"rm","path":"/missing.txt"}]\' \\\n  | layerfs fs apply cart',
        out: '{"code":"NoSuchPath","message":"…","detail":{"index":1}}\nexit 125',
      },
    ],
  },

  'fs.rm': {
    'Remove, and still read the old version': [
      { cmd: 'layerfs fs rm cart /src/legacy -m "Drop legacy code"', out: '{"kind":"Committed","head":"c5e4…",…}' },
      { cmd: 'layerfs fs read c4d3… /src/legacy/basket.js', out: '{"kind":"ok","text":"…","startLine":1,…}' },
    ],
  },

  'workspace.mount': {
    'Mount a Branch': [
      {
        say: 'Each mount is a new Workspace in the Sandbox it names, printed with its handle as ws.',
        cmd: 'layerfs workspace mount 1 cart\nlayerfs workspace mount 1 search',
        out: '{"sandbox":"1","path":"/workspaces/1","image":"sha256:…","ws":"1:/workspaces/1"}\n{"sandbox":"1","path":"/workspaces/2","image":"sha256:…","ws":"1:/workspaces/2"}',
      },
      { cmd: 'layerfs workspace mount 1 main', out: '{"code":"NoSuchBranch","message":"…"}\nexit 125' },
      {
        cmd: 'layerfs workspace mount 3 cart\nlayerfs sandbox create\nlayerfs workspace mount 3 cart',
        out: '{"code":"NoSuchSandbox","message":"… create one with sandbox.create() …"}\nexit 125\n{"sandbox":"3","image":"sha256:…"}\n{"sandbox":"3","path":"/workspaces/1","image":"sha256:…","ws":"3:/workspaces/1"}',
      },
    ],
  },

  'workspace.exec': {
    'Run a command': [
      {
        cmd: `layerfs workspace exec ${W} "timeout 110 npm test 2>&1" -m "Run tests"`,
        out: '{"kind":"exit:0","exitCode":0,"stdout":"# pass 3 …","stderr":"","truncated":false,"message":"Run tests"}',
      },
      { cmd: `layerfs workspace commit ${W} -m "npm test"`, out: '{"kind":"UpToDate","head":"c3c2…",…}' },
    ],
    'Long output': [
      {
        cmd: `layerfs workspace exec ${W} \\\n  "timeout 110 npm run build >/tmp/build.log 2>&1; echo $? >/tmp/build.code"`,
        out: '{"kind":"exit:0","exitCode":0,"stdout":"",…}',
      },
      {
        say: 'Then read just the end of it. --stream prints the output itself and exits with the command\'s code.',
        cmd: `layerfs workspace exec ${W} "cat /tmp/build.code; tail -n 60 /tmp/build.log" --stream`,
        out: '0\n… built in 4.2s',
      },
    ],
  },

  'workspace.commit': {
    'Commit what a command changed': [
      {
        cmd: `layerfs workspace exec ${W} "timeout 110 npm install dayjs" --stream\nlayerfs workspace commit ${W} -m "Add dayjs"`,
        out: 'added 1 package …\n{"kind":"Committed","head":"c4d3…","commit":{"message":"Add dayjs",…},…}',
      },
      { cmd: `layerfs workspace commit ${W} -m "Again"`, out: '{"kind":"UpToDate","head":"c4d3…",…}' },
    ],
    'The head moved meanwhile': [
      {
        cmd: `layerfs workspace commit ${W} -m "Tax 9%"`,
        out: '{"kind":"Committed","head":"c6f5…","merged":{"from":"c4d3…","head":"c5e4…"},…}',
      },
    ],
    'A conflict in a Workspace': [
      {
        cmd: `layerfs workspace commit ${W} -m "Rename qty"`,
        out: '{"code":"Conflict","message":"…","detail":{"head":"c8b7…","conflicts":[{"path":"/src/cart.js","kind":"content",…}]}}\nexit 125',
      },
      {
        cmd: `layerfs workspace exec ${W} "…edit src/cart.js…"\nlayerfs workspace commit ${W} -m "Rename qty"`,
        out: '{"kind":"exit:0",…}\n{"kind":"Committed","head":"c9c8…",…}',
      },
    ],
  },

  'workspace.unmount': {
    'Uncommitted changes': [
      {
        cmd: `layerfs workspace unmount ${W}`,
        out: '{"code":"Dirty","message":"…","detail":{"changed":["/scratch.txt"]}}\nexit 125',
      },
      { cmd: `layerfs workspace unmount ${W} --discard`, out: '{"kind":"Unmounted"}' },
    ],
  },

  'sandbox.close': {
    'Close your own Sandbox': [
      {
        cmd: 'layerfs sandbox close 2',
        out: '{"code":"MountsActive","message":"…","detail":{"workspaces":[{"sandbox":"2","path":"/workspaces/1"}]}}\nexit 125',
      },
      {
        cmd: 'layerfs workspace unmount 2:/workspaces/1\nlayerfs sandbox close 2',
        out: '{"kind":"Unmounted"}\n{"kind":"Closed","sandbox":"2"}',
      },
    ],
  },
};
