// ===========================================================================
// Log-gamma function (#1872): a line-for-line port of `lgammaScalar` and its double-double helpers in
// functions/src/wasm/special/log-gamma-dd.ts (see the section comment there for the algorithm and its
// error bound). The same IEEE operations in the same order, so `lgamma_f64` returns the same bits
// as the JS scalar; the JS functions return their two-double results in an `out` array, these in
// the module globals `_gOut0`, `_gOut1`, `_gOut2` (scalars, not heap objects: see CLAUDE.md on the
// stub runtime). `Math.log2` only picks the first guess of the exponent, which is then normalized
// exactly, so a last-bit difference of `Math.log2` between the engines does not reach the result.
// ===========================================================================

export let _gOut0: f64 = 0.0;
export let _gOut1: f64 = 0.0;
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
export function gammaMulDD(ah: f64, al: f64, bh: f64, bl: f64): void {
  const p = ah * bh;
  const e = gammaProdErr(ah, bh, p) + (ah * bl + al * bh);
  const h = p + e;
  _gOut0 = h;
  _gOut1 = e - (h - p);
}

/** (ah + al) + (bh + bl) as a double-double into _gOut0, _gOut1. */
export function gammaAddDD(ah: f64, al: f64, bh: f64, bl: f64): void {
  const s = ah + bh;
  const e = gammaSumErr(ah, bh, s) + (al + bl);
  const h = s + e;
  _gOut0 = h;
  _gOut1 = e - (h - s);
}

/** (h + l)/c for a small integer c, as a double-double into _gOut0, _gOut1. */
export function gammaDivSmallDD(h: f64, l: f64, c: f64): void {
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
