import { describe, it, expect } from 'vitest';
import { create as createOracle, all as oracleAll } from 'mathjs';
import { bignumber, mapSlices, matrix } from '../../src/index.js';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { createMatAlgo14xDs } from '@danielsimonjr/mathts-core/factory-substrate';

/**
 * #1788: three defects of the activated mathjs factories that the compat statistics and
 * compares reach. Each was wrong by the contract of the factory itself, so each is fixed
 * here and not in compat.
 */

describe('mapSlices of a one-dimensional matrix (#1788)', () => {
  const slices = mapSlices as (...args: unknown[]) => unknown;

  it('returns a scalar callback result as it is', () => {
    expect(slices(matrix([2, 4, 9]), 0, () => 13)).toBe(13);
  });

  it('returns a BigNumber callback result (create() rejected it before)', () => {
    const vector = (matrix as (data: unknown[]) => unknown)([bignumber(2), bignumber(5)]);
    const result = slices(vector, 0, () => bignumber(7)) as { toString(): string };
    expect(result.toString()).toBe('7');
  });

  it('returns undefined when the callback does', () => {
    expect(slices(matrix([2, 4, 9]), 0, () => undefined)).toBeUndefined();
  });

  it('still returns a matrix for a two-dimensional matrix', () => {
    const result = slices(
      matrix([
        [1, 2],
        [3, 4],
      ]),
      0,
      () => 5
    ) as { toArray(): unknown };
    expect(result.toArray()).toEqual([5, 5]);
  });
});

describe('the compareNatural factory orders bigints (#1788)', () => {
  const compareNatural = factoryScope.compareNatural as (x: unknown, y: unknown) => number;
  const oracle = createOracle(oracleAll) as unknown as {
    compareNatural(x: unknown, y: unknown): number;
  };
  const pairs: [unknown, unknown][] = [
    [2n, 3n],
    [3n, 2n],
    [2n, 2n],
    [0, 2n],
    [2n, 0],
    [2, 2n],
    [2n, 2],
    [2.5, 2n],
    [2n, 2.5],
    [-3n, -3],
    [2n, 'a'],
    [
      [1n, 2n],
      [1n, 3n],
    ],
  ];

  it('agrees with mathjs 15.3.0 (it threw `Unsupported type of value "bigint"` before)', () => {
    for (const [x, y] of pairs) {
      expect(compareNatural(x, y), `${String(x)}, ${String(y)}`).toBe(oracle.compareNatural(x, y));
    }
  });
});

describe('matAlgo14xDs maps with the mathjs flags (#1788)', () => {
  it('calls map(callback, false, true): no zero skipping, a unary callback', () => {
    const typed = factoryScope.typed as Parameters<typeof createMatAlgo14xDs>[0]['typed'];
    const algorithm = createMatAlgo14xDs({ typed });
    const flags: unknown[][] = [];
    const dense = {
      _data: [1, 2],
      _size: [2],
      _datatype: undefined,
      map(callback: (v: number) => unknown, skipZeros?: boolean, isUnary?: boolean) {
        flags.push([skipZeros, isUnary]);
        return [1, 2].map((v) => callback(v));
      },
    };
    const add = (a: number, b: number): number => a + b;
    const run = algorithm as unknown as (
      a: typeof dense,
      b: number,
      callback: typeof add,
      inverse: boolean
    ) => unknown;
    expect(run(dense, 10, add, false)).toEqual([11, 12]);
    expect(run(dense, 10, add, true)).toEqual([11, 12]);
    expect(flags).toEqual([
      [false, true],
      [false, true],
    ]);
  });
});
