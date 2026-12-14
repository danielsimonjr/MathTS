/**
 * Registers {@link ./unit-oracle-loader.mjs} for `node --import`.
 */

import { register } from 'node:module';

register('./unit-oracle-loader.mjs', import.meta.url);
