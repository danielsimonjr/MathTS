import { normalSfStd, normalQuantileStdAccurate } from '../families/family-core/tail-math.js';
import { assertOptions, normalizedWeights } from '../families/parametric-families/data-families.js';
import { prctile } from '../descriptive-measures/quantile-extra.js';
import {
  bootstrp,
  columnsOf,
  flattenStatistic,
  type BootstrpOptions,
} from '../matlab-procedures/resampling.js';
import { streamOf } from '../matlab-procedures/random-stream.js';

/**
 * Kind of bootstrap interval: `'bca'` (bias corrected and accelerated), `'norm'` (normal, with the
 * bootstrap bias and standard error), `'per'` (percentile), `'cper'` (bias corrected percentile)
 * and `'stud'` (bootstrap-t). The long MATLAB names are possible too.
 */
export type BootciType =
  | 'bca'
  | 'norm'
  | 'per'
  | 'cper'
  | 'stud'
  | 'normal'
  | 'percentile'
  | 'corrected percentile'
  | 'student';

/** Options of {@link bootci}. */
export interface BootciOptions extends BootstrpOptions {
  /** Significance level: the confidence is `1 - alpha` (default 0.05). */
  alpha?: number;
  /** Kind of the interval (default `'bca'`). */
  type?: BootciType;
  /** For `'stud'`: size of the inner bootstrap that gives each standard error (default 100). */
  nbootstd?: number;
  /** For `'stud'`: standard error of the statistic of a sample, instead of an inner bootstrap. */
  stderr?: (...samples: never[]) => unknown;
}

/** Result of {@link bootci}. */
export interface BootciResult {
  /** Lower and upper limits, with one entry for each number of the statistic. */
  ci: [number[], number[]];
  /** `nboot x p` matrix: row `b` holds the statistic of resample `b`. */
  bootstat: number[][];
}

const SHORT_NAMES: Readonly<Record<BootciType, 'bca' | 'norm' | 'per' | 'cper' | 'stud'>> = {
  bca: 'bca',
  norm: 'norm',
  normal: 'norm',
  per: 'per',
  percentile: 'per',
  cper: 'cper',
  'corrected percentile': 'cper',
  stud: 'stud',
  student: 'stud',
};

const mean = (x: readonly number[]): number => x.reduce((a, b) => a + b, 0) / x.length;
const deviation = (x: readonly number[]): number => {
  const m = mean(x);
  return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1));
};
const normalCdf = (z: number): number => normalSfStd(-z);
const columns = (rows: readonly (readonly number[])[]): number[][] =>
  rows[0].map((_, j) => rows.map((row) => row[j]));

/** Normal quantile of the share of the replicates below the statistic; ties count one half. */
const biasCorrection = (replicates: readonly number[], value: number): number =>
  normalQuantileStdAccurate(
    replicates.reduce((acc, v) => acc + (v < value ? 1 : v === value ? 0.5 : 0), 0) /
      replicates.length
  );

/** Acceleration from the jackknife values (DiCiccio and Efron 1996). */
function acceleration(jackknifed: readonly number[], weights: readonly number[]): number {
  const center = jackknifed.reduce((acc, v, i) => acc + weights[i] * v, 0);
  let [second, third] = [0, 0];
  jackknifed.forEach((v, i) => {
    const score = center - v;
    second += weights[i] * score ** 2;
    third += weights[i] * score ** 3;
  });
  return second === 0 ? 0 : third / second ** 1.5 / Math.sqrt(jackknifed.length) / 6;
}

/**
 * Bootstrap confidence interval of a statistic (MATLAB `bootci`).
 *
 * The resamples are those of `bootstrp` with the same seed: an observation is an element of a
 * vector or a row of a matrix, and `{ sets }` holds several data sets that are resampled together.
 * The percentiles are those of `prctile`. `bootstrapCI` is the SciPy form of this function: one
 * number as the statistic, and independent samples.
 *
 * @param nboot - Number of resamples
 * @param bootfun - Statistic: a number or an array of numbers from the resampled data
 * @param data - One data set, or `{ sets }` for several
 * @param options - `alpha`, `type`, `nbootstd`, `stderr`, `weights`, and the random stream
 * @returns The limits and the replicates
 *
 * @example
 * ```ts
 * const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
 * const { ci } = bootci(2000, mean, [2, 4, 4, 5, 7, 9], { type: 'per', seed: 1 });
 * ci[0][0] < 5 && 5 < ci[1][0]; // true
 * ```
 */
export function bootci<T>(
  nboot: number,
  bootfun: (sample: T[]) => unknown,
  data: readonly T[],
  options?: BootciOptions
): BootciResult;
export function bootci<S extends readonly (readonly unknown[])[]>(
  nboot: number,
  bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][] }) => unknown,
  data: { sets: readonly [...S] },
  options?: BootciOptions
): BootciResult;
export function bootci(
  nboot: number,
  bootfun: (...samples: never[]) => unknown,
  data: readonly unknown[] | { sets: readonly (readonly unknown[])[] },
  options: BootciOptions = {}
): BootciResult {
  const fn = 'bootci';
  assertOptions(fn, options, ['alpha', 'type', 'nbootstd', 'stderr', 'weights', 'stream', 'seed']);
  const { alpha = 0.05, type = 'bca', nbootstd, stderr, weights } = options;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  if (typeof type !== 'string') throw new TypeError(`${fn}: type must be a string`);
  if (!Object.hasOwn(SHORT_NAMES, type)) {
    throw new RangeError(`${fn}: unknown type '${String(type)}' (bca, norm, per, cper or stud)`);
  }
  const kind = SHORT_NAMES[type];
  if (kind !== 'stud' && (nbootstd !== undefined || stderr !== undefined)) {
    throw new TypeError(`${fn}: nbootstd and stderr need the type 'stud'`);
  }
  if (nbootstd !== undefined && stderr !== undefined) {
    throw new TypeError(`${fn}: give nbootstd or stderr, not both`);
  }
  if (stderr !== undefined && typeof stderr !== 'function') {
    throw new TypeError(`${fn}: stderr must be a function`);
  }
  if (typeof bootfun !== 'function') throw new TypeError(`${fn}: bootfun must be a function`);
  type Statistic = (...samples: unknown[][]) => unknown;
  const statisticOf = bootfun as Statistic;
  const errorFunction = stderr as Statistic | undefined;
  const sets = columnsOf(fn, data);
  const n = sets[0].length;
  if (n < 2) throw new RangeError(`${fn}: data must have at least 2 observations`);
  const apply = (f: Statistic, index?: readonly number[]): number[] =>
    flattenStatistic(fn, f(...sets.map((s) => (index ? index.map((i) => s[i]) : s.slice()))));
  const stream = streamOf(fn, options);
  const { bootstat, bootsam } = bootstrp(nboot, statisticOf, { sets }, { weights, stream });
  const statistic = apply(statisticOf);
  if (bootstat.some((row) => row.length !== statistic.length)) {
    throw new RangeError(`${fn}: bootfun must always return the same number of values`);
  }
  const replicates = columns(bootstat);
  const z = normalQuantileStdAccurate(alpha / 2);
  const between = (values: readonly number[], low: number, high: number): [number, number] => [
    prctile(values, 100 * low),
    prctile(values, 100 * high),
  ];

  let limits: [number, number][];
  if (kind === 'norm') {
    limits = replicates.map((values, j) => {
      const center = 2 * statistic[j] - mean(values);
      const half = -z * deviation(values);
      return [center - half, center + half];
    });
  } else if (kind === 'per') {
    limits = replicates.map((values) => between(values, alpha / 2, 1 - alpha / 2));
  } else if (kind === 'cper') {
    limits = replicates.map((values, j) => {
      const z0 = biasCorrection(values, statistic[j]);
      return between(values, normalCdf(2 * z0 + z), normalCdf(2 * z0 - z));
    });
  } else if (kind === 'bca') {
    const shares = normalizedWeights(fn, weights, n);
    const all = Array.from({ length: n }, (_, i) => i);
    const jackknifed = columns(
      all.map((i) =>
        apply(
          statisticOf,
          all.filter((j) => j !== i)
        )
      )
    );
    limits = replicates.map((values, j) => {
      const z0 = biasCorrection(values, statistic[j]);
      const a = acceleration(jackknifed[j], shares);
      const level = (q: number): number =>
        Math.abs(z0) === Infinity ? normalCdf(z0) : normalCdf(z0 + (z0 + q) / (1 - a * (z0 + q)));
      return between(values, level(z), level(-z));
    });
  } else {
    const inner = nbootstd ?? 100;
    if (inner < 2) throw new RangeError(`${fn}: nbootstd must be at least 2`);
    const errorOf = (index?: readonly number[]): number[] => {
      if (errorFunction) {
        const out = apply(errorFunction, index);
        if (out.length !== statistic.length) {
          throw new RangeError(`${fn}: stderr must return one value for each statistic`);
        }
        return out;
      }
      const drawn = sets.map((s) => (index ? index.map((i) => s[i]) : s));
      return columns(bootstrp(inner, statisticOf, { sets: drawn }, { stream }).bootstat).map(
        deviation
      );
    };
    const errors = bootstat.map((_, b) => errorOf(bootsam.map((row) => row[b])));
    const own = errorFunction ? errorOf() : replicates.map(deviation);
    limits = replicates.map((values, j) => {
      const pivots = values.map((v, b) => (v - statistic[j]) / errors[b][j]);
      const [low, high] = between(pivots, alpha / 2, 1 - alpha / 2);
      return [statistic[j] - high * own[j], statistic[j] - low * own[j]];
    });
  }
  return { ci: [limits.map((l) => l[0]), limits.map((l) => l[1])], bootstat };
}
