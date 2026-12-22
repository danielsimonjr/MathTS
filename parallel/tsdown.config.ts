import { defineConfig } from 'tsdown';

/**
 * Node build of `@danielsimonjr/mathts-parallel`.
 *
 * Two entries: the package index (`dist/index.js`) and the pool worker script
 * (`src/workerpool/worker.ts`). The worker is named `worker`, so it is emitted as
 * `dist/worker.js`, the sibling file that `resolveDefaultWorkerScript()` looks for
 * next to `dist/index.js` (a positional `src/workerpool/worker.ts` entry would keep
 * its folder and land in `dist/workerpool/worker.js`).
 *
 * A config file replaces the `package.json` `tsdown` block, so this file repeats the
 * three options that are mandatory in every package of this repository (see the
 * Package Build Details section of CLAUDE.md): `fixedExtension: false`, `dts: false`
 * and the `outputOptions.comments` setting. Keep them in sync with `package.json`.
 */
const vendorWorkerpoolNodePlugin = {
  name: 'mathts-vendor-workerpool-node',
  resolveId(source: string) {
    if (source === '../../vendored-workerpool/cjs/index.js') {
      return { id: '../vendored-workerpool/cjs/index.js', external: true };
    }
    return null;
  },
};

export default defineConfig({
  entry: { index: 'src/index.ts', worker: 'src/workerpool/worker.ts' },
  format: 'esm',
  fixedExtension: false,
  dts: false,
  sourcemap: true,
  plugins: [vendorWorkerpoolNodePlugin],
  outputOptions: {
    comments: {
      legal: true,
      annotation: true,
      jsdoc: false,
    },
  },
});
