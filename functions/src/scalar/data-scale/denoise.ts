/**
 * Gaussian-process denoising of a regression target (`denoise` and `Xresampled` in PySR).
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import { fminLbfgsB } from '../../numeric/optimize/unconstrained.js';
import { assertDataColumns } from './data-columns.js';

/** Options of {@link denoiseTarget}. */
export interface DenoiseTargetOptions {
  /** Points at which to read the smoothed target, one column per variable. Default: the data. */
  readonly resampled?: readonly Float64Array[];
  /**
   * Random starts of the likelihood maximization besides the fixed one. Default 10; PySR
   * uses 50. Each evaluation costs `O(rows^3)`.
   */
  readonly restarts?: number;
  /** Seed of the random starts. Default 0. */
  readonly seed?: number;
}

/** Result of {@link denoiseTarget}. */
export interface DenoisedTarget {
  /** `resampled`, or the given columns. */
  readonly columns: readonly Float64Array[];
  /** The smoothed target at `columns`. */
  readonly observed: Float64Array;
  /** One length scale per variable. */
  readonly lengthScales: readonly number[];
  /** Variance of the noise that was removed. */
  readonly noise: number;
  /** Value of the constant kernel. */
  readonly constant: number;
  readonly logMarginalLikelihood: number;
}

/** Bounds of every hyperparameter, and what is added to the diagonal for stability. */
const LOG_BOUND = Math.log(1e5);
const JITTER = 1e-10;

/** Posterior weights and likelihood for one choice of hyperparameters. */
interface KernelFit {
  readonly logLikelihood: number;
  /** Derivative by the logarithm of each hyperparameter. */
  readonly gradient: number[];
  /** `K^-1 y`. */
  readonly weights: Float64Array;
}

/** `exp(-|a - b|^2 / 2)` with every variable divided by its length scale. */
function similarity(
  a: readonly Float64Array[],
  i: number,
  b: readonly Float64Array[],
  j: number,
  lengthScales: readonly number[]
): number {
  let sum = 0;
  for (let k = 0; k < a.length; k += 1) {
    const difference = (a[k]![i]! - b[k]![j]!) / lengthScales[k]!;
    sum += difference * difference;
  }
  return Math.exp(-0.5 * sum);
}

/**
 * Fits the kernel `rbf(lengths) + noise * identity + constant` with `theta` the logarithms
 * of `[...lengths, noise, constant]`. `null` when the matrix is not positive definite.
 */
function fitKernel(
  columns: readonly Float64Array[],
  observed: Float64Array,
  theta: readonly number[]
): KernelFit | null {
  const n = observed.length;
  const d = columns.length;
  const values = theta.map(Math.exp);
  const lengths = values.slice(0, d);
  const [noise, constant] = [values[d]!, values[d + 1]!];
  const rbf = new Float64Array(n * n);
  // Cholesky factor L in the lower triangle.
  const lower = new Float64Array(n * n);
  let logDeterminant = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      rbf[i * n + j] = similarity(columns, i, columns, j, lengths);
      let sum = rbf[i * n + j]! + constant + (i === j ? noise + JITTER : 0);
      for (let k = 0; k < j; k += 1) sum -= lower[i * n + k]! * lower[j * n + k]!;
      if (i !== j) {
        lower[i * n + j] = sum / lower[j * n + j]!;
      } else {
        if (!(sum > 0)) return null;
        lower[i * n + i] = Math.sqrt(sum);
        logDeterminant += Math.log(sum);
      }
    }
  }
  // Rows of `inverse` hold the columns of L^-1.
  const inverse = new Float64Array(n * n);
  for (let column = 0; column < n; column += 1) {
    const row = column * n;
    inverse[row + column] = 1 / lower[row + column]!;
    for (let i = column + 1; i < n; i += 1) {
      let sum = 0;
      for (let k = column; k < i; k += 1) sum -= lower[i * n + k]! * inverse[row + k]!;
      inverse[row + i] = sum / lower[i * n + i]!;
    }
  }
  const precision = new Float64Array(n * n);
  const weights = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = 0;
      for (let k = i; k < n; k += 1) sum += inverse[i * n + k]! * inverse[j * n + k]!;
      precision[i * n + j] = sum;
      weights[i]! += sum * observed[j]!;
      if (i !== j) weights[j]! += sum * observed[i]!;
    }
  }
  const gradient = new Array<number>(d + 2).fill(0);
  let fitted = 0;
  for (let i = 0; i < n; i += 1) {
    fitted += weights[i]! * observed[i]!;
    for (let j = 0; j <= i; j += 1) {
      const w = (weights[i]! * weights[j]! - precision[i * n + j]!) * (i === j ? 0.5 : 1);
      const slope = w * rbf[i * n + j]!;
      for (let k = 0; k < d; k += 1) {
        const difference = (columns[k]![i]! - columns[k]![j]!) / lengths[k]!;
        gradient[k]! += slope * difference * difference;
      }
      if (i === j) gradient[d]! += w * noise;
      gradient[d + 1]! += w * constant;
    }
  }
  const logLikelihood = -0.5 * (fitted + logDeterminant + n * Math.log(2 * Math.PI));
  return { logLikelihood, gradient, weights };
}

/**
 * Smooths a target with a Gaussian process, for use before a symbolic regression. The
 * kernel is the one of PySR: a squared exponential with one length scale per variable,
 * plus white noise, plus a constant, all fitted by maximum likelihood.
 *
 * Give `resampled` to read the smoothed target at other points, for example on a grid;
 * then search on `columns` and `observed` of the result.
 *
 * @example
 * ```ts
 * import { denoiseTarget } from '@danielsimonjr/mathts-functions';
 * const x = Float64Array.from({ length: 30 }, (_, i) => i / 5);
 * const noisy = x.map((v, i) => Math.sin(v) + (i % 2 === 0 ? 0.05 : -0.05));
 * const { observed } = denoiseTarget([x], noisy);
 * Math.abs(observed[10]! - Math.sin(2)) < 0.05; // true
 * ```
 */
export function denoiseTarget(
  columns: readonly Float64Array[],
  observed: Float64Array,
  options: DenoiseTargetOptions = {}
): DenoisedTarget {
  assertDataColumns('denoiseTarget', columns, observed.length, observed);
  const { resampled = columns, restarts = 10, seed = 0 } = options;
  if (!Number.isInteger(restarts) || restarts < 0) {
    throw new RangeError(`denoiseTarget: restarts must be an integer >= 0, got ${restarts}`);
  }
  if (resampled.length !== columns.length) {
    throw new RangeError(
      `denoiseTarget: resampled has ${resampled.length} columns, the data has ${columns.length}`
    );
  }
  const points = resampled[0]!.length;
  assertDataColumns('denoiseTarget', resampled, points);

  const d = columns.length;
  const rng = createSeededRng(seed).fork('denoise');
  const starts = [[...new Array<number>(d).fill(0), Math.log(0.1), 0]];
  for (let i = 0; i < restarts; i += 1) {
    starts.push(starts[0]!.map(() => (2 * rng.next() - 1) * LOG_BOUND));
  }
  let last: { readonly theta: readonly number[]; readonly fit: KernelFit | null } | undefined;
  const fitAt = (theta: readonly number[]): KernelFit | null => {
    if (last === undefined || theta.some((value, i) => value !== last!.theta[i])) {
      last = { theta: theta.slice(), fit: fitKernel(columns, observed, theta) };
    }
    return last.fit;
  };
  let best: { theta: readonly number[]; fit: KernelFit } | undefined;
  for (const start of starts) {
    if (fitAt(start) === null) continue;
    const { x } = fminLbfgsB(
      (theta) => -(fitAt(theta)?.logLikelihood ?? -Number.MAX_VALUE),
      start,
      {
        grad: (theta) => (fitAt(theta)?.gradient ?? theta.map(() => 0)).map((g) => -g),
        bounds: start.map((): [number, number] => [-LOG_BOUND, LOG_BOUND]),
        ftol: 1e-15,
        pgtol: 1e-9,
        maxiter: 500,
      }
    );
    const theta = Array.from(x);
    const fit = fitAt(theta);
    if (fit !== null && (best === undefined || fit.logLikelihood > best.fit.logLikelihood)) {
      best = { theta, fit };
    }
  }
  if (best === undefined) {
    throw new RangeError('denoiseTarget: the covariance matrix is not positive definite');
  }
  const { theta, fit } = best;
  const values = theta.map(Math.exp);
  const lengthScales = values.slice(0, d);
  const constant = values[d + 1]!;
  return {
    columns: resampled,
    observed: Float64Array.from({ length: points }, (_, i) =>
      fit.weights.reduce(
        (sum, weight, j) =>
          sum + weight * (similarity(resampled, i, columns, j, lengthScales) + constant),
        0
      )
    ),
    lengthScales,
    noise: values[d]!,
    constant,
    logMarginalLikelihood: fit.logLikelihood,
  };
}
