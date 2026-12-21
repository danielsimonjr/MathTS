import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/internal.ts', 'src/native.ts', 'src/analysis.ts'],
  format: 'esm',
  dts: false,
  fixedExtension: false,
  // Keep the facade and compat entry on the same kernel instances as the host.
  deps: {
    neverBundle: [
      '@danielsimonjr/mathts-statistics/kernels',
      '@danielsimonjr/mathts-statistics/internal/analysis',
    ],
  },
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
