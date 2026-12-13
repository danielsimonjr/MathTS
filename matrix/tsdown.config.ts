import { defineConfig } from 'tsdown';

const options = {
  format: 'esm',
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
} as const;

export default defineConfig([
  { ...options, entry: ['src/index.ts', 'src/sparse-elementwise-binary.ts'] },
  // Import the public entry as built. Bundling it again would duplicate constructors,
  // and splitting its exports into a shared chunk would add a second export list.
  { ...options, entry: ['src/internal.ts'], deps: { neverBundle: ['./index.js', '../index.js'] } },
]);
