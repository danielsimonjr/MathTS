import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import entries from './entries.json' with { type: 'json' };

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../workbook/src');
const documents = ['document/mdz.ts', 'document/mdz-zip.ts', 'document/update-source.ts'].map(
  (name) => resolve(source, name)
);

/** Scope host adapters to their exact importers. Unexpected Node APIs still fail the build. */
export function browserFilesPlugin() {
  return {
    name: 'workbook-browser-files',
    setup(build) {
      const codec = resolve(here, entries.adapters.codec);
      build.onLoad({ filter: /[/\\](mdz|mdz-zip|update-source)\.ts$/ }, async ({ path }) => {
        if (!documents.includes(path)) return;
        return {
          contents:
            'import { Buffer } from ' +
            JSON.stringify(codec) +
            ';\n' +
            (await readFile(path, 'utf8')),
          loader: 'ts',
        };
      });
      build.onResolve({ filter: /^node:(crypto|util|zlib)$/ }, ({ importer }) => {
        if (documents.includes(importer)) return { path: codec };
      });
      build.onResolve({ filter: /^node:module$/ }, ({ importer }) => {
        if (importer === resolve(source, 'render/svg.ts'))
          return { path: resolve(here, entries.adapters.plot) };
      });
      // The CLI helpers also import filesystem operations. Its renderer only needs errMessage.
      build.onResolve({ filter: /^\.\/helpers\.js$/ }, ({ importer }) => {
        if (importer === resolve(source, 'cli/render.ts'))
          return { path: resolve(here, entries.adapters.plot) };
      });
    },
  };
}
