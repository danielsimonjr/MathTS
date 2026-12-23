import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { gumbelDist } from '../families/gumbel.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { type Distribution } from '../families/types.js';
import { isDistribution } from '../named-distributions/is-distribution.js';
import { readAlpha, type TestDecision } from '../matlab-procedures/location-scale-tests.js';
import { type StreamOptions, streamOf } from '../matlab-procedures/random-stream.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import { kolmogorovSf, smirnovSurvival } from '../tests-of-significance/kolmogorov-distribution.js';
import { criticalPoint } from './studentized-maximum.js';
import { LILLIEFORS_LEVELS, LILLIEFORS_SIZES, LILLIEFORS_TABLES } from './lilliefors-table.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Alternative of {@link kstest}, with the MATLAB names. */
export type KstestTail = 'unequal' | 'larger' | 'smaller';

/** Options of {@link kstest}. */
export interface KstestOptions {
  /**
   * Hypothesized distribution: a distribution object, a distribution function, or a table of
   * `[x, F(x)]` rows that is interpolated linearly. Default: the standard normal distribution.
   */
  cdf?: Distribution | ((x: number) => number) | readonly (readonly [number, number])[];
  /** Significance level (default 0.05). */
  alpha?: number;
  /**
   * Alternative: the distribution function of the data is `'unequal'` to (default), `'larger'`
   * than, or `'smaller'` than the hypothesized one.
   */
  tail?: KstestTail;
}

/** Result of {@link kstest} and {@link lillietest}. */
export interface KstestResult extends TestDecision {
  /** Kolmogorov-Smirnov statistic. */
  statistic: number;
  /** Critical value: the test rejects when the statistic is at least this large. */
  criticalValue: number;
}

function sortedSample(fn: string, x: Sample, least: number): number[] {
  const v = Array.from(numberVector(fn, x))
    .filter((a) => !Number.isNaN(a))
    .sort((a, b) => a - b);
  if (v.length < least) {
    throw new RangeError(`${fn}: x must have at least ${least} values that are not NaN`);
  }
  return v;
}

/** `max(S - F)` and `max(F - S)` of a sorted sample. */
function distances(sorted: readonly number[], F: (x: number) => number): [number, number] {
  const n = sorted.length;
  let above = 0;
  let below = 0;
  for (let i = 0; i < n; i++) {
    const p = F(sorted[i]);
    if (!(p >= 0 && p <= 1)) {
      throw new RangeError(`kstest: the distribution function gave ${p} at ${sorted[i]}`);
    }
    above = Math.max(above, (i + 1) / n - p);
    below = Math.max(below, p - i / n);
  }
  return [above, below];
}

function tableFunction(table: readonly (readonly [number, number])[]): (x: number) => number {
  const rows = table.map(([x, F]) => [x, F] as const).sort((a, b) => a[0] - b[0]);
  if (rows.length < 2 || rows.some((r) => !r.every((v) => typeof v === 'number'))) {
    throw new TypeError('kstest: a table needs at least two [x, F(x)] rows of numbers');
  }
  return (x) => {
    const last = rows.length - 1;
    if (x < rows[0][0] || x > rows[last][0]) {
      throw new RangeError('kstest: the table must cover all the data');
    }
    let i = 0;
    while (i < last - 1 && rows[i + 1][0] < x) i++;
    const [[x0, F0], [x1, F1]] = [rows[i], rows[i + 1]];
    return x1 === x0 ? F1 : F0 + ((F1 - F0) * (x - x0)) / (x1 - x0);
  };
}

/**
 * One-sample Kolmogorov-Smirnov test (MATLAB `kstest`) with exact p-values and critical values for
 * every sample size and tail. NaN values are left out. `kolmogorovSmirnovTest` is the SciPy form.
 *
 * @param x - Sample
 * @param options - Hypothesized distribution, `alpha` and `tail`
 *
 * @example
 * ```ts
 * kstest([-1, 0, 1]).statistic; // 0.17467...
 * ```
 */
export function kstest(x: Sample, options: KstestOptions = {}): KstestResult {
  const fn = 'kstest';
  assertOptions(fn, options, ['cdf', 'alpha', 'tail']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = options.tail ?? 'unequal';
  if (tail !== 'unequal' && tail !== 'larger' && tail !== 'smaller') {
    throw new TypeError(`${fn}: tail must be 'unequal', 'larger' or 'smaller'`);
  }
  const { cdf } = options;
  let F: (x: number) => number;
  if (cdf === undefined) F = (v) => normalSfStd(-v);
  else if (typeof cdf === 'function') F = cdf;
  else if (Array.isArray(cdf)) F = tableFunction(cdf);
  else if (isDistribution(cdf)) F = (v) => cdf.cdf(v);
  else throw new TypeError(`${fn}: cdf must be a distribution, a function or a table`);
  const sorted = sortedSample(fn, x, 1);
  const n = sorted.length;
  const [above, below] = distances(sorted, F);
  const statistic = tail === 'unequal' ? Math.max(above, below) : tail === 'larger' ? above : below;
  const survival = (d: number): number =>
    tail === 'unequal' ? kolmogorovSf(n, d) : smirnovSurvival(n, d);
  const pValue = survival(statistic);
  return { h: pValue <= alpha, pValue, statistic, criticalValue: criticalPoint(survival, alpha) };
}

/** Family of {@link lillietest}. */
export type LillietestDistribution = 'normal' | 'exponential' | 'extreme value';

/** Options of {@link lillietest}. */
export interface LillietestOptions extends StreamOptions {
  /** Family whose parameters are estimated from the data (default `'normal'`). */
  distribution?: LillietestDistribution;
  /** Significance level (default 0.05). */
  alpha?: number;
  /**
   * Number of simulated samples for the p-value and the critical value. Without it they come from
   * the table.
   */
  replicates?: number;
}

/**
 * Maximum likelihood fit `[mu, sigma]` of the extreme value (minimum) law. The rate `b = 1/sigma`
 * is the root of `sum(x w)/sum(w) - mean - 1/b` with `w = exp(b x)`, which increases with `b`.
 */
function extremeValueFit(sorted: readonly number[], mean: number): [number, number] {
  const n = sorted.length;
  const top = sorted[n - 1];
  const variance = sorted.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  let b = Math.PI / Math.sqrt(6 * variance);
  let [lo, hi] = [0, Infinity];
  for (let i = 0; i < 200; i++) {
    let [w0, w1, w2] = [0, 0, 0];
    for (const v of sorted) {
      const w = Math.exp(b * (v - top));
      w0 += w;
      w1 += w * (v - top);
      w2 += w * (v - top) ** 2;
    }
    const center = w1 / w0;
    const g = center + top - mean - 1 / b;
    if (g > 0) hi = b;
    else lo = b;
    let next = b - g / (w2 / w0 - center * center + 1 / (b * b));
    if (!(next > lo && next < hi)) next = hi === Infinity ? 2 * b : (lo + hi) / 2;
    const done = Math.abs(next - b) <= 1e-14 * b;
    b = next;
    if (done) break;
  }
  const total = sorted.reduce((s, v) => s + Math.exp(b * (v - top)), 0);
  return [top + Math.log(total / n) / b, 1 / b];
}

/** The statistic: the distance to the family member that was estimated from the sorted sample. */
function lillieforsStatistic(sorted: readonly number[], family: LillietestDistribution): number {
  const n = sorted.length;
  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  if (family === 'exponential') {
    return Math.max(...distances(sorted, (v) => -Math.expm1(-v / mean)));
  }
  if (family === 'normal') {
    const sd = Math.sqrt(sorted.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
    return Math.max(...distances(sorted, (v) => normalSfStd(-(v - mean) / sd)));
  }
  const [mu, sigma] = extremeValueFit(sorted, mean);
  return Math.max(...distances(sorted, (v) => -Math.expm1(-Math.exp((v - mu) / sigma))));
}

/** Scale that makes the statistic nearly free of `n` (Stephens 1974). */
const stabilizer = (n: number): number => Math.sqrt(n) - 0.01 + 0.85 / Math.sqrt(n);

/** Quantiles of the scaled statistic at the table levels, interpolated in `1/sqrt(n)`. */
function tableRow(family: LillietestDistribution, n: number): number[] {
  const table = LILLIEFORS_TABLES[family];
  const last = LILLIEFORS_SIZES.length - 1;
  if (n >= LILLIEFORS_SIZES[last]) return table[last].slice();
  let i = 0;
  while (LILLIEFORS_SIZES[i + 1] < n) i++;
  const at = (size: number): number => 1 / Math.sqrt(size);
  const w =
    (at(n) - at(LILLIEFORS_SIZES[i])) / (at(LILLIEFORS_SIZES[i + 1]) - at(LILLIEFORS_SIZES[i]));
  return table[i].map((v, j) => v + w * (table[i + 1][j] - v));
}

/**
 * Lilliefors test (MATLAB `lillietest`): a Kolmogorov-Smirnov test against a family whose
 * parameters are estimated from the data.
 *
 * The null distribution has no closed form. By default the p-value and the critical value are
 * interpolated in a simulated table (generator: `lilliefors-table.py` with the tests); the standard
 * error of a p-value near 0.05 is 0.0004 to 0.001, and p-values are limited to `[0.001, 0.99]`
 * (MATLAB: `[0.001, 0.5]`). With `replicates` they are simulated for the size of the sample. NaN values are left out.
 *
 * @param x - Sample of at least 4 values
 * @param options - Family, `alpha`, `replicates`, and `seed` or `stream`
 *
 * @example
 * ```ts
 * lillietest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // true
 * ```
 */
export function lillietest(x: Sample, options: LillietestOptions = {}): KstestResult {
  const fn = 'lillietest';
  assertOptions(fn, options, ['distribution', 'alpha', 'replicates', 'seed', 'stream']);
  const alpha = readAlpha(fn, options.alpha);
  const family = options.distribution ?? 'normal';
  if (!Object.hasOwn(LILLIEFORS_TABLES, family)) {
    throw new TypeError(`${fn}: distribution must be 'normal', 'exponential' or 'extreme value'`);
  }
  const sorted = sortedSample(fn, x, 4);
  const n = sorted.length;
  if (sorted.some((v) => !Number.isFinite(v))) throw new RangeError(`${fn}: x must be finite`);
  if (sorted[0] === sorted[n - 1]) throw new RangeError(`${fn}: x must not be constant`);
  if (family === 'exponential' && sorted[0] < 0) {
    throw new RangeError(`${fn}: an exponential sample must not be negative`);
  }
  const statistic = lillieforsStatistic(sorted, family);

  if (options.replicates !== undefined) {
    const B = options.replicates;
    if (!Number.isInteger(B) || B < 1) {
      throw new RangeError(`${fn}: replicates must be a positive integer`);
    }
    const generator = streamOf(fn, options);
    const minimum = gumbelDist(0, 1);
    const draw = (): number => {
      if (family === 'normal') return zigguratNormal(generator.bitGenerator);
      if (family === 'exponential') return -Math.log1p(-generator.random());
      return -minimum.quantile(1 - generator.random());
    };
    const simulated = Array.from({ length: B }, () =>
      lillieforsStatistic(
        Array.from({ length: n }, draw).sort((a, b) => a - b),
        family
      )
    ).sort((a, b) => a - b);
    const beyond = simulated.filter((d) => d >= statistic).length;
    const pValue = (beyond + 1) / (B + 1);
    const criticalValue = simulated[Math.min(B - 1, Math.ceil((1 - alpha) * B))];
    return { h: pValue <= alpha, pValue, statistic, criticalValue };
  }

  const row = tableRow(family, n);
  const scale = stabilizer(n);
  const z = statistic * scale;
  const last = LILLIEFORS_LEVELS.length - 1;
  // The table runs from the smallest level (largest quantile) to the largest level.
  let pValue: number;
  if (z >= row[0]) pValue = LILLIEFORS_LEVELS[0];
  else if (z <= row[last]) pValue = LILLIEFORS_LEVELS[last];
  else {
    let i = 0;
    while (row[i + 1] > z) i++;
    const w = (row[i] - z) / (row[i] - row[i + 1]);
    pValue = Math.exp(
      Math.log(LILLIEFORS_LEVELS[i]) * (1 - w) + Math.log(LILLIEFORS_LEVELS[i + 1]) * w
    );
  }
  let criticalValue = NaN;
  if (alpha >= LILLIEFORS_LEVELS[0] && alpha <= LILLIEFORS_LEVELS[last]) {
    let i = 0;
    while (i < last - 1 && LILLIEFORS_LEVELS[i + 1] < alpha) i++;
    const [a, b] = [Math.log(LILLIEFORS_LEVELS[i]), Math.log(LILLIEFORS_LEVELS[i + 1])];
    const w = (Math.log(alpha) - a) / (b - a);
    criticalValue = (row[i] + w * (row[i + 1] - row[i])) / scale;
  }
  return { h: pValue <= alpha, pValue, statistic, criticalValue };
}
