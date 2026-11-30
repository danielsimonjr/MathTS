import { defineShard } from './signatures.js';

// One third of the mathjs typed functions (see signatures.ts); the shards run in parallel.
defineShard(0);
