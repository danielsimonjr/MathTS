import { assertOptions, finiteSample } from '../families/parametric-families/data-families.js';
import { type Generator } from '../random-generators/generator.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import { chainDiagnostics, type ChainDiagnostics } from './chain-diagnostics.js';
import { streamOf, type StreamOptions } from './random-stream.js';

/** Log density, up to a constant, with its gradient: `[logpdf, gradient]`. */
export type LogDensityWithGradient = (
  x: number[]
) => readonly [number, readonly number[] | Float64Array];

/** Log density without a gradient, for the option `useNumericalGradient`. */
export type LogDensity = (x: number[]) => number;

/** What a trajectory draws at random: nothing, the number of steps, or also the step size. */
export type HmcJitter = 'none' | 'jitter-numsteps' | 'jitter-both';

/** Options of {@link hmcSampler}. */
export interface HmcSamplerOptions {
  /** `logpdf` returns only the log density; central differences give the gradient. */
  useNumericalGradient?: boolean;
  /** Step size of the leapfrog integrator (default 0.1). */
  stepSize?: number;
  /** Number of leapfrog steps of a proposal (default 50). */
  numSteps?: number;
  /** Mass of each variable (default 1). */
  massVector?: ArrayLike<number>;
  /** Default `'jitter-both'`. */
  jitterMethod?: HmcJitter;
}

/** Options of the `estimateMAP` method. */
export interface EstimateMapOptions {
  /** Where to start (default: the start point of the sampler). */
  startPoint?: ArrayLike<number>;
  /** Largest number of iterations (default 1000). */
  iterationLimit?: number;
  /** Stop when the largest gradient component is this small, relative to the first (1e-6). */
  gradientTolerance?: number;
  /** Stop when a step is this small (default 1e-6). */
  stepTolerance?: number;
}

/** Result of the `estimateMAP` method. */
export interface MapEstimate {
  /** Point with the largest log density that was found. */
  xhat: number[];
  /** Log density there. */
  logpdf: number;
  /** Largest absolute component of the gradient there. */
  gradientNorm: number;
  /** Iterations that were made. */
  iterations: number;
  /** `true` when a tolerance was reached before the iteration limit. */
  converged: boolean;
}

/** Options of the `tuneSampler` method. */
export interface TuneSamplerOptions extends StreamOptions {
  /** Where to start (default: the start point of the sampler). */
  start?: ArrayLike<number>;
  /** `'dual-averaging'` (default) or `'none'`. */
  stepSizeTuningMethod?: 'dual-averaging' | 'none';
  /** How to choose the masses: from draws (default), the Hessian at the start, or not at all. */
  massVectorTuningMethod?: 'iterative-sampling' | 'hessian' | 'none';
  /** Trajectories for the step size (default 100). */
  numStepSizeTuningIterations?: number;
  /** Mean acceptance probability to reach (default 0.65). */
  targetAcceptanceRatio?: number;
  /** Largest number of leapfrog steps (default 2000). */
  numStepsLimit?: number;
}

/** Options of the `drawSamples` method. */
export interface DrawSamplesOptions extends StreamOptions {
  /** Draws to leave out at the start (default 1000). */
  burnin?: number;
  /** Draws to keep (default 1000). */
  numSamples?: number;
  /** Keep each `thinSize`-th draw (default 1). */
  thinSize?: number;
  /** Where to start (default: the start point of the sampler). */
  startPoint?: ArrayLike<number>;
}

/** Result of the `drawSamples` method. */
export interface HmcDraws {
  /** One draw per row. */
  chain: number[][];
  /** The last state; use it as `startPoint` to continue the chain. */
  endpoint: number[];
  /** Fraction of the proposals that were accepted. */
  acceptanceRatio: number;
}

/** State of a chain: position, log density and gradient. */
interface State {
  x: number[];
  logpdf: number;
  gradient: number[];
}

function count(fn: string, name: string, value: unknown, least: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < least) {
    throw new RangeError(`${fn}: ${name} must be an integer of at least ${least}`);
  }
  return value;
}

function positive(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!(value > 0) || value === Infinity) {
    throw new RangeError(`${fn}: ${name} must be a positive finite number`);
  }
  return value;
}

function oneOf<T extends string>(
  fn: string,
  name: string,
  value: unknown,
  allowed: readonly T[]
): T {
  const found = allowed.find((v) => v === value);
  if (found === undefined) {
    throw new TypeError(`${fn}: ${name} must be one of '${allowed.join("', '")}'`);
  }
  return found;
}

const largest = (v: readonly number[]): number => v.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * b[i], 0);

/** Central differences of a log density. */
function numericalGradient(logpdf: LogDensity): LogDensityWithGradient {
  return (x) => {
    const at = x.slice();
    const gradient = x.map((v, i) => {
      const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(v));
      at[i] = v + h;
      const up = logpdf(at);
      const high = at[i];
      at[i] = v - h;
      const down = logpdf(at);
      const width = high - at[i];
      at[i] = v;
      return (up - down) / width;
    });
    return [logpdf(x), gradient];
  };
}

/**
 * Hamiltonian Monte Carlo sampler for a log density with a gradient. {@link hmcSampler} creates it.
 *
 * MATLAB: `HamiltonianSampler`. A sampler does not change; `tuneSampler` returns a new one.
 */
export class HamiltonianSampler {
  /** Start point of the chains. */
  readonly startPoint: readonly number[];
  /** Step size of the leapfrog integrator. */
  readonly stepSize: number;
  /** Number of leapfrog steps of a proposal. */
  readonly numSteps: number;
  /** Mass of each variable. */
  readonly massVector: readonly number[];
  /** What a trajectory draws at random. */
  readonly jitterMethod: HmcJitter;
  /** Number of variables. */
  readonly numVariables: number;
  readonly #density: LogDensityWithGradient;

  /**
   * Create a sampler; `hmcSampler` also accepts a density without a gradient.
   *
   * @param logpdf - Returns the log density and its gradient
   * @param startPoint - Start point, with a finite log density
   * @param options - Step size, number of steps, masses and jitter
   */
  constructor(
    logpdf: LogDensityWithGradient,
    startPoint: ArrayLike<number>,
    options: Omit<HmcSamplerOptions, 'useNumericalGradient'> = {}
  ) {
    const fn = 'HamiltonianSampler';
    if (typeof logpdf !== 'function') throw new TypeError(`${fn}: logpdf must be a function`);
    assertOptions(fn, options, ['stepSize', 'numSteps', 'massVector', 'jitterMethod']);
    this.#density = logpdf;
    this.startPoint = finiteSample(fn, startPoint, 'startPoint');
    this.numVariables = this.startPoint.length;
    this.stepSize = positive(fn, 'stepSize', options.stepSize ?? 0.1);
    this.numSteps = count(fn, 'numSteps', options.numSteps ?? 50, 1);
    this.massVector =
      options.massVector === undefined
        ? this.startPoint.map(() => 1)
        : finiteSample(fn, options.massVector, 'massVector');
    if (this.massVector.length !== this.numVariables || this.massVector.some((m) => !(m > 0))) {
      throw new RangeError(`${fn}: massVector must have ${this.numVariables} positive numbers`);
    }
    this.jitterMethod = oneOf(fn, 'jitterMethod', options.jitterMethod ?? 'jitter-both', [
      'none',
      'jitter-numsteps',
      'jitter-both',
    ]);
    this.#state(fn, this.startPoint);
  }

  /** Log density and gradient at a point. */
  logpdf(x: ArrayLike<number>): { logpdf: number; gradient: number[] } {
    const { logpdf, gradient } = this.#evaluate(
      'HamiltonianSampler.logpdf',
      finiteSample('HamiltonianSampler.logpdf', x, 'x')
    );
    return { logpdf, gradient };
  }

  #evaluate(fn: string, x: readonly number[]): State {
    if (x.length !== this.numVariables) {
      throw new RangeError(`${fn}: a point must have ${this.numVariables} coordinates`);
    }
    const result: unknown = this.#density(x.slice());
    if (!Array.isArray(result) || typeof result[0] !== 'number') {
      throw new TypeError(
        `${fn}: logpdf must return [logpdf, gradient] (or set useNumericalGradient)`
      );
    }
    const gradient = Array.from(result[1] as ArrayLike<number>, Number);
    if (gradient.length !== this.numVariables) {
      throw new RangeError(`${fn}: the gradient must have ${this.numVariables} components`);
    }
    return { x: x.slice(), logpdf: result[0], gradient };
  }

  /** The state at a start point, which must have a finite log density. */
  #state(fn: string, start: ArrayLike<number>): State {
    const state = this.#evaluate(fn, finiteSample(fn, start, 'the start point'));
    if (!Number.isFinite(state.logpdf) || !state.gradient.every(Number.isFinite)) {
      throw new RangeError(`${fn}: the log density and gradient must be finite at the start point`);
    }
    return state;
  }

  /** One leapfrog trajectory: the proposal and the change of the total energy. */
  #trajectory(
    fn: string,
    from: State,
    momentum: readonly number[],
    stepSize: number,
    steps: number,
    mass: readonly number[]
  ): { proposal: State; logRatio: number } {
    let at = from;
    const p = momentum.slice();
    const kinetic = (): number => p.reduce((s, v, i) => s + (v * v) / mass[i], 0) / 2;
    const start = from.logpdf - kinetic();
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < p.length; i++) p[i] += (stepSize / 2) * at.gradient[i];
      const x = at.x.map((v, i) => v + (stepSize * p[i]) / mass[i]);
      if (!x.every(Number.isFinite)) return { proposal: from, logRatio: -Infinity };
      at = this.#evaluate(fn, x);
      // A point outside the support ends the trajectory: the proposal is rejected.
      if (!Number.isFinite(at.logpdf) || !at.gradient.every(Number.isFinite)) {
        return { proposal: from, logRatio: -Infinity };
      }
      for (let i = 0; i < p.length; i++) p[i] += (stepSize / 2) * at.gradient[i];
    }
    const logRatio = at.logpdf - kinetic() - start;
    return { proposal: at, logRatio: Number.isNaN(logRatio) ? -Infinity : logRatio };
  }

  /** One transition of the chain. */
  #transition(
    fn: string,
    gen: Generator,
    from: State,
    stepSize: number,
    numSteps: number,
    mass: readonly number[]
  ): { state: State; accepted: boolean; probability: number } {
    const jitter = this.jitterMethod;
    const steps = jitter === 'none' ? numSteps : 1 + Math.floor(gen.random() * numSteps);
    const size = jitter === 'jitter-both' ? stepSize * (0.9 + 0.2 * gen.random()) : stepSize;
    const momentum = mass.map((m) => Math.sqrt(m) * zigguratNormal(gen.bitGenerator));
    const { proposal, logRatio } = this.#trajectory(fn, from, momentum, size, steps, mass);
    const probability = Math.min(1, Math.exp(logRatio));
    const accepted = gen.random() < probability;
    return { state: accepted ? proposal : from, accepted, probability };
  }

  /**
   * Find a maximum of the log density with the BFGS method.
   *
   * @param options - Start point and stop rules
   */
  estimateMAP(options: EstimateMapOptions = {}): MapEstimate {
    const fn = 'HamiltonianSampler.estimateMAP';
    assertOptions(fn, options, [
      'startPoint',
      'iterationLimit',
      'gradientTolerance',
      'stepTolerance',
    ]);
    const limit = count(fn, 'iterationLimit', options.iterationLimit ?? 1000, 1);
    const gradientTolerance = positive(fn, 'gradientTolerance', options.gradientTolerance ?? 1e-6);
    const stepTolerance = positive(fn, 'stepTolerance', options.stepTolerance ?? 1e-6);
    let state = this.#state(fn, options.startPoint ?? this.startPoint);
    const scale = Math.max(1, largest(state.gradient));
    const d = this.numVariables;
    const identity = (): number[][] =>
      Array.from({ length: d }, (_, i) => Array.from({ length: d }, (__, j) => (i === j ? 1 : 0)));
    let inverse = identity();
    let fresh = true;
    let converged = largest(state.gradient) <= gradientTolerance * scale;
    let iterations = 0;
    while (!converged && iterations < limit) {
      iterations++;
      let direction = inverse.map((row) => dot(row, state.gradient));
      let slope = dot(direction, state.gradient);
      if (!(slope > 0)) {
        inverse = identity();
        fresh = true;
        direction = state.gradient.slice();
        slope = dot(direction, direction);
      }
      // Backtracking for a sufficient increase; the first step of a new matrix is short.
      let step = fresh ? Math.min(1, 1 / largest(direction)) : 1;
      let next: State | null = null;
      while (step * largest(direction) > 1e-16 * Math.max(1, largest(state.x))) {
        const trial = this.#evaluate(
          fn,
          state.x.map((v, i) => v + step * direction[i])
        );
        if (
          trial.logpdf >= state.logpdf + 1e-4 * step * slope &&
          trial.gradient.every(Number.isFinite)
        ) {
          next = trial;
          break;
        }
        step /= 2;
      }
      if (next === null) {
        if (fresh) break;
        inverse = identity();
        fresh = true;
        continue;
      }
      const moved = next.x.map((v, i) => v - state.x[i]);
      const turned = next.gradient.map((g, i) => state.gradient[i] - g);
      const curvature = dot(moved, turned);
      state = next;
      converged = largest(state.gradient) <= gradientTolerance * scale;
      if (curvature > 0) {
        if (fresh) {
          const factor = curvature / dot(turned, turned);
          inverse = identity().map((row) => row.map((v) => v * factor));
        }
        const image = inverse.map((row) => dot(row, turned));
        const weight = (1 + dot(turned, image) / curvature) / curvature;
        inverse = inverse.map((row, i) =>
          row.map(
            (v, j) =>
              v +
              weight * moved[i] * moved[j] -
              (image[i] * moved[j] + moved[i] * image[j]) / curvature
          )
        );
        fresh = false;
      }
      if (largest(moved) <= stepTolerance * stepTolerance * Math.max(1, largest(state.x))) {
        converged = true;
      }
    }
    return {
      xhat: state.x,
      logpdf: state.logpdf,
      gradientNorm: largest(state.gradient),
      iterations,
      converged,
    };
  }

  /**
   * Choose the masses and the step size. The length of a trajectory (`stepSize * numSteps`) stays
   * the same.
   *
   * @param options - Methods, limits and the random stream
   * @returns A new sampler with the chosen values
   */
  tuneSampler(options: TuneSamplerOptions = {}): HamiltonianSampler {
    const fn = 'HamiltonianSampler.tuneSampler';
    assertOptions(fn, options, [
      'start',
      'stepSizeTuningMethod',
      'massVectorTuningMethod',
      'numStepSizeTuningIterations',
      'targetAcceptanceRatio',
      'numStepsLimit',
      'stream',
      'seed',
    ]);
    const sizeMethod = oneOf(
      fn,
      'stepSizeTuningMethod',
      options.stepSizeTuningMethod ?? 'dual-averaging',
      ['dual-averaging', 'none']
    );
    const massMethod = oneOf(
      fn,
      'massVectorTuningMethod',
      options.massVectorTuningMethod ?? 'iterative-sampling',
      ['iterative-sampling', 'hessian', 'none']
    );
    const iterations = count(
      fn,
      'numStepSizeTuningIterations',
      options.numStepSizeTuningIterations ?? 100,
      1
    );
    const target = positive(fn, 'targetAcceptanceRatio', options.targetAcceptanceRatio ?? 0.65);
    if (!(target < 1)) throw new RangeError(`${fn}: targetAcceptanceRatio must be below 1`);
    const limit = count(fn, 'numStepsLimit', options.numStepsLimit ?? 2000, 1);
    const gen = streamOf(fn, options);
    const run: TuningRun = {
      state: this.#state(fn, options.start ?? this.startPoint),
      mass: this.massVector.slice(),
      stepSize: this.stepSize,
    };
    const length = this.stepSize * this.numSteps;
    const steps = (): number => Math.min(limit, Math.max(1, Math.round(length / run.stepSize)));

    if (massMethod === 'hessian') {
      run.mass = this.#hessianMass(fn, run.state, run.mass);
    } else if (massMethod === 'iterative-sampling') {
      // Rounds of growing size: estimate the variances and take their inverses as the masses.
      for (const draws of [100, 200, 400]) {
        this.#tuneStepSize(fn, gen, run, length, limit, 50, target);
        const seen: number[][] = [];
        for (let i = 0; i < draws; i++) {
          run.state = this.#transition(fn, gen, run.state, run.stepSize, steps(), run.mass).state;
          seen.push(run.state.x);
        }
        const half = seen.slice(draws / 2);
        run.mass = run.mass.map((old, j) => {
          const mean = half.reduce((s, x) => s + x[j], 0) / half.length;
          const variance = half.reduce((s, x) => s + (x[j] - mean) ** 2, 0) / (half.length - 1);
          return variance > 0 ? 1 / variance : old;
        });
      }
    }
    if (sizeMethod === 'dual-averaging') {
      this.#tuneStepSize(fn, gen, run, length, limit, iterations, target);
    } else {
      run.stepSize = this.stepSize;
    }
    return new HamiltonianSampler(this.#density, run.state.x, {
      stepSize: run.stepSize,
      numSteps: steps(),
      massVector: run.mass,
      jitterMethod: this.jitterMethod,
    });
  }

  /** Negative diagonal of the Hessian of the log density, by differences of the gradient. */
  #hessianMass(fn: string, state: State, old: readonly number[]): number[] {
    return old.map((mass, i) => {
      const h = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(state.x[i]));
      const at = (sign: number): number =>
        this.#evaluate(
          fn,
          state.x.map((v, j) => (j === i ? v + sign * h : v))
        ).gradient[i];
      const curvature = (at(-1) - at(1)) / (2 * h);
      return curvature > 0 && Number.isFinite(curvature) ? curvature : mass;
    });
  }

  /** Dual averaging of the logarithm of the step size (Hoffman and Gelman 2014, section 3.2). */
  #tuneStepSize(
    fn: string,
    gen: Generator,
    run: TuningRun,
    length: number,
    limit: number,
    iterations: number,
    target: number
  ): void {
    const [gamma, t0, kappa] = [0.05, 10, 0.75];
    const mu = Math.log(10 * run.stepSize);
    let [error, logSize, average] = [0, Math.log(run.stepSize), 0];
    for (let m = 1; m <= iterations; m++) {
      const size = Math.exp(logSize);
      const steps = Math.min(limit, Math.max(1, Math.round(length / size)));
      const { state, probability } = this.#transition(fn, gen, run.state, size, steps, run.mass);
      run.state = state;
      error += (target - probability - error) / (m + t0);
      logSize = mu - (Math.sqrt(m) / gamma) * error;
      const weight = m ** -kappa;
      average = weight * logSize + (1 - weight) * average;
    }
    run.stepSize = Math.exp(average);
  }

  /**
   * Draw a Markov chain whose stationary distribution has the log density.
   *
   * @param options - Number of draws, burn-in, thinning, start point and random stream
   */
  drawSamples(options: DrawSamplesOptions = {}): HmcDraws {
    const fn = 'HamiltonianSampler.drawSamples';
    assertOptions(fn, options, [
      'burnin',
      'numSamples',
      'thinSize',
      'startPoint',
      'stream',
      'seed',
    ]);
    const burnin = count(fn, 'burnin', options.burnin ?? 1000, 0);
    const numSamples = count(fn, 'numSamples', options.numSamples ?? 1000, 1);
    const thinSize = count(fn, 'thinSize', options.thinSize ?? 1, 1);
    const gen = streamOf(fn, options);
    let state = this.#state(fn, options.startPoint ?? this.startPoint);
    const total = burnin + numSamples * thinSize;
    const chain: number[][] = [];
    let accepted = 0;
    for (let i = 1; i <= total; i++) {
      const next = this.#transition(fn, gen, state, this.stepSize, this.numSteps, this.massVector);
      state = next.state;
      if (next.accepted) accepted++;
      if (i > burnin && (i - burnin) % thinSize === 0) chain.push(state.x.slice());
    }
    return { chain, endpoint: state.x.slice(), acceptanceRatio: accepted / total };
  }

  /**
   * Summaries and convergence diagnostics of chains from `drawSamples`.
   *
   * @param chains - One chain (a matrix of draws) or several of the same size
   * @param options - `maxLag`: largest lag of the autocorrelations (default 100)
   * @returns One entry per variable
   */
  diagnostics(
    chains: readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[],
    options: { maxLag?: number } = {}
  ): ChainDiagnostics[] {
    const fn = 'HamiltonianSampler.diagnostics';
    assertOptions(fn, options, ['maxLag']);
    return chainDiagnostics(
      fn,
      chains,
      this.numVariables,
      count(fn, 'maxLag', options.maxLag ?? 100, 1)
    );
  }
}

/** Mutable state of a tuning run. */
interface TuningRun {
  state: State;
  mass: number[];
  stepSize: number;
}

/**
 * Create a Hamiltonian Monte Carlo sampler (MATLAB `hmcSampler`).
 *
 * A usual run is `estimateMAP` for a start point, `tuneSampler`, and one or more `drawSamples`
 * chains, checked with `diagnostics`.
 *
 * @param logpdf - Returns `[logpdf, gradient]`, or the log density alone with
 *   `useNumericalGradient: true`; the density needs no normalizing constant
 * @param startPoint - Start point, with a finite log density
 * @param options - Step size, number of steps, masses, jitter and gradient mode
 *
 * @example
 * ```ts
 * const sampler = hmcSampler((x) => [-(x[0] ** 2) / 2, [-x[0]]], [1]);
 * sampler.drawSamples({ numSamples: 500, seed: 1 }).chain.length; // 500
 * ```
 */
export function hmcSampler(
  logpdf: LogDensityWithGradient,
  startPoint: ArrayLike<number>,
  options?: HmcSamplerOptions & { useNumericalGradient?: false }
): HamiltonianSampler;
export function hmcSampler(
  logpdf: LogDensity,
  startPoint: ArrayLike<number>,
  options: HmcSamplerOptions & { useNumericalGradient: true }
): HamiltonianSampler;
export function hmcSampler(
  logpdf: LogDensityWithGradient | LogDensity,
  startPoint: ArrayLike<number>,
  options: HmcSamplerOptions = {}
): HamiltonianSampler {
  const fn = 'hmcSampler';
  assertOptions(fn, options, [
    'useNumericalGradient',
    'stepSize',
    'numSteps',
    'massVector',
    'jitterMethod',
  ]);
  if (typeof logpdf !== 'function') throw new TypeError(`${fn}: logpdf must be a function`);
  const { useNumericalGradient, ...rest } = options;
  const density = useNumericalGradient
    ? numericalGradient(logpdf as LogDensity)
    : (logpdf as LogDensityWithGradient);
  return new HamiltonianSampler(density, startPoint, rest);
}
