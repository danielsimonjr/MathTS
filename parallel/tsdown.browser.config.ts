import { fileURLToPath } from 'node:url';
import { defineConfig } from 'tsdown';

/**
 * Browser build of the package: `dist/browser.js` and `dist/worker.browser.js`.
 *
 * The Node build keeps the vendored CommonJS runtime (`vendored-workerpool/cjs/index.js`)
 * external so CommonJS `__dirname` resolves `worker.js`. For browsers, that CommonJS tree
 * requires `worker_threads`, `os`, and `child_process`, so this build redirects the vendored
 * runtime specifier to the vendored browser bundle (`vendored-workerpool/browser-bundle.js`)
 * and inlines it with `platform: 'browser'`, leaving no Node builtin imports. `worker.browser.js`
 * is a classic (IIFE) script with no imports, because the pool starts it with `new Worker(url)`.
 * The root browser export loads `browser.js`, which resolves its private worker by URL.
 *
 * The three options below are mandatory in every package of this repository (see the
 * Package Build Details section of CLAUDE.md).
 */
const vendorBrowserBundle = fileURLToPath(
  new URL('./vendored-workerpool/browser-bundle.js', import.meta.url)
);

/**
 * Rolldown plugin for this build only:
 * 1. `resolveId` redirects the vendored CJS runtime import to the vendored browser UMD bundle.
 * 2. `transform` points the package's own worker URL at the browser worker file. Vite copies
 *    the file that `new URL('./worker.js', import.meta.url)` names as it is, so the URL must
 *    name `worker.browser.js` (which has no bare `workerpool` import).
 */
const NODE_BUILTINS_IN_VENDOR = new Set(['child_process', 'worker_threads', 'os']);
const EMPTY_NODE_BUILTIN_ID = '\0mathts-empty-node-builtin';

const browserBuildPlugin = {
  name: 'mathts-workerpool-browser',
  resolveId(source: string) {
    if (source === '../../vendored-workerpool/cjs/index.js') {
      return vendorBrowserBundle;
    }
    if (NODE_BUILTINS_IN_VENDOR.has(source)) {
      return EMPTY_NODE_BUILTIN_ID;
    }
    return null;
  },
  load(id: string) {
    if (id === EMPTY_NODE_BUILTIN_ID) {
      return 'export default {};';
    }
    return null;
  },
  transform(code: string, id: string) {
    if (!/[\\/]src[\\/]workerpool[\\/]pool\.ts$/.test(id)) return null;
    const patched = code
      .replaceAll(
        "new URL('./worker.js', import.meta.url)",
        "new URL('./worker.browser.js', import.meta.url)"
      )
      .replaceAll(
        "new URL('../dist/worker.js', import.meta.url)",
        "new URL('../dist/worker.browser.js', import.meta.url)"
      )
      .replaceAll(
        "new URL('../../dist/worker.js', import.meta.url)",
        "new URL('../../dist/worker.browser.js', import.meta.url)"
      )
      .replaceAll('mathts-parallel/dist/worker.js', 'mathts-parallel/dist/worker.browser.js');
    return { code: patched, map: null };
  },
};

/** Options of both browser builds. */
const common = {
  platform: 'browser',
  clean: false,
  dts: false,
  fixedExtension: false,
  sourcemap: true,
  plugins: [browserBuildPlugin],
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
} as const;

export default defineConfig([
  // The pool: an ES module that a bundler (or a `<script type="module">`) imports.
  { ...common, entry: { browser: 'src/index.ts' }, format: 'esm' },
  // The worker: ONE self-contained classic script (no `import`, no shared chunk). The pool
  // starts it with `new Worker(url)`, which is a classic worker, so an ES module file with
  // `import` statements fails there with "Cannot use import statement outside a module". A
  // bundler that copies the file as a URL asset also copies nothing else with it.
  {
    ...common,
    entry: { 'worker.browser': 'src/workerpool/worker.ts' },
    format: 'iife',
    // tsdown names an IIFE entry `<name>.iife.js`; the pool resolves `worker.browser.js`.
    outputOptions: { ...common.outputOptions, entryFileNames: '[name].js' },
  },
]);
