/**
 * Fits of named curves and general model functions with the names of Mathcad
 * and the Wolfram `Fit`. All return plain parameter vectors or rows with
 * confidence limits.
 */

import {
  extractHeterogeneousUnitVector,
  extractNumericOrUnitVector,
  isUnitValue,
  unitToNumber,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { qrLeastSquares } from '../optimize/validation.js';
import {
  isNestedSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import {
  assertEnoughData,
  requireProbability,
  centralJacobian,
  finiteVector,
  factorGram,
  minimizeResiduals,
  numberFrom,
  readPredictors,
  solveDesign,
  sumSquares,
  tFactor,
  type PredictorInput,
} from './fit-kernel.js';
import { scanShape, signedGrid } from './library-models.js';
import { compileModelExpression } from './model-expression.js';

/** Data of a curve fit: finite and equally long. */
function readCurve(
  fnName: string,
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  parameters: number
): [number[], number[]] {
  const x = finiteVector(fnName, vx, 'vx');
  const y = finiteVector(fnName, vy, 'vy');
  if (x.length !== y.length) throw new RangeError(`${fnName}: vx and vy must have the same length`);
  assertEnoughData(fnName, x.length, parameters);
  return [x, y];
}

function fitFrom(
  fnName: string,
  x: readonly number[],
  y: readonly number[],
  model: (p: readonly number[], x: number) => number,
  guess: SplineVectorInput | undefined,
  size: number,
  start: () => number[]
): number[] {
  const from = guess === undefined ? start() : finiteVector(fnName, guess, 'vg');
  if (from.length !== size) throw new RangeError(`${fnName}: vg must have ${size} entries`);
  return minimizeResiduals(fnName, (p) => x.map((v, i) => model(p, v) - y[i]), from).params;
}

const unitWeights = (x: readonly number[]): number[] => x.map(() => 1);
const range = (x: readonly number[]): number => {
  const size = Math.max(...x) - Math.min(...x);
  return size > 0 ? size : 1;
};

/** `a·e^(b·x) + c` for the options form of `expfit`. @internal */
export function fitShiftedExponential(
  x: SplineVectorInput,
  y: SplineVectorInput,
  guess?: SplineVectorInput
): number[] {
  const [xs, ys] = readCurve('expfit', x, y, 3);
  return fitFrom(
    'expfit',
    xs,
    ys,
    ([a, b, c], v) => a * Math.exp(b * v) + c,
    guess,
    3,
    () => {
      const size = range(xs);
      const top = (b: number): number => Math.max(...xs.map((v) => b * v));
      const { s, c } = scanShape(
        signedGrid(0.01 / size, 60 / size, 40),
        (b) => [xs.map((v) => Math.exp(b * v - top(b))), xs.map(() => 1)],
        ys,
        unitWeights(xs)
      );
      return [c[0] * Math.exp(-top(s)), s, c[1]];
    }
  );
}

/** `a·ln(x + b) + c` for the options form of `logfit`. @internal */
export function fitShiftedLogarithm(
  x: SplineVectorInput,
  y: SplineVectorInput,
  guess?: SplineVectorInput
): number[] {
  const [xs, ys] = readCurve('logfit', x, y, 3);
  return fitFrom(
    'logfit',
    xs,
    ys,
    ([a, b, c], v) => a * Math.log(v + b) + c,
    guess,
    3,
    () => {
      const lowest = Math.min(...xs);
      const size = range(xs);
      // The shift keeps every argument positive.
      const grid = Array.from({ length: 50 }, (_, i) => size * 1e-4 * 1e7 ** (i / 49) - lowest);
      const { s, c } = scanShape(
        grid,
        (b) => [xs.map((v) => Math.log(v + b)), xs.map(() => 1)],
        ys,
        unitWeights(xs)
      );
      return [c[0], s, c[1]];
    }
  );
}

/**
 * Power curve with offset, `y = a·x^b + c` (Mathcad `pwrfit`).
 *
 * `powerfit` fits `a·x^b` without the offset, by a linear fit of the logarithms.
 *
 * @param vx - Abscissae, not negative
 * @param vy - Values
 * @param vg - Initial `[a, b, c]` (default: found by a scan over `b`)
 * @returns `[a, b, c]`
 *
 * @example
 * pwrfit([1, 2, 3, 4], [3, 9, 19, 33]); // [2, 2, 1]
 */
export function pwrfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  vg?: SplineVectorInput
): number[] {
  const [x, y] = readCurve('pwrfit', vx, vy, 3);
  if (x.some((v) => v < 0)) throw new RangeError('pwrfit: vx must not be negative');
  return fitFrom(
    'pwrfit',
    x,
    y,
    ([a, b, c], v) => a * v ** b + c,
    vg,
    3,
    () => {
      const { s, c } = scanShape(
        signedGrid(0.05, 12, 40),
        (b) => [x.map((v) => v ** b), x.map(() => 1)],
        y,
        unitWeights(x)
      );
      return [c[0], s, c[1]];
    }
  );
}

/**
 * Logarithmic curve `y = a·ln(x) + b` (Mathcad `lnfit`).
 *
 * @param vx - Abscissae, positive
 * @param vy - Values
 * @returns `[a, b]`
 *
 * @example
 * lnfit([1, Math.E], [3, 5]); // [2, 3]
 */
export function lnfit(vx: SplineVectorInput, vy: SplineVectorInput): number[] {
  const [x, y] = readCurve('lnfit', vx, vy, 2);
  if (x.some((v) => !(v > 0))) throw new RangeError('lnfit: vx must be positive');
  return fullRank(
    'lnfit',
    x.map((v) => [Math.log(v), 1]),
    y
  );
}

function fullRank(fnName: string, design: number[][], y: readonly number[]): number[] {
  const { beta, rank } = solveDesign(design, y);
  if (rank < design[0].length) {
    throw new RangeError(`${fnName}: the data do not determine all coefficients`);
  }
  return beta;
}

/**
 * Logistic growth curve `y = a / (1 + b·e^(-c·x))` (Mathcad `lgsfit`).
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param vg - Initial `[a, b, c]` (default: found by a scan over `c`)
 * @returns `[a, b, c]`
 *
 * @example
 * lgsfit(t, population, [100, 20, 0.5]);
 */
export function lgsfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  vg?: SplineVectorInput
): number[] {
  const [x, y] = readCurve('lgsfit', vx, vy, 3);
  return fitFrom(
    'lgsfit',
    x,
    y,
    ([a, b, c], v) => a / (1 + b * Math.exp(-c * v)),
    vg,
    3,
    () => {
      // 1 / y is linear in 1 / a and b / a; the weight y^4 restores the error scale of y.
      const size = range(x);
      const top = (c: number): number => Math.max(...x.map((v) => -c * v));
      const largest = Math.max(...y.map(Math.abs)) || 1;
      const { s, c } = scanShape(
        signedGrid(0.05 / size, 80 / size, 60),
        (r) => [x.map(() => 1), x.map((v) => Math.exp(-r * v - top(r)))],
        y.map((v) => (v === 0 ? 0 : largest / v)),
        y.map((v) => (v / largest) ** 4)
      );
      return [largest / c[0], (c[1] / c[0]) * Math.exp(-top(s)), s];
    }
  );
}

/**
 * Sine curve with unit frequency, `y = a·sin(x + b) + c` (Mathcad `sinfit`).
 *
 * The problem is linear in `a·cos b`, `a·sin b` and `c`, so the result is the
 * exact least-squares solution. Without a guess, `a >= 0` and `-π < b <= π`; a
 * guess selects the equivalent solution that is closest to it.
 *
 * @param vx - Abscissae in radians
 * @param vy - Values
 * @param vg - Approximate `[a, b, c]`
 * @returns `[a, b, c]`
 *
 * @example
 * sinfit([0, 1, 2, 3], [1, 2.68, 2.82, 1.28]); // close to [2, 0, 1]
 */
export function sinfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  vg?: SplineVectorInput
): number[] {
  const fnName = 'sinfit';
  const [x, y] = readCurve(fnName, vx, vy, 3);
  const [s, co, c] = fullRank(
    fnName,
    x.map((v) => [Math.sin(v), Math.cos(v), 1]),
    y
  );
  const a = Math.hypot(s, co);
  const b = Math.atan2(co, s);
  if (vg === undefined) return [a, b, c];
  const guess = finiteVector(fnName, vg, 'vg');
  if (guess.length !== 3) throw new RangeError(`${fnName}: vg must have 3 entries`);
  const sign = guess[0] < 0 ? -1 : 1;
  const phase = sign < 0 ? b + Math.PI : b;
  const turns = Math.round((guess[1] - phase) / (2 * Math.PI));
  return [sign * a, phase + 2 * Math.PI * turns, c];
}

const median = (v: readonly number[]): number => {
  const s = [...v].sort((p, q) => p - q);
  const h = s.length >> 1;
  return s.length % 2 === 1 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/**
 * Median-median line, a resistant straight-line fit (Mathcad `medfit`).
 *
 * The points are sorted by `x` and split into three groups; the middle group
 * takes one extra point, the outer groups take two. The slope comes from the
 * medians of the outer groups; the line passes through the average of the
 * three median points.
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @returns `[a, b]` of the line `y = a + b·x`
 *
 * @example
 * medfit([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10, 100]);
 */
export function medfit(vx: SplineVectorInput, vy: SplineVectorInput): [number, number] {
  const [x, y] = readCurve('medfit', vx, vy, 3);
  const order = x.map((_, i) => i).sort((i, j) => x[i] - x[j] || y[i] - y[j]);
  const n = x.length;
  const outer = Math.floor(n / 3) + (n % 3 === 2 ? 1 : 0);
  const groups = [order.slice(0, outer), order.slice(outer, n - outer), order.slice(n - outer)];
  const mx = groups.map((g) => median(g.map((i) => x[i])));
  const my = groups.map((g) => median(g.map((i) => y[i])));
  if (mx[2] === mx[0]) throw new RangeError('medfit: the outer groups have the same median of vx');
  const b = (my[2] - my[0]) / (mx[2] - mx[0]);
  const mean = (v: number[]): number => (v[0] + v[1] + v[2]) / 3;
  return [mean(my) - b * mean(mx), b];
}

/** Basis of a linear fit: one function that returns all terms, or a list of functions. */
export type LinearBasis = ((x: number) => readonly number[]) | readonly ((x: number) => number)[];

/**
 * Linear combination of arbitrary functions (Mathcad `linfit`).
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param F - Function that returns the values of all terms at `x`, or a list of functions
 * @returns Coefficients of the terms
 *
 * @example
 * linfit([0, 1, 2, 3], [1, 2.8, 4.9, 7.1], (x) => [1, x]);
 * linfit(vx, vy, [Math.sin, Math.cos, () => 1]);
 */
export function linfit(vx: SplineVectorInput, vy: SplineVectorInput, F: LinearBasis): number[] {
  const fnName = 'linfit';
  const [x, y] = readCurve(fnName, vx, vy, 1);
  return fullRank(fnName, basisRows(fnName, x, F), y);
}

function basisRows(fnName: string, x: readonly number[], F: LinearBasis): number[][] {
  const list = typeof F === 'function' ? null : F;
  if (
    list !== null &&
    !(Array.isArray(list) && list.length > 0 && list.every((f) => typeof f === 'function'))
  ) {
    throw new TypeError(`${fnName}: F must be a function or a list of functions`);
  }
  const rows = x.map((v) => {
    const row = list === null ? (F as (x: number) => readonly number[])(v) : list.map((f) => f(v));
    return finiteVector(fnName, row, 'F(x)');
  });
  if (rows.some((r) => r.length !== rows[0].length)) {
    throw new RangeError(`${fnName}: F must always return the same number of terms`);
  }
  assertEnoughData(fnName, x.length, rows[0].length);
  return rows;
}

/** Result of a nonlinear fit with `fullOutput: true`. */
export interface GeneralFitResult<P = number> {
  /** Parameters, with the units of the guess values. */
  params: P[];
  /** Covariance matrix of the parameter values, in the units of the guess values. */
  covariance: number[][];
  /** Residuals `y - f(x)`. */
  residuals: number[];
  /** Jacobian of the model. */
  jacobian: number[][];
  /** Root mean squared error `sqrt(rss / dof)`. */
  rmse: number;
  /** Degrees of freedom. */
  dof: number;
  /** The iteration converged. */
  converged: boolean;
}

/**
 * Model function of {@link genfit}: `(x, u) => value`, or a vector with the value and the
 * partial derivatives with respect to the parameters.
 */
export type GeneralModel<Q = number> = (x: Q, u: Q[]) => Q | readonly Q[];

/** Options for {@link genfit}. */
export interface GenfitOptions {
  /** Return covariance, residuals and Jacobian too (default `false`). */
  fullOutput?: boolean;
  /** Largest number of iterations (default `400`). */
  maxIter?: number;
}

/** Numeric view of a model with unit-valued data. */
interface UnitProblem {
  x: number[];
  y: number[];
  guess: number[];
  /** Raw model result, converted to plain numbers. */
  model(i: number, u: number[]): number[];
  /** Attach the units of the guess values. */
  wrap(values: readonly number[]): NumericOrUnit[];
}

/** Vector of numbers or units. */
export type UnitVectorInput = NumericOrUnitVector | Float64Array;

const plainVector = (v: UnitVectorInput): NumericOrUnitVector =>
  v instanceof Float64Array ? Array.from(v) : v;

function readUnitProblem(
  fnName: string,
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  vg: UnitVectorInput,
  F: unknown
): UnitProblem {
  if (typeof F !== 'function') throw new TypeError(`${fnName}: F must be a function`);
  const { values: x, unit: xUnit } = extractNumericOrUnitVector(fnName, plainVector(vx), 'vx');
  const { values: y, unit: yUnit } = extractNumericOrUnitVector(fnName, plainVector(vy), 'vy');
  const { values: guess, units } = extractHeterogeneousUnitVector(fnName, plainVector(vg), 'vg');
  finiteVector(fnName, x, 'vx');
  finiteVector(fnName, y, 'vy');
  finiteVector(fnName, guess, 'vg');
  if (x.length !== y.length) throw new RangeError(`${fnName}: vx and vy must have the same length`);
  assertEnoughData(fnName, x.length, guess.length);
  const wrap = (v: readonly number[]): NumericOrUnit[] =>
    v.map((e, k) => {
      const unit = units[k];
      return unit === null ? e : wrapUnit(e, unit);
    });
  const args = x.map((v): NumericOrUnit => (xUnit === null ? v : wrapUnit(v, xUnit)));
  const call = F as (a: unknown, b: unknown) => unknown;
  const toNumber = (v: unknown, k: number): number => {
    // Entry k > 0 is the derivative with respect to parameter k - 1: times the unit of that
    // parameter it has the unit of y.
    const scale = k === 0 ? null : units[k - 1];
    let value = v;
    if (scale !== null && isUnitValue(v)) value = v.multiply(wrapUnit(1, scale));
    else if (scale !== null && typeof v === 'number') value = wrapUnit(v, scale);
    if (yUnit === null && typeof value === 'number') return value;
    if (yUnit !== null && isUnitValue(value)) {
      return unitToNumber(fnName, value, yUnit, k === 0 ? 'model value' : 'model derivative');
    }
    throw new TypeError(
      `${fnName}: the model must return ${yUnit === null ? 'a number' : 'a Unit'} in entry ${k}`
    );
  };
  return {
    x,
    y,
    guess,
    model: (i, u) => {
      const parameters = wrap(u);
      const out = call(args[i], parameters);
      return Array.isArray(out) ? out.map(toNumber) : [toNumber(out, 0)];
    },
    wrap,
  };
}

/** Covariance `(JᵀJ)⁻¹·rss/dof` at given parameters. */
function inference(
  jacobian: readonly (readonly number[])[],
  residuals: readonly number[],
  absolute = false
): { covariance: number[][]; dof: number; rmse: number } {
  const p = jacobian[0].length;
  const dof = residuals.length - p;
  const variance = dof > 0 ? sumSquares(residuals) / dof : NaN;
  const { factor } = solveDesign(jacobian, residuals);
  return {
    covariance: factorGram(factor, absolute ? 1 : variance),
    dof,
    rmse: Math.sqrt(variance),
  };
}

/**
 * General nonlinear least-squares fit (Mathcad `genfit`).
 *
 * The data, the guess values and the model may carry units.
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param vg - Guess values of the parameters
 * @param F - Model `(x, u)`: the value, or `[value, ∂/∂u0, ∂/∂u1, ...]`
 * @param options - `fullOutput`, `maxIter`
 * @returns Parameters, or a {@link GeneralFitResult} with `fullOutput: true`
 *
 * @example
 * genfit([0, 1, 2, 3], [3, 1.8, 1.1, 0.7], [1, 1], (x, u) => u[0] * Math.exp(-u[1] * x));
 * genfit(vx, vy, [1, 1], (x, u) => [u[0] * Math.exp(-u[1] * x), Math.exp(-u[1] * x), -x * u[0] * Math.exp(-u[1] * x)]);
 */
export function genfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  vg: SplineVectorInput,
  F: GeneralModel,
  options: GenfitOptions & { fullOutput: true }
): GeneralFitResult;
export function genfit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  vg: SplineVectorInput,
  F: GeneralModel,
  options?: GenfitOptions & { fullOutput?: false }
): number[];
export function genfit(
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  vg: UnitVectorInput,
  F: GeneralModel<never>,
  options: GenfitOptions & { fullOutput: true }
): GeneralFitResult<NumericOrUnit>;
export function genfit(
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  vg: UnitVectorInput,
  F: GeneralModel<never>,
  options?: GenfitOptions & { fullOutput?: false }
): NumericOrUnit[];
export function genfit(
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  vg: UnitVectorInput,
  F: GeneralModel | GeneralModel<never>,
  options: GenfitOptions = {}
): NumericOrUnit[] | GeneralFitResult<NumericOrUnit> {
  const fnName = 'genfit';
  const problem = readUnitProblem(fnName, vx, vy, vg, F);
  const { y, guess } = problem;
  const p = guess.length;
  const size = problem.model(0, guess).length;
  if (size !== 1 && size !== p + 1) {
    throw new RangeError(`${fnName}: F must return the value alone or with ${p} derivatives`);
  }
  const residual = (u: number[]): number[] => y.map((v, i) => problem.model(i, u)[0] - v);
  const jacobian =
    size === 1
      ? undefined
      : (u: number[]): number[][] => y.map((_, i) => problem.model(i, u).slice(1));
  const fit = minimizeResiduals(fnName, residual, guess, { jacobian, maxIter: options.maxIter });
  const params = problem.wrap(fit.params);
  if (options.fullOutput !== true) return params;
  return {
    params,
    ...inference(fit.jacobian, fit.residuals),
    residuals: fit.residuals.map((v) => -v),
    jacobian: fit.jacobian,
    converged: fit.converged,
  };
}

/** Options for {@link LeastSquaresFit}. */
export interface LeastSquaresFitOptions {
  /** Standard deviations of the data; they give weights `1 / σ²`. */
  Stdy?: SplineVectorInput;
  /** Bounds of the parameters, one `[lower, upper]` pair per parameter. */
  LBUB?: readonly (readonly [number, number])[];
  /** Relative accuracy of the parameters (default `1e-11`; Mathcad uses `1e-7`). */
  Acc?: number;
}

/** Bounds as two vectors. @internal */
export function readBounds(
  fnName: string,
  bounds: readonly (readonly [number, number])[] | undefined,
  size: number
): { lower?: number[]; upper?: number[] } {
  if (bounds === undefined) return {};
  const rows = toNumericMatrix(fnName, bounds, 'LBUB');
  if (rows.length !== size || rows.some((r) => r.length !== 2 || !(r[0] <= r[1]))) {
    throw new RangeError(`${fnName}: LBUB must hold ${size} pairs with lower <= upper`);
  }
  return { lower: rows.map((r) => r[0]), upper: rows.map((r) => r[1]) };
}

/** Standard deviations: positive and one per data point. @internal */
export function readDeviations(
  fnName: string,
  input: SplineVectorInput | undefined,
  size: number
): number[] | null {
  if (input === undefined) return null;
  const s = finiteVector(fnName, input, 'Stdy');
  if (s.length !== size || s.some((v) => !(v > 0))) {
    throw new RangeError(`${fnName}: Stdy must hold ${size} positive numbers`);
  }
  return s;
}

/**
 * Nonlinear least-squares fit with confidence limits (Mathcad `LeastSquaresFit`).
 *
 * The covariance is scaled by the reduced chi-square, so only the ratios of
 * `Stdy` matter for the limits. Data and guess values may carry units; `Stdy`
 * and `LBUB` are numbers in the units of `vy` and `guess`.
 *
 * @param vx - Abscissae
 * @param vy - Values
 * @param F - Model `(x, b) => y`
 * @param guess - Guess values of the parameters
 * @param conf - Confidence level (default `0.95`)
 * @param options - `Stdy`, `LBUB`, `Acc`
 * @returns One row `[value, lower limit, upper limit]` per parameter
 *
 * @example
 * LeastSquaresFit(vx, vy, (x, b) => b[0] * Math.exp(-b[1] * x), [1, 1], 0.95);
 */
export function LeastSquaresFit(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  F: (x: number, b: number[]) => number,
  guess: SplineVectorInput,
  conf?: number,
  options?: LeastSquaresFitOptions
): [number, number, number][];
export function LeastSquaresFit(
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  F: (x: never, b: never[]) => NumericOrUnit,
  guess: UnitVectorInput,
  conf?: number,
  options?: LeastSquaresFitOptions
): NumericOrUnit[][];
export function LeastSquaresFit(
  vx: UnitVectorInput,
  vy: UnitVectorInput,
  F: ((x: number, b: number[]) => number) | ((x: never, b: never[]) => NumericOrUnit),
  guess: UnitVectorInput,
  conf = 0.95,
  options: LeastSquaresFitOptions = {}
): NumericOrUnit[][] {
  const fnName = 'LeastSquaresFit';
  const level = requireProbability(fnName, 'conf', conf);
  const { x, y, guess: start, model, wrap } = readUnitProblem(fnName, vx, vy, guess, F);
  const sigma = readDeviations(fnName, options.Stdy, x.length);
  const residual = (b: number[]): number[] =>
    y.map((v, i) => (model(i, b)[0] - v) / (sigma?.[i] ?? 1));
  const fit = minimizeResiduals(fnName, residual, start, {
    ...readBounds(fnName, options.LBUB, start.length),
    tol: options.Acc,
  });
  const { covariance, dof } = inference(fit.jacobian, fit.residuals);
  const t = tFactor(level, dof);
  const half = fit.params.map((_, k) => t * Math.sqrt(covariance[k][k]));
  const columns = [
    wrap(fit.params),
    wrap(fit.params.map((b, k) => b - half[k])),
    wrap(fit.params.map((b, k) => b + half[k])),
  ];
  return fit.params.map((_, k) => columns.map((c) => c[k]));
}

/**
 * Confidence limits for the parameters of a fitted model (Mathcad `confidence`).
 *
 * Works for the result of any fit function: `linfit`, `genfit`, `expfit`, ...
 *
 * @param vx - Abscissae of the fit
 * @param vy - Values of the fit
 * @param F - Model `(x, b) => y`
 * @param b - Fitted parameters
 * @param conf - Confidence level (default `0.95`)
 * @returns One row `[lower limit, upper limit]` per parameter
 *
 * @example
 * const b = linfit(vx, vy, (x) => [1, x]);
 * confidence(vx, vy, (x, u) => u[0] + u[1] * x, b);
 */
export function confidence(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  F: (x: number, b: number[]) => number,
  b: SplineVectorInput,
  conf = 0.95
): [number, number][] {
  const fnName = 'confidence';
  const level = requireProbability(fnName, 'conf', conf);
  const { y, guess, model } = readUnitProblem(fnName, vx, vy, b, F);
  const at = (u: number[]): number[] => y.map((_, i) => model(i, u)[0]);
  const fitted = at([...guess]);
  const { covariance, dof } = inference(
    centralJacobian(at, guess),
    y.map((v, i) => v - fitted[i])
  );
  const t = tFactor(level, dof);
  return guess.map((v, k) => {
    const half = t * Math.sqrt(covariance[k][k]);
    return [v - half, v + half];
  });
}

/**
 * Nonlinear fit with several independent variables (Mathcad `multidfit`).
 *
 * @param X - Design matrix, one column per variable
 * @param Y - Results; a matrix holds replicates in its columns, padded with `NaN`
 * @param G - Guess values of the parameters
 * @param F - Model `(x, u) => y` for one row `x` of `X`
 * @returns Parameters
 *
 * @example
 * multidfit([[1, 2], [2, 1], [3, 5], [4, 4]], [5, 4, 13, 12], [1, 1], ([a, b], u) => u[0] * a + u[1] * b);
 */
export function multidfit(
  X: readonly (readonly number[])[],
  Y: PredictorInput,
  G: SplineVectorInput,
  F: (x: number[], u: number[]) => number
): number[] {
  const fnName = 'multidfit';
  if (typeof F !== 'function') throw new TypeError(`${fnName}: F must be a function`);
  const rows = toNumericMatrix(fnName, X, 'X');
  rows.forEach((r) => finiteVector(fnName, r, 'X'));
  const { rows: results } = readPredictors(fnName, Y, 'Y');
  if (rows.length !== results.length) {
    throw new RangeError(`${fnName}: X and Y must have the same number of rows`);
  }
  const at: number[] = [];
  const y: number[] = [];
  results.forEach((row, i) => {
    for (const v of typeof row === 'number' ? [row] : row) {
      if (Number.isNaN(v)) continue;
      at.push(i);
      y.push(v);
    }
  });
  finiteVector(fnName, y, 'Y');
  const guess = finiteVector(fnName, G, 'G');
  assertEnoughData(fnName, y.length, guess.length);
  return minimizeResiduals(
    fnName,
    (u) => {
      const values = rows.map((r) => numberFrom(fnName, F(r, u)));
      return y.map((v, q) => values[at[q]] - v);
    },
    guess
  ).params;
}

/** Fitted function of {@link Fit}; call it with the values of the variables. */
export interface LinearCombinationFit {
  (...x: number[]): number;
  /** Coefficients of the basis functions (`"BestFitParameters"`). */
  readonly coefficients: readonly number[];
  /** Residuals `y - f(x)` (`"FitResiduals"`). */
  readonly fitResiduals: readonly number[];
  /** Predicted values of the data points (`"PredictedResponse"`). */
  readonly predictedResponse: readonly number[];
  /** Values of the basis functions at the data points (`"DesignMatrix"`). */
  readonly designMatrix: readonly (readonly number[])[];
}

/**
 * Least-squares fit of a linear combination of arbitrary functions (Wolfram `Fit`).
 *
 * @param data - Rows `[x1, x2, ..., y]`, or a vector `y` with the implied `x = 1, 2, 3, ...`
 * @param funs - Basis: functions of the variables, or formulas in the names `vars`
 * @param vars - Names of the variables in formulas (default `'x'`)
 * @returns The fitted function; its coefficients and residuals are properties. Dependent
 *   basis functions give the coefficients with the smallest norm
 *
 * @example
 * const f = Fit([[0, 1], [1, 0], [3, 2], [5, 4]], ['1', 'x', 'x^2']);
 * f(4);
 * f.coefficients;
 * Fit(data, [(x, y) => x * y, 'sin(x)', '1'], ['x', 'y']);
 */
export function Fit(
  data: SplineVectorInput | readonly (readonly number[])[],
  funs: readonly (string | ((...x: number[]) => number))[],
  vars: string | readonly string[] = 'x'
): LinearCombinationFit {
  const fnName = 'Fit';
  const names = typeof vars === 'string' ? [vars] : [...vars];
  let points: number[][];
  let y: number[];
  if (isNestedSequence(data)) {
    const rows = toNumericMatrix(fnName, data as readonly (readonly number[])[], 'data');
    if (rows.some((r) => r.length !== rows[0].length || r.length < 2)) {
      throw new RangeError(`${fnName}: every data row must be [x1, ..., y]`);
    }
    points = rows.map((r) => r.slice(0, -1));
    y = rows.map((r) => r[r.length - 1]);
  } else {
    y = toNumericArray(fnName, data, 'data');
    points = y.map((_, i) => [i + 1]);
  }
  if (y.length === 0) throw new RangeError(`${fnName}: data must not be empty`);
  finiteVector(fnName, y, 'y');
  if (!Array.isArray(funs) || funs.length === 0) {
    throw new TypeError(`${fnName}: funs must be a non-empty list`);
  }
  const width = points[0].length;
  const basis = funs.map((f: string | ((...x: number[]) => number)): ((x: number[]) => number) => {
    if (typeof f === 'function') return (x) => numberFrom(fnName, f(...x));
    if (typeof f !== 'string')
      throw new TypeError(`${fnName}: funs must hold functions or formulas`);
    if (names.length !== width) {
      throw new RangeError(
        `${fnName}: the data have ${width} variables, vars names ${names.length}`
      );
    }
    const compiled = compileModelExpression(fnName, f, names, []);
    return (x) => compiled.evaluate([], x);
  });
  const design = points.map((x) =>
    finiteVector(
      fnName,
      basis.map((f) => f(x)),
      'basis values'
    )
  );
  const scale = basis.map((_, j) => Math.sqrt(sumSquares(design.map((r) => r[j]))));
  const regular = solveDesign(design, y);
  const coefficients =
    regular.rank === basis.length && scale.every((s) => s > 0)
      ? regular.beta
      : qrLeastSquares(design, y).x;
  const combine = (row: readonly number[]): number =>
    row.reduce((acc, v, j) => acc + v * coefficients[j], 0);
  const predictedResponse = design.map(combine);
  const f = (...x: number[]): number => {
    if (x.length !== width) throw new RangeError(`${fnName}: expected ${width} arguments`);
    return combine(basis.map((b) => b(x)));
  };
  return Object.assign(f, {
    coefficients,
    fitResiduals: y.map((v, i) => v - predictedResponse[i]),
    predictedResponse,
    designMatrix: design,
  });
}
