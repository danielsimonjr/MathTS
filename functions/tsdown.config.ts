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
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
