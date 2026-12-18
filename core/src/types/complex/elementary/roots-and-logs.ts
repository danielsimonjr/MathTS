import {
  type ComplexOut,
  QUARTER_SQRT_MAX,
  SQRT_MIN,
  DBL_MAX,
  copyComponentSign as copysign,
  componentHypot as hypot,
} from './helpers.js';
import { SPLIT_MIN, productError } from './products.js';

/** Window of the fast path of `complexSqrtParts`. */
const SQRT_FAST_HI = 2 ** 500;

const SQRT_FAST_LO = 2 ** -500;

/** Window of the plain formula of `logAbs`: no square overflows; |z|² outside [1/4, 4]. */
const LOG_FAST_HI = 2 ** 500;

const LOG_FAST_LO = 2 ** -500;

// =============================================================================
// Square root and logarithm
// =============================================================================

/**
 * Principal square root (Kahan 1987, `CSQRT`): `t = √((|z| + |x|)/2)`, then the other part is
 * `y/(2t)`. Near the top of the range the input is scaled by 1/4 and the result by 2; below
 * 2^-1021 it is scaled by 2^108 and the result by 2^-54, so neither `|z| + |x|` overflows nor a
 * subnormal input loses bits. C99 G.6.4.2 special values.
 */
export function complexSqrtParts(x: number, y: number, out: ComplexOut): void {
  // Common case first: y ≠ 0 and both parts finite with the larger in [2^-500, 2^500], where
  // neither the squares nor |z| + |x| can overflow or lose bits (NaN fails the comparisons).
  const fx = x < 0 ? -x : x;
  const fy = y < 0 ? -y : y;
  const fm = fx > fy ? fx : fy;
  if (y !== 0 && fm < SQRT_FAST_HI && fm > SQRT_FAST_LO) {
    const t = Math.sqrt((Math.sqrt(x * x + y * y) + fx) * 0.5);
    const u = fy / (2 * t);
    if (x >= 0) {
      out.re = t;
      out.im = y < 0 ? -u : u;
    } else {
      out.re = u;
      out.im = y < 0 ? -t : t;
    }
    return;
  }
  if (y === 0 && x === x) {
    if (x >= 0) {
      // `+ 0` turns the −0 of `Math.sqrt(−0)` into +0: C99 csqrt(±0 + 0i) = +0 + 0i.
      out.re = Math.sqrt(x) + 0;
      out.im = y;
    } else {
      out.re = 0;
      out.im = copysign(Math.sqrt(-x), y);
    }
    return;
  }
  if (Math.abs(y) === Infinity) {
    out.re = Infinity;
    out.im = y;
    return;
  }
  if (x !== x) {
    out.re = NaN;
    out.im = NaN;
    return;
  }
  if (x === Infinity) {
    out.re = Infinity;
    out.im = y === y ? copysign(0, y) : NaN;
    return;
  }
  if (x === -Infinity) {
    out.re = y === y ? 0 : NaN;
    out.im = y === y ? copysign(Infinity, y) : Infinity;
    return;
  }
  if (y !== y) {
    out.re = NaN;
    out.im = NaN;
    return;
  }
  let ax = Math.abs(x);
  let ay = Math.abs(y);
  let post = 1;
  if (ax > 2 ** 1020 || ay > 2 ** 1020) {
    ax *= 0.25;
    ay *= 0.25;
    post = 2;
  } else if (ax < 2 ** -1021 && ay < 2 ** -1021) {
    ax *= 2 ** 108;
    ay *= 2 ** 108;
    post = 2 ** -54;
  }
  const t = Math.sqrt((hypot(ax, ay) + ax) * 0.5);
  const u = ay / (2 * t);
  if (x >= 0) {
    out.re = t * post;
    out.im = copysign(u * post, y);
  } else {
    out.re = u * post;
    out.im = copysign(t * post, y);
  }
}

/**
 * `ln|z|`, accurate also near the unit circle.
 *
 * Near the unit circle, `w = x² + y² − 1` is computed to about triple precision (Dekker's exact
 * squares and a compensated sum) and `ln|z| = log1p(w)/2`, which keeps the full relative
 * accuracy of a tiny `ln|z|` (Hull, Fairgrieve and Tang 1994, §3). For 1/4 ≤ |z|² ≤ 4 otherwise
 * `x² + y²` is a double-double and `ln(h + l) = ln h + l/h`; outside that band the plain
 * `ln(x² + y²)/2` is as accurate. At the ends of the exponent range it scales to avoid overflow
 * and underflow of the squares. Measured: within 1.2 ulps everywhere.
 */
export function logAbs(x: number, y: number): number {
  let ax = Math.abs(x);
  let ay = Math.abs(y);
  if (ax < ay) {
    const t = ax;
    ax = ay;
    ay = t;
  }
  // IEEE hypot rule (#1259): an infinite part gives +∞ even with a NaN part.
  if (ax === Infinity || ay === Infinity) return Infinity;
  if (ax !== ax || ay !== ay) return NaN;
  if (ay === 0) return Math.log(ax);
  if (ax < LOG_FAST_HI && ax > LOG_FAST_LO) {
    // Common case: where |z|² is below 1/4 or above 4, |ln|z|²| ≥ ln 4 and the rounding of
    // x² + y² moves the result by less than 0.4 ulp: the plain formula (measured 1.16 ulps).
    const h1 = ax * ax;
    const h2 = ay * ay;
    const q = h1 + h2;
    if (q > 4 || q < 0.25) return 0.5 * Math.log(q);
    const l1 = productError(ax, ax, h1);
    const l2 = ay < SPLIT_MIN ? 0 : productError(ay, ay, h2);
    if (q >= 0.75 && q <= 1.25) {
      // w = x² + y² − 1 from the exact squares (Dekker) and an accurate sum of the five terms:
      // near |z| = 1, ln|z| = log1p(w)/2 keeps every digit of a small result.
      return 0.5 * Math.log1p(accurateSum5(h1, -1, h2, l1, l2));
    }
    // x² + y² as a double-double h + l, then ln(h + l) = ln h + l/h: the rounding of the sum no
    // longer reaches the result.
    const l = h1 - q + h2 + (l1 + l2);
    return 0.5 * (Math.log(q) + l / q);
  }
  if (ax > QUARTER_SQRT_MAX) {
    if (ax > DBL_MAX / 2) return Math.log(hypot(x / Math.E, y / Math.E)) + 1;
    return Math.log(hypot(ax, ay));
  }
  if (ay < SQRT_MIN) {
    if (ax < SQRT_MIN) {
      // Both tiny: scale by 2^600 exactly.
      const sx = ax * 2 ** 600;
      const sy = ay * 2 ** 600;
      return 0.5 * Math.log(sx * sx + sy * sy) - 600 * Math.LN2;
    }
    return Math.log(hypot(ax, ay));
  }
  // x² + y² as a double-double (Dekker's exact squares, a two-sum), then
  // ln(h + l) = ln h + l/h: the rounding of the sum no longer reaches the result.
  const h1 = ax * ax;
  const h2 = ay * ay;
  const h = h1 + h2;
  const l = h1 - h + h2 + (productError(ax, ax, h1) + productError(ay, ay, h2));
  return 0.5 * (Math.log(h) + l / h);
}

const sumScratch = new Float64Array(5);

/**
 * The sum of five doubles, as accurate as if computed with three times the precision and rounded
 * (Ogita, Rump and Oishi 2005, `SumK` with K = 3: two error-free `VecSum` passes, then the sum).
 */
function accurateSum5(p0: number, p1: number, p2: number, p3: number, p4: number): number {
  const v = sumScratch;
  v[0] = p0;
  v[1] = p1;
  v[2] = p2;
  v[3] = p3;
  v[4] = p4;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < 5; i++) {
      const a = v[i];
      const b = v[i - 1];
      const s = a + b;
      const z = s - a;
      v[i - 1] = a - (s - z) + (b - z);
      v[i] = s;
    }
  }
  return v[0] + v[1] + v[2] + v[3] + v[4];
}
