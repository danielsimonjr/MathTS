import { type Distribution, type MultivariateDistribution, type f64 } from '../types.js';

/**
 * A distribution of vectors with named structure: besides the density, moments and samples of
 * {@link MultivariateDistribution} it has its dimension and every marginal law.
 */
export interface JointDistribution extends MultivariateDistribution {
  /** Number of components. */
  readonly dimension: number;
  /** `true` when `pdf` is a probability mass function. */
  readonly discrete: boolean;
  /** The law of one component (an index) or of several components (an array of indices). */
  marginal: { (index: number): Distribution; (indices: readonly number[]): JointDistribution };
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/** Build the overloaded `marginal` method, with its index checks, from the two cases. */
export function marginalMethod(
  fn: string,
  dimension: number,
  one: (index: number) => Distribution,
  several: (indices: readonly number[]) => JointDistribution
): JointDistribution['marginal'] {
  const check = (i: unknown): number => {
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i >= dimension) {
      throw new RangeError(`${fn}: a marginal index must be an integer from 0 to ${dimension - 1}`);
    }
    return i;
  };
  function marginal(index: number): Distribution;
  function marginal(indices: readonly number[]): JointDistribution;
  function marginal(which: number | readonly number[]): Distribution | JointDistribution {
    if (!Array.isArray(which)) return one(check(which));
    const indices = which.map(check);
    if (indices.length === 0 || new Set(indices).size !== indices.length) {
      throw new RangeError(`${fn}: marginal indices must be distinct and not empty`);
    }
    return several(indices);
  }
  return marginal;
}

/** Read a point of the right length. */
export function readPoint(fn: string, x: ArrayLike<number>, dimension: number): number[] {
  if (x === null || typeof x !== 'object' || x.length !== dimension) {
    throw new RangeError(`${fn}: a point must have ${dimension} coordinates`);
  }
  return Array.from(x, (v) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: a point must hold numbers`);
    return v;
  });
}

/** `true` when every coordinate is a non-negative integer. */
export const isCountVector = (x: readonly number[]): boolean =>
  x.every((v) => Number.isInteger(v) && v >= 0);

/** `E[f(X)]` of a counting law, by direct summation from the mode outward. */
export function discreteExpectation(law: Distribution, f: (k: number) => f64): f64 {
  const [lo, hi] = law.support();
  let total = 0;
  for (const dir of [1, -1]) {
    for (let k = dir > 0 ? law.mode : law.mode - 1; k >= lo && k <= hi; k += dir) {
      const p = law.pmf(k);
      if (p < 1e-19 && Math.abs(k - law.mode) > 1) break;
      total += p * f(k);
    }
  }
  return total;
}
