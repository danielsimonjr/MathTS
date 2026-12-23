import { type Distribution, type SampleWithRng, type f64 } from '../types.js';
import { rvDiscrete } from '../derived/rv-discrete.js';
import { _resolveUniformRng } from '../sampling.js';
import { samplersFromDraw } from '../parametric-families/family-helper.js';

/** Largest number of lattice points of a tabulated law. */
const MAX_LATTICE = 2_000_000;

/** The same law with another source of random numbers. */
export function withDraw<D extends Distribution>(law: D, draw: (rng: () => number) => f64): D {
  const { sample, sampleN, drawBatch } = samplersFromDraw(draw);
  function sampleWith(source: SampleWithRng): number;
  function sampleWith(source: SampleWithRng, n: number): Float64Array;
  function sampleWith(source: SampleWithRng, n?: number): number | Float64Array {
    const uniform = _resolveUniformRng(source);
    if (n === undefined) return draw(uniform);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sampleWith: count must be a non-negative integer (got ${n})`);
    }
    return drawBatch?.(n, uniform) ?? Float64Array.from({ length: n }, () => draw(uniform));
  }
  function sampleOne(): number;
  function sampleOne(n: number): Float64Array;
  function sampleOne(n?: number): number | Float64Array {
    return n === undefined ? sample() : sampleWith(Math.random, n);
  }
  return Object.assign(law, { sample: sampleOne, sampleN, sampleWith });
}

/** The first and last lattice point that carry the mass of a law, up to 1e-17 in each tail. */
export function latticeRange(d: Distribution): [number, number] {
  const [a, b] = d.support();
  return [Number.isFinite(a) ? a : d.quantile(1e-17), Number.isFinite(b) ? b : d.isf(1e-17)];
}

/** Tabulate a law on the integers from `lo` to `hi`. */
export function tabulateLattice(
  fn: string,
  [lo, hi]: readonly [number, number],
  mass: (k: number) => f64
): Distribution {
  if (!(hi - lo < MAX_LATTICE)) {
    throw new RangeError(`${fn}: the law has more than ${MAX_LATTICE} points with mass`);
  }
  const values: number[] = [];
  const probs: f64[] = [];
  let total = 0;
  for (let k = lo; k <= hi; k++) {
    const p = mass(k);
    if (p > 0) {
      values.push(k);
      probs.push(p);
      total += p;
    }
  }
  return rvDiscrete({ values, probs: probs.map((p) => p / total) });
}
