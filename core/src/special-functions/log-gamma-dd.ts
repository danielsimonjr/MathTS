/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import * as sinPiGamma from './sin-pi-gamma.js';

// Vite must retain bare names when workers serialize these functions.
const sinPiScalar = sinPiGamma.sinPiScalar;
const cosPiScalar = sinPiGamma.cosPiScalar;

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Log-gamma and gamma in double-double arithmetic (#1872)
// =============================================================================
//
// `lgammaScalar` (the public `lgamma`) and `gammaNonIntegerScalar` evaluate ln|Γ(x)| as an unevaluated sum hi + lo of two doubles
// (double-double arithmetic: Dekker 1971, Knuth's two-sum), with an absolute error of about
// 1e-20 + 1e-30·|ln Γ|, and round once at the end, so the result is within one ulp (measured:
// see `functions/tests/wasm/special/special-gamma-accuracy-1872.test.ts`). The pieces:
//
// - ln x (`gammaLnDD`): x = m·2^k with m in [1/√2, √2), ln m = 2·atanh(s), s = (m − 1)/(m + 1),
//   |s| ≤ 0.1716; s, s² and s²/3 as double-doubles, the remaining series s⁴/5 + … in double.
// - ln Γ(z) for z ≥ 8 (`gammaStirlingDD`): Stirling's series
//   ln Γ(z) = (z − ½)(ln z − 1) + (½ ln 2π − ½) + Σ_{k=1}^{10} B_2k / (2k(2k − 1) z^(2k−1)),
//   the product, the sums and the first series term 1/(12z) in double-double, the rest of the
//   series (below 6e-6) in double; the truncation error (the first omitted term,
//   B_22/(22·21·z^21)) is below 2e-18 at z = 8, where ln Γ(8) = 8.5.
// - 0 < x < 8: ln Γ(x) = ln Γ(x + n) − ln(x(x + 1)…(x + n − 1)), the product exact as a
//   double-double; near the zeros at 1 and 2 (|x − 1| ≤ 0.1, |x − 2| ≤ 0.1) the Taylor series
//   ln Γ(1 + ε) = −γε + Σ_{k≥2} (−1)^k ζ(k) ε^k / k and ln Γ(2 + ε) = ln Γ(1 + ε) + ln(1 + ε),
//   which keep the relative accuracy of the small result (ε = x − 1 or x − 2 is exact).
// - x < 0: the same shift for x > −12 (exact factors x + i); for x ≤ −12 the reflection
//   ln|Γ(x)| = ln π − ln|sin πx| − ln Γ(1 − x), with sin πx in double-double after the exact
//   reduction of `sinPiScalar`.
// - Γ(x) = ±exp(ln|Γ(x)|) with exp in double-double (`gammaExpDD`): k = round(L/ln 2),
//   r = (L − k ln 2)/16, the Taylor series of e^r − 1, four squarings, 2^k.
//
// Constants: π, ln 2, ln π, ½ ln 2π, Euler's γ and ζ(k) were evaluated with Python's `decimal` at
// 120 digits (π by Machin's formula, γ and ζ(k) by Euler–Maclaurin summation, ζ(2) checked
// against π²/6) and split into a double and the double of the remainder. Every function below is
// standalone (the serialization invariant above): constants are literals.

/** The exact error of the rounded sum s = fl(a + b) (Knuth's two-sum). */
export function gammaSumErr(a: f64, b: f64, s: f64): f64 {
  const z = s - a;
  return a - (s - z) + (b - z);
}

/** The exact error of the rounded product p = fl(a·b) (Dekker), for |a|, |b| ≤ 2^995. */
export function gammaProdErr(a: f64, b: f64, p: f64): f64 {
  let t = 134217729 * a;
  const ah = t - (t - a);
  const al = a - ah;
  t = 134217729 * b;
  const bh = t - (t - b);
  const bl = b - bh;
  return ah * bh - p + ah * bl + al * bh + al * bl;
}

/**
 * 2^k for an integer k in [−1022, 1023], exactly, by binary powering of 2 (every factor and product
 * is a power of two in range). `2 ** k` gives the same value but costs about 85 ns on V8, where
 * this loop takes a few: it dominated the logarithm of `lgammaScalar`.
 */
export function gammaPow2(k: f64): f64 {
  // Integer operations on |k| ≤ 1100 (a double `%` is a library call on V8).
  let a = (k < 0 ? -k : k) | 0;
  let p = 1;
  let b = 2;
  while (a !== 0) {
    if ((a & 1) !== 0) p *= b;
    a >>= 1;
    if (a !== 0) b *= b;
  }
  return k < 0 ? 1 / p : p;
}

/** x · 2^e for an integer e in about ±2200, by factors that are themselves finite doubles. */
export function gammaScale2(x: f64, e: f64): f64 {
  let v = x;
  let k = e;
  while (k > 1000) {
    v *= 1.0715086071862673e301; // 2^1000
    k -= 1000;
  }
  while (k < -1000) {
    v *= 9.332636185032189e-302; // 2^-1000
    k += 1000;
  }
  return v * gammaPow2(k);
}

/** (ah + al)·(bh + bl) as a double-double into out[0], out[1] (|ah| ≤ 2^995). */
export function gammaMulDD(ah: f64, al: f64, bh: f64, bl: f64, out: f64[]): void {
  const p = ah * bh;
  const e = gammaProdErr(ah, bh, p) + (ah * bl + al * bh);
  const h = p + e;
  out[0] = h;
  out[1] = e - (h - p);
}

/** (ah + al) + (bh + bl) as a double-double into out[0], out[1]. */
export function gammaAddDD(ah: f64, al: f64, bh: f64, bl: f64, out: f64[]): void {
  const s = ah + bh;
  const e = gammaSumErr(ah, bh, s) + (al + bl);
  const h = s + e;
  out[0] = h;
  out[1] = e - (h - s);
}

/** (h + l)/c for a small integer c, as a double-double into out[0], out[1]. */
export function gammaDivSmallDD(h: f64, l: f64, c: f64, out: f64[]): void {
  const q = h / c;
  const p = c * q;
  // h − c·q exactly: h − p is exact (Sterbenz), and the product error is exact (Dekker).
  const r = h - p - gammaProdErr(c, q, p) + l;
  const lo = r / c;
  const s = q + lo;
  out[0] = s;
  out[1] = lo - (s - q);
}

/**
 * ln x for a positive finite double x, as a double-double into out[0], out[1], with an absolute
 * error below 2e-20 (the double tail of the atanh series) plus 1e-32·|ln x|.
 */
export function gammaLnDD(x: f64, out: f64[]): void {
  // x = m·2^k with m in [1/√2, √2): halving or doubling (exact) for |k| ≤ 64, the common range,
  // else a first guess from log2 and an exact scaling. The interval is half-open, so the result
  // does not depend on the guess.
  let k = 0;
  let m = x;
  if (x > 1.8446744073709552e19 || x < 5.421010862427522e-20) {
    k = Math.round(Math.log2(x));
    m = gammaScale2(x, -k);
  }
  while (m > 1.4142135623730951) {
    m *= 0.5;
    k += 1;
  }
  while (m < 0.7071067811865476) {
    m *= 2;
    k -= 1;
  }
  // s = (m − 1)/(m + 1): m − 1 is exact (Sterbenz), m + 1 is a two-sum, one correction step.
  const num = m - 1;
  const dh = m + 1;
  const dl = gammaSumErr(m, 1, dh);
  const sh = num / dh;
  const p = sh * dh;
  const sl = (num - p - gammaProdErr(sh, dh, p) - sh * dl) / dh;
  // s² and s²/3 as double-doubles; s⁴/5 + s⁶/7 + … + s²⁶/27 in double (below 1.8e-4).
  const s2h = sh * sh;
  const s2l = gammaProdErr(sh, sh, s2h) + 2 * sh * sl;
  gammaDivSmallDD(s2h, s2l, 3, out);
  const th = out[0];
  const tl = out[1];
  const u = s2h;
  const rest =
    u *
    u *
    (1 / 5 +
      u *
        (1 / 7 +
          u *
            (1 / 9 +
              u *
                (1 / 11 +
                  u *
                    (1 / 13 +
                      u *
                        (1 / 15 +
                          u *
                            (1 / 17 +
                              u *
                                (1 / 19 +
                                  u * (1 / 21 + u * (1 / 23 + u * (1 / 25 + u / 27)))))))))));
  // T = s²/3 + rest; ln m = 2s + 2s·T.
  const Th = th + rest;
  const Tl = gammaSumErr(th, rest, Th) + tl;
  gammaMulDD(sh, sl, Th, Tl, out);
  gammaAddDD(2 * sh, 2 * sl, 2 * out[0], 2 * out[1], out);
  const lmh = out[0];
  const lml = out[1];
  // + k·ln 2 (ln 2 = 0.6931471805599453 + 2.3190468138462996e-17).
  const kh = k * 0.6931471805599453;
  const kl = gammaProdErr(k, 0.6931471805599453, kh) + k * 2.3190468138462996e-17;
  gammaAddDD(kh, kl, lmh, lml, out);
}

/**
 * ln Γ(z) for z = zh + zl ≥ 8 by Stirling's series (see the section comment), as a double-double
 * into out[0], out[1]. Overflows to +Infinity above about 2.55e305, as ln Γ does.
 */
export function gammaStirlingDD(zh: f64, zl: f64, out: f64[]): void {
  gammaLnDD(zh, out);
  // ln(zh + zl) = ln zh + zl/zh (the next term, (zl/zh)²/2, is below 2^-107), minus 1.
  const l1h = out[0] - 1;
  const l1l = gammaSumErr(out[0], -1, l1h) + out[1] + zl / zh;
  // a = z − ½ as a double-double.
  const ah = zh - 0.5;
  const al = gammaSumErr(zh, -0.5, ah) + zl;
  // (z − ½)(ln z − 1), with a power-of-two scale where Dekker's split would overflow.
  const sc = ah > 8.452712498170644e270 ? 7.888609052210118e-31 : 1; // 2^900, 2^-100
  gammaMulDD(ah * sc, al * sc, l1h, l1l, out);
  const ph = out[0] / sc;
  const pl = out[1] / sc;
  if (ph === Infinity) {
    // ln Γ(z) itself overflows (z above about 2.55e305).
    out[1] = 0;
    out[0] = Infinity;
    return;
  }
  // 1/(12z) as a double-double (w = 1/z with one correction step, then /12); the rest of the
  // series, below 1.7e-6, in double.
  const w = 1 / zh;
  // (Above 2^500 the whole series is below 2^-500 of the result: no correction, and no split.)
  const wl =
    zh > 3.273390607896142e150 /* 2^500 */
      ? 0
      : (1 - zh * w - gammaProdErr(zh, w, zh * w)) / zh - (w * zl) / zh;
  const w2 = w * w;
  const rest =
    w *
    w2 *
    (-1 / 360 +
      w2 *
        (1 / 1260 +
          w2 *
            (-1 / 1680 +
              w2 *
                (1 / 1188 +
                  w2 *
                    (-691 / 360360 +
                      w2 *
                        (1 / 156 +
                          w2 *
                            (-3617 / 122400 +
                              w2 * (43867 / 244188 + w2 * (-174611 / 125400)))))))));
  // + (½ ln 2π − ½): ½ ln 2π = 0.9189385332046728 − 3.8782941580672414e-17, and the subtraction
  // of ½ from its leading double is exact (Sterbenz).
  gammaDivSmallDD(w, wl, 12, out);
  const lh = out[0];
  const ll = out[1] + rest;
  gammaAddDD(ph, pl, 0.9189385332046728 - 0.5, -3.8782941580672414e-17, out);
  gammaAddDD(out[0], out[1], lh, ll, out);
}

/**
 * ln Γ(1 + ε) (`two` false) or ln Γ(2 + ε) (`two` true) for |ε| ≤ 0.1, ε = eh + el, by the Taylor
 * series at 1 or 2 (see the section comment), into out[0], out[1]. The first two terms are
 * double-doubles, the rest (below 0.0007 of the result) is in double.
 */
export function gammaNearOneTwoDD(eh: f64, el: f64, two: boolean, out: f64[]): void {
  const e = eh;
  let rest: f64;
  if (two) {
    // (ζ(k) − 1)/k·(−1)^k, k = 3…16.
    rest =
      -0.0673523010531981 +
      e *
        (0.020580808427784546 +
          e *
            (-0.007385551028673986 +
              e *
                (0.0028905103307415234 +
                  e *
                    (-0.001192753911703261 +
                      e *
                        (0.0005096695247430425 +
                          e *
                            (-0.00022315475845357939 +
                              e *
                                (9.945751278180853e-5 +
                                  e *
                                    (-4.492623673813314e-5 +
                                      e *
                                        (2.050721277567069e-5 +
                                          e *
                                            (-9.439488275268397e-6 +
                                              e *
                                                (4.374866789907488e-6 +
                                                  e *
                                                    (-2.039215753801366e-6 +
                                                      e * 9.55141213040742e-7))))))))))));
  } else {
    // ζ(k)/k·(−1)^k, k = 3…22.
    rest =
      -0.40068563438653143 +
      e *
        (0.27058080842778454 +
          e *
            (-0.20738555102867398 +
              e *
                (0.1695571769974082 +
                  e *
                    (-0.1440498967688461 +
                      e *
                        (0.12550966952474304 +
                          e *
                            (-0.11133426586956469 +
                              e *
                                (0.1000994575127818 +
                                  e *
                                    (-0.09095401714582904 +
                                      e *
                                        (0.083353840546109 +
                                          e *
                                            (-0.0769325164113522 +
                                              e *
                                                (0.07143294629536133 +
                                                  e *
                                                    (-0.06666870588242046 +
                                                      e *
                                                        (0.06250095514121304 +
                                                          e *
                                                            (-0.058823978658684585 +
                                                              e *
                                                                (0.055555767627403614 +
                                                                  e *
                                                                    (-0.05263167937961666 +
                                                                      e *
                                                                        (0.05000004769810169 +
                                                                          e *
                                                                            (-0.047619070330142226 +
                                                                              e *
                                                                                0.04545455629320467))))))))))))))))));
  }
  rest *= e * e * e;
  // c1·ε with c1 = −γ (at 1) or 1 − γ (at 2), c2·ε² with c2 = ζ(2)/2 or (ζ(2) − 1)/2.
  const c1h = two ? 0.42278433509846713 : -0.5772156649015329;
  const c1l = two ? 4.942915152430645e-18 : 4.942915152430645e-18;
  const c2h = two ? 0.3224670334241132 : 0.8224670334241132;
  gammaMulDD(eh, el, eh, el, out);
  const e2h = out[0];
  const e2l = out[1];
  gammaMulDD(c2h, 1.520336175199238e-17, e2h, e2l, out);
  const bh = out[0];
  const bl = out[1];
  gammaMulDD(c1h, c1l, eh, el, out);
  gammaAddDD(out[0], out[1], bh, bl, out);
  gammaAddDD(out[0], out[1], rest, 0, out);
}

/**
 * ln Γ(2 + ε) for |ε| ≤ 0.5, ε = eh + el, into out[0], out[1]: the Taylor series at 2,
 * (1 − γ)ε + Σ_{k≥2} (−1)^k (ζ(k) − 1) ε^k / k, whose terms fall like 2^-k·|ε|^k; with 30 terms
 * (to k = 32) the truncation is below 3e-20 at |ε| = 0.5. The first two terms are double-doubles,
 * the rest (below 0.012) is in double. The common mid-range of `lgammaScalar` (0.5 ≤ x < 8) shifts
 * to this series with one logarithm instead of Stirling's series with two.
 */
export function gammaNearTwoWideDD(eh: f64, el: f64, out: f64[]): void {
  const e = eh;
  const rest =
    e *
    e *
    e *
    (-0.0673523010531981 +
      e *
        (0.020580808427784546 +
          e *
            (-0.007385551028673986 +
              e *
                (0.0028905103307415234 +
                  e *
                    (-0.001192753911703261 +
                      e *
                        (0.0005096695247430425 +
                          e *
                            (-0.00022315475845357939 +
                              e *
                                (9.945751278180853e-5 +
                                  e *
                                    (-4.492623673813314e-5 +
                                      e *
                                        (2.050721277567069e-5 +
                                          e *
                                            (-9.439488275268397e-6 +
                                              e *
                                                (4.374866789907488e-6 +
                                                  e *
                                                    (-2.039215753801366e-6 +
                                                      e *
                                                        (9.55141213040742e-7 +
                                                          e *
                                                            (-4.492469198764566e-7 +
                                                              e *
                                                                (2.1207184805554665e-7 +
                                                                  e *
                                                                    (-1.0043224823968099e-7 +
                                                                      e *
                                                                        (4.7698101693639804e-8 +
                                                                          e *
                                                                            (-2.2711094608943164e-8 +
                                                                              e *
                                                                                (1.0838659214896955e-8 +
                                                                                  e *
                                                                                    (-5.183475041970047e-9 +
                                                                                      e *
                                                                                        (2.4836745438024785e-9 +
                                                                                          e *
                                                                                            (-1.1921401405860912e-9 +
                                                                                              e *
                                                                                                (5.731367241678862e-10 +
                                                                                                  e *
                                                                                                    (-2.7595228851242334e-10 +
                                                                                                      e *
                                                                                                        (1.330476437424449e-10 +
                                                                                                          e *
                                                                                                            (-6.4229645638381e-11 +
                                                                                                              e *
                                                                                                                (3.1044247747322276e-11 +
                                                                                                                  e *
                                                                                                                    (-1.5021384080754142e-11 +
                                                                                                                      e *
                                                                                                                        7.275974480239079e-12)))))))))))))))))))))))))))));
  gammaMulDD(eh, el, eh, el, out);
  const e2h = out[0];
  const e2l = out[1];
  gammaMulDD(0.3224670334241132, 1.520336175199238e-17, e2h, e2l, out);
  const bh = out[0];
  const bl = out[1];
  gammaMulDD(0.42278433509846713, 4.942915152430645e-18, eh, el, out);
  gammaAddDD(out[0], out[1], bh, bl, out);
  gammaAddDD(out[0], out[1], rest, 0, out);
}

/**
 * sin(πx) as a double-double into out[0], out[1], for a finite x: the exact reduction of
 * `sinPiScalar` to t in [0, ¼] and a sine or cosine of u = πt (π as a double-double), whose
 * Taylor series has its terms up to u⁴ in double-double and the rest (below 5e-5) in double.
 */
export function gammaSinPiDD(x: f64, out: f64[]): void {
  const r = x - 2 * Math.round(x / 2);
  let a = Math.abs(r);
  if (a > 0.5) a = 1 - a;
  const useCos = a > 0.25;
  const t = useCos ? 0.5 - a : a;
  // u = π·t, π = 3.141592653589793 + 1.2246467991473532e-16.
  const uh = 3.141592653589793 * t;
  const ul = gammaProdErr(3.141592653589793, t, uh) + 1.2246467991473532e-16 * t;
  gammaMulDD(uh, ul, uh, ul, out);
  const u2h = out[0];
  const u2l = out[1];
  gammaMulDD(u2h, u2l, u2h, u2l, out);
  const u4h = out[0];
  const u4l = out[1];
  const v = u2h;
  let sh: f64;
  let sl: f64;
  if (useCos) {
    // cos u = 1 − u²/2 + u⁴/24 − u⁶/720 + … + u²⁰/20!
    const tail =
      v *
      v *
      v *
      (-1 / 720 +
        v *
          (1 / 40320 +
            v *
              (-1 / 3628800 +
                v *
                  (1 / 479001600 +
                    v *
                      (-1 / 87178291200 +
                        v *
                          (1 / 20922789888000 +
                            v * (-1 / 6402373705728000 + v / 2432902008176640000)))))));
    gammaDivSmallDD(u4h, u4l, 24, out);
    gammaAddDD(1, 0, -0.5 * u2h, -0.5 * u2l, out);
    const ch = out[0];
    const cl = out[1];
    gammaDivSmallDD(u4h, u4l, 24, out);
    gammaAddDD(ch, cl, out[0], out[1], out);
    gammaAddDD(out[0], out[1], tail, 0, out);
    sh = out[0];
    sl = out[1];
  } else {
    // sin u = u·(1 − u²/6 + u⁴/120 − u⁶/5040 + … + u²⁰/21!)
    const tail =
      v *
      v *
      v *
      (-1 / 5040 +
        v *
          (1 / 362880 +
            v *
              (-1 / 39916800 +
                v *
                  (1 / 6227020800 +
                    v *
                      (-1 / 1307674368000 +
                        v *
                          (1 / 355687428096000 +
                            v * (-1 / 121645100408832000 + v / 51090942171709440000)))))));
    gammaDivSmallDD(u2h, u2l, 6, out);
    gammaAddDD(1, 0, -out[0], -out[1], out);
    const fh = out[0];
    const fl = out[1];
    gammaDivSmallDD(u4h, u4l, 120, out);
    gammaAddDD(fh, fl, out[0], out[1], out);
    gammaAddDD(out[0], out[1], tail, 0, out);
    gammaMulDD(uh, ul, out[0], out[1], out);
    sh = out[0];
    sl = out[1];
  }
  if (r < 0) {
    sh = -sh;
    sl = -sl;
  }
  out[0] = sh;
  out[1] = sl;
}

/**
 * ln|Γ(x)| for a finite double x that is not a pole (0, −1, −2, …), as a double-double into
 * out[0], out[1], and the sign of Γ(x) into out[2] (see the section comment).
 */
export function gammaLogAbsDD(x: f64, out: f64[]): void {
  out[2] = 1;
  if (x >= 8) {
    gammaStirlingDD(x, 0, out);
    return;
  }
  if (x > 0 && x < 5.551115123125783e-17 /* 2^-54 */) {
    // ln Γ(x) = −ln x − γx + O(x²), and x² is below 2^-108 of ln x.
    gammaLnDD(x, out);
    gammaAddDD(-out[0], -out[1], -0.5772156649015329 * x, 0, out);
    return;
  }
  if (x > -12) {
    if (Math.abs(x - 1) <= 0.1) {
      gammaNearOneTwoDD(x - 1, 0, false, out);
      return;
    }
    if (x >= 1.5) {
      // x = t + j with t in [1.5, 2.5) (x − j is exact): ln Γ(x) = ln Γ(t) + ln((x − 1)…(x − j)).
      const j = Math.floor(x - 1.5);
      gammaNearTwoWideDD(x - j - 2, 0, out);
      if (j === 0) return;
      const sh = out[0];
      const sl = out[1];
      let ph = x - 1;
      let pl = 0;
      for (let i = 2; i <= j; i++) {
        gammaMulDD(ph, pl, x - i, 0, out);
        ph = out[0];
        pl = out[1];
      }
      gammaLnDD(ph, out);
      gammaAddDD(sh, sl, out[0], out[1] + pl / ph, out);
      return;
    }
    if (x >= 0.5) {
      // ln Γ(x) = ln Γ(x + 1) − ln x, x + 1 in [1.5, 2.5) as a two-sum.
      const th = x + 1;
      const tl = gammaSumErr(x, 1, th);
      gammaNearTwoWideDD(th - 2, tl, out);
      const sh = out[0];
      const sl = out[1];
      gammaLnDD(x, out);
      gammaAddDD(sh, sl, -out[0], -out[1], out);
      return;
    }
    // ln|Γ(x)| = ln Γ(x + n) − ln|x(x + 1)…(x + n − 1)|, x + n ≥ 8 (≥ 12 for x < 0); each factor is an exact
    // two-sum, and the product a double-double.
    // Shift to 8 for x > 0; to 12 for x < 0, where ln|Γ| has zeros and the truncation error of
    // Stirling's series at 8 (2e-18) would be ulps of a small result.
    const n = Math.ceil((x > 0 ? 8 : 12) - x);
    let ph = x;
    let pl = 0;
    for (let i = 1; i < n; i++) {
      const fh = x + i;
      const fl = gammaSumErr(x, i, fh);
      gammaMulDD(ph, pl, fh, fl, out);
      ph = out[0];
      pl = out[1];
    }
    const sign = ph < 0 ? -1 : 1;
    gammaLnDD(sign * ph, out);
    const lph = out[0];
    const lpl = out[1] + pl / ph;
    const zh = x + n;
    const zl = gammaSumErr(x, n, zh);
    gammaStirlingDD(zh, zl, out);
    gammaAddDD(out[0], out[1], -lph, -lpl, out);
    out[2] = sign;
    return;
  }
  // x ≤ −12: ln|Γ(x)| = ln π − ln|sin πx| − ln Γ(1 − x), Γ(x) with the sign of sin πx.
  gammaSinPiDD(x, out);
  const sign = out[0] < 0 ? -1 : 1;
  const sh = sign * out[0];
  const sl = sign * out[1];
  gammaLnDD(sh, out);
  // ln π = 1.1447298858494002 + 1.0265951162707826e-17
  gammaAddDD(1.1447298858494002, 1.0265951162707826e-17, -out[0], -(out[1] + sl / sh), out);
  const ah = out[0];
  const al = out[1];
  const zh = 1 - x;
  const zl = gammaSumErr(1, -x, zh);
  gammaStirlingDD(zh, zl, out);
  gammaAddDD(ah, al, -out[0], -out[1], out);
  out[2] = sign;
}

/**
 * exp(ah + al), rounded once, for the double-double argument of `gammaScalar` (|ah| < 750):
 * k = round(a/ln 2), r = (a − k·ln 2)/16 as a double-double (|r| < 0.022), e^r − 1 by its Taylor
 * series (r + r²/2 in double-double, the rest below 2e-6 in double), four squarings
 * (e ← 2e + e²), then 2^k.
 */
export function gammaExpDD(ah: f64, al: f64, out: f64[]): f64 {
  if (ah > 710) return Infinity;
  if (ah < -746) return 0;
  // floor(· + ½), not Math.round: the AssemblyScript port rounds a tie the same way.
  const k = Math.floor(ah / 0.6931471805599453 + 0.5);
  const kh = k * 0.6931471805599453;
  // a − k ln 2: ah − kh is exact (Sterbenz) for k ≠ 0.
  const rh0 = ah - kh;
  const rl0 = al - gammaProdErr(k, 0.6931471805599453, kh) - k * 2.3190468138462996e-17;
  const rh1 = rh0 + rl0;
  const rl1 = rl0 - (rh1 - rh0);
  const rh = rh1 / 16;
  const rl = rl1 / 16;
  const rest =
    rh *
    rh *
    rh *
    (1 / 6 +
      rh *
        (1 / 24 +
          rh *
            (1 / 120 +
              rh *
                (1 / 720 +
                  rh * (1 / 5040 + rh * (1 / 40320 + rh * (1 / 362880 + rh / 3628800)))))));
  gammaMulDD(rh, rl, rh, rl, out);
  gammaAddDD(rh, rl, 0.5 * out[0], 0.5 * out[1], out);
  gammaAddDD(out[0], out[1], rest, 0, out);
  for (let i = 0; i < 4; i++) {
    const eh = out[0];
    const el = out[1];
    gammaMulDD(eh, el, eh, el, out);
    gammaAddDD(2 * eh, 2 * el, out[0], out[1], out);
  }
  gammaAddDD(1, 0, out[0], out[1], out);
  // One rounding: (h + l) is a double after the two-sum; the scaling by 2^k is exact unless the
  // result is subnormal.
  return gammaScale2(out[0] + out[1], k);
}

/**
 * Log-gamma function using Lanczos approximation (g=7, n=9), within a few ulps away from the zeros
 * of ln Γ (the internal ln Γ of the beta, incomplete gamma and Bessel kernels, whose pinned
 * values it keeps). The public `lgamma` is `lgammaScalar` (one ulp, #1872).
 * Poles at non-positive integers return +Infinity; negative non-integers use
 * the reflection formula.
 */
export function _lgamma(x: f64): f64 {
  if (x <= 0 && x === Math.floor(x)) return Infinity;
  if (x < 0.5) {
    // Reflection: lgamma is log|Γ(x)|, so use |sin(πx)| — bare sin(πx) is
    // negative for negative non-integer x and would yield NaN. (The earlier
    // typed/special.ts copy used bare sin and returned NaN for e.g. -0.5; the
    // WASM-bridge copy used abs and was correct. Reconciled to the correct form.)
    // sinPiScalar reduces x exactly: Math.sin(Math.PI * x) lost digits next to an integer.
    const sinPiX = Math.abs(sinPiScalar(x));
    if (sinPiX === 0) return Infinity;
    return Math.log(Math.PI / sinPiX) - _lgamma(1 - x);
  }
  x -= 1;
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  let sum = c[0];
  for (let i = 1; i < g + 2; i++) {
    sum += c[i] / (x + i);
  }
  const t = x + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum);
}

/**
 * ln|Γ(x)| (SciPy `gammaln`): +Infinity at the poles 0, −1, −2, … and at ±Infinity, NaN for NaN,
 * finite at every negative non-integer (`_lgamma(-0.5) = ln(2√π)`). Within one ulp (see the
 * section comment; near the zeros of ln|Γ| on the negative axis, where the result is small, the
 * error is below 1e-19 absolute).
 */
export function lgammaScalar(x: f64): f64 {
  if (x !== x) return NaN;
  if (x <= 0 && x === Math.floor(x)) return Infinity;
  if (x === Infinity) return Infinity;
  if (x === 1 || x === 2) return 0;
  const out = [0, 0, 0];
  gammaLogAbsDD(x, out);
  return out[0] + out[1];
}

/**
 * Γ(x) for a finite non-integer x: the sign and exp of ln|Γ(x)|, both in double-double, rounded
 * once (within one ulp; see the section comment). Overflows to ±Infinity above 171.62 and below
 * about 5.6e-309, and underflows to ±0 below about −190.
 */
export function gammaNonIntegerScalar(x: f64): f64 {
  if (x > 172) return Infinity;
  const out = [0, 0, 0];
  gammaLogAbsDD(x, out);
  const sign = out[2];
  return sign * gammaExpDD(out[0], out[1], out);
}

/**
 * The functions `lgammaScalar` and `gammaNonIntegerScalar` call, in an order a worker kernel source
 * can declare them in (`kernelSource`): a kernel that runs `lgammaScalar` lists these. Not referenced by any
 * function of this module (the serialization invariant).
 */
export const LGAMMA_KERNEL_DEPS = [
  gammaSumErr,
  gammaProdErr,
  gammaPow2,
  gammaScale2,
  gammaMulDD,
  gammaAddDD,
  gammaDivSmallDD,
  gammaLnDD,
  gammaStirlingDD,
  gammaNearOneTwoDD,
  gammaNearTwoWideDD,
  gammaSinPiDD,
  gammaLogAbsDD,
  gammaExpDD,
  lgammaScalar,
];

/**
 * Reciprocal gamma 1 / Gamma(z), with the sign of Gamma. It is 0 at a non-positive integer
 * (where Gamma has a pole) and exact in sign everywhere: for z < 0 the reflection
 * 1 / Gamma(z) = sin(pi z) Gamma(1 - z) / pi uses `sinPiScalar`. Overflows to +-Infinity when
 * Gamma(1 - z) does (1 - z above 171.6). A NaN z gives NaN.
 */
export function rgammaScalar(z: f64): f64 {
  if (z !== z) return NaN;
  if (z > 0) return Math.exp(-_lgamma(z));
  if (z === Math.floor(z)) return 0;
  return (sinPiScalar(z) * Math.exp(_lgamma(1 - z))) / Math.PI;
}

/**
 * Complementary error function erfc(x), accurate to ~1e-16 and tail-safe.
 * Self-contained (`Math` only, recursive by name) for worker `kernelSource` serialization.
 */
export function erfcSelfContained(x: f64): f64 {
  if (x !== x) return NaN;
  if (!isFinite(x)) return x > 0 ? 0 : 2;
  if (x < 0) return 2 - erfcSelfContained(-x);
  if (x < 1.5) {
    const c = 2 / Math.sqrt(Math.PI);
    let sum: f64 = x;
    let term: f64 = x;
    for (let n = 1; n < 80; n++) {
      term *= (-x * x) / n;
      const inc = term / (2 * n + 1);
      sum += inc;
      if (Math.abs(inc) < Math.abs(sum) * 1e-17) break;
    }
    return 1 - c * sum;
  }
  const tiny = 1e-300;
  let f: f64 = x;
  let C: f64 = f;
  let D: f64 = 0;
  for (let i = 1; i <= 300; i++) {
    const ai = i / 2;
    D = x + ai * D;
    if (D === 0) D = tiny;
    D = 1 / D;
    C = x + ai / C;
    if (C === 0) C = tiny;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / f;
}

/** Complementary error function erfc(x) = 1 - erf(x); thin wrapper for typed dispatch. */
export function erfcScalar(x: f64): f64 {
  return erfcSelfContained(x);
}

/** Normal CDF Φ(x; μ, σ) = ½·erfc((μ−x)/(σ√2)); same-module for worker kernels. */
export function normalCDFScalar(x: f64, mu: f64, sigma: f64): f64 {
  if (!(sigma > 0)) return NaN;
  return 0.5 * erfcSelfContained((mu - x) / (sigma * Math.SQRT2));
}

/** Imaginary error function erfi(x). */
export function erfiScalar(x: f64): f64 {
  const c = 2 / Math.sqrt(Math.PI);
  let sum: f64 = 0;
  let term: f64 = x;
  for (let n = 0; n < 100; n++) {
    sum += term / (2 * n + 1);
    term *= (x * x) / (n + 1);
    if (Math.abs(term / (2 * n + 3)) < Math.abs(sum) * 1e-15) break;
  }
  return c * sum;
}

/** Digamma function psi(x) = d/dx ln(Gamma(x)). */
export function digammaScalar(x: f64): f64 {
  if (x <= 0 && x === Math.floor(x)) return NaN;
  if (x < 0) {
    // psi(x) = psi(1 - x) - pi cot(pi x). The exact reduction keeps the digits next to a negative
    // integer, where Math.PI * -x rounded (digamma(-10.0000000001) was 3.7e-6 off).
    return digammaScalar(-x + 1) + (Math.PI * cosPiScalar(-x)) / sinPiScalar(-x);
  }

  let result = 0;
  let z = x;
  while (z < 8) {
    result -= 1 / z;
    z += 1;
  }

  result += Math.log(z) - 0.5 / z;
  const z2 = 1.0 / (z * z);
  const coeffs = [1.0 / 12, -1.0 / 120, 1.0 / 252, -1.0 / 240, 1.0 / 132, -691.0 / 32760, 1.0 / 12];
  let zPow = z2;
  for (const c of coeffs) {
    result -= c * zPow;
    zPow *= z2;
  }
  return result;
}
