import { type f64 } from '../families/types.js';
import { _noIgnoredOptions } from '../families/arguments.js';
import { type MvnCdfOptions } from '../families/multivariate-families/normal-orthant.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { streamOf, type StreamOptions } from '../matlab-procedures/random-stream.js';
import { claytonCopula, frankCopula, gumbelCopula } from './archimedean-copulas.js';
import { isInOpenCube, type CopulaFunctions } from './copula-kernel.js';
import { correlationMatrix, gaussianCopula, studentCopula } from './elliptical-copulas.js';
import {
  parameterFromRank,
  rankCorrelation,
  type RankCorrelationType,
  type RankFamily,
} from './rank-correlations.js';

/** Copula families of the `copula*` functions; the case does not matter. */
export type CopulaFamily = 'Gaussian' | 't' | 'Clayton' | 'Frank' | 'Gumbel';

/** Options of {@link copularnd}. */
export interface CopularndOptions extends StreamOptions {
  /** Number of coordinates for the Clayton, Frank and Gumbel copulas (default 2). */
  dimension?: number;
}

/** Options of {@link copulastat} and {@link copulaparam}. */
export interface CopulaRankOptions {
  /** The rank correlation (default `'Kendall'`). */
  type?: RankCorrelationType;
}

/** Largest dimension of an Archimedean copula: its density has a term per order. */
const MAX_DIMENSION = 100;

/** Read the name of a copula family; the case does not matter. */
export function familyArg(fn: string, family: unknown): RankFamily {
  if (typeof family !== 'string') throw new TypeError(`${fn}: family must be a string`);
  const name = family.toLowerCase();
  if (!['gaussian', 't', 'clayton', 'frank', 'gumbel'].includes(name)) {
    throw new RangeError(
      `${fn}: unknown family '${family}' (expected Gaussian, t, Clayton, Frank or Gumbel)`
    );
  }
  return name as RankFamily;
}

function degreesArg(fn: string, family: RankFamily, nu: unknown): f64 {
  if (family !== 't') return Infinity;
  if (typeof nu !== 'number') throw new TypeError(`${fn}: the t copula needs the number nu`);
  if (!(nu > 0)) throw new RangeError(`${fn}: nu must be positive`);
  return nu;
}

/** Check the parameter of an Archimedean copula. */
function archimedeanArg(fn: string, family: RankFamily, param: unknown, dimension: number): f64 {
  if (typeof param !== 'number') throw new TypeError(`${fn}: the parameter must be a number`);
  const from = family === 'gumbel' ? 1 : family === 'clayton' || dimension > 2 ? 0 : -Infinity;
  if (!(param >= from && Math.abs(param) < Infinity)) {
    throw new RangeError(
      `${fn}: the ${family} parameter must be finite${from === -Infinity ? '' : ` and at least ${from}`}`
    );
  }
  return param;
}

/** The copula that the arguments describe. */
export function copulaOf(
  fn: string,
  family: RankFamily,
  param: unknown,
  nu: f64,
  dimension: number
): CopulaFunctions {
  if (family === 'gaussian' || family === 't') {
    const corr = correlationMatrix(fn, param);
    return family === 't' ? studentCopula(corr, nu) : gaussianCopula(corr);
  }
  if (!Number.isInteger(dimension) || dimension < 2 || dimension > MAX_DIMENSION) {
    throw new RangeError(`${fn}: the dimension must be an integer from 2 to ${MAX_DIMENSION}`);
  }
  const value = archimedeanArg(fn, family, param, dimension);
  const build = { clayton: claytonCopula, frank: frankCopula, gumbel: gumbelCopula }[family];
  return build(dimension, value);
}

/** Read the points: an array of rows of the same length. */
export function pointsArg(fn: string, u: unknown): f64[][] {
  if (!Array.isArray(u) || !u.every((row) => Array.isArray(row) || ArrayBuffer.isView(row))) {
    throw new TypeError(`${fn}: u must be an array of points`);
  }
  const rows = u.map((row) => Array.from(row as ArrayLike<unknown>));
  return rows.map((row) => {
    if (row.length !== rows[0].length) {
      throw new RangeError(`${fn}: the points must have the same length`);
    }
    return row.map((v) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: u must hold numbers`);
      return v;
    });
  });
}

function evaluate(
  fn: string,
  family: CopulaFamily,
  u: readonly ArrayLike<number>[],
  param: number | readonly (readonly number[])[],
  nu: number | undefined,
  value: (copula: CopulaFunctions, point: f64[]) => f64
): f64[] {
  const name = familyArg(fn, family);
  const points = pointsArg(fn, u);
  const degrees = degreesArg(fn, name, nu);
  if (points.length === 0) return [];
  const copula = copulaOf(fn, name, param, degrees, points[0].length);
  if (points[0].length !== copula.dimension) {
    throw new RangeError(`${fn}: a point must have ${copula.dimension} coordinates`);
  }
  return points.map((point) => (point.some(Number.isNaN) ? NaN : value(copula, point)));
}

/**
 * Distribution function of a copula at the rows of `u`.
 *
 * MATLAB: `copulacdf('Gaussian', u, rho)`, `copulacdf('t', u, rho, nu)`,
 * `copulacdf(family, u, alpha)`. MATLAB has the Clayton, Frank and Gumbel copulas for two
 * coordinates; here the number of coordinates is that of the points (the Frank parameter must then
 * be non-negative for more than two).
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param u - Points; coordinates outside [0, 1] are moved to the nearest end
 * @param param - Correlation (a number for two coordinates, or a matrix), or the family parameter
 * @param nu - Degrees of freedom of the t copula
 * @param options - Accuracy options for elliptical copulas with four or more coordinates
 * @returns One probability per point
 *
 * @example
 * ```ts
 * copulacdf('Clayton', [[0.5, 0.5]], 1); // [0.33333333333...]
 * ```
 */
export function copulacdf(
  family: CopulaFamily,
  u: readonly ArrayLike<number>[],
  param: number | readonly (readonly number[])[],
  nu?: number,
  options?: Omit<MvnCdfOptions, 'lower'>
): number[] {
  const fn = 'copulacdf';
  _noIgnoredOptions(fn, arguments, 5);
  if (options !== undefined) assertOptions(fn, options, ['absTol', 'maxPoints', 'seed']);
  return evaluate(fn, family, u, param, nu, (copula, point) => {
    const inside = point.map((v) => Math.min(1, Math.max(0, v)));
    return inside.includes(0) ? 0 : copula.cdf(inside, options);
  });
}

/**
 * Density of a copula at the rows of `u`; 0 at a point that is not in the open unit cube.
 *
 * MATLAB: `copulapdf('Gaussian', u, rho)`, `copulapdf('t', u, rho, nu)`,
 * `copulapdf(family, u, alpha)`.
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param u - Points
 * @param param - Correlation (a number for two coordinates, or a matrix), or the family parameter
 * @param nu - Degrees of freedom of the t copula
 * @returns One density value per point
 *
 * @example
 * ```ts
 * copulapdf('Clayton', [[0.5, 0.5]], 1); // [1.18518518518...]
 * ```
 */
export function copulapdf(
  family: CopulaFamily,
  u: readonly ArrayLike<number>[],
  param: number | readonly (readonly number[])[],
  nu?: number
): number[] {
  const fn = 'copulapdf';
  _noIgnoredOptions(fn, arguments, 4);
  return evaluate(fn, family, u, param, nu, (copula, point) =>
    isInOpenCube(point) ? Math.exp(copula.logpdf?.(point) ?? NaN) : 0
  );
}

/**
 * Random points from a copula.
 *
 * MATLAB: `copularnd('Gaussian', rho, n)`, `copularnd('t', rho, nu, n)`,
 * `copularnd(family, alpha, n)`.
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param param - Correlation (a number for two coordinates, or a matrix), or the family parameter
 * @param rest - `n`, the number of points (for the t copula, `nu` comes before it), then the
 *   options `seed` or `stream`, and `dimension` for the Archimedean copulas
 * @returns `n` rows
 *
 * @example
 * ```ts
 * copularnd('Clayton', 2, 3, { seed: 1 }).length; // 3
 * ```
 */
export function copularnd(
  family: 't',
  param: number | readonly (readonly number[])[],
  nu: number,
  n: number,
  options?: StreamOptions
): number[][];
export function copularnd(
  family: Exclude<CopulaFamily, 't'>,
  param: number | readonly (readonly number[])[],
  n: number,
  options?: CopularndOptions
): number[][];
export function copularnd(
  family: CopulaFamily,
  param: number | readonly (readonly number[])[],
  ...rest: readonly unknown[]
): number[][] {
  const fn = 'copularnd';
  const name = familyArg(fn, family);
  const nu = degreesArg(fn, name, rest[0]);
  const [n, options = {}, ...extra] = name === 't' ? rest.slice(1) : rest;
  if (extra.length > 0) throw new TypeError(`${fn}: too many arguments`);
  if (typeof n !== 'number') throw new TypeError(`${fn}: n must be a number`);
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError(`${fn}: n must be a non-negative integer`);
  }
  const elliptical = name === 't' || name === 'gaussian';
  assertOptions(fn, options, elliptical ? ['seed', 'stream'] : ['seed', 'stream', 'dimension']);
  const settings: CopularndOptions = options as CopularndOptions;
  const copula = copulaOf(fn, name, param, nu, settings.dimension ?? 2);
  const generator = streamOf(fn, { seed: settings.seed, stream: settings.stream });
  const uniform = (): number => generator.bitGenerator.nextDouble();
  return Array.from({ length: n }, () => copula.draw(uniform));
}

function rankTypeArg(fn: string, options: unknown): RankCorrelationType {
  const { type = 'Kendall' } = (options ?? {}) as CopulaRankOptions;
  const name = typeof type === 'string' ? type.toLowerCase() : '';
  if (name === 'kendall') return 'Kendall';
  if (name === 'spearman') return 'Spearman';
  throw new RangeError(`${fn}: type must be 'Kendall' or 'Spearman'`);
}

/** Read `(nu, options)` for the t copula and `(options)` for the others. */
function rankArgs(
  fn: string,
  family: RankFamily,
  rest: readonly unknown[]
): { nu: f64; type: RankCorrelationType } {
  const nu = degreesArg(fn, family, rest[0]);
  const [options, ...extra] = family === 't' ? rest.slice(1) : rest;
  if (extra.length > 0) throw new TypeError(`${fn}: too many arguments`);
  if (options !== undefined) assertOptions(fn, options, ['type']);
  return { nu, type: rankTypeArg(fn, options) };
}

/** Apply a function to a number or to the entries of a matrix. */
function mapEntries(
  fn: string,
  value: unknown,
  apply: (v: f64, i: number, j: number) => f64
): number | number[][] {
  if (typeof value === 'number') return apply(value, 0, 1);
  if (!Array.isArray(value) || !value.every((row) => Array.isArray(row))) {
    throw new TypeError(`${fn}: expected a number or a matrix`);
  }
  return value.map((row: unknown[], i) =>
    row.map((v, j) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: the matrix must hold numbers`);
      return i === j ? 1 : apply(v, i, j);
    })
  );
}

/**
 * Rank correlation (Kendall's tau or Spearman's rho) of a copula.
 *
 * MATLAB: `copulastat('Gaussian', rho)`, `copulastat('t', rho, nu)`, `copulastat(family, alpha)`,
 * each with `'type'`. All values are exact up to rounding; MATLAB approximates Spearman's rho of
 * several families.
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param param - Correlation (a number or a matrix), or the family parameter
 * @param rest - `nu` (only for the t copula), then the options `{ type: 'Kendall' }` (default) or
 *   `{ type: 'Spearman' }`
 * @returns A number, or a matrix when `param` is a matrix
 *
 * @example
 * ```ts
 * copulastat('Clayton', 2); // 0.5
 * ```
 */
export function copulastat(
  family: 't',
  param: number,
  nu: number,
  options?: CopulaRankOptions
): number;
export function copulastat(
  family: 't',
  param: readonly (readonly number[])[],
  nu: number,
  options?: CopulaRankOptions
): number[][];
export function copulastat(
  family: Exclude<CopulaFamily, 't'>,
  param: number,
  options?: CopulaRankOptions
): number;
export function copulastat(
  family: 'Gaussian',
  param: readonly (readonly number[])[],
  options?: CopulaRankOptions
): number[][];
export function copulastat(
  family: CopulaFamily,
  param: number | readonly (readonly number[])[],
  ...rest: readonly unknown[]
): number | number[][] {
  const fn = 'copulastat';
  const name = familyArg(fn, family);
  const { nu, type } = rankArgs(fn, name, rest);
  if (name === 'gaussian' || name === 't') {
    if (typeof param === 'number') {
      if (!(Math.abs(param) <= 1)) throw new RangeError(`${fn}: rho must be in [-1, 1]`);
    } else correlationMatrix(fn, param);
    return mapEntries(fn, param, (rho) => rankCorrelation(name, type, rho, nu));
  }
  return rankCorrelation(name, type, archimedeanArg(fn, name, param, 2), nu);
}

/**
 * Parameter of the copula that has a given rank correlation, the inverse of {@link copulastat}.
 *
 * MATLAB: `copulaparam('Gaussian', r)`, `copulaparam('t', r, nu)`, `copulaparam(family, r)`, each
 * with `'type'`.
 *
 * @param family - `'Gaussian'`, `'t'`, `'Clayton'`, `'Frank'` or `'Gumbel'`
 * @param r - Rank correlation (a number, or a matrix for the Gaussian and t copulas). It must be in
 *   [-1, 1], and in [0, 1] for Clayton and Gumbel
 * @param rest - `nu` (only for the t copula), then the options `{ type }` as for `copulastat`
 * @returns The correlation or the family parameter
 *
 * @example
 * ```ts
 * copulaparam('Gumbel', 0.5); // 2
 * ```
 */
export function copulaparam(
  family: 't',
  r: number,
  nu: number,
  options?: CopulaRankOptions
): number;
export function copulaparam(
  family: 't',
  r: readonly (readonly number[])[],
  nu: number,
  options?: CopulaRankOptions
): number[][];
export function copulaparam(
  family: Exclude<CopulaFamily, 't'>,
  r: number,
  options?: CopulaRankOptions
): number;
export function copulaparam(
  family: 'Gaussian',
  r: readonly (readonly number[])[],
  options?: CopulaRankOptions
): number[][];
export function copulaparam(
  family: CopulaFamily,
  r: number | readonly (readonly number[])[],
  ...rest: readonly unknown[]
): number | number[][] {
  const fn = 'copulaparam';
  const name = familyArg(fn, family);
  const { nu, type } = rankArgs(fn, name, rest);
  const lowest = name === 'clayton' || name === 'gumbel' ? 0 : -1;
  const invert = (v: f64): f64 => {
    if (!(v >= lowest && v <= 1)) {
      throw new RangeError(`${fn}: the rank correlation must be in [${lowest}, 1]`);
    }
    return parameterFromRank(name, type, v, nu);
  };
  if (name !== 'gaussian' && name !== 't' && typeof r !== 'number') {
    throw new TypeError(`${fn}: the rank correlation must be a number`);
  }
  if (typeof r !== 'number') correlationMatrix(fn, r);
  return mapEntries(fn, r, invert);
}
