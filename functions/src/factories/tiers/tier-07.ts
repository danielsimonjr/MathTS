import { createFactorial, factoryScope, createSetSize, createSort } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 7: factories unlocked by tier 6
// ---------------------------------------------------------------------------

// The public `factorial` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const factorialFactory = createFactorial(factoryScope as Parameters<typeof createFactorial>[0]);
factoryScope.factorial = factorialFactory;

// setSize (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setSize = createSetSize(factoryScope as Parameters<typeof createSetSize>[0]);
factoryScope.setSize = setSize;

export const sort = createSort(factoryScope as Parameters<typeof createSort>[0]);
factoryScope.sort = sort;
