// Paired Node (@layerfs/node) examples for the SDK reference, matching cli-examples.ts.
// Conflict demonstrations live in conflict-demos.ts and reuse the Step / Example types.

export type Step = { say: string; call?: string; out?: string };
export type Example = { title: string; steps: Step[] };

export const opExamples: Record<string, Example[]> = {
  'sdk.workflow': [
    {
      title: 'Store, project, Branch, merge, and publish',
      steps: [
        {
          say: 'Create a SQLite Store on the host machine and import a project folder.',
          call: 'const lfs = client({ root });\nawait lfs.store.create("shop");\nawait lfs.project.init("shop/site", folder);',
          out: '{ commit: "328cf399…" }',
        },
        {
          say: 'Fork a Branch from main, write and edit files (one Commit per call).',
          call: 'await lfs.branch.fork("shop/site", "agent", "main");\nawait lfs.file.write("shop/site", "agent", "/notes.md", "# notes\\n", { message: "add notes" });\nawait lfs.file.edit("shop/site", "agent", "/docs/a.txt", { old_string: "two", new_string: "three", message: "edit a" });',
          out: '{ commit: "129313f0…" }',
        },
        {
          say: 'Fork two independent Branches from main and make non-conflicting changes on each.',
          call: 'await lfs.branch.fork("shop/site", "left", "main");\nawait lfs.branch.fork("shop/site", "right", "main");\nawait lfs.file.edit("shop/site", "left", "/docs/a.txt", { old_string: "one", new_string: "uno", message: "left edits a" });\nawait lfs.file.write("shop/site", "right", "/right.txt", "from right\\n", { message: "right adds a file" });',
          out: '{ commit: "12d58474…" }',
        },
        {
          say: 'Merge the two Branches into a new Branch and publish to main.',
          call: 'await lfs.branch.merge("shop/site", "left", "right", { into: "merged", message: "merge left and right" });\nawait lfs.branch.publish("shop/site", "merged");',
          out: '{ commit: "3290100c…" }',
        },
      ],
    },
  ],
};
