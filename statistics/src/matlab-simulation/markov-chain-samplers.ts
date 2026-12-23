import { type GaussianMixtureModel } from '../spatial-clustering/vq-partition.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { type StreamOptions, streamOf } from '../matlab-procedures/random-stream.js';

/** A function of one point. */
type PointFunction = (x: number[]) => number;

/** Options that {@link mhsample} and {@link slicesample} share. */
interface ChainOptions extends StreamOptions {
  /** Target density, up to a constant factor. Give `pdf` or `logpdf`. */
  pdf?: PointFunction;
  /** Logarithm of the target density, up to a constant. */
  logpdf?: PointFunction;
  /** Draws to discard before the first kept one (default 0). */
  burnin?: number;
  /** Keep every `thin`-th draw (default 1). */
  thin?: number;
}

/** Options of {@link mhsample}. */
export interface MhsampleOptions extends ChainOptions {
  /** Draws a proposal from the current point; `uniform` gives numbers in `[0, 1)`. */
  proprnd: (x: number[], uniform: () => number) => number[];
  /** Proposal density `q(to, from)`, up to a constant. Needed unless `symmetric` is true. */
  proppdf?: (to: number[], from: number[]) => number;
  /** Logarithm of the proposal density. */
  logproppdf?: (to: number[], from: number[]) => number;
  /** Whether `q(x, y) = q(y, x)` (default `false`). */
  symmetric?: boolean;
}

/** Result of {@link mhsample}. */
export interface MhsampleResult {
  /** The kept points of the chain, as rows. */
  samples: number[][];
  /** Share of accepted proposals, the discarded draws included. */
  acceptanceRate: number;
}

/** Options of {@link slicesample}. */
export interface SlicesampleOptions extends ChainOptions {
  /** Initial width of the slice interval, one number or one for each coordinate (default 10). */
  width?: number | ArrayLike<number>;
}

/** Result of {@link slicesample}. */
export interface SlicesampleResult {
  /** The kept points of the chain, as rows. */
  samples: number[][];
  /** Mean number of density evaluations for one update of the whole point. */
  evaluationsPerSample: number;
}

function startPoint(fn: string, initial: unknown): number[] {
  const x = typeof initial === 'number' ? [initial] : initial;
  if (typeof x !== 'object' || x === null || !('length' in x)) {
    throw new TypeError(`${fn}: the start must be a number or an array of numbers`);
  }
  const point: unknown[] = Array.from(x as ArrayLike<unknown>);
  if (point.length === 0) throw new RangeError(`${fn}: the start must not be empty`);
  return point.map((v) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: the start must hold numbers`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: the start must be finite`);
    return v;
  });
}

function integerOption(fn: string, name: string, value: unknown, least: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < least) {
    throw new RangeError(`${fn}: ${name} must be an integer of at least ${least}`);
  }
  return value;
}

/** The log density of the options, with a check that the chain starts where it is positive. */
function logTarget(fn: string, options: ChainOptions, start: number[]): PointFunction {
  const { pdf, logpdf } = options;
  if ((pdf === undefined) === (logpdf === undefined)) {
    throw new TypeError(`${fn}: give either pdf or logpdf`);
  }
  const given = logpdf ?? pdf;
  if (typeof given !== 'function') throw new TypeError(`${fn}: the density must be a function`);
  const target: PointFunction = (x) => {
    const value = logpdf ? given(x) : Math.log(given(x));
    if (typeof value !== 'number') throw new TypeError(`${fn}: the density must return a number`);
    if (Number.isNaN(value) || value === Infinity) {
      throw new RangeError(`${fn}: the density is not defined at [${x.join(', ')}]`);
    }
    return value;
  };
  if (target(start) === -Infinity) {
    throw new RangeError(`${fn}: the density must be positive at the start`);
  }
  return target;
}

/** Run a chain and keep `count` points; `step` returns the next point. */
function runChain(
  fn: string,
  count: number,
  options: ChainOptions,
  start: number[],
  step: (x: number[]) => number[]
): { samples: number[][]; steps: number } {
  const kept = integerOption(fn, 'nsamples', count, 0);
  const burnin = integerOption(fn, 'burnin', options.burnin ?? 0, 0);
  const thin = integerOption(fn, 'thin', options.thin ?? 1, 1);
  let x = start;
  for (let i = 0; i < burnin; i++) x = step(x);
  const samples = Array.from({ length: kept }, () => {
    for (let i = 0; i < thin; i++) x = step(x);
    return x.slice();
  });
  return { samples, steps: burnin + kept * thin };
}

/**
 * Metropolis-Hastings sampler (MATLAB `mhsample`).
 *
 * @param start - Start of the chain: a number, or one number for each coordinate
 * @param nsamples - Number of points to keep
 * @param options - Target density, proposal, `burnin`, `thin`, and `seed` or `stream`
 * @returns The chain and its acceptance rate
 *
 * @example
 * ```ts
 * // Standard normal target with a random-walk proposal
 * mhsample(0, 1000, {
 *   logpdf: ([x]) => -x * x / 2,
 *   proprnd: ([x], uniform) => [x + 4 * uniform() - 2],
 *   symmetric: true,
 *   seed: 1,
 * }).samples.length; // 1000
 * ```
 */
export function mhsample(
  start: number | ArrayLike<number>,
  nsamples: number,
  options: MhsampleOptions
): MhsampleResult {
  const fn = 'mhsample';
  assertOptions(fn, options, [
    'pdf',
    'logpdf',
    'proprnd',
    'proppdf',
    'logproppdf',
    'symmetric',
    'burnin',
    'thin',
    'seed',
    'stream',
  ]);
  const { proprnd, proppdf, logproppdf, symmetric = false } = options;
  if (typeof proprnd !== 'function') throw new TypeError(`${fn}: proprnd must be a function`);
  if (!symmetric && !proppdf && !logproppdf) {
    throw new TypeError(`${fn}: give proppdf or logproppdf, or set symmetric: true`);
  }
  const x0 = startPoint(fn, start);
  const target = logTarget(fn, options, x0);
  const generator = streamOf(fn, options);
  const uniform = (): number => generator.random();
  const logProposal = (to: number[], from: number[]): number => {
    if (symmetric) return 0;
    return logproppdf ? logproppdf(to, from) : Math.log(proppdf?.(to, from) ?? NaN);
  };
  let current = target(x0);
  let accepted = 0;
  const { samples, steps } = runChain(fn, nsamples, options, x0, (x) => {
    const y = proprnd(x.slice(), uniform);
    if (!Array.isArray(y) || y.length !== x.length) {
      throw new TypeError(`${fn}: proprnd must return an array with ${x.length} numbers`);
    }
    const proposed = target(y);
    const logRatio = proposed + logProposal(x, y) - current - logProposal(y, x);
    if (Number.isNaN(logRatio) && proposed !== -Infinity) {
      throw new RangeError(`${fn}: the proposal density must be positive at its own draws`);
    }
    // ln u < logRatio; u = 0 always accepts a possible point.
    if (proposed !== -Infinity && Math.log(uniform()) < logRatio) {
      accepted++;
      current = proposed;
      return y;
    }
    return x;
  });
  return { samples, acceptanceRate: steps === 0 ? NaN : accepted / steps };
}

/**
 * Slice sampler (MATLAB `slicesample`), after Neal (2003).
 *
 * Every step updates the coordinates one by one: it draws a level below the density, steps out
 * from an interval of the given width until both ends are outside the slice, and shrinks the
 * interval to an accepted point. The width affects only the speed. (MATLAB updates all coordinates
 * at once for a multivariate target and does not step out there. Both leave the target invariant.)
 *
 * @param initial - Start of the chain: a number, or one number for each coordinate
 * @param nsamples - Number of points to keep
 * @param options - Target density, `width`, `burnin`, `thin`, and `seed` or `stream`
 * @returns The chain and the mean number of density evaluations
 *
 * @example
 * ```ts
 * slicesample(1, 500, { pdf: ([x]) => (x > 0 ? Math.exp(-x) : 0), seed: 1 }).samples.length; // 500
 * ```
 */
export function slicesample(
  initial: number | ArrayLike<number>,
  nsamples: number,
  options: SlicesampleOptions
): SlicesampleResult {
  const fn = 'slicesample';
  assertOptions(fn, options, ['pdf', 'logpdf', 'width', 'burnin', 'thin', 'seed', 'stream']);
  const x0 = startPoint(fn, initial);
  const width = options.width ?? 10;
  const widths = typeof width === 'number' ? x0.map(() => width) : Array.from(width);
  if (widths.length !== x0.length) {
    throw new RangeError(`${fn}: width must have one entry for each coordinate`);
  }
  if (widths.some((w) => !(w > 0) || w === Infinity)) {
    throw new RangeError(`${fn}: width must be positive and finite`);
  }
  const density = logTarget(fn, options, x0);
  let evaluations = 0;
  const target: PointFunction = (x) => {
    evaluations++;
    return density(x);
  };
  const generator = streamOf(fn, options);
  const uniform = (): number => generator.random();
  let current = density(x0);
  const maxExpansions = 1000;
  const { samples, steps } = runChain(fn, nsamples, options, x0, (from) => {
    const x = from.slice();
    for (let i = 0; i < x.length; i++) {
      const level = current + Math.log(1 - uniform());
      const center = x[i];
      const at = (v: number): number => {
        x[i] = v;
        return target(x.slice());
      };
      let left = center - widths[i] * uniform();
      let right = left + widths[i];
      let expansions = 0;
      while (at(left) > level) {
        left -= widths[i];
        if (++expansions > maxExpansions) break;
      }
      while (at(right) > level) {
        right += widths[i];
        if (++expansions > maxExpansions) break;
      }
      if (expansions > maxExpansions) {
        throw new RangeError(`${fn}: the slice has no end; is the density integrable?`);
      }
      // Each step shrinks the interval around the center, so 10000 steps mean a NaN density.
      for (let shrinks = 0; ; shrinks++) {
        if (shrinks > 10000) {
          throw new RangeError(`${fn}: no point of the slice was found; is the density a number?`);
        }
        const candidate = left + uniform() * (right - left);
        const value = at(candidate);
        if (value > level || candidate === center) {
          current = value;
          break;
        }
        if (candidate < center) left = candidate;
        else right = candidate;
      }
    }
    return x;
  });
  return { samples, evaluationsPerSample: steps === 0 ? 0 : evaluations / steps };
}

/**
 * Posterior probabilities of the components of a Gaussian mixture (MATLAB `posterior`).
 *
 * @param gm - A mixture model: the result of `fitgmdist`, or another object with its `posterior`
 * @param X - Points, as rows
 * @returns One row for each point, with one probability for each component
 *
 * @example
 * ```ts
 * const gm = fitgmdist([[0], [0.2], [0.1], [5], [5.1], [5.3]], 2, { seed: 1 });
 * posterior(gm, [[0.1]])[0]; // close to 1 for one component, and to 0 for the other
 * ```
 */
export function posterior(
  gm: Pick<GaussianMixtureModel, 'posterior'>,
  X: readonly (readonly number[])[]
): number[][] {
  if (typeof gm !== 'object' || gm === null || typeof gm.posterior !== 'function') {
    throw new TypeError('posterior: the first argument must be a Gaussian mixture model');
  }
  if (!Array.isArray(X) || X.some((row) => !Array.isArray(row))) {
    throw new TypeError('posterior: X must be an array of rows');
  }
  return gm.posterior(X);
}
