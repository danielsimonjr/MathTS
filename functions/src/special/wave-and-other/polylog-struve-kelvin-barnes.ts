/* eslint-disable no-loss-of-precision -- the Glaisher-Kinkelin constant (Barnes
   G asymptotic expansion) is written at full precision and rounds to the
   nearest IEEE-754 double, matching the pattern in typed/special/. */
/**
 * Niche special functions: polylogarithm (with full complex analytic continuation),
 * Struve H/L, arbitrary-order Kelvin functions (`ber`, `bei`, `ker`, `kei`,
 * derivatives, and SciPy `kelvin` 4-tuple), and the Barnes G-function.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  besselJCx,
  besselKCx,
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxHurwitzZeta,
  cxIsFinite,
  cxIsNaN,
  cxLgamma,
  cxLogCutAbove,
  cxMul,
  cxNeg,
  cxScale,
  cxSub,
  cxZeta,
  isNearInt,
  lgammaScalar as _lgamma,
} from '@danielsimonjr/mathts-core/special';
import { eulergamma } from '../gamma-zeta/everyday-scalars.js';

/** 64-bit float (default for decimals) */
type f64 = number;
type ScalarOrComplex = number | Complex;

/** Hard cap on the number of series terms accumulated. */
const MAX_TERMS = 10000;

/** Relative convergence tolerance: stop once |term| < RELTOL * |sum|. */
const RELTOL = 1e-16;
const TWO_PI = 2 * Math.PI;
const SQRT1_2 = Math.SQRT1_2;

function toCxArg(fn: string, v: unknown): Cx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError(`${fn}: expected numeric scalars`);
}

// =============================================================================
// Polylogarithm (full complex analytic continuation, DLMF §25.12)
// =============================================================================

/** Eulerian numbers A(n, k) for non-positive integer polylog orders `s = -n`, `n = 0..10`. */
const EULERIAN_ROWS: readonly (readonly number[])[] = [
  [1], // n=0 (s=0): z / (1-z)
  [1], // n=1 (s=-1): z / (1-z)^2
  [1, 1], // n=2 (s=-2): (z + z^2) / (1-z)^3
  [1, 4, 1],
  [1, 11, 11, 1],
  [1, 26, 66, 26, 1],
  [1, 57, 302, 302, 57, 1],
  [1, 120, 1191, 2416, 1191, 120, 1],
  [1, 247, 4293, 15619, 15619, 4293, 247, 1],
  [1, 502, 14608, 88234, 156190, 88234, 14608, 502, 1],
  [1, 1013, 47840, 455192, 1310354, 1310354, 455192, 47840, 1013, 1],
];

/** Exact rational closed form for `Li_{-n}(z)` (`n in {0..10}`). */
function polylogNegIntCx(n: number, z: Cx): Cx {
  if (z.re === 1 && z.im === 0) return { re: Infinity, im: 0 };
  const row = EULERIAN_ROWS[n];
  let num: Cx = { re: 0, im: 0 };
  let zp: Cx = z;
  for (let k = 0; k < row.length; k++) {
    num = cxAdd(num, cxScale(zp, row[k]));
    zp = cxMul(zp, z);
  }
  const oneMinusZ: Cx = { re: 1 - z.re, im: -z.im };
  let den: Cx = oneMinusZ;
  for (let i = 0; i < n; i++) den = cxMul(den, oneMinusZ);
  return cxDiv(num, den);
}

/** Direct power series `sum_{k=1}^inf z^k / k^s` for `|z| <= 0.65`. */
function polylogSeriesCx(s: Cx, z: Cx): Cx {
  let sum: Cx = { re: 0, im: 0 };
  let zk: Cx = { re: 1, im: 0 };
  for (let k = 1; k <= 500; k++) {
    zk = cxMul(zk, z);
    const lnK = Math.log(k);
    const kMs = cxExp({ re: -s.re * lnK, im: -s.im * lnK });
    const term = cxMul(zk, kMs);
    sum = cxAdd(sum, term);
    if (k > 2 && cxAbs(term) <= 1e-16 * Math.max(cxAbs(sum), 1e-300)) break;
  }
  return sum;
}

/**
 * Wood (1992) expansion of `Li_s(e^mu)` in powers of `mu = ln(z)` for `|mu| < 2*pi`
 * (converges rapidly for `|mu| <= 1.6`).
 *
 * Uses log-space for `Gamma(1 - s) * (-mu)^(s - 1)` and skips trivial zeros `zeta(-2m) = 0`.
 */
function polylogWoodCx(s: Cx, z: Cx): Cx {
  // Continuous from lower half-plane for Li_s(z) matching mpmath (Im(Li_2(2)) = -pi*ln 2):
  // Note: for real z > 1, mu = ln(z) > 0, and (-mu) = -ln(z) < 0.
  // In mpmath: (-mu)^(s-1) has arg(-mu) = -pi so Im((-ln 2)^1 * ...) gives -pi*ln 2!
  // Check s = 2: Li_2(z) = (1 - ln(-mu)) * mu + sum zeta(2-k) mu^k / k!
  // For real z > 1, -mu < 0 -> ln(-mu) = ln(mu) + i*pi -> -mu * ln(-mu) = -mu * ln(mu) - i*pi*mu!
  // Wait: Im(-mu * ln(-mu)) = -pi * ln(z)!! Exact match with mpmath.polylog(2, 2) = pi^2/4 - i*pi*ln 2!
  const mu = cxLogCutAbove(z);
  const negMu = cxNeg(mu);
  const lnNegMu = cxLogCutAbove(negMu);

  if (isNearInt(s, 1e-12) && Math.round(s.re) >= 1) {
    const n = Math.round(s.re);
    // DLMF §25.12.12: Li_n(e^mu) = (mu^(n-1)/(n-1)!) * (H_{n-1} - ln(-mu)) + sum_{k!=n-1} zeta(n-k) mu^k / k!
    let hn = 0;
    for (let j = 1; j < n; j++) hn += 1 / j;
    let muPow: Cx = { re: 1, im: 0 };
    let fact = 1;
    let sum: Cx = { re: 0, im: 0 };
    for (let k = 0; k <= 160; k++) {
      if (k > 0) {
        muPow = cxMul(muPow, mu);
        fact *= k;
      }
      if (k === n - 1) {
        const logTerm = cxMul(cxScale(muPow, 1 / fact), cxSub({ re: hn, im: 0 }, lnNegMu));
        sum = cxAdd(sum, logTerm);
        continue;
      }
      const idx = n - k;
      if (idx < 0 && idx % 2 === 0) continue; // trivial zero zeta(-2m) = 0
      const zVal = cxZeta({ re: idx, im: 0 });
      const term = cxScale(cxMul(zVal, muPow), 1 / fact);
      sum = cxAdd(sum, term);
      if (k > n + 4 && cxAbs(term) <= 1e-16 * Math.max(cxAbs(sum), 1e-300)) break;
    }
    return sum;
  }

  // General complex s (not a positive integer):
  // Li_s(e^mu) = Gamma(1 - s) * (-mu)^(s - 1) + sum_{k=0}^inf zeta(s - k) * mu^k / k!
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  const sMinus1: Cx = { re: s.re - 1, im: s.im };
  const lead = cxExp(cxAdd(cxLgamma(oneMinusS), cxMul(sMinus1, lnNegMu)));
  let sum = lead;
  let logFact = 0;
  const lnMu = cxLogCutAbove(mu);
  for (let k = 0; k <= 160; k++) {
    if (k > 0) logFact += Math.log(k);
    const sk: Cx = { re: s.re - k, im: s.im };
    if (isNearInt(sk, 1e-12) && Math.round(sk.re) < 0 && Math.round(sk.re) % 2 === 0) {
      continue;
    }
    const zVal = cxZeta(sk);
    const coeff =
      k === 0 ? { re: 1, im: 0 } : cxExp({ re: k * lnMu.re - logFact, im: k * lnMu.im });
    const term = cxMul(zVal, coeff);
    sum = cxAdd(sum, term);
    if (k > 6 && cxAbs(term) <= 1e-16 * Math.max(cxAbs(sum), 1e-300)) break;
  }
  return sum;
}

/**
 * Jonquière inversion formula (DLMF §25.12.13) expressing `Li_s(z)` for `|z| > 1`
 * in terms of `Li_s(1/z)` and `HurwitzZeta(1 - s, ...)`.
 */
function polylogInversionCx(s: Cx, z: Cx): Cx {
  // Exact identity valid for all complex s (not a positive integer) and z not in [0, 1]:
  //   Li_s(z) = -(-1)^? ... use the universally valid Hurwitz form (mpmath / Wood eq. 10.1):
  //   Li_s(z) = (Gamma(1-s)/(2*pi)^(1-s)) * [ i^(1-s) * zeta(1-s, 1/2 + ln(-z)/(2*pi*i))
  //                                         + i^(s-1) * zeta(1-s, 1/2 - ln(-z)/(2*pi*i)) ]
  // Wait: simpler & valid for ALL s (even integers! via limit, or for |z| > 1):
  // Standard Jonquiere inversion for s not a negative integer:
  //   Li_s(z) + (-1)^s Li_s(1/z) = - (2*pi*i)^s / Gamma(s+1) * B_s(1/2 + ln(-z)/(2*pi*i))
  // Better: Wood's exact Hurwitz formula for ANY complex s with Re(s) <= 0 or non-integer s,
  // and for positive integer s = n >= 1:
  //   Li_n(z) = (-1)^(n-1) Li_n(1/z) - ((2*pi*i)^n / n!) * B_n(1/2 + ln(-z)/(2*pi*i))
  // where (-1)^n B_n(1/2 + u) = -n * zeta(1 - n, 1/2 + u)!
  // Let's combine BOTH via:
  //   For s not a positive integer:
  //     Li_s(z) = -e^{i*pi*s} * Li_s(1/z) + ... wait: check branch of (-z) carefully!
  // Let lnNegZ = ln(-z) with principal cut (-pi, pi] (for real z > 1, -z < 0 -> ln(-z) = ln(z) - i*pi
  // so that continuous from upper/lower? Wait: check Li_2(2) = pi^2/4 - i*pi*ln 2!).
  // With lnNegZ = ln(z) - i*pi (when z > 1, Im(z) = 0):
  //   Li_2(2) = -Li_2(1/2) - pi^2/6 - (1/2) * (ln(2) - i*pi)^2
  //           = -(pi^2/12 - 0.5 ln^2 2) - pi^2/6 - 0.5*(ln^2 2 - 2*i*pi*ln 2 - pi^2)
  //           = (-pi^2/12 - pi^2/6 + pi^2/2) + i*pi*ln 2 = pi^2/4 + i*pi*ln 2 (WRONG SIGN!).
  // With lnNegZ = ln(z) + i*pi (i.e. cxLogCutAbove(-z)!!):
  //   -0.5 * (ln 2 + i*pi)^2 = -0.5*(ln^2 2 + 2*i*pi*ln 2 - pi^2) -> Im = -pi*ln 2!! EXACT!!
  const invZ = cxDiv({ re: 1, im: 0 }, z);
  const liInv = polylogCx(s, invZ);
  // Check ln(-z) using cxLogCutAbove(-z) when Im(z) <= 0, and cxLog(-z) when Im(z) > 0:
  // Wait: for z = 2 + 0i, -z = -2 + 0i -> cxLogCutAbove(-z) has Im = +pi!
  // For z = 2 + 1e-9i (upper half-plane), -z = -2 - 1e-9i (lower half-plane) -> arg(-z) = -pi!
  // For z = 2 - 1e-9i (lower half-plane), -z = -2 + 1e-9i (upper half-plane) -> arg(-z) = +pi!
  // So mpmath's branch cut on (1, +inf) is continuous from BELOW (Im(z) -> 0^- gives arg(-z) = +pi)!
  const negZ = cxNeg(z);
  const lnNegZ = z.im === 0 && z.re > 0 ? { re: Math.log(z.re), im: Math.PI } : cxLogCutAbove(negZ);
  // u = 1/2 + ln(-z) / (2*pi*i) = (1/2 + Im(lnNegZ)/(2*pi)) - i * Re(lnNegZ)/(2*pi)
  const twoPiI: Cx = { re: 0, im: TWO_PI };
  const u = cxAdd({ re: 0.5, im: 0 }, cxDiv(lnNegZ, twoPiI));
  // Bernoulli polynomial B_n(u) via -n * zeta(1 - n, u) for positive integer s = n!
  // And for general s (DLMF §25.12.13):
  //   Li_s(z) = (2*pi)^s / Gamma(s) * [ e^{i*pi*s/2} * zeta(1 - s, u) ... ]?
  // Wait: the universal Jonquière identity valid for ALL s != 0, -1, -2, ... (including positive integers!):
  //   Li_s(z) = -e^{-i*pi*s} Li_s(1/z) + (2*pi*i)^s / Gamma(s) * zeta(1 - s, u)  (wait: check for s = 2!)
  // Check at s = 2, u = 1/2 + (ln 2 + i*pi)/(2*pi*i) = 1 - i*(ln 2)/(2*pi):
  //   zeta(-1, u) = -B_2(u)/2 = -(u^2 - u + 1/6)/2.
  //   (2*pi*i)^2 / Gamma(2) * zeta(-1, u) = -4*pi^2 * (-(u^2 - u + 1/6)/2) = 2*pi^2 * (u^2 - u + 1/6).
  //   u(u - 1) = (1 - i*a)(-i*a) = -i*a - a^2 where a = ln(2)/(2*pi).
  //   2*pi^2 * (-a^2 - i*a + 1/6) = -0.5*ln^2(2) - i*pi*ln(2) + pi^2/3!
  //   Add -e^{-2*i*pi} * Li_2(1/2) = -(pi^2/12 - 0.5*ln^2(2)):
  //   Total = (pi^2/3 - pi^2/12) - i*pi*ln(2) = pi^2/4 - i*pi*ln(2)!!
  // Wait: check at z = 2 + 1i (upper half-plane, Im(z) > 0)!
  // When Im(z) > 0, -z is in Q3/Q4 (Im(-z) < 0), so arg(-z) in (-pi, 0), and u has Re(u) in (0, 0.5)!
  // Let's check the sign of e^{\pm i*pi*s} when Im(z) > 0 vs Im(z) <= 0:
  // If Im(z) <= 0 (so Im(lnNegZ) in [0, pi], Re(u) in [0.5, 1]):
  //   e^{-i*pi*s} * Li_s(1/z) + Li_s(z) = (2*pi*i)^s / Gamma(s) * zeta(1 - s, u)  (with 2*pi*i = 2*pi * e^{+i*pi/2})!
  // If Im(z) > 0 (so Im(lnNegZ) in (-pi, 0), Re(u) in (0, 0.5)):
  //   conjugate symmetry Li_s(conj(z)) = conj(Li_{conj(s)}(z)) holds!
  if (z.im > 0) {
    // Use Schwarz reflection: Li_s(z) = conj(Li_{conj(s)}(conj(z))) so we stay strictly in Im <= 0!
    const r = polylogInversionCx({ re: s.re, im: -s.im }, { re: z.re, im: -z.im });
    return { re: r.re, im: -r.im };
  }
  const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
  const zetaTerm = cxHurwitzZeta(oneMinusS, u);
  // (2*pi*i)^s / Gamma(s) = exp(s * (ln(2*pi) + i*pi/2) - lgamma(s))
  const ln2PiI: Cx = { re: Math.log(TWO_PI), im: Math.PI / 2 };
  const pref = cxExp(cxSub(cxMul(s, ln2PiI), cxLgamma(s)));
  // -e^{+i*pi*s} = -exp(i*pi*(re + i*im)) = -exp(-pi*im + i*pi*re)
  const phase = cxNeg(cxExp({ re: -Math.PI * s.im, im: Math.PI * s.re }));
  return cxAdd(cxMul(phase, liInv), cxMul(pref, zetaTerm));
}

/** Core complex polylogarithm `Li_s(z)` valid across all complex `(s, z)`. */
function polylogCx(s: Cx, z: Cx): Cx {
  if (cxIsNaN(s) || cxIsNaN(z) || !cxIsFinite(s) || !cxIsFinite(z)) {
    return { re: NaN, im: NaN };
  }
  if (z.re === 0 && z.im === 0) return { re: 0, im: 0 };

  // Exact rational closed forms for non-positive integer s in {-10..0}
  if (isNearInt(s, 1e-13)) {
    const si = Math.round(s.re);
    if (si <= 0 && si >= -10) return polylogNegIntCx(-si, z);
    if (si === 1) {
      if (z.re === 1 && z.im === 0) return { re: Infinity, im: 0 };
      // Li_1(z) = -ln(1 - z), continuous from lower half-plane on (1, +inf):
      // for real z > 1, 1 - z < 0 -> cxLogCutAbove gives ln(z-1) + i*pi -> -ln(1-z) = -ln(z-1) - i*pi!
      return cxNeg(cxLogCutAbove({ re: 1 - z.re, im: -z.im }));
    }
  }

  // Exact special values z = 1 and z = -1
  if (z.re === 1 && z.im === 0) {
    if (s.re <= 1 && s.im === 0) return { re: Infinity, im: 0 };
    return cxZeta(s);
  }
  if (z.re === -1 && z.im === 0) {
    // Li_s(-1) = -(1 - 2^(1 - s)) * zeta(s) (analytic at s = 1: -ln 2)
    if (cxAbs(cxSub(s, { re: 1, im: 0 })) < 1e-12) return { re: -Math.LN2, im: 0 };
    const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
    const factor = cxSub({ re: 1, im: 0 }, cxExp(cxScale(oneMinusS, Math.LN2)));
    return cxNeg(cxMul(factor, cxZeta(s)));
  }

  const az = cxAbs(z);
  if (az <= 0.65) {
    return polylogSeriesCx(s, z);
  }
  if (az > 1.5) {
    return polylogInversionCx(s, z);
  }
  // Annulus 0.65 < |z| <= 1.5:
  // If |ln(z)| <= 1.5, Wood's expansion converges rapidly!
  const lnZ = cxLogCutAbove(z);
  if (cxAbs(lnZ) <= 1.5) {
    return polylogWoodCx(s, z);
  }
  // Far from z = 1 on/near the unit circle (e.g. near z = -1 or +-i):
  // Use the duplication identity Li_s(z) + Li_s(-z) = 2^(1 - s) * Li_s(z^2) when Re(z) < 0
  // (maps -z into the right half-plane where |ln(-z)| is small!), or inversion if |z| > 1.
  if (z.re < 0) {
    const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
    const twoPow = cxExp(cxScale(oneMinusS, Math.LN2));
    const z2 = cxMul(z, z);
    const liNegZ = polylogCx(s, cxNeg(z));
    const liZ2 = polylogCx(s, z2);
    return cxSub(cxMul(twoPow, liZ2), liNegZ);
  }
  if (az > 1) {
    return polylogInversionCx(s, z);
  }
  // 0.65 < |z| <= 1, Re(z) >= 0, |ln(z)| > 1.5: |ln(z)| <= pi/2 ~ 1.571 < 2*pi, Wood still converges fast!
  return polylogWoodCx(s, z);
}

/**
 * Polylogarithm `Li_s(z)` with full complex analytic continuation across `C`
 * (branch cut along `(1, +inf)` matching `mpmath.polylog` and Mathematica `PolyLog[s, z]`).
 *
 * Returns a real `number` when both `s` and `z` are real numbers and the value is real
 * (`z <= 1`, or `s` is a non-positive integer); returns a `Complex` for `Complex` inputs
 * or real `z > 1`.
 *
 * @param s - Order (real number or `Complex`)
 * @param z - Argument (real number or `Complex`)
 * @returns `Li_s(z)`
 */
export function polylog(s: f64, z: f64): f64 | Complex;
export function polylog(s: ScalarOrComplex, z: ScalarOrComplex): Complex;
export function polylog(s: ScalarOrComplex, z: ScalarOrComplex): f64 | Complex {
  const sCx = toCxArg('polylog', s);
  const zCx = toCxArg('polylog', z);
  const bothReal = typeof s === 'number' && typeof z === 'number';
  if (bothReal && (Number.isNaN(s) || Number.isNaN(z))) return NaN;
  if (bothReal && Math.abs(z) <= 0.65) {
    if (z === 0) return 0;
    let sum: f64 = 0;
    let zk: f64 = 1;
    for (let k = 1; k <= MAX_TERMS; k++) {
      zk *= z;
      const term = zk / Math.pow(k, s);
      sum += term;
      if (k > 1 && Math.abs(term) < Math.abs(sum) * RELTOL) break;
    }
    return sum;
  }
  const r = polylogCx(sCx, zCx);
  if (bothReal) {
    const isRealBranch =
      z <= 1 ||
      (Number.isInteger(s) && s <= 0 && s >= -10) ||
      Math.abs(r.im) <= 1e-14 * Math.max(Math.abs(r.re), 1);
    if (isRealBranch) return r.re;
  }
  return new Complex(r.re, r.im);
}

// =============================================================================
// Struve H and modified Struve L functions
// =============================================================================

function struveSeries(v: f64, z: f64, ratioSign: -1 | 1): f64 {
  const halfZ = z / 2;
  const logHalfZ = Math.log(halfZ);
  let term = Math.exp((v + 1) * logHalfZ - _lgamma(1.5) - _lgamma(v + 1.5));
  let sum = term;
  for (let k = 0; k < MAX_TERMS; k++) {
    const ratio = (ratioSign * halfZ * halfZ) / ((k + 1.5) * (k + v + 1.5));
    term *= ratio;
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * RELTOL) break;
  }
  return sum;
}

/**
 * Struve function H_v(z), via its power series (DLMF 11.2.1).
 */
export function struveH(v: f64, z: f64): f64 {
  if (z < 0) {
    throw new Error('struveH: z must be >= 0');
  }
  if (z === 0) return 0;
  return struveSeries(v, z, -1);
}

/**
 * Modified Struve function L_v(z), via its power series (DLMF 11.2.1).
 */
export function struveL(v: f64, z: f64): f64 {
  if (z < 0) {
    throw new Error('struveL: z must be >= 0');
  }
  if (z === 0) return 0;
  return struveSeries(v, z, 1);
}

// =============================================================================
// Kelvin functions: ber, bei, ker, kei, derivatives, and SciPy kelvin 4-tuple
//
// Order 0 (1-arg) and arbitrary real order nu (2-arg) via DLMF §10.61:
//   ber_nu(x) + i*bei_nu(x) = J_nu(x * e^(3*pi*i/4))
//   ker_nu(x) + i*kei_nu(x) = e^(-nu*pi*i/2) * K_nu(x * e^(pi*i/4))
// =============================================================================

const EXP_3PI_4: Cx = { re: -SQRT1_2, im: SQRT1_2 };
const EXP_PI_4: Cx = { re: SQRT1_2, im: SQRT1_2 };

function kelvinSeries(x: f64, opts: { term0: f64; denom: (k: number) => number }): f64 {
  const halfX = x / 2;
  const halfX4 = halfX * halfX * halfX * halfX;
  let term = opts.term0;
  let sum = term;
  for (let k = 0; k < MAX_TERMS; k++) {
    const denom = opts.denom(k);
    term *= -halfX4 / (denom * denom);
    sum += term;
    if (k > 0 && Math.abs(term) < Math.abs(sum) * RELTOL) break;
  }
  return sum;
}

/** Compute `ber_nu(x) + i*bei_nu(x) = J_nu(x * e^(3*pi*i/4))`. */
function kelvinBeCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x)) return { re: NaN, im: NaN };
  if (x === 0) {
    if (nu === 0) return { re: 1, im: 0 };
    if (nu > 0) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (!Number.isFinite(x) || !Number.isFinite(nu)) return { re: NaN, im: NaN };
  const z: Cx = { re: x * EXP_3PI_4.re, im: x * EXP_3PI_4.im };
  return besselJCx({ re: nu, im: 0 }, z);
}

/** Compute `ker_nu(x) + i*kei_nu(x) = e^(-nu*pi*i/2) * K_nu(x * e^(pi*i/4))`. */
function kelvinKeCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return { re: NaN, im: NaN };
  if (x === 0) {
    return nu === 0 ? { re: Infinity, im: -Math.PI / 4 } : { re: Infinity, im: NaN };
  }
  if (!Number.isFinite(nu)) return { re: NaN, im: NaN };
  if (x === Infinity) return { re: 0, im: 0 };
  const z: Cx = { re: x * EXP_PI_4.re, im: x * EXP_PI_4.im };
  const kv = besselKCx({ re: nu, im: 0 }, z);
  const angle = (-nu * Math.PI) / 2;
  return cxMul({ re: Math.cos(angle), im: Math.sin(angle) }, kv);
}

/** Compute `ber'_nu(x) + i*bei'_nu(x)`. */
function kelvinBepCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x)) return { re: NaN, im: NaN };
  if (x === 0) {
    if (nu === 0) return { re: 0, im: 0 };
    if (nu === 1) return cxScale(EXP_3PI_4, 0.5);
    if (nu > 1) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (!Number.isFinite(x) || !Number.isFinite(nu)) return { re: NaN, im: NaN };
  const z: Cx = { re: x * EXP_3PI_4.re, im: x * EXP_3PI_4.im };
  const jv = besselJCx({ re: nu, im: 0 }, z);
  const jv1 = besselJCx({ re: nu + 1, im: 0 }, z);
  // d/dx J_nu(c*x) = (nu/x) * J_nu(c*x) - c * J_{nu+1}(c*x)
  return cxSub(cxScale(jv, nu / x), cxMul(EXP_3PI_4, jv1));
}

/** Compute `ker'_nu(x) + i*kei'_nu(x)`. */
function kelvinKepCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return { re: NaN, im: NaN };
  if (x === 0) {
    return nu === 0 ? { re: -Infinity, im: 0 } : { re: -Infinity, im: NaN };
  }
  if (!Number.isFinite(nu)) return { re: NaN, im: NaN };
  if (x === Infinity) return { re: 0, im: 0 };
  const z: Cx = { re: x * EXP_PI_4.re, im: x * EXP_PI_4.im };
  const kv = besselKCx({ re: nu, im: 0 }, z);
  const kv1 = besselKCx({ re: nu + 1, im: 0 }, z);
  const angle = (-nu * Math.PI) / 2;
  const phase: Cx = { re: Math.cos(angle), im: Math.sin(angle) };
  // d/dx [phase * K_nu(d*x)] = phase * [(nu/x) * K_nu(d*x) - d * K_{nu+1}(d*x)]
  return cxMul(phase, cxSub(cxScale(kv, nu / x), cxMul(EXP_PI_4, kv1)));
}

/**
 * Kelvin function `ber(x)` (1-arg, order 0) or `ber_nu(x)` (2-arg, arbitrary order `nu`).
 */
export function kelvinBer(x: f64): f64;
export function kelvinBer(nu: f64, x: f64): f64;
export function kelvinBer(a: f64, b?: f64): f64 {
  if (b === undefined) {
    if (Number.isNaN(a)) return NaN;
    if (Math.abs(a) <= 10) {
      return kelvinSeries(a, { term0: 1, denom: (k) => (2 * k + 1) * (2 * k + 2) });
    }
    return kelvinBeCx(0, a).re;
  }
  return kelvinBeCx(a, b).re;
}

/**
 * Kelvin function `bei(x)` (1-arg, order 0) or `bei_nu(x)` (2-arg, arbitrary order `nu`).
 */
export function kelvinBei(x: f64): f64;
export function kelvinBei(nu: f64, x: f64): f64;
export function kelvinBei(a: f64, b?: f64): f64 {
  if (b === undefined) {
    if (Number.isNaN(a)) return NaN;
    if (Math.abs(a) <= 10) {
      const halfX = a / 2;
      return kelvinSeries(a, { term0: halfX * halfX, denom: (k) => (2 * k + 2) * (2 * k + 3) });
    }
    return kelvinBeCx(0, a).im;
  }
  return kelvinBeCx(a, b).im;
}

/** Kelvin function `ker(x)` (1-arg, order 0) or `ker_nu(x)` (2-arg, arbitrary order `nu`). */
export function kelvinKer(x: f64): f64;
export function kelvinKer(nu: f64, x: f64): f64;
export function kelvinKer(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKeCx(0, a).re : kelvinKeCx(a, b).re;
}

/** Kelvin function `kei(x)` (1-arg, order 0) or `kei_nu(x)` (2-arg, arbitrary order `nu`). */
export function kelvinKei(x: f64): f64;
export function kelvinKei(nu: f64, x: f64): f64;
export function kelvinKei(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKeCx(0, a).im : kelvinKeCx(a, b).im;
}

/** Derivative of Kelvin `ber`: `ber'(x)` (1-arg) or `ber'_nu(x)` (2-arg). */
export function kelvinBerp(x: f64): f64;
export function kelvinBerp(nu: f64, x: f64): f64;
export function kelvinBerp(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinBepCx(0, a).re : kelvinBepCx(a, b).re;
}

/** Derivative of Kelvin `bei`: `bei'(x)` (1-arg) or `bei'_nu(x)` (2-arg). */
export function kelvinBeip(x: f64): f64;
export function kelvinBeip(nu: f64, x: f64): f64;
export function kelvinBeip(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinBepCx(0, a).im : kelvinBepCx(a, b).im;
}

/** Derivative of Kelvin `ker`: `ker'(x)` (1-arg) or `ker'_nu(x)` (2-arg). */
export function kelvinKerp(x: f64): f64;
export function kelvinKerp(nu: f64, x: f64): f64;
export function kelvinKerp(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKepCx(0, a).re : kelvinKepCx(a, b).re;
}

/**
 * `kei'(x)` for `0 < x <= 1` from the ascending series (derivative of DLMF 10.65.5). In
 * `Im(-e^{iπ/4} K_1(x e^{iπ/4}))` the term of order `1/x` cancels and takes the digits with it.
 */
function kelvinKeipSmall(x: f64): f64 {
  const q = (x * x) / 4;
  const logHalf = Math.log(x / 2);
  let sum = 0;
  // term = q^j / (j!)²; the odd j make bei and its companion, the even j make ber.
  let term = 1;
  let digamma = -eulergamma;
  for (let j = 1; j < 16; j++) {
    term *= q / (j * j);
    digamma += 1 / j;
    const sign = j % 4 === 1 || j % 4 === 0 ? 1 : -1;
    const rate = (2 * j * term) / x;
    if (j % 2 === 1) sum += sign * (rate * (digamma - logHalf) - term / x);
    else sum -= sign * (Math.PI / 4) * rate;
  }
  return sum;
}

/** Derivative of Kelvin `kei`: `kei'(x)` (1-arg) or `kei'_nu(x)` (2-arg). */
export function kelvinKeip(x: f64): f64;
export function kelvinKeip(nu: f64, x: f64): f64;
export function kelvinKeip(a: f64, b?: f64): f64 {
  if (b !== undefined) return kelvinKepCx(a, b).im;
  return a > 0 && a <= 1 ? kelvinKeipSmall(a) : kelvinKepCx(0, a).im;
}

/**
 * SciPy-compatible Kelvin function 4-tuple `[Be, Ke, Bep, Kep]` (order 0) matching
 * `scipy.special.kelvin(x)`:
 * - `Be  = ber(x)  + i * bei(x)`
 * - `Ke  = ker(x)  + i * kei(x)`
 * - `Bep = ber'(x) + i * bei'(x)`
 * - `Kep = ker'(x) + i * kei'(x)`
 */
export function kelvin(x: f64): [Complex, Complex, Complex, Complex] {
  if (typeof x !== 'number') {
    throw new TypeError(`kelvin: expected number, got ${typeof x}`);
  }
  const be = kelvinBeCx(0, x);
  const ke = kelvinKeCx(0, x);
  const bep = kelvinBepCx(0, x);
  const kep = kelvinKepCx(0, x);
  return [
    new Complex(be.re, be.im),
    new Complex(ke.re, ke.im),
    new Complex(bep.re, bep.im),
    new Complex(kep.re, kep.im),
  ];
}

// =============================================================================
// Barnes G-function
// =============================================================================

/** ln(Glaisher-Kinkelin constant A), to full double precision. */
const LN_GLAISHER_A = 0.248754477033784192937342748704521307739020497964;

/** Bernoulli numbers B_4, B_6, B_8, B_10 (used by the ln(G) asymptotic tail). */
const BERNOULLI_TAIL = [-1 / 30, 1 / 42, -1 / 30, 5 / 66];

/** Argument threshold (post-shift) above which the asymptotic expansion is machine-accurate. */
const BARNES_SHIFT_THRESHOLD = 16;

function lnBarnesGAsymptotic(y: f64): f64 {
  let sum =
    (y * y * Math.log(y)) / 2 -
    (3 * y * y) / 4 +
    (y / 2) * Math.log(2 * Math.PI) -
    Math.log(y) / 12 +
    (1 / 12 - LN_GLAISHER_A);
  let y2k = y * y;
  for (let k = 1; k <= BERNOULLI_TAIL.length; k++) {
    sum += BERNOULLI_TAIL[k - 1] / (4 * k * (k + 1) * y2k);
    y2k *= y * y;
  }
  return sum;
}

/**
 * Barnes G-function G(z), for real `z > 0`.
 */
export function barnesG(z: f64): f64 {
  if (z <= 0) {
    throw new Error('barnesG: only z > 0 is supported');
  }

  let shifted = z;
  let sumLgamma = 0;
  while (shifted < BARNES_SHIFT_THRESHOLD) {
    sumLgamma += _lgamma(shifted);
    shifted += 1;
  }
  const y = shifted - 1;
  const lnG = lnBarnesGAsymptotic(y) - sumLgamma;
  return Math.exp(lnG);
}
