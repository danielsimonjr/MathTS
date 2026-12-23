import { type MultivariateDistribution, type SampleWithRng } from '../types.js';
import { _resolveUniformRng } from '../sampling.js';

/** Build the `sampleWith` method of a multivariate distribution from one vector draw. */
export function vectorSampler(
  drawOne: (uniform: () => number) => number[]
): NonNullable<MultivariateDistribution['sampleWith']> {
  function sampleWith(rng: SampleWithRng): number[];
  function sampleWith(rng: SampleWithRng, n: number): number[][];
  function sampleWith(rng: SampleWithRng, n?: number): number[] | number[][] {
    const uniform = _resolveUniformRng(rng);
    if (n === undefined) return drawOne(uniform);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sampleWith: count must be a non-negative integer (got ${n})`);
    }
    return Array.from({ length: n }, () => drawOne(uniform));
  }
  return sampleWith;
}
