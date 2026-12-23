/**
 * Warm start object for repeated quadratic programs (MATLAB `optimwarmstart`).
 *
 * @packageDocumentation
 */

import { assertKnownOptions, assertOptFiniteVector } from '../optimize/validation.js';

/** Solver settings that an {@link OptimWarmStart} carries. */
export interface OptimWarmStartOptions {
  /** Algorithm of the solver. */
  algorithm?: 'active-set' | 'interior-point';
  /** Tolerance of the solver. */
  tol?: number;
  /** Iteration limit of the solver. */
  maxIter?: number;
}

const WARM_ALLOWED = new Set(['algorithm', 'tol', 'maxIter']);

/** A start point with solver settings; `quadprog` returns an updated one in `warmStart`. */
export class OptimWarmStart {
  /** Start point, normally the solution of the previous related problem. */
  readonly x: number[];
  /** Solver settings used with this start. */
  readonly options: Readonly<OptimWarmStartOptions>;

  /**
   * Create a warm start.
   *
   * @param x - Start point.
   * @param options - Solver settings.
   */
  constructor(x: readonly number[], options: OptimWarmStartOptions = {}) {
    this.x = assertOptFiniteVector('optimwarmstart', x, 'x0');
    assertKnownOptions('optimwarmstart', options, WARM_ALLOWED);
    this.options = { ...options };
  }
}

/**
 * Create a warm start for `quadprog`, as MATLAB `optimwarmstart(x0, options)`.
 *
 * @param x0 - Start point.
 * @param options - Solver settings kept with the start.
 * @returns A warm start to pass as `x0`.
 * @example
 * const ws = optimwarmstart([0, 0]);
 * const first = quadprog([[2, 0], [0, 2]], [-2, -5], { A: [[1, 2]], b: [3], x0: ws });
 * quadprog([[2, 0], [0, 2]], [-2, -5], { A: [[1, 2]], b: [3.1], x0: first.warmStart });
 */
export function optimwarmstart(
  x0: readonly number[],
  options: OptimWarmStartOptions = {}
): OptimWarmStart {
  return new OptimWarmStart(x0, options);
}
