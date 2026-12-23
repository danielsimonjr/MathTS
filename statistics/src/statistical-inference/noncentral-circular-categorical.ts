/**
 * Noncentral distribution CDFs, circular statistics, and paired-categorical
 * tests (Phase 4 Task 4).
 *
 * The noncentral CDFs use the kernels of the distribution objects in
 * `families/shape-families`; no distribution math is duplicated here.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { chiSquaredCDF, chiSquaredSF, fCDF } from '../distribution-functions/cdf-quantile.js';
import {
  logNoncentralChi2Tail,
  logNoncentralFTail,
  noncentralTTail,
  probabilityOf,
} from '../families/shape-families/noncentral-kernels.js';
import { besselIScaled } from '../families/shape-families/scaled-bessel.js';

const TWO_PI = 2 * Math.PI;

/** Throw a TypeError when an argument is not a number. */
function assertNumbers(fn: string, ...values: unknown[]): void {
  if (values.some((v) => typeof v !== 'number')) {
    throw new TypeError(`${fn}: expected numeric scalars`);
  }
}

/**
 * Noncentral chi-squared CDF, by quadrature of the density on the side of `x` where the
 * probability is smaller. Both tails keep about 13 digits for any noncentrality.
 * `noncentralChiSquaredDist` has the other functions of the law.
 *
 * @example
 * noncentralChi2CDF(10, 3, 2); // ~0.89856 (scipy ncx2.cdf)
 */
export function noncentralChi2CDF(x: number, df: number, nc: number): number {
  const fn = 'noncentralChi2CDF';
  assertNumbers(fn, x, df, nc);
  if (df <= 0) throw prefixedDomainError(fn, 'df must be positive');
  if (nc < 0) throw prefixedDomainError(fn, 'nc must be non-negative');
  if (Number.isNaN(x) || !Number.isFinite(df) || !Number.isFinite(nc)) return NaN;
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  if (nc === 0) return chiSquaredCDF(x, df);
  return probabilityOf(
    () => logNoncentralChi2Tail(x, df, nc, false),
    () => logNoncentralChi2Tail(x, df, nc, true)
  );
}

/**
 * Noncentral F CDF, by quadrature of the density on the side of `x` where the probability is
 * smaller. An infinite `dfd` gives the law of a noncentral chi-squared variable over `dfn`.
 * `noncentralFDist` has the other functions of the law.
 *
 * @example
 * noncentralFCDF(2, 3, 10, 4); // ~0.46636 (scipy ncf.cdf)
 */
export function noncentralFCDF(x: number, dfn: number, dfd: number, nc: number): number {
  const fn = 'noncentralFCDF';
  assertNumbers(fn, x, dfn, dfd, nc);
  if (dfn <= 0 || dfd <= 0) throw prefixedDomainError(fn, 'dfn and dfd must be positive');
  if (nc < 0) throw prefixedDomainError(fn, 'nc must be non-negative');
  if ([x, dfd].some(Number.isNaN) || !Number.isFinite(dfn) || !Number.isFinite(nc)) return NaN;
  if (x <= 0) return 0;
  if (x === Infinity) return 1;
  if (dfd === Infinity) return noncentralChi2CDF(x * dfn, dfn, nc);
  if (nc === 0) return fCDF(x, dfn, dfd);
  return probabilityOf(
    () => logNoncentralFTail(x, dfn, dfd, nc, false),
    () => logNoncentralFTail(x, dfn, dfd, nc, true)
  );
}

/**
 * Noncentral Student-t CDF via the mixture representation
 * `T = (Z + δ) / S`, `S = sqrt(V/ν)`, `Z ~ N(0,1)`, `V ~ χ²_ν` independent:
 *
 *   F(t; ν, δ) = E[ Φ(t·S − δ) ]
 *
 * The expectation is an adaptive quadrature in `ln S`, scaled by the peak of the integrand, so
 * both tails keep about 13 digits for any `df > 0`. `noncentralTDist` has the other functions of
 * the law.
 *
 * @example
 * noncentralTCDF(1.5, 10, 2); // ~0.30479 (scipy nct.cdf)
 */
export function noncentralTCDF(t: number, df: number, nc: number): number {
  assertNumbers('noncentralTCDF', t, df, nc);
  if (df <= 0) throw prefixedDomainError('noncentralTCDF', 'df must be positive');
  return noncentralTTail('cdf', t, df, nc);
}

/** Options shared by the circular-statistics functions. */
export interface CircularOptions {
  /** Upper bound of the angular range. Default `2π`. */
  high?: number;
  /** Lower bound of the angular range. Default `0`. */
  low?: number;
}

type CircularSample = readonly number[] | VectorMatrix;

function circularStatistic(
  name: string,
  calculate: (angles: readonly number[], opts: CircularOptions) => number
) {
  const compute = (angles: CircularSample, opts: CircularOptions = {}) =>
    calculate('toArray' in angles ? numberVector(name, angles) : angles, opts);
  return mathTyped(name, { any: compute, 'any, Object | undefined': compute }) as typeof compute;
}

function circularSums(
  angles: readonly number[],
  opts: CircularOptions
): {
  sinSum: number;
  cosSum: number;
  scale: number;
} {
  const { high = TWO_PI, low = 0 } = opts;
  const scale = TWO_PI / (high - low);
  let sinSum = 0;
  let cosSum = 0;
  for (const a of angles) {
    const theta = (a - low) * scale;
    sinSum += Math.sin(theta);
    cosSum += Math.cos(theta);
  }
  return { sinSum, cosSum, scale };
}

/**
 * Circular (angular) mean, mapped back into `[low, high)`.
 *
 * `mean = atan2(Σsinθ, Σcosθ)`, where `θ` is `angles` rescaled into
 * `[0, 2π)` when a non-default `[low, high)` range is given (matching
 * `scipy.stats.circmean`).
 *
 * @example
 * circmean([0.1, 0.2, 6.2]); // ~0.07236 (scipy circmean; wraps near 0)
 */
export const circmean = /* @__PURE__ */ circularStatistic('circmean', (angles, opts) => {
  const { low = 0 } = opts;
  const { sinSum, cosSum, scale } = circularSums(angles, opts);
  let mean = Math.atan2(sinSum, cosSum);
  if (mean < 0) mean += TWO_PI;
  return mean / scale + low;
});

/**
 * Circular variance `1 − R`, where `R = |Σcosθ + iΣsinθ| / n` is the mean
 * resultant length. `R ∈ [0, 1]`, so `circvar ∈ [0, 1]`.
 */
export const circvar = /* @__PURE__ */ circularStatistic('circvar', (angles, opts) => {
  const n = angles.length;
  if (n === 0) throw new Error('circvar: angles must be non-empty');
  const { sinSum, cosSum } = circularSums(angles, opts);
  const R = Math.hypot(cosSum, sinSum) / n;
  return 1 - R;
});

/**
 * Circular standard deviation `sqrt(−2·ln(R))` (matches `scipy.stats.circstd`
 * with the default `normalize=False` low/high dispersion measure).
 */
export const circstd = /* @__PURE__ */ circularStatistic('circstd', (angles, opts) => {
  const n = angles.length;
  if (n === 0) throw new Error('circstd: angles must be non-empty');
  const { sinSum, cosSum } = circularSums(angles, opts);
  const R = Math.hypot(cosSum, sinSum) / n;
  return Math.sqrt(-2 * Math.log(R));
});

/**
 * Von Mises probability density function (the circular analogue of the
 * normal distribution).
 *
 *   f(θ; μ, κ) = exp(κ·cos(θ − μ)) / (2π·I₀(κ))
 *
 * `I₀` is the modified Bessel function of the first kind, order 0. The density is evaluated as
 * `exp(−2κ·sin²((θ − μ)/2)) / (2π·e^(−κ)·I₀(κ))`, which neither overflows for a large κ nor
 * loses digits near the mode.
 *
 * @example
 * vonMisesPDF(0, 0, 2); // ~0.51589 (scipy vonmises.pdf(0, 2))
 */
export function vonMisesPDF(theta: number, mu: number, kappa: number): number {
  assertNumbers('vonMisesPDF', theta, mu, kappa);
  if (kappa < 0) throw prefixedDomainError('vonMisesPDF', 'kappa must be non-negative');
  const s = Math.sin((theta - mu) / 2);
  return Math.exp(-2 * kappa * s * s) / (TWO_PI * besselIScaled(0, kappa));
}

/** Options for {@link mcnemar}. */
export interface McNemarOptions {
  /** Apply the continuity correction (`|b−c| − 1`). Default `true`. */
  correction?: boolean;
}

/** Result of {@link mcnemar}. */
export interface McNemarResult {
  chi2: number;
  pValue: number;
}

/**
 * McNemar's test for paired nominal data on a 2x2 table
 * `[[a, b], [c, d]]` (only the discordant pairs `b`, `c` matter):
 *
 *   chi2 = (|b − c| − correction)² / (b + c)
 *
 * with the continuity correction (`1`) applied by default, matching
 * `statsmodels.stats.contingency_tables.mcnemar`. `pValue =
 * chiSquaredSF(chi2, 1)`, the upper tail computed directly.
 *
 * @example
 * mcnemar([[10, 5], [3, 12]], { correction: false }); // { chi2: 0.5, pValue: ... }
 */
export function mcnemar(
  tableInput: NativeMatrixInput<readonly (readonly number[])[]>,
  opts: McNemarOptions = {}
): McNemarResult {
  const table: readonly (readonly number[])[] = nativeMatrixRows(tableInput);
  if (table.length !== 2 || table[0].length !== 2 || table[1].length !== 2) {
    throw new Error('mcnemar: table must be 2x2');
  }
  const b = table[0][1];
  const c = table[1][0];
  const correction = opts.correction !== false;
  const denom = b + c;
  const diff = Math.max(0, Math.abs(b - c) - (correction ? 1 : 0));
  const chi2 = denom > 0 ? (diff * diff) / denom : 0;
  const pValue = chiSquaredSF(chi2, 1);
  return { chi2, pValue };
}

/** Result of {@link cochranQ}. */
export interface CochranQResult {
  Q: number;
  pValue: number;
  dof: number;
}

/**
 * Cochran's Q test — the extension of McNemar's test to `k > 2` matched
 * binary treatments. `data` has one row per subject, one column per
 * treatment (0/1 entries).
 *
 *   Q = (k−1)·(k·ΣCⱼ² − N²) / (k·N − ΣRᵢ²)
 *
 * where `Cⱼ` are column sums, `Rᵢ` are row sums, and `N = ΣRᵢ`. `dof = k −
 * 1`; `pValue = chiSquaredSF(Q, k−1)`. Matches
 * `statsmodels.stats.contingency_tables.cochrans_q`.
 *
 * @example
 * cochranQ([[1, 1, 0], [1, 0, 0], [1, 1, 1], [0, 1, 0], [1, 1, 0]]);
 */
export function cochranQ(
  dataInput: NativeMatrixInput<readonly (readonly number[])[]>
): CochranQResult {
  const data: readonly (readonly number[])[] = nativeMatrixRows(dataInput);
  const n = data.length;
  if (n === 0) throw new Error('cochranQ: data must have at least one row');
  const k = data[0].length;
  if (k < 2) throw new Error('cochranQ: need at least 2 treatments (columns)');

  const colSums = new Array<number>(k).fill(0);
  const rowSums = new Array<number>(n).fill(0);
  let N = 0;
  for (let i = 0; i < n; i++) {
    if (data[i].length !== k) throw new Error('cochranQ: data must be rectangular');
    let rowSum = 0;
    for (let j = 0; j < k; j++) {
      colSums[j] += data[i][j];
      rowSum += data[i][j];
    }
    rowSums[i] = rowSum;
    N += rowSum;
  }

  let sumC2 = 0;
  for (let j = 0; j < k; j++) sumC2 += colSums[j] * colSums[j];
  let sumR2 = 0;
  for (let i = 0; i < n; i++) sumR2 += rowSums[i] * rowSums[i];

  const dof = k - 1;
  const denominator = k * N - sumR2;
  const Q = denominator !== 0 ? (dof * (k * sumC2 - N * N)) / denominator : 0;
  const pValue = chiSquaredSF(Q, dof);
  return { Q, pValue, dof };
}
