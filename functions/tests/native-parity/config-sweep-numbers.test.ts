/** Config sweep shard: the numeric-type configs (see `config-sweep.ts`). */
import { defineConfigShard } from './config-sweep.js';

defineConfigShard('config-sweep-numbers', ['BigNumber', 'Fraction', 'bigint']);
