import {
  arithmeticFactories,
  createRandomInt,
  factoryScope,
  createMode,
  type PublicMode,
  createProd,
  createBin,
  createHex,
  createOct,
  createHasNumericValue,
  createIsFinite,
} from '../dependencies.js';
import { squeeze, forEach, filter } from './tier-01.js';

// ---------------------------------------------------------------------------
// Tier 2: activate factories
// ---------------------------------------------------------------------------

// The shared parser also supplies prod.
export const parseNumberWithConfig = arithmeticFactories.parseNumberWithConfig;

// arithmetic
export const divideScalar = arithmeticFactories.divideScalar;

// probability (activated factory — superseded by typed/probability; kept internal for factoryScope wiring)
createRandomInt(factoryScope as Parameters<typeof createRandomInt>[0]);

// statistics
export const mode = createMode(factoryScope as Parameters<typeof createMode>[0]) as PublicMode;
export const prod = createProd(factoryScope as Parameters<typeof createProd>[0]);

// string (activated factories — superseded by typed/string; kept internal for factoryScope wiring)
createBin(factoryScope as Parameters<typeof createBin>[0]);
createHex(factoryScope as Parameters<typeof createHex>[0]);
createOct(factoryScope as Parameters<typeof createOct>[0]);

// utils
export const hasNumericValue = createHasNumericValue(
  factoryScope as Parameters<typeof createHasNumericValue>[0]
);
export const isFinite = createIsFinite(factoryScope as Parameters<typeof createIsFinite>[0]);
export const isZero = arithmeticFactories.isZero;

// Tier 2 conflicting names — use factory_ prefix
export const factory_unaryPlus = arithmeticFactories.unaryPlus;
export const factory_dot = arithmeticFactories.dot;

// ---------------------------------------------------------------------------
// Inject tier 2 results into scope so tier 3 factories can resolve their deps
// ---------------------------------------------------------------------------

factoryScope.hasNumericValue = hasNumericValue;
factoryScope.isFinite = isFinite;
factoryScope.prod = prod;
factoryScope.squeeze = squeeze;
factoryScope.forEach = forEach;
factoryScope.filter = filter;
