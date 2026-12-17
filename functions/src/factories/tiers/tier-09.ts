import { createBellNumbers, factoryScope } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 9: bellNumbers (unlocked by stirlingS2)
// ---------------------------------------------------------------------------

// The public `bellNumbers` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const bellNumbersFactory = createBellNumbers(
  factoryScope as Parameters<typeof createBellNumbers>[0]
);
factoryScope.bellNumbers = bellNumbersFactory;
