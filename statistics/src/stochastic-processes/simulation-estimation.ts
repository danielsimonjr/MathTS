/**
 * Unified stochastic process simulation (`RandomFunction`), linear-Gaussian state-space
 * filtering and RTS smoothing (`KalmanFilter`), parametric process estimation
 * (`EstimatedProcess`, `FindProcessParameters`), and parameter validation/assumptions
 * (`ProcessParameterQ`, `ProcessParameterAssumptions`).
 */

import {
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertMatrix2D,
  assertPositiveFinite,
  assertPositiveInteger,
  choleskyLower2D,
  companionSpectralRadius,
  createFrozenEventSeries,
  createFrozenTimeSeries,
  determinant2D,
  extractNumericSeries,
  invertMatrix2D,
  isSeriesObject,
  makeRng,
  matMul2D,
  matTranspose2D,
  matVec2D,
  nelderMeadMinimize,
  sampleCategorical,
  sampleExponential,
  sampleFromDist,
  sampleGamma,
  sampleStochasticPoisson,
  solveLinear,
  type EventSeriesData,
  type ProcessSeedOptions,
  type SeriesInput,
  type SpatialPointData,
  type SpatialRegion,
  type TemporalData,
  type TimeSeriesData,
} from './helpers.js';
import {
  ARCHProcess,
  ARIMAProcess,
  ARMAProcess,
  ARProcess,
  FARIMAProcess,
  GARCHProcess,
  MAProcess,
  SARIMAProcess,
  SARMAProcess,
  fractionalWeights,
  garchLogLikelihood,
  type LinearTimeSeriesProcess,
} from './linear-timeseries.js';
import {
  BernoulliProcess,
  BinomialProcess,
  ContinuousMarkovProcess,
  CoxIngersollRossProcess,
  DiscreteMarkovProcess,
  GeometricBrownianMotionProcess,
  OrnsteinUhlenbeckProcess,
  PoissonProcess,
  RandomWalkProcess,
  WienerProcess,
  type ContinuousOrMarkovProcess,
  type StochasticProcessRef,
} from './continuous-markov.js';
import { WhiteNoiseProcess } from './white-noise.js';
import { HiddenMarkovProcess, hmmtrain, type HiddenMarkovProcessSpec } from './hmm.js';
import type { QueueingNetworkProcessSpec, QueueingProcessSpec } from './queueing.js';
import { simulatePointProcess, type SpatialPointProcess } from './point-processes.js';

/** Union of all stochastic process specifications supported by simulation and estimation. */
export type AnyStochasticProcess =
  | LinearTimeSeriesProcess
  | ContinuousOrMarkovProcess
  | HiddenMarkovProcessSpec
  | QueueingProcessSpec
  | QueueingNetworkProcessSpec;

/** Time domain specification for {@link RandomFunction}. */
export type TimeRangeSpec = number | readonly [number, number] | readonly [number, number, number];

/** Options for {@link RandomFunction}. */
export interface RandomFunctionOptions extends ProcessSeedOptions {
  /** Number of independent sample paths to simulate (default `1`). */
  readonly paths?: number;
  /** SDE integration method for `ItoProcess`/`StratonovichProcess` (`'euler'`, `'milstein'`, `'heun'`). */
  readonly method?: 'exact' | 'euler' | 'milstein' | 'heun';
  /** Number of MCMC steps for Gibbs spatial point processes. */
  readonly mcmcSteps?: number;
}

/** Discrete-time linear-Gaussian state-space model for {@link KalmanFilter}. */
export interface KalmanStateSpaceModel {
  /** State transition matrix `A` (`n x n` or scalar for 1D). */
  readonly A: number | readonly (readonly number[])[];
  /** Optional control input matrix `B` (`n x p` or scalar). */
  readonly B?: number | readonly (readonly number[])[];
  /** Observation matrix `C` (`m x n` or scalar). */
  readonly C: number | readonly (readonly number[])[];
  /** Optional feedthrough matrix `D` (`m x p` or scalar). */
  readonly D?: number | readonly (readonly number[])[];
  /** Process noise covariance `Q` (`n x n` or scalar variance). */
  readonly Q: number | readonly (readonly number[])[];
  /** Measurement noise covariance `R` (`m x m` or scalar variance). */
  readonly R: number | readonly (readonly number[])[];
  /** Initial state mean `x_0` (default zero vector). */
  readonly x0?: number | readonly number[];
  /** Initial state covariance `P_0` (default identity matrix). */
  readonly P0?: number | readonly (readonly number[])[];
}

/** Options for {@link KalmanFilter}. */
export interface KalmanFilterOptions {
  /** Optional sequence of control inputs `u_k` aligned with measurements. */
  readonly controls?: readonly (number | readonly number[])[];
  /** Compute Rauch-Tung-Striebel (RTS) backward smoothed estimates (default `true`). */
  readonly smooth?: boolean;
}

/** Result of {@link KalmanFilter}. */
export interface KalmanFilterResult {
  /** Filtered state estimates `x_{k|k}` (one state vector per time step). */
  readonly filteredStates: readonly (readonly number[])[];
  /** Filtered state error covariances `P_{k|k}`. */
  readonly filteredCovariances: readonly (readonly (readonly number[])[])[];
  /** One-step predicted state estimates `x_{k|k-1}`. */
  readonly predictedStates: readonly (readonly number[])[];
  /** One-step predicted error covariances `P_{k|k-1}`. */
  readonly predictedCovariances: readonly (readonly (readonly number[])[])[];
  /** Measurement innovations `nu_k = y_k - C x_{k|k-1} - D u_k`. */
  readonly innovations: readonly (readonly number[])[];
  /** Innovation covariances `S_k = C P_{k|k-1} C^T + R`. */
  readonly innovationCovariances: readonly (readonly (readonly number[])[])[];
  /** Kalman gain matrices `K_k = P_{k|k-1} C^T S_k^{-1}`. */
  readonly kalmanGains: readonly (readonly (readonly number[])[])[];
  /** Exact Gaussian log-likelihood `sum_k log N(nu_k; 0, S_k)`. */
  readonly logLikelihood: number;
  /** RTS smoothed state estimates `x_{k|N-1}` (when `opts.smooth !== false`). */
  readonly smoothedStates?: readonly (readonly number[])[];
  /** RTS smoothed state covariances `P_{k|N-1}` (when `opts.smooth !== false`). */
  readonly smoothedCovariances?: readonly (readonly (readonly number[])[])[];
}

/** Options for {@link EstimatedProcess} and {@link FindProcessParameters}. */
export interface ProcessEstimationOptions {
  /** Sampling interval `dt` for continuous-time processes (inferred from series timestamps or `1`). */
  readonly dt?: number;
  /** AR order `p` when specifying process by kind string. */
  readonly p?: number;
  /** Differencing order `d` when specifying ARIMA/FARIMA/SARIMA by kind string. */
  readonly d?: number;
  /** MA/ARCH order `q` when specifying process by kind string. */
  readonly q?: number;
  /** Seasonal period `s` for SARMA/SARIMA. */
  readonly s?: number;
  /** Seasonal AR order `P` for SARMA/SARIMA. */
  readonly P?: number;
  /** Seasonal differencing `D` for SARIMA. */
  readonly D?: number;
  /** Seasonal MA order `Q` for SARMA/SARIMA. */
  readonly Q?: number;
  /** Include non-zero constant intercept `c` when estimating linear processes (default `true`). */
  readonly includeConstant?: boolean;
  /** AR estimation method: `'yule-walker'` (default) or `'ols'`. */
  readonly method?: 'yule-walker' | 'ols' | 'mle';
  /** Number of states for Markov / HMM estimation when specifying by kind string. */
  readonly numStates?: number;
  /** Number of emission symbols for HMM estimation. */
  readonly numSymbols?: number;
  /** Maximum optimization iterations. */
  readonly maxIter?: number;
}

/** Result of {@link FindProcessParameters}. */
export interface FindProcessParametersResult {
  readonly kind: AnyStochasticProcess['kind'];
  readonly params: Readonly<Record<string, unknown>>;
  readonly logLikelihood: number;
  readonly aic: number;
  readonly bic: number;
  readonly converged: boolean;
  readonly process: AnyStochasticProcess;
}

/** Structured parameter domain assumptions returned by {@link ProcessParameterAssumptions}. */
export interface ProcessParameterAssumptionsResult {
  readonly kind: string;
  readonly conditions: readonly string[];
  readonly valid?: boolean;
  readonly check: (params: Readonly<Record<string, unknown>>) => boolean;
}

// ---------------------------------------------------------------------------
// Time grid parsing & single-path simulation
// ---------------------------------------------------------------------------

function buildTimeGrid(
  spec: TimeRangeSpec,
  isDiscrete: boolean,
  fn: string
): { readonly timestamps: number[]; readonly dt: number; readonly explicitStep: boolean } {
  if (typeof spec === 'number') {
    const n = assertPositiveInteger(spec, 'steps', fn);
    const ts = Array.from({ length: n + 1 }, (_, i) => i);
    return { timestamps: ts, dt: 1, explicitStep: true };
  }
  if (!Array.isArray(spec) || (spec.length !== 2 && spec.length !== 3)) {
    throw new TypeError(`${fn}: time spec must be n, [tMin, tMax], or [tMin, tMax, dt]`);
  }
  const tMin = requireStochasticFinite(spec[0], 'tMin', fn);
  const tMax = requireStochasticFinite(spec[1], 'tMax', fn);
  if (!(tMax >= tMin)) {
    throw new RangeError(`${fn}: requires tMax >= tMin (got [${tMin}, ${tMax}])`);
  }
  const explicitStep = spec.length === 3;
  const dt = explicitStep
    ? assertPositiveFinite(spec[2], 'dt', fn)
    : isDiscrete
      ? 1
      : tMax > tMin
        ? (tMax - tMin) / 100
        : 1;
  const count = Math.floor((tMax - tMin) / dt + 1e-12) + 1;
  const ts = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    ts[i] = tMin + i * dt;
  }
  return { timestamps: ts, dt, explicitStep };
}

function simulateSinglePath(
  proc: AnyStochasticProcess,
  timeSpec: TimeRangeSpec,
  rng: ReturnType<typeof makeRng>,
  method: RandomFunctionOptions['method']
): TimeSeriesData<number> | EventSeriesData<number> {
  const { timestamps, dt, explicitStep } = buildTimeGrid(
    timeSpec,
    proc.timeType === 'discrete',
    'RandomFunction'
  );
  const n = timestamps.length;

  switch (proc.kind) {
    case 'WienerProcess': {
      const vals = new Array<number>(n);
      vals[0] = proc.x0;
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        vals[i] = vals[i - 1] + proc.mu * h + proc.sigma * Math.sqrt(h) * rng.normal();
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'GeometricBrownianMotionProcess': {
      const vals = new Array<number>(n);
      vals[0] = proc.x0;
      const driftAdj = proc.mu - 0.5 * proc.sigma * proc.sigma;
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        vals[i] = vals[i - 1] * Math.exp(driftAdj * h + proc.sigma * Math.sqrt(h) * rng.normal());
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'OrnsteinUhlenbeckProcess': {
      const vals = new Array<number>(n);
      const statStd = proc.sigma / Math.sqrt(2 * proc.theta);
      vals[0] = proc.x0 !== undefined ? proc.x0 : proc.mu + statStd * rng.normal();
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        const e = Math.exp(-proc.theta * h);
        const stepStd = statStd * Math.sqrt(Math.max(0, 1 - e * e));
        vals[i] = proc.mu + (vals[i - 1] - proc.mu) * e + stepStd * rng.normal();
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'CoxIngersollRossProcess': {
      // Exact transition via non-central chi-squared (Poisson mixture of Gamma variates)
      const vals = new Array<number>(n);
      const shape0 = (2 * proc.theta * proc.mu) / (proc.sigma * proc.sigma);
      const rate0 = (2 * proc.theta) / (proc.sigma * proc.sigma);
      vals[0] = proc.x0 !== undefined ? proc.x0 : sampleGamma(shape0, rate0, rng);
      const d = (4 * proc.theta * proc.mu) / (proc.sigma * proc.sigma);
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        const e = Math.exp(-proc.theta * h);
        const c = (proc.sigma * proc.sigma * (1 - e)) / (4 * proc.theta);
        const lam = (vals[i - 1] * e) / c;
        const pois = sampleStochasticPoisson(0.5 * lam, rng);
        const df = d + 2 * pois;
        vals[i] = df > 0 ? 2 * c * sampleGamma(0.5 * df, 1, rng) : 0;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'BrownianBridgeProcess': {
      const tStart = proc.t1;
      const tEnd = proc.t2;
      const span = tEnd - tStart;
      // Ensure simulation grid stays inside [t1, t2]
      const grid = timestamps.map((t) => Math.min(tEnd, Math.max(tStart, t)));
      const w = new Array<number>(n).fill(0);
      for (let i = 1; i < n; i++) {
        const h = Math.max(0, grid[i] - grid[i - 1]);
        w[i] = w[i - 1] + proc.sigma * Math.sqrt(h) * rng.normal();
      }
      // Simulate remaining increment from grid[n - 1] to tEnd if needed
      const remH = Math.max(0, tEnd - grid[n - 1]);
      const wEnd = w[n - 1] + proc.sigma * Math.sqrt(remH) * rng.normal();
      const vals = grid.map((t, i) => {
        const frac = (t - tStart) / span;
        return proc.x1 + w[i] + frac * (proc.x2 - proc.x1 - wEnd);
      });
      return createFrozenTimeSeries(grid, vals);
    }

    case 'ItoProcess':
    case 'StratonovichProcess': {
      const vals = new Array<number>(n);
      let x = proc.x0;
      vals[0] = proc.output ? proc.output(x, timestamps[0]) : x;
      const isStrat = proc.kind === 'StratonovichProcess';
      const scheme = method ?? (isStrat ? 'heun' : 'euler');
      for (let i = 1; i < n; i++) {
        const t = timestamps[i - 1];
        const h = timestamps[i] - t;
        const dW = Math.sqrt(h) * rng.normal();
        const a = isStrat && scheme !== 'heun' ? proc.itoDrift(x, t) : proc.drift(x, t);
        const b = proc.diffusion(x, t);
        if (isStrat && scheme === 'heun') {
          // Heun's Stratonovich predictor-corrector
          const xTilde = x + a * h + b * dW;
          const aNext = proc.drift(xTilde, t + h);
          const bNext = proc.diffusion(xTilde, t + h);
          x = x + 0.5 * (a + aNext) * h + 0.5 * (b + bNext) * dW;
        } else if (scheme === 'milstein') {
          const eps = 1e-6 * Math.max(1, Math.abs(x));
          const dbdx = (proc.diffusion(x + eps, t) - proc.diffusion(x - eps, t)) / (2 * eps);
          x = x + a * h + b * dW + 0.5 * b * dbdx * (dW * dW - h);
        } else {
          x = x + a * h + b * dW;
        }
        vals[i] = proc.output ? proc.output(x, timestamps[i]) : x;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'FractionalBrownianMotionProcess': {
      // Exact Gaussian simulation via Cholesky of the covariance matrix
      const posIdx: number[] = [];
      for (let i = 0; i < n; i++) if (timestamps[i] > 0) posIdx.push(i);
      const m = posIdx.length;
      const vals = new Array<number>(n).fill(0);
      if (m > 0) {
        const cov: number[][] = Array.from({ length: m }, (_, r) =>
          Array.from({ length: m }, (__, c) =>
            proc.covariance(timestamps[posIdx[r]], timestamps[posIdx[c]])
          )
        );
        const L = choleskyLower2D(cov);
        const z = Array.from({ length: m }, () => rng.normal());
        const sample = matVec2D(L, z);
        for (let r = 0; r < m; r++) {
          const idx = posIdx[r];
          vals[idx] = proc.mu * timestamps[idx] + sample[r];
        }
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'FractionalGaussianNoiseProcess': {
      // Exact Cholesky simulation of stationary Toeplitz covariance
      const gamma = Array.from({ length: n }, (_, k) => proc.autocovariance(k));
      const cov: number[][] = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (__, c) => gamma[Math.abs(r - c)])
      );
      const L = choleskyLower2D(cov);
      const z = Array.from({ length: n }, () => rng.normal());
      const sample = matVec2D(L, z).map((v) => proc.mu + v);
      return createFrozenTimeSeries(timestamps, sample);
    }

    case 'TelegraphProcess': {
      const vals = new Array<number>(n);
      let state: number = proc.x0 === 'stationary' ? (rng.next() < 0.5 ? 1 : -1) : proc.x0;
      vals[0] = state;
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        const switches = sampleStochasticPoisson(proc.rate * h, rng);
        if (switches % 2 === 1) state = -state;
        vals[i] = state;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'RandomWalkProcess': {
      const vals = new Array<number>(n);
      vals[0] = 0;
      for (let i = 1; i < n; i++) {
        const u = rng.next();
        const step = u < proc.p ? 1 : u < proc.p + proc.q ? -1 : 0;
        vals[i] = vals[i - 1] + step;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'BernoulliProcess': {
      const vals = Array.from({ length: n }, () => (rng.next() < proc.p ? 1 : 0));
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'BinomialProcess': {
      const vals = new Array<number>(n);
      vals[0] = 0;
      for (let i = 1; i < n; i++) {
        vals[i] = vals[i - 1] + (rng.next() < proc.p ? 1 : 0);
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'PoissonProcess': {
      if (!explicitStep && Array.isArray(timeSpec)) {
        // Exact jump-time event series on [tMin, tMax]
        const [tMin, tMax] = timeSpec;
        const ts: number[] = [tMin];
        const vs: number[] = [0];
        let t = tMin;
        let count = 0;
        for (;;) {
          t += sampleExponential(proc.mu, rng);
          if (t > tMax) break;
          count++;
          ts.push(t);
          vs.push(count);
        }
        return createFrozenEventSeries(ts, vs);
      }
      const vals = new Array<number>(n);
      vals[0] = 0;
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        vals[i] = vals[i - 1] + sampleStochasticPoisson(proc.mu * h, rng);
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'CompoundPoissonProcess': {
      const vals = new Array<number>(n);
      vals[0] = 0;
      for (let i = 1; i < n; i++) {
        const h = timestamps[i] - timestamps[i - 1];
        const jumps = sampleStochasticPoisson(proc.lambda * h, rng);
        let acc = vals[i - 1];
        for (let j = 0; j < jumps; j++) acc += sampleFromDist(proc.jumpDistribution, rng);
        vals[i] = acc;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'InhomogeneousPoissonProcess': {
      const vals = new Array<number>(n);
      vals[0] = 0;
      let prevCum = proc.cumulativeIntensity(Math.max(proc.t0, timestamps[0]));
      for (let i = 1; i < n; i++) {
        const curCum = proc.cumulativeIntensity(Math.max(proc.t0, timestamps[i]));
        const deltaLam = Math.max(0, curCum - prevCum);
        vals[i] = vals[i - 1] + sampleStochasticPoisson(deltaLam, rng);
        prevCum = curCum;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'RenewalProcess':
    case 'CompoundRenewalProcess': {
      const tStart = timestamps[0];
      const tEnd = timestamps[n - 1];
      const jumpTimes: number[] = [];
      const jumpSizes: number[] = [];
      let t = tStart;
      let safety = 0;
      while (safety < 100_000) {
        safety++;
        const dtJump = Math.max(1e-12, sampleFromDist(proc.renewalDistribution, rng));
        t += dtJump;
        if (t > tEnd) break;
        jumpTimes.push(t);
        jumpSizes.push(
          proc.kind === 'CompoundRenewalProcess' ? sampleFromDist(proc.jumpDistribution, rng) : 1
        );
      }
      const vals = new Array<number>(n);
      let jIdx = 0;
      let acc = 0;
      for (let i = 0; i < n; i++) {
        while (jIdx < jumpTimes.length && jumpTimes[jIdx] <= timestamps[i]) {
          acc += jumpSizes[jIdx];
          jIdx++;
        }
        vals[i] = acc;
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'DiscreteMarkovProcess': {
      const vals = new Array<number>(n);
      let state = sampleCategorical(proc.initialDistribution, rng);
      vals[0] = proc.stateValues[state];
      for (let i = 1; i < n; i++) {
        state = sampleCategorical(proc.transitionMatrix[state], rng);
        vals[i] = proc.stateValues[state];
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'ContinuousMarkovProcess': {
      // Exact Gillespie jump simulation sampled onto grid or returned as event series
      const tStart = timestamps[0];
      const tEnd = timestamps[n - 1];
      let state = sampleCategorical(proc.initialDistribution, rng);
      const jumpTs: number[] = [tStart];
      const jumpVals: number[] = [proc.stateValues[state]];
      let t = tStart;
      let safety = 0;
      while (t < tEnd && safety < 100_000) {
        safety++;
        const exitRate = -proc.generatorMatrix[state][state];
        if (!(exitRate > 1e-15)) break;
        const hold = sampleExponential(exitRate, rng);
        t += hold;
        if (t > tEnd) break;
        const probs = proc.generatorMatrix[state].map((r, j) => (j === state ? 0 : r / exitRate));
        state = sampleCategorical(probs, rng);
        jumpTs.push(t);
        jumpVals.push(proc.stateValues[state]);
      }
      if (!explicitStep && Array.isArray(timeSpec)) {
        return createFrozenEventSeries(jumpTs, jumpVals);
      }
      const vals = new Array<number>(n);
      let jIdx = 0;
      for (let i = 0; i < n; i++) {
        while (jIdx + 1 < jumpTs.length && jumpTs[jIdx + 1] <= timestamps[i]) jIdx++;
        vals[i] = jumpVals[jIdx];
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'HiddenMarkovProcess': {
      const vals = new Array<number>(n);
      let state = sampleCategorical(proc.initialDistribution, rng);
      for (let i = 0; i < n; i++) {
        if (i > 0) state = sampleCategorical(proc.transitionMatrix[state], rng);
        if (proc.emissionMatrix) {
          const sym = sampleCategorical(proc.emissionMatrix[state], rng);
          const mapped = proc.symbols ? proc.symbols[sym] : sym;
          vals[i] = typeof mapped === 'number' ? mapped : sym;
        } else if (proc.emissionDistributions) {
          vals[i] = sampleFromDist(proc.emissionDistributions[state], rng);
        } else {
          vals[i] = 0;
        }
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'QueueingProcess': {
      // Discrete-event simulation of queue length N(t)
      const tStart = timestamps[0];
      const tEnd = timestamps[n - 1];
      let inSystem = 0;
      let nextArr =
        tStart +
        (proc.arrivalDistribution
          ? Math.max(1e-12, sampleFromDist(proc.arrivalDistribution, rng))
          : sampleExponential(proc.arrivalRate, rng));
      const serviceEndTimes: number[] = [];
      const evTs: number[] = [tStart];
      const evVals: number[] = [0];
      let t = tStart;
      let safety = 0;

      while (safety < 100_000) {
        safety++;
        serviceEndTimes.sort((a, b) => a - b);
        const nextDep = serviceEndTimes.length > 0 ? serviceEndTimes[0] : Number.POSITIVE_INFINITY;
        const nextT = Math.min(nextArr, nextDep);
        if (nextT > tEnd) break;
        t = nextT;
        if (nextArr <= nextDep) {
          // Arrival
          if (inSystem < proc.capacity) {
            inSystem++;
            if (serviceEndTimes.length < proc.servers) {
              const sTime = proc.serviceDistribution
                ? Math.max(1e-12, sampleFromDist(proc.serviceDistribution, rng))
                : sampleExponential(proc.serviceRate, rng);
              serviceEndTimes.push(t + sTime);
            }
          }
          const interArr = proc.arrivalDistribution
            ? Math.max(1e-12, sampleFromDist(proc.arrivalDistribution, rng))
            : sampleExponential(
                Number.isFinite(proc.population)
                  ? Math.max(1e-12, (proc.population - inSystem) * proc.arrivalRate)
                  : proc.arrivalRate,
                rng
              );
          nextArr =
            Number.isFinite(proc.population) && inSystem >= proc.population
              ? Number.POSITIVE_INFINITY
              : t + interArr;
        } else {
          // Departure
          serviceEndTimes.shift();
          inSystem = Math.max(0, inSystem - 1);
          if (inSystem >= proc.servers) {
            const sTime = proc.serviceDistribution
              ? Math.max(1e-12, sampleFromDist(proc.serviceDistribution, rng))
              : sampleExponential(proc.serviceRate, rng);
            serviceEndTimes.push(t + sTime);
          }
          if (
            Number.isFinite(proc.population) &&
            !Number.isFinite(nextArr) &&
            inSystem < proc.population
          ) {
            nextArr = t + sampleExponential((proc.population - inSystem) * proc.arrivalRate, rng);
          }
        }
        evTs.push(t);
        evVals.push(inSystem);
      }
      const vals = new Array<number>(n);
      let idx = 0;
      for (let i = 0; i < n; i++) {
        while (idx + 1 < evTs.length && evTs[idx + 1] <= timestamps[i]) idx++;
        vals[i] = evVals[idx];
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'QueueingNetworkProcess': {
      // Simulate total system jobs over time via Gillespie CTMC on node counts
      const tStart = timestamps[0];
      const tEnd = timestamps[n - 1];
      const counts = new Array<number>(proc.numNodes).fill(0);
      if (proc.networkType === 'closed' && proc.totalJobs !== undefined) {
        counts[0] = proc.totalJobs;
      }
      const evTs: number[] = [tStart];
      const evVals: number[] = [counts.reduce((a, b) => a + b, 0)];
      let t = tStart;
      let safety = 0;
      while (t < tEnd && safety < 100_000) {
        safety++;
        const rates: number[] = [];
        for (let i = 0; i < proc.numNodes; i++) {
          rates.push(proc.externalArrivals[i]);
        }
        for (let i = 0; i < proc.numNodes; i++) {
          rates.push(Math.min(counts[i], proc.servers[i]) * proc.serviceRates[i]);
        }
        const totalRate = rates.reduce((a, b) => a + b, 0);
        if (!(totalRate > 1e-15)) break;
        t += sampleExponential(totalRate, rng);
        if (t > tEnd) break;
        const ev = sampleCategorical(
          rates.map((r) => r / totalRate),
          rng
        );
        if (ev < proc.numNodes) {
          counts[ev]++;
        } else {
          const from = ev - proc.numNodes;
          counts[from]--;
          const u = rng.next();
          let cum = 0;
          for (let j = 0; j < proc.numNodes; j++) {
            cum += proc.routingMatrix[from][j];
            if (u < cum) {
              counts[j]++;
              break;
            }
          }
        }
        evTs.push(t);
        evVals.push(counts.reduce((a, b) => a + b, 0));
      }
      const vals = new Array<number>(n);
      let idx = 0;
      for (let i = 0; i < n; i++) {
        while (idx + 1 < evTs.length && evTs[idx + 1] <= timestamps[i]) idx++;
        vals[i] = evVals[idx];
      }
      return createFrozenTimeSeries(timestamps, vals);
    }

    case 'WhiteNoiseProcess':
      return createFrozenTimeSeries(
        timestamps,
        timestamps.map(() =>
          proc.gaussian ? proc.sigma * rng.normal() : sampleFromDist(proc.distribution, rng)
        )
      );

    case 'ARProcess':
    case 'MAProcess':
    case 'ARMAProcess':
    case 'ARIMAProcess':
    case 'SARMAProcess':
    case 'SARIMAProcess': {
      const ar: readonly number[] =
        proc.kind === 'ARProcess' || proc.kind === 'ARMAProcess'
          ? proc.a
          : proc.kind === 'MAProcess'
            ? []
            : proc.effectiveAR;
      const ma: readonly number[] =
        proc.kind === 'MAProcess' || proc.kind === 'ARMAProcess' || proc.kind === 'ARIMAProcess'
          ? proc.b
          : proc.kind === 'ARProcess'
            ? []
            : proc.effectiveMA;
      const p = ar.length;
      const q = ma.length;
      const sigma = Math.sqrt(proc.v);
      const burn = proc.init === undefined && proc.isStationary ? Math.max(50, 5 * (p + q)) : 0;
      const total = n + burn;
      const x = new Array<number>(total).fill(0);
      const eps = new Array<number>(total).fill(0);

      if (proc.init && proc.init.length > 0) {
        const initMean = proc.init[0];
        for (let i = 0; i < Math.min(p, proc.init.length); i++) x[i] = proc.init[i];
        if (proc.init.length < p) {
          for (let i = proc.init.length; i < p; i++) x[i] = initMean;
        }
      }

      const startIdx = proc.init && proc.init.length > 0 ? Math.min(total, proc.init.length) : 0;
      for (let t = 0; t < total; t++) {
        eps[t] = sigma * rng.normal();
        if (t < startIdx) continue;
        let val = proc.c + eps[t];
        for (let i = 0; i < p; i++) {
          if (t - 1 - i >= 0) val += ar[i] * x[t - 1 - i];
        }
        for (let j = 0; j < q; j++) {
          if (t - 1 - j >= 0) val += ma[j] * eps[t - 1 - j];
        }
        x[t] = val;
      }
      return createFrozenTimeSeries(timestamps, x.slice(burn));
    }

    case 'FARIMAProcess': {
      // Exact simulation via Cholesky when stationary (and moderate n), else truncated fractional filter
      const sigma = Math.sqrt(proc.v);
      if (proc.isStationary && n <= 400) {
        const gamma = Array.from({ length: n }, (_, k) => proc.autocovariance(k));
        const cov: number[][] = Array.from({ length: n }, (_, r) =>
          Array.from({ length: n }, (__, c) => gamma[Math.abs(r - c)])
        );
        const L = choleskyLower2D(cov);
        const z = Array.from({ length: n }, () => rng.normal());
        const mu = Number.isFinite(proc.mean()) ? proc.mean() : 0;
        const vals = matVec2D(L, z).map((v) => mu + v);
        return createFrozenTimeSeries(timestamps, vals);
      }
      const burn = 100;
      const total = n + burn;
      const u = new Array<number>(total).fill(0);
      const eps = Array.from({ length: total }, () => sigma * rng.normal());
      for (let t = 0; t < total; t++) {
        let val = proc.c + eps[t];
        for (let i = 0; i < proc.a.length; i++) if (t - 1 - i >= 0) val += proc.a[i] * u[t - 1 - i];
        for (let j = 0; j < proc.b.length; j++)
          if (t - 1 - j >= 0) val += proc.b[j] * eps[t - 1 - j];
        u[t] = val;
      }
      const w = fractionalWeights(proc.d, total - 1);
      const x = new Array<number>(total).fill(0);
      for (let t = 0; t < total; t++) {
        let s = 0;
        for (let k = 0; k <= t; k++) s += w[k] * u[t - k];
        x[t] = s;
      }
      return createFrozenTimeSeries(timestamps, x.slice(burn));
    }

    case 'ARCHProcess':
    case 'GARCHProcess': {
      const alpha = proc.alpha;
      const beta = proc.kind === 'GARCHProcess' ? proc.beta : [];
      const q = alpha.length;
      const p = beta.length;
      const burn = proc.init === undefined ? Math.max(50, 5 * (p + q)) : 0;
      const total = n + burn;
      const uncondVar = Number.isFinite(proc.variance()) ? proc.variance() : proc.kappa;
      const h = new Array<number>(total).fill(uncondVar);
      const x = new Array<number>(total).fill(0);
      for (let t = 0; t < total; t++) {
        let ht = proc.kappa;
        for (let i = 0; i < q; i++) {
          const prevX = t - 1 - i >= 0 ? x[t - 1 - i] : Math.sqrt(uncondVar);
          ht += alpha[i] * prevX * prevX;
        }
        for (let j = 0; j < p; j++) {
          const prevH = t - 1 - j >= 0 ? h[t - 1 - j] : uncondVar;
          ht += beta[j] * prevH;
        }
        h[t] = Math.max(1e-30, ht);
        x[t] = Math.sqrt(h[t]) * rng.normal();
      }
      return createFrozenTimeSeries(timestamps, x.slice(burn));
    }

    case 'TransformedProcess': {
      // Simulate each base process independently on the same grid and apply transform
      const basePaths = proc.baseProcesses.map((bp, idx) =>
        simulateSinglePath(
          bp as AnyStochasticProcess,
          [timestamps[0], timestamps[n - 1], dt],
          rng.fork(idx),
          method
        )
      );
      const vals = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const args = basePaths.map((bp) => bp.values[Math.min(i, bp.values.length - 1)]);
        args.push(timestamps[i]);
        vals[i] = proc.transform(...args);
      }
      return createFrozenTimeSeries(timestamps, vals);
    }
  }
}

/**
 * Simulate one or more sample paths from any stochastic process or spatial point process.
 *
 * - For stochastic processes: `RandomFunction(proc, timeSpec[, nPaths][, opts])`,
 *   returning a frozen {@link TimeSeriesData} / {@link EventSeriesData} for 1 path, or a
 *   {@link TemporalData} ensemble when `nPaths > 1`.
 * - For spatial point processes: `RandomFunction(pointProc, region[, nConfigs][, opts])`,
 *   returning {@link SpatialPointData} (or an array of `SpatialPointData` when `nConfigs > 1`).
 */
export function RandomFunction(
  process: SpatialPointProcess,
  region: SpatialRegion,
  nConfigsOrOpts?: number | RandomFunctionOptions,
  opts?: RandomFunctionOptions
): SpatialPointData | readonly SpatialPointData[];
export function RandomFunction(
  process: AnyStochasticProcess,
  timeSpec: TimeRangeSpec,
  nPathsOrOpts?: number | RandomFunctionOptions,
  opts?: RandomFunctionOptions
): TimeSeriesData<number> | EventSeriesData<number> | TemporalData<number>;
export function RandomFunction(
  process: AnyStochasticProcess | SpatialPointProcess,
  spec: TimeRangeSpec | SpatialRegion,
  nPathsOrOpts?: number | RandomFunctionOptions,
  optsArg?: RandomFunctionOptions
):
  | TimeSeriesData<number>
  | EventSeriesData<number>
  | TemporalData<number>
  | SpatialPointData
  | readonly SpatialPointData[] {
  if (typeof process !== 'object' || process === null) {
    throw new TypeError('RandomFunction: expected a stochastic process or point process');
  }

  let nPaths = 1;
  let opts: RandomFunctionOptions = {};
  if (typeof nPathsOrOpts === 'number') {
    nPaths = assertPositiveInteger(nPathsOrOpts, 'nPaths', 'RandomFunction');
    opts = optsArg ?? {};
  } else if (typeof nPathsOrOpts === 'object' && nPathsOrOpts !== null) {
    opts = nPathsOrOpts;
    if (opts.paths !== undefined) {
      nPaths = assertPositiveInteger(opts.paths, 'opts.paths', 'RandomFunction');
    }
  }

  // Spatial point process branch
  if (process.category === 'PointProcess') {
    const region = spec as SpatialRegion;
    if (nPaths === 1) {
      return simulatePointProcess(process, region, {
        seed: opts.seed,
        mcmcSteps: opts.mcmcSteps,
      });
    }
    const baseRng = makeRng(opts.seed);
    const configs: SpatialPointData[] = [];
    for (let k = 0; k < nPaths; k++) {
      configs.push(
        simulatePointProcess(process, region, {
          seed: baseRng.fork(k).seed,
          mcmcSteps: opts.mcmcSteps,
        })
      );
    }
    return Object.freeze(configs);
  }

  if (process.category !== 'StochasticProcess') {
    throw new TypeError('RandomFunction: expected a stochastic process or point process');
  }

  const timeSpec = spec as TimeRangeSpec;
  const rng = makeRng(opts.seed);
  if (nPaths === 1) {
    return simulateSinglePath(process, timeSpec, rng, opts.method);
  }

  const paths: (TimeSeriesData<number> | EventSeriesData<number>)[] = [];
  for (let k = 0; k < nPaths; k++) {
    paths.push(simulateSinglePath(process, timeSpec, rng.fork(k), opts.method));
  }
  const first = paths[0];
  return Object.freeze({
    kind: 'TemporalData',
    timestamps: first.timestamps,
    values: first.values,
    path: first.path,
    paths: Object.freeze(paths),
    pathCount: nPaths,
    processKind: process.kind,
  });
}

// ---------------------------------------------------------------------------
// KalmanFilter (Forward Filter + Joseph Covariance Update + RTS Smoother)
// ---------------------------------------------------------------------------

function toMatrix2D(val: number | readonly (readonly number[])[], name: string): number[][] {
  if (typeof val === 'number') {
    return [[requireStochasticFinite(val, name, 'KalmanFilter')]];
  }
  return assertMatrix2D(val, name, 'KalmanFilter', false).map((r) => [...r]);
}

function toVec1D(val: number | readonly number[], name: string): number[] {
  if (typeof val === 'number') {
    return [requireStochasticFinite(val, name, 'KalmanFilter')];
  }
  return [...assertStochasticFiniteVector(val, name, 'KalmanFilter', 1)];
}

/** Convert an AR/MA/ARMA linear process into exact Hamilton state-space form. */
function linearProcessToStateSpace(proc: LinearTimeSeriesProcess): KalmanStateSpaceModel {
  if (
    proc.kind !== 'ARProcess' &&
    proc.kind !== 'MAProcess' &&
    proc.kind !== 'ARMAProcess' &&
    proc.kind !== 'WhiteNoiseProcess'
  ) {
    throw new TypeError(
      `KalmanFilter: process-to-state-space conversion supports ARProcess, MAProcess, ARMAProcess, and WhiteNoiseProcess (got ${proc.kind})`
    );
  }
  const a = 'a' in proc ? proc.a : [];
  const b = 'b' in proc ? proc.b : [];
  const r = Math.max(a.length, b.length + 1, 1);

  // Companion matrix A (r x r)
  const A: number[][] = Array.from({ length: r }, () => new Array<number>(r).fill(0));
  for (let i = 0; i < a.length; i++) A[0][i] = a[i];
  for (let i = 1; i < r; i++) A[i][i - 1] = 1;

  // Observation vector C = [1, b_1, ..., b_{r-1}]
  const C: number[][] = [new Array<number>(r).fill(0)];
  C[0][0] = 1;
  for (let j = 0; j < b.length; j++) C[0][j + 1] = b[j];

  // Process noise covariance Q = v * e_1 e_1^T
  const Q: number[][] = Array.from({ length: r }, () => new Array<number>(r).fill(0));
  Q[0][0] = proc.v;
  const R: number[][] = [[1e-12]];

  const x0 = new Array<number>(r).fill(Number.isFinite(proc.mean()) ? proc.mean() : 0);
  const initVar = Number.isFinite(proc.variance()) ? proc.variance() : 10 * proc.v;
  const P0: number[][] = Array.from({ length: r }, (_, i) =>
    Array.from({ length: r }, (__, j) => (i === j ? initVar : 0))
  );

  return { A, C, Q, R, x0, P0 };
}

/**
 * Discrete-time linear-Gaussian Kalman filter with Joseph-form covariance updates and
 * optional Rauch-Tung-Striebel (RTS) fixed-interval smoothing.
 *
 * Accepts either an explicit state-space model `{ A, C, Q, R, B?, D?, x0?, P0? }`
 * or an `ARProcess` / `MAProcess` / `ARMAProcess` specification.
 */
export function KalmanFilter(
  modelInput: KalmanStateSpaceModel | LinearTimeSeriesProcess,
  measurements: readonly (number | readonly number[])[] | SeriesInput<number>,
  opts?: KalmanFilterOptions
): KalmanFilterResult {
  let model: KalmanStateSpaceModel;
  if (typeof modelInput !== 'object' || modelInput === null) {
    throw new TypeError('KalmanFilter: model must be a state-space object or AR/MA/ARMA process');
  }
  if ('category' in modelInput && modelInput.category === 'StochasticProcess') {
    model = linearProcessToStateSpace(modelInput);
  } else {
    model = modelInput as KalmanStateSpaceModel;
  }

  const A = toMatrix2D(model.A, 'A');
  const C = toMatrix2D(model.C, 'C');
  const Q = toMatrix2D(model.Q, 'Q');
  const R = toMatrix2D(model.R, 'R');
  const n = A.length;
  if (A[0].length !== n) throw new RangeError('KalmanFilter: A must be square');
  const m = C.length;
  if (C[0].length !== n) {
    throw new RangeError(
      `KalmanFilter: C column count (${C[0].length}) must equal state dim (${n})`
    );
  }
  if (Q.length !== n || Q[0].length !== n) {
    throw new RangeError(`KalmanFilter: Q must be ${n}x${n}`);
  }
  if (R.length !== m || R[0].length !== m) {
    throw new RangeError(`KalmanFilter: R must be ${m}x${m}`);
  }

  const B = model.B !== undefined ? toMatrix2D(model.B, 'B') : null;
  const D = model.D !== undefined ? toMatrix2D(model.D, 'D') : null;
  const x0 = model.x0 !== undefined ? toVec1D(model.x0, 'x0') : new Array<number>(n).fill(0);
  if (x0.length !== n) throw new RangeError(`KalmanFilter: x0 length must equal ${n}`);
  const P0 =
    model.P0 !== undefined
      ? toMatrix2D(model.P0, 'P0')
      : Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
        );
  if (P0.length !== n || P0[0].length !== n) {
    throw new RangeError(`KalmanFilter: P0 must be ${n}x${n}`);
  }

  // Normalize measurements to T x m vectors
  let ySeq: number[][];
  if (isSeriesObject<number>(measurements)) {
    const ext = extractNumericSeries(measurements, 'KalmanFilter', 1);
    ySeq = ext.values.map((v) => [v]);
  } else if (Array.isArray(measurements)) {
    if (measurements.length === 0) {
      throw new RangeError('KalmanFilter: measurements must be non-empty');
    }
    ySeq = measurements.map((row, t) => {
      const vec = toVec1D(row as number | readonly number[], `measurements[${t}]`);
      if (vec.length !== m) {
        throw new RangeError(
          `KalmanFilter: measurements[${t}] length ${vec.length} must equal ${m}`
        );
      }
      return vec;
    });
  } else {
    throw new TypeError('KalmanFilter: measurements must be an array or series');
  }

  const T = ySeq.length;
  const uSeq: number[][] | null = opts?.controls
    ? opts.controls.map((u, t) => toVec1D(u, `controls[${t}]`))
    : null;
  if (uSeq && uSeq.length !== T) {
    throw new RangeError(
      `KalmanFilter: controls length (${uSeq.length}) must equal measurements (${T})`
    );
  }

  const AT = matTranspose2D(A);
  const CT = matTranspose2D(C);
  const I = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );

  const predStates: number[][] = new Array(T);
  const predCovs: number[][][] = new Array(T);
  const filtStates: number[][] = new Array(T);
  const filtCovs: number[][][] = new Array(T);
  const innovations: number[][] = new Array(T);
  const innovCovs: number[][][] = new Array(T);
  const gains: number[][][] = new Array(T);

  let xPred = [...x0];
  let PPred = P0.map((r) => [...r]);
  let logLik = 0;
  const log2Pi = Math.log(2 * Math.PI);

  for (let k = 0; k < T; k++) {
    predStates[k] = [...xPred];
    predCovs[k] = PPred.map((r) => [...r]);

    // Innovation: nu_k = y_k - C xPred - D u_k
    const yPred = matVec2D(C, xPred);
    if (D && uSeq) {
      const du = matVec2D(D, uSeq[k]);
      for (let i = 0; i < m; i++) yPred[i] += du[i];
    }
    const nu = ySeq[k].map((yVal, i) => yVal - yPred[i]);
    innovations[k] = nu;

    // Innovation covariance: S_k = C PPred C^T + R
    const CP = matMul2D(C, PPred);
    const S = matMul2D(CP, CT);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) S[i][j] += R[i][j];
    }
    innovCovs[k] = S;

    const SInv = invertMatrix2D(S);
    const detS = determinant2D(S);
    const SInvNu = matVec2D(SInv, nu);
    let quad = 0;
    for (let i = 0; i < m; i++) quad += nu[i] * SInvNu[i];
    if (detS > 0) {
      logLik += -0.5 * (m * log2Pi + Math.log(detS) + quad);
    }

    // Kalman gain: K_k = PPred C^T S_k^{-1}
    const PCT = matMul2D(PPred, CT);
    const K = matMul2D(PCT, SInv);
    gains[k] = K;

    // State update: x_{k|k} = x_{k|k-1} + K_k nu_k
    const Knu = matVec2D(K, nu);
    const xFilt = xPred.map((v, i) => v + Knu[i]);
    filtStates[k] = xFilt;

    // Joseph-form covariance update: P_{k|k} = (I - K C) PPred (I - K C)^T + K R K^T
    const KC = matMul2D(K, C);
    const IminusKC = I.map((row, i) => row.map((v, j) => v - KC[i][j]));
    const term1 = matMul2D(matMul2D(IminusKC, PPred), matTranspose2D(IminusKC));
    const term2 = matMul2D(matMul2D(K, R), matTranspose2D(K));
    const PFilt = term1.map((row, i) =>
      row.map((v, j) => 0.5 * (v + term2[i][j] + term1[j][i] + term2[j][i]))
    );
    filtCovs[k] = PFilt;

    // Time update for k + 1
    if (k + 1 < T) {
      xPred = matVec2D(A, xFilt);
      if (B && uSeq) {
        const bu = matVec2D(B, uSeq[k]);
        for (let i = 0; i < n; i++) xPred[i] += bu[i];
      }
      const APA = matMul2D(matMul2D(A, PFilt), AT);
      PPred = APA.map((row, i) => row.map((v, j) => v + Q[i][j]));
    }
  }

  // Optional Rauch-Tung-Striebel (RTS) backward smoother
  let smoothedStates: number[][] | undefined;
  let smoothedCovs: number[][][] | undefined;
  if (opts?.smooth !== false) {
    smoothedStates = new Array(T);
    smoothedCovs = new Array(T);
    smoothedStates[T - 1] = [...filtStates[T - 1]];
    smoothedCovs[T - 1] = filtCovs[T - 1].map((r) => [...r]);

    for (let k = T - 2; k >= 0; k--) {
      const PNextPredInv = invertMatrix2D(predCovs[k + 1]);
      // Smoother gain G_k = P_{k|k} A^T P_{k+1|k}^{-1}
      const G = matMul2D(matMul2D(filtCovs[k], AT), PNextPredInv);
      const diffX = smoothedStates[k + 1].map((v, i) => v - predStates[k + 1][i]);
      const GdiffX = matVec2D(G, diffX);
      smoothedStates[k] = filtStates[k].map((v, i) => v + GdiffX[i]);

      const diffP = smoothedCovs[k + 1].map((row, i) =>
        row.map((v, j) => v - predCovs[k + 1][i][j])
      );
      const GdiffPGT = matMul2D(matMul2D(G, diffP), matTranspose2D(G));
      smoothedCovs[k] = filtCovs[k].map((row, i) => row.map((v, j) => v + GdiffPGT[i][j]));
    }
  }

  return Object.freeze({
    filteredStates: Object.freeze(filtStates.map((s) => Object.freeze(s))),
    filteredCovariances: Object.freeze(
      filtCovs.map((M) => Object.freeze(M.map((r) => Object.freeze(r))))
    ),
    predictedStates: Object.freeze(predStates.map((s) => Object.freeze(s))),
    predictedCovariances: Object.freeze(
      predCovs.map((M) => Object.freeze(M.map((r) => Object.freeze(r))))
    ),
    innovations: Object.freeze(innovations.map((s) => Object.freeze(s))),
    innovationCovariances: Object.freeze(
      innovCovs.map((M) => Object.freeze(M.map((r) => Object.freeze(r))))
    ),
    kalmanGains: Object.freeze(gains.map((M) => Object.freeze(M.map((r) => Object.freeze(r))))),
    logLikelihood: logLik,
    ...(smoothedStates
      ? { smoothedStates: Object.freeze(smoothedStates.map((s) => Object.freeze(s))) }
      : {}),
    ...(smoothedCovs
      ? {
          smoothedCovariances: Object.freeze(
            smoothedCovs.map((M) => Object.freeze(M.map((r) => Object.freeze(r))))
          ),
        }
      : {}),
  });
}

// ---------------------------------------------------------------------------
// Parametric Process Estimation (FindProcessParameters & EstimatedProcess)
// ---------------------------------------------------------------------------

function sampleAutocovariances(
  x: readonly number[],
  maxLag: number
): { mean: number; gamma: number[] } {
  const n = x.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += x[i];
  mean /= n;
  const gamma = new Array<number>(maxLag + 1).fill(0);
  for (let h = 0; h <= maxLag; h++) {
    let s = 0;
    for (let t = 0; t < n - h; t++) {
      s += (x[t] - mean) * (x[t + h] - mean);
    }
    gamma[h] = s / n;
  }
  return { mean, gamma };
}

function differenceSeries(x: readonly number[], d: number, lag = 1): number[] {
  let cur = [...x];
  for (let step = 0; step < d; step++) {
    const next = new Array<number>(Math.max(0, cur.length - lag));
    for (let i = lag; i < cur.length; i++) {
      next[i - lag] = cur[i] - cur[i - lag];
    }
    cur = next;
  }
  return cur;
}

function estimateAR(
  x: readonly number[],
  p: number,
  includeConstant: boolean,
  method: 'yule-walker' | 'ols' | 'mle'
): { c: number; a: number[]; v: number; ll: number } {
  const n = x.length;
  if (n <= p + 1) {
    throw new RangeError(`FindProcessParameters: need at least ${p + 2} points to fit AR(${p})`);
  }
  if (p === 0) {
    const mean = includeConstant ? x.reduce((s, v) => s + v, 0) / n : 0;
    const v = Math.max(1e-12, x.reduce((s, val) => s + (val - mean) * (val - mean), 0) / n);
    const ll = -0.5 * n * (Math.log(2 * Math.PI * v) + 1);
    return { c: mean, a: [], v, ll };
  }

  let a: number[];
  let c: number;
  let v: number;

  if (method === 'ols') {
    const rows = n - p;
    const cols = includeConstant ? p + 1 : p;
    const XtX: number[][] = Array.from({ length: cols }, () => new Array<number>(cols).fill(0));
    const Xty = new Array<number>(cols).fill(0);
    for (let t = p; t < n; t++) {
      const row = includeConstant
        ? [1, ...Array.from({ length: p }, (_, i) => x[t - 1 - i])]
        : Array.from({ length: p }, (_, i) => x[t - 1 - i]);
      for (let i = 0; i < cols; i++) {
        Xty[i] += row[i] * x[t];
        for (let j = 0; j < cols; j++) XtX[i][j] += row[i] * row[j];
      }
    }
    const beta = solveLinear(XtX, Xty);
    c = includeConstant ? beta[0] : 0;
    a = includeConstant ? beta.slice(1) : beta;
    let sse = 0;
    for (let t = p; t < n; t++) {
      let pred = c;
      for (let i = 0; i < p; i++) pred += a[i] * x[t - 1 - i];
      const err = x[t] - pred;
      sse += err * err;
    }
    v = Math.max(1e-12, sse / rows);
  } else {
    // Yule-Walker equations: Toeplitz(gamma[0..p-1]) * a = gamma[1..p]
    const { mean, gamma } = sampleAutocovariances(x, p);
    const Tmat: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (__, j) => gamma[Math.abs(i - j)])
    );
    const rhs = gamma.slice(1, p + 1);
    a = solveLinear(Tmat, rhs);
    let vEst = gamma[0];
    for (let i = 0; i < p; i++) vEst -= a[i] * gamma[i + 1];
    v = Math.max(1e-12, vEst);
    const arSum = a.reduce((s, val) => s + val, 0);
    c = includeConstant ? mean * (1 - arSum) : 0;
  }

  let sse = 0;
  const effN = n - p;
  for (let t = p; t < n; t++) {
    let pred = c;
    for (let i = 0; i < p; i++) pred += a[i] * x[t - 1 - i];
    const err = x[t] - pred;
    sse += err * err;
  }
  const ll = -0.5 * effN * (Math.log(2 * Math.PI * v) + sse / (effN * v));
  return { c, a, v, ll };
}

function estimateARMA(
  x: readonly number[],
  p: number,
  q: number,
  includeConstant: boolean,
  maxIter = 800
): { c: number; a: number[]; b: number[]; v: number; ll: number; converged: boolean } {
  const n = x.length;
  if (q === 0) {
    const arRes = estimateAR(x, p, includeConstant, 'ols');
    return { ...arRes, b: [], converged: true };
  }
  if (n <= p + q + 2) {
    throw new RangeError(
      `FindProcessParameters: series too short (length ${n}) for ARMA(${p}, ${q})`
    );
  }

  const mean = includeConstant ? x.reduce((s, v) => s + v, 0) / n : 0;
  const centered = x.map((v) => v - mean);

  // Hannan-Rissanen initialization via long AR
  const longP = Math.min(Math.max(p + q + 2, 4), Math.floor(n / 3));
  let initA = new Array<number>(p).fill(0);
  let initB = new Array<number>(q).fill(0);
  if (longP >= 1 && n > longP + 2) {
    try {
      const longAR = estimateAR(centered, longP, false, 'yule-walker');
      const eHat = new Array<number>(n).fill(0);
      for (let t = longP; t < n; t++) {
        let pred = 0;
        for (let i = 0; i < longP; i++) pred += longAR.a[i] * centered[t - 1 - i];
        eHat[t] = centered[t] - pred;
      }
      const cols = p + q;
      const XtX: number[][] = Array.from({ length: cols }, () => new Array<number>(cols).fill(0));
      const Xty = new Array<number>(cols).fill(0);
      const tStart = Math.max(longP, p, q);
      for (let t = tStart; t < n; t++) {
        const row: number[] = [];
        for (let i = 0; i < p; i++) row.push(centered[t - 1 - i]);
        for (let j = 0; j < q; j++) row.push(eHat[t - 1 - j]);
        for (let i = 0; i < cols; i++) {
          Xty[i] += row[i] * centered[t];
          for (let j = 0; j < cols; j++) XtX[i][j] += row[i] * row[j];
        }
      }
      for (let i = 0; i < cols; i++) XtX[i][i] += 1e-6;
      const coef = solveLinear(XtX, Xty);
      initA = coef.slice(0, p);
      initB = coef.slice(p);
      // Stabilize initial guess inside unit circle
      if (companionSpectralRadius(initA, -1) >= 0.98) initA = initA.map((v) => v * 0.5);
      if (companionSpectralRadius(initB, 1) >= 0.98) initB = initB.map((v) => v * 0.5);
    } catch {
      // Fall back to zero initialization
    }
  }

  // Conditional Sum-of-Squares (CSS) Gaussian MLE via Nelder-Mead
  const cssObj = (params: readonly number[]): number => {
    const aCand = params.slice(0, p);
    const bCand = params.slice(p, p + q);
    const muCand = includeConstant ? params[p + q] : 0;
    if (p > 0 && companionSpectralRadius(aCand, -1) >= 0.995) return 1e12;
    if (q > 0 && companionSpectralRadius(bCand, 1) >= 0.995) return 1e12;
    const eps = new Array<number>(n).fill(0);
    let sse = 0;
    for (let t = 0; t < n; t++) {
      let pred = 0;
      for (let i = 0; i < p; i++) if (t - 1 - i >= 0) pred += aCand[i] * (x[t - 1 - i] - muCand);
      for (let j = 0; j < q; j++) if (t - 1 - j >= 0) pred += bCand[j] * eps[t - 1 - j];
      const e = x[t] - muCand - pred;
      if (!Number.isFinite(e) || Math.abs(e) > 1e8) return 1e12;
      eps[t] = e;
      sse += e * e;
    }
    return 0.5 * n * Math.log(Math.max(1e-18, sse / n));
  };

  const x0 = includeConstant ? [...initA, ...initB, mean] : [...initA, ...initB];
  const opt = nelderMeadMinimize(cssObj, x0, { maxIter, tol: 1e-9, step: 0.08 });
  const aHat = opt.x.slice(0, p);
  const bHat = opt.x.slice(p, p + q);
  const muHat = includeConstant ? opt.x[p + q] : 0;

  const eps = new Array<number>(n).fill(0);
  let sse = 0;
  for (let t = 0; t < n; t++) {
    let pred = 0;
    for (let i = 0; i < p; i++) if (t - 1 - i >= 0) pred += aHat[i] * (x[t - 1 - i] - muHat);
    for (let j = 0; j < q; j++) if (t - 1 - j >= 0) pred += bHat[j] * eps[t - 1 - j];
    eps[t] = x[t] - muHat - pred;
    sse += eps[t] * eps[t];
  }
  const vHat = Math.max(1e-12, sse / n);
  const arSum = aHat.reduce((s, val) => s + val, 0);
  const cHat = includeConstant ? muHat * (1 - arSum) : 0;
  const ll = -0.5 * n * (Math.log(2 * Math.PI * vHat) + 1);
  return { c: cHat, a: aHat, b: bHat, v: vHat, ll, converged: opt.converged };
}

/**
 * Estimate the parameters of a stochastic process family from observed data.
 *
 * Accepts either a template process object (e.g. `ARProcess([0, 0], 1)`, `WienerProcess()`,
 * `OrnsteinUhlenbeckProcess(0, 1, 1)`, `GARCHProcess(0.1, [0.1], [0.8])`) or a process kind name
 * (`'ARProcess'`, `'MAProcess'`, `'ARMAProcess'`, `'ARIMAProcess'`, `'GARCHProcess'`, etc.).
 */
export function FindProcessParameters(
  data: SeriesInput<number>,
  processSpec: AnyStochasticProcess | AnyStochasticProcess['kind'],
  opts?: ProcessEstimationOptions
): FindProcessParametersResult {
  const { timestamps, values } = extractNumericSeries(data, 'FindProcessParameters', 2);
  const n = values.length;
  const inferredDt =
    opts?.dt !== undefined
      ? assertPositiveFinite(opts.dt, 'dt', 'FindProcessParameters')
      : timestamps.length >= 2 && timestamps[1] > timestamps[0]
        ? timestamps[1] - timestamps[0]
        : 1;
  const includeConstant = opts?.includeConstant ?? true;

  const isObj = typeof processSpec === 'object' && processSpec !== null;
  const kind: AnyStochasticProcess['kind'] =
    typeof processSpec === 'string'
      ? processSpec
      : isObj && processSpec.category === 'StochasticProcess'
        ? processSpec.kind
        : (() => {
            throw new TypeError(
              'FindProcessParameters: expected a stochastic process object or process kind string'
            );
          })();

  const makeResult = (
    fitted: AnyStochasticProcess,
    params: Record<string, unknown>,
    ll: number,
    numParams: number,
    converged = true
  ): FindProcessParametersResult => {
    const aic = 2 * numParams - 2 * ll;
    const bic = numParams * Math.log(n) - 2 * ll;
    return Object.freeze({
      kind: fitted.kind,
      params: Object.freeze(params),
      logLikelihood: ll,
      aic,
      bic,
      converged,
      process: fitted,
    });
  };

  switch (kind) {
    case 'WhiteNoiseProcess': {
      if (isObj && processSpec.kind === 'WhiteNoiseProcess' && !processSpec.gaussian) {
        throw new RangeError(
          'FindProcessParameters: estimation of a WhiteNoiseProcess supports normal values only'
        );
      }
      // Maximum likelihood with the known mean 0.
      const v = values.reduce((s, x) => s + x * x, 0) / n;
      if (!(v > 0)) {
        throw new RangeError('FindProcessParameters: the data of a WhiteNoiseProcess are all 0');
      }
      const sigma = Math.sqrt(v);
      const ll = -0.5 * n * (Math.log(2 * Math.PI * v) + 1);
      return makeResult(WhiteNoiseProcess(sigma), { sigma }, ll, 1);
    }

    case 'ARProcess': {
      const p = opts?.p ?? (isObj && processSpec.kind === 'ARProcess' ? processSpec.p : 1);
      const res = estimateAR(values, p, includeConstant, opts?.method ?? 'yule-walker');
      const fitted = ARProcess(res.c, res.a, res.v);
      return makeResult(
        fitted,
        { c: res.c, a: res.a, v: res.v },
        res.ll,
        p + (includeConstant ? 2 : 1)
      );
    }

    case 'MAProcess': {
      const q = opts?.q ?? (isObj && processSpec.kind === 'MAProcess' ? processSpec.q : 1);
      const res = estimateARMA(values, 0, q, includeConstant, opts?.maxIter);
      const fitted = MAProcess(res.c, res.b, res.v);
      return makeResult(
        fitted,
        { c: res.c, b: res.b, v: res.v },
        res.ll,
        q + (includeConstant ? 2 : 1),
        res.converged
      );
    }

    case 'ARMAProcess': {
      const p = opts?.p ?? (isObj && processSpec.kind === 'ARMAProcess' ? processSpec.p : 1);
      const q = opts?.q ?? (isObj && processSpec.kind === 'ARMAProcess' ? processSpec.q : 1);
      const res = estimateARMA(values, p, q, includeConstant, opts?.maxIter);
      const fitted = ARMAProcess(res.c, res.a, res.b, res.v);
      return makeResult(
        fitted,
        { c: res.c, a: res.a, b: res.b, v: res.v },
        res.ll,
        p + q + (includeConstant ? 2 : 1),
        res.converged
      );
    }

    case 'ARIMAProcess': {
      const p = opts?.p ?? (isObj && processSpec.kind === 'ARIMAProcess' ? processSpec.p : 1);
      const d = opts?.d ?? (isObj && processSpec.kind === 'ARIMAProcess' ? processSpec.d : 1);
      const q = opts?.q ?? (isObj && processSpec.kind === 'ARIMAProcess' ? processSpec.q : 0);
      const diffed = differenceSeries(values, d, 1);
      const res = estimateARMA(diffed, p, q, includeConstant && d === 0, opts?.maxIter);
      const fitted = ARIMAProcess(res.c, res.a, d, res.b, res.v);
      return makeResult(
        fitted,
        { c: res.c, a: res.a, d, b: res.b, v: res.v },
        res.ll,
        p + q + 1 + (includeConstant && d === 0 ? 1 : 0),
        res.converged
      );
    }

    case 'SARMAProcess':
    case 'SARIMAProcess': {
      const p =
        opts?.p ??
        (isObj && (processSpec.kind === 'SARMAProcess' || processSpec.kind === 'SARIMAProcess')
          ? processSpec.a.length
          : 1);
      const d = opts?.d ?? (isObj && processSpec.kind === 'SARIMAProcess' ? processSpec.d : 0);
      const q =
        opts?.q ??
        (isObj && (processSpec.kind === 'SARMAProcess' || processSpec.kind === 'SARIMAProcess')
          ? processSpec.b.length
          : 0);
      const s =
        opts?.s ??
        (isObj && (processSpec.kind === 'SARMAProcess' || processSpec.kind === 'SARIMAProcess')
          ? processSpec.seasonal.s
          : 4);
      const P =
        opts?.P ??
        (isObj && (processSpec.kind === 'SARMAProcess' || processSpec.kind === 'SARIMAProcess')
          ? processSpec.seasonal.alpha.length
          : 1);
      const D =
        opts?.D ?? (isObj && processSpec.kind === 'SARIMAProcess' ? processSpec.seasonal.D : 0);
      const Q =
        opts?.Q ??
        (isObj && (processSpec.kind === 'SARMAProcess' || processSpec.kind === 'SARIMAProcess')
          ? processSpec.seasonal.beta.length
          : 0);

      let work = differenceSeries(values, d, 1);
      work = differenceSeries(work, D, s);
      const base = estimateARMA(work, p, q, false, opts?.maxIter);
      const alpha = new Array<number>(P).fill(0);
      const beta = new Array<number>(Q).fill(0);
      // Estimate simple seasonal AR(1) from lag-s correlation if P >= 1
      if (P >= 1 && work.length > s + 2) {
        const { gamma } = sampleAutocovariances(work, s);
        alpha[0] = Math.max(-0.9, Math.min(0.9, gamma[0] > 0 ? gamma[s] / gamma[0] : 0));
      }
      if (kind === 'SARMAProcess') {
        const fitted = SARMAProcess(base.c, base.a, base.b, { s, alpha, beta }, base.v);
        return makeResult(
          fitted,
          { c: base.c, a: base.a, b: base.b, s, alpha, beta, v: base.v },
          base.ll,
          p + q + P + Q + 1,
          base.converged
        );
      }
      const fitted = SARIMAProcess(base.c, base.a, d, base.b, { s, alpha, D, beta }, base.v);
      return makeResult(
        fitted,
        { c: base.c, a: base.a, d, b: base.b, s, alpha, D, beta, v: base.v },
        base.ll,
        p + q + P + Q + 1,
        base.converged
      );
    }

    case 'FARIMAProcess': {
      const p = opts?.p ?? (isObj && processSpec.kind === 'FARIMAProcess' ? processSpec.p : 0);
      const q = opts?.q ?? (isObj && processSpec.kind === 'FARIMAProcess' ? processSpec.q : 0);
      // Geweke-Porter-Hudak (GPH) log-periodogram estimator of d
      const mFreq = Math.max(4, Math.floor(Math.pow(n, 0.5)));
      const mean = values.reduce((a, b) => a + b, 0) / n;
      const xs: number[] = [];
      const ys: number[] = [];
      for (let j = 1; j <= Math.min(mFreq, Math.floor(n / 2) - 1); j++) {
        const w = (2 * Math.PI * j) / n;
        let re = 0;
        let im = 0;
        for (let t = 0; t < n; t++) {
          const z = values[t] - mean;
          re += z * Math.cos(w * t);
          im -= z * Math.sin(w * t);
        }
        const I = (re * re + im * im) / (2 * Math.PI * n);
        if (I > 1e-18) {
          xs.push(Math.log(4 * Math.sin(w / 2) * Math.sin(w / 2)));
          ys.push(Math.log(I));
        }
      }
      let dHat = 0;
      if (xs.length >= 2) {
        const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
        const my = ys.reduce((a, b) => a + b, 0) / ys.length;
        let num = 0;
        let den = 0;
        for (let i = 0; i < xs.length; i++) {
          num += (xs[i] - mx) * (ys[i] - my);
          den += (xs[i] - mx) * (xs[i] - mx);
        }
        dHat = den > 0 ? Math.max(-0.49, Math.min(0.49, -num / den)) : 0;
      }
      // Fractionally difference series by dHat using truncated binomial weights
      const wDiff = fractionalWeights(-dHat, Math.min(n - 1, 64));
      const fracDiff = new Array<number>(n);
      for (let t = 0; t < n; t++) {
        let s = 0;
        const lim = Math.min(t, wDiff.length - 1);
        for (let k = 0; k <= lim; k++) s += wDiff[k] * (values[t - k] - mean);
        fracDiff[t] = s;
      }
      const arma = estimateARMA(fracDiff, p, q, false, opts?.maxIter);
      const fitted = FARIMAProcess(0, arma.a, dHat, arma.b, arma.v);
      return makeResult(
        fitted,
        { a: arma.a, d: dHat, b: arma.b, v: arma.v },
        arma.ll,
        p + q + 2,
        arma.converged
      );
    }

    case 'ARCHProcess':
    case 'GARCHProcess': {
      const q =
        opts?.q ??
        (isObj && (processSpec.kind === 'ARCHProcess' || processSpec.kind === 'GARCHProcess')
          ? processSpec.q
          : 1);
      const p =
        kind === 'ARCHProcess'
          ? 0
          : (opts?.p ?? (isObj && processSpec.kind === 'GARCHProcess' ? processSpec.p : 1));
      const mean = values.reduce((a, b) => a + b, 0) / n;
      const resid = values.map((v) => v - mean);
      const s2 = Math.max(1e-8, resid.reduce((a, v) => a + v * v, 0) / n);

      // Parameterize in unconstrained space via exp / softmax so positivity & stationarity hold strictly
      const unpack = (z: readonly number[]): { kappa: number; alpha: number[]; beta: number[] } => {
        const kappa = Math.exp(Math.max(-20, Math.min(20, z[0])));
        const raw = z.slice(1).map((v) => Math.exp(Math.max(-15, Math.min(15, v))));
        const denom = 1 + raw.reduce((a, b) => a + b, 0);
        const alpha = raw.slice(0, q).map((v) => (0.995 * v) / denom);
        const beta = raw.slice(q, q + p).map((v) => (0.995 * v) / denom);
        return { kappa, alpha, beta };
      };

      const obj = (z: readonly number[]): number => {
        const { kappa, alpha, beta } = unpack(z);
        const ll = garchLogLikelihood(resid, kappa, alpha, beta);
        return Number.isFinite(ll) ? -ll : 1e12;
      };

      const initZ = [
        Math.log(0.1 * s2),
        ...Array.from({ length: q }, () => Math.log(0.15 / q)),
        ...Array.from({ length: p }, () => Math.log(0.75 / Math.max(1, p))),
      ];
      const opt = nelderMeadMinimize(obj, initZ, { maxIter: opts?.maxIter ?? 800, tol: 1e-8 });
      const { kappa, alpha, beta } = unpack(opt.x);
      const ll = -opt.fval;
      if (kind === 'ARCHProcess') {
        const fitted = ARCHProcess(kappa, alpha);
        return makeResult(fitted, { kappa, alpha }, ll, q + 1, opt.converged);
      }
      const fitted = GARCHProcess(kappa, alpha, beta);
      return makeResult(fitted, { kappa, alpha, beta }, ll, p + q + 1, opt.converged);
    }

    case 'WienerProcess': {
      const m = n - 1;
      const diffs = new Array<number>(m);
      for (let i = 0; i < m; i++) diffs[i] = values[i + 1] - values[i];
      const meanDiff = diffs.reduce((a, b) => a + b, 0) / m;
      const muHat = meanDiff / inferredDt;
      let sse = 0;
      for (let i = 0; i < m; i++) {
        const e = diffs[i] - meanDiff;
        sse += e * e;
      }
      const sigmaHat = Math.sqrt(Math.max(1e-12, sse / (m * inferredDt)));
      const ll = -0.5 * m * (Math.log(2 * Math.PI * sigmaHat * sigmaHat * inferredDt) + 1);
      const fitted = WienerProcess(muHat, sigmaHat, values[0]);
      return makeResult(fitted, { mu: muHat, sigma: sigmaHat, x0: values[0] }, ll, 2);
    }

    case 'GeometricBrownianMotionProcess': {
      const m = n - 1;
      const logRet = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        if (!(values[i] > 0) || !(values[i + 1] > 0)) {
          throw new RangeError(
            'FindProcessParameters: GeometricBrownianMotionProcess requires positive data'
          );
        }
        logRet[i] = Math.log(values[i + 1] / values[i]);
      }
      const meanR = logRet.reduce((a, b) => a + b, 0) / m;
      let sse = 0;
      for (let i = 0; i < m; i++) {
        const e = logRet[i] - meanR;
        sse += e * e;
      }
      const sigma2 = Math.max(1e-12, sse / (m * inferredDt));
      const sigmaHat = Math.sqrt(sigma2);
      const muHat = meanR / inferredDt + 0.5 * sigma2;
      const ll =
        -0.5 * m * (Math.log(2 * Math.PI * sigma2 * inferredDt) + 1) -
        values.slice(1).reduce((a, v) => a + Math.log(v), 0);
      const fitted = GeometricBrownianMotionProcess(muHat, sigmaHat, values[0]);
      return makeResult(fitted, { mu: muHat, sigma: sigmaHat, x0: values[0] }, ll, 2);
    }

    case 'OrnsteinUhlenbeckProcess': {
      // Exact discrete-time AR(1) Gaussian MLE: X_{k+1} = alpha + phi X_k + eps_k
      const m = n - 1;
      let sx = 0;
      let sy = 0;
      let sxx = 0;
      let sxy = 0;
      for (let i = 0; i < m; i++) {
        sx += values[i];
        sy += values[i + 1];
        sxx += values[i] * values[i];
        sxy += values[i] * values[i + 1];
      }
      const mx = sx / m;
      const my = sy / m;
      const num = sxy - m * mx * my;
      const den = sxx - m * mx * mx;
      const phiRaw = den > 1e-15 ? num / den : 0.5;
      const phi = Math.max(1e-6, Math.min(1 - 1e-6, phiRaw));
      const alpha = my - phi * mx;
      let sse = 0;
      for (let i = 0; i < m; i++) {
        const e = values[i + 1] - (alpha + phi * values[i]);
        sse += e * e;
      }
      const epsVar = Math.max(1e-12, sse / m);
      const thetaHat = -Math.log(phi) / inferredDt;
      const muHat = alpha / (1 - phi);
      const sigmaHat = Math.sqrt((2 * thetaHat * epsVar) / Math.max(1e-12, 1 - phi * phi));
      const ll = -0.5 * m * (Math.log(2 * Math.PI * epsVar) + 1);
      const fitted = OrnsteinUhlenbeckProcess(muHat, sigmaHat, thetaHat, values[0]);
      return makeResult(
        fitted,
        { mu: muHat, sigma: sigmaHat, theta: thetaHat, x0: values[0] },
        ll,
        3
      );
    }

    case 'CoxIngersollRossProcess': {
      const m = n - 1;
      for (let i = 0; i < n; i++) {
        if (!(values[i] > 0)) {
          throw new RangeError(
            'FindProcessParameters: CoxIngersollRossProcess requires positive data'
          );
        }
      }
      // Weighted OLS on (X_{i+1} - X_i) / sqrt(X_i) = (theta*mu*dt)/sqrt(X_i) - (theta*dt)*sqrt(X_i) + sigma*sqrt(dt)*Z_i
      let s11 = 0;
      let s12 = 0;
      let s22 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < m; i++) {
        const xi = values[i];
        const sq = Math.sqrt(xi);
        const y = (values[i + 1] - xi) / sq;
        const z1 = 1 / sq;
        const z2 = -sq;
        s11 += z1 * z1;
        s12 += z1 * z2;
        s22 += z2 * z2;
        b1 += z1 * y;
        b2 += z2 * y;
      }
      const [c1, c2] = solveLinear(
        [
          [s11, s12],
          [s12, s22],
        ],
        [b1, b2]
      );
      const thetaHat = Math.max(1e-4, c2 / inferredDt);
      const muHat = Math.max(1e-4, c1 / Math.max(1e-8, c2));
      let sse = 0;
      for (let i = 0; i < m; i++) {
        const sq = Math.sqrt(values[i]);
        const err =
          (values[i + 1] - values[i]) / sq - (thetaHat * (muHat - values[i]) * inferredDt) / sq;
        sse += err * err;
      }
      const sigmaHat = Math.sqrt(Math.max(1e-12, sse / (m * inferredDt)));
      const ll = -0.5 * m * (Math.log(2 * Math.PI * sigmaHat * sigmaHat * inferredDt) + 1);
      const fitted = CoxIngersollRossProcess(muHat, sigmaHat, thetaHat, values[0]);
      return makeResult(
        fitted,
        { mu: muHat, sigma: sigmaHat, theta: thetaHat, x0: values[0] },
        ll,
        3
      );
    }

    case 'PoissonProcess': {
      // Interpret monotonically non-decreasing counts over time span or inter-arrival increments
      const span = timestamps[n - 1] - timestamps[0];
      const deltaN = values[n - 1] - values[0];
      const muHat =
        span > 0 && deltaN > 0
          ? deltaN / span
          : Math.max(1e-9, values.reduce((a, b) => a + Math.max(0, b), 0) / (n * inferredDt));
      const fitted = PoissonProcess(muHat);
      const ll = deltaN > 0 && span > 0 ? deltaN * Math.log(muHat * span) - muHat * span : 0;
      return makeResult(fitted, { mu: muHat }, ll, 1);
    }

    case 'BernoulliProcess': {
      let sum = 0;
      for (let i = 0; i < n; i++) {
        if (values[i] !== 0 && values[i] !== 1) {
          throw new RangeError('FindProcessParameters: BernoulliProcess requires binary 0/1 data');
        }
        sum += values[i];
      }
      const pHat = sum / n;
      const ll =
        (sum > 0 ? sum * Math.log(pHat) : 0) + (n - sum > 0 ? (n - sum) * Math.log(1 - pHat) : 0);
      return makeResult(BernoulliProcess(pHat), { p: pHat }, ll, 1);
    }

    case 'BinomialProcess': {
      const m = n - 1;
      let successes = 0;
      for (let i = 0; i < m; i++) {
        const diff = values[i + 1] - values[i];
        if (diff !== 0 && diff !== 1) {
          throw new RangeError('FindProcessParameters: BinomialProcess requires 0/1 increments');
        }
        successes += diff;
      }
      const pHat = successes / m;
      const ll =
        (successes > 0 ? successes * Math.log(pHat) : 0) +
        (m - successes > 0 ? (m - successes) * Math.log(1 - pHat) : 0);
      return makeResult(BinomialProcess(pHat), { p: pHat }, ll, 1);
    }

    case 'RandomWalkProcess': {
      const m = n - 1;
      let up = 0;
      let down = 0;
      for (let i = 0; i < m; i++) {
        const step = values[i + 1] - values[i];
        if (step > 0) up++;
        else if (step < 0) down++;
      }
      const pHat = up / m;
      const qHat = down / m;
      const stay = (m - up - down) / m;
      const ll =
        (up > 0 ? up * Math.log(pHat) : 0) +
        (down > 0 ? down * Math.log(qHat) : 0) +
        (m - up - down > 0 ? (m - up - down) * Math.log(stay) : 0);
      return makeResult(RandomWalkProcess(pHat, qHat), { p: pHat, q: qHat }, ll, 2);
    }

    case 'DiscreteMarkovProcess': {
      const states = values.map((v) => Math.round(v));
      const minS = Math.min(...states);
      const maxS = Math.max(...states);
      if (minS < 0) {
        throw new RangeError(
          'FindProcessParameters: DiscreteMarkovProcess requires non-negative integer states'
        );
      }
      const numStates =
        opts?.numStates ??
        (isObj && processSpec.kind === 'DiscreteMarkovProcess' ? processSpec.numStates : maxS + 1);
      const counts: number[][] = Array.from({ length: numStates }, () =>
        new Array<number>(numStates).fill(0)
      );
      for (let i = 0; i < n - 1; i++) {
        counts[states[i]][states[i + 1]]++;
      }
      let ll = 0;
      const P = counts.map((row, r) => {
        const s = row.reduce((a, b) => a + b, 0);
        if (s === 0) return row.map((_, c) => (c === r ? 1 : 0));
        return row.map((cnt) => {
          const p = cnt / s;
          if (cnt > 0) ll += cnt * Math.log(p);
          return p;
        });
      });
      const fitted = DiscreteMarkovProcess(states[0], P);
      return makeResult(
        fitted,
        { initialState: states[0], transitionMatrix: P },
        ll,
        numStates * (numStates - 1)
      );
    }

    case 'ContinuousMarkovProcess': {
      const states = values.map((v) => Math.round(v));
      const maxS = Math.max(...states);
      const numStates =
        opts?.numStates ??
        (isObj && processSpec.kind === 'ContinuousMarkovProcess'
          ? processSpec.numStates
          : maxS + 1);
      const holdTime = new Array<number>(numStates).fill(0);
      const jumpCounts: number[][] = Array.from({ length: numStates }, () =>
        new Array<number>(numStates).fill(0)
      );
      for (let i = 0; i < n - 1; i++) {
        const dtStep = Math.max(1e-12, timestamps[i + 1] - timestamps[i]);
        holdTime[states[i]] += dtStep;
        if (states[i + 1] !== states[i]) jumpCounts[states[i]][states[i + 1]]++;
      }
      const Q: number[][] = Array.from({ length: numStates }, (_, i) => {
        const row = new Array<number>(numStates).fill(0);
        let off = 0;
        for (let j = 0; j < numStates; j++) {
          if (i !== j && holdTime[i] > 0) {
            row[j] = jumpCounts[i][j] / holdTime[i];
            off += row[j];
          }
        }
        row[i] = -off;
        return row;
      });
      const fitted = ContinuousMarkovProcess(states[0], Q);
      return makeResult(
        fitted,
        { initialState: states[0], generatorMatrix: Q },
        0,
        numStates * (numStates - 1)
      );
    }

    case 'HiddenMarkovProcess': {
      const seq = values.map((v) => Math.round(v));
      const numStates =
        opts?.numStates ??
        (isObj && processSpec.kind === 'HiddenMarkovProcess' ? processSpec.numStates : 2);
      const numSymbols =
        opts?.numSymbols ??
        (isObj && processSpec.kind === 'HiddenMarkovProcess' && processSpec.numSymbols !== null
          ? processSpec.numSymbols
          : Math.max(...seq) + 1);
      const transGuess =
        isObj && processSpec.kind === 'HiddenMarkovProcess'
          ? processSpec.transitionMatrix
          : Array.from({ length: numStates }, (_, i) =>
              Array.from({ length: numStates }, (__, j) =>
                i === j ? 0.7 : 0.3 / Math.max(1, numStates - 1)
              )
            );
      const emisGuess =
        isObj && processSpec.kind === 'HiddenMarkovProcess' && processSpec.emissionMatrix
          ? processSpec.emissionMatrix
          : Array.from({ length: numStates }, (_, i) =>
              Array.from({ length: numSymbols }, (__, k) => {
                const raw = 1 + ((i + k) % numSymbols === 0 ? 0.5 : 0);
                return raw;
              })
            ).map((row) => {
              const s = row.reduce((a, b) => a + b, 0);
              return row.map((v) => v / s);
            });
      const initGuess =
        isObj && processSpec.kind === 'HiddenMarkovProcess'
          ? processSpec.initialDistribution
          : Array.from({ length: numStates }, () => 1 / numStates);
      const trained = hmmtrain(seq, transGuess, emisGuess, {
        init: initGuess,
        maxIterations: opts?.maxIter ?? 200,
      });
      const fitted = HiddenMarkovProcess(trained.init, trained.trans, trained.emis);
      const ll =
        trained.logLikelihoods.length > 0
          ? trained.logLikelihoods[trained.logLikelihoods.length - 1]
          : Number.NEGATIVE_INFINITY;
      return makeResult(
        fitted,
        { init: trained.init, transitionMatrix: trained.trans, emissionMatrix: trained.emis },
        ll,
        numStates * (numStates - 1) + numStates * (numSymbols - 1),
        trained.converged
      );
    }

    default:
      throw new RangeError(`FindProcessParameters: estimation is not supported for '${kind}'`);
  }
}

/**
 * Fit a parametric stochastic process to `data` and return the fitted frozen process object.
 */
export function EstimatedProcess(
  data: SeriesInput<number>,
  processSpec: AnyStochasticProcess | AnyStochasticProcess['kind'],
  opts?: ProcessEstimationOptions
): AnyStochasticProcess {
  return FindProcessParameters(data, processSpec, opts).process;
}

// ---------------------------------------------------------------------------
// ProcessParameterQ & ProcessParameterAssumptions
// ---------------------------------------------------------------------------

const isFinNum = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
const isPos = (v: unknown): boolean => isFinNum(v) && (v as number) > 0;
const isNonNeg = (v: unknown): boolean => isFinNum(v) && (v as number) >= 0;
const isProb = (v: unknown): boolean => isFinNum(v) && (v as number) >= 0 && (v as number) <= 1;
const isFinArr = (v: unknown): boolean => Array.isArray(v) && v.every((x) => isFinNum(x));

const PROCESS_ASSUMPTIONS: Record<
  string,
  {
    readonly conditions: readonly string[];
    readonly check: (p: Readonly<Record<string, unknown>>) => boolean;
  }
> = {
  WhiteNoiseProcess: {
    conditions: ['sigma > 0', 'the distribution has mean 0 and a finite variance'],
    check: (p) => {
      if (!isPos(p.sigma)) return false;
      const dist = p.distribution as { mean?: unknown; variance?: unknown } | null | undefined;
      if (dist === undefined) return true;
      if (typeof dist !== 'object' || dist === null || !isPos(dist.variance)) return false;
      return isFinNum(dist.mean) && Math.abs(dist.mean as number) <= 1e-12 * (p.sigma as number);
    },
  },
  ARProcess: {
    conditions: ['a is a finite vector', 'v > 0', 'c is finite'],
    check: (p) => isFinArr(p.a) && isPos(p.v) && isFinNum(p.c ?? 0),
  },
  MAProcess: {
    conditions: ['b is a finite vector', 'v > 0', 'c is finite'],
    check: (p) => isFinArr(p.b) && isPos(p.v) && isFinNum(p.c ?? 0),
  },
  ARMAProcess: {
    conditions: ['a, b are finite vectors', 'v > 0', 'c is finite'],
    check: (p) => isFinArr(p.a) && isFinArr(p.b) && isPos(p.v) && isFinNum(p.c ?? 0),
  },
  ARIMAProcess: {
    conditions: ['a, b are finite vectors', 'd >= 0 integer', 'v > 0'],
    check: (p) =>
      isFinArr(p.a) &&
      isFinArr(p.b) &&
      typeof p.d === 'number' &&
      Number.isInteger(p.d) &&
      p.d >= 0 &&
      isPos(p.v),
  },
  SARMAProcess: {
    conditions: [
      'a, b, seasonal.alpha, seasonal.beta are finite vectors',
      'seasonal.s >= 1 integer',
      'v > 0',
    ],
    check: (p) => {
      const seas = p.seasonal as Readonly<Record<string, unknown>> | undefined;
      return (
        isFinArr(p.a) &&
        isFinArr(p.b) &&
        typeof seas === 'object' &&
        seas !== null &&
        typeof seas.s === 'number' &&
        Number.isInteger(seas.s) &&
        seas.s >= 1 &&
        isFinArr(seas.alpha) &&
        isFinArr(seas.beta) &&
        isPos(p.v)
      );
    },
  },
  SARIMAProcess: {
    conditions: [
      'a, b, seasonal.alpha, seasonal.beta finite',
      'd >= 0, seasonal.D >= 0 integers',
      'seasonal.s >= 1 integer',
      'v > 0',
    ],
    check: (p) => {
      const seas = p.seasonal as Readonly<Record<string, unknown>> | undefined;
      return (
        isFinArr(p.a) &&
        isFinArr(p.b) &&
        typeof p.d === 'number' &&
        Number.isInteger(p.d) &&
        p.d >= 0 &&
        typeof seas === 'object' &&
        seas !== null &&
        typeof seas.s === 'number' &&
        Number.isInteger(seas.s) &&
        seas.s >= 1 &&
        typeof seas.D === 'number' &&
        Number.isInteger(seas.D) &&
        seas.D >= 0 &&
        isFinArr(seas.alpha) &&
        isFinArr(seas.beta) &&
        isPos(p.v)
      );
    },
  },
  FARIMAProcess: {
    conditions: [
      'a, b are finite vectors',
      'd is finite (-0.5 < d < 0.5 for stationarity)',
      'v > 0',
    ],
    check: (p) => isFinArr(p.a) && isFinArr(p.b) && isFinNum(p.d) && isPos(p.v),
  },
  ARCHProcess: {
    conditions: ['kappa > 0', 'alpha_i >= 0 for all i'],
    check: (p) =>
      isPos(p.kappa) && Array.isArray(p.alpha) && p.alpha.length > 0 && p.alpha.every(isNonNeg),
  },
  GARCHProcess: {
    conditions: ['kappa > 0', 'alpha_i >= 0', 'beta_j >= 0'],
    check: (p) =>
      isPos(p.kappa) &&
      Array.isArray(p.alpha) &&
      p.alpha.length > 0 &&
      p.alpha.every(isNonNeg) &&
      Array.isArray(p.beta) &&
      p.beta.every(isNonNeg),
  },
  WienerProcess: {
    conditions: ['mu is finite', 'sigma > 0', 'x0 is finite'],
    check: (p) => isFinNum(p.mu) && isPos(p.sigma) && isFinNum(p.x0 ?? 0),
  },
  GeometricBrownianMotionProcess: {
    conditions: ['mu is finite', 'sigma > 0', 'x0 > 0'],
    check: (p) => isFinNum(p.mu) && isPos(p.sigma) && isPos(p.x0),
  },
  OrnsteinUhlenbeckProcess: {
    conditions: ['mu is finite', 'sigma > 0', 'theta > 0'],
    check: (p) =>
      isFinNum(p.mu) && isPos(p.sigma) && isPos(p.theta) && (p.x0 === undefined || isFinNum(p.x0)),
  },
  CoxIngersollRossProcess: {
    conditions: ['mu > 0', 'sigma > 0', 'theta > 0', 'x0 >= 0 (if provided)'],
    check: (p) =>
      isPos(p.mu) && isPos(p.sigma) && isPos(p.theta) && (p.x0 === undefined || isNonNeg(p.x0)),
  },
  BrownianBridgeProcess: {
    conditions: ['sigma > 0', 't2 > t1', 'x1, x2 finite'],
    check: (p) =>
      isPos(p.sigma) &&
      isFinNum(p.t1) &&
      isFinNum(p.t2) &&
      (p.t2 as number) > (p.t1 as number) &&
      isFinNum(p.x1) &&
      isFinNum(p.x2),
  },
  ItoProcess: {
    conditions: ['drift and diffusion are functions', 'x0, t0 finite'],
    check: (p) =>
      typeof p.drift === 'function' &&
      typeof p.diffusion === 'function' &&
      isFinNum(p.x0) &&
      isFinNum(p.t0),
  },
  StratonovichProcess: {
    conditions: ['drift and diffusion are functions', 'x0, t0 finite'],
    check: (p) =>
      typeof p.drift === 'function' &&
      typeof p.diffusion === 'function' &&
      isFinNum(p.x0) &&
      isFinNum(p.t0),
  },
  FractionalBrownianMotionProcess: {
    conditions: ['mu finite', 'sigma > 0', '0 < h < 1'],
    check: (p) =>
      isFinNum(p.mu) &&
      isPos(p.sigma) &&
      isFinNum(p.h) &&
      (p.h as number) > 0 &&
      (p.h as number) < 1,
  },
  FractionalGaussianNoiseProcess: {
    conditions: ['mu finite', 'sigma > 0', '0 < h < 1'],
    check: (p) =>
      isFinNum(p.mu) &&
      isPos(p.sigma) &&
      isFinNum(p.h) &&
      (p.h as number) > 0 &&
      (p.h as number) < 1,
  },
  TelegraphProcess: {
    conditions: ['rate > 0'],
    check: (p) => isPos(p.rate),
  },
  RandomWalkProcess: {
    conditions: ['0 <= p <= 1', '0 <= q <= 1', 'p + q <= 1'],
    check: (p) => isProb(p.p) && isProb(p.q) && (p.p as number) + (p.q as number) <= 1 + 1e-12,
  },
  PoissonProcess: {
    conditions: ['mu > 0'],
    check: (p) => isPos(p.mu),
  },
  CompoundPoissonProcess: {
    conditions: ['lambda > 0', 'jumpDistribution is valid'],
    check: (p) =>
      isPos(p.lambda) && typeof p.jumpDistribution === 'object' && p.jumpDistribution !== null,
  },
  InhomogeneousPoissonProcess: {
    conditions: ['intensity(t) >= 0 is a function', 't0 is finite'],
    check: (p) => typeof p.intensity === 'function' && isFinNum(p.t0),
  },
  RenewalProcess: {
    conditions: ['renewalDistribution has positive mean'],
    check: (p) => typeof p.renewalDistribution === 'object' && p.renewalDistribution !== null,
  },
  CompoundRenewalProcess: {
    conditions: ['renewalDistribution has positive mean', 'jumpDistribution is valid'],
    check: (p) =>
      typeof p.renewalDistribution === 'object' &&
      p.renewalDistribution !== null &&
      typeof p.jumpDistribution === 'object' &&
      p.jumpDistribution !== null,
  },
  BernoulliProcess: {
    conditions: ['0 <= p <= 1'],
    check: (p) => isProb(p.p),
  },
  BinomialProcess: {
    conditions: ['0 <= p <= 1'],
    check: (p) => isProb(p.p),
  },
  DiscreteMarkovProcess: {
    conditions: [
      'initialDistribution is a probability vector',
      'transitionMatrix is row-stochastic',
    ],
    check: (p) =>
      Array.isArray(p.initialDistribution) &&
      Array.isArray(p.transitionMatrix) &&
      p.transitionMatrix.length > 0,
  },
  ContinuousMarkovProcess: {
    conditions: [
      'initialDistribution is a probability vector',
      'generatorMatrix has non-negative off-diagonals and zero row sums',
    ],
    check: (p) =>
      Array.isArray(p.initialDistribution) &&
      Array.isArray(p.generatorMatrix) &&
      p.generatorMatrix.length > 0,
  },
  HiddenMarkovProcess: {
    conditions: [
      'initialDistribution is a probability vector',
      'transitionMatrix is row-stochastic',
      'emissionMatrix or emissionDistributions provided',
    ],
    check: (p) =>
      Array.isArray(p.initialDistribution) &&
      Array.isArray(p.transitionMatrix) &&
      (Array.isArray(p.emissionMatrix) || Array.isArray(p.emissionDistributions)),
  },
  QueueingProcess: {
    conditions: [
      'arrivalRate > 0',
      'serviceRate > 0',
      'servers >= 1 integer',
      'capacity >= servers',
    ],
    check: (p) =>
      isPos(p.arrivalRate) &&
      isPos(p.serviceRate) &&
      typeof p.servers === 'number' &&
      Number.isInteger(p.servers) &&
      p.servers >= 1,
  },
  QueueingNetworkProcess: {
    conditions: [
      'externalArrivals >= 0',
      'serviceRates > 0',
      'routingMatrix rows sum <= 1',
      'servers >= 1 integers',
    ],
    check: (p) =>
      Array.isArray(p.externalArrivals) &&
      Array.isArray(p.serviceRates) &&
      Array.isArray(p.routingMatrix) &&
      Array.isArray(p.servers),
  },
  TransformedProcess: {
    conditions: ['transform is a function', 'baseProcesses is non-empty'],
    check: (p) =>
      typeof p.transform === 'function' &&
      Array.isArray(p.baseProcesses) &&
      p.baseProcesses.length > 0,
  },
};

/**
 * Test whether `proc` is a valid stochastic process whose parameters satisfy all mathematical
 * domain constraints. Returns `false` for non-process inputs.
 */
export function ProcessParameterQ(proc: unknown): boolean {
  if (typeof proc !== 'object' || proc === null) return false;
  const rec = proc as Readonly<Record<string, unknown>>;
  if (rec.category !== 'StochasticProcess' || typeof rec.kind !== 'string') return false;
  const rule = PROCESS_ASSUMPTIONS[rec.kind];
  if (!rule) return false;
  return rule.check(rec);
}

/**
 * Return structured parameter domain assumptions for a stochastic process object or process kind name.
 */
export function ProcessParameterAssumptions(
  procOrKind: StochasticProcessRef | AnyStochasticProcess['kind']
): ProcessParameterAssumptionsResult {
  const isObj = typeof procOrKind === 'object' && procOrKind !== null;
  const kind = typeof procOrKind === 'string' ? procOrKind : isObj ? procOrKind.kind : '';
  const rule = PROCESS_ASSUMPTIONS[kind];
  if (!rule) {
    throw new TypeError(`ProcessParameterAssumptions: unknown process '${String(kind)}'`);
  }
  const valid = isObj ? ProcessParameterQ(procOrKind) : undefined;
  return Object.freeze({
    kind,
    conditions: Object.freeze([...rule.conditions]),
    ...(valid !== undefined ? { valid } : {}),
    check: rule.check,
  });
}
