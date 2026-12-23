import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { defineDiscreteFamily, shapeFromRawMoments } from '../parametric-families/family-helper.js';
import { phaseTypeDist, solveBeforeAbsorption } from '../parametric-families/phase-type.js';
import {
  type ContinuousMarkovProcessSpec,
  type DiscreteMarkovProcessSpec,
} from '../../stochastic-processes/continuous-markov.js';
import { readRates } from './actuarial-laws.js';

/**
 * Create a Coxian distribution: the time to pass through exponential phases, where the process goes
 * on from phase `i` to phase `i + 1` with the probability `alphas[i]` and ends with the probability
 * `1 - alphas[i]`.
 *
 * Wolfram: `CoxianDistribution[{alpha_1, ..., alpha_(m-1)}, {lambda_1, ..., lambda_m}]`.
 *
 * @param alphas - The `m - 1` probabilities, each in [0, 1], to go on to the next phase
 * @param rates - The `m` rates > 0 of the phases (at most 200)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * coxianDist([0.5], [1, 2]).mean; // 1.25
 * ```
 */
export function coxianDist(alphas: ArrayLike<number>, rates: ArrayLike<number>): Distribution {
  const fn = 'coxianDist';
  _noIgnoredOptions(fn, arguments, 2);
  const lambda = readRates(fn, 'rates', rates, false);
  const n = lambda.length;
  const go = n === 1 && alphas.length === 0 ? [] : readRates(fn, 'alphas', alphas, true);
  if (go.length !== n - 1) {
    throw new RangeError(`${fn}: alphas must have one entry less than rates`);
  }
  if (go.some((a) => a > 1)) throw new RangeError(`${fn}: every alpha must be in [0, 1]`);
  // Phases behind a zero probability are never reached.
  const cut = go.indexOf(0);
  const used = cut === -1 ? n : cut + 1;
  const phases = lambda.slice(0, used);
  const onward = (i: number): f64 => (i === used - 1 ? 0 : go[i]);
  return phaseTypeDist(fn, {
    initial: phases.map((_, i) => (i === 0 ? 1 : 0)),
    rates: phases.map((r, i) => phases.map((_, j) => (j === i + 1 ? r * onward(i) : 0))),
    exit: phases.map((r, i) => r * (1 - onward(i))),
  });
}

/** Phases of a first passage: the non-target states, and one copy of each target start state. */
interface PassageChain {
  initial: f64[];
  /** Transitions between the phases (the diagonal is kept). */
  rates: f64[][];
  /** Transitions into the targets. */
  exit: f64[];
}

/**
 * Restrict a chain to the phases before the passage. In a discrete-time chain (`steps`) a step that
 * stays in a target is a return to it.
 */
function passageChain(
  initial: readonly f64[],
  matrix: readonly (readonly f64[])[],
  targets: ReadonlySet<number>,
  steps: boolean
): PassageChain {
  const states = initial.map((_, i) => i);
  // `source[p]` is the state whose transitions phase p has; a copy cannot be entered again.
  const source: number[] = [];
  const enter = new Map<number, number>();
  const start: f64[] = [];
  const visit = (state: number): void => {
    if (enter.has(state)) return;
    enter.set(state, source.length);
    source.push(state);
    start.push(0);
  };
  for (const s of states) {
    if (initial[s] === 0) continue;
    if (targets.has(s)) {
      source.push(s);
      start.push(initial[s]);
    } else {
      visit(s);
      start[enter.get(s) ?? 0] = initial[s];
    }
  }
  for (let p = 0; p < source.length; p++) {
    for (const j of states) {
      if (j !== source[p] && !targets.has(j) && matrix[source[p]][j] > 0) visit(j);
    }
  }
  const rates = source.map((s) => {
    const row = new Array<f64>(source.length).fill(0);
    for (const [state, phase] of enter) row[phase] = matrix[s][state];
    return row;
  });
  const exit = source.map((s) =>
    [...targets].reduce((acc, t) => (t === s && !steps ? acc : acc + matrix[s][t]), 0)
  );
  return { initial: start, rates, exit };
}

/** Throw when some phase cannot reach a target. */
function requireCertain(fn: string, chain: PassageChain): void {
  const reaches = chain.exit.map((e) => e > 0);
  for (let changed = true; changed;) {
    changed = false;
    chain.rates.forEach((row, i) => {
      if (!reaches[i] && row.some((r, j) => j !== i && r > 0 && reaches[j])) {
        reaches[i] = changed = true;
      }
    });
  }
  if (!reaches.every(Boolean)) {
    throw new RangeError(`${fn}: the process does not reach a target with probability 1`);
  }
}

/** Powers `2^j` of a substochastic matrix with an absorption column. */
interface JumpPower {
  /** Transient block, scaled by `exp(-logScale)`. */
  block: Float64Array;
  logScale: f64;
  /** Probability of absorption within the steps. */
  absorbed: Float64Array;
}

/** The law of the number of steps to absorption of a discrete-time chain. */
function stepCountDist(chain: PassageChain): Distribution {
  const n = chain.initial.length;
  const powers: JumpPower[] = [
    {
      block: Float64Array.from(chain.rates.flat()),
      logScale: 0,
      absorbed: Float64Array.from(chain.exit),
    },
  ];
  /** The transitions of `2^j` steps; every term is non-negative. */
  const power = (j: number): JumpPower => {
    while (powers.length <= j) {
      const { block, logScale, absorbed } = powers[powers.length - 1];
      const next = new Float64Array(n * n);
      const reached = Float64Array.from(absorbed);
      const factor = Math.exp(logScale);
      let largest = 0;
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const v = block[a * n + b];
          if (v === 0) continue;
          reached[a] += factor * v * absorbed[b];
          for (let c = 0; c < n; c++) next[a * n + c] += v * block[b * n + c];
        }
        for (let c = 0; c < n; c++) largest = Math.max(largest, next[a * n + c]);
      }
      if (largest > 0) for (let i = 0; i < next.length; i++) next[i] /= largest;
      powers.push({
        block: next,
        logScale: largest > 0 ? 2 * logScale + Math.log(largest) : 0,
        absorbed: reached,
      });
    }
    return powers[j];
  };
  /** Phase probabilities after `k` steps, scaled by `exp(-logScale)`, and the absorbed part. */
  const after = (k: number): { phases: Float64Array; logScale: f64; absorbed: f64 } => {
    let phases = Float64Array.from(chain.initial);
    let logScale = 0;
    let absorbed = 0;
    for (let j = 0; k > 0; j++, k = Math.floor(k / 2)) {
      if (k % 2 === 0) continue;
      const step = power(j);
      const next = new Float64Array(n);
      const factor = Math.exp(logScale);
      for (let a = 0; a < n; a++) {
        absorbed += factor * phases[a] * step.absorbed[a];
        for (let b = 0; b < n; b++) next[b] += phases[a] * step.block[a * n + b];
      }
      phases = next;
      logScale += step.logScale;
    }
    return { phases, logScale, absorbed };
  };
  const total = (v: ArrayLike<f64>, w?: ArrayLike<f64>): f64 => {
    let acc = 0;
    for (let i = 0; i < v.length; i++) acc += w ? v[i] * w[i] : v[i];
    return acc;
  };
  const logpmf = (k: number): f64 => {
    const s = after(k - 1);
    return Math.log(total(s.phases, chain.exit)) + s.logScale;
  };
  const logsf = (k: number): f64 => {
    const s = after(k);
    return Math.min(0, Math.log(total(s.phases)) + s.logScale);
  };

  // Shortest and longest passage: with a cycle among the phases the support is infinite.
  let occupied = chain.initial.map((p) => p > 0);
  let first = Infinity;
  let last = 0;
  for (let k = 1; k <= n + 1 && occupied.includes(true); k++) {
    if (occupied.some((o, i) => o && chain.exit[i] > 0)) {
      first = Math.min(first, k);
      last = k;
    }
    occupied = chain.initial.map((_, j) => occupied.some((o, i) => o && chain.rates[i][j] > 0));
  }
  if (occupied.includes(true)) last = Infinity;

  // Factorial moments: f_1 = (I - T)^-1 1 and f_k = k (I - T)^-1 T f_(k-1).
  const solve = solveBeforeAbsorption(chain);
  const apply = (v: readonly f64[]): f64[] => chain.rates.map((row) => total(row, v));
  const factorial: f64[] = [];
  let vector = solve(chain.initial.map(() => 1));
  for (let k = 1; k <= 4; k++) {
    if (k > 1) vector = solve(apply(vector)).map((v) => k * v);
    factorial.push(total(vector, chain.initial));
  }
  const [f1, f2, f3, f4] = factorial;
  const raw = [f1, f2 + f1, f3 + 3 * f2 + f1, f4 + 6 * f3 + 7 * f2 + f1];

  // No later mass is above the best one when the survivor function is below it.
  let mode = first;
  let best = -Infinity;
  let walk = Float64Array.from(chain.initial);
  let left = 1;
  for (let k = 1; k <= MODE_STEPS && k <= last && Math.log(left) > best; k++) {
    const mass = Math.log(total(walk, chain.exit));
    if (mass > best) [best, mode] = [mass, k];
    const next = new Float64Array(n);
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) next[b] += walk[a] * chain.rates[a][b];
    }
    walk = next;
    left = total(walk);
  }
  return defineDiscreteFamily({
    support: [first, last],
    logpmf,
    cdf: (k) => after(k).absorbed,
    sf: (k) => Math.exp(logsf(k)),
    logsf,
    ...shapeFromRawMoments((k) => raw[k - 1]),
    mode,
  });
}

/** Number of masses that the search for the mode looks at. */
const MODE_STEPS = 100_000;

/**
 * Create the distribution of the first-passage time of a finite Markov chain: the time until the
 * chain enters one of the target states. A chain that starts in a target must leave it first, so the
 * law is then that of the return time.
 *
 * Wolfram: `FirstPassageTimeDistribution[mproc, f]`. The time is a number of steps (a discrete law on
 * 1, 2, ...) for a discrete-time chain, and a phase-type law for a continuous-time chain. `mode` of a
 * discrete law is the most probable of the first 100,000 steps.
 *
 * @param process - A chain from `DiscreteMarkovProcess` or `ContinuousMarkovProcess`
 * @param targets - Target state or states (0-based indexes, as in the process); the chain must reach
 *   them with probability 1
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * const p = DiscreteMarkovProcess(0, [[0.5, 0.5], [0.25, 0.75]]);
 * firstPassageTimeDist(p, 1).mean; // 2
 * ```
 */
export function firstPassageTimeDist(
  process: DiscreteMarkovProcessSpec | ContinuousMarkovProcessSpec,
  targets: number | readonly number[]
): Distribution {
  const fn = 'firstPassageTimeDist';
  _noIgnoredOptions(fn, arguments, 2);
  const kind = typeof process === 'object' && process !== null ? process.kind : undefined;
  if (kind !== 'DiscreteMarkovProcess' && kind !== 'ContinuousMarkovProcess') {
    throw new TypeError(`${fn}: expected a DiscreteMarkovProcess or ContinuousMarkovProcess`);
  }
  const list = typeof targets === 'number' ? [targets] : targets;
  if (!Array.isArray(list))
    throw new TypeError(`${fn}: targets must be a state or a list of states`);
  const states = process.numStates;
  if (list.length === 0) throw new RangeError(`${fn}: targets must not be empty`);
  if (!list.every((t) => Number.isInteger(t) && t >= 0 && t < states)) {
    throw new RangeError(`${fn}: a target must be an integer from 0 to ${states - 1}`);
  }
  const goal = new Set<number>(list);
  if (process.kind === 'DiscreteMarkovProcess') {
    const chain = passageChain(process.initialDistribution, process.transitionMatrix, goal, true);
    requireCertain(fn, chain);
    return stepCountDist(chain);
  }
  const chain = passageChain(process.initialDistribution, process.generatorMatrix, goal, false);
  requireCertain(fn, chain);
  return phaseTypeDist(fn, chain);
}
