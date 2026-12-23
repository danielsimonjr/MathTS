import { type MultivariateDistribution, type f64 } from '../families/types.js';
import { readPoint } from '../families/joint-families/joint-distribution.js';
import { vectorSampler } from '../families/multivariate-families/vector-sampler.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { requirePositive } from '../families/parametric-families/family-helper.js';
import { createRng } from '../probability-laws/seeded.js';
import { validateSpatialMatrix } from '../spatial-clustering/validation.js';
import {
  kernelModel,
  mixtureModel,
  normalModel,
  tableModel,
  treeModel,
  type DensityModel,
} from './density-models.js';

/** Methods of {@link learnDistribution}. */
export type LearnDistributionMethod =
  'multinormal' | 'gaussianMixture' | 'kernelDensity' | 'decisionTree' | 'contingencyTable';

/** Options of {@link learnDistribution}. */
export interface LearnDistributionOptions {
  /** Density model (default: the one with the largest cross-validated likelihood). */
  method?: LearnDistributionMethod;
  /** Number of components of `'gaussianMixture'` (default: the number with the least BIC). */
  components?: number;
  /** Bandwidth of `'kernelDensity'`, one number or one for each variable (default: Silverman). */
  bandwidth?: number | readonly number[];
  /** Least number of observations of a leaf of `'decisionTree'` (default: about `sqrt(n) / 2`). */
  minLeaf?: number;
  /** Bins of each variable of `'contingencyTable'` (default: from the number of observations). */
  bins?: number;
  /** Count that `'contingencyTable'` adds to every cell (default 1). */
  smoothing?: number;
  /** Seed of the starting points and of the folds (default 0, so results repeat). */
  seed?: number;
}

/** A distribution that was learned from examples (Wolfram `LearnedDistribution`). */
export interface LearnedDistribution extends MultivariateDistribution {
  /** Method of the model. */
  readonly method: LearnDistributionMethod;
  /** Number of variables. */
  readonly dimension: number;
  /** Number of examples. */
  readonly sampleCount: number;
  /** Mean log density of the examples. */
  readonly meanLogLikelihood: f64;
  /** Settings that the fit used or found, for example the number of components. */
  readonly details: Readonly<Record<string, unknown>>;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
  /**
   * Probability that a random vector of the model has a density of at most that of `x`, from
   * `samples` draws (default 1,000): near 0 for an anomaly. Wolfram: `RarerProbability`.
   */
  rarerProbability: (x: number[], options?: { samples?: number; seed?: number }) => f64;
}

const METHODS: readonly LearnDistributionMethod[] = [
  'multinormal',
  'gaussianMixture',
  'kernelDensity',
  'decisionTree',
  'contingencyTable',
];

const FOLDS = 5;
const MAX_COMPONENTS = 10;

/** Read an optional positive integer. */
function count(fn: string, name: string, value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  return value;
}

/**
 * Learn a probability distribution from examples of numeric variables.
 * Wolfram: `LearnDistribution[{example1, example2, ...}, Method -> ...]`; the result is the
 * counterpart of a `LearnedDistribution`, with its density, sampler and `RarerProbability`.
 *
 * The methods are a multivariate normal law (`'multinormal'`), a Gaussian mixture fitted with the
 * EM algorithm, a Gaussian product kernel at every example (`'kernelDensity'`), a tree of boxes with
 * constant densities (`'decisionTree'`) and a table of equal bins (`'contingencyTable'`). Without a
 * method, five-fold cross-validation selects the one with the largest likelihood.
 *
 * @param examples - Finite numbers, or rows of finite numbers; at least 2 examples
 * @param options - Method and its settings
 * @returns A {@link LearnedDistribution}
 *
 * @example
 * ```ts
 * const d = learnDistribution([[0, 1], [1, 3], [2, 2]], { method: 'multinormal' });
 * d.mean; // [1, 2]
 * ```
 */
export function learnDistribution(
  examples: ArrayLike<number> | readonly (readonly number[])[],
  options: LearnDistributionOptions = {}
): LearnedDistribution {
  const fn = 'learnDistribution';
  assertOptions(fn, options, [
    'method',
    'components',
    'bandwidth',
    'minLeaf',
    'bins',
    'smoothing',
    'seed',
  ]);
  if (examples === null || typeof examples !== 'object' || !(examples.length > 0)) {
    throw new TypeError(`${fn}: examples must be a non-empty array`);
  }
  const input: readonly unknown[] = Array.from<unknown>(examples);
  const rows = validateSpatialMatrix(
    typeof input[0] === 'number' ? input.map((v) => [v]) : input,
    fn,
    'examples'
  );
  if (!rows.every((r) => r.every(Number.isFinite))) {
    throw new RangeError(`${fn}: the examples must be finite`);
  }
  const [n, d] = [rows.length, rows[0].length];
  if (n < 2) throw new RangeError(`${fn}: at least 2 examples are necessary`);

  const { method, seed = 0, smoothing = 1 } = options;
  if (method !== undefined && !METHODS.includes(method)) {
    throw new TypeError(`${fn}: method must be one of ${METHODS.join(', ')}`);
  }
  if (typeof seed !== 'number') throw new TypeError(`${fn}: seed must be a number`);
  const components = count(fn, 'components', options.components);
  const bins = count(fn, 'bins', options.bins);
  const minLeaf = count(fn, 'minLeaf', options.minLeaf);
  if (typeof smoothing !== 'number') throw new TypeError(`${fn}: smoothing must be a number`);
  if (!(smoothing >= 0) || smoothing === Infinity) {
    throw new RangeError(`${fn}: smoothing must be a finite number >= 0`);
  }
  if (components !== undefined && components > n) {
    throw new RangeError(`${fn}: more components than examples`);
  }
  const given = options.bandwidth;
  const bandwidth =
    given === undefined
      ? undefined
      : typeof given === 'number'
        ? new Array<number>(d).fill(given)
        : readPoint(fn, given, d);
  bandwidth?.forEach((h) => requirePositive(fn, 'bandwidth', h));

  const fit = (kind: LearnDistributionMethod, data: number[][]): DensityModel => {
    switch (kind) {
      case 'multinormal':
        return normalModel(data);
      case 'gaussianMixture':
        return mixtureModel(data, components, MAX_COMPONENTS, seed);
      case 'kernelDensity':
        return kernelModel(data, bandwidth);
      case 'decisionTree':
        return treeModel(data, minLeaf ?? Math.max(2, Math.ceil(Math.sqrt(data.length) / 2)));
      case 'contingencyTable':
        return tableModel(data, bins, smoothing);
    }
  };
  const chosen = method ?? selectMethod(rows, fit, seed, components ?? 1);
  const model = fit(chosen, rows);
  const logpdf = (point: number[]): f64 => {
    const x = readPoint(fn, point, d);
    return x.some(Number.isNaN) ? NaN : model.logpdf(x);
  };
  /** Mean of `-ln f` over random vectors of the model. */
  const logDensities = (size: number, from: number): f64[] => {
    const rng = createRng(from);
    return Array.from({ length: size }, () => model.logpdf(model.draw(rng)));
  };
  return {
    method: chosen,
    dimension: d,
    sampleCount: n,
    details: model.details,
    meanLogLikelihood: rows.reduce((s, r) => s + model.logpdf(r), 0) / n,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: model.mean,
    cov: model.cov,
    // No closed form exists for a mixture: the mean over 10,000 fixed draws.
    entropy: () => -logDensities(10_000, seed).reduce((s, v) => s + v / 10_000, 0),
    sampleWith: vectorSampler(model.draw),
    rarerProbability: (x, settings = {}) => {
      assertOptions('rarerProbability', settings, ['samples', 'seed']);
      const size = count('rarerProbability', 'samples', settings.samples) ?? 1000;
      const level = logpdf(x);
      if (Number.isNaN(level)) return NaN;
      const rarer = logDensities(size, settings.seed ?? seed).filter((v) => v <= level).length;
      return rarer / size;
    },
  };
}

/** The method with the largest likelihood of the examples that a fold leaves out. */
function selectMethod(
  rows: number[][],
  fit: (kind: LearnDistributionMethod, data: number[][]) => DensityModel,
  seed: number,
  needed: number
): LearnDistributionMethod {
  const n = rows.length;
  const folds = Math.min(FOLDS, n);
  if (n - Math.ceil(n / folds) < Math.max(2, needed)) return 'multinormal';
  const rng = createRng(seed);
  const order = rows.map((r) => ({ r, key: rng() })).sort((a, b) => a.key - b.key);
  let best: { kind: LearnDistributionMethod; score: f64 } = {
    kind: 'multinormal',
    score: -Infinity,
  };
  for (const kind of METHODS) {
    let score = 0;
    for (let f = 0; f < folds && score > -Infinity; f++) {
      const model = fit(
        kind,
        order.filter((_, i) => i % folds !== f).map((o) => o.r)
      );
      for (let i = f; i < n; i += folds) score += model.logpdf(order[i].r);
    }
    // A mixture of one component is the normal law again, up to rounding: keep the simpler model.
    if (score > best.score + 1e-3) best = { kind, score };
  }
  return best.kind;
}
