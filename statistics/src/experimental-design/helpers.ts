/**
 * Internal validation, linear-algebra, model-matrix, and RNG utilities shared across
 * experimental design, quality control, survival analysis, and linear modeling modules.
 *
 * @internal
 */
import { createSeededRng } from '@danielsimonjr/mathts-core';

/** Seed value accepted by stochastic DOE / Monte Carlo algorithms. */
export type DoeSeed = number | string | null;

/** Model specification accepted by DOE optimal-design generators (`x2fx` conventions). */
export type DoeModelSpec =
  | 'constant'
  | 'linear'
  | 'interaction'
  | 'interactions'
  | 'quadratic'
  | 'purequadratic'
  | readonly (readonly number[])[];

/** Simple uniform + normal RNG interface for internal seeded algorithms. */
export interface InternalRng {
  /** Next uniform float in `[0, 1)`. */
  next(): number;
  /** Next integer in `[0, maxExclusive)`. */
  nextInt(maxExclusive: number): number;
  /** Next standard normal variate. */
  normal(): number;
}

/**
 * Create a deterministic RNG when `seed` is provided, or wrap `Math.random` otherwise.
 *
 * @param fn - Calling function name for error context
 * @param seed - Optional numeric or string seed (`null` / `undefined` uses `Math.random`)
 * @returns RNG instance
 * @throws TypeError if `seed` has an unsupported type
 * @throws RangeError if numeric `seed` is non-finite
 */
export function makeInternalRng(fn: string, seed?: DoeSeed): InternalRng {
  if (seed === undefined || seed === null) {
    let spare: number | null = null;
    return {
      next: () => Math.random(),
      nextInt: (maxExclusive: number) => Math.floor(Math.random() * maxExclusive),
      normal: () => {
        if (spare !== null) {
          const z = spare;
          spare = null;
          return z;
        }
        const u1 = Math.max(1e-300, Math.random());
        const u2 = Math.random();
        const r = Math.sqrt(-2 * Math.log(u1));
        const theta = 2 * Math.PI * u2;
        spare = r * Math.sin(theta);
        return r * Math.cos(theta);
      },
    };
  }
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) {
      throw new RangeError(`${fn}: seed must be a finite number`);
    }
    return createSeededRng(seed);
  }
  if (typeof seed === 'string') {
    return createSeededRng(seed);
  }
  throw new TypeError(`${fn}: seed must be a number, string, null, or undefined`);
}

/**
 * Assert that `value` is a finite number.
 *
 * @param fn - Calling function name
 * @param name - Parameter name
 * @param value - Value to validate
 * @returns Validated finite number
 */
export function assertDoeFiniteNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite`);
  }
  return value;
}

/**
 * Assert that `value` is a positive integer within optional upper bound `max`.
 *
 * @param fn - Calling function name
 * @param name - Parameter name
 * @param value - Value to validate
 * @param max - Optional inclusive upper bound
 * @returns Validated positive integer
 */
export function assertDoePositiveInt(
  fn: string,
  name: string,
  value: unknown,
  max?: number
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a positive integer`);
  }
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  if (max !== undefined && value > max) {
    throw new RangeError(`${fn}: ${name} must be at most ${max}`);
  }
  return value;
}

/**
 * Assert that `value` is a non-negative integer within optional upper bound `max`.
 *
 * @param fn - Calling function name
 * @param name - Parameter name
 * @param value - Value to validate
 * @param max - Optional inclusive upper bound
 * @returns Validated non-negative integer
 */
export function assertDoeNonNegativeInt(
  fn: string,
  name: string,
  value: unknown,
  max?: number
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a non-negative integer`);
  }
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  }
  if (max !== undefined && value > max) {
    throw new RangeError(`${fn}: ${name} must be at most ${max}`);
  }
  return value;
}

/**
 * Validate a 1-D vector of finite numbers (array or `Float64Array`).
 *
 * @param fn - Calling function name
 * @param name - Parameter name
 * @param value - Input sequence
 * @param minLength - Minimum required length (default `1`)
 * @returns Copy of the validated vector as `number[]`
 */
export function assertFiniteVector(
  fn: string,
  name: string,
  value: unknown,
  minLength = 1
): number[] {
  let raw: ArrayLike<unknown>;
  if (Array.isArray(value)) {
    raw = value;
  } else if (value instanceof Float64Array) {
    raw = value;
  } else {
    throw new TypeError(`${fn}: ${name} must be an array of finite numbers`);
  }
  const n = raw.length;
  if (n < minLength) {
    throw new RangeError(
      `${fn}: ${name} must contain at least ${minLength} element${minLength === 1 ? '' : 's'}`
    );
  }
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = raw[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${name}[${i}] must be a number`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: ${name}[${i}] must be finite`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Validate a rectangular 2-D matrix of finite numbers.
 *
 * @param fn - Calling function name
 * @param name - Parameter name
 * @param value - Input 2-D array
 * @param minRows - Minimum required rows (default `1`)
 * @param minCols - Minimum required columns (default `1`)
 * @returns Deep copy of the validated matrix as `number[][]`
 */
export function assertFiniteMatrix2D(
  fn: string,
  name: string,
  value: unknown,
  minRows = 1,
  minCols = 1
): number[][] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${fn}: ${name} must be a 2-D array of finite numbers`);
  }
  const n = value.length;
  if (n < minRows) {
    throw new RangeError(`${fn}: ${name} must have at least ${minRows} rows`);
  }
  const firstRow = value[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError(`${fn}: ${name} rows must be arrays of numbers`);
  }
  const d = firstRow.length;
  if (d < minCols) {
    throw new RangeError(`${fn}: ${name} must have at least ${minCols} columns`);
  }
  const out: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const row = value[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: ${name}[${i}] must be an array of numbers`);
    }
    if (row.length !== d) {
      throw new RangeError(
        `${fn}: ${name} must be rectangular (row ${i} length ${row.length} !== ${d})`
      );
    }
    const copy = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: ${name}[${i}][${j}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: ${name}[${i}][${j}] must be finite`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/**
 * Compute `X^T X` for an `n x p` matrix `X`.
 *
 * @param X - Matrix of shape `n x p`
 * @returns Symmetric `p x p` Gram matrix
 */
export function computeXtX(X: readonly (readonly number[])[]): number[][] {
  const n = X.length;
  const p = X[0].length;
  const G: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    const row = X[i];
    for (let j = 0; j < p; j++) {
      const rj = row[j];
      for (let k = j; k < p; k++) {
        G[j][k] += rj * row[k];
      }
    }
  }
  for (let j = 0; j < p; j++) {
    for (let k = 0; k < j; k++) {
      G[j][k] = G[k][j];
    }
  }
  return G;
}

/**
 * Multiply matrix `A` (`m x k`) by vector `v` (`k`).
 *
 * @param A - Matrix of shape `m x k`
 * @param v - Vector of length `k`
 * @returns Product vector of length `m`
 */
export function matVecMul(A: readonly (readonly number[])[], v: readonly number[]): number[] {
  const m = A.length;
  const k = v.length;
  const out = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const row = A[i];
    let s = 0;
    for (let j = 0; j < k; j++) s += row[j] * v[j];
    out[i] = s;
  }
  return out;
}

/**
 * Multiply matrices `A` (`m x k`) and `B` (`k x n`).
 *
 * @param A - Left matrix
 * @param B - Right matrix
 * @returns Product matrix `m x n`
 */
export function matMatMul(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const m = A.length;
  const k = B.length;
  const n = B[0].length;
  const C: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    const ai = A[i];
    const ci = C[i];
    for (let t = 0; t < k; t++) {
      const ait = ai[t];
      if (ait === 0) continue;
      const bt = B[t];
      for (let j = 0; j < n; j++) ci[j] += ait * bt[j];
    }
  }
  return C;
}

/**
 * Transpose an `m x n` matrix.
 *
 * @param A - Input matrix
 * @returns Transposed `n x m` matrix
 */
export function transposeMatrix(A: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const T: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) T[j][i] = A[i][j];
  }
  return T;
}

/**
 * Invert a square matrix via diagonally-equilibrated Gauss-Jordan elimination with partial pivoting.
 *
 * @param A - Square matrix of shape `p x p`
 * @param tol - Relative pivot threshold (default `1e-12`)
 * @returns Inverse matrix, or `null` if singular
 */
export function tryInvertMatrix(A: readonly (readonly number[])[], tol = 1e-12): number[][] | null {
  const n = A.length;
  if (n === 0) return [];
  // Equilibrate rows by infinity norm for scale-free singularity detection.
  const rowScale = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let maxAbs = 0;
    for (let j = 0; j < n; j++) {
      const a = Math.abs(A[i][j]);
      if (a > maxAbs) maxAbs = a;
    }
    if (!(maxAbs > 0) || !Number.isFinite(maxAbs)) return null;
    rowScale[i] = maxAbs;
  }

  const M: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(2 * n).fill(0);
    const invS = 1 / rowScale[i];
    for (let j = 0; j < n; j++) row[j] = A[i][j] * invS;
    row[n + i] = invS;
    M[i] = row;
  }

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < tol || !Number.isFinite(maxVal)) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    const pivotArr = M[col];
    for (let j = col; j < 2 * n; j++) pivotArr[j] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      const rowR = M[r];
      for (let j = col; j < 2 * n; j++) rowR[j] -= factor * pivotArr[j];
    }
  }

  return M.map((row) => row.slice(n));
}

/**
 * Solve a linear system `A x = b` via Gaussian elimination with partial pivoting.
 *
 * @param A - Square matrix of shape `p x p`
 * @param b - Right-hand-side vector of length `p`
 * @param tol - Relative pivot threshold (default `1e-12`)
 * @returns Solution vector `x`, or `null` if singular
 */
export function trySolveLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[],
  tol = 1e-12
): number[] | null {
  const n = A.length;
  if (n === 0) return [];
  const M: number[][] = new Array(n);
  let maxNorm = 0;
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(n + 1);
    for (let j = 0; j < n; j++) {
      const v = A[i][j];
      row[j] = v;
      const av = Math.abs(v);
      if (av > maxNorm) maxNorm = av;
    }
    row[n] = b[i];
    M[i] = row;
  }
  if (maxNorm === 0 || !Number.isFinite(maxNorm)) return null;
  const absTol = tol * maxNorm;

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < absTol || !Number.isFinite(maxVal)) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      M[r][col] = 0;
      for (let j = col + 1; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

/**
 * Compute `log(det(A))` for a symmetric positive-definite matrix `A` via Cholesky factorization.
 * Returns `-Infinity` if `A` is not strictly positive definite.
 *
 * @param A - Symmetric matrix of shape `p x p`
 * @returns Natural log of the determinant, or `-Infinity` if singular/indefinite
 */
export function logDetSPD(A: readonly (readonly number[])[]): number {
  const n = A.length;
  if (n === 0) return 0;
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let logDet = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 1e-15) || !Number.isFinite(s)) return -Infinity;
        const diag = Math.sqrt(s);
        L[i][i] = diag;
        logDet += 2 * Math.log(diag);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return logDet;
}

/** Result of thin Householder QR factorization `A = Q R`. */
export interface ThinQRResult {
  /** Orthonormal `n x p` matrix `Q`. */
  Q: number[][];
  /** Upper-triangular `p x p` matrix `R`. */
  R: number[][];
  /** Numerical rank detected against relative diagonal threshold. */
  rank: number;
}

/**
 * Compute thin Householder QR factorization `A = Q R` for an `n x p` matrix (`n >= p`).
 *
 * @param A - Matrix of shape `n x p` with `n >= p`
 * @returns Thin `{ Q, R, rank }`
 */
export function thinHouseholderQR(A: readonly (readonly number[])[]): ThinQRResult {
  const n = A.length;
  const p = A[0].length;
  // Work in column-major layout for fast column operations.
  const cols: Float64Array[] = new Array(p);
  for (let j = 0; j < p; j++) {
    const col = new Float64Array(n);
    for (let i = 0; i < n; i++) col[i] = A[i][j];
    cols[j] = col;
  }

  const betas = new Float64Array(p);
  const vs: Float64Array[] = new Array(p);

  for (let k = 0; k < p; k++) {
    const colK = cols[k];
    let normSq = 0;
    for (let i = k; i < n; i++) normSq += colK[i] * colK[i];
    const norm = Math.sqrt(normSq);
    const v = new Float64Array(n - k);
    if (norm === 0) {
      betas[k] = 0;
      vs[k] = v;
      continue;
    }
    const alpha = colK[k] >= 0 ? -norm : norm;
    v[0] = colK[k] - alpha;
    for (let i = k + 1; i < n; i++) v[i - k] = colK[i];
    let vNormSq = 0;
    for (let i = 0; i < v.length; i++) vNormSq += v[i] * v[i];
    const beta = vNormSq > 0 ? 2 / vNormSq : 0;
    betas[k] = beta;
    vs[k] = v;

    // Apply reflection to remaining columns k..p-1.
    colK[k] = alpha;
    for (let i = k + 1; i < n; i++) colK[i] = 0;

    for (let j = k + 1; j < p; j++) {
      const colJ = cols[j];
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * colJ[k + i];
      const scale = beta * dot;
      for (let i = 0; i < v.length; i++) colJ[k + i] -= scale * v[i];
    }
  }

  const R: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  let maxDiag = 0;
  for (let j = 0; j < p; j++) {
    for (let i = 0; i <= j; i++) R[i][j] = cols[j][i];
    const ad = Math.abs(R[j][j]);
    if (ad > maxDiag) maxDiag = ad;
  }

  const rankTol = maxDiag * Math.max(n, p) * 1e-12;
  let rank = 0;
  for (let j = 0; j < p; j++) {
    if (Math.abs(R[j][j]) > rankTol) rank++;
  }

  // Accumulate thin Q (n x p) by applying reflectors in reverse order to I_{n x p}.
  const qCols: Float64Array[] = new Array(p);
  for (let j = 0; j < p; j++) {
    const col = new Float64Array(n);
    col[j] = 1;
    qCols[j] = col;
  }
  for (let k = p - 1; k >= 0; k--) {
    const beta = betas[k];
    if (beta === 0) continue;
    const v = vs[k];
    for (let j = k; j < p; j++) {
      const qCol = qCols[j];
      let dot = 0;
      for (let i = 0; i < v.length; i++) dot += v[i] * qCol[k + i];
      const scale = beta * dot;
      for (let i = 0; i < v.length; i++) qCol[k + i] -= scale * v[i];
    }
  }

  const Q: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(p);
    for (let j = 0; j < p; j++) row[j] = qCols[j][i];
    return row;
  });

  return { Q, R, rank };
}

/**
 * Invert an upper-triangular `p x p` matrix `R`.
 *
 * @param R - Upper-triangular matrix
 * @returns Upper-triangular inverse `R^{-1}`, or `null` if singular
 */
export function invertUpperTriangular(R: readonly (readonly number[])[]): number[][] | null {
  const p = R.length;
  const inv: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let j = p - 1; j >= 0; j--) {
    const diag = R[j][j];
    if (Math.abs(diag) === 0 || !Number.isFinite(diag)) return null;
    inv[j][j] = 1 / diag;
    for (let i = j - 1; i >= 0; i--) {
      let s = 0;
      for (let k = i + 1; k <= j; k++) s += R[i][k] * inv[k][j];
      const di = R[i][i];
      if (Math.abs(di) === 0 || !Number.isFinite(di)) return null;
      inv[i][j] = -s / di;
    }
  }
  return inv;
}

/**
 * Expand a `DoeModelSpec` into an integer term-exponent matrix `terms` (`p x k`),
 * matching MATLAB `x2fx` conventions.
 *
 * @param fn - Calling function name
 * @param numFactors - Number of factors `k`
 * @param model - Model specification (default `'linear'`)
 * @returns Exponent matrix of shape `p x k`
 */
export function expandModelTerms(
  fn: string,
  numFactors: number,
  model: DoeModelSpec = 'linear'
): number[][] {
  if (Array.isArray(model)) {
    const terms = assertFiniteMatrix2D(fn, 'model', model, 1, numFactors);
    if (terms[0].length !== numFactors) {
      throw new RangeError(`${fn}: model term matrix must have ${numFactors} columns`);
    }
    for (let i = 0; i < terms.length; i++) {
      for (let j = 0; j < numFactors; j++) {
        if (!Number.isInteger(terms[i][j]) || terms[i][j] < 0) {
          throw new RangeError(`${fn}: model exponents must be non-negative integers`);
        }
      }
    }
    return terms;
  }

  const zeroRow = (): number[] => new Array<number>(numFactors).fill(0);
  const terms: number[][] = [zeroRow()];

  if (model === 'constant') return terms;

  if (
    model === 'linear' ||
    model === 'interaction' ||
    model === 'interactions' ||
    model === 'purequadratic' ||
    model === 'quadratic'
  ) {
    for (let j = 0; j < numFactors; j++) {
      const row = zeroRow();
      row[j] = 1;
      terms.push(row);
    }
  } else {
    throw new TypeError(
      `${fn}: model must be 'constant', 'linear', 'interaction', 'purequadratic', 'quadratic', or a term matrix`
    );
  }

  if (model === 'interaction' || model === 'interactions' || model === 'quadratic') {
    for (let i = 0; i < numFactors; i++) {
      for (let j = i + 1; j < numFactors; j++) {
        const row = zeroRow();
        row[i] = 1;
        row[j] = 1;
        terms.push(row);
      }
    }
  }

  if (model === 'purequadratic' || model === 'quadratic') {
    for (let j = 0; j < numFactors; j++) {
      const row = zeroRow();
      row[j] = 2;
      terms.push(row);
    }
  }

  return terms;
}

/**
 * Evaluate a single row of factor settings under a term-exponent matrix (`x2fx` row).
 *
 * @param row - Factor values of length `k`
 * @param terms - Term-exponent matrix of shape `p x k`
 * @returns Model matrix row of length `p`
 */
export function evaluateModelRow(
  row: readonly number[],
  terms: readonly (readonly number[])[]
): number[] {
  const p = terms.length;
  const k = row.length;
  const out = new Array<number>(p);
  for (let t = 0; t < p; t++) {
    const expRow = terms[t];
    let prod = 1;
    for (let j = 0; j < k; j++) {
      const e = expRow[j];
      if (e === 1) prod *= row[j];
      else if (e === 2) prod *= row[j] * row[j];
      else if (e > 2) prod *= Math.pow(row[j], e);
    }
    out[t] = prod;
  }
  return out;
}

/**
 * Build a model matrix `X` (`n x p`) from factor settings (`n x k`) and a model specification
 * (equivalent to MATLAB `x2fx`).
 *
 * @param fn - Calling function name
 * @param settings - Factor settings matrix (`n x k`)
 * @param model - Model specification (default `'linear'`)
 * @returns Model matrix of shape `n x p`
 */
export function buildModelMatrix(
  fn: string,
  settings: readonly (readonly number[])[],
  model: DoeModelSpec = 'linear'
): number[][] {
  const k = settings[0].length;
  const terms = expandModelTerms(fn, k, model);
  return settings.map((row) => evaluateModelRow(row, terms));
}
