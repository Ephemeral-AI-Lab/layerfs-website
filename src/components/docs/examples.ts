// The example types: one terminal session of steps. Conflict demonstrations (conflict-demos.ts)
// and the CLI reference's console blocks (sdk-calls.ts) use them.

export type Step = { say: string; call?: string; out?: string };
export type Example = { title: string; steps: Step[] };
