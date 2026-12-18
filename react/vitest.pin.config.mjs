import { readFileSync } from 'node:fs';

const wasmPlugin = {
  name: 'convex-wasm-fixture',
  enforce: 'pre',
  load(id) {
    if (!id.endsWith('.wasm')) return;
    const bytes = readFileSync(id).toString('base64');
    return 'export default new WebAssembly.Module(Buffer.from(' + JSON.stringify(bytes) + ', "base64"));';
  },
};
export default {
  plugins: [wasmPlugin],
  ssr: { noExternal: ['password-hash-wasm'] },
  test: { server: { deps: { inline: ['password-hash-wasm'] } },
    include: ['tests/portablePin.convex.test.ts', 'tests/playHistory.convex.test.ts', 'tests/cupilupiImport.convex.test.ts', 'tests/cupilupiFamily.convex.test.ts', 'tests/cupilupiTransport.test.ts', 'tests/cupilupiChildGameStore.test.ts', 'tests/cupilupiPreschoolProgress.test.ts', 'tests/cupilupiResetMail.test.ts', 'tests/cupilupiActivationMail.test.ts'], pool: 'forks', maxWorkers: 1, minWorkers: 1, testTimeout: 20000 }
};
