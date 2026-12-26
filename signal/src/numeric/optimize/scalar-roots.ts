import { assertOptCallable, assertOptFiniteScalar, assertKnownOptions } from './validation.js';
import { bracket } from './line-search.js';
const MACHINE_EPS = Number.EPSILON;
/** Golden section step ratio `(3 - sqrt(5)) / 2`. */
export const GOLD_CONJ = (3 - Math.sqrt(5)) / 2;
/** Golden section ratio `(sqrt(5) - 1) / 2`. */
const GOLD_RATIO = (Math.sqrt(5) - 1) / 2;
/** Options for {@link golden}. */
export interface GoldenOptions {
  /** Initial bracket `(xa, xb)` or `(xa, xb, xc)` (automatically bracketed if omitted or 2-element). */
  brack?: readonly [number, number] | readonly [number, number, number];
  /** Relative convergence tolerance (default `sqrt(Number.EPSILON)`). */
  tol?: number;
  /** Maximum iterations (default `5000`). */
  maxiter?: number;
  /** When `true`, return `{ x, fval, funcCalls }` instead of bare `x`. */
  fullOutput?: boolean;
}

const GOLDEN_ALLOWED = new Set(['brack', 'tol', 'maxiter', 'fullOutput']);

/**
 * Minimize a 1-D function using pure golden-section search,
 * matching `scipy.optimize.golden`.
 *
 * @param f - Scalar objective function.
 * @param opts - Optional bracket, tolerance, maxiter, and `fullOutput`.
 * @returns Approximate minimizer `x` (or `{ x, fval, funcCalls }` when `fullOutput: true`).
 */
export function golden(
  f: (x: number) => number,
  opts?: GoldenOptions & { fullOutput?: false }
): number;
export function golden(
  f: (x: number) => number,
  opts: GoldenOptions & { fullOutput: true }
): { x: number; fval: number; funcCalls: number };
export function golden(
  f: (x: number) => number,
  opts: GoldenOptions = {}
): number | { x: number; fval: number; funcCalls: number } {
  assertOptCallable('golden', f, 'f');
  assertKnownOptions('golden', opts, GOLDEN_ALLOWED);

  const tol = opts.tol ?? Math.sqrt(MACHINE_EPS);
  const maxiter = opts.maxiter ?? 5000;

  let xa: number;
  let xb: number;
  let xc: number;
  let funcCalls = 0;

  if (!opts.brack) {
    const br = bracket(f, 0, 1);
    xa = br.xa;
    xb = br.xb;
    xc = br.xc;
    funcCalls = br.funcCalls;
  } else if (opts.brack.length === 2) {
    const [b0, b1] = opts.brack;
    assertOptFiniteScalar('golden', b0, 'brack[0]');
    assertOptFiniteScalar('golden', b1, 'brack[1]');
    const br = bracket(f, b0, b1);
    xa = br.xa;
    xb = br.xb;
    xc = br.xc;
    funcCalls = br.funcCalls;
  } else if (opts.brack.length === 3) {
    xa = assertOptFiniteScalar('golden', opts.brack[0], 'brack[0]');
    xb = assertOptFiniteScalar('golden', opts.brack[1], 'brack[1]');
    xc = assertOptFiniteScalar('golden', opts.brack[2], 'brack[2]');
  } else {
    throw new TypeError('golden: brack must have length 2 or 3');
  }

  let x0 = xa;
  let x3 = xc;
  let x1: number;
  let x2: number;
  if (Math.abs(xc - xb) > Math.abs(xb - xa)) {
    x1 = xb;
    x2 = xb + GOLD_CONJ * (xc - xb);
  } else {
    x2 = xb;
    x1 = xb - GOLD_CONJ * (xb - xa);
  }
  let f1 = f(x1);
  let f2 = f(x2);
  funcCalls += 2;

  for (let iter = 0; iter < maxiter; iter++) {
    if (Math.abs(x3 - x0) <= tol * (Math.abs(x1) + Math.abs(x2))) break;
    if (f2 < f1) {
      x0 = x1;
      x1 = x2;
      x2 = GOLD_RATIO * x2 + GOLD_CONJ * x3;
      f1 = f2;
      f2 = f(x2);
      funcCalls++;
    } else {
      x3 = x2;
      x2 = x1;
      x1 = GOLD_RATIO * x1 + GOLD_CONJ * x0;
      f2 = f1;
      f1 = f(x1);
      funcCalls++;
    }
  }

  const xBest = f1 < f2 ? x1 : x2;
  const fBest = f1 < f2 ? f1 : f2;
  return opts.fullOutput ? { x: xBest, fval: fBest, funcCalls } : xBest;
}

/**
 * Pure bounded golden-section search strictly inside `[a, b]` (helper for `minimizeScalar(method='golden')`).
 *
 * @param f - Scalar objective.
 * @param a - Lower endpoint.
 * @param b - Upper endpoint.
 * @param tol - Convergence tolerance.
 * @param maxIter - Maximum iterations.
 * @returns `{ x, fval }` inside `[a, b]`.
 */
export function goldenBounded(
  f: (x: number) => number,
  a: number,
  b: number,
  tol = 1e-8,
  maxIter = 500
): { x: number; fval: number } {
  let lo = Math.min(a, b);
  let hi = Math.max(a, b);
  let x1 = hi - GOLD_RATIO * (hi - lo);
  let x2 = lo + GOLD_RATIO * (hi - lo);
  let f1 = f(x1);
  let f2 = f(x2);
  for (let iter = 0; iter < maxIter; iter++) {
    if (Math.abs(hi - lo) <= tol * (Math.abs(x1) + Math.abs(x2)) + MACHINE_EPS) break;
    if (f1 < f2) {
      hi = x2;
      x2 = x1;
      f2 = f1;
      x1 = hi - GOLD_RATIO * (hi - lo);
      f1 = f(x1);
    } else {
      lo = x1;
      x1 = x2;
      f1 = f2;
      x2 = lo + GOLD_RATIO * (hi - lo);
      f2 = f(x2);
    }
  }
  return f1 <= f2 ? { x: x1, fval: f1 } : { x: x2, fval: f2 };
}
