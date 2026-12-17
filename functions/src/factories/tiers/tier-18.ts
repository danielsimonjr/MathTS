import { createLyap, factoryScope } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 18: factories unlocked by tier 17
// ---------------------------------------------------------------------------

export const lyap = createLyap(factoryScope as Parameters<typeof createLyap>[0]);
factoryScope.lyap = lyap;
