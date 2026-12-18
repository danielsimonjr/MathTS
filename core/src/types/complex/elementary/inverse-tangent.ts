import {
  type ComplexOut,
  DBL_EPSILON,
  RECIP_EPSILON,
  SQRT_MIN,
  SQRT_3_EPSILON,
  PIO2,
  signbit,
  copyComponentSign as copysign,
} from './helpers.js';
import { SPLIT_MIN, productError } from './products.js';
import { complexInverseParts } from './division.js';
import { oneMinusSquares } from './reciprocal-composites.js';

// =============================================================================
// atanh, atan (Kahan 1987; catrig.c)
// =============================================================================

/** x² + y², or x² alone when y² would underflow (y ≥ 0, |x| ≥ ε). */
function sumSquares(x: number, y: number): number {
  if (y < SQRT_MIN) return x * x;
  return x * x + y * y;
}

/** Re(1/(x + iy)) = x/(x² + y²) without spurious overflow or underflow (|z| above 2^52). */
function realPartReciprocal(x: number, y: number): number {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ax === Infinity) return 1 / x;
  if (ay === Infinity) return copysign(0, x) / y;
  // Half the mantissa plus a guard bit: past this ratio the smaller square cannot matter.
  if (ax >= ay * 2 ** 27) return 1 / x;
  if (ay >= ax * 2 ** 27) return x / y / y;
  const m = Math.max(ax, ay);
  if (m <= 2 ** 484) return x / (x * x + y * y);
  const scale = 2 ** -Math.floor(Math.log2(m));
  const xs = x * scale;
  const ys = y * scale;
  return (xs / (xs * xs + ys * ys)) * scale;
}

/**
 * atanh(x + iy) into `out` (Kahan 1987 §6, via catrig.c `catanh`):
 *
 *   Re = log1p(4|x| / ((|x| − 1)² + y²))/4,   Im = atan2(2|y|, (1 − |x|)(1 + |x|) − y²)/2,
 *
 * with the input signs restored. The ratio form keeps `Re` accurate near 0 and near the poles
 * ±1. Above 2^52, `atanh(z) = 1/z ± iπ/2` to within an ulp (`realPartReciprocal`); below
 * √(3ε)/2, `atanh(z) = z`. On the cuts (y = ±0, |x| > 1) the sign of the zero picks ±π/2.
 * C99 G.6.2.3 special values; `atanh(±1 ± 0i) = ±∞ ± 0i`.
 */
export function complexAtanhParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (y === 0 && ax <= 1) {
    out.re = Math.atanh(x);
    out.im = y;
    return;
  }
  if (x === 0) {
    out.re = x;
    out.im = Math.atan(y);
    return;
  }
  if (x !== x || y !== y) {
    if (ax === Infinity) {
      out.re = copysign(0, x);
      out.im = y + y;
    } else if (ay === Infinity) {
      out.re = copysign(0, x);
      out.im = copysign(PIO2, y);
    } else {
      out.re = NaN;
      out.im = NaN;
    }
    return;
  }
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    out.re = realPartReciprocal(x, y);
    out.im = copysign(PIO2, y);
    return;
  }
  if (ax < SQRT_3_EPSILON / 2 && ay < SQRT_3_EPSILON / 2) {
    out.re = x;
    out.im = y;
    return;
  }
  let rx: number;
  if (ax === 1 && ay < DBL_EPSILON) rx = (Math.LN2 - Math.log(ay)) / 2;
  else rx = Math.log1p((4 * ax) / sumSquares(ax - 1, ay)) / 4;
  let ry: number;
  if (ax === 1) ry = Math.atan2(2, -ay) / 2;
  else if (ay < DBL_EPSILON) ry = Math.atan2(2 * ay, (1 - ax) * (1 + ax)) / 2;
  else ry = Math.atan2(2 * ay, (1 - ax) * (1 + ax) - ay * ay) / 2;
  out.re = copysign(rx, x);
  out.im = copysign(ry, y);
}

/** atan(z) = swap(atanh(swap(z))) (catrig.c `catan`; C99 G.6.2.3 by `catan(z) = −i catanh(iz)`). */
export function complexAtanParts(x: number, y: number, out: ComplexOut): void {
  complexAtanhParts(y, x, out);
  const re = out.re;
  out.re = out.im;
  out.im = re;
}

/**
 * acoth z = atanh(1/z) into `out`, for finite z ≠ 0, without forming 1/z (#1867).
 *
 * Kahan's formulas for atanh (see `complexAtanhParts`) at w = 1/z simplify exactly: the real part
 * `¼·ln(|1 + w|²/|1 − w|²) = ¼·ln(|z + 1|²/|z − 1|²)` is the real part of atanh z itself, and in
 * `Im = ½·atan2(2·Im w, 1 − |w|²)` both arguments carry the positive factor 1/|z|², so
 * `Im = −½·atan2(2y, x² + y² − 1)`. The real part is taken from `complexAtanhParts(z)`, accurate
 * at the poles ±1; `x² + y² − 1` is formed from Dekker's exact squares and a compensated sum,
 * so neither part loses accuracy near the poles, where `atanh` of a rounded 1/z did. The sign of
 * the imaginary part is that of `Im(1/z)`, the opposite of the sign of y (also of a zero y:
 * `acoth(x + 0i) = Re − iπ/2` for |x| < 1). Above 2^52, acoth z = 1/z to within an ulp.
 */
export function complexAtanhOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    complexInverseParts(x, y, out);
    return;
  }
  const hx = x * x;
  const hy = y * y;
  const lx = ax < SPLIT_MIN ? 0 : productError(ax, ax, hx);
  const ly = ay < SPLIT_MIN ? 0 : productError(ay, ay, hy);
  const ry = Math.atan2(2 * ay, -oneMinusSquares(1, hx, hy, lx, ly)) / 2;
  complexAtanhParts(x, y, out);
  out.im = signbit(y) ? ry : -ry;
}

/**
 * acot z = atan(1/z) into `out`, for finite z ≠ 0 (the principal value, C99 `catan` of 1/z):
 * `atan(1/z) = −swap(acoth(swap z))`, swap(x + iy) = y + ix, because swap(1/z) = −1/swap(z) and
 * atanh is odd (signed zeros included). Accurate near the branch points ±i through
 * `complexAtanhOfReciprocalParts`.
 */
export function complexAtanOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  complexAtanhOfReciprocalParts(y, x, out);
  const re = out.re;
  out.re = -out.im;
  out.im = -re;
}
