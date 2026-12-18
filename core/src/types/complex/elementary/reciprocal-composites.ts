import {
  type ComplexOut,
  DBL_EPSILON,
  RECIP_EPSILON,
  SQRT_6_EPSILON,
  signbit,
  copyComponentSign as copysign,
} from './helpers.js';
import { SPLIT_MIN, productError } from './products.js';
import { complexInverseParts } from './division.js';
import {
  hwRx,
  hwBUsable,
  hwB,
  hwSqrtA2my2,
  hwNewY,
  doHardWork,
  complexAsinhParts,
  complexAsinParts,
  complexAcosParts,
} from './inverse-sine-cosine.js';

// =============================================================================
// The reciprocal composites asec, acsc, asech, acsch (#1867)
// =============================================================================

/**
 * `a − (hp + lp) − (hq + lq)` for `a ≥ 0` and the exact squares `hp + lp`, `hq + lq` (Dekker), by
 * two error-free two-sums and one compensated sum (Ogita, Rump and Oishi's `Sum2`). The first
 * difference `a − hp` is exact where it cancels (Sterbenz), so the result is within an ulp of the
 * exact value plus about ε² of the terms, below an ulp of every gap the callers can meet.
 */
export function oneMinusSquares(a: number, hp: number, hq: number, lp: number, lq: number): number {
  const t = a - hp;
  let z = t - a;
  const te = a - (t - z) + (-hp - z);
  const u = t - hq;
  z = u - t;
  const ue = t - (u - z) + (-hq - z);
  return u + (te + ue - lp - lq);
}

/**
 * `|p|/(p² + q²) − 1` for z with the parts p and q: the distance of one part of 1/z from the
 * branch point at 1, `|Re(1/z)| − 1` for p = Re z (q = Im z) and `|Im(1/z)| − 1` for p = Im z.
 *
 * `asec z = acos(1/z)` and its relatives are ill-conditioned in this distance near the branch
 * points z = ±1 (±i for the hyperbolic pair): rounding 1/z first moves `Re(1/z) − 1` by up to an
 * ulp of 1, which can be the whole of it (`asec(0.9999999999999999 + 1e-20i)` lost 30% of its real
 * part). Here the distance is formed from the exact parts of z instead: the numerator
 * `|p| − p² − q²` from Dekker's exact squares and a compensated sum (`oneMinusSquares`), the
 * denominator as a double-double, so the result is within about 2 ulps of the exact distance
 * wherever 1/z is in the range of `doHardWork` (|z| between about 2^-52 and 2^28).
 */
function reciprocalUnitGap(p: number, q: number, other: number): number {
  const ap = Math.abs(p);
  const aq = Math.abs(q);
  const hp = p * p;
  const hq = q * q;
  const lp = ap < SPLIT_MIN ? 0 : productError(ap, ap, hp);
  const lq = aq < SPLIT_MIN ? 0 : productError(aq, aq, hq);
  const n = oneMinusSquares(ap, hp, hq, lp, lq);
  // p² + q² = s + e exactly up to the rounding of e (two-sum of the rounded squares).
  const s = hp + hq;
  const z = s - hp;
  const e = hp - (s - z) + (hq - z) + (lp + lq);
  const g = n / s;
  const gap = g - (g * e) / s;
  // Below 2^-104 of the other part of 1/z the gap changes no bit of the result, and it can be
  // that small only when it is about q⁴/…, with q² (and the gap) losing bits to underflow; the
  // algorithm expects either 0 or a gap that is not negligible (#1867).
  return Math.abs(gap) < DBL_EPSILON * DBL_EPSILON * other ? 0 : gap;
}

/**
 * True when 1/z = u + iv is in the range where the kernels of the asin family run `doHardWork`:
 * finite, no part above 2^52, not both parts below √(6ε)/4.
 */
function inHardWorkRange(au: number, av: number): boolean {
  return (
    au <= RECIP_EPSILON &&
    av <= RECIP_EPSILON &&
    (au >= SQRT_6_EPSILON / 4 || av >= SQRT_6_EPSILON / 4)
  );
}

/**
 * asinh(1/z) into `out` (the inverse hyperbolic cosecant), for finite z ≠ 0 with 1/z finite.
 *
 * Hull, Fairgrieve and Tang's algorithm (see `complexAsinhParts`) on w = 1/z, with the one input
 * it is sensitive to near the branch points w = ±i, `|Im w| − 1`, computed from z
 * (`reciprocalUnitGap`) instead of from the rounded w. Outside the range of `doHardWork` the
 * composite is not ill-conditioned there and takes `complexAsinhParts(1/z)`.
 */
export function complexAsinhOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  complexInverseParts(x, y, out);
  const u = out.re;
  const v = out.im;
  const au = Math.abs(u);
  const av = Math.abs(v);
  if (!inHardWorkRange(au, av)) {
    complexAsinhParts(u, v, out);
    return;
  }
  doHardWork(au, av, reciprocalUnitGap(y, x, au));
  const ry = hwBUsable ? Math.asin(hwB) : Math.atan2(hwNewY, hwSqrtA2my2);
  out.re = copysign(hwRx, u);
  out.im = copysign(ry, v);
}

/**
 * asin(1/z) into `out` (the arc cosecant): `swap(asinh(swap(1/z)))` with `|Re(1/z)| − 1` from z,
 * as in `complexAsinhOfReciprocalParts` (branch points z = ±1).
 */
export function complexAsinOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  complexInverseParts(x, y, out);
  const u = out.re;
  const v = out.im;
  const au = Math.abs(u);
  const av = Math.abs(v);
  if (!inHardWorkRange(au, av)) {
    complexAsinParts(u, v, out);
    return;
  }
  doHardWork(av, au, reciprocalUnitGap(x, y, av));
  const ry = hwBUsable ? Math.asin(hwB) : Math.atan2(hwNewY, hwSqrtA2my2);
  out.re = copysign(ry, u);
  out.im = copysign(hwRx, v);
}

/**
 * acos(1/z) into `out` (the arc secant): `complexAcosParts` on w = 1/z with `|Re w| − 1` from z
 * (branch points z = ±1; see `complexAsinhOfReciprocalParts`).
 */
export function complexAcosOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  complexInverseParts(x, y, out);
  const u = out.re;
  const v = out.im;
  const au = Math.abs(u);
  const av = Math.abs(v);
  if (!inHardWorkRange(au, av) || (u === 1 && v === 0)) {
    complexAcosParts(u, v, out);
    return;
  }
  doHardWork(av, au, reciprocalUnitGap(x, y, av));
  const ry = hwRx;
  let rx: number;
  if (hwBUsable) {
    rx = signbit(u) ? Math.acos(-hwB) : Math.acos(hwB);
  } else {
    rx = signbit(u) ? Math.atan2(hwSqrtA2my2, -hwNewY) : Math.atan2(hwSqrtA2my2, hwNewY);
  }
  out.re = rx;
  out.im = signbit(v) ? ry : -ry;
}

/** acosh(1/z) into `out` (the inverse hyperbolic secant): `±i·acos(1/z)` with Re ≥ 0. */
export function complexAcoshOfReciprocalParts(x: number, y: number, out: ComplexOut): void {
  complexAcosOfReciprocalParts(x, y, out);
  const rx = out.re;
  const ry = out.im;
  // The sign of Im(1/z), whose zero has the opposite sign of y (1/(x ± 0i) = 1/x ∓ 0i).
  const imNegative = !signbit(y);
  out.re = Math.abs(ry);
  out.im = imNegative ? -Math.abs(rx) : Math.abs(rx);
}
