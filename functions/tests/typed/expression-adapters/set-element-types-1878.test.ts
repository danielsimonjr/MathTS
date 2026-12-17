/**
 * #1878: the set functions on every element type they accept. The identity of two elements
 * was a JSON text (and the duplicate scan compared each element with a Symbol sentinel through
 * it), so every set function threw "Do not know how to serialize a BigInt" on bigint elements.
 * Identity is now the natural order of `compareNatural` (exact, no tolerance).
 *
 * The expected sets are worked out by hand: the multiset union keeps the larger multiplicity of
 * each element, the intersection the smaller, the difference subtracts multiplicities.
 */
import { describe, it, expect } from 'vitest';
import {
  setUnion,
  setIntersect,
  setDifference,
  setSymDifference,
  setCartesian,
  setDistinct,
  setIsSubset,
  setMultiplicity,
  setPowerset,
  setSize,
  bignumber,
  fraction,
  complex,
  unit,
  format,
} from '../../../src/index.js';

const fmt = (x: unknown): string => format(x);

describe('#1878 set functions of bigint elements', () => {
  const a = [1n, 2n, 3n, 4n];
  const b = [3n, 4n, 5n, 6n];
  it('union, intersection, differences', () => {
    expect(setUnion(a, b)).toEqual([1n, 2n, 3n, 4n, 5n, 6n]);
    expect(setIntersect(a, b)).toEqual([3n, 4n]);
    expect(setDifference(a, b)).toEqual([1n, 2n]);
    expect(setSymDifference(a, b)).toEqual([1n, 2n, 5n, 6n]);
    expect(setIntersect([1n, 2n, 2n], [2n, 2n, 3n])).toEqual([2n, 2n]);
    expect(setDifference([1n, 2n, 2n], [2n])).toEqual([1n, 2n]);
  });
  it('subset, multiplicity, distinct, size, cartesian, powerset', () => {
    expect(setIsSubset([3n, 4n], b)).toBe(true);
    expect(setIsSubset([1n, 2n], b)).toBe(false);
    expect(setMultiplicity(2n, [1n, 2n, 2n, 4n])).toBe(2);
    expect(setDistinct([3n, 1n, 3n, 2n, 1n])).toEqual([1n, 2n, 3n]);
    expect(setSize([1n, 2n, 2n, 4n], true)).toBe(3);
    expect(setCartesian([2n, 1n], [3n])).toEqual([
      [1n, 3n],
      [2n, 3n],
    ]);
    expect(setPowerset([2n, 1n])).toEqual([[], [1n], [2n], [1n, 2n]]);
  });
  it('a nested bigint array is flattened', () => {
    expect(
      setIntersect(
        [
          [1n, 2n],
          [3n, 4n],
        ],
        [
          [3n, 4n],
          [5n, 6n],
        ]
      )
    ).toEqual([3n, 4n]);
  });
});

describe('#1878 set functions of BigNumber, Fraction, Complex, Unit and string elements', () => {
  it('BigNumber elements compare by exact value', () => {
    const r = setIntersect(
      [bignumber('0.1'), bignumber('0.2'), bignumber('0.3')],
      [bignumber('0.3'), bignumber('0.30000000000000000001')]
    ) as unknown[];
    expect(r.map(fmt)).toEqual(['0.3']);
    expect(
      setMultiplicity(bignumber('2'), [bignumber('2'), bignumber('2.0'), bignumber('3')])
    ).toBe(2);
  });

  it('Fraction elements compare by exact value', () => {
    const r = setUnion([fraction(1, 3), fraction(1, 2)], [fraction(2, 4)]) as unknown[];
    expect(r.map(fmt)).toEqual(['1/3', '1/2']);
    expect(
      (setDistinct([fraction(2, 6), fraction(1, 3), fraction(1, 2)]) as unknown[]).map(fmt)
    ).toEqual(['1/3', '1/2']);
  });

  it('Complex elements compare by real part, then imaginary part', () => {
    const r = setDifference(
      [complex(1, 2), complex(1, -2), complex(0, 5)],
      [complex(1, -2)]
    ) as unknown[];
    expect(r.map(fmt)).toEqual(['5i', '1 + 2i']);
    expect(setIsSubset([complex(0, 5)], [complex(0, 5), complex(1, 0)])).toBe(true);
  });

  it('Unit elements compare by quantity: 100 cm is the same element as 1 m', () => {
    expect(setMultiplicity(unit('1 m'), [unit('100 cm'), unit('2 m'), unit('1000 mm')])).toBe(2);
    expect(setSize([unit('1 m'), unit('100 cm'), unit('3 s')], true)).toBe(2);
  });

  it('strings, and elements of mixed types', () => {
    // The union lists the first set's own elements, the common ones, then the second's own.
    expect(setUnion(['b', 'a'], ['c', 'a'])).toEqual(['b', 'a', 'c']);
    expect(setSymDifference(['x', 'y'], ['y', 'z'])).toEqual(['x', 'z']);
    // 1 and 1n are different elements (different types), as in compareNatural.
    expect(setSize([1, 1n, 1], true)).toBe(2);
    expect(setIntersect([1, 2n, 'a'], ['a', 2n])).toEqual([2n, 'a']);
  });
});
