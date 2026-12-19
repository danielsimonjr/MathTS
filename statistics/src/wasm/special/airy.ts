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
  // 5.0 keeps the golden points x = +/-5 on the (accurate) series side.
  const XBIG = 5.0;
  const AI0 = 0.35502805388781723926;
  const AI_PRIME0 = 0.25881940379280679841;
  if (x > XBIG) {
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
  if (x < -XBIG) {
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
  const x3 = x * x * x;
  let f = 1.0,
    g = x,
    fTerm = 1.0,
    gTerm = x;
  let factF = 1.0,
    factG = 1.0,
    prodF = 1.0,
    prodG = 1.0;
  for (let k = 1; k <= 30; k++) {
    factF *= (3 * k - 2) * (3 * k - 1) * (3 * k);
    factG *= (3 * k - 1) * (3 * k) * (3 * k + 1);
    prodF *= 3 * k - 2;
    prodG *= 3 * k - 1;
    fTerm *= x3;
    gTerm *= x3;
    const df = (fTerm * prodF) / factF,
      dg = (gTerm * prodG) / factG;
    f += df;
    g += dg;
    if (Math.abs(df) < Math.abs(f) * 1e-16 && Math.abs(dg) < Math.abs(g) * 1e-16) break;
  }
  if (combine === 0) {
    return AI0 * f - AI_PRIME0 * g;
  }
  return Math.sqrt(3.0) * (AI0 * f + AI_PRIME0 * g);
}

/** Airy function of the first kind Ai(x). */
export function airyAiScalar(x: f64): f64 {
  return airyScalar(x, -1, -1, 2.0, 0);
}

/** Airy function of the second kind Bi(x). */
export function airyBiScalar(x: f64): f64 {
  return airyScalar(x, 1, 1, 1.0, 1);
}
