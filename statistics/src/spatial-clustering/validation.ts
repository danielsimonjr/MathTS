import { createRng } from '../probability-laws/seeded.js';

/** Seed type accepted by deterministic spatial-clustering algorithms. */
export type SpatialSeed = number | string;

/** Numeric or boolean 1-D vector input accepted by spatial distance metrics. */
export type DistanceVector = readonly number[] | Float64Array | Float32Array | Int32Array;

/** Boolean or numeric 1-D vector input accepted by boolean dissimilarity metrics. */
export type BooleanOrNumericVector =
  readonly (number | boolean)[] | Float64Array | Float32Array | Int32Array | Uint8Array;

/**
 * Checks whether a value is an array or numeric typed array.
 *
 * @param value - Value to inspect
 * @returns `true` if `value` is an Array or typed array view
 */
export function isArrayLike1D(
  value: unknown
): value is readonly unknown[] | Float64Array | Float32Array | Int32Array | Uint8Array {
  return (
    Array.isArray(value) ||
    value instanceof Float64Array ||
    value instanceof Float32Array ||
    value instanceof Int32Array ||
    value instanceof Uint8Array
  );
}

/**
 * Validates and copies a 1-D numeric vector.
 *
 * @param input - Input vector
 * @param fnName - Calling function name for error messages
 * @param paramName - Parameter label for error messages
 * @returns Plain `number[]` copy
 */
export function validateNumericVector(input: unknown, fnName: string, paramName: string): number[] {
  if (!isArrayLike1D(input)) {
    throw new TypeError(`${fnName}: ${paramName} must be a 1-D numeric array`);
  }
  const n = input.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = input[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: ${paramName}[${i}] must be a number`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Validates and converts a 1-D boolean or numeric vector.
 *
 * @param input - Input vector of numbers or booleans
 * @param fnName - Calling function name for error messages
 * @param paramName - Parameter label for error messages
 * @returns Object containing numeric values (`0`/`1` for booleans) and whether all entries were boolean
 */
export function validateBoolOrNumVector(
  input: unknown,
  fnName: string,
  paramName: string
): { values: number[]; allBool: boolean } {
  if (!isArrayLike1D(input)) {
    throw new TypeError(`${fnName}: ${paramName} must be a 1-D boolean or numeric array`);
  }
  const n = input.length;
  const values = new Array<number>(n);
  let allBool = n > 0;
  for (let i = 0; i < n; i++) {
    const v = input[i];
    if (typeof v === 'boolean') {
      values[i] = v ? 1 : 0;
    } else if (typeof v === 'number') {
      values[i] = v;
      allBool = false;
    } else {
      throw new TypeError(`${fnName}: ${paramName}[${i}] must be a number or boolean`);
    }
  }
  return { values, allBool };
}

/**
 * Validates that two vectors have identical length.
 *
 * @param uLen - Length of first vector
 * @param vLen - Length of second vector
 * @param fnName - Calling function name
 */
export function assertEqualVectorLength(uLen: number, vLen: number, fnName: string): void {
  if (uLen !== vLen) {
    throw new RangeError(`${fnName}: vectors must have equal length (got ${uLen} and ${vLen})`);
  }
}

/**
 * Validates a non-negative weight vector matching SciPy `_validate_weights`.
 *
 * @param wInput - Weight vector input
 * @param expectedLen - Required length matching input vectors
 * @param fnName - Calling function name
 * @returns Plain `number[]` copy of weights
 */
export function validateWeights(wInput: unknown, expectedLen: number, fnName: string): number[] {
  const w = validateNumericVector(wInput, fnName, 'w');
  if (w.length !== expectedLen) {
    throw new RangeError(
      `${fnName}: weight vector w must have length ${expectedLen} (got ${w.length})`
    );
  }
  for (let i = 0; i < w.length; i++) {
    if (Number.isNaN(w[i]) || !Number.isFinite(w[i]) || w[i] < 0) {
      throw new RangeError(`${fnName}: input weights should be finite and non-negative`);
    }
  }
  return w;
}

/**
 * Validates a 2-D rectangular numeric matrix.
 *
 * @param input - Input 2-D array
 * @param fnName - Calling function name
 * @param paramName - Parameter label
 * @param allowEmpty - Whether 0 rows is allowed (default `false`)
 * @returns Plain `number[][]` copy
 */
export function validateSpatialMatrix(
  input: unknown,
  fnName: string,
  paramName: string,
  allowEmpty = false
): number[][] {
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: ${paramName} must be a 2-D numeric array`);
  }
  const rows = input.length;
  if (rows === 0) {
    if (allowEmpty) return [];
    throw new RangeError(`${fnName}: ${paramName} must not be empty`);
  }
  let cols = -1;
  const out = new Array<number[]>(rows);
  for (let i = 0; i < rows; i++) {
    const rawRow: unknown = input[i];
    if (!isArrayLike1D(rawRow)) {
      throw new TypeError(`${fnName}: ${paramName}[${i}] must be a 1-D numeric array`);
    }
    const len = rawRow.length;
    if (cols === -1) {
      cols = len;
    } else if (len !== cols) {
      throw new RangeError(
        `${fnName}: ${paramName} must be rectangular (row ${i} has length ${len}, expected ${cols})`
      );
    }
    const row = new Array<number>(len);
    for (let j = 0; j < len; j++) {
      const val = rawRow[j];
      if (typeof val !== 'number') {
        throw new TypeError(`${fnName}: ${paramName}[${i}][${j}] must be a number`);
      }
      row[j] = val;
    }
    out[i] = row;
  }
  return out;
}

/**
 * Validates that every entry in a 1-D numeric vector is finite.
 *
 * @param vec - Vector to validate
 * @param fnName - Calling function name
 * @param paramName - Parameter label
 */
export function assertSpatialFiniteVector(
  vec: readonly number[],
  fnName: string,
  paramName: string
): void {
  for (let i = 0; i < vec.length; i++) {
    if (!Number.isFinite(vec[i])) {
      throw new RangeError(`${fnName}: ${paramName} must contain only finite numbers`);
    }
  }
}

/**
 * Validates that every entry in a 2-D numeric matrix is finite.
 *
 * @param mat - Matrix to validate
 * @param fnName - Calling function name
 * @param paramName - Parameter label
 */
export function assertFiniteMatrix(
  mat: readonly (readonly number[])[],
  fnName: string,
  paramName: string
): void {
  for (let i = 0; i < mat.length; i++) {
    const row = mat[i];
    for (let j = 0; j < row.length; j++) {
      if (!Number.isFinite(row[j])) {
        throw new RangeError(`${fnName}: ${paramName} must contain only finite numbers`);
      }
    }
  }
}

/**
 * Creates a uniform `[0, 1)` PRNG from an optional seed.
 *
 * @param seed - Optional numeric or string seed (`undefined` / `null` uses default PRNG)
 * @returns Uniform random generator in `[0, 1)`
 */
export function makeSpatialRng(seed?: SpatialSeed | null): () => number {
  return createRng(seed === undefined ? null : seed);
}

/**
 * Draws a standard normal variate `N(0, 1)` using Box-Muller.
 *
 * @param rng - Uniform `[0, 1)` generator
 * @returns Standard normal sample
 */
export function sampleStandardNormal(rng: () => number): number {
  let u1 = rng();
  while (u1 <= 0) u1 = rng();
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * In-place Fisher-Yates shuffle using the supplied PRNG.
 *
 * @param arr - Array to shuffle in place
 * @param rng - Uniform `[0, 1)` generator
 */
export function shuffleInPlace<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

/**
 * Computes column-wise sample variance of a 2-D observation matrix.
 *
 * @param X - Observation matrix (`n × d`)
 * @param ddof - Delta degrees of freedom (`1` for sample variance, `0` for population)
 * @returns Array of length `d` containing column variances
 */
export function columnVariances(X: readonly (readonly number[])[], ddof = 1): number[] {
  const n = X.length;
  if (n === 0) return [];
  const d = X[0].length;
  const denom = n - ddof;
  const out = new Array<number>(d).fill(0);
  if (denom <= 0) {
    out.fill(NaN);
    return out;
  }
  for (let j = 0; j < d; j++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += X[i][j];
    const mu = sum / n;
    let sq = 0;
    for (let i = 0; i < n; i++) {
      const diff = X[i][j] - mu;
      sq += diff * diff;
    }
    out[j] = sq / denom;
  }
  return out;
}

/**
 * Computes the `d × d` sample covariance matrix of an `n × d` observation matrix.
 *
 * @param X - Observation matrix (`n × d`)
 * @param ddof - Delta degrees of freedom (default `1`)
 * @returns Symmetric `d × d` covariance matrix
 */
export function sampleCovarianceMatrix(X: readonly (readonly number[])[], ddof = 1): number[][] {
  const n = X.length;
  const d = n > 0 ? X[0].length : 0;
  const cov = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  const denom = n - ddof;
  if (denom <= 0) {
    for (let i = 0; i < d; i++) cov[i].fill(NaN);
    return cov;
  }
  const means = new Array<number>(d).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) means[j] += X[i][j];
  }
  for (let j = 0; j < d; j++) means[j] /= n;

  for (let i = 0; i < n; i++) {
    for (let a = 0; a < d; a++) {
      const da = X[i][a] - means[a];
      for (let b = a; b < d; b++) {
        cov[a][b] += da * (X[i][b] - means[b]);
      }
    }
  }
  for (let a = 0; a < d; a++) {
    for (let b = a; b < d; b++) {
      const v = cov[a][b] / denom;
      cov[a][b] = v;
      cov[b][a] = v;
    }
  }
  return cov;
}

/**
 * Inverts a square matrix via Gauss-Jordan elimination with partial pivoting.
 *
 * @param mat - Square matrix (`d × d`)
 * @param fnName - Calling function name for error reporting
 * @returns Matrix inverse (`d × d`)
 */
export function invertClusterSquareMatrix(
  mat: readonly (readonly number[])[],
  fnName: string
): number[][] {
  const n = mat.length;
  if (n === 0) return [];
  const aug = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    if (mat[i].length !== n) {
      throw new RangeError(`${fnName}: matrix must be square`);
    }
    const row = new Array<number>(2 * n).fill(0);
    for (let j = 0; j < n; j++) row[j] = mat[i][j];
    row[n + i] = 1;
    aug[i] = row;
  }
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotVal = Math.abs(aug[col][col]);
    for (let r = col + 1; r < n; r++) {
      const av = Math.abs(aug[r][col]);
      if (av > pivotVal) {
        pivotVal = av;
        pivotRow = r;
      }
    }
    if (!Number.isFinite(pivotVal) || pivotVal < 1e-14) {
      throw new RangeError(`${fnName}: matrix is singular or ill-conditioned`);
    }
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const diag = aug[col][col];
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor === 0) continue;
      for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[col][j];
    }
  }
  return aug.map((row) => row.slice(n));
}

/**
 * Cholesky decomposition of a symmetric positive-definite matrix `A = L L^T`.
 *
 * @param A - Symmetric `d × d` matrix
 * @returns Lower-triangular factor `L`, or `null` if `A` is not positive definite
 */
export function choleskyFactor(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      if (i === j) {
        const diag = A[i][i] - sum;
        if (!(diag > 0) || !Number.isFinite(diag)) return null;
        L[i][j] = Math.sqrt(diag);
      } else {
        L[i][j] = (A[i][j] - sum) / L[j][j];
      }
    }
  }
  return L;
}

/**
 * Solves a lower-triangular linear system `L y = b` by forward substitution.
 *
 * @param L - Lower-triangular matrix (`d × d`) with non-zero diagonal
 * @param b - Right-hand side vector (length `d`)
 * @returns Solution vector `y`
 */
export function solveLowerTriangular(
  L: readonly (readonly number[])[],
  b: readonly number[]
): number[] {
  const n = L.length;
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) sum -= L[i][k] * y[k];
    y[i] = sum / L[i][i];
  }
  return y;
}

/**
 * Computes the quadratic form `d^T M d`.
 *
 * @param d - Vector of length `n`
 * @param M - Square matrix of shape `n × n`
 * @returns Scalar value `d^T M d`
 */
export function quadForm(d: readonly number[], M: readonly (readonly number[])[]): number {
  const n = d.length;
  let total = 0;
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    const row = M[i];
    for (let j = 0; j < n; j++) rowSum += row[j] * d[j];
    total += d[i] * rowSum;
  }
  return total;
}

/**
 * Maps an observation pair `(i, j)` with `0 <= i < j < n` to its condensed vector index.
 *
 * @param i - First observation index (`i < j`)
 * @param j - Second observation index (`j > i`)
 * @param n - Total number of observations
 * @returns Index in the condensed upper-triangular distance vector
 */
export function condensedIndex(i: number, j: number, n: number): number {
  if (i < j) {
    return n * i - ((i * (i + 1)) >> 1) + j - i - 1;
  }
  return n * j - ((j * (j + 1)) >> 1) + i - j - 1;
}
