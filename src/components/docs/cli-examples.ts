// CLI counterparts for the paired examples in examples.ts (one entry per step).

export type CliStep = { cmd?: string; out?: string; say?: string };

export const cliExamples: Record<string, Record<string, CliStep[]>> = {
  'sdk.workflow': {
    'Store, project, Branch, merge, and publish': [
      {
        cmd: 'layerfs store create shop\nlayerfs project init shop/site "$SITE_DIR" --progress',
        out: '{"ok":true}\n{"phase":"check","done":null,"total":null}\n{"phase":"install","done":null,"total":null}\n{"phase":"record","done":null,"total":null}\n{"commit":"328cf399…"}',
      },
      {
        cmd: 'layerfs branch fork shop/site agent main\nprintf \'# notes\\n\' | layerfs file write shop/site agent /notes.md -m "add notes"\nlayerfs file edit shop/site agent /docs/a.txt --old-string two --new-string three -m "edit a"',
        out: '{"commit":"328cf399…"}\n{"commit":"12876f06…"}\n{"commit":"129313f0…"}',
      },
      {
        cmd: 'layerfs branch fork shop/site left main\nlayerfs branch fork shop/site right main\nlayerfs file edit shop/site left /docs/a.txt --old-string one --new-string uno -m "left edits a"\nprintf \'from right\\n\' | layerfs file write shop/site right /right.txt -m "right adds a file"',
        out: '{"commit":"328cf399…"}\n{"commit":"328cf399…"}\n{"commit":"12302927…"}\n{"commit":"12d58474…"}',
      },
      {
        cmd: 'layerfs branch merge shop/site left right --into merged -m "merge left and right"\nlayerfs branch publish shop/site merged',
        out: '{"commit":"12603974…"}\n{"commit":"3290100c…"}',
      },
    ],
  },
};
