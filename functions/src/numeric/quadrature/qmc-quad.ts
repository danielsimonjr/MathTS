/**
 * Quasi-Monte Carlo numerical integration (`qmcQuad`), mirroring `scipy.integrate.qmc_quad`.
 *
 * Uses randomized low-discrepancy engines (`Halton`, `Sobol`, `LatinHypercube`, or any
 * custom {@link QMCEngine} from `@danielsimonjr/mathts-statistics`) across `nEstimates`
 * independent replicates of `nPoints` points each, returning the mean integral estimate and
 * its empirical standard error. Supports `log: true` mode for log-space integrands.
 *
 * @packageDocumentation
 */

import { pairwiseSum } from '@danielsimonjr/mathts-core';
import {
  Halton,
  LatinHypercube,
  QMCEngine,
  Sobol,
  type QMCSeed,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
import { assertAllowedKeys } from '../differentiation/nd-array-utils.js';

/** Named QMC engine shortcut or custom {@link QMCEngine} instance accepted by {@link qmcQuad}. */
export type QmcQuadEngineInput = QMCEngine | 'halton' | 'sobol' | 'lhs';

/** Options for {@link qmcQuad}. */
export interface QmcQuadOptions {
  /** Number of statistically independent QMC replicates (default `8`, matching SciPy). */
  nEstimates?: number;
  /** Number of QMC sample points per replicate (default `1024`, matching SciPy). */
  nPoints?: number;
  /** Custom {@link QMCEngine} or engine name (`'halton'` default, `'sobol'`, `'lhs'`). */
  qrng?: QmcQuadEngineInput;
  /**
   * When `true`, `func` returns `ln(integrand(x))` and the returned `integral` and
   * `standardError` are reported on the natural-log scale (matching SciPy `log=True`).
   */
  log?: boolean;
  /** Optional deterministic seed for reproducible QMC estimates. */
  seed?: QMCSeed;
}

/** Result returned by {@link qmcQuad}. */
export interface QmcQuadResult {
  /** Estimated definite integral (or natural log of the integral when `log: true`). */
  integral: number;
  /** Standard error across the `nEstimates` replicates (`0` when `nEstimates === 1`). */
  standardError: number;
}

const QMC_QUAD_KEYS: ReadonlySet<string> = new Set([
  'nEstimates',
  'nPoints',
  'qrng',
  'log',
  'seed',
]);

/** Numerically stable `log(sum(exp(xs)))` for a non-empty buffer. */
function logSumExpBuffer(xs: Float64Array): number {
  let maxVal = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    if (Number.isNaN(xs[i])) return NaN;
    if (xs[i] > maxVal) maxVal = xs[i];
  }
  if (maxVal === -Infinity) return -Infinity;
  if (maxVal === Infinity) return Infinity;
  let sum = 0;
  for (let i = 0; i < xs.length; i++) {
    sum += Math.exp(xs[i] - maxVal);
  }
  return maxVal + Math.log(sum);
}

/** Spawn a fresh scrambled engine of the same family for replicate index `rep`. */
function spawnEngine(
  qrng: QmcQuadEngineInput | undefined,
  ndim: number,
  rep: number,
  seed: QMCSeed | undefined
): QMCEngine {
  const repSeed: QMCSeed =
    seed === undefined || seed === null
      ? null
      : typeof seed === 'number'
        ? seed + rep * 1000003
        : `${seed}:${rep}`;

  if (qrng instanceof QMCEngine) {
    if (rep === 0) return qrng;
    if (qrng instanceof Sobol) return new Sobol(ndim, { scramble: true, seed: repSeed });
    if (qrng instanceof LatinHypercube) {
      return new LatinHypercube(ndim, { scramble: true, seed: repSeed });
    }
    return new Halton(ndim, { scramble: true, seed: repSeed });
  }
  if (qrng === 'sobol') {
    return new Sobol(ndim, { scramble: true, seed: repSeed });
  }
  if (qrng === 'lhs') {
    return new LatinHypercube(ndim, { scramble: true, seed: repSeed });
  }
  if (qrng === undefined || qrng === 'halton') {
    return new Halton(ndim, { scramble: true, seed: repSeed });
  }
  throw new TypeError(`qmcQuad: qrng must be a QMCEngine, 'halton', 'sobol', or 'lhs'`);
}

/**
 * Compute an N-dimensional integral over `[a, b]` using randomized Quasi-Monte Carlo
 * quadrature, mirroring `scipy.integrate.qmc_quad`.
 *
 * Generates `nEstimates` independent scrambled QMC replicates of `nPoints` points each,
 * maps each point from `[0, 1)^d` to `[a, b]`, averages the integrand values scaled by
 * the box volume, and reports the replicate mean and standard error. Reversed bounds
 * (`a[i] > b[i]`) flip the sign of the integral.
 *
 * @param func - Integrand taking a length-`d` coordinate array `x: number[]` and returning a number
 * @param a - Lower integration limit(s) (scalar for 1-D or length-`d` array of finite numbers)
 * @param b - Upper integration limit(s) (scalar for 1-D or length-`d` array of finite numbers)
 * @param opts - Optional `{ nEstimates, nPoints, qrng, log, seed }`
 * @returns `{ integral, standardError }`
 * @throws TypeError on invalid argument types or unknown option keys
 * @throws RangeError on empty/mismatched/non-finite bounds or invalid counts
 *
 * @example
 * qmcQuad((x) => x[0] * x[0] + x[1] * x[1], [0, 0], [1, 1], { seed: 42 }).integral // => ~2/3
 */
export function qmcQuad(
  func: (x: number[]) => number,
  a: number | readonly number[],
  b: number | readonly number[],
  opts: QmcQuadOptions = {}
): QmcQuadResult {
  if (typeof func !== 'function') {
    throw new TypeError('qmcQuad: func must be a function');
  }
  assertAllowedKeys('qmcQuad', opts, QMC_QUAD_KEYS);

  const lower = typeof a === 'number' ? [a] : Array.isArray(a) ? a : null;
  const upper = typeof b === 'number' ? [b] : Array.isArray(b) ? b : null;
  if (lower === null || upper === null) {
    throw new TypeError('qmcQuad: a and b must be numbers or arrays of numbers');
  }
  const ndim = lower.length;
  if (ndim === 0 || upper.length !== ndim) {
    throw new RangeError('qmcQuad: a and b must be non-empty and have the same length');
  }

  let sign = 1;
  let absVolume = 1;
  const lo = new Float64Array(ndim);
  const span = new Float64Array(ndim);
  for (let d = 0; d < ndim; d++) {
    const ad = lower[d];
    const bd = upper[d];
    if (typeof ad !== 'number' || typeof bd !== 'number') {
      throw new TypeError('qmcQuad: bounds must be numbers');
    }
    if (!Number.isFinite(ad) || !Number.isFinite(bd)) {
      throw new RangeError('qmcQuad: bounds a and b must be finite');
    }
    if (ad <= bd) {
      lo[d] = ad;
      span[d] = bd - ad;
    } else {
      sign = -sign;
      lo[d] = bd;
      span[d] = ad - bd;
    }
    absVolume *= span[d];
  }

  const nEstimates = opts.nEstimates ?? 8;
  const nPoints = opts.nPoints ?? 1024;
  const logMode = opts.log ?? false;

  if (typeof nEstimates !== 'number' || !Number.isInteger(nEstimates) || nEstimates < 1) {
    throw new RangeError('qmcQuad: nEstimates must be a positive integer');
  }
  if (typeof nPoints !== 'number' || !Number.isInteger(nPoints) || nPoints < 1) {
    throw new RangeError('qmcQuad: nPoints must be a positive integer');
  }
  if (typeof logMode !== 'boolean') {
    throw new TypeError('qmcQuad: log must be a boolean');
  }
  if (opts.qrng instanceof QMCEngine && opts.qrng.d !== ndim) {
    throw new RangeError(
      `qmcQuad: qrng dimension (${opts.qrng.d}) must match bounds dimension (${ndim})`
    );
  }
  if (logMode && sign < 0) {
    throw new RangeError(
      'qmcQuad: reversed bounds (negative volume) are not supported with log: true'
    );
  }
  if (absVolume === 0) {
    return { integral: logMode ? -Infinity : 0, standardError: logMode ? -Infinity : 0 };
  }

  const estimates = new Float64Array(nEstimates);
  const pt = new Array<number>(ndim);
  const values = new Float64Array(nPoints);
  const logVolume = Math.log(absVolume);
  const logNPoints = Math.log(nPoints);

  for (let rep = 0; rep < nEstimates; rep++) {
    const engine = spawnEngine(opts.qrng, ndim, rep, opts.seed);
    const unitPts = engine.random(nPoints);
    for (let i = 0; i < nPoints; i++) {
      const u = unitPts[i];
      for (let d = 0; d < ndim; d++) {
        pt[d] = lo[d] + u[d] * span[d];
      }
      const val = func(pt);
      if (typeof val !== 'number') {
        throw new TypeError('qmcQuad: integrand must return a number');
      }
      values[i] = val;
    }
    if (logMode) {
      estimates[rep] = logSumExpBuffer(values) - logNPoints + logVolume;
    } else {
      estimates[rep] = sign * absVolume * (pairwiseSum(values) / nPoints);
    }
  }

  if (logMode) {
    const logIntegral = logSumExpBuffer(estimates) - Math.log(nEstimates);
    if (nEstimates === 1) {
      return { integral: logIntegral, standardError: -Infinity };
    }
    // Log-space standard error: 0.5 * log(sum((exp(e_i - m) - exp(mean - m))^2) / (n*(n-1))) + m
    let maxEst = -Infinity;
    for (let i = 0; i < nEstimates; i++) {
      if (estimates[i] > maxEst) maxEst = estimates[i];
    }
    if (!Number.isFinite(maxEst) || !Number.isFinite(logIntegral)) {
      return { integral: logIntegral, standardError: NaN };
    }
    const meanShifted = Math.exp(logIntegral - maxEst);
    let sq = 0;
    for (let i = 0; i < nEstimates; i++) {
      const d = Math.exp(estimates[i] - maxEst) - meanShifted;
      sq += d * d;
    }
    const logStdErr =
      sq === 0 ? -Infinity : maxEst + 0.5 * Math.log(sq / (nEstimates * (nEstimates - 1)));
    return { integral: logIntegral, standardError: logStdErr };
  }

  const integralVal = pairwiseSum(estimates) / nEstimates;
  if (nEstimates === 1) {
    return { integral: integralVal, standardError: 0 };
  }
  let sq = 0;
  for (let i = 0; i < nEstimates; i++) {
    const d = estimates[i] - integralVal;
    sq += d * d;
  }
  const standardError = Math.sqrt(sq / ((nEstimates - 1) * nEstimates));
  return { integral: integralVal, standardError };
}
