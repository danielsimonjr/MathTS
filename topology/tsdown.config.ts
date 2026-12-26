import { defineConfig } from 'tsdown';
export default defineConfig({
  fixedExtension: false,
  dts: false,
  minify: {
    compress: { target: 'es2022', keepNames: { function: true, class: true } },
    mangle: false,
    codegen: { removeWhitespace: false, legalComments: 'inline' },
  },
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
  entry: ['src/index.ts'],
  format: 'esm',
});
