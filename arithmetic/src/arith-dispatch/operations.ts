import { reduce } from '@danielsimonjr/mathts-core/internal';
import {
  reductionError,
  accumulateScalars,
  collectionSize,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryScope, xgcd } from './dependencies.js';
import { isBigNumber, isComplex } from '@danielsimonjr/mathts-core';
import { add, subtract } from './add-subtract.js';
import { multiply, divide, unaryMinus, unaryPlus, abs, sign } from './multiply-divide-unary.js';
import { pow, sqrt, square, cube, cbrt, nthRoot } from './power-root.js';
import { exp, log, log10, log2, log1p, expm1 } from './exp-log.js';
import { round, floor, ceil, fix, mod, gcd, lcm, norm } from './rounding-modular.js';
import { sinh, cosh, tanh } from './hyperbolic.js';
import { equal, smaller, larger, smallerEq, largerEq, compare, min, max } from './comparison.js';
import { sum, statData, exactLeaves, mean, variance, std, dot } from './statistical.js';
import { matmul, transpose, matvec, outer } from './matrix-operations.js';
import {
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
} from './pool-lifecycle.js';

// =============================================================================
// Export all functions
// =============================================================================

export const typedArithmetic = {
  // Basic operations
  add,
  subtract,
  multiply,
  divide,

  // Unary
  unaryMinus,
  unaryPlus,
  abs,
  sign,

  // Power/root
  pow,
  sqrt,
  square,
  cube,
  cbrt,
  nthRoot,

  // Exponential/logarithmic
  exp,
  log,
  log10,
  log2,
  log1p,
  expm1,

  // Rounding
  round,
  floor,
  ceil,
  fix,

  // Modular
  mod,
  gcd,
  lcm,
  xgcd,

  // Norm
  norm,

  // Hyperbolic
  sinh,
  cosh,
  tanh,

  // Comparison
  equal,
  smaller,
  larger,
  smallerEq,
  largerEq,
  compare,

  // Min/max
  min,
  max,

  // Statistics
  sum,
  mean,
  variance,
  std,
  dot,

  // Matrix operations
  matmul,
  transpose,
  matvec,
  outer,

  // Lifecycle
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
};

export { xgcd };

/**
 * Exact scalar folds for standalone use. Numeric inputs already take the kernels above.
 * The functions host registers its own typed factories for compatibility dispatch.
 */
export function standaloneReductions(ops: {
  addScalar: (x: unknown, y: unknown) => unknown;
  divide: (x: unknown, y: unknown) => unknown;
  subtract: (x: unknown, y: unknown) => unknown;
  mapSlices: (...args: unknown[]) => unknown;
  parseNumberWithConfig: (x: string) => unknown;
  isNaN: (x: unknown) => unknown;
}) {
  const parse = (x: unknown) => (typeof x === 'string' ? ops.parseNumberWithConfig(x) : x);
  const leaves = (input: unknown) => exactLeaves(statData(input) ?? [], false, ops.isNaN);
  const extreme =
    (name: 'min' | 'max') =>
    (...args: unknown[]) => {
      const [input, dim] = args;
      const collection = statData(input);
      const better = factoryScope[name === 'min' ? 'smaller' : 'larger'] as (
        a: unknown,
        b: unknown
      ) => boolean;
      const along = collection && dim !== undefined;
      const pick = (a: unknown, b: unknown) => {
        try {
          if (along) return better(a, b) ? a : b;
          return ops.isNaN(b) || a === undefined || (!ops.isNaN(a) && better(b, a)) ? b : a;
        } catch (err) {
          throw reductionError(err, name, b);
        }
      };
      if (along) return reduce(input as unknown[], Number(dim), pick);
      const best = (collection ? leaves(input) : args).reduce(pick, undefined);
      if (best === undefined) throw new Error(`Cannot calculate ${name} of an empty array`);
      return parse(best);
    };
  const total = (input: unknown, name: string) =>
    accumulateScalars(
      input as unknown[],
      name,
      name === 'sum' ? ops.addScalar : add,
      ops.parseNumberWithConfig
    );
  const average = (input: unknown, name: string) => {
    const { sum, num } = total(input, name);
    return ops.divide(sum, num);
  };
  const spread = (input: unknown, norm: unknown = 'unbiased'): unknown => {
    const values = leaves(input);
    const center = average(values, 'variance');
    const squares = values.map((x) => {
      const d = ops.subtract(parse(x), center);
      const sq = multiply(d, isComplex(d) ? d.conjugate() : d);
      return isComplex(sq) ? sq.re : sq;
    });
    const ss = squares.reduce((a, b) => add(a, b));
    if (ops.isNaN(ss)) return ss;
    if (norm === 'unbiased' && values.length === 1) return isBigNumber(ss) ? ss.mul(0) : 0;
    const offset =
      typeof norm === 'number' ? norm : norm === 'biased' ? -1 : norm === 'uncorrected' ? 0 : 1;
    return ops.divide(ss, values.length - offset);
  };
  return {
    min: extreme('min'),
    max: extreme('max'),
    sum: (input: unknown, dim?: unknown) => {
      if (dim === undefined) return total(input, 'sum').sum;
      try {
        return reduce(input as unknown[], Number(dim), ops.addScalar);
      } catch (err) {
        throw reductionError(err, 'sum');
      }
    },
    mean: (input: unknown, dim?: unknown) =>
      dim === undefined
        ? average(input, 'mean')
        : ops.divide(
            reduce(input as unknown[], Number(dim), (a, b) => add(parse(a), parse(b))),
            collectionSize(input)[Number(dim)]
          ),
    variance: (input: unknown, dim?: unknown, norm?: unknown) => {
      if (dim === undefined || typeof dim === 'string') return spread(input, dim);
      try {
        return ops.mapSlices(input, dim, (slice: unknown) => spread(slice, norm));
      } catch (err) {
        throw reductionError(err, 'variance');
      }
    },
    varianceDdof: spread,
  };
}
