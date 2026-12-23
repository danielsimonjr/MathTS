/**
 * Numerical global maximum of a function on a box (#1704): Wolfram `NMaxValue` and `NArgMax`.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core';
import { assertKnownOptions } from '../optimize/validation.js';
import { minimizeConstrained } from './constrained.js';
import { differentialEvolution } from './global-optimizers.js';
import { optimizerBounds, type OptimizerBounds } from './inputs.js';

/** Options of {@link NMaxValue} and {@link NArgMax}. */
export interface GlobalMaximumOptions {
  /** Equality constraints `h(x) = 0`. */
  eq?: ReadonlyArray<(x: number[]) => number>;
  /** Inequality constraints `g(x) <= 0`. */
  ineq?: ReadonlyArray<(x: number[]) => number>;
  /** Seed of the random search. The same seed gives the same result. Default 0. */
  seed?: number;
  /** Largest number of generations of the random search. Default 1000. */
  maxIter?: number;
  /** Largest accepted constraint violation. Default 1e-8. */
  tol?: number;
}

const OPTIONS = /* @__PURE__ */ new Set(['eq', 'ineq', 'seed', 'maxIter', 'tol']);

/** Weight of a constraint violation in the random search, relative to the size of the objective. */
const PENALTY = 1e4;

function globalMaximum(
  fn: string,
  f: (x: number[]) => number,
  box: OptimizerBounds,
  options: GlobalMaximumOptions
): { x: number[]; value: number } {
  if (typeof f !== 'function') throw new TypeError(`${fn}: the objective must be a function`);
  assertKnownOptions(fn, options, OPTIONS);
  const { eq = [], ineq = [], seed = 0, maxIter = 1000, tol = 1e-8 } = options;
  const bounds = optimizerBounds(box).map(([lo, hi]): [number, number] => [lo, hi]);
  if (bounds.length === 0 || bounds.some(([lo, hi]) => !(lo < hi) || !Number.isFinite(hi - lo))) {
    throw new RangeError(`${fn}: the box needs finite bounds [lo, hi] with lo < hi`);
  }
  const violation = (x: number[]): number => {
    let v = 0;
    for (const h of eq) v = Math.max(v, Math.abs(h(x)));
    for (const g of ineq) v = Math.max(v, g(x));
    return v;
  };
  const constrained = eq.length + ineq.length > 0;
  const objective = (x: number[]): number => {
    const value = f(x);
    if (typeof value !== 'number') {
      throw new TypeError(`${fn}: the objective must return a number, got ${typeof value}`);
    }
    return -value;
  };
  const penalized = (x: number[]): number => {
    const value = objective(x);
    return value + PENALTY * (1 + Math.abs(value)) * violation(x);
  };
  const found = differentialEvolution(constrained ? penalized : objective, bounds, {
    seed,
    maxIter,
  });
  // The local search from the best point of the population gives the last digits.
  const local = minimizeConstrained(objective, found.x, { eq, ineq, bounds, tol });
  const candidates = [found.x, local.x]
    .filter((x) => violation(x) <= tol)
    .map((x) => ({ x, value: f(x) }))
    .filter(({ value }) => !Number.isNaN(value));
  if (candidates.length === 0) {
    throw new NumericError({
      reason: 'convergence',
      fn,
      message: `${fn}: no point of the box satisfies the constraints`,
    });
  }
  return candidates.reduce((best, c) => (c.value > best.value ? c : best));
}

/**
 * Global maximum of a function on a box (Wolfram `NMaxValue`), by differential evolution and a
 * local search. A random search can miss a narrow peak.
 *
 * @param f - The objective, a function of an array of coordinates.
 * @param box - Finite bounds `[lo, hi]` for each coordinate.
 * @param options - Constraints, `seed`, `maxIter` and `tol`.
 * @returns The largest value found.
 * @throws RangeError when a bound is not finite or `lo >= hi`.
 * @throws NumericError when no point satisfies the constraints.
 * @example
 * NMaxValue(([x]) => Math.sin(x), [[0, 3]]) // 1
 */
export function NMaxValue(
  f: (x: number[]) => number,
  box: OptimizerBounds,
  options: GlobalMaximumOptions = {}
): number {
  return globalMaximum('NMaxValue', f, box, options).value;
}

/**
 * Point of the global maximum of a function on a box (Wolfram `NArgMax`). See {@link NMaxValue}.
 *
 * @param f - The objective, a function of an array of coordinates.
 * @param box - Finite bounds `[lo, hi]` for each coordinate.
 * @param options - Constraints, `seed`, `maxIter` and `tol`.
 * @returns The coordinates of the largest value found.
 * @throws RangeError when a bound is not finite or `lo >= hi`.
 * @throws NumericError when no point satisfies the constraints.
 * @example
 * NArgMax(([x, y]) => x + y, [[0, 2], [0, 2]], { ineq: [([x, y]) => x * x + y * y - 2] }) // [1, 1]
 */
export function NArgMax(
  f: (x: number[]) => number,
  box: OptimizerBounds,
  options: GlobalMaximumOptions = {}
): number[] {
  return globalMaximum('NArgMax', f, box, options).x;
}
