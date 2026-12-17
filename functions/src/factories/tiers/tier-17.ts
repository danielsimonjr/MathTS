import { createRotate, factoryScope, createSylvester } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 17: factories unlocked by tier 16
// ---------------------------------------------------------------------------

export const rotate = createRotate(factoryScope as Parameters<typeof createRotate>[0]);
factoryScope.rotate = rotate;

export const sylvester = createSylvester(factoryScope as Parameters<typeof createSylvester>[0]);
factoryScope.sylvester = sylvester;
