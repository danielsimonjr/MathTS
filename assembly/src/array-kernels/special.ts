/**
 * Bessel J/Y, Airy Ai/Bi, lgamma — AssemblyScript parity port.
 *
 * AssemblyScript implementations of:
 *   Bessel/lgamma scalars
 *   Bessel array kernels
 *   Airy scalars
 *
 * All exported functions accept / return Float64Array and use the same
 * typed-array calling convention as the other AS kernels (tridiag.ts, poly.ts).
 *
 * Bessel J0/J1/Y0/Y1: ascending series for |x| <= 4, CF1 and Steed's CF2 below
 *   17, the Hankel expansion with the exact phase above; Jn via Miller backward / forward recurrence, Yn via forward
 *   recurrence. Validated to <1e-9 vs mpmath (tests/diff-special.test.mjs).
 * Airy Ai/Bi: convergent series for |x| <= 5, asymptotic (with in-loop
 *   generated u_k coefficients) beyond. Validated to <1e-9 vs mpmath.
 *
 * Slice 4.9 — companion to Slice 3.10c-1.
 * Slice 5.8 — adds lgamma array kernel.
 */

// ===========================================================================
// Log-gamma function (#1872): a line-for-line port of `lgammaScalar` and its double-double helpers in
// functions/src/wasm/special/scalars.ts (see the section comment there for the algorithm and its
// error bound). The same IEEE operations in the same order, so `lgamma_f64` returns the same bits
// as the JS scalar; the JS functions return their two-double results in an `out` array, these in
// the module globals `_gOut0`, `_gOut1`, `_gOut2` (scalars, not heap objects: see CLAUDE.md on the
// stub runtime). `Math.log2` only picks the first guess of the exponent, which is then normalized
// exactly, so a last-bit difference of `Math.log2` between the engines does not reach the result.
// ===========================================================================

let _gOut0: f64 = 0.0;
let _gOut1: f64 = 0.0;
let _gOut2: f64 = 0.0;

/** 2^k for an integer k in [−1022, 1023], exactly (the IEEE bit pattern). */
@inline
function _pow2(k: f64): f64 {
  return reinterpret<f64>(<u64>(<i64>k + 1023) << 52);
}

/** The exact error of the rounded sum s = fl(a + b) (Knuth's two-sum). */
function gammaSumErr(a: f64, b: f64, s: f64): f64 {
  const z = s - a;
  return a - (s - z) + (b - z);
}

/** The exact error of the rounded product p = fl(a·b) (Dekker), for |a|, |b| ≤ 2^995. */
function gammaProdErr(a: f64, b: f64, p: f64): f64 {
  let t: f64 = 134217729.0 * a;
  const ah = t - (t - a);
  const al = a - ah;
  t = 134217729.0 * b;
  const bh = t - (t - b);
  const bl = b - bh;
  return ah * bh - p + ah * bl + al * bh + al * bl;
}

/**
 * 2^k for an integer k in [−1022, 1023], exactly, by binary powering of 2 (every factor and product
 * is a power of two in range). `_pow2(k)` gives the same value but costs about 85 ns on V8, where
 * this loop takes a few: it dominated the logarithm of `lgammaScalar`.
 */
function gammaPow2(k: f64): f64 {
  return _pow2(k);
}

/** x · 2^e for an integer e in about ±2200, by factors that are themselves finite doubles. */
function gammaScale2(x: f64, e: f64): f64 {
  let v: f64 = x;
  let k: f64 = e;
  while (k > 1000.0) {
    v *= 1.0715086071862673e301; // 2^1000
    k -= 1000.0;
  }
  while (k < -1000.0) {
    v *= 9.332636185032189e-302; // 2^-1000
    k += 1000.0;
  }
  return v * gammaPow2(k);
}

/** (ah + al)·(bh + bl) as a double-double into _gOut0, _gOut1 (|ah| ≤ 2^995). */
function gammaMulDD(ah: f64, al: f64, bh: f64, bl: f64): void {
  const p = ah * bh;
  const e = gammaProdErr(ah, bh, p) + (ah * bl + al * bh);
  const h = p + e;
  _gOut0 = h;
  _gOut1 = e - (h - p);
}

/** (ah + al) + (bh + bl) as a double-double into _gOut0, _gOut1. */
function gammaAddDD(ah: f64, al: f64, bh: f64, bl: f64): void {
  const s = ah + bh;
  const e = gammaSumErr(ah, bh, s) + (al + bl);
  const h = s + e;
  _gOut0 = h;
  _gOut1 = e - (h - s);
}

/** (h + l)/c for a small integer c, as a double-double into _gOut0, _gOut1. */
function gammaDivSmallDD(h: f64, l: f64, c: f64): void {
  const q = h / c;
  const p = c * q;
  // h − c·q exactly: h − p is exact (Sterbenz), and the product error is exact (Dekker).
  const r = h - p - gammaProdErr(c, q, p) + l;
  const lo = r / c;
  const s = q + lo;
  _gOut0 = s;
  _gOut1 = lo - (s - q);
}

/**
 * ln x for a positive finite double x, as a double-double into _gOut0, _gOut1, with an absolute
 * error below 2e-20 (the double tail of the atanh series) plus 1e-32·|ln x|.
 */
function gammaLnDD(x: f64): void {
  // x = m·2^k with m in [1/√2, √2): halving or doubling (exact) for |k| ≤ 64, the common range,
  // else a first guess from log2 and an exact scaling. The interval is half-open, so the result
  // does not depend on the guess.
  let k = 0.0;
  let m = x;
  if (x > 1.8446744073709552e19 || x < 5.421010862427522e-20) {
    k = Math.round(Math.log2(x));
    m = gammaScale2(x, -k);
  }
  while (m > 1.4142135623730951) {
    m *= 0.5;
    k += 1.0;
  }
  while (m < 0.7071067811865476) {
    m *= 2.0;
    k -= 1.0;
  }
  // s = (m − 1)/(m + 1): m − 1 is exact (Sterbenz), m + 1 is a two-sum, one correction step.
  const num = m - 1.0;
  const dh = m + 1.0;
  const dl = gammaSumErr(m, 1.0, dh);
  const sh = num / dh;
  const p = sh * dh;
  const sl = (num - p - gammaProdErr(sh, dh, p) - sh * dl) / dh;
  // s² and s²/3 as double-doubles; s⁴/5 + s⁶/7 + … + s²⁶/27 in double (below 1.8e-4).
  const s2h = sh * sh;
  const s2l = gammaProdErr(sh, sh, s2h) + 2.0 * sh * sl;
  gammaDivSmallDD(s2h, s2l, 3.0);
  const th = _gOut0;
  const tl = _gOut1;
  const u = s2h;
  const rest =
    u *
    u *
    (1.0 / 5.0 +
      u *
        (1.0 / 7.0 +
          u *
            (1.0 / 9.0 +
              u *
                (1.0 / 11.0 +
                  u *
                    (1.0 / 13.0 +
                      u *
                        (1.0 / 15.0 +
                          u *
                            (1.0 / 17.0 +
                              u *
                                (1.0 / 19.0 +
                                  u * (1.0 / 21.0 + u * (1.0 / 23.0 + u * (1.0 / 25.0 + u / 27.0)))))))))));
  // T = s²/3 + rest; ln m = 2s + 2s·T.
  const Th = th + rest;
  const Tl = gammaSumErr(th, rest, Th) + tl;
  gammaMulDD(sh, sl, Th, Tl);
  gammaAddDD(2.0 * sh, 2.0 * sl, 2.0 * _gOut0, 2.0 * _gOut1);
  const lmh = _gOut0;
  const lml = _gOut1;
  // + k·ln 2 (ln 2 = 0.6931471805599453 + 2.3190468138462996e-17).
  const kh = k * 0.6931471805599453;
  const kl = gammaProdErr(k, 0.6931471805599453, kh) + k * 2.3190468138462996e-17;
  gammaAddDD(kh, kl, lmh, lml);
}

/**
 * ln Γ(z) for z = zh + zl ≥ 8 by Stirling's series (see the section comment), as a double-double
 * into _gOut0, _gOut1. Overflows to +Infinity above about 2.55e305, as ln Γ does.
 */
function gammaStirlingDD(zh: f64, zl: f64): void {
  gammaLnDD(zh);
  // ln(zh + zl) = ln zh + zl/zh (the next term, (zl/zh)²/2, is below 2^-107), minus 1.
  const l1h = _gOut0 - 1.0;
  const l1l = gammaSumErr(_gOut0, -1.0, l1h) + _gOut1 + zl / zh;
  // a = z − ½ as a double-double.
  const ah = zh - 0.5;
  const al = gammaSumErr(zh, -0.5, ah) + zl;
  // (z − ½)(ln z − 1), with a power-of-two scale where Dekker's split would overflow.
  const sc = ah > 8.452712498170644e270 ? 7.888609052210118e-31 : 1.0; // 2^900, 2^-100
  gammaMulDD(ah * sc, al * sc, l1h, l1l);
  const ph = _gOut0 / sc;
  const pl = _gOut1 / sc;
  if (ph == Infinity) {
    // ln Γ(z) itself overflows (z above about 2.55e305).
    _gOut1 = 0.0;
    _gOut0 = Infinity;
    return;
  }
  // 1/(12z) as a double-double (w = 1/z with one correction step, then /12); the rest of the
  // series, below 1.7e-6, in double.
  const w = 1.0 / zh;
  // (Above 2^500 the whole series is below 2^-500 of the result: no correction, and no split.)
  const wl = zh > 3.273390607896142e150 /* 2.0^500.0 */ ? 0.0 : (1.0 - zh * w - gammaProdErr(zh, w, zh * w)) / zh - (w * zl) / zh;
  const w2 = w * w;
  const rest =
    w *
    w2 *
    (-1.0 / 360.0 +
      w2 *
        (1.0 / 1260.0 +
          w2 *
            (-1.0 / 1680.0 +
              w2 *
                (1.0 / 1188.0 +
                  w2 *
                    (-691.0 / 360360.0 +
                      w2 *
                        (1.0 / 156.0 +
                          w2 *
                            (-3617.0 / 122400.0 +
                              w2 * (43867.0 / 244188.0 + w2 * (-174611.0 / 125400.0)))))))));
  // + (½ ln 2π − ½): ½ ln 2π = 0.9189385332046728 − 3.8782941580672414e-17, and the subtraction
  // of ½ from its leading double is exact (Sterbenz).
  gammaDivSmallDD(w, wl, 12.0);
  const lh = _gOut0;
  const ll = _gOut1 + rest;
  gammaAddDD(ph, pl, 0.9189385332046728 - 0.5, -3.8782941580672414e-17);
  gammaAddDD(_gOut0, _gOut1, lh, ll);
}

/**
 * ln Γ(1 + ε) (`two` false) or ln Γ(2 + ε) (`two` true) for |ε| ≤ 0.1, ε = eh + el, by the Taylor
 * series at 1 or 2 (see the section comment), into _gOut0, _gOut1. The first two terms are
 * double-doubles, the rest (below 0.0007 of the result) is in double.
 */
function gammaNearOneTwoDD(eh: f64, el: f64, two: boolean): void {
  const e = eh;
  let rest: f64 = 0.0;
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
  gammaMulDD(eh, el, eh, el);
  const e2h = _gOut0;
  const e2l = _gOut1;
  gammaMulDD(c2h, 1.520336175199238e-17, e2h, e2l);
  const bh = _gOut0;
  const bl = _gOut1;
  gammaMulDD(c1h, c1l, eh, el);
  gammaAddDD(_gOut0, _gOut1, bh, bl);
  gammaAddDD(_gOut0, _gOut1, rest, 0.0);
}

/**
 * ln Γ(2 + ε) for |ε| ≤ 0.5, ε = eh + el, into _gOut0, _gOut1: the Taylor series at 2,
 * (1 − γ)ε + Σ_{k≥2} (−1)^k (ζ(k) − 1) ε^k / k, whose terms fall like 2^-k·|ε|^k; with 30 terms
 * (to k = 32) the truncation is below 3e-20 at |ε| = 0.5. The first two terms are double-doubles,
 * the rest (below 0.012) is in double. The common mid-range of `lgammaScalar` (0.5 ≤ x < 8) shifts
 * to this series with one logarithm instead of Stirling's series with two.
 */
function gammaNearTwoWideDD(eh: f64, el: f64): void {
  const e = eh;
  const rest = e * e * e * (-0.0673523010531981 + e * (0.020580808427784546 + e * (-0.007385551028673986 + e * (0.0028905103307415234 + e * (-0.001192753911703261 + e * (0.0005096695247430425 + e * (-0.00022315475845357939 + e * (9.945751278180853e-5 + e * (-4.492623673813314e-5 + e * (2.050721277567069e-5 + e * (-9.439488275268397e-6 + e * (4.374866789907488e-6 + e * (-2.039215753801366e-6 + e * (9.55141213040742e-7 + e * (-4.492469198764566e-7 + e * (2.1207184805554665e-7 + e * (-1.0043224823968099e-7 + e * (4.7698101693639804e-8 + e * (-2.2711094608943164e-8 + e * (1.0838659214896955e-8 + e * (-5.183475041970047e-9 + e * (2.4836745438024785e-9 + e * (-1.1921401405860912e-9 + e * (5.731367241678862e-10 + e * (-2.7595228851242334e-10 + e * (1.330476437424449e-10 + e * (-6.4229645638381e-11 + e * (3.1044247747322276e-11 + e * (-1.5021384080754142e-11 + e * (7.275974480239079e-12))))))))))))))))))))))))))))));
  gammaMulDD(eh, el, eh, el);
  const e2h = _gOut0;
  const e2l = _gOut1;
  gammaMulDD(0.3224670334241132, 1.520336175199238e-17, e2h, e2l);
  const bh = _gOut0;
  const bl = _gOut1;
  gammaMulDD(0.42278433509846713, 4.942915152430645e-18, eh, el);
  gammaAddDD(_gOut0, _gOut1, bh, bl);
  gammaAddDD(_gOut0, _gOut1, rest, 0.0);
}

/**
 * sin(πx) as a double-double into _gOut0, _gOut1, for a finite x: the exact reduction of
 * `sinPiScalar` to t in [0, ¼] and a sine or cosine of u = πt (π as a double-double), whose
 * Taylor series has its terms up to u⁴ in double-double and the rest (below 5e-5) in double.
 */
function gammaSinPiDD(x: f64): void {
  const r = x - 2.0 * Math.round(x / 2.0);
  let a: f64 = Math.abs(r);
  if (a > 0.5) a = 1.0 - a;
  const useCos = a > 0.25;
  const t = useCos ? 0.5 - a : a;
  // u = π·t, π = 3.141592653589793 + 1.2246467991473532e-16.
  const uh = 3.141592653589793 * t;
  const ul = gammaProdErr(3.141592653589793, t, uh) + 1.2246467991473532e-16 * t;
  gammaMulDD(uh, ul, uh, ul);
  const u2h = _gOut0;
  const u2l = _gOut1;
  gammaMulDD(u2h, u2l, u2h, u2l);
  const u4h = _gOut0;
  const u4l = _gOut1;
  const v = u2h;
  let sh: f64 = 0.0;
  let sl: f64 = 0.0;
  if (useCos) {
    // cos u = 1 − u²/2 + u⁴/24 − u⁶/720 + … + u²⁰/20!
    const tail =
      v *
      v *
      v *
      (-1.0 / 720.0 +
        v *
          (1.0 / 40320.0 +
            v *
              (-1.0 / 3628800.0 +
                v *
                  (1.0 / 479001600.0 +
                    v *
                      (-1.0 / 87178291200.0 +
                        v *
                          (1.0 / 20922789888000.0 +
                            v * (-1.0 / 6402373705728000.0 + v / 2432902008176640000.0)))))));
    gammaDivSmallDD(u4h, u4l, 24.0);
    gammaAddDD(1.0, 0.0, -0.5 * u2h, -0.5 * u2l);
    const ch = _gOut0;
    const cl = _gOut1;
    gammaDivSmallDD(u4h, u4l, 24.0);
    gammaAddDD(ch, cl, _gOut0, _gOut1);
    gammaAddDD(_gOut0, _gOut1, tail, 0.0);
    sh = _gOut0;
    sl = _gOut1;
  } else {
    // sin u = u·(1 − u²/6 + u⁴/120 − u⁶/5040 + … + u²⁰/21!)
    const tail =
      v *
      v *
      v *
      (-1.0 / 5040.0 +
        v *
          (1.0 / 362880.0 +
            v *
              (-1.0 / 39916800.0 +
                v *
                  (1.0 / 6227020800.0 +
                    v *
                      (-1.0 / 1307674368000.0 +
                        v *
                          (1.0 / 355687428096000.0 +
                            v * (-1.0 / 121645100408832000.0 + v / 51090942171709440000.0)))))));
    gammaDivSmallDD(u2h, u2l, 6.0);
    gammaAddDD(1.0, 0.0, -_gOut0, -_gOut1);
    const fh = _gOut0;
    const fl = _gOut1;
    gammaDivSmallDD(u4h, u4l, 120.0);
    gammaAddDD(fh, fl, _gOut0, _gOut1);
    gammaAddDD(_gOut0, _gOut1, tail, 0.0);
    gammaMulDD(uh, ul, _gOut0, _gOut1);
    sh = _gOut0;
    sl = _gOut1;
  }
  if (r < 0.0) {
    sh = -sh;
    sl = -sl;
  }
  _gOut0 = sh;
  _gOut1 = sl;
}

/**
 * ln|Γ(x)| for a finite double x that is not a pole (0, −1, −2, …), as a double-double into
 * _gOut0, _gOut1, and the sign of Γ(x) into _gOut2 (see the section comment).
 */
function gammaLogAbsDD(x: f64): void {
  _gOut2 = 1.0;
  if (x >= 8.0) {
    gammaStirlingDD(x, 0.0);
    return;
  }
  if (x > 0.0 && x < 5.551115123125783e-17 /* 2.0^-54.0 */) {
    // ln Γ(x) = −ln x − γx + O(x²), and x² is below 2^-108 of ln x.
    gammaLnDD(x);
    gammaAddDD(-_gOut0, -_gOut1, -0.5772156649015329 * x, 0.0);
    return;
  }
  if (x > -12.0) {
    if (Math.abs(x - 1.0) <= 0.1) {
      gammaNearOneTwoDD(x - 1.0, 0.0, false);
      return;
    }
    if (x >= 1.5) {
      // x = t + j with t in [1.5, 2.5) (x − j is exact): ln Γ(x) = ln Γ(t) + ln((x − 1)…(x − j)).
      const j = Math.floor(x - 1.5);
      gammaNearTwoWideDD(x - j - 2.0, 0.0);
      if (j == 0.0) return;
      const sh = _gOut0;
      const sl = _gOut1;
      let ph = x - 1.0;
      let pl: f64 = 0.0;
      for (let i: f64 = 2.0; i <= j; i += 1.0) {
        gammaMulDD(ph, pl, x - i, 0.0);
        ph = _gOut0;
        pl = _gOut1;
      }
      gammaLnDD(ph);
      gammaAddDD(sh, sl, _gOut0, _gOut1 + pl / ph);
      return;
    }
    if (x >= 0.5) {
      // ln Γ(x) = ln Γ(x + 1) − ln x, x + 1 in [1.5, 2.5) as a two-sum.
      const th = x + 1.0;
      const tl = gammaSumErr(x, 1.0, th);
      gammaNearTwoWideDD(th - 2.0, tl);
      const sh = _gOut0;
      const sl = _gOut1;
      gammaLnDD(x);
      gammaAddDD(sh, sl, -_gOut0, -_gOut1);
      return;
    }
    // ln|Γ(x)| = ln Γ(x + n) − ln|x(x + 1)…(x + n − 1)|, x + n ≥ 8 (≥ 12 for x < 0); each factor is an exact
    // two-sum, and the product a double-double.
    // Shift to 8 for x > 0; to 12 for x < 0, where ln|Γ| has zeros and the truncation error of
    // Stirling's series at 8 (2e-18) would be ulps of a small result.
    const n = Math.ceil((x > 0.0 ? 8.0 : 12.0) - x);
    let ph: f64 = x;
    let pl: f64 = 0.0;
    for (let i: f64 = 1.0; i < n; i += 1.0) {
      const fh = x + i;
      const fl = gammaSumErr(x, i, fh);
      gammaMulDD(ph, pl, fh, fl);
      ph = _gOut0;
      pl = _gOut1;
    }
    const sign = ph < 0.0 ? -1.0 : 1.0;
    gammaLnDD(sign * ph);
    const lph = _gOut0;
    const lpl = _gOut1 + pl / ph;
    const zh = x + n;
    const zl = gammaSumErr(x, n, zh);
    gammaStirlingDD(zh, zl);
    gammaAddDD(_gOut0, _gOut1, -lph, -lpl);
    _gOut2 = sign;
    return;
  }
  // x ≤ −12: ln|Γ(x)| = ln π − ln|sin πx| − ln Γ(1 − x), Γ(x) with the sign of sin πx.
  gammaSinPiDD(x);
  const sign = _gOut0 < 0.0 ? -1.0 : 1.0;
  const sh = sign * _gOut0;
  const sl = sign * _gOut1;
  gammaLnDD(sh);
  // ln π = 1.1447298858494002 + 1.0265951162707826e-17
  gammaAddDD(1.1447298858494002, 1.0265951162707826e-17, -_gOut0, -(_gOut1 + sl / sh));
  const ah = _gOut0;
  const al = _gOut1;
  const zh = 1.0 - x;
  const zl = gammaSumErr(1.0, -x, zh);
  gammaStirlingDD(zh, zl);
  gammaAddDD(ah, al, -_gOut0, -_gOut1);
  _gOut2 = sign;
}

/**
 * exp(ah + al), rounded once, for the double-double argument of `gammaScalar` (|ah| < 750):
 * k = round(a/ln 2), r = (a − k·ln 2)/16 as a double-double (|r| < 0.022), e^r − 1 by its Taylor
 * series (r + r²/2 in double-double, the rest below 2e-6 in double), four squarings
 * (e ← 2e + e²), then 2^k.
 */
function gammaExpDD(ah: f64, al: f64): f64 {
  if (ah > 710.0) return Infinity;
  if (ah < -746.0) return 0.0;
  // floor(· + ½), not Math.round: the AssemblyScript port rounds a tie the same way.
  const k = Math.floor(ah / 0.6931471805599453 + 0.5);
  const kh = k * 0.6931471805599453;
  // a − k ln 2: ah − kh is exact (Sterbenz) for k ≠ 0.
  const rh0 = ah - kh;
  const rl0 = al - gammaProdErr(k, 0.6931471805599453, kh) - k * 2.3190468138462996e-17;
  const rh1 = rh0 + rl0;
  const rl1 = rl0 - (rh1 - rh0);
  const rh = rh1 / 16.0;
  const rl = rl1 / 16.0;
  const rest =
    rh *
    rh *
    rh *
    (1.0 / 6.0 +
      rh *
        (1.0 / 24.0 +
          rh *
            (1.0 / 120.0 +
              rh *
                (1.0 / 720.0 +
                  rh * (1.0 / 5040.0 + rh * (1.0 / 40320.0 + rh * (1.0 / 362880.0 + rh / 3628800.0)))))));
  gammaMulDD(rh, rl, rh, rl);
  gammaAddDD(rh, rl, 0.5 * _gOut0, 0.5 * _gOut1);
  gammaAddDD(_gOut0, _gOut1, rest, 0.0);
  for (let i: i32 = 0; i < 4; i++) {
    const eh = _gOut0;
    const el = _gOut1;
    gammaMulDD(eh, el, eh, el);
    gammaAddDD(2.0 * eh, 2.0 * el, _gOut0, _gOut1);
  }
  gammaAddDD(1.0, 0.0, _gOut0, _gOut1);
  // One rounding: (h + l) is a double after the two-sum; the scaling by 2^k is exact unless the
  // result is subnormal.
  return gammaScale2(_gOut0 + _gOut1, k);
}

function _lgamma(x: f64): f64 {
  if (x != x) return NaN;
  if (x <= 0.0 && x == Math.floor(x)) return Infinity;
  if (x == Infinity) return Infinity;
  if (x == 1.0 || x == 2.0) return 0.0;
  gammaLogAbsDD(x);
  return _gOut0 + _gOut1;
}

// ===========================================================================
// Array export — lgamma (Slice 5.8)
// ===========================================================================

/** Apply lgamma(x) element-wise.  Poles → +∞. */
export function lgamma_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _lgamma(xs[i]);
  return out;
}

// ---------------------------------------------------------------------------
// Bessel J0/J1/Y0/Y1 — ascending series (small x) + Hankel asymptotic (large x).
//
// Both regimes use coefficients generated by in-loop recurrences (no magic
// tables), so the only accuracy limits are f64 cancellation (series) and
// optimal asymptotic truncation. Replaces the legacy NR §6.5/6.8 rational
// approximations (~1e-7 for J, ~1e-4 for Y) with ~f64-accurate values.
// ---------------------------------------------------------------------------

// Euler–Mascheroni constant — for the Y ascending series.
const _EULER_GAMMA: f64 = 0.5772156649015328606;
const _TWO_OVER_PI: f64 = 0.63661977236758134308;
const _ONE_OVER_PI: f64 = 0.31830988618379067154;
// The ascending series runs to x = 4, CF1 and CF2 (_besselJYSteed) below 17, and the Hankel
// expansion from 17 (its smallest term is below 1e-15 there). The same rule as the JS scalars.
const _BESSEL_SERIES_MAX: f64 = 4.0;
const _BESSEL_HANKEL_MIN: f64 = 17.0;

// Hankel asymptotic expansion shared by J_nu and Y_nu (nu = 0 or 1), large x:
//   J_nu ~ sqrt(2/(pi x)) [P cos(chi) - Q sin(chi)]
//   Y_nu ~ sqrt(2/(pi x)) [P sin(chi) + Q cos(chi)],  chi = x - (nu/2 + 1/4) pi
// P = sum_j (-1)^j a_{2j}/x^{2j},  Q = sum_j (-1)^j a_{2j+1}/x^{2j+1},
//   a_0 = 1, a_k = a_{k-1} (4 nu^2 - (2k-1)^2)/(8k)   (Abramowitz & Stegun 9.2.10).
// Truncated at the smallest term (optimal asymptotic truncation).
function _besselHankel(nu: f64, x: f64, wantY: bool): f64 {
  const mu: f64 = 4.0 * nu * nu;
  let P: f64 = 1.0;
  let Q: f64 = 0.0;
  let a: f64 = 1.0; // a_0
  let xk: f64 = 1.0; // x^k
  let prevMag: f64 = Infinity;
  for (let k: i32 = 1; k <= 40; k++) {
    const twokm1: f64 = <f64>(2 * k - 1);
    a = (a * (mu - twokm1 * twokm1)) / (8.0 * <f64>k);
    xk *= x;
    const t: f64 = a / xk;
    const mag: f64 = Math.abs(t);
    if (mag > prevMag) break; // past optimal truncation — terms now diverge
    prevMag = mag;
    const m4: i32 = k & 3;
    const s: f64 = m4 == 1 || m4 == 0 ? 1.0 : -1.0; // (-1)^floor(k/2)
    if ((k & 1) == 1) Q += s * t;
    else P += s * t;
  }
  // chi = x - pi/4 (nu = 0) or x - 3 pi/4 (nu = 1) from the exactly reduced sin x and cos x: a
  // rounded chi costs ulp(x) / 2 of phase (J0(22926.8125) was 5586 units of the amplitude off).
  const sx: f64 = Math.sin(x);
  const cx: f64 = Math.cos(x);
  const r: f64 = Math.SQRT1_2;
  const cosChi: f64 = nu == 0.0 ? (cx + sx) * r : (sx - cx) * r;
  const sinChi: f64 = nu == 0.0 ? (sx - cx) * r : -(sx + cx) * r;
  // 2 / pi / x: the product pi * x is Infinity above x = 5.7e307, and the amplitude was 0.
  const amp: f64 = Math.sqrt(2.0 / Math.PI / x);
  return wantY ? amp * (P * sinChi + Q * cosChi) : amp * (P * cosChi - Q * sinChi);
}

// J_nu(x) or Y_nu(x) for nu = 0 or 1 and 4 < x < 17: CF1 (Lentz) for J'/J, Steed's CF2 for
// p + i q, and the Wronskian (Numerical Recipes `bessjy`, the x >= 2 branch with no recurrence).
// The same steps as besselJYTemme of functions/src/wasm/special/scalars.ts for these orders. The
// ascending series cancels from about x = 6 (88820 units of 2^-52 for Y1(12.999999)), and the
// Hankel expansion is not accurate below 17.
function _besselJYSteed(nu: f64, x: f64, wantY: bool): f64 {
  const EPS: f64 = 1e-16;
  const FPMIN: f64 = 1e-300;
  const xi: f64 = 1.0 / x;
  const xi2: f64 = 2.0 * xi;
  const w: f64 = xi2 / Math.PI;
  // CF1 for h = J'_nu / J_nu, with the sign of J_nu relative to the seed.
  let isign: f64 = 1.0;
  let h: f64 = nu * xi;
  if (h < FPMIN) h = FPMIN;
  let b: f64 = xi2 * nu;
  let d: f64 = 0.0;
  let c: f64 = h;
  let ok: bool = false;
  for (let i: i32 = 1; i <= 100000; i++) {
    b += xi2;
    d = b - d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b - 1.0 / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1.0 / d;
    const del: f64 = c * d;
    h = del * h;
    if (d < 0.0) isign = -isign;
    if (Math.abs(del - 1.0) < EPS) {
      ok = true;
      break;
    }
  }
  if (!ok) return NaN;
  const f: f64 = h;
  // CF2 (Steed) for p + i q.
  let a: f64 = 0.25 - nu * nu;
  let p: f64 = -0.5 * xi;
  let q: f64 = 1.0;
  const br: f64 = 2.0 * x;
  let bi: f64 = 2.0;
  let fct: f64 = (a * xi) / (p * p + q * q);
  let cr: f64 = br + q * fct;
  let ci: f64 = bi + p * fct;
  let den: f64 = br * br + bi * bi;
  let dr: f64 = br / den;
  let di: f64 = -bi / den;
  let dlr: f64 = cr * dr - ci * di;
  let dli: f64 = cr * di + ci * dr;
  let temp: f64 = p * dlr - q * dli;
  q = p * dli + q * dlr;
  p = temp;
  ok = false;
  for (let i: i32 = 2; i <= 100000; i++) {
    a += <f64>(2 * (i - 1));
    bi += 2.0;
    dr = a * dr + br;
    di = a * di + bi;
    if (Math.abs(dr) + Math.abs(di) < FPMIN) dr = FPMIN;
    fct = a / (cr * cr + ci * ci);
    cr = br + cr * fct;
    ci = bi - ci * fct;
    if (Math.abs(cr) + Math.abs(ci) < FPMIN) cr = FPMIN;
    den = dr * dr + di * di;
    dr /= den;
    di /= -den;
    dlr = cr * dr - ci * di;
    dli = cr * di + ci * dr;
    temp = p * dlr - q * dli;
    q = p * dli + q * dlr;
    p = temp;
    if (Math.abs(dlr - 1.0) + Math.abs(dli) < EPS) {
      ok = true;
      break;
    }
  }
  if (!ok) return NaN;
  const gam: f64 = (p - f) / q;
  let rjmu: f64 = Math.sqrt(w / ((p - f) * gam + q));
  if (isign < 0.0) rjmu = -rjmu;
  return wantY ? rjmu * gam : rjmu;
}

// J0 = sum_{k>=0} (-1)^k (x^2/4)^k/(k!)^2.
function _besselJ0Series(x: f64): f64 {
  const z: f64 = -0.25 * x * x;
  let term: f64 = 1.0;
  let sum: f64 = 1.0;
  for (let k: i32 = 1; k <= 80; k++) {
    const kf: f64 = <f64>k;
    term *= z / (kf * kf);
    sum += term;
    if (Math.abs(term) <= Math.abs(sum) * 1e-17) break;
  }
  return sum;
}

// J1 = (x/2) sum_{k>=0} (-1)^k (x^2/4)^k/(k!(k+1)!).
function _besselJ1Series(x: f64): f64 {
  const z: f64 = -0.25 * x * x;
  let term: f64 = 1.0; // k=0
  let sum: f64 = 1.0;
  for (let k: i32 = 1; k <= 80; k++) {
    const kf: f64 = <f64>k;
    term *= z / (kf * (kf + 1.0));
    sum += term;
    if (Math.abs(term) <= Math.abs(sum) * 1e-17) break;
  }
  return 0.5 * x * sum;
}

// Y0 = (2/pi)[ (ln(x/2)+gamma) J0 + sum_{k>=1} (-1)^{k+1} H_k (x^2/4)^k/(k!)^2 ]
//   (Abramowitz & Stegun 9.1.13).
function _besselY0Series(x: f64): f64 {
  const z: f64 = 0.25 * x * x;
  let u: f64 = 1.0; // (x^2/4)^k/(k!)^2, k=0
  let h: f64 = 0.0; // H_0
  let s: f64 = 0.0;
  let sign: f64 = 1.0; // (-1)^{k+1}, +1 at k=1
  for (let k: i32 = 1; k <= 80; k++) {
    const kf: f64 = <f64>k;
    u *= z / (kf * kf);
    h += 1.0 / kf;
    const d: f64 = sign * h * u;
    s += d;
    sign = -sign;
    if (k > 2 && Math.abs(d) <= Math.abs(s) * 1e-17) break;
  }
  return _TWO_OVER_PI * ((Math.log(0.5 * x) + _EULER_GAMMA) * _besselJ0Series(x) + s);
}

// Y1 = (2/pi)[ln(x/2)+gamma] J1 - 2/(pi x)
//      - (1/pi) sum_{k>=0} (-1)^k (H_k + H_{k+1}) (x/2)^{2k+1}/(k!(k+1)!)
//   (Abramowitz & Stegun 9.1.11).
function _besselY1Series(x: f64): f64 {
  const z: f64 = -0.25 * x * x;
  let v: f64 = 0.5 * x; // (x/2)^{2k+1}/(k!(k+1)!), k=0
  let hk: f64 = 0.0; // H_0
  let hk1: f64 = 1.0; // H_1
  let s: f64 = (hk + hk1) * v; // k=0
  for (let k: i32 = 1; k <= 80; k++) {
    const kf: f64 = <f64>k;
    v *= z / (kf * (kf + 1.0)); // (-1)^k carried by z<0
    hk += 1.0 / kf;
    hk1 += 1.0 / (kf + 1.0);
    const d: f64 = (hk + hk1) * v;
    s += d;
    if (k > 2 && Math.abs(d) <= Math.abs(s) * 1e-17) break;
  }
  return _TWO_OVER_PI * (Math.log(0.5 * x) + _EULER_GAMMA) * _besselJ1Series(x)
    - _TWO_OVER_PI / x
    - _ONE_OVER_PI * s;
}

// ---------------------------------------------------------------------------
// Bessel J0 scalar
// ---------------------------------------------------------------------------

function _besselJ0(x: f64): f64 {
  const ax: f64 = Math.abs(x);
  if (ax == Infinity) return 0.0;
  if (ax <= _BESSEL_SERIES_MAX) return _besselJ0Series(ax);
  return ax < _BESSEL_HANKEL_MIN ? _besselJYSteed(0.0, ax, false) : _besselHankel(0.0, ax, false);
}

// ---------------------------------------------------------------------------
// Bessel J1 scalar
// ---------------------------------------------------------------------------

function _besselJ1(x: f64): f64 {
  const sign: f64 = x < 0.0 ? -1.0 : 1.0; // J1 is odd
  const ax: f64 = Math.abs(x);
  if (ax == Infinity) return sign * 0.0;
  const val: f64 =
    ax <= _BESSEL_SERIES_MAX
      ? _besselJ1Series(ax)
      : ax < _BESSEL_HANKEL_MIN
        ? _besselJYSteed(1.0, ax, false)
        : _besselHankel(1.0, ax, false);
  return sign * val;
}

// ---------------------------------------------------------------------------
// Bessel Y0 scalar (x > 0)
// ---------------------------------------------------------------------------

function _besselY0(x: f64): f64 {
  if (x <= 0.0) return NaN;
  if (x == Infinity) return 0.0;
  if (x <= _BESSEL_SERIES_MAX) return _besselY0Series(x);
  return x < _BESSEL_HANKEL_MIN ? _besselJYSteed(0.0, x, true) : _besselHankel(0.0, x, true);
}

// ---------------------------------------------------------------------------
// Bessel Y1 scalar (x > 0)
// ---------------------------------------------------------------------------

function _besselY1(x: f64): f64 {
  if (x <= 0.0) return NaN;
  if (x == Infinity) return 0.0;
  if (x <= _BESSEL_SERIES_MAX) return _besselY1Series(x);
  return x < _BESSEL_HANKEL_MIN ? _besselJYSteed(1.0, x, true) : _besselHankel(1.0, x, true);
}

// ---------------------------------------------------------------------------
// Bessel Jn scalar (general integer order, forward/backward recurrence)
// ---------------------------------------------------------------------------

// The kernels below follow besselJScalar / besselYScalar in
// functions/src/wasm/special/scalars.ts. The order of an i32 kernel is at most 2147483647,
// which is below MAX_RECURRENCE_ORDER (2.5e9) of functions/src/shared/limits.ts, so only the
// downward sweep (MAX_BESSEL_J_SWEEP) needs a limit here. A kernel that exceeds it aborts (the
// binding throws an `Error`; the message names the function), where the JS scalar throws a
// RangeError. A loop stops at the first NaN and a zero result keeps the sign of the order,
// as in the JS scalar. The bridge keeps an order that would abort on the JS path, so it never
// calls a kernel that would abort.
const _BESSEL_J_MAX_SWEEP: f64 = 1200000000.0;
// 2^-700, the exact rescale factor of the downward sweep. A constant, so no call computes it.
const _BESSEL_J_DOWN: f64 = 1.90109156629516e-211;

// Large integer orders use the Airy uniform approximation through x = n.
function _besselUniformJY(n: f64, x: f64, y: bool): f64 {
  const signedScale = y ? -1.0 : 1.0;
  if (x > 4 * n * n) return _besselHankel(n, x, y);

  const below = x <= n;
  const delta = (x - n) / n;
  const w = Math.sqrt(Math.abs(delta * (2 + delta)));
  const nThird = Math.cbrt(n);
  if (w === 0) {
    const airy = y ? _airyBi(0) : _airyAi(0);
    return signedScale * (Math.cbrt(2) / nThird) * airy;
  }

  let integral: f64;
  if (w < 0.25) {
    // atanh(w)-w and w-atan(w) share this series, with opposite signs.
    const square = (below ? 1 : -1) * w * w;
    let term = w * w * w;
    integral = term / 3;
    for (let k = 5; k <= 31; k += 2) {
      term *= square;
      integral += term / k;
    }
  } else {
    integral = below ? Math.log1p(w) + (isFinite(n / x) ? Math.log(n / x) : Math.log(n) - Math.log(x)) - w : w - Math.atan(w);
  }

  const phase = n * integral;
  const root = Math.cbrt(1.5 * phase);
  const argument = root * root;
  if (argument <= 5) {
    const factor = Math.sqrt(Math.sqrt((4 * argument) / (nThird * nThird * w * w))) / nThird;
    const t = below ? argument : -argument;
    return signedScale * factor * (y ? _airyBi(t) : _airyAi(t));
  }

  if (below) {
    let series: f64 = 0;
    let term: f64 = 1;
    let previous = Infinity;
    let coefficient: f64 = 1;
    for (let k: i32 = 0; k <= AIRY_U_MAX; k++) {
      const part = coefficient * term;
      if (Math.abs(part) > previous) break;
      series += part;
      previous = Math.abs(part);
      term *= (y ? 1.0 : -1.0) / phase;
      coefficient = _airyU(coefficient, k + 1);
    }
    const denominator = Math.sqrt(Math.PI * n * w) * (y ? Math.SQRT1_2 : Math.SQRT2);
    // Apply the reflection multiplier and the finite prefactor in the exponent.
    const logValue =
      (y ? phase : -phase) + Math.log((Math.abs(signedScale) * series) / denominator);
    return Math.sign(signedScale) * Math.exp(logValue);
  }

  // Separate the argument x from the phase correction in the far-oscillatory
  // region. Reducing sin(x) and cos(x) directly prevents losing the correction
  // to rounding when n²/x is much smaller than one unit in the last place of x.
  let cosine: f64;
  let sine: f64;
  if (x >= 2 * n) {
    const ratio = n / x;
    const corrected =
      n * (Math.asin(ratio) - ratio / (1 + Math.sqrt(1 - ratio * ratio))) - Math.PI / 4;
    const quadrant = <i32>n & 3;
    const c: f64 = quadrant == 0 ? 1.0 : quadrant == 2 ? -1.0 : 0.0;
    const s: f64 = quadrant == 1 ? 1.0 : quadrant == 3 ? -1.0 : 0.0;
    const cx = Math.cos(x);
    const sx = Math.sin(x);
    const cr = Math.cos(corrected);
    const sr = Math.sin(corrected);
    const baseCos = cx * c + sx * s;
    const baseSin = sx * c - cx * s;
    cosine = baseCos * cr - baseSin * sr;
    sine = baseSin * cr + baseCos * sr;
  } else {
    const cx = Math.cos(phase);
    const sx = Math.sin(phase);
    cosine = (cx + sx) * Math.SQRT1_2;
    sine = (sx - cx) * Math.SQRT1_2;
  }
  let p: f64 = 1.0;
  let q: f64 = 0.0;
  let u: f64 = 1.0;
  let phasePower: f64 = 1.0;
  let previous: f64 = Infinity;
  for (let k: i32 = 1; k <= AIRY_U_MAX; k++) {
    u = _airyU(u, k);
    phasePower *= phase;
    const term = u / phasePower;
    if (term > previous) break;
    previous = term;
    const sign: f64 = (k & 2) == 0 ? 1.0 : -1.0;
    if ((k & 1) == 0) p += sign * term;
    else q += sign * term;
  }
  const amplitude = Math.sqrt(2 / (Math.PI * n * w));
  return amplitude * (y ? sine * p - cosine * q : cosine * p + sine * q);
}

function _besselJn(n: i32, x: f64): f64 {
  // -n overflows for the smallest i32, and that order has no i32 absolute value.
  if (n == i32.MIN_VALUE) throw new RangeError('besselJ: order exceeds the supported maximum');
  const ni: i32 = n < 0 ? -n : n;
  const sign: f64 = n < 0 && ni % 2 != 0 ? -1.0 : 1.0;
  if (ni == 0) return sign * _besselJ0(x);
  if (ni == 1) return sign * _besselJ1(x);
  if (isNaN(x)) return NaN;
  const nf: f64 = <f64>ni;
  const ax: f64 = Math.abs(x);
  if (ax == 0.0 || ax == Infinity) return sign * 0.0;
  // |J_n(x)| <= (|x|/2)^n / n! and ln n! >= n ln n - n, so below ln(2^-1075) = -745.14 the
  // value rounds to 0. This test comes before the limits, as in the JS scalar
  // (besselJUnderflows, the same expression).
  if (nf * (1.0 + (Math.log(ax) - Math.LN2) - Math.log(nf)) < -745.2) return sign * 0.0;
  if (ni >= 1000000) {
    const value = _besselUniformJY(nf, ax, false);
    return sign * (x < 0.0 && ni % 2 != 0 ? -value : value);
  }
  // A tiny x: J_n(x) = (x/2)^n / n! (1 - x^2 / (4 (n + 1)) + ...), and the second term is below
  // 1e-31 of the first. The test "|x| < 1e-15 gives 0" returned 0 where J_n(x) is a double
  // (J_2(1e-16) = 1.25e-33). The zero bound leaves n <= 20; the product uses no pow or exp, so
  // it gives the same bits as the JS scalar.
  if (ax < 1e-15) {
    const h: f64 = ax / 2.0;
    let t: f64 = h;
    for (let k: i32 = 2; k <= ni; k++) t *= h / <f64>k;
    return sign * (x < 0.0 && ni % 2 != 0 ? -t : t);
  }
  // Upward recurrence is stable only when x > n; otherwise it amplifies
  // round-off (J_n decays in n for n > x). Use Miller's backward recurrence
  // in that regime.
  if (ax > nf) {
    // Forward recurrence
    let jPrev: f64 = _besselJ0(x);
    let jCurr: f64 = _besselJ1(x);
    for (let k: i32 = 1; k < ni; k++) {
      const jNext: f64 = (2.0 * <f64>k / x) * jCurr - jPrev;
      if (isNaN(jNext)) return NaN;
      jPrev = jCurr;
      jCurr = jNext;
    }
    return sign * jCurr;
  }
  // Miller backward recurrence. The start order is computed in f64, so it cannot wrap.
  const extra: f64 = Math.max(10.0, Math.ceil(Math.sqrt(40.0 * nf)));
  const nStartF: f64 = nf + 2.0 * extra;
  if (nStartF > _BESSEL_J_MAX_SWEEP) {
    throw new RangeError('besselJ: the downward sweep exceeds the supported maximum');
  }
  const nStart: i32 = <i32>nStartF;
  let jNext: f64 = 0.0;
  let jCurr: f64 = 1.0;
  let resultVal: f64 = 0.0;
  let sum: f64 = 0.0;
  let shifts: i32 = 0; // rescales made after J_ni was captured
  for (let k: i32 = nStart; k >= 0; k--) {
    const jPrev: f64 = (2.0 * <f64>(k + 1) / x) * jCurr - jNext;
    jNext = jCurr;
    jCurr = jPrev;
    // The sweep grows as it goes down. Scaling by a power of 2 is exact, so it keeps the
    // sums finite. `resultVal` keeps its own scale, so it cannot underflow here.
    if (Math.abs(jCurr) > 1e200) {
      jCurr *= _BESSEL_J_DOWN;
      jNext *= _BESSEL_J_DOWN;
      sum *= _BESSEL_J_DOWN;
      // Three shifts leave a value below 2^-1399, which is 0 (same bound as the JS scalar).
      if (k < ni) {
        shifts++;
        if (shifts == 3) return sign * 0.0;
      }
    }
    // After the assignments jCurr = J_k and jNext = J_{k+1}; capture J_ni.
    if (k == ni) resultVal = jCurr;
    if (k % 2 == 0) sum += jCurr;
  }
  sum = 2.0 * sum - jCurr;
  let r: f64 = resultVal / sum;
  for (let i: i32 = 0; i < shifts && r != 0.0; i++) r *= _BESSEL_J_DOWN;
  return sign * r;
}

// ---------------------------------------------------------------------------
// Bessel Yn scalar (general integer order, forward recurrence; x > 0)
// ---------------------------------------------------------------------------

function _besselYn(n: i32, x: f64): f64 {
  if (x <= 0.0) return NaN;
  if (n == i32.MIN_VALUE) throw new RangeError('besselY: order exceeds the supported maximum');
  const ni: i32 = n < 0 ? -n : n;
  const sign: f64 = n < 0 && ni % 2 != 0 ? -1.0 : 1.0;
  if (ni == 0) return sign * _besselY0(x);
  if (ni == 1) return sign * _besselY1(x);
  if (x == Infinity) return sign * 0.0;
  // The lower bound of ln|Y_n(x)| of besselYLogBound (functions/src/wasm/special/scalars.ts):
  // Y_n(x) < 0 and |Y_n(x)| >= 2^n Gamma(n) / (pi x^n) for 0 < x <= n - 1. Above 709.79 the value
  // is -Infinity (Y2(5e-324) was NaN: Y0 and Y1 of that x are NaN).
  const nf: f64 = <f64>ni;
  if (
    x <= nf - 1.0 &&
    nf * (Math.log(nf) - 1.0 + Math.LN2 - Math.log(x)) -
      0.5 * Math.log(nf) +
      0.5 * Math.log(2.0 * Math.PI) -
      Math.log(Math.PI) >
      709.79
  )
    return sign * -Infinity;
  if (ni >= 1000000) return sign * _besselUniformJY(nf, x, true);
  let yPrev: f64 = _besselY0(x);
  let yCurr: f64 = _besselY1(x);
  for (let k: i32 = 1; k < ni; k++) {
    const yNext: f64 = (2.0 * <f64>k / x) * yCurr - yPrev;
    // Same rule as besselYScalar: a result outside the double range is -Infinity (times the
    // sign of a negative odd order), and a NaN returns as NaN.
    if (!isFinite(yNext)) return sign * yNext;
    yPrev = yCurr;
    yCurr = yNext;
  }
  return sign * yCurr;
}

// ---------------------------------------------------------------------------
// Airy scalars — power series + asymptotic expansion
//
// c_k coefficients: c_k = Γ(3k+1/2) / (54^k · k! · Γ(k+1/2))  (DLMF §9.7.1)
//
// Ai(0) = c1 ≈ 0.35502805388781724
// −Ai'(0) = c2 ≈ 0.25881940379280680
// ---------------------------------------------------------------------------

// Asymptotic-series coefficients u_k are generated in-loop by the recurrence
//   u_0 = 1,  u_k = u_{k-1} (6k-5)(6k-3)(6k-1) / ((2k-1) · 216 · k)
// (DLMF 9.7.2). The legacy hardcoded constants had wrong u_5/u_6; generation
// removes that error.
//
// AIRY_U_MAX caps the asymptotic sum at k = 12 so the AS kernel uses EXACTLY the
// same 13-term (u_0..u_12) truncation as the JS reference (`_airyAsymPos` /
// `_airyAsymNeg` in functions/src/wasm/special/wasm-bridge.ts, whose `_AIRY_U`
// table has 13 entries). Both also stop early on the first magnitude increase
// (optimal-truncation guard), so the two implementations agree to ≈1e-15 across
// the |x|>5 region. Without the cap, AS would run to k≈15 near x≈5 (its optimal
// truncation) and diverge ~1e-7 from the JS value it is meant to mirror.
const AIRY_U_MAX: i32 = 12;

// Ai(0)
const AI0: f64 = 0.35502805388781723926;
// −Ai′(0)
const AI_PRIME0: f64 = 0.25881940379280679841;
// |x| threshold for switching from the convergent series to the asymptotic
// expansion. At 5.0 the series still resolves Ai/Bi to <~1e-9 (cancellation
// stays bounded), while beyond it the asymptotic series is accurate.
const XBIG: f64 = 5.0;

// Next u_k from u_{k-1} via DLMF 9.7.2.
// @inline
function _airyU(uPrev: f64, k: i32): f64 {
  const kf: f64 = <f64>k;
  return (uPrev * (6.0 * kf - 5.0) * (6.0 * kf - 3.0) * (6.0 * kf - 1.0)) /
    ((2.0 * kf - 1.0) * 216.0 * kf);
}

// Large positive x. isAi: Ai(x) ~ e^{-ζ}/(2√π x^{1/4}) Σ (-1)^k u_k/ζ^k;
//                       Bi(x) ~ e^{ζ}/(√π x^{1/4}) Σ u_k/ζ^k.   (DLMF 9.7.5/9.7.7)
function _airyAsymptotePos(x: f64, isAi: bool): f64 {
  const xp: f64 = Math.pow(x, 0.25);
  const zeta: f64 = (2.0 / 3.0) * x * Math.sqrt(x);
  let u: f64 = 1.0;
  let zk: f64 = 1.0;
  let sum: f64 = 1.0;
  let prevMag: f64 = Infinity;
  for (let k: i32 = 1; k <= AIRY_U_MAX; k++) {
    u = _airyU(u, k);
    zk *= zeta;
    const t: f64 = u / zk;
    const mag: f64 = Math.abs(t);
    if (mag > prevMag) break; // optimal asymptotic truncation
    prevMag = mag;
    sum += isAi && (k & 1) == 1 ? -t : t;
  }
  const sp: f64 = Math.sqrt(Math.PI);
  return isAi ? (Math.exp(-zeta) * sum) / (2.0 * sp * xp) : (Math.exp(zeta) * sum) / (sp * xp);
}

// Large negative x (oscillatory). θ = ζ − π/4 with
//   P = Σ (-1)^j u_{2j}/ζ^{2j},  Q = Σ (-1)^j u_{2j+1}/ζ^{2j+1}:
//   Ai(-|x|) ~ (cosθ·P + sinθ·Q)/(√π |x|^{1/4})       (DLMF 9.7.9)
//   Bi(-|x|) ~ (−sinθ·P + cosθ·Q)/(√π |x|^{1/4}).      (DLMF 9.7.10)
function _airyAsymptoteNeg(x: f64, isAi: bool): f64 {
  const ax: f64 = Math.abs(x);
  const axp: f64 = Math.pow(ax, 0.25);
  const zeta: f64 = (2.0 / 3.0) * ax * Math.sqrt(ax);
  let u: f64 = 1.0;
  let zk: f64 = 1.0;
  let P: f64 = 1.0;
  let Q: f64 = 0.0;
  let prevMag: f64 = Infinity;
  for (let k: i32 = 1; k <= AIRY_U_MAX; k++) {
    u = _airyU(u, k);
    zk *= zeta;
    const t: f64 = u / zk;
    const mag: f64 = Math.abs(t);
    if (mag > prevMag) break;
    prevMag = mag;
    const m4: i32 = k & 3;
    const s: f64 = m4 == 1 || m4 == 0 ? 1.0 : -1.0; // (-1)^floor(k/2)
    if ((k & 1) == 1) Q += s * t;
    else P += s * t;
  }
  const theta: f64 = zeta - Math.PI / 4.0;
  const sp: f64 = Math.sqrt(Math.PI);
  return isAi
    ? (Math.cos(theta) * P + Math.sin(theta) * Q) / (sp * axp)
    : (-Math.sin(theta) * P + Math.cos(theta) * Q) / (sp * axp);
}

function _airySeries(x: f64, combine: i32): f64 {
  const x3: f64 = x * x * x;
  let f: f64 = 1.0;
  let g: f64 = x;
  let fTerm: f64 = 1.0;
  let gTerm: f64 = x;
  let factF: f64 = 1.0; // (3k)!
  let factG: f64 = 1.0; // (3k+1)!
  let prodF: f64 = 1.0; // Π(3j-2)
  let prodG: f64 = 1.0; // Π(3j-1)
  for (let k: i32 = 1; k <= 30; k++) {
    const kf: f64 = <f64>k;
    factF *= (3.0 * kf - 2.0) * (3.0 * kf - 1.0) * (3.0 * kf);
    factG *= (3.0 * kf - 1.0) * (3.0 * kf) * (3.0 * kf + 1.0);
    prodF *= 3.0 * kf - 2.0;
    prodG *= 3.0 * kf - 1.0;
    fTerm *= x3;
    gTerm *= x3;
    const df: f64 = fTerm * prodF / factF;
    const dg: f64 = gTerm * prodG / factG;
    f += df;
    g += dg;
    if (Math.abs(df) < Math.abs(f) * 1e-16 && Math.abs(dg) < Math.abs(g) * 1e-16) break;
  }
  if (combine == 0) {
    return AI0 * f - AI_PRIME0 * g;
  }
  return Math.sqrt(3.0) * (AI0 * f + AI_PRIME0 * g);
}

function _airyAiSeries(x: f64): f64 {
  return _airySeries(x, 0);
}

function _airyBiSeries(x: f64): f64 {
  return _airySeries(x, 1);
}

function _airyAi(x: f64): f64 {
  if (x > XBIG) return _airyAsymptotePos(x, true);
  if (x < -XBIG) return _airyAsymptoteNeg(x, true);
  return _airyAiSeries(x);
}

function _airyBi(x: f64): f64 {
  if (x > XBIG) return _airyAsymptotePos(x, false);
  if (x < -XBIG) return _airyAsymptoteNeg(x, false);
  return _airyBiSeries(x);
}

// ===========================================================================
// Array exports — Bessel
// ===========================================================================

/** Apply J0 element-wise.  Returns zero-length array if xs is empty. */
export function bessel_j0_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselJ0(xs[i]);
  return out;
}

/** Apply J1 element-wise. */
export function bessel_j1_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselJ1(xs[i]);
  return out;
}

/** Apply J_n element-wise (fixed integer order n). */
export function bessel_jn_f64(n: i32, xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselJn(n, xs[i]);
  return out;
}

/** Apply Y0 element-wise (NaN for x ≤ 0). */
export function bessel_y0_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselY0(xs[i]);
  return out;
}

/** Apply Y1 element-wise (NaN for x ≤ 0). */
export function bessel_y1_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselY1(xs[i]);
  return out;
}

/** Apply Y_n element-wise (fixed integer order n; NaN for x ≤ 0). */
export function bessel_yn_f64(n: i32, xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselYn(n, xs[i]);
  return out;
}

// ---------------------------------------------------------------------------
// General-order array exports `bessel_j_f64` / `bessel_y_f64`. These take a
// fixed integer `order`, so they reuse the existing integer-order
// recurrence/Hankel logic (`_besselJn` / `_besselYn`), mirroring the JS
// general-order reference in functions/src/wasm/special/wasm-bridge.ts.
// ---------------------------------------------------------------------------

/** Apply J_order(x) element-wise (fixed integer order). */
export function bessel_j_f64(order: i32, xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselJn(order, xs[i]);
  return out;
}

/** Apply Y_order(x) element-wise (fixed integer order; NaN for x ≤ 0). */
export function bessel_y_f64(order: i32, xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _besselYn(order, xs[i]);
  return out;
}

// ===========================================================================
// Array exports — Airy
// ===========================================================================

/** Apply Ai(x) element-wise. */
export function airy_ai_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _airyAi(xs[i]);
  return out;
}

/** Apply Bi(x) element-wise. */
export function airy_bi_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _airyBi(xs[i]);
  return out;
}

// ===========================================================================
// Complete Elliptic Integrals K(m) and E(m) via AGM (Slice 5.3)
//
// K(m) = π / (2 · agm(1, √(1−m)))
//
// E(m) via Carlson-Bulirsch AGM:
//   a₀ = 1, b₀ = √(1−m), c₀ = √m
//   iterate until convergence (quadratic — ~10 steps for f64)
//   E = K · (1 − ½ · Σ 2^k · c_k²)
//
// Domain: m ∈ [0, 1).  K(1) = +∞, E(1) = 1.  m < 0 or m > 1 → NaN.
// ===========================================================================

function _ellipticK(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m < 0.0 || m > 1.0) return NaN;
  if (m == 1.0) return Infinity;
  if (m == 0.0) return Math.PI / 2.0;
  let a: f64 = 1.0;
  let b: f64 = Math.sqrt(1.0 - m);
  for (let i: i32 = 0; i < 50; i++) {
    const aNew: f64 = (a + b) / 2.0;
    const bNew: f64 = Math.sqrt(a * b);
    if (Math.abs(aNew - bNew) < 1e-16 * aNew) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
  }
  return Math.PI / (2.0 * a);
}

function _ellipticE(m: f64): f64 {
  if (isNaN(m)) return NaN;
  if (m < 0.0 || m > 1.0) return NaN;
  if (m == 0.0) return Math.PI / 2.0;
  if (m == 1.0) return 1.0;
  let a: f64 = 1.0;
  let b: f64 = Math.sqrt(1.0 - m);
  let c: f64 = Math.sqrt(m);
  let sum: f64 = c * c; // 2^0 · c₀²
  let pow2: f64 = 1.0;
  for (let i: i32 = 0; i < 50; i++) {
    const aNew: f64 = (a + b) / 2.0;
    const bNew: f64 = Math.sqrt(a * b);
    const cNew: f64 = (a - b) / 2.0;
    pow2 *= 2.0;
    sum += pow2 * cNew * cNew;
    if (Math.abs(cNew) < 1e-16 * aNew) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
    c = cNew;
  }
  const k: f64 = Math.PI / (2.0 * a);
  return k * (1.0 - 0.5 * sum);
}

// ===========================================================================
// Array exports — Elliptic K / E
// ===========================================================================

/** Apply K(m) element-wise.  Domain: m ∈ [0,1).  K(1)=+∞.  Out-of-domain → NaN. */
export function elliptic_k_f64(ms: Float64Array): Float64Array {
  const out = new Float64Array(ms.length);
  for (let i: i32 = 0; i < ms.length; i++) out[i] = _ellipticK(ms[i]);
  return out;
}

/** Apply E(m) element-wise.  Domain: m ∈ [0,1].  E(1)=1.  Out-of-domain → NaN. */
export function elliptic_e_f64(ms: Float64Array): Float64Array {
  const out = new Float64Array(ms.length);
  for (let i: i32 = 0; i < ms.length; i++) out[i] = _ellipticE(ms[i]);
  return out;
}

// ===========================================================================
// Carlson Symmetric Forms — Slice 6.4
//
// Duplication-theorem iterative algorithm (Numerical Recipes §6.11).
// Tolerance 0.0015 per NR; ≤ 30 iterations for f64 precision.
// ===========================================================================

function _carlsonRC(x: f64, y: f64): f64 {
  // RC is RF(x, y, y) — pure duplication, no external sum accumulation.
  // Algorithm: Carlson (1995) §2, duplication theorem for RC.
  // Reference: DLMF §19.20.3 — RC(x, y) = (1/2)∫_0^∞ (t+x)^{-1/2}(t+y)^{-1} dt
  if (x < 0.0 || y <= 0.0) return NaN;
  let xx: f64 = x;
  let yy: f64 = y;
  for (let i: i32 = 0; i < 50; i++) {
    const lam: f64 = 2.0 * Math.sqrt(xx * yy) + yy;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    const ave: f64 = (xx + 2.0 * yy) / 3.0;
    const dx: f64 = (ave - xx) / ave;
    const dy: f64 = (ave - yy) / ave;
    if (Math.abs(dx) < 1e-10 && Math.abs(dy) < 1e-10) {
      // Taylor series for RC (Carlson 1995, eq. 2.7)
      const s: f64 = dx * dx * (3.0 + dx * (1.0 + dx * (0.75 + dx * (9.0 / 22.0))));
      return (1.0 + s) / Math.sqrt(ave);
    }
  }
  return 1.0 / Math.sqrt(yy);
}

function _carlsonRF(x: f64, y: f64, z: f64): f64 {
  if (x < 0.0 || y < 0.0 || z < 0.0) return NaN;
  let xx: f64 = x;
  let yy: f64 = y;
  let zz: f64 = z;
  for (let i: i32 = 0; i < 50; i++) {
    const sx: f64 = Math.sqrt(xx);
    const sy: f64 = Math.sqrt(yy);
    const sz: f64 = Math.sqrt(zz);
    const lam: f64 = sx * sy + sy * sz + sz * sx;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    zz = (zz + lam) / 4.0;
    const ave: f64 = (xx + yy + zz) / 3.0;
    const dx: f64 = (ave - xx) / ave;
    const dy: f64 = (ave - yy) / ave;
    const dz: f64 = (ave - zz) / ave;
    if (Math.abs(dx) < 1e-10 && Math.abs(dy) < 1e-10 && Math.abs(dz) < 1e-10) {
      const e2: f64 = dx * dy - dz * dz;
      const e3: f64 = dx * dy * dz;
      return (1.0 + e2 * (-0.1 + e2 * (3.0 / 44.0) - e3 * (9.0 / 52.0)) + e3 / 14.0) /
        Math.sqrt(ave);
    }
  }
  return 1.0 / Math.sqrt(zz);
}

function _carlsonRD(x: f64, y: f64, z: f64): f64 {
  if (x < 0.0 || y < 0.0 || z <= 0.0) return NaN;
  if (x == 0.0 && y == 0.0) return NaN;
  // Degenerate case: x=y=z — algorithm converges prematurely; return exact value.
  if (x == y && y == z) return Math.pow(x, -1.5);
  let xx: f64 = x;
  let yy: f64 = y;
  let zz: f64 = z;
  let sum: f64 = 0.0;
  let fac: f64 = 1.0;
  for (let i: i32 = 0; i < 50; i++) {
    const sx: f64 = Math.sqrt(xx);
    const sy: f64 = Math.sqrt(yy);
    const sz: f64 = Math.sqrt(zz);
    const lam: f64 = sx * sy + sy * sz + sz * sx;
    sum += fac / (sz * (zz + lam));
    fac /= 4.0;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    zz = (zz + lam) / 4.0;
    const ave: f64 = (xx + yy + 3.0 * zz) / 5.0;
    const dx: f64 = (ave - xx) / ave;
    const dy: f64 = (ave - yy) / ave;
    const dz: f64 = (ave - zz) / ave;
    if (Math.abs(dx) < 1e-10 && Math.abs(dy) < 1e-10 && Math.abs(dz) < 1e-10) {
      const xy: f64 = dx * dy;
      const xz: f64 = dx * dz;
      const yz: f64 = dy * dz;
      const z2: f64 = dz * dz;
      const e2: f64 = xy - xz - yz - z2;
      const e3: f64 = xy * dz + dz * (xz + yz);
      const e4: f64 = xy * z2;
      const e5: f64 = dz * z2 * dz;
      return 3.0 * sum +
        fac * (1.0 + e2 * (-3.0 / 14.0) + e3 / 6.0 + e2 * e2 * (9.0 / 88.0) +
          e4 * (-45.0 / 132.0) - e5 * (5.0 / 44.0) + e3 * e2 * (-3.0 / 44.0)) /
        (ave * ave * Math.sqrt(ave));
    }
  }
  return 3.0 * sum + fac / (zz * zz * Math.sqrt(zz));
}

function _carlsonRJ(x: f64, y: f64, z: f64, p: f64): f64 {
  if (x < 0.0 || y < 0.0 || z < 0.0 || p == 0.0) return NaN;
  let xx: f64 = x;
  let yy: f64 = y;
  let zz: f64 = z;
  let pp: f64 = p;
  let sum: f64 = 0.0;
  let fac: f64 = 1.0;
  for (let i: i32 = 0; i < 50; i++) {
    const sx: f64 = Math.sqrt(xx);
    const sy: f64 = Math.sqrt(yy);
    const sz: f64 = Math.sqrt(zz);
    const lam: f64 = sx * sy + sy * sz + sz * sx;
    const alpha: f64 = pp * (sx + sy + sz) + sx * sy * sz;
    const alpha2: f64 = alpha * alpha;
    const beta: f64 = pp * (pp + lam) * (pp + lam);
    sum += fac * _carlsonRC(alpha2, beta);
    fac /= 4.0;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    zz = (zz + lam) / 4.0;
    pp = (pp + lam) / 4.0;
    const ave: f64 = (xx + yy + zz + pp + pp) / 5.0;
    const dx: f64 = (ave - xx) / ave;
    const dy: f64 = (ave - yy) / ave;
    const dz: f64 = (ave - zz) / ave;
    const dp: f64 = (ave - pp) / ave;
    if (Math.abs(dx) < 1e-10 && Math.abs(dy) < 1e-10 &&
        Math.abs(dz) < 1e-10 && Math.abs(dp) < 1e-10) {
      const xyz: f64 = dx * dy + dy * dz + dz * dx;
      const p2: f64 = dp * dp;
      const e2: f64 = xyz - 3.0 * p2;
      const e3: f64 = dx * dy * dz + 2.0 * xyz * dp - 3.0 * p2 * dp;
      const e4: f64 = (2.0 * dx * dy * dz + xyz * dp + 3.0 * p2 * dp) * dp;
      const e5: f64 = dx * dy * dz * p2;
      return 3.0 * sum +
        fac * (1.0 + e2 * (-3.0 / 14.0) + e3 / 6.0 + e2 * e2 * (9.0 / 88.0) -
          e4 * (45.0 / 132.0) + e5 * (-5.0 / 44.0) + e3 * e2 * (-3.0 / 44.0)) /
        (ave * ave * Math.sqrt(ave));
    }
  }
  return 3.0 * sum + fac / (pp * pp * Math.sqrt(pp));
}

// ===========================================================================
// Incomplete elliptic integrals via Carlson forms (Slice 6.4)
//
// DLMF §19.25 Legendre–Carlson identities:
//   F(φ, m) = sin(φ) · RF(cos²φ, 1−m·sin²φ, 1)
//   E(φ, m) = sin(φ) · RF(c², 1−m·s², 1) − (m/3)·s³ · RD(c², 1−m·s², 1)
//   Π(n,φ,m) = sin(φ) · RF(c², 1−m·s², 1) + (n/3)·s³ · RJ(c², 1−m·s², 1, 1−n·s²)
// ===========================================================================

function _ellipticFIncomplete(phi: f64, m: f64): f64 {
  if (phi == 0.0) return 0.0;
  const s: f64 = Math.sin(phi);
  const c: f64 = Math.cos(phi);
  const s2: f64 = s * s;
  const y: f64 = 1.0 - m * s2;
  if (y < 0.0) return NaN;
  return s * _carlsonRF(c * c, y, 1.0);
}

function _ellipticEIncomplete(phi: f64, m: f64): f64 {
  if (phi == 0.0) return 0.0;
  const s: f64 = Math.sin(phi);
  const c: f64 = Math.cos(phi);
  const s2: f64 = s * s;
  const c2: f64 = c * c;
  const y: f64 = 1.0 - m * s2;
  if (y < 0.0) return NaN;
  return s * _carlsonRF(c2, y, 1.0) - (m / 3.0) * s * s2 * _carlsonRD(c2, y, 1.0);
}

function _ellipticPiIncomplete(n: f64, phi: f64, m: f64): f64 {
  if (phi == 0.0) return 0.0;
  const s: f64 = Math.sin(phi);
  const c: f64 = Math.cos(phi);
  const s2: f64 = s * s;
  const c2: f64 = c * c;
  const y: f64 = 1.0 - m * s2;
  const q: f64 = 1.0 - n * s2;
  if (y < 0.0 || q <= 0.0) return NaN;
  return s * _carlsonRF(c2, y, 1.0) + (n / 3.0) * s * s2 * _carlsonRJ(c2, y, 1.0, q);
}

// ===========================================================================
// Array exports — Carlson forms (Slice 6.4)
// Typed-array calling convention: all input arrays must have the same length.
// ===========================================================================

/** Apply RC(x, y) element-wise. */
export function carlson_rc_f64(xs: Float64Array, ys: Float64Array): Float64Array {
  const n: i32 = xs.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _carlsonRC(xs[i], ys[i]);
  return out;
}

/** Apply RF(x, y, z) element-wise. */
export function carlson_rf_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array {
  const n: i32 = xs.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _carlsonRF(xs[i], ys[i], zs[i]);
  return out;
}

/** Apply RD(x, y, z) element-wise. */
export function carlson_rd_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array {
  const n: i32 = xs.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _carlsonRD(xs[i], ys[i], zs[i]);
  return out;
}

/** Apply RJ(x, y, z, p) element-wise. */
export function carlson_rj_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array, ps: Float64Array): Float64Array {
  const n: i32 = xs.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _carlsonRJ(xs[i], ys[i], zs[i], ps[i]);
  return out;
}

/** Apply F(φ, m) element-wise. */
export function elliptic_f_incomplete_f64(phis: Float64Array, ms: Float64Array): Float64Array {
  const n: i32 = phis.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _ellipticFIncomplete(phis[i], ms[i]);
  return out;
}

/** Apply E(φ, m) (incomplete) element-wise. */
export function elliptic_e_incomplete_f64(phis: Float64Array, ms: Float64Array): Float64Array {
  const n: i32 = phis.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _ellipticEIncomplete(phis[i], ms[i]);
  return out;
}

/** Apply Π(n, φ, m) element-wise. */
export function elliptic_pi_incomplete_f64(ns: Float64Array, phis: Float64Array, ms: Float64Array): Float64Array {
  const n: i32 = ns.length;
  const out = new Float64Array(n);
  for (let i: i32 = 0; i < n; i++) out[i] = _ellipticPiIncomplete(ns[i], phis[i], ms[i]);
  return out;
}
