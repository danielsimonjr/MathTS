/**
 * complex.js 2.4.2 direct and inverse trig for mathjs 15.3.0 compat (#1789).
 *
 * mathjs calls complex.js for every Complex trig argument. The native `Complex`
 * of MathTS follows the principal-value conventions with limits at infinity
 * (`tan(i∞) = i`, `csc(0) = ∞`) and signed-zero cuts; complex.js evaluates one
 * closed form per function, which gives `NaN` where that form is `∞/∞` or
 * `0·∞`, and a last digit that follows its own order of operations. Neither is
 * a bug of the other, so the native functions stay as they are and compat ports
 * the complex.js formulas, operation for operation.
 */

import { setFunctionShape } from './function-metadata.js';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { compatDecimalResult } from './bignumber.js';
import { complexJsDirectTrig } from './complex-trig-signatures.js';
import {
  complexJsAcosPair,
  complexJsAsinPair,
  complexJsLog,
  complexJsReciprocal,
} from './complex-js-inverse-hyperbolic.js';

/** complex.js 2.4.2 `atan` on a real–imaginary pair. */
function complexJsAtanPair(re: number, im: number): Complex {
  if (re === 0) {
    if (im === 1) return new Complex(0, Infinity);
    if (im === -1) return new Complex(0, -Infinity);
  }
  const d = re * re + (1.0 - im) * (1.0 - im);
  const t1 = complexJsLog((1 - im * im - re * re) / d, (-2 * re) / d);
  return new Complex(-0.5 * t1.im, 0.5 * t1.re);
}

/** complex.js 2.4.2 `atan`. */
export function complexJsAtan(z: Complex): Complex {
  return complexJsAtanPair(z.re, z.im);
}

/** complex.js 2.4.2 `acot`: `atan` of the reciprocal, and `atan2(1, re)` on the real axis. */
export function complexJsAcot(z: Complex): Complex {
  if (z.im === 0) return new Complex(Math.atan2(1, z.re), 0);
  const r = complexJsReciprocal(z);
  return complexJsAtanPair(r.re, r.im);
}

/** complex.js 2.4.2 `asin`. */
export function complexJsAsin(z: Complex): Complex {
  return complexJsAsinPair(z.re, z.im);
}

/** complex.js 2.4.2 `acos`. */
export function complexJsAcos(z: Complex): Complex {
  return complexJsAcosPair(z.re, z.im);
}

/** complex.js 2.4.2 `tan`: `(sin 2a + i sinh 2b) / (cos 2a + cosh 2b)`. */
export function complexJsTan(z: Complex): Complex {
  const a = 2 * z.re;
  const b = 2 * z.im;
  const d = Math.cos(a) + Math.cosh(b);
  return new Complex(Math.sin(a) / d, Math.sinh(b) / d);
}

/**
 * complex.js 2.4.2 `cot`.
 *
 * `d = cos(2a) - cosh(2b)` keeps the signed zero that `cosh(2·1e-16) === 1`
 * produces, so `cot(0 ± 1e-16 i)` is `NaN ± Infinity i`.
 */
export function complexJsCot(z: Complex): Complex {
  const a = 2 * z.re;
  const b = 2 * z.im;
  const d = Math.cos(a) - Math.cosh(b);
  return new Complex(-Math.sin(a) / d, Math.sinh(b) / d);
}

/** complex.js 2.4.2 `sec`. */
export function complexJsSec(z: Complex): Complex {
  const a = z.re;
  const b = z.im;
  const d = 0.5 * Math.cosh(2 * b) + 0.5 * Math.cos(2 * a);
  return new Complex((Math.cos(a) * Math.cosh(b)) / d, (Math.sin(a) * Math.sinh(b)) / d);
}

/** complex.js 2.4.2 `csc`. */
export function complexJsCsc(z: Complex): Complex {
  const a = z.re;
  const b = z.im;
  const d = 0.5 * Math.cosh(2 * b) - 0.5 * Math.cos(2 * a);
  return new Complex((Math.sin(a) * Math.cosh(b)) / d, (-Math.cos(a) * Math.sinh(b)) / d);
}

/** complex.js 2.4.2 `csch`. */
export function complexJsCsch(z: Complex): Complex {
  const a = z.re;
  const b = z.im;
  const d = Math.cos(2 * b) - Math.cosh(2 * a);
  return new Complex((-2 * Math.sinh(a) * Math.cos(b)) / d, (2 * Math.cosh(a) * Math.sin(b)) / d);
}

/** complex.js 2.4.2 `sech`. */
export function complexJsSech(z: Complex): Complex {
  const a = z.re;
  const b = z.im;
  const d = Math.cos(2 * b) + Math.cosh(2 * a);
  return new Complex((2 * Math.cosh(a) * Math.cos(b)) / d, (-2 * Math.sinh(a) * Math.sin(b)) / d);
}

/** complex.js 2.4.2 `tanh`: `tan` with the parts swapped (`d = cosh 2a + cos 2b`). */
export function complexJsTanh(z: Complex): Complex {
  const t = complexJsTan(new Complex(z.im, z.re));
  return new Complex(t.im, t.re);
}

/** complex.js 2.4.2 `coth`. */
export function complexJsCoth(z: Complex): Complex {
  const a = 2 * z.re;
  const b = 2 * z.im;
  const d = Math.cosh(a) - Math.cos(b);
  return new Complex(Math.sinh(a) / d, -Math.sin(b) / d);
}

/** The complex.js direct trig formulas and their inverses that compat applies to a Complex. */
export const COMPLEX_JS_TRIG = {
  ...complexJsDirectTrig,
  tan: complexJsTan,
  cot: complexJsCot,
  sec: complexJsSec,
  csc: complexJsCsc,
  asin: complexJsAsin,
  acos: complexJsAcos,
  atan: complexJsAtan,
  acot: complexJsAcot,
  tanh: complexJsTanh,
  coth: complexJsCoth,
  sech: complexJsSech,
  csch: complexJsCsch,
};

type UnaryFn = (...args: unknown[]) => unknown;

/** Copy the name, arity and own properties (typed-function signatures) of `from` onto `to`. */
export function copyTrigFunctionSurface(from: UnaryFn, to: UnaryFn): void {
  setFunctionShape(to, from.name, from.length);
  for (const key of Reflect.ownKeys(from)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(from, key);
    if (desc && !Object.hasOwn(to, key)) {
      Object.defineProperty(to, key, desc);
    }
  }
}

/**
 * Route `Complex` inputs through the complex.js formula; leave other types to the factory.
 *
 * @param base - The typed trig factory underlying the compat export.
 * @param mathjs - The complex.js formula for one `Complex` argument.
 * @returns A unary function with the same surface as `base`.
 */
export function wrapCompatTrigComplexBranch(
  base: UnaryFn,
  mathjs: (z: Complex) => Complex
): UnaryFn {
  const wrapped: UnaryFn = (...args: unknown[]) => {
    const x = args[0];
    // A single Complex argument is already a successful dispatch. Other arities
    // and types go through `base` so typed-function still reports those errors.
    if (args.length === 1 && isComplex(x)) {
      return compatDecimalResult(mathjs(x));
    }
    return base(...args);
  };
  copyTrigFunctionSurface(base, wrapped);
  return wrapped;
}

/**
 * mathjs `asin` / `acos` of a number outside `[-1, 1]`.
 *
 * mathjs takes the real function inside `[-1, 1]` or with `predictable`, and
 * complex.js on `Complex(x, 0)` for every other number, `±Infinity` and NaN
 * included (`Complex(NaN, NaN)` at `±Infinity`, `π/2 - ∞i` at `1e300`). Inside
 * the interval, and with `predictable`, the base function returns the `Math`
 * value.
 *
 * @param base - The function that handles every other argument.
 * @param mathjs - The complex.js formula.
 * @param predictable - Whether the owning instance has `predictable: true`.
 * @returns A unary function with the same surface as `base`.
 */
export function wrapCompatArcNumberBranch(
  base: UnaryFn,
  mathjs: (z: Complex) => Complex,
  predictable: () => boolean
): UnaryFn {
  const wrapped: UnaryFn = (...args: unknown[]) => {
    const x = args[0];
    if (args.length === 1 && typeof x === 'number' && !(x >= -1 && x <= 1) && !predictable()) {
      return compatDecimalResult(mathjs(new Complex(x, 0)));
    }
    return base(...args);
  };
  copyTrigFunctionSurface(base, wrapped);
  return wrapped;
}
