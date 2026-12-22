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
import { Dual, isDual, mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  attachDerivativeUnit,
  createUnitCallbackAdapter,
  isUnitValue,
  normalizeScalarUnit,
  numberVector,
  wrapUnit,
  type NumericOrUnit,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../shared/vector-transform.js';

/** Function of one dual number, as the forward-mode derivative helpers take it. */
export type DualFn = (x: Dual) => Dual;

/** Value and derivative returned by {@link valueAndDerivativeAt} when Units are present. */
export interface UnitValueAndDerivative {
  value: NumericOrUnit;
  deriv: NumericOrUnit;
}

const RIDDERS_CON = 1.4;
const RIDDERS_CON2 = RIDDERS_CON * RIDDERS_CON;
const RIDDERS_NTAB = 10;
const RIDDERS_SAFE = 2.0;

/**
 * High-precision scalar derivative via Ridders' Richardson-extrapolated central difference
 * (Numerical Recipes §5.7). Used for Unit-valued callbacks where `Dual` arithmetic does not
 * apply directly.
 */
function riddersDerivative(f: (x: number) => number, x0: number): number {
  let h = x0 !== 0 ? Math.abs(x0) * 1e-3 : 1e-3;
  const a: number[][] = Array.from({ length: RIDDERS_NTAB }, () =>
    new Array<number>(RIDDERS_NTAB).fill(0)
  );
  const first = (f(x0 + h) - f(x0 - h)) / (2 * h);
  if (!Number.isFinite(first)) return Number.NaN;
  a[0][0] = first;
  let ans = first;
  let err = Number.POSITIVE_INFINITY;

  for (let i = 1; i < RIDDERS_NTAB; i++) {
    h /= RIDDERS_CON;
    const d0 = (f(x0 + h) - f(x0 - h)) / (2 * h);
    if (!Number.isFinite(d0)) break;
    a[0][i] = d0;
    let fac = RIDDERS_CON2;
    for (let j = 1; j <= i; j++) {
      a[j][i] = (a[j - 1][i] * fac - a[j - 1][i - 1]) / (fac - 1);
      fac *= RIDDERS_CON2;
      const errt = Math.max(Math.abs(a[j][i] - a[j - 1][i]), Math.abs(a[j][i] - a[j - 1][i - 1]));
      if (errt <= err) {
        err = errt;
        ans = a[j][i];
      }
    }
    if (Math.abs(a[i][i] - a[i - 1][i - 1]) >= RIDDERS_SAFE * err) break;
  }
  return ans;
}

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

function evaluateUnitDerivative(
  name: string,
  fn: (x: never) => unknown,
  x0Num: number,
  xUnit: UnitInstance | null
): { value: NumericOrUnit; deriv: NumericOrUnit } {
  if (!Number.isFinite(x0Num)) {
    throw new RangeError(`${name}: x0 must be finite`);
  }
  const adapter = createUnitCallbackAdapter(name, fn, xUnit, 'function');
  const y0 = adapter.call(x0Num);
  const yUnit = adapter.getYUnit() ?? null;
  const dy = riddersDerivative(adapter.call, x0Num);
  return {
    value: wrapUnit(y0, yUnit),
    deriv: attachDerivativeUnit(dy, yUnit, xUnit),
  };
}

function evaluateScalarValueAndDerivative(
  name: string,
  fn: (x: never) => unknown,
  x0: NumericOrUnit
): { value: NumericOrUnit; deriv: NumericOrUnit } {
  if (typeof fn !== 'function') throw new TypeError(`${name}: expected a function`);
  if (isUnitValue(x0)) {
    const { value: x0Num, unit: xUnit } = normalizeScalarUnit(name, x0, 'x0');
    return evaluateUnitDerivative(name, fn, x0Num, xUnit);
  }
  if (typeof x0 !== 'number') {
    throw new TypeError(`${name}: x0 must be a number or Unit`);
  }
  let dualResult: unknown;
  let dualError: unknown;
  let threw = false;
  try {
    dualResult = fn(Dual.variable(x0) as never);
  } catch (err) {
    threw = true;
    dualError = err;
  }
  if (!threw && isDual(dualResult)) {
    return { value: dualResult.value, deriv: dualResult.deriv };
  }
  let probe: unknown;
  try {
    probe = fn(x0 as never);
  } catch {
    if (threw) throw dualError;
    throw new TypeError(
      `${name}: the function must return a Dual; use the typed arithmetic functions`
    );
  }
  if (isUnitValue(probe)) {
    return evaluateUnitDerivative(name, fn, x0, null);
  }
  if (threw) throw dualError;
  throw new TypeError(
    `${name}: the function must return a Dual; use the typed arithmetic functions`
  );
}

/**
 * Exact derivative of `fn: ℝ → ℝ` at `x0` (forward-mode AD), or physical-unit
 * derivative `dy / dx` when `x0` or `fn(x0)` carries a `Unit`.
 */
export function derivativeAt(fn: DualFn, x0: number): number;
export function derivativeAt(
  fn: (x: UnitInstance) => NumericOrUnit,
  x0: UnitInstance
): NumericOrUnit;
export function derivativeAt(fn: (x: number) => UnitInstance, x0: number): NumericOrUnit;
export function derivativeAt(
  fn: (x: NumericOrUnit) => NumericOrUnit,
  x0: NumericOrUnit
): NumericOrUnit;
export function derivativeAt(fn: (x: never) => unknown, x0: NumericOrUnit): NumericOrUnit {
  return evaluateScalarValueAndDerivative('derivativeAt', fn, x0).deriv;
}

/**
 * Both the value and the derivative of `fn` at `x0`, supporting plain numbers
 * (forward-mode AD) and physical `Unit` quantities.
 */
export function valueAndDerivativeAt(fn: DualFn, x0: number): { value: number; deriv: number };
export function valueAndDerivativeAt(
  fn: (x: UnitInstance) => NumericOrUnit,
  x0: UnitInstance
): UnitValueAndDerivative;
export function valueAndDerivativeAt(
  fn: (x: number) => UnitInstance,
  x0: number
): UnitValueAndDerivative;
export function valueAndDerivativeAt(
  fn: (x: NumericOrUnit) => NumericOrUnit,
  x0: NumericOrUnit
): { value: number; deriv: number } | UnitValueAndDerivative;
export function valueAndDerivativeAt(
  fn: (x: never) => unknown,
  x0: NumericOrUnit
): { value: number; deriv: number } | UnitValueAndDerivative {
  return evaluateScalarValueAndDerivative('valueAndDerivativeAt', fn, x0);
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
