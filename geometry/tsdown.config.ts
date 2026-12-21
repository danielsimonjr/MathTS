import { defineConfig } from 'tsdown';
export default defineConfig({
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  // Strip output whitespace while preserving names and expressions.
  minify: { compress: false, mangle: false, codegen: { removeWhitespace: true } },
  sourcemap: true,
  entry: ['src/index.ts', 'src/internal.ts'],
  format: 'esm',
  deps: { neverBundle: ['@danielsimonjr/mathts-geometry/internal'] },
});
