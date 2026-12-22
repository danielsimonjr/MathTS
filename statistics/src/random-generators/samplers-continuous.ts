/**
 * Continuous univariate and multivariate distribution samplers driven by {@link BitGenerator},
 * following NumPy 2.5.5 conventions (`distributions.c`).
 *
 * Reuses `@danielsimonjr/mathts-matrix` (`cholesky`, `eig`) for multivariate normal factorization
 * with zero duplicated linear algebra.
 */

import { cholesky } from '@danielsimonjr/mathts-matrix/internal';
import { eig } from '@danielsimonjr/mathts-matrix';
import { type BitGenerator } from './bit-generator.js';
import { standardGammaScalar, zigguratExponential, zigguratNormal } from './ziggurat.js';
import { samplePoisson } from './samplers-discrete.js';
import { type MultivariateNormalGenOptions } from './types.js';

const TWO_PI = 2 * Math.PI;

/** Draw one `Beta(a, b)` variate (`a > 0`, `b > 0`) using Johnk's method for `a, b <= 1` and Gamma ratio otherwise. */
export function sampleBeta(bg: BitGenerator, a: number, b: number): number {
  if (a <= 1 && b <= 1) {
    for (;;) {
      const u = bg.nextDouble();
      const v = bg.nextDouble();
      const x = Math.pow(u, 1 / a);
      const y = Math.pow(v, 1 / b);
      if (x + y <= 1) {
        if (x + y > 0) {
          return x / (x + y);
        }
        // Log-space fallback when x and y underflow to 0 for very small a, b
        const logX = Math.log(u) / a;
        const logY = Math.log(v) / b;
        const logM = logX > logY ? logX : logY;
        const lx = logX - logM;
        const ly = logY - logM;
        return Math.exp(lx - Math.log(Math.exp(lx) + Math.exp(ly)));
      }
    }
  }
  const ga = standardGammaScalar(bg, a);
  const gb = standardGammaScalar(bg, b);
  return ga / (ga + gb);
}

/** Draw one `Chi-square(df)` variate (`df > 0`, integer or fractional). */
export function sampleChisquare(bg: BitGenerator, df: number): number {
  return 2 * standardGammaScalar(bg, df / 2);
}

/** Draw one `F(dfnum, dfden)` variate (`dfnum > 0`, `dfden > 0`). */
export function sampleF(bg: BitGenerator, dfnum: number, dfden: number): number {
  const num = sampleChisquare(bg, dfnum) * dfden;
  const den = sampleChisquare(bg, dfden) * dfnum;
  return num / den;
}

/** Draw one right-skewed `Gumbel(loc, scale)` variate (`scale >= 0`). */
export function sampleGumbel(bg: BitGenerator, loc: number, scale: number): number {
  if (scale === 0) return loc;
  let e = zigguratExponential(bg);
  while (e <= 0) {
    e = zigguratExponential(bg);
  }
  return loc - scale * Math.log(e);
}

/** Draw one `Laplace(loc, scale)` variate (`scale >= 0`). */
export function sampleLaplace(bg: BitGenerator, loc: number, scale: number): number {
  if (scale === 0) return loc;
  for (;;) {
    const u = bg.nextDouble();
    if (u >= 0.5) {
      if (u < 1) return loc - scale * Math.log(2 - 2 * u);
    } else if (u > 0) {
      return loc + scale * Math.log(2 * u);
    }
  }
}

/** Draw one `Logistic(loc, scale)` variate (`scale >= 0`). */
export function sampleLogistic(bg: BitGenerator, loc: number, scale: number): number {
  if (scale === 0) return loc;
  for (;;) {
    const u = bg.nextDouble();
    if (u > 0 && u < 1) {
      return loc + scale * Math.log(u / (1 - u));
    }
  }
}

/** Draw one `Lognormal(mean, sigma)` variate (`sigma >= 0`). */
export function sampleLognormal(bg: BitGenerator, mean: number, sigma: number): number {
  if (sigma === 0) return Math.exp(mean);
  return Math.exp(mean + sigma * zigguratNormal(bg));
}

/**
 * Draw one `NoncentralChiSquare(df, nonc)` variate (`df > 0`, `nonc >= 0`),
 * matching NumPy's exact decomposition for both `df > 1` and `df <= 1`.
 */
export function sampleNoncentralChisquare(bg: BitGenerator, df: number, nonc: number): number {
  if (nonc === 0) {
    return sampleChisquare(bg, df);
  }
  if (df > 1) {
    const chi2 = sampleChisquare(bg, df - 1);
    const n = zigguratNormal(bg) + Math.sqrt(nonc);
    return chi2 + n * n;
  }
  const i = samplePoisson(bg, nonc / 2);
  return sampleChisquare(bg, df + 2 * i);
}

/** Draw one `NoncentralF(dfnum, dfden, nonc)` variate (`dfnum > 0`, `dfden > 0`, `nonc >= 0`). */
export function sampleNoncentralF(
  bg: BitGenerator,
  dfnum: number,
  dfden: number,
  nonc: number
): number {
  const t = sampleNoncentralChisquare(bg, dfnum, nonc) * dfden;
  return t / (sampleChisquare(bg, dfden) * dfnum);
}

/**
 * Draw one NumPy `Pareto(a)` variate (`a > 0`) — Pareto Type II / Lomax form
 * with support `[0, Inf)` (`X = exp(Exp(1) / a) - 1`, shifted by `-1` relative to MathTS `paretoDist(a, 1)`).
 */
export function samplePareto(bg: BitGenerator, a: number): number {
  return Math.expm1(zigguratExponential(bg) / a);
}

/** Draw one `Power(a)` variate on `[0, 1]` with density `a * x^(a - 1)` (`a > 0`). */
export function samplePower(bg: BitGenerator, a: number): number {
  return Math.pow(-Math.expm1(-zigguratExponential(bg)), 1 / a);
}

/** Draw one `Rayleigh(scale)` variate (`scale >= 0`). */
export function sampleRayleigh(bg: BitGenerator, scale: number): number {
  if (scale === 0) return 0;
  return scale * Math.sqrt(2 * zigguratExponential(bg));
}

/** Draw one `StandardCauchy()` variate via the ratio of two independent standard normals. */
export function sampleStandardCauchy(bg: BitGenerator): number {
  for (;;) {
    const a = zigguratNormal(bg);
    const b = zigguratNormal(bg);
    if (b !== 0) return a / b;
  }
}

/** Draw one `StandardT(df)` variate (`df > 0`). */
export function sampleStandardT(bg: BitGenerator, df: number): number {
  const num = zigguratNormal(bg);
  const den = sampleChisquare(bg, df);
  return num / Math.sqrt(den / df);
}

/** Draw one `Triangular(left, mode, right)` variate (`left <= mode <= right`, `left < right`). */
export function sampleTriangular(
  bg: BitGenerator,
  left: number,
  mode: number,
  right: number
): number {
  const base = right - left;
  const leftbase = mode - left;
  const ratio = leftbase / base;
  const leftprod = leftbase * base;
  const rightprod = (right - mode) * base;
  const u = bg.nextDouble();
  if (u <= ratio) {
    return left + Math.sqrt(u * leftprod);
  }
  return right - Math.sqrt((1 - u) * rightprod);
}

/** Wrap an angle into `[-pi, pi]`. */
function wrapAnglePi(theta: number): number {
  let r = (theta + Math.PI) % TWO_PI;
  if (r < 0) r += TWO_PI;
  return r - Math.PI;
}

/**
 * Draw one `VonMises(mu, kappa)` variate on `[-pi, pi]` (`kappa >= 0`),
 * using Best & Fisher (1979) with NumPy's small- and large-kappa branches.
 */
export function sampleVonmises(bg: BitGenerator, mu: number, kappa: number): number {
  if (kappa < 1e-8) {
    return Math.PI * (2 * bg.nextDouble() - 1);
  }
  if (kappa >= 1e6) {
    // High-concentration normal limit (prevents catastrophic cancellation in Best-Fisher)
    return wrapAnglePi(mu + zigguratNormal(bg) / Math.sqrt(kappa));
  }
  // Best & Fisher (1979): a = 1 + sqrt(1 + 4k^2), b = (a - sqrt(2a)) / (2k), r = (1 + b^2) / (2b)
  // For very small kappa < 1e-5, use the asymptotic expansion r = 1/kappa + kappa/4 to avoid cancellation.
  let r: number;
  if (kappa < 1e-5) {
    r = 1 / kappa + 0.25 * kappa;
  } else {
    const a = 1 + Math.sqrt(1 + 4 * kappa * kappa);
    const b = (a - Math.sqrt(2 * a)) / (2 * kappa);
    r = (1 + b * b) / (2 * b);
  }
  let f = 0;
  for (;;) {
    const u1 = bg.nextDouble();
    const z = Math.cos(Math.PI * u1);
    f = (1 + r * z) / (r + z);
    const c = kappa * (r - f);
    const u2 = bg.nextDouble();
    if (u2 < c * (2 - c) || u2 <= c * Math.exp(1 - c)) {
      break;
    }
  }
  const u3 = bg.nextDouble();
  const clamped = Math.max(-1, Math.min(1, f));
  const delta = Math.acos(clamped);
  const result = u3 > 0.5 ? mu + delta : mu - delta;
  return wrapAnglePi(result);
}

/**
 * Draw one `Wald(mean, scale)` (inverse Gaussian) variate (`mean > 0`, `scale > 0`)
 * via Michael, Schucany & Haas (1976).
 */
export function sampleWald(bg: BitGenerator, mean: number, scale: number): number {
  const mu2l = mean / (2 * scale);
  const z = zigguratNormal(bg);
  const y = z * z;
  const x = mean + mu2l * (mean * y - Math.sqrt(4 * scale * mean * y + mean * mean * y * y));
  const u = bg.nextDouble();
  if (u <= mean / (mean + x)) {
    return x;
  }
  return (mean * mean) / x;
}

/** Draw one 1-parameter NumPy `Weibull(a)` variate (`a >= 0`). */
export function sampleWeibull(bg: BitGenerator, a: number): number {
  if (a === 0) return 0;
  return Math.pow(zigguratExponential(bg), 1 / a);
}

/** Draw one vector on the simplex from `Dirichlet(alpha)` (handles small `alpha` underflow). */
export function sampleDirichlet(bg: BitGenerator, alpha: readonly number[]): number[] {
  const k = alpha.length;
  const out = new Array<number>(k);
  let total = 0;
  for (let i = 0; i < k; i++) {
    const g = standardGammaScalar(bg, alpha[i]);
    out[i] = g;
    total += g;
  }
  if (total > 0) {
    for (let i = 0; i < k; i++) {
      out[i] /= total;
    }
    return out;
  }
  // Log-space fallback when all alpha_i are tiny and standardGamma underflows to 0
  const logG = new Array<number>(k);
  let maxLog = -Infinity;
  for (let i = 0; i < k; i++) {
    const a = alpha[i];
    let u = bg.nextDouble();
    while (u <= 0) u = bg.nextDouble();
    const lg = Math.log(standardGammaScalar(bg, a + 1)) + Math.log(u) / a;
    logG[i] = lg;
    if (lg > maxLog) maxLog = lg;
  }
  let sumExp = 0;
  for (let i = 0; i < k; i++) {
    const e = Math.exp(logG[i] - maxLog);
    out[i] = e;
    sumExp += e;
  }
  for (let i = 0; i < k; i++) {
    out[i] /= sumExp;
  }
  return out;
}

/**
 * Compute a matrix factor `A` satisfying `A * A^T = cov` for `Generator.multivariateNormal`,
 * supporting `'svd'` (default), `'eigh'`, and `'cholesky'` with PSD validation.
 */
export function computeMvnFactor(
  cov: readonly (readonly number[])[],
  opts?: MultivariateNormalGenOptions
): number[][] {
  const d = cov.length;
  const method = opts?.method ?? 'svd';
  const checkValid = opts?.checkValid ?? 'warn';
  const tol = opts?.tol ?? 1e-8;

  if (method !== 'svd' && method !== 'eigh' && method !== 'cholesky') {
    throw new TypeError(`multivariateNormal: unknown method '${String(method)}'`);
  }
  if (checkValid !== 'warn' && checkValid !== 'raise' && checkValid !== 'ignore') {
    throw new TypeError(`multivariateNormal: unknown checkValid '${String(checkValid)}'`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('multivariateNormal: tol must be a finite non-negative number');
  }

  // Validate symmetry
  const copy: number[][] = new Array(d);
  for (let i = 0; i < d; i++) {
    const row = cov[i];
    if (!Array.isArray(row) || row.length !== d) {
      throw new RangeError(`multivariateNormal: cov must be a ${d}x${d} matrix`);
    }
    const r = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      const v = row[j];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError('multivariateNormal: cov entries must be finite numbers');
      }
      r[j] = v;
    }
    copy[i] = r;
  }
  for (let i = 0; i < d; i++) {
    for (let j = i + 1; j < d; j++) {
      const scaleTol = Math.max(tol, 1e-8 * Math.max(Math.abs(copy[i][j]), Math.abs(copy[j][i])));
      if (Math.abs(copy[i][j] - copy[j][i]) > scaleTol) {
        if (checkValid === 'raise') {
          throw new RangeError('multivariateNormal: covariance matrix is not symmetric');
        }
        // Symmetrize when not raising
        const avg = 0.5 * (copy[i][j] + copy[j][i]);
        copy[i][j] = avg;
        copy[j][i] = avg;
      }
    }
  }

  if (d === 0) return [];

  if (method === 'cholesky') {
    try {
      const { L } = cholesky(copy);
      return L;
    } catch {
      throw new RangeError('multivariateNormal: covariance matrix is not positive definite');
    }
  }

  // Symmetric eigendecomposition for 'svd' and 'eigh' (handles positive semidefinite cov!)
  const { values, vectors } = eig(copy, { computeVectors: true });
  let minEig = Infinity;
  for (let k = 0; k < d; k++) {
    if (values[k].re < minEig) minEig = values[k].re;
  }
  if (minEig < -tol) {
    if (checkValid === 'raise') {
      throw new RangeError('multivariateNormal: covariance matrix is not positive semidefinite');
    }
  }

  // Build A where A[i][k] = vectors[k][i] * sqrt(max(0, lambda_k)) so A * A^T = V * diag(lambda) * V^T = cov
  const factor: number[][] = Array.from({ length: d }, () => new Array<number>(d));
  for (let k = 0; k < d; k++) {
    const s = Math.sqrt(Math.max(0, values[k].re));
    const vec = vectors[k];
    for (let i = 0; i < d; i++) {
      factor[i][k] = vec[i] * s;
    }
  }
  return factor;
}

/** Draw one length-`d` vector from `N(mean, A * A^T)` using precomputed factor `A`. */
export function drawMvnFromFactor(
  bg: BitGenerator,
  mean: readonly number[],
  factor: readonly (readonly number[])[]
): number[] {
  const d = mean.length;
  const z = new Array<number>(d);
  for (let i = 0; i < d; i++) {
    z[i] = zigguratNormal(bg);
  }
  const out = new Array<number>(d);
  for (let i = 0; i < d; i++) {
    let acc = mean[i];
    const row = factor[i];
    for (let j = 0; j < d; j++) {
      acc += row[j] * z[j];
    }
    out[i] = acc;
  }
  return out;
}
