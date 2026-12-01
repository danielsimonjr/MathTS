import { BigNumber, Fraction, isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { factory } from '../utils/factory.js';
import type { Matrix, Complex, TypedFunction } from '../types.js';

const name = 'zpk2tf';

const dependencies = ['typed', 'add', 'multiply', 'Complex', 'number'];

/**
 * Transfer function representation [numerator, denominator]
 */
export type TransferFunction = [Complex[], Complex[]];

/**
 * Zero, pole, or gain value (can be number, Complex, or BigNumber)
 */
export type ZPKValue = number | Complex | { type: string; re?: number; im?: number };

/** A real root or gain of an exact type: the coefficients are then of that type. */
export type ZPKExactValue = bigint | Fraction | BigNumber;

/** The transfer function of exact real roots: coefficients of the roots' type. */
export type ExactTransferFunction<T extends ZPKExactValue> = [T[], T[]];

/** Call signatures of `zpk2tf` (zeros, poles, optional gain defaulting to 1). */
interface Zpk2tfOverloads {
  (z: bigint[], p: bigint[], k?: bigint | number): ExactTransferFunction<bigint>;
  (
    z: (bigint | Fraction)[],
    p: (bigint | Fraction)[],
    k?: bigint | number | Fraction
  ): ExactTransferFunction<Fraction>;
  (
    z: (bigint | BigNumber)[],
    p: (bigint | BigNumber)[],
    k?: bigint | number | BigNumber
  ): ExactTransferFunction<BigNumber>;
  (z: ZPKValue[], p: ZPKValue[], k?: number): TransferFunction;
  (z: Matrix, p: Matrix, k?: number): TransferFunction;
}

/** `zpk2tf` with its precise call signatures; still a `TypedFunction`. */
export type Zpk2tfFunction = Zpk2tfOverloads & TypedFunction;

export const createZpk2tf = /* #__PURE__ */ factory(
  name,
  dependencies,
  // The deps are untyped (`any`), so the result is declared: without it the export
  // inherits `any` from `typed(...)` instead of being a TypedFunction like the rest.
  ({ typed, add, multiply, Complex, number }): Zpk2tfFunction => {
    /**
     * Compute the transfer function of a zero-pole-gain model.
     *
     * Syntax:
     *      math.zpk2tf(z, p, k)
     *
     * Examples:
     *    math.zpk2tf([1, 2], [-1, -2], 1)    // returns [[1, -3, 2], [1, 3, 2]]
     *
     * See also:
     *   freqz
     *
     * @param {Array} z Array of zeros values
     * @param {Array} p Array of poles values
     * @param {number} k Gain value
     * @return {Array} Two dimensional array containing the numerator (first row) and denominator (second row) polynomials
     *
     */
    // `Complex` is injected as the core class (not complex.js' callable factory), so it needs `new`.
    const mkComplex = (re: number, im: number): Complex => new Complex(re, im) as Complex;

    const zpk2tf = typed(name, {
      'Array,Array,number': function (z: ZPKValue[], p: ZPKValue[], k: number): ZpkResult {
        return _zpk2tfOf(z, p, k);
      },
      'Array,Array,bigint | Fraction | BigNumber': function (
        z: ZPKValue[],
        p: ZPKValue[],
        k: ZPKExactValue
      ): ZpkResult {
        return _zpk2tfOf(z, p, k);
      },
      'Array,Array': function (z: ZPKValue[], p: ZPKValue[]): ZpkResult {
        return _zpk2tfOf(z, p, undefined);
      },
      'Matrix,Matrix,number | bigint | Fraction | BigNumber': function (
        z: Matrix,
        p: Matrix,
        k: number | ZPKExactValue
      ): ZpkResult {
        return _zpk2tfOf(z.valueOf() as ZPKValue[], p.valueOf() as ZPKValue[], k);
      },
      'Matrix,Matrix': function (z: Matrix, p: Matrix): ZpkResult {
        return _zpk2tfOf(z.valueOf() as ZPKValue[], p.valueOf() as ZPKValue[], undefined);
      },
    }) as unknown as Zpk2tfFunction;
    return zpk2tf;

    /**
     * The exact route when every root is a real of an exact type (bigint, Fraction, BigNumber)
     * and the gain is one too or a number: the expansion is done in that type, so
     * `zpk2tf([1n, 2n], [-1n, -2n])` is `[[1n, -3n, 2n], [1n, 3n, 2n]]` (#1878). Before, every
     * root was read through `.re` / `.im`, which a bigint or a Fraction lacks, and the
     * coefficients were NaN. Any other input takes the Complex route of mathjs.
     */
    function _zpk2tfOf(
      z: ZPKValue[],
      p: ZPKValue[],
      k: number | ZPKExactValue | undefined
    ): ZpkResult {
      const exact = exactField([...z, ...p], k);
      if (exact !== undefined) {
        const gain = k === undefined ? exact.one : exact.of(k);
        const num = expand(exact, z.map(exact.of)).map((c) => exact.mul(c, gain));
        return [num, expand(exact, p.map(exact.of))];
      }
      const kNumber = k === undefined ? 1 : typeof k === 'number' ? k : (number(k) as number);
      return _zpk2tf(z.map(asInexact), p.map(asInexact), kNumber);
    }

    /** A root for the Complex route: an exact real is read as a number. */
    function asInexact(v: ZPKValue): ZPKValue {
      return typeof v === 'bigint' || isFraction(v) ? (number(v) as number) : v;
    }

    /**
     * Internal implementation of zpk2tf conversion
     * @param z - Array of zeros
     * @param p - Array of poles
     * @param k - Gain
     * @returns Transfer function [numerator, denominator]
     */
    function _zpk2tf(z: ZPKValue[], p: ZPKValue[], k: number): TransferFunction {
      // Convert bignumbers to numbers if present
      if (z.some((el) => (el as { type?: string }).type === 'BigNumber')) {
        z = z.map((el) => number(el));
      }
      if (p.some((el) => (el as { type?: string }).type === 'BigNumber')) {
        p = p.map((el) => number(el));
      }

      let num: Complex[] = [mkComplex(1, 0) as Complex];
      let den: Complex[] = [mkComplex(1, 0) as Complex];

      // Build numerator polynomial from zeros
      // Each zero contributes a factor (s - zero) to the polynomial
      for (let i = 0; i < z.length; i++) {
        let zero: Complex = z[i] as Complex;
        if (typeof zero === 'number') zero = mkComplex(zero, 0) as Complex;
        num = _multiply(num, [
          mkComplex(1, 0) as Complex,
          mkComplex(-zero.re, -zero.im) as Complex,
        ]);
      }

      // Build denominator polynomial from poles
      // Each pole contributes a factor (s - pole) to the polynomial
      for (let i = 0; i < p.length; i++) {
        let pole: Complex = p[i] as Complex;
        if (typeof pole === 'number') pole = mkComplex(pole, 0) as Complex;
        den = _multiply(den, [
          mkComplex(1, 0) as Complex,
          mkComplex(-pole.re, -pole.im) as Complex,
        ]);
      }

      // Apply gain to numerator
      for (let i = 0; i < num.length; i++) {
        num[i] = multiply(num[i], k) as Complex;
      }

      return [num, den];
    }

    /**
     * Multiply two polynomials represented as coefficient arrays
     * @param a - First polynomial coefficients
     * @param b - Second polynomial coefficients
     * @returns Product polynomial coefficients
     */
    function _multiply(a: Complex[], b: Complex[]): Complex[] {
      const c: Complex[] = [];

      // Polynomial multiplication using convolution
      for (let i = 0; i < a.length + b.length - 1; i++) {
        c[i] = mkComplex(0, 0) as Complex;
        for (let j = 0; j < a.length; j++) {
          if (i - j >= 0 && i - j < b.length) {
            c[i] = add(c[i], multiply(a[j], b[i - j])) as Complex;
          }
        }
      }
      return c;
    }
  }
);

/** The value `zpk2tf` returns: Complex coefficients, or coefficients of the roots' exact type. */
type ZpkResult = TransferFunction | ExactTransferFunction<ZPKExactValue>;

/** Exact arithmetic of one type: its 1, a conversion into it, its product and difference. */
interface ExactField {
  readonly one: ZPKExactValue;
  of(v: unknown): ZPKExactValue;
  mul(a: ZPKExactValue, b: ZPKExactValue): ZPKExactValue;
  sub(a: ZPKExactValue, b: ZPKExactValue): ZPKExactValue;
}

const BIGINT_FIELD: ExactField = {
  one: 1n,
  of: (v) => (typeof v === 'number' ? BigInt(v) : (v as bigint)),
  mul: (a, b) => (a as bigint) * (b as bigint),
  sub: (a, b) => (a as bigint) - (b as bigint),
};

const FRACTION_FIELD: ExactField = {
  one: new Fraction(1n, 1n),
  of: (v) => (isFraction(v) ? v : new Fraction(v as bigint | number)),
  mul: (a, b) => (a as Fraction).multiply(b as Fraction),
  sub: (a, b) => (a as Fraction).subtract(b as Fraction),
};

const BIGNUMBER_FIELD: ExactField = {
  one: BigNumber.fromNumber(1),
  of: (v) =>
    isBigNumber(v)
      ? v
      : typeof v === 'bigint'
        ? BigNumber.fromBigInt(v)
        : BigNumber.fromNumber(v as number),
  mul: (a, b) => (a as BigNumber).times(b as BigNumber),
  sub: (a, b) => (a as BigNumber).minus(b as BigNumber),
};

/**
 * The exact type the roots and the gain share, or undefined when a root is a number, a Complex
 * or anything else, or Fractions meet BigNumbers (no exact common type). bigint roots with a
 * non-integer number gain are expanded in Fractions; a number gain is otherwise read into the
 * roots' type.
 */
function exactField(roots: readonly unknown[], k: unknown): ExactField | undefined {
  let fraction = false;
  let big = false;
  for (const r of roots) {
    if (isFraction(r)) fraction = true;
    else if (isBigNumber(r)) big = true;
    else if (typeof r !== 'bigint') return undefined;
  }
  if (isFraction(k)) fraction = true;
  else if (isBigNumber(k)) big = true;
  else if (typeof k === 'number') {
    if (!Number.isFinite(k)) return undefined;
    if (!Number.isInteger(k) && !big) fraction = true;
  } else if (k !== undefined && typeof k !== 'bigint') return undefined;
  if (fraction && big) return undefined;
  return big ? BIGNUMBER_FIELD : fraction ? FRACTION_FIELD : BIGINT_FIELD;
}

/** The coefficients of the product of `(x - r)` over the roots, highest power first. */
function expand(field: ExactField, roots: readonly ZPKExactValue[]): ZPKExactValue[] {
  const zero = field.sub(field.one, field.one);
  let poly: ZPKExactValue[] = [field.one];
  for (const r of roots) {
    // (c0 x^n + ... + cn)(x - r): the new c_i = c_i - r c_{i-1}
    const next: ZPKExactValue[] = [...poly, zero];
    for (let i = 1; i < next.length; i++) next[i] = field.sub(next[i]!, field.mul(r, poly[i - 1]!));
    poly = next;
  }
  return poly;
}
