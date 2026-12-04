import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/subpath-evaluate.ts',
    'src/matrix/dot-traversal.ts',
    'src/matrix/kron-arrays.ts',
    'src/statistics/ordered-reductions.ts',
    'src/scalar-batch-parallel.ts',
    'src/scalar-batch.worker.ts',
  ],
  format: 'esm',
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
