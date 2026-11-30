/** Config sweep shard: predictable, matrix, tolerances and precision (see `config-sweep.ts`). */
import { defineConfigShard } from './config-sweep.js';

defineConfigShard('config-sweep-other', [
  'predictable',
  'matrix:Array',
  'tolerance',
  'precision:20',
]);
