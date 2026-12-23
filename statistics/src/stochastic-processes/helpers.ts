/**
 * Shared validation, PRNG sampling, linear algebra, optimization, and series utilities
 * for stochastic processes, HMMs, queueing, spatial point processes, and time-series data.
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { lgammaNumber } from '@danielsimonjr/mathts-core/internal';
import { cholesky, eigvals, lu, luSolve, matrixExpm } from '@danielsimonjr/mathts-matrix';
import { gammaSampleRng } from '../probability-laws/gamma-sample.js';

/** Seed option accepted by stochastic simulation and estimation functions. */
export interface ProcessSeedOptions {
  /** Deterministic seed (finite integer/number or string) for reproducible simulation. */
  seed?: number | string | null;
}

/** Distribution-like object accepted by compound, renewal, queueing, and cluster processes. */
export interface DistLike {
  /** Distribution mean. */
  readonly mean: number;
  /** Distribution variance. */
  readonly variance: number;
  /** Optional inverse CDF used for seeded deterministic sampling. */
  readonly quantile?: (p: number) => number;
  /** Optional density or mass function. */
  readonly pdf?: (x: number) => number;
  /** Optional cumulative distribution function. */
  readonly cdf?: (x: number) => number;
  /** Unseeded sampler fallback. */
  readonly sample?: () => number;
}

/** A rectangular or spherical spatial domain in R^d for point processes. */
export type SpatialRegion =
  | readonly (readonly [number, number])[]
  | {
      readonly bounds: readonly (readonly [number, number])[];
    }
  | {
      readonly center: readonly number[];
      readonly radius: number;
    };

/** Normalized rectangular bounding box representation in R^d. */
export interface NormalizedSpatialRegion {
  readonly kind: 'box' | 'ball';
  readonly dimension: number;
  readonly bounds: readonly (readonly [number, number])[];
  readonly center?: readonly number[];
  readonly radius?: number;
  readonly volume: number;
}

/** Point dataset accepted by point-process estimation and goodness-of-fit functions. */
export interface SpatialPointData {
  readonly kind: 'SpatialPointData';
  readonly points: readonly (readonly number[])[];
  readonly dimension: number;
  readonly region?: NormalizedSpatialRegion;
}

/** Frozen resampling method specification created by {@link ResamplingMethod}. */
export interface ResamplingMethodSpec {
  readonly kind: 'ResamplingMethod';
  readonly method:
    | 'Linear'
    | 'Constant'
    | 'HoldFromLeft'
    | 'HoldFromRight'
    | 'Nearest'
    | 'Spline'
    | 'ConstantValue';
  readonly order?: number;
  readonly fillValue?: number;
  /** Evaluate resampled value at query time `t` from sorted `timestamps` and `values`. */
  readonly evaluate: (
    timestamps: readonly number[],
    values: readonly number[],
    t: number
  ) => number;
}

/** Frozen merging function specification created by {@link MergingFunction}. */
export interface MergingFunctionSpec<T = number, R = number> {
  readonly kind: 'MergingFunction';
  readonly name: string;
  /** Combine a non-empty array of colliding values. */
  readonly apply: (values: readonly T[]) => R;
}

/** Frozen temporal observation window created by {@link TimeObservationWindow}. */
export interface TimeObservationWindowSpec {
  readonly kind: 'TimeObservationWindow';
  readonly start: number;
  readonly end: number;
  readonly duration: number;
  readonly includeStart: boolean;
  readonly includeEnd: boolean;
  /** Test whether timestamp `t` lies inside the observation window. */
  readonly contains: (t: number | Date) => boolean;
  /** Return a new series restricted to points inside the observation window. */
  readonly clip: <V>(series: SeriesInput<V>) => TimeSeriesData<V> | EventSeriesData<V>;
}

/** Frozen holiday calendar specification created by {@link HolidayCalendar}. */
export interface HolidayCalendarSpec {
  readonly kind: 'HolidayCalendar';
  readonly name: string;
  /** Return all observed holiday dates (UTC Date objects) for the given calendar year. */
  readonly holidays: (year: number) => readonly Date[];
  /** Test whether `date` falls on an observed holiday. */
  readonly isHoliday: (date: Date | string | number) => boolean;
  /** Test whether `date` is a weekday that is not an observed holiday. */
  readonly isBusinessDay: (date: Date | string | number) => boolean;
  /** Return the next business day strictly after `date` (or `date` itself if `inclusive` is true). */
  readonly nextBusinessDay: (date: Date | string | number, inclusive?: boolean) => Date;
  /** Return the previous business day strictly before `date` (or `date` itself if `inclusive` is true). */
  readonly previousBusinessDay: (date: Date | string | number, inclusive?: boolean) => Date;
  /** Count business days in `[start, end]` (inclusive of endpoints). */
  readonly businessDaysBetween: (
    start: Date | string | number,
    end: Date | string | number
  ) => number;
}

/** Immutable time series container with sorted timestamps and values. */
export interface TimeSeriesData<V = number> {
  readonly kind: 'TimeSeries';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
  readonly length: number;
  readonly path: readonly (readonly [number, V])[];
  readonly resamplingMethod?: ResamplingMethodSpec;
}

/** Immutable event series container with sorted event timestamps and values. */
export interface EventSeriesData<V = number> {
  readonly kind: 'EventSeries';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
  readonly length: number;
  readonly path: readonly (readonly [number, V])[];
  readonly window?: TimeObservationWindowSpec;
}

/** Immutable ensemble of simulated paths returned by {@link RandomFunction}. */
export interface TemporalData<V = number> {
  readonly kind: 'TemporalData';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
  readonly path: readonly (readonly [number, V])[];
  readonly paths: readonly (TimeSeriesData<V> | EventSeriesData<V>)[];
  readonly pathCount: number;
  readonly processKind: string;
}

/**
 * The fields that every time series or event series object has: the results of `RandomFunction`
 * and of the `TimeSeries*` operations, and the objects that `TimeSeries()` and `EventSeries()`
 * return.
 */
export interface SeriesRecord<V = number> {
  readonly kind: 'TimeSeries' | 'EventSeries';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
}

/** Accepted input formats for time-series and event-series operations. */
export type SeriesInput<V = number> =
  SeriesRecord<V> | TemporalData<V> | readonly (readonly [number | Date, V])[] | readonly V[];

/** Row-oriented tabular data (`Record<string, unknown>[]`). */
export type RowTable = readonly Record<string, unknown>[];

/** Column-oriented tabular data. */
export interface ColumnarTable {
  readonly kind?: 'Tabular';
  readonly columns: Readonly<Record<string, readonly unknown[]>>;
  readonly columnNames?: readonly string[];
  readonly rowCount?: number;
}

/** Tabular input accepted by {@link CastColumns}, {@link RenameColumns}, and {@link PivotToColumns}. */
export type TabularData = RowTable | ColumnarTable;

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

/** Validate that `value` is a finite number. */
export function requireStochasticFinite(value: unknown, name: string, fn: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite (got ${value})`);
  }
  return value;
}

/** Validate that `value` is a finite strictly positive number. */
export function assertPositiveFinite(value: unknown, name: string, fn: string): number {
  const n = requireStochasticFinite(value, name, fn);
  if (!(n > 0)) {
    throw new RangeError(`${fn}: ${name} must be strictly positive (got ${n})`);
  }
  return n;
}

/** Validate that `value` is a finite non-negative number. */
export function assertNonNegativeFinite(value: unknown, name: string, fn: string): number {
  const n = requireStochasticFinite(value, name, fn);
  if (n < 0) {
    throw new RangeError(`${fn}: ${name} must be non-negative (got ${n})`);
  }
  return n;
}

/** Validate that `value` is a probability in `[0, 1]`. */
export function assertProbability(value: unknown, name: string, fn: string): number {
  const n = requireStochasticFinite(value, name, fn);
  if (n < 0 || n > 1) {
    throw new RangeError(`${fn}: ${name} must be in [0, 1] (got ${n})`);
  }
  return n;
}

/** Validate that `value` is a positive integer. */
export function assertPositiveInteger(value: unknown, name: string, fn: string): number {
  const n = requireStochasticFinite(value, name, fn);
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer (got ${n})`);
  }
  return n;
}

/** Validate that `value` is a non-negative integer. */
export function assertNonNegativeInteger(value: unknown, name: string, fn: string): number {
  const n = requireStochasticFinite(value, name, fn);
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer (got ${n})`);
  }
  return n;
}

/** Validate that `vec` is an array of finite numbers (optionally enforcing minimum length). */
export function assertStochasticFiniteVector(
  vec: unknown,
  name: string,
  fn: string,
  minLength = 0
): readonly number[] {
  if (!Array.isArray(vec)) {
    throw new TypeError(`${fn}: ${name} must be an array of numbers`);
  }
  if (vec.length < minLength) {
    throw new RangeError(
      `${fn}: ${name} must have length at least ${minLength} (got ${vec.length})`
    );
  }
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = requireStochasticFinite(vec[i], `${name}[${i}]`, fn);
  }
  return Object.freeze(out);
}

/** Validate a rectangular 2D finite numeric matrix and return a frozen deep copy. */
export function assertMatrix2D(
  mat: unknown,
  name: string,
  fn: string,
  requireSquare = false
): readonly (readonly number[])[] {
  if (!Array.isArray(mat) || mat.length === 0) {
    throw new TypeError(`${fn}: ${name} must be a non-empty 2D array of numbers`);
  }
  const rows = mat.length;
  const first = mat[0];
  if (!Array.isArray(first) || first.length === 0) {
    throw new TypeError(`${fn}: ${name}[0] must be a non-empty array of numbers`);
  }
  const cols = first.length;
  if (requireSquare && rows !== cols) {
    throw new RangeError(`${fn}: ${name} must be square (got ${rows}x${cols})`);
  }
  const out: (readonly number[])[] = new Array(rows);
  for (let i = 0; i < rows; i++) {
    const row = mat[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fn}: ${name} must be rectangular (row ${i} has incompatible length)`);
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      copy[j] = requireStochasticFinite(row[j], `${name}[${i}][${j}]`, fn);
    }
    out[i] = Object.freeze(copy);
  }
  return Object.freeze(out);
}

/** Validate that `mat` is a row-stochastic matrix (entries in `[0, 1]`, rows sum to 1). */
export function assertRowStochasticMatrix(
  mat: unknown,
  name: string,
  fn: string,
  requireSquare = false,
  tol = 1e-6
): readonly (readonly number[])[] {
  const M = assertMatrix2D(mat, name, fn, requireSquare);
  for (let i = 0; i < M.length; i++) {
    let rowSum = 0;
    for (let j = 0; j < M[i].length; j++) {
      const v = M[i][j];
      if (v < -tol || v > 1 + tol) {
        throw new RangeError(`${fn}: ${name}[${i}][${j}] must be in [0, 1] (got ${v})`);
      }
      rowSum += v;
    }
    if (Math.abs(rowSum - 1) > tol) {
      throw new RangeError(`${fn}: row ${i} of ${name} must sum to 1 (got ${rowSum})`);
    }
  }
  return M;
}

/** Validate that `mat` is a continuous-time Markov generator (Q-matrix). */
export function assertGeneratorMatrix(
  mat: unknown,
  name: string,
  fn: string,
  tol = 1e-6
): readonly (readonly number[])[] {
  const Q = assertMatrix2D(mat, name, fn, true);
  const n = Q.length;
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      const v = Q[i][j];
      if (i !== j && v < -tol) {
        throw new RangeError(
          `${fn}: off-diagonal ${name}[${i}][${j}] must be non-negative (got ${v})`
        );
      }
      rowSum += v;
    }
    if (Math.abs(rowSum) > tol) {
      throw new RangeError(`${fn}: row ${i} of generator ${name} must sum to 0 (got ${rowSum})`);
    }
  }
  return Q;
}

/** Validate a distribution-like object (supports MathTS Distribution objects and custom specs). */
export function assertDistLike(dist: unknown, name: string, fn: string): DistLike {
  if (typeof dist !== 'object' || dist === null) {
    throw new TypeError(`${fn}: ${name} must be a distribution object`);
  }
  const rec = dist as Partial<DistLike>;
  if (typeof rec.mean !== 'number' || !Number.isFinite(rec.mean)) {
    throw new TypeError(`${fn}: ${name} must have a finite numeric 'mean' property`);
  }
  if (typeof rec.variance !== 'number' || !Number.isFinite(rec.variance) || rec.variance < 0) {
    throw new TypeError(`${fn}: ${name} must have a finite non-negative 'variance' property`);
  }
  if (typeof rec.quantile !== 'function' && typeof rec.sample !== 'function') {
    throw new TypeError(`${fn}: ${name} must provide a 'quantile' or 'sample' method`);
  }
  return rec as DistLike;
}

// ---------------------------------------------------------------------------
// Seeded PRNG & sampling utilities
// ---------------------------------------------------------------------------

/** Create a deterministic {@link SeededRng} from an optional seed. */
export function makeRng(seed?: number | string | null): SeededRng {
  if (seed === undefined || seed === null) {
    const autoSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0x100000000)) | 0;
    return createSeededRng(autoSeed);
  }
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) {
      throw new RangeError(`seed must be finite (got ${seed})`);
    }
    return createSeededRng(seed);
  }
  if (typeof seed === 'string') {
    return createSeededRng(seed);
  }
  throw new TypeError('seed must be a number, string, or null/undefined');
}

/** Draw an exponential variate Exp(rate) with mean `1 / rate`. */
export function sampleExponential(rate: number, rng: SeededRng): number {
  const u = Math.max(1e-300, 1 - rng.next());
  return -Math.log(u) / rate;
}

/** Draw a Gamma(shape, rate) variate with mean `shape / rate` via Marsaglia & Tsang. */
export function sampleGamma(shape: number, rate: number, rng: SeededRng): number {
  if (shape <= 0) return 0;
  return gammaSampleRng(shape, () => rng.next()) / rate;
}

/**
 * Draw a Poisson(lambda) variate using Knuth's method for `lambda < 30`
 * and Atkinson's (1979) exact PTRD/rejection method for `lambda >= 30`.
 */
export function sampleStochasticPoisson(lambda: number, rng: SeededRng): number {
  if (lambda <= 0) return 0;
  if (lambda < 30) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= rng.next();
    } while (p > L);
    return k - 1;
  }
  // Atkinson (1979) Algorithm PA for large lambda
  const c = 0.767 - 3.36 / lambda;
  const beta = Math.PI / Math.sqrt(3 * lambda);
  const alpha = beta * lambda;
  const kConst = Math.log(c) - lambda - Math.log(beta);
  for (;;) {
    const u = Math.max(1e-15, Math.min(1 - 1e-15, rng.next()));
    const x = (alpha - Math.log((1 - u) / u)) / beta;
    const n = Math.floor(x + 0.5);
    if (n < 0) continue;
    const v = Math.max(1e-15, rng.next());
    const y = alpha - beta * x;
    const expY = Math.exp(y);
    const lhs = y + Math.log(v / ((1 + expY) * (1 + expY)));
    const rhs = kConst + n * Math.log(lambda) - lgammaNumber(n + 1);
    if (lhs <= rhs) return n;
  }
}

/** Draw an index in `0..probs.length - 1` according to probability vector `probs`. */
export function sampleCategorical(probs: readonly number[], rng: SeededRng): number {
  const u = rng.next();
  let cum = 0;
  for (let i = 0; i < probs.length; i++) {
    cum += probs[i];
    if (u < cum) return i;
  }
  return probs.length - 1;
}

/** Draw one seeded sample from a {@link DistLike} distribution object. */
export function sampleFromDist(dist: DistLike, rng: SeededRng): number {
  if (typeof dist.quantile === 'function') {
    const u = Math.max(1e-15, Math.min(1 - 1e-15, rng.next()));
    const val = dist.quantile(u);
    if (Number.isFinite(val)) return val;
  }
  if (typeof dist.sample === 'function') {
    return dist.sample();
  }
  return dist.mean;
}

/** Unit ball volume V_d = pi^(d/2) / Gamma(d/2 + 1) in R^d. */
export function unitBallVolume(d: number): number {
  return Math.pow(Math.PI, d / 2) / Math.exp(lgammaNumber(d / 2 + 1));
}

/** Sample a uniform random unit vector on the sphere S^(d-1). */
export function sampleUnitSphere(d: number, rng: SeededRng): number[] {
  if (d === 1) return [rng.next() < 0.5 ? -1 : 1];
  for (;;) {
    const v = new Array<number>(d);
    let normSq = 0;
    for (let i = 0; i < d; i++) {
      const z = rng.normal();
      v[i] = z;
      normSq += z * z;
    }
    if (normSq > 1e-30) {
      const inv = 1 / Math.sqrt(normSq);
      for (let i = 0; i < d; i++) v[i] *= inv;
      return v;
    }
  }
}

/** Sample a uniform point inside the d-dimensional ball of radius `radius`. */
export function sampleUnitBall(d: number, radius: number, rng: SeededRng): number[] {
  const dir = sampleUnitSphere(d, rng);
  const r = radius * Math.pow(rng.next(), 1 / d);
  for (let i = 0; i < d; i++) dir[i] *= r;
  return dir;
}

// ---------------------------------------------------------------------------
// Linear algebra, polynomial, quadrature, and optimization utilities
// ---------------------------------------------------------------------------

/** Solve linear system `A x = b` via LU decomposition with partial pivoting. */
export function solveLinear(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = A.length;
  if (n === 0) return [];
  if (n === 1) {
    if (Math.abs(A[0][0]) < 1e-15) {
      throw new RangeError('solveLinear: matrix is singular');
    }
    return [b[0] / A[0][0]];
  }
  const matCopy = A.map((r) => [...r]);
  const fac = lu(matCopy);
  return luSolve(fac, b);
}

/** Invert a square matrix `A` via LU factorization. */
export function invertMatrix2D(A: readonly (readonly number[])[]): number[][] {
  const n = A.length;
  if (n === 0) return [];
  if (n === 1) {
    if (Math.abs(A[0][0]) < 1e-15) {
      throw new RangeError('invertMatrix2D: matrix is singular');
    }
    return [[1 / A[0][0]]];
  }
  const fac = lu(A.map((r) => [...r]));
  const inv: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const ej = new Array<number>(n).fill(0);
    ej[j] = 1;
    const col = luSolve(fac, ej);
    for (let i = 0; i < n; i++) inv[i][j] = col[i];
  }
  return inv;
}

/** Determinant of a square matrix via LU decomposition. */
export function determinant2D(A: readonly (readonly number[])[]): number {
  const n = A.length;
  if (n === 0) return 1;
  if (n === 1) return A[0][0];
  if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  try {
    const fac = lu(A.map((r) => [...r]));
    const U = fac.U.toFloat64Array();
    let det = 1;
    for (let i = 0; i < n; i++) det *= U[i * n + i];
    // Permutation parity
    const visited = new Uint8Array(n);
    let swaps = 0;
    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      let cycleLen = 0;
      let cur = i;
      while (!visited[cur]) {
        visited[cur] = 1;
        cur = fac.P[cur];
        cycleLen++;
      }
      swaps += cycleLen - 1;
    }
    return swaps % 2 === 0 ? det : -det;
  } catch {
    return 0;
  }
}

/** Matrix multiplication `A * B`. */
export function matMul2D(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const m = A.length;
  const k = A[0].length;
  const n = B[0].length;
  const out: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < n; j++) {
        out[i][j] += aip * B[p][j];
      }
    }
  }
  return out;
}

/** Matrix-vector product `A * v`. */
export function matVec2D(A: readonly (readonly number[])[], v: readonly number[]): number[] {
  const m = A.length;
  const n = v.length;
  const out = new Array<number>(m).fill(0);
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += A[i][j] * v[j];
    out[i] = s;
  }
  return out;
}

/** Matrix transpose `A^T`. */
export function matTranspose2D(A: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(m));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) out[j][i] = A[i][j];
  }
  return out;
}

/** Matrix power `A^k` for non-negative integer `k` via binary exponentiation. */
export function matPow2D(A: readonly (readonly number[])[], k: number): number[][] {
  const n = A.length;
  let result: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );
  if (k === 0) return result;
  let base: number[][] = A.map((r) => [...r]);
  let exp = k;
  while (exp > 0) {
    if ((exp & 1) === 1) result = matMul2D(result, base);
    exp = Math.floor(exp / 2);
    if (exp > 0) base = matMul2D(base, base);
  }
  return result;
}

/** Matrix exponential `exp(t * Q)` via Padé-13 scaling-and-squaring (`matrixExpm`). */
export function matExpmScaled(Q: readonly (readonly number[])[], t: number): number[][] {
  const n = Q.length;
  if (t === 0) {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
    );
  }
  const scaled = Q.map((row) => row.map((v) => v * t));
  return matrixExpm(scaled).toArray();
}

/** Lower-triangular Cholesky factor `L` with `L L^T = A` (adds tiny jitter if semi-definite). */
export function choleskyLower2D(A: readonly (readonly number[])[]): number[][] {
  const n = A.length;
  if (n === 0) return [];
  const copy = A.map((r) => [...r]);
  try {
    return cholesky(copy).L.toArray();
  } catch {
    // Tiny diagonal jitter for numerically semi-definite covariance matrices
    let jitter = 1e-12;
    for (let attempt = 0; attempt < 8; attempt++) {
      const reg = A.map((r, i) => r.map((v, j) => (i === j ? v + jitter : v)));
      try {
        return cholesky(reg).L.toArray();
      } catch {
        jitter *= 10;
      }
    }
    throw new RangeError('choleskyLower2D: matrix is not positive semidefinite');
  }
}

/**
 * Compute maximum eigenvalue modulus of the companion matrix for
 * `1 + sign * sum_{k=1}^p c[k-1] * z^k = 0`.
 * All roots satisfy `|z| > 1` iff the returned spectral radius is `< 1`.
 */
export function companionSpectralRadius(coeffs: readonly number[], sign: 1 | -1): number {
  // Trim trailing exact zeros
  let p = coeffs.length;
  while (p > 0 && coeffs[p - 1] === 0) p--;
  if (p === 0) return 0;
  if (p === 1) return Math.abs(coeffs[0]);
  // Companion matrix for w^p + sign*c1*w^(p-1) + ... + sign*cp = 0
  // First row is [-sign*c1, -sign*c2, ..., -sign*cp]
  const C: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let j = 0; j < p; j++) {
    C[0][j] = -sign * coeffs[j];
  }
  for (let i = 1; i < p; i++) {
    C[i][i - 1] = 1;
  }
  const evs = eigvals(C);
  let maxMod = 0;
  for (const ev of evs) {
    const mod = Math.hypot(ev.re, ev.im);
    if (mod > maxMod) maxMod = mod;
  }
  return maxMod;
}

/** Multiply two lag polynomials `P(B) = sum p[k] B^k` and `Q(B) = sum q[k] B^k`. */
export function polyMultiply(p: readonly number[], q: readonly number[]): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] += p[i] * q[j];
    }
  }
  return out;
}

/** Expand `(1 - B)^d` as a lag polynomial `[c_0, c_1, ..., c_d]`. */
export function diffPoly(d: number): number[] {
  let poly = [1];
  for (let i = 0; i < d; i++) {
    poly = polyMultiply(poly, [1, -1]);
  }
  return poly;
}

/** Expand `(1 - B^s)^D` as a lag polynomial. */
export function seasonalDiffPoly(s: number, D: number): number[] {
  if (D === 0) return [1];
  const step = new Array<number>(s + 1).fill(0);
  step[0] = 1;
  step[s] = -1;
  let poly = [1];
  for (let i = 0; i < D; i++) {
    poly = polyMultiply(poly, step);
  }
  return poly;
}

/** Numerically stable `log(exp(a) + exp(b))`. */
export function logSumExpPair(a: number, b: number): number {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  const m = a > b ? a : b;
  return m + Math.log(Math.exp(a - m) + Math.exp(b - m));
}

/** Numerically stable `log(sum_i exp(xs[i]))`. */
export function logSumExpArr(xs: readonly number[]): number {
  let m = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    if (xs[i] > m) m = xs[i];
  }
  if (m === -Infinity) return -Infinity;
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    s += Math.exp(xs[i] - m);
  }
  return m + Math.log(s);
}

// 8-point Gauss-Legendre nodes and weights on [-1, 1]
const GL8_NODES: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];
const GL8_WEIGHTS: readonly number[] = [
  0.10122853629037626, 0.22238103445337448, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.22238103445337448, 0.10122853629037626,
];

/** Composite 8-point Gauss-Legendre quadrature on `[a, b]`. */
export function gaussLegendre8(
  fn: (x: number) => number,
  a: number,
  b: number,
  panels = 16
): number {
  if (a === b) return 0;
  const h = (b - a) / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const x0 = a + p * h;
    const mid = x0 + 0.5 * h;
    const half = 0.5 * h;
    let panelSum = 0;
    for (let k = 0; k < 8; k++) {
      panelSum += GL8_WEIGHTS[k] * fn(mid + half * GL8_NODES[k]);
    }
    total += half * panelSum;
  }
  return total;
}

/** Result of internal Nelder-Mead simplex minimization. */
export interface SimplexResult {
  readonly x: number[];
  readonly fval: number;
  readonly iterations: number;
  readonly converged: boolean;
}

/**
 * Derivative-free Nelder-Mead simplex minimizer for low-to-moderate dimension MLE
 * and minimum-contrast estimation.
 */
export function nelderMeadMinimize(
  fn: (x: readonly number[]) => number,
  x0: readonly number[],
  opts?: { maxIter?: number; tol?: number; step?: number }
): SimplexResult {
  const n = x0.length;
  const maxIter = opts?.maxIter ?? Math.max(400, 250 * n);
  const tol = opts?.tol ?? 1e-10;
  const baseStep = opts?.step ?? 0.1;

  if (n === 0) {
    return { x: [], fval: fn([]), iterations: 0, converged: true };
  }

  const simplex: { x: number[]; f: number }[] = new Array(n + 1);
  const start = [...x0];
  simplex[0] = { x: start, f: fn(start) };
  for (let i = 0; i < n; i++) {
    const pt = [...x0];
    const delta = Math.abs(pt[i]) > 1e-4 ? pt[i] * baseStep : baseStep;
    pt[i] += delta;
    simplex[i + 1] = { x: pt, f: fn(pt) };
  }

  let iter = 0;
  let converged = false;
  for (; iter < maxIter; iter++) {
    simplex.sort((a, b) => a.f - b.f);
    const fBest = simplex[0].f;
    const fWorst = simplex[n].f;
    let maxDist = 0;
    for (let i = 1; i <= n; i++) {
      for (let j = 0; j < n; j++) {
        const d = Math.abs(simplex[i].x[j] - simplex[0].x[j]);
        if (d > maxDist) maxDist = d;
      }
    }
    if (Math.abs(fWorst - fBest) <= tol * (1 + Math.abs(fBest)) && maxDist <= tol * 10) {
      converged = true;
      break;
    }

    // Centroid of best n points
    const centroid = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) centroid[j] += simplex[i].x[j];
    }
    for (let j = 0; j < n; j++) centroid[j] /= n;

    // Reflection
    const xr = centroid.map((c, j) => c + (c - simplex[n].x[j]));
    const fr = fn(xr);

    if (fr < simplex[n - 1].f && fr >= fBest) {
      simplex[n] = { x: xr, f: fr };
      continue;
    }

    if (fr < fBest) {
      // Expansion
      const xe = centroid.map((c, j) => c + 2 * (xr[j] - c));
      const fe = fn(xe);
      simplex[n] = fe < fr ? { x: xe, f: fe } : { x: xr, f: fr };
      continue;
    }

    // Contraction
    const xc =
      fr < fWorst
        ? centroid.map((c, j) => c + 0.5 * (xr[j] - c))
        : centroid.map((c, j) => c + 0.5 * (simplex[n].x[j] - c));
    const fc = fn(xc);
    if (fc < Math.min(fr, fWorst)) {
      simplex[n] = { x: xc, f: fc };
      continue;
    }

    // Shrink
    for (let i = 1; i <= n; i++) {
      const xs = simplex[i].x.map((v, j) => simplex[0].x[j] + 0.5 * (v - simplex[0].x[j]));
      simplex[i] = { x: xs, f: fn(xs) };
    }
  }

  simplex.sort((a, b) => a.f - b.f);
  return { x: [...simplex[0].x], fval: simplex[0].f, iterations: iter, converged };
}

// ---------------------------------------------------------------------------
// Spatial region normalization
// ---------------------------------------------------------------------------

/** Normalize a box or ball spatial region into a frozen {@link NormalizedSpatialRegion}. */
export function normalizeSpatialRegion(region: SpatialRegion, fn: string): NormalizedSpatialRegion {
  if (Array.isArray(region)) {
    if (region.length === 0) {
      throw new RangeError(`${fn}: region must have at least 1 dimension`);
    }
    const bounds: (readonly [number, number])[] = [];
    let volume = 1;
    for (let i = 0; i < region.length; i++) {
      const pair = region[i];
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError(`${fn}: region[${i}] must be a [min, max] tuple`);
      }
      const lo = requireStochasticFinite(pair[0], `region[${i}][0]`, fn);
      const hi = requireStochasticFinite(pair[1], `region[${i}][1]`, fn);
      if (!(hi > lo)) {
        throw new RangeError(`${fn}: region[${i}] requires max > min (got [${lo}, ${hi}])`);
      }
      bounds.push(Object.freeze([lo, hi] as const));
      volume *= hi - lo;
    }
    return Object.freeze({
      kind: 'box',
      dimension: bounds.length,
      bounds: Object.freeze(bounds),
      volume,
    });
  }
  if (typeof region === 'object' && region !== null) {
    // A normalized ball has its bounding box too, so the center and the radius decide first.
    if (
      'center' in region &&
      'radius' in region &&
      region.center !== undefined &&
      region.radius !== undefined
    ) {
      const center = assertStochasticFiniteVector(region.center, 'region.center', fn, 1);
      const radius = assertPositiveFinite(region.radius, 'region.radius', fn);
      const d = center.length;
      const bounds = center.map((c) => Object.freeze([c - radius, c + radius] as const));
      return Object.freeze({
        kind: 'ball',
        dimension: d,
        bounds: Object.freeze(bounds),
        center,
        radius,
        volume: unitBallVolume(d) * Math.pow(radius, d),
      });
    }
    if ('bounds' in region && Array.isArray(region.bounds)) {
      return normalizeSpatialRegion(region.bounds, fn);
    }
  }
  throw new TypeError(`${fn}: region must be [[lo, hi], ...], { bounds }, or { center, radius }`);
}

/** Check whether point `x` lies inside `region`. */
export function pointInRegion(x: readonly number[], region: NormalizedSpatialRegion): boolean {
  if (x.length !== region.dimension) return false;
  if (region.kind === 'ball' && region.center && region.radius !== undefined) {
    let distSq = 0;
    for (let i = 0; i < x.length; i++) {
      const diff = x[i] - region.center[i];
      distSq += diff * diff;
    }
    return distSq <= region.radius * region.radius;
  }
  for (let i = 0; i < x.length; i++) {
    if (x[i] < region.bounds[i][0] || x[i] > region.bounds[i][1]) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Series normalization & creation helpers
// ---------------------------------------------------------------------------

/** Convert a numeric timestamp, Date, or ISO date string into a finite numeric timestamp. */
export function parseTimestamp(t: number | Date | string, fn: string): number {
  if (typeof t === 'number') {
    return requireStochasticFinite(t, 'timestamp', fn);
  }
  if (t instanceof Date) {
    const ms = t.getTime();
    if (!Number.isFinite(ms)) {
      throw new RangeError(`${fn}: invalid Date timestamp`);
    }
    return ms;
  }
  if (typeof t === 'string') {
    const ms = Date.parse(t);
    if (!Number.isFinite(ms)) {
      throw new RangeError(`${fn}: invalid date string '${t}'`);
    }
    return ms;
  }
  throw new TypeError(`${fn}: timestamp must be a number, Date, or ISO date string`);
}

/** Construct a frozen {@link TimeSeriesData} object from timestamps and values (sorts by timestamp). */
export function createFrozenTimeSeries<V>(
  timestamps: readonly number[],
  values: readonly V[],
  resamplingMethod?: ResamplingMethodSpec
): TimeSeriesData<V> {
  if (timestamps.length !== values.length) {
    throw new RangeError('TimeSeries: timestamps and values must have equal length');
  }
  const n = timestamps.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  let sorted = true;
  for (let i = 1; i < n; i++) {
    if (timestamps[i] < timestamps[i - 1]) {
      sorted = false;
      break;
    }
  }
  if (!sorted) {
    idx.sort((a, b) => timestamps[a] - timestamps[b] || a - b);
  }
  const ts = new Array<number>(n);
  const vs = new Array<V>(n);
  const path: (readonly [number, V])[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = idx[i];
    ts[i] = timestamps[k];
    vs[i] = values[k];
    path[i] = Object.freeze([ts[i], vs[i]] as const);
  }
  return Object.freeze({
    kind: 'TimeSeries',
    timestamps: Object.freeze(ts),
    values: Object.freeze(vs),
    length: n,
    path: Object.freeze(path),
    ...(resamplingMethod ? { resamplingMethod } : {}),
  });
}

/** Construct a frozen {@link EventSeriesData} object from timestamps and values (sorts by timestamp). */
export function createFrozenEventSeries<V>(
  timestamps: readonly number[],
  values: readonly V[],
  window?: TimeObservationWindowSpec
): EventSeriesData<V> {
  if (timestamps.length !== values.length) {
    throw new RangeError('EventSeries: timestamps and values must have equal length');
  }
  const n = timestamps.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  let sorted = true;
  for (let i = 1; i < n; i++) {
    if (timestamps[i] < timestamps[i - 1]) {
      sorted = false;
      break;
    }
  }
  if (!sorted) {
    idx.sort((a, b) => timestamps[a] - timestamps[b] || a - b);
  }
  const ts = new Array<number>(n);
  const vs = new Array<V>(n);
  const path: (readonly [number, V])[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = idx[i];
    ts[i] = timestamps[k];
    vs[i] = values[k];
    path[i] = Object.freeze([ts[i], vs[i]] as const);
  }
  return Object.freeze({
    kind: 'EventSeries',
    timestamps: Object.freeze(ts),
    values: Object.freeze(vs),
    length: n,
    path: Object.freeze(path),
    ...(window ? { window } : {}),
  });
}

/** Type guard for a {@link SeriesRecord} or a {@link TemporalData} object. */
export function isSeriesObject<V = number>(
  input: unknown
): input is SeriesRecord<V> | TemporalData<V> {
  if (typeof input !== 'object' || input === null) return false;
  const rec = input as { kind?: unknown; timestamps?: unknown; values?: unknown };
  return (
    (rec.kind === 'TimeSeries' || rec.kind === 'EventSeries' || rec.kind === 'TemporalData') &&
    Array.isArray(rec.timestamps) &&
    Array.isArray(rec.values)
  );
}

/** Normalize any {@link SeriesInput} into `{ kind, timestamps, values }`. */
export function normalizeSeriesInput<V = number>(
  input: SeriesInput<V>,
  fn: string
): {
  readonly kind: 'TimeSeries' | 'EventSeries';
  readonly timestamps: readonly number[];
  readonly values: readonly V[];
} {
  if (isSeriesObject<V>(input)) {
    if (input.timestamps.length !== input.values.length) {
      throw new RangeError(`${fn}: series timestamps and values length mismatch`);
    }
    const ts = input.timestamps.map((t, i) => requireStochasticFinite(t, `timestamps[${i}]`, fn));
    return {
      kind: input.kind === 'EventSeries' ? 'EventSeries' : 'TimeSeries',
      timestamps: ts,
      values: input.values,
    };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(
      `${fn}: expected a TimeSeries, EventSeries, [t, v][] pairs, or value array`
    );
  }
  if (input.length === 0) {
    return { kind: 'TimeSeries', timestamps: [], values: [] };
  }
  const first = input[0];
  const isPairList =
    Array.isArray(first) &&
    first.length === 2 &&
    (typeof first[0] === 'number' || first[0] instanceof Date);
  if (isPairList) {
    const ts = new Array<number>(input.length);
    const vs = new Array<V>(input.length);
    for (let i = 0; i < input.length; i++) {
      const pair = input[i];
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError(`${fn}: element ${i} must be a [timestamp, value] pair`);
      }
      ts[i] = parseTimestamp(pair[0] as number | Date, fn);
      vs[i] = pair[1] as V;
    }
    const sorted = createFrozenEventSeries(ts, vs);
    return { kind: 'EventSeries', timestamps: sorted.timestamps, values: sorted.values };
  }
  const ts = Array.from({ length: input.length }, (_, i) => i);
  return { kind: 'TimeSeries', timestamps: ts, values: input as readonly V[] };
}

/** Extract finite numeric observations from a numeric array or series object. */
export function extractNumericSeries(
  input: SeriesInput<number>,
  fn: string,
  minLength = 1
): { readonly timestamps: readonly number[]; readonly values: readonly number[] } {
  const norm = normalizeSeriesInput<number>(input, fn);
  if (norm.values.length < minLength) {
    throw new RangeError(
      `${fn}: data must contain at least ${minLength} observations (got ${norm.values.length})`
    );
  }
  const vals = new Array<number>(norm.values.length);
  for (let i = 0; i < norm.values.length; i++) {
    vals[i] = requireStochasticFinite(norm.values[i], `values[${i}]`, fn);
  }
  return { timestamps: norm.timestamps, values: vals };
}
