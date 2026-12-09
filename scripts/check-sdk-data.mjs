// Run build-time parsing and integrity assertions for src/components/docs/sdk-data.ts.
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});
try {
  const { sdkData } = await server.ssrLoadModule('/src/components/docs/sdk-data.ts');
  console.log(`sdk-data: ${sdkData.familyCount} families, ${sdkData.totalCalls} calls (${sdkData.source.ref})`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await server.close();
}
