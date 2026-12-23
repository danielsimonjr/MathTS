/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Complex and exponentially scaled Bessel functions (`J`, `Y`, `I`, `K`, `Je`, `Ye`, `Ie`, `Ke`)
 * for arbitrary complex order `nu` and complex argument `z`.
 *
 * Scaling conventions match `scipy.special` (`jve`, `yve`, `ive`, `kve`) and MATLAB (`scale = 1`):
 * - `besselJe(nu, z) = exp(-|Im(z)|) * J_nu(z)`
 * - `besselYe(nu, z) = exp(-|Im(z)|) * Y_nu(z)`
 * - `besselIe(nu, z) = exp(-|Re(z)|) * I_nu(z)`
 * - `besselKe(nu, z) = exp(z) * K_nu(z)`
 *
 * Algorithms:
 * - `K_nu(z)` on `Re(z) >= 0`: Temme power series (`|z| <= 2.2`), Thompson-Barnett CF2
 *   (`2.2 < |z|`), Hankel asymptotic expansion for very large `|z|`, plus upward recurrence.
 * - `I_nu(z)` on `Re(z) >= 0`: ascending power series (`|z| <= 2.2` or `|z| < 0.7 |nu|`),
 *   Lentz CF1 (`I_{nu+1}/I_nu`) combined with the Wronskian `I_nu K_{nu+1} + I_{nu+1} K_nu = 1/z`.
 * - `Re(z) < 0`, `J_nu`, `Y_nu`: exact analytic-continuation / connection identities (DLMF §10.27, §10.34).
 *
 * @packageDocumentation
 */

import {
  type Cx,
  cxAbs,
  cxAdd,
  cxCosPi,
  cxCosh,
  cxDiv,
  cxExp,
  cxGamma,
  cxInv,
  cxIsFinite,
  cxIsNaN,
  cxLgamma,
  cxLog,
  cxMul,
  cxNeg,
  cxRgamma,
  cxScale,
  cxSinPi,
  cxSinh,
  cxSqrt,
  cxSub,
  isNearInt,
  RECIPROCAL_GAMMA_TAYLOR,
} from './cx.js';

const TWO_OVER_PI = 0.636619772367581343075535053490057448138;
const HALF_PI = 1.570796326794896619231321691639751442099;

/** Compute `e^(i * angle * nu)` where `angle` is a real multiplier (e.g. `+/- pi` or `+/- pi/2`). */
function expIAngleNu(angle: number, nu: Cx): Cx {
  // i * angle * (re + i*im) = (-angle * im) + i * (angle * re)
  return cxExp({ re: -angle * nu.im, im: angle * nu.re });
}

/** `sum c[start + 2 j] * square^j` by Horner's rule. */
function evenPolynomial(c: readonly number[], start: 0 | 1, square: Cx): Cx {
  let j = c.length - 1;
  if (j % 2 !== start) j--;
  let sum: Cx = { re: 0, im: 0 };
  for (; j >= start; j -= 2) {
    sum = cxMul(sum, square);
    sum = { re: sum.re + c[j], im: sum.im };
  }
  return sum;
}

/**
 * Temme's power series for `(K_mu(z), K_{mu+1}(z))` with `|Re(mu)| <= 0.5` and small `|z|`.
 */
function besselKTemmePair(mu: Cx, z: Cx): [Cx, Cx] {
  const halfZ = cxScale(z, 0.5);
  const lnHalfZ = cxLog(halfZ);
  const negLnHalfZ = cxNeg(lnHalfZ);
  const sigma = cxMul(mu, negLnHalfZ);
  const coshSigma = cxCosh(sigma);
  const absSigma = cxAbs(sigma);
  let sinhcSigma: Cx;
  if (absSigma < 1e-4) {
    const s2 = cxMul(sigma, sigma);
    const s4 = cxMul(s2, s2);
    sinhcSigma = cxAdd(
      { re: 1, im: 0 },
      cxAdd(cxScale(s2, 1 / 6), cxAdd(cxScale(s4, 1 / 120), cxScale(cxMul(s4, s2), 1 / 5040)))
    );
  } else {
    sinhcSigma = cxDiv(cxSinh(sigma), sigma);
  }

  // Gamma_1 = (1/Gamma(1-mu) - 1/Gamma(1+mu))/(2 mu) and Gamma_2 = (1/Gamma(1-mu) + 1/Gamma(1+mu))/2
  // are the odd and the even part of the Taylor series of 1/Gamma(1+mu). The difference of two
  // gamma values loses the digits that the division by mu brings to the front (mu = 0.02: 1e-14).
  const absMu = cxAbs(mu);
  const mu2 = cxMul(mu, mu);
  let dFactor: Cx;
  let g1: Cx;
  let g2: Cx;
  if (absMu <= 0.55) {
    g1 = cxNeg(evenPolynomial(RECIPROCAL_GAMMA_TAYLOR, 1, mu2));
    g2 = evenPolynomial(RECIPROCAL_GAMMA_TAYLOR, 0, mu2);
  } else {
    const rgPlus = cxRgamma({ re: 1 + mu.re, im: mu.im });
    const rgMinus = cxRgamma({ re: 1 - mu.re, im: -mu.im });
    g1 = cxDiv(cxSub(rgMinus, rgPlus), cxScale(mu, 2));
    g2 = cxScale(cxAdd(rgMinus, rgPlus), 0.5);
  }
  if (absMu < 1e-4) {
    const pm2 = cxScale(mu2, Math.PI * Math.PI);
    const pm4 = cxMul(pm2, pm2);
    dFactor = cxAdd({ re: 1, im: 0 }, cxAdd(cxScale(pm2, 1 / 6), cxScale(pm4, 7 / 360)));
  } else {
    dFactor = cxDiv(cxScale(mu, Math.PI), cxSinPi(mu));
  }

  let f = cxMul(dFactor, cxAdd(cxMul(g1, coshSigma), cxMul(cxMul(g2, negLnHalfZ), sinhcSigma)));
  const expSigma = cxExp(sigma); // (z/2)^(-mu)
  const expNegSigma = cxInv(expSigma); // (z/2)^(+mu)
  let p = cxScale(cxMul(expSigma, cxGamma({ re: 1 + mu.re, im: mu.im })), 0.5);
  let q = cxScale(cxMul(expNegSigma, cxGamma({ re: 1 - mu.re, im: -mu.im })), 0.5);

  const z2Over4 = cxMul(halfZ, halfZ);
  let c: Cx = { re: 1, im: 0 };
  let sumK = f;
  let sumK1 = p; // h_0 = p_0 - 0*f_0

  for (let k = 1; k <= 80; k++) {
    const denomF: Cx = { re: k * k - mu2.re, im: -mu2.im };
    f = cxDiv(cxAdd(cxScale(f, k), cxAdd(p, q)), denomF);
    p = cxDiv(p, { re: k - mu.re, im: -mu.im });
    q = cxDiv(q, { re: k + mu.re, im: mu.im });
    const h = cxSub(p, cxScale(f, k));
    c = cxScale(cxMul(c, z2Over4), 1 / k);
    const dk = cxMul(c, f);
    const dk1 = cxMul(c, h);
    sumK = cxAdd(sumK, dk);
    sumK1 = cxAdd(sumK1, dk1);
    if (
      cxAbs(dk) <= 1e-16 * Math.max(cxAbs(sumK), 1e-300) &&
      cxAbs(dk1) <= 1e-16 * Math.max(cxAbs(sumK1), 1e-300)
    ) {
      break;
    }
  }
  return [sumK, cxMul(cxDiv({ re: 2, im: 0 }, z), sumK1)];
}

/**
 * Thompson-Barnett / Steed CF2 for `(exp(z)*K_mu(z), exp(z)*K_{mu+1}(z))`
 * on `Re(z) >= 0`, `|z| > 2`, `|Re(mu)| <= 0.5`.
 */
function besselKCF2PairScaled(mu: Cx, z: Cx): [Cx, Cx] {
  let b: Cx = { re: 2 * (1 + z.re), im: 2 * z.im };
  let d = cxInv(b);
  let h = d;
  let delh = d;
  let q1: Cx = { re: 0, im: 0 };
  let q2: Cx = { re: 1, im: 0 };
  const mu2 = cxMul(mu, mu);
  const a1: Cx = { re: 0.25 - mu2.re, im: -mu2.im };
  let c = a1;
  let q = c;
  let a = cxNeg(a1);
  let s = cxAdd({ re: 1, im: 0 }, cxMul(q, delh));

  for (let i = 2; i <= 2000; i++) {
    a = { re: a.re - 2 * (i - 1), im: a.im };
    c = cxScale(cxMul(cxNeg(a), c), 1 / i);
    const qnew = cxDiv(cxSub(q1, cxMul(b, q2)), a);
    q1 = q2;
    q2 = qnew;
    q = cxAdd(q, cxMul(c, qnew));
    b = { re: b.re + 2, im: b.im };
    d = cxInv(cxAdd(b, cxMul(a, d)));
    delh = cxMul(cxSub(cxMul(b, d), { re: 1, im: 0 }), delh);
    h = cxAdd(h, delh);
    const dels = cxMul(q, delh);
    s = cxAdd(s, dels);
    if (cxAbs(dels) <= 1e-16 * Math.max(cxAbs(s), 1e-300)) break;
  }
  h = cxMul(a1, h);
  const kMu = cxDiv(cxSqrt(cxDiv({ re: HALF_PI, im: 0 }, z)), s);
  const factor = cxSub(cxAdd(mu, { re: z.re + 0.5, im: z.im }), h);
  const kMu1 = cxDiv(cxMul(kMu, factor), z);
  return [kMu, kMu1];
}

/** Whether Hankel's expansions of order `nu` reach full precision at `|z| = az`. */
function hankelApplies(nu: Cx, az: number): boolean {
  const anu = cxAbs(nu);
  return az > Math.max(60, 2.5 * anu * anu + 30);
}

/** `exp(-Re(z)) * I_nu(z)` for `Re(z) >= 0` where `hankelApplies` (DLMF 10.40.5). */
function besselIAsymScaled(nu: Cx, z: Cx): Cx {
  // sqrt(pi / (2 z)) sum a_k(nu) / z^k is exp(z) K_nu(z); at -z the signs of the sum alternate.
  const sgn = z.im >= 0 ? 1 : -1;
  const decaying = besselKAsymScaled(nu, z);
  const growing = cxMul(besselKAsymScaled(nu, cxNeg(z)), { re: 0, im: -sgn });
  const turn = cxMul({ re: 0, im: sgn }, expIAngleNu(sgn * Math.PI, nu));
  const small = cxMul(turn, cxMul(cxExp({ re: -2 * z.re, im: -z.im }), decaying));
  const large = cxMul({ re: Math.cos(z.im), im: Math.sin(z.im) }, growing);
  return cxScale(cxAdd(large, small), 1 / Math.PI);
}

/** Hankel asymptotic expansion for `exp(z)*K_nu(z)` when `|z|` is very large. */
function besselKAsymScaled(nu: Cx, z: Cx): Cx {
  const fourNu2 = cxScale(cxMul(nu, nu), 4);
  const invEightZ = cxInv(cxScale(z, 8));
  let term: Cx = { re: 1, im: 0 };
  let sum: Cx = term;
  let prev = Infinity;
  for (let k = 1; k <= 40; k++) {
    const m = 2 * k - 1;
    const num: Cx = { re: fourNu2.re - m * m, im: fourNu2.im };
    const nextTerm = cxScale(cxMul(cxMul(term, num), invEightZ), 1 / k);
    const mag = cxAbs(nextTerm);
    if (mag > prev && k > 2) break;
    term = nextTerm;
    sum = cxAdd(sum, term);
    prev = mag;
    if (mag <= 1e-16 * Math.max(cxAbs(sum), 1e-300)) break;
  }
  return cxMul(cxSqrt(cxDiv({ re: HALF_PI, im: 0 }, z)), sum);
}

/**
 * Largest order of the upward K recurrence. `besselJe(1e8, 1e8)` returned in about 1 s.
 * `besselJe(1e9, 1e9)` took about 12 s, and an order near `2^53` does not finish.
 * The Hankel expansion still runs for a large order when `|z|` is large enough.
 */
const MAX_BESSEL_K_RECURRENCE = 100_000_000;

/**
 * Compute `(exp(z)*K_nu(z), exp(z)*K_{nu+1}(z))` for `Re(z) >= 0`, `Re(nu) >= 0`.
 */
function besselKPairScaledRight(nu: Cx, z: Cx): [Cx, Cx] {
  const az = cxAbs(z);
  if (hankelApplies(nu, az)) {
    return [besselKAsymScaled(nu, z), besselKAsymScaled({ re: nu.re + 1, im: nu.im }, z)];
  }
  const n = Math.max(0, Math.round(nu.re));
  if (n > MAX_BESSEL_K_RECURRENCE) {
    throw new RangeError(
      `Bessel order ${nu.re} exceeds the recurrence limit of ${MAX_BESSEL_K_RECURRENCE}`
    );
  }
  const mu: Cx = { re: nu.re - n, im: nu.im };
  let k0: Cx;
  let k1: Cx;
  if (az <= 2.2) {
    const [u0, u1] = besselKTemmePair(mu, z);
    const ez = cxExp(z);
    k0 = cxMul(ez, u0);
    k1 = cxMul(ez, u1);
  } else if (hankelApplies(mu, az)) {
    k0 = besselKAsymScaled(mu, z);
    k1 = besselKAsymScaled({ re: mu.re + 1, im: mu.im }, z);
  } else {
    [k0, k1] = besselKCF2PairScaled(mu, z);
  }
  const twoOverZ = cxDiv({ re: 2, im: 0 }, z);
  for (let j = 0; j < n; j++) {
    const v: Cx = { re: mu.re + j + 1, im: mu.im };
    const k2 = cxAdd(cxMul(cxMul(v, twoOverZ), k1), k0);
    k0 = k1;
    k1 = k2;
  }
  return [k0, k1];
}

/**
 * Lentz CF1 for `I_{nu+1}(z) / I_nu(z)` on `Re(z) >= 0`, `Re(nu) >= 0`, `|z| > 0`.
 */
function besselICF1Ratio(nu: Cx, z: Cx): Cx {
  const TINY = 1e-30;
  let f: Cx = { re: TINY, im: 0 };
  let c = f;
  let d: Cx = { re: 0, im: 0 };
  const twoOverZ = cxDiv({ re: 2, im: 0 }, z);
  // On the imaginary axis the fraction starts to converge at k = |z|.
  const maxTerms = 2000 + 2 * Math.ceil(cxAbs(z));
  for (let k = 1; k <= maxTerms; k++) {
    const b = cxMul({ re: nu.re + k, im: nu.im }, twoOverZ);
    d = cxAdd(b, d);
    if (cxAbs(d) < TINY) d = { re: TINY, im: 0 };
    c = cxAdd(b, cxInv(c));
    if (cxAbs(c) < TINY) c = { re: TINY, im: 0 };
    d = cxInv(d);
    const delta = cxMul(c, d);
    f = cxMul(f, delta);
    if (cxAbs(cxSub(delta, { re: 1, im: 0 })) < 1e-15) break;
  }
  return f;
}

/**
 * Ascending power series for `I_nu(z)` (or `exp(-Re(z))*I_nu(z)` when `scaled`),
 * accurate for small `|z|` or `|z| < 0.7 * |nu|`.
 */
function besselISeriesRight(nu: Cx, z: Cx, scaled: boolean): Cx {
  const halfZ = cxScale(z, 0.5);
  const z2Over4 = cxMul(halfZ, halfZ);
  let term: Cx = { re: 1, im: 0 };
  let sum: Cx = term;
  for (let k = 1; k <= 300; k++) {
    const denom: Cx = { re: k * (nu.re + k), im: k * nu.im };
    term = cxDiv(cxMul(term, z2Over4), denom);
    sum = cxAdd(sum, term);
    if (cxAbs(term) <= 1e-16 * Math.max(cxAbs(sum), 1e-300)) break;
  }
  const logPref = cxSub(cxMul(nu, cxLog(halfZ)), cxLgamma({ re: nu.re + 1, im: nu.im }));
  const shiftedPref: Cx = scaled ? { re: logPref.re - z.re, im: logPref.im } : logPref;
  return cxMul(cxExp(shiftedPref), sum);
}

/**
 * Compute `I_nu(z)` (`scaled = false`) or `exp(-Re(z)) * I_nu(z)` (`scaled = true`)
 * for `Re(z) >= 0`, `Re(nu) >= 0`.
 */
function besselIRightNonNeg(nu: Cx, z: Cx, scaled: boolean): Cx {
  const az = cxAbs(z);
  if (az === 0) {
    if (nu.re === 0 && nu.im === 0) return { re: 1, im: 0 };
    if (nu.re > 0) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (az <= 2.2 || az < 0.7 * cxAbs(nu)) {
    // The terms are about q^k / k!: away from the real axis they cancel by exp(|q| - Re(q)).
    const q = (az * az) / (4 * cxAbs({ re: nu.re + 1, im: nu.im }));
    const cancelled = q - (z.re * z.re - z.im * z.im) / (4 * cxAbs({ re: nu.re + 1, im: nu.im }));
    if (az <= 2.2 || cancelled < 1.5) return besselISeriesRight(nu, z, scaled);
  }
  if (hankelApplies(nu, az)) {
    const value = besselIAsymScaled(nu, z);
    if (scaled) return value;
    const root = Math.exp(z.re / 2);
    return cxScale(cxScale(value, root), root);
  }
  const ratio = besselICF1Ratio(nu, z);
  const [ks0, ks1] = besselKPairScaledRight(nu, z);
  // Wronskian: exp(-z) * I_nu(z) = 1 / (z * (ks1 + ratio * ks0))
  const denom = cxMul(z, cxAdd(ks1, cxMul(ratio, ks0)));
  const expNegZTimesI = cxInv(denom);
  // K_nu(z) overflows for a large order, where the function itself is close to the smallest double.
  if (!cxIsFinite(denom)) return besselISeriesRight(nu, z, scaled);
  if (scaled) {
    // exp(-Re(z)) * I_nu(z) = exp(i * Im(z)) * (exp(-z) * I_nu(z))
    return cxMul({ re: Math.cos(z.im), im: Math.sin(z.im) }, expNegZTimesI);
  }
  return cxMul(cxExp(z), expNegZTimesI);
}

/**
 * Compute `I_nu(z)` (`scaled = false`) or `exp(-Re(z)) * I_nu(z)` (`scaled = true`)
 * for `Re(z) >= 0` and arbitrary complex `nu`.
 */
function besselIRight(nu: Cx, z: Cx, scaled: boolean): Cx {
  if (nu.re >= 0) return besselIRightNonNeg(nu, z, scaled);
  const anu = cxNeg(nu);
  const iPos = besselIRightNonNeg(anu, z, scaled);
  const sinPiAnu = cxSinPi(anu);
  if (sinPiAnu.re === 0 && sinPiAnu.im === 0) return iPos;
  const az = cxAbs(z);
  if (az === 0) return { re: Infinity, im: 0 };
  const [ks] = besselKPairScaledRight(anu, z);
  // I_{-anu}(z) = I_{anu}(z) + (2/pi) * sin(pi*anu) * K_{anu}(z)
  // scaled: exp(-Re(z)) * K = exp(-Re(z) - z) * (exp(z)*K)
  const kExp = scaled ? cxExp({ re: -2 * z.re, im: -z.im }) : cxExp(cxNeg(z));
  const kTerm = cxMul(cxScale(sinPiAnu, TWO_OVER_PI), cxMul(kExp, ks));
  return cxAdd(iPos, kTerm);
}

/** Complex exponentially scaled modified Bessel function `ive(nu, z) = exp(-|Re(z)|) * I_nu(z)`. */
export function besselIeCx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.re >= 0) return besselIRight(nu, z, true);
  // Re(z) < 0: z = e^{i * sgn * pi} * (-z)
  const w = cxNeg(z);
  const sgn = z.im >= 0 ? 1 : -1;
  const phase = isNearInt(nu, 0)
    ? { re: Math.round(nu.re) % 2 === 0 ? 1 : -1, im: 0 }
    : expIAngleNu(sgn * Math.PI, nu);
  return cxMul(phase, besselIRight(nu, w, true));
}

/** Complex modified Bessel function of the first kind `I_nu(z)`. */
export function besselICx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: Infinity, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.re >= 0) return besselIRight(nu, z, false);
  const w = cxNeg(z);
  const sgn = z.im >= 0 ? 1 : -1;
  const phase = isNearInt(nu, 0)
    ? { re: Math.round(nu.re) % 2 === 0 ? 1 : -1, im: 0 }
    : expIAngleNu(sgn * Math.PI, nu);
  return cxMul(phase, besselIRight(nu, w, false));
}

/** Complex exponentially scaled modified Bessel function `kve(nu, z) = exp(z) * K_nu(z)`. */
export function besselKeCx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  const anu = nu.re < 0 || (nu.re === 0 && nu.im < 0) ? cxNeg(nu) : nu;
  const az = cxAbs(z);
  if (az === 0) {
    return anu.re === 0 && anu.im !== 0 ? { re: NaN, im: NaN } : { re: Infinity, im: 0 };
  }
  if (z.re >= 0) {
    return besselKPairScaledRight(anu, z)[0];
  }
  // Re(z) < 0: w = -z (Re(w) > 0), sgn = z.im >= 0 ? 1 : -1
  // exp(z) * K_nu(z) = exp(-i*sgn*pi*nu) * exp(-2w) * (exp(w)*K_nu(w))
  //                  - i*sgn*pi * exp(-i*Im(w)) * (exp(-Re(w))*I_nu(w))
  const w = cxNeg(z);
  const sgn = z.im >= 0 ? 1 : -1;
  const [ks] = besselKPairScaledRight(anu, w);
  const ie = besselIRightNonNeg(anu, w, true);
  const term1 = cxMul(expIAngleNu(-sgn * Math.PI, anu), cxMul(cxExp(cxScale(w, -2)), ks));
  const iExp = cxMul({ re: 0, im: -sgn * Math.PI }, { re: Math.cos(-w.im), im: Math.sin(-w.im) });
  const term2 = cxMul(iExp, ie);
  return cxAdd(term1, term2);
}

/** Complex modified Bessel function of the second kind `K_nu(z)`. */
export function besselKCx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  const anu = nu.re < 0 || (nu.re === 0 && nu.im < 0) ? cxNeg(nu) : nu;
  const az = cxAbs(z);
  if (az === 0) {
    return anu.re === 0 && anu.im !== 0 ? { re: NaN, im: NaN } : { re: Infinity, im: 0 };
  }
  if (z.re >= 0) {
    return cxMul(cxExp(cxNeg(z)), besselKPairScaledRight(anu, z)[0]);
  }
  const w = cxNeg(z);
  const sgn = z.im >= 0 ? 1 : -1;
  const [ks] = besselKPairScaledRight(anu, w);
  const kW = cxMul(cxExp(cxNeg(w)), ks);
  const iW = besselIRightNonNeg(anu, w, false);
  const term1 = cxMul(expIAngleNu(-sgn * Math.PI, anu), kW);
  const term2 = cxMul({ re: 0, im: -sgn * Math.PI }, iW);
  return cxAdd(term1, term2);
}

/** Complex exponentially scaled Bessel function of the first kind `jve(nu, z) = exp(-|Im(z)|) * J_nu(z)`. */
export function besselJeCx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && (z.re === Infinity || z.re === -Infinity)) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im >= 0) {
    // w = -i*z = (z.im, -z.re), Re(w) = z.im >= 0
    const w: Cx = { re: z.im, im: -z.re };
    return cxMul(expIAngleNu(HALF_PI, nu), besselIRight(nu, w, true));
  }
  // z.im < 0: w = i*z = (-z.im, z.re), Re(w) = -z.im > 0
  const w: Cx = { re: -z.im, im: z.re };
  return cxMul(expIAngleNu(-HALF_PI, nu), besselIRight(nu, w, true));
}

/** Complex Bessel function of the first kind `J_nu(z)`. */
export function besselJCx(nu: Cx, z: Cx): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && (z.re === Infinity || z.re === -Infinity)) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im >= 0) {
    const w: Cx = { re: z.im, im: -z.re };
    return cxMul(expIAngleNu(HALF_PI, nu), besselIRight(nu, w, false));
  }
  const w: Cx = { re: -z.im, im: z.re };
  return cxMul(expIAngleNu(-HALF_PI, nu), besselIRight(nu, w, false));
}

/**
 * Internal helper for `Y_nu(z)` (`scaled = false`) and `exp(-|Im(z)|) * Y_nu(z)` (`scaled = true`).
 *
 * Uses the exact analytic cancellation identity for `Re(nu) < 0` so negative half-integer
 * orders suffer zero catastrophic cancellation between the `I` and `K` terms.
 */
function besselYCoreCx(nu: Cx, z: Cx, scaled: boolean): Cx {
  if (cxIsNaN(nu) || cxIsNaN(z) || !cxIsFinite(nu)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && (z.re === Infinity || z.re === -Infinity)) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  const az = cxAbs(z);
  if (az === 0) {
    return nu.re === 0 && nu.im !== 0 ? { re: NaN, im: NaN } : { re: -Infinity, im: 0 };
  }
  const upper = z.im >= 0;
  const sgn = upper ? 1 : -1;
  const w: Cx = upper ? { re: z.im, im: -z.re } : { re: -z.im, im: z.re };
  // Re(w) = |Im(z)| >= 0.
  const kExp = scaled ? cxExp({ re: -2 * w.re, im: -w.im }) : cxExp(cxNeg(w));

  if (nu.re >= 0) {
    const iVal = besselIRightNonNeg(nu, w, scaled);
    const [ks] = besselKPairScaledRight(nu, w);
    const kVal = cxMul(kExp, ks);
    const iPhase = cxMul({ re: 0, im: sgn }, expIAngleNu(sgn * HALF_PI, nu));
    const kPhase = cxScale(expIAngleNu(-sgn * HALF_PI, nu), -TWO_OVER_PI);
    return cxAdd(cxMul(iPhase, iVal), cxMul(kPhase, kVal));
  }
  // Re(nu) < 0: anu = -nu (Re(anu) > 0).
  // Y_{-anu}(z) = sgn*i * e^{-sgn*i*pi*anu/2} * I_{anu}(w)
  //             - (2/pi) * e^{-sgn*i*pi*anu/2} * cos(pi*anu) * K_{anu}(w)
  const anu = cxNeg(nu);
  const iVal = besselIRightNonNeg(anu, w, scaled);
  const [ks] = besselKPairScaledRight(anu, w);
  const kVal = cxMul(kExp, ks);
  const basePhase = expIAngleNu(-sgn * HALF_PI, anu);
  const iTerm = cxMul(cxMul({ re: 0, im: sgn }, basePhase), iVal);
  const cosPiAnu = cxCosPi(anu);
  if (cosPiAnu.re === 0 && cosPiAnu.im === 0) return iTerm;
  const kTerm = cxMul(cxScale(cxMul(basePhase, cosPiAnu), -TWO_OVER_PI), kVal);
  return cxAdd(iTerm, kTerm);
}

/** Complex exponentially scaled Bessel function of the second kind `yve(nu, z) = exp(-|Im(z)|) * Y_nu(z)`. */
export function besselYeCx(nu: Cx, z: Cx): Cx {
  return besselYCoreCx(nu, z, true);
}

/** Complex Bessel function of the second kind `Y_nu(z)`. */
export function besselYCx(nu: Cx, z: Cx): Cx {
  return besselYCoreCx(nu, z, false);
}

/** Real exponentially scaled `besselIe(nu, x) = exp(-|x|) * I_nu(x)` for real `nu, x`. */
export function besselIeScalar(nu: number, x: number): number {
  if (Number.isNaN(nu) || Number.isNaN(x)) return NaN;
  if (x < 0 && !Number.isInteger(nu)) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === Infinity || x === -Infinity) {
    return x === Infinity || Number.isInteger(nu) ? 0 : NaN;
  }
  const r = besselIeCx({ re: nu, im: 0 }, { re: x, im: 0 });
  return r.re;
}

/** Real exponentially scaled `besselKe(nu, x) = exp(x) * K_nu(x)` for real `nu, x`. */
export function besselKeScalar(nu: number, x: number): number {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === 0) return Infinity;
  if (x === Infinity) return 0;
  const r = besselKeCx({ re: nu, im: 0 }, { re: x, im: 0 });
  // The recurrence in the order overflows for a large order and a small x.
  return Number.isNaN(r.re) ? Infinity : r.re;
}

/** Real exponentially scaled `besselJe(nu, x) = J_nu(x)` (since `Im(x) = 0`) for real `nu, x`. */
export function besselJeScalar(nu: number, x: number): number {
  if (Number.isNaN(nu) || Number.isNaN(x)) return NaN;
  if (x < 0 && !Number.isInteger(nu)) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === Infinity || x === -Infinity) return 0;
  const r = besselJeCx({ re: nu, im: 0 }, { re: x, im: 0 });
  return r.re;
}

/** Real exponentially scaled `besselYe(nu, x) = Y_nu(x)` (since `Im(x) = 0`) for real `nu, x`. */
export function besselYeScalar(nu: number, x: number): number {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === 0) return -Infinity;
  if (x === Infinity) return 0;
  const r = besselYeCx({ re: nu, im: 0 }, { re: x, im: 0 });
  if (!Number.isNaN(r.re)) return r.re;
  // The recurrence in the order overflows; Y_{-a} = cos(pi a) Y_a + sin(pi a) J_a.
  return nu >= 0 || cxCosPi({ re: nu, im: 0 }).re > 0 ? -Infinity : Infinity;
}
