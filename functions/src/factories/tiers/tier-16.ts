import { createRotationMatrix, factoryScope, createSchur } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 16: factories unlocked by tier 15
// ---------------------------------------------------------------------------

export const rotationMatrix = createRotationMatrix(
  factoryScope as Parameters<typeof createRotationMatrix>[0]
);
factoryScope.rotationMatrix = rotationMatrix;

export const schur = createSchur(factoryScope as Parameters<typeof createSchur>[0]);
factoryScope.schur = schur;
