import { defineConfig } from 'tsdown';

// Two entries: the WebGPU foundation (`.`) and the WebGL2 fallback tier (`./webgl`).
// Kept out of package.json scripts so the published package.json stays within its size budget.
export default defineConfig({
  entry: { index: 'src/index.ts', 'webgl/index': 'src/webgl/index.ts' },
  format: 'esm',
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
