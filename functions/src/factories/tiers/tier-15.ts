import {
  createDerivative,
  factoryScope,
  arithmeticFactories,
  createRationalize,
  createSetUnion,
  createSymbolicEqual,
} from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 15: factories unlocked by tier 14
// ---------------------------------------------------------------------------

export const derivative = createDerivative(factoryScope as Parameters<typeof createDerivative>[0]);
factoryScope.derivative = derivative;

export const factory_norm = arithmeticFactories.norm;

export const rationalize = createRationalize(
  factoryScope as Parameters<typeof createRationalize>[0]
);
factoryScope.rationalize = rationalize;

// setUnion (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setUnion = createSetUnion(factoryScope as Parameters<typeof createSetUnion>[0]);
factoryScope.setUnion = setUnion;

export const symbolicEqual = createSymbolicEqual(
  factoryScope as Parameters<typeof createSymbolicEqual>[0]
);
factoryScope.symbolicEqual = symbolicEqual;
