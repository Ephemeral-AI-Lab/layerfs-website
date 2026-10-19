// The four conflict demonstrations on the Concepts page (Merge and conflicts): a Commit
// conflict and a Branch merge conflict, each resolved by updating the files or by a /.lww
// rule. Each is a terminal session (Example.astro) whose numbered calls drive its scene
// (ConflictScenes.astro). Fields follow the SDK and the merge contract
// (core/docs/architecture/81-compare-and-merge.md); ids are shortened and illustrative.
import type { Example } from './examples';

export type ConflictCase = 'commit-edit' | 'commit-lww' | 'merge-edit' | 'merge-lww';

export const conflictDemos: Record<ConflictCase, Example> = {
  'commit-edit': {
    title: 'B fixes the markers and commits again',
    steps: [
      {
        say: 'A and B both mounted cart at C1 and changed the same line of src/cart.js. A committed first, as C2.',
      },
      {
        say: 'B commits. Nothing is published; the merge, with a marker block, is written into its Workspace, which now follows C2.',
        call: 'await layerfs.sandbox.commit(box, ws, "Rename qty")',
        out: 'LayerFSError: Conflict\n  detail: { head: "c2…", conflicts: [{ path: "/src/cart.js", kind: "content", blocks: 1 }] }',
      },
      {
        say: 'The markers are in the file, for any command to read.',
        call: 'await layerfs.sandbox.exec(box, ws, "cat src/cart.js")',
        out: '<<<<<<< workspace\nconst total = price * quantity;\n=======\nconst total = cents(price) * qty;\n>>>>>>> cart@c2…',
      },
      {
        say: 'B writes the line both changes wanted, with an ordinary command.',
        call: 'await layerfs.sandbox.exec(box, ws,\n  "echo \'const total = cents(price) * quantity;\' > src/cart.js")',
        out: '{ kind: "exit:0", exitCode: 0, stdout: "", stderr: "" }',
      },
      {
        say: 'No marker block is left, so the Commit lands on C2.',
        call: 'await layerfs.sandbox.commit(box, ws, "Rename qty")',
        out: '{ kind: "Committed", head: "c3…", commit: { parent: "c2…", message: "Rename qty" } }',
      },
    ],
  },

  'commit-lww': {
    title: 'A rule lets the newer build win',
    steps: [
      {
        say: 'Both agents rebuild, so both Commits will change dist/app.js. Name it in cart\'s /.lww first.',
        call: 'await layerfs.fs.write("cart", "/.lww", "dist/\\n", "Build output: newest wins")',
        out: '{ kind: "Committed", head: "c2…" }',
      },
      {
        say: 'A builds at 10:02 and commits first.',
        call: 'await layerfs.sandbox.exec(boxA, wsA, "npm run build")\nawait layerfs.sandbox.commit(boxA, wsA, "Build")',
        out: '{ kind: "Committed", head: "c3…" }',
      },
      {
        say: 'B built at 10:05. Its Commit meets C3, reads the head\'s rules, and the newer file wins with no conflict.',
        call: 'await layerfs.sandbox.commit(boxB, wsB, "Build")',
        out: '{ kind: "Committed", head: "c4…", commit: { mergedFrom: "c3…",\n  lww: [{ path: "/dist/app.js", kept: "ours", deleted: false, rule: "dist/" }] } }',
      },
    ],
  },

  'merge-edit': {
    title: 'Make both sides agree, then merge again',
    steps: [
      {
        say: 'cart.a and cart.b both forked from C1 and changed the same line of src/cart.js.',
        call: 'await layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
        out: 'LayerFSError: Conflict\n  detail: { mergeBase: "c1…", conflicts: [{ path: "/src/cart.js", kind: "content", blocks: 1 }] }',
      },
      {
        say: 'Nothing was created. Compare the two versions.',
        call: 'await layerfs.fs.diff_files("cart.a", "/src/cart.js", "cart.b", "/src/cart.js")',
        out: '{ kind: "Text", contentEqual: false, hunks: [\n  { op: "-", text: "const total = cents(price) * qty;" },\n  { op: "+", text: "const total = price * quantity;" }] }',
      },
      {
        say: 'Write the line both wanted on each side, so the two agree.',
        call: 'await layerfs.fs.edit("cart.a", "/src/cart.js", "* qty;", "* quantity;")\nawait layerfs.fs.edit("cart.b", "/src/cart.js", "price *", "cents(price) *")',
        out: '{ kind: "Committed", head: "a3…" }\n{ kind: "Committed", head: "b3…" }',
      },
      {
        say: 'Merge again: the sides now hold the same line, so it merges clean, one Commit with two parents.',
        call: 'await layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
        out: '{ kind: "Merged", fastForward: false, branch: "cart.ab", head: "m4…", conflicts: [], lww: [] }',
      },
    ],
  },

  'merge-lww': {
    title: 'Add a rule to a, then merge again',
    steps: [
      {
        say: 'Both Branches rebuilt, so dist/app.js differs on each side.',
        call: 'await layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
        out: 'LayerFSError: Conflict\n  detail: { mergeBase: "c1…", conflicts: [{ path: "/dist/app.js", kind: "content", blocks: 3 }] }',
      },
      {
        say: 'A Branch merge reads a\'s rules, so name dist/ in cart.a\'s /.lww.',
        call: 'await layerfs.fs.write("cart.a", "/.lww", "dist/\\n", "Build output: newest wins")',
        out: '{ kind: "Committed", head: "a3…" }',
      },
      {
        say: 'Merge again: cart.b built later, so its dist/app.js is kept.',
        call: 'await layerfs.branch.merge("cart.a", "cart.b", "cart.ab")',
        out: '{ kind: "Merged", branch: "cart.ab", head: "m4…", conflicts: [],\n  lww: [{ path: "/dist/app.js", kept: "theirs", deleted: false, rule: "dist/" }] }',
      },
      {
        say: 'The older build is dropped, not merged. Rebuild on cart.ab if dist/ should reflect both sides.',
      },
    ],
  },
};
