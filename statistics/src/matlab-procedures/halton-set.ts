import { firstNPrimes } from '../distribution-functions/qmc-discrepancy.js';
import { assertOptions } from '../families/parametric-families/data-families.js';

/** Options of {@link haltonset}. */
export interface HaltonSetOptions {
  /** Number of leading points of the sequence to leave out (default 0). */
  skip?: number;
  /** Number of points to leave out between two points (default 0). */
  leap?: number;
}

/** Halton point set; see {@link haltonset}. */
export interface HaltonSet {
  /** Number of coordinates. */
  readonly dimensions: number;
  /** Points left out at the start. */
  readonly skip: number;
  /** Points left out between two points. */
  readonly leap: number;
  /** Prime base of each coordinate. */
  readonly bases: readonly number[];
  /** `'RR2'` after {@link HaltonSet.scramble}, otherwise `null`. */
  readonly scrambleMethod: 'RR2' | null;
  /** The first `n` points, as rows. */
  net(n: number): number[][];
  /** The points with the given 0-based indices; a single index gives one row. */
  points(index: number): number[];
  points(index: ArrayLike<number>): number[][];
  /** The same set with the digits permuted by the reverse-radix-2 algorithm (deterministic). */
  scramble(method: 'RR2'): HaltonSet;
}

function readIndex(fn: string, name: string, value: unknown, least: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isSafeInteger(value) || value < least) {
    throw new RangeError(`${fn}: ${name} must be an integer of at least ${least}`);
  }
  return value;
}

/**
 * Digit permutation of the reverse-radix-2 scramble (Kocis and Whiten 1997): the numbers below the
 * next power of two in the order of their reversed bits, without those that are not digits.
 */
function reverseRadix2(base: number): number[] {
  let bits = 0;
  while (1 << bits < base) bits++;
  const out: number[] = [];
  for (let i = 0; i < 1 << bits; i++) {
    let reversed = 0;
    for (let b = 0; b < bits; b++) if (i & (1 << b)) reversed |= 1 << (bits - 1 - b);
    if (reversed < base) out.push(reversed);
  }
  return out;
}

/** Radical inverse of `index`, with permuted digits when `digits` is given. */
function radicalInverse(index: number, base: number, digits: readonly number[] | null): number {
  let value = 0;
  let factor = 1 / base;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    const digit = i % base;
    value += (digits === null ? digit : digits[digit]) * factor;
    factor /= base;
  }
  return value;
}

/**
 * Halton quasi-random point set (MATLAB `haltonset`): coordinate `j` of point `i` is the radical
 * inverse of `i` in the `j`-th prime base. The first point is the origin. The set is a function of
 * the index, so any point can be read directly; `Halton` is the SciPy engine that draws in order.
 *
 * @param d - Number of coordinates
 * @param options - `skip` and `leap`
 *
 * @example
 * ```ts
 * haltonset(2).net(3); // [[0, 0], [0.5, 0.3333333333333333], [0.25, 0.6666666666666666]]
 * ```
 */
export function haltonset(d: number, options: HaltonSetOptions = {}): HaltonSet {
  const fn = 'haltonset';
  const dimensions = readIndex(fn, 'd', d, 1);
  assertOptions(fn, options, ['skip', 'leap']);
  const skip = readIndex(fn, 'skip', options.skip ?? 0, 0);
  const leap = readIndex(fn, 'leap', options.leap ?? 0, 0);
  return pointSet(dimensions, skip, leap, firstNPrimes(dimensions), null);
}

function pointSet(
  dimensions: number,
  skip: number,
  leap: number,
  bases: readonly number[],
  digits: readonly (readonly number[])[] | null
): HaltonSet {
  const fn = 'haltonset';
  const point = (i: number): number[] => {
    const at = skip + readIndex(fn, 'index', i, 0) * (leap + 1);
    if (!Number.isSafeInteger(at)) throw new RangeError(`${fn}: the index is too large`);
    return bases.map((base, j) => radicalInverse(at, base, digits === null ? null : digits[j]));
  };
  function points(index: number): number[];
  function points(index: ArrayLike<number>): number[][];
  function points(index: number | ArrayLike<number>): number[] | number[][] {
    return typeof index === 'number' ? point(index) : Array.from(index, point);
  }
  return {
    dimensions,
    skip,
    leap,
    bases,
    scrambleMethod: digits === null ? null : 'RR2',
    points,
    net: (n) => Array.from({ length: readIndex(fn, 'n', n, 0) }, (_, i) => point(i)),
    scramble: (method) => {
      if (method !== 'RR2') throw new TypeError(`${fn}: the only scramble method is 'RR2'`);
      return pointSet(dimensions, skip, leap, bases, bases.map(reverseRadix2));
    },
  };
}
