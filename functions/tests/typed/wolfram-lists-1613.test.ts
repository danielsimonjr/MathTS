/**
 * Parity tests for issue #1613 (FN-ARR-7): Wolfram Language list-processing
 * and functional primitives (all 76 rows).
 *
 * Pinned numeric and combinatorial fixtures come from SymPy 1.14 / mpmath via
 * `functions/tests/fixtures/wolfram-lists-1613/wolfram-lists-1613-ref.py`.
 */
import { describe, it, expect } from 'vitest';
import ref from '../fixtures/wolfram-lists-1613/wolfram-lists-1613-ref.json' with { type: 'json' };
import {
  alphabeticSort,
  append,
  appendTo,
  blockMap,
  cases,
  catenate,
  characterRange,
  characters,
  composeList,
  coordinateBoundingBoxArray,
  coordinateBoundsArray,
  count,
  countMatches,
  deleteAt,
  deleteCases,
  deleteDuplicatesBy,
  deleteElements,
  elementwise,
  extract,
  findList,
  first,
  firstCase,
  firstPosition,
  flattenAt,
  fold,
  foldList,
  gather,
  gatherBy,
  groupBy,
  exprHead,
  insert,
  isNothing,
  isNumericArray,
  isSplice,
  isThreaded,
  isUpTo,
  last,
  length,
  lengthWhile,
  lexicographicSort,
  list,
  mapApply,
  mapAt,
  mapIndexed,
  mapThread,
  nest,
  nestList,
  nothing,
  numericArray,
  numericalSort,
  partition,
  position,
  positionIndex,
  positionLargest,
  positionSmallest,
  powerRange,
  prepend,
  prependTo,
  range,
  readList,
  reap,
  replacePart,
  reverseSort,
  reverseSortBy,
  riffle,
  scan,
  selectFirst,
  sequenceReplace,
  sequenceSplit,
  sow,
  splice,
  split,
  splitBy,
  subdivide,
  subsequences,
  subsetMap,
  takeDrop,
  takeList,
  takeWhile,
  thread,
  threaded,
  upTo,
  wolframRange,
} from '../../src/index.js';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';

/** Recursively compare nested numeric arrays within a relative/absolute tolerance. */
function expectNestedClose(actual: unknown, expected: unknown, tol = 1e-12): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const aArr = actual as unknown[];
    expect(aArr.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      expectNestedClose(aArr[i], expected[i], tol);
    }
    return;
  }
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    const aNum = actual as number;
    const scale = Math.max(1, Math.abs(expected));
    expect(Math.abs(aNum - expected)).toBeLessThanOrEqual(tol * scale);
    return;
  }
  expect(actual).toEqual(expected);
}

describe('Wolfram list primitives (#1613 / FN-ARR-7)', () => {
  describe('existing mathjs compat exports remain intact', () => {
    it('preserves mathjs range (end-exclusive) and count (total element count)', () => {
      expect(count([1, 2, 3])).toBe(3);
      expect(
        count([
          [1, 2],
          [3, 4],
        ])
      ).toBe(4);
      const r = range(1, 10, 3);
      const arr = Array.isArray(r) ? r : (r as { toArray(): unknown }).toArray();
      expect(arr).toEqual([1, 4, 7]);
      const rInc = range(1, 10, 3, true);
      const arrInc = Array.isArray(rInc) ? rInc : (rInc as { toArray(): unknown }).toArray();
      expect(arrInc).toEqual([1, 4, 7, 10]);
    });
  });

  describe('ranges and coordinate grid builders (Range, Subdivide, PowerRange, CoordinateBoundsArray, CoordinateBoundingBoxArray)', () => {
    it('wolframRange matches SymPy rational fixtures', () => {
      for (const tc of ref.wolframRange) {
        const args = tc.args;
        const actual =
          args.length === 1
            ? wolframRange(args[0])
            : args.length === 2
              ? wolframRange(args[0], args[1])
              : wolframRange(args[0], args[1], args[2]);
        expectNestedClose(actual, tc.expected);
      }
    });

    it('wolframRange rejects invalid types, non-finite inputs, zero step, and huge ranges', () => {
      expect(() => wolframRange(Number.NaN)).toThrow(RangeError);
      expect(() => wolframRange(Number.POSITIVE_INFINITY)).toThrow(RangeError);
      expect(() => wolframRange(1, 10, 0)).toThrow(RangeError);
      expect(() => wolframRange(0, 1e9, 1)).toThrow(RangeError);
      expect(() => Reflect.apply(wolframRange, undefined, ['5'])).toThrow(TypeError);
    });

    it('subdivide matches SymPy rational fixtures and exact endpoints', () => {
      for (const tc of ref.subdivide) {
        const args = tc.args;
        const actual =
          args.length === 1
            ? subdivide(args[0])
            : args.length === 2
              ? subdivide(args[0], args[1])
              : subdivide(args[0], args[1], args[2]);
        expectNestedClose(actual, tc.expected);
      }
      expect(() => subdivide(0)).toThrow(RangeError);
      expect(() => subdivide(-3)).toThrow(RangeError);
      expect(() => subdivide(1.5)).toThrow(RangeError);
      expect(() => subdivide(Number.NaN, 1, 4)).toThrow(RangeError);
      expect(() => subdivide(0, Number.POSITIVE_INFINITY, 4)).toThrow(RangeError);
      expect(() => subdivide(1e9)).toThrow(RangeError);
      expect(() => Reflect.apply(subdivide, undefined, ['4'])).toThrow(TypeError);
    });

    it('powerRange matches SymPy rational fixtures and handles boundary tolerances', () => {
      for (const tc of ref.powerRange) {
        const args = tc.args;
        const actual =
          args.length === 2 ? powerRange(args[0], args[1]) : powerRange(args[0], args[1], args[2]);
        expectNestedClose(actual, tc.expected);
      }
      expect(() => powerRange(0, 10)).toThrow(RangeError);
      expect(() => powerRange(1, 10, 1)).toThrow(RangeError);
      expect(() => powerRange(1, 10, -2)).toThrow(RangeError);
      expect(() => powerRange(1, 10, 0)).toThrow(RangeError);
      expect(() => powerRange(Number.NaN, 10)).toThrow(RangeError);
      expect(() => powerRange(1, Number.POSITIVE_INFINITY)).toThrow(RangeError);
      expect(() => powerRange(1, 1e300, 1 + 1e-8)).toThrow(RangeError);
      expect(() => Reflect.apply(powerRange, undefined, ['1', 10])).toThrow(TypeError);
    });

    it('coordinateBoundsArray and coordinateBoundingBoxArray match SymPy fixtures', () => {
      for (const tc of ref.coordinateBoundsArray) {
        const bounds = tc.bounds as [number, number][];
        const actual =
          tc.step === null
            ? coordinateBoundsArray(bounds)
            : coordinateBoundsArray(bounds, tc.step as number | { into: number }[]);
        expectNestedClose(actual, tc.expected);
      }
      for (const tc of ref.coordinateBoundingBoxArray) {
        const box = tc.box as [number[], number[]];
        const actual =
          tc.step === null
            ? coordinateBoundingBoxArray(box)
            : coordinateBoundingBoxArray(box, tc.step as number[]);
        expectNestedClose(actual, tc.expected);
      }
      expect(() => coordinateBoundsArray([])).toThrow(RangeError);
      expect(() => coordinateBoundsArray([[0, 1]], [1, 2])).toThrow(RangeError);
      expect(() => coordinateBoundsArray([[Number.NaN, 1]])).toThrow(RangeError);
      expect(() =>
        coordinateBoundsArray(
          [
            [0, 1e5],
            [0, 1e5],
          ],
          1
        )
      ).toThrow(RangeError);
      expect(() => coordinateBoundingBoxArray([[0], [1, 2]])).toThrow(RangeError);
      expect(() => Reflect.apply(coordinateBoundsArray, undefined, ['bad'])).toThrow(TypeError);
    });
  });

  describe('functional iteration, folds, and mapping (Fold, FoldList, Nest, NestList, ComposeList, Scan, MapApply, MapIndexed, MapAt, MapThread, Thread, Elementwise, BlockMap, SubsetMap)', () => {
    it('fold and foldList match SymPy Horner polynomial evaluation and 2-arg/3-arg forms', () => {
      const { horner_x, horner_coeffs, horner_fold, horner_foldList } = ref.functional;
      const hornerStep = (acc: number, c: number) => acc * horner_x + c;
      expectNestedClose(fold(hornerStep, horner_coeffs), horner_fold);
      expectNestedClose(foldList(hornerStep, horner_coeffs), horner_foldList);

      expect(fold((a, b) => a + b, 10, [1, 2, 3])).toBe(16);
      expect(fold((a, b) => a + b, 10, [])).toBe(10);
      expect(foldList((a, b) => a + b, 0, [1, 2, 3])).toEqual([0, 1, 3, 6]);
      expect(foldList((a, b) => a + b, 5, [])).toEqual([5]);
      const emptyNums: number[] = [];
      expect(foldList((a, b) => a + b, emptyNums)).toEqual([]);
      expect(fold((a, b, idx) => a + b * idx, 0, [10, 20, 30])).toBe(0 + 20 + 60);

      expect(() => fold((a, b) => a + b, emptyNums)).toThrow(RangeError);
      expect(() => Reflect.apply(fold, undefined, [42, [1]])).toThrow(TypeError);
      expect(() => Reflect.apply(fold, undefined, [(a: number) => a, 0, 'not-array'])).toThrow(
        TypeError
      );
      expect(() =>
        fold(
          () => {
            throw new Error('boom-fold');
          },
          0,
          [1]
        )
      ).toThrow('boom-fold');
    });

    it('nest and nestList match mpmath Newton sqrt(2) and logistic map iterations', () => {
      const newton = (x: number) => (x + 2 / x) / 2;
      const newtonList = nestList(newton, 1, 6);
      expectNestedClose(newtonList, ref.functional.newton_sqrt2_nestList);
      expectNestedClose(nest(newton, 1, 6), ref.functional.newton_sqrt2_exact);

      const logistic = (x: number) => 3.7 * x * (1 - x);
      expectNestedClose(nestList(logistic, 0.4, 5), ref.functional.logistic_nestList);

      expect(nest((x) => x + 1, 7, 0)).toBe(7);
      expect(nestList((x) => x + 1, 7, 0)).toEqual([7]);
      expect(nest((acc, step) => acc + step, 0, 5)).toBe(10);

      expect(() => nest((x) => x, 0, -1)).toThrow(RangeError);
      expect(() => nest((x) => x, 0, 1.5)).toThrow(RangeError);
      expect(() => nest((x) => x, 0, Number.NaN)).toThrow(RangeError);
      expect(() => nest((x) => x, 0, 2 ** 27)).toThrow(RangeError);
      expect(() => nestList((x) => x, 0, 2 ** 27)).toThrow(RangeError);
      expect(() => Reflect.apply(nest, undefined, [123, 0, 1])).toThrow(TypeError);
    });

    it('composeList applies functions cumulatively', () => {
      const fns = [
        (x: number) => x + 1,
        (x: number) => x * x,
        (x: number) => x * 2,
        (x: number) => x - 1,
      ];
      expect(composeList(fns, ref.functional.composeList_x)).toEqual(
        ref.functional.composeList_expected
      );
      expect(composeList([], 42)).toEqual([42]);
      expect(() => Reflect.apply(composeList, undefined, ['bad', 1])).toThrow(TypeError);
      expect(() => Reflect.apply(composeList, undefined, [[123], 1])).toThrow(TypeError);
    });

    it('scan visits elements for side effects and returns undefined', () => {
      const seen: Array<[number, number]> = [];
      const res = scan(
        (v, i) => {
          seen.push([v, i]);
        },
        [10, 20, 30]
      );
      expect(res).toBeUndefined();
      expect(seen).toEqual([
        [10, 0],
        [20, 1],
        [30, 2],
      ]);

      const nestedSeen: number[] = [];
      scan(
        (v) => {
          nestedSeen.push(v as number);
        },
        [
          [1, 2],
          [3, 4],
        ],
        [2]
      );
      expect(nestedSeen).toEqual([1, 2, 3, 4]);
      expect(() => Reflect.apply(scan, undefined, [123, []])).toThrow(TypeError);
    });

    it('mapApply spreads each sublist as arguments', () => {
      expect(
        mapApply(
          (a: number, b: number) => a * 10 + b,
          [
            [1, 2],
            [3, 4],
            [5, 6],
          ]
        )
      ).toEqual([12, 34, 56]);
      expect(mapApply(() => 0, [])).toEqual([]);
      expect(() => Reflect.apply(mapApply, undefined, [(x: number) => x, [1, 2]])).toThrow(
        TypeError
      );
    });

    it('mapIndexed passes 0-based index paths at single and nested levels', () => {
      expect(mapIndexed((v, p) => `${v}@${p.join('.')}`, ['a', 'b', 'c'])).toEqual([
        'a@0',
        'b@1',
        'c@2',
      ]);
      expect(
        mapIndexed(
          (v, p) => [v, p],
          [
            [10, 20],
            [30, 40],
          ],
          [2]
        )
      ).toEqual([
        [
          [10, [0, 0]],
          [20, [0, 1]],
        ],
        [
          [30, [1, 0]],
          [40, [1, 1]],
        ],
      ]);
    });

    it('mapAt applies fn only at specified positions without mutating input', () => {
      const orig = [1, 2, 3, 4];
      expect(mapAt((x) => (x as number) * 10, orig, 1)).toEqual([1, 20, 3, 4]);
      expect(mapAt((x) => (x as number) * 10, orig, -1)).toEqual([1, 2, 3, 40]);
      expect(mapAt((x) => (x as number) * 10, orig, [[0], [2]])).toEqual([10, 2, 30, 4]);
      expect(
        mapAt(
          (x) => (x as number) + 100,
          [
            [1, 2],
            [3, 4],
          ],
          [1, 0]
        )
      ).toEqual([
        [1, 2],
        [103, 4],
      ]);
      expect(mapAt((x) => x, orig, [])).toEqual(orig);
      expect(orig).toEqual([1, 2, 3, 4]);
      expect(() => mapAt((x) => x, orig, 99)).toThrow(RangeError);
    });

    it('thread, mapThread, elementwise, and threaded broadcast cleanly', () => {
      expect(
        thread([
          [1, 2, 3],
          [4, 5, 6],
        ])
      ).toEqual([
        [1, 4],
        [2, 5],
        [3, 6],
      ]);
      expect(thread([[1, 2, 3], 'x'])).toEqual([
        [1, 'x'],
        [2, 'x'],
        [3, 'x'],
      ]);
      expect(thread((a, b) => (a as number) + (b as number), [[1, 2, 3], 10])).toEqual([
        11, 12, 13,
      ]);

      expect(
        mapThread(
          (a, b) => (a as number) + (b as number),
          [
            [1, 2, 3],
            [10, 20, 30],
          ]
        )
      ).toEqual([11, 22, 33]);
      expect(
        mapThread(
          (a, b) => (a as number) + (b as number),
          [
            [
              [1, 2],
              [3, 4],
            ],
            [
              [10, 20],
              [30, 40],
            ],
          ],
          2
        )
      ).toEqual([
        [11, 22],
        [33, 44],
      ]);
      expect(mapThread((a, b) => [a, b], [1, 2], 0)).toEqual([1, 2]);
      expect(() =>
        mapThread(
          (a, b) => [a, b],
          [
            [1, 2],
            [3, 4, 5],
          ]
        )
      ).toThrow(RangeError);

      // Elementwise + Threaded deepest-level broadcasting
      const addEW = elementwise((a, b) => (a as number) + (b as number));
      expect(
        addEW(
          [
            [1, 2],
            [3, 4],
          ],
          threaded([10, 20])
        )
      ).toEqual([
        [11, 22],
        [13, 24],
      ]);
      expect(elementwise((x) => (x as number) * 2, [[1, 2], 3])).toEqual([[2, 4], 6]);
      expect(isThreaded(threaded([1, 2]))).toBe(true);
      expect(() => threaded([1], 0)).toThrow(RangeError);
    });

    it('blockMap supports 1-D moving averages, UpTo, and 2-D matrix blocks', () => {
      const avg = blockMap((b) => b.reduce((s, x) => s + x, 0) / b.length, [1, 2, 3, 4, 5], 3, 1);
      expectNestedClose(avg, ref.functional.blockMap_moving_avg);

      expect(blockMap((b) => b.length, [1, 2, 3, 4, 5], upTo(2))).toEqual([2, 2, 1]);

      const mat = [
        [1, 2, 3, 4],
        [5, 6, 7, 8],
        [9, 10, 11, 12],
        [13, 14, 15, 16],
      ];
      const blockSums = blockMap(
        (blk) =>
          (blk as number[][]).reduce((sum, row) => sum + row.reduce((rSum, x) => rSum + x, 0), 0),
        mat,
        [2, 2]
      );
      expect(blockSums).toEqual(ref.functional.blockMap_2d_sums);
    });

    it('subsetMap transforms selected 1-D and nested subsets in place (non-mutating)', () => {
      const letters = ['a', 'b', 'c', 'd', 'e'];
      expect(subsetMap((xs) => [...xs].reverse(), letters, [0, 4])).toEqual(
        ref.structural.subsetMap_reverse_odd
      );
      expect(letters).toEqual(['a', 'b', 'c', 'd', 'e']);

      const mat = [
        [1, 2],
        [3, 4],
      ];
      expect(
        subsetMap((xs) => xs.map((x) => (x as number) * 10), mat, [
          [0, 0],
          [1, 1],
        ])
      ).toEqual([
        [10, 2],
        [3, 40],
      ]);
      expect(() => subsetMap(() => [1], letters, [0, 1])).toThrow(RangeError);
      expect(() => Reflect.apply(subsetMap, undefined, [() => 'not-array', letters, [0]])).toThrow(
        TypeError
      );
    });
  });

  describe('indexing and structural editing (First, Last, Append, AppendTo, Prepend, PrependTo, Insert, Delete, Extract, ReplacePart, FlattenAt, Catenate, Riffle)', () => {
    it('first, last, append, appendTo, prepend, prependTo work and respect mutability contract', () => {
      expect(first([10, 20, 30])).toBe(10);
      expect(first([], 'fallback')).toBe('fallback');
      expect(first(new Float64Array([3.5, 4.5]))).toBe(3.5);
      expect(() => first([])).toThrow(RangeError);
      expect(() => Reflect.apply(first, undefined, [123])).toThrow(TypeError);

      expect(last([10, 20, 30])).toBe(30);
      expect(last([], 'fallback')).toBe('fallback');
      expect(last(new Int32Array([7, 8, 9]))).toBe(9);
      expect(() => last([])).toThrow(RangeError);

      const base = [1, 2];
      expect(append(base, 3)).toEqual([1, 2, 3]);
      expect(prepend(base, 0)).toEqual([0, 1, 2]);
      expect(base).toEqual([1, 2]);

      const mut = [1, 2];
      expect(appendTo(mut, 3)).toBe(mut);
      expect(prependTo(mut, 0)).toBe(mut);
      expect(mut).toEqual([0, 1, 2, 3]);
    });

    it('insert, deleteAt, extract, replacePart, flattenAt handle negative and multi-position paths', () => {
      expect(insert(['a', 'b', 'c'], 'x', -1)).toEqual(ref.structural.insert_neg1);
      expect(insert(['a', 'b', 'c'], 'x', -2)).toEqual(ref.structural.insert_neg2);
      expect(insert(['a', 'b', 'c', 'd'], 'x', [[0], [2]])).toEqual(['x', 'a', 'b', 'x', 'c', 'd']);
      expect(() => insert(['a'], 'x', 5)).toThrow(RangeError);

      expect(deleteAt(['a', 'b', 'c', 'd'], [[0], [2]])).toEqual(ref.structural.deleteAt_multi);
      expect(deleteAt(['a', 'b', 'c'], -1)).toEqual(['a', 'b']);
      expect(deleteAt(['a', 'b'], [])).toEqual(['a', 'b']);
      expect(() => deleteAt(['a'], 2)).toThrow(RangeError);

      const mat = ref.structural.matrix_3x3;
      const onesPos = position(mat, 1);
      expect(onesPos).toEqual(ref.structural.positions_of_1);
      expect(extract(mat, onesPos)).toEqual([1, 1, 1]);
      expect(extract(mat, onesPos, (v) => (v as number) * 5)).toEqual([5, 5, 5]);
      expect(extract(mat, [2, 0])).toBe(3);
      expect(extract(mat, [])).toEqual([]);
      expect(extract(mat, [[]])).toEqual([mat]);

      expect(replacePart(['a', 'b', 'c', 'd'], 1, 'X')).toEqual(['a', 'X', 'c', 'd']);
      expect(
        replacePart(
          ['a', 'b', 'c', 'd'],
          [
            [0, 'A'],
            [-1, 'D'],
          ]
        )
      ).toEqual(['A', 'b', 'c', 'D']);
      expect(replacePart([1, 2, 3], 1, nothing)).toEqual([1, 3]);
      expect(replacePart([1, 2, 3], 1, splice([20, 21]))).toEqual([1, 20, 21, 3]);
      expect(replacePart(['a', 'b', 'c'], { 0: 'Z' })).toEqual(['Z', 'b', 'c']);
      expect(replacePart(['a', 'b', 'c'], new Map([[2, 'Q']]))).toEqual(['a', 'b', 'Q']);

      expect(
        flattenAt(
          [
            [1, 2],
            [3, 4],
            [5, 6],
          ],
          [[0], [2]]
        )
      ).toEqual(ref.structural.flattenAt_multi);
      expect(flattenAt([[1, 2], [3, [4, 5]], [6]], [1, 1])).toEqual([[1, 2], [3, 4, 5], [6]]);
    });

    it('catenate and riffle match Wolfram conventions', () => {
      expect(catenate([[1, 2], [3], [], [4, 5]])).toEqual([1, 2, 3, 4, 5]);
      expect(catenate([])).toEqual([]);
      expect(() => Reflect.apply(catenate, undefined, [[1, 2]])).toThrow(TypeError);

      expect(riffle([1, 2, 3, 4], 0)).toEqual(ref.combinatorial.riffle_scalar);
      expect(riffle(['a', 'b', 'c', 'd'], ['x', 'y'])).toEqual(
        ref.combinatorial.riffle_cycle_short
      );
      expect(riffle(['a', 'b', 'c'], ['x', 'y', 'z'])).toEqual(
        ref.combinatorial.riffle_cycle_equal
      );
      expect(riffle([1, 2, 3, 4, 5], 0, 3)).toEqual(ref.combinatorial.riffle_interval_3);
      expect(riffle([1, 2, 3], [9, 9], { literal: true })).toEqual([1, [9, 9], 2, [9, 9], 3]);
      expect(riffle([1], 0)).toEqual([1]);
      expect(riffle([], 0)).toEqual([]);
    });
  });

  describe('partitioning, slicing, splitting, and subsequences (Partition, TakeDrop, TakeList, TakeWhile, LengthWhile, Split, SplitBy, Subsequences)', () => {
    it('partition covers fixed, sliding, UpTo, cyclic, padded, and ragged overhang modes', () => {
      expect(partition([1, 2, 3, 4, 5, 6], 2)).toEqual(ref.combinatorial.partition_6_2);
      expect(partition([1, 2, 3, 4, 5], 2)).toEqual(ref.combinatorial.partition_5_2);
      expect(partition([1, 2, 3, 4, 5], 2, 1)).toEqual(ref.combinatorial.partition_5_2_1);
      expect(partition([1, 2, 3, 4, 5], upTo(2))).toEqual(ref.combinatorial.partition_5_upTo2);
      expect(partition([1, 2, 3, 4, 5], 3, 1, { alignment: [2, 2] })).toEqual(
        ref.combinatorial.partition_5_3_1_cyclic
      );
      expect(partition([1, 2, 3, 4, 5], 3, 1, { alignment: [2, 2], padding: 0 })).toEqual(
        ref.combinatorial.partition_5_3_1_pad0
      );
      expect(partition([1, 2, 3, 4, 5], 3, 1, { alignment: [2, 2], padMode: 'none' })).toEqual(
        ref.combinatorial.partition_5_3_1_ragged
      );
      expect(partition([], 2)).toEqual([]);
      expect(() => partition([1, 2], 0)).toThrow(RangeError);
      expect(() => partition([1, 2], 2, 0)).toThrow(RangeError);
    });

    it('takeDrop, takeList, takeWhile, and lengthWhile match Wolfram specs', () => {
      expect(takeDrop([1, 2, 3, 4, 5], 2)).toEqual([
        [1, 2],
        [3, 4, 5],
      ]);
      expect(takeDrop([1, 2, 3, 4, 5], -2)).toEqual([
        [4, 5],
        [1, 2, 3],
      ]);
      expect(takeDrop([1, 2, 3], upTo(10))).toEqual([[1, 2, 3], []]);
      expect(takeDrop([10, 20, 30, 40, 50], [1, 3])).toEqual([
        [20, 30, 40],
        [10, 50],
      ]);
      expect(() => takeDrop([1, 2], 5)).toThrow(RangeError);

      expect(takeList([1, 2, 3, 4, 5, 6], [2, 3, 1])).toEqual([[1, 2], [3, 4, 5], [6]]);
      expect(takeList([1, 2, 3, 4, 5], [2, upTo(10)])).toEqual([
        [1, 2],
        [3, 4, 5],
      ]);
      expect(takeList([1, 2, 3, 4, 5], [2, -2])).toEqual([
        [1, 2],
        [4, 5],
      ]);
      expect(() => takeList([1, 2], [3])).toThrow(RangeError);

      expect(takeWhile([2, 4, 6, 5, 8], (x) => x % 2 === 0)).toEqual([2, 4, 6]);
      expect(lengthWhile([2, 4, 6, 5, 8], (x) => x % 2 === 0)).toBe(3);
      expect(takeWhile([], () => true)).toEqual([]);
      expect(lengthWhile([], () => true)).toBe(0);
    });

    it('split, splitBy, and subsequences cover all forms', () => {
      expect(split([1, 1, 2, 2, 2, 1, 3])).toEqual([[1, 1], [2, 2, 2], [1], [3]]);
      expect(split([1, 2, 5, 6, 10], (a, b) => b - a === 1)).toEqual([[1, 2], [5, 6], [10]]);
      expect(split([])).toEqual([]);

      expect(splitBy([1, 3, 2, 4, 5], (x) => x % 2)).toEqual([[1, 3], [2, 4], [5]]);
      expect(splitBy(['aa', 'ab', 'ba', 'bb', 'bc'], [(s) => s[0], (s) => s[1] === 'b'])).toEqual([
        [['aa'], ['ab']],
        [['ba'], ['bb'], ['bc']],
      ]);

      expect(subsequences(['a', 'b', 'c'])).toEqual(ref.combinatorial.subsequences_abc);
      expect(subsequences(['a', 'b', 'c', 'd'], [2])).toEqual(
        ref.combinatorial.subsequences_1234_len2
      );
      expect(subsequences([1, 2, 3], [1, 2])).toEqual([[1], [2], [3], [1, 2], [2, 3]]);
      expect(subsequences([1, 2, 3], upTo(1))).toEqual([[], [1], [2], [3]]);
      expect(subsequences([1, 2, 3], [1, 3, 2])).toEqual([[1], [2], [3], [1, 2, 3]]);
    });
  });

  describe('grouping, deduplication, and sequence patterns (Gather, GatherBy, GroupBy, DeleteDuplicatesBy, DeleteElements, SequenceReplace, SequenceSplit)', () => {
    it('gather, gatherBy, groupBy, deleteDuplicatesBy, and deleteElements match Wolfram semantics', () => {
      expect(gather([1, 2, 1, 3, 2, 1])).toEqual([[1, 1, 1], [2, 2], [3]]);
      expect(gather([1, -1, 2, -2, 3], (a, b) => Math.abs(a) === Math.abs(b))).toEqual([
        [1, -1],
        [2, -2],
        [3],
      ]);

      expect(gatherBy([1, 2, 3, 4, 5], (x) => x % 2)).toEqual([
        [1, 3, 5],
        [2, 4],
      ]);
      expect(gatherBy(['a1', 'b1', 'a2', 'b2'], [(s) => s[0], (s) => s[1]])).toEqual([
        [['a1'], ['a2']],
        [['b1'], ['b2']],
      ]);

      const grouped = groupBy([1, 2, 3, 4, 5], (x) => (x % 2 === 0 ? 'even' : 'odd'));
      expect(Array.from(grouped.entries())).toEqual([
        ['odd', [1, 3, 5]],
        ['even', [2, 4]],
      ]);
      const reduced = groupBy(
        [1, 2, 3, 4, 5],
        (x) => x % 2,
        (grp) => grp.reduce((a, b) => a + b, 0)
      );
      expect(Array.from(reduced.entries())).toEqual([
        [1, 9],
        [0, 6],
      ]);

      expect(deleteDuplicatesBy([1, -1, 2, -2, 3, 1], Math.abs)).toEqual([1, 2, 3]);

      expect(deleteElements(['a', 'b', 'a', 'c', 'b', 'a'], ['a', 'b'])).toEqual(['c']);
      expect(deleteElements(['a', 'b', 'a', 'c', 'a'], ['a'], 2)).toEqual(['b', 'c', 'a']);
      expect(deleteElements(['a', 'b', 'a', 'c', 'a'], ['a'], -1)).toEqual(['a', 'b', 'a', 'c']);
      expect(
        deleteElements(
          ['a', 'b', 'a', 'c', 'a'],
          new Map([
            ['a', 1],
            ['c', 1],
          ])
        )
      ).toEqual(['b', 'a', 'a']);
    });

    it('sequenceReplace and sequenceSplit handle values, predicates, Nothing, and Splice', () => {
      expect(sequenceReplace([1, 2, 3, 2, 3, 4], [2, 3], 99)).toEqual([1, 99, 99, 4]);
      expect(sequenceReplace([1, 2, 3, 2, 3, 4], [2, 3], 99, 1)).toEqual([1, 99, 2, 3, 4]);
      expect(
        sequenceReplace(
          [1, 2, 3, 4, 5],
          [[[(x: number) => x % 2 === 0, (x: number) => x % 2 === 1], (m) => m[0] + m[1]]]
        )
      ).toEqual([1, 5, 9]);
      expect(sequenceReplace([1, 0, 0, 2, 0, 0, 3], [0, 0], nothing)).toEqual([1, 2, 3]);
      expect(sequenceReplace([1, 2, 3], [2], splice([20, 21]))).toEqual([1, 20, 21, 3]);
      expect(() => sequenceReplace([1, 2], [], 0)).toThrow(RangeError);

      expect(sequenceSplit([0, 0, 1, 2, 0, 0, 3, 0, 0], [0, 0])).toEqual([[1, 2], [3]]);
      expect(sequenceSplit([1, 0, 2, 0, 3, 0, 4], [0], 2)).toEqual([[1], [2, 0, 3, 0, 4]]);
      expect(sequenceSplit([1, -1, 2, -5, 3], [(x) => x < 0])).toEqual([[1], [2], [3]]);
      expect(() => sequenceSplit([1, 2], [])).toThrow(RangeError);
    });
  });

  describe('matching, searching, positions, and selection (Count, Cases, DeleteCases, FirstCase, Position, FirstPosition, PositionIndex, PositionLargest, PositionSmallest, SelectFirst)', () => {
    it('countMatches, cases, deleteCases, firstCase, position, firstPosition cover levels and limits', () => {
      const mat = ref.structural.matrix_3x3;
      expect(countMatches(mat, 0, 'all')).toBe(ref.structural.count_of_0);
      expect(countMatches([1, 2, 3, 4, 5], (x) => x > 2)).toBe(3);
      expect(countMatches(['cat', 'car', 'dog'], /^ca/)).toBe(2);

      expect(cases([1, -2, 3, -4, 5], (x) => x > 0)).toEqual([1, 3, 5]);
      expect(cases([1, -2, 3, -4, 5], (x) => x > 0, 1, 2)).toEqual([1, 3]);
      expect(cases(mat, (x) => typeof x === 'number' && x > 1, [2])).toEqual([2, 3]);

      expect(deleteCases([1, 0, 2, 0, 3], 0)).toEqual([1, 2, 3]);
      expect(deleteCases([1, 0, 2, 0, 3], 0, 1, 1)).toEqual([1, 2, 0, 3]);
      expect(
        deleteCases(
          [
            [1, 0],
            [0, 2],
          ],
          0,
          [2]
        )
      ).toEqual([[1], [2]]);

      expect(firstCase([1, 3, 4, 6], (x) => x % 2 === 0)).toBe(4);
      expect(firstCase([1, 3, 5], (x) => x % 2 === 0, -1)).toBe(-1);

      expect(position(mat, 0)).toEqual(ref.structural.positions_of_0);
      expect(position([1, 2, 1, 3, 1], 1, 1, 2)).toEqual([[0], [2]]);
      expect(firstPosition(mat, 3)).toEqual([2, 0]);
      expect(firstPosition(mat, 99, null)).toBeNull();
    });

    it('positionIndex, positionLargest, positionSmallest, and selectFirst cover ties and NaN guards', () => {
      const idx = positionIndex(['a', 'b', 'a', 'c', 'b', 'a']);
      expect(Array.from(idx.entries())).toEqual([
        ['a', [0, 2, 5]],
        ['b', [1, 4]],
        ['c', [3]],
      ]);

      expect(positionLargest([3, 1, 5, 2, 5])).toEqual([2, 4]);
      expect(positionLargest([3, 1, 5, 2, 5], 3)).toEqual([2, 4, 0]);
      expect(positionLargest([3, 1], upTo(5))).toEqual([0, 1]);
      expect(positionLargest([])).toEqual([]);
      expect(() => positionLargest([1, Number.NaN, 2])).toThrow(RangeError);
      expect(() => positionLargest([1, 2], 5)).toThrow(RangeError);

      expect(positionSmallest([3, 1, 5, 1, 2])).toEqual([1, 3]);
      expect(positionSmallest([3, 1, 5, 1, 2], 3)).toEqual([1, 3, 4]);
      expect(positionSmallest([3, 1], upTo(5))).toEqual([1, 0]);
      expect(positionSmallest([])).toEqual([]);
      expect(() => positionSmallest([Number.NaN])).toThrow(RangeError);

      expect(selectFirst([1, 4, 6, 9], (x) => x > 5)).toBe(6);
      expect(selectFirst([1, 2], (x) => x > 5, 'missing')).toBe('missing');
    });
  });

  describe('sorting, strings, and in-memory text I/O (ReverseSort, ReverseSortBy, NumericalSort, AlphabeticSort, LexicographicSort, Characters, CharacterRange, FindList, ReadList)', () => {
    it('sorting primitives match Wolfram & Python fixtures', () => {
      expect(reverseSort([3, 1, 4, 1, 5, 9, 2, 6])).toEqual(ref.sorting.reverseSort_nums);
      expect(reverseSortBy(['a', 'ccc', 'bb', 'dd'], (s) => s.length)).toEqual([
        'ccc',
        'bb',
        'dd',
        'a',
      ]);
      expect(numericalSort(ref.sorting.numericalStrings_input)).toEqual(
        ref.sorting.numericalStrings_expected
      );
      expect(numericalSort([new Fraction(1, 2), new BigNumber(0.25), 1, -2])).toEqual([
        -2,
        new BigNumber(0.25),
        new Fraction(1, 2),
        1,
      ]);
      expect(alphabeticSort(['b', 'a', 'B', 'A', 'c'])).toEqual(['a', 'A', 'b', 'B', 'c']);
      expect(() => Reflect.apply(alphabeticSort, undefined, [[1, 2]])).toThrow(TypeError);
      expect(lexicographicSort(ref.sorting.lexicographic_input)).toEqual(
        ref.sorting.lexicographic_expected
      );
    });

    it('characters, characterRange, findList, and readList work purely in-memory', () => {
      expect(characters('abc')).toEqual(['a', 'b', 'c']);
      expect(characters('a🚀b')).toEqual(['a', '🚀', 'b']);
      expect(characters('')).toEqual([]);
      expect(() => Reflect.apply(characters, undefined, [123])).toThrow(TypeError);

      expect(characterRange('a', 'f')).toEqual(ref.sorting.characterRange_a_f);
      expect(characterRange(65, 70)).toEqual(ref.sorting.characterRange_65_70);
      expect(characterRange('z', 'a')).toEqual([]);
      expect(() => characterRange('ab', 'z')).toThrow(RangeError);
      expect(() => characterRange(-1, 10)).toThrow(RangeError);

      const text = 'alpha 10\nbeta 20\nALPHA 30\ngamma 40\n';
      expect(findList(text, 'alpha')).toEqual(['alpha 10']);
      expect(findList(text, 'alpha', undefined, { ignoreCase: true })).toEqual([
        'alpha 10',
        'ALPHA 30',
      ]);
      expect(findList(text, ['beta', 'gamma'], 1)).toEqual(['beta 20']);
      expect(findList(text, /^gamma/)).toEqual(['gamma 40']);

      expect(readList('1 2.5 -3 1.5*^2')).toEqual([1, 2.5, -3, 150]);
      expect(readList('10 20 30', 'Integer', 2)).toEqual([10, 20]);
      expect(readList('foo bar baz', 'Word')).toEqual(['foo', 'bar', 'baz']);
      expect(readList('line1\nline2\n', 'String')).toEqual(['line1', 'line2']);
      expect(readList('ab', 'Character')).toEqual(['a', 'b']);
      expect(readList('AB', 'Byte')).toEqual([65, 66]);
      expect(readList('x 1.5 y 2.5', ['Word', 'Number'])).toEqual([
        ['x', 1.5],
        ['y', 2.5],
      ]);
      expect(() => readList('notanumber', 'Number')).toThrow(RangeError);
      expect(() => readList('1.5', 'Integer')).toThrow(RangeError);
    });
  });

  describe('special tokens, Head, Length, Reap/Sow, and NumericArray (List, Nothing, Splice, UpTo, Head, Length, Reap, Sow, NumericArray)', () => {
    it('list elides nothing and expands splice inline', () => {
      expect(isNothing(nothing)).toBe(true);
      expect(isSplice(splice([1, 2]))).toBe(true);
      expect(isUpTo(upTo(3))).toBe(true);
      expect(list(1, nothing, splice([2, nothing, 3]), 4)).toEqual([1, 2, 3, 4]);
      expect(list()).toEqual([]);
      expect(() => upTo(-1)).toThrow(RangeError);
      expect(() => upTo(Number.NaN)).toThrow(RangeError);
      expect(upTo(Number.POSITIVE_INFINITY).count).toBe(Number.POSITIVE_INFINITY);
    });

    it('exprHead and length inspect Wolfram-style types and top-level lengths', () => {
      expect(exprHead([1, 2])).toBe('List');
      expect(exprHead(3)).toBe('Integer');
      expect(exprHead(3.5)).toBe('Real');
      expect(exprHead(Number.POSITIVE_INFINITY)).toBe('DirectedInfinity');
      expect(exprHead(Number.NaN)).toBe('Indeterminate');
      expect(exprHead('hi')).toBe('String');
      expect(exprHead(true)).toBe('Boolean');
      expect(exprHead(nothing)).toBe('Nothing');
      expect(exprHead(upTo(2))).toBe('UpTo');
      expect(exprHead(splice([1]))).toBe('Splice');
      expect(exprHead(threaded([1]))).toBe('Threaded');
      expect(exprHead(new Complex(1, 2))).toBe('Complex');
      expect(exprHead(new Fraction(1, 3))).toBe('Rational');
      expect(exprHead(new BigNumber(5))).toBe('BigNumber');
      expect(exprHead({ a: 1 })).toBe('Association');
      expect(exprHead(null)).toBe('Null');

      expect(length([1, 2, 3])).toBe(3);
      expect(
        length([
          [1, 2],
          [3, 4],
        ])
      ).toBe(2);
      expect(length(new Float64Array(4))).toBe(4);
      expect(length(42)).toBe(0);
      expect(length('hello')).toBe(0);
      expect(length(Number.NaN)).toBe(0);
      expect(length({ a: 1, b: 2 })).toBe(2);
      expect(() => length(null)).toThrow(TypeError);
    });

    it('reap and sow support untagged, tagged, multi-tag, combiner, nested scopes, and exception cleanup', () => {
      expect(sow(42)).toBe(42);
      expect(sow(Number.NaN)).toBeNaN();

      expect(
        reap(() => {
          sow(1);
          sow(2);
          return 'done';
        })
      ).toEqual(['done', [[1, 2]]]);

      expect(
        reap(() => {
          sow(1, 'a');
          sow(2, 'b');
          sow(3, ['a', 'c']);
          return 0;
        })
      ).toEqual([0, [[1, 3], [2], [3]]]);

      expect(
        reap(() => {
          sow(1, 'a');
          sow(2, 'b');
          sow(3, 'a');
          return 'ok';
        }, 'a')
      ).toEqual(['ok', [[1, 3]]]);

      expect(
        reap(() => {
          sow(1, 'a');
          sow(2, 'b');
          return 'ok';
        }, ['b', 'a'])
      ).toEqual(['ok', [[[2]], [[1]]]]);

      expect(
        reap(
          () => {
            sow(1, 'a');
            sow(2, 'b');
            sow(3, 'a');
            return 'sum';
          },
          undefined,
          (tag, vals) => [tag, (vals as number[]).reduce((x, y) => x + y, 0)]
        )
      ).toEqual([
        'sum',
        [
          ['a', 4],
          ['b', 2],
        ],
      ]);

      // Nested scopes stay isolated
      const outer = reap(() => {
        sow('outer-1');
        const inner = reap(() => {
          sow('inner-1');
          return 'in';
        });
        sow('outer-2');
        return inner;
      });
      expect(outer).toEqual([['in', [['inner-1']]], [['outer-1', 'outer-2']]]);

      // Exception inside reap cleans up stack cleanly
      expect(() =>
        reap(() => {
          sow('leaked');
          throw new Error('inner-fail');
        })
      ).toThrow('inner-fail');
      expect(reap(() => sow('clean'))).toEqual(['clean', [['clean']]]);
    });

    it('numericArray packs Wolfram and NumPy types with shape, methods, and bounds checks', () => {
      const f64 = numericArray([
        [1, 2],
        [3, 4],
      ]);
      expect(isNumericArray(f64)).toBe(true);
      expect(exprHead(f64)).toBe('NumericArray');
      expect(length(f64)).toBe(2);
      expect(f64.type).toBe('Real64');
      expect(f64.shape).toEqual([2, 2]);
      expect(f64.data).toBeInstanceOf(Float64Array);
      expect(f64.toArray()).toEqual([
        [1, 2],
        [3, 4],
      ]);

      const u8 = numericArray([0, 128, 255], 'UnsignedInteger8');
      expect(u8.data).toBeInstanceOf(Uint8Array);
      expect(u8.toArray()).toEqual([0, 128, 255]);

      const clipped = numericArray([-10, 12.7, 300], 'uint8', 'ClipAndRound');
      expect(clipped.toArray()).toEqual([0, 13, 255]);

      const i64 = numericArray([1, 2n, -3], 'Integer64');
      expect(i64.data).toBeInstanceOf(BigInt64Array);
      expect(i64.toArray()).toEqual([1n, 2n, -3n]);

      expect(() => numericArray([300], 'UnsignedInteger8')).toThrow(RangeError);
      expect(() => numericArray([1.5], 'Integer32')).toThrow(RangeError);
      expect(() => numericArray([Number.NaN], 'Integer32')).toThrow(RangeError);
      expect(() => numericArray([[1, 2], [3]])).toThrow(RangeError);
      expect(() => Reflect.apply(numericArray, undefined, [123])).toThrow(TypeError);
    });
  });
});
