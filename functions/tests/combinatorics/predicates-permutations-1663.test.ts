/**
 * Parity tests for issue #1663 — P0 & P1/P2 list predicates, duplicate removal,
 * ordering, exact zero, MATLAB combinationTable, permutations, and discrete distances.
 *
 * Also pins non-regression of existing mathjs-compatible exports:
 * `combinations`, `combinationsWithRep`, `permutations`, `setDistinct`, `setDisjoint`, `isZero`.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import {
  // Existing mathjs exports (must remain unaltered)
  combinations,
  combinationsWithRep,
  permutations,
  setDistinct,
  setDisjoint,
  isZero,
  bellNumbers,
  stirlingS2,
  catalan,
  composition,
  // New issue #1663 exports — Group A
  deleteDuplicates,
  deleteAdjacentDuplicates,
  ordering,
  possibleZeroQ,
  isZeroExact,
  allTrue,
  anyTrue,
  noneTrue,
  allMatch,
  anyMatch,
  containsAll,
  containsAny,
  containsExactly,
  containsNone,
  containsOnly,
  disjointQ,
  intersectingQ,
  duplicateFreeQ,
  freeQ,
  combinationTable,
  // New issue #1663 exports — Group B
  cycles,
  permutationCycles,
  inversePermutation,
  permute,
  signature,
  findPermutation,
  hammingDistance,
  matchingDissimilarity,
} from '../../src/index.js';

interface SymPyRef {
  permutations: Array<{
    array: number[];
    cycles: number[][];
    inverse: number[];
    signature: number;
  }>;
  hamming: Array<{
    u: number[];
    v: number[];
    distance: number;
    dissimilarity: number;
  }>;
}

const oracle: SymPyRef = JSON.parse(
  readFileSync(new URL('./combinatorics-1663-sympy-ref.json', import.meta.url), 'utf8')
);

describe('issue #1663 — existing mathjs exports unchanged', () => {
  it('preserves mathjs combinatorics and set/zero semantics', () => {
    expect(combinations(5, 2)).toBe(10);
    expect(combinationsWithRep(3, 2)).toBe(6);
    expect(permutations(3, 2)).toBe(6);
    expect(bellNumbers(5)).toBe(52);
    expect(stirlingS2(5, 3)).toBe(25);
    expect(catalan(4)).toBe(14);
    expect(composition(5, 3)).toBe(6);
    expect(setDistinct([3, 1, 3, 2])).toEqual([1, 2, 3]);
    expect(setDisjoint([1, 2], [3])).toBe(true);
    expect(isZero(1e-20)).toBe(true);
  });
});

describe('issue #1663 — P0 functions (DeleteDuplicates, Ordering, PossibleZeroQ)', () => {
  it('deleteDuplicates preserves first-occurrence order, structural equality, and custom tests', () => {
    expect(deleteDuplicates([3, 1, 3, 2, 1])).toEqual([3, 1, 2]);
    expect(deleteDuplicates([])).toEqual([]);
    expect(deleteDuplicates([NaN, 1, NaN, -0, +0])).toEqual([NaN, 1, -0]);
    expect(
      deleteDuplicates([
        [1, 2],
        [3, 4],
        [1, 2],
      ])
    ).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(deleteDuplicates([1, 2, 3, 4, 5], (a, b) => a % 2 === b % 2)).toEqual([1, 2]);
    expect(deleteDuplicates(new Float64Array([3, 1, 3, 2]))).toEqual([3, 1, 2]);
    expect(() => deleteDuplicates(123 as never)).toThrow(TypeError);
    expect(() => deleteDuplicates([1, 2], 'notfn' as never)).toThrow(TypeError);
  });

  it('deleteAdjacentDuplicates collapses consecutive runs only', () => {
    expect(deleteAdjacentDuplicates([1, 1, 2, 2, 2, 1, 3, 3])).toEqual([1, 2, 1, 3]);
    expect(deleteAdjacentDuplicates([])).toEqual([]);
    expect(
      deleteAdjacentDuplicates(['a', 'A', 'b'], (x, y) => x.toLowerCase() === y.toLowerCase())
    ).toEqual(['a', 'b']);
    expect(() => deleteAdjacentDuplicates(null as never)).toThrow(TypeError);
  });

  it('ordering returns 0-based argsort indices with stable ties and signed n', () => {
    expect(ordering([3, 1, 2])).toEqual([1, 2, 0]);
    expect(ordering([2, 1, 2, 1])).toEqual([1, 3, 0, 2]);
    expect(ordering([30, 10, 40, 20], 2)).toEqual([1, 3]);
    expect(ordering([30, 10, 40, 20], -2)).toEqual([0, 2]);
    expect(ordering([30, 10, 40, 20], 0)).toEqual([]);
    expect(ordering([])).toEqual([]);
    expect(ordering([NaN, Infinity, -Infinity, 0])).toEqual([2, 3, 1, 0]);
    expect(ordering(['b', 'a', 'c'])).toEqual([1, 0, 2]);
    expect(ordering([new Fraction(2, 3), new Fraction(1, 2), new Fraction(5, 6)])).toEqual([
      1, 0, 2,
    ]);
    expect(ordering([new BigNumber('10'), new BigNumber('2'), new BigNumber('5')])).toEqual([
      1, 2, 0,
    ]);
    expect(() => ordering([1, 2], 1.5)).toThrow(RangeError);
    expect(() => ordering([1, 2], NaN)).toThrow(RangeError);
    expect(() => ordering('abc' as never)).toThrow(TypeError);
  });

  it('possibleZeroQ / isZeroExact enforces exact zero by default (unlike tolerance-based isZero)', () => {
    expect(isZeroExact).toBe(possibleZeroQ);
    expect(possibleZeroQ(0)).toBe(true);
    expect(possibleZeroQ(-0)).toBe(true);
    expect(possibleZeroQ(1e-20)).toBe(false);
    expect(possibleZeroQ(1e-20, { tolerance: 1e-12 })).toBe(true);
    expect(possibleZeroQ(0n)).toBe(true);
    expect(possibleZeroQ(1n)).toBe(false);
    expect(possibleZeroQ(new Fraction(0, 5))).toBe(true);
    expect(possibleZeroQ(new Fraction(1, 1000000))).toBe(false);
    expect(possibleZeroQ(new BigNumber(0))).toBe(true);
    expect(possibleZeroQ(new BigNumber('1e-50'))).toBe(false);
    expect(possibleZeroQ(new Complex(0, 0))).toBe(true);
    expect(possibleZeroQ(new Complex(0, 1e-20))).toBe(false);
    expect(possibleZeroQ('1/2 + 1/3 - 5/6')).toBe(true);
    expect(possibleZeroQ('10^-20')).toBe(false);
    expect(possibleZeroQ('(2^10 - 1024) / 7')).toBe(true);
    expect(possibleZeroQ(NaN)).toBe(false);
    expect(possibleZeroQ(Infinity)).toBe(false);
    expect(possibleZeroQ(-Infinity)).toBe(false);
    expect(() => possibleZeroQ(0, { tolerance: -1 })).toThrow(RangeError);
    expect(() => possibleZeroQ(0, { tolerance: NaN })).toThrow(RangeError);
    expect(() => possibleZeroQ({} as never)).toThrow(TypeError);
  });
});

describe('issue #1663 — List predicates, set containment, and combinationTable', () => {
  it('allTrue / anyTrue / noneTrue', () => {
    expect(allTrue([2, 4, 6], (x) => x % 2 === 0)).toBe(true);
    expect(allTrue([2, 3, 6], (x) => x % 2 === 0)).toBe(false);
    expect(allTrue([], () => false)).toBe(true);
    expect(anyTrue([1, 3, 4], (x) => x % 2 === 0)).toBe(true);
    expect(anyTrue([1, 3, 5], (x) => x % 2 === 0)).toBe(false);
    expect(anyTrue([], () => true)).toBe(false);
    expect(noneTrue([1, 3, 5], (x) => x % 2 === 0)).toBe(true);
    expect(noneTrue([1, 2, 5], (x) => x % 2 === 0)).toBe(false);
    expect(noneTrue([], () => true)).toBe(true);
    expect(() => allTrue([1], 5 as never)).toThrow(TypeError);
    expect(() => anyTrue(null as never, () => true)).toThrow(TypeError);
    expect(() => noneTrue([1], null as never)).toThrow(TypeError);
  });

  it('allMatch / anyMatch support predicate, RegExp, and literal patterns', () => {
    expect(allMatch(['cat', 'car'], /^ca/)).toBe(true);
    expect(allMatch(['cat', 'dog'], /^ca/)).toBe(false);
    expect(anyMatch(['cat', 'dog'], /^d/)).toBe(true);
    expect(
      allMatch(
        [
          [1, 2],
          [1, 2],
        ],
        [1, 2]
      )
    ).toBe(true);
    expect(anyMatch([1, 2, NaN], NaN)).toBe(true);
    expect(allMatch([2, 4], (x) => x > 0)).toBe(true);
  });

  it('containsAll / containsAny / containsExactly / containsNone / containsOnly', () => {
    expect(containsAll([1, 2, 3], [3, 1])).toBe(true);
    expect(containsAll([1, 2], [1, 3])).toBe(false);
    expect(containsAny([1, 2], [2, 3])).toBe(true);
    expect(containsAny([1, 2], [3, 4])).toBe(false);
    expect(containsExactly([1, 2, 1], [2, 1, 2])).toBe(true);
    expect(containsExactly([1, 2], [1, 2, 3])).toBe(false);
    expect(containsNone([1, 2], [3, 4])).toBe(true);
    expect(containsNone([1, 2], [2, 4])).toBe(false);
    expect(containsOnly([1, 2, 1], [1, 2, 3])).toBe(true);
    expect(containsOnly([1, 4], [1, 2, 3])).toBe(false);
    expect(containsAll(['A', 'B'], ['a'], (x, y) => x.toLowerCase() === y.toLowerCase())).toBe(
      true
    );
  });

  it('disjointQ / intersectingQ / duplicateFreeQ / freeQ', () => {
    expect(disjointQ([1, 2], [3, 4], [5, 6])).toBe(true);
    expect(disjointQ([1, 1], [2, 2])).toBe(true);
    expect(disjointQ([1, 2], [3, 4], [4, 5])).toBe(false);
    expect(intersectingQ([1, 2], [3, 4], [4, 5])).toBe(true);
    expect(intersectingQ([1, 2], [3, 4])).toBe(false);
    expect(intersectingQ([1, 2])).toBe(false);
    expect(disjointQ([1, 2])).toBe(true);
    expect(() => disjointQ()).toThrow(TypeError);
    expect(() => intersectingQ()).toThrow(TypeError);

    expect(duplicateFreeQ([1, 2, 3])).toBe(true);
    expect(duplicateFreeQ([1, 2, 1])).toBe(false);
    expect(
      duplicateFreeQ([
        [1, 2],
        [1, 2],
      ])
    ).toBe(false);
    expect(duplicateFreeQ([])).toBe(true);

    expect(freeQ([1, [2, { a: 3 }]], 4)).toBe(true);
    expect(freeQ([1, [2, { a: 3 }]], 3)).toBe(false);
    expect(freeQ([1, [2, [3]]], 3, { maxDepth: 1 })).toBe(true);
    expect(freeQ([1, 'hello'], /^he/)).toBe(false);
    // Circular reference safety
    const circ: unknown[] = [1];
    circ.push(circ);
    expect(freeQ(circ, 99)).toBe(true);
    expect(() => freeQ([1], 1, { maxDepth: -1 })).toThrow(RangeError);
  });

  it('combinationTable returns MATLAB-ordered Cartesian product rows', () => {
    expect(combinationTable([1, 2], [3, 4])).toEqual([
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
    ]);
    expect(combinationTable([1, 2], ['a', 'b'], [true])).toEqual([
      [1, 'a', true],
      [1, 'b', true],
      [2, 'a', true],
      [2, 'b', true],
    ]);
    expect(combinationTable([1, 2], [])).toEqual([]);
    expect(combinationTable()).toEqual([[]]);
    expect(() => combinationTable(5 as never)).toThrow(TypeError);
  });
});

describe('issue #1663 — Permutations & discrete distances (SymPy 1.14 / SciPy 1.18 oracle)', () => {
  it('matches SymPy Permutation cyclic_form, inverse, and signature', () => {
    for (const tc of oracle.permutations) {
      const cyc = permutationCycles(tc.array);
      expect(cyc).toEqual({ type: 'Cycles', cycles: tc.cycles });
      expect(inversePermutation(tc.array)).toEqual(tc.inverse);
      expect(inversePermutation(cyc)).toEqual(permutationCycles(tc.inverse));
      expect(signature(tc.array)).toBe(tc.signature);
      expect(signature(cyc)).toBe(tc.signature);
    }
  });

  it('cycles normalizes rotation, sorting, and drops fixed points', () => {
    expect(cycles([[2, 0, 1], [5], [], [4, 3]])).toEqual({
      type: 'Cycles',
      cycles: [
        [0, 1, 2],
        [3, 4],
      ],
    });
    expect(() =>
      cycles([
        [0, 1],
        [1, 2],
      ])
    ).toThrow(RangeError);
    expect(() => cycles([[-1, 0]])).toThrow(RangeError);
    expect(() => cycles('bad' as never)).toThrow(TypeError);
  });

  it('permute and findPermutation satisfy Wolfram action and round-trip laws', () => {
    const c = cycles([[0, 1, 2]]);
    expect(permute(['a', 'b', 'c'], c)).toEqual(['c', 'a', 'b']);
    expect(permute(['a', 'b', 'c', 'd'], c)).toEqual(['c', 'a', 'b', 'd']);

    const p1 = findPermutation([3, 1, 2]);
    expect(permute([3, 1, 2], p1)).toEqual([1, 2, 3]);

    const p2 = findPermutation(['a', 'b', 'c', 'd'], ['d', 'a', 'c', 'b']);
    expect(permute(['a', 'b', 'c', 'd'], p2)).toEqual(['d', 'a', 'c', 'b']);

    // Duplicate elements give signature 0
    expect(signature([1, 2, 1])).toBe(0);
    expect(signature([])).toBe(1);

    expect(() => findPermutation([1, 2], [1, 3])).toThrow(RangeError);
    expect(() => permute([1, 2], [0, 1, 2])).toThrow(RangeError);
  });

  it('hammingDistance and matchingDissimilarity match SciPy hamming oracle', () => {
    for (const tc of oracle.hamming) {
      expect(hammingDistance(tc.u, tc.v)).toBe(tc.distance);
      expect(matchingDissimilarity(tc.u, tc.v)).toBeCloseTo(tc.dissimilarity, 12);
    }
    expect(hammingDistance('karolin', 'kathrin')).toBe(3);
    expect(matchingDissimilarity('abcd', 'abef')).toBe(0.5);
    expect(hammingDistance('', '')).toBe(0);
    expect(Number.isNaN(matchingDissimilarity([], []))).toBe(true);
    expect(() => hammingDistance([1, 2], [1])).toThrow(RangeError);
    expect(() => hammingDistance('ab', [1, 2] as never)).toThrow(TypeError);
  });
});
