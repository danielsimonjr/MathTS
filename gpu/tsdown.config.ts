import { defineConfig } from 'tsdown';

// Keep dispatch separate so foundation-only callers do not load the kernels.
// Kept out of package.json scripts so the published package.json stays within its size budget.
export default defineConfig({
  entry: {
    internal: 'src/internal.ts',
    index: 'src/index.ts',
    'webgl/index': 'src/webgl/index.ts',
  },
  format: 'esm',
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
