import {
  createCompareNatural,
  factoryScope,
  createEqualText,
  createDotPow,
  arithmeticFactories,
  createInvmod,
  createAnd,
  createNullish,
  createComposition,
  createPartitionSelect,
  createRange,
  createDistance,
  createGamma,
  createMax,
  createMin,
  createHypot,
} from '../dependencies.js';
import { type FactoryCallable, activate } from './tier-01.js';

// ---------------------------------------------------------------------------
// Tier 6: factories unlocked by tier 5 + full scope injections
// ---------------------------------------------------------------------------

// relational (activated factories — superseded by typed/relational; kept internal for factoryScope wiring)
const compareNatural = createCompareNatural(
  factoryScope as Parameters<typeof createCompareNatural>[0]
);
factoryScope.compareNatural = compareNatural;

const equalText = createEqualText(factoryScope as Parameters<typeof createEqualText>[0]);
factoryScope.equalText = equalText;

// arithmetic
export const dotPow = createDotPow(factoryScope as Parameters<typeof createDotPow>[0]);
factoryScope.dotPow = dotPow;

export const factory_fix = arithmeticFactories.fix;

// The public `invmod` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const invmodFactory = createInvmod(factoryScope as Parameters<typeof createInvmod>[0]);
factoryScope.invmod = invmodFactory;

// logical (activated factories — superseded by typed/logical; kept internal for factoryScope wiring)
const and = createAnd(factoryScope as Parameters<typeof createAnd>[0]);
factoryScope.and = and;

const nullish = createNullish(factoryScope as Parameters<typeof createNullish>[0]);
factoryScope.nullish = nullish;

// combinatorics
// The public `composition` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const compositionFactory = createComposition(
  factoryScope as Parameters<typeof createComposition>[0]
);
factoryScope.composition = compositionFactory;

// matrix
export const partitionSelect = createPartitionSelect(
  factoryScope as Parameters<typeof createPartitionSelect>[0]
) as FactoryCallable<
  typeof createPartitionSelect,
  {
    <T>(values: T[], index: number, compare?: 'asc' | 'desc' | ((a: T, b: T) => number)): T;
    (values: unknown, index: number, compare?: unknown): unknown;
  }
>;
factoryScope.partitionSelect = partitionSelect;

export const qr = arithmeticFactories.qr;

export const range = createRange(factoryScope as Parameters<typeof createRange>[0]);
factoryScope.range = range;

export const distance = createDistance(factoryScope as Parameters<typeof createDistance>[0]);
factoryScope.distance = distance;

// probability
export const gamma = createGamma(factoryScope as Parameters<typeof createGamma>[0]);
factoryScope.gamma = gamma;

// statistics
export const factory_max = activate(createMax);

export const factory_min = activate(createMin);

// trigonometry
export const factory_hypot = createHypot(factoryScope as Parameters<typeof createHypot>[0]);
factoryScope.hypot = factory_hypot;

export { equalText };
