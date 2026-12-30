import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import entries from './entries.json' with { type: 'json' };

const web = dirname(fileURLToPath(import.meta.url));
const source = resolve(web, '../../workbook/src');

/**
 * The desktop workbook barrel also exports filesystem and CLI APIs. Only the
 * computation and graph modules are needed inside the browser workers.
 */
export function browserRuntimePlugin() {
  return {
    name: 'workbench-runtime',
    setup(build) {
      build.onResolve({ filter: /^@danielsimonjr\/mathts-workbook$/ }, ({ importer }) => {
        if (importer === resolve(web, '../graph-source.mts'))
          return { path: resolve(source, 'document/graph.ts') };
        if (importer === resolve(web, '../calculation.mts')) {
          return { path: 'calculation', namespace: 'workbook-runtime' };
        }
      });
      build.onLoad({ filter: /^calculation$/, namespace: 'workbook-runtime' }, () => ({
        resolveDir: source,
        contents: [
          "export { buildDependencyGraph, getAncestors } from './document/graph.ts';",
          "export { configureBackend, getBackendDiagnostics } from './execution/backend.ts';",
          "export { createExecutor } from './execution/executor.ts';",
          "export { formatResult } from './render/formatter.ts';",
        ].join('\n'),
      }));
      build.onResolve({ filter: /^\.\/lazy-functions\.js$/ }, ({ importer }) => {
        if (dirname(importer) === resolve(source, 'execution'))
          return { path: resolve(web, entries.adapters.functions) };
      });
    },
  };
}
