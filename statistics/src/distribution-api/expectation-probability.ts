import { mulberry32 } from '@danielsimonjr/mathts-core';
import { type Distribution, type ExpectOptions, type f64 } from '../families/types.js';
import { truncatedDist } from '../families/derived/composites.js';
import { isDistribution } from './dispatch.js';

/** Descriptor binding a variable name to a distribution (Wolfram `Distributed[x, dist]`). */
export interface DistributedSpec {
  readonly kind: 'distributed';
  readonly variable: string;
  readonly distribution: Distribution;
}

/** Predicate or interval describing an event on a univariate random variable. */
export type ProbabilityEvent =
  | ((x: f64) => boolean)
  | readonly [f64, f64]
  | {
      /** Strict lower bound `X > gt`. */
      gt?: f64;
      /** Inclusive lower bound `X >= gte`. */
      gte?: f64;
      /** Strict upper bound `X < lt`. */
      lt?: f64;
      /** Inclusive upper bound `X <= lte`. */
      lte?: f64;
      /** Exact equality `X === eq` (non-zero for discrete distributions). */
      eq?: f64;
    };

/** Conditional descriptor `target | condition` (Wolfram `Conditioned[a, b]`). */
export interface ConditionedSpec<T = Distribution | ProbabilityEvent> {
  readonly kind: 'conditioned';
  readonly target: T;
  readonly condition: ProbabilityEvent;
}

/** Numerical evaluation options for {@link nExpectation} and {@link nProbability}. */
export interface NumericProbOptions extends ExpectOptions {
  /** Evaluation method: `'quad'` (default, deterministic quadrature/sum) or `'monteCarlo'`. */
  method?: 'quad' | 'monteCarlo';
  /** Number of Monte Carlo samples when `method: 'monteCarlo'` (default `50_000`). */
  samples?: number;
  /** Optional integer seed for reproducible Monte Carlo estimation. */
  seed?: number;
}

/**
 * Bind a variable label to a {@link Distribution} (Wolfram `Distributed[x, dist]`).
 *
 * @param variable - Symbolic variable label
 * @param distribution - Univariate distribution
 * @returns The {@link DistributedSpec} binding
 */
export function distributed(variable: string, distribution: Distribution): DistributedSpec {
  if (typeof variable !== 'string' || variable.length === 0) {
    throw new TypeError('distributed: variable must be a non-empty string');
  }
  if (!isDistribution(distribution)) {
    throw new TypeError('distributed: second argument must be a Distribution');
  }
  return { kind: 'distributed', variable, distribution };
}

/**
 * Represent a conditioned event `event | condition` or a conditioned distribution `dist | condition`
 * (Wolfram `Conditioned[a, b]`).
 *
 * When `target` is a {@link Distribution} and `condition` is an interval `[low, high]`, the
 * returned descriptor can be passed directly to {@link expectation}, {@link probability},
 * {@link nExpectation}, or {@link nProbability} (or converted via {@link truncatedDist}).
 */
export function conditioned<T extends Distribution | ProbabilityEvent>(
  target: T,
  condition: ProbabilityEvent
): ConditionedSpec<T> {
  if (target === null || target === undefined) {
    throw new TypeError('conditioned: target is required');
  }
  if (condition === null || condition === undefined) {
    throw new TypeError('conditioned: condition is required');
  }
  return { kind: 'conditioned', target, condition };
}

function isDistributedSpec(v: unknown): v is DistributedSpec {
  return (
    v !== null &&
    typeof v === 'object' &&
    (v as DistributedSpec).kind === 'distributed' &&
    isDistribution((v as DistributedSpec).distribution)
  );
}

function isConditionedSpec(v: unknown): v is ConditionedSpec {
  return v !== null && typeof v === 'object' && (v as ConditionedSpec).kind === 'conditioned';
}

function unwrapDistribution(
  name: string,
  spec: Distribution | DistributedSpec | ConditionedSpec<Distribution>
): { dist: Distribution; condition?: ProbabilityEvent } {
  if (isDistribution(spec)) return { dist: spec };
  if (isDistributedSpec(spec)) return { dist: spec.distribution };
  if (isConditionedSpec(spec) && isDistribution(spec.target)) {
    return { dist: spec.target, condition: spec.condition };
  }
  throw new TypeError(`${name}: expected a Distribution, DistributedSpec, or ConditionedSpec`);
}

function eventToPredicate(event: ProbabilityEvent): (x: f64) => boolean {
  if (typeof event === 'function') return event;
  if (Array.isArray(event)) {
    if (event.length !== 2) throw new RangeError('probability: interval event must be [low, high]');
    const [lo, hi] = event;
    return (x: f64) => x >= lo && x <= hi;
  }
  if (event !== null && typeof event === 'object') {
    const obj = event as { gt?: f64; gte?: f64; lt?: f64; lte?: f64; eq?: f64 };
    if (obj.eq !== undefined) return (x: f64) => x === obj.eq;
    return (x: f64) => {
      if (obj.gt !== undefined && !(x > obj.gt)) return false;
      if (obj.gte !== undefined && !(x >= obj.gte)) return false;
      if (obj.lt !== undefined && !(x < obj.lt)) return false;
      if (obj.lte !== undefined && !(x <= obj.lte)) return false;
      return true;
    };
  }
  throw new TypeError(
    'probability: event must be a predicate function, [lo, hi] tuple, or range object'
  );
}

/** Exact probability for structured interval/inequality events without quadrature error. */
function exactEventProbability(dist: Distribution, event: ProbabilityEvent): f64 | null {
  if (typeof event === 'function') return null;
  if (Array.isArray(event)) {
    if (event.length !== 2) throw new RangeError('probability: interval event must be [low, high]');
    const [lo, hi] = event;
    if (Number.isNaN(lo) || Number.isNaN(hi)) return NaN;
    if (lo > hi) return 0;
    if (dist.kind === 'discrete') {
      const fLo = Number.isFinite(lo) ? dist.cdf(Math.ceil(lo) - 1) : 0;
      const fHi = dist.cdf(Math.floor(hi));
      return Math.max(0, Math.min(1, fHi - fLo));
    }
    const fLo = dist.cdf(lo);
    const fHi = dist.cdf(hi);
    return fLo > 0.5 && fHi > 0.5 ? Math.max(0, dist.sf(lo) - dist.sf(hi)) : Math.max(0, fHi - fLo);
  }
  if (event !== null && typeof event === 'object') {
    const obj = event as { gt?: f64; gte?: f64; lt?: f64; lte?: f64; eq?: f64 };
    if (obj.eq !== undefined) {
      if (Number.isNaN(obj.eq)) return NaN;
      return dist.kind === 'discrete' ? dist.pmf(obj.eq) : 0;
    }
    const lo = obj.gt !== undefined ? obj.gt : obj.gte !== undefined ? obj.gte : -Infinity;
    const hi = obj.lt !== undefined ? obj.lt : obj.lte !== undefined ? obj.lte : Infinity;
    if (Number.isNaN(lo) || Number.isNaN(hi)) return NaN;
    if (lo > hi) return 0;
    if (lo === hi) {
      if (obj.gte !== undefined && obj.lte !== undefined) {
        return dist.kind === 'discrete' ? dist.pmf(lo) : 0;
      }
      return 0;
    }
    if (dist.kind === 'discrete') {
      const loInt =
        obj.gt !== undefined
          ? Math.floor(obj.gt)
          : obj.gte !== undefined
            ? Math.ceil(obj.gte) - 1
            : -Infinity;
      const hiInt =
        obj.lt !== undefined
          ? Math.ceil(obj.lt) - 1
          : obj.lte !== undefined
            ? Math.floor(obj.lte)
            : Infinity;
      if (loInt >= hiInt) return 0;
      if (hiInt === Infinity) return Number.isFinite(loInt) ? dist.sf(loInt) : 1;
      if (loInt === -Infinity) return dist.cdf(hiInt);
      const sLo = dist.sf(loInt);
      const sHi = dist.sf(hiInt);
      return dist.cdf(loInt) > 0.5
        ? Math.max(0, sLo - sHi)
        : Math.max(0, dist.cdf(hiInt) - dist.cdf(loInt));
    }
    // Continuous: strict vs non-strict inequalities have identical probability.
    if (hi === Infinity) return Number.isFinite(lo) ? dist.sf(lo) : 1;
    if (lo === -Infinity) return dist.cdf(hi);
    const fLo = dist.cdf(lo);
    const fHi = dist.cdf(hi);
    return fLo > 0.5 && fHi > 0.5 ? Math.max(0, dist.sf(lo) - dist.sf(hi)) : Math.max(0, fHi - fLo);
  }
  return null;
}

/**
 * Compute the expected value `E[fn(X)]` under `dist` (Wolfram `Expectation`).
 *
 * Accepts a `Distribution`, a `distributed('x', dist)` descriptor, or a `conditioned(dist, cond)`
 * descriptor.
 *
 * @param fn - Function of the random variable `x => number`
 * @param distSpec - Distribution, `DistributedSpec`, or `ConditionedSpec<Distribution>`
 * @param opts - Optional integration bounds and tolerance
 */
export function expectation(
  fn: (x: f64) => f64,
  distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>,
  opts: ExpectOptions = {}
): f64 {
  if (typeof fn !== 'function') {
    throw new TypeError(`expectation: fn must be a function, got ${typeof fn}`);
  }
  const { dist, condition } = unwrapDistribution('expectation', distSpec);
  if (condition === undefined) {
    return dist.expect(fn, opts);
  }
  if (Array.isArray(condition) && condition.length === 2) {
    return truncatedDist(dist, condition[0], condition[1]).expect(fn, opts);
  }
  const condPred = eventToPredicate(condition);
  const pCond = probability(condition, dist);
  if (!(pCond > 0)) return NaN;
  const num = dist.expect((x) => (condPred(x) ? fn(x) : 0), opts);
  return num / pCond;
}

/**
 * Numerically compute `E[fn(X)]` via adaptive Gauss-Kronrod quadrature (`method: 'quad'`, default)
 * or Monte Carlo sampling (`method: 'monteCarlo'`) (Wolfram `NExpectation`).
 */
export function nExpectation(
  fn: (x: f64) => f64,
  distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>,
  opts: NumericProbOptions = {}
): f64 {
  if (typeof fn !== 'function') {
    throw new TypeError(`nExpectation: fn must be a function, got ${typeof fn}`);
  }
  const method = opts.method ?? 'quad';
  if (method === 'quad') {
    return expectation(fn, distSpec, opts);
  }
  if (method !== 'monteCarlo') {
    throw new TypeError(
      `nExpectation: method must be 'quad' or 'monteCarlo' (got "${String(method)}")`
    );
  }
  const { dist, condition } = unwrapDistribution('nExpectation', distSpec);
  const samples = opts.samples ?? 50_000;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError('nExpectation: samples must be a positive integer');
  }
  const rng = opts.seed !== undefined ? mulberry32(opts.seed >>> 0) : Math.random;
  const condPred = condition !== undefined ? eventToPredicate(condition) : undefined;
  let sum = 0;
  let accepted = 0;
  for (let i = 0; i < samples; i++) {
    const x = dist.quantile(rng());
    if (condPred && !condPred(x)) continue;
    sum += fn(x);
    accepted++;
  }
  return accepted > 0 ? sum / accepted : NaN;
}

/**
 * Compute the probability `P(event)` (or conditional probability `P(A | B)` when `event` is a
 * {@link conditioned} descriptor) under `dist` (Wolfram `Probability`).
 *
 * Uses exact `cdf`/`sf`/`pmf` for interval and inequality events so tail probabilities remain
 * accurate without quadrature error; falls back to quadrature/summation for general predicates.
 */
export function probability(
  event: ProbabilityEvent | ConditionedSpec<ProbabilityEvent>,
  distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>,
  opts: ExpectOptions = {}
): f64 {
  const { dist, condition: distCond } = unwrapDistribution('probability', distSpec);

  if (isConditionedSpec(event)) {
    const condEvent = event.condition;
    const pB = probability(condEvent, dist, opts);
    if (!(pB > 0)) return NaN;
    const predA = eventToPredicate(event.target);
    const predB = eventToPredicate(condEvent);
    const pAB = probability((x) => predA(x) && predB(x), dist, opts);
    return Math.min(1, Math.max(0, pAB / pB));
  }

  if (distCond !== undefined) {
    return probability(conditioned(event, distCond), dist, opts);
  }

  const exact = exactEventProbability(dist, event);
  if (exact !== null) return exact;

  const pred = eventToPredicate(event);
  return Math.min(
    1,
    Math.max(
      0,
      dist.expect((x) => (pred(x) ? 1 : 0), opts)
    )
  );
}

/**
 * Numerically compute `P(event)` via quadrature/exact tail evaluation (`method: 'quad'`, default)
 * or Monte Carlo sampling (`method: 'monteCarlo'`) (Wolfram `NProbability`).
 */
export function nProbability(
  event: ProbabilityEvent | ConditionedSpec<ProbabilityEvent>,
  distSpec: Distribution | DistributedSpec | ConditionedSpec<Distribution>,
  opts: NumericProbOptions = {}
): f64 {
  const method = opts.method ?? 'quad';
  if (method === 'quad') {
    return probability(event, distSpec, opts);
  }
  if (method !== 'monteCarlo') {
    throw new TypeError(
      `nProbability: method must be 'quad' or 'monteCarlo' (got "${String(method)}")`
    );
  }
  const { dist, condition: distCond } = unwrapDistribution('nProbability', distSpec);
  const samples = opts.samples ?? 50_000;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError('nProbability: samples must be a positive integer');
  }
  const rng = opts.seed !== undefined ? mulberry32(opts.seed >>> 0) : Math.random;

  let predA: (x: f64) => boolean;
  let predB: ((x: f64) => boolean) | undefined;
  if (isConditionedSpec(event)) {
    predA = eventToPredicate(event.target);
    predB = eventToPredicate(event.condition);
  } else {
    predA = eventToPredicate(event);
    if (distCond !== undefined) predB = eventToPredicate(distCond);
  }

  let hits = 0;
  let total = 0;
  for (let i = 0; i < samples; i++) {
    const x = dist.quantile(rng());
    if (predB && !predB(x)) continue;
    total++;
    if (predA(x)) hits++;
  }
  return total > 0 ? hits / total : NaN;
}
