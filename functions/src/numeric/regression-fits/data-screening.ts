/**
 * Preparation and screening of data before a fit: missing values, outlier
 * tests, local extrema (Mathcad names), and `prepareCurveData`,
 * `prepareSurfaceData`, `excludedata` (MATLAB names).
 */

import { studentTQuantile } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  isNestedSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import { requireProbability, finiteVector, sumSquares } from './fit-kernel.js';

/** Vector or matrix of numbers. */
export type ScreeningData = SplineVectorInput | readonly (readonly number[])[];

const readMatrix = (fnName: string, data: ScreeningData, label: string): number[][] =>
  toNumericMatrix(fnName, data as readonly (readonly number[])[], label);

/**
 * Positions of the `NaN` entries (Mathcad `matchNaN`).
 *
 * @param M - Vector or matrix
 * @returns Zero-based indices for a vector, `[row, column]` pairs for a matrix
 *
 * @example
 * matchNaN([1, NaN, 3]); // [1]
 * matchNaN([[1, 2], [NaN, 4]]); // [[1, 0]]
 */
export function matchNaN(M: readonly (readonly number[])[]): [number, number][];
export function matchNaN(M: SplineVectorInput): number[];
export function matchNaN(M: ScreeningData): number[] | [number, number][] {
  if (isNestedSequence(M)) {
    return readMatrix('matchNaN', M, 'M').flatMap((row, i) =>
      row.flatMap((v, j): [number, number][] => (Number.isNaN(v) ? [[i, j]] : []))
    );
  }
  return toNumericArray('matchNaN', M, 'M').flatMap((v, i) => (Number.isNaN(v) ? [i] : []));
}

/**
 * Remove the rows with a `NaN` (Mathcad `filterNaN`).
 *
 * @param M - Vector or matrix
 * @returns The entries or rows without `NaN`
 *
 * @example
 * filterNaN([1, NaN, 3]); // [1, 3]
 * filterNaN([[1, 2], [NaN, 4]]); // [[1, 2]]
 */
export function filterNaN(M: readonly (readonly number[])[]): number[][];
export function filterNaN(M: SplineVectorInput): number[];
export function filterNaN(M: ScreeningData): number[] | number[][] {
  if (isNestedSequence(M)) {
    return readMatrix('filterNaN', M, 'M').filter((row) => !row.some(Number.isNaN));
  }
  return toNumericArray('filterNaN', M, 'M').filter((v) => !Number.isNaN(v));
}

/** Position in a vector, or `[row, column]` in a matrix. */
export type DataIndex = number | readonly [number, number];

function assertIndex(fnName: string, i: unknown, size: number): number {
  if (!Number.isInteger(i) || (i as number) < 0 || (i as number) >= size) {
    throw new RangeError(`${fnName}: index ${String(i)} is not in [0, ${size - 1}]`);
  }
  return i as number;
}

function readIndices(fnName: string, vindex: DataIndex | readonly DataIndex[]): DataIndex[] {
  if (typeof vindex === 'number') return [vindex];
  if (!Array.isArray(vindex)) throw new TypeError(`${fnName}: vindex must be an index or an array`);
  return [...(vindex as readonly DataIndex[])];
}

/**
 * Replace entries by `NaN` (Mathcad `markNaN`).
 *
 * @param data - Vector or matrix; it stays unchanged
 * @param vindex - Zero-based indices of a vector; `[row, column]` pairs of a matrix, where a
 *   number marks a whole row
 * @returns Copy with the marks
 *
 * @example
 * markNaN([1, 99, 3], [1]); // [1, NaN, 3]
 */
export function markNaN(
  data: readonly (readonly number[])[],
  vindex: DataIndex | readonly DataIndex[]
): number[][];
export function markNaN(data: SplineVectorInput, vindex: number | readonly number[]): number[];
export function markNaN(
  data: ScreeningData,
  vindex: DataIndex | readonly DataIndex[]
): number[] | number[][] {
  const fnName = 'markNaN';
  const at = readIndices(fnName, vindex);
  if (isNestedSequence(data)) {
    const out = readMatrix(fnName, data, 'data').map((row) => [...row]);
    for (const index of at) {
      const [i, j] = typeof index === 'number' ? [index, null] : index;
      const row = out[assertIndex(fnName, i, out.length)];
      if (j === null) row.fill(NaN);
      else row[assertIndex(fnName, j, row.length)] = NaN;
    }
    return out;
  }
  const out = toNumericArray(fnName, data, 'data');
  for (const index of at) out[assertIndex(fnName, index, out.length)] = NaN;
  return out;
}

/**
 * Remove entries of a vector or rows of a matrix (Mathcad `trim`).
 *
 * @param v - Vector or matrix; it stays unchanged
 * @param vindex - Zero-based indices to remove. For a matrix also the `[row, column]` pairs of
 *   {@link matchNaN}, which remove their rows
 * @returns The remaining entries or rows
 *
 * @example
 * trim([10, 20, 30, 40], [1, 3]); // [10, 30]
 */
export function trim(
  v: readonly (readonly number[])[],
  vindex: DataIndex | readonly DataIndex[]
): number[][];
export function trim(v: SplineVectorInput, vindex: number | readonly number[]): number[];
export function trim(
  v: ScreeningData,
  vindex: DataIndex | readonly DataIndex[]
): number[] | number[][] {
  const fnName = 'trim';
  const nested = isNestedSequence(v);
  const rows = nested ? readMatrix(fnName, v, 'v') : toNumericArray(fnName, v, 'v');
  const drop = new Set(
    readIndices(fnName, vindex).map((index) => {
      if (typeof index !== 'number' && !nested) {
        throw new TypeError(`${fnName}: a vector needs plain indices`);
      }
      return assertIndex(fnName, typeof index === 'number' ? index : index[0], rows.length);
    })
  );
  return rows.filter((_, i) => !drop.has(i)) as number[] | number[][];
}

function standardScores(fnName: string, v: SplineVectorInput): number[] {
  const x = finiteVector(fnName, v, 'v');
  const n = x.length;
  if (n < 3) throw new RangeError(`${fnName}: v must have at least 3 entries`);
  const mean = x.reduce((a, b) => a + b, 0) / n;
  const s = Math.sqrt(sumSquares(x.map((e) => e - mean)) / (n - 1));
  if (s === 0) return x.map(() => 0);
  return x.map((e) => Math.abs(e - mean) / s);
}

/** Two-sided critical value of the Grubbs statistic. */
function grubbsLimit(n: number, a: number): number {
  const t = studentTQuantile(a / (2 * n), n - 2);
  return ((n - 1) / Math.sqrt(n)) * Math.sqrt(t ** 2 / (n - 2 + t ** 2));
}

/**
 * Grubbs outlier test applied to every point (Mathcad `Grubbs`).
 *
 * The statistic is `|x - mean| / s`; the critical value uses the Student-t
 * quantile at `a / (2N)`. Mean and standard deviation include all points.
 *
 * @param v - Data, at least 3 entries
 * @param a - Significance level (default `0.05`)
 * @returns One row `[index, statistic, distance above the critical value]` per outlier, the
 *   most extreme first; empty without outliers
 *
 * @example
 * Grubbs([199.31, 199.53, 200.19, 200.82, 201.92, 201.95, 202.18, 245.57]);
 * // [[7, 2.4688, 0.3421]]
 */
export function Grubbs(v: SplineVectorInput, a = 0.05): [number, number, number][] {
  const g = standardScores('Grubbs', v);
  const limit = grubbsLimit(g.length, requireProbability('Grubbs', 'a', a));
  return g
    .map((s, i): [number, number, number] => [i, s, s - limit])
    .filter((row) => row[2] > 0)
    .sort((p, q) => q[1] - p[1]);
}

/**
 * Classic Grubbs test for the single most extreme point (Mathcad `GrubbsClassic`).
 *
 * @param v - Data, at least 3 entries
 * @param a - Significance level (default `0.05`)
 * @returns `[index, statistic, distance from the critical value]`; the point is an outlier
 *   when the distance is positive
 *
 * @example
 * GrubbsClassic([199.31, 199.53, 200.19, 200.82, 201.92, 201.95, 202.18, 245.57])[0]; // 7
 */
export function GrubbsClassic(v: SplineVectorInput, a = 0.05): [number, number, number] {
  const g = standardScores('GrubbsClassic', v);
  const limit = grubbsLimit(g.length, requireProbability('GrubbsClassic', 'a', a));
  const i = g.indexOf(Math.max(...g));
  return [i, g[i], g[i] - limit];
}

/**
 * Points more than three standard deviations from the mean (Mathcad `ThreeSigma`).
 *
 * @param v - Data, at least 3 entries
 * @returns One row `[index, distance in standard deviations]` per point beyond three; without
 *   such a point the row of the most distant one, whose distance is then at most 3
 *
 * @example
 * ThreeSigma([1, 2, 3, 4, 100]); // [[4, 1.79]]
 */
export function ThreeSigma(v: SplineVectorInput): [number, number][] {
  const g = standardScores('ThreeSigma', v);
  const rows = g.map((s, i): [number, number] => [i, s]);
  const beyond = rows.filter((row) => row[1] > 3);
  return beyond.length > 0 ? beyond : [rows[g.indexOf(Math.max(...g))]];
}

function checkWindow(fnName: string, w: number, size: number): void {
  if (!Number.isInteger(w) || w < 1 || 2 * w > size) {
    throw new RangeError(`${fnName}: w must be an integer from 1 to half the number of points`);
  }
}

function extrema(
  fnName: string,
  sign: 1 | -1,
  first: ScreeningData,
  second?: number | SplineVectorInput,
  M2?: readonly (readonly number[])[],
  w = 1
): number[][] {
  if (M2 === undefined) {
    if (second !== undefined && typeof second !== 'number') {
      throw new TypeError(`${fnName}: use (M1, w) or (x, y, M2, w)`);
    }
    if (!isNestedSequence(first)) {
      throw new TypeError(`${fnName}: M1 must be a matrix with the columns x and y`);
    }
    const width = second ?? 1;
    const rows = readMatrix(fnName, first, 'M1');
    if (rows.some((r) => r.length !== 2)) {
      throw new RangeError(`${fnName}: M1 must have 2 columns`);
    }
    checkWindow(fnName, width, rows.length);
    return rows.filter((row, i) => {
      if (i === 0 || i === rows.length - 1) return false;
      for (let k = Math.max(0, i - width); k <= Math.min(rows.length - 1, i + width); k++) {
        if (k !== i && !(sign * (row[1] - rows[k][1]) > 0)) return false;
      }
      return true;
    });
  }
  const x = toNumericArray(fnName, first, 'x');
  const y = toNumericArray(fnName, second, 'y');
  const z = readMatrix(fnName, M2, 'M2');
  if (z.length !== x.length || z.some((r) => r.length !== y.length)) {
    throw new RangeError(`${fnName}: M2 must have x.length rows and y.length columns`);
  }
  checkWindow(fnName, w, Math.min(x.length, y.length));
  const out: number[][] = [];
  for (let i = 1; i < x.length - 1; i++) {
    for (let j = 1; j < y.length - 1; j++) {
      let top = true;
      for (let k = Math.max(0, i - w); top && k <= Math.min(x.length - 1, i + w); k++) {
        for (let l = Math.max(0, j - w); top && l <= Math.min(y.length - 1, j + w); l++) {
          top = (k === i && l === j) || sign * (z[i][j] - z[k][l]) > 0;
        }
      }
      if (top) out.push([x[i], y[j], z[i][j]]);
    }
  }
  return out;
}

/**
 * Local maxima of sampled data (Mathcad `localmax`).
 *
 * A point is a local maximum when it is greater than all points up to `w`
 * samples away. End points and the border of a grid do not count.
 *
 * @param M1 - Rows `[x, y]`, sorted by `x`
 * @param w - Half width of the window in samples (default `1`)
 * @returns Rows `[x, y]` of the maxima
 *
 * @example
 * localmax([[0, 0], [1, 3], [2, 1], [3, 4], [4, 0]]); // [[1, 3], [3, 4]]
 */
export function localmax(M1: readonly (readonly number[])[], w?: number): number[][];
/**
 * Local maxima of a surface on a grid.
 *
 * @param x - Coordinates of the rows of `M2`
 * @param y - Coordinates of the columns of `M2`
 * @param M2 - Values `[x][y]`
 * @param w - Half width of the window in samples (default `1`)
 * @returns Rows `[x, y, value]` of the maxima
 */
export function localmax(
  x: SplineVectorInput,
  y: SplineVectorInput,
  M2: readonly (readonly number[])[],
  w?: number
): number[][];
export function localmax(
  M1: ScreeningData,
  second?: number | SplineVectorInput,
  M2?: readonly (readonly number[])[],
  w?: number
): number[][] {
  return extrema('localmax', 1, M1, second, M2, w);
}

/**
 * Local minima of sampled data (Mathcad `localmin`); see {@link localmax}.
 *
 * @param M1 - Rows `[x, y]`, sorted by `x`
 * @param w - Half width of the window in samples (default `1`)
 * @returns Rows `[x, y]` of the minima
 *
 * @example
 * localmin([[0, 0], [1, 3], [2, 1], [3, 4], [4, 0]]); // [[2, 1]]
 */
export function localmin(M1: readonly (readonly number[])[], w?: number): number[][];
/**
 * Local minima of a surface on a grid.
 *
 * @param x - Coordinates of the rows of `M2`
 * @param y - Coordinates of the columns of `M2`
 * @param M2 - Values `[x][y]`
 * @param w - Half width of the window in samples (default `1`)
 * @returns Rows `[x, y, value]` of the minima
 */
export function localmin(
  x: SplineVectorInput,
  y: SplineVectorInput,
  M2: readonly (readonly number[])[],
  w?: number
): number[][];
export function localmin(
  M1: ScreeningData,
  second?: number | SplineVectorInput,
  M2?: readonly (readonly number[])[],
  w?: number
): number[][] {
  return extrema('localmin', -1, M1, second, M2, w);
}

/** Column vector in MATLAB order. */
function flatten(fnName: string, data: ScreeningData, label: string): number[] {
  if (!isNestedSequence(data)) return toNumericArray(fnName, data, label);
  const rows = readMatrix(fnName, data, label);
  if (rows.some((r) => r.length !== rows[0].length)) {
    throw new RangeError(`${fnName}: ${label} must be rectangular`);
  }
  return rows[0].flatMap((_, j) => rows.map((r) => r[j]));
}

/** Keep the positions where all columns are finite. */
function finiteRows<K extends string>(
  fnName: string,
  columns: Record<K, number[]>
): Record<K, number[]> {
  const lists = Object.values<number[]>(columns);
  const n = lists[0].length;
  if (lists.some((c) => c.length !== n)) {
    throw new RangeError(`${fnName}: all inputs must have the same number of entries`);
  }
  const keep = lists[0].map((_, i) => i).filter((i) => lists.every((c) => Number.isFinite(c[i])));
  return Object.fromEntries(
    Object.entries<number[]>(columns).map(([k, c]) => [k, keep.map((i) => c[i])])
  ) as Record<K, number[]>;
}

/**
 * Prepare data for a curve fit (MATLAB `prepareCurveData`): flatten matrices
 * column by column and drop the points with a `NaN` or infinite entry.
 *
 * @param xin - Abscissae; an empty array means `1, 2, 3, ...`
 * @param yin - Values
 * @param win - Weights
 * @returns `x`, `y` and, with weights, `w`
 *
 * @example
 * prepareCurveData([1, 2, 3], [4, NaN, 6]); // { x: [1, 3], y: [4, 6] }
 */
export function prepareCurveData(
  xin: ScreeningData,
  yin: ScreeningData
): { x: number[]; y: number[] };
export function prepareCurveData(
  xin: ScreeningData,
  yin: ScreeningData,
  win: ScreeningData
): { x: number[]; y: number[]; w: number[] };
export function prepareCurveData(
  xin: ScreeningData,
  yin: ScreeningData,
  win?: ScreeningData
): { x: number[]; y: number[]; w?: number[] } {
  const fnName = 'prepareCurveData';
  const y = flatten(fnName, yin, 'yin');
  const given = flatten(fnName, xin, 'xin');
  const x = given.length === 0 ? y.map((_, i) => i + 1) : given;
  return win === undefined
    ? finiteRows(fnName, { x, y })
    : finiteRows(fnName, { x, y, w: flatten(fnName, win, 'win') });
}

/**
 * Prepare data for a surface fit (MATLAB `prepareSurfaceData`).
 *
 * When `zin` is a matrix and `xin`, `yin` are vectors, `xin` belongs to the
 * columns and `yin` to the rows. Matrices are flattened column by column;
 * points with a `NaN` or infinite entry are dropped.
 *
 * @param xin - First coordinates
 * @param yin - Second coordinates
 * @param zin - Values
 * @param win - Weights
 * @returns `x`, `y`, `z` and, with weights, `w`
 *
 * @example
 * prepareSurfaceData([1, 2, 3], [10, 20], [[1, 2, 3], [4, 5, 6]]).z; // [1, 4, 2, 5, 3, 6]
 */
export function prepareSurfaceData(
  xin: ScreeningData,
  yin: ScreeningData,
  zin: ScreeningData
): { x: number[]; y: number[]; z: number[] };
export function prepareSurfaceData(
  xin: ScreeningData,
  yin: ScreeningData,
  zin: ScreeningData,
  win: ScreeningData
): { x: number[]; y: number[]; z: number[]; w: number[] };
export function prepareSurfaceData(
  xin: ScreeningData,
  yin: ScreeningData,
  zin: ScreeningData,
  win?: ScreeningData
): { x: number[]; y: number[]; z: number[]; w?: number[] } {
  const fnName = 'prepareSurfaceData';
  let x = flatten(fnName, xin, 'xin');
  let y = flatten(fnName, yin, 'yin');
  const z = flatten(fnName, zin, 'zin');
  if (isNestedSequence(zin) && !isNestedSequence(xin) && !isNestedSequence(yin)) {
    const [rows, cols] = [y, x];
    if (rows.length * cols.length !== z.length || cols.length !== z.length / rows.length) {
      throw new RangeError(`${fnName}: zin must have yin.length rows and xin.length columns`);
    }
    if ((zin as readonly unknown[]).length !== rows.length) {
      throw new RangeError(`${fnName}: zin must have yin.length rows and xin.length columns`);
    }
    x = cols.flatMap((v) => rows.map(() => v));
    y = cols.flatMap(() => rows);
  }
  return win === undefined
    ? finiteRows(fnName, { x, y, z })
    : finiteRows(fnName, { x, y, z, w: flatten(fnName, win, 'win') });
}

/** Rule of {@link excludedata}. */
export type ExcludeRule =
  | { /** Keep `xmin <= x <= xmax` and `ymin <= y <= ymax`. */ box: readonly number[] }
  | { /** Keep `xmin <= x <= xmax`. */ domain: readonly number[] }
  | { /** Keep `ymin <= y <= ymax`. */ range: readonly number[] }
  | { /** Exclude the points with these zero-based indices. */ indices: readonly number[] };

/**
 * Mark points to leave out of a fit (MATLAB `excludedata`).
 *
 * @param x - Abscissae
 * @param y - Values
 * @param rule - `{ box: [xmin, xmax, ymin, ymax] }`, `{ domain: [xmin, xmax] }`,
 *   `{ range: [ymin, ymax] }` or `{ indices: [...] }`
 * @returns Mask with `true` for each excluded point, for the option `exclude` of `fitCurve`
 *
 * @example
 * excludedata([1, 2, 3], [5, 50, 6], { range: [0, 10] }); // [false, true, false]
 */
export function excludedata(
  x: SplineVectorInput,
  y: SplineVectorInput,
  rule: ExcludeRule
): boolean[] {
  const fnName = 'excludedata';
  const xs = toNumericArray(fnName, x, 'x');
  const ys = toNumericArray(fnName, y, 'y');
  if (xs.length !== ys.length) throw new RangeError(`${fnName}: x and y must have the same length`);
  const keys = rule !== null && typeof rule === 'object' ? Object.keys(rule) : [];
  if (keys.length !== 1) {
    throw new TypeError(`${fnName}: give one rule: box, domain, range or indices`);
  }
  if ('indices' in rule) {
    const drop = new Set(rule.indices.map((i) => assertIndex(fnName, i, xs.length)));
    return xs.map((_, i) => drop.has(i));
  }
  const limits = (list: unknown, size: number): number[] => {
    const v = toNumericArray(fnName, list, 'limits');
    if (v.length !== size) throw new RangeError(`${fnName}: expected ${size} limits`);
    for (let k = 0; k < size; k += 2) {
      if (!(v[k] <= v[k + 1])) throw new RangeError(`${fnName}: a lower limit exceeds the upper`);
    }
    return v;
  };
  const outside = (v: number, lo: number, hi: number): boolean => !(v >= lo && v <= hi);
  if ('domain' in rule) {
    const [a, b] = limits(rule.domain, 2);
    return xs.map((v) => outside(v, a, b));
  }
  if ('range' in rule) {
    const [a, b] = limits(rule.range, 2);
    return ys.map((v) => outside(v, a, b));
  }
  if ('box' in rule) {
    const [a, b, c, d] = limits(rule.box, 4);
    return xs.map((v, i) => outside(v, a, b) || outside(ys[i], c, d));
  }
  throw new TypeError(`${fnName}: give one rule: box, domain, range or indices`);
}
