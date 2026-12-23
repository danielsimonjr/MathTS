/**
 * Wolfram `ToInvertibleTimeSeries` and `WeakStationarity` (#1692).
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { eigvals } from '@danielsimonjr/mathts-matrix';
import { matVec2D, matTranspose2D } from './helpers.js';
import {
  ARIMAProcess,
  ARMAProcess,
  FARIMAProcess,
  MAProcess,
  SARIMAProcess,
  SARMAProcess,
  type LinearTimeSeriesProcess,
} from './linear-timeseries.js';
import type { AnyStochasticProcess } from './simulation-estimation.js';

/** Distance of a root modulus from 1 below which the root is on the unit circle. */
const UNIT_CIRCLE_TOL = 1e-9;

/**
 * Coefficients of the moving-average polynomial `1 + b_1 B + ... + b_q B^q` with every root
 * outside the unit circle, and the factor of the innovation variance.
 *
 * With `w = 1 / B` the roots are the eigenvalues of the companion matrix. A `w` outside the unit
 * circle becomes `1 / conj(w)`, which changes the spectrum only by the factor `|w|^2`.
 */
function invertibleCoefficients(b: readonly number[]): { b: number[]; factor: number } {
  let q = b.length;
  while (q > 0 && b[q - 1] === 0) q--;
  if (q === 0) return { b: [...b], factor: 1 };
  const companion = Array.from({ length: q }, (_, i) =>
    Array.from({ length: q }, (__, j) => (i === 0 ? -b[j] : i === j + 1 ? 1 : 0))
  );
  const roots = q === 1 ? [new Complex(-b[0], 0)] : eigvals(companion);
  let factor = 1;
  const flipped = roots.map((w) => {
    const modulus = Math.hypot(w.re, w.im);
    if (Math.abs(modulus - 1) < UNIT_CIRCLE_TOL) {
      throw new RangeError(
        'ToInvertibleTimeSeries: the moving-average polynomial has a root on the unit circle, so ' +
          'the process has no invertible representation'
      );
    }
    if (modulus < 1) return { re: w.re, im: w.im };
    const square = modulus * modulus;
    factor *= square;
    return { re: w.re / square, im: w.im / square };
  });
  if (factor === 1) return { b: [...b], factor };

  // Expand prod (1 - w_k B); the roots come in conjugate pairs, so the result is real.
  let re = [1];
  let im = [0];
  for (const w of flipped) {
    const nextRe = [...re, 0];
    const nextIm = [...im, 0];
    for (let k = 0; k < re.length; k++) {
      nextRe[k + 1] -= w.re * re[k] - w.im * im[k];
      nextIm[k + 1] -= w.re * im[k] + w.im * re[k];
    }
    re = nextRe;
    im = nextIm;
  }
  return { b: [...re.slice(1), ...b.slice(q)], factor };
}

/**
 * Wolfram `ToInvertibleTimeSeries[tproc]`: the invertible process with the mean and the
 * covariance function of `tproc`.
 *
 * Every root of the moving-average polynomial inside the unit circle moves to its reflection
 * outside the circle, and the innovation variance changes so that the spectrum stays the same. A
 * seasonal process has this change in the nonseasonal and in the seasonal polynomial. An
 * invertible process is returned as it is. Autoregressive, ARCH, GARCH and white noise processes
 * are always invertible.
 *
 * @param process - MA, ARMA, ARIMA, SARMA, SARIMA, FARIMA, AR, ARCH, GARCH or white noise process
 * @returns The invertible process, of the same kind
 * @throws RangeError when a root is on the unit circle, or a FARIMA order `d` is not above -1/2:
 *   such a process has no invertible representation
 * @throws TypeError when `process` is not one of these processes
 *
 * @example
 * const p = ToInvertibleTimeSeries(MAProcess([2], 1));
 * p.b; // [0.5]
 * p.v; // 4
 */
export function ToInvertibleTimeSeries<P extends LinearTimeSeriesProcess>(process: P): P;
export function ToInvertibleTimeSeries(process: LinearTimeSeriesProcess): LinearTimeSeriesProcess {
  if (typeof process !== 'object' || process === null) {
    throw new TypeError('ToInvertibleTimeSeries: expected a linear time-series process');
  }
  switch (process.kind) {
    case 'ARProcess':
    case 'ARCHProcess':
    case 'GARCHProcess':
    case 'WhiteNoiseProcess':
      return process;
    case 'MAProcess':
    case 'ARMAProcess':
    case 'ARIMAProcess':
    case 'SARMAProcess':
    case 'SARIMAProcess':
    case 'FARIMAProcess':
      break;
    default:
      throw new TypeError('ToInvertibleTimeSeries: expected a linear time-series process');
  }
  if (process.isInvertible) return process;
  if (process.kind === 'FARIMAProcess' && process.d <= -0.5) {
    throw new RangeError(
      `ToInvertibleTimeSeries: a FARIMA process with d = ${process.d} <= -1/2 has no invertible representation`
    );
  }
  const { c, init } = process;
  const regular = invertibleCoefficients(process.b);
  const v = process.v * regular.factor;
  switch (process.kind) {
    case 'MAProcess':
      return MAProcess(c, regular.b, v, init);
    case 'ARMAProcess':
      return ARMAProcess(c, process.a, regular.b, v, init);
    case 'ARIMAProcess':
      return ARIMAProcess(c, process.a, process.d, regular.b, v, init);
    case 'FARIMAProcess':
      return FARIMAProcess(c, process.a, process.d, regular.b, v, init);
    case 'SARMAProcess': {
      const seasonal = invertibleCoefficients(process.seasonal.beta);
      return SARMAProcess(
        c,
        process.a,
        regular.b,
        { ...process.seasonal, beta: seasonal.b },
        v * seasonal.factor,
        init
      );
    }
    case 'SARIMAProcess': {
      const seasonal = invertibleCoefficients(process.seasonal.beta);
      return SARIMAProcess(
        c,
        process.a,
        process.d,
        regular.b,
        { ...process.seasonal, beta: seasonal.b },
        v * seasonal.factor,
        init
      );
    }
  }
}

/**
 * Decide whether the values of a finite chain are weakly stationary.
 *
 * With `A = P - I` (or the generator in units of its largest rate), `E[X_t]` is constant when `pi A^(k+1) x = 0` and
 * `E[X_t X_(t+h)]` is constant for every `h` when `pi A^(k+1) D(x) A^h x = 0`, for k and h below
 * the number of states (Cayley-Hamilton). `second` is the vector of `E[X^2 | state]`.
 */
function chainIsStationary(
  initial: readonly number[],
  step: readonly (readonly number[])[],
  values: readonly number[],
  second: readonly number[]
): boolean {
  const n = initial.length;
  const At = matTranspose2D(step);
  const size = Math.max(...values.map(Math.abs), ...second.map(Math.sqrt)) || 1;
  const x = values.map((v) => v / size);
  const targets: number[][] = [x, second.map((v) => v / (size * size))];
  let power = [...x];
  for (let h = 1; h < n; h++) {
    power = matVec2D(step, power);
    targets.push(power.map((v, i) => v * x[i]));
  }
  let left = matVec2D(At, initial);
  for (let k = 0; k < n; k++) {
    if (left.every((v) => Math.abs(v) < 1e-12)) return true;
    for (const target of targets) {
      const change = left.reduce((s, v, i) => s + v * target[i], 0);
      if (Math.abs(change) > 1e-12) return false;
    }
    left = matVec2D(At, left);
  }
  return true;
}

/** `P - I` of a transition matrix. */
function increment(P: readonly (readonly number[])[]): number[][] {
  return P.map((row, i) => row.map((v, j) => (i === j ? v - 1 : v)));
}

/**
 * Wolfram `WeakStationarity[proc]`: whether the mean of a process does not depend on the time
 * and its covariance depends only on the time difference.
 *
 * - AR, MA, ARMA, ARIMA, SARMA, SARIMA, FARIMA, ARCH, GARCH: the condition on the parameters. A
 *   process with fixed initial values (`init`) is not weakly stationary.
 * - White noise, Bernoulli, fractional Gaussian noise: always `true`.
 * - Ornstein-Uhlenbeck and Cox-Ingersoll-Ross: `true` without a fixed start `x0`; telegraph:
 *   `true` with the start `'stationary'`.
 * - Markov chains and hidden Markov processes: tested on the first two moments of the values
 *   (for a hidden Markov process, of the emissions; a symbol that is not a number counts as its
 *   position).
 * - Wiener, geometric and fractional Brownian motion, Brownian bridge, random walk, binomial,
 *   Poisson and renewal processes: `false`.
 *
 * The function decides from the process parameters. For a test on data, use `adfuller`.
 *
 * @param process - Stochastic process object
 * @returns Whether the process is weakly stationary
 * @throws TypeError for an Ito, Stratonovich, queueing or transformed process, whose answer does
 *   not follow from its parameters, and for a value that is not a process
 *
 * @example
 * WeakStationarity(ARProcess([0.5], 1)); // true
 * WeakStationarity(WienerProcess()); // false
 */
export function WeakStationarity(process: AnyStochasticProcess): boolean {
  if (
    typeof process !== 'object' ||
    process === null ||
    (process as { category?: unknown }).category !== 'StochasticProcess'
  ) {
    throw new TypeError('WeakStationarity: expected a stochastic process');
  }
  switch (process.kind) {
    case 'ARProcess':
    case 'MAProcess':
    case 'ARMAProcess':
    case 'ARIMAProcess':
    case 'SARMAProcess':
    case 'SARIMAProcess':
    case 'FARIMAProcess':
    case 'ARCHProcess':
    case 'GARCHProcess':
      return process.isStationary && process.init === undefined;
    case 'WhiteNoiseProcess':
    case 'BernoulliProcess':
    case 'FractionalGaussianNoiseProcess':
      return true;
    case 'OrnsteinUhlenbeckProcess':
    case 'CoxIngersollRossProcess':
      return process.isStationary && process.x0 === undefined;
    case 'TelegraphProcess':
      return process.x0 === 'stationary';
    case 'DiscreteMarkovProcess':
      return chainIsStationary(
        process.initialDistribution,
        increment(process.transitionMatrix),
        process.stateValues,
        process.stateValues.map((v) => v * v)
      );
    case 'ContinuousMarkovProcess': {
      // The rates have a unit of time, which has no influence on the answer.
      const rate = Math.max(...process.generatorMatrix.flat().map(Math.abs));
      if (rate === 0) return true;
      return chainIsStationary(
        process.initialDistribution,
        process.generatorMatrix.map((row) => row.map((v) => v / rate)),
        process.stateValues,
        process.stateValues.map((v) => v * v)
      );
    }
    case 'HiddenMarkovProcess': {
      const { mean, second } = emissionMoments(process);
      return chainIsStationary(
        process.initialDistribution,
        increment(process.transitionMatrix),
        mean,
        second
      );
    }
    case 'WienerProcess':
    case 'GeometricBrownianMotionProcess':
    case 'FractionalBrownianMotionProcess':
    case 'BrownianBridgeProcess':
    case 'RandomWalkProcess':
    case 'BinomialProcess':
    case 'PoissonProcess':
    case 'CompoundPoissonProcess':
    case 'InhomogeneousPoissonProcess':
    case 'RenewalProcess':
    case 'CompoundRenewalProcess':
      return false;
    default:
      throw new TypeError(
        `WeakStationarity: the parameters of '${process.kind}' do not decide the stationarity`
      );
  }
}

/** First two moments of the emission of each hidden state. */
function emissionMoments(process: Extract<AnyStochasticProcess, { kind: 'HiddenMarkovProcess' }>): {
  mean: number[];
  second: number[];
} {
  if (process.emissionDistributions !== undefined) {
    return {
      mean: process.emissionDistributions.map((d) => d.mean),
      second: process.emissionDistributions.map((d) => d.variance + d.mean * d.mean),
    };
  }
  const symbols = process.symbols;
  const value = (j: number): number => {
    const symbol = symbols?.[j];
    return typeof symbol === 'number' ? symbol : j;
  };
  const rows = process.emissionMatrix ?? [];
  return {
    mean: rows.map((row) => row.reduce((s, p, j) => s + p * value(j), 0)),
    second: rows.map((row) => row.reduce((s, p, j) => s + p * value(j) ** 2, 0)),
  };
}
