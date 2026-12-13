import { defineConfig } from 'tsdown';
export default defineConfig({
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
  entry: ['src/index.ts', 'src/internal.ts'],
  format: 'esm',
  deps: { neverBundle: ['@danielsimonjr/mathts-trigonometry/internal'] },
});
