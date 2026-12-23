import { Complex } from '@danielsimonjr/mathts-core';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type SampleWithRng } from '../families/types.js';
import { _noIgnoredOptions } from '../families/arguments.js';
import { _resolveUniformRng } from '../families/sampling.js';
import { integerArg, positiveArg } from '../families/extended-families/law-helpers.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { haarOrthogonal, haarSymplectic, haarUnitary, transposeTimes } from './haar-matrices.js';

const PI = Math.PI;
/** Largest matrix order: one draw costs `O(n^3)`. */
const MAX_ORDER = 2000;

/** A distribution on square matrices whose entries have the type `T`. */
export interface MatrixDistribution<T> {
  /** Number of rows and columns of a draw. */
  readonly shape: readonly [number, number];
  /** One draw (an array of rows), or `count` draws, with a uniform source or a `Generator`. */
  sampleWith: { (rng: SampleWithRng): T[][]; (rng: SampleWithRng, count: number): T[][][] };
}

/** An ensemble of orthogonal or unitary matrices. */
export interface CircularMatrixDistribution<T> extends MatrixDistribution<T> {
  /**
   * Log density of the eigenvalue angles as an unordered set: `n` angles in `[0, 2 pi)`, or in
   * `[0, pi]` for the quaternion ensemble, whose eigenvalues are the pairs `exp(+-i angle)`. For
   * the symplectic ensemble each angle stands for a double eigenvalue.
   */
  eigenangleLogDensity: (angles: ArrayLike<number>) => number;
}

/** A Gaussian ensemble of self-adjoint matrices. */
export interface GaussianMatrixDistribution<T> extends MatrixDistribution<T> {
  /** Scale parameter. */
  readonly sigma: number;
  /** Dyson index: 1 (orthogonal), 2 (unitary) or 4 (symplectic). */
  readonly beta: 1 | 2 | 4;
  /** Log density of a matrix with respect to its independent real entries. */
  logpdf: (matrix: readonly (readonly T[])[]) => number;
  /** Density of a matrix with respect to its independent real entries. */
  pdf: (matrix: readonly (readonly T[])[]) => number;
  /** Log density of the `n` distinct eigenvalues as an unordered set. */
  eigenvalueLogDensity: (eigenvalues: ArrayLike<number>) => number;
}

/** Build `sampleWith` from one draw. */
function matrixSampler<T>(
  fn: string,
  draw: (uniform: () => number) => T[][]
): MatrixDistribution<T>['sampleWith'] {
  function sampleWith(rng: SampleWithRng): T[][];
  function sampleWith(rng: SampleWithRng, count: number): T[][][];
  function sampleWith(rng: SampleWithRng, count?: number): T[][] | T[][][] {
    const uniform = _resolveUniformRng(rng);
    if (count === undefined) return draw(uniform);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`${fn}: count must be a non-negative integer`);
    }
    return Array.from({ length: count }, () => draw(uniform));
  }
  return sampleWith;
}

/** Read `n` numbers. */
function spectrum(fn: string, values: ArrayLike<number>, n: number): number[] {
  const list = Array.from(values);
  if (list.length !== n) throw new RangeError(`${fn}: expected ${n} values`);
  if (list.some((v) => typeof v !== 'number')) throw new TypeError(`${fn}: expected numbers`);
  return list;
}

/** `sum_{j < k} log |f(x_j) - f(x_k)|`-like sum over pairs. */
function pairSum(values: readonly number[], term: (a: number, b: number) => number): number {
  let sum = 0;
  for (let j = 0; j < values.length; j++) {
    for (let k = j + 1; k < values.length; k++) sum += term(values[j], values[k]);
  }
  return sum;
}

/** Dyson's density of the eigenvalue angles of the circular ensemble with the index `beta`. */
function dysonDensity(fn: string, n: number, beta: 1 | 2 | 4): (a: ArrayLike<number>) => number {
  const logNorm = n * _lgamma(1 + beta / 2) - _lgamma(1 + (beta * n) / 2) - n * Math.log(2 * PI);
  return (angles) => {
    const list = spectrum(fn, angles, n);
    if (list.some((t) => t < 0 || t >= 2 * PI)) return -Infinity;
    return logNorm + beta * pairSum(list, (s, t) => Math.log(2 * Math.abs(Math.sin((s - t) / 2))));
  };
}

/**
 * Create the circular unitary ensemble (CUE): the Haar measure on the unitary matrices of order `n`.
 *
 * Wolfram: `CircularUnitaryMatrixDistribution[n]`.
 *
 * @param n - Matrix order, a positive integer
 * @returns A {@link CircularMatrixDistribution} on complex matrices
 *
 * @example
 * ```ts
 * circularUnitaryMatrixDist(3).sampleWith(Math.random); // a 3 x 3 unitary matrix
 * ```
 */
export function circularUnitaryMatrixDist(n: number): CircularMatrixDistribution<Complex> {
  const fn = 'circularUnitaryMatrixDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER);
  return {
    shape: [n, n],
    sampleWith: matrixSampler(fn, (rng) => haarUnitary(n, rng)),
    eigenangleLogDensity: dysonDensity(fn, n, 2),
  };
}

/**
 * Create the circular orthogonal ensemble (COE): the law of `U^T U` for a Haar-distributed unitary
 * `U`. A draw is symmetric and unitary, and in general not orthogonal.
 *
 * Wolfram: `CircularOrthogonalMatrixDistribution[n]`. The Haar measure on the orthogonal matrices is
 * {@link circularRealMatrixDist}.
 *
 * @param n - Matrix order, a positive integer
 * @returns A {@link CircularMatrixDistribution} on complex matrices
 *
 * @example
 * ```ts
 * circularOrthogonalMatrixDist(3).sampleWith(Math.random); // symmetric and unitary
 * ```
 */
export function circularOrthogonalMatrixDist(n: number): CircularMatrixDistribution<Complex> {
  const fn = 'circularOrthogonalMatrixDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER);
  return {
    shape: [n, n],
    sampleWith: matrixSampler(fn, (rng) => {
      const u = haarUnitary(n, rng);
      return transposeTimes(u, u);
    }),
    eigenangleLogDensity: dysonDensity(fn, n, 1),
  };
}

/** `J^T U J` for `J = [[0, -I], [I, 0]]`: with the transpose it is the quaternion dual. */
function rotateBlocks(u: readonly (readonly Complex[])[]): Complex[][] {
  const n = u.length / 2;
  const sign = (i: number): number => (i < n ? 1 : -1);
  return u.map((_, i) =>
    u.map((_unused, j) => {
      const z = u[(i + n) % (2 * n)][(j + n) % (2 * n)];
      const s = sign(i) * sign(j);
      return new Complex(s * z.re, s * z.im);
    })
  );
}

/**
 * Create the circular symplectic ensemble (CSE): the law of `U^R U` for a Haar-distributed unitary
 * `U` of order `2n`, where `U^R = J^T U^T J` is the quaternion dual with `J = [[0, -I], [I, 0]]`. A
 * draw `S` is unitary and self-dual (`S^R = S`), so each eigenvalue is double; it is in general not
 * symplectic.
 *
 * Wolfram: `CircularSymplecticMatrixDistribution[n]`. The Haar measure on the symplectic unitary
 * matrices is {@link circularQuaternionMatrixDist}.
 *
 * @param n - Half of the matrix order, a positive integer
 * @returns A {@link CircularMatrixDistribution} on complex `2n x 2n` matrices
 *
 * @example
 * ```ts
 * circularSymplecticMatrixDist(2).shape; // [4, 4]
 * ```
 */
export function circularSymplecticMatrixDist(n: number): CircularMatrixDistribution<Complex> {
  const fn = 'circularSymplecticMatrixDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER / 2);
  return {
    shape: [2 * n, 2 * n],
    sampleWith: matrixSampler(fn, (rng) => {
      const u = haarUnitary(2 * n, rng);
      // J^T U^T J = (J^T U J)^T, because J^T = -J.
      return transposeTimes(rotateBlocks(u), u);
    }),
    eigenangleLogDensity: dysonDensity(fn, n, 4),
  };
}

/**
 * Create the circular real ensemble (CRE): the Haar measure on the orthogonal matrices of order
 * `n`. The determinant is 1 or -1 with equal probability.
 *
 * Wolfram: `CircularRealMatrixDistribution[n]`. The law of the eigenvalues depends on the
 * determinant, so the object has no eigenvalue density.
 *
 * @param n - Matrix order, a positive integer
 * @returns A {@link MatrixDistribution} on real matrices
 *
 * @example
 * ```ts
 * circularRealMatrixDist(1).sampleWith(() => 0.3); // [[1]] or [[-1]]
 * ```
 */
export function circularRealMatrixDist(n: number): MatrixDistribution<number> {
  const fn = 'circularRealMatrixDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER);
  return { shape: [n, n], sampleWith: matrixSampler(fn, (rng) => haarOrthogonal(n, rng)) };
}

/**
 * Create the circular quaternion ensemble (CQE): the Haar measure on the unitary matrices `U` of
 * order `2n` that keep the symplectic form, `U^T J U = J` with `J = [[0, -I], [I, 0]]`.
 *
 * Wolfram: `CircularQuaternionMatrixDistribution[n]`.
 *
 * @param n - Half of the matrix order, a positive integer
 * @returns A {@link CircularMatrixDistribution} on complex `2n x 2n` matrices
 *
 * @example
 * ```ts
 * circularQuaternionMatrixDist(2).shape; // [4, 4]
 * ```
 */
export function circularQuaternionMatrixDist(n: number): CircularMatrixDistribution<Complex> {
  const fn = 'circularQuaternionMatrixDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER / 2);
  // Weyl's integration formula for USp(2n).
  const logNorm = n * n * Math.LN2 - _lgamma(n + 1) - n * Math.log(PI);
  return {
    shape: [2 * n, 2 * n],
    sampleWith: matrixSampler(fn, (rng) => haarSymplectic(n, rng)),
    eigenangleLogDensity: (angles) => {
      const list = spectrum(fn, angles, n);
      if (list.some((t) => t < 0 || t > PI)) return -Infinity;
      const gaps = pairSum(list, (s, t) =>
        Math.log(2 * Math.abs(Math.sin((s - t) / 2) * Math.sin((s + t) / 2)))
      );
      return logNorm + 2 * gaps + 2 * list.reduce((acc, t) => acc + Math.log(Math.sin(t)), 0);
    },
  };
}

/**
 * Log density of the eigenvalues of a Gaussian ensemble whose matrix density is proportional to
 * `exp(-beta tr(H^2) / (4 sigma^2))`; the constant is Mehta's integral.
 */
function gaussianSpectrum(
  fn: string,
  n: number,
  sigma: number,
  beta: 1 | 2 | 4
): (eigenvalues: ArrayLike<number>) => number {
  const rate = beta / (2 * sigma * sigma);
  let logNorm = (n / 2 + (beta * n * (n - 1)) / 4) * Math.log(rate) - (n / 2) * Math.log(2 * PI);
  for (let j = 1; j <= n; j++) {
    logNorm += _lgamma(1 + beta / 2) - _lgamma(1 + (j * beta) / 2);
  }
  return (eigenvalues) => {
    const list = spectrum(fn, eigenvalues, n);
    const squares = list.reduce((acc, v) => acc + v * v, 0);
    return (
      logNorm - (rate / 2) * squares + beta * pairSum(list, (a, b) => Math.log(Math.abs(a - b)))
    );
  };
}

/** Sum of the log densities of independent normal numbers with the mean 0. */
function normalLogDensity(squares: number, count: number, variance: number): number {
  return -squares / (2 * variance) - (count / 2) * Math.log(2 * PI * variance);
}

/** Check the order of a matrix. */
function squareArg<T>(fn: string, matrix: readonly (readonly T[])[], size: number): void {
  if (!Array.isArray(matrix) || matrix.length !== size || matrix.some((r) => r.length !== size)) {
    throw new RangeError(`${fn}: expected a ${size} x ${size} matrix`);
  }
}

const near = (a: number, b: number, size: number): boolean => Math.abs(a - b) <= 1e-10 * size;

/**
 * Create the Gaussian orthogonal ensemble (GOE): real symmetric matrices with independent normal
 * entries, with the variance `sigma^2` off the diagonal and `2 sigma^2` on it. The density is
 * proportional to `exp(-tr(H^2) / (4 sigma^2))`.
 *
 * Wolfram: `GaussianOrthogonalMatrixDistribution[sigma, n]`; `sigma` is optional there and comes
 * second here.
 *
 * @param n - Matrix order, a positive integer
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link GaussianMatrixDistribution} on real matrices
 *
 * @example
 * ```ts
 * gaussianOrthogonalMatrixDist(1).pdf([[0]]); // 0.28209479177387814
 * ```
 */
export function gaussianOrthogonalMatrixDist(
  n: number,
  sigma: number = 1
): GaussianMatrixDistribution<number> {
  const fn = 'gaussianOrthogonalMatrixDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER);
  sigma = positiveArg(fn, 'sigma', sigma);
  const logpdf = (h: readonly (readonly number[])[]): number => {
    squareArg(fn, h, n);
    let diagonal = 0;
    let upper = 0;
    for (let i = 0; i < n; i++) {
      diagonal += h[i][i] ** 2;
      for (let j = i + 1; j < n; j++) {
        if (!near(h[i][j], h[j][i], Math.abs(h[i][j]) + Math.abs(h[j][i]))) return -Infinity;
        upper += h[i][j] ** 2;
      }
    }
    return (
      normalLogDensity(diagonal, n, 2 * sigma * sigma) +
      normalLogDensity(upper, (n * (n - 1)) / 2, sigma * sigma)
    );
  };
  return {
    shape: [n, n],
    sigma,
    beta: 1,
    logpdf,
    pdf: (h) => Math.exp(logpdf(h)),
    eigenvalueLogDensity: gaussianSpectrum(fn, n, sigma, 1),
    sampleWith: matrixSampler(fn, (rng) => {
      const h = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i++) {
        h[i][i] = Math.SQRT2 * sigma * normalSampleRng(rng);
        for (let j = i + 1; j < n; j++) h[i][j] = h[j][i] = sigma * normalSampleRng(rng);
      }
      return h;
    }),
  };
}

/** `true` when `H` is Hermitian to rounding error. */
function isHermitian(h: readonly (readonly Complex[])[]): boolean {
  return h.every((row, i) =>
    row.every((z, j) => {
      const w = h[j][i];
      const size = Math.abs(z.re) + Math.abs(z.im) + Math.abs(w.re) + Math.abs(w.im);
      return near(z.re, w.re, size) && near(z.im, -w.im, size);
    })
  );
}

/**
 * Create the Gaussian unitary ensemble (GUE): complex Hermitian matrices with independent normal
 * entries. The real and the imaginary part of an entry off the diagonal have the variance
 * `sigma^2 / 2` each, and an entry on the diagonal has the variance `sigma^2`. The density is
 * proportional to `exp(-tr(H^2) / (2 sigma^2))`.
 *
 * Wolfram: `GaussianUnitaryMatrixDistribution[sigma, n]`; `sigma` is optional there and comes second
 * here.
 *
 * @param n - Matrix order, a positive integer
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link GaussianMatrixDistribution} on complex matrices
 *
 * @example
 * ```ts
 * gaussianUnitaryMatrixDist(1).eigenvalueLogDensity([0]); // -0.9189385332...
 * ```
 */
export function gaussianUnitaryMatrixDist(
  n: number,
  sigma: number = 1
): GaussianMatrixDistribution<Complex> {
  const fn = 'gaussianUnitaryMatrixDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER);
  sigma = positiveArg(fn, 'sigma', sigma);
  const logpdf = (h: readonly (readonly Complex[])[]): number => {
    squareArg(fn, h, n);
    if (!isHermitian(h)) return -Infinity;
    let diagonal = 0;
    let upper = 0;
    for (let i = 0; i < n; i++) {
      diagonal += h[i][i].re ** 2;
      for (let j = i + 1; j < n; j++) upper += h[i][j].re ** 2 + h[i][j].im ** 2;
    }
    return (
      normalLogDensity(diagonal, n, sigma * sigma) +
      normalLogDensity(upper, n * (n - 1), (sigma * sigma) / 2)
    );
  };
  const part = sigma / Math.SQRT2;
  return {
    shape: [n, n],
    sigma,
    beta: 2,
    logpdf,
    pdf: (h) => Math.exp(logpdf(h)),
    eigenvalueLogDensity: gaussianSpectrum(fn, n, sigma, 2),
    sampleWith: matrixSampler(fn, (rng) => {
      const h = Array.from({ length: n }, () => new Array<Complex>(n));
      for (let i = 0; i < n; i++) {
        h[i][i] = new Complex(sigma * normalSampleRng(rng), 0);
        for (let j = i + 1; j < n; j++) {
          const [re, im] = [part * normalSampleRng(rng), part * normalSampleRng(rng)];
          h[i][j] = new Complex(re, im);
          h[j][i] = new Complex(re, -im);
        }
      }
      return h;
    }),
  };
}

/**
 * Create the Gaussian symplectic ensemble (GSE): self-adjoint quaternion matrices of order `n` with
 * independent normal entries, as complex Hermitian matrices `[[A, B], [-conj(B), conj(A)]]` of order
 * `2n`. Each of the four parts of a quaternion off the diagonal has the variance `sigma^2 / 4`, and
 * an entry on the diagonal is real with the variance `sigma^2 / 2`. The density is proportional to
 * `exp(-tr(H^2) / (2 sigma^2))` for the complex form (`exp(-tr(H^2) / sigma^2)` for the quaternion
 * form), and every eigenvalue is double.
 *
 * Wolfram: `GaussianSymplecticMatrixDistribution[sigma, n]`; `sigma` is optional there and comes
 * second here.
 *
 * @param n - Order of the quaternion matrix, a positive integer
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link GaussianMatrixDistribution} on complex `2n x 2n` matrices
 *
 * @example
 * ```ts
 * gaussianSymplecticMatrixDist(2).shape; // [4, 4]
 * ```
 */
export function gaussianSymplecticMatrixDist(
  n: number,
  sigma: number = 1
): GaussianMatrixDistribution<Complex> {
  const fn = 'gaussianSymplecticMatrixDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = integerArg(fn, 'n', n, 1, MAX_ORDER / 2);
  sigma = positiveArg(fn, 'sigma', sigma);
  const logpdf = (h: readonly (readonly Complex[])[]): number => {
    squareArg(fn, h, 2 * n);
    if (!isHermitian(h)) return -Infinity;
    let diagonal = 0;
    let upper = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const [a, b, c, d] = [h[i][j], h[i][j + n], h[i + n][j], h[i + n][j + n]];
        const size =
          Math.abs(a.re) + Math.abs(a.im) + Math.abs(b.re) + Math.abs(b.im) + Number.MIN_VALUE;
        const dual =
          near(d.re, a.re, size) &&
          near(d.im, -a.im, size) &&
          near(c.re, -b.re, size) &&
          near(c.im, b.im, size);
        if (!dual) return -Infinity;
        if (i === j) diagonal += a.re ** 2;
        else if (j > i) upper += a.re ** 2 + a.im ** 2 + b.re ** 2 + b.im ** 2;
      }
    }
    return (
      normalLogDensity(diagonal, n, (sigma * sigma) / 2) +
      normalLogDensity(upper, 2 * n * (n - 1), (sigma * sigma) / 4)
    );
  };
  const part = sigma / 2;
  return {
    shape: [2 * n, 2 * n],
    sigma,
    beta: 4,
    logpdf,
    pdf: (h) => Math.exp(logpdf(h)),
    eigenvalueLogDensity: gaussianSpectrum(fn, n, sigma, 4),
    sampleWith: matrixSampler(fn, (rng) => {
      const h = Array.from({ length: 2 * n }, () => new Array<Complex>(2 * n));
      // The quaternion a + b j has the block [[a, b], [-conj(b), conj(a)]].
      const place = (
        i: number,
        j: number,
        ar: number,
        ai: number,
        br: number,
        bi: number
      ): void => {
        h[i][j] = new Complex(ar, ai);
        h[i][j + n] = new Complex(br, bi);
        h[i + n][j] = new Complex(-br, bi);
        h[i + n][j + n] = new Complex(ar, -ai);
      };
      for (let i = 0; i < n; i++) {
        place(i, i, (sigma / Math.SQRT2) * normalSampleRng(rng), 0, 0, 0);
        for (let j = i + 1; j < n; j++) {
          const [ar, ai, br, bi] = Array.from({ length: 4 }, () => part * normalSampleRng(rng));
          place(i, j, ar, ai, br, bi);
          // The conjugate quaternion is conj(a) - b j.
          place(j, i, ar, -ai, -br, -bi);
        }
      }
      return h;
    }),
  };
}
