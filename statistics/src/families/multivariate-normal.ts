import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type f64, type MultivariateDistribution, type SampleWithRng } from './types.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _resolveUniformRng } from './sampling.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';

/**
 * Lower-triangular Cholesky factor L (Σ = LLᵀ) of a symmetric positive-definite
 * matrix. Module-private: the public `cholesky` (`typed/matrix-ops.ts`) is a
 * different, independently-checked implementation (adds an explicit symmetry
 * check) — other consumers needing Σ = LLᵀ should import that one, not this.
 */
function _cholesky(m: number[][]): number[][] {
  const n = m.length;
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 0) throw new Error('multivariateNormal: covariance is not positive-definite');
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/**
 * Multivariate normal distribution with the given `mean` vector and `cov`
 * covariance matrix. Density via a Cholesky factorization (stable log-det +
 * triangular solve). Matches `scipy.stats.multivariate_normal(mean, cov).pdf`.
 *
 * @example multivariateNormal([0, 0], [[1, 0.5],[0.5, 2]]).pdf([0, 0]) // 0.1203098284
 */
export function multivariateNormal(
  mean: number[],
  covInput: NativeMatrixInput<number[][]>
): MultivariateDistribution {
  let cov: number[][] = nativeMatrixRows(covInput);
  _noIgnoredOptions('multivariateNormal', arguments, 2);
  const k = mean.length;
  if (cov.length !== k || cov.some((row) => row.length !== k)) {
    throw new Error('multivariateNormal: cov must be a k×k matrix matching mean');
  }
  // Each entry is stored as the number that it reads as (#1384): a numeric string was stored as
  // it was, and `+` on it joins strings.
  mean = Array.from(mean, (v, i) => _numberArg('multivariateNormal', `mean[${i}]`, v));
  cov = cov.map((row, i) =>
    Array.from(row, (v, j) => _numberArg('multivariateNormal', `cov[${i}][${j}]`, v))
  );
  const L = _cholesky(cov);
  let logDet = 0;
  for (let i = 0; i < k; i++) logDet += 2 * Math.log(L[i][i]);
  const drawOne = (uniform: () => number): number[] => {
    const z = new Array<number>(k);
    for (let i = 0; i < k; i++) z[i] = normalSampleRng(uniform);
    const out = new Array<number>(k);
    for (let i = 0; i < k; i++) {
      let acc = mean[i];
      for (let j = 0; j <= i; j++) acc += L[i][j] * z[j];
      out[i] = acc;
    }
    return out;
  };

  function sampleWith(rng: SampleWithRng): number[];
  function sampleWith(rng: SampleWithRng, n: number): number[][];
  function sampleWith(rng: SampleWithRng, n?: number): number[] | number[][] {
    const uniform = _resolveUniformRng(rng);
    if (n === undefined) return drawOne(uniform);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sampleWith: count must be a non-negative integer (got ${n})`);
    }
    const out: number[][] = new Array(n);
    for (let i = 0; i < n; i++) out[i] = drawOne(uniform);
    return out;
  }

  const logpdf = (x: number[]): f64 => {
    if (x.length !== k) throw new Error('multivariateNormal.pdf: x must have length k');
    // Solve L z = (x - mean); quadratic form = z^T z.
    const z = new Array<number>(k).fill(0);
    for (let i = 0; i < k; i++) {
      let s = x[i] - mean[i];
      for (let j = 0; j < i; j++) s -= L[i][j] * z[j];
      z[i] = s / L[i][i];
    }
    let quad = 0;
    for (let i = 0; i < k; i++) quad += z[i] * z[i];
    return -0.5 * (k * Math.log(2 * Math.PI) + logDet + quad);
  };

  return {
    mean,
    cov,
    pdf: (x: number[]): f64 => Math.exp(logpdf(x)),
    logpdf,
    entropy: (): f64 => 0.5 * (k * (1 + Math.log(2 * Math.PI)) + logDet),
    sampleWith,
  };
}
