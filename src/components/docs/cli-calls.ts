// CLI usage signatures derived from sdk-data.ts (v2.0.0-rc.2).
import { SDK_CALLS } from './sdk-data';

export const cliForms: Record<string, string> = Object.fromEntries(
  SDK_CALLS.map((c) => [c.name, c.signatures.cli]),
);
