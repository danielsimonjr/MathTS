/**
 * Continuous-time diffusions, fractional processes, counting & renewal processes,
 * discrete/continuous-time Markov chains, Markov structural properties, and transformed processes.
 */

import {
  assertDistLike,
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertGeneratorMatrix,
  assertNonNegativeFinite,
  assertNonNegativeInteger,
  assertPositiveFinite,
  assertProbability,
  assertRowStochasticMatrix,
  gaussLegendre8,
  invertMatrix2D,
  matExpmScaled,
  matMul2D,
  matPow2D,
  solveLinear,
  type DistLike,
} from './helpers.js';

/** Frozen specification of a Wiener (Brownian motion) process `dX_t = mu dt + sigma dW_t`. */
export interface WienerProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'WienerProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly sigma: number;
  readonly x0: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of Geometric Brownian Motion `dX_t = mu X_t dt + sigma X_t dW_t`. */
export interface GeometricBrownianMotionProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'GeometricBrownianMotionProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly sigma: number;
  readonly x0: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of an Ornstein-Uhlenbeck process `dX_t = theta(mu - X_t)dt + sigma dW_t`. */
export interface OrnsteinUhlenbeckProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'OrnsteinUhlenbeckProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly sigma: number;
  readonly theta: number;
  readonly x0?: number;
  readonly isStationary: boolean;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
  readonly spectralDensity: (omega: number) => number;
}

/** Frozen specification of a Cox-Ingersoll-Ross process `dX_t = theta(mu - X_t)dt + sigma sqrt(X_t) dW_t`. */
export interface CoxIngersollRossProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'CoxIngersollRossProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly sigma: number;
  readonly theta: number;
  readonly x0?: number;
  readonly fellerCondition: boolean;
  readonly isStationary: boolean;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a Brownian bridge process pinned at `(t1, x1)` and `(t2, x2)`. */
export interface BrownianBridgeProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'BrownianBridgeProcess';
  readonly timeType: 'continuous';
  readonly sigma: number;
  readonly t1: number;
  readonly x1: number;
  readonly t2: number;
  readonly x2: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Options object for {@link ItoProcess} and {@link StratonovichProcess}. */
export interface SDESpecOptions {
  /** Drift function `a(x, t)`. */
  readonly drift: (x: number, t: number) => number;
  /** Diffusion function `b(x, t)`. */
  readonly diffusion: (x: number, t: number) => number;
  /** Initial state value `x(t0) = x0` (default `0`). */
  readonly x0?: number;
  /** Initial time `t0` (default `0`). */
  readonly t0?: number;
  /** Optional output mapping `y(t) = output(x(t), t)`. */
  readonly output?: (x: number, t: number) => number;
}

/** Frozen specification of an Itô SDE process `dX_t = a(X_t, t) dt + b(X_t, t) dW_t`. */
export interface ItoProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'ItoProcess';
  readonly timeType: 'continuous';
  readonly drift: (x: number, t: number) => number;
  readonly diffusion: (x: number, t: number) => number;
  readonly x0: number;
  readonly t0: number;
  readonly output?: (x: number, t: number) => number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a Stratonovich SDE process `dX_t = a(X_t, t) dt + b(X_t, t) o dW_t`. */
export interface StratonovichProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'StratonovichProcess';
  readonly timeType: 'continuous';
  readonly drift: (x: number, t: number) => number;
  readonly diffusion: (x: number, t: number) => number;
  /** Equivalent Itô drift `a(x, t) + 0.5 * b(x, t) * db/dx(x, t)`. */
  readonly itoDrift: (x: number, t: number) => number;
  readonly x0: number;
  readonly t0: number;
  readonly output?: (x: number, t: number) => number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of fractional Brownian motion with Hurst index `h in (0, 1)`. */
export interface FractionalBrownianMotionProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'FractionalBrownianMotionProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly sigma: number;
  readonly h: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of fractional Gaussian noise with Hurst index `h in (0, 1)`. */
export interface FractionalGaussianNoiseProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'FractionalGaussianNoiseProcess';
  readonly timeType: 'discrete';
  readonly mu: number;
  readonly sigma: number;
  readonly h: number;
  readonly isStationary: true;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
  readonly autocovariance: (lag: number) => number;
  readonly spectralDensity: (omega: number) => number;
}

/** Frozen specification of a continuous-time telegraph process `X_t = x0 * (-1)^{N(t)}`. */
export interface TelegraphProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'TelegraphProcess';
  readonly timeType: 'continuous';
  readonly rate: number;
  readonly x0: 1 | -1 | 'stationary';
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a discrete-time 1D random walk process. */
export interface RandomWalkProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'RandomWalkProcess';
  readonly timeType: 'discrete';
  readonly p: number;
  readonly q: number;
  readonly stayProbability: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a homogeneous Poisson counting process with rate `mu`. */
export interface PoissonProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'PoissonProcess';
  readonly timeType: 'continuous';
  readonly mu: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a compound Poisson process `X(t) = sum_{i=1}^{N(t)} Y_i`. */
export interface CompoundPoissonProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'CompoundPoissonProcess';
  readonly timeType: 'continuous';
  readonly lambda: number;
  readonly jumpDistribution: DistLike;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of an inhomogeneous Poisson process with time-varying intensity `lambda(t)`. */
export interface InhomogeneousPoissonProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'InhomogeneousPoissonProcess';
  readonly timeType: 'continuous';
  readonly intensity: (t: number) => number;
  readonly t0: number;
  /** Cumulative intensity `Lambda(t) = integral_{t0}^t lambda(u) du`. */
  readonly cumulativeIntensity: (t: number) => number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a renewal counting process with inter-arrival distribution `rdist`. */
export interface RenewalProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'RenewalProcess';
  readonly timeType: 'continuous';
  readonly renewalDistribution: DistLike;
  readonly asymptoticRate: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a compound renewal process `X(t) = sum_{i=1}^{N(t)} Y_i`. */
export interface CompoundRenewalProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'CompoundRenewalProcess';
  readonly timeType: 'continuous';
  readonly renewalDistribution: DistLike;
  readonly jumpDistribution: DistLike;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of an i.i.d. Bernoulli(p) process. */
export interface BernoulliProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'BernoulliProcess';
  readonly timeType: 'discrete';
  readonly p: number;
  readonly isStationary: true;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a cumulative Binomial(t, p) counting process. */
export interface BinomialProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'BinomialProcess';
  readonly timeType: 'discrete';
  readonly p: number;
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a finite-state discrete-time Markov chain. */
export interface DiscreteMarkovProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'DiscreteMarkovProcess';
  readonly timeType: 'discrete';
  readonly numStates: number;
  readonly initialDistribution: readonly number[];
  readonly transitionMatrix: readonly (readonly number[])[];
  readonly stateValues: readonly number[];
  /** Compute state probability vector at integer step `n >= 0`: `pi_0 P^n`. */
  readonly stateDistribution: (n: number) => number[];
  /** Compute `n`-step transition matrix `P^n`. */
  readonly transitionProbabilityMatrix: (n: number) => number[][];
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Frozen specification of a finite-state continuous-time Markov chain. */
export interface ContinuousMarkovProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'ContinuousMarkovProcess';
  readonly timeType: 'continuous';
  readonly numStates: number;
  readonly initialDistribution: readonly number[];
  readonly generatorMatrix: readonly (readonly number[])[];
  readonly stateValues: readonly number[];
  /** Compute transition probability matrix `P(t) = exp(Q t)` at time `t >= 0`. */
  readonly transitionProbabilityMatrix: (t: number) => number[][];
  /** Compute state probability vector `pi(t) = pi_0 exp(Q t)` at time `t >= 0`. */
  readonly stateDistribution: (t: number) => number[];
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Minimal stochastic process reference accepted by {@link TransformedProcess}. */
export interface StochasticProcessRef {
  readonly category: 'StochasticProcess';
  readonly kind: string;
  readonly timeType: 'discrete' | 'continuous';
}

/** Frozen specification of a transformed stochastic process `Y_t = transform(X_1(t), ..., X_k(t), t)`. */
export interface TransformedProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'TransformedProcess';
  readonly timeType: 'discrete' | 'continuous';
  readonly transform: (...args: number[]) => number;
  readonly baseProcesses: readonly StochasticProcessRef[];
  readonly mean: (t?: number) => number;
  readonly variance: (t?: number) => number;
  readonly covariance: (s: number, t: number) => number;
}

/** Structural and quantitative summary returned by {@link MarkovProcessProperties}. */
export interface MarkovProcessPropertiesResult {
  readonly numStates: number;
  readonly timeType: 'discrete' | 'continuous';
  readonly communicatingClasses: readonly (readonly number[])[];
  readonly recurrentClasses: readonly (readonly number[])[];
  readonly transientStates: readonly number[];
  readonly absorbingStates: readonly number[];
  readonly irreducible: boolean;
  readonly aperiodic: boolean;
  readonly ergodic: boolean;
  readonly periods: readonly number[];
  readonly stationaryDistribution: readonly number[];
  readonly stationaryDistributions: readonly (readonly number[])[];
  readonly fundamentalMatrix: readonly (readonly number[])[] | null;
  readonly absorptionProbabilities: readonly (readonly number[])[] | null;
  readonly meanAbsorptionTimes: readonly number[] | null;
  readonly meanFirstPassageTimes: readonly (readonly number[])[] | null;
  readonly meanRecurrenceTimes: readonly number[] | null;
}

/** Union of continuous-time, counting, renewal, Markov, and transformed process specs. */
export type ContinuousOrMarkovProcess =
  | WienerProcessSpec
  | GeometricBrownianMotionProcessSpec
  | OrnsteinUhlenbeckProcessSpec
  | CoxIngersollRossProcessSpec
  | BrownianBridgeProcessSpec
  | ItoProcessSpec
  | StratonovichProcessSpec
  | FractionalBrownianMotionProcessSpec
  | FractionalGaussianNoiseProcessSpec
  | TelegraphProcessSpec
  | RandomWalkProcessSpec
  | PoissonProcessSpec
  | CompoundPoissonProcessSpec
  | InhomogeneousPoissonProcessSpec
  | RenewalProcessSpec
  | CompoundRenewalProcessSpec
  | BernoulliProcessSpec
  | BinomialProcessSpec
  | DiscreteMarkovProcessSpec
  | ContinuousMarkovProcessSpec
  | TransformedProcessSpec;

// ---------------------------------------------------------------------------
// Diffusion & Gaussian Processes
// ---------------------------------------------------------------------------

/**
 * Construct a Wiener (Brownian motion) process `dX_t = mu dt + sigma dW_t` with `X_0 = x0`.
 * Defaults to standard Brownian motion (`mu = 0, sigma = 1, x0 = 0`).
 */
export function WienerProcess(mu = 0, sigma = 1, x0 = 0): WienerProcessSpec {
  const m = requireStochasticFinite(mu, 'mu', 'WienerProcess');
  const s = assertPositiveFinite(sigma, 'sigma', 'WienerProcess');
  const init = requireStochasticFinite(x0, 'x0', 'WienerProcess');
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'WienerProcess',
    timeType: 'continuous',
    mu: m,
    sigma: s,
    x0: init,
    mean: (t = 1) => init + m * assertNonNegativeFinite(t, 't', 'WienerProcess.mean'),
    variance: (t = 1) => s * s * assertNonNegativeFinite(t, 't', 'WienerProcess.variance'),
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'WienerProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'WienerProcess.covariance');
      return s * s * Math.min(tu, tv);
    },
  });
}

/**
 * Construct a Geometric Brownian Motion process `dX_t = mu X_t dt + sigma X_t dW_t`, `X_0 = x0 > 0`.
 */
export function GeometricBrownianMotionProcess(
  mu: number,
  sigma: number,
  x0 = 1
): GeometricBrownianMotionProcessSpec {
  const m = requireStochasticFinite(mu, 'mu', 'GeometricBrownianMotionProcess');
  const s = assertPositiveFinite(sigma, 'sigma', 'GeometricBrownianMotionProcess');
  const init = assertPositiveFinite(x0, 'x0', 'GeometricBrownianMotionProcess');
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'GeometricBrownianMotionProcess',
    timeType: 'continuous',
    mu: m,
    sigma: s,
    x0: init,
    mean: (t = 1) => {
      const tt = assertNonNegativeFinite(t, 't', 'GeometricBrownianMotionProcess.mean');
      return init * Math.exp(m * tt);
    },
    variance: (t = 1) => {
      const tt = assertNonNegativeFinite(t, 't', 'GeometricBrownianMotionProcess.variance');
      return init * init * Math.exp(2 * m * tt) * Math.expm1(s * s * tt);
    },
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'GeometricBrownianMotionProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'GeometricBrownianMotionProcess.covariance');
      return init * init * Math.exp(m * (tu + tv)) * Math.expm1(s * s * Math.min(tu, tv));
    },
  });
}

/**
 * Construct an Ornstein-Uhlenbeck process `dX_t = theta(mu - X_t) dt + sigma dW_t`.
 *
 * Follows Wolfram's argument order `(mu, sigma, theta[, x0])`:
 * when `x0` is omitted, the process starts in its stationary Gaussian distribution `N(mu, sigma^2 / (2 theta))`.
 */
export function OrnsteinUhlenbeckProcess(
  mu: number,
  sigma: number,
  theta: number,
  x0?: number
): OrnsteinUhlenbeckProcessSpec {
  const m = requireStochasticFinite(mu, 'mu', 'OrnsteinUhlenbeckProcess');
  const s = assertPositiveFinite(sigma, 'sigma', 'OrnsteinUhlenbeckProcess');
  const th = assertPositiveFinite(theta, 'theta', 'OrnsteinUhlenbeckProcess');
  const init =
    x0 !== undefined ? requireStochasticFinite(x0, 'x0', 'OrnsteinUhlenbeckProcess') : undefined;
  const isStationary = init === undefined;
  const statVar = (s * s) / (2 * th);

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'OrnsteinUhlenbeckProcess',
    timeType: 'continuous',
    mu: m,
    sigma: s,
    theta: th,
    ...(init !== undefined ? { x0: init } : {}),
    isStationary,
    mean: (t?: number) => {
      if (isStationary || t === undefined) return m;
      const tt = assertNonNegativeFinite(t, 't', 'OrnsteinUhlenbeckProcess.mean');
      return m + (init - m) * Math.exp(-th * tt);
    },
    variance: (t?: number) => {
      if (isStationary || t === undefined) return statVar;
      const tt = assertNonNegativeFinite(t, 't', 'OrnsteinUhlenbeckProcess.variance');
      return statVar * (1 - Math.exp(-2 * th * tt));
    },
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'OrnsteinUhlenbeckProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'OrnsteinUhlenbeckProcess.covariance');
      if (isStationary) {
        return statVar * Math.exp(-th * Math.abs(tv - tu));
      }
      return (
        statVar * Math.exp(-th * Math.abs(tv - tu)) * (1 - Math.exp(-2 * th * Math.min(tu, tv)))
      );
    },
    spectralDensity: (omega: number) => {
      const w = requireStochasticFinite(omega, 'omega', 'OrnsteinUhlenbeckProcess.spectralDensity');
      return (s * s) / (2 * Math.PI * (th * th + w * w));
    },
  });
}

/**
 * Construct a Cox-Ingersoll-Ross process `dX_t = theta(mu - X_t) dt + sigma sqrt(X_t) dW_t`.
 *
 * Follows Wolfram's argument order `(mu, sigma, theta[, x0])`:
 * long-term mean `mu > 0`, volatility `sigma > 0`, mean-reversion speed `theta > 0`, and optional `x0 >= 0`.
 */
export function CoxIngersollRossProcess(
  mu: number,
  sigma: number,
  theta: number,
  x0?: number
): CoxIngersollRossProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'CoxIngersollRossProcess');
  const s = assertPositiveFinite(sigma, 'sigma', 'CoxIngersollRossProcess');
  const th = assertPositiveFinite(theta, 'theta', 'CoxIngersollRossProcess');
  const init =
    x0 !== undefined ? assertNonNegativeFinite(x0, 'x0', 'CoxIngersollRossProcess') : undefined;
  const isStationary = init === undefined;
  const fellerCondition = 2 * th * m >= s * s;
  const statVar = (m * s * s) / (2 * th);

  const varAt = (t: number): number => {
    if (isStationary) return statVar;
    const e1 = Math.exp(-th * t);
    const e2 = Math.exp(-2 * th * t);
    return init * ((s * s) / th) * (e1 - e2) + statVar * (1 - e1) * (1 - e1);
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'CoxIngersollRossProcess',
    timeType: 'continuous',
    mu: m,
    sigma: s,
    theta: th,
    ...(init !== undefined ? { x0: init } : {}),
    fellerCondition,
    isStationary,
    mean: (t?: number) => {
      if (isStationary || t === undefined) return m;
      const tt = assertNonNegativeFinite(t, 't', 'CoxIngersollRossProcess.mean');
      return m + (init - m) * Math.exp(-th * tt);
    },
    variance: (t?: number) => {
      if (isStationary || t === undefined) return statVar;
      return varAt(assertNonNegativeFinite(t, 't', 'CoxIngersollRossProcess.variance'));
    },
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'CoxIngersollRossProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'CoxIngersollRossProcess.covariance');
      const lo = Math.min(tu, tv);
      const hi = Math.max(tu, tv);
      return Math.exp(-th * (hi - lo)) * varAt(lo);
    },
  });
}

/**
 * Construct a Brownian bridge process pinned at `(t1, x1)` and `(t2, x2)` with volatility `sigma`.
 *
 * Accepts Wolfram forms:
 * - `BrownianBridgeProcess()` -> `sigma = 1`, `[0, 0]` to `[1, 0]`
 * - `BrownianBridgeProcess(sigma)` -> `sigma`, `[0, 0]` to `[1, 0]`
 * - `BrownianBridgeProcess(t1, t2)` -> `sigma = 1`, `[t1, 0]` to `[t2, 0]`
 * - `BrownianBridgeProcess([t1, x1], [t2, x2])` -> `sigma = 1`, endpoints
 * - `BrownianBridgeProcess(sigma, [t1, x1], [t2, x2])` -> general bridge
 */
export function BrownianBridgeProcess(): BrownianBridgeProcessSpec;
export function BrownianBridgeProcess(sigma: number): BrownianBridgeProcessSpec;
export function BrownianBridgeProcess(t1: number, t2: number): BrownianBridgeProcessSpec;
export function BrownianBridgeProcess(
  start: readonly [number, number],
  end: readonly [number, number]
): BrownianBridgeProcessSpec;
export function BrownianBridgeProcess(
  sigma: number,
  start: readonly [number, number],
  end: readonly [number, number]
): BrownianBridgeProcessSpec;
export function BrownianBridgeProcess(
  arg0?: number | readonly [number, number],
  arg1?: number | readonly [number, number],
  arg2?: readonly [number, number]
): BrownianBridgeProcessSpec {
  let sigma = 1;
  let t1 = 0;
  let x1 = 0;
  let t2 = 1;
  let x2 = 0;

  if (arg0 === undefined) {
    // standard bridge on [0, 1]
  } else if (typeof arg0 === 'number' && arg1 === undefined) {
    sigma = assertPositiveFinite(arg0, 'sigma', 'BrownianBridgeProcess');
  } else if (typeof arg0 === 'number' && typeof arg1 === 'number' && arg2 === undefined) {
    t1 = requireStochasticFinite(arg0, 't1', 'BrownianBridgeProcess');
    t2 = requireStochasticFinite(arg1, 't2', 'BrownianBridgeProcess');
  } else if (Array.isArray(arg0) && Array.isArray(arg1) && arg2 === undefined) {
    if (arg0.length !== 2 || arg1.length !== 2) {
      throw new TypeError('BrownianBridgeProcess: endpoints must be [t, x] pairs');
    }
    t1 = requireStochasticFinite(arg0[0], 't1', 'BrownianBridgeProcess');
    x1 = requireStochasticFinite(arg0[1], 'x1', 'BrownianBridgeProcess');
    t2 = requireStochasticFinite(arg1[0], 't2', 'BrownianBridgeProcess');
    x2 = requireStochasticFinite(arg1[1], 'x2', 'BrownianBridgeProcess');
  } else if (typeof arg0 === 'number' && Array.isArray(arg1) && Array.isArray(arg2)) {
    if (arg1.length !== 2 || arg2.length !== 2) {
      throw new TypeError('BrownianBridgeProcess: endpoints must be [t, x] pairs');
    }
    sigma = assertPositiveFinite(arg0, 'sigma', 'BrownianBridgeProcess');
    t1 = requireStochasticFinite(arg1[0], 't1', 'BrownianBridgeProcess');
    x1 = requireStochasticFinite(arg1[1], 'x1', 'BrownianBridgeProcess');
    t2 = requireStochasticFinite(arg2[0], 't2', 'BrownianBridgeProcess');
    x2 = requireStochasticFinite(arg2[1], 'x2', 'BrownianBridgeProcess');
  } else {
    throw new TypeError('BrownianBridgeProcess: invalid arguments');
  }

  if (!(t2 > t1)) {
    throw new RangeError(`BrownianBridgeProcess: requires t2 > t1 (got t1=${t1}, t2=${t2})`);
  }
  const span = t2 - t1;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'BrownianBridgeProcess',
    timeType: 'continuous',
    sigma,
    t1,
    x1,
    t2,
    x2,
    mean: (t = (t1 + t2) / 2) => {
      const tt = requireStochasticFinite(t, 't', 'BrownianBridgeProcess.mean');
      if (tt < t1 || tt > t2) {
        throw new RangeError(`BrownianBridgeProcess.mean: t=${tt} outside [${t1}, ${t2}]`);
      }
      return x1 + ((tt - t1) / span) * (x2 - x1);
    },
    variance: (t = (t1 + t2) / 2) => {
      const tt = requireStochasticFinite(t, 't', 'BrownianBridgeProcess.variance');
      if (tt < t1 || tt > t2) {
        throw new RangeError(`BrownianBridgeProcess.variance: t=${tt} outside [${t1}, ${t2}]`);
      }
      return (sigma * sigma * (tt - t1) * (t2 - tt)) / span;
    },
    covariance: (u: number, v: number) => {
      const tu = requireStochasticFinite(u, 's', 'BrownianBridgeProcess.covariance');
      const tv = requireStochasticFinite(v, 't', 'BrownianBridgeProcess.covariance');
      if (tu < t1 || tu > t2 || tv < t1 || tv > t2) {
        throw new RangeError(`BrownianBridgeProcess.covariance: times outside [${t1}, ${t2}]`);
      }
      const lo = Math.min(tu, tv);
      const hi = Math.max(tu, tv);
      return (sigma * sigma * (lo - t1) * (t2 - hi)) / span;
    },
  });
}

/**
 * Construct an Itô stochastic differential equation process:
 * `dX_t = drift(X_t, t) dt + diffusion(X_t, t) dW_t`, `X(t0) = x0`.
 */
export function ItoProcess(spec: SDESpecOptions): ItoProcessSpec;
export function ItoProcess(
  drift: (x: number, t: number) => number,
  diffusion: (x: number, t: number) => number,
  x0?: number,
  t0?: number,
  output?: (x: number, t: number) => number
): ItoProcessSpec;
export function ItoProcess(
  arg0: SDESpecOptions | ((x: number, t: number) => number),
  arg1?: (x: number, t: number) => number,
  arg2?: number,
  arg3?: number,
  arg4?: (x: number, t: number) => number
): ItoProcessSpec {
  let drift: (x: number, t: number) => number;
  let diffusion: (x: number, t: number) => number;
  let x0: number;
  let t0: number;
  let output: ((x: number, t: number) => number) | undefined;

  if (typeof arg0 === 'function') {
    if (typeof arg1 !== 'function') {
      throw new TypeError('ItoProcess: diffusion must be a function (x, t) => number');
    }
    drift = arg0;
    diffusion = arg1;
    x0 = arg2 !== undefined ? requireStochasticFinite(arg2, 'x0', 'ItoProcess') : 0;
    t0 = arg3 !== undefined ? requireStochasticFinite(arg3, 't0', 'ItoProcess') : 0;
    output = arg4;
  } else if (typeof arg0 === 'object' && arg0 !== null) {
    if (typeof arg0.drift !== 'function' || typeof arg0.diffusion !== 'function') {
      throw new TypeError('ItoProcess: spec.drift and spec.diffusion must be functions');
    }
    drift = arg0.drift;
    diffusion = arg0.diffusion;
    x0 = arg0.x0 !== undefined ? requireStochasticFinite(arg0.x0, 'x0', 'ItoProcess') : 0;
    t0 = arg0.t0 !== undefined ? requireStochasticFinite(arg0.t0, 't0', 'ItoProcess') : 0;
    output = arg0.output;
  } else {
    throw new TypeError(
      'ItoProcess: expected (drift, diffusion, x0?, t0?) or { drift, diffusion, ... }'
    );
  }
  if (output !== undefined && typeof output !== 'function') {
    throw new TypeError('ItoProcess: output must be a function (x, t) => number');
  }

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ItoProcess',
    timeType: 'continuous',
    drift,
    diffusion,
    x0,
    t0,
    ...(output ? { output } : {}),
    mean: () => Number.NaN,
    variance: () => Number.NaN,
    covariance: () => Number.NaN,
  });
}

/**
 * Construct a Stratonovich stochastic differential equation process:
 * `dX_t = drift(X_t, t) dt + diffusion(X_t, t) o dW_t`, `X(t0) = x0`.
 *
 * Automatically exposes the equivalent Itô drift `a(x, t) + 0.5 * b(x, t) * db/dx(x, t)`
 * (central finite-difference derivative) for exact conversion and Heun/Milstein simulation.
 */
export function StratonovichProcess(spec: SDESpecOptions): StratonovichProcessSpec;
export function StratonovichProcess(
  drift: (x: number, t: number) => number,
  diffusion: (x: number, t: number) => number,
  x0?: number,
  t0?: number,
  output?: (x: number, t: number) => number
): StratonovichProcessSpec;
export function StratonovichProcess(
  arg0: SDESpecOptions | ((x: number, t: number) => number),
  arg1?: (x: number, t: number) => number,
  arg2?: number,
  arg3?: number,
  arg4?: (x: number, t: number) => number
): StratonovichProcessSpec {
  const base =
    typeof arg0 === 'function'
      ? ItoProcess(arg0, arg1 as (x: number, t: number) => number, arg2, arg3, arg4)
      : ItoProcess(arg0);

  const itoDrift = (x: number, t: number): number => {
    const bx = base.diffusion(x, t);
    const eps = 1e-6 * Math.max(1, Math.abs(x));
    const dbdx = (base.diffusion(x + eps, t) - base.diffusion(x - eps, t)) / (2 * eps);
    return base.drift(x, t) + 0.5 * bx * dbdx;
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'StratonovichProcess',
    timeType: 'continuous',
    drift: base.drift,
    diffusion: base.diffusion,
    itoDrift,
    x0: base.x0,
    t0: base.t0,
    ...(base.output ? { output: base.output } : {}),
    mean: () => Number.NaN,
    variance: () => Number.NaN,
    covariance: () => Number.NaN,
  });
}

/**
 * Construct a fractional Brownian motion process with Hurst index `h in (0, 1)`.
 *
 * Accepts `FractionalBrownianMotionProcess(h)` (`mu = 0, sigma = 1`)
 * or `FractionalBrownianMotionProcess(mu, sigma, h)`.
 */
export function FractionalBrownianMotionProcess(h: number): FractionalBrownianMotionProcessSpec;
export function FractionalBrownianMotionProcess(
  mu: number,
  sigma: number,
  h: number
): FractionalBrownianMotionProcessSpec;
export function FractionalBrownianMotionProcess(
  arg0: number,
  arg1?: number,
  arg2?: number
): FractionalBrownianMotionProcessSpec {
  let mu = 0;
  let sigma = 1;
  let h: number;
  if (arg1 === undefined && arg2 === undefined) {
    h = requireStochasticFinite(arg0, 'h', 'FractionalBrownianMotionProcess');
  } else {
    mu = requireStochasticFinite(arg0, 'mu', 'FractionalBrownianMotionProcess');
    sigma = assertPositiveFinite(arg1, 'sigma', 'FractionalBrownianMotionProcess');
    h = requireStochasticFinite(arg2, 'h', 'FractionalBrownianMotionProcess');
  }
  if (!(h > 0 && h < 1)) {
    throw new RangeError(
      `FractionalBrownianMotionProcess: Hurst index h must be in (0, 1) (got ${h})`
    );
  }
  const twoH = 2 * h;
  const s2 = sigma * sigma;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'FractionalBrownianMotionProcess',
    timeType: 'continuous',
    mu,
    sigma,
    h,
    mean: (t = 1) => mu * assertNonNegativeFinite(t, 't', 'FractionalBrownianMotionProcess.mean'),
    variance: (t = 1) =>
      s2 *
      Math.pow(assertNonNegativeFinite(t, 't', 'FractionalBrownianMotionProcess.variance'), twoH),
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'FractionalBrownianMotionProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'FractionalBrownianMotionProcess.covariance');
      return (
        0.5 * s2 * (Math.pow(tu, twoH) + Math.pow(tv, twoH) - Math.pow(Math.abs(tv - tu), twoH))
      );
    },
  });
}

/**
 * Construct a fractional Gaussian noise process (stationary increments of fBm) with Hurst index `h in (0, 1)`.
 *
 * Accepts `FractionalGaussianNoiseProcess(h)` (`mu = 0, sigma = 1`)
 * or `FractionalGaussianNoiseProcess(mu, sigma, h)`.
 */
export function FractionalGaussianNoiseProcess(h: number): FractionalGaussianNoiseProcessSpec;
export function FractionalGaussianNoiseProcess(
  mu: number,
  sigma: number,
  h: number
): FractionalGaussianNoiseProcessSpec;
export function FractionalGaussianNoiseProcess(
  arg0: number,
  arg1?: number,
  arg2?: number
): FractionalGaussianNoiseProcessSpec {
  let mu = 0;
  let sigma = 1;
  let h: number;
  if (arg1 === undefined && arg2 === undefined) {
    h = requireStochasticFinite(arg0, 'h', 'FractionalGaussianNoiseProcess');
  } else {
    mu = requireStochasticFinite(arg0, 'mu', 'FractionalGaussianNoiseProcess');
    sigma = assertPositiveFinite(arg1, 'sigma', 'FractionalGaussianNoiseProcess');
    h = requireStochasticFinite(arg2, 'h', 'FractionalGaussianNoiseProcess');
  }
  if (!(h > 0 && h < 1)) {
    throw new RangeError(
      `FractionalGaussianNoiseProcess: Hurst index h must be in (0, 1) (got ${h})`
    );
  }
  const twoH = 2 * h;
  const s2 = sigma * sigma;

  const autocovariance = (lag: number): number => {
    const k = Math.abs(
      requireStochasticFinite(lag, 'lag', 'FractionalGaussianNoiseProcess.autocovariance')
    );
    if (!Number.isInteger(k)) {
      throw new RangeError('FractionalGaussianNoiseProcess.autocovariance: lag must be an integer');
    }
    if (k === 0) return s2;
    return 0.5 * s2 * (Math.pow(k + 1, twoH) - 2 * Math.pow(k, twoH) + Math.pow(k - 1, twoH));
  };

  // Truncated cosine series of exact autocovariance for PSD S(omega)
  const spectralDensity = (omega: number): number => {
    const w = requireStochasticFinite(
      omega,
      'omega',
      'FractionalGaussianNoiseProcess.spectralDensity'
    );
    if (Math.abs(w) < 1e-12 && h > 0.5) return Number.POSITIVE_INFINITY;
    if (Math.abs(w) < 1e-12 && h < 0.5) return 0;
    let sum = autocovariance(0);
    for (let k = 1; k <= 500; k++) {
      sum += 2 * autocovariance(k) * Math.cos(k * w);
    }
    return Math.max(0, sum / (2 * Math.PI));
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'FractionalGaussianNoiseProcess',
    timeType: 'discrete',
    mu,
    sigma,
    h,
    isStationary: true,
    mean: () => mu,
    variance: () => s2,
    covariance: (u: number, v: number) => autocovariance(Math.abs(v - u)),
    autocovariance,
    spectralDensity,
  });
}

// ---------------------------------------------------------------------------
// Jump, Counting, Renewal, Bernoulli/Binomial & Random Walk Processes
// ---------------------------------------------------------------------------

/**
 * Construct a telegraph process `X_t = x0 * (-1)^{N(t)}` switching sign at Poisson rate `rate > 0`.
 * Defaults to Wolfram's `x0 = 1` (`E[X_t] = exp(-2 * rate * t)`).
 */
export function TelegraphProcess(
  rate: number,
  x0: 1 | -1 | 'stationary' = 1
): TelegraphProcessSpec {
  const mu = assertPositiveFinite(rate, 'rate', 'TelegraphProcess');
  if (x0 !== 1 && x0 !== -1 && x0 !== 'stationary') {
    throw new RangeError("TelegraphProcess: x0 must be 1, -1, or 'stationary'");
  }
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'TelegraphProcess',
    timeType: 'continuous',
    rate: mu,
    x0,
    mean: (t = 1) => {
      const tt = assertNonNegativeFinite(t, 't', 'TelegraphProcess.mean');
      return x0 === 'stationary' ? 0 : x0 * Math.exp(-2 * mu * tt);
    },
    variance: (t = 1) => {
      const tt = assertNonNegativeFinite(t, 't', 'TelegraphProcess.variance');
      return x0 === 'stationary' ? 1 : 1 - Math.exp(-4 * mu * tt);
    },
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'TelegraphProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'TelegraphProcess.covariance');
      if (x0 === 'stationary') return Math.exp(-2 * mu * Math.abs(tv - tu));
      return Math.exp(-2 * mu * Math.abs(tv - tu)) - Math.exp(-2 * mu * (tu + tv));
    },
  });
}

/**
 * Construct a 1D discrete-time random walk process:
 * - `RandomWalkProcess(p)`: step `+1` with probability `p`, `-1` with probability `1 - p`.
 * - `RandomWalkProcess(p, q)`: step `+1` with prob `p`, `-1` with prob `q`, `0` with prob `1 - p - q`.
 */
export function RandomWalkProcess(p = 0.5, q?: number): RandomWalkProcessSpec {
  const probUp = assertProbability(p, 'p', 'RandomWalkProcess');
  const probDown = q !== undefined ? assertProbability(q, 'q', 'RandomWalkProcess') : 1 - probUp;
  if (probUp + probDown > 1 + 1e-12) {
    throw new RangeError(`RandomWalkProcess: p + q must be <= 1 (got ${probUp + probDown})`);
  }
  const stay = Math.max(0, 1 - probUp - probDown);
  const stepMean = probUp - probDown;
  const stepVar = probUp + probDown - stepMean * stepMean;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'RandomWalkProcess',
    timeType: 'discrete',
    p: probUp,
    q: probDown,
    stayProbability: stay,
    mean: (t = 1) => assertNonNegativeInteger(t, 't', 'RandomWalkProcess.mean') * stepMean,
    variance: (t = 1) => assertNonNegativeInteger(t, 't', 'RandomWalkProcess.variance') * stepVar,
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeInteger(u, 's', 'RandomWalkProcess.covariance');
      const tv = assertNonNegativeInteger(v, 't', 'RandomWalkProcess.covariance');
      return Math.min(tu, tv) * stepVar;
    },
  });
}

/** Construct a homogeneous Poisson counting process with rate `mu > 0`. */
export function PoissonProcess(mu: number): PoissonProcessSpec {
  const rate = assertPositiveFinite(mu, 'mu', 'PoissonProcess');
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'PoissonProcess',
    timeType: 'continuous',
    mu: rate,
    mean: (t = 1) => rate * assertNonNegativeFinite(t, 't', 'PoissonProcess.mean'),
    variance: (t = 1) => rate * assertNonNegativeFinite(t, 't', 'PoissonProcess.variance'),
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'PoissonProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'PoissonProcess.covariance');
      return rate * Math.min(tu, tv);
    },
  });
}

/**
 * Construct a compound Poisson process `X(t) = sum_{i=1}^{N(t)} Y_i`
 * with Poisson rate `lambda > 0` and i.i.d. jump distribution `jumpDist`.
 */
export function CompoundPoissonProcess(
  lambda: number,
  jumpDist: DistLike
): CompoundPoissonProcessSpec {
  const rate = assertPositiveFinite(lambda, 'lambda', 'CompoundPoissonProcess');
  const dist = assertDistLike(jumpDist, 'jumpDist', 'CompoundPoissonProcess');
  const secondMoment = dist.variance + dist.mean * dist.mean;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'CompoundPoissonProcess',
    timeType: 'continuous',
    lambda: rate,
    jumpDistribution: dist,
    mean: (t = 1) =>
      rate * assertNonNegativeFinite(t, 't', 'CompoundPoissonProcess.mean') * dist.mean,
    variance: (t = 1) =>
      rate * assertNonNegativeFinite(t, 't', 'CompoundPoissonProcess.variance') * secondMoment,
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'CompoundPoissonProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'CompoundPoissonProcess.covariance');
      return rate * Math.min(tu, tv) * secondMoment;
    },
  });
}

/**
 * Construct an inhomogeneous Poisson process with non-negative time-varying intensity `lambdaFn(t)`.
 */
export function InhomogeneousPoissonProcess(
  lambdaFn: (t: number) => number,
  t0 = 0
): InhomogeneousPoissonProcessSpec {
  if (typeof lambdaFn !== 'function') {
    throw new TypeError('InhomogeneousPoissonProcess: lambdaFn must be a function (t) => number');
  }
  const start = requireStochasticFinite(t0, 't0', 'InhomogeneousPoissonProcess');
  const cumulativeIntensity = (t: number): number => {
    const tt = requireStochasticFinite(t, 't', 'InhomogeneousPoissonProcess.cumulativeIntensity');
    if (tt < start) {
      throw new RangeError(`InhomogeneousPoissonProcess: t=${tt} must be >= t0=${start}`);
    }
    if (tt === start) return 0;
    return gaussLegendre8(
      (u) => {
        const val = lambdaFn(u);
        if (!Number.isFinite(val) || val < 0) {
          throw new RangeError(
            `InhomogeneousPoissonProcess: intensity(${u}) must be finite and >= 0`
          );
        }
        return val;
      },
      start,
      tt,
      32
    );
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'InhomogeneousPoissonProcess',
    timeType: 'continuous',
    intensity: lambdaFn,
    t0: start,
    cumulativeIntensity,
    mean: (t = start + 1) => cumulativeIntensity(t),
    variance: (t = start + 1) => cumulativeIntensity(t),
    covariance: (u: number, v: number) => {
      const tu = requireStochasticFinite(u, 's', 'InhomogeneousPoissonProcess.covariance');
      const tv = requireStochasticFinite(v, 't', 'InhomogeneousPoissonProcess.covariance');
      return cumulativeIntensity(Math.min(tu, tv));
    },
  });
}

/**
 * Construct a renewal counting process with positive inter-arrival time distribution `renewalDist`.
 */
export function RenewalProcess(renewalDist: DistLike): RenewalProcessSpec {
  const dist = assertDistLike(renewalDist, 'renewalDist', 'RenewalProcess');
  if (!(dist.mean > 0)) {
    throw new RangeError(
      'RenewalProcess: inter-arrival distribution must have strictly positive mean'
    );
  }
  const rate = 1 / dist.mean;
  const asympVarRate = dist.variance / (dist.mean * dist.mean * dist.mean);

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'RenewalProcess',
    timeType: 'continuous',
    renewalDistribution: dist,
    asymptoticRate: rate,
    // Asymptotic elementary renewal theorem approximation for general renewal distributions
    mean: (t = 1) => rate * assertNonNegativeFinite(t, 't', 'RenewalProcess.mean'),
    variance: (t = 1) => asympVarRate * assertNonNegativeFinite(t, 't', 'RenewalProcess.variance'),
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'RenewalProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'RenewalProcess.covariance');
      return asympVarRate * Math.min(tu, tv);
    },
  });
}

/**
 * Construct a compound renewal process `X(t) = sum_{i=1}^{N(t)} Y_i`
 * with renewal inter-arrival distribution `renewalDist` and jump distribution `jumpDist`.
 */
export function CompoundRenewalProcess(
  renewalDist: DistLike,
  jumpDist: DistLike
): CompoundRenewalProcessSpec {
  const rDist = assertDistLike(renewalDist, 'renewalDist', 'CompoundRenewalProcess');
  if (!(rDist.mean > 0)) {
    throw new RangeError(
      'CompoundRenewalProcess: renewal distribution must have strictly positive mean'
    );
  }
  const jDist = assertDistLike(jumpDist, 'jumpDist', 'CompoundRenewalProcess');
  const rate = 1 / rDist.mean;
  const asympVarRate =
    (jDist.variance + (jDist.mean * jDist.mean * rDist.variance) / (rDist.mean * rDist.mean)) *
    rate;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'CompoundRenewalProcess',
    timeType: 'continuous',
    renewalDistribution: rDist,
    jumpDistribution: jDist,
    mean: (t = 1) =>
      rate * jDist.mean * assertNonNegativeFinite(t, 't', 'CompoundRenewalProcess.mean'),
    variance: (t = 1) =>
      asympVarRate * assertNonNegativeFinite(t, 't', 'CompoundRenewalProcess.variance'),
    covariance: (u: number, v: number) => {
      const tu = assertNonNegativeFinite(u, 's', 'CompoundRenewalProcess.covariance');
      const tv = assertNonNegativeFinite(v, 't', 'CompoundRenewalProcess.covariance');
      return asympVarRate * Math.min(tu, tv);
    },
  });
}

/** Construct an i.i.d. Bernoulli(p) discrete-time process (`0 <= p <= 1`). */
export function BernoulliProcess(p: number): BernoulliProcessSpec {
  const prob = assertProbability(p, 'p', 'BernoulliProcess');
  const v = prob * (1 - prob);
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'BernoulliProcess',
    timeType: 'discrete',
    p: prob,
    isStationary: true,
    mean: () => prob,
    variance: () => v,
    covariance: (s: number, t: number) => {
      assertNonNegativeInteger(s, 's', 'BernoulliProcess.covariance');
      assertNonNegativeInteger(t, 't', 'BernoulliProcess.covariance');
      return s === t ? v : 0;
    },
  });
}

/** Construct a cumulative Binomial(t, p) discrete-time counting process (`0 <= p <= 1`). */
export function BinomialProcess(p: number): BinomialProcessSpec {
  const prob = assertProbability(p, 'p', 'BinomialProcess');
  const v = prob * (1 - prob);
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'BinomialProcess',
    timeType: 'discrete',
    p: prob,
    mean: (t = 1) => assertNonNegativeInteger(t, 't', 'BinomialProcess.mean') * prob,
    variance: (t = 1) => assertNonNegativeInteger(t, 't', 'BinomialProcess.variance') * v,
    covariance: (s: number, t: number) => {
      const ts = assertNonNegativeInteger(s, 's', 'BinomialProcess.covariance');
      const tt = assertNonNegativeInteger(t, 't', 'BinomialProcess.covariance');
      return Math.min(ts, tt) * v;
    },
  });
}

// ---------------------------------------------------------------------------
// Discrete-Time & Continuous-Time Markov Processes + MarkovProcessProperties
// ---------------------------------------------------------------------------

function normalizeInitialDistribution(
  init: number | readonly number[],
  numStates: number,
  fn: string
): readonly number[] {
  if (typeof init === 'number') {
    const idx = assertNonNegativeInteger(init, 'initialState', fn);
    if (idx >= numStates) {
      throw new RangeError(`${fn}: initialState ${idx} out of bounds for ${numStates} states`);
    }
    const vec = new Array<number>(numStates).fill(0);
    vec[idx] = 1;
    return Object.freeze(vec);
  }
  const vec = assertStochasticFiniteVector(init, 'initialDistribution', fn, numStates);
  if (vec.length !== numStates) {
    throw new RangeError(`${fn}: initialDistribution length ${vec.length} must equal ${numStates}`);
  }
  let sum = 0;
  for (let i = 0; i < numStates; i++) {
    if (vec[i] < -1e-9 || vec[i] > 1 + 1e-9) {
      throw new RangeError(`${fn}: initialDistribution[${i}] must be in [0, 1]`);
    }
    sum += vec[i];
  }
  if (Math.abs(sum - 1) > 1e-6) {
    throw new RangeError(`${fn}: initialDistribution must sum to 1 (got ${sum})`);
  }
  return vec;
}

/**
 * Construct a finite-state discrete-time Markov chain with initial state `init`
 * (0-based state index or probability vector) and row-stochastic transition matrix `P`.
 */
export function DiscreteMarkovProcess(
  init: number | readonly number[],
  transitionMatrix: readonly (readonly number[])[],
  stateValues?: readonly number[]
): DiscreteMarkovProcessSpec {
  const P = assertRowStochasticMatrix(
    transitionMatrix,
    'transitionMatrix',
    'DiscreteMarkovProcess',
    true
  );
  const n = P.length;
  const p0 = normalizeInitialDistribution(init, n, 'DiscreteMarkovProcess');
  const vals =
    stateValues !== undefined
      ? assertStochasticFiniteVector(stateValues, 'stateValues', 'DiscreteMarkovProcess', n)
      : Object.freeze(Array.from({ length: n }, (_, i) => i));
  if (vals.length !== n) {
    throw new RangeError(`DiscreteMarkovProcess: stateValues length must equal ${n}`);
  }

  const transitionProbabilityMatrix = (step: number): number[][] => {
    const k = assertNonNegativeInteger(
      step,
      'n',
      'DiscreteMarkovProcess.transitionProbabilityMatrix'
    );
    return matPow2D(P, k);
  };

  const stateDistribution = (step: number): number[] => {
    const Pk = transitionProbabilityMatrix(step);
    const out = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      if (p0[i] === 0) continue;
      for (let j = 0; j < n; j++) out[j] += p0[i] * Pk[i][j];
    }
    return out;
  };

  const meanAt = (step = 0): number => {
    const dist = stateDistribution(step);
    let m = 0;
    for (let i = 0; i < n; i++) m += dist[i] * vals[i];
    return m;
  };

  const varAt = (step = 0): number => {
    const dist = stateDistribution(step);
    let m = 0;
    let m2 = 0;
    for (let i = 0; i < n; i++) {
      m += dist[i] * vals[i];
      m2 += dist[i] * vals[i] * vals[i];
    }
    return Math.max(0, m2 - m * m);
  };

  const covariance = (s: number, t: number): number => {
    const ts = assertNonNegativeInteger(s, 's', 'DiscreteMarkovProcess.covariance');
    const tt = assertNonNegativeInteger(t, 't', 'DiscreteMarkovProcess.covariance');
    const lo = Math.min(ts, tt);
    const hi = Math.max(ts, tt);
    const distLo = stateDistribution(lo);
    const Pdiff = transitionProbabilityMatrix(hi - lo);
    let eLo = 0;
    let eHi = 0;
    let eProd = 0;
    for (let i = 0; i < n; i++) {
      eLo += distLo[i] * vals[i];
      for (let j = 0; j < n; j++) {
        const joint = distLo[i] * Pdiff[i][j];
        eHi += joint * vals[j];
        eProd += joint * vals[i] * vals[j];
      }
    }
    return eProd - eLo * eHi;
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'DiscreteMarkovProcess',
    timeType: 'discrete',
    numStates: n,
    initialDistribution: p0,
    transitionMatrix: P,
    stateValues: vals,
    stateDistribution,
    transitionProbabilityMatrix,
    mean: meanAt,
    variance: varAt,
    covariance,
  });
}

/**
 * Construct a finite-state continuous-time Markov chain with initial state `init`
 * and generator matrix `Q` (or embedded jump matrix `P` + exit rates vector `rates`).
 */
export function ContinuousMarkovProcess(
  init: number | readonly number[],
  generatorOrJumpMatrix: readonly (readonly number[])[],
  ratesOrStateValues?: readonly number[],
  stateValuesArg?: readonly number[]
): ContinuousMarkovProcessSpec {
  let Q: readonly (readonly number[])[];
  let stateValues: readonly number[] | undefined;

  if (ratesOrStateValues !== undefined && stateValuesArg !== undefined) {
    // (init, jumpMatrix, rates, stateValues)
    const P = assertRowStochasticMatrix(
      generatorOrJumpMatrix,
      'jumpMatrix',
      'ContinuousMarkovProcess',
      true
    );
    const rates = assertStochasticFiniteVector(
      ratesOrStateValues,
      'rates',
      'ContinuousMarkovProcess',
      P.length
    );
    if (rates.length !== P.length) {
      throw new RangeError('ContinuousMarkovProcess: rates length must match matrix dimension');
    }
    const built: (readonly number[])[] = [];
    for (let i = 0; i < P.length; i++) {
      const r = assertNonNegativeFinite(rates[i], `rates[${i}]`, 'ContinuousMarkovProcess');
      const row = new Array<number>(P.length).fill(0);
      let offSum = 0;
      for (let j = 0; j < P.length; j++) {
        if (i !== j) {
          row[j] = r * P[i][j];
          offSum += row[j];
        }
      }
      row[i] = -offSum;
      built.push(Object.freeze(row));
    }
    Q = Object.freeze(built);
    stateValues = stateValuesArg;
  } else if (ratesOrStateValues !== undefined) {
    // Disambiguate (init, P, rates) vs (init, Q, stateValues): check if matrix rows sum to 0
    const firstRow = generatorOrJumpMatrix[0];
    const row0Sum = Array.isArray(firstRow) ? firstRow.reduce((acc, v) => acc + v, 0) : Number.NaN;
    if (Math.abs(row0Sum - 1) < 1e-5) {
      const P = assertRowStochasticMatrix(
        generatorOrJumpMatrix,
        'jumpMatrix',
        'ContinuousMarkovProcess',
        true
      );
      const rates = assertStochasticFiniteVector(
        ratesOrStateValues,
        'rates',
        'ContinuousMarkovProcess',
        P.length
      );
      if (rates.length !== P.length) {
        throw new RangeError('ContinuousMarkovProcess: rates length must match matrix dimension');
      }
      const built: (readonly number[])[] = [];
      for (let i = 0; i < P.length; i++) {
        const r = assertNonNegativeFinite(rates[i], `rates[${i}]`, 'ContinuousMarkovProcess');
        const row = new Array<number>(P.length).fill(0);
        let offSum = 0;
        for (let j = 0; j < P.length; j++) {
          if (i !== j) {
            row[j] = r * P[i][j];
            offSum += row[j];
          }
        }
        row[i] = -offSum;
        built.push(Object.freeze(row));
      }
      Q = Object.freeze(built);
    } else {
      Q = assertGeneratorMatrix(
        generatorOrJumpMatrix,
        'generatorMatrix',
        'ContinuousMarkovProcess'
      );
      stateValues = ratesOrStateValues;
    }
  } else {
    Q = assertGeneratorMatrix(generatorOrJumpMatrix, 'generatorMatrix', 'ContinuousMarkovProcess');
  }

  const n = Q.length;
  const p0 = normalizeInitialDistribution(init, n, 'ContinuousMarkovProcess');
  const vals =
    stateValues !== undefined
      ? assertStochasticFiniteVector(stateValues, 'stateValues', 'ContinuousMarkovProcess', n)
      : Object.freeze(Array.from({ length: n }, (_, i) => i));
  if (vals.length !== n) {
    throw new RangeError(`ContinuousMarkovProcess: stateValues length must equal ${n}`);
  }

  const transitionProbabilityMatrix = (t: number): number[][] => {
    const tt = assertNonNegativeFinite(
      t,
      't',
      'ContinuousMarkovProcess.transitionProbabilityMatrix'
    );
    return matExpmScaled(Q, tt);
  };

  const stateDistribution = (t: number): number[] => {
    const Pt = transitionProbabilityMatrix(t);
    const out = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      if (p0[i] === 0) continue;
      for (let j = 0; j < n; j++) out[j] += p0[i] * Pt[i][j];
    }
    return out;
  };

  const meanAt = (t = 0): number => {
    const dist = stateDistribution(t);
    let m = 0;
    for (let i = 0; i < n; i++) m += dist[i] * vals[i];
    return m;
  };

  const varAt = (t = 0): number => {
    const dist = stateDistribution(t);
    let m = 0;
    let m2 = 0;
    for (let i = 0; i < n; i++) {
      m += dist[i] * vals[i];
      m2 += dist[i] * vals[i] * vals[i];
    }
    return Math.max(0, m2 - m * m);
  };

  const covariance = (s: number, t: number): number => {
    const ts = assertNonNegativeFinite(s, 's', 'ContinuousMarkovProcess.covariance');
    const tt = assertNonNegativeFinite(t, 't', 'ContinuousMarkovProcess.covariance');
    const lo = Math.min(ts, tt);
    const hi = Math.max(ts, tt);
    const distLo = stateDistribution(lo);
    const Pdiff = transitionProbabilityMatrix(hi - lo);
    let eLo = 0;
    let eHi = 0;
    let eProd = 0;
    for (let i = 0; i < n; i++) {
      eLo += distLo[i] * vals[i];
      for (let j = 0; j < n; j++) {
        const joint = distLo[i] * Pdiff[i][j];
        eHi += joint * vals[j];
        eProd += joint * vals[i] * vals[j];
      }
    }
    return eProd - eLo * eHi;
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ContinuousMarkovProcess',
    timeType: 'continuous',
    numStates: n,
    initialDistribution: p0,
    generatorMatrix: Q,
    stateValues: vals,
    transitionProbabilityMatrix,
    stateDistribution,
    mean: meanAt,
    variance: varAt,
    covariance,
  });
}

// --- Tarjan SCC, class period, and Markov structural solvers ---

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function tarjanSCC(adj: readonly (readonly number[])[]): number[][] {
  const n = adj.length;
  let index = 0;
  const indices = new Int32Array(n).fill(-1);
  const lowlink = new Int32Array(n);
  const onStack = new Uint8Array(n);
  const stack: number[] = [];
  const sccs: number[][] = [];

  const strongConnect = (v: number): void => {
    indices[v] = index;
    lowlink[v] = index;
    index++;
    stack.push(v);
    onStack[v] = 1;

    for (const w of adj[v]) {
      if (indices[w] === -1) {
        strongConnect(w);
        if (lowlink[w] < lowlink[v]) lowlink[v] = lowlink[w];
      } else if (onStack[w]) {
        if (indices[w] < lowlink[v]) lowlink[v] = indices[w];
      }
    }

    if (lowlink[v] === indices[v]) {
      const comp: number[] = [];
      for (;;) {
        const w = stack.pop()!;
        onStack[w] = 0;
        comp.push(w);
        if (w === v) break;
      }
      comp.sort((a, b) => a - b);
      sccs.push(comp);
    }
  };

  for (let v = 0; v < n; v++) {
    if (indices[v] === -1) strongConnect(v);
  }
  sccs.sort((a, b) => a[0] - b[0]);
  return sccs;
}

function classPeriod(cls: readonly number[], adj: readonly (readonly number[])[]): number {
  if (cls.length === 1) {
    const u = cls[0];
    return adj[u].includes(u) ? 1 : 0;
  }
  const inClass = new Set(cls);
  const dist = new Map<number, number>();
  const root = cls[0];
  dist.set(root, 0);
  const queue: number[] = [root];
  let g = 0;
  while (queue.length > 0) {
    const u = queue.shift()!;
    const du = dist.get(u)!;
    for (const v of adj[u]) {
      if (!inClass.has(v)) continue;
      if (!dist.has(v)) {
        dist.set(v, du + 1);
        queue.push(v);
      } else {
        const cycle = Math.abs(du + 1 - dist.get(v)!);
        if (cycle > 0) g = g === 0 ? cycle : gcdInt(g, cycle);
      }
    }
  }
  return g === 0 ? 1 : g;
}

function solveClassStationary(
  cls: readonly number[],
  mat: readonly (readonly number[])[],
  isDiscrete: boolean
): number[] {
  const k = cls.length;
  if (k === 1) return [1];
  const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const b = new Array<number>(k).fill(0);
  for (let i = 0; i < k - 1; i++) {
    for (let j = 0; j < k; j++) {
      const val = mat[cls[j]][cls[i]];
      A[i][j] = isDiscrete ? val - (i === j ? 1 : 0) : val;
    }
    b[i] = 0;
  }
  for (let j = 0; j < k; j++) A[k - 1][j] = 1;
  b[k - 1] = 1;
  const sol = solveLinear(A, b);
  let sum = 0;
  for (let i = 0; i < k; i++) {
    if (sol[i] < 0 && sol[i] > -1e-12) sol[i] = 0;
    sum += sol[i];
  }
  return sol.map((v) => v / sum);
}

/**
 * Compute structural and quantitative properties of a {@link DiscreteMarkovProcess}
 * or {@link ContinuousMarkovProcess}.
 *
 * When `property` is omitted, returns the full frozen {@link MarkovProcessPropertiesResult}.
 * When `property` is provided (camelCase or Wolfram PascalCase), returns that specific property.
 */
export function MarkovProcessProperties(
  process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec
): MarkovProcessPropertiesResult;
export function MarkovProcessProperties(
  process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec,
  property: string
): unknown;
export function MarkovProcessProperties(
  process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec,
  property?: string
): unknown {
  if (
    typeof process !== 'object' ||
    process === null ||
    (process.kind !== 'DiscreteMarkovProcess' && process.kind !== 'ContinuousMarkovProcess')
  ) {
    throw new TypeError(
      'MarkovProcessProperties: expected a DiscreteMarkovProcess or ContinuousMarkovProcess'
    );
  }

  const isDiscrete = process.kind === 'DiscreteMarkovProcess';
  const n = process.numStates;
  const mat = isDiscrete ? process.transitionMatrix : process.generatorMatrix;

  // Build adjacency list of strictly positive transition edges
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (isDiscrete) {
        if (mat[i][j] > 1e-15) adj[i].push(j);
      } else if (i !== j && mat[i][j] > 1e-15) {
        adj[i].push(j);
      }
    }
  }

  const sccs = tarjanSCC(adj);
  const recurrentClasses: number[][] = [];
  const transientStates: number[] = [];
  const absorbingStates: number[] = [];

  for (const cls of sccs) {
    const memberSet = new Set(cls);
    let closed = true;
    for (const u of cls) {
      for (const v of adj[u]) {
        if (!memberSet.has(v)) {
          closed = false;
          break;
        }
      }
      if (!closed) break;
    }
    if (closed) {
      recurrentClasses.push(cls);
      if (cls.length === 1) absorbingStates.push(cls[0]);
    } else {
      for (const u of cls) transientStates.push(u);
    }
  }
  transientStates.sort((a, b) => a - b);
  absorbingStates.sort((a, b) => a - b);

  const periods = recurrentClasses.map((cls) => (isDiscrete ? classPeriod(cls, adj) : 1));
  const irreducible = sccs.length === 1 && recurrentClasses.length === 1;
  const aperiodic = isDiscrete ? periods.every((p) => p === 1) : true;
  const ergodic = irreducible && aperiodic;

  // Compute extremal stationary distributions per recurrent class
  const stationaryDistributions: number[][] = recurrentClasses.map((cls) => {
    const localPi = solveClassStationary(cls, mat, isDiscrete);
    const fullPi = new Array<number>(n).fill(0);
    for (let i = 0; i < cls.length; i++) fullPi[cls[i]] = localPi[i];
    return fullPi;
  });

  // Fundamental matrix & absorption probabilities for transient states
  let fundamentalMatrix: number[][] | null = null;
  let absorptionProbabilities: number[][] | null = null;
  let meanAbsorptionTimes: number[] | null = null;

  if (transientStates.length > 0) {
    const tLen = transientStates.length;
    const M: number[][] = Array.from({ length: tLen }, () => new Array<number>(tLen).fill(0));
    for (let i = 0; i < tLen; i++) {
      for (let j = 0; j < tLen; j++) {
        const val = mat[transientStates[i]][transientStates[j]];
        M[i][j] = isDiscrete ? (i === j ? 1 : 0) - val : -val;
      }
    }
    const N = invertMatrix2D(M);
    fundamentalMatrix = N;
    meanAbsorptionTimes = N.map((row) => row.reduce((acc, v) => acc + v, 0));

    // Absorption probabilities into each closed recurrent class
    const cLen = recurrentClasses.length;
    const R: number[][] = Array.from({ length: tLen }, () => new Array<number>(cLen).fill(0));
    for (let i = 0; i < tLen; i++) {
      for (let c = 0; c < cLen; c++) {
        let s = 0;
        for (const target of recurrentClasses[c]) {
          s += mat[transientStates[i]][target];
        }
        R[i][c] = s;
      }
    }
    absorptionProbabilities = matMul2D(N, R);
  }

  // Limiting stationary distribution given process.initialDistribution
  let stationaryDistribution: number[];
  if (recurrentClasses.length === 1) {
    stationaryDistribution = [...stationaryDistributions[0]];
  } else {
    // Weight each recurrent class's stationary distribution by total mass entering that class
    const classWeights = new Array<number>(recurrentClasses.length).fill(0);
    for (let c = 0; c < recurrentClasses.length; c++) {
      for (const s of recurrentClasses[c]) classWeights[c] += process.initialDistribution[s];
    }
    if (absorptionProbabilities !== null) {
      for (let i = 0; i < transientStates.length; i++) {
        const w = process.initialDistribution[transientStates[i]];
        for (let c = 0; c < recurrentClasses.length; c++) {
          classWeights[c] += w * absorptionProbabilities[i][c];
        }
      }
    }
    stationaryDistribution = new Array<number>(n).fill(0);
    for (let c = 0; c < recurrentClasses.length; c++) {
      for (let i = 0; i < n; i++) {
        stationaryDistribution[i] += classWeights[c] * stationaryDistributions[c][i];
      }
    }
  }

  // Mean first passage times & recurrence times for irreducible chains
  let meanFirstPassageTimes: number[][] | null = null;
  let meanRecurrenceTimes: number[] | null = null;

  if (irreducible) {
    meanFirstPassageTimes = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    meanRecurrenceTimes = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const piJ = stationaryDistribution[j];
      meanRecurrenceTimes[j] = isDiscrete
        ? piJ > 0
          ? 1 / piJ
          : Number.POSITIVE_INFINITY
        : piJ > 0 && -mat[j][j] > 0
          ? 1 / (-mat[j][j] * piJ)
          : Number.POSITIVE_INFINITY;
      meanFirstPassageTimes[j][j] = isDiscrete ? meanRecurrenceTimes[j] : 0;

      if (n > 1) {
        const others: number[] = [];
        for (let i = 0; i < n; i++) if (i !== j) others.push(i);
        const k = others.length;
        const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
        const rhs = new Array<number>(k).fill(1);
        for (let r = 0; r < k; r++) {
          for (let c = 0; c < k; c++) {
            const val = mat[others[r]][others[c]];
            A[r][c] = isDiscrete ? (r === c ? 1 : 0) - val : -val;
          }
        }
        const sol = solveLinear(A, rhs);
        for (let r = 0; r < k; r++) {
          meanFirstPassageTimes[others[r]][j] = sol[r];
        }
      }
    }
  }

  const result: MarkovProcessPropertiesResult = Object.freeze({
    numStates: n,
    timeType: isDiscrete ? 'discrete' : 'continuous',
    communicatingClasses: Object.freeze(sccs.map((c) => Object.freeze(c))),
    recurrentClasses: Object.freeze(recurrentClasses.map((c) => Object.freeze(c))),
    transientStates: Object.freeze(transientStates),
    absorbingStates: Object.freeze(absorbingStates),
    irreducible,
    aperiodic,
    ergodic,
    periods: Object.freeze(periods),
    stationaryDistribution: Object.freeze(stationaryDistribution),
    stationaryDistributions: Object.freeze(stationaryDistributions.map((d) => Object.freeze(d))),
    fundamentalMatrix: fundamentalMatrix
      ? Object.freeze(fundamentalMatrix.map((r) => Object.freeze(r)))
      : null,
    absorptionProbabilities: absorptionProbabilities
      ? Object.freeze(absorptionProbabilities.map((r) => Object.freeze(r)))
      : null,
    meanAbsorptionTimes: meanAbsorptionTimes ? Object.freeze(meanAbsorptionTimes) : null,
    meanFirstPassageTimes: meanFirstPassageTimes
      ? Object.freeze(meanFirstPassageTimes.map((r) => Object.freeze(r)))
      : null,
    meanRecurrenceTimes: meanRecurrenceTimes ? Object.freeze(meanRecurrenceTimes) : null,
  });

  if (property === undefined) return result;
  if (typeof property !== 'string') {
    throw new TypeError('MarkovProcessProperties: property name must be a string');
  }
  const key = property.toLowerCase();
  const map: Record<string, unknown> = {
    numstates: result.numStates,
    timetype: result.timeType,
    communicatingclasses: result.communicatingClasses,
    recurrentclasses: result.recurrentClasses,
    transientstates: result.transientStates,
    absorbingstates: result.absorbingStates,
    irreducible: result.irreducible,
    aperiodic: result.aperiodic,
    ergodic: result.ergodic,
    periods: result.periods,
    stationarydistribution: result.stationaryDistribution,
    stationarydistributions: result.stationaryDistributions,
    fundamentalmatrix: result.fundamentalMatrix,
    absorptionprobabilities: result.absorptionProbabilities,
    meanabsorptiontimes: result.meanAbsorptionTimes,
    meanfirstpassagetimes: result.meanFirstPassageTimes,
    meanrecurrencetimes: result.meanRecurrenceTimes,
  };
  if (!(key in map)) {
    throw new RangeError(`MarkovProcessProperties: unknown property '${property}'`);
  }
  return map[key];
}

// ---------------------------------------------------------------------------
// Transformed Process
// ---------------------------------------------------------------------------

/**
 * Construct a transformed stochastic process `Y_t = transform(X_1(t), ..., X_k(t), t)`
 * from one or more independent base processes.
 */
export function TransformedProcess(
  transform: (...args: number[]) => number,
  processes: StochasticProcessRef | readonly StochasticProcessRef[]
): TransformedProcessSpec {
  if (typeof transform !== 'function') {
    throw new TypeError('TransformedProcess: transform must be a function');
  }
  const list = Array.isArray(processes) ? processes : [processes];
  if (list.length === 0) {
    throw new RangeError('TransformedProcess: at least one base process is required');
  }
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (typeof p !== 'object' || p === null || p.category !== 'StochasticProcess') {
      throw new TypeError(`TransformedProcess: base process at index ${i} is not a valid process`);
    }
  }
  const timeType = list.some((p) => p.timeType === 'continuous') ? 'continuous' : 'discrete';
  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'TransformedProcess',
    timeType,
    transform,
    baseProcesses: Object.freeze([...list]),
    mean: () => Number.NaN,
    variance: () => Number.NaN,
    covariance: () => Number.NaN,
  });
}
