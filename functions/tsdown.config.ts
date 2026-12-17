import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'subpath-evaluate': 'src/subpath-evaluate.ts',
    dot: 'src/matrix-functions/dot-traversal.ts',
    'factories/internal': 'src/factories/internal.ts',
    'matrix/kron-arrays': 'src/matrix-functions/kron-arrays.ts',
    'statistics/ordered-reductions': 'src/statistics/ordered-reductions.ts',
    'scalar-batch-parallel': 'src/scalar/scalar-batch-parallel.ts',
    'scalar-batch.worker': 'src/scalar/scalar-batch.worker.ts',
  },
  format: 'esm',
  fixedExtension: false,
  dts: false,
  // Worker kernels serialize functions by name. Vite needs local bindings, but
  // bundling those aliases renames the declarations. Compile the scalar sections
  // in barrel order as one scope, with the original core binding and f64 type.
  plugins: [
    {
      name: 'special-scalar-scope',
      /** Load the scalar sections in one scope to preserve serialized function names. */
      load(id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/wasm/special/scalars.ts')) return;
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
  ],
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
