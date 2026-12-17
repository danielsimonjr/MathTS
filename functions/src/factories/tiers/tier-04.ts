import { activate, type FactoryCallable, type ScalarValue } from './tier-01.js';
import {
  createEqual,
  createIsInteger,
  factoryScope,
  createConcat,
  arithmeticFactories,
  createResize,
  createSubset,
  createInv,
  type DenseMatrix,
  SparseMatrix,
  type BridgeMatrix,
  createNthRoots,
  createXgcd,
  createCatalan,
  createBernoulli,
  createZpk2tf,
  createSum,
  createCsCounts,
  createCsSymperm,
  createCsAmd,
  createCsSqr,
  createLsolve,
  createLsolveAll,
  createUsolveAll,
} from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 4: factories unlocked by tiers 1-3
// ---------------------------------------------------------------------------

// relational (needed by others)
export const factory_equal = activate(createEqual);

// isInteger needs `equal` — the real factory replaces the tier-3 inline stub
export const isInteger = createIsInteger(factoryScope as Parameters<typeof createIsInteger>[0]);
factoryScope.isInteger = isInteger;

// matrix
export const concat = createConcat(factoryScope as Parameters<typeof createConcat>[0]);
factoryScope.concat = concat;

export const mapSlices = arithmeticFactories.mapSlices;

export const resize = createResize(factoryScope as Parameters<typeof createResize>[0]);
factoryScope.resize = resize;

export const subset = createSubset(factoryScope as Parameters<typeof createSubset>[0]);
factoryScope.subset = subset;

// Public `inv` accelerates large numeric square matrices via native LU-solve
// (factory path is pure-JS over boxed number[][], ~144ms for 80×80). Singular
// and all other inputs delegate to the factory unchanged.
export const inv = arithmeticFactories.inverse as FactoryCallable<
  typeof createInv,
  {
    (value: number): number;
    (value: readonly (readonly number[])[]): number[][];
    (value: DenseMatrix): DenseMatrix;
    (value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix;
    (value: unknown): ScalarValue | ScalarValue[] | ScalarValue[][] | BridgeMatrix;
  }
>;
// arithmetic (conflicting names use factory_ prefix)
export const factory_cbrt = arithmeticFactories.cbrt;

export const nthRoots = createNthRoots(factoryScope as Parameters<typeof createNthRoots>[0]);
factoryScope.nthRoots = nthRoots;

export const factory_round = arithmeticFactories.round;

export const factory_xgcd = createXgcd(factoryScope as Parameters<typeof createXgcd>[0]);
factoryScope.xgcd = factory_xgcd;

export const factory_log = arithmeticFactories.log;

// combinatorics
// The public `catalan` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const catalanFactory = createCatalan(factoryScope as Parameters<typeof createCatalan>[0]);
factoryScope.catalan = catalanFactory;

// probability (activated factory — superseded by typed/probability; kept internal for factoryScope wiring)
const bernoulli_factory = createBernoulli(factoryScope as Parameters<typeof createBernoulli>[0]);
factoryScope.bernoulli = bernoulli_factory;

// signal
export const zpk2tf = createZpk2tf(factoryScope as Parameters<typeof createZpk2tf>[0]);
factoryScope.zpk2tf = zpk2tf;

export const factory_sum = activate(createSum);

// algebra/sparse
export const csCounts = createCsCounts(factoryScope as Parameters<typeof createCsCounts>[0]);
factoryScope.csCounts = csCounts;

export const csSymperm = createCsSymperm(factoryScope as Parameters<typeof createCsSymperm>[0]);
factoryScope.csSymperm = csSymperm;

export const csAmd = createCsAmd(factoryScope as Parameters<typeof createCsAmd>[0]);
factoryScope.csAmd = csAmd;

export const csSqr = createCsSqr(factoryScope as Parameters<typeof createCsSqr>[0]);
factoryScope.csSqr = csSqr;

// algebra/solver
export const lsolve = createLsolve(factoryScope as Parameters<typeof createLsolve>[0]);
factoryScope.lsolve = lsolve;

export const lsolveAll = createLsolveAll(factoryScope as Parameters<typeof createLsolveAll>[0]);
factoryScope.lsolveAll = lsolveAll;

export const usolve = arithmeticFactories.usolve;

export const usolveAll = createUsolveAll(factoryScope as Parameters<typeof createUsolveAll>[0]);
factoryScope.usolveAll = usolveAll;
