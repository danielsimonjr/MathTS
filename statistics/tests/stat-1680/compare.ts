import { expect } from 'vitest';
import * as api from '../../src/analysis.js';
import { type Distribution } from '../../src/families/types.js';

/** A number of the reference files, where JSON has no infinity or NaN. */
export type RefNumber = number | 'NaN' | 'Infinity' | '-Infinity';

/** Decode a reference number. */
export const num = (v: RefNumber): number => Number(v);

/** `actual` equals `expected` within the relative tolerance `rel` (or `abs` absolute). */
export function relClose(
  actual: number,
  expected: number,
  rel: number,
  label: string,
  abs = 0
): void {
  if (Number.isNaN(expected)) return expect(actual, label).toBeNaN();
  if (!Number.isFinite(expected)) return expect(actual, label).toBe(expected);
  const error = Math.abs(actual - expected);
  const limit = Math.max(rel * Math.abs(expected), abs);
  expect(error <= limit, `${label}: got ${actual}, expected ${expected} (limit ${limit})`).toBe(
    true
  );
}

/** Uniform numbers of a fixed 32-bit generator (splitmix32), independent of the library. */
export function uniformStream(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x9e3779b9) >>> 0;
    let t = state ^ (state >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a2d97);
    return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
  };
}

/**
 * Kolmogorov distance between a sample and a distribution function, times `sqrt(n)`. For a right
 * sampler it exceeds 1.95 with the probability 0.001. `cdf` is evaluated at `points` order
 * statistics only, which can miss at most `sqrt(n) / points` of the distance.
 */
export function scaledDistance(sample: ArrayLike<number>, law: Distribution, points = 200): number {
  const sorted = Float64Array.from(sample).sort();
  const n = sorted.length;
  let worst = 0;
  const every = Math.max(1, Math.floor(n / points));
  for (let i = 0; i < n; i += every) {
    // The count of values <= sorted[i], also with ties.
    let last = i;
    while (last + 1 < n && sorted[last + 1] === sorted[i]) last++;
    worst = Math.max(worst, Math.abs((last + 1) / n - law.cdf(sorted[i])));
  }
  return worst * Math.sqrt(n);
}

/** Call the exported factory `name` of the reference files. */
export function buildLaw<T = Distribution>(name: string, args: readonly unknown[]): T {
  const make: unknown = Reflect.get(api, name);
  if (typeof make !== 'function') throw new TypeError(`${name} is not exported`);
  return Reflect.apply(make, undefined, args);
}
