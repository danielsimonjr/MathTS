import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredDist } from '../families/chi-squared.js';
import { normalDist } from '../families/normal.js';
import { type Distribution } from '../families/types.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { type FittedDistribution } from '../named-distributions/fitdist.js';
import { isDistribution } from '../named-distributions/is-distribution.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import { type MatlabRandOptions } from '../random-generators/matlab-rng.js';
import { jarqueBera } from '../statistical-inference/hypothesis-tests.js';
import { readAlpha, type TestDecision } from './location-scale-tests.js';
import { streamOf } from './random-stream.js';
import { JB_CRITICAL, JB_LEVELS, JB_SIZES } from './jarque-bera-table.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Options of {@link chi2gof}. Give at most one of `nbins`, `ctrs` and `edges`. */
export interface Chi2GofOptions {
  /** Number of equal-width bins (default 10, or the length of `expected`). */
  nbins?: number;
  /** Bin centers. */
  ctrs?: ArrayLike<number>;
  /** Bin edges; a value outside them is not counted. */
  edges?: ArrayLike<number>;
  /**
   * Hypothesized distribution: a distribution object, such as a `fitdist` result, or a cumulative
   * distribution function. By default a normal distribution with the mean and standard deviation of
   * the data.
   */
  cdf?: Distribution | ((x: number) => number);
  /** Expected count of each bin, in place of `cdf`. */
  expected?: ArrayLike<number>;
  /**
   * Number of parameters estimated from the data. By default 2 without `cdf`, the number of free
   * parameters of a `fitdist` result, and 0 otherwise.
   */
  nparams?: number;
  /** Least expected count: the outer bins below it are pooled with their neighbor (default 5). */
  emin?: number;
  /** Count of each value of `x`. */
  frequency?: ArrayLike<number>;
  /** Significance level (default 0.05). */
  alpha?: number;
}

/** Result of {@link chi2gof}. */
export interface Chi2GofResult extends TestDecision {
  /** Chi-square statistic. */
  statistic: number;
  /** Degrees of freedom; at 0 the test cannot be made and the p-value is NaN. */
  degreesOfFreedom: number;
  /** Edges of the pooled bins. */
  edges: number[];
  /** Observed count of each pooled bin. */
  observed: number[];
  /** Expected count of each pooled bin. */
  expected: number[];
}

/** Read an optional vector of finite numbers. */
function finiteVector(fn: string, name: string, value: ArrayLike<number>): number[] {
  const v = numberVector(`${fn}: ${name}`, value);
  if (!v.every(Number.isFinite)) throw new RangeError(`${fn}: ${name} must be finite`);
  return Array.from(v);
}

/** Bin edges and, for each value, whether an interior edge belongs to the lower bin. */
function binEdges(
  fn: string,
  x: readonly number[],
  options: Chi2GofOptions
): { edges: number[]; explicit: boolean } {
  const given = [options.nbins, options.ctrs, options.edges].filter((v) => v !== undefined).length;
  if (given > 1) throw new TypeError(`${fn}: give only one of nbins, ctrs and edges`);
  const increasing = (v: readonly number[], name: string, least: number): void => {
    if (v.length < least || v.some((e, i) => i > 0 && !(e > v[i - 1]))) {
      throw new RangeError(`${fn}: ${name} must have at least ${least} increasing values`);
    }
  };
  if (options.edges !== undefined) {
    const edges = finiteVector(fn, 'edges', options.edges);
    increasing(edges, 'edges', 2);
    return { edges, explicit: true };
  }
  if (options.ctrs !== undefined) {
    const c = finiteVector(fn, 'ctrs', options.ctrs);
    increasing(c, 'ctrs', 2);
    const last = c.length - 1;
    const edges = [c[0] - (c[1] - c[0]) / 2];
    for (let i = 0; i <= last; i++)
      edges.push(c[i] + (c[Math.min(i, last - 1) + 1] - c[Math.min(i, last - 1)]) / 2);
    return { edges, explicit: false };
  }
  const bins = options.nbins ?? options.expected?.length ?? 10;
  if (typeof bins !== 'number') throw new TypeError(`${fn}: nbins must be a number`);
  if (!Number.isInteger(bins) || bins < 1) {
    throw new RangeError(`${fn}: nbins must be a positive integer`);
  }
  let lo = Math.min(...x);
  let hi = Math.max(...x);
  if (lo === hi) {
    lo = lo - Math.floor(bins / 2) - 0.5;
    hi = hi + Math.ceil(bins / 2) - 0.5;
  }
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + ((hi - lo) / bins) * i);
  edges[bins] = hi;
  return { edges, explicit: false };
}

/** Weighted count of the values in each bin. */
function countBins(
  x: readonly number[],
  weight: readonly number[],
  edges: readonly number[],
  explicit: boolean
): number[] {
  const bins = edges.length - 1;
  const observed = new Array<number>(bins).fill(0);
  x.forEach((v, i) => {
    let bin = 0;
    if (explicit) {
      // [e0, e1), ..., [e(k-1), ek]; values outside are left out.
      if (v < edges[0] || v > edges[bins]) return;
      while (bin < bins - 1 && v >= edges[bin + 1]) bin++;
    } else {
      // (-Inf, e1], (e1, e2], ..., (e(k-1), Inf)
      while (bin < bins - 1 && v > edges[bin + 1]) bin++;
    }
    observed[bin] += weight[i];
  });
  return observed;
}

/** Pool the outer bins until the outer two expected counts on both sides reach `emin`. */
function poolBins(
  expected: number[],
  observed: number[],
  edges: number[],
  emin: number
): { expected: number[]; observed: number[]; edges: number[] } {
  const [e, o] = [expected.slice(), observed.slice()];
  let [i, j] = [0, e.length - 1];
  while (i < j - 1 && (e[i] < emin || e[i + 1] < emin || e[j] < emin || e[j - 1] < emin)) {
    if (e[i] < e[j]) {
      e[i + 1] += e[i];
      o[i + 1] += o[i];
      i++;
    } else {
      e[j - 1] += e[j];
      o[j - 1] += o[j];
      j--;
    }
  }
  return {
    expected: e.slice(i, j + 1),
    observed: o.slice(i, j + 1),
    edges: [edges[0], ...edges.slice(i + 1, j + 1), edges[edges.length - 1]],
  };
}

/** Number of parameters that a hypothesized distribution took from the data. */
function freeParameters(law: Distribution | FittedDistribution): number {
  return 'parameterIsFixed' in law ? law.parameterIsFixed.filter((fixed) => !fixed).length : 0;
}

/**
 * Chi-square goodness-of-fit test with automatic binning (MATLAB `chi2gof`).
 *
 * The data are counted in bins, the expected counts come from a distribution (by default a normal
 * one fitted to the data), and the outer bins with an expected count below `emin` are pooled.
 * `chiSquareTest` tests counts that are already there. NaN values are left out.
 *
 * @param x - Sample
 * @param options - Bins, hypothesized distribution, pooling and level
 *
 * @example
 * ```ts
 * chi2gof([1, 2, 2, 3, 3, 3, 4, 4, 5], { edges: [0.5, 2.5, 3.5, 5.5], expected: [3, 3, 3], emin: 1 })
 *   .statistic; // 0
 * ```
 */
export function chi2gof(x: Sample, options: Chi2GofOptions = {}): Chi2GofResult {
  const fn = 'chi2gof';
  assertOptions(fn, options, [
    'nbins',
    'ctrs',
    'edges',
    'cdf',
    'expected',
    'nparams',
    'emin',
    'frequency',
    'alpha',
  ]);
  const alpha = readAlpha(fn, options.alpha);
  const { cdf, emin = 5, nparams } = options;
  if (cdf !== undefined && options.expected !== undefined) {
    throw new TypeError(`${fn}: give cdf or expected, not both`);
  }
  if (typeof emin !== 'number') throw new TypeError(`${fn}: emin must be a number`);
  if (!Number.isInteger(emin) || emin < 0) {
    throw new RangeError(`${fn}: emin must be a non-negative integer`);
  }
  if (nparams !== undefined && (!Number.isInteger(nparams) || nparams < 0)) {
    throw new RangeError(`${fn}: nparams must be a non-negative integer`);
  }
  const values = numberVector(fn, x);
  const counts =
    options.frequency === undefined
      ? new Array<number>(values.length).fill(1)
      : numberVector(`${fn}: frequency`, options.frequency);
  if (counts.length !== values.length || Array.from(counts).some((f) => f < 0)) {
    throw new RangeError(`${fn}: frequency must have one count >= 0 for each value`);
  }
  const keep = Array.from(values, (v, i) => !Number.isNaN(v) && !Number.isNaN(counts[i]));
  const data = Array.from(values).filter((_, i) => keep[i]);
  const weight = Array.from(counts).filter((_, i) => keep[i]);
  if (data.length === 0) throw new RangeError(`${fn}: x is empty`);
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: x must be finite`);

  const { edges, explicit } = binEdges(fn, data, options);
  const bins = edges.length - 1;
  const observed = countBins(data, weight, edges, explicit);
  const total = observed.reduce((a, b) => a + b, 0);

  let estimated = nparams;
  let expected: number[];
  if (options.expected !== undefined) {
    expected = finiteVector(fn, 'expected', options.expected);
    if (expected.length !== bins || expected.some((e) => e < 0)) {
      throw new RangeError(`${fn}: expected must have one count >= 0 for each of the ${bins} bins`);
    }
    estimated ??= 0;
  } else {
    let law: (v: number) => number;
    if (cdf === undefined) {
      const n = weight.reduce((a, b) => a + b, 0);
      const mean = data.reduce((s, v, i) => s + v * weight[i], 0) / n;
      const variance = data.reduce((s, v, i) => s + weight[i] * (v - mean) ** 2, 0) / (n - 1);
      if (!(variance > 0)) throw new RangeError(`${fn}: x must have at least two different values`);
      law = normalDist(mean, Math.sqrt(variance)).cdf;
      estimated ??= 2;
    } else if (typeof cdf === 'function') {
      law = cdf;
      estimated ??= 0;
    } else if (isDistribution(cdf)) {
      law = (v) => cdf.cdf(v);
      estimated ??= freeParameters(cdf);
    } else {
      throw new TypeError(`${fn}: cdf must be a distribution or a function`);
    }
    const at = [0, ...edges.slice(1, -1).map((e) => law(e)), 1];
    if (!at.every((v) => typeof v === 'number' && v >= 0 && v <= 1)) {
      throw new RangeError(`${fn}: cdf must return probabilities`);
    }
    expected = at.slice(1).map((v, i) => total * (v - at[i]));
  }

  const pooled = poolBins(expected, observed, edges, emin);
  const statistic = pooled.observed.reduce(
    (s, o, i) =>
      o === pooled.expected[i] ? s : s + (o - pooled.expected[i]) ** 2 / pooled.expected[i],
    0
  );
  const degreesOfFreedom = Math.max(0, pooled.observed.length - 1 - estimated);
  const pValue = degreesOfFreedom > 0 ? chiSquaredDist(degreesOfFreedom).sf(statistic) : NaN;
  return { h: pValue <= alpha, pValue, statistic, degreesOfFreedom, ...pooled };
}

/** Options of {@link jbtest}. */
export interface JbtestOptions extends Pick<MatlabRandOptions, 'stream' | 'seed'> {
  /** Significance level (default 0.05). */
  alpha?: number;
  /**
   * Largest standard error of the p-value. When given, the p-value and the critical value come from
   * a new simulation (from `stream` or `seed`) in place of the table.
   */
  mctol?: number;
}

/** Result of {@link jbtest}. */
export interface JbtestResult extends TestDecision {
  /** Jarque-Bera statistic. */
  statistic: number;
  /** Critical value of the statistic at `alpha`. */
  criticalValue: number;
}

/** Chi-square(2) critical value at the upper level `a`, the limit for a large sample. */
const limitValue = (a: number): number => -2 * Math.log(a);

/** The critical values at the levels of the table for the sample size `n`. */
function criticalRow(n: number): number[] {
  const last = JB_SIZES.length - 1;
  if (n >= JB_SIZES[last]) {
    // Toward the limit law the difference shrinks as 1/sqrt(n).
    const w = Math.sqrt(JB_SIZES[last] / n);
    return JB_LEVELS.map((a, j) => limitValue(a) + w * (JB_CRITICAL[last][j] - limitValue(a)));
  }
  let i = 0;
  while (n > JB_SIZES[i + 1]) i++;
  const at = (m: number): number => 1 / Math.sqrt(m);
  const w = (at(n) - at(JB_SIZES[i])) / (at(JB_SIZES[i + 1]) - at(JB_SIZES[i]));
  return JB_LEVELS.map((_, j) => (1 - w) * JB_CRITICAL[i][j] + w * JB_CRITICAL[i + 1][j]);
}

/** Interpolate `ys` at `x` over ascending `xs`, constant outside. */
function interpolate(xs: readonly number[], ys: readonly number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  const last = xs.length - 1;
  if (x >= xs[last]) return ys[last];
  let i = 0;
  while (x > xs[i + 1]) i++;
  return ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / (xs[i + 1] - xs[i]);
}

/** Jarque-Bera statistic of `n` standard normal draws. */
function simulatedStatistic(n: number, normal: () => number, z: Float64Array): number {
  let mean = 0;
  for (let i = 0; i < n; i++) mean += z[i] = normal();
  mean /= n;
  let [m2, m3, m4] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const d = z[i] - mean;
    const d2 = d * d;
    m2 += d2;
    m3 += d2 * d;
    m4 += d2 * d2;
  }
  const skew2 = (n * m3 * m3) / (m2 * m2 * m2);
  const excess = (n * m4) / (m2 * m2) - 3;
  return (n / 6) * (skew2 + (excess * excess) / 4);
}

const LEAST_LEVEL = JB_LEVELS[0];

/**
 * Jarque-Bera test of normality with small-sample critical values (MATLAB `jbtest`).
 *
 * The p-value comes from a table of simulated critical values (sample sizes 4 to 2000, levels 0.001
 * to 0.99; script `statistics/scripts/tables/jarque-bera-table.py`), interpolated in the size and in
 * the logarithm of the level; above 2000 the table is continued toward the chi-square limit. The
 * table ends at 0.001: a smaller p-value is returned as 0.001. `jarqueBera` gives the asymptotic
 * p-value.
 *
 * @param x - Sample with at least 4 values; NaN values are left out
 * @param options - `alpha`, and `mctol` for a simulation
 *
 * @example
 * ```ts
 * jbtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // true
 * ```
 */
export function jbtest(x: Sample, options: JbtestOptions = {}): JbtestResult {
  const fn = 'jbtest';
  assertOptions(fn, options, ['alpha', 'mctol', 'stream', 'seed']);
  const alpha = readAlpha(fn, options.alpha);
  const data = Array.from(numberVector(fn, x)).filter((v) => !Number.isNaN(v));
  const n = data.length;
  if (n < JB_SIZES[0]) throw new RangeError(`${fn}: at least ${JB_SIZES[0]} values are needed`);
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: x must be finite`);
  const { statistic } = jarqueBera(data);

  if (options.mctol !== undefined) {
    const { mctol } = options;
    if (typeof mctol !== 'number') throw new TypeError(`${fn}: mctol must be a number`);
    if (!(mctol > 0 && mctol < 1)) throw new RangeError(`${fn}: mctol must be in (0, 1)`);
    const { bitGenerator } = streamOf(fn, options);
    const normal = (): number => zigguratNormal(bitGenerator);
    const buffer = new Float64Array(n);
    const simulated: number[] = [];
    let above = 0;
    let pValue: number;
    let se: number;
    do {
      for (let i = 0; i < 1000; i++) {
        const s = simulatedStatistic(n, normal, buffer);
        if (s >= statistic) above++;
        simulated.push(s);
      }
      // (above + 1) / (count + 1) never claims a p-value of 0.
      pValue = (above + 1) / (simulated.length + 1);
      se = Math.sqrt((pValue * (1 - pValue)) / simulated.length);
    } while (se > mctol && simulated.length < 1e7);
    simulated.sort((a, b) => a - b);
    const criticalValue =
      simulated[Math.min(simulated.length - 1, Math.ceil((1 - alpha) * simulated.length))];
    return { h: pValue <= alpha, pValue, statistic, criticalValue };
  }

  if (alpha < LEAST_LEVEL) {
    throw new RangeError(`${fn}: alpha below ${LEAST_LEVEL} needs a simulation (option mctol)`);
  }
  // Ascending levels have descending critical values; the statistic 0 has the p-value 1.
  const levels = [...JB_LEVELS, 1];
  const critical = [...criticalRow(n), 0];
  const logLevels = levels.map(Math.log);
  const pValue =
    statistic >= critical[0]
      ? LEAST_LEVEL
      : Math.exp(interpolate([...critical].reverse(), [...logLevels].reverse(), statistic));
  const criticalValue = interpolate(logLevels, critical, Math.log(alpha));
  return { h: statistic >= criticalValue, pValue, statistic, criticalValue };
}
