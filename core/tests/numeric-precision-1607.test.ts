/**
 * Tests for #1607 (NUMBERS-1): Numeric precision, machine-number constants,
 * precision/accuracy queries & setters, digits, predicates, realExponent,
 * numeratorDenominator, and chop (also row 2 of #1605).
 *
 * Differential oracle values in `fixtures/numeric-precision-1607-ref.json` were
 * generated offline by `fixtures/numeric-precision-1607-ref.py` using:
 *   - mpmath 1.3.0
 *   - SymPy 1.14.0
 *   - NumPy 2.5.5
 *
 * Audit note on Mathematica-only option/head symbols from #1607 (rows 19, 22-25, 27):
 *   - `Compiled`, `IntervalMarkers`, `IntervalMarkersStyle`, `NumberMarks` are
 *     Mathematica notebook/plotting/evaluation option symbols with no JS API equivalent (N/A).
 *   - `Integer` and `Real` are Mathematica symbolic domain/head tags; their runtime
 *     numeric predicate semantics are covered by `inexactNumberQ`, `realValuedNumberQ`,
 *     and `isInteger` / `Number.isInteger` (N/A as standalone head symbols).
 */

import { describe, it, expect, afterEach } from 'vitest';
import oracle from './fixtures/numeric-precision-1607-ref.json';
import {
  BigNumber,
  bignumber,
  Complex,
  Fraction,
  FRACTION_ZERO,
  I,
  COMPLEX_ZERO,
  MACHINE_EPSILON,
  machineEpsilon,
  machinePrecision,
  maxMachineNumber,
  minMachineNumber,
  maxNumber,
  minNumber,
  minPrecision,
  maxPrecision,
  maxExtraPrecision,
  precision,
  accuracy,
  setPrecision,
  setAccuracy,
  digits,
  inexactNumberQ,
  realValuedNumberQ,
  realExponent,
  numeratorDenominator,
  chop,
  isBigNumber,
  isFraction,
  isComplex,
  type PrecisionInput,
  type PrecisionScalar,
  type RationalInput,
  type ChopInput,
} from '../src/index.js';

/** Call a typed function with a deliberately invalid runtime value to test TypeError guards. */
function invalidAs<T>(val: unknown): T {
  return val as T;
}

describe('NUMBERS-1 (#1607): machine & arbitrary-precision constants', () => {
  it('matches IEEE-754 binary64 constants from NumPy/mpmath oracle', () => {
    expect(MACHINE_EPSILON).toBe(oracle.constants.machineEpsilon);
    expect(machineEpsilon).toBe(MACHINE_EPSILON);
    expect(1 + machineEpsilon).not.toBe(1);
    expect(1 + machineEpsilon / 2).toBe(1);

    expect(machinePrecision).toBe(oracle.constants.machinePrecision);
    expect(maxMachineNumber).toBe(oracle.constants.maxMachineNumber);
    // Wolfram $MinMachineNumber / MATLAB realmin = 2^-1022 (smallest positive NORMAL double),
    // distinct from JS Number.MIN_VALUE (5e-324, smallest positive subnormal).
    expect(minMachineNumber).toBe(oracle.constants.minMachineNumber);
    expect(minMachineNumber).toBe(2 ** -1022);
    expect(minMachineNumber).toBeGreaterThan(Number.MIN_VALUE);
  });

  it('exposes BigNumber arbitrary-precision magnitude and precision bounds', () => {
    expect(isBigNumber(maxNumber)).toBe(true);
    expect(maxNumber.isFinite()).toBe(true);
    expect(maxNumber.isPositive()).toBe(true);
    expect(maxNumber.e).toBe(9.007e15);
    expect(maxNumber.multiply(2).isInfinite()).toBe(true);

    expect(isBigNumber(minNumber)).toBe(true);
    expect(minNumber.isFinite()).toBe(true);
    expect(minNumber.isPositive()).toBe(true);
    expect(minNumber.e).toBe(-9.007e15);
    expect(minNumber.divide(2).isZero()).toBe(true);

    expect(minPrecision).toBe(1);
    expect(maxPrecision).toBe(1e9);
    expect(maxExtraPrecision).toBe(10);
  });
});

describe('NUMBERS-1 (#1607): inexactNumberQ and realValuedNumberQ predicates', () => {
  it('inexactNumberQ distinguishes finite floating values from exact and non-finite values', () => {
    expect(inexactNumberQ(0)).toBe(true);
    expect(inexactNumberQ(-0)).toBe(true);
    expect(inexactNumberQ(3.14)).toBe(true);
    expect(inexactNumberQ(Number.MAX_VALUE)).toBe(true);
    expect(inexactNumberQ(bignumber('1.25'))).toBe(true);
    expect(inexactNumberQ(bignumber('0'))).toBe(true);
    expect(inexactNumberQ(new Complex(1, 2))).toBe(true);
    expect(inexactNumberQ(I)).toBe(true);

    // Exact types -> false
    expect(inexactNumberQ(0n)).toBe(false);
    expect(inexactNumberQ(42n)).toBe(false);
    expect(inexactNumberQ(new Fraction(1, 3))).toBe(false);
    expect(inexactNumberQ(FRACTION_ZERO)).toBe(false);

    // Non-finite -> false
    expect(inexactNumberQ(NaN)).toBe(false);
    expect(inexactNumberQ(Infinity)).toBe(false);
    expect(inexactNumberQ(-Infinity)).toBe(false);
    expect(inexactNumberQ(BigNumber.fromNumber(NaN))).toBe(false);
    expect(inexactNumberQ(BigNumber.fromNumber(Infinity))).toBe(false);
    expect(inexactNumberQ(new Complex(Infinity, 0))).toBe(false);
    expect(inexactNumberQ(new Complex(1, NaN))).toBe(false);

    // Non-numbers -> false (never throws)
    expect(inexactNumberQ('1.5')).toBe(false);
    expect(inexactNumberQ(true)).toBe(false);
    expect(inexactNumberQ(null)).toBe(false);
    expect(inexactNumberQ(undefined)).toBe(false);
    expect(inexactNumberQ({})).toBe(false);
    expect(inexactNumberQ([1.5])).toBe(false);
  });

  it('realValuedNumberQ accepts finite real types and rejects complex/non-finite/non-numeric', () => {
    expect(realValuedNumberQ(0)).toBe(true);
    expect(realValuedNumberQ(-42.5)).toBe(true);
    expect(realValuedNumberQ(0n)).toBe(true);
    expect(realValuedNumberQ(-999n)).toBe(true);
    expect(realValuedNumberQ(new Fraction(-7, 3))).toBe(true);
    expect(realValuedNumberQ(bignumber('2.71828'))).toBe(true);
    expect(realValuedNumberQ(new Complex(3, 0))).toBe(true);
    expect(realValuedNumberQ(COMPLEX_ZERO)).toBe(true);

    // Non-zero imaginary -> false
    expect(realValuedNumberQ(I)).toBe(false);
    expect(realValuedNumberQ(new Complex(3, 1e-15))).toBe(false);
    expect(realValuedNumberQ(new Complex(0, -1))).toBe(false);

    // Non-finite -> false
    expect(realValuedNumberQ(NaN)).toBe(false);
    expect(realValuedNumberQ(Infinity)).toBe(false);
    expect(realValuedNumberQ(-Infinity)).toBe(false);
    expect(realValuedNumberQ(BigNumber.fromNumber(NaN))).toBe(false);
    expect(realValuedNumberQ(BigNumber.fromNumber(-Infinity))).toBe(false);
    expect(realValuedNumberQ(new Complex(Infinity, 0))).toBe(false);
    expect(realValuedNumberQ(new Complex(NaN, 0))).toBe(false);

    // Non-numbers -> false (never throws)
    expect(realValuedNumberQ('3')).toBe(false);
    expect(realValuedNumberQ(null)).toBe(false);
    expect(realValuedNumberQ(undefined)).toBe(false);
    expect(realValuedNumberQ({})).toBe(false);
    expect(realValuedNumberQ([1])).toBe(false);
  });
});

describe('NUMBERS-1 (#1607): realExponent differential oracle & edge cases', () => {
  it('matches mpmath 1.3.0 oracle across numbers and bases within 1e-12 relative tolerance', () => {
    for (const row of oracle.realExponentNumbers) {
      const got = realExponent(row.x, row.base);
      if (row.expected === 0) {
        expect(got).toBe(0);
      } else {
        const relErr = Math.abs(got - row.expected) / Math.abs(row.expected);
        expect(relErr, `realExponent(${row.x}, ${row.baseLabel})`).toBeLessThan(1e-12);
      }
    }
  });

  it('matches mpmath oracle for huge bigint and Fraction inputs without overflow', () => {
    for (const row of oracle.realExponentExact) {
      const num = BigInt(row.num);
      const den = BigInt(row.den);
      const input: PrecisionScalar = den === 1n ? num : new Fraction(num, den);
      const got = realExponent(input, row.base);
      const relErr = Math.abs(got - row.expected) / Math.max(1, Math.abs(row.expected));
      expect(relErr, row.label).toBeLessThan(1e-12);
    }
    expect(realExponent(10n ** 500n, 10)).toBe(500);
    expect(realExponent(2n ** 1000n, 2)).toBe(1000);
  });

  it('matches mpmath oracle for Complex and BigNumber inputs', () => {
    for (const row of oracle.realExponentComplex) {
      const got = realExponent(new Complex(row.re, row.im), row.base);
      if (row.expected === 0) {
        expect(got).toBe(0);
      } else {
        const relErr = Math.abs(got - row.expected) / Math.abs(row.expected);
        expect(relErr).toBeLessThan(1e-12);
      }
    }
    // Huge BigNumber beyond IEEE-754 double range
    expect(realExponent(BigNumber.parse('1e500'))).toBe(500);
    expect(realExponent(BigNumber.parse('-1e-500'))).toBe(-500);
    expect(realExponent(BigNumber.parse('1'))).toBe(0);
    expect(realExponent(BigNumber.parse('-1'))).toBe(0);
    expect(realExponent(BigNumber.parse('8'), 2)).toBe(3);
    expect(realExponent(minNumber)).toBe(-9.007e15);
  });

  it('handles 0, non-finite values, and rejects invalid bases/types', () => {
    expect(realExponent(0)).toBe(-Infinity);
    expect(realExponent(-0)).toBe(-Infinity);
    expect(realExponent(0n)).toBe(-Infinity);
    expect(realExponent(FRACTION_ZERO)).toBe(-Infinity);
    expect(realExponent(bignumber(0))).toBe(-Infinity);
    expect(realExponent(COMPLEX_ZERO)).toBe(-Infinity);

    expect(realExponent(Infinity)).toBe(Infinity);
    expect(realExponent(-Infinity)).toBe(Infinity);
    expect(realExponent(BigNumber.fromNumber(Infinity))).toBe(Infinity);
    expect(realExponent(new Complex(Infinity, 1))).toBe(Infinity);
    expect(Number.isNaN(realExponent(NaN))).toBe(true);
    expect(Number.isNaN(realExponent(BigNumber.fromNumber(NaN)))).toBe(true);
    expect(Number.isNaN(realExponent(new Complex(NaN, 1)))).toBe(true);

    // Overflow-safe Complex near MAX_VALUE
    const hugeC = realExponent(new Complex(1e308, 1e308), 10);
    expect(Math.abs(hugeC - (308 + Math.log10(Math.SQRT2)))).toBeLessThan(1e-12);

    expect(() => realExponent(10, 0)).toThrow(RangeError);
    expect(() => realExponent(10, -2)).toThrow(RangeError);
    expect(() => realExponent(10, 1)).toThrow(RangeError);
    expect(() => realExponent(10, NaN)).toThrow(RangeError);
    expect(() => realExponent(10, Infinity)).toThrow(RangeError);
    expect(() => realExponent(10, invalidAs<number>('10'))).toThrow(TypeError);
    expect(() => realExponent(invalidAs<PrecisionScalar>('10'))).toThrow(TypeError);
  });
});

describe('NUMBERS-1 (#1607): numeratorDenominator differential oracle & edge cases', () => {
  it('matches SymPy 1.14.0 Rational for exact IEEE-754 floats', () => {
    for (const row of oracle.numeratorDenominatorFloats) {
      const [num, den] = numeratorDenominator(row.x);
      expect(num).toBe(BigInt(row.num));
      expect(den).toBe(BigInt(row.den));
      expect(den).toBeGreaterThan(0n);
    }
  });

  it('matches SymPy 1.14.0 Rational for exact decimal BigNumbers and Fractions', () => {
    for (const row of oracle.numeratorDenominatorDecimals) {
      const input: RationalInput = row.s.includes('/')
        ? new Fraction(row.s)
        : BigNumber.parse(row.s);
      const [num, den] = numeratorDenominator(input);
      expect(num).toBe(BigInt(row.num));
      expect(den).toBe(BigInt(row.den));
    }
    expect(numeratorDenominator(new Fraction(-6, 9))).toEqual([-2n, 3n]);
    expect(numeratorDenominator(42n)).toEqual([42n, 1n]);
    expect(numeratorDenominator(-0)).toEqual([0n, 1n]);
    // Subnormal binary64 exact dyadic: 5e-324 = 2^-1074
    expect(numeratorDenominator(Number.MIN_VALUE)).toEqual([1n, 1n << 1074n]);
  });

  it('rejects non-finite and non-rational inputs with clear errors', () => {
    expect(() => numeratorDenominator(NaN)).toThrow(RangeError);
    expect(() => numeratorDenominator(Infinity)).toThrow(RangeError);
    expect(() => numeratorDenominator(-Infinity)).toThrow(RangeError);
    expect(() => numeratorDenominator(BigNumber.fromNumber(NaN))).toThrow(RangeError);
    expect(() => numeratorDenominator(BigNumber.fromNumber(Infinity))).toThrow(RangeError);
    expect(() => numeratorDenominator(invalidAs<RationalInput>('1/2'))).toThrow(TypeError);
    expect(() => numeratorDenominator(invalidAs<RationalInput>(new Complex(1, 2)))).toThrow(
      TypeError
    );
  });
});

describe('NUMBERS-1 (#1607): precision, accuracy, setPrecision, setAccuracy', () => {
  it('precision and accuracy match mpmath oracle on doubles, Complex, exact types, and collections', () => {
    for (const row of oracle.accuracyDoubles) {
      expect(precision(row.x)).toBe(row.precision);
      const acc = accuracy(row.x);
      expect(Math.abs(acc - row.accuracy) / Math.max(1, Math.abs(row.accuracy))).toBeLessThan(
        1e-12
      );
      // Wolfram identity: precision(x) - accuracy(x) === log10(|x|)
      expect(Math.abs(precision(row.x) - acc - Math.log10(Math.abs(row.x)))).toBeLessThan(1e-12);
    }

    for (const row of oracle.accuracyComplex) {
      const z = new Complex(row.re, row.im);
      expect(precision(z)).toBe(row.precision);
      expect(Math.abs(accuracy(z) - row.accuracy) / Math.abs(row.accuracy)).toBeLessThan(1e-12);
    }

    // Machine zero accuracy = -log10(minMachineNumber) = 1022 * log10(2)
    expect(precision(0)).toBe(machinePrecision);
    expect(
      Math.abs(accuracy(0) - oracle.constants.machineZeroAccuracy) /
        oracle.constants.machineZeroAccuracy
    ).toBeLessThan(1e-12);
    expect(accuracy(COMPLEX_ZERO)).toBe(accuracy(0));

    // Exact types -> Infinity
    expect(precision(0n)).toBe(Infinity);
    expect(precision(42n)).toBe(Infinity);
    expect(precision(new Fraction(3, 7))).toBe(Infinity);
    expect(accuracy(0n)).toBe(Infinity);
    expect(accuracy(new Fraction(3, 7))).toBe(Infinity);

    // Non-finite
    expect(Number.isNaN(precision(NaN))).toBe(true);
    expect(Number.isNaN(accuracy(NaN))).toBe(true);
    expect(precision(Infinity)).toBe(Infinity);
    expect(accuracy(-Infinity)).toBe(Infinity);
    expect(Number.isNaN(precision(BigNumber.fromNumber(NaN)))).toBe(true);
    expect(precision(BigNumber.fromNumber(Infinity))).toBe(Infinity);

    // Plain BigNumber digit queries
    expect(precision(bignumber('1.2345'))).toBe(5);
    expect(precision(bignumber('1.50'))).toBe(2);
    expect(precision(bignumber('100'))).toBe(3);
    expect(precision(bignumber('0'))).toBe(0);
    expect(accuracy(bignumber('0'))).toBe(0);
    expect(Math.abs(accuracy(bignumber('1.2345')) - (5 - Math.log10(1.2345)))).toBeLessThan(1e-12);

    // Collections -> minimum across elements; empty -> Infinity
    expect(precision([])).toBe(Infinity);
    expect(accuracy([])).toBe(Infinity);
    expect(precision([1n, new Fraction(1, 2)])).toBe(Infinity);
    expect(precision([1n, new Fraction(1, 2), 3.14])).toBe(machinePrecision);
    expect(precision([3.14, bignumber('1.2345')])).toBe(5);
    expect(precision(new Float64Array([1.5, 2.5]))).toBe(machinePrecision);
    expect(precision(new Float64Array([]))).toBe(Infinity);
    expect(Number.isNaN(precision([1.5, NaN]))).toBe(true);
    expect(accuracy([1.0, 100.0])).toBeCloseTo(machinePrecision - 2, 12);
  });

  it('setPrecision matches mpmath/Decimal oracle and tracks per-value precision', () => {
    for (const row of oracle.setPrecision) {
      const input: PrecisionInput =
        row.kind === 'float'
          ? (row.input as number)
          : new Fraction((row.input as number[])[0]!, (row.input as number[])[1]!);
      const res = setPrecision(input, row.p);
      expect(isBigNumber(res), row.label).toBe(true);
      if (isBigNumber(res)) {
        expect(res.toString(), row.label).toBe(row.expectedStr);
        expect(precision(res), row.label).toBe(row.p);
        expect(
          Math.abs(accuracy(res) - row.expectedAccuracy) /
            Math.max(1, Math.abs(row.expectedAccuracy)),
          row.label
        ).toBeLessThan(1e-12);
      }
    }

    // Padding an exact short BigNumber records the higher precision without mutating input
    const orig = bignumber('1.5');
    const padded = setPrecision(orig, 10);
    expect(isBigNumber(padded)).toBe(true);
    expect(precision(orig)).toBe(2);
    expect(precision(padded as BigNumber)).toBe(10);

    // p === Infinity exactifies to Fraction
    const exact01 = setPrecision(0.1, Infinity);
    expect(isFraction(exact01)).toBe(true);
    if (isFraction(exact01)) {
      expect(exact01.numerator).toBe(3602879701896397n);
      expect(exact01.denominator).toBe(36028797018963968n);
      expect(precision(exact01)).toBe(Infinity);
    }
    const exactBn = setPrecision(bignumber('0.1'), Infinity);
    expect(isFraction(exactBn)).toBe(true);
    if (isFraction(exactBn)) {
      expect(exactBn.numerator).toBe(1n);
      expect(exactBn.denominator).toBe(10n);
    }

    // p === machinePrecision converts to double
    const mach = setPrecision(bignumber('3.14159265358979323846'), machinePrecision);
    expect(typeof mach).toBe('number');
    expect(mach).toBe(Math.PI);
    expect(precision(mach as number)).toBe(machinePrecision);

    // Zero at precision p -> 0 with precision 0 and accuracy p (Wolfram SetPrecision[0, p])
    const z10 = setPrecision(0, 10);
    expect(isBigNumber(z10) && z10.isZero()).toBe(true);
    expect(precision(z10 as BigNumber)).toBe(0);
    expect(accuracy(z10 as BigNumber)).toBe(10);

    // p === 0 collapses to arbitrary-precision zero with accuracy -log10(|x|)
    const collapsed = setPrecision(100, 0);
    expect(isBigNumber(collapsed) && collapsed.isZero()).toBe(true);
    expect(precision(collapsed as BigNumber)).toBe(0);
    expect(accuracy(collapsed as BigNumber)).toBe(-2);

    // Complex with reduced precision (4 sig digits -> 3 decimal places shared by re & im)
    const cz = setPrecision(new Complex(1.234567, 0.0012345), 4);
    expect(isComplex(cz)).toBe(true);
    if (isComplex(cz)) {
      expect(cz.re).toBeCloseTo(1.235, 10);
      expect(cz.im).toBeCloseTo(0.001, 10);
      expect(precision(cz)).toBe(4);
    }

    // Recursive array transformation
    const arr = setPrecision([new Fraction(1, 3), 0.5], 6);
    expect(Array.isArray(arr)).toBe(true);
    if (Array.isArray(arr)) {
      expect((arr[0] as BigNumber).toString()).toBe('0.333333');
      expect(precision(arr[1] as BigNumber)).toBe(6);
    }
  });

  it('setAccuracy handles positive, negative, zero, and infinite accuracies', () => {
    const r2 = setAccuracy(123.456789, 2);
    expect(isBigNumber(r2)).toBe(true);
    if (isBigNumber(r2)) {
      expect(r2.toString()).toBe('123.46');
      expect(accuracy(r2)).toBe(2);
      expect(precision(r2)).toBeCloseTo(2 + Math.log10(123.46), 12);
    }

    // Negative accuracy (rounds tens/hundreds)
    const rNeg = setAccuracy(bignumber('123456.7'), -2);
    expect(isBigNumber(rNeg)).toBe(true);
    if (isBigNumber(rNeg)) {
      expect(rNeg.toString()).toBe('123500');
      expect(accuracy(rNeg)).toBe(-2);
      expect(precision(rNeg)).toBeCloseTo(-2 + Math.log10(123500), 12);
    }

    // Fraction at high decimal accuracy
    const frac20 = setAccuracy(new Fraction(1, 3), 20);
    expect(isBigNumber(frac20)).toBe(true);
    if (isBigNumber(frac20)) {
      expect(frac20.toString()).toBe('0.33333333333333333333');
      expect(accuracy(frac20)).toBe(20);
      expect(precision(frac20)).toBeCloseTo(20 + Math.log10(1 / 3), 12);
    }

    // Coarser accuracy than magnitude collapses to arbitrary-precision zero with accuracy a
    const under = setAccuracy(0.001, 1);
    expect(isBigNumber(under) && under.isZero()).toBe(true);
    expect(accuracy(under as BigNumber)).toBe(1);
    expect(precision(under as BigNumber)).toBe(0);

    // Zero with accuracy
    const zAcc = setAccuracy(0, 12);
    expect(isBigNumber(zAcc) && zAcc.isZero()).toBe(true);
    expect(accuracy(zAcc as BigNumber)).toBe(12);
    expect(precision(zAcc as BigNumber)).toBe(0);

    // Infinite accuracy exactifies to Fraction
    const exact = setAccuracy(0.25, Infinity);
    expect(isFraction(exact)).toBe(true);
    if (isFraction(exact)) {
      expect([exact.numerator, exact.denominator]).toEqual([1n, 4n]);
    }
  });

  it('rejects invalid precision/accuracy arguments with TypeError or RangeError', () => {
    expect(() => precision(invalidAs<PrecisionInput>('abc'))).toThrow(TypeError);
    expect(() => accuracy(invalidAs<PrecisionInput>(null))).toThrow(TypeError);
    expect(() => setPrecision(1.5, -1)).toThrow(RangeError);
    expect(() => setPrecision(1.5, NaN)).toThrow(RangeError);
    expect(() => setPrecision(1.5, maxPrecision + 1)).toThrow(RangeError);
    expect(() => setPrecision(1.5, invalidAs<number>('10'))).toThrow(TypeError);
    expect(() => setPrecision(invalidAs<PrecisionInput>({}), 10)).toThrow(TypeError);

    expect(() => setAccuracy(1.5, NaN)).toThrow(RangeError);
    expect(() => setAccuracy(1.5, -Infinity)).toThrow(RangeError);
    expect(() => setAccuracy(1.5, maxPrecision + 1)).toThrow(RangeError);
    expect(() => setAccuracy(1.5, invalidAs<number>('2'))).toThrow(TypeError);
    expect(() => setAccuracy(invalidAs<PrecisionInput>(undefined), 2)).toThrow(TypeError);
  });
});

describe('NUMBERS-1 (#1607): MATLAB-style digits(n?)', () => {
  const initialDigits = digits();

  afterEach(() => {
    digits(initialDigits);
  });

  it('reads current BigNumber precision and updates/returns previous value', () => {
    expect(digits()).toBe(64);
    const prev = digits(30);
    expect(prev).toBe(64);
    expect(digits()).toBe(30);
    expect(BigNumber.precision).toBe(30);
    expect(BigNumber.fromNumber(1).divide(3).toString()).toBe('0.' + '3'.repeat(30));

    const prev2 = digits(prev);
    expect(prev2).toBe(30);
    expect(digits()).toBe(64);
  });

  it('rejects non-integer, out-of-range, or non-number precision values', () => {
    expect(() => digits(0)).toThrow(RangeError);
    expect(() => digits(-5)).toThrow(RangeError);
    expect(() => digits(12.5)).toThrow(RangeError);
    expect(() => digits(NaN)).toThrow(RangeError);
    expect(() => digits(Infinity)).toThrow(RangeError);
    expect(() => digits(maxPrecision + 1)).toThrow(RangeError);
    expect(() => digits(invalidAs<number>('32'))).toThrow(TypeError);
  });
});

describe('NUMBERS-1 (#1607) & #1605 row 2: chop(x, delta)', () => {
  it('replaces sub-threshold inexact numbers with 0 and leaves exact and >= delta intact', () => {
    expect(chop(1e-12)).toBe(0);
    expect(Object.is(chop(-1e-12), 0)).toBe(true);
    expect(chop(1e-10)).toBe(1e-10); // strictly < delta
    expect(chop(-1e-10)).toBe(-1e-10);
    expect(chop(1e-5, 1e-4)).toBe(0);
    expect(chop(1e-3, 1e-4)).toBe(1e-3);
    expect(chop(1e-12, 0)).toBe(1e-12);
    expect(chop(1e300, Infinity)).toBe(0);

    // Non-finite preserved
    expect(Number.isNaN(chop(NaN))).toBe(true);
    expect(chop(Infinity)).toBe(Infinity);
    expect(chop(-Infinity)).toBe(-Infinity);

    // Exact types are NOT chopped (Wolfram Chop semantics)
    expect(chop(1n, 10)).toBe(1n);
    const tinyFrac = new Fraction(1n, 10n ** 20n);
    expect(chop(tinyFrac)).toBe(tinyFrac);
  });

  it('chops Complex real and imaginary parts independently', () => {
    const c1 = chop(new Complex(1, 1e-15));
    expect(c1.re).toBe(1);
    expect(c1.im).toBe(0);

    const c2 = chop(new Complex(-1e-14, 2.5));
    expect(c2.re).toBe(0);
    expect(c2.im).toBe(2.5);

    const c3 = chop(new Complex(1e-12, -1e-13));
    expect(c3.re).toBe(0);
    expect(c3.im).toBe(0);

    const c4 = chop(new Complex(NaN, 1e-15));
    expect(Number.isNaN(c4.re)).toBe(true);
    expect(c4.im).toBe(0);
  });

  it('chops BigNumber, nested arrays, and typed arrays recursively', () => {
    expect(chop(BigNumber.parse('1e-15')).isZero()).toBe(true);
    expect(chop(BigNumber.parse('-1e-15')).isZero()).toBe(true);
    expect(chop(BigNumber.parse('1e-8')).toString()).toBe('0.00000001');
    expect(chop(BigNumber.fromNumber(NaN)).isNaN()).toBe(true);
    expect(chop(BigNumber.fromNumber(Infinity)).isInfinite()).toBe(true);

    expect(chop([1e-12, 2.5, [-1e-15, 0.01]])).toEqual([0, 2.5, [0, 0.01]]);
    expect(chop([])).toEqual([]);

    const f64 = chop(new Float64Array([1e-15, -2.5, 1e-9]));
    expect(f64).toBeInstanceOf(Float64Array);
    expect([...f64]).toEqual([0, -2.5, 1e-9]);

    const f32 = chop(new Float32Array([1e-12, 3.0]));
    expect(f32).toBeInstanceOf(Float32Array);
    expect([...f32]).toEqual([0, 3]);
  });

  it('rejects invalid delta or unsupported values with clear errors', () => {
    expect(() => chop(1.0, -1e-10)).toThrow(RangeError);
    expect(() => chop(1.0, NaN)).toThrow(RangeError);
    expect(() => chop(1.0, invalidAs<number>('1e-10'))).toThrow(TypeError);
    expect(() => chop(invalidAs<ChopInput>('hello'))).toThrow(TypeError);
    expect(() => chop(invalidAs<ChopInput>(null))).toThrow(TypeError);
  });
});
