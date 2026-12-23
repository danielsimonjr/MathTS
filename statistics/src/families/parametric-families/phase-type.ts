import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { defineContinuousFamily, openUniform, requirePositive } from './family-helper.js';

/** Largest number of phases: one evaluation costs `O(phases^3)`. */
const MAX_PHASES = 200;

/** A continuous-time Markov chain on `n` transient phases that ends in one absorbing state. */
export interface PhaseTypeChain {
  /** Initial probabilities of the `n` transient phases (they sum to 1). */
  initial: readonly f64[];
  /** Jump rates `rates[i][j]` between different transient phases; the diagonal is ignored. */
  rates: readonly (readonly f64[])[];
  /** Absorption rate of each phase. */
  exit: readonly f64[];
}

/** The state probabilities of a chain at one time. */
interface PhaseState {
  /** Probabilities of the transient phases, scaled by `exp(-logScale)`. */
  transient: Float64Array;
  logScale: f64;
  /** Probability of absorption. */
  absorbed: f64;
}

/** `exp(Q t)` of a chain, row by row with the absorbing state last. */
interface PhaseTransitions {
  /** The matrix; its transient block is scaled by `exp(-logScale)`. */
  matrix: Float64Array;
  logScale: f64;
}

/**
 * Build the evaluator of `exp(Q t)` for a phase-type chain. Every product and sum in it has
 * non-negative terms (uniformization, Taylor series, repeated squaring), so each entry keeps its
 * relative accuracy: also the far tails, and also for equal or nearly equal rates, where the
 * partial-fraction formula cancels.
 */
function transitionEvaluator(chain: PhaseTypeChain): (t: f64) => PhaseTransitions {
  const n = chain.initial.length;
  const size = n + 1;
  const total = chain.exit.map((e, i) =>
    chain.rates[i].reduce((acc, r, j) => (j === i ? acc : acc + r), e)
  );
  const fastest = Math.max(...total);
  // P = I + Q / fastest, a stochastic matrix with the absorbing state last.
  const jump = new Float64Array(size * size);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) if (j !== i) jump[i * size + j] = chain.rates[i][j] / fastest;
    jump[i * size + i] = (fastest - total[i]) / fastest;
    jump[i * size + n] = chain.exit[i] / fastest;
  }
  jump[size * size - 1] = 1;

  const multiply = (a: Float64Array, b: Float64Array): Float64Array => {
    const out = new Float64Array(size * size);
    for (let i = 0; i < size; i++) {
      for (let k = 0; k < size; k++) {
        const aik = a[i * size + k];
        if (aik === 0) continue;
        for (let j = 0; j < size; j++) out[i * size + j] += aik * b[k * size + j];
      }
    }
    return out;
  };

  return (t) => {
    const squarings = Math.max(0, Math.ceil(Math.log2(fastest * t)));
    const h = (fastest * t) / 2 ** squarings;
    // exp(-h) sum_k h^k P^k / k! for h <= 1.
    let power = new Float64Array(size * size);
    for (let i = 0; i < size; i++) power[i * size + i] = 1;
    let step = Float64Array.from(power);
    let weight = 1;
    for (let k = 1; k <= 24; k++) {
      weight *= h / k;
      if (weight === 0) break;
      power = multiply(power, jump) as Float64Array<ArrayBuffer>;
      for (let i = 0; i < step.length; i++) step[i] += weight * power[i];
    }
    const damp = Math.exp(-h);
    for (let i = 0; i < step.length; i++) step[i] *= damp;
    let logScale = 0;
    for (let s = 0; s < squarings; s++) {
      // The transient block is kept as exp(logScale) * block, so it does not underflow.
      const scale = Math.exp(logScale);
      const next = new Float64Array(size * size);
      let largest = 0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < n; k++) {
          const sik = step[i * size + k];
          if (sik === 0) continue;
          for (let j = 0; j < n; j++) next[i * size + j] += sik * step[k * size + j];
          next[i * size + n] += scale * sik * step[k * size + n];
        }
        next[i * size + n] += step[i * size + n];
        for (let j = 0; j < n; j++) largest = Math.max(largest, next[i * size + j]);
      }
      next[size * size - 1] = 1;
      logScale *= 2;
      if (largest > 0) {
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) next[i * size + j] /= largest;
        logScale += Math.log(largest);
      }
      step = next;
    }
    return { matrix: step, logScale };
  };
}

/** The state probabilities after a row vector of phase probabilities went through `transitions`. */
function propagate(from: ArrayLike<f64>, { matrix, logScale }: PhaseTransitions): PhaseState {
  const n = from.length;
  const transient = new Float64Array(n);
  let absorbed = 0;
  for (let i = 0; i < n; i++) {
    const p = from[i];
    if (p === 0) continue;
    for (let j = 0; j < n; j++) transient[j] += p * matrix[i * (n + 1) + j];
    absorbed += p * matrix[i * (n + 1) + n];
  }
  return { transient, logScale, absorbed };
}

/**
 * Solve `(D - R) m = b` for several right-hand sides, where `R` holds the jump rates of a chain, `D`
 * the total rate out of each phase and `b >= 0`: expected values up to absorption. The elimination
 * takes each diagonal entry as a sum of rates (Grassmann, Taksar and Heyman), so nothing cancels.
 */
export function solveBeforeAbsorption(
  chain: Pick<PhaseTypeChain, 'rates' | 'exit'>
): (b: readonly f64[]) => f64[] {
  const n = chain.exit.length;
  const r = chain.rates.map((row) => Float64Array.from(row));
  const exit = Float64Array.from(chain.exit);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let total = exit[i];
    for (let j = i + 1; j < n; j++) total += r[i][j];
    out[i] = total;
    for (let j = i + 1; j < n; j++) {
      const factor = r[j][i] / total;
      if (factor === 0) continue;
      for (let k = i + 1; k < n; k++) if (k !== j) r[j][k] += factor * r[i][k];
      exit[j] += factor * exit[i];
    }
  }
  return (b) => {
    const m = [...b];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) m[j] += (r[j][i] / out[i]) * m[i];
    }
    for (let i = n - 1; i >= 0; i--) {
      for (let j = i + 1; j < n; j++) m[i] += r[i][j] * m[j];
      m[i] /= out[i];
    }
    return m;
  };
}

/** Raw moments 1 to 4 of the absorption time, from `-T m_k = k m_(k-1)`. */
function absorptionMoments(chain: PhaseTypeChain): f64[] {
  const solve = solveBeforeAbsorption(chain);
  let previous: f64[] = chain.initial.map(() => 1);
  return [1, 2, 3, 4].map((k) => {
    previous = solve(previous.map((v) => k * v));
    return previous.reduce((acc, v, i) => acc + v * chain.initial[i], 0);
  });
}

/**
 * Create the distribution of the time to absorption of a Markov chain (a phase-type distribution). The
 * Erlang, hypoexponential and Coxian laws and the first-passage times are all of this form.
 * Absorption must be certain from every phase.
 *
 * @param fn - Name for the error messages
 * @param chain - Initial probabilities, jump rates and absorption rates
 * @param moments - Closed-form mean, variance, skewness and excess kurtosis, when known
 * @param draw - One draw from a uniform source (default: a walk through the chain)
 */
export function phaseTypeDist(
  fn: string,
  chain: PhaseTypeChain,
  moments?: { mean: f64; variance: f64; skewness: f64; kurtosis: f64 },
  draw?: (rng: () => number) => f64
): Distribution {
  const n = chain.initial.length;
  if (n < 1 || n > MAX_PHASES) {
    throw new RangeError(`${fn}: the number of phases must be from 1 to ${MAX_PHASES}`);
  }
  const transitions = transitionEvaluator(chain);
  const state = (t: f64): PhaseState => propagate(chain.initial, transitions(t));
  const sum = (v: ArrayLike<f64>, w?: readonly f64[]): f64 => {
    let acc = 0;
    for (let i = 0; i < v.length; i++) acc += w ? v[i] * w[i] : v[i];
    return acc;
  };
  const logpdf = (t: f64): f64 => {
    const s = state(t);
    return Math.log(sum(s.transient, chain.exit)) + s.logScale;
  };
  let shape = moments;
  if (!shape) {
    const [m1, m2, m3, m4] = absorptionMoments(chain);
    const variance = m2 - m1 * m1;
    shape = {
      mean: m1,
      variance,
      skewness: (m3 - 3 * m1 * m2 + 2 * m1 ** 3) / variance ** 1.5,
      kurtosis: (m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4) / variance ** 2 - 3,
    };
  }
  // f'(t) = initial exp(Tt) T exit; T exit does not depend on t.
  const slopes = chain.exit.map((e, i) => {
    let out = e;
    let gain = 0;
    chain.rates[i].forEach((r, j) => {
      if (j === i) return;
      out += r;
      gain += r * chain.exit[j];
    });
    return gain - out * e;
  });
  const slope = (t: f64): f64 => sum(state(t).transient, slopes);
  // Scan the density on a grid, then bisect the slope next to the best node.
  const end = shape.mean + 3 * Math.sqrt(shape.variance);
  const cell = end / 512;
  const oneCell = transitions(cell);
  let current: PhaseState = {
    transient: Float64Array.from(chain.initial),
    logScale: 0,
    absorbed: 0,
  };
  let top = 0;
  let topValue = sum(chain.initial, chain.exit);
  for (let i = 1; i <= 512; i++) {
    const next = propagate(current.transient, oneCell);
    current = { ...next, logScale: next.logScale + current.logScale };
    const value = sum(current.transient, chain.exit) * Math.exp(current.logScale);
    if (value > topValue) [top, topValue] = [i, value];
  }
  let mode = 0;
  if (top > 0 || slope(cell * 1e-6) > 0) {
    let lo = Math.max(0, top - 1) * cell;
    let hi = (top + 1) * cell;
    for (let i = 0; i < 100 && hi - lo > 1e-15 * hi; i++) {
      const mid = (lo + hi) / 2;
      if (slope(mid) > 0) lo = mid;
      else hi = mid;
    }
    mode = (lo + hi) / 2;
  }
  return defineContinuousFamily({
    support: [0, Infinity],
    logpdf,
    cdf: (t) => state(t).absorbed,
    sf: (t) => {
      const s = state(t);
      return sum(s.transient) * Math.exp(s.logScale);
    },
    logsf: (t) => {
      const s = state(t);
      return Math.min(0, Math.log(sum(s.transient)) + s.logScale);
    },
    bracket: [0, shape.mean],
    ...shape,
    mode,
    draw: draw ?? ((rng) => walkChain(chain, rng)),
  });
}

/** Simulate one absorption time. */
function walkChain(chain: PhaseTypeChain, rng: () => number): f64 {
  const pick = (weights: readonly f64[], u: f64): number => {
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (u < acc) return i;
    }
    return weights.length - 1;
  };
  let phase = pick(chain.initial, rng());
  let time = 0;
  for (;;) {
    const row = chain.rates[phase].map((r, j) => (j === phase ? 0 : r));
    const total = row.reduce((a, b) => a + b, chain.exit[phase]);
    time -= Math.log(openUniform(rng)) / total;
    const u = rng() * total;
    if (u < chain.exit[phase]) return time;
    phase = pick(row, u - chain.exit[phase]);
  }
}

/**
 * Create a hypoexponential (generalized Erlang) distribution: the sum of independent exponential
 * waiting times with the given rates. Rates may repeat; equal rates give the Erlang law.
 *
 * Wolfram: `HypoexponentialDistribution[{lambda_1, ..., lambda_n}]`.
 *
 * @param rates - Rates > 0 of the stages (1 to 200 of them)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hypoexponentialDist([1, 2]).mean; // 1.5
 * ```
 */
export function hypoexponentialDist(rates: ArrayLike<number>): Distribution {
  const fn = 'hypoexponentialDist';
  _noIgnoredOptions(fn, arguments, 1);
  if (!Array.isArray(rates) && !ArrayBuffer.isView(rates)) {
    throw new TypeError(`${fn}: rates must be an array of numbers`);
  }
  const lambda = Array.from(rates as ArrayLike<number>);
  if (lambda.length === 0) throw new RangeError(`${fn}: rates must not be empty`);
  lambda.forEach((r, i) => {
    if (typeof r !== 'number') throw new TypeError(`${fn}: rates[${i}] must be a number`);
    requirePositive(fn, `rates[${i}]`, r);
  });
  const n = lambda.length;
  const power = (k: number): f64 => lambda.reduce((acc, r) => acc + r ** -k, 0);
  const variance = power(2);
  return phaseTypeDist(
    fn,
    {
      initial: lambda.map((_, i) => (i === 0 ? 1 : 0)),
      rates: lambda.map((r, i) => lambda.map((_, j) => (j === i + 1 ? r : 0))),
      exit: lambda.map((r, i) => (i === n - 1 ? r : 0)),
    },
    {
      mean: power(1),
      variance,
      skewness: (2 * power(3)) / variance ** 1.5,
      kurtosis: (6 * power(4)) / variance ** 2,
    },
    (rng) => lambda.reduce((acc, r) => acc - Math.log(openUniform(rng)) / r, 0)
  );
}
