import { createStirlingS2, factoryScope, typedPermutations } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 8: factories unlocked by tier 7
// ---------------------------------------------------------------------------

// The public `stirlingS2` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const stirlingS2Factory = createStirlingS2(factoryScope as Parameters<typeof createStirlingS2>[0]);
factoryScope.stirlingS2 = stirlingS2Factory;

factoryScope.permutations = typedPermutations;
