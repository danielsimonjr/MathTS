/**
 * Distances between samples and discrete information measures (gap-analysis
 * 2026-11-04, Batch A).
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile } from '../distribution-functions/cdf-quantile.js';
import {
  productLimitEstimate,
  type EcdfEstimate,
  type EcdfOptions,
} from '../matlab-procedures/resampling.js';
type Vec = readonly number[] | Float64Array | VectorMatrix;

/**
 * 1-D Wasserstein (earth mover's) distance: ∫|F_u(t) − F_v(t)| dt, computed
 * exactly over the merged support. Default weights are uniform.
 */
export function wassersteinDistance(
  u: Vec,
  v: Vec,
  opts?: { uWeights?: Vec; vWeights?: Vec }
): number {
  const uv = numberVector('wassersteinDistance', u);
  const vv = numberVector('wassersteinDistance', v);
  if (uv.length === 0 || vv.length === 0) throw new RangeError('wassersteinDistance: empty sample');
  const uw = checkedWeights('wassersteinDistance', uv, opts?.uWeights);
  const vw = checkedWeights('wassersteinDistance', vv, opts?.vWeights);
  // ∫|F_u − F_v| dt over the merged support, sweeping both sorted samples
  // once (O(n log n)); the two CDFs are running weight sums.
  // SciPy gives NaN. A NaN sample point cannot be ordered, and the sweep below would not advance.
  if (hasNaN(uv) || hasNaN(vv)) return NaN;
  // SciPy takes differences of the pooled sorted values, so one infinite value that occurs twice
  // gives Infinity - Infinity = NaN. The sweep below merges equal values and would give a number.
  let posInf = 0;
  let negInf = 0;
  for (const sample of [uv, vv]) {
    for (const t of sample) {
      if (t === Infinity) posInf++;
      else if (t === -Infinity) negInf++;
    }
  }
  if (posInf > 1 || negInf > 1) return NaN;
  const su = sortedWithWeights(uv, uw);
  const sv = sortedWithWeights(vv, vw);
  // Each total is the sum in sorted order, the order of the running sums below (SciPy divides
  // the cumulative weights by their last value). So the last running sum equals its total bit
  // for bit and the CDF ends at 1 exactly; a total in input order can differ in the last bit.
  const uTotal = su.reduce((acc, pair) => acc + pair[1], 0);
  const vTotal = sv.reduce((acc, pair) => acc + pair[1], 0);
  let iu = 0;
  let iv = 0;
  let cu = 0;
  let cv = 0;
  let total = 0;
  let prev = Number.NaN;
  while (iu < su.length || iv < sv.length) {
    const t = iu < su.length && (iv >= sv.length || su[iu][0] <= sv[iv][0]) ? su[iu][0] : sv[iv][0];
    // A sample whose remaining weight is 0 has the CDF 1 exactly, so a gap of Infinity times a
    // CDF difference of 0 gives NaN, as in SciPy, and not Infinity.
    if (!Number.isNaN(prev) && t > prev) {
      total += Math.abs(cu / uTotal - cv / vTotal) * (t - prev);
    }
    while (iu < su.length && su[iu][0] === t) cu += su[iu++][1];
    while (iv < sv.length && sv[iv][0] === t) cv += sv[iv++][1];
    prev = t;
  }
  return total;
}

function sortedWithWeights(x: number[], w: number[]): Array<[number, number]> {
  return x.map((v, i): [number, number] => [v, w[i]]).sort((a, b) => a[0] - b[0]);
}

/** The validated weights (all 1 when absent). They are not normalised. */
function checkedWeights(name: string, x: number[], w: Vec | undefined): number[] {
  if (!w) return x.map(() => 1);
  const ws = numberVector(name, w);
  if (ws.length !== x.length) throw new RangeError('weights must match sample length');
  if (ws.some((v) => v < 0)) throw new RangeError('weights must be non-negative');
  const s = ws.reduce((acc, v) => acc + v, 0);
  if (s === 0) throw new RangeError('weights must not sum to zero');
  return ws;
}

/**
 * Energy distance √(2E|U−V| − E|U−U′| − E|V−V′|) using V-statistic means
 * (diagonal pairs included).
 */
export function energyDistance(u: Vec, v: Vec): number {
  const uv = numberVector('energyDistance', u);
  const vv = numberVector('energyDistance', v);
  if (uv.length === 0 || vv.length === 0) throw new RangeError('energyDistance: empty sample');
  const meanAbs = (a: number[], b: number[]): number => {
    let s = 0;
    for (const p of a) for (const q of b) s += Math.abs(p - q);
    return s / (a.length * b.length);
  };
  const val = 2 * meanAbs(uv, vv) - meanAbs(uv, uv) - meanAbs(vv, vv);
  return Math.sqrt(Math.max(0, val));
}

/** Mutual information (nats) of two discrete label sequences. */
export const mutualInformation = /* @__PURE__ */ mathTyped('mutualInformation', {
  'any, any': mutualInformationValue,
}) as typeof mutualInformationValue;

function mutualInformationValue(xLabels: Vec | VectorMatrix, yLabels: Vec | VectorMatrix): number {
  const x = numberVector('mutualInformation', xLabels);
  const y = numberVector('mutualInformation', yLabels);
  if (x.length !== y.length) throw new RangeError('x and y must have the same length');
  const n = x.length;
  if (n === 0) throw new RangeError('mutualInformation: empty input');
  const px = new Map<number, number>();
  const py = new Map<number, number>();
  const pxy = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    px.set(x[i], (px.get(x[i]) ?? 0) + 1);
    py.set(y[i], (py.get(y[i]) ?? 0) + 1);
    const key = `${x[i]}\u0000${y[i]}`;
    pxy.set(key, (pxy.get(key) ?? 0) + 1);
  }
  let mi = 0;
  for (const [key, c] of pxy) {
    const [a, b] = key.split('\u0000').map(Number);
    const pj = c / n;
    mi += pj * Math.log(pj / (((px.get(a) ?? 0) / n) * ((py.get(b) ?? 0) / n)));
  }
  return mi;
}

/** Confidence interval bounds returned by `ecdf(x).confidenceInterval(...)` (`scipy.stats.ecdf`). */
export interface ECDFConfidenceInterval {
  low: { quantiles: number[]; probabilities: number[]; evaluate: (t: number) => number };
  high: { quantiles: number[]; probabilities: number[]; evaluate: (t: number) => number };
}

/** Empirical CDF/SF function object matching `scipy.stats.ecdf`'s `EmpiricalDistributionFunction`. */
export interface EmpiricalDistributionFunction {
  quantiles: number[];
  probabilities: number[];
  evaluate: (t: number) => number;
  confidenceInterval: (
    confidenceLevel?: number,
    method?: 'linear' | 'log-log'
  ) => ECDFConfidenceInterval;
  confidence_interval: (
    confidenceLevel?: number,
    method?: 'linear' | 'log-log'
  ) => ECDFConfidenceInterval;
}

/** Result of {@link ecdf}: step points `{ x, y, evaluate }` plus SciPy `cdf`, `sf`, and `confidenceInterval`. */
export interface ECDFResult {
  x: number[];
  y: number[];
  nobs: number;
  evaluate: (t: number) => number;
  cdf: EmpiricalDistributionFunction;
  sf: EmpiricalDistributionFunction;
  confidenceInterval: (
    confidenceLevel?: number,
    method?: 'linear' | 'log-log'
  ) => ECDFConfidenceInterval;
  confidence_interval: (
    confidenceLevel?: number,
    method?: 'linear' | 'log-log'
  ) => ECDFConfidenceInterval;
}

function makeStepEvaluator(ux: number[], vals: number[], leftVal: number): (t: number) => number {
  return (t: number): number => {
    if (Number.isNaN(t)) return NaN;
    let lo = 0;
    let hi = ux.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (ux[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo === 0 ? leftVal : vals[lo - 1];
  };
}

function clipUnit(v: number): number {
  if (Number.isNaN(v)) return NaN;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Empirical CDF: step points `{ x, y, evaluate }` plus SciPy `cdf`, `sf`, and Greenwood
 * `confidenceInterval(confidenceLevel, method)` (`'linear'` or `'log-log'`).
 *
 * @throws A `RangeError` for an empty sample or a sample that holds a NaN (`scipy.stats.ecdf`
 *   raises for a NaN: a NaN has no place in the order).
 *
 * With options (`censoring`, `frequency`, `function`, `alpha`; MATLAB `ecdf`) the result is the
 * Kaplan-Meier estimate {@link EcdfEstimate} `{ x, y, lower, upper, evaluate }`, or the Nelson-Aalen
 * cumulative hazard. There, NaN observations are left out, as in MATLAB.
 *
 * @example
 * ecdf([1, 2, 3, 4], { censoring: [0, 1, 0, 0] }).y; // [0, 0.25, 0.625, 1]
 */
export function ecdf(x: Vec): ECDFResult;
export function ecdf(x: Vec, options: EcdfOptions): EcdfEstimate;
export function ecdf(x: Vec, options?: EcdfOptions): ECDFResult | EcdfEstimate {
  if (options !== undefined) return productLimitEstimate(x, options, normalQuantile);
  const raw = numberVector('ecdf', x);
  if (hasNaN(raw)) throw new RangeError('ecdf: sample must not contain NaN');
  const xs = raw.slice().sort((a, b) => a - b);
  const n = xs.length;
  if (n === 0) throw new RangeError('ecdf: empty sample');
  const ux: number[] = [];
  const uy: number[] = [];
  const counts: number[] = [];
  let start = 0;
  for (let i = 0; i < n; i++) {
    if (i === n - 1 || xs[i + 1] !== xs[i]) {
      ux.push(xs[i]);
      uy.push((i + 1) / n);
      counts.push(i - start + 1);
      start = i + 1;
    }
  }
  const sfProbs = uy.map((p) => 1 - p);
  const atRisk: number[] = new Array<number>(ux.length);
  let remaining = n;
  for (let i = 0; i < ux.length; i++) {
    atRisk[i] = remaining;
    remaining -= counts[i];
  }

  const buildCI = (
    kind: 'cdf' | 'sf',
    confidenceLevel = 0.95,
    method: 'linear' | 'log-log' = 'linear'
  ): ECDFConfidenceInterval => {
    if (typeof confidenceLevel !== 'number' || !(confidenceLevel >= 0 && confidenceLevel <= 1)) {
      throw new RangeError('ecdf.confidenceInterval: confidenceLevel must be in [0, 1]');
    }
    if (method !== 'linear' && method !== 'log-log') {
      throw new TypeError(
        `ecdf.confidenceInterval: unknown method "${String(method)}"; expected 'linear' or 'log-log'`
      );
    }
    const z = normalQuantile(0.5 + confidenceLevel / 2);
    const probs = kind === 'cdf' ? uy : sfProbs;
    const lowArr = new Array<number>(ux.length);
    const highArr = new Array<number>(ux.length);
    let cumGreenwood = 0;
    for (let i = 0; i < ux.length; i++) {
      const d = counts[i];
      const nr = atRisk[i];
      const sf = sfProbs[i];
      cumGreenwood += d / (nr * (nr - d));
      if (method === 'linear') {
        const se = Math.sqrt(sf * sf * cumGreenwood);
        const half = z * se;
        lowArr[i] = clipUnit(probs[i] - half);
        highArr[i] = clipUnit(probs[i] + half);
      } else {
        const logSf = Math.log(sf);
        const se = Math.sqrt(cumGreenwood / (logSf * logSf));
        const lnl = Math.log(-logSf);
        const loSf = Math.exp(-Math.exp(lnl + z * se));
        const hiSf = Math.exp(-Math.exp(lnl - z * se));
        if (kind === 'cdf') {
          lowArr[i] = clipUnit(1 - hiSf);
          highArr[i] = clipUnit(1 - loSf);
        } else {
          lowArr[i] = clipUnit(loSf);
          highArr[i] = clipUnit(hiSf);
        }
      }
    }
    const leftBound = kind === 'cdf' ? 0 : 1;
    return {
      low: {
        quantiles: ux.slice(),
        probabilities: lowArr,
        evaluate: makeStepEvaluator(ux, lowArr, leftBound),
      },
      high: {
        quantiles: ux.slice(),
        probabilities: highArr,
        evaluate: makeStepEvaluator(ux, highArr, leftBound),
      },
    };
  };

  const evaluate = (t: number): number => {
    let lo = 0;
    let hi = xs.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (xs[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo / n;
  };
  const evaluateSf = (t: number): number => 1 - evaluate(t);
  const cdfCI = (confidenceLevel = 0.95, method: 'linear' | 'log-log' = 'linear') =>
    buildCI('cdf', confidenceLevel, method);
  const sfCI = (confidenceLevel = 0.95, method: 'linear' | 'log-log' = 'linear') =>
    buildCI('sf', confidenceLevel, method);

  const cdfObj: EmpiricalDistributionFunction = {
    quantiles: ux,
    probabilities: uy,
    evaluate,
    confidenceInterval: cdfCI,
    confidence_interval: cdfCI,
  };
  const sfObj: EmpiricalDistributionFunction = {
    quantiles: ux,
    probabilities: sfProbs,
    evaluate: evaluateSf,
    confidenceInterval: sfCI,
    confidence_interval: sfCI,
  };

  return {
    x: ux,
    y: uy,
    nobs: n,
    evaluate,
    cdf: cdfObj,
    sf: sfObj,
    confidenceInterval: cdfCI,
    confidence_interval: cdfCI,
  };
}
