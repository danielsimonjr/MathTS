/**
 * Registers {@link ./mocha-oracle-loader.mjs} for `node --import`.
 */

import * as moduleHooks from 'node:module';

if (moduleHooks.registerHooks) {
  const { resolve, load } = await import('./mocha-oracle-loader.mjs');
  moduleHooks.registerHooks({ resolve, load });
} else {
  // Node 22.12 still requires asynchronous hooks.
  moduleHooks.register('./mocha-oracle-loader.mjs', import.meta.url);
}
