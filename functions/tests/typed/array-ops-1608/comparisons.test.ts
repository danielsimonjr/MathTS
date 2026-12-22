import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  allclose,
  arrayEqual,
  arrayEquiv,
  deepEqual,
  greater,
  greaterEqual,
  isapprox,
  isclose,
  isequaln,
  less,
  lessEqual,
  shortCircuitOr,
} from '../../../src/index.js';
import { callRaw, decodeOracle, loadOracleFixture } from './test-helpers.js';

const ref = loadOracleFixture();

describe('Issue #1608: isclose() and allclose()', () => {
  it('matches NumPy 2.5.5 isclose() across defaults, asymmetry, Inf, NaN, broadcasting, and Complex', () => {
    const r = ref.isclose;
    expect(isclose([1e10, 1e-7], [1.00001e10, 1e-8])).toEqual(decodeOracle(r.basic));
    expect(isclose([1e10, 1e-8], [1.00001e10, 1e-9])).toEqual(decodeOracle(r.tight));
    expect(isclose(1e-8, 0)).toBe(decodeOracle(r.asymmetry_a));
    expect(isclose(0, 1e-8)).toBe(decodeOracle(r.asymmetry_b));
    expect(isclose(1 + 1e-5, 1, 1e-5, 0)).toBe(decodeOracle(r.asymmetry_rel_a));
    expect(isclose(1, 1 + 1e-5, { rtol: 1e-5, atol: 0 })).toBe(decodeOracle(r.asymmetry_rel_b));
    expect(
      isclose([Infinity, -Infinity, Infinity, Infinity], [Infinity, -Infinity, -Infinity, 1])
    ).toEqual(decodeOracle(r.infs));
    expect(isclose([1, NaN], [1, NaN], { equalNan: false })).toEqual(decodeOracle(r.nans_false));
    expect(isclose([1, NaN], [1, NaN], { equalNan: true })).toEqual(decodeOracle(r.nans_true));
    expect(isclose([1, NaN], [1, NaN], 1e-5, 1e-8, true)).toEqual(decodeOracle(r.nans_true));
    expect(
      isclose(
        [
          [1, 2],
          [3, 4],
        ],
        [1 + 1e-9, 2.1]
      )
    ).toEqual(decodeOracle(r.broadcast));
    expect(
      isclose(
        [
          new Complex(1, 1e-9),
          new Complex(1, 1e-4),
          new Complex(Infinity, 0),
          new Complex(Infinity, 1),
          new Complex(NaN, 1),
        ],
        [
          new Complex(1, 0),
          new Complex(1, 0),
          new Complex(Infinity, 0),
          new Complex(Infinity, 2),
          new Complex(NaN, 2),
        ],
        { equalNan: true }
      )
    ).toEqual(decodeOracle(r.complex));
  });

  it('matches NumPy 2.5.5 allclose() and validates bad arguments', () => {
    const r = ref.allclose;
    expect(allclose([1e10, 1e-8], [1.00001e10, 1e-9])).toBe(decodeOracle(r.true_case));
    expect(allclose([1e10, 1e-7], [1.00001e10, 1e-8])).toBe(decodeOracle(r.false_case));
    expect(allclose([1, NaN], [1, NaN])).toBe(decodeOracle(r.nan_false));
    expect(allclose([1, NaN], [1, NaN], { equalNan: true })).toBe(decodeOracle(r.nan_true));
    expect(allclose([], [])).toBe(decodeOracle(r.empty));
    expect(
      allclose(
        [
          [1, 2],
          [1, 2],
        ],
        [1 + 1e-12, 2 - 1e-12]
      )
    ).toBe(decodeOracle(r.broadcast_true));
    expect(allclose(1, 1 + 1e-9)).toBe(true);

    expect(() => isclose(1, 1, { rtol: -1 })).toThrow(RangeError);
    expect(() => isclose(1, 1, { atol: NaN })).toThrow(RangeError);
    expect(() => callRaw(isclose, 1, 1, { rtol: '1e-5' })).toThrow(TypeError);
    expect(() => callRaw(isclose, 1, 1, { atol: '1e-8' })).toThrow(TypeError);
    expect(() => callRaw(isclose, 1, 1, { rtol: 1e-5 }, 1e-8)).toThrow(TypeError);
    expect(() => callRaw(isclose, 1, 1, 'bad')).toThrow(TypeError);
    expect(() => callRaw(isclose, 1, 1, 1e-5, 'bad')).toThrow(TypeError);
    expect(() => callRaw(isclose, 1, 1, 1e-5, 1e-8, 'yes')).toThrow(TypeError);
    expect(() => callRaw(allclose, 'a', 1)).toThrow(TypeError);
    expect(() => allclose([1, 2], [1, 2, 3])).toThrow(RangeError);
  });
});

describe('Issue #1608: MATLAB isapprox()', () => {
  it('applies MATLAB R2024b+ tolerance presets, single-precision Float32Array thresholds, and symmetry', () => {
    const pi = Math.PI;
    const candidates = [pi + 1e-16, pi + 1e-13, pi + 1e-9, pi + 1e-4, pi + 0.1];
    expect(isapprox(pi, candidates)).toEqual([true, false, false, false, false]);
    expect(isapprox(pi, candidates, 'verytight')).toEqual([true, false, false, false, false]);
    expect(isapprox(pi, candidates, 'tight')).toEqual([true, true, false, false, false]);
    expect(isapprox(pi, candidates, 'loose')).toEqual([true, true, true, false, false]);
    expect(isapprox(pi, candidates, 'veryloose')).toEqual([true, true, true, true, false]);
    expect(isapprox(pi, candidates, 'very-loose')).toEqual([true, true, true, true, false]);

    // Symmetry: isapprox(A, B) === isapprox(B, A)
    expect(isapprox(1, 1 + 1e-5, { relativeTolerance: 1e-5 })).toBe(
      isapprox(1 + 1e-5, 1, { relativeTolerance: 1e-5 })
    );

    // Single tolerance zeroes the unspecified one (MATLAB rule)
    expect(isapprox(0, 1e-10, { relativeTolerance: 1e-5 })).toBe(false);
    expect(isapprox(0, 1e-10, { absoluteTolerance: 1e-9 })).toBe(true);
    expect(isapprox(1000, 1000 + 1e-5, { absoluteTolerance: 1e-6 })).toBe(false);

    // Float32Array uses single-precision presets (verytight = 5e-7)
    expect(isapprox(new Float32Array([1.0]), new Float32Array([1.0 + 2e-7]))).toEqual([true]);

    // Complex, NaN, Infinity
    expect(isapprox(new Complex(1, 2), new Complex(1 + 1e-13, 2 - 1e-13), 'tight')).toBe(true);
    expect(isapprox(new Complex(Infinity, 0), new Complex(Infinity, 0))).toBe(true);
    expect(isapprox(new Complex(NaN, 1), new Complex(NaN, 2), { equalNan: true })).toBe(true);
    expect(isapprox(Infinity, Infinity)).toBe(true);
    expect(isapprox(Infinity, -Infinity)).toBe(false);
    expect(isapprox(NaN, NaN)).toBe(false);
    expect(isapprox(NaN, NaN, { equalNan: true })).toBe(true);

    // Errors
    expect(() => callRaw(isapprox, 1, 1, 'unknown')).toThrow(RangeError);
    expect(() => isapprox(1, 1, { relativeTolerance: -1 })).toThrow(RangeError);
    expect(() => isapprox(1, 1, { absoluteTolerance: NaN })).toThrow(RangeError);
    expect(() => callRaw(isapprox, 1, 1, { relativeTolerance: 'a' })).toThrow(TypeError);
    expect(() => callRaw(isapprox, 1, 1, { absoluteTolerance: 'a' })).toThrow(TypeError);
  });
});

describe('Issue #1608: arrayEqual, arrayEquiv, isequaln, and non-regression of deepEqual', () => {
  it('matches NumPy 2.5.5 array_equal() and array_equiv()', () => {
    const r = ref.array_equal_equiv;
    expect(arrayEqual([1, 2, 3], [1, 2, 3])).toBe(decodeOracle(r.equal_same));
    expect(arrayEqual([1, 2], [[1, 2]])).toBe(decodeOracle(r.equal_diff_shape));
    expect(arrayEqual([1, NaN], [1, NaN], false)).toBe(decodeOracle(r.equal_nan_false));
    expect(arrayEqual([1, NaN], [1, NaN], true)).toBe(decodeOracle(r.equal_nan_true));
    expect(arrayEqual([1, NaN], [1, NaN], { equalNan: true })).toBe(true);
    expect(arrayEqual(new Complex(NaN, 1), new Complex(NaN, 2), { equalNan: true })).toBe(
      decodeOracle(r.equal_complex_nan)
    );
    // Exact (no tolerance unlike deepEqual)
    expect(arrayEqual([1], [1 + 1e-13])).toBe(false);
    expect(deepEqual([1], [1 + 1e-13])).toBe(true);

    // Mixed rich types
    expect(arrayEqual([new BigNumber(2), new Fraction(1, 2)], [2n, 0.5])).toBe(true);
    expect(arrayEqual([new BigNumber(NaN)], [new BigNumber(NaN)], true)).toBe(true);
    expect(arrayEqual(['a', true], ['a', true])).toBe(true);
    expect(arrayEqual([new Complex(2, 0)], [2])).toBe(true);
    expect(arrayEqual([new Complex(2, 0)], ['2'])).toBe(false);

    // arrayEquiv
    expect(
      arrayEquiv(
        [1, 2],
        [
          [1, 2],
          [1, 2],
        ]
      )
    ).toBe(decodeOracle(r.equiv_broadcast_true));
    expect(
      arrayEquiv(
        [1, 2],
        [
          [1, 2],
          [1, 3],
        ]
      )
    ).toBe(decodeOracle(r.equiv_broadcast_false));
    expect(arrayEquiv([1, 2], [1, 2, 3])).toBe(decodeOracle(r.equiv_incompat));
    expect(
      arrayEquiv(5, [
        [5, 5],
        [5, 5],
      ])
    ).toBe(decodeOracle(r.equiv_scalar));
    expect(arrayEquiv([NaN], [NaN])).toBe(decodeOracle(r.equiv_nan));
    expect(arrayEquiv([], [])).toBe(true);
    expect(arrayEquiv(5, 5)).toBe(true);
  });

  it('implements variadic MATLAB isequaln()', () => {
    expect(isequaln([1, NaN, 3], [1, NaN, 3])).toBe(true);
    expect(isequaln([1, NaN], [1, NaN], [1, NaN])).toBe(true);
    expect(isequaln([1, NaN], [1, NaN], [1, 2])).toBe(false);
    expect(isequaln([1, 2], [[1, 2]])).toBe(false);
    expect(isequaln(DenseMatrix.fromArray([[1, NaN]]), [[1, NaN]])).toBe(true);
    expect(() => callRaw(isequaln, [1])).toThrow(TypeError);
    expect(() => callRaw(arrayEqual, [1], [1], { equalNan: 'yes' })).toThrow(TypeError);
  });
});

describe('Issue #1608: Mathematica n-ary chained inequalities (greater, greaterEqual, less, lessEqual)', () => {
  it('evaluates chained comparisons across number, bigint, BigNumber, and Fraction (SymPy exact oracle)', () => {
    const s = ref.sympy_exact;
    expect(greater()).toBe(true);
    expect(greater(5)).toBe(true);
    expect(greater(NaN)).toBe(false);
    expect(greater(5, 3, 1, -2)).toBe(true);
    expect(greater(5, 3, 3, 1)).toBe(false);
    expect(greater(5, NaN, 1)).toBe(false);
    expect(greater(Infinity, 100, -Infinity)).toBe(true);

    expect(greaterEqual(5, 3, 3, 1)).toBe(true);
    expect(greaterEqual(5, 3, 4)).toBe(false);
    expect(less(1, 2, 5, 9)).toBe(true);
    expect(less(1, 2, 2)).toBe(false);
    expect(lessEqual(1, 2, 2, 5)).toBe(true);
    expect(lessEqual(1, 3, 2)).toBe(false);

    // Exact SymPy Rational + BigInt + BigNumber precision
    expect(greater(new Fraction(2, 3), new Fraction(3, 5), new Fraction(1, 2))).toBe(
      s.frac_gt_true
    );
    expect(greater(new Fraction(2, 3), new Fraction(2, 3))).toBe(s.frac_gt_false);
    expect(greaterEqual(new Fraction(2, 3), new Fraction(2, 3), new Fraction(1, 2))).toBe(
      s.frac_ge_true
    );
    expect(less(new Fraction(1, 3), new Fraction(1, 2), new Fraction(2, 3))).toBe(s.frac_lt_true);
    expect(lessEqual(new Fraction(1, 3), new Fraction(1, 3), new Fraction(1, 2))).toBe(
      s.frac_le_true
    );

    // Exact > 2^53 BigInt comparison
    const big = 10n ** 30n;
    expect(greater(big + 2n, big + 1n, big)).toBe(true);
    expect(less(new Fraction(1, 3), 1n, new BigNumber(2), Infinity)).toBe(true);
    expect(greater(Infinity, new BigNumber(10), 1n, new Fraction(1, 2), -Infinity)).toBe(true);
    expect(greater(new BigNumber(Infinity), new BigNumber(1))).toBe(true);
    expect(less(new BigNumber(-Infinity), 0)).toBe(true);
    expect(greater(new BigNumber(NaN), 0)).toBe(false);

    // Rejects non-ordered types even on trailing args
    expect(() => callRaw(greater, 'a')).toThrow(TypeError);
    expect(() => callRaw(greater, 1, 2, new Complex(1, 0))).toThrow(TypeError);
    expect(() => callRaw(less, true, false)).toThrow(TypeError);
  });
});

describe('Issue #1608: MATLAB shortCircuitOr()', () => {
  it('short-circuits lazy thunks and enforces scalar logical rules', () => {
    let called = 0;
    const rhs = () => {
      called++;
      return true;
    };
    expect(shortCircuitOr(true, rhs)).toBe(true);
    expect(called).toBe(0);

    expect(shortCircuitOr(false, rhs)).toBe(true);
    expect(called).toBe(1);

    expect(shortCircuitOr(0, false, () => 0n)).toBe(false);
    expect(shortCircuitOr([0], [1])).toBe(true);
    expect(shortCircuitOr(new BigNumber(0), new Fraction(1, 2))).toBe(true);

    // Short-circuit prevents NaN/non-scalar error on unevaluated RHS thunk
    expect(shortCircuitOr(true, () => NaN)).toBe(true);
    expect(shortCircuitOr(true, () => [1, 2, 3])).toBe(true);

    // Non-scalar or NaN when evaluated throws
    expect(() => shortCircuitOr([1, 0], true)).toThrow(TypeError);
    expect(() => shortCircuitOr([], true)).toThrow(TypeError);
    expect(() => shortCircuitOr(NaN, true)).toThrow(RangeError);
    expect(() => shortCircuitOr(false, NaN)).toThrow(RangeError);
    expect(() => shortCircuitOr('abc', false)).toThrow(TypeError);
    expect(() => callRaw(shortCircuitOr, true)).toThrow(TypeError);
    expect(() => callRaw(shortCircuitOr, null, true)).toThrow(TypeError);
  });
});
