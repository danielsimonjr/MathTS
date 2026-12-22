import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  all,
  any,
  choose,
  find,
  findSubscripts,
  nonzero,
  select,
  where,
} from '../../../src/index.js';
import { callRaw, decodeOracle, expectDeepMatch, loadOracleFixture } from './test-helpers.js';

const ref = loadOracleFixture();

describe('Issue #1608: Boolean reductions (all, any)', () => {
  const m23 = [
    [1, 2, 0],
    [4, 0, 6],
  ];
  const a3 = [
    [
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0],
      [1, 1],
    ],
  ];
  const empty2x0: number[][] = [[], []];

  it('pins NumPy 2.5.5 oracle fixture version', () => {
    expect(ref.versions.numpy).toBe('2.5.5');
    expect(ref.versions.scipy).toBe('1.18.1');
    expect(ref.versions.sympy).toBe('1.14.0');
  });

  it('matches NumPy 2.5.5 all() across scalars, axes, keepdims, empty, NaN, and Complex', () => {
    const r = ref.all;
    expect(all(0)).toBe(decodeOracle(r.scalar_0));
    expect(all(5)).toBe(decodeOracle(r.scalar_5));
    expect(all(NaN)).toBe(decodeOracle(r.scalar_nan));
    expect(all([])).toBe(decodeOracle(r.empty_1d));
    expect(all(empty2x0, 0)).toEqual(decodeOracle(r.empty_2x0_axis0));
    expect(all(empty2x0, 1)).toEqual(decodeOracle(r.empty_2x0_axis1));
    expect(all(empty2x0, 1, { keepdims: true })).toEqual(decodeOracle(r.empty_2x0_axis1_kd));
    expect(all(m23)).toBe(decodeOracle(r.m23_all));
    expect(all(m23, 0)).toEqual(decodeOracle(r.m23_axis0));
    expect(all(m23, 1)).toEqual(decodeOracle(r.m23_axis1));
    expect(all(m23, -1)).toEqual(decodeOracle(r.m23_axis_neg1));
    expect(all(m23, 0, { keepdims: true })).toEqual(decodeOracle(r.m23_axis0_kd));
    expect(all(m23, { axis: 0, keepdims: true })).toEqual(decodeOracle(r.m23_axis0_kd));
    expect(all(a3, [0, 2])).toEqual(decodeOracle(r.a3_axis_0_2));
    expect(all(a3, [0, 2], { keepdims: true })).toEqual(decodeOracle(r.a3_axis_0_2_kd));
    expect(all(a3, [])).toEqual(decodeOracle(r.a3_axis_empty_tuple));
    expect(all(a3, null, { keepdims: true })).toEqual(decodeOracle(r.a3_all_kd));
    expect(all([1, NaN, -3])).toBe(decodeOracle(r.with_nan));
    expect(all([0, NaN])).toBe(decodeOracle(r.with_zero_nan));
    expect(all([new Complex(0, 1), new Complex(2, 0)])).toBe(decodeOracle(r.complex_nonzero));
    expect(all([new Complex(0, 0), new Complex(2, 0)])).toBe(decodeOracle(r.complex_zero));
  });

  it('matches NumPy 2.5.5 any() across scalars, axes, keepdims, empty, and NaN', () => {
    const r = ref.any;
    expect(any(0)).toBe(decodeOracle(r.scalar_0));
    expect(any(5)).toBe(decodeOracle(r.scalar_5));
    expect(any(NaN)).toBe(decodeOracle(r.scalar_nan));
    expect(any([])).toBe(decodeOracle(r.empty_1d));
    expect(any(empty2x0, 0)).toEqual(decodeOracle(r.empty_2x0_axis0));
    expect(any(empty2x0, 1)).toEqual(decodeOracle(r.empty_2x0_axis1));
    expect(any(m23, 0)).toEqual(decodeOracle(r.m23_axis0));
    expect(any(m23, 1)).toEqual(decodeOracle(r.m23_axis1));
    expect(any(a3, [0, 2])).toEqual(decodeOracle(r.a3_axis_0_2));
    expect(any(a3, [0, 2], { keepdims: true })).toEqual(decodeOracle(r.a3_axis_0_2_kd));
    expect(any(a3, null, { keepdims: true })).toEqual(decodeOracle(r.a3_all_kd));
    expect(any([0, NaN])).toBe(decodeOracle(r.zeros_and_nan));
    expect(any([0, -0, false])).toBe(decodeOracle(r.all_zeros));
  });

  it('handles Matrix, TypedArray, BigInt64Array, BigNumber, Fraction, and strings', () => {
    const dm = DenseMatrix.fromArray([
      [1, 2],
      [3, 0],
    ]);
    expect(all(dm)).toBe(false);
    expect(all(dm, 0)).toEqual([true, false]);
    expect(any(dm, 1)).toEqual([true, true]);
    expect(all(new Float64Array([1, 2, 3]))).toBe(true);
    expect(any(new BigInt64Array([0n, 1n]))).toBe(true);
    expect(all(new BigInt64Array([0n, 1n]))).toBe(false);
    expect(all([new BigNumber(1), new BigNumber(2)])).toBe(true);
    expect(all([new BigNumber(1), new BigNumber(0)])).toBe(false);
    expect(all([new Fraction(1, 2), new Fraction(0, 1)])).toBe(false);
    expect(any([new Fraction(0, 1), new Fraction(1, 3)])).toBe(true);
    expect(all(['a', 'b'])).toBe(true);
    expect(all(['a', ''])).toBe(false);
    expect(all(0, undefined, { keepdims: true })).toBe(false);
  });

  it('throws clear TypeError / RangeError on invalid inputs and axes', () => {
    expect(() => callRaw(all, null)).toThrow(TypeError);
    expect(() => callRaw(any, undefined)).toThrow(TypeError);
    expect(() => all([[1, 2], [3]])).toThrow(RangeError);
    expect(() => all([1, 2], 5)).toThrow(RangeError);
    expect(() => all([1, 2], -2)).toThrow(RangeError);
    expect(() => all(m23, [0, 0])).toThrow(RangeError);
    expect(() => all(m23, 0.5)).toThrow(RangeError);
    expect(() => callRaw(all, m23, 'bad')).toThrow(TypeError);
    expect(() => callRaw(all, m23, { axis: 0 }, { keepdims: true })).toThrow(TypeError);
    expect(() => all(m23, 0, { axis: 1 })).toThrow(TypeError);
    expect(() => callRaw(all, m23, 0, { keepdims: 'yes' })).toThrow(TypeError);
    expect(() => callRaw(all, m23, new Complex(1, 0))).toThrow(TypeError);
    expect(() => callRaw(all, m23, 0, new Complex(1, 0))).toThrow(TypeError);
  });
});

describe('Issue #1608: Selection & indexing (nonzero, where, select, choose, find)', () => {
  const m23 = [
    [1, 2, 0],
    [4, 0, 6],
  ];

  it('matches NumPy 2.5.5 nonzero() and rejects 0-D scalars', () => {
    const r = ref.nonzero;
    expect(nonzero([0, 1, 0, NaN, -2])).toEqual(decodeOracle(r.v1d));
    expect(nonzero(m23)).toEqual(decodeOracle(r.m23));
    expect(nonzero([])).toEqual(decodeOracle(r.empty_1d));
    expect(nonzero([[], []])).toEqual(decodeOracle(r.empty_2x0));
    expect(
      nonzero([
        [0, 0],
        [0, 0],
      ])
    ).toEqual(decodeOracle(r.all_zero));
    expect(() => nonzero(5)).toThrow(RangeError);
    expect(() => callRaw(nonzero, null)).toThrow(TypeError);
  });

  it('matches NumPy 2.5.5 where() in both 1-arg and 3-arg broadcasted forms', () => {
    const r = ref.where;
    expect(where(m23)).toEqual(decodeOracle(r['1arg_m23']));
    expect(where(true, 10, 20)).toBe(decodeOracle(r['3arg_scalar']));
    expect(where([true, false, true], [1, 2, 3], [10, 20, 30])).toEqual(decodeOracle(r['3arg_1d']));
    expect(where([[true], [false]], [1, 2, 3], 0)).toEqual(decodeOracle(r['3arg_broadcast']));
    expect(where([0, NaN, 1], [10, 20, 30], [-1, -2, -3])).toEqual(
      decodeOracle(r['3arg_nan_cond'])
    );
    expect(() => callRaw(where, [true], [1])).toThrow(TypeError);
    expect(() => where([true, false], [1, 2, 3], [1, 2])).toThrow(RangeError);
  });

  it('matches NumPy 2.5.5 select() with priority, broadcasting, and defaults', () => {
    const r = ref.select;
    expect(
      select(
        [
          [true, false, false],
          [false, true, false],
        ],
        [
          [1, 2, 3],
          [10, 20, 30],
        ],
        -1
      )
    ).toEqual(decodeOracle(r.basic));
    expect(
      select(
        [
          [true, true],
          [true, false],
        ],
        [
          [100, 200],
          [1, 2],
        ],
        0
      )
    ).toEqual(decodeOracle(r.priority));
    expect(
      select(
        [
          [[true], [false]],
          [[false], [true]],
        ],
        [[1, 2, 3], 99],
        -5
      )
    ).toEqual(decodeOracle(r.broadcast));
    expect(() => select([], [])).toThrow(RangeError);
    expect(() => select([[true]], [[1], [2]])).toThrow(RangeError);
    expect(() => callRaw(select, 'bad', [[1]])).toThrow(TypeError);
  });

  it('matches NumPy 2.5.5 choose() with raise, wrap, clip modes and broadcasting', () => {
    const r = ref.choose;
    expect(
      choose(
        [2, 0, 1],
        [
          [0, 1, 2],
          [10, 11, 12],
          [20, 21, 22],
        ]
      )
    ).toEqual(decodeOracle(r.basic_1d));
    expect(choose(1, [10, 20, 30])).toBe(decodeOracle(r.scalar_idx));
    expect(
      choose(
        [
          [0, 1],
          [1, 0],
        ],
        [[10, 20], 99]
      )
    ).toEqual(decodeOracle(r.broadcast));
    expect(choose([-1, 3, 4], [10, 20, 30], { mode: 'wrap' })).toEqual(decodeOracle(r.wrap));
    expect(choose([-5, 1, 9], [10, 20, 30], { mode: 'clip' })).toEqual(decodeOracle(r.clip));
    expect(() => choose([3], [10, 20, 30])).toThrow(RangeError);
    expect(() => choose([-1], [10, 20, 30], { mode: 'raise' })).toThrow(RangeError);
    expect(() => choose([0.5], [10, 20])).toThrow(RangeError);
    expect(() => choose(['a'], [10, 20])).toThrow(TypeError);
    expect(() => choose([0], [])).toThrow(RangeError);
    expect(() => choose([0], 42)).toThrow(TypeError);
    expect(() => callRaw(choose, [0], [1, 2], { mode: 'invalid' })).toThrow(RangeError);
    expect(() => callRaw(choose, [0], [1, 2], { mode: 1 })).toThrow(TypeError);
  });

  it('implements MATLAB find() and findSubscripts() with k, first/last, C/F order, and 1-based mode', () => {
    expect(find([0, 3, 0, 5, 7, 0])).toEqual([1, 3, 4]);
    expect(find([0, 3, 0, 5, 7, 0], 2)).toEqual([1, 3]);
    expect(find([0, 3, 0, 5, 7, 0], 2, 'first')).toEqual([1, 3]);
    expect(find([0, 3, 0, 5, 7, 0], 2, 'last')).toEqual([3, 4]);
    expect(find([0, 3, 0, 5, 7, 0], 0)).toEqual([]);
    expect(find(5)).toEqual([0]);
    expect(find(0)).toEqual([]);
    expect(find(5, { oneBased: true })).toEqual([1]);
    expect(find([])).toEqual([]);

    expect(find(m23)).toEqual([0, 1, 3, 5]);
    expect(find(m23, { order: 'F', oneBased: true })).toEqual([1, 2, 3, 6]);
    expect(find(m23, 2, 'last', { order: 'F', oneBased: true })).toEqual([3, 6]);

    const sub = findSubscripts(m23);
    expectDeepMatch(sub, {
      coords: [
        [0, 0, 1, 1],
        [0, 1, 0, 2],
      ],
      rows: [0, 0, 1, 1],
      cols: [0, 1, 0, 2],
      indices: [0, 1, 3, 5],
      values: [1, 2, 4, 6],
    });

    const subF = findSubscripts(m23, 3, 'first', { order: 'F', oneBased: true });
    expectDeepMatch(subF, {
      coords: [
        [1, 2, 1],
        [1, 1, 2],
      ],
      rows: [1, 2, 1],
      cols: [1, 1, 2],
      indices: [1, 2, 3],
      values: [1, 4, 2],
    });

    const sub1d = findSubscripts([0, 9, 0, 4]);
    expect(sub1d.rows).toEqual([0, 0]);
    expect(sub1d.cols).toEqual([1, 3]);
    expect(sub1d.values).toEqual([9, 4]);

    expect(() => find(m23, -1)).toThrow(RangeError);
    expect(() => callRaw(find, m23, 1, 'middle')).toThrow(RangeError);
    expect(() => callRaw(find, m23, 1, 123)).toThrow(TypeError);
    expect(() => callRaw(find, m23, { order: 'X' })).toThrow(RangeError);
    expect(() => callRaw(find, m23, { order: 1 })).toThrow(TypeError);
  });
});
