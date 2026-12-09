// The four conflict demonstrations on the Concepts page (Merge and conflicts): a Commit
// conflict and a Branch merge conflict, each resolved by updating the files or by a /.lww
// rule. Each is a terminal session (Example.astro) whose numbered calls drive its scene
// (ConflictScenes.astro). Fields follow the 2.0 SDK (v2.0.0-rc.2) and the merge contract
// (docs/architecture/core/compare-and-merge/merge.md); ids are shortened and illustrative.
import type { Example } from './examples';

export type ConflictCase = 'commit-edit' | 'commit-lww' | 'merge-edit' | 'merge-lww';

export const conflictDemos: Record<ConflictCase, Example> = {
  'commit-edit': {
    title: 'B fixes the markers and commits again',
    steps: [
      {
        say: 'A and B both mounted shop/web cart at C1 and changed the same line of src/cart.js. A committed first, as C2.',
      },
      {
        say: 'B commits. Nothing is published; the merge, with a marker block, is written into its Workspace, which now follows C2.',
        call: 'await layerfs.workspace.commit("tests:b", { message: "Rename qty" })',
        out: 'LayerFSError: Conflict\n  commit: "c2…", conflicts: ["/src/cart.js"]',
      },
      {
        say: 'The markers are in the file, for any command to read.',
        call: 'await layerfs.workspace.exec("tests:b", "cat src/cart.js")',
        out: '<<<<<<< workspace\nconst total = price * quantity;\n=======\nconst total = cents(price) * qty;\n>>>>>>> cart@c2…',
      },
      {
        say: 'B writes the line both changes wanted, with an ordinary command.',
        call: 'await layerfs.workspace.exec("tests:b",\n  "echo \'const total = cents(price) * quantity;\' > src/cart.js")',
        out: '{ exit_code: 0 }',
      },
      {
        say: 'No marker block is left, so the Commit lands on C2.',
        call: 'await layerfs.workspace.commit("tests:b", { message: "Rename qty" })',
        out: '{ commit: "c3…", merged: true }',
      },
    ],
  },

  'commit-lww': {
    title: 'A rule lets the newer build win',
    steps: [
      {
        say: 'Both agents rebuild, so both Commits will change dist/app.js. Name it in cart\'s /.lww first.',
        call: 'await layerfs.file.write("shop/web", "cart", "/.lww", "dist/\\n",\n  { message: "Build output: newest wins" })',
        out: '{ commit: "c2…" }',
      },
      {
        say: 'A builds at 10:02 and commits first.',
        call: 'await layerfs.workspace.exec("tests:a", "npm run build")\nawait layerfs.workspace.commit("tests:a", { message: "Build" })',
        out: '{ commit: "c3…" }',
      },
      {
        say: 'B built at 10:05. Its Commit meets C3, reads cart\'s /.lww rules, and the newer file wins with no conflict.',
        call: 'await layerfs.workspace.commit("tests:b", { message: "Build" })',
        out: '{ commit: "c4…", merged: true, overwritten: ["/dist/app.js"] }',
      },
    ],
  },

  'merge-edit': {
    title: 'Make both sides agree, then merge again',
    steps: [
      {
        say: 'cart.a and cart.b both forked from C1 and changed the same line of src/cart.js.',
        call: 'await layerfs.branch.merge("shop/web", "cart.a", "cart.b",\n  { into: "cart.ab" })',
        out: 'LayerFSError: Conflict\n  commit: "a2…", conflicts: ["/src/cart.js"]',
      },
      {
        say: 'Nothing was created. Compare the two versions.',
        call: 'await layerfs.commit.diff("shop/web", "cart.b",\n  { from: "cart.a", path: "/src/cart.js", with: ["patch"] })',
        out: '{ items: [{ path: "/src/cart.js", change: "modified", hunks: [\n  { op: "-", text: "const total = cents(price) * qty;" },\n  { op: "+", text: "const total = price * quantity;" }] }] }',
      },
      {
        say: 'Write the line both wanted on each side, so the two agree.',
        call: 'await layerfs.file.edit("shop/web", "cart.a", "/src/cart.js",\n  { old_string: "* qty;", new_string: "* quantity;" })\nawait layerfs.file.edit("shop/web", "cart.b", "/src/cart.js",\n  { old_string: "price *", new_string: "cents(price) *" })',
        out: '{ commit: "a3…" }\n{ commit: "b3…" }',
      },
      {
        say: 'Merge again: the sides now hold the same line, so it merges clean, one Commit with two parents.',
        call: 'await layerfs.branch.merge("shop/web", "cart.a", "cart.b",\n  { into: "cart.ab" })',
        out: '{ commit: "m4…" }',
      },
    ],
  },

  'merge-lww': {
    title: 'Add a rule to the first Branch, then merge again',
    steps: [
      {
        say: 'Both Branches rebuilt, so dist/app.js differs on each side.',
        call: 'await layerfs.branch.merge("shop/web", "cart.a", "cart.b",\n  { into: "cart.ab" })',
        out: 'LayerFSError: Conflict\n  commit: "a2…", conflicts: ["/dist/app.js"]',
      },
      {
        say: 'branch.merge reads the first Branch\'s rules, so name dist/ in cart.a\'s /.lww.',
        call: 'await layerfs.file.write("shop/web", "cart.a", "/.lww", "dist/\\n",\n  { message: "Build output: newest wins" })',
        out: '{ commit: "a3…" }',
      },
      {
        say: 'Merge again: cart.b built later, so its dist/app.js is kept.',
        call: 'await layerfs.branch.merge("shop/web", "cart.a", "cart.b",\n  { into: "cart.ab" })',
        out: '{ commit: "m4…", overwritten: ["/dist/app.js"] }',
      },
      {
        say: 'The older build is dropped, not merged. Rebuild on cart.ab if dist/ should reflect both sides.',
      },
    ],
  },
};
