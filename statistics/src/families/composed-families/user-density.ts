import { type Distribution, type f64 } from '../types.js';
import { rvContinuous } from '../derived/rv-continuous.js';
import { rvDiscrete } from '../derived/rv-discrete.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { assertOptions } from '../parametric-families/data-families.js';
import { type JointDistribution } from '../joint-families/joint-distribution.js';
import { jointFromDensity } from '../joint-families/numeric-joint.js';

/** A bounded or unbounded interval. */
export type Interval = readonly [number, number];

/** A univariate law for {@link probabilityDist}: one of `pdf`, `cdf`, `sf` and `hazard`. */
export interface UnivariateDensitySpec {
  /** Density, or mass with `step`. */
  pdf?: (x: number) => number;
  /** Distribution function (continuous laws). */
  cdf?: (x: number) => number;
  /** Survival function (continuous laws). */
  sf?: (x: number) => number;
  /** Hazard function (continuous laws with a finite lower bound). */
  hazard?: (x: number) => number;
  /** Domain of the variable. */
  support: Interval;
  /** Makes the law discrete, on the points `support[0]`, `support[0] + step`, ... */
  step?: number;
  /** Divide `pdf` by its total. The default is `false`: the total must be 1. */
  normalize?: boolean;
}

/** A joint density for {@link probabilityDist}. */
export interface JointDensitySpec {
  /** Density of a vector. */
  pdf: (x: number[]) => number;
  /** Domain of each component. */
  support: readonly Interval[];
  /** Divide `pdf` by its integral. The default is `false`: the integral must be 1. */
  normalize?: boolean;
}

/** Largest distance of a total from 1 that counts as rounding. */
const TOTAL_TOLERANCE = 1e-6;
/** Largest number of points of a discrete law. */
const MAX_POINTS = 1_000_000;

function readInterval(fn: string, value: unknown): [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || !value.every((v) => typeof v === 'number')) {
    throw new TypeError(`${fn}: a support must be a pair of numbers`);
  }
  const [a, b] = value as [number, number];
  if (!(a < b)) throw new RangeError(`${fn}: a support must have its lower bound first`);
  return [a, b];
}

/** Check a total, or return the factor that makes it 1. */
function normalizer(fn: string, total: f64, normalize: boolean): f64 {
  if (!(total > 0) || total === Infinity) {
    throw new RangeError(`${fn}: the density has no finite positive total (got ${total})`);
  }
  if (normalize) return 1 / total;
  if (Math.abs(total - 1) > TOTAL_TOLERANCE) {
    throw new RangeError(
      `${fn}: the total of the density is ${total}, not 1; use normalize: true to scale it`
    );
  }
  return 1;
}

/** Wrap a user function so that a value that is not a number, or a negative one, is an error. */
function checked<X>(fn: string, name: string, f: (x: X) => number): (x: X) => f64 {
  return (x) => {
    const v = f(x);
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must return a number`);
    if (v < 0) throw new RangeError(`${fn}: ${name} must not be negative (got ${v})`);
    return v;
  };
}

/** The law of a mass function on an arithmetic progression. */
function latticeLaw(
  fn: string,
  mass: (x: number) => f64,
  [a, b]: [number, number],
  step: number,
  normalize: boolean
): Distribution {
  if (typeof step !== 'number') throw new TypeError(`${fn}: step must be a number`);
  if (!(step > 0) || step === Infinity) throw new RangeError(`${fn}: step must be positive`);
  if (!Number.isFinite(a)) throw new RangeError(`${fn}: a discrete law needs a finite lower bound`);
  const last = b === Infinity ? Infinity : Math.floor((b - a) / step + 1e-9);
  const values: number[] = [];
  const probs: f64[] = [];
  let total = 0;
  let largest = 0;
  // Without an upper bound, stop when the terms have been negligible for a long time.
  for (let k = 0, quiet = 0; k <= last && quiet < 200; k++) {
    if (k > MAX_POINTS) throw new RangeError(`${fn}: more than ${MAX_POINTS} points`);
    const p = mass(a + k * step);
    if (Number.isNaN(p)) throw new RangeError(`${fn}: the mass at ${a + k * step} is NaN`);
    total += p;
    largest = Math.max(largest, p);
    quiet = b === Infinity && largest > 0 && p <= 1e-18 * largest ? quiet + 1 : 0;
    if (p > 0) {
      values.push(k);
      probs.push(p);
    }
  }
  const c = normalizer(fn, total, normalize);
  return withLocScale(
    rvDiscrete({ values, probs: probs.map((p) => (normalize ? p * c : p / total)) }),
    a,
    step
  );
}

/**
 * Distribution of a user-defined density. Wolfram: `ProbabilityDistribution[pdf, {x, min, max}]`,
 * with a fourth element `dx` of the domain for a discrete law, the forms `{"CDF", cdf}`,
 * `{"SF", sf}` and `{"HF", hf}`, and `Method -> "Normalize"`.
 *
 * A one-dimensional law has the full {@link Distribution} interface. A `support` of several
 * intervals gives a joint law whose moments and marginals are numeric.
 *
 * @param spec - The density, or another function that defines the law, with its domain
 * @returns A {@link Distribution} or a {@link JointDistribution}
 *
 * @example
 * ```ts
 * probabilityDist({ pdf: (x) => x * x, support: [0, 1], normalize: true }).mean; // 0.75
 * probabilityDist({ hazard: () => 2, support: [0, Infinity] }).mean; // 0.5
 * ```
 */
export function probabilityDist(spec: JointDensitySpec): JointDistribution;
export function probabilityDist(spec: UnivariateDensitySpec): Distribution;
export function probabilityDist(
  spec: UnivariateDensitySpec | JointDensitySpec
): Distribution | JointDistribution {
  const fn = 'probabilityDist';
  assertOptions(fn, spec, ['pdf', 'cdf', 'sf', 'hazard', 'support', 'step', 'normalize']);
  const isJoint = (s: typeof spec): s is JointDensitySpec =>
    Array.isArray(s.support) && Array.isArray(s.support[0]);
  const { normalize = false } = spec;
  if (typeof normalize !== 'boolean') throw new TypeError(`${fn}: normalize must be a boolean`);
  if (isJoint(spec)) {
    assertOptions(fn, spec, ['pdf', 'support', 'normalize']);
    if (typeof spec.pdf !== 'function') throw new TypeError(`${fn}: pdf must be a function`);
    const f = checked(fn, 'pdf', spec.pdf);
    const support = spec.support.map((s) => readInterval(fn, s));
    const total = jointFromDensity(fn, f, support).total();
    const c = normalizer(fn, total, normalize);
    return jointFromDensity(fn, c === 1 ? f : (x) => c * f(x), support);
  }
  const support = readInterval(fn, spec.support);
  const given = (['pdf', 'cdf', 'sf', 'hazard'] as const).filter((k) => spec[k] !== undefined);
  if (given.length !== 1) throw new TypeError(`${fn}: give one of pdf, cdf, sf and hazard`);
  const [kind] = given;
  const user = spec[kind];
  if (typeof user !== 'function') throw new TypeError(`${fn}: ${kind} must be a function`);
  const f = checked(fn, kind, user);
  if (kind !== 'pdf' && (spec.step !== undefined || normalize)) {
    throw new TypeError(`${fn}: step and normalize apply to a pdf`);
  }
  if (kind === 'cdf') return rvContinuous({ cdf: f, support });
  if (kind === 'sf') return rvContinuous({ cdf: (x) => 1 - f(x), sf: f, support });
  const [a, b] = support;
  if (kind === 'hazard') {
    if (!Number.isFinite(a)) throw new RangeError(`${fn}: a hazard needs a finite lower bound`);
    const sf = (x: f64): f64 => Math.exp(-quadGK(f, a, x, { absTol: 1e-13, relTol: 1e-12 }));
    if (b === Infinity && !(sf(1e8 + 2 * Math.abs(a)) < 1e-6)) {
      throw new RangeError(`${fn}: the integral of the hazard must be infinite`);
    }
    return rvContinuous({
      pdf: (x) => f(x) * sf(x),
      sf,
      cdf: (x) => -Math.expm1(-quadGK(f, a, x, { absTol: 1e-13, relTol: 1e-12 })),
      support,
    });
  }
  if (spec.step !== undefined) return latticeLaw(fn, f, support, spec.step, normalize);
  const c = normalizer(fn, quadGK(f, a, b, { absTol: 1e-13, relTol: 1e-11 }), normalize);
  return rvContinuous({ pdf: c === 1 ? f : (x) => c * f(x), support });
}
