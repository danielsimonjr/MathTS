import { NumericError } from '../error/index.js';

/**
 * Options for the numeric secant method.
 */
export interface SecantNumericOptions {
  /** Absolute tolerance for convergence (default 1e-12) */
  tol?: number;
  /** Maximum iterations (default 100) */
  maxIter?: number;
}

/**
 * Find a root of f(x) = 0 via the secant method:
 * `x_{k+1} = x_k - f(x_k) (x_k - x_{k-1}) / (f(x_k) - f(x_{k-1}))`.
 *
 * Requires no derivative, but two initial estimates. Plain-number kernel;
 * the Unit-aware public `secant` in `@danielsimonjr/mathts-functions` wraps this.
 *
 * @param f - Function whose root is sought
 * @param x0 - First initial estimate
 * @param x1 - Second initial estimate
 * @param opts - Options (tol, maxIter)
 * @returns Approximate root
 *
 * @example
 * secantNumeric(x => x ** 2 - 2, 1, 2) // => ~1.4142135623730951
 */
export function secantNumeric(
  f: (x: number) => number,
  x0: number,
  x1: number,
  opts?: SecantNumericOptions
): number {
  const tol = opts?.tol ?? 1e-12;
  const maxIter = opts?.maxIter ?? 100;

  let xPrev = x0;
  let x = x1;
  let fPrev = f(xPrev);

  for (let iter = 0; iter < maxIter; iter++) {
    const fx = f(x);
    if (Math.abs(fx) < tol) return x;

    const denom = fx - fPrev;
    if (Math.abs(denom) < 1e-300) {
      throw new Error('secant: f(x_k) - f(x_{k-1}) near zero — cannot continue');
    }

    const dx = (fx * (x - xPrev)) / denom;
    const xNext = x - dx;
    if (Math.abs(dx) < tol) return xNext;

    xPrev = x;
    fPrev = fx;
    x = xNext;
  }

  throw new NumericError({
    reason: 'convergence',
    fn: 'secant',
    message: `secant: failed to converge within ${maxIter} iterations`,
  });
}
