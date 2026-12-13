/**
 * Forward-mode automatic differentiation over the plain functions surface.
 *
 * The elementary typed functions (`add`/`subtract`/`multiply`/`divide`/`pow`/
 * `sin`/`cos`/`tan`/`exp`/`log`/`sqrt`/`square`/`cbrt`/`cube`/`abs`) carry `Dual`
 * signatures, so a function written with them differentiates exactly when
 * evaluated on a seed `Dual`:
 *
 *   import { multiply, sin, derivativeAt } from '@danielsimonjr/mathts-functions';
 *   derivativeAt((x) => multiply(sin(x), x), 2)   // sin(2) + 2·cos(2)
 *
 * This complements the symbolic `derivative` (which returns an expression) and
 * the autograd package's tensor `grad`: `derivativeAt` evaluates the exact
 * scalar derivative of an ordinary numeric function at a point, with no finite
 * differences and no manual tape.
 */
import { Dual, isDual, mathTyped } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-arithmetic/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';

/** Function of one dual number, as the forward-mode derivative helpers take it. */
export type DualFn = (x: Dual) => Dual;

function evaluateDual<T>(name: string, fn: (x: T) => Dual, x: T): Dual {
  if (typeof fn !== 'function') throw new TypeError(`${name}: expected a function`);
  const result = fn(x);
  if (!isDual(result)) {
    throw new TypeError(
      `${name}: the function must return a Dual; use the typed arithmetic functions`
    );
  }
  return result;
}

/** Exact derivative of `fn: ℝ → ℝ` at `x0` (forward-mode AD). */
export function derivativeAt(fn: DualFn, x0: number): number {
  return evaluateDual('derivativeAt', fn, Dual.variable(x0)).deriv;
}

/** Both the value and the exact derivative of `fn` at `x0`. */
export function valueAndDerivativeAt(fn: DualFn, x0: number): { value: number; deriv: number } {
  const r = evaluateDual('valueAndDerivativeAt', fn, Dual.variable(x0));
  return { value: r.value, deriv: r.deriv };
}

/**
 * Gradient of `fn: ℝⁿ → ℝ` at `x` by n forward passes (seed one coordinate at a
 * time). `fn` receives an array of `Dual`s and must return a scalar `Dual`. A matrix
 * point returns the gradient in that same orientation and storage.
 */
export function gradientAt(fn: (x: Dual[]) => Dual, point: readonly number[]): number[];
export function gradientAt(fn: (x: Dual[]) => Dual, point: VectorMatrix): OutputMatrix;
export function gradientAt(
  fn: (x: Dual[]) => Dual,
  point: readonly number[] | VectorMatrix
): number[] | OutputMatrix {
  const x = matrixVector(point) ? numberVector('gradientAt', point) : point;
  const grad = new Array<number>(x.length);
  for (let k = 0; k < x.length; k++) {
    const duals = x.map((xi, i) => (i === k ? Dual.variable(xi) : Dual.constant(xi)));
    grad[k] = evaluateDual('gradientAt', fn, duals).deriv;
  }
  return matrixVector(point) ? vectorResult(point, grad) : grad;
}

/** Keep the point's matrix storage when evaluating a gradient expression. */
export const gradientAtExpression = /* @__PURE__ */ mathTyped('gradientAt', {
  'function, any': gradientAt,
});
