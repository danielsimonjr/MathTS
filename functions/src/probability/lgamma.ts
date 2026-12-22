/* eslint-disable no-loss-of-precision */

// References
// ----------
// [1] Hare, "Computing the Principal Branch of log-Gamma", Journal of Algorithms, 1997.
// [2] https://math.stackexchange.com/questions/1338753/how-do-i-calculate-values-for-gamma-function-with-complex-arguments

import {
  bigintToNumber,
  lgammaNumber,
  lnSqrt2PI,
  factory,
} from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { logSinPiForReflection } from './log-sin-pi.js';

// Type definitions for lgamma
interface ComplexType {
  re: number;
  im: number;
  isNaN(): boolean;
  mul(n: number | ComplexType): ComplexType;
  div(n: number | ComplexType): ComplexType;
  add(n: number | ComplexType): ComplexType;
  sub(n: number | ComplexType): ComplexType;
  neg(): ComplexType;
  sin(): ComplexType;
  log(): ComplexType;
  conjugate(): ComplexType;
}

interface ComplexConstructor {
  new (re: number, im?: number): ComplexType;
}

interface LgammaDependencies {
  Complex: ComplexConstructor;
  typed: TypedFunction;
}

const name = 'lgamma';
const dependencies = ['Complex', 'typed'];

// Stirling series is non-convergent, we need to use the recurrence `lgamma(z) = lgamma(z+1) - log z` to get
// sufficient accuracy.
//
// These two values are copied from Scipy implementation:
// https://github.com/scipy/scipy/blob/v1.8.0/scipy/special/_loggamma.pxd#L37
const SMALL_RE = 7;
const SMALL_IM = 7;
const LOGPI = 1.1447298858494001741434262; // log(pi)
const REFLECTION = 0.1;

/**
 * The coefficients are B[2*n]/(2*n*(2*n - 1)) where B[2*n] is the (2*n)th Bernoulli number. See (1.1) in [1].
 *
 * If you cannot access the paper, can also get these values from the formula in [2].
 *
 *    1 /     12 = 0.00833333333333333333333333333333
 *    1 /    360 = 0.00277777777777777777777777777778
 * ...
 * 3617 / 133400 = 0.02955065359477124183006535947712
 */
const STIRLING_COEFFS = [
  -2.955065359477124183e-2, 6.4102564102564102564e-3, -1.9175269175269175269e-3,
  8.4175084175084175084e-4, -5.952380952380952381e-4, 7.9365079365079365079e-4,
  -2.7777777777777777778e-3, 8.3333333333333333333e-2,
];

function cMul(
  a: { re: number; im: number },
  b: { re: number; im: number }
): { re: number; im: number } {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cDiv(
  a: { re: number; im: number },
  b: { re: number; im: number }
): { re: number; im: number } {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

function cLog(z: { re: number; im: number }): { re: number; im: number } {
  return { re: Math.log(Math.hypot(z.re, z.im)), im: Math.atan2(z.im, z.re) };
}

function evalComplexLgammaReIm(
  reIn: number,
  imIn: number,
  evaluateReal: (value: number) => number,
  compatibility: boolean
): { re: number; im: number } {
  function lgammaStirling(z: { re: number; im: number }): { re: number; im: number } {
    // formula ref in [2]
    // computation ref:
    // https://github.com/scipy/scipy/blob/v1.8.0/scipy/special/_loggamma.pxd#L101
    const lz = cLog(z);
    const leftMul = cMul({ re: z.re - 0.5, im: z.im }, lz);
    const leftPart = { re: leftMul.re - z.re + lnSqrt2PI, im: leftMul.im - z.im };
    const rz = cDiv({ re: 1, im: 0 }, z);
    const rzz = cDiv(rz, z);

    let a = STIRLING_COEFFS[0];
    let b = STIRLING_COEFFS[1];
    const r = 2 * rzz.re;
    const s = rzz.re * rzz.re + rzz.im * rzz.im;

    for (let i = 2; i < 8; i++) {
      const tmp = b;
      b = -s * a + STIRLING_COEFFS[i];
      a = r * a + tmp;
    }

    const rightPart = cMul(rz, { re: rzz.re * a + b, im: rzz.im * a });
    return { re: leftPart.re + rightPart.re, im: leftPart.im + rightPart.im };
  }

  function lgammaRecurrence(zIn: { re: number; im: number }): { re: number; im: number } {
    // computation ref:
    // https://github.com/scipy/scipy/blob/v1.8.0/scipy/special/_loggamma.pxd#L78
    let signflips = 0;
    let sb = 0;
    let shiftprod = zIn;
    let z = { re: zIn.re + 1, im: zIn.im };

    while (z.re <= SMALL_RE) {
      shiftprod = cMul(shiftprod, z);
      const nsb = shiftprod.im < 0 ? 1 : 0;
      if (nsb !== 0 && sb === 0) signflips++;
      sb = nsb;
      z = { re: z.re + 1, im: z.im };
    }

    const st = lgammaStirling(z);
    const lp = cLog(shiftprod);
    return { re: st.re - lp.re, im: st.im - lp.im - signflips * 2 * Math.PI };
  }

  function recur(z: { re: number; im: number }): { re: number; im: number } {
    if (Number.isNaN(z.re) || Number.isNaN(z.im)) {
      return { re: NaN, im: NaN };
    } else if (z.im === 0 && (compatibility || z.re >= 0 || Number.isInteger(z.re))) {
      return { re: evaluateReal(z.re), im: 0 };
    } else if (z.re >= SMALL_RE || Math.abs(z.im) >= SMALL_IM) {
      return lgammaStirling(z);
    } else if (z.re <= REFLECTION) {
      // Reflection formula. see Proposition 3.1 in [1]
      const a = logSinPiForReflection(z.re, z.im);
      const b = recur({ re: 1 - z.re, im: -z.im });
      return { re: LOGPI - a.re - b.re, im: -a.im - b.im };
    } else if (z.im >= 0) {
      return lgammaRecurrence(z);
    } else {
      const c = lgammaRecurrence({ re: z.re, im: -z.im });
      return { re: c.re, im: -c.im };
    }
  }

  return recur({ re: reIn, im: imIn });
}

/**
 * Evaluate the principal branch of `log(Gamma(re + i*im))` matching `scipy.special.loggamma`.
 * Internal helper shared with `signal/` (Fast Hankel Transform).
 *
 * @param re - Real part of argument
 * @param im - Imaginary part of argument
 * @returns `{ re, im }` complex value of `log(Gamma(re + i*im))`
 */
export function logGammaComplexScalar(re: number, im: number): { re: number; im: number } {
  return evalComplexLgammaReIm(re, im, lgammaNumber, false);
}

function lgammaFactory(compatibility = false) {
  const evaluateReal = compatibility
    ? (value: number): number =>
        value < 0 ? NaN : value === Infinity ? Infinity : lgammaNumber(value)
    : lgammaNumber;
  return factory(name, dependencies, ({ Complex: ComplexCtor, typed }: LgammaDependencies) => {
    /**
     * Logarithm of the gamma function for real, positive numbers and complex numbers,
     * using Lanczos approximation for numbers and Stirling series for complex numbers.
     *
     * Syntax:
     *
     *    math.lgamma(n)
     *
     * Examples:
     *
     *    math.lgamma(5)       // returns 3.178053830347945
     *    math.lgamma(0)       // returns Infinity
     *    math.lgamma(-0.5)    // returns NaN
     *    math.lgamma(math.i)  // returns -0.6509231993018536 - 1.8724366472624294i
     *
     * See also:
     *
     *    gamma
     *
     * @param {number | Complex} n   A real or complex number
     * @return {number | Complex}    The log gamma of `n`
     */
    return typed(name, {
      ...(compatibility ? {} : { Array: (arr: number[]) => arr.map(evaluateReal) }),

      number: evaluateReal,
      bigint: (n: bigint): number => evaluateReal(bigintToNumber(n)),
      Complex: (n: ComplexType): ComplexType => {
        const res = evalComplexLgammaReIm(n.re, n.im, evaluateReal, compatibility);
        return new ComplexCtor(res.re, res.im);
      },
      BigNumber: function () {
        // The compat variant keeps the text of mathjs, which its parity tests compare.
        throw new Error(
          `${compatibility ? 'mathjs' : 'MathTS'} doesn't yet provide an implementation of the algorithm lgamma for BigNumber`
        );
      },
    });
  });
}

/** Create the native logarithm of the gamma magnitude. */
export const createLgamma = /* #__PURE__ */ lgammaFactory();

/** Create the mathjs-compatible real and complex log-gamma function. */
export const createCompatLgamma = /* #__PURE__ */ lgammaFactory(true);
