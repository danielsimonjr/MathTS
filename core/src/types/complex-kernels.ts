/**
 * Numerically careful kernels for the elementary functions of a complex double.
 *
 * Each kernel takes the real and imaginary parts as numbers and writes its result into an `out`
 * record, so a caller can run it without allocating. `Complex` methods wrap them, and `functions`
 * uses `complexDivideParts` where it keeps complex numbers as plain `{ re, im }` pairs.
 *
 * Sources:
 * - Division: Baudin and Smith, "A Robust Complex Division in Scilab" (2012), the robust form of
 *   Smith's method (Smith 1962), with a compensated numerator when a part cancels (see
 *   `complexDivideParts`).
 * - `asin`, `acos`, `asinh`, `acosh`: Hull, Fairgrieve and Tang, "Implementing the complex arcsine
 *   and arccosine functions using exception handling", ACM TOMS 23(3), 1997, in the form of the
 *   FreeBSD `catrig.c` (Montgomery-Smith, 2012), which replaces the paper's exception handling with
 *   explicit range tests and keeps the paper's crossover points.
 * - `atan`, `atanh`: Kahan, "Branch cuts for complex elementary functions, or much ado about
 *   nothing's sign bit" (1987), §6 (`atanh` by `log1p` of a ratio), in the same `catrig.c` form.
 * - `sqrt`: Kahan (1987), `CSQRT`, with power-of-two scaling at the ends of the exponent range.
 * - `log`: `ln|z|` by `log1p` of an exact `x² + y² − 1` near the unit circle (Hull, Fairgrieve and
 *   Tang 1994, "Implementing complex elementary functions using exception handling", §3).
 * - Branch cuts and special values: C99 Annex G (G.6), which follows Kahan (1987).
 *
 * @packageDocumentation
 */

/** A writable complex result. */
export interface ComplexOut {
  re: number;
  im: number;
}

const DBL_EPSILON = 2 ** -52;
const RECIP_EPSILON = 2 ** 52;
/** Hull et al. suggest 1.5; catrig.c measured 10 as more accurate. */
const A_CROSSOVER = 10;
/** Hull et al. */
const B_CROSSOVER = 0.6417;
const FOUR_SQRT_MIN = 2 ** -509;
const QUARTER_SQRT_MAX = 2 ** 509;
const SQRT_MIN = 2 ** -511;
const SQRT_6_EPSILON = 3.6500241499888574e-8;
const SQRT_3_EPSILON = 2.580956827951785e-8;
const PIO2 = Math.PI / 2;
const DBL_MAX = Number.MAX_VALUE;

/** True for −0 and for every negative number (the IEEE sign bit). */
function signbit(x: number): boolean {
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

// =============================================================================
// Division
// =============================================================================

/** Splitter of Dekker's exact product, 2^27 + 1. */
const SPLITTER = 134217729;
/** Below this, the square of a number loses the low half of its Dekker product to underflow. */
const SPLIT_MIN = 2 ** -484;
/** Operands whose parts lie in [2^-480, 2^400] (or are zero) need no scaling before the exact products. */
const DIV_SCALE_HI = 2 ** 400;
const DIV_PART_LO = 2 ** -480;

/**
 * (nh + nl)/(dh + dl) for double-double numerator and denominator, rounded once: the quotient
 * `q = nh/dh`, its exact residual `nh + nl − q·(dh + dl)` (with `q·dh` by Dekker's product), and
 * one correction step. The result is the correctly rounded quotient up to an error of about
 * 2^-100 relative, so it is correctly rounded except when the true quotient lies that close to the
 * midpoint of two doubles.
 */
function divideDoubleDouble(nh: number, nl: number, dh: number, dl: number): number {
  const q = nh / dh;
  if (q === 0 || q !== q || Math.abs(q) === Infinity) return q;
  const p = q * dh;
  let t = SPLITTER * q;
  const qh = t - (t - q);
  const ql = q - qh;
  t = SPLITTER * dh;
  const dhh = t - (t - dh);
  const dhl = dh - dhh;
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

  out.re = divideDoubleDouble(reH, reL, denH, denL);
  out.im = divideDoubleDouble(imH, imL, denH, denL);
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
    out.re = a !== 0 ? (a > 0 ? Infinity : a < 0 ? -Infinity : NaN) : NaN;
    out.im = b !== 0 ? (b > 0 ? Infinity : b < 0 ? -Infinity : NaN) : NaN;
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
  // 2^480 below its partner would make a product underflow after that scaling; Baudin and Smith's
  // ratio form keeps it.
  if (abMin >= abMax * 2 ** -480 && cdMin >= cdMax * 2 ** -480) {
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
 * |d| ≤ |c|: `r = d/c`, `t = 1/(c + d·r)`, real part `(a + b·r)·t`, imaginary part
 * `(b − a·r)·t`, reordered when `b·r` or `a·r` underflows and formed as `(a + d·(b/c))·t` when
 * `r` itself underflows to zero. A subnormal `r` (fewer than 53 bits) is rescaled first.
 */
function robustInternal(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  const r = d / c;
  const t = 1 / (c + d * r);
  if (r !== 0) {
    // A subnormal r has lost bits; then x·r is formed as x·(2^1000·d/c)·2^-1000 (|d| < 8 here,
    // so 2^1000·d cannot overflow).
    const exact = Math.abs(r) >= 2 ** -1021;
    const rs = exact ? r : (d * 2 ** 1000) / c;
    const k = exact ? 1 : 2 ** -1000;
    const br = b * rs * k;
    out.re = br !== 0 ? (a + br) * t : a * t + b * t * rs * k;
    const ar = a * rs * k;
    out.im = ar !== 0 ? (b - ar) * t : b * t - a * t * rs * k;
  } else {
    out.re = (a + d * (b / c)) * t;
    out.im = (b - d * (a / c)) * t;
  }
}

const AB_OVERFLOW = DBL_MAX / 2;
const UNDERFLOW_LIMIT = (2 ** -1022 * 2) / DBL_EPSILON;
const BS = 2 / (DBL_EPSILON * DBL_EPSILON);

/**
 * Baudin and Smith's robust division (2012, Algorithm "robust"), for finite operands outside the
 * window of `divideCompensated`: scale a near-overflow operand by 1/2 and a near-underflow one by
 * 2/ε², then the robust Smith step on the larger part of the divisor. Smith's ratio form keeps a
 * part that is 2^1000 times smaller than the other (which an exponent scaling of the whole operand
 * would flush to zero); the error stays within a few ulps.
 */
function divideRobust(a: number, b: number, c: number, d: number, out: ComplexOut): void {
  let aa = a;
  let bb = b;
  let cc = c;
  let dd = d;
  const abMax = Math.max(Math.abs(a), Math.abs(b));
  const cdMax = Math.max(Math.abs(c), Math.abs(d));
  let s = 1;
  if (abMax >= AB_OVERFLOW) {
    aa *= 0.5;
    bb *= 0.5;
    s *= 2;
  }
  if (cdMax >= AB_OVERFLOW) {
    cc *= 0.5;
    dd *= 0.5;
    s *= 0.5;
  }
  if (abMax <= UNDERFLOW_LIMIT) {
    aa *= BS;
    bb *= BS;
    s /= BS;
  }
  if (cdMax <= UNDERFLOW_LIMIT) {
    cc *= BS;
    dd *= BS;
    s *= BS;
  }
  if (Math.abs(dd) <= Math.abs(cc)) {
    robustInternal(aa, bb, cc, dd, out);
  } else {
    robustInternal(bb, aa, dd, cc, out);
    out.im = -out.im;
  }
  if (s !== 1) {
    out.re *= s;
    out.im *= s;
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

/**
 * 1/(c + di) into `out` by Smith's method on the larger part (`r = d/c`, `1/(c + d·r)` and
 * `−r/(c + d·r)`), which neither overflows nor underflows in `c² + d²` and keeps the IEEE sign of a
 * zero part (`1/(x ± 0i) = 1/x ∓ 0i`). Outside [2^-1000, 2^1000] it goes through
 * `complexDivideParts`. `1/0` is `∞ + ∞i`.
 */
export function complexInverseParts(c: number, d: number, out: ComplexOut): void {
  const ac = Math.abs(c);
  const ad = Math.abs(d);
  if (ac <= 2 ** 1000 && ad <= 2 ** 1000 && (ac >= 2 ** -1000 || ad >= 2 ** -1000)) {
    if (ad <= ac) {
      const r = d / c;
      const den = c + d * r;
      out.re = 1 / den;
      out.im = -r / den;
    } else {
      const r = c / d;
      const den = d + c * r;
      out.re = r / den;
      out.im = -1 / den;
    }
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
 * accuracy of a tiny `ln|z|` (Hull, Fairgrieve and Tang 1994, §3). In the rest of the normal range
 * `x² + y²` is a double-double and `ln(h + l) = ln h + l/h`. At the ends of the exponent range it
 * scales to avoid overflow and underflow of the squares. Measured: within 1 ulp everywhere.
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
  if (ax >= 0.5 && ax <= 2) {
    // w = x² + y² − 1 from the exact squares (Dekker) and an accurate sum of the five terms.
    // Where |w| ≤ 1/4 (|z| within about 12% of 1), ln|z| = log1p(w)/2 keeps every digit of a
    // small result; farther out the double-double form below is as accurate and has no
    // amplification of the rounding of w.
    const h1 = ax * ax;
    const l1 = productError(ax, ax, h1);
    const h2 = ay * ay;
    const l2 = ay < SPLIT_MIN ? 0 : productError(ay, ay, h2);
    const w = accurateSum5(h1, -1, h2, l1, l2);
    if (Math.abs(w) <= 0.25) return 0.5 * Math.log1p(w);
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

/** The exact error `p·q − h` of the rounded product `h = fl(p·q)` (Dekker 1971). */
function productError(p: number, q: number, h: number): number {
  let t = SPLITTER * p;
  const ph = t - (t - p);
  const pl = p - ph;
  t = SPLITTER * q;
  const qh = t - (t - q);
  const ql = q - qh;
  return ph * qh - h + ph * ql + pl * qh + pl * ql;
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

// =============================================================================
// asinh, asin, acos, acosh (Hull, Fairgrieve and Tang 1997; catrig.c)
// =============================================================================

/** f(a, b) = (hypot(a, b) − b)/2, without cancellation; `h` is hypot(a, b). */
function hullF(a: number, b: number, h: number): number {
  if (b < 0) return (h - b) / 2;
  if (b === 0) return a / 2;
  return (a * a) / (h + b) / 2;
}

// Outputs of `doHardWork`.
let hwRx = 0;
let hwBUsable = false;
let hwB = 0;
let hwSqrtA2my2 = 0;
let hwNewY = 0;

/**
 * The core of Hull et al. for x, y ≥ 0 and below 2^52. Sets `hwRx = Re(asinh(x + iy))`, and
 * either `hwB = y/A` (when usable, `Im = asin(B)`) or `hwSqrtA2my2 = √(A² − y²)` with a possibly
 * rescaled `hwNewY` (then `Im = atan2(new_y, √(A² − y²))`).
 *
 * With `R = |z + i|`, `S = |z − i|`, `A = (R + S)/2 ≥ 1`, `B = y/A`:
 * `Re asinh = ln(A + √(A² − 1))`, `Im asinh = asin(B)`. Near the segment [−i, i] (A ≈ 1) the real
 * part is `log1p(A − 1 + √((A − 1)(A + 1)))` with `A − 1 = f(x, 1 + y) + f(x, 1 − y)`; near the
 * cuts (B ≈ 1) the imaginary part is `atan2(y, √((A + y)(A − y)))` with
 * `A − y = f(x, y + 1) + f(x, y − 1)`. The remaining branches avoid underflow.
 */
function doHardWork(x: number, y: number): void {
  const R = hypot(x, y + 1);
  const S = hypot(x, y - 1);
  let A = (R + S) / 2;
  if (A < 1) A = 1;

  if (A < A_CROSSOVER) {
    if (y === 1 && x < (DBL_EPSILON * DBL_EPSILON) / 128) {
      hwRx = Math.sqrt(x);
    } else if (x >= DBL_EPSILON * Math.abs(y - 1)) {
      const Am1 = hullF(x, 1 + y, R) + hullF(x, 1 - y, S);
      hwRx = Math.log1p(Am1 + Math.sqrt(Am1 * (A + 1)));
    } else if (y < 1) {
      hwRx = x / Math.sqrt((1 - y) * (1 + y));
    } else {
      hwRx = Math.log1p(y - 1 + Math.sqrt((y - 1) * (y + 1)));
    }
  } else {
    hwRx = Math.log(A + Math.sqrt(A * A - 1));
  }

  hwNewY = y;

  if (y < FOUR_SQRT_MIN) {
    hwBUsable = false;
    hwSqrtA2my2 = A * (2 / DBL_EPSILON);
    hwNewY = y * (2 / DBL_EPSILON);
    return;
  }

  hwB = y / A;
  hwBUsable = true;

  if (hwB > B_CROSSOVER) {
    hwBUsable = false;
    if (y === 1 && x < DBL_EPSILON / 128) {
      hwSqrtA2my2 = Math.sqrt(x) * Math.sqrt((A + y) / 2);
    } else if (x >= DBL_EPSILON * Math.abs(y - 1)) {
      const Amy = hullF(x, y + 1, R) + hullF(x, y - 1, S);
      hwSqrtA2my2 = Math.sqrt(Amy * (A + y));
    } else if (y > 1) {
      hwSqrtA2my2 = (x * (4 / DBL_EPSILON / DBL_EPSILON) * y) / Math.sqrt((y + 1) * (y - 1));
      hwNewY = y * (4 / DBL_EPSILON / DBL_EPSILON);
    } else {
      hwSqrtA2my2 = Math.sqrt((1 - y) * (1 + y));
    }
  }
}

/** `ln|z|` and `arg z` for |z| above about 2^52 (catrig.c `clog_for_large_values`). */
function logLarge(x: number, y: number, out: ComplexOut): void {
  let ax = Math.abs(x);
  let ay = Math.abs(y);
  if (ax < ay) {
    const t = ax;
    ax = ay;
    ay = t;
  }
  out.im = Math.atan2(y, x);
  if (ax > DBL_MAX / 2) {
    out.re = Math.log(hypot(x / Math.E, y / Math.E)) + 1;
  } else if (ax > QUARTER_SQRT_MAX || ay < SQRT_MIN) {
    out.re = Math.log(hypot(x, y));
  } else {
    out.re = Math.log(ax * ax + ay * ay) / 2;
  }
}

/**
 * asinh(x + iy) into `out` (Hull, Fairgrieve and Tang 1997, via catrig.c `casinh`).
 *
 * `asinh(z) = sign(x)·ln(A + √(A² − 1)) + i·asin(B)` (see `doHardWork`). For |z| above 2^52,
 * `asinh(z) = sign(x)·(ln(2|z|) + i·arg(sign(x)·z))` to within an ulp; below
 * √(6ε)/4, `asinh(z) = z`. C99 G.6.2.2 special values.
 */
export function complexAsinhParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (x !== x || y !== y) {
    if (ax === Infinity) {
      out.re = x;
      out.im = y + y;
    } else if (ay === Infinity) {
      out.re = y;
      out.im = x + x;
    } else if (y === 0) {
      out.re = x + x;
      out.im = y;
    } else {
      out.re = NaN;
      out.im = NaN;
    }
    return;
  }
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    if (!signbit(x)) logLarge(x, y, out);
    else logLarge(-x, -y, out);
    out.re = copysign(out.re + Math.LN2, x);
    out.im = copysign(out.im, y);
    return;
  }
  if ((x === 0 && y === 0) || (ax < SQRT_6_EPSILON / 4 && ay < SQRT_6_EPSILON / 4)) {
    out.re = x;
    out.im = y;
    return;
  }
  doHardWork(ax, ay);
  const ry = hwBUsable ? Math.asin(hwB) : Math.atan2(hwNewY, hwSqrtA2my2);
  out.re = copysign(hwRx, x);
  out.im = copysign(ry, y);
}

/** asin(z) = swap(asinh(swap(z))), swap(x + iy) = y + ix (catrig.c `casin`). */
export function complexAsinParts(x: number, y: number, out: ComplexOut): void {
  complexAsinhParts(y, x, out);
  const re = out.re;
  out.re = out.im;
  out.im = re;
}

/**
 * acos(x + iy) into `out` (catrig.c `cacos`, Hull et al.): `π/2 − asin(z)` computed so that it is
 * accurate near z = 1, from the same `A` and `B`: `Re = acos(B)` or `atan2(√(A² − x²), x)`,
 * `Im = −sign(y)·ln(A + √(A² − 1))`. C99 G.6.1.1 special values.
 */
export function complexAcosParts(x: number, y: number, out: ComplexOut): void {
  const sx = signbit(x);
  const sy = signbit(y);
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (x !== x || y !== y) {
    if (ax === Infinity) {
      out.re = y + y;
      out.im = -Infinity;
    } else if (ay === Infinity) {
      out.re = x + x;
      out.im = -y;
    } else if (x === 0) {
      out.re = PIO2;
      out.im = y + y;
    } else {
      out.re = NaN;
      out.im = NaN;
    }
    return;
  }
  if (ax > RECIP_EPSILON || ay > RECIP_EPSILON) {
    logLarge(x, y, out);
    const rx = Math.abs(out.im);
    const ry = out.re + Math.LN2;
    out.re = rx;
    out.im = sy ? ry : -ry;
    return;
  }
  if (x === 1 && y === 0) {
    out.re = 0;
    out.im = -y;
    return;
  }
  if (ax < SQRT_6_EPSILON / 4 && ay < SQRT_6_EPSILON / 4) {
    // π/2 − z, with π/2 split in two so that x below an ulp of π/2 still counts.
    out.re = PIO2 - (x - 6.123233995736766e-17);
    out.im = -y;
    return;
  }
  doHardWork(ay, ax);
  const ry = hwRx;
  let rx: number;
  if (hwBUsable) {
    rx = sx ? Math.acos(-hwB) : Math.acos(hwB);
  } else {
    rx = sx ? Math.atan2(hwSqrtA2my2, -hwNewY) : Math.atan2(hwSqrtA2my2, hwNewY);
  }
  out.re = rx;
  out.im = sy ? ry : -ry;
}

/** acosh(z) = ±i·acos(z) with Re ≥ 0 (catrig.c `cacosh`; C99 G.6.2.1). */
export function complexAcoshParts(x: number, y: number, out: ComplexOut): void {
  complexAcosParts(x, y, out);
  const rx = out.re;
  const ry = out.im;
  if (rx !== rx && ry !== ry) {
    out.re = ry;
    out.im = rx;
  } else if (rx !== rx) {
    out.re = Math.abs(ry);
    out.im = rx;
  } else if (ry !== ry) {
    out.re = ry;
    out.im = ry;
  } else {
    out.re = Math.abs(ry);
    out.im = copysign(rx, y);
  }
}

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

// =============================================================================
// exp, sinh, cosh (overflow-safe; C99 G.6.3.1, G.6.2.4, G.6.2.5)
// =============================================================================

/** ln 2 split so that k·LN2_HI is exact for |k| < 2^21 (fdlibm `ln2_hi`, `ln2_lo`). */
const LN2_HI = 6.9314718036912381649e-1;
const LN2_LO = 1.90821492927058770002e-10;

/** `x · 2^k` for any integer k in about ±2300, by factors that are themselves finite doubles. */
function scalePow2(x: number, k: number): number {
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

/**
 * `e^x · c · 2^h` for x ≥ 0 (h is 0 or −1) without the spurious overflow or underflow of
 * `Math.exp(x)·c`. Above 709, `e^x = e^r · 2^k` with `r = x − k·ln 2` reduced exactly
 * (Cody and Waite), and `c = m · 2^j` with `m ∈ [1, 2)`; the product `e^r · m` is a normal number
 * and the power of two `2^(k + j + h)` is applied last. So a small `c` (down to the smallest
 * subnormal) keeps a finite, correctly scaled result up to x ≈ 1455.
 */
function expTimes(x: number, c: number, h: number): number {
  if (x <= 709) return Math.exp(x) * c * (h === 0 ? 1 : 0.5);
  if (c === 0 || c !== c) return c;
  if (x > 1456) return Infinity * c;
  const k = Math.round(x / Math.LN2);
  const r = x - k * LN2_HI - k * LN2_LO;
  const j = Math.floor(Math.log2(Math.abs(c)));
  const m = scalePow2(c, -j);
  return scalePow2(Math.exp(r) * m, k + j + h);
}

/** exp(x + iy) into `out`. */
export function complexExpParts(x: number, y: number, out: ComplexOut): void {
  if (y === 0) {
    out.re = Math.exp(x);
    out.im = y;
    return;
  }
  if (Math.abs(x) === Infinity && !Number.isFinite(y)) {
    // C99: exp(+∞ ± i∞) = ±∞ + iNaN, exp(−∞ ± i∞) = ±0 ± i0.
    out.re = x > 0 ? Infinity : 0;
    out.im = x > 0 ? NaN : 0;
    return;
  }
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (x > 709) {
    out.re = expTimes(x, c, 0);
    out.im = expTimes(x, s, 0);
    return;
  }
  const e = Math.exp(x);
  out.re = e * c;
  out.im = e * s;
}

/**
 * sinh(x + iy) = sinh x·cos y + i·cosh x·sin y into `out`, for finite x and y. Above |x| = 709,
 * `sinh x` and `cosh x` are `±e^|x|/2` to the last bit and the product is formed by `expTimes`,
 * so a small `cos y` or `sin y` keeps a finite part, and an exact zero part keeps its IEEE sign
 * (no `∞·0 = NaN` for a finite argument). Non-finite arguments: see `nonFiniteSinh`.
 */
export function complexSinhParts(x: number, y: number, out: ComplexOut): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    nonFiniteSinh(x, y, out);
    return;
  }
  if (y === 0) {
    out.re = Math.sinh(x);
    out.im = y;
    return;
  }
  if (x === 0) {
    out.re = x * Math.cos(y);
    out.im = Math.sin(y);
    return;
  }
  const ax = Math.abs(x);
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (ax > 709) {
    const re = expTimes(ax, c, -1);
    out.re = x < 0 ? -re : re;
    out.im = expTimes(ax, s, -1);
    return;
  }
  out.re = Math.sinh(x) * c;
  out.im = Math.cosh(x) * s;
}

/**
 * sinh of an argument with an infinite or NaN part: the plain product formula, so `∞·0` gives
 * NaN where C99 G.6.2.5 gives a signed zero or an infinity. The compat package reproduces mathjs
 * (complex.js) through these methods, and its #1789 oracle sweep pins exactly these values for
 * `sin`, `cos`, `sinh` and `cosh`; the C99 values would need compat to carry its own copy.
 */
function nonFiniteSinh(x: number, y: number, out: ComplexOut): void {
  out.re = Math.sinh(x) * Math.cos(y);
  out.im = Math.cosh(x) * Math.sin(y);
}

/** cosh of an argument with an infinite or NaN part (see `nonFiniteSinh`). */
function nonFiniteCosh(x: number, y: number, out: ComplexOut): void {
  out.re = Math.cosh(x) * Math.cos(y);
  out.im = Math.sinh(x) * Math.sin(y);
}

/** cosh(x + iy) = cosh x·cos y + i·sinh x·sin y into `out` (see `complexSinhParts`). */
export function complexCoshParts(x: number, y: number, out: ComplexOut): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    nonFiniteCosh(x, y, out);
    return;
  }
  if (y === 0) {
    out.re = Math.cosh(x);
    out.im = x !== x ? y : signbit(x) !== signbit(y) ? -0 : 0;
    return;
  }
  if (x === 0) {
    out.re = Math.cos(y);
    out.im = x * Math.sin(y);
    return;
  }
  const ax = Math.abs(x);
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (ax > 709) {
    out.re = expTimes(ax, c, -1);
    const im = expTimes(ax, s, -1);
    out.im = x < 0 ? -im : im;
    return;
  }
  out.re = Math.cosh(x) * c;
  out.im = Math.sinh(x) * s;
}

/** Beyond this |x|, e^(−2|x|) < 2^-55 and 1/cosh, 1/sinh are 2e^(−|x|) times a unit factor. */
const RECIPROCAL_ASYMPTOTE = 20;

/**
 * sech(x + iy) = 1/cosh(x + iy) into `out`. For |x| > 20, `cosh z = (e^|x|/2)(cos y +
 * i·sign(x)·sin y)(1 + O(e^(−2|x|)))`, so `sech z = 2e^(−|x|)(cos y − i·sign(x)·sin y)`, which
 * stays finite (or underflows gradually) where `cosh` itself overflows. Otherwise the reciprocal
 * of `cosh` by Smith's method.
 */
export function complexSechParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  if (ax > RECIPROCAL_ASYMPTOTE && Number.isFinite(y)) {
    const m = 2 * Math.exp(-ax);
    out.re = m * Math.cos(y);
    const im = m * Math.sin(y);
    out.im = x < 0 ? im : -im;
    return;
  }
  complexCoshParts(x, y, out);
  complexInverseParts(out.re, out.im, out);
}

/** csch(x + iy) = 1/sinh(x + iy) into `out`; for |x| > 20, `2e^(−|x|)(sign(x)·cos y − i·sin y)`. */
export function complexCschParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  if (ax > RECIPROCAL_ASYMPTOTE && Number.isFinite(y)) {
    const m = 2 * Math.exp(-ax);
    const re = m * Math.cos(y);
    out.re = x < 0 ? -re : re;
    out.im = -m * Math.sin(y);
    return;
  }
  complexSinhParts(x, y, out);
  complexInverseParts(out.re, out.im, out);
}
