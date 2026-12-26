/**
 * Whittaker-Henderson smoothing with an optional automatic penalty (`whittakerHenderson`),
 * matching `scipy.signal.whittaker_henderson`.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { bracket } from '../../numeric/optimize/line-search.js';
import { minimizeScalar } from '../../numeric/optimizers/minimize-scalar.js';
import type { RealVec } from './filter-transforms.js';

/** Options for {@link whittakerHenderson}. */
export interface WhittakerHendersonOptions {
  /** Penalty strength, a non-negative number, or `'reml'` (default) to estimate it. */
  lamb?: number | 'reml';
  /** Order of the difference penalty (default `2`). */
  order?: number;
  /** Non-negative case weights with the length of the signal; a weight of 0 marks missing data. */
  weights?: RealVec;
}

/** Result of {@link whittakerHenderson}. */
export interface WhittakerHendersonResult {
  /** Smoothed signal. */
  x: number[];
  /** The penalty strength that was used. */
  lamb: number;
}

/** Penalized least-squares fit and `log|W + lambda D'D|`. */
interface Fit {
  x: Float64Array;
  logdet: number;
}

/** Coefficients of the `p`-th order difference: `(-1)^(p-k) C(p, k)`. */
function differenceCoefficients(p: number): number[] {
  let c = [1];
  for (let i = 0; i < p; i++) {
    c = Array.from({ length: c.length + 1 }, (_, k) => (c[k - 1] ?? 0) - (c[k] ?? 0));
  }
  return c;
}

/** Lower band storage of `D'D`: `band[d][j]` is the element in row `j + d` and column `j`. */
function penaltyBand(n: number, p: number): Float64Array[] {
  const c = differenceCoefficients(p);
  const band = Array.from({ length: p + 1 }, () => new Float64Array(n));
  for (let d = 0; d <= p; d++) {
    for (let j = 0; j + d < n; j++) {
      let sum = 0;
      // Row r of D touches columns r .. r + p, with 0 <= r < n - p.
      const from = Math.max(0, j + d - p);
      const to = Math.min(j, n - p - 1);
      for (let r = from; r <= to; r++) sum += c[j - r] * c[j + d - r];
      band[d][j] = sum;
    }
  }
  return band;
}

/** `log` of the product of the nonzero eigenvalues of `D'D`. */
function logdetPenalty(p: number, n: number): number {
  const logBinom = (a: number, b: number): number => {
    let sum = 0;
    for (let i = 1; i <= b; i++) sum += Math.log((a - b + i) / i);
    return sum;
  };
  if (p === 1) return Math.log(n);
  let logdet = logBinom(2 * p, p);
  for (let i = 1; i <= p; i++) logdet += logBinom(n + i - 1, 2 * i - 1) - logBinom(2 * i, i);
  return logdet;
}

/** Weighted least-squares polynomial of degree `p - 1`: the limit for a large penalty. */
function polynomialFit(y: Float64Array, w: Float64Array | undefined, p: number): Float64Array {
  const n = y.length;
  const weight = (i: number): number => (w === undefined ? 1 : w[i]);
  const basis: Float64Array[] = [];
  const x = new Float64Array(n);
  for (let d = 0; d < p; d++) {
    // The next basis vector is t times the last one, made orthogonal (twice) to all others.
    const v = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (2 * i) / (n - 1) - 1;
      v[i] = d === 0 ? 1 : t * basis[d - 1][i];
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const q of basis) {
        let dot = 0;
        for (let i = 0; i < n; i++) dot += weight(i) * q[i] * v[i];
        for (let i = 0; i < n; i++) v[i] -= dot * q[i];
      }
    }
    let norm = 0;
    for (let i = 0; i < n; i++) norm += weight(i) * v[i] * v[i];
    if (!(norm > 1e-24)) {
      throw new RangeError('whittakerHenderson: too few points with a positive weight');
    }
    const inv = 1 / Math.sqrt(norm);
    for (let i = 0; i < n; i++) v[i] *= inv;
    basis.push(v);
  }
  for (const q of basis) {
    let dot = 0;
    for (let i = 0; i < n; i++) dot += weight(i) * q[i] * y[i];
    for (let i = 0; i < n; i++) x[i] += dot * q[i];
  }
  return x;
}

/** Solve `(W + lambda D'D) x = W y` with a banded LDL' factorization. */
function solvePenalized(
  y: Float64Array,
  w: Float64Array | undefined,
  lambda: number,
  penalty: readonly Float64Array[]
): Fit {
  const n = y.length;
  const p = penalty.length - 1;
  const limit = (): Fit => ({
    x: polynomialFit(y, w, p),
    logdet: (n - p) * Math.log(lambda) + logdetPenalty(p, n),
  });
  // The matrix keeps at least four bits of W, as in SciPy; above that the limit is exact.
  let resolvable = w === undefined ? lambda * Number.EPSILON <= 8 : false;
  if (w !== undefined) {
    for (let i = 0; i < n; i++) {
      const diag = lambda * penalty[0][i];
      if (diag !== diag + w[i] * 8) resolvable = true;
    }
  }
  if (!resolvable) return limit();

  const L = penalty.map((band) => band.map((v) => v * lambda));
  for (let i = 0; i < n; i++) L[0][i] += w === undefined ? 1 : w[i];
  let logdet = 0;
  const x = y.map((v, i) => (w === undefined ? v : v * w[i]));
  for (let j = 0; j < n; j++) {
    const d = L[0][j];
    if (!(d > 0)) return limit();
    logdet += Math.log(d);
    for (let r = 1; r <= p && j + r < n; r++) {
      const l = L[r][j] / d;
      for (let s = r; s <= p && j + s < n; s++) L[s - r][j + r] -= l * L[s][j];
      x[j + r] -= l * x[j];
    }
  }
  for (let j = n - 1; j >= 0; j--) {
    let sum = x[j];
    for (let r = 1; r <= p && j + r < n; r++) sum -= L[r][j] * x[j + r];
    x[j] = sum / L[0][j];
  }
  return { x, logdet };
}

/** Restricted log-likelihood of the penalty (Biessy, eq. 12) at the best noise variance. */
function restrictedLikelihood(
  y: Float64Array,
  w: Float64Array | undefined,
  lambda: number,
  penalty: readonly Float64Array[]
): number {
  const n = y.length;
  const p = penalty.length - 1;
  const { x, logdet } = solvePenalized(y, w, lambda, penalty);
  // A zero weight is a missing observation, which gives no degree of freedom to the variance.
  let dof = -p;
  let r2 = 0;
  for (let i = 0; i < n; i++) {
    const weight = w === undefined ? 1 : w[i];
    if (weight > 0) dof++;
    r2 += weight * (y[i] - x[i]) ** 2;
  }
  const c = differenceCoefficients(p);
  let rough = 0;
  for (let i = 0; i + p < n; i++) {
    let diff = 0;
    for (let k = 0; k <= p; k++) diff += c[k] * x[i + k];
    rough += diff * diff;
  }
  r2 += lambda * rough;
  return (
    -0.5 *
    (dof * (1 + Math.log(r2 / dof)) - (n - p) * Math.log(lambda) - logdetPenalty(p, n) + logdet)
  );
}

/**
 * Whittaker-Henderson smoothing of a 1-D signal, matching
 * `scipy.signal.whittaker_henderson(signal, lamb='reml', order=2, weights=None)`.
 *
 * The result minimizes `sum w_i (y_i - x_i)^2 + lamb sum (Delta^order x)_i^2`. A larger `lamb`
 * gives a smoother result; the limit is the least-squares polynomial of degree `order - 1`.
 * `lamb: 'reml'` takes the value that maximizes the restricted likelihood. With `weights`, this
 * limit is the fit that minimizes `sum w_i r_i^2`.
 *
 * Two results differ from SciPy 1.18.1 on purpose. In the limit SciPy weights the squared
 * residuals with `w_i^2`. For `'reml'` it counts zero weights as observations; its likelihood
 * then has no maximum and `lamb` tends to 0.
 *
 * @param signal - Signal with at least `order + 1` samples
 * @param opts - `{ lamb?, order?, weights? }`
 * @returns `{ x, lamb }`
 * @example
 * whittakerHenderson([1, 3, 2, 4], { lamb: 1e12 }).x; // the line 1.3, 2.1, 2.9, 3.7
 */
export function whittakerHenderson(
  signal: RealVec,
  opts: WhittakerHendersonOptions = {}
): WhittakerHendersonResult {
  const fn = 'whittakerHenderson';
  const y = Float64Array.from(numberVector(fn, signal));
  const n = y.length;
  const order = opts.order ?? 2;
  if (typeof order !== 'number') {
    throw new TypeError(`${fn}: order must be a number (got ${typeof order})`);
  }
  if (!Number.isInteger(order) || order < 1) {
    throw new RangeError(`${fn}: order must be a positive integer (got ${order})`);
  }
  if (n < order + 1) {
    throw new RangeError(`${fn}: the signal must have at least ${order + 1} samples (got ${n})`);
  }
  assertAllocSize(fn, [n, order + 1]);
  let w: Float64Array | undefined;
  if (opts.weights === undefined) {
    if (!y.every(Number.isFinite)) throw new RangeError(`${fn}: the signal must be finite`);
  } else {
    w = Float64Array.from(numberVector(fn, opts.weights));
    if (w.length !== n) {
      throw new RangeError(`${fn}: weights must have the length of the signal (${n})`);
    }
    if (!w.every((v) => Number.isFinite(v) && v >= 0)) {
      throw new RangeError(`${fn}: weights must be finite and non-negative`);
    }
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(y[i])) continue;
      if (w[i] !== 0) {
        throw new RangeError(`${fn}: weights must be zero where the signal is not finite`);
      }
      y[i] = 0;
    }
    // The automatic penalty also needs a degree of freedom for the noise variance.
    const needed = opts.lamb === undefined || opts.lamb === 'reml' ? order + 1 : order;
    if (w.reduce((count, v) => count + (v > 0 ? 1 : 0), 0) < needed) {
      throw new RangeError(`${fn}: at least ${needed} weights must be positive`);
    }
  }

  const penalty = penaltyBand(n, order);
  const lamb = opts.lamb ?? 'reml';
  let lambda: number;
  if (lamb === 'reml') {
    const cost = (logLambda: number): number =>
      -restrictedLikelihood(y, w, Math.exp(logLambda), penalty);
    const { xa, xc } = bracket(cost, -10, 10);
    lambda = Math.exp(minimizeScalar(cost, { bracket: [xa, xc], tol: 1e-10, maxIter: 500 }).x);
  } else {
    if (typeof lamb !== 'number') {
      throw new TypeError(`${fn}: lamb must be 'reml' or a number (got ${String(lamb)})`);
    }
    if (!Number.isFinite(lamb) || lamb < 0) {
      throw new RangeError(`${fn}: lamb must be a non-negative finite number (got ${lamb})`);
    }
    lambda = lamb;
  }
  const x = lambda === 0 ? y : solvePenalized(y, w, lambda, penalty).x;
  return { x: Array.from(x), lamb: lambda };
}
