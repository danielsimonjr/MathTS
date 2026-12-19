/**
 * Registers {@link ./mocha-oracle-loader.mjs} for `node --import`.
 */

import * as moduleHooks from 'node:module';

if (moduleHooks.registerHooks) {
  const { resolve, load } = await import('./mocha-oracle-loader.mjs');
  moduleHooks.registerHooks({ resolve, load });
} else {
  // Node 22.12 through 22.14 only support asynchronous hooks.
  moduleHooks.register('./mocha-oracle-loader.mjs', import.meta.url);
}
