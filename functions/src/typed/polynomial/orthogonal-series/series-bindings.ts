/**
 * Public function shapes of the polynomial-series families. Each `bind*` factory validates the
 * arguments, reads them into split storage, calls the shared kernel with one family and writes
 * the result back. `chebyshev.ts`, `legendre.ts`, `laguerre.ts`, `hermite.ts` and `hermite-e.ts`
 * only name the results.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import { matrixVector, vectorResult, type OutputMatrix } from '../../../shared/vector-transform.js';
import {
  assertAllFinite,
  assertAllowedOptions,
  assertFiniteNumber,
  assertNumber,
  cleanZero,
  isPlainOptionsObject,
  makeComplex,
  readRealVector,
  type PolynomialScalar,
  type RealVectorInput,
} from '../helpers.js';
import { MAX_POLYNOMIAL_DEGREE } from '../size-limits.js';
import { lineBetween, readDomain, type SeriesDomain } from './series-domain.js';
import { POWER_FAMILY, type SeriesFamily } from './series-families.js';
import {
  addSeries,
  companionSeries,
  composeLine,
  derivativeReal,
  divSeries,
  evaluateSeries,
  fitSeries,
  integralReal,
  lineSeries,
  mulSeries,
  mulxSeries,
  outerColumns,
  powSeries,
  rootsSeries,
  seriesFromRoots,
  trimSeries,
  vandermonde,
  type Series,
} from './series-kernel.js';
import {
  mapFibres,
  readReal,
  readSplit,
  sameShape,
  writeLike,
  type SeriesOperand,
  type SeriesValue,
  type SplitArray,
} from './split-array.js';

/** Real coefficients of one series: a vector, or a number for a constant series. */
export type RealSeriesOperand = number | readonly number[] | Float64Array;

/** Result of an operation on one series: complex when an operand is complex. */
export type SeriesVector = number[] | Complex[] | OutputMatrix;

/** Linear map from data to the natural variable of the family. */
export interface SeriesMapOptions {
  /** Interval of the data. The map sends it to `window` before the evaluation (default: no map). */
  domain?: SeriesDomain;
  /** Interval that `domain` maps to (default: the default domain of the family). */
  window?: SeriesDomain;
}

/** Options of the evaluation functions (`chebval`, `legval`, ...). */
export interface SeriesEvalOptions extends SeriesMapOptions {
  /**
   * For coefficients of rank 2 or more: evaluate every series at every point (`true`, default),
   * or broadcast the points against the series (`false`).
   */
  tensor?: boolean;
}

/** Options of the derivative functions (`chebder`, `legder`, ...). */
export interface SeriesDerivativeOptions {
  /** Order of the derivative (default 1). */
  m?: number;
  /** Factor applied at each differentiation (default 1). */
  scl?: number;
  /** Axis that holds the degrees (default 0). */
  axis?: number;
}

/** Options of the integral functions (`chebint`, `legint`, ...). */
export interface SeriesIntegralOptions extends SeriesDerivativeOptions {
  /** Integration constants: the value at `lbnd` after each integration (default 0). */
  k?: PolynomialScalar | readonly PolynomialScalar[];
  /** Lower bound of the integral (default 0). */
  lbnd?: number;
}

/** Options of the least-squares fits (`chebfit`, `legfit`, ...). */
export interface SeriesFitOptions extends SeriesMapOptions {
  /** Weight of each residual `y[i] - p(x[i])` before the squares are summed. */
  w?: RealVectorInput;
  /** Relative cutoff for small singular values (default `x.length * Number.EPSILON`). */
  rcond?: number;
  /** Return a {@link SeriesFitResult} with the diagnostics in place of the coefficients. */
  full?: boolean;
}

/** Diagnostics of a least-squares fit with `full: true`. */
export interface SeriesFitResult<T = SeriesValue | OutputMatrix> {
  /** Coefficients in ascending degree; one column for each column of `y`. */
  coefficients: T;
  /** Sum of squared weighted residuals of each column; empty if `rank` is below the number of terms. */
  residuals: number[];
  /** Effective rank of the scaled Vandermonde matrix. A rank below the number of terms marks a poor fit. */
  rank: number;
  /** Singular values of the scaled Vandermonde matrix, descending. */
  singularValues: number[];
  /** Relative singular-value cutoff that was used. */
  rcond: number;
}

/** Quotient and remainder of a series division. */
export interface SeriesDivisionResult<T = number[] | Complex[]> {
  /** Quotient, ascending. */
  quotient: T;
  /** Remainder, ascending; its degree is below the degree of the divisor. */
  remainder: T;
}

/** Function of two series with a series as the result. */
export interface SeriesBinary {
  (c1: RealSeriesOperand, c2: RealSeriesOperand): number[];
  (c1: SeriesOperand, c2: SeriesOperand): SeriesVector;
}

/** Function of one series with a series as the result. */
export interface SeriesUnary {
  (c: RealSeriesOperand): number[];
  (c: SeriesOperand): SeriesVector;
}

/** Division of two series. */
export interface SeriesDivision {
  (c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>;
  (c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult;
}

/** Integer power of a series. */
export interface SeriesPower {
  (c: RealSeriesOperand, pow: number, maxpower?: number): number[];
  (c: SeriesOperand, pow: number, maxpower?: number): SeriesVector;
}

/** Removal of small trailing coefficients. */
export interface SeriesTrim {
  (c: RealSeriesOperand, tol?: number): number[];
  (c: SeriesOperand, tol?: number): SeriesVector;
}

/** Derivative of a series. */
export interface SeriesDerivative {
  (
    c: RealSeriesOperand,
    m?: number | SeriesDerivativeOptions,
    scl?: number,
    axis?: number
  ): number[];
  (
    c: SeriesOperand,
    m?: number | SeriesDerivativeOptions,
    scl?: number,
    axis?: number
  ): SeriesValue | OutputMatrix;
}

/** Integral of a series. */
export interface SeriesIntegral {
  (
    c: RealSeriesOperand,
    m?: number | (SeriesIntegralOptions & { k?: number | readonly number[] }),
    k?: number | readonly number[],
    lbnd?: number,
    scl?: number,
    axis?: number
  ): number[];
  (
    c: SeriesOperand,
    m?: number | SeriesIntegralOptions,
    k?: PolynomialScalar | readonly PolynomialScalar[],
    lbnd?: number,
    scl?: number,
    axis?: number
  ): SeriesValue | OutputMatrix;
}

/** Evaluation of a series. */
export interface SeriesEvaluation {
  (x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number;
  (
    x: readonly number[] | Float64Array,
    c: RealSeriesOperand,
    options?: boolean | SeriesEvalOptions
  ): number[];
  (
    x: SeriesOperand,
    c: SeriesOperand,
    options?: boolean | SeriesEvalOptions
  ): SeriesValue | OutputMatrix;
}

/** Evaluation of an N-dimensional series at the points `pts`. */
export interface SeriesEvaluationND {
  (pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue;
  (pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix;
}

/** Evaluation of a 2-D series. */
export interface SeriesEvaluation2D {
  (x: number, y: number, c: readonly (readonly number[])[]): number;
  (x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix;
}

/** Evaluation of a 3-D series. */
export interface SeriesEvaluation3D {
  (x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number;
  (
    x: SeriesOperand,
    y: SeriesOperand,
    z: SeriesOperand,
    c: SeriesOperand
  ): SeriesValue | OutputMatrix;
}

/** Vandermonde matrix of a family. */
export interface SeriesVandermonde {
  (
    x: number | readonly number[] | Float64Array,
    deg: number,
    options?: SeriesMapOptions
  ): number[][];
  (x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix;
}

/** Vandermonde matrix of the products of two basis polynomials. */
export interface SeriesVandermonde2D {
  (
    x: number | readonly number[] | Float64Array,
    y: number | readonly number[] | Float64Array,
    deg: readonly [number, number]
  ): number[][];
  (
    x: SeriesOperand,
    y: SeriesOperand,
    deg: readonly [number, number]
  ): SeriesValue[] | OutputMatrix;
}

/** Vandermonde matrix of the products of three basis polynomials. */
export interface SeriesVandermonde3D {
  (
    x: number | readonly number[] | Float64Array,
    y: number | readonly number[] | Float64Array,
    z: number | readonly number[] | Float64Array,
    deg: readonly [number, number, number]
  ): number[][];
  (
    x: SeriesOperand,
    y: SeriesOperand,
    z: SeriesOperand,
    deg: readonly [number, number, number]
  ): SeriesValue[] | OutputMatrix;
}

/** Least-squares fit of a series. */
export interface SeriesFit {
  (
    x: RealVectorInput,
    y: readonly number[] | Float64Array,
    deg: number | readonly number[],
    options: SeriesFitOptions & { full: true }
  ): SeriesFitResult<number[]>;
  (
    x: RealVectorInput,
    y: SeriesOperand,
    deg: number | readonly number[],
    options: SeriesFitOptions & { full: true }
  ): SeriesFitResult;
  (
    x: readonly number[] | Float64Array,
    y: readonly number[] | Float64Array,
    deg: number | readonly number[],
    options?: SeriesFitOptions & { full?: false }
  ): number[];
  (
    x: RealVectorInput,
    y: SeriesOperand,
    deg: number | readonly number[],
    options?: SeriesFitOptions
  ): SeriesValue | OutputMatrix | SeriesFitResult;
}

/** Companion matrix of a series. */
export interface SeriesCompanion {
  (c: RealSeriesOperand): number[][];
  (c: SeriesOperand): number[][] | Complex[][] | OutputMatrix;
}

/** Roots of a series. */
export type SeriesRoots = (c: SeriesOperand) => Complex[];

/** Series with given roots. */
export interface SeriesFromRoots {
  (roots: readonly number[] | Float64Array): number[];
  (roots: SeriesOperand): number[] | Complex[];
}

/** Series of a straight line. */
export type SeriesLine = (off: number, scl: number) => number[];

/** Elementwise function of real points. */
export interface SeriesWeight {
  (x: number): number;
  (x: readonly number[] | Float64Array): number[];
  (x: SeriesOperand): SeriesValue | OutputMatrix;
}

const DERIVATIVE_OPTIONS = new Set(['m', 'scl', 'axis']);
const INTEGRAL_OPTIONS = new Set(['m', 'k', 'lbnd', 'scl', 'axis']);
const EVAL_OPTIONS = new Set(['tensor', 'domain', 'window']);
const MAP_OPTIONS = new Set(['domain', 'window']);
const FIT_OPTIONS = new Set(['w', 'rcond', 'full', 'domain', 'window']);

/** Give a function the name that its public binding has. */
function named<F extends (...args: never[]) => unknown>(name: string, fn: F): F {
  return Object.defineProperty(fn, 'name', { value: name, configurable: true });
}

/** Read the coefficients of one non-empty series. */
export function readSeries(fn: string, input: unknown): Series {
  const { shape, re, im } = readSplit(fn, input);
  if (shape.length > 1) throw new TypeError(`${fn}: expected a 1-D coefficient vector`);
  if (re.length === 0) throw new RangeError(`${fn}: the coefficient array must not be empty`);
  return { re, im };
}

/** Write one series with the storage of its Matrix operand, if one exists. */
function writeSeries({ re, im }: Series, ...operands: readonly unknown[]): SeriesVector {
  if (im !== null) return re.map((v, k) => makeComplex(v, im[k]));
  const values = re.map(cleanZero);
  const owner = operands.find(matrixVector);
  return owner === undefined ? values : vectorResult(owner, values);
}

/** Write one series as a plain array. */
const writePlain = (series: Series) => writeSeries(series) as number[] | Complex[];

/** Read the coefficients of an N-dimensional series; the first `rank` axes are degrees. */
function readCoefficients(fn: string, input: unknown, rank: number): SplitArray {
  const array = readSplit(fn, input, rank < 2);
  const c = rank < 2 && array.shape.length === 0 ? { ...array, shape: [1] } : array;
  if (c.shape.length < rank) {
    throw new RangeError(
      `${fn}: the coefficient array must have ${rank} dimensions (got ${c.shape.length})`
    );
  }
  if (c.re.length === 0) throw new RangeError(`${fn}: the coefficient array must not be empty`);
  return c;
}

/** Check a non-negative integer argument. */
export function readCount(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`${fn}: ${name} must be a non-negative integer`);
  }
  if (value < 0) throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  return value;
}

/** Check the axis argument against the rank of the coefficients. */
function readAxis(fn: string, value: unknown, rank: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new TypeError(`${fn}: axis must be an integer`);
  }
  const axis = value < 0 ? value + rank : value;
  if (axis < 0 || axis >= rank) {
    throw new RangeError(`${fn}: axis ${value} is out of bounds for ${rank} dimensions`);
  }
  return axis;
}

/** Validate an options object and return it as a record. */
function readOptions(
  fn: string,
  options: unknown,
  allowed: ReadonlySet<string>
): Record<string, unknown> {
  if (options === undefined) return {};
  if (!isPlainOptionsObject(options)) throw new TypeError(`${fn}: options must be an object`);
  assertAllowedOptions(fn, options, allowed);
  return options;
}

/** Read a boolean option. */
function readFlag(fn: string, name: string, value: unknown, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') throw new TypeError(`${fn}: ${name} must be a boolean`);
  return value;
}

/** Map points from the `domain` option to the `window` option, when either is given. */
function mapPoints(
  fn: string,
  family: SeriesFamily,
  x: SplitArray,
  options: Record<string, unknown>
): SplitArray {
  if (options.domain === undefined && options.window === undefined) return x;
  const domain = readDomain(fn, 'domain', options.domain ?? family.domain);
  const window = readDomain(fn, 'window', options.window ?? family.domain);
  const [off, scl] = lineBetween(fn, domain, window);
  return {
    shape: x.shape,
    re: x.re.map((v) => off + scl * v),
    im: x.im === null ? null : x.im.map((v) => scl * v),
  };
}

/** Sum or difference of two series of any family. */
export function bindAdd(name: string, sign: 1 | -1): SeriesBinary {
  return named(name, (c1: SeriesOperand, c2: SeriesOperand) =>
    writeSeries(addSeries(readSeries(name, c1), readSeries(name, c2), sign), c1, c2)
  ) as SeriesBinary;
}

/** Product of two series. */
export function bindMul(name: string, family: SeriesFamily): SeriesBinary {
  return named(name, (c1: SeriesOperand, c2: SeriesOperand) => {
    const p = trimSeries(readSeries(name, c1));
    const q = trimSeries(readSeries(name, c2));
    return writeSeries(mulSeries(name, family, p, q), c1, c2);
  }) as SeriesBinary;
}

/** Product of a series with `x`. */
export function bindMulx(name: string, family: SeriesFamily): SeriesUnary {
  return named(name, (c: SeriesOperand) =>
    writeSeries(mulxSeries(family, readSeries(name, c)), c)
  ) as SeriesUnary;
}

/** Quotient and remainder of two series. */
export function bindDiv(name: string, family: SeriesFamily): SeriesDivision {
  return named(name, (c1: SeriesOperand, c2: SeriesOperand) => {
    const result = divSeries(name, family, readSeries(name, c1), readSeries(name, c2));
    return { quotient: writePlain(result.quotient), remainder: writePlain(result.remainder) };
  }) as SeriesDivision;
}

/** Integer power of a series, with the exponent limit 16 of NumPy as the default. */
export function bindPow(name: string, family: SeriesFamily): SeriesPower {
  return named(name, (c: SeriesOperand, pow: number, maxpower = 16) => {
    const power = readCount(name, 'pow', pow);
    if (typeof maxpower !== 'number' || Number.isNaN(maxpower)) {
      throw new TypeError(`${name}: maxpower must be a number`);
    }
    if (power > maxpower) {
      throw new RangeError(`${name}: power ${power} exceeds maxpower (${maxpower})`);
    }
    return writeSeries(powSeries(name, family, readSeries(name, c), power), c);
  }) as SeriesPower;
}

/** Removal of trailing coefficients of magnitude at most `tol`. */
export function bindTrim(name: string): SeriesTrim {
  return named(name, (c: SeriesOperand, tol = 0) => {
    if (assertNumber(name, 'tol', tol) < 0 || Number.isNaN(tol)) {
      throw new RangeError(`${name}: tol must be non-negative`);
    }
    return writeSeries(trimSeries(readSeries(name, c), tol), c);
  }) as SeriesTrim;
}

/** Series of `off + scl·x`. */
export function bindLine(name: string, family: SeriesFamily): SeriesLine {
  return named(name, (off: number, scl: number) =>
    lineSeries(
      family,
      assertFiniteNumber(name, 'off', off),
      assertFiniteNumber(name, 'scl', scl)
    ).map(cleanZero)
  );
}

/** Series with given roots. */
export function bindFromRoots(name: string, family: SeriesFamily): SeriesFromRoots {
  return named(name, (roots: SeriesOperand) => {
    const { shape, re, im } = readSplit(name, roots);
    if (shape.length > 1) throw new TypeError(`${name}: expected a 1-D vector of roots`);
    return writePlain(seriesFromRoots(name, family, { re, im }));
  }) as SeriesFromRoots;
}

/** Change of basis from the family to powers of `x`. */
export function bindToPower(name: string, family: SeriesFamily): SeriesUnary {
  return named(name, (c: SeriesOperand) =>
    writeSeries(composeLine(family, trimSeries(readSeries(name, c)), POWER_FAMILY), c)
  ) as SeriesUnary;
}

/** Change of basis from powers of `x` to the family. */
export function bindFromPower(name: string, family: SeriesFamily): SeriesUnary {
  return named(name, (c: SeriesOperand) =>
    writeSeries(composeLine(POWER_FAMILY, trimSeries(readSeries(name, c)), family), c)
  ) as SeriesUnary;
}

/** Derivative of a series along one axis. */
export function bindDerivative(name: string, family: SeriesFamily): SeriesDerivative {
  return named(
    name,
    (c: SeriesOperand, m: number | SeriesDerivativeOptions = 1, scl = 1, axis = 0) => {
      const options = typeof m === 'number' ? { m, scl, axis } : m;
      const given = readOptions(name, options, DERIVATIVE_OPTIONS);
      const order = readCount(name, 'm', given.m ?? 1);
      const factor = assertNumber(name, 'scl', given.scl ?? 1);
      const array = readCoefficients(name, c, 1);
      const along = readAxis(name, given.axis ?? 0, array.shape.length);
      const map = (part: readonly number[]) =>
        mapFibres(name, part, array.shape, along, (fibre) =>
          derivativeReal(family, fibre, order, factor)
        );
      const re = map(array.re);
      const im = array.im === null ? null : map(array.im).data;
      return writeLike({ shape: re.shape, re: re.data, im }, c);
    }
  ) as SeriesDerivative;
}

/** Read the integration constants, padded with zeros to length `m`. */
function readConstants(name: string, value: unknown, m: number): SplitArray {
  const { shape, re, im } = readSplit(name, value ?? []);
  if (shape.length > 1) throw new TypeError(`${name}: k must be a scalar or a 1-D array`);
  if (re.length > m) {
    throw new RangeError(`${name}: too many integration constants (${re.length} > m=${m})`);
  }
  const zeros = new Array<number>(m - re.length).fill(0);
  return { shape: [m], re: re.concat(zeros), im: im === null ? null : im.concat(zeros) };
}

/** Integral of a series along one axis. */
export function bindIntegral(name: string, family: SeriesFamily): SeriesIntegral {
  return named(
    name,
    (
      c: SeriesOperand,
      m: number | SeriesIntegralOptions = 1,
      k: SeriesIntegralOptions['k'] = undefined,
      lbnd = 0,
      scl = 1,
      axis = 0
    ) => {
      const options = typeof m === 'number' ? { m, k, lbnd, scl, axis } : m;
      const given = readOptions(name, options, INTEGRAL_OPTIONS);
      const order = readCount(name, 'm', given.m ?? 1);
      if (order > MAX_POLYNOMIAL_DEGREE) {
        throw new RangeError(
          `${name}: integration order ${order} exceeds maximum ${MAX_POLYNOMIAL_DEGREE}`
        );
      }
      const bound = assertNumber(name, 'lbnd', given.lbnd ?? 0);
      const factor = assertNumber(name, 'scl', given.scl ?? 1);
      let array = readCoefficients(name, c, 1);
      const along = readAxis(name, given.axis ?? 0, array.shape.length);
      const constants = readConstants(name, given.k, order);
      if (constants.im !== null && array.im === null) {
        array = { ...array, im: new Array<number>(array.re.length).fill(0) };
      }
      for (let step = 0; step < order; step++) {
        // A zero constant series stays a constant, so that repeated integrals start at degree 0.
        const isZero =
          array.shape[along] === 1 &&
          array.re.every((v) => v === 0) &&
          (array.im === null || array.im.every((v) => v === 0));
        const { shape, im } = array;
        const integrate = (part: readonly number[], constant: number) =>
          mapFibres(name, part, shape, along, (fibre) =>
            isZero ? [constant] : integralReal(family, fibre, constant, bound, factor)
          );
        const re = integrate(array.re, constants.re[step]);
        array = {
          shape: re.shape,
          re: re.data,
          im: im === null ? null : integrate(im, constants.im?.[step] ?? 0).data,
        };
      }
      return writeLike(array, c);
    }
  ) as SeriesIntegral;
}

/** Evaluation of a series. */
export function bindVal(name: string, family: SeriesFamily): SeriesEvaluation {
  return named(
    name,
    (x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions) => {
      const given = readOptions(
        name,
        typeof options === 'boolean' ? { tensor: options } : options,
        EVAL_OPTIONS
      );
      const tensor = readFlag(name, 'tensor', given.tensor, true);
      const points = mapPoints(name, family, readSplit(name, x), given);
      return writeLike(
        evaluateSeries(name, family, points, readCoefficients(name, c, 1), tensor),
        x
      );
    }
  ) as SeriesEvaluation;
}

/** Evaluate an N-dimensional series at paired points. */
function evaluatePaired(
  name: string,
  family: SeriesFamily,
  pts: readonly SeriesOperand[],
  c: SeriesOperand
): SeriesValue | OutputMatrix {
  const points = pts.map((p) => readSplit(name, p));
  if (points.some((p) => !sameShape(p.shape, points[0].shape))) {
    throw new RangeError(`${name}: the coordinate arrays must have the same shape`);
  }
  let value = readCoefficients(name, c, pts.length);
  points.forEach((p, i) => {
    value = evaluateSeries(name, family, p, value, i === 0);
  });
  return writeLike(value, ...pts);
}

/** Evaluate an N-dimensional series on the Cartesian product of the points. */
function evaluateGrid(
  name: string,
  family: SeriesFamily,
  pts: readonly SeriesOperand[],
  c: SeriesOperand
): SeriesValue | OutputMatrix {
  let value = readCoefficients(name, c, pts.length);
  for (const p of pts) value = evaluateSeries(name, family, readSplit(name, p), value, true);
  return writeLike(value, ...pts);
}

/** Evaluation of an N-dimensional series. */
export function bindValNd(name: string, family: SeriesFamily): SeriesEvaluationND {
  return named(name, (pts: readonly SeriesOperand[], c: SeriesOperand) => {
    if (!Array.isArray(pts) || pts.length === 0) {
      throw new TypeError(`${name}: pts must be a non-empty array of coordinates`);
    }
    return evaluatePaired(name, family, pts, c);
  }) as SeriesEvaluationND;
}

/** Evaluation of a 2-D series. */
export function bindVal2d(name: string, family: SeriesFamily): SeriesEvaluation2D {
  return named(name, (x: SeriesOperand, y: SeriesOperand, c: SeriesOperand) =>
    evaluatePaired(name, family, [x, y], c)
  ) as SeriesEvaluation2D;
}

/** Evaluation of a 3-D series. */
export function bindVal3d(name: string, family: SeriesFamily): SeriesEvaluation3D {
  return named(name, (x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand) =>
    evaluatePaired(name, family, [x, y, z], c)
  ) as SeriesEvaluation3D;
}

/** Evaluation of a 2-D series on a grid. */
export function bindGrid2d(name: string, family: SeriesFamily): SeriesEvaluation2D {
  return named(name, (x: SeriesOperand, y: SeriesOperand, c: SeriesOperand) =>
    evaluateGrid(name, family, [x, y], c)
  ) as SeriesEvaluation2D;
}

/** Evaluation of a 3-D series on a grid. */
export function bindGrid3d(name: string, family: SeriesFamily): SeriesEvaluation3D {
  return named(name, (x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand) =>
    evaluateGrid(name, family, [x, y, z], c)
  ) as SeriesEvaluation3D;
}

/** Read points for a Vandermonde matrix; a scalar gives one row. */
function readRows(name: string, x: unknown): SplitArray {
  const points = readSplit(name, x);
  return points.shape.length === 0 ? { ...points, shape: [1] } : points;
}

/** Vandermonde matrix. */
export function bindVander(name: string, family: SeriesFamily): SeriesVandermonde {
  return named(name, (x: SeriesOperand, deg: number, options?: SeriesMapOptions) => {
    const given = readOptions(name, options, MAP_OPTIONS);
    const degree = readCount(name, 'deg', deg);
    const points = mapPoints(name, family, readRows(name, x), given);
    return writeLike(vandermonde(name, family, points, degree), x);
  }) as SeriesVandermonde;
}

/** Vandermonde matrix of the products of the basis polynomials of several variables. */
function vandermondeNd(
  name: string,
  family: SeriesFamily,
  pts: readonly SeriesOperand[],
  deg: unknown
): SeriesValue | OutputMatrix {
  if (!Array.isArray(deg) || deg.length !== pts.length) {
    throw new TypeError(`${name}: deg must be an array of ${pts.length} degrees`);
  }
  const points = pts.map((p) => readRows(name, p));
  if (points.some((p) => !sameShape(p.shape, points[0].shape))) {
    throw new RangeError(`${name}: the coordinate arrays must have the same shape`);
  }
  return writeLike(
    points
      .map((p, i) => vandermonde(name, family, p, readCount(name, `deg[${i}]`, deg[i])))
      .reduce((left, right) => outerColumns(name, left, right)),
    ...pts
  );
}

/** Vandermonde matrix of two variables. */
export function bindVander2d(name: string, family: SeriesFamily): SeriesVandermonde2D {
  return named(name, (x: SeriesOperand, y: SeriesOperand, deg: readonly [number, number]) =>
    vandermondeNd(name, family, [x, y], deg)
  ) as SeriesVandermonde2D;
}

/** Vandermonde matrix of three variables. */
export function bindVander3d(name: string, family: SeriesFamily): SeriesVandermonde3D {
  return named(
    name,
    (
      x: SeriesOperand,
      y: SeriesOperand,
      z: SeriesOperand,
      deg: readonly [number, number, number]
    ) => vandermondeNd(name, family, [x, y, z], deg)
  ) as SeriesVandermonde3D;
}

/** Read the degrees of a fit: one maximum degree, or a list of the degrees to include. */
function readDegrees(name: string, deg: unknown): number[] {
  const list: unknown[] = Array.isArray(deg)
    ? deg
    : Array.from({ length: readCount(name, 'deg', deg) + 1 }, (_, k) => k);
  if (list.length === 0) throw new TypeError(`${name}: deg must not be empty`);
  const degrees = list.map((k) => readCount(name, 'deg', k)).sort((p, q) => p - q);
  if (degrees.some((k, i) => i > 0 && k === degrees[i - 1])) {
    throw new RangeError(`${name}: deg must not repeat a degree`);
  }
  if (degrees[degrees.length - 1] > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${name}: degree ${degrees[degrees.length - 1]} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  return degrees;
}

/** Least-squares fit. */
export function bindFit(name: string, family: SeriesFamily): SeriesFit {
  return named(
    name,
    (
      x: RealVectorInput,
      y: SeriesOperand,
      deg: number | readonly number[],
      options?: SeriesFitOptions
    ) => {
      const given = readOptions(name, options, FIT_OPTIONS);
      const degrees = readDegrees(name, deg);
      const xs = readRealVector(name, x);
      const ys = readSplit(name, y);
      if (xs.length === 0) throw new RangeError(`${name}: x must not be empty`);
      if (ys.shape.length !== 1 && ys.shape.length !== 2) {
        throw new TypeError(`${name}: y must be a vector or a matrix`);
      }
      if (ys.shape[0] !== xs.length) {
        throw new RangeError(
          `${name}: x and y must have the same length (${xs.length} vs ${ys.shape[0]})`
        );
      }
      const w = given.w === undefined ? null : readRealVector(name, given.w);
      if (w !== null && w.length !== xs.length) {
        throw new RangeError(
          `${name}: w must have the same length as x (${w.length} vs ${xs.length})`
        );
      }
      for (const values of [xs, ys.re, ys.im ?? [], w ?? []]) assertAllFinite(name, values);
      const rcond =
        given.rcond === undefined
          ? xs.length * Number.EPSILON
          : assertFiniteNumber(name, 'rcond', given.rcond);
      if (rcond < 0) throw new RangeError(`${name}: rcond must be non-negative`);
      const full = readFlag(name, 'full', given.full, false);
      const points = mapPoints(name, family, { shape: [xs.length], re: xs, im: null }, given);
      const solved = fitSeries(name, family, points.re, ys, degrees, w, rcond);
      const coefficients = writeLike(solved.coefficients, x, y);
      if (!full) return coefficients;
      const { residuals, rank, singularValues } = solved;
      return { coefficients, residuals, rank, singularValues, rcond };
    }
  ) as SeriesFit;
}

/** Companion matrix. */
export function bindCompanion(name: string, family: SeriesFamily): SeriesCompanion {
  return named(name, (c: SeriesOperand) =>
    writeLike(companionSeries(name, family, trimSeries(readSeries(name, c))), c)
  ) as SeriesCompanion;
}

/** Roots of a series. */
export function bindRoots(name: string, family: SeriesFamily): SeriesRoots {
  return named(name, (c: SeriesOperand) => {
    const series = readSeries(name, c);
    assertAllFinite(name, series.re);
    if (series.im !== null) assertAllFinite(name, series.im);
    return rootsSeries(name, family, trimSeries(series)).map((z) => makeComplex(z.re, z.im));
  });
}

/** Weight function of the family at real points. */
export function bindWeight(name: string, weight: (x: number) => number): SeriesWeight {
  return named(name, (x: SeriesOperand) => {
    const points = readReal(name, x);
    return writeLike({ ...points, re: points.re.map(weight) }, x);
  }) as SeriesWeight;
}
