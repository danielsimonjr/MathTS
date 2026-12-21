import { defineConfig } from 'tsdown';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const options = {
  format: 'esm',
  fixedExtension: false,
  dts: false,
  // The internal entry loads both bundles. Compress expressions but keep names and formatted ESM.
  minify: {
    compress: { target: 'es2022', keepNames: { function: true, class: true } },
    mangle: false,
    codegen: { removeWhitespace: false, legalComments: 'inline' },
  },
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
} as const;

const publicEntry = fileURLToPath(new URL('./src/index.ts', import.meta.url));

// Import the public entry as built. Bundling it again would duplicate constructors,
// and splitting its exports into a shared chunk would add a second export list.
// A list of strings matches the specifier as written, so it needs one pattern per folder
// depth and also catches any other folder's './index.js'. This matches the resolved path
// instead: an import is external exactly when it names src/index.ts.
function importsPublicEntry(id: string, parentId: string | undefined, isResolved: boolean) {
  const path = !isResolved && parentId && id.startsWith('.') ? resolve(dirname(parentId), id) : id;
  return path.replace(/\.js$/, '.ts') === publicEntry;
}

export default defineConfig([
  { ...options, entry: ['src/index.ts', 'src/sparse-elementwise-binary.ts'] },
  { ...options, entry: ['src/internal.ts'], deps: { neverBundle: importsPublicEntry } },
]);
