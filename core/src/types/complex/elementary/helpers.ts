/** A writable complex result. */
export interface ComplexOut {
  re: number;
  im: number;
}

export const DBL_EPSILON = 2 ** -52;

export const RECIP_EPSILON = 2 ** 52;

/** Hull et al. suggest 1.5; catrig.c measured 10 as more accurate. */
export const A_CROSSOVER = 10;

/** Hull et al. */
export const B_CROSSOVER = 0.6417;

export const FOUR_SQRT_MIN = 2 ** -509;

export const QUARTER_SQRT_MAX = 2 ** 509;

export const SQRT_MIN = 2 ** -511;

export const SQRT_6_EPSILON = 3.6500241499888574e-8;

export const SQRT_3_EPSILON = 2.580956827951785e-8;

export const PIO2 = Math.PI / 2;

export const DBL_MAX = Number.MAX_VALUE;

/** True for −0 and for every negative number (the IEEE sign bit). */
export function signbit(x: number): boolean {
  return x < 0 || (x === 0 && 1 / x < 0);
}

/** |a| with the sign bit of b. */
function copysign(a: number, b: number): number {
  const m = a < 0 || (a === 0 && 1 / a < 0) ? -a : a;
  return signbit(b) ? -m : m;
}

/**
 * √(a² + b²): the direct formula where the larger part is in [2^-500, 2^500] (no square can
 * overflow, and a square that underflows is below an ulp of the other), else `Math.hypot`. Both
 * are within about an ulp; the direct form is several times faster on V8 and JavaScriptCore.
 */
function hypot(a: number, b: number): number {
  const aa = a < 0 ? -a : a;
  const ab = b < 0 ? -b : b;
  const m = aa > ab ? aa : ab;
  if (m < 2 ** 500 && m > 2 ** -500) return Math.sqrt(a * a + b * b);
  return Math.hypot(a, b);
}

/** `x · 2^k` for any integer k in about ±2300, by factors that are themselves finite doubles. */
export function scalePow2(x: number, k: number): number {
  let v = x;
  let e = k;
  while (e > 1000) {
    v *= 2 ** 1000;
    e -= 1000;
  }
  while (e < -1000) {
    v *= 2 ** -1000;
    e += 1000;
  }
  return v * 2 ** e;
}

export { copysign as copyComponentSign, hypot as componentHypot };
