/**
 * Typed Arithmetic Functions
 *
 * Polymorphic arithmetic operations using typed-function for runtime dispatch.
 * Supports Complex, Fraction, BigNumber, and Float64Array types.
 *
 * Every typed-function signature in this module is synchronous. Each Float64Array signature
 * returns a Float64Array (element-wise ops) or a number (reductions), not a Promise.
 * The standalone helpers matmul, transpose, matvec and outer are synchronous too. Some unary
 * ops use the WASM tier first after `loadWasm()` loads the tier.
 * For worker threads, use `ComputePool` or
 * `parallelMap` from `@danielsimonjr/mathts-parallel`.
 *
 * @packageDocumentation
 */
export { add, subtract } from './add-subtract.js';
export { multiply, divide, unaryMinus, unaryPlus, abs, sign } from './multiply-divide-unary.js';
export { pow, sqrt, square, cube, cbrt, nthRoot } from './power-root.js';
export { exp, log, log10, log2, log1p, expm1 } from './exp-log.js';
export {
  round,
  floor,
  ceil,
  fix,
  mod,
  floorDivide,
  type GcdFunction,
  gcd,
  lcm,
  norm,
} from './rounding-modular.js';
export { sinh, cosh, tanh } from './hyperbolic.js';
export { equal, smaller, larger, smallerEq, largerEq, compare, min, max } from './comparison.js';
export {
  fsum,
  sum,
  mean,
  type VarNormalization,
  variance,
  std,
  nanmean,
  nanvariance,
  nanstd,
  type NanReduceOptions,
  dot,
} from './statistical.js';
export type { AxisReductionCall, AxisReductionInput } from './axis-options.js';
export { matmul, transpose, matvec, outer } from './matrix-operations.js';
export {
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
} from './pool-lifecycle.js';
export { typedArithmetic, xgcd, standaloneReductions } from './operations.js';
