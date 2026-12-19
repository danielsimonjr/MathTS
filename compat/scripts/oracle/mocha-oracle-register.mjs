/**
 * Registers {@link ./mocha-oracle-loader.mjs} for `node --import`.
 */

import { register } from 'node:module';

register('./mocha-oracle-loader.mjs', import.meta.url);
