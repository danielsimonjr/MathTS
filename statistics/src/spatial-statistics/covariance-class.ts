import { type f64 } from '../families/types.js';

/** Eigendecomposition input for {@link Covariance.fromEigendecomposition}. */
export interface EigendecompositionInput {
  /** Eigenvalues `lambda_i >= 0` (length `d`). */
  eigenvalues: readonly f64[];
  /** `d x d` matrix whose columns are orthonormal eigenvectors. */
  eigenvectors: readonly (readonly f64[])[];
}

/** Validate a square finite `d x d` matrix and return a fresh numeric copy. */
function copySquareMatrix(name: string, mat: readonly (readonly f64[])[]): f64[][] {
  if (!Array.isArray(mat) || mat.length === 0) {
    throw new RangeError(`${name}: matrix must be a non-empty 2-D array`);
  }
  const d = mat.length;
  const out: f64[][] = new Array<f64[]>(d);
  for (let i = 0; i < d; i++) {
    const row = mat[i];
    if (!Array.isArray(row) || row.length !== d) {
      throw new RangeError(`${name}: matrix must be square (${d}x${d})`);
    }
    out[i] = new Array<f64>(d);
    for (let j = 0; j < d; j++) {
      const v = row[j];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`${name}: entry [${i}][${j}] must be a finite number`);
      }
      out[i][j] = v;
    }
  }
  return out;
}

/** Lower-triangular Cholesky factorization `A = L L^T` for symmetric positive-definite `A`. */
function choleskyLower(name: string, mat: readonly (readonly f64[])[]): f64[][] {
  const n = mat.length;
  const L: f64[][] = Array.from({ length: n }, () => new Array<f64>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = mat[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 0)) {
          throw new RangeError(`${name}: matrix is not symmetric positive-definite`);
        }
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/** Symmetric cyclic Jacobi eigendecomposition: returns `{ eigenvalues, eigenvectors }` with columns = eigenvectors. */
function jacobiSymmetricEigen(mat: readonly (readonly f64[])[]): {
  eigenvalues: f64[];
  eigenvectors: f64[][];
} {
  const n = mat.length;
  const A = mat.map((r) => r.slice());
  const V: f64[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );
  const maxSweeps = 100;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = Math.abs(A[p][q]);
        if (apq > maxOff) maxOff = apq;
      }
    }
    if (maxOff < 1e-15) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-16) continue;
        const tau = (A[q][q] - A[p][p]) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        const app = A[p][p];
        const aqq = A[q][q];
        A[p][p] = app - t * apq;
        A[q][q] = aqq + t * apq;
        A[p][q] = 0;
        A[q][p] = 0;
        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = A[r][p];
          const arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[p][r] = A[r][p];
          A[r][q] = s * arp + c * arq;
          A[q][r] = A[r][q];
        }
        for (let r = 0; r < n; r++) {
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }
  const eigenvalues = Array.from({ length: n }, (_, i) => A[i][i]);
  return { eigenvalues, eigenvectors: V };
}

/** Solve lower-triangular `L y = b`. */
function solveLower(L: readonly (readonly f64[])[], b: readonly f64[]): f64[] {
  const n = L.length;
  const y = new Array<f64>(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    y[i] = s / L[i][i];
  }
  return y;
}

/** Solve upper-triangular `L^T x = y`. */
function solveUpperTranspose(L: readonly (readonly f64[])[], y: readonly f64[]): f64[] {
  const n = L.length;
  const x = new Array<f64>(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= L[j][i] * x[j];
    x[i] = s / L[i][i];
  }
  return x;
}

/**
 * Structured representation of a symmetric positive-semidefinite covariance matrix
 * (matching `scipy.stats.Covariance`), providing whitening, colorizing, numerical rank, and
 * log pseudo-determinant without forming unnecessary dense inverses.
 */
export class Covariance {
  /** Full `d x d` covariance matrix. */
  readonly covariance: readonly (readonly f64[])[];
  /** Matrix dimensions `[d, d]`. */
  readonly shape: readonly [number, number];
  /** Numerical rank (number of strictly positive eigenvalues). */
  readonly rank: number;
  /** Natural logarithm of the pseudo-determinant `sum_{lambda_i > 0} ln(lambda_i)`. */
  readonly logPdet: f64;

  private readonly _whitenVec: (x: readonly f64[]) => f64[];
  private readonly _colorizeVec: (y: readonly f64[]) => f64[];

  private constructor(
    covariance: f64[][],
    rank: number,
    logPdet: f64,
    whitenVec: (x: readonly f64[]) => f64[],
    colorizeVec: (y: readonly f64[]) => f64[]
  ) {
    const d = covariance.length;
    this.covariance = covariance;
    this.shape = [d, d];
    this.rank = rank;
    this.logPdet = logPdet;
    this._whitenVec = whitenVec;
    this._colorizeVec = colorizeVec;
  }

  /**
   * Whiten a vector `x` (length `d`) or row-major matrix of vectors (`m x d`) by `Sigma^{-1/2}`.
   */
  whiten(x: readonly f64[]): f64[];
  whiten(x: readonly (readonly f64[])[]): f64[][];
  whiten(x: readonly f64[] | readonly (readonly f64[])[]): f64[] | f64[][] {
    if (!Array.isArray(x) || x.length === 0) {
      throw new RangeError('Covariance.whiten: input must be a non-empty vector or matrix');
    }
    if (Array.isArray(x[0])) {
      return (x as readonly (readonly f64[])[]).map((row) => this._whitenVec(row));
    }
    return this._whitenVec(x as readonly f64[]);
  }

  /**
   * Colorize a whitened vector `y` (length `rank` or `d`) or matrix (`m x rank`) by `Sigma^{1/2}`.
   */
  colorize(y: readonly f64[]): f64[];
  colorize(y: readonly (readonly f64[])[]): f64[][];
  colorize(y: readonly f64[] | readonly (readonly f64[])[]): f64[] | f64[][] {
    if (!Array.isArray(y) || y.length === 0) {
      throw new RangeError('Covariance.colorize: input must be a non-empty vector or matrix');
    }
    if (Array.isArray(y[0])) {
      return (y as readonly (readonly f64[])[]).map((row) => this._colorizeVec(row));
    }
    return this._colorizeVec(y as readonly f64[]);
  }

  /**
   * Construct a {@link Covariance} from a diagonal variance vector (`d_i >= 0`).
   * Matches `scipy.stats.Covariance.from_diagonal`.
   */
  static fromDiagonal(diagonal: readonly f64[]): Covariance {
    if (!Array.isArray(diagonal) && !ArrayBuffer.isView(diagonal)) {
      throw new TypeError('Covariance.fromDiagonal: diagonal must be an array');
    }
    const d = diagonal.length;
    if (d === 0) throw new RangeError('Covariance.fromDiagonal: diagonal must be non-empty');
    const vals = new Array<f64>(d);
    let maxVal = 0;
    for (let i = 0; i < d; i++) {
      const v = diagonal[i];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new RangeError(`Covariance.fromDiagonal: diagonal[${i}] must be finite and >= 0`);
      }
      vals[i] = v;
      if (v > maxVal) maxVal = v;
    }
    const eps = maxVal * d * 2.220446049250313e-16;
    const activeIdx: number[] = [];
    let logPdet = 0;
    for (let i = 0; i < d; i++) {
      if (vals[i] > eps) {
        activeIdx.push(i);
        logPdet += Math.log(vals[i]);
      }
    }
    const rank = activeIdx.length;
    const cov: f64[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (__, j) => (i === j ? vals[i] : 0))
    );
    const invSqrt = activeIdx.map((idx) => 1 / Math.sqrt(vals[idx]));
    const sqrtDiag = vals.map((v) => Math.sqrt(v));

    return new Covariance(
      cov,
      rank,
      logPdet,
      (x) => {
        if (x.length !== d)
          throw new RangeError(`Covariance.whiten: expected vector of length ${d}`);
        return activeIdx.map((idx, k) => x[idx] * invSqrt[k]);
      },
      (y) => {
        if (y.length === d) return y.map((v, i) => v * sqrtDiag[i]);
        if (y.length === rank) {
          const out = new Array<f64>(d).fill(0);
          for (let k = 0; k < rank; k++) {
            const idx = activeIdx[k];
            out[idx] = y[k] * sqrtDiag[idx];
          }
          return out;
        }
        throw new RangeError(`Covariance.colorize: expected vector of length ${rank} or ${d}`);
      }
    );
  }

  /**
   * Construct a {@link Covariance} from a lower-triangular Cholesky factor `L` (`Sigma = L L^T`).
   * Matches `scipy.stats.Covariance.from_cholesky`.
   */
  static fromCholesky(cholesky: readonly (readonly f64[])[]): Covariance {
    const L = copySquareMatrix('Covariance.fromCholesky', cholesky);
    const d = L.length;
    let logPdet = 0;
    for (let i = 0; i < d; i++) {
      if (!(L[i][i] > 0)) {
        throw new RangeError(`Covariance.fromCholesky: diagonal L[${i}][${i}] must be positive`);
      }
      logPdet += 2 * Math.log(L[i][i]);
    }
    const cov: f64[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (__, j) => {
        let s = 0;
        const lim = Math.min(i, j);
        for (let k = 0; k <= lim; k++) s += L[i][k] * L[j][k];
        return s;
      })
    );
    return new Covariance(
      cov,
      d,
      logPdet,
      (x) => {
        if (x.length !== d)
          throw new RangeError(`Covariance.whiten: expected vector of length ${d}`);
        return solveLower(L, x);
      },
      (y) => {
        if (y.length !== d)
          throw new RangeError(`Covariance.colorize: expected vector of length ${d}`);
        const out = new Array<f64>(d).fill(0);
        for (let i = 0; i < d; i++) {
          let s = 0;
          for (let j = 0; j <= i; j++) s += L[i][j] * y[j];
          out[i] = s;
        }
        return out;
      }
    );
  }

  /**
   * Construct a {@link Covariance} from a symmetric positive-definite precision matrix `P = Sigma^{-1}`.
   * Matches `scipy.stats.Covariance.from_precision`.
   */
  static fromPrecision(
    precision: readonly (readonly f64[])[],
    covariance?: readonly (readonly f64[])[]
  ): Covariance {
    const P = copySquareMatrix('Covariance.fromPrecision', precision);
    const d = P.length;
    const Lp = choleskyLower('Covariance.fromPrecision', P);
    let logPdet = 0;
    for (let i = 0; i < d; i++) logPdet -= 2 * Math.log(Lp[i][i]);

    let cov: f64[][];
    if (covariance !== undefined) {
      cov = copySquareMatrix('Covariance.fromPrecision', covariance);
    } else {
      // Compute P^{-1} by solving Lp * Lp^T * e_j = e_j for each column j.
      cov = Array.from({ length: d }, () => new Array<f64>(d).fill(0));
      for (let j = 0; j < d; j++) {
        const ej = new Array<f64>(d).fill(0);
        ej[j] = 1;
        const y = solveLower(Lp, ej);
        const col = solveUpperTranspose(Lp, y);
        for (let i = 0; i < d; i++) cov[i][j] = col[i];
      }
    }

    return new Covariance(
      cov,
      d,
      logPdet,
      (x) => {
        if (x.length !== d)
          throw new RangeError(`Covariance.whiten: expected vector of length ${d}`);
        // Whiten with Lp^T x (since (Lp^T x)^T (Lp^T x) = x^T Lp Lp^T x = x^T P x)
        const out = new Array<f64>(d).fill(0);
        for (let i = 0; i < d; i++) {
          let s = 0;
          for (let j = i; j < d; j++) s += Lp[j][i] * x[j];
          out[i] = s;
        }
        return out;
      },
      (y) => {
        if (y.length !== d)
          throw new RangeError(`Covariance.colorize: expected vector of length ${d}`);
        return solveUpperTranspose(Lp, y);
      }
    );
  }

  /**
   * Construct a {@link Covariance} from an eigendecomposition `Sigma = V diag(lambda) V^T`
   * (supports singular / rank-deficient positive-semidefinite matrices).
   * Matches `scipy.stats.Covariance.from_eigendecomposition`.
   */
  static fromEigendecomposition(input: EigendecompositionInput): Covariance {
    if (input === null || typeof input !== 'object') {
      throw new TypeError(
        'Covariance.fromEigendecomposition: input must be { eigenvalues, eigenvectors }'
      );
    }
    const V = copySquareMatrix('Covariance.fromEigendecomposition', input.eigenvectors);
    const d = V.length;
    if (!Array.isArray(input.eigenvalues) || input.eigenvalues.length !== d) {
      throw new RangeError(`Covariance.fromEigendecomposition: eigenvalues must have length ${d}`);
    }
    const w = input.eigenvalues.slice();
    let maxEig = 0;
    for (let i = 0; i < d; i++) {
      if (typeof w[i] !== 'number' || !Number.isFinite(w[i])) {
        throw new RangeError(`Covariance.fromEigendecomposition: eigenvalues[${i}] must be finite`);
      }
      if (w[i] > maxEig) maxEig = w[i];
    }
    const eps = Math.max(0, maxEig) * d * 1e-12;
    for (let i = 0; i < d; i++) {
      if (w[i] < -eps) {
        throw new RangeError(
          `Covariance.fromEigendecomposition: negative eigenvalue ${w[i]} (matrix is not PSD)`
        );
      }
      if (w[i] < 0) w[i] = 0;
    }

    const activeIdx: number[] = [];
    let logPdet = 0;
    for (let i = 0; i < d; i++) {
      if (w[i] > eps) {
        activeIdx.push(i);
        logPdet += Math.log(w[i]);
      }
    }
    const rank = activeIdx.length;
    const cov: f64[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (__, j) => {
        let s = 0;
        for (let k = 0; k < d; k++) s += V[i][k] * w[k] * V[j][k];
        return s;
      })
    );

    const invSqrt = activeIdx.map((k) => 1 / Math.sqrt(w[k]));
    const sqrtW = activeIdx.map((k) => Math.sqrt(w[k]));

    return new Covariance(
      cov,
      rank,
      logPdet,
      (x) => {
        if (x.length !== d)
          throw new RangeError(`Covariance.whiten: expected vector of length ${d}`);
        // (V_r^T x) / sqrt(w_r)
        return activeIdx.map((k, r) => {
          let s = 0;
          for (let i = 0; i < d; i++) s += V[i][k] * x[i];
          return s * invSqrt[r];
        });
      },
      (y) => {
        if (y.length === rank) {
          const out = new Array<f64>(d).fill(0);
          for (let i = 0; i < d; i++) {
            let s = 0;
            for (let r = 0; r < rank; r++) s += V[i][activeIdx[r]] * sqrtW[r] * y[r];
            out[i] = s;
          }
          return out;
        }
        if (y.length === d) {
          const out = new Array<f64>(d).fill(0);
          for (let i = 0; i < d; i++) {
            let s = 0;
            for (let k = 0; k < d; k++) s += V[i][k] * Math.sqrt(w[k]) * y[k];
            out[i] = s;
          }
          return out;
        }
        throw new RangeError(`Covariance.colorize: expected vector of length ${rank} or ${d}`);
      }
    );
  }

  /**
   * Construct a {@link Covariance} directly from any symmetric positive-semidefinite matrix.
   */
  static fromMatrix(matrix: readonly (readonly f64[])[]): Covariance {
    const M = copySquareMatrix('Covariance.fromMatrix', matrix);
    const d = M.length;
    for (let i = 0; i < d; i++) {
      for (let j = i + 1; j < d; j++) {
        if (
          Math.abs(M[i][j] - M[j][i]) >
          1e-8 * Math.max(1, Math.abs(M[i][j]), Math.abs(M[j][i]))
        ) {
          throw new RangeError('Covariance.fromMatrix: covariance matrix must be symmetric');
        }
        const avg = 0.5 * (M[i][j] + M[j][i]);
        M[i][j] = avg;
        M[j][i] = avg;
      }
    }
    return Covariance.fromEigendecomposition(jacobiSymmetricEigen(M));
  }
}
