/**
 * Fit types and fit objects of the MATLAB Curve Fitting Toolbox: `fittype`,
 * `cfit`, `sfit`, `confint`, `predint`, and the fits `fitCurve` and
 * `fitSurface` that create them.
 */

import { toNumericArray, type SplineVectorInput } from '../splines-and-interpolation/helpers.js';
import { quadgk } from '../quadrature/quad-vec.js';
import {
  assertEnoughData,
  requireProbability,
  centralJacobian,
  finiteVector,
  factorGram,
  minimizeResiduals,
  numberFrom,
  quadraticForm,
  solveDesign,
  sumSquares,
} from './fit-kernel.js';
import { libraryModel, surfaceTerms, type Jet } from './library-models.js';
import { compileModelExpression } from './model-expression.js';
import { boundFactor, spansConstant } from './nonlinear-regression.js';

/** Options for {@link fittype}. */
export interface FittypeOptions {
  /** Names of the independent variables: one for a curve, two for a surface (default `'x'`). */
  independent?: string | readonly [string, string];
  /** Name of the dependent variable (default `'y'`, `'z'` for a surface). */
  dependent?: string;
  /**
   * Names of the coefficients. Default for a formula: all other names, sorted. Required for a
   * function; for a list of linear terms the default is `a`, `b`, ...
   */
  coefficients?: readonly string[];
  /** Names of problem parameters, which are given at the fit and not estimated. */
  problem?: string | readonly string[];
}

/** Model as a function of the coefficients and the independent variables. */
export type FitFunction = (coefficients: readonly number[], x: number, y: number) => number;

/** Model description created by {@link fittype}. */
export class FitType {
  /** `'library'`, `'custom'`, or `'linear'` for a list of linear terms. */
  public readonly category: 'library' | 'custom' | 'linear';
  /** Library name, or `'custom'`. */
  public readonly name: string;
  /** Formula, or `null` for a function. */
  public readonly formula: string | null;
  /** Names of the coefficients. */
  public readonly coefficients: readonly string[];
  /** Names of the problem parameters. */
  public readonly problem: readonly string[];
  /** Names of the independent variables. */
  public readonly independent: readonly string[];
  /** Name of the dependent variable. */
  public readonly dependent: string;
  /** The model is linear in its coefficients. */
  public readonly linear: boolean;
  /** @internal */
  public readonly parts: FitTypeParts;

  /** Create the object from its parts. @internal */
  public constructor(parts: FitTypeParts) {
    this.category = parts.category;
    this.name = parts.name;
    this.formula = parts.formula;
    this.coefficients = parts.coefficients;
    this.problem = parts.problem;
    this.independent = parts.independent;
    this.dependent = parts.dependent;
    this.linear = parts.basis !== undefined;
    this.parts = parts;
  }

  /**
   * Value of the model.
   *
   * @param coefficients - One value per coefficient
   * @param x - First independent variable
   * @param y - Second independent variable (surfaces)
   * @param problem - Values of the problem parameters
   */
  public evaluate(
    coefficients: readonly number[],
    x: number,
    y = 0,
    problem: readonly number[] = []
  ): number {
    if (coefficients.length !== this.coefficients.length) {
      throw new RangeError(`FitType: expected ${this.coefficients.length} coefficients`);
    }
    if (problem.length !== this.problem.length) {
      throw new RangeError(`FitType: expected ${this.problem.length} problem parameters`);
    }
    return this.parts.evaluate(coefficients, x, y, problem);
  }
}

/** Implementation of a {@link FitType}. @internal */
export interface FitTypeParts {
  category: 'library' | 'custom' | 'linear';
  name: string;
  formula: string | null;
  coefficients: readonly string[];
  problem: readonly string[];
  independent: readonly string[];
  dependent: string;
  evaluate(c: readonly number[], x: number, y: number, problem: readonly number[]): number;
  /** Columns of the design for a model that is linear in the coefficients. */
  basis?(x: number, y: number, problem: readonly number[]): number[];
  jet?(c: readonly number[], x: number): Jet;
  antiderivative?(c: readonly number[], x: number): number;
  start?(x: readonly number[], y: readonly number[], w: readonly number[]): number[];
  /** Exponents of a polynomial surface. */
  terms?: readonly (readonly [number, number])[];
}

const falling = (n: number, k: number): number => {
  let f = 1;
  for (let i = 0; i < k; i++) f *= n - i;
  return f;
};

/** `d^k/dx^k x^n` */
const monomial = (x: number, n: number, k = 0): number =>
  n < k ? 0 : falling(n, k) * x ** (n - k);

/**
 * Describe a curve or surface model (MATLAB `fittype`).
 *
 * Library names: `poly1`-`poly9`, `exp1`, `exp2`, `power1`, `power2`,
 * `gauss1`-`gauss8`, `sin1`-`sin8`, `fourier1`-`fourier8`, `rat01`-`rat55`,
 * `weibull`, and the surfaces `poly11`-`poly55` (degree in `x`, degree in `y`).
 *
 * @param model - Library name, formula, function `(coefficients, x, y) => value`, or a list of
 *   terms for a model that is linear in its coefficients, such as `['sin(x)', 'x', '1']`
 * @param options - `independent`, `dependent`, `coefficients`, `problem`
 * @returns The fit type
 *
 * @example
 * fittype('exp2').formula; // 'a*exp(b*x) + c*exp(d*x)'
 * fittype('a*exp(-b*t) + c', { independent: 't' }).coefficients; // ['a', 'b', 'c']
 * fittype(['x^2', '1']).linear; // true
 */
export function fittype(
  model: string | FitFunction | readonly string[],
  options: FittypeOptions = {}
): FitType {
  const fnName = 'fittype';
  const independent =
    options.independent === undefined
      ? null
      : typeof options.independent === 'string'
        ? [options.independent]
        : [...options.independent];
  if (independent !== null && (independent.length < 1 || independent.length > 2)) {
    throw new RangeError(`${fnName}: a model has one or two independent variables`);
  }
  const problem =
    options.problem === undefined
      ? []
      : typeof options.problem === 'string'
        ? [options.problem]
        : [...options.problem];
  const names = independent ?? ['x'];
  const dependent = options.dependent ?? (names.length === 2 ? 'z' : 'y');
  const assertNames = (count: number): void => {
    const given = options.coefficients;
    if (given !== undefined && given.length !== count) {
      throw new RangeError(`${fnName}: expected ${count} coefficient names, got ${given.length}`);
    }
  };

  if (typeof model === 'string') {
    const text = model.trim();
    const terms = surfaceTerms(text);
    if (terms !== null) {
      const coefficients = terms.map(([i, j]) => `p${i}${j}`);
      const evaluate = (c: readonly number[], x: number, y: number): number =>
        terms.reduce((acc, [i, j], k) => acc + c[k] * x ** i * y ** j, 0);
      return new FitType({
        category: 'library',
        name: text,
        formula: terms
          .map(([i, j], k) =>
            [
              coefficients[k],
              i === 0 ? '' : i === 1 ? 'x' : `x^${i}`,
              j === 0 ? '' : j === 1 ? 'y' : `y^${j}`,
            ]
              .filter(Boolean)
              .join('*')
          )
          .join(' + '),
        coefficients,
        problem: [],
        independent: ['x', 'y'],
        dependent: options.dependent ?? 'z',
        evaluate,
        basis: (x, y) => terms.map(([i, j]) => x ** i * y ** j),
        terms,
      });
    }
    const library = libraryModel(text);
    if (library !== null) {
      return new FitType({
        category: 'library',
        name: text,
        formula: library.formula,
        coefficients: library.coefficients,
        problem: [],
        independent: ['x'],
        dependent: options.dependent ?? 'y',
        evaluate: (c, x) => library.jet(c, x)[0],
        basis: library.linear
          ? (x) => library.coefficients.map((_, i, all) => x ** (all.length - 1 - i))
          : undefined,
        jet: library.jet,
        antiderivative: library.antiderivative,
        start: library.start,
      });
    }
    if (/^[A-Za-z]+\d*$/.test(text) && text !== names[0] && options.coefficients === undefined) {
      throw new RangeError(`${fnName}: unknown library model ${text}`);
    }
    const all = [...names, ...problem];
    const formula = compileModelExpression(fnName, text, all, options.coefficients);
    if (formula.coefficients.length === 0) {
      throw new RangeError(`${fnName}: the formula has no coefficients`);
    }
    for (const name of names) {
      if (!formula.usedPredictors.includes(name)) {
        throw new RangeError(`${fnName}: the formula does not depend on ${name}`);
      }
    }
    return new FitType({
      category: 'custom',
      name: 'custom',
      formula: text,
      coefficients: formula.coefficients,
      problem,
      independent: names,
      dependent,
      evaluate: (c, x, y, extra) =>
        formula.evaluate(c, names.length === 2 ? [x, y, ...extra] : [x, ...extra]),
    });
  }
  if (typeof model === 'function') {
    if (options.coefficients === undefined || options.coefficients.length === 0) {
      throw new TypeError(`${fnName}: a function needs the option coefficients`);
    }
    if (problem.length > 0) {
      throw new RangeError(`${fnName}: problem parameters need a formula; use a closure instead`);
    }
    return new FitType({
      category: 'custom',
      name: 'custom',
      formula: null,
      coefficients: [...options.coefficients],
      problem,
      independent: names,
      dependent,
      evaluate: (c, x, y) => numberFrom(fnName, model([...c], x, y)),
    });
  }
  if (!Array.isArray(model) || model.length === 0 || !model.every((t) => typeof t === 'string')) {
    throw new TypeError(
      `${fnName}: model must be a name, a formula, a function or a list of terms`
    );
  }
  assertNames(model.length);
  const all = [...names, ...problem];
  const compiled = (model as readonly string[]).map((t) =>
    compileModelExpression(fnName, t, all, [])
  );
  const basis = (x: number, y: number, extra: readonly number[]): number[] => {
    const at = names.length === 2 ? [x, y, ...extra] : [x, ...extra];
    return compiled.map((t) => t.evaluate([], at));
  };
  const coefficients =
    options.coefficients ??
    model.map((_, i) => (i < 26 ? String.fromCharCode(97 + i) : `a${i - 25}`));
  return new FitType({
    category: 'linear',
    name: 'custom',
    formula: (model as readonly string[]).map((t, i) => `${coefficients[i]}*(${t})`).join(' + '),
    coefficients: [...coefficients],
    problem,
    independent: names,
    dependent,
    evaluate: (c, x, y, extra) => basis(x, y, extra).reduce((acc, v, i) => acc + v * c[i], 0),
    basis,
  });
}

/** Goodness of fit. */
export interface GoodnessOfFit {
  /** Weighted sum of squared residuals. */
  sse: number;
  /** Coefficient of determination. */
  rsquare: number;
  /** Degrees of freedom of the error. */
  dfe: number;
  /** Coefficient of determination, adjusted for the degrees of freedom. */
  adjrsquare: number;
  /** Root mean squared error. */
  rmse: number;
}

/** Statistics that a fit adds to its object. */
export interface FitStatistics {
  /** Goodness of fit. */
  gof: GoodnessOfFit;
  /** Covariance matrix of the coefficients. */
  covariance: number[][];
  /** Residuals `y - f(x)` of the points in use. */
  residuals: number[];
  /** Jacobian of the (weighted) model. */
  jacobian: number[][];
  /** The iteration converged; always `true` for a linear model. */
  converged: boolean;
  /** Number of iterations; `0` for a linear model. */
  iterations: number;
  /** Zero-based indices of the coefficients that stopped at a bound. */
  atBound: number[];
}

abstract class FitObject {
  /** Model of the fit. */
  public readonly type: FitType;
  /** Values of the coefficients. */
  public readonly coefficients: readonly number[];
  /** Values of the problem parameters. */
  public readonly problem: readonly number[];
  /** Statistics, or `null` for an object that does not come from a fit. */
  public readonly statistics: FitStatistics | null;

  protected constructor(
    fnName: string,
    type: FitType,
    coefficients: SplineVectorInput,
    problem: SplineVectorInput,
    statistics: FitStatistics | null
  ) {
    if (!(type instanceof FitType)) throw new TypeError(`${fnName}: type must be a FitType`);
    this.type = type;
    this.coefficients = finiteVector(fnName, coefficients, 'coefficients');
    this.problem = finiteVector(fnName, problem, 'problem');
    this.statistics = statistics;
    if (this.coefficients.length !== type.coefficients.length) {
      throw new RangeError(`${fnName}: expected ${type.coefficients.length} coefficients`);
    }
    if (this.problem.length !== type.problem.length) {
      throw new RangeError(`${fnName}: expected ${type.problem.length} problem parameters`);
    }
  }

  protected value(x: number, y: number): number {
    return this.type.parts.evaluate(this.coefficients, x, y, this.problem);
  }

  /** Coefficients by name. */
  public coeffs(): Record<string, number> {
    return Object.fromEntries(this.type.coefficients.map((n, k) => [n, this.coefficients[k]]));
  }

  /** Derivatives of the model with respect to the coefficients, one row per point. @internal */
  public sensitivities(x: readonly number[], y: readonly number[]): number[][] {
    const { basis, evaluate } = this.type.parts;
    if (basis !== undefined) return x.map((v, i) => basis(v, y[i], this.problem));
    return centralJacobian(
      (c) => x.map((v, i) => evaluate(c, v, y[i], this.problem)),
      this.coefficients
    );
  }
}

/** Fitted or given curve, created by {@link cfit} or {@link fitCurve}. */
export class CurveFitObject extends FitObject {
  /** Create the object from its parts. @internal */
  public constructor(
    type: FitType,
    coefficients: SplineVectorInput,
    problem: SplineVectorInput = [],
    statistics: FitStatistics | null = null
  ) {
    super('cfit', type, coefficients, problem, statistics);
    if (type.independent.length !== 1) {
      throw new RangeError('cfit: the fit type has two independent variables; use sfit');
    }
  }

  /**
   * Values of the curve.
   *
   * @param x - Point or points
   */
  public evaluate(x: number): number;
  public evaluate(x: SplineVectorInput): number[];
  public evaluate(x: number | SplineVectorInput): number | number[] {
    if (typeof x === 'number') return this.value(x, 0);
    return toNumericArray('cfit', x, 'x').map((v) => this.value(v, 0));
  }

  /**
   * First and second derivatives (MATLAB `differentiate`).
   *
   * Library models use the exact derivatives, other models a five-point
   * difference with a relative error of about `1e-10` for `fx` and `1e-6` for `fxx`.
   *
   * @param x - Point or points
   * @returns `fx` and `fxx`, one value per point
   */
  public differentiate(x: number | SplineVectorInput): { fx: number[]; fxx: number[] } {
    const pts = typeof x === 'number' ? [x] : toNumericArray('cfit.differentiate', x, 'x');
    const { jet } = this.type.parts;
    const jets = pts.map((v): Jet => {
      if (jet !== undefined) return jet(this.coefficients, v);
      const size = Math.max(Math.abs(v), 1e-3);
      const f = (u: number): number => this.value(u, 0);
      const first = (h: number): number =>
        (f(v - 2 * h) - f(v + 2 * h) + 8 * (f(v + h) - f(v - h))) / (12 * h);
      const h = 2e-3 * size;
      const second =
        (16 * (f(v + h) + f(v - h)) - f(v + 2 * h) - f(v - 2 * h) - 30 * f(v)) / (12 * h * h);
      return [f(v), first(5e-4 * size), second];
    });
    return { fx: jets.map((j) => j[1]), fxx: jets.map((j) => j[2]) };
  }

  /**
   * Integral of the curve from `x0` to each point (MATLAB `integrate`).
   *
   * @param x - Upper limits
   * @param x0 - Lower limit
   */
  public integrate(x: number, x0: number): number;
  public integrate(x: SplineVectorInput, x0: number): number[];
  public integrate(x: number | SplineVectorInput, x0: number): number | number[] {
    const fnName = 'cfit.integrate';
    if (typeof x0 !== 'number') throw new TypeError(`${fnName}: x0 must be a number`);
    const { antiderivative } = this.type.parts;
    const to = (v: number): number => {
      if (Number.isNaN(v + x0)) return NaN;
      if (antiderivative !== undefined) {
        return antiderivative(this.coefficients, v) - antiderivative(this.coefficients, x0);
      }
      const options = { absTol: 1e-13, relTol: 1e-12 };
      const result = quadgk(
        (u: number) => this.value(u, 0),
        Math.min(x0, v),
        Math.max(x0, v),
        options
      );
      return v >= x0 ? result.value : -result.value;
    };
    return typeof x === 'number' ? to(x) : toNumericArray(fnName, x, 'x').map(to);
  }
}

/** Fitted or given surface, created by {@link sfit} or {@link fitSurface}. */
export class SurfaceFitObject extends FitObject {
  /** Create the object from its parts. @internal */
  public constructor(
    type: FitType,
    coefficients: SplineVectorInput,
    problem: SplineVectorInput = [],
    statistics: FitStatistics | null = null
  ) {
    super('sfit', type, coefficients, problem, statistics);
    if (type.independent.length !== 2) {
      throw new RangeError('sfit: the fit type has one independent variable; use cfit');
    }
  }

  /**
   * Values of the surface at the points `(x[i], y[i])`.
   *
   * @param x - First coordinates
   * @param y - Second coordinates
   */
  public evaluate(x: number, y: number): number;
  public evaluate(x: SplineVectorInput, y: SplineVectorInput): number[];
  public evaluate(x: number | SplineVectorInput, y: number | SplineVectorInput): number | number[] {
    if (typeof x === 'number' && typeof y === 'number') return this.value(x, y);
    const [a, b] = readPairs('sfit', x as SplineVectorInput, y as SplineVectorInput);
    return a.map((v, i) => this.value(v, b[i]));
  }

  /**
   * Partial derivatives (MATLAB `differentiate`), exact for polynomial surfaces
   * and five-point differences for other models.
   *
   * @param x - First coordinates
   * @param y - Second coordinates
   */
  public differentiate(
    x: SplineVectorInput,
    y: SplineVectorInput
  ): Record<'fx' | 'fy' | 'fxx' | 'fxy' | 'fyy', number[]> {
    const [a, b] = readPairs('sfit.differentiate', x, y);
    const { terms } = this.type.parts;
    const partial = (dx: number, dy: number): number[] =>
      a.map((u, q) => {
        const v = b[q];
        if (terms !== undefined) {
          return terms.reduce(
            (acc, [i, j], k) =>
              acc + this.coefficients[k] * monomial(u, i, dx) * monomial(v, j, dy),
            0
          );
        }
        const step = (at: number, order: number): number =>
          (dx + dy === 1 ? 5e-4 : 2e-3) * (order === 0 ? 0 : Math.max(Math.abs(at), 1e-3));
        const [h, l] = [step(u, dx), step(v, dy)];
        const along = (order: number, f: (s: number) => number, d: number): number => {
          if (order === 0) return f(0);
          if (order === 1) return (f(-2 * d) - f(2 * d) + 8 * (f(d) - f(-d))) / (12 * d);
          return (16 * (f(d) + f(-d)) - f(2 * d) - f(-2 * d) - 30 * f(0)) / (12 * d * d);
        };
        return along(dx, (s) => along(dy, (r) => this.value(u + s, v + r), l), h);
      });
    return {
      fx: partial(1, 0),
      fy: partial(0, 1),
      fxx: partial(2, 0),
      fxy: partial(1, 1),
      fyy: partial(0, 2),
    };
  }

  /**
   * Integral of the surface over a rectangle (MATLAB `quad2d` of an `sfit`).
   *
   * @param xRange - Limits of `x`
   * @param yRange - Limits of `y`
   */
  public integrate(xRange: readonly [number, number], yRange: readonly [number, number]): number {
    finiteVector('sfit.integrate', [...xRange, ...yRange], 'limits');
    const options = { absTol: 1e-12, relTol: 1e-10 };
    const along = (f: (u: number) => number, [a, b]: readonly [number, number]): number => {
      if (a === b) return 0;
      const { value } = quadgk(f, Math.min(a, b), Math.max(a, b), options);
      return b > a ? value : -value;
    };
    return along((u) => along((v) => this.value(u, v), yRange), xRange);
  }
}

function readPairs(
  fnName: string,
  x: SplineVectorInput,
  y: SplineVectorInput
): [number[], number[]] {
  const a = toNumericArray(fnName, x, 'x');
  const b = toNumericArray(fnName, y, 'y');
  if (a.length !== b.length) throw new RangeError(`${fnName}: x and y must have the same length`);
  return [a, b];
}

/**
 * Curve object from a fit type and coefficient values (MATLAB `cfit`).
 *
 * The object has no fit statistics; use {@link fitCurve} for a fit to data.
 *
 * @param type - Fit type, or the first argument of {@link fittype}
 * @param coefficients - Values of the coefficients
 * @param problem - Values of the problem parameters
 *
 * @example
 * const f = cfit('poly2', [1, 0, -2]);
 * f.evaluate(3); // 7
 * f.integrate(3, 0); // 3
 */
export function cfit(
  type: FitType | string,
  coefficients: SplineVectorInput,
  problem: SplineVectorInput = []
): CurveFitObject {
  return new CurveFitObject(asType(type), coefficients, problem);
}

/**
 * Surface object from a fit type and coefficient values (MATLAB `sfit`).
 *
 * @param type - Fit type, or the name of a polynomial surface
 * @param coefficients - Values of the coefficients
 * @param problem - Values of the problem parameters
 *
 * @example
 * const f = sfit('poly11', [1, 2, 3]); // 1 + 2 x + 3 y
 * f.evaluate(1, 1); // 6
 */
export function sfit(
  type: FitType | string,
  coefficients: SplineVectorInput,
  problem: SplineVectorInput = []
): SurfaceFitObject {
  return new SurfaceFitObject(asType(type), coefficients, problem);
}

const asType = (type: FitType | string): FitType =>
  typeof type === 'string' ? fittype(type) : type;

/** Options for {@link fitCurve} and {@link fitSurface}. */
export interface FitObjectOptions {
  /** Non-negative weights of the data points. */
  weights?: SplineVectorInput;
  /** Initial coefficients; needed for a custom nonlinear model. */
  startPoint?: SplineVectorInput;
  /** Lower bounds of the coefficients. */
  lower?: SplineVectorInput;
  /** Upper bounds of the coefficients. */
  upper?: SplineVectorInput;
  /** Points to leave out: a mask as from {@link excludedata}, or zero-based indices. */
  exclude?: readonly boolean[] | readonly number[];
  /** Values of the problem parameters. */
  problem?: SplineVectorInput;
  /** Largest number of iterations (default `400`). */
  maxIter?: number;
  /** Relative step at which the iteration stops (default `1e-11`). */
  tol?: number;
}

function fitObject(
  fnName: string,
  type: FitType,
  x: readonly number[],
  y: readonly number[],
  z: readonly number[],
  options: FitObjectOptions
): { coefficients: number[]; problem: number[]; statistics: FitStatistics } {
  const n = z.length;
  const p = type.coefficients.length;
  const read = (
    input: SplineVectorInput | undefined,
    size: number,
    label: string
  ): number[] | null => {
    if (input === undefined) return null;
    const v = toNumericArray(fnName, input, label);
    if (v.length !== size) throw new RangeError(`${fnName}: ${label} must have ${size} entries`);
    if (v.some(Number.isNaN)) throw new RangeError(`${fnName}: ${label} must not hold NaN`);
    return v;
  };
  const problem = read(options.problem ?? [], type.problem.length, 'problem') ?? [];
  const weights = read(options.weights, n, 'weights') ?? new Array<number>(n).fill(1);
  if (weights.some((v) => !(v >= 0 && v < Infinity))) {
    throw new RangeError(`${fnName}: weights must be finite and not negative`);
  }
  const drop = new Set<number>();
  (options.exclude ?? []).forEach((v: boolean | number, i: number) => {
    if (typeof v === 'boolean') {
      if (v) drop.add(i);
    } else if (!Number.isInteger(v) || v < 0 || v >= n) {
      throw new RangeError(`${fnName}: exclude must hold indices from 0 to ${n - 1}`);
    } else {
      drop.add(v);
    }
  });
  const use = z.map((_, i) => i).filter((i) => !drop.has(i) && weights[i] > 0);
  assertEnoughData(fnName, use.length, p);
  const [xs, ys, zs] = [x, y, z].map((v) => use.map((i) => v[i]));
  const w = use.map((i) => weights[i]);
  const root = w.map(Math.sqrt);
  const lower = read(options.lower, p, 'lower') ?? undefined;
  const upper = read(options.upper, p, 'upper') ?? undefined;
  if (lower?.some((v, k) => v > (upper?.[k] ?? Infinity))) {
    throw new RangeError(`${fnName}: lower must not exceed upper`);
  }
  const { basis, evaluate, start } = type.parts;
  const bounded = [...(lower ?? []), ...(upper ?? [])].some(Number.isFinite);
  const design = basis === undefined ? null : xs.map((v, i) => basis(v, ys[i], problem));
  const weighted = design?.map((row, i) => row.map((v) => v * root[i]));
  const model = (c: readonly number[]): number[] =>
    xs.map((v, i) => evaluate(c, v, ys[i], problem));

  let coefficients: number[];
  let jacobian: number[][];
  let converged = true;
  let iterations = 0;
  if (weighted !== undefined && !bounded) {
    const solution = solveDesign(
      weighted,
      zs.map((v, i) => v * root[i])
    );
    if (solution.rank < p) {
      throw new RangeError(`${fnName}: the data do not determine all ${p} coefficients`);
    }
    coefficients = solution.beta;
    jacobian = weighted;
  } else {
    let from = read(options.startPoint, p, 'startPoint');
    if (from === null) {
      if (weighted !== undefined) from = new Array<number>(p).fill(0);
      else if (start !== undefined) from = start(xs, zs, w);
      else throw new TypeError(`${fnName}: a custom model needs the option startPoint`);
    }
    const fit = minimizeResiduals(
      fnName,
      (c) => model(c).map((v, i) => root[i] * (v - zs[i])),
      from,
      {
        lower,
        upper,
        maxIter: options.maxIter,
        tol: options.tol,
        jacobian: weighted === undefined ? undefined : (): number[][] => weighted,
      }
    );
    coefficients = fit.params;
    jacobian = fit.jacobian;
    converged = fit.converged;
    iterations = fit.iterations;
  }
  // As in MATLAB, a coefficient at its bound counts as fixed.
  const atBound = coefficients
    .map((_, k) => k)
    .filter((k) => coefficients[k] === lower?.[k] || coefficients[k] === upper?.[k]);
  const free = coefficients.map((_, k) => k).filter((k) => !atBound.includes(k));
  const fitted = model(coefficients);
  const residuals = zs.map((v, i) => v - fitted[i]);
  const sse = sumSquares(residuals.map((v, i) => root[i] * v));
  const dfe = use.length - free.length;
  const total = w.reduce((a, b) => a + b, 0);
  const mean = zs.reduce((acc, v, i) => acc + w[i] * v, 0) / total;
  const sst = zs.reduce((acc, v, i) => acc + w[i] * (v - mean) ** 2, 0);
  const mse = dfe > 0 ? sse / dfe : NaN;
  const { factor } = solveDesign(
    jacobian.map((row) => free.map((k) => row[k])),
    jacobian.map(() => 0)
  );
  const inner = factorGram(factor, mse);
  const covariance = coefficients.map(() => new Array<number>(p).fill(0));
  free.forEach((k, a) => {
    free.forEach((l, b) => {
      covariance[k][l] = inner[a][b];
    });
  });
  return {
    coefficients,
    problem,
    statistics: {
      gof: {
        sse,
        rsquare: 1 - sse / sst,
        dfe,
        adjrsquare: dfe > 0 ? 1 - (mse * (use.length - 1)) / sst : NaN,
        rmse: Math.sqrt(mse),
      },
      covariance,
      residuals,
      jacobian,
      converged,
      iterations,
      atBound,
    },
  };
}

/**
 * Fit a curve to data; the result is a {@link cfit} object with statistics
 * (MATLAB `fit(x, y, type)`; the name `fit` belongs to another function here).
 *
 * @param x - Abscissae
 * @param y - Values
 * @param type - Fit type, or the first argument of {@link fittype}
 * @param options - `weights`, `startPoint`, `lower`, `upper`, `exclude`, `problem`, ...
 *
 * @example
 * const f = fitCurve([0, 1, 2, 3, 4], [1.1, 2.9, 5.2, 7.1, 8.8], 'poly1');
 * f.coeffs(); // { p1: ..., p2: ... }
 * confint(f);
 * predint(f, [5]);
 */
export function fitCurve(
  x: SplineVectorInput,
  y: SplineVectorInput,
  type: FitType | string,
  options: FitObjectOptions = {}
): CurveFitObject {
  const fnName = 'fitCurve';
  const xs = finiteVector(fnName, x, 'x');
  const ys = finiteVector(fnName, y, 'y');
  if (xs.length !== ys.length) throw new RangeError(`${fnName}: x and y must have the same length`);
  const model = asType(type);
  if (model.independent.length !== 1)
    throw new RangeError(`${fnName}: use fitSurface for a surface`);
  const { coefficients, problem, statistics } = fitObject(fnName, model, xs, xs, ys, options);
  return new CurveFitObject(model, coefficients, problem, statistics);
}

/**
 * Fit a surface to scattered data; the result is an {@link sfit} object with statistics
 * (MATLAB `fit([x, y], z, type)`).
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Values
 * @param type - Fit type, or the name of a polynomial surface
 * @param options - As for {@link fitCurve}
 *
 * @example
 * const f = fitSurface([0, 1, 0, 1], [0, 0, 1, 1], [1, 3, 4, 6], 'poly11');
 * f.coefficients; // [1, 2, 3]
 */
export function fitSurface(
  x: SplineVectorInput,
  y: SplineVectorInput,
  z: SplineVectorInput,
  type: FitType | string,
  options: FitObjectOptions = {}
): SurfaceFitObject {
  const fnName = 'fitSurface';
  const [xs, ys, zs] = [
    finiteVector(fnName, x, 'x'),
    finiteVector(fnName, y, 'y'),
    finiteVector(fnName, z, 'z'),
  ];
  if (xs.length !== zs.length || ys.length !== zs.length) {
    throw new RangeError(`${fnName}: x, y and z must have the same length`);
  }
  const model = asType(type);
  if (model.independent.length !== 2) throw new RangeError(`${fnName}: use fitCurve for a curve`);
  const { coefficients, problem, statistics } = fitObject(fnName, model, xs, ys, zs, options);
  return new SurfaceFitObject(model, coefficients, problem, statistics);
}

function requireStatistics(
  fnName: string,
  fitobject: CurveFitObject | SurfaceFitObject
): FitStatistics {
  if (!(fitobject instanceof FitObject)) {
    throw new TypeError(`${fnName}: expected a cfit or sfit object`);
  }
  const { statistics } = fitobject;
  if (statistics === null) {
    throw new RangeError(`${fnName}: the object does not come from a fit`);
  }
  if (!(statistics.gof.dfe > 0)) {
    throw new RangeError(`${fnName}: needs more data points than coefficients`);
  }
  return statistics;
}

/**
 * Confidence intervals of the coefficients of a fit (MATLAB `confint`).
 *
 * @param fitobject - Result of {@link fitCurve} or {@link fitSurface}
 * @param level - Confidence level (default `0.95`)
 * @returns Two rows: lower and upper bounds; `NaN` for a coefficient at a bound
 *
 * @example
 * const [lower, upper] = confint(fitCurve(x, y, 'exp1'));
 */
export function confint(
  fitobject: CurveFitObject | SurfaceFitObject,
  level = 0.95
): [number[], number[]] {
  const fnName = 'confint';
  const { covariance, gof, atBound } = requireStatistics(fnName, fitobject);
  const t = boundFactor(requireProbability(fnName, 'level', level), gof.dfe, 1, false, false, true);
  const half = covariance.map((row, k) => (atBound.includes(k) ? NaN : t * Math.sqrt(row[k])));
  const c = fitobject.coefficients;
  return [c.map((v, k) => v - half[k]), c.map((v, k) => v + half[k])];
}

/** Options for {@link predint}. */
export interface PredintOptions {
  /** Confidence level (default `0.95`). */
  level?: number;
  /** `'observation'` for new observations (default), `'functional'` for the fitted function. */
  intopt?: 'observation' | 'functional';
  /** `'on'` for simultaneous bounds on all points (default `'off'`). */
  simopt?: 'on' | 'off';
}

/**
 * Prediction intervals of a fit (MATLAB `predint`).
 *
 * @param fitobject - Result of {@link fitCurve} or {@link fitSurface}
 * @param x - Points of a curve; `[x, y]` pairs for a surface
 * @param options - `level`, `intopt`, `simopt`
 * @returns `[lower, upper]` per point
 *
 * @example
 * predint(f, [5, 6], { intopt: 'functional' });
 */
export function predint(
  fitobject: CurveFitObject | SurfaceFitObject,
  x: SplineVectorInput | readonly (readonly [number, number])[],
  options: PredintOptions = {}
): [number, number][] {
  const fnName = 'predint';
  const { covariance, gof, jacobian } = requireStatistics(fnName, fitobject);
  const { level = 0.95, intopt = 'observation', simopt = 'off' } = options;
  requireProbability(fnName, 'level', level);
  if (intopt !== 'observation' && intopt !== 'functional') {
    throw new RangeError(`${fnName}: intopt must be 'observation' or 'functional'`);
  }
  if (simopt !== 'on' && simopt !== 'off') {
    throw new RangeError(`${fnName}: simopt must be 'on' or 'off'`);
  }
  let xs: number[];
  let ys: number[];
  let values: number[];
  if (fitobject instanceof CurveFitObject) {
    xs = toNumericArray(fnName, x as SplineVectorInput, 'x');
    ys = xs;
    values = fitobject.evaluate(xs);
  } else {
    const pairs = x as readonly (readonly [number, number])[];
    if (!Array.isArray(pairs) || pairs.some((v) => !Array.isArray(v) || v.length !== 2)) {
      throw new TypeError(`${fnName}: a surface needs [x, y] pairs`);
    }
    xs = pairs.map((v) => v[0]);
    ys = pairs.map((v) => v[1]);
    values = fitobject.evaluate(xs, ys);
  }
  const observation = intopt === 'observation';
  const factor = boundFactor(
    level,
    gof.dfe,
    fitobject.coefficients.length,
    simopt === 'on',
    observation,
    simopt === 'on' && observation && spansConstant(jacobian)
  );
  return fitobject.sensitivities(xs, ys).map((row, i): [number, number] => {
    const s = quadraticForm(covariance, row) + (observation ? gof.rmse ** 2 : 0);
    const half = factor * Math.sqrt(s);
    return [values[i] - half, values[i] + half];
  });
}
