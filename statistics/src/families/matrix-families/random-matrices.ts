import { Complex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { hypergeometricDist } from '../counting.js';
import { withDraw } from '../composed-families/law-assembly.js';
import {
  assertOptions,
  empiricalDist,
  finiteSample,
} from '../parametric-families/data-families.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { createRng } from '../../probability-laws/seeded.js';
import { matrixSampler, type MatrixRows, type MatrixSampler } from './matrix-support.js';

/** The uniform (Haar) law on a compact matrix group. */
export interface MatrixGroupDistribution<M = MatrixRows> {
  /** Size of the matrices. */
  readonly dimension: number;
  /** Seeded sampling with a `Generator` or a uniform `() => number` source. */
  sampleWith: MatrixSampler<M>;
}

/** Validate the size of a group. */
function groupSize(fn: string, dimension: number): number {
  dimension = _numberArg(fn, 'dimension', dimension);
  if (!Number.isInteger(dimension) || dimension < 1 || dimension > 10_000) {
    throw new RangeError(`${fn}: the dimension must be an integer from 1 to 10000`);
  }
  return dimension;
}

/**
 * A Haar matrix as a product of Householder reflections (Stewart 1980): the reflection of step `k`
 * takes the last `n - k` coordinates to a uniform direction. Returns the matrix and its determinant.
 */
function haarOrthogonal(n: number, rng: () => number): { q: MatrixRows; sign: number } {
  const q = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => +(i === j)));
  const flip = new Array<number>(n).fill(1);
  let sign = 1;
  for (let k = 0; k < n - 1; k++) {
    const x = Array.from({ length: n - k }, () => normalSampleRng(rng));
    const norm = Math.hypot(...x);
    const s = x[0] < 0 ? -1 : 1;
    flip[k] = -s;
    x[0] += s * norm;
    const beta = 2 / x.reduce((t, v) => t + v * v, 0);
    // q <- q (I - beta x x') on the columns k .. n - 1.
    for (const row of q) {
      let t = 0;
      for (let j = k; j < n; j++) t += row[j] * x[j - k];
      t *= beta;
      for (let j = k; j < n; j++) row[j] -= t * x[j - k];
    }
    sign *= -flip[k];
  }
  flip[n - 1] = rng() < 0.5 ? -1 : 1;
  sign *= flip[n - 1];
  for (const row of q) for (let j = 0; j < n; j++) row[j] *= flip[j];
  return { q, sign };
}

/**
 * Uniform (Haar) distribution on the orthogonal group `O(n)`. SciPy: `ortho_group(dim)`.
 *
 * @param dimension - Size of the matrices
 * @returns A {@link MatrixGroupDistribution}
 *
 * @example
 * ```ts
 * orthogonalGroupDist(3).sampleWith(Math.random); // Q with Q Q' = I
 * ```
 */
export function orthogonalGroupDist(dimension: number): MatrixGroupDistribution {
  const fn = 'orthogonalGroupDist';
  _noIgnoredOptions(fn, arguments, 1);
  const n = groupSize(fn, dimension);
  return { dimension: n, sampleWith: matrixSampler((rng) => haarOrthogonal(n, rng).q) };
}

/**
 * Uniform (Haar) distribution on the special orthogonal group `SO(n)`, the rotations.
 * SciPy: `special_ortho_group(dim)`.
 *
 * @param dimension - Size of the matrices
 * @returns A {@link MatrixGroupDistribution}
 *
 * @example
 * ```ts
 * specialOrthogonalGroupDist(3).sampleWith(Math.random); // a random rotation
 * ```
 */
export function specialOrthogonalGroupDist(dimension: number): MatrixGroupDistribution {
  const fn = 'specialOrthogonalGroupDist';
  _noIgnoredOptions(fn, arguments, 1);
  const n = groupSize(fn, dimension);
  return {
    dimension: n,
    sampleWith: matrixSampler((rng) => {
      const { q, sign } = haarOrthogonal(n, rng);
      // A change of sign of one column maps the other half of O(n) to SO(n) and keeps Haar measure.
      if (sign < 0) for (const row of q) row[0] = -row[0];
      return q;
    }),
  };
}

/**
 * Uniform (Haar) distribution on the unitary group `U(n)`. SciPy: `unitary_group(dim)`.
 *
 * @param dimension - Size of the matrices
 * @returns A {@link MatrixGroupDistribution} of matrices with `Complex` entries
 *
 * @example
 * ```ts
 * unitaryGroupDist(2).sampleWith(Math.random)[0][0].re; // a number in [-1, 1]
 * ```
 */
export function unitaryGroupDist(dimension: number): MatrixGroupDistribution<Complex[][]> {
  const fn = 'unitaryGroupDist';
  _noIgnoredOptions(fn, arguments, 1);
  const n = groupSize(fn, dimension);
  return {
    dimension: n,
    sampleWith: matrixSampler((rng) => {
      // Gram-Schmidt, twice, on independent complex normal rows: QR with a positive diagonal of R.
      const rows: Complex[][] = [];
      while (rows.length < n) {
        const v = Array.from({ length: n }, () => ({
          re: normalSampleRng(rng),
          im: normalSampleRng(rng),
        }));
        for (let pass = 0; pass < 2; pass++) {
          for (const u of rows) {
            let [re, im] = [0, 0];
            for (let j = 0; j < n; j++) {
              re += u[j].re * v[j].re + u[j].im * v[j].im;
              im += u[j].re * v[j].im - u[j].im * v[j].re;
            }
            for (let j = 0; j < n; j++) {
              v[j].re -= re * u[j].re - im * u[j].im;
              v[j].im -= re * u[j].im + im * u[j].re;
            }
          }
        }
        const norm = Math.sqrt(v.reduce((s, z) => s + z.re * z.re + z.im * z.im, 0));
        // A row in the span of the others has the probability 0; draw it again.
        if (norm > 1e-10) rows.push(v.map((z) => new Complex(z.re / norm, z.im / norm)));
      }
      return rows;
    }),
  };
}

/** A law of correlation matrices with fixed eigenvalues. */
export interface CorrelationDistribution {
  /** Eigenvalues of every matrix of the law. */
  readonly eigenvalues: number[];
  /** Seeded sampling with a `Generator` or a uniform `() => number` source. */
  sampleWith: MatrixSampler;
}

/** Replace rows and columns `i`, `j` of the symmetric `m` by their plane rotation. */
function rotateSymmetric(m: MatrixRows, i: number, j: number, c: f64, s: f64): void {
  for (const row of m) {
    const [a, b] = [row[i], row[j]];
    row[i] = c * a - s * b;
    row[j] = s * a + c * b;
  }
  const [p, q] = [m[i], m[j]];
  m[i] = p.map((v, k) => c * v - s * q[k]);
  m[j] = p.map((v, k) => s * v + c * q[k]);
}

/**
 * Random correlation matrices with the given eigenvalues: a random orthogonal similarity of the
 * diagonal matrix, followed by plane rotations that bring each diagonal entry to 1 (Davies and
 * Higham 2000). SciPy: `random_correlation(eigs)`.
 *
 * @param eigenvalues - Eigenvalues >= 0 whose sum is their number
 * @param options - `tolerance` (default 1e-7) for that sum; the eigenvalues are scaled to it
 * @returns A {@link CorrelationDistribution}
 *
 * @example
 * ```ts
 * randomCorrelationDist([0.5, 0.8, 1.2, 1.5]).sampleWith(Math.random); // a 4 x 4 matrix
 * ```
 */
export function randomCorrelationDist(
  eigenvalues: ArrayLike<number>,
  options: { tolerance?: number } = {}
): CorrelationDistribution {
  const fn = 'randomCorrelationDist';
  assertOptions(fn, options, ['tolerance']);
  const { tolerance = 1e-7 } = options;
  const given = finiteSample(fn, eigenvalues, 'eigenvalues');
  const n = given.length;
  if (n < 2) throw new RangeError(`${fn}: at least 2 eigenvalues are necessary`);
  if (given.some((v) => v < 0)) throw new RangeError(`${fn}: eigenvalues must not be negative`);
  const sum = given.reduce((s, v) => s + v, 0);
  if (!(Math.abs(sum - n) <= tolerance)) {
    throw new RangeError(`${fn}: the eigenvalues must have the sum ${n} (got ${sum})`);
  }
  const eigs = given.map((v) => (v * n) / sum);
  return {
    eigenvalues: given,
    sampleWith: matrixSampler((rng) => {
      const { q } = haarOrthogonal(n, rng);
      const m = q.map((a) => q.map((b) => a.reduce((s, v, k) => s + v * eigs[k] * b[k], 0)));
      for (let step = 0; step < n - 1; step++) {
        // One entry below 1 and one above it exist while the diagonal is not constant.
        let [low, high] = [-1, -1];
        for (let k = 0; k < n; k++) {
          if (m[k][k] < 1 && (low < 0 || m[k][k] < m[low][low])) low = k;
          if (m[k][k] > 1 && (high < 0 || m[k][k] > m[high][high])) high = k;
        }
        if (low < 0 || high < 0) break;
        const [a, b, d] = [m[low][low] - 1, m[low][high], m[high][high] - 1];
        // t^2 d - 2 t b + a = 0 gives the new entry `low` the value 1.
        const root = Math.sqrt(b * b - a * d);
        const t = (b + (b < 0 ? -root : root)) / d;
        const c = 1 / Math.hypot(1, t);
        rotateSymmetric(m, low, high, c, c * t);
        m[low][low] = 1;
      }
      for (let i = 0; i < n; i++) {
        m[i][i] = 1;
        for (let j = 0; j < i; j++) m[i][j] = m[j][i];
      }
      return m;
    }),
  };
}

/** The law of a contingency table with fixed margins. */
export interface RandomTableDistribution {
  /** Row sums. */
  readonly row: number[];
  /** Column sums. */
  readonly col: number[];
  /** Mean table, `row[i] col[j] / n`. */
  readonly mean: MatrixRows;
  /** Probability of a table; 0 when its margins differ. */
  pmf: (table: readonly (readonly number[])[]) => f64;
  /** Log probability of a table. */
  logpmf: (table: readonly (readonly number[])[]) => f64;
  /** Seeded sampling with a `Generator` or a uniform `() => number` source. */
  sampleWith: MatrixSampler;
}

/**
 * Distribution of a contingency table of independent factors with fixed margins.
 * SciPy: `random_table(row, col)`.
 *
 * @param row - Row sums, non-negative integers
 * @param col - Column sums, non-negative integers with the same total
 * @returns A {@link RandomTableDistribution}
 *
 * @example
 * ```ts
 * randomTableDist([1, 5], [2, 3, 1]).mean; // [[1/3, 0.5, 1/6], [5/3, 2.5, 5/6]]
 * ```
 */
export function randomTableDist(
  row: ArrayLike<number>,
  col: ArrayLike<number>
): RandomTableDistribution {
  const fn = 'randomTableDist';
  _noIgnoredOptions(fn, arguments, 2);
  const [r, c] = [finiteSample(fn, row, 'row'), finiteSample(fn, col, 'col')];
  if (![...r, ...c].every((v) => Number.isSafeInteger(v) && v >= 0)) {
    throw new RangeError(`${fn}: row and col must hold non-negative integers`);
  }
  const total = r.reduce((s, v) => s + v, 0);
  if (total !== c.reduce((s, v) => s + v, 0)) {
    throw new RangeError(`${fn}: row and col must have the same sum`);
  }
  if (total === 0) throw new RangeError(`${fn}: the table must not be empty`);
  const logFactorials = (v: readonly number[]): f64 => v.reduce((s, k) => s + _lgamma(k + 1), 0);
  const base = logFactorials(r) + logFactorials(c) - _lgamma(total + 1);
  const logpmf = (table: readonly (readonly number[])[]): f64 => {
    if (table?.length !== r.length || table.some((t) => t?.length !== c.length)) {
      throw new RangeError(`${fn}: a table must be ${r.length} x ${c.length}`);
    }
    if (table.some((t) => t.some(Number.isNaN))) return NaN;
    if (!table.every((t) => t.every((v) => Number.isInteger(v) && v >= 0))) return -Infinity;
    const margins =
      table.every((t, i) => t.reduce((s, v) => s + v, 0) === r[i]) &&
      c.every((v, j) => table.reduce((s, t) => s + t[j], 0) === v);
    return margins ? base - table.reduce((s, t) => s + logFactorials(t), 0) : -Infinity;
  };
  return {
    row: r,
    col: c,
    mean: r.map((a) => c.map((b) => (a * b) / total)),
    logpmf,
    pmf: (table) => Math.exp(logpmf(table)),
    // Each entry given the ones before it is hypergeometric (Patefield 1981).
    sampleWith: matrixSampler((rng) => {
      const left = c.slice();
      return r.map((a) => {
        let need = a;
        let pool = left.reduce((s, v) => s + v, 0);
        return left.map((v, j) => {
          const law = hypergeometricDist(pool, v, need);
          const k =
            need === 0 || v === 0 ? 0 : (law.sampleWith?.(rng) ?? law.quantile(openUniform(rng)));
          pool -= v;
          need -= k;
          left[j] -= k;
          return k;
        });
      });
    }),
  };
}

/** Options of {@link matrixPropertyDist}. */
export interface MatrixPropertyOptions {
  /** Number of random matrices behind the probabilities (default 10,000). */
  samples?: number;
  /** Seed of those matrices (default 0, so results repeat). */
  seed?: number | string;
}

/** The distribution of a matrix property. */
export interface MatrixPropertyDistribution extends Distribution {
  /** Number of random matrices behind the probabilities. */
  readonly sampleCount: number;
}

/**
 * Distribution of a number that is computed from a random matrix.
 * Wolfram: `MatrixPropertyDistribution[expr, x \[Distributed] dist]`.
 *
 * The probabilities, moments and quantiles are those of `samples` random matrices, so they carry
 * the sampling error of an estimate (about `1 / sqrt(samples)`). `sampleWith` draws a new matrix
 * for each number and is exact.
 *
 * @param property - A function of the matrix that returns a finite number
 * @param dist - Any law with a `sampleWith` method: a matrix, group or correlation law
 * @param options - Number of samples and seed
 * @returns A {@link MatrixPropertyDistribution}
 *
 * @example
 * ```ts
 * const trace = (m: number[][]) => m[0][0] + m[1][1];
 * matrixPropertyDist(trace, wishartDist(4, [[1, 0], [0, 1]])).mean; // about 8
 * ```
 */
export function matrixPropertyDist<M>(
  property: (matrix: M) => number,
  dist: { sampleWith: MatrixSampler<M> },
  options: MatrixPropertyOptions = {}
): MatrixPropertyDistribution {
  const fn = 'matrixPropertyDist';
  assertOptions(fn, options, ['samples', 'seed']);
  if (typeof property !== 'function') throw new TypeError(`${fn}: property must be a function`);
  if (typeof dist?.sampleWith !== 'function') {
    throw new TypeError(`${fn}: dist must have a sampleWith method`);
  }
  const { samples = 10_000, seed = 0 } = options;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`${fn}: samples must be a positive integer`);
  }
  const draw = (uniform: () => number): number => {
    const v = property(dist.sampleWith(uniform));
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`${fn}: the property must be a finite number`);
    }
    return v;
  };
  const rng = createRng(seed);
  const values = Array.from({ length: samples }, () => draw(rng));
  return Object.assign(withDraw(empiricalDist(values), draw), { sampleCount: samples });
}
