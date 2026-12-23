import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { normalQuantileStdAccurate } from '../families/family-core/tail-math.js';
import { readAlpha, type TestDecision } from '../matlab-procedures/location-scale-tests.js';
import { streamOf, type StreamOptions } from '../matlab-procedures/random-stream.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import { RJ_DISTANCE, RJ_LEVELS, RJ_SIZES } from './ryan-joiner-table.js';

/** Options of {@link rjtest}. */
export interface RjtestOptions extends StreamOptions {
  /** Significance level (default 0.05). */
  alpha?: number;
  /**
   * Largest standard error of the p-value. When given, the p-value and the critical value come from
   * a new simulation (from `stream` or `seed`) in place of the table.
   */
  mctol?: number;
}

/** Result of {@link rjtest}. */
export interface RjtestResult extends TestDecision {
  /** Ryan-Joiner statistic, a correlation: near 1 for a normal sample. */
  statistic: number;
  /** The test rejects a statistic below this value. */
  criticalValue: number;
}

/** Normal scores of the ranks, divided by their norm. */
function normalScores(n: number): Float64Array {
  const b = Float64Array.from({ length: n }, (_, i) =>
    normalQuantileStdAccurate((i + 0.625) / (n + 0.25))
  );
  const norm = Math.hypot(...b);
  return b.map((v) => v / norm);
}

/** `1 - R` of a sorted sample, or NaN for a constant one. */
function correlationDistance(sorted: Float64Array, scores: Float64Array): number {
  let mean = 0;
  for (const v of sorted) mean += v;
  mean /= sorted.length;
  let [square, cross] = [0, 0];
  for (let i = 0; i < sorted.length; i++) {
    const d = sorted[i] - mean;
    square += d * d;
    cross += d * scores[i];
  }
  if (!(square > 0)) return NaN;
  // 1 - R = |u - b|^2 / 2 for the unit vectors u and b keeps its digits near R = 1.
  const norm = Math.sqrt(square);
  if (cross < 0.5 * norm) return 1 - cross / norm;
  let gap = 0;
  for (let i = 0; i < sorted.length; i++) gap += ((sorted[i] - mean) / norm - scores[i]) ** 2;
  return gap / 2;
}

/** Critical values of `1 - R` at the levels of the table, interpolated in `ln n`. */
function criticalDistances(n: number): number[] {
  // Above the largest size the last two rows continue as a power of n.
  let i = 0;
  while (i < RJ_SIZES.length - 2 && n > RJ_SIZES[i + 1]) i++;
  const w = Math.log(n / RJ_SIZES[i]) / Math.log(RJ_SIZES[i + 1] / RJ_SIZES[i]);
  return RJ_LEVELS.map((_, j) =>
    Math.exp((1 - w) * Math.log(RJ_DISTANCE[i][j]) + w * Math.log(RJ_DISTANCE[i + 1][j]))
  );
}

/** Interpolate `ys` at `x` over ascending `xs`; constant outside. */
function interpolate(xs: readonly number[], ys: readonly number[], x: number): number {
  let i = xs.findIndex((v) => v >= x);
  if (i < 0) return ys[ys.length - 1];
  if (i === 0) return ys[0];
  i--;
  return ys[i] + ((ys[i + 1] - ys[i]) * (x - xs[i])) / (xs[i + 1] - xs[i]);
}

/**
 * Ryan-Joiner test of normality (MATLAB `rjtest`): the correlation of the ordered sample with the
 * normal scores of `(i - 3/8) / (n + 1/4)`, near 1 for a normal sample.
 *
 * The p-value comes from a table of simulated critical values (sizes 3 to 2000, levels 0.001 to
 * 0.99; script `statistics/scripts/tables/ryan-joiner-table.py`). The table ends at 0.001 and 0.99:
 * a p-value outside is returned as that end. `mctol` replaces the table by a simulation.
 *
 * @param x - Sample with at least 3 values; NaN values are left out
 * @param options - `alpha`, and `mctol` for a simulation
 *
 * @example
 * ```ts
 * rjtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // true
 * ```
 */
export function rjtest(
  x: ArrayLike<number> | VectorMatrix,
  options: RjtestOptions = {}
): RjtestResult {
  const fn = 'rjtest';
  assertOptions(fn, options, ['alpha', 'mctol', 'stream', 'seed']);
  const alpha = readAlpha(fn, options.alpha);
  const data = Float64Array.from(numberVector(fn, x))
    .filter((v) => !Number.isNaN(v))
    .sort();
  const n = data.length;
  if (n < RJ_SIZES[0]) throw new RangeError(`${fn}: at least ${RJ_SIZES[0]} values are needed`);
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: x must be finite`);
  const scores = normalScores(n);
  const distance = correlationDistance(data, scores);
  if (Number.isNaN(distance)) {
    throw new RangeError(`${fn}: x must have at least two different values`);
  }
  const result = (pValue: number, critical: number, h: boolean): RjtestResult => ({
    h,
    pValue,
    statistic: 1 - distance,
    criticalValue: 1 - critical,
  });

  if (options.mctol !== undefined) {
    const { mctol } = options;
    if (typeof mctol !== 'number') throw new TypeError(`${fn}: mctol must be a number`);
    if (!(mctol > 0 && mctol < 1)) throw new RangeError(`${fn}: mctol must be in (0, 1)`);
    const { bitGenerator } = streamOf(fn, options);
    const buffer = new Float64Array(n);
    const simulated: number[] = [];
    let beyond = 0;
    let pValue: number;
    let se: number;
    do {
      for (let i = 0; i < 1000; i++) {
        for (let j = 0; j < n; j++) buffer[j] = zigguratNormal(bitGenerator);
        const d = correlationDistance(buffer.sort(), scores);
        if (d >= distance) beyond++;
        simulated.push(d);
      }
      // (beyond + 1) / (count + 1) never claims a p-value of 0.
      pValue = (beyond + 1) / (simulated.length + 1);
      se = Math.sqrt((pValue * (1 - pValue)) / simulated.length);
    } while (se > mctol && simulated.length < 1e7);
    simulated.sort((a, b) => a - b);
    const at = Math.min(simulated.length - 1, Math.ceil((1 - alpha) * simulated.length));
    return result(pValue, simulated[at], pValue <= alpha);
  }

  const [least] = RJ_LEVELS;
  if (alpha < least) {
    throw new RangeError(`${fn}: alpha below ${least} needs a simulation (option mctol)`);
  }
  // Ascending levels have descending distances.
  const critical = criticalDistances(n);
  const logLevels = RJ_LEVELS.map(Math.log);
  const pValue = Math.exp(interpolate([...critical].reverse(), [...logLevels].reverse(), distance));
  const atAlpha = interpolate(logLevels, critical, Math.log(alpha));
  return result(pValue, atAlpha, distance > atAlpha);
}
