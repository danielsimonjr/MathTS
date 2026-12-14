import { acosh, asinh, atanh, cosh, sign, sinh, tanh } from '../../numeric/number.js';

/** Return the inverse cosine of `x`, in radians (`Math.acos`). */
export function acosNumber(x: number): number {
  return Math.acos(x);
}

/** Return the inverse hyperbolic cosine of `x`. */
export function acoshNumber(x: number): number {
  return acosh(x);
}

/** Return the inverse cotangent of `x`, computed as `atan(1 / x)`. */
export function acotNumber(x: number): number {
  return Math.atan(1 / x);
}

/**
 * Return the inverse hyperbolic cotangent of `x`.
 *
 * For a value of `x` that is not finite, the result is 0.
 */
export function acothNumber(x: number): number {
  return Number.isFinite(x) ? (Math.log((x + 1) / x) + Math.log(x / (x - 1))) / 2 : 0;
}

/** Return the inverse cosecant of `x`, computed as `asin(1 / x)`. */
export function acscNumber(x: number): number {
  return Math.asin(1 / x);
}

/** Return the inverse hyperbolic cosecant of `x`, computed from `1 / x`. */
export function acschNumber(x: number): number {
  const xInv = 1 / x;
  return Math.log(xInv + Math.sqrt(xInv * xInv + 1));
}

/** Return the inverse secant of `x`, computed as `acos(1 / x)`. */
export function asecNumber(x: number): number {
  return Math.acos(1 / x);
}

/** Return the inverse hyperbolic secant of `x`, computed from `1 / x`. */
export function asechNumber(x: number): number {
  const xInv = 1 / x;
  const ret = Math.sqrt(xInv * xInv - 1);
  return Math.log(ret + xInv);
}

/** Return the inverse sine of `x`, in radians (`Math.asin`). */
export function asinNumber(x: number): number {
  return Math.asin(x);
}

/** Return the inverse hyperbolic sine of `x`. */
export function asinhNumber(x: number): number {
  return asinh(x);
}

/** Return the inverse tangent of `x`, in radians (`Math.atan`). */
export function atanNumber(x: number): number {
  return Math.atan(x);
}

/** Return the angle, in radians, of the point (`x`, `y`) (`Math.atan2(y, x)`). */
export function atan2Number(y: number, x: number): number {
  return Math.atan2(y, x);
}

/** Return the inverse hyperbolic tangent of `x`. */
export function atanhNumber(x: number): number {
  return atanh(x);
}

/** Return the cosine of `x`, where `x` is in radians (`Math.cos`). */
export function cosNumber(x: number): number {
  return Math.cos(x);
}

/** Return the hyperbolic cosine of `x`. */
export function coshNumber(x: number): number {
  return cosh(x);
}

/** Return the cotangent of `x`, computed as `1 / tan(x)`. */
export function cotNumber(x: number): number {
  return 1 / Math.tan(x);
}

/** Return the hyperbolic cotangent of `x`, computed from `exp(2 * x)`. */
export function cothNumber(x: number): number {
  const e = Math.exp(2 * x);
  return (e + 1) / (e - 1);
}

/** Return the cosecant of `x`, computed as `1 / sin(x)`. */
export function cscNumber(x: number): number {
  return 1 / Math.sin(x);
}

/**
 * Return the hyperbolic cosecant of `x`.
 *
 * For `x` equal to 0, the result is positive infinity.
 */
export function cschNumber(x: number): number {
  // consider values close to zero (+/-)
  if (x === 0) {
    return Number.POSITIVE_INFINITY;
  } else {
    return Math.abs(2 / (Math.exp(x) - Math.exp(-x))) * sign(x);
  }
}

/** Return the secant of `x`, computed as `1 / cos(x)`. */
export function secNumber(x: number): number {
  return 1 / Math.cos(x);
}

/** Return the hyperbolic secant of `x`, computed as `2 / (exp(x) + exp(-x))`. */
export function sechNumber(x: number): number {
  return 2 / (Math.exp(x) + Math.exp(-x));
}

/** Return the sine of `x`, where `x` is in radians (`Math.sin`). */
export function sinNumber(x: number): number {
  return Math.sin(x);
}

/** Return the hyperbolic sine of `x`. */
export function sinhNumber(x: number): number {
  return sinh(x);
}

/** Return the tangent of `x`, where `x` is in radians (`Math.tan`). */
export function tanNumber(x: number): number {
  return Math.tan(x);
}

/** Return the hyperbolic tangent of `x`. */
export function tanhNumber(x: number): number {
  return tanh(x);
}

/**
 * sin(pi x) with the argument reduced EXACTLY before it meets pi.
 *
 * `Math.sin(Math.PI * x)` rounds the product by ulp(pi * x), and next to a nonzero integer m the
 * sine is about pi * (x - m), so the result keeps only log10(|dist| / ulp(pi * x)) digits
 * (`sin(pi * -1.0000001)` is wrong from the tenth digit). Here `x - 2 * round(x / 2)` is exact
 * (a double of at most 53 bits, as the difference of two doubles that share their leading bits),
 * and so is `1 - a` for `a` in [0.5, 1]. The argument of `Math.sin` is then in [0, pi / 2] and
 * computed from an exact difference. The result is exactly 0 at an integer and exactly +-1 at a
 * half-integer. A non-finite x gives NaN. Keep this standalone for worker serialization.
 */
export function sinPiScalar(x: number): number {
  const r = x - 2 * Math.round(x / 2);
  const a = Math.abs(r);
  const s = a > 0.5 ? Math.sin(Math.PI * (1 - a)) : Math.sin(Math.PI * a);
  return s === 0 ? 0 : r < 0 ? -s : s;
}
