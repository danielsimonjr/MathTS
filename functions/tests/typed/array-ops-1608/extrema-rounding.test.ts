import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  clamp,
  clip,
  dotLeftDivide,
  fmax,
  fmin,
  leftDivide,
  maximum,
  minimum,
  nanToNum,
  round,
  roundOptions,
  roundSignificant,
} from '../../../src/index.js';
import { callRaw, decodeOracle, expectDeepMatch, loadOracleFixture } from './test-helpers.js';

const ref = loadOracleFixture();

describe('Issue #1608: clip() and non-regression of clamp()', () => {
  it('matches NumPy 2.5.5 clip() with scalar, array bounds, N-D broadcasting, None, NaN, and Inf', () => {
    const r = ref.clip;
    expect(clip(5, 0, 3)).toBe(decodeOracle(r.scalar));
    expect(clip(5, 10, 2)).toBe(decodeOracle(r.inverted_bounds));
    expect(clip([1, 5, 9], [0, 6, 2], [3, 4, 8])).toEqual(decodeOracle(r.array_bounds));
    expect(
      clip(
        [
          [1, 5],
          [9, 2],
        ],
        [2, 3],
        [[4], [8]]
      )
    ).toEqual(decodeOracle(r.broadcast_2d));
    expect(clip([-3, 0, 5], 0, null)).toEqual(decodeOracle(r.min_only));
    expect(clip([-3, 0, 5], null, 2)).toEqual(decodeOracle(r.max_only));
    expect(clip([1, 2, 3], null, null)).toEqual(decodeOracle(r.none_both));
    expectDeepMatch(clip([NaN, 5], 0, 3), decodeOracle(r.nan_in_x));
    expectDeepMatch(clip([1, 2], [NaN, 0], [3, NaN]), decodeOracle(r.nan_in_bounds));
    expect(clip([-Infinity, Infinity], -10, 10)).toEqual(decodeOracle(r.inf_vals));
    expect(clip([], 0, 1)).toEqual([]);
    expect(
      clip(
        DenseMatrix.fromArray([
          [1, 10],
          [-5, 3],
        ]),
        0,
        5
      )
    ).toEqual([
      [1, 5],
      [0, 3],
    ]);
  });

  it('validates types and shapes in clip() and preserves existing clamp() behavior', () => {
    expect(() => callRaw(clip, null, 0, 1)).toThrow(TypeError);
    expect(() => callRaw(clip, ['a'], 0, 1)).toThrow(TypeError);
    expect(() => callRaw(clip, [1, 2], ['a'], 1)).toThrow(TypeError);
    expect(() => clip([1, 2, 3], [0, 1], 5)).toThrow(RangeError);
    expect(() => clip([[1, 2], [3]], 0, 5)).toThrow(RangeError);

    // Existing mathjs/MathTS clamp stays intact
    expect(clamp(5, 0, 1)).toBe(1);
    expect(
      clamp(
        [
          [1, 2],
          [3, 4],
        ],
        2,
        3
      )
    ).toEqual([
      [2, 2],
      [3, 3],
    ]);
  });
});

describe('Issue #1608: Elementwise extrema (maximum, minimum, fmax, fmin)', () => {
  it('matches NumPy 2.5.5 maximum(), minimum(), fmax(), fmin()', () => {
    const r = ref.extrema;
    expect(maximum([2, 3, 4], [1, 5, 2])).toEqual(decodeOracle(r.maximum_1d));
    expect(
      maximum(
        [
          [1, 5],
          [3, 2],
        ],
        [2, 4]
      )
    ).toEqual(decodeOracle(r.maximum_broadcast));
    expectDeepMatch(maximum([NaN, 1, 2], [1, NaN, 3]), decodeOracle(r.maximum_nan));

    expect(minimum([2, 3, 4], [1, 5, 2])).toEqual(decodeOracle(r.minimum_1d));
    expect(
      minimum(
        [
          [1, 5],
          [3, 2],
        ],
        [2, 4]
      )
    ).toEqual(decodeOracle(r.minimum_broadcast));
    expectDeepMatch(minimum([NaN, 1, 2], [1, NaN, 3]), decodeOracle(r.minimum_nan));

    expectDeepMatch(fmax([NaN, 1, NaN, 2], [1, NaN, NaN, 3]), decodeOracle(r.fmax_nan));
    expectDeepMatch(fmin([NaN, 1, NaN, 2], [1, NaN, NaN, 3]), decodeOracle(r.fmin_nan));
    expectDeepMatch(fmax([[NaN], [2]], [1, NaN]), decodeOracle(r.fmax_broadcast));
    expectDeepMatch(fmin([[NaN], [2]], [1, NaN]), decodeOracle(r.fmin_broadcast));

    // Signed zeros, infinities, scalars, empty arrays
    expect(Object.is(maximum(-0, 0), 0)).toBe(true);
    expect(Object.is(minimum(-0, 0), 0)).toBe(true);
    expect(maximum(-Infinity, Infinity)).toBe(Infinity);
    expect(minimum(-Infinity, Infinity)).toBe(-Infinity);
    expect(fmax(NaN, -Infinity)).toBe(-Infinity);
    expect(fmin(Infinity, NaN)).toBe(Infinity);
    expect(maximum([], [])).toEqual([]);
  });

  it('rejects non-numeric and unbroadcastable operands', () => {
    expect(() => callRaw(maximum, 'a', 1)).toThrow(TypeError);
    expect(() => callRaw(minimum, 1, null)).toThrow(TypeError);
    expect(() => callRaw(fmax, [new Complex(1, 2)], [1])).toThrow(TypeError);
    expect(() => fmin([1, 2], [1, 2, 3])).toThrow(RangeError);
  });
});

describe('Issue #1608: MATLAB roundOptions / roundSignificant and non-regression of round()', () => {
  it('matches exact decimal tie-breaking across all 6 MATLAB TieBreaker modes', () => {
    const d = ref.round_decimal_ref;
    expect(roundOptions(2.5, 0, { tieBreaker: 'fromzero' })).toBe(d['2.5_fromzero']);
    expect(roundOptions(2.5, 0, { tieBreaker: 'tozero' })).toBe(d['2.5_tozero']);
    expect(roundOptions(2.5, 0, { tieBreaker: 'even' })).toBe(d['2.5_even']);
    expect(roundOptions(3.5, 0, { tieBreaker: 'even' })).toBe(d['3.5_even']);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'fromzero' })).toBe(d['-2.5_fromzero']);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'tozero' })).toBe(d['-2.5_tozero']);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'even' })).toBe(d['-2.5_even']);
    expect(roundOptions(1.005, 2, { tieBreaker: 'fromzero' })).toBe(d['1.005_2_fromzero']);
    expect(roundOptions(1.25, 1, { tieBreaker: 'even' })).toBe(d['1.25_1_even']);
    expect(roundOptions(1.35, 1, { tieBreaker: 'even' })).toBe(d['1.35_1_even']);

    // odd, plusinf, minusinf tie-breakers
    expect(roundOptions(2.5, 0, { tieBreaker: 'odd' })).toBe(3);
    expect(roundOptions(3.5, 0, { tieBreaker: 'odd' })).toBe(3);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'odd' })).toBe(-3);
    expect(roundOptions(2.5, 0, { tieBreaker: 'plusinf' })).toBe(3);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'plusinf' })).toBe(-2);
    expect(roundOptions(2.5, 0, { tieBreaker: 'minusinf' })).toBe(2);
    expect(roundOptions(-2.5, 0, { tieBreaker: 'minusinf' })).toBe(-3);

    // 0.5 / -0.5 / carry / negative decimals / sub-half magnitudes
    expect(roundOptions(0.5, 0, { tieBreaker: 'even' })).toBe(0);
    expect(roundOptions(0.5, 0, { tieBreaker: 'fromzero' })).toBe(1);
    expect(roundOptions(-0.5, 0, { tieBreaker: 'plusinf' })).toBe(-0);
    expect(roundOptions(-0.5, 0, { tieBreaker: 'minusinf' })).toBe(-1);
    expect(roundOptions(0.04, 0)).toBe(0);
    expect(roundOptions(-0.04, 0)).toBe(-0);
    expect(roundOptions(9.95, 1, { tieBreaker: 'fromzero' })).toBe(10);
    expect(roundOptions(1234.56, -2)).toBe(1200);
    expect(roundOptions(1250, -2, { tieBreaker: 'even' })).toBe(1200);
    expect(roundOptions(1350, -2, { tieBreaker: 'even' })).toBe(1400);
    expect(roundOptions(123, 5)).toBe(123);
  });

  it('rounds scalars and arrays to significant digits and handles non-finite inputs', () => {
    expect(roundSignificant(1234.56, 2)).toBe(1200);
    expect(roundSignificant(0.001234, 2)).toBe(0.0012);
    expect(roundSignificant(9.99, 2)).toBe(10);
    expect(roundSignificant(0, 3)).toBe(0);
    expect(roundSignificant(-0, 3)).toBe(-0);
    expect(roundSignificant(NaN, 3)).toBeNaN();
    expect(roundSignificant(Infinity, 3)).toBe(Infinity);
    expect(roundSignificant(-Infinity, 3)).toBe(-Infinity);
    expect(roundSignificant([0.00125, 1250, -3.55], 2, { tieBreaker: 'even' })).toEqual([
      0.0012, 1200, -3.6,
    ]);
    expect(roundOptions([1234.56, 0.001234], 2, { type: 'significant' })).toEqual([1200, 0.0012]);

    expect(() => roundSignificant(1.23, 0)).toThrow(RangeError);
    expect(() => roundSignificant(1.23, -1)).toThrow(RangeError);
    expect(() => roundSignificant(1.23, 1.5)).toThrow(RangeError);
    expect(() => roundOptions(1.23, 0, { type: 'significant' })).toThrow(RangeError);
    expect(() => callRaw(roundOptions, 1.23, 0, { type: 'bad' })).toThrow(RangeError);
    expect(() => callRaw(roundOptions, 1.23, 0, { type: 1 })).toThrow(TypeError);
    expect(() => callRaw(roundOptions, 1.23, 0, { tieBreaker: 'bad' })).toThrow(RangeError);
    expect(() => callRaw(roundOptions, 1.23, 0, { tieBreaker: 1 })).toThrow(TypeError);
    expect(() => callRaw(roundSignificant, 'x', 2)).toThrow(TypeError);

    // Existing mathjs round remains untouched
    expect(round(3.14159, 2)).toBe(3.14);
  });
});

describe('Issue #1608: nanToNum()', () => {
  it('matches NumPy 2.5.5 nan_to_num() defaults, custom replacements, and Complex', () => {
    const r = ref.nan_to_num;
    expectDeepMatch(nanToNum([NaN, Infinity, -Infinity, 1.5, -0]), decodeOracle(r.default));
    expectDeepMatch(
      nanToNum([NaN, Infinity, -Infinity, 2], { nan: -1, posinf: 999, neginf: -999 }),
      decodeOracle(r.custom)
    );
    expectDeepMatch(
      nanToNum(new Complex(NaN, Infinity), { nan: 0, posinf: 1e6, neginf: -1e6 }),
      decodeOracle(r.complex)
    );
    expect(nanToNum(NaN)).toBe(0);
    expect(nanToNum(Infinity)).toBe(Number.MAX_VALUE);
    expect(nanToNum(-Infinity)).toBe(-Number.MAX_VALUE);
    expect(nanToNum([])).toEqual([]);
    expect(() => callRaw(nanToNum, 'abc')).toThrow(TypeError);
    expect(() => callRaw(nanToNum, 1, { nan: 'zero' })).toThrow(TypeError);
  });
});

describe('Issue #1608: MATLAB left division (dotLeftDivide .\\ and leftDivide \\)', () => {
  it('matches NumPy/MATLAB for dotLeftDivide (scalar, broadcasting, Complex)', () => {
    const r = ref.left_divide;
    expect(dotLeftDivide(2, 10)).toBe(5);
    expect(dotLeftDivide(0, 1)).toBe(Infinity);
    expect(dotLeftDivide(0, 0)).toBeNaN();
    expectDeepMatch(
      dotLeftDivide(
        [2, 5],
        [
          [10, 20],
          [30, 40],
        ]
      ),
      decodeOracle(r.dot_broadcast),
      1e-12
    );
    expectDeepMatch(
      dotLeftDivide(new Complex(1, 2), new Complex(10, 5)),
      decodeOracle(r.dot_complex),
      1e-12
    );
    expect(() => callRaw(dotLeftDivide, 'a', 1)).toThrow(TypeError);
    expect(() => dotLeftDivide([1, 2], [1, 2, 3])).toThrow(RangeError);
  });

  it('matches NumPy solve/lstsq for leftDivide (scalar, square, overdetermined, underdetermined, rank-deficient, multi-RHS)', () => {
    const r = ref.left_divide;
    expect(leftDivide(2, 10)).toBe(5);
    expect(leftDivide(2, [4, 6, 8])).toEqual([2, 3, 4]);

    const sqA = [
      [3, 2, -1],
      [2, -2, 4],
      [-1, 0.5, -1],
    ];
    expectDeepMatch(leftDivide(sqA, [1, -2, 0]), decodeOracle(r.square_vec), 1e-12);
    expectDeepMatch(
      leftDivide(sqA, [
        [1, 4],
        [-2, 0],
        [0, -2],
      ]),
      decodeOracle(r.square_mat),
      1e-12
    );

    const tallA = [
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ];
    expectDeepMatch(leftDivide(tallA, [2.1, 3.9, 6.2, 8.0]), decodeOracle(r.tall_vec), 1e-11);
    expectDeepMatch(
      leftDivide(tallA, [
        [2.1, 1],
        [3.9, 2],
        [6.2, 3],
        [8.0, 4],
      ]),
      decodeOracle(r.tall_mat),
      1e-11
    );

    const wideA = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    expectDeepMatch(leftDivide(wideA, [1, 2]), decodeOracle(r.wide_vec), 1e-11);

    // Rank-deficient square matrix falls back to minimum-norm lstsq
    const rankDefA = [
      [1, 2, 3],
      [2, 4, 6],
      [1, 0, 1],
    ];
    expectDeepMatch(leftDivide(rankDefA, [6, 12, 2]), decodeOracle(r.rankdef_vec), 1e-11);

    // Empty edge cases & DenseMatrix
    expect(
      leftDivide(
        DenseMatrix.fromArray([
          [2, 0],
          [0, 4],
        ]),
        [6, 8]
      )
    ).toEqual([3, 2]);
    expect(leftDivide([[]], [0])).toEqual([]);
    expect(leftDivide([[1, 2]], [[]])).toEqual([[], []]);

    // Errors
    expect(() => leftDivide([1, 2], [3, 4])).toThrow(TypeError);
    expect(() =>
      leftDivide(
        [
          [1, 2],
          [3, 4],
        ],
        5
      )
    ).toThrow(TypeError);
    expect(() =>
      leftDivide(
        [
          [1, 2],
          [3, 4],
        ],
        [1, 2, 3]
      )
    ).toThrow(RangeError);
    expect(() =>
      leftDivide(
        [
          [NaN, 1],
          [0, 1],
        ],
        [1, 2]
      )
    ).toThrow(RangeError);
    expect(() =>
      leftDivide(
        [
          [1, 0],
          [0, 1],
        ],
        [1, Infinity]
      )
    ).toThrow(RangeError);
  });
});
