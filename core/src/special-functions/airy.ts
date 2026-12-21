/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Airy Functions Ai(x) / Bi(x)
//
// |x| <= 5: power series (DLMF §9.2.2).  x > 5: decaying asymptotic
// (DLMF §9.7.3).  x < -5: oscillatory asymptotic (DLMF §9.7.5).
// =============================================================================

/**
 * Airy asymptotic coefficients u_k (DLMF 9.7.2):
 *   u_0 = 1, u_k = u_{k-1} (6k-5)(6k-3)(6k-1) / ((2k-1) · 216 · k).
 * A function (not a module const) so it stays self-contained when serialized
 * into a worker kernel.
 */
export function airyUCoeffs(): number[] {
  const u = [1];
  for (let k = 1; k <= 12; k++) {
    u.push((u[k - 1] * ((6 * k - 5) * (6 * k - 3) * (6 * k - 1))) / ((2 * k - 1) * 216 * k));
  }
  return u;
}

/**
 * Evaluate the two alternating asymptotic sums used by Ai(-z)/Bi(-z):
 *   P(ζ) = Σ_k (-1)^k u_{2k}   / ζ^{2k}      (even-index coefficients)
 *   Q(ζ) = Σ_k (-1)^k u_{2k+1} / ζ^{2k+1}    (odd-index coefficients)
 * Both series are divergent — each is summed only to its smallest term.
 */
export function airyAsymPQ(zeta: f64): { p: f64; q: f64 } {
  let p = 0,
    q = 0;
  let pTerm = Infinity,
    qTerm = Infinity;
  const U = airyUCoeffs();
  const half = Math.floor((U.length - 1) / 2);
  for (let k = 0; k <= half; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const pt = (sign * U[2 * k]) / Math.pow(zeta, 2 * k);
    if (Math.abs(pt) > Math.abs(pTerm)) break;
    p += pt;
    pTerm = pt;
  }
  for (let k = 0; k <= half - 1; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const qt = (sign * U[2 * k + 1]) / Math.pow(zeta, 2 * k + 1);
    if (Math.abs(qt) > Math.abs(qTerm)) break;
    q += qt;
    qTerm = qt;
  }
  return { p, q };
}

/**
 * Evaluate Ai(x) (`combine === 0`) or Bi(x) (`combine === 1`).
 *
 * Numeric settings only — no per-call object or closure — so a `kernelSource`
 * worker kernel stays allocation-free and self-contained (function declarations
 * cannot close over a module-level kind object). Closed-form combines stay the
 * historical expressions (not rewritten as `a + (-1)*b`) so the values stay
 * bit-identical to the pre-merge scalars.
 *
 * @param signStep - running-sign multiplier in the positive u_k sum (Ai −1, Bi +1)
 * @param expSign - exponent sign on ζ (Ai −1, Bi +1)
 * @param denomScale - √π denominator scale (Ai 2, Bi 1)
 * @param combine - 0 = Ai closed forms, 1 = Bi closed forms
 */
export function airyScalar(
  x: f64,
  signStep: number,
  expSign: number,
  denomScale: number,
  combine: number
): f64 {
  // ---------------------------------------------------------------------------
  // Double-double arithmetic for the Airy power series (#1596 BUG-26).
  //
  // For x near 5 the two series of Ai(x) = Ai(0) f(x) - Ai'(0) g(x) are about
  // 1.7e6 times larger than their difference, so double precision lost ~6 digits
  // (relative error 6e-10 at x = 5). Each value is a pair [hi, lo] of doubles.
  // ---------------------------------------------------------------------------

  /** Exact sum of two doubles: [s, e] with s + e = a + b. */
  function ddTwoSum(a: f64, b: f64): [f64, f64] {
    const s = a + b;
    const bb = s - a;
    return [s, a - (s - bb) + (b - bb)];
  }

  /** Exact sum when |a| >= |b|. */
  function ddQuickTwoSum(a: f64, b: f64): [f64, f64] {
    const s = a + b;
    return [s, b - (s - a)];
  }

  /** Exact product of two doubles (Dekker splitting). */
  function ddTwoProd(a: f64, b: f64): [f64, f64] {
    const p = a * b;
    const split = 134217729;
    const ca = split * a;
    const ah = ca - (ca - a);
    const al = a - ah;
    const cb = split * b;
    const bh = cb - (cb - b);
    const bl = b - bh;
    return [p, ah * bh - p + ah * bl + al * bh + al * bl];
  }

  function ddAdd(a: [f64, f64], b: [f64, f64]): [f64, f64] {
    const [s, e] = ddTwoSum(a[0], b[0]);
    const [t, f] = ddTwoSum(a[1], b[1]);
    const [u, g] = ddQuickTwoSum(s, e + t);
    return ddQuickTwoSum(u, g + f);
  }

  function ddMul(a: [f64, f64], b: [f64, f64]): [f64, f64] {
    const [p, e] = ddTwoProd(a[0], b[0]);
    return ddQuickTwoSum(p, e + a[0] * b[1] + a[1] * b[0]);
  }

  function ddDivDouble(a: [f64, f64], b: f64): [f64, f64] {
    const q1 = a[0] / b;
    const [p, e] = ddTwoProd(q1, b);
    const [r, f] = ddTwoSum(a[0], -p);
    const q2 = (r + (f + (a[1] - e))) / b;
    return ddQuickTwoSum(q1, q2);
  }

  /**
   * Ai(x) (combine 0) or Bi(x) (combine 1) from the power series in double-double
   * precision, for |x| <= 10.
   */
  function airySeriesDoubleDouble(x: f64, combine: number): f64 {
    // x^3 in double-double: the rounded double x*x*x is off by up to half an ulp, and
    // that error grows with the term index and is magnified by the cancellation.
    const x3 = ddMul(ddTwoProd(x, x), [x, 0]);
    let f: [f64, f64] = [1, 0];
    let g: [f64, f64] = [x, 0];
    let termF: [f64, f64] = [1, 0];
    let termG: [f64, f64] = [x, 0];
    for (let k = 1; k <= 300; k++) {
      termF = ddDivDouble(ddMul(termF, x3), (3 * k - 1) * (3 * k));
      termG = ddDivDouble(ddMul(termG, x3), 3 * k * (3 * k + 1));
      f = ddAdd(f, termF);
      g = ddAdd(g, termG);
      if (
        Math.abs(termF[0]) < Math.abs(f[0]) * 1e-33 &&
        Math.abs(termG[0]) < Math.abs(g[0]) * 1e-33
      ) {
        break;
      }
    }
    // Ai(0) and -Ai'(0), each split into a double and its rounding remainder.
    const ai0: [f64, f64] = [0.3550280538878172, 2.05233632436212e-17];
    const aiPrime0: [f64, f64] = [0.2588194037928068, -2.522243111610832e-17];
    const first = ddMul(ai0, f);
    const second = ddMul(aiPrime0, g);
    if (combine === 0) {
      const r = ddAdd(first, [-second[0], -second[1]]);
      return r[0] + r[1];
    }
    const sqrt3: [f64, f64] = [1.7320508075688772, 1.0035084221806903e-16];
    const r = ddMul(sqrt3, ddAdd(first, second));
    return r[0] + r[1];
  }

  // 5.0 keeps the golden points x = +/-5 on the (accurate) series side.
  if (Math.abs(x) <= 10) return airySeriesDoubleDouble(x, combine);
  if (x > 0) {
    const xp = Math.pow(x, 0.25);
    const zeta = (2.0 / 3.0) * x * Math.sqrt(x);
    let p = 0.0,
      zk = 1.0,
      sign = 1.0,
      prevMag = Infinity;
    for (const uk of airyUCoeffs()) {
      const t = uk / zk;
      if (Math.abs(t) > prevMag) break;
      prevMag = Math.abs(t);
      p += sign * t;
      zk *= zeta;
      sign *= signStep;
    }
    return (Math.exp(expSign * zeta) * p) / (denomScale * Math.sqrt(Math.PI) * xp);
  }
  if (x < 0) {
    const ax = Math.abs(x);
    const axp = Math.pow(ax, 0.25);
    const zeta = (2.0 / 3.0) * ax * Math.sqrt(ax);
    const theta = zeta - Math.PI / 4.0;
    const { p, q } = airyAsymPQ(zeta);
    const num =
      combine === 0
        ? Math.cos(theta) * p + Math.sin(theta) * q
        : -Math.sin(theta) * p + Math.cos(theta) * q;
    return num / (Math.sqrt(Math.PI) * axp);
  }
  return NaN;
}

/** Airy function of the first kind Ai(x). */
export function airyAiScalar(x: f64): f64 {
  return airyScalar(x, -1, -1, 2.0, 0);
}

/** Airy function of the second kind Bi(x). */
export function airyBiScalar(x: f64): f64 {
  return airyScalar(x, 1, 1, 1.0, 1);
}
