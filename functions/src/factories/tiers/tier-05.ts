import { activate } from './tier-01.js';
import {
  createCompare,
  createCompareText,
  factoryScope,
  createDeepEqual,
  createLarger,
  createLargerEq,
  createSmaller,
  createSmallerEq,
  createUnequal,
  createDotDivide,
  createDotMultiply,
  arithmeticFactories,
  createLog1p,
  createMod,
  createPow,
  createBitAnd,
  createBitOr,
  createBitXor,
  createLeftShift,
  createRightArithShift,
  createRightLogShift,
  createOr,
  createXor,
  factory_atan2,
  createTo,
} from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 5: factories unlocked by tier 4
// ---------------------------------------------------------------------------

// relational (needed by later tiers)
export const factory_compare = activate(createCompare);

// compareText (activated factory — superseded by typed/relational; kept internal for factoryScope wiring)
const compareText = createCompareText(factoryScope as Parameters<typeof createCompareText>[0]);
factoryScope.compareText = compareText;

// deepEqual (activated factory — superseded by typed/relational; kept internal for factoryScope wiring)
const deepEqual = createDeepEqual(factoryScope as Parameters<typeof createDeepEqual>[0]);
factoryScope.deepEqual = deepEqual;

export const factory_larger = activate(createLarger);

export const factory_largerEq = activate(createLargerEq);

export const factory_smaller = activate(createSmaller);

export const factory_smallerEq = activate(createSmallerEq);

// unequal (activated factory — superseded by typed/relational; kept internal for factoryScope wiring)
const unequal = createUnequal(factoryScope as Parameters<typeof createUnequal>[0]);
factoryScope.unequal = unequal;

// arithmetic
export const dotDivide = createDotDivide(factoryScope as Parameters<typeof createDotDivide>[0]);
factoryScope.dotDivide = dotDivide;

export const dotMultiply = createDotMultiply(
  factoryScope as Parameters<typeof createDotMultiply>[0]
);
factoryScope.dotMultiply = dotMultiply;

export const factory_gcd = arithmeticFactories.gcd;

export const factory_lcm = arithmeticFactories.lcm;

export const factory_log1p = createLog1p(factoryScope as Parameters<typeof createLog1p>[0]);
factoryScope.log1p = factory_log1p;

export const factory_mod = createMod(factoryScope as Parameters<typeof createMod>[0]);
factoryScope.mod = factory_mod;

export const factory_nthRoot = arithmeticFactories.nthRoot;

// dotPow, gamma, stirlingS2 and fft need pow here, and call pow on scalars only. This early pow
// holds the scalar add and multiply stubs. A matrix power calls multiply on the matrix, so the
// code after the upgrade below creates the public factory_pow again.
factoryScope.pow = createPow(factoryScope as Parameters<typeof createPow>[0]);

export const factory_ceil = arithmeticFactories.ceil;

export const factory_floor = arithmeticFactories.floor;

// bitwise (activated factories — superseded by typed/bitwise; kept internal for factoryScope wiring)
const bitAnd = createBitAnd(factoryScope as Parameters<typeof createBitAnd>[0]);
factoryScope.bitAnd = bitAnd;

const bitOr = createBitOr(factoryScope as Parameters<typeof createBitOr>[0]);
factoryScope.bitOr = bitOr;

const bitXor = createBitXor(factoryScope as Parameters<typeof createBitXor>[0]);
factoryScope.bitXor = bitXor;

const leftShift = createLeftShift(factoryScope as Parameters<typeof createLeftShift>[0]);
factoryScope.leftShift = leftShift;

const rightArithShift = createRightArithShift(
  factoryScope as Parameters<typeof createRightArithShift>[0]
);
factoryScope.rightArithShift = rightArithShift;

const rightLogShift = createRightLogShift(
  factoryScope as Parameters<typeof createRightLogShift>[0]
);
factoryScope.rightLogShift = rightLogShift;

// logical (activated factories — superseded by typed/logical; kept internal for factoryScope wiring)
const or = createOr(factoryScope as Parameters<typeof createOr>[0]);
factoryScope.or = or;

const xor = createXor(factoryScope as Parameters<typeof createXor>[0]);
factoryScope.xor = xor;

// trigonometry
export { factory_atan2 };
factoryScope.atan2 = factory_atan2;

// unit
export const to = createTo(factoryScope as Parameters<typeof createTo>[0]);
factoryScope.to = to;

export { compareText };
