import { factory_cumsum, factory_createUnit } from './tiers/tier-12.js';
import { factory_ctranspose } from './tiers/tier-03.js';
import { mapSlices } from './tiers/tier-04.js';
import { indexFn } from './tiers/tier-13.js';

// ---------------------------------------------------------------------------
// GC4 — mathjs canonical-name aliases. These functions exist but were only
// exported under a `factory_`-prefixed or renamed identifier; alias the bare
// mathjs spellings so `import { cumsum } from '...'` resolves.
// ---------------------------------------------------------------------------
export const cumsum = factory_cumsum;
export const ctranspose = factory_ctranspose;
export const createUnit = factory_createUnit;
export { mapSlices as apply, indexFn as index };
