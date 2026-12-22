/**
 * Internal linear-algebra, optimization, and input-validation primitives for
 * statistical models, regression, and dimensionality reduction.
 *
 * Wraps `@danielsimonjr/mathts-matrix` (`svd`, `qr`, `lu`, `luSolve`, `lstsq`,
 * `cholesky`, `matMul`) and provides symmetric Jacobi eigendecomposition,
 * BFGS quasi-Newton minimization, Lawson–Hanson NNLS, and numerically stable
 * normal tail log-probabilities.
 *
 * @packageDocumentation
 */
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { lstsq, lu, luSolve, matMul, qr, svd } from '@danielsimonjr/mathts-matrix';
import {
  cholesky,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);
const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);
const CBRT_EPS = Math.cbrt(2.220446049250313e-16);

/** Options for {@link smBfgs}. */
export interface SmBfgsOptions {
  /** Analytic gradient; if omitted, a central-difference gradient is used. */
  grad?: (x: number[]) => number[];
  /** Optional box bounds `[lo, hi]` per coordinate. */
  bounds?: readonly [number, number][];
  /** Gradient infinity-norm tolerance (default `1e-9`). */
  tol?: number;
  /** Maximum iterations (default `500`). */
  maxIter?: number;
}

/** Result of {@link smBfgs}. */
export interface SmBfgsResult {
  /** Minimizer vector. */
  x: number[];
  /** Objective value at `x`. */
  fval: number;
  /** Number of iterations executed. */
  iterations: number;
  /** Whether the gradient tolerance was met. */
  converged: boolean;
}

/** Symmetric eigendecomposition result with eigenvalues sorted descending. */
export interface SmSymEigResult {
  /** Eigenvalues sorted descending (`values[0] >= values[1] >= ...`). */
  values: number[];
  /** Eigenvectors as columns (`vectors[row][col]` is component `row` of eigenvector `col`). */
  vectors: number[][];
}

/** Thin SVD result with MATLAB-compatible column sign convention on `V`. */
export interface SmThinSvdResult {
  /** Left singular vectors (`m x k`). */
  U: number[][];
  /** Singular values sorted descending (length `k`). */
  S: number[];
  /** Right singular vectors (`n x k`). */
  V: number[][];
  /** Estimated numerical rank. */
  rank: number;
}

/** Reduced QR factorization result as nested arrays. */
export interface SmQrResult {
  /** Orthonormal factor `Q` (`m x k`). */
  Q: number[][];
  /** Upper-triangular factor `R` (`k x n`). */
  R: number[][];
}

/** Non-negative least squares result. */
export interface SmNnlsResult {
  /** Non-negative solution vector. */
  x: number[];
  /** Euclidean residual norm `||Ax - b||_2`. */
  residual: number;
}

function isMatrixLike(value: unknown): value is NativeMatrixInput<number[][]> {
  if (Array.isArray(value)) return true;
  if (typeof value === 'object' && value !== null && 'toArray' in value) {
    return typeof Reflect.get(value, 'toArray') === 'function';
  }
  return false;
}

/**
 * Validate and extract a non-empty 2D finite numeric matrix.
 *
 * @param fn - Caller function name for error messages
 * @param input - Nested array or matrix object
 * @param allowNaN - When true, permits `NaN` entries (still rejects `±Infinity`)
 * @returns Defensive copy of the matrix rows
 */
export function smRequireMatrix(fn: string, input: unknown, allowNaN = false): number[][] {
  if (!isMatrixLike(input)) {
    throw new TypeError(`${fn}: expected a 2D numeric matrix`);
  }
  let rawRows: number[][];
  try {
    rawRows = nativeMatrixRows(input);
  } catch (err) {
    throw new TypeError(
      `${fn}: expected a 2D numeric matrix (${err instanceof Error ? err.message : String(err)})`
    );
  }
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new RangeError(`${fn}: matrix must be non-empty`);
  }
  const firstRow = rawRows[0];
  if (!Array.isArray(firstRow) || firstRow.length === 0) {
    throw new TypeError(`${fn}: matrix rows must be non-empty numeric arrays`);
  }
  const cols = firstRow.length;
  const out: number[][] = new Array(rawRows.length);
  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: row ${i} is not an array`);
    }
    if (row.length !== cols) {
      throw new RangeError(
        `${fn}: ragged matrix (row ${i} has ${row.length} columns, expected ${cols})`
      );
    }
    const copy = new Array<number>(cols);
    for (let j = 0; j < cols; j++) {
      const v: unknown = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: matrix entry [${i}][${j}] must be a number`);
      }
      if (Number.isNaN(v)) {
        if (!allowNaN) {
          throw new RangeError(`${fn}: matrix contains NaN at [${i}][${j}]`);
        }
      } else if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: matrix contains non-finite value at [${i}][${j}]`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/**
 * Validate and extract a non-empty 1D finite numeric vector.
 *
 * @param fn - Caller function name for error messages
 * @param input - Plain array, typed array, or vector matrix
 * @param allowNaN - When true, permits `NaN` entries (still rejects `±Infinity`)
 * @returns Defensive copy of the vector elements
 */
export function smRequireVector(fn: string, input: unknown, allowNaN = false): number[] {
  let vals: number[];
  if (Array.isArray(input)) {
    vals = new Array<number>(input.length);
    for (let i = 0; i < input.length; i++) {
      const v: unknown = input[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: vector entry [${i}] must be a number`);
      }
      vals[i] = v;
    }
  } else if (input instanceof Float64Array || input instanceof Float32Array) {
    vals = Array.from(input);
  } else if (typeof input === 'object' && input !== null && 'toArray' in input) {
    vals = vectorCoordinates(fn, input as ScientificVector);
  } else {
    throw new TypeError(`${fn}: expected a 1D numeric vector`);
  }
  if (vals.length === 0) {
    throw new RangeError(`${fn}: vector must be non-empty`);
  }
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    if (Number.isNaN(v)) {
      if (!allowNaN) {
        throw new RangeError(`${fn}: vector contains NaN at index ${i}`);
      }
    } else if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: vector contains non-finite value at index ${i}`);
    }
  }
  return vals;
}

/**
 * Validate a finite scalar number.
 *
 * @param fn - Caller name
 * @param name - Parameter name
 * @param val - Value to check
 * @returns Validated finite number
 */
export function smRequireFiniteScalar(fn: string, name: string, val: unknown): number {
  if (typeof val !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (!Number.isFinite(val)) {
    throw new RangeError(`${fn}: ${name} must be finite`);
  }
  return val;
}

/**
 * Validate a positive integer parameter.
 *
 * @param fn - Caller name
 * @param name - Parameter name
 * @param val - Value to check
 * @returns Validated positive integer
 */
export function smRequirePositiveInt(fn: string, name: string, val: unknown): number {
  if (typeof val !== 'number') {
    throw new TypeError(`${fn}: ${name} must be an integer`);
  }
  if (!Number.isInteger(val) || val < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  return val;
}

/**
 * Compute the dot product of two equal-length vectors.
 *
 * @param a - First vector
 * @param b - Second vector
 * @returns Inner product `sum(a[i] * b[i])`
 */
export function smDot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Compute the Euclidean 2-norm of a vector.
 *
 * @param a - Input vector
 * @returns `sqrt(sum(a[i]^2))`
 */
export function smNorm2(a: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s);
}

/**
 * Compute the arithmetic mean of a non-empty numeric vector.
 *
 * @param a - Input vector
 * @returns Arithmetic mean
 */
export function smMean(a: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s / a.length;
}

/**
 * Compute sample standard deviation with specified degrees of freedom.
 *
 * @param a - Input vector
 * @param ddof - Delta degrees of freedom (default `1`)
 * @returns Standard deviation
 */
export function smStd(a: readonly number[], ddof = 1): number {
  const m = smMean(a);
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - m;
    s += d * d;
  }
  return Math.sqrt(s / Math.max(1, a.length - ddof));
}

/**
 * Compute column means of a 2D matrix.
 *
 * @param X - Matrix (`n x p`)
 * @returns Array of length `p` with each column's mean
 */
export function smColMeans(X: readonly (readonly number[])[]): number[] {
  const n = X.length;
  const p = X[0].length;
  const out = new Array<number>(p).fill(0);
  for (let i = 0; i < n; i++) {
    const row = X[i];
    for (let j = 0; j < p; j++) out[j] += row[j];
  }
  for (let j = 0; j < p; j++) out[j] /= n;
  return out;
}

/**
 * Transpose a rectangular 2D matrix.
 *
 * @param A - Input matrix (`m x n`)
 * @returns Transposed matrix (`n x m`)
 */
export function smTranspose(A: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(m));
  for (let i = 0; i < m; i++) {
    const row = A[i];
    for (let j = 0; j < n; j++) out[j][i] = row[j];
  }
  return out;
}

/**
 * Multiply two dense 2D matrices `A (m x k)` and `B (k x n)`.
 *
 * @param A - Left matrix
 * @param B - Right matrix
 * @returns Product matrix `A * B` (`m x n`)
 */
export function smMatMul(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  return matMul(
    A.map((r) => [...r]),
    B.map((r) => [...r])
  );
}

/**
 * Multiply a 2D matrix `A (m x n)` by a vector `x (n)`.
 *
 * @param A - Matrix
 * @param x - Vector
 * @returns Product vector `A * x` (length `m`)
 */
export function smMatVec(A: readonly (readonly number[])[], x: readonly number[]): number[] {
  const m = A.length;
  const out = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const row = A[i];
    let s = 0;
    for (let j = 0; j < x.length; j++) s += row[j] * x[j];
    out[i] = s;
  }
  return out;
}

/**
 * Solve the square linear system `A x = b` via pivoted LU factorization.
 *
 * @param A - Square coefficient matrix (`n x n`)
 * @param b - Right-hand side vector (length `n`)
 * @param fn - Caller name for error reporting
 * @returns Solution vector `x`
 */
export function smSolveLinear(
  A: readonly (readonly number[])[],
  b: readonly number[],
  fn = 'smSolveLinear'
): number[] {
  const n = A.length;
  if (n === 1) {
    if (Math.abs(A[0][0]) === 0) {
      throw new RangeError(`${fn}: singular matrix`);
    }
    return [b[0] / A[0][0]];
  }
  try {
    const fac = lu(A.map((row) => [...row]));
    return luSolve(fac, b);
  } catch (err) {
    throw new RangeError(
      `${fn}: linear system solve failed (${err instanceof Error ? err.message : String(err)})`
    );
  }
}

/**
 * Invert a square non-singular matrix via a single LU factorization.
 *
 * @param A - Square matrix (`n x n`)
 * @param fn - Caller name for error reporting
 * @returns Inverse matrix `A^{-1}` (`n x n`)
 */
export function smInvertMatrix(
  A: readonly (readonly number[])[],
  fn = 'smInvertMatrix'
): number[][] {
  const n = A.length;
  if (n === 1) {
    if (Math.abs(A[0][0]) === 0) throw new RangeError(`${fn}: singular matrix`);
    return [[1 / A[0][0]]];
  }
  const fac = lu(A.map((row) => [...row]));
  const inv: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const e = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    e[j] = 1;
    const col = luSolve(fac, e);
    for (let i = 0; i < n; i++) inv[i][j] = col[i];
    e[j] = 0;
  }
  return inv;
}

/**
 * Solve a lower-triangular system `L x = b` by forward substitution.
 *
 * @param L - Lower-triangular matrix (`n x n`)
 * @param b - Right-hand side vector (length `n`)
 * @returns Solution vector `x`
 */
export function smForwardSolve(L: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const x = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    const row = L[i];
    for (let j = 0; j < i; j++) s -= row[j] * x[j];
    x[i] = s / row[i];
  }
  return x;
}

/**
 * Solve an upper-triangular transpose system `L^T x = b` by back substitution.
 *
 * @param L - Lower-triangular matrix (`n x n`)
 * @param b - Right-hand side vector (length `n`)
 * @returns Solution vector `x`
 */
export function smBackSolveTranspose(
  L: readonly (readonly number[])[],
  b: readonly number[]
): number[] {
  const n = b.length;
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= L[j][i] * x[j];
    x[i] = s / L[i][i];
  }
  return x;
}

/**
 * Compute lower-triangular Cholesky factor `L` of symmetric positive-definite `A`
 * (`A = L L^T`) with optional diagonal jitter fallback.
 *
 * @param A - Symmetric positive-definite matrix (`n x n`)
 * @returns Lower-triangular factor `L`
 */
export function smCholeskyLower(A: readonly (readonly number[])[]): number[][] {
  const { L } = cholesky(A.map((row) => [...row]));
  return L;
}

/**
 * Enforce deterministic MATLAB column-sign convention: the entry with the
 * largest absolute value in each column of `M` is made non-negative.
 *
 * @param M - Matrix whose columns are sign-normalized in place
 * @returns Array of signs (`+1` or `-1`) applied to each column
 */
export function smEnforceColumnSign(M: number[][]): number[] {
  const rows = M.length;
  const cols = M[0]?.length ?? 0;
  const signs = new Array<number>(cols).fill(1);
  for (let j = 0; j < cols; j++) {
    let maxAbs = -1;
    let maxVal = 0;
    for (let i = 0; i < rows; i++) {
      const a = Math.abs(M[i][j]);
      if (a > maxAbs * (1 + 1e-12)) {
        maxAbs = a;
        maxVal = M[i][j];
      }
    }
    if (maxVal < 0) {
      signs[j] = -1;
      for (let i = 0; i < rows; i++) M[i][j] = -M[i][j];
    }
  }
  return signs;
}

/**
 * Symmetric eigendecomposition via cyclic Jacobi rotations.
 *
 * Guarantees exact orthogonality `V^T V = I`, real eigenvalues sorted
 * descending, and deterministic column signs on `V`.
 *
 * @param AInput - Real symmetric matrix (`p x p`)
 * @param maxSweeps - Maximum cyclic sweeps (default `100`)
 * @returns `{ values, vectors }` where `vectors` has eigenvectors as columns
 */
export function smSymEig(AInput: readonly (readonly number[])[], maxSweeps = 100): SmSymEigResult {
  const p = AInput.length;
  const A: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => 0.5 * (AInput[i][j] + AInput[j][i]))
  );
  const V: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => (i === j ? 1 : 0))
  );

  if (p === 1) {
    return { values: [A[0][0]], vectors: [[1]] };
  }

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let offNorm = 0;
    for (let i = 0; i < p; i++) {
      for (let j = i + 1; j < p; j++) offNorm += A[i][j] * A[i][j];
    }
    if (Math.sqrt(offNorm) <= 1e-15 * Math.max(1, p)) break;

    let changed = false;
    for (let i = 0; i < p - 1; i++) {
      for (let j = i + 1; j < p; j++) {
        const aij = A[i][j];
        if (Math.abs(aij) <= 1e-16 * (Math.abs(A[i][i]) + Math.abs(A[j][j]) + 1e-300)) {
          continue;
        }
        changed = true;
        const diff = A[j][j] - A[i][i];
        let t: number;
        if (Math.abs(aij) < 1e-30 * Math.abs(diff)) {
          t = aij / diff;
        } else {
          const tau = diff / (2 * aij);
          t = tau >= 0 ? 1 / (tau + Math.hypot(1, tau)) : -1 / (-tau + Math.hypot(1, tau));
        }
        const c = 1 / Math.hypot(1, t);
        const s = t * c;
        const h = t * aij;

        A[i][i] -= h;
        A[j][j] += h;
        A[i][j] = 0;
        A[j][i] = 0;

        for (let k = 0; k < p; k++) {
          if (k === i || k === j) continue;
          const aki = A[k][i];
          const akj = A[k][j];
          const newKi = c * aki - s * akj;
          const newKj = s * aki + c * akj;
          A[k][i] = newKi;
          A[i][k] = newKi;
          A[k][j] = newKj;
          A[j][k] = newKj;
        }
        for (let k = 0; k < p; k++) {
          const vki = V[k][i];
          const vkj = V[k][j];
          V[k][i] = c * vki - s * vkj;
          V[k][j] = s * vki + c * vkj;
        }
      }
    }
    if (!changed) break;
  }

  const order = Array.from({ length: p }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  const values = order.map((idx) => A[idx][idx]);
  const vectors: number[][] = Array.from({ length: p }, (_, r) => order.map((idx) => V[r][idx]));
  smEnforceColumnSign(vectors);
  return { values, vectors };
}

/**
 * Thin Singular Value Decomposition wrapping `@danielsimonjr/mathts-matrix`'s
 * `svd`, with MATLAB column-sign normalization on `V` (and matching sign flip on `U`).
 *
 * @param A - Input matrix (`m x n`)
 * @returns `{ U, S, V, rank }`
 */
export function smThinSvd(A: readonly (readonly number[])[]): SmThinSvdResult {
  const res = svd(
    A.map((r) => [...r]),
    { fullMatrices: false }
  );
  const U = res.U.map((r) => [...r]);
  const V = res.V.map((r) => [...r]);
  const S = [...res.S];
  const signs = smEnforceColumnSign(V);
  for (let j = 0; j < signs.length; j++) {
    if (signs[j] < 0) {
      for (let i = 0; i < U.length; i++) U[i][j] = -U[i][j];
    }
  }
  return { U, S, V, rank: res.rank };
}

/**
 * Reduced QR factorization wrapping `@danielsimonjr/mathts-matrix`'s `qr`.
 *
 * @param A - Input matrix (`m x n`)
 * @returns `{ Q, R }` as nested arrays
 */
export function smQrThin(A: readonly (readonly number[])[]): SmQrResult {
  const res = qr(
    A.map((r) => [...r]),
    { mode: 'reduced' }
  );
  const qFlat = res.Q.toFloat64Array();
  const rFlat = res.R.toFloat64Array();
  const qRows = res.Q.rows;
  const qCols = res.Q.cols;
  const rRows = res.R.rows;
  const rCols = res.R.cols;
  const Q: number[][] = Array.from({ length: qRows }, (_, i) =>
    Array.from({ length: qCols }, (_, j) => qFlat[i * qCols + j])
  );
  const R: number[][] = Array.from({ length: rRows }, (_, i) =>
    Array.from({ length: rCols }, (_, j) => rFlat[i * rCols + j])
  );
  return { Q, R };
}

/**
 * Minimum-norm linear least squares solver wrapping `@danielsimonjr/mathts-matrix`'s `lstsq`.
 *
 * @param A - Design matrix (`m x n`)
 * @param b - Right-hand side vector (length `m`)
 * @returns Least-squares solution vector (length `n`)
 */
export function smLstsq(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  return lstsq(
    A.map((r) => [...r]),
    [...b]
  );
}

/**
 * Lawson–Hanson active-set non-negative least squares (`min ||Ax - b||_2 s.t. x >= 0`).
 *
 * @param A - Matrix (`m x n`)
 * @param b - Right-hand side vector (length `m`)
 * @param tol - KKT gradient tolerance (default `1e-10`)
 * @param maxIter - Maximum iterations (default `5 * n`)
 * @returns `{ x, residual }`
 */
export function smNnls(
  A: readonly (readonly number[])[],
  b: readonly number[],
  tol = 1e-10,
  maxIter?: number
): SmNnlsResult {
  const m = A.length;
  const n = A[0].length;
  const limit = maxIter ?? Math.max(20, 5 * n);
  const x = new Array<number>(n).fill(0);
  const passive = new Set<number>();

  const grad = (xv: readonly number[]): number[] => {
    const Ax = smMatVec(A, xv);
    const w = new Array<number>(n).fill(0);
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += A[i][j] * (b[i] - Ax[i]);
      w[j] = s;
    }
    return w;
  };

  for (let outer = 0; outer < limit; outer++) {
    const w = grad(x);
    let bestIdx = -1;
    let bestVal = tol;
    for (let j = 0; j < n; j++) {
      if (!passive.has(j) && w[j] > bestVal) {
        bestVal = w[j];
        bestIdx = j;
      }
    }
    if (bestIdx === -1) break;
    passive.add(bestIdx);

    for (let inner = 0; inner < limit; inner++) {
      const pList = [...passive].sort((u, v) => u - v);
      if (pList.length === 0) break;
      const Ap: number[][] = A.map((row) => pList.map((j) => row[j]));
      const sp = smLstsq(Ap, b);
      const s = new Array<number>(n).fill(0);
      for (let k = 0; k < pList.length; k++) s[pList[k]] = sp[k];

      let allPos = true;
      for (const j of pList) {
        if (s[j] <= 0) {
          allPos = false;
          break;
        }
      }
      if (allPos) {
        for (let j = 0; j < n; j++) x[j] = s[j];
        break;
      }

      let alpha = Infinity;
      for (const j of pList) {
        if (s[j] <= 0) {
          const denom = x[j] - s[j];
          if (denom > 0) {
            const step = x[j] / denom;
            if (step < alpha) alpha = step;
          }
        }
      }
      if (!Number.isFinite(alpha)) alpha = 0;
      for (let j = 0; j < n; j++) x[j] += alpha * (s[j] - x[j]);
      let removed = false;
      for (const j of pList) {
        if (x[j] <= tol && s[j] <= tol) {
          x[j] = 0;
          passive.delete(j);
          removed = true;
        }
      }
      if (!removed) {
        // Fallback: remove the index with most negative s[j]
        let worst = pList[0];
        for (const j of pList) {
          if (s[j] < s[worst]) worst = j;
        }
        x[worst] = 0;
        passive.delete(worst);
      }
    }
  }

  const Ax = smMatVec(A, x);
  let res2 = 0;
  for (let i = 0; i < m; i++) {
    const d = Ax[i] - b[i];
    res2 += d * d;
  }
  return { x, residual: Math.sqrt(res2) };
}

function clipBounds(x: number[], bounds: readonly [number, number][] | undefined): number[] {
  if (!bounds) return x;
  return x.map((v, i) => {
    const b = bounds[i];
    if (!b) return v;
    return Math.min(b[1], Math.max(b[0], v));
  });
}

function numericGrad(f: (x: number[]) => number, x: number[]): number[] {
  const n = x.length;
  const g = new Array<number>(n);
  const probe = [...x];
  for (let i = 0; i < n; i++) {
    const h = Math.max(1, Math.abs(x[i])) * CBRT_EPS;
    probe[i] = x[i] + h;
    const fp = f(probe);
    probe[i] = x[i] - h;
    const fm = f(probe);
    probe[i] = x[i];
    g[i] = (fp - fm) / (2 * h);
  }
  return g;
}

/**
 * BFGS quasi-Newton minimization with Armijo backtracking line search and
 * optional box projection.
 *
 * @param f - Objective function to minimize
 * @param x0 - Starting point
 * @param opts - Optimizer options (`grad`, `bounds`, `tol`, `maxIter`)
 * @returns `{ x, fval, iterations, converged }`
 */
export function smBfgs(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: SmBfgsOptions = {}
): SmBfgsResult {
  const { grad, bounds, tol = 1e-9, maxIter = 500 } = opts;
  const n = x0.length;
  let x = clipBounds([...x0], bounds);
  let fx = f(x);
  let g = grad ? grad(x) : numericGrad(f, x);
  const H: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  let iterations = 0;
  let converged = false;

  for (let iter = 0; iter < maxIter; iter++) {
    let gNorm = 0;
    for (let i = 0; i < n; i++) {
      let gi = g[i];
      if (bounds?.[i]) {
        const [lo, hi] = bounds[i];
        if ((x[i] <= lo && gi > 0) || (x[i] >= hi && gi < 0)) gi = 0;
      }
      gNorm = Math.max(gNorm, Math.abs(gi));
    }
    if (gNorm < tol) {
      converged = true;
      break;
    }

    iterations = iter + 1;
    let d = smMatVec(H, g).map((v) => -v);
    let dg = smDot(d, g);
    if (!Number.isFinite(dg) || dg >= 0) {
      // Reset inverse Hessian to identity on non-descent direction.
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) H[i][j] = i === j ? 1 : 0;
      }
      d = g.map((v) => -v);
      dg = smDot(d, g);
    }

    let step = 1;
    let xNext = x;
    let fNext = fx;
    let accepted = false;
    for (let ls = 0; ls < 40; ls++) {
      const cand = clipBounds(
        x.map((v, i) => v + step * d[i]),
        bounds
      );
      const fc = f(cand);
      if (Number.isFinite(fc) && fc <= fx + 1e-4 * step * dg) {
        xNext = cand;
        fNext = fc;
        accepted = true;
        break;
      }
      step *= 0.5;
    }
    if (!accepted) {
      // Try a tiny steepest-descent fallback step before giving up.
      const fallback = clipBounds(
        x.map((v, i) => v - 1e-8 * g[i]),
        bounds
      );
      const fbVal = f(fallback);
      if (Number.isFinite(fbVal) && fbVal < fx) {
        xNext = fallback;
        fNext = fbVal;
      } else {
        break;
      }
    }

    const s = xNext.map((v, i) => v - x[i]);
    const gNext = grad ? grad(xNext) : numericGrad(f, xNext);
    const y = gNext.map((v, i) => v - g[i]);
    const ys = smDot(y, s);

    if (ys > 1e-12 * smNorm2(s) * smNorm2(y) && Number.isFinite(ys)) {
      const rho = 1 / ys;
      const Hy = smMatVec(H, y);
      const yHy = smDot(y, Hy);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          H[i][j] += (ys + yHy) * rho * rho * s[i] * s[j] - rho * (Hy[i] * s[j] + s[i] * Hy[j]);
        }
      }
    }

    x = xNext;
    fx = fNext;
    g = gNext;
    if (smNorm2(s) < 1e-14 * Math.max(1, smNorm2(x))) {
      converged = true;
      break;
    }
  }

  return { x, fval: fx, iterations, converged };
}

/**
 * Deterministic Mulberry32 pseudo-random number generator in `[0, 1)`.
 *
 * @param seed - Unsigned integer seed
 * @returns Function producing uniform doubles in `[0, 1)`
 */
export function smMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Standard normal probability density function `phi(x)`.
 *
 * @param x - Evaluation point
 * @returns Density value
 */
export function smNormalPdf(x: number): number {
  return INV_SQRT_2PI * Math.exp(-0.5 * x * x);
}

/**
 * Standard normal cumulative distribution function `Phi(x)`.
 *
 * @param x - Evaluation point
 * @returns Cumulative probability in `[0, 1]`
 */
export function smNormalCdf(x: number): number {
  return 0.5 * erfcScalar(-x / Math.SQRT2);
}

/**
 * Numerically stable `log(Phi(x))` avoiding underflow in the far left tail.
 *
 * @param x - Evaluation point
 * @returns `log(Phi(x))`
 */
export function smLogNormalCdf(x: number): number {
  if (x > -6) {
    return Math.log(Math.max(smNormalCdf(x), Number.MIN_VALUE));
  }
  // Asymptotic expansion for x << 0: Phi(x) ~ phi(x)/(-x) * (1 - 1/x^2 + 3/x^4 - 15/x^6)
  const invX2 = 1 / (x * x);
  const series = 1 - invX2 * (1 - invX2 * (3 - 15 * invX2));
  return -0.5 * x * x - LOG_SQRT_2PI - Math.log(-x) + Math.log(Math.max(series, 1e-12));
}

/**
 * Numerically stable `log(1 - Phi(x)) = log(Phi(-x))`.
 *
 * @param x - Evaluation point
 * @returns `log(1 - Phi(x))`
 */
export function smLogNormalSf(x: number): number {
  return smLogNormalCdf(-x);
}
