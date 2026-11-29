/**
 * Registers {@link ./mathjs-unit-oracle-loader.mjs} for `node --import`.
 */

import { register } from 'node:module';

register('./mathjs-unit-oracle-loader.mjs', import.meta.url);
