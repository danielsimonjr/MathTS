/**
 * Central moments, the standardized moments built on them (`skewness`, `kurtosis`) and
 * `rankdata` (#2682). They read only `typed/` primitives, so they are native; the descriptive
 * composites and the hypothesis tests both import them from here.
 */
import { divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean } from '@danielsimonjr/mathts-arithmetic/internal';
import { unaryVectorTransform } from '@danielsimonjr/mathts-geometry/internal';

type Vec = readonly number[] | Float64Array;

function mean(x: number[]): number {
  const m = _mean(x);
  return typeof m === 'number' ? m : NaN;
}

/**
 * `a` with its population variance `m2`, or a copy of `a` divided by an exact power of 2 and the
 * variance of that copy, when `m2` is outside `[2^-400, 2^400]` (#1280). The third and fourth
 * powers of the deviations leave the range much earlier than the squares do (`kurtosis` was
 * NaN for data of order 2^-270 and of order 2^300), and a variance of 0 can come from squares
 * that underflowed. The skewness and the kurtosis do not change when the data is multiplied by a
 * positive constant, so the scale is not applied to the result. Data inside the window keeps its
 * plain path, bit for bit. Constant data stays constant (variance 0), and a NaN or an infinite
 * value has no scale.
 */
function momentInput(a: number[], m2: number): { data: number[]; m2: number } {
  const scale = scaleForVariance(m2, a);
  if (scale === 1) return { data: a, m2 };
  const data = divideByScale(a, scale);
  return { data, m2: centralMoment(data, 2) };
}

/** k-th central moment `E[(x − mean)^k]` (population, ÷n) — the shared core. */
export function centralMoment(x: number[], k: number): number {
  if (x.length === 0) return NaN;
  const m = mean(x);
  let acc = 0;
  // Plain multiplications for the common k = 2, 3, 4 (skewness/kurtosis/variance); Math.pow otherwise.
  if (k === 2) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      acc += d * d;
    }
  } else if (k === 3) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      acc += d * d * d;
    }
  } else if (k === 4) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      const d2 = d * d;
      acc += d2 * d2;
    }
  } else {
    for (let i = 0; i < x.length; i++) acc += Math.pow(x[i] - m, k);
  }
  return acc / x.length;
}

/**
 * Ranks of the data with tie handling (SciPy `rankdata`, default `'average'`):
 * tied values receive the mean of the ranks they span. Ranks are 1-based.
 */
export const rankdata = /* @__PURE__ */ unaryVectorTransform('rankdata', rankdataValue);

function rankdataValue(x: Vec): number[] {
  const a = numberVector('rankdata', x);
  const n = a.length;
  // SciPy `nan_policy='propagate'`: a NaN has no rank, so no entry has one. NaN breaks the
  // sort comparator, and `NaN === NaN` is false, so the tie scan below would not advance.
  if (hasNaN(a)) return new Array<number>(n).fill(NaN);
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j]);
  const ranks = new Array<number>(n);
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && a[order[j]] === a[order[i]]) j++;
    const avg = (i + 1 + j) / 2; // mean of 1-based ranks i+1 … j
    for (let k = i; k < j; k++) ranks[order[k]] = avg;
    i = j;
  }
  return ranks;
}

/** Raw or central k-th moment. `central` (default true) subtracts the mean first. */
export function moment(x: Vec | VectorMatrix, k: number, central = true): number {
  const a = numberVector('moment', x);
  if (!central) {
    if (a.length === 0) return NaN;
    return mean(a.map((v) => Math.pow(v, k)));
  }
  return centralMoment(a, k);
}

/**
 * Skewness (third standardized moment). Population estimator by default
 * (SciPy `bias=true`); pass `{ bias: false }` for the sample-corrected G₁.
 */
export function skewness(x: Vec | VectorMatrix, opts: { bias?: boolean } = {}): number {
  const raw = numberVector('skewness', x);
  const n = raw.length;
  // NaN for empty (graceful) — the m2===0 guard skips it
  const { data: a, m2 } = momentInput(raw, centralMoment(raw, 2));
  if (m2 === 0) throw new Error('skewness: variance is zero (constant input); skewness undefined');
  const m3 = centralMoment(a, 3);
  const g1 = m3 / Math.pow(m2, 1.5);
  if (opts.bias === false) {
    // Sample correction (SciPy G₁) is undefined for n ≤ 2 — SciPy returns nan.
    if (n <= 2) return NaN;
    return (Math.sqrt(n * (n - 1)) / (n - 2)) * g1;
  }
  return g1;
}

/**
 * Kurtosis. Excess kurtosis by default (SciPy `fisher=true`, subtracts 3);
 * pass `{ fisher: false }` for Pearson's kurtosis. Population estimator by
 * default; `{ bias: false }` applies the sample correction.
 */
export function kurtosis(
  x: Vec | VectorMatrix,
  opts: { fisher?: boolean; bias?: boolean } = {}
): number {
  const raw = numberVector('kurtosis', x);
  const n = raw.length;
  // NaN for empty (graceful) — the m2===0 guard skips it
  const { data: a, m2 } = momentInput(raw, centralMoment(raw, 2));
  if (m2 === 0) throw new Error('kurtosis: variance is zero (constant input); kurtosis undefined');
  const m4 = centralMoment(a, 4);
  let g2 = m4 / (m2 * m2); // Pearson's kurtosis
  if (opts.bias === false) {
    // Sample correction is undefined for n ≤ 3 — SciPy returns nan.
    if (n <= 3) return NaN;
    g2 = ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * g2 - 3 * (n - 1)) + 3;
  }
  return opts.fisher === false ? g2 : g2 - 3;
}
