import {
  denseOfSize,
  sparseOfSize,
  collectionSize,
  dimensionNumber,
  type VectorMatrix,
  assertAllocSize,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryIsSparseMatrix as isBoxedSparse } from '@danielsimonjr/mathts-core/factory-substrate';
import { mathTyped, type IMatrix as Matrix } from '@danielsimonjr/mathts-core';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import { activeRng, seedProcessRng } from '../probability-laws/live.js';
import {
  DenseMatrix,
  SparseMatrix,
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';

// =============================================================================
// Seeded random number generation
//
// random / randomInt / pickRandom draw from the generator of the live config
// (`probability/rng/live.ts`): `config({ randomSeed })` restarts it, and a
// `runWithConfig({ randomSeed }, fn)` overlay has its own (#1860).
// =============================================================================

/** One draw from the generator of the live config. */
function _rng(): number {
  return activeRng()();
}

/**
 * Reset the process-wide generator used by `random`, `randomInt`, and `pickRandom`,
 * without changing the config. `config({ randomSeed })` is the config-level equivalent.
 *
 * Pass `null` to re-initialize with a time-based seed (non-reproducible).
 * Pass a string or number for a reproducible sequence.
 *
 * @example
 * seedProbabilityRng('my-seed-42');
 * random();      // reproducible
 * randomInt(10); // same sequence
 */
export function seedProbabilityRng(seed: string | number | null): void {
  seedProcessRng(seed);
}

/**
 * Return a uniform random number in [min, max).
 *
 * Overloads:
 *  - `random()` → [0, 1)
 *  - `random(max)` → [0, max)
 *  - `random(min, max)` → [min, max)
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * seedProbabilityRng('test');
 * random();       // always the same value after a given seed
 * random(100);    // uniform in [0, 100)
 * random(30, 40); // uniform in [30, 40)
 */
type Draw = (...args: (number | bigint)[]) => unknown;

/**
 * A signature that takes a size (an Array or a Matrix of dimension lengths). The signature fills
 * an array of that size with draws of the typed function itself. A Matrix size gives a matrix.
 */
function sized(fn: string, draw: (self: Draw, ...args: (number | bigint)[]) => unknown) {
  return mathTyped.referToSelf(
    (self) =>
      (size: unknown[] | Matrix, ...args: (number | bigint)[]) => {
        const dims = ((Array.isArray(size) ? size : size.toArray()) as number[]).map(
          dimensionNumber
        );
        assertAllocSize(fn, dims);
        const fill = (d: number): unknown =>
          d === dims.length
            ? draw(self as Draw, ...args)
            : Array.from({ length: dims[d] }, () => fill(d + 1));
        const out = fill(0);
        // The size is the requested size: the nested form `[]` of a 0 x 3 result does not show it.
        return Array.isArray(size) ? out : denseOfSize(out as number[][], dims);
      }
  );
}

export const random = mathTyped('random', {
  '': (): number => _rng(),
  number: (max: number): number => {
    if (max < 0) throw new RangeError('max must be non-negative');
    return _rng() * max;
  },
  'number, number': (min: number, max: number): number => {
    if (max < min) throw new RangeError('max must be >= min');
    return min + _rng() * (max - min);
  },
  // A size (an Array or a Matrix) gives an array of that size, as in mathjs.
  'Array | Matrix': sized('random', (self) => self()),
  'Array | Matrix, number': sized('random', (self, max) => self(max)),
  'Array | Matrix, number, number': sized('random', (self, min, max) => self(min, max)),
});

/** Draw uniformly from a bigint interval using whole words of the native seeded generator. */
function drawBigint(min: bigint, max: bigint): bigint {
  const width = max - min;
  if (width <= 0n) throw new RangeError('max must be greater than min');
  if (width === 1n) return min;
  const bits = (width - 1n).toString(2).length;
  const firstBits = ((bits - 1) % 32) + 1;
  let value: bigint;
  do {
    value = BigInt(Math.floor(_rng() * 2 ** firstBits));
    for (let used = firstBits; used < bits; used += 32) {
      value = (value << 32n) | BigInt(Math.floor(_rng() * 2 ** 32));
    }
  } while (value >= width);
  return min + value;
}

/**
 * Return a uniform random integer in [min, max).
 *
 * Overloads:
 *  - `randomInt()` → 0 or 1
 *  - `randomInt(max)` → integer in [0, max)
 *  - `randomInt(min, max)` → integer in [min, max)
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * seedProbabilityRng('test');
 * randomInt(10);     // integer in [0, 10)
 * randomInt(30, 40); // integer in [30, 40)
 */
export const randomInt = mathTyped('randomInt', {
  '': (): number => Math.floor(_rng() * 2),
  number: (max: number): number => {
    if (!Number.isInteger(max) || max < 1) {
      throw new RangeError('max must be a positive integer');
    }
    return Math.floor(_rng() * max);
  },
  'number, number': (min: number, max: number): number => {
    if (!Number.isInteger(min)) throw new TypeError('min must be an integer');
    if (!Number.isInteger(max)) throw new TypeError('max must be an integer');
    if (max <= min) throw new RangeError('max must be greater than min');
    return Math.floor(min + _rng() * (max - min));
  },
  bigint: (max: bigint) => drawBigint(0n, max),
  'bigint, bigint': drawBigint,
  'Array | Matrix, bigint': sized('randomInt', (self, max) => self(max)),
  'Array | Matrix, bigint, bigint': sized('randomInt', (self, min, max) => self(min, max)),
  'Array | Matrix': sized('randomInt', (self) => self()),
  'Array | Matrix, number': sized('randomInt', (self, max) => self(max)),
  'Array | Matrix, number, number': sized('randomInt', (self, min, max) => self(min, max)),
});

/**
 * Pick one or more random elements from an array, using uniform or weighted
 * sampling with replacement.
 *
 * Overloads:
 *  - `pickRandom(array)` → single element (uniform)
 *  - `pickRandom(array, n)` → n elements (uniform, with replacement)
 *  - `pickRandom(array, weights)` → single element (weighted)
 *  - `pickRandom(array, n, weights)` → n elements (weighted, with replacement)
 *  - `pickRandom(array, { number, weights, elementWise })` → see {@link PickRandomOptions}
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * pickRandom([1, 2, 3, 4])        // one of the four values
 * pickRandom([1, 2, 3, 4], 2)     // array of two values
 * pickRandom(['a','b','c'], 1, [1, 3, 1]) // 'b' chosen 3× more often
 */
export const pickRandom = mathTyped('pickRandom', {
  // mathjs picks from all entries, and flattens a nested array or a matrix first.
  'Array | Matrix': (arr: unknown[] | VectorMatrix): unknown =>
    _pick(entries(arr), 1, undefined)[0],
  'Array | Matrix, number': (arr: unknown[] | VectorMatrix, n: number) =>
    pickWithOptions(arr, { number: n }),
  // The weights are flattened as the values are, so nested weights of the shape of the values
  // give one weight per entry (mathjs does the same).
  'Array | Matrix, Array': (arr: unknown[] | VectorMatrix, weights: number[]): unknown =>
    _pick(entries(arr), 1, entries(weights) as number[])[0],
  'Array | Matrix, number, Array': (arr: unknown[] | VectorMatrix, n: number, weights: number[]) =>
    pickWithOptions(arr, { number: n, weights }),
  'Array | Matrix, Array, number': (arr: unknown[] | VectorMatrix, weights: number[], n: number) =>
    pickWithOptions(arr, { number: n, weights }),
  // The options object of mathjs: `{ number, weights, elementWise }`.
  'Array | Matrix, Object': (arr: unknown[] | VectorMatrix, options: PickRandomOptions): unknown =>
    pickWithOptions(arr, options),
}) as {
  <T>(
    values: readonly T[],
    options: PickRandomOptions & { number: number; elementWise?: true }
  ): PickRandomLeaf<T>[];
  <T>(
    values: readonly T[],
    options: PickRandomOptions & { number?: undefined; elementWise?: true }
  ): PickRandomLeaf<T>;
  (values: VectorMatrix, options: PickRandomOptions & { number: number }): SampleMatrix;
  (values: readonly unknown[] | VectorMatrix, options: PickRandomOptions): unknown;
  <T>(values: readonly T[], weights?: PickWeights): PickRandomLeaf<T>;
  <T>(values: readonly T[], count: number, weights?: PickWeights): PickRandomLeaf<T>[];
  <T>(values: readonly T[], weights: PickWeights, count: number): PickRandomLeaf<T>[];
  (values: VectorMatrix, weights?: PickWeights): unknown;
  (values: VectorMatrix, count: number, weights?: PickWeights): SampleMatrix;
  (values: VectorMatrix, weights: PickWeights, count: number): SampleMatrix;
};

type PickWeights = readonly number[] | readonly (readonly number[])[] | VectorMatrix;

type SampleMatrix =
  DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>;

type PickRandomLeaf<T> = T extends readonly (infer Entry)[] ? PickRandomLeaf<Entry> : T;

/**
 * The options of `pickRandom(values, options)`, as in mathjs.
 *
 * - `number`: how many values to pick (with replacement). When it is given, the result is a
 *   collection of that many picks in the input storage, also for 1; without it the result is one pick.
 * - `weights`: a non-negative weight per candidate (an Array or a Matrix).
 * - `elementWise`: `true` (the default) picks from all entries of a nested array or a matrix;
 *   `false` picks whole rows (the entries of the first axis), with one weight per row.
 */
export interface PickRandomOptions {
  number?: number;
  weights?: PickWeights;
  elementWise?: boolean;
}

/** The entries of the first axis of an array or a matrix. */
function rows(x: unknown[] | VectorMatrix): unknown[] {
  return Array.isArray(x) ? x : (x.toArray() as unknown[]);
}

/** All entries of an array or a matrix, in row order. */
function entries(x: unknown[] | VectorMatrix): unknown[] {
  return rows(x).flat(Infinity);
}

/** `pickRandom` with an options object. Unknown keys are ignored, as in mathjs. */
function pickWithOptions(values: unknown[] | VectorMatrix, options: PickRandomOptions): unknown {
  const elementWise = options.elementWise ?? true;
  const candidates = elementWise ? entries(values) : rows(values);
  const w = options.weights as unknown[] | VectorMatrix | undefined;
  const weights = w === undefined ? undefined : ((elementWise ? entries(w) : rows(w)) as number[]);
  if (options.number === undefined) return _pick(candidates, 1, weights)[0];
  const picks = _pick(candidates, options.number, weights);
  if (Array.isArray(values)) return picks;
  const tail = elementWise ? [] : collectionSize(values).slice(1);
  if (!isNativeMatrix(values) && !isBoxedSparse(values))
    return denseOfSize(picks, [picks.length, ...tail]);

  // Native and sparse containers have two axes. Individual picks make a column,
  // while row picks retain the number of columns even when zero rows are drawn.
  const cols = tail[0] ?? 1;
  const data = tail.length ? (picks as unknown[][]) : picks.map((v) => [v]);
  if (!isNativeMatrix(values)) return sparseOfSize(data, [picks.length, cols]);
  const dense =
    picks.length && cols
      ? DenseMatrix.fromArray(data as number[][])
      : DenseMatrix.zeros(picks.length, cols);
  return isNativeSparse(values) ? SparseMatrix.fromDense(dense) : dense;
}

/**
 * Internal weighted/unweighted sampling with replacement.
 */
function _pick(arr: unknown[], n: number, weights: number[] | undefined): unknown[] {
  if (arr.length === 0) throw new RangeError('Cannot pick from an empty array');
  // Zero picks is the empty sample, as NumPy's Generator.choice(a, size=0) gives. A negative or
  // non-integer count has no meaning.
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('number of picks must be a non-negative integer');
  }
  assertLoopOrder('pickRandom', 'n', n);
  if (weights !== undefined) {
    if (weights.length !== arr.length) {
      throw new RangeError('weights must have the same length as the array');
    }
    let total = 0;
    for (const w of weights) {
      if (typeof w !== 'number' || w < 0) {
        throw new TypeError('weights must be an array of non-negative numbers');
      }
      total += w;
    }
    if (total <= 0) throw new RangeError('sum of weights must be positive');
    let lastPositive = weights.length - 1;
    while (weights[lastPositive] === 0) lastPositive--;
    const result: unknown[] = [];
    for (let i = 0; i < n; i++) {
      let r = _rng() * total;
      for (let j = 0; j < arr.length; j++) {
        r -= weights[j];
        if (r < 0) {
          result.push(arr[j]);
          break;
        }
      }
      // Rounding can leave r ≥ 0 after the last weight: take the last candidate whose weight is
      // positive, never one of weight zero.
      if (result.length < i + 1) result.push(arr[lastPositive]);
    }
    return result;
  }
  const result: unknown[] = [];
  for (let i = 0; i < n; i++) {
    result.push(arr[Math.floor(_rng() * arr.length)]);
  }
  return result;
}
