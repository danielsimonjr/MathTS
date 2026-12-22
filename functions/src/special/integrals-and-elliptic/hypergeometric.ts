/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Generalized and classical hypergeometric functions (`pFq`, `hyp0f1`, `hyp1f1`, `hyp2f1`)
 * with full complex parameter/argument support and full analytic continuation of `2F1`
 * across `C` (branch cut `[1, +inf)` matching `mpmath.hyp2f1` and Mathematica `Hypergeometric2F1`).
 *
 * Algorithms:
 * - `hyp0f1`: ascending Pochhammer series (`|z| <= 25`) + Bessel `I_{b-1}`/`J_{b-1}` (`|z| > 25`).
 * - `hyp1f1`: Kummer's 1st transformation (`Re(z) < 0`) + ascending series (`|z| <= 60`) +
 *   DLMF §13.7.2 asymptotic expansion (`|z| > 60`).
 * - `hyp2f1`: terminating polynomial fast path + all 6 Kummer transformations (`z`, `z/(z-1)`,
 *   `1-z`, `1/z`, `1/(1-z)`, `(z-1)/z`) with exact logarithmic integer-difference formulas
 *   (DLMF §15.8.8, §15.8.10) + 3-step ODE Taylor continuation near `e^(+/- i*pi/3)`.
 * - `pFq`: delegates `(0,1)`, `(1,1)`, `(2,1)` to the specialized engines and sums complex
 *   Pochhammer series for general `(p, q)`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex, mathTyped } from '@danielsimonjr/mathts-core';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  besselICx,
  besselJCx,
  type Cx,
  cxAbs,
  cxAdd,
  cxDigamma,
  cxDiv,
  cxExp,
  cxGamma,
  cxIsFinite,
  cxIsNaN,
  cxLgamma,
  cxLogCutAbove,
  cxMul,
  cxNeg,
  cxPowCut,
  cxScale,
  cxSqrt,
  cxSub,
  isNearInt,
  isNonPosInt,
} from '@danielsimonjr/mathts-core/special';

type ScalarOrComplex = number | Complex;
type ParamVector = ScientificVector | readonly ScalarOrComplex[];

const MAX_SERIES_TERMS = 600;
const RELTOL = 1e-16;

function toCxArg(fn: string, v: unknown): Cx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError(`${fn}: expected number or Complex, got ${typeof v}`);
}

function isParamArray(v: ParamVector): v is readonly ScalarOrComplex[] {
  return Array.isArray(v);
}

function toCxVector(fn: string, vec: ParamVector): { vals: Cx[]; hasComplex: boolean } {
  if (isParamArray(vec)) {
    let hasComplex = false;
    const vals: Cx[] = new Array<Cx>(vec.length);
    for (let i = 0; i < vec.length; i++) {
      const item = vec[i];
      if (isComplex(item)) {
        hasComplex = true;
        vals[i] = { re: item.re, im: item.im };
      } else if (typeof item === 'number') {
        vals[i] = { re: item, im: 0 };
      } else {
        throw new TypeError(
          `${fn}: expected numeric or Complex vector elements, got ${typeof item}`
        );
      }
    }
    return { vals, hasComplex };
  }
  const nums = vectorCoordinates(fn, vec);
  return { vals: nums.map((x) => ({ re: x, im: 0 })), hasComplex: false };
}

/** Complex `Gamma(num_1)... / (Gamma(den_1)...)` via log-gamma (handles negative real arguments). */
function cxGammaRatio(num: readonly Cx[], den: readonly Cx[]): Cx {
  for (const d of den) {
    if (isNonPosInt(d, 1e-13)) return { re: 0, im: 0 };
  }
  for (const n of num) {
    if (isNonPosInt(n, 1e-13)) return { re: Infinity, im: 0 };
  }
  let logSum: Cx = { re: 0, im: 0 };
  for (const n of num) logSum = cxAdd(logSum, cxLgamma(n));
  for (const d of den) logSum = cxSub(logSum, cxLgamma(d));
  return cxExp(logSum);
}

/** Complex Pochhammer series for general `pFq(a; b; z)` (terminates cleanly at non-positive integer `a_i`). */
function pFqSeriesCx(a: readonly Cx[], b: readonly Cx[], z: Cx, maxTerms = MAX_SERIES_TERMS): Cx {
  if (cxIsNaN(z) || a.some(cxIsNaN) || b.some(cxIsNaN)) return { re: NaN, im: NaN };
  if (z.re === 0 && z.im === 0) return { re: 1, im: 0 };
  let sum: Cx = { re: 1, im: 0 };
  let term: Cx = { re: 1, im: 0 };
  for (let n = 0; n < maxTerms; n++) {
    let num: Cx = z;
    for (let i = 0; i < a.length; i++) {
      num = cxMul(num, { re: a[i].re + n, im: a[i].im });
    }
    if (num.re === 0 && num.im === 0) break;
    let den: Cx = { re: n + 1, im: 0 };
    for (let j = 0; j < b.length; j++) {
      den = cxMul(den, { re: b[j].re + n, im: b[j].im });
    }
    if (den.re === 0 && den.im === 0) return { re: Infinity, im: 0 };
    term = cxMul(term, cxDiv(num, den));
    sum = cxAdd(sum, term);
    if (n > 2 && cxAbs(term) <= RELTOL * Math.max(cxAbs(sum), 1e-300)) break;
  }
  return sum;
}

/** Complex `0F1(; b; z)` via series (`|z| <= 25`) or Bessel `I`/`J` (`|z| > 25`). */
function hyp0f1Cx(b: Cx, z: Cx): Cx {
  if (cxIsNaN(b) || cxIsNaN(z) || !cxIsFinite(b) || !cxIsFinite(z)) return { re: NaN, im: NaN };
  if (isNonPosInt(b, 1e-13)) return { re: Infinity, im: 0 };
  if (z.re === 0 && z.im === 0) return { re: 1, im: 0 };
  if (cxAbs(z) <= 25) {
    return pFqSeriesCx([], [b], z, 400);
  }
  const nu: Cx = { re: b.re - 1, im: b.im };
  const halfOneMinusB: Cx = { re: 0.5 * (1 - b.re), im: -0.5 * b.im };
  if (z.re >= 0) {
    const twoSqrtZ = cxScale(cxSqrt(z), 2);
    const pref = cxMul(cxGamma(b), cxPowCut(z, halfOneMinusB));
    return cxMul(pref, besselICx(nu, twoSqrtZ));
  }
  const negZ = cxNeg(z);
  const twoSqrtNegZ = cxScale(cxSqrt(negZ), 2);
  const pref = cxMul(cxGamma(b), cxPowCut(negZ, halfOneMinusB));
  return cxMul(pref, besselJCx(nu, twoSqrtNegZ));
}

/** Complex `1F1(a; b; z)` via Kummer transform (`Re(z) < 0`), series (`|z| <= 60`), and DLMF §13.7.2 asymptotic. */
function hyp1f1Cx(a: Cx, b: Cx, z: Cx): Cx {
  if (
    cxIsNaN(a) ||
    cxIsNaN(b) ||
    cxIsNaN(z) ||
    !cxIsFinite(a) ||
    !cxIsFinite(b) ||
    !cxIsFinite(z)
  ) {
    return { re: NaN, im: NaN };
  }
  if (z.re === 0 && z.im === 0) return { re: 1, im: 0 };
  // Check terminating polynomial a = -m (where b is not a pole before m)
  if (isNonPosInt(a, 1e-13)) {
    const m = -Math.round(a.re);
    if (isNonPosInt(b, 1e-13) && -Math.round(b.re) < m) return { re: Infinity, im: 0 };
    return pFqSeriesCx([a], [b], z, m + 2);
  }
  if (isNonPosInt(b, 1e-13)) return { re: Infinity, im: 0 };
  // Kummer's 1st transformation: M(a, b, z) = e^z * M(b - a, b, -z) eliminates alternating cancellation
  if (z.re < 0) {
    const bMinusA = cxSub(b, a);
    return cxMul(cxExp(z), hyp1f1Cx(bMinusA, b, cxNeg(z)));
  }
  if (cxAbs(z) <= 60) {
    return pFqSeriesCx([a], [b], z, 600);
  }
  // Asymptotic expansion for large |z| with Re(z) >= 0 (DLMF §13.7.2):
  // M(a, b, z) ~ (Gamma(b)/Gamma(a)) e^z z^(a-b) 2F0(b-a, 1-a; ; 1/z)
  //            + (Gamma(b)/Gamma(b-a)) (-z)^(-a) 2F0(a, a-b+1; ; -1/z)
  const bMinusA = cxSub(b, a);
  const oneMinusA: Cx = { re: 1 - a.re, im: -a.im };
  const aMinusBPlus1: Cx = { re: a.re - b.re + 1, im: a.im - b.im };
  const invZ = cxDiv({ re: 1, im: 0 }, z);
  const negInvZ = cxNeg(invZ);

  const asym2F0 = (p: Cx, q: Cx, w: Cx): Cx => {
    let sum: Cx = { re: 1, im: 0 };
    let term: Cx = { re: 1, im: 0 };
    let prev = Infinity;
    for (let k = 0; k < 45; k++) {
      const next = cxScale(
        cxMul(cxMul(term, cxMul({ re: p.re + k, im: p.im }, { re: q.re + k, im: q.im })), w),
        1 / (k + 1)
      );
      const mag = cxAbs(next);
      if (mag > prev && k > 2) break;
      term = next;
      sum = cxAdd(sum, term);
      prev = mag;
      if (mag <= RELTOL * Math.max(cxAbs(sum), 1e-300)) break;
    }
    return sum;
  };

  let res: Cx = { re: 0, im: 0 };
  if (!isNonPosInt(a, 1e-13)) {
    const s1 = asym2F0(bMinusA, oneMinusA, invZ);
    const logP1 = cxAdd(
      cxSub(cxLgamma(b), cxLgamma(a)),
      cxAdd(z, cxMul(cxSub(a, b), cxLogCutAbove(z)))
    );
    res = cxAdd(res, cxMul(cxExp(logP1), s1));
  }
  if (!isNonPosInt(bMinusA, 1e-13)) {
    const s2 = asym2F0(a, aMinusBPlus1, negInvZ);
    // (-z) for Re(z) >= 0: if Im(z) > 0, -z has Im < 0 (arg in (-pi, -pi/2]);
    // if Im(z) <= 0, -z has Im >= 0 (arg in [pi/2, pi]).
    const logP2 = cxAdd(
      cxSub(cxLgamma(b), cxLgamma(bMinusA)),
      cxMul(cxNeg(a), cxLogCutAbove(cxNeg(z)))
    );
    res = cxAdd(res, cxMul(cxExp(logP2), s2));
  }
  return res;
}

// =============================================================================
// Gauss Hypergeometric 2F1(a, b; c; z) — Full Complex Analytic Continuation
// =============================================================================

/** Direct 2F1 series for `|z| < 1`. */
function hyp2f1DirectCx(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  return pFqSeriesCx([a, b], [c], z, 1200);
}

/**
 * Evaluate `2F1(p, q; r; u)` with optional Pfaff speedup if `|u / (u - 1)| < |u|`
 * (used inside the `1 - z` connection formula so `w6 = (z - 1)/z` needs no duplicate formula).
 */
function hyp2f1InnerSmallCx(p: Cx, q: Cx, r: Cx, u: Cx): Cx {
  const au = cxAbs(u);
  if (au <= 0.72) return hyp2f1DirectCx(p, q, r, u);
  const oneMinusU: Cx = { re: 1 - u.re, im: -u.im };
  const pf = cxDiv(u, cxNeg(oneMinusU));
  if (cxAbs(pf) < au) {
    return cxMul(cxPowCut(oneMinusU, cxNeg(p)), hyp2f1DirectCx(p, cxSub(r, q), r, pf));
  }
  return hyp2f1DirectCx(p, q, r, u);
}

/**
 * Connection formula `z -> 1 - z` (DLMF §15.8.4 non-integer, §15.8.10 integer `c - a - b`).
 * Works both for `|1 - z| < 0.72` AND (via inner Pfaff) for `|(z - 1) / z| < 0.72`.
 */
function hyp2f1OneMinusCx(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  const w: Cx = { re: 1 - z.re, im: -z.im };
  const d = cxSub(cxSub(c, a), b); // c - a - b
  if (!isNearInt(d, 1e-8)) {
    let t1: Cx = { re: 0, im: 0 };
    const ca = cxSub(c, a);
    const cb = cxSub(c, b);
    if (!isNonPosInt(ca, 1e-13) && !isNonPosInt(cb, 1e-13)) {
      const c1 = cxGammaRatio([c, d], [ca, cb]);
      const r1: Cx = { re: 1 - d.re, im: -d.im }; // a + b - c + 1
      t1 = cxMul(c1, hyp2f1InnerSmallCx(a, b, r1, w));
    }
    let t2: Cx = { re: 0, im: 0 };
    if (!isNonPosInt(a, 1e-13) && !isNonPosInt(b, 1e-13)) {
      const c2 = cxGammaRatio([c, cxNeg(d)], [a, b]);
      const r2: Cx = { re: d.re + 1, im: d.im };
      t2 = cxMul(cxMul(c2, cxPowCut(w, d)), hyp2f1InnerSmallCx(ca, cb, r2, w));
    }
    return cxAdd(t1, t2);
  }

  // Integer difference d = c - a - b (DLMF §15.8.10)
  // If |(z - 1)/z| < |1 - z|, use Euler/Pfaff first if needed, or if |w| >= 0.78 fall back to ODE.
  let m = Math.round(d.re);
  let aa = a;
  let bb = b;
  let pref: Cx = { re: 1, im: 0 };
  if (m < 0) {
    aa = cxSub(c, a);
    bb = cxSub(c, b);
    pref = cxPowCut(w, { re: m, im: 0 });
    m = -m;
  }
  const lnW = cxLogCutAbove(w);

  // Finite sum: (Gamma(c) Gamma(m) / (Gamma(aa+m) Gamma(bb+m))) * sum_{n=0}^{m-1} (aa)_n (bb)_n / (n! (1-m)_n) w^n
  let finite: Cx = { re: 0, im: 0 };
  if (m > 0) {
    const aam: Cx = { re: aa.re + m, im: aa.im };
    const bbm: Cx = { re: bb.re + m, im: bb.im };
    if (!isNonPosInt(aam, 1e-13) && !isNonPosInt(bbm, 1e-13)) {
      let term: Cx = { re: 1, im: 0 };
      let sum: Cx = term;
      for (let n = 0; n < m - 1; n++) {
        const fac = cxMul({ re: aa.re + n, im: aa.im }, { re: bb.re + n, im: bb.im });
        term = cxScale(cxMul(cxMul(term, fac), w), 1 / ((n + 1) * (1 - m + n)));
        sum = cxAdd(sum, term);
      }
      finite = cxMul(cxGammaRatio([c, { re: m, im: 0 }], [aam, bbm]), sum);
    }
  }

  // Logarithmic series:
  // (Gamma(c) (-1)^m / (Gamma(aa) Gamma(bb))) * w^m * sum_{n=0}^inf (aa+m)_n (bb+m)_n / (n! (n+m)!) w^n
  //   * (psi(n+1) + psi(n+m+1) - psi(aa+m+n) - psi(bb+m+n) - ln(w))
  let logSeries: Cx = { re: 0, im: 0 };
  if (!isNonPosInt(aa, 1e-13) && !isNonPosInt(bb, 1e-13)) {
    let factM = 1;
    for (let k = 2; k <= m; k++) factM *= k;
    let coef: Cx = { re: 1 / factM, im: 0 };
    let wn: Cx = cxPowCut(w, { re: m, im: 0 });
    for (let n = 0; n < 1000; n++) {
      const psi = cxSub(
        cxSub(
          cxAdd(cxDigamma({ re: n + 1, im: 0 }), cxDigamma({ re: n + m + 1, im: 0 })),
          cxAdd(
            cxDigamma({ re: aa.re + m + n, im: aa.im }),
            cxDigamma({ re: bb.re + m + n, im: bb.im })
          )
        ),
        lnW
      );
      const add = cxMul(cxMul(coef, wn), psi);
      logSeries = cxAdd(logSeries, add);
      if (n > 2 && cxAbs(add) <= RELTOL * Math.max(cxAbs(logSeries), 1e-300)) break;
      const num = cxMul({ re: aa.re + m + n, im: aa.im }, { re: bb.re + m + n, im: bb.im });
      coef = cxScale(cxMul(coef, num), 1 / ((n + 1) * (n + m + 1)));
      wn = cxMul(wn, w);
    }
    const lead = cxScale(cxGammaRatio([c], [aa, bb]), m % 2 === 0 ? 1 : -1);
    logSeries = cxMul(lead, logSeries);
  }
  return cxMul(pref, cxAdd(finite, logSeries));
}

/**
 * Inversion formula `z -> 1 / z` (DLMF §15.8.2 non-integer, §15.8.8 integer `b - a`).
 */
function hyp2f1InvCx(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  const invZ = cxDiv({ re: 1, im: 0 }, z);
  const negZ = cxNeg(z);
  const diff = cxSub(b, a); // b - a

  if (!isNearInt(diff, 1e-8)) {
    let t1: Cx = { re: 0, im: 0 };
    const cb = cxSub(c, b);
    if (!isNonPosInt(b, 1e-13) && !isNonPosInt(cb, 1e-13)) {
      const c1 = cxGammaRatio([c, diff], [b, cxSub(c, a)]);
      const aMinusCPlus1: Cx = { re: a.re - c.re + 1, im: a.im - c.im };
      const aMinusBPlus1: Cx = { re: a.re - b.re + 1, im: a.im - b.im };
      t1 = cxMul(
        cxMul(c1, cxPowCut(negZ, cxNeg(a))),
        hyp2f1DirectCx(a, aMinusCPlus1, aMinusBPlus1, invZ)
      );
    }
    let t2: Cx = { re: 0, im: 0 };
    const ca = cxSub(c, a);
    if (!isNonPosInt(a, 1e-13) && !isNonPosInt(ca, 1e-13)) {
      const c2 = cxGammaRatio([c, cxNeg(diff)], [a, cb]);
      const bMinusCPlus1: Cx = { re: b.re - c.re + 1, im: b.im - c.im };
      const bMinusAPlus1: Cx = { re: b.re - a.re + 1, im: b.im - a.im };
      t2 = cxMul(
        cxMul(c2, cxPowCut(negZ, cxNeg(b))),
        hyp2f1DirectCx(b, bMinusCPlus1, bMinusAPlus1, invZ)
      );
    }
    return cxAdd(t1, t2);
  }

  // Integer difference m = b - a (DLMF §15.8.8): swap so m >= 0 (2F1 is symmetric in a, b)
  let aa = a;
  let bb = b;
  let m = Math.round(diff.re);
  if (m < 0) {
    aa = b;
    bb = a;
    m = -m;
  }
  const lnNegZ = cxLogCutAbove(negZ);

  // Finite sum: (Gamma(c) * (-z)^(-aa) / Gamma(c - aa)) * sum_{k=0}^{m-1} (aa)_k (m - k - 1)! (1 - c + aa)_k / (k! Gamma(bb)) * (-1/z)^k
  // Equivalent DLMF §15.8.8:
  //   (Gamma(c) Gamma(m) / (Gamma(bb) Gamma(c - aa))) * (-z)^(-aa)
  //   * sum_{k=0}^{m-1} (aa)_k (aa - c + 1)_k / (k! (1 - m)_k) * (1/z)^k
  let finite: Cx = { re: 0, im: 0 };
  if (m > 0) {
    const cMinusA = cxSub(c, aa);
    if (!isNonPosInt(bb, 1e-13) && !isNonPosInt(cMinusA, 1e-13)) {
      let term: Cx = { re: 1, im: 0 };
      let sum: Cx = term;
      const aMinusC1: Cx = { re: aa.re - c.re + 1, im: aa.im - c.im };
      for (let k = 0; k < m - 1; k++) {
        const num = cxMul({ re: aa.re + k, im: aa.im }, { re: aMinusC1.re + k, im: aMinusC1.im });
        term = cxScale(cxMul(cxMul(term, num), invZ), 1 / ((k + 1) * (1 - m + k)));
        sum = cxAdd(sum, term);
      }
      finite = cxMul(
        cxMul(cxGammaRatio([c, { re: m, im: 0 }], [bb, cMinusA]), cxPowCut(negZ, cxNeg(aa))),
        sum
      );
    }
  }

  // Logarithmic series (DLMF §15.8.8):
  //   (Gamma(c) (-1)^m / (Gamma(aa) Gamma(c - bb))) * (-z)^(-bb)
  //   * sum_{k=0}^inf (bb)_k (bb - c + 1)_k / (k! (k + m)!) * (1/z)^k
  //   * (ln(-z) + psi(k + 1) + psi(k + m + 1) - psi(bb + k) - psi(c - bb - k))
  let logSeries: Cx = { re: 0, im: 0 };
  const cMinusB = cxSub(c, bb);
  if (!isNonPosInt(aa, 1e-13)) {
    const isCmbInt = isNearInt(cMinusB, 1e-12);
    const p = isCmbInt ? Math.round(cMinusB.re) : 0;
    let factM = 1;
    for (let k = 2; k <= m; k++) factM *= k;
    const bMinusC1: Cx = { re: bb.re - c.re + 1, im: bb.im - c.im };

    if (isCmbInt && p <= 0) {
      // Limit as c - bb -> -q <= 0: (-1/Gamma(-q+eps)) * psi(-q-k+eps) -> (-1)^q * q!
      const q = -p;
      let coef: Cx = { re: 1 / factM, im: 0 };
      let zPow: Cx = { re: 1, im: 0 };
      for (let k = 0; k < 1000; k++) {
        const add = cxMul(coef, zPow);
        logSeries = cxAdd(logSeries, add);
        if (k > 2 && cxAbs(add) <= RELTOL * Math.max(cxAbs(logSeries), 1e-300)) break;
        const num = cxMul({ re: bb.re + k, im: bb.im }, { re: bMinusC1.re + k, im: bMinusC1.im });
        coef = cxScale(cxMul(coef, num), 1 / ((k + 1) * (k + m + 1)));
        zPow = cxMul(zPow, invZ);
      }
      const lead = cxMul(
        cxScale(cxGammaRatio([c, { re: q + 1, im: 0 }], [aa]), (m + q) % 2 === 0 ? 1 : -1),
        cxPowCut(negZ, cxNeg(bb))
      );
      logSeries = cxMul(lead, logSeries);
    } else {
      let coef: Cx = { re: 1 / factM, im: 0 };
      let bbPoch: Cx = { re: 1 / factM, im: 0 };
      let tailCoef: Cx = { re: 0, im: 0 };
      let zPow: Cx = { re: 1, im: 0 };
      const minIter = isCmbInt && p >= 1 ? p + 2 : 2;
      for (let k = 0; k < 1000; k++) {
        let add: Cx;
        if (isCmbInt && p >= 1 && k >= p) {
          // Finite pole-zero limit of -(1 - p)_k * psi(p - k): (-1)^p * (p - 1)! * (k - p)!
          if (k === p) {
            let factPMinus1 = 1;
            for (let j = 2; j < p; j++) factPMinus1 *= j;
            tailCoef = cxScale(bbPoch, (p % 2 === 0 ? 1 : -1) * factPMinus1);
          }
          add = cxMul(tailCoef, zPow);
          tailCoef = cxScale(
            cxMul(tailCoef, { re: bb.re + k, im: bb.im }),
            (k + 1 - p) / ((k + 1) * (k + m + 1))
          );
        } else {
          const cMinusBK: Cx = { re: cMinusB.re - k, im: cMinusB.im };
          const psi = cxSub(
            cxAdd(
              lnNegZ,
              cxAdd(cxDigamma({ re: k + 1, im: 0 }), cxDigamma({ re: k + m + 1, im: 0 }))
            ),
            cxAdd(cxDigamma({ re: bb.re + k, im: bb.im }), cxDigamma(cMinusBK))
          );
          add = cxMul(cxMul(coef, zPow), psi);
          const num = cxMul({ re: bb.re + k, im: bb.im }, { re: bMinusC1.re + k, im: bMinusC1.im });
          coef = cxScale(cxMul(coef, num), 1 / ((k + 1) * (k + m + 1)));
          bbPoch = cxScale(
            cxMul(bbPoch, { re: bb.re + k, im: bb.im }),
            1 / ((k + 1) * (k + m + 1))
          );
        }
        logSeries = cxAdd(logSeries, add);
        if (k > minIter && cxAbs(add) <= RELTOL * Math.max(cxAbs(logSeries), 1e-300)) break;
        zPow = cxMul(zPow, invZ);
      }
      const lead = cxMul(
        cxScale(cxGammaRatio([c], [aa, cMinusB]), m % 2 === 0 ? 1 : -1),
        cxPowCut(negZ, cxNeg(bb))
      );
      logSeries = cxMul(lead, logSeries);
    }
  }
  return cxAdd(finite, logSeries);
}

/**
 * Local ODE Taylor continuation step from `z0` to `z1` using the hypergeometric ODE
 * `z(1 - z) y'' + (c - (a + b + 1) z) y' - a b y = 0`.
 */
function hyp2f1OdeStep(a: Cx, b: Cx, c: Cx, z0: Cx, y0: Cx, yp0: Cx, z1: Cx): [Cx, Cx] {
  const h = cxSub(z1, z0);
  const ab = cxMul(a, b);
  const ab1: Cx = { re: a.re + b.re + 1, im: a.im + b.im };
  const q0 = cxMul(z0, { re: 1 - z0.re, im: -z0.im }); // z0*(1 - z0)
  const q1: Cx = { re: 1 - 2 * z0.re, im: -2 * z0.im }; // 1 - 2*z0
  const p0 = cxSub(c, cxMul(ab1, z0)); // c - (a+b+1)*z0
  const invQ0 = cxDiv({ re: 1, im: 0 }, q0);

  let yPrev = y0; // c_{n-1}
  let yCurr = yp0; // c_n
  let sumY = cxAdd(y0, cxMul(yp0, h));
  let sumYp = yp0;
  let hPow = h;

  for (let n = 1; n < 80; n++) {
    // Recurrence for Taylor coefficients c_n (y = sum c_n (z - z0)^n):
    // q0*(n+1)*n*c_{n+1} + [q1*n*(n-1) + p0*n]*c_n + [-(n-1)*(n-2) - ab1*(n-1) - ab]*c_{n-1} = 0
    const coeffCurr = cxAdd(cxScale(q1, n * (n - 1)), cxScale(p0, n));
    const coeffPrev = cxNeg(
      cxAdd({ re: (n - 1) * (n - 2), im: 0 }, cxAdd(cxScale(ab1, n - 1), ab))
    );
    const rhs = cxNeg(cxAdd(cxMul(coeffCurr, yCurr), cxMul(coeffPrev, yPrev)));
    const yNext = cxScale(cxMul(rhs, invQ0), 1 / ((n + 1) * n));

    const prevHPow = hPow;
    hPow = cxMul(hPow, h); // h^(n+1)
    const addY = cxMul(yNext, hPow);
    const addYp = cxScale(cxMul(yNext, prevHPow), n + 1);
    sumY = cxAdd(sumY, addY);
    sumYp = cxAdd(sumYp, addYp);

    yPrev = yCurr;
    yCurr = yNext;
    if (
      n > 4 &&
      cxAbs(addY) <= RELTOL * Math.max(cxAbs(sumY), 1e-300) &&
      cxAbs(addYp) <= RELTOL * Math.max(cxAbs(sumYp), 1e-300)
    ) {
      break;
    }
  }
  return [sumY, sumYp];
}

/** 3-step ODE continuation into the corner regions near `e^(+/- i*pi/3)`. */
function hyp2f1CornerCx(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  const sgn = z.im >= 0 ? 1 : -1;
  const zStart: Cx = { re: 0.4, im: 0.5 * sgn };
  let zCurr = zStart;
  let y = hyp2f1DirectCx(a, b, c, zCurr);
  const abOverC = cxDiv(cxMul(a, b), c);
  let yp = cxMul(
    abOverC,
    hyp2f1DirectCx(
      { re: a.re + 1, im: a.im },
      { re: b.re + 1, im: b.im },
      { re: c.re + 1, im: c.im },
      zCurr
    )
  );
  const steps = 3;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const zNext: Cx = {
      re: zStart.re + t * (z.re - zStart.re),
      im: zStart.im + t * (z.im - zStart.im),
    };
    [y, yp] = hyp2f1OdeStep(a, b, c, zCurr, y, yp, zNext);
    zCurr = zNext;
  }
  return y;
}

/** Full complex Gauss hypergeometric function `2F1(a, b; c; z)`. */
function hyp2f1Cx(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  if (
    cxIsNaN(a) ||
    cxIsNaN(b) ||
    cxIsNaN(c) ||
    cxIsNaN(z) ||
    !cxIsFinite(a) ||
    !cxIsFinite(b) ||
    !cxIsFinite(c) ||
    !cxIsFinite(z)
  ) {
    return { re: NaN, im: NaN };
  }
  if (z.re === 0 && z.im === 0) return { re: 1, im: 0 };

  // Terminating polynomial fast path: a = -m or b = -m
  if (isNonPosInt(a, 1e-13)) {
    const m = -Math.round(a.re);
    if (isNonPosInt(c, 1e-13) && -Math.round(c.re) < m) return { re: Infinity, im: 0 };
    return pFqSeriesCx([a, b], [c], z, m + 2);
  }
  if (isNonPosInt(b, 1e-13)) {
    const m = -Math.round(b.re);
    if (isNonPosInt(c, 1e-13) && -Math.round(c.re) < m) return { re: Infinity, im: 0 };
    return pFqSeriesCx([a, b], [c], z, m + 2);
  }
  if (isNonPosInt(c, 1e-13)) return { re: Infinity, im: 0 };

  // Exact z = 1 (Gauss summation theorem)
  if (Math.abs(z.re - 1) <= 1e-15 && Math.abs(z.im) <= 1e-15) {
    const d = cxSub(cxSub(c, a), b);
    if (d.re > 0) {
      return cxGammaRatio([c, d], [cxSub(c, a), cxSub(c, b)]);
    }
    return { re: Infinity, im: 0 };
  }

  // Evaluate moduli of all 6 Kummer transformations and pick the fastest-converging one (< 0.72)
  const oneMinusZ: Cx = { re: 1 - z.re, im: -z.im };
  const w1 = cxAbs(z); // z
  const pf = cxDiv(z, cxNeg(oneMinusZ)); // z / (z - 1)
  const w2 = cxAbs(pf);
  const w3 = cxAbs(oneMinusZ); // 1 - z
  const w4 = 1 / w1; // 1 / z
  const w5 = 1 / w3; // 1 / (1 - z)
  const w6 = w3 / w1; // (z - 1) / z

  const best = Math.min(w1, w2, w3, w4, w5, w6);
  if (best >= 0.72) {
    return hyp2f1CornerCx(a, b, c, z);
  }
  if (w1 === best) {
    return hyp2f1DirectCx(a, b, c, z);
  }
  if (w2 === best) {
    // Pfaff: choose lead with smaller parameters to minimize intermediate growth
    const useB = cxAbs(b) + cxAbs(cxSub(c, a)) < cxAbs(a) + cxAbs(cxSub(c, b));
    const lead = useB ? b : a;
    const other = useB ? cxSub(c, a) : cxSub(c, b);
    return cxMul(cxPowCut(oneMinusZ, cxNeg(lead)), hyp2f1DirectCx(lead, other, c, pf));
  }
  if (w3 === best) {
    return hyp2f1OneMinusCx(a, b, c, z);
  }
  if (w4 === best) {
    return hyp2f1InvCx(a, b, c, z);
  }
  if (w5 === best) {
    // 1 / (1 - z) = 1 - u where u = z / (z - 1): apply Pfaff then 1 - u connection!
    return cxMul(cxPowCut(oneMinusZ, cxNeg(a)), hyp2f1OneMinusCx(a, cxSub(c, b), c, pf));
  }
  // w6 = (z - 1) / z: use 1 - z connection with inner Pfaff (when non-integer d).
  // When d = c - a - b is an integer, prefer 1 - z (if |1 - z| < 0.78) or 1/z (if |1/z| < 0.78)
  // before falling back to corner ODE so points on the real axis z > 1 never step near the singularity z = 1.
  const d = cxSub(cxSub(c, a), b);
  if (!isNearInt(d, 1e-8) || w3 < 0.78) {
    return hyp2f1OneMinusCx(a, b, c, z);
  }
  if (w4 < 0.78) {
    return hyp2f1InvCx(a, b, c, z);
  }
  return hyp2f1CornerCx(a, b, c, z);
}

// =============================================================================
// Public API
// =============================================================================

/**
 * Generalized hypergeometric function `pFq(a; b; z)` supporting real and `Complex`
 * parameters and arguments. Delegates `(0, 1)`, `(1, 1)`, and `(2, 1)` to {@link hyp0f1},
 * {@link hyp1f1}, and {@link hyp2f1} respectively.
 */
export const pFq = /* @__PURE__ */ mathTyped('pFq', {
  'any, any, number | Complex': (
    a: ParamVector,
    b: ParamVector,
    z: ScalarOrComplex
  ): ScalarOrComplex => {
    const aInfo = toCxVector('pFq', a);
    const bInfo = toCxVector('pFq', b);
    const zCx = toCxArg('pFq', z);
    const allReal = !aInfo.hasComplex && !bInfo.hasComplex && typeof z === 'number';
    let r: Cx;
    if (aInfo.vals.length === 0 && bInfo.vals.length === 1) {
      r = hyp0f1Cx(bInfo.vals[0], zCx);
    } else if (aInfo.vals.length === 1 && bInfo.vals.length === 1) {
      r = hyp1f1Cx(aInfo.vals[0], bInfo.vals[0], zCx);
    } else if (aInfo.vals.length === 2 && bInfo.vals.length === 1) {
      r = hyp2f1Cx(aInfo.vals[0], aInfo.vals[1], bInfo.vals[0], zCx);
    } else {
      r = pFqSeriesCx(aInfo.vals, bInfo.vals, zCx);
    }
    if (allReal && (Math.abs(r.im) <= 1e-14 * Math.max(Math.abs(r.re), 1) || Number.isNaN(r.re))) {
      return r.re;
    }
    return new Complex(r.re, r.im);
  },
}) as {
  (a: ScientificVector, b: ScientificVector, z: number): number | Complex;
  (a: ParamVector, b: ParamVector, z: ScalarOrComplex): number | Complex;
};

/**
 * Confluent hypergeometric limit function `0F1(; b; z)` for real or `Complex` `b, z`.
 */
export function hyp0f1(b: number, z: number): number;
export function hyp0f1(b: ScalarOrComplex, z: ScalarOrComplex): Complex;
export function hyp0f1(b: ScalarOrComplex, z: ScalarOrComplex): ScalarOrComplex {
  const bCx = toCxArg('hyp0f1', b);
  const zCx = toCxArg('hyp0f1', z);
  const r = hyp0f1Cx(bCx, zCx);
  if (typeof b === 'number' && typeof z === 'number') return r.re;
  return new Complex(r.re, r.im);
}

/**
 * Kummer's confluent hypergeometric function `1F1(a; b; z)` for real or `Complex` `a, b, z`.
 */
export function hyp1f1(a: number, b: number, z: number): number;
export function hyp1f1(a: ScalarOrComplex, b: ScalarOrComplex, z: ScalarOrComplex): Complex;
export function hyp1f1(
  a: ScalarOrComplex,
  b: ScalarOrComplex,
  z: ScalarOrComplex
): ScalarOrComplex {
  const aCx = toCxArg('hyp1f1', a);
  const bCx = toCxArg('hyp1f1', b);
  const zCx = toCxArg('hyp1f1', z);
  const r = hyp1f1Cx(aCx, bCx, zCx);
  if (typeof a === 'number' && typeof b === 'number' && typeof z === 'number') return r.re;
  return new Complex(r.re, r.im);
}

/**
 * Gauss's hypergeometric function `2F1(a, b; c; z)` with full complex analytic continuation
 * across `C` (branch cut `[1, +inf)` matching `mpmath.hyp2f1` and Mathematica `Hypergeometric2F1`).
 *
 * Returns a real `number` when all inputs are real and `2F1` is real (`z <= 1`, or terminating
 * polynomial); returns a `Complex` for `Complex` inputs or real `z > 1` on the branch cut.
 */
export function hyp2f1(a: number, b: number, c: number, z: number): number | Complex;
export function hyp2f1(
  a: ScalarOrComplex,
  b: ScalarOrComplex,
  c: ScalarOrComplex,
  z: ScalarOrComplex
): Complex;
export function hyp2f1(
  a: ScalarOrComplex,
  b: ScalarOrComplex,
  c: ScalarOrComplex,
  z: ScalarOrComplex
): ScalarOrComplex {
  const aCx = toCxArg('hyp2f1', a);
  const bCx = toCxArg('hyp2f1', b);
  const cCx = toCxArg('hyp2f1', c);
  const zCx = toCxArg('hyp2f1', z);
  const allReal =
    typeof a === 'number' &&
    typeof b === 'number' &&
    typeof c === 'number' &&
    typeof z === 'number';
  if (allReal && (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(c) || Number.isNaN(z))) {
    return NaN;
  }
  const r = hyp2f1Cx(aCx, bCx, cCx, zCx);
  if (allReal) {
    const isRealBranch =
      z <= 1 ||
      isNonPosInt(aCx, 1e-13) ||
      isNonPosInt(bCx, 1e-13) ||
      Math.abs(r.im) <= 1e-14 * Math.max(Math.abs(r.re), 1);
    if (isRealBranch) return r.re;
  }
  return new Complex(r.re, r.im);
}
