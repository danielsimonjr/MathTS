import { defineConfig } from 'tsdown';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Read this package's own version at build time (Node-side) so package.json is
// never bundled into dist, and the exported VERSION can never drift from it.
const { version } = JSON.parse(
  readFileSync(fileURLToPath(new URL('./package.json', import.meta.url)), 'utf8')
) as { version: string };

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    special: 'src/special.ts',
    internal: 'src/internal.ts',
    'factory-substrate': 'src/factory-substrate/index.ts',
    'types/decimal-fields': 'src/types/decimal-fields.ts',
  },
  format: 'esm',
  // Declarations come from tsc (tsconfig.dts.json), not tsdown: rolldown-plugin-dts

  // needs TypeScript's programmatic Compiler API, absent in TS 7.0.

  dts: false,
  // Keep `.js` (the package is `type: module`); tsdown's node default is `.mjs`.
  fixedExtension: false,
  // tsup (esbuild) dropped JSDoc from the JS output; tsc already carries it into the .d.ts.
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  // Internal consumers share the public numeric constructors through ESM package exports.
  deps: { neverBundle: ['@danielsimonjr/mathts-core', '@danielsimonjr/mathts-core/internal'] },
  clean: true,
  // `type-guards/is.ts` re-exports the factory-substrate guards from
  // `type-guards/factory-type-guards.ts`, and package.json declares `sideEffects: true`.
  // Without this, Rolldown keeps that re-export edge even for `internal` and `index`,
  // which never use those guards, and they land in the shared chunk those entries load.
  // The module only declares functions and interfaces, so it has no side effects.
  plugins: [
    {
      name: 'special-scalar-scope',
      /** Load the scalar sections in one scope to preserve serialized function names. */
      load(id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/special-functions/index.ts')) return;
        const barrel = readFileSync(id, 'utf8');
        const sections = barrel.matchAll(/^export \* from '\.\/([\w-]+)\.js';/gm);
        return Array.from(sections, ([, name]) => {
          const file = join(dirname(id), name + '.ts');
          this.addWatchFile(file);
          const source = readFileSync(file, 'utf8');
          if (name === 'sin-pi-gamma') return source;
          const start = source.indexOf('// ===');
          if (start < 0 || source.slice(0, start).includes('export '))
            throw new Error('Missing scalar section in ' + file);
          return source.slice(start);
        }).join('\n');
      },
    },

    {
      name: 'factory-type-guards-side-effect-free',
      transform: {
        filter: { id: /type-guards[\\/]factory-type-guards\.ts$/ },
        /** Marks `factory-type-guards.ts` as side-effect-free so unused re-exports of it are dropped. */
        handler(code) {
          return { code, moduleSideEffects: false };
        },
      },
    },
  ],
  sourcemap: true,
  define: { __PKG_VERSION__: JSON.stringify(version) },
});
