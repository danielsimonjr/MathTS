/**
 * Internal runtime boundary for the vendored `@danielsimonjr/workerpool@10.2.2` library.
 *
 * - Node builds (`tsdown.config.ts`) keep `../../vendored-workerpool/cjs/index.js` external
 *   (rewritten to `./vendored-workerpool/cjs/index.js` inside `dist/`) so CommonJS `__dirname`
 *   resolves `dist/vendored-workerpool/cjs/worker.js` verbatim in Node and Bun.
 * - Browser builds (`tsdown.browser.config.ts`) redirect this specifier to
 *   `vendored-workerpool/browser-bundle.js` and inline it with no Node builtins.
 * - Browser tests (`vitest.config.browser.ts`) alias this specifier to
 *   `workerpool-browser-shim.ts`.
 *
 * @internal
 */
import { pool, Transfer, worker } from '../../vendored-workerpool/cjs/index.js';

export { pool, Transfer, worker };
