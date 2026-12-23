import { bernoulliDist, geometricDist } from '../families/parametric-families/counting-families.js';
import { empiricalDist } from '../families/parametric-families/data-families.js';
import { binomialDist } from '../families/binomial.js';
import { mixtureDist } from '../families/derived/composites.js';
import { exponentialDist } from '../families/exponential.js';
import { withLocScale } from '../families/family-core/distribution-builder.js';
import { gammaDist } from '../families/gamma.js';
import { logNormalDist } from '../families/log-normal.js';
import {
  multivariateNormal,
  type MultivariateNormalDistribution,
} from '../families/multivariate-normal.js';
import { normalDist } from '../families/normal.js';
import { poissonDist } from '../families/poisson.js';
import { noncentralChiSquaredDist } from '../families/shape-families/noncentral.js';
import { type Distribution } from '../families/types.js';
import { isDistribution } from '../named-distributions/is-distribution.js';
import {
  DiscreteMarkovProcess,
  MarkovProcessProperties,
  type ContinuousOrMarkovProcess,
} from '../stochastic-processes/continuous-markov.js';
import { requireStochasticFinite } from '../stochastic-processes/helpers.js';
import { type HiddenMarkovProcessSpec } from '../stochastic-processes/hmm.js';
import { type LinearTimeSeriesProcess } from '../stochastic-processes/linear-timeseries.js';
import { QueueProperties, type QueueingProcessSpec } from '../stochastic-processes/queueing.js';

/** A process of `sliceDist` or `stationaryDist`. */
export type SliceableProcess =
  | ContinuousOrMarkovProcess
  | LinearTimeSeriesProcess
  | HiddenMarkovProcessSpec
  | QueueingProcessSpec;

/** All the mass at one number. */
const constantLaw = (value: number): Distribution => empiricalDist([value]);

/** Normal law, or a constant when the variance is 0. */
const gaussianLaw = (mean: number, variance: number): Distribution =>
  variance > 0 ? normalDist(mean, Math.sqrt(variance)) : constantLaw(mean);

/** Law of finitely many values. */
const finiteLaw = (values: readonly number[], weights: readonly number[]): Distribution =>
  empiricalDist(values, { weights });

/** Largest number of steps of a random walk whose law is computed. */
const MAX_WALK = 20000;

/** Position of a random walk after `t` steps: sums of trinomial probabilities. */
function walkLaw(up: number, down: number, stay: number, t: number): Distribution {
  if (t === 0) return constantLaw(0);
  if (t > MAX_WALK) {
    throw new RangeError(`sliceDist: a random walk has at most ${MAX_WALK} steps`);
  }
  const logFactorial = new Float64Array(t + 1);
  for (let i = 1; i <= t; i++) logFactorial[i] = logFactorial[i - 1] + Math.log(i);
  const logPower = (p: number, count: number): number => (count === 0 ? 0 : count * Math.log(p));
  const values: number[] = [];
  const weights: number[] = [];
  for (let k = -t; k <= t; k++) {
    // u steps up, u - k down, the others rest; the terms are log-concave in u.
    let peak = -Infinity;
    let total = 0;
    for (let u = Math.max(0, k); 2 * u - k <= t; u++) {
      const rest = t - 2 * u + k;
      if (stay === 0 && rest > 0) continue;
      const log =
        logFactorial[t] -
        logFactorial[u] -
        logFactorial[u - k] -
        logFactorial[rest] +
        logPower(up, u) +
        logPower(down, u - k) +
        logPower(stay, rest);
      if (log < peak - 45) break;
      peak = Math.max(peak, log);
      total += Math.exp(log);
    }
    if (total > 0) {
      values.push(k);
      weights.push(total);
    }
  }
  return finiteLaw(values, weights);
}

/** Emissions of a hidden Markov process whose states have the probabilities `states`. */
function emissionLaw(
  fn: string,
  process: HiddenMarkovProcessSpec,
  states: readonly number[]
): Distribution {
  const { emissionMatrix, emissionDistributions, symbols } = process;
  if (emissionMatrix) {
    const values = emissionMatrix[0].map((_, j) => symbols?.[j] ?? j);
    if (!values.every((v): v is number => typeof v === 'number')) {
      throw new TypeError(`${fn}: the symbols of the process must be numbers`);
    }
    return finiteLaw(
      values,
      values.map((_, j) => states.reduce((s, p, i) => s + p * emissionMatrix[i][j], 0))
    );
  }
  const laws = emissionDistributions ?? [];
  if (laws.length === 0 || !laws.every((d): d is Distribution => isDistribution(d))) {
    throw new TypeError(`${fn}: the emission distributions must be distribution objects`);
  }
  return mixtureDist(laws, states);
}

function assertProcess(fn: string, process: unknown): void {
  if (
    typeof process !== 'object' ||
    process === null ||
    !('category' in process) ||
    process.category !== 'StochasticProcess'
  ) {
    throw new TypeError(`${fn}: the first argument must be a stochastic process`);
  }
}

/**
 * Distribution of the state of a stochastic process at the time `t` (Wolfram
 * `SliceDistribution`), or the joint distribution at several times of a Gaussian process.
 *
 * Processes with a known law are supported: Wiener, geometric Brownian motion,
 * Ornstein-Uhlenbeck, Cox-Ingersoll-Ross, Brownian bridge, fractional Brownian motion and noise,
 * telegraph, random walk, Bernoulli, binomial, (inhomogeneous) Poisson, renewal with exponential
 * waits, discrete and continuous Markov chains, hidden Markov (the emissions), and stationary
 * linear time series without initial values. Another process gives an error.
 *
 * @param process - Process, such as `WienerProcess(0, 1)`
 * @param t - Time, or an array of times
 *
 * @example
 * ```ts
 * sliceDist(WienerProcess(1, 2), 4).mean; // 4
 * sliceDist(PoissonProcess(3), 2).variance; // 6
 * sliceDist(WienerProcess(), [1, 2]).cov; // [[1, 1], [1, 2]]
 * ```
 */
export function sliceDist(process: SliceableProcess, t: number): Distribution;
export function sliceDist(
  process: SliceableProcess,
  t: readonly number[]
): MultivariateNormalDistribution;
export function sliceDist(
  process: SliceableProcess,
  t: number | readonly number[]
): Distribution | MultivariateNormalDistribution {
  const fn = 'sliceDist';
  assertProcess(fn, process);
  if (typeof t !== 'number') {
    if (!Array.isArray(t)) throw new TypeError(`${fn}: t must be a number or an array of numbers`);
    const times: number[] = t.map((s) => requireStochasticFinite(s, 't', fn));
    if (times.length === 0) throw new RangeError(`${fn}: t must not be empty`);
    if (!isGaussian(process)) {
      throw new TypeError(`${fn}: ${process.kind} has no joint slice (not a Gaussian process)`);
    }
    // The single slices validate the times.
    const mean = times.map((s) => sliceDist(process, s).mean);
    return multivariateNormal(
      mean,
      times.map((r) => times.map((s) => process.covariance(r, s)))
    );
  }

  requireStochasticFinite(t, 't', fn);
  if (process.timeType === 'discrete' ? !Number.isInteger(t) || t < 0 : t < 0) {
    if (process.kind !== 'BrownianBridgeProcess') {
      throw new RangeError(
        `${fn}: t must be a non-negative ${process.timeType === 'discrete' ? 'integer' : 'number'}`
      );
    }
  }
  switch (process.kind) {
    case 'WienerProcess':
    case 'OrnsteinUhlenbeckProcess':
    case 'BrownianBridgeProcess':
    case 'FractionalBrownianMotionProcess':
    case 'FractionalGaussianNoiseProcess':
      return gaussianLaw(process.mean(t), process.variance(t));
    case 'GeometricBrownianMotionProcess': {
      const { mu, sigma, x0 } = process;
      if (t === 0) return constantLaw(x0);
      return logNormalDist(Math.log(x0) + (mu - (sigma * sigma) / 2) * t, sigma * Math.sqrt(t));
    }
    case 'CoxIngersollRossProcess': {
      const { mu, sigma, theta, x0 } = process;
      if (x0 === undefined) return stationaryDist(process);
      if (t === 0) return constantLaw(x0);
      const scale = (sigma * sigma * -Math.expm1(-theta * t)) / (4 * theta);
      return withLocScale(
        noncentralChiSquaredDist(
          (4 * theta * mu) / (sigma * sigma),
          (x0 * Math.exp(-theta * t)) / scale
        ),
        0,
        scale
      );
    }
    case 'TelegraphProcess': {
      const mean = process.mean(t);
      return finiteLaw([-1, 1], [(1 - mean) / 2, (1 + mean) / 2]);
    }
    case 'RandomWalkProcess':
      return walkLaw(process.p, process.q, process.stayProbability, t);
    case 'PoissonProcess':
    case 'InhomogeneousPoissonProcess': {
      const mean = process.mean(t);
      return mean > 0 ? poissonDist(mean) : constantLaw(0);
    }
    case 'RenewalProcess': {
      const wait = process.renewalDistribution;
      if (t === 0) return constantLaw(0);
      if (isDistribution(wait) && isExponential(wait)) return poissonDist(t / wait.mean);
      throw new TypeError(`${fn}: a renewal process needs exponential waits`);
    }
    case 'BernoulliProcess':
      return bernoulliDist(process.p);
    case 'BinomialProcess':
      return t === 0 ? constantLaw(0) : binomialDist(t, process.p);
    case 'DiscreteMarkovProcess':
    case 'ContinuousMarkovProcess':
      return finiteLaw(process.stateValues, process.stateDistribution(t));
    case 'HiddenMarkovProcess':
      return emissionLaw(
        fn,
        process,
        DiscreteMarkovProcess(
          process.initialDistribution,
          process.transitionMatrix
        ).stateDistribution(t)
      );
    case 'ARProcess':
    case 'MAProcess':
    case 'ARMAProcess':
    case 'SARMAProcess':
    case 'FARIMAProcess':
      if (process.init !== undefined) {
        throw new TypeError(`${fn}: a time series with initial values is not supported`);
      }
      return stationaryDist(process);
    default:
      throw new TypeError(`${fn}: the slices of ${process.kind} have no known law`);
  }
}

/** Whether the waiting times have the law of `exponentialDist` with the same mean. */
function isExponential(wait: Distribution): boolean {
  if (wait.kind !== 'continuous' || !(wait.mean > 0) || !(wait.mean < Infinity)) return false;
  const law = exponentialDist(1 / wait.mean);
  return [0.01, 0.1, 0.5, 1, 3, 10].every((k) => {
    const x = k * wait.mean;
    return Math.abs(wait.sf(x) - law.sf(x)) <= 1e-13 * law.sf(x);
  });
}

type GaussianProcess = Extract<
  SliceableProcess,
  {
    kind:
      | 'WienerProcess'
      | 'OrnsteinUhlenbeckProcess'
      | 'BrownianBridgeProcess'
      | 'FractionalBrownianMotionProcess'
      | 'FractionalGaussianNoiseProcess'
      | 'ARProcess'
      | 'MAProcess'
      | 'ARMAProcess'
      | 'SARMAProcess'
      | 'FARIMAProcess';
  }
>;

const GAUSSIAN_KINDS: ReadonlySet<string> = /* @__PURE__ */ new Set<GaussianProcess['kind']>([
  'WienerProcess',
  'OrnsteinUhlenbeckProcess',
  'BrownianBridgeProcess',
  'FractionalBrownianMotionProcess',
  'FractionalGaussianNoiseProcess',
  'ARProcess',
  'MAProcess',
  'ARMAProcess',
  'SARMAProcess',
  'FARIMAProcess',
]);

const isGaussian = (process: SliceableProcess): process is GaussianProcess =>
  GAUSSIAN_KINDS.has(process.kind);

/**
 * Stationary (long-run) distribution of a stochastic process (Wolfram `StationaryDistribution`).
 *
 * Supported: discrete and continuous Markov chains (with several closed classes the limit depends
 * on the initial distribution of the process), hidden Markov (the emissions), stationary linear
 * time series, Ornstein-Uhlenbeck, Cox-Ingersoll-Ross, fractional Gaussian noise, telegraph,
 * Bernoulli, and queues with exponential arrivals and services (the number in the system). A
 * process without a stationary law gives a RangeError.
 *
 * @param process - Process, such as `DiscreteMarkovProcess(p0, P)`
 *
 * @example
 * ```ts
 * const chain = DiscreteMarkovProcess([1, 0], [[0.9, 0.1], [0.3, 0.7]]);
 * stationaryDist(chain).pmf(0); // 0.75
 * ```
 */
export function stationaryDist(process: SliceableProcess): Distribution {
  const fn = 'stationaryDist';
  assertProcess(fn, process);
  switch (process.kind) {
    case 'DiscreteMarkovProcess':
    case 'ContinuousMarkovProcess':
      return finiteLaw(
        process.stateValues,
        MarkovProcessProperties(process).stationaryDistribution
      );
    case 'HiddenMarkovProcess':
      return emissionLaw(
        fn,
        process,
        MarkovProcessProperties(
          DiscreteMarkovProcess(process.initialDistribution, process.transitionMatrix)
        ).stationaryDistribution
      );
    case 'OrnsteinUhlenbeckProcess':
      return normalDist(process.mu, process.sigma / Math.sqrt(2 * process.theta));
    case 'CoxIngersollRossProcess': {
      const { mu, sigma, theta } = process;
      const rate = (2 * theta) / (sigma * sigma);
      return gammaDist(mu * rate, { scale: 1 / rate });
    }
    case 'FractionalGaussianNoiseProcess':
      return normalDist(process.mu, process.sigma);
    case 'TelegraphProcess':
      return finiteLaw([-1, 1], [0.5, 0.5]);
    case 'BernoulliProcess':
      return bernoulliDist(process.p);
    case 'ARProcess':
    case 'MAProcess':
    case 'ARMAProcess':
    case 'SARMAProcess':
    case 'FARIMAProcess': {
      if (!process.isStationary) {
        throw new RangeError(`${fn}: the ${process.kind} is not stationary`);
      }
      return gaussianLaw(process.mean(), process.autocovariance(0));
    }
    case 'QueueingProcess':
      return queueLaw(fn, process);
    default:
      throw new RangeError(`${fn}: ${process.kind} has no known stationary law`);
  }
}

/** Number of customers in a queue in the steady state. */
function queueLaw(fn: string, process: QueueingProcessSpec): Distribution {
  const { queueType, servers, arrivalRate, serviceRate } = process;
  if (queueType === 'M/G/1' || queueType === 'G/M/1' || queueType === 'G/G/1') {
    throw new RangeError(`${fn}: the law of a ${queueType} queue is not supported`);
  }
  const properties = QueueProperties(process);
  if (!properties.stable) throw new RangeError(`${fn}: the queue has no steady state`);
  const { stateProbabilities } = properties;
  if (stateProbabilities) {
    return finiteLaw(
      stateProbabilities.map((_, n) => n),
      stateProbabilities
    );
  }
  const load = arrivalRate / serviceRate;
  const tail = geometricDist(1 - load / servers, { failures: true });
  if (servers === 1) return tail;
  // Up to servers - 1 customers the law is Poisson-like; from there on it is geometric.
  const weights = [1];
  for (let n = 1; n < servers; n++) weights.push((weights[n - 1] * load) / n);
  const rest = (weights[servers - 1] * load) / servers / (1 - load / servers);
  const small = weights.reduce((s, w) => s + w, 0);
  return mixtureDist(
    [
      finiteLaw(
        weights.map((_, n) => n),
        weights
      ),
      withLocScale(tail, servers, 1),
    ],
    [small, rest]
  );
}
