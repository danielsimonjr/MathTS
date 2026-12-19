import {
  type ComplexOut,
  DBL_EPSILON,
  signbit,
  copyComponentSign as copysign,
  scalePow2,
} from './helpers.js';
import { SPLITTER, SPLIT_LIMIT, largeProductError, productError } from './products.js';

// =============================================================================
// Division
// =============================================================================

/** Operands whose parts lie in [2^-480, 2^400] (or are zero) need no scaling before the exact products. */
const DIV_SCALE_HI = 2 ** 400;

const DIV_PART_LO = 2 ** -480;

/**
 * After numerator and divisor are scaled to [1, 4), a part at least this fraction of its partner
 * keeps every product that matters a normal number (a product of two small parts may underflow,
 * but it is then below an ulp of the large product in the same sum).
 */
const SCALED_RATIO = 2 ** -960;

/**
 * (nh + nl)/(dh + dl) for double-double numerator and denominator (`dhh + dhl` is the Dekker split
 * of `dh`), rounded once: the quotient
 * `q = nh/dh`, its exact residual `nh + nl − q·(dh + dl)` (with `q·dh` by Dekker's product), and
 * one correction step. The result is the correctly rounded quotient up to an error of about
 * 2^-100 relative, so it is correctly rounded except when the true quotient lies that close to the
 * midpoint of two doubles.
 */
function divideDoubleDouble(
  nh: number,
  nl: number,
  dh: number,
  dl: number,
  dhh: number,
  dhl: number
): number {
  const q = nh / dh;
  if (q === 0 || q !== q || Math.abs(q) === Infinity) return q;
  const p = q * dh;
  const t = SPLITTER * q;
  const qh = t - (t - q);
  const ql = q - qh;
  const pErr = qh * dhh - p + qh * dhl + ql * dhh + ql * dhl;
  const r = nh - p - pErr + nl - q * dl;
  return q + r / dh;
}

/**
 * The quotient of finite operands with `c ≠ 0` and `d ≠ 0` whose parts lie in [2^-480, 2^400]
 * (or are zero): the exact formula `((ac + bd) + (bc − ad)i)/(c² + d²)` with every product
 * formed exactly by Dekker's algorithm (1971) and the sums by Knuth's two-sum, so the numerators
 * and the denominator are double-double values (Ogita, Rump and Oishi's `Dot2`), then one
 * double-double division (`divideDoubleDouble`).
 */
function divideCompensated(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  let t = SPLITTER * a;
  const ah = t - (t - a);
  const al = a - ah;
  t = SPLITTER * b;
  const bh = t - (t - b);
  const bl = b - bh;
  t = SPLITTER * c;
  const ch = t - (t - c);
  const cl = c - ch;
  t = SPLITTER * d;
  const dh = t - (t - d);
  const dl = d - dh;

  // c² + d²
  const cc = c * c;
  const ccErr = ch * ch - cc + 2 * ch * cl + cl * cl;
  const dd = d * d;
  const ddErr = dh * dh - dd + 2 * dh * dl + dl * dl;
  let s = cc + dd;
  let z = s - cc;
  let e = cc - (s - z) + (dd - z) + (ccErr + ddErr);
  const denH = s + e;
  const denL = e - (denH - s);

  // ac + bd
  const ac = a * c;
  const acErr = ah * ch - ac + ah * cl + al * ch + al * cl;
  const bd = b * d;
  const bdErr = bh * dh - bd + bh * dl + bl * dh + bl * dl;
  s = ac + bd;
  z = s - ac;
  e = ac - (s - z) + (bd - z) + (acErr + bdErr);
  // An exact sum keeps the IEEE sign of `ac + bd` (a zero result has the textbook sign).
  const reH = e === 0 ? s : s + e;
  const reL = e - (reH - s);

  // bc − ad
  const bc = b * c;
  const bcErr = bh * ch - bc + bh * cl + bl * ch + bl * cl;
  const ad = -(a * d);
  const adErr = -(ah * dh - a * d + ah * dl + al * dh + al * dl);
  s = bc + ad;
  z = s - bc;
  e = bc - (s - z) + (ad - z) + (bcErr + adErr);
  const imH = e === 0 ? s : s + e;
  const imL = e - (imH - s);

  // Dekker split of the denominator, shared by the two quotients.
  t = SPLITTER * denH;
  const denHh = t - (t - denH);
  const denHl = denH - denHh;
  out.re = divideDoubleDouble(reH, reL, denH, denL, denHh, denHl);
  out.im = divideDoubleDouble(imH, imL, denH, denL, denHh, denHl);
}

/**
 * (a + bi)/(c + di) into `out`.
 *
 * - A divisor with a zero imaginary part divides each part by `c`, and one with a zero real part
 *   gives `(b/d) − (a/d)i`: each part is one IEEE division, correctly rounded, with the IEEE
 *   signs of zero.
 * - Otherwise the exact formula `((ac + bd) + (bc − ad)i)/(c² + d²)` evaluated without rounding
 *   error in the products and sums (`divideCompensated`), so each part is correctly rounded
 *   except in rare near-midpoint cases. This covers operands whose nonzero parts lie in
 *   [2^-480, 2^400], and, after a scaling of numerator and divisor by powers of two, operands
 *   whose two parts are within a factor 2^480 of each other. Otherwise Baudin and Smith's robust
 *   method (`divideRobust`) takes over: it scales by powers of two near overflow and underflow and
 *   divides by the ratio of the divisor's parts, so neither `c² + d²` nor a product overflows or
 *   underflows, within a few ulps.
 *
 *   The plain and robust Smith methods (Smith 1962; Baudin and Smith 2012) avoid the overflow but
 *   round `d/c` first and carry that error into both parts: on
 *   `−2.082030915845888 / (−0.004760055080422427 + 0.0013852111737604922i)` they are 0.54 and
 *   0.97 ulp off (complex.js, and so mathjs, gives that result), where this method returns the
 *   correctly rounded `403.2472761475625 + 117.34793469207408i`.
 * - Infinities and NaN follow C99 Annex G.5.1 (`_Cdivd`): a finite number over an infinity is a
 *   zero, an infinity over a finite nonzero number is an infinity, and a nonzero number over zero
 *   is an infinity in each nonzero part (NaN for a zero part, as before).
 */
export function complexDivideParts(
  a: number,
  b: number,
  c: number,
  d: number,
  out: ComplexOut
): void {
  // A real or an imaginary divisor: one IEEE division per part. A part whose numerator is an
  // exact zero takes the sign that the full formula `(ac + bd)/(c² + d²)`, `(bc − ad)/(c² + d²)`
  // gives it (the zero numerator divided by c twice, or by d twice, has the sign of c²).
  if (d === 0 && c === c) {
    if (c !== 0) {
      out.re = a === 0 && Number.isFinite(b) ? (a * c + b * d) / c / c : a / c;
      out.im = b === 0 && Number.isFinite(a) ? (b * c - a * d) / c / c : b / c;
      return;
    }
  } else if (c === 0 && d === d) {
    out.re = b === 0 && Number.isFinite(a) ? (a * c + b * d) / d / d : b / d;
    out.im = a === 0 && Number.isFinite(b) ? (b * c - a * d) / d / d : -a / d;
    return;
  }
  if (c === 0 && d === 0) {
    // C99 G.5.1 `_Cdivd`: copysign(∞, c)·a and copysign(∞, c)·b, so a nonzero part is an
    // infinity and a zero part NaN.
    const inf = signbit(c) ? -Infinity : Infinity;
    out.re = inf * a;
    out.im = inf * b;
    return;
  }
  const ac = Math.abs(c);
  const ad = Math.abs(d);
  const aa = Math.abs(a);
  const ab = Math.abs(b);
  const cdMax = ac > ad ? ac : ad;
  const abMax = aa > ab ? aa : ab;
  const abMin = aa < ab ? aa : ab;
  const cdMin = ac < ad ? ac : ad;
  // Every part (zero, or in [2^-480, 2^400]) keeps every product a normal number with exact
  // Dekker error terms, so no product underflows.
  if (
    cdMax <= DIV_SCALE_HI &&
    cdMin >= DIV_PART_LO &&
    abMax <= DIV_SCALE_HI &&
    (abMin >= DIV_PART_LO || (abMin === 0 && (abMax >= DIV_PART_LO || abMax === 0)))
  ) {
    divideCompensated(a, b, c, d, out);
    return;
  }
  if (cdMax === Infinity || c !== c || d !== d) {
    divideNonFinite(a, b, c, d, out);
    return;
  }
  if (abMax === Infinity || a !== a || b !== b) {
    if (a !== a || b !== b) {
      out.re = NaN;
      out.im = NaN;
      return;
    }
    // An infinite numerator over a finite nonzero divisor: C99 G.5.1 recovers an infinity.
    const ia = aa === Infinity ? copysign(1, a) : copysign(0, a);
    const ib = ab === Infinity ? copysign(1, b) : copysign(0, b);
    out.re = Infinity * (ia * c + ib * d);
    out.im = Infinity * (ib * c - ia * d);
    return;
  }
  // Far from 1 but with parts of similar size: scale numerator and divisor separately by powers
  // of two (exact) into [1, 4), divide exactly, and scale the quotient back once. A part more than
  // 2^960 below its partner would make a needed product underflow after that scaling; Baudin and
  // Smith's ratio form keeps it.
  if (abMin >= abMax * SCALED_RATIO && cdMin >= cdMax * SCALED_RATIO) {
    const kn = abMax === 0 ? 0 : Math.floor(Math.log2(abMax));
    const kd = Math.floor(Math.log2(cdMax));
    divideCompensated(
      scalePow2(a, -kn),
      scalePow2(b, -kn),
      scalePow2(c, -kd),
      scalePow2(d, -kd),
      out
    );
    out.re = scalePow2(out.re, kn - kd);
    out.im = scalePow2(out.im, kn - kd);
    return;
  }
  divideRobust(a, b, c, d, out);
}

/**
 * Baudin and Smith (2012), "A Robust Complex Division in Scilab", `robust_internal`, for
 * |d| ≤ |c|: with `r = d/c`, the real part `(a + b·r)/(c + d·r)` and the imaginary part
 * `(b − a·r)/(c + d·r)`, formed as `(a + d·(b/c))/c` when `r` underflows to zero and with a
 * rescaled `r` when it is subnormal. Unlike their version (which multiplies by `t = 1/(c + d·r)`),
 * the main branch carries the rounding error of `r` and of each product (see below).
 */
function robustInternal(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  const r = d / c;
  if (r === 0) {
    out.re = (a + d * (b / c)) / c;
    out.im = (b - d * (a / c)) / c;
    return;
  }
  if (Math.abs(r) < 2 ** -1021) {
    // A subnormal r has lost bits: form x·r as x·(2^1000·d/c)·2^-1000 (|d| < 8 here, so 2^1000·d
    // cannot overflow). r² is below 2^-2000, so c + d·r is c.
    const rs = (d * 2 ** 1000) / c;
    const br = b * rs * 2 ** -1000;
    out.re = br !== 0 ? (a + br) / c : a / c + (b / c) * rs * 2 ** -1000;
    const ar = a * rs * 2 ** -1000;
    out.im = ar !== 0 ? (b - ar) / c : b / c - (a / c) * rs * 2 ** -1000;
    return;
  }
  // r + rLo = d/c to about 2^-106 (the residual d − r·c by Dekker's exact product), then each
  // numerator and the denominator as one compensated sum, and one division per part: within
  // 1.5 ulps where Baudin and Smith's r·t form, with three roundings in series, reaches 2.
  const rc = r * c;
  const rLo = (d - rc - productError(r, c, rc)) / c;
  const dr = d * r;
  let s = c + dr;
  let z = s - c;
  const den = s + (c - (s - z) + (dr - z) + (productError(d, r, dr) + d * rLo));
  const br = b * r;
  s = a + br;
  z = s - a;
  out.re = (s + (a - (s - z) + (br - z) + (largeProductError(b, r, br) + b * rLo))) / den;
  const ar = -(a * r);
  s = b + ar;
  z = s - b;
  out.im = (s + (b - (s - z) + (ar - z) - (largeProductError(a, r, -ar) + a * rLo))) / den;
}

const UNDERFLOW_LIMIT = (2 ** -1022 * 2) / DBL_EPSILON;

const BS = 2 / (DBL_EPSILON * DBL_EPSILON);

/**
 * Baudin and Smith's robust division (2012), for finite operands whose parts differ by more than
 * 2^960 inside an operand (where the exact path's products would underflow): scale a divisor near
 * underflow by 2/ε² (Baudin and Smith; near overflow by 2^-40 instead of their 1/2, so Dekker's
 * split stays finite), then the robust Smith step on the larger part of the divisor. Baudin and
 * Smith scale a numerator near overflow by 1/2 and near underflow by 2/ε²; here a numerator near
 * overflow is scaled by 1/4 and a smaller one up by the largest power of two that keeps it and the
 * quotient below 2^900, so a small part of it stays a normal number and `a + b·r` does not lose bits in the
 * subnormal range (with Baudin and Smith's scaling, `(−1.17e-311 + 4.8e-145i)/(−1.48e-45 −
 * 3.9e-217i)` is 687 ulps off in the real part). The exponents are tracked as integers and the
 * quotient is scaled back once.
 */
function divideRobust(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  let cc = c;
  let dd = d;
  let exponent = 0;
  const cdMax = Math.max(Math.abs(c), Math.abs(d));
  if (cdMax >= SPLIT_LIMIT) {
    // Keep Dekker's split (SPLITTER·x) finite: 2^-40 is exact and only flushes a part already
    // 2^1990 below its partner.
    cc *= 2 ** -40;
    dd *= 2 ** -40;
    exponent -= 40;
  } else if (cdMax <= UNDERFLOW_LIMIT) {
    cc *= BS;
    dd *= BS;
    exponent += 105;
  }
  let aa = a;
  let bb = b;
  const abMax = Math.max(Math.abs(a), Math.abs(b));
  if (abMax > 0) {
    const ea = Math.floor(Math.log2(abMax));
    const ec = Math.floor(Math.log2(Math.max(Math.abs(cc), Math.abs(dd))));
    // Near the top, a factor 1/4 keeps `a + b·r` finite; scaling further down would push a small
    // quotient into the subnormal range and cost its bits.
    const k = ea >= 1021 ? -2 : Math.max(0, Math.min(900 - ea, 900 - ea + ec));
    if (k !== 0) {
      aa = scalePow2(aa, k);
      bb = scalePow2(bb, k);
      exponent -= k;
    }
  }
  if (Math.abs(dd) <= Math.abs(cc)) {
    robustInternal(aa, bb, cc, dd, out);
  } else {
    robustInternal(bb, aa, dd, cc, out);
    out.im = -out.im;
  }
  if (exponent !== 0) {
    out.re = scalePow2(out.re, exponent);
    out.im = scalePow2(out.im, exponent);
  }
}

/** C99 G.5.1 `_Cdivd` recovery for an infinite or NaN divisor. */
function divideNonFinite(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  if ((Math.abs(c) === Infinity || Math.abs(d) === Infinity) && Number.isFinite(a + b)) {
    const ic = Math.abs(c) === Infinity ? copysign(1, c) : copysign(0, c);
    const id = Math.abs(d) === Infinity ? copysign(1, d) : copysign(0, d);
    // A zero with the sign of the limit: the textbook numerator divided by an infinite |c|² + |d|².
    out.re = signbit(a * ic + b * id) ? -0 : 0;
    out.im = signbit(b * ic - a * id) ? -0 : 0;
    return;
  }
  out.re = NaN;
  out.im = NaN;
}

/** Window of `complexInverseParts`' fast path: no square of the larger part overflows or underflows. */
const INVERSE_HI = 2 ** 500;

const INVERSE_LO = 2 ** -480;

/**
 * 1/(c + di) into `out`: `(c − di)/(c² + d²)` with `c² + d²` exact as a double-double `h + l`
 * (Dekker's squares and a two-sum), each part divided by `h` and corrected by `−l/h`. Two
 * roundings: within 1 ulp (measured 0.995), where the plain formula and Smith's method reach
 * 1.9. The IEEE sign of a zero part is kept (`1/(x ± 0i) = 1/x ∓ 0i`). Outside [2^-480, 2^500]
 * it goes through `complexDivideParts`. `1/0` is `∞ + ∞i`.
 */
export function complexInverseParts(c: number, d: number, out: ComplexOut): void {
  const ac = Math.abs(c);
  const ad = Math.abs(d);
  const m = ac > ad ? ac : ad;
  if (m <= INVERSE_HI && m >= INVERSE_LO) {
    let t = SPLITTER * c;
    const ch = t - (t - c);
    const cl = c - ch;
    t = SPLITTER * d;
    const dh = t - (t - d);
    const dl = d - dh;
    const cc = c * c;
    const dd = d * d;
    const s = cc + dd;
    const z = s - cc;
    const e =
      cc -
      (s - z) +
      (dd - z) +
      (ch * ch - cc + 2 * ch * cl + cl * cl + (dh * dh - dd + 2 * dh * dl + dl * dl));
    const h = s + e;
    const k = (e - (h - s)) / h;
    const re = c / h;
    const im = -d / h;
    // A zero part keeps its sign (−0 − (−0)·k would give +0).
    out.re = re === 0 ? re : re - re * k;
    out.im = im === 0 ? im : im - im * k;
    return;
  }
  if (c === 0 && d === 0) {
    out.re = Infinity;
    out.im = Infinity;
    return;
  }
  complexDivideParts(1, 0, c, d, out);
  // A zero part of 1/z has the sign of c (real part) and the opposite sign of d (imaginary part).
  if (out.im === 0) out.im = signbit(d) ? 0 : -0;
  if (out.re === 0) out.re = signbit(c) ? -0 : 0;
}
