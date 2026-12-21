/**
 * Hypergeometric functions.
 *
 * Implements the generalized hypergeometric series pFq via the ascending
 * Pochhammer-ratio method: each term is generated from the previous one by
 * multiplying by the ratio of rising factorials,
 *
 *   term_{n+1} / term_n = ( prod_i (a_i + n) / prod_j (b_j + n) ) * z / (n + 1)
 *
 * accumulating until the term becomes negligible relative to the running sum
 * (|term| < 1e-16 * |sum|) or a hard iteration cap is hit. This incremental
 * form avoids recomputing factorials/Pochhammer symbols from scratch at each
 * order and is numerically well-behaved for the convergent regimes documented
 * per function below.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';

/** Hard cap on the number of series terms accumulated. */
const MAX_TERMS = 500;

/** Relative convergence tolerance: stop once |term| < RELTOL * |sum|. */
const RELTOL = 1e-16;

/**
 * Generalized hypergeometric function pFq(a; b; z), computed via the
 * ascending Pochhammer-ratio series:
 *
 *   pFq(a_1..a_p; b_1..b_q; z) = sum_{n=0}^inf
 *     ( prod_i (a_i)_n / prod_j (b_j)_n ) * z^n / n!
 *
 * This is the generic engine that hyp0f1/hyp1f1/hyp2f1 delegate to. No
 * convergence-region check is performed here (that is the caller's
 * responsibility, see hyp2f1's |z| < 1 guard) — the series is simply summed
 * until it converges to machine precision or MAX_TERMS is reached.
 *
 * @param a - Upper (numerator) parameters
 * @param b - Lower (denominator) parameters
 * @param z - Argument
 * @returns pFq(a; b; z)
 */
export const pFq = /* @__PURE__ */ mathTyped('pFq', {
  'any, any, number': (a: ScientificVector, b: ScientificVector, z: number) =>
    hypergeometricSeries(vectorCoordinates('pFq', a), vectorCoordinates('pFq', b), z),
}) as (a: ScientificVector, b: ScientificVector, z: number) => number;

function hypergeometricSeries(a: number[], b: number[], z: number): number {
  let sum = 1;
  let term = 1;

  for (let n = 0; n < MAX_TERMS; n++) {
    let ratio = z / (n + 1);
    for (const ai of a) ratio *= ai + n;
    for (const bj of b) ratio /= bj + n;

    term *= ratio;
    sum += term;

    if (Math.abs(term) < RELTOL * Math.abs(sum)) break;
  }

  return sum;
}

/**
 * Confluent hypergeometric limit function 0F1(; b; z):
 *
 *   hyp0f1(b, z) = sum_{n=0}^inf z^n / ((b)_n n!)
 *
 * Entire in z (converges for all finite z, real or otherwise real-valued
 * here); related to the Bessel functions.
 *
 * @param b - Parameter
 * @param z - Argument
 * @returns 0F1(; b; z)
 *
 * @example
 * hyp0f1(2, 0.5) // ~1.2717234563
 */
export function hyp0f1(b: number, z: number): number {
  return hypergeometricSeries([], [b], z);
}

/**
 * Kummer's confluent hypergeometric function 1F1(a; b; z) (Kummer's M):
 *
 *   hyp1f1(a, b, z) = sum_{n=0}^inf ( (a)_n / (b)_n ) * z^n / n!
 *
 * Entire in z. The direct ascending series targets moderate |z| — for large
 * |z| the series requires many terms and loses accuracy to cancellation
 * (particularly when a and b have opposite signs); an asymptotic expansion
 * would be needed for large |z| but is not implemented here.
 *
 * @param a - Numerator parameter
 * @param b - Denominator parameter
 * @param z - Argument
 * @returns 1F1(a; b; z)
 *
 * @example
 * hyp1f1(1, 2, 0.5) // ~1.2974425414
 */
export function hyp1f1(a: number, b: number, z: number): number {
  return hypergeometricSeries([a], [b], z);
}

import { lgammaScalar } from '../../wasm/special/log-gamma-dd.js';

/** True when `v` is zero or a negative integer, where 1/Gamma(v) is zero. */
function isNonPositiveInteger(v: number): boolean {
  return Number.isInteger(v) && v <= 0;
}

/** Sign of Gamma(v) for real v that is not a pole. */
function gammaSign(v: number): number {
  if (v > 0) return 1;
  // Gamma is negative on (-1, 0), positive on (-2, -1), and so on.
  return Math.ceil(-v) % 2 === 0 ? 1 : -1;
}

/** Product of Gamma(numerator) / Gamma(denominator) with signs, via log|Gamma|. */
function gammaRatioSigned(num: number[], den: number[]): number {
  let logAbs = 0;
  let sign = 1;
  for (const v of num) {
    logAbs += lgammaScalar(v);
    sign *= gammaSign(v);
  }
  for (const v of den) {
    logAbs -= lgammaScalar(v);
    sign *= gammaSign(v);
  }
  return sign * Math.exp(logAbs);
}

/**
 * Connection formula for 2F1 near z = 1 when m = c - a - b is an integer (DLMF 15.8.10 for
 * m = 0; the general integer case follows by the recurrence in m). Uses the limiting
 * logarithmic form, summed as a finite polynomial in (1 - z) plus a series in (1 - z).
 */
function hyp2f1IntegerDifference(a: number, b: number, c: number, z: number): number {
  // Choose the ordering so that m = c - a - b >= 0 by the identity
  // 2F1(a,b;c;z) = (1-z)^(c-a-b) 2F1(c-a, c-b; c; z).
  let m = c - a - b;
  let aa = a;
  let bb = b;
  let prefactor = 1;
  if (m < 0) {
    aa = c - a;
    bb = c - b;
    prefactor = Math.pow(1 - z, m);
    m = -m;
  }
  const mi = Math.round(m);
  const w = 1 - z;
  // Finite sum: sum_{n=0}^{m-1} (aa)_n (bb)_n / (n! (1-m)_n) w^n  times Gamma(c) Gamma(m) / (Gamma(aa+m) Gamma(bb+m))
  let finite = 0;
  if (mi > 0) {
    let term = 1;
    finite = 1;
    for (let n = 0; n < mi - 1; n++) {
      term *= ((aa + n) * (bb + n) * w) / ((n + 1) * (1 - mi + n));
      finite += term;
    }
    finite *= gammaRatioSigned([c, mi], [aa + mi, bb + mi]);
  }
  // Logarithmic series:
  // (Gamma(c) (-1)^(m+1) / (Gamma(aa) Gamma(bb) m!)) * sum_{n=0}^inf (aa+m)_n (bb+m)_n / (n! (n+m)!) w^(n+m)
  //   * (psi(n+1) + psi(n+m+1) - psi(aa+m+n) - psi(bb+m+n) - log(w))
  let series = 0;
  let pochA = 1;
  let pochB = 1;
  let factN = 1;
  let factNM = factorialSmall(mi);
  let wn = Math.pow(w, mi);
  for (let n = 0; n < 5000; n++) {
    const coef = (pochA * pochB) / (factN * factNM);
    const psiTerm =
      digammaReal(n + 1) +
      digammaReal(n + mi + 1) -
      digammaReal(aa + mi + n) -
      digammaReal(bb + mi + n) -
      Math.log(w);
    const add = coef * wn * psiTerm;
    series += add;
    if (n > 2 && Math.abs(add) <= 1e-18 * Math.abs(series)) break;
    pochA *= aa + mi + n;
    pochB *= bb + mi + n;
    factN *= n + 1;
    factNM *= n + mi + 1;
    wn *= w;
  }
  const lead =
    (gammaRatioSigned([c], [aa, bb]) * ((mi + 1) % 2 === 0 ? -1 : 1)) / factorialSmall(mi);
  return prefactor * (finite + lead * series);
}

function factorialSmall(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
}

/** Digamma for real x via recurrence to x >= 10 and the asymptotic series. */
function digammaReal(x: number): number {
  if (x <= 0 && Number.isInteger(x)) return NaN;
  let result = 0;
  let v = x;
  if (v < 0) {
    // reflection: psi(1-x) - psi(x) = pi cot(pi x)
    return digammaReal(1 - v) - Math.PI / Math.tan(Math.PI * v);
  }
  while (v < 10) {
    result -= 1 / v;
    v += 1;
  }
  const inv = 1 / v;
  const inv2 = inv * inv;
  result +=
    Math.log(v) -
    0.5 * inv -
    inv2 *
      (1 / 12 -
        inv2 *
          (1 / 120 -
            inv2 *
              (1 / 252 -
                inv2 * (1 / 240 - inv2 * (1 / 132 - inv2 * (691 / 32760 - inv2 * (1 / 12)))))));
  return result;
}

/**
 * Gauss's hypergeometric function 2F1(a, b; c; z):
 *
 *   hyp2f1(a, b, c, z) = sum_{n=0}^inf ( (a)_n (b)_n / (c)_n ) * z^n / n!
 *
 * The ascending series converges for |z| < 1, but slowly when z is close to 1 (the
 * 500-term cap left hyp2f1(1.5, 2.5, 4, 0.99) off by 3.9e-4) and with heavy
 * cancellation when z is close to -1 and a + b > c. The argument is mapped to a
 * region of fast convergence first (#1596 BUG-25):
 *
 *   - z < -0.5: Pfaff's transformation 2F1(a,b;c;z) = (1-z)^-a 2F1(a, c-b; c; z/(z-1))
 *     (or the symmetric form in b), choosing the form whose upper parameters are smaller.
 *   - z > 0.5 and c - a - b not an integer: the z -> 1 - z connection formula (DLMF 15.8.4).
 *   - z > 0.5 and c - a - b an integer: the logarithmic connection formula.
 *   - |z| >= 1 throws, as before.
 *
 * @param a - First numerator parameter
 * @param b - Second numerator parameter
 * @param c - Denominator parameter
 * @param z - Argument, must satisfy |z| < 1
 * @returns 2F1(a, b; c; z)
 * @throws Error if |z| >= 1
 *
 * @example
 * hyp2f1(1, 2, 3, 0.5) // ~1.5451774445
 */
export function hyp2f1(a: number, b: number, c: number, z: number): number {
  if (!(Math.abs(z) < 1)) {
    throw new Error('hyp2f1: |z| must be < 1 (analytic continuation not yet implemented)');
  }
  if (z < -0.5) {
    const useB = Math.abs(b) + Math.abs(c - a) < Math.abs(a) + Math.abs(c - b);
    const lead = useB ? b : a;
    const other = useB ? c - a : c - b;
    return Math.pow(1 - z, -lead) * hypergeometricSeries([lead, other], [c], z / (z - 1));
  }
  if (
    z > 0.5 &&
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Number.isFinite(c) &&
    !isNonPositiveInteger(c)
  ) {
    const w = 1 - z;
    const d = c - a - b;
    if (!Number.isInteger(d)) {
      let t1 = 0;
      if (!(isNonPositiveInteger(c - a) || isNonPositiveInteger(c - b))) {
        t1 =
          gammaRatioSigned([c, d], [c - a, c - b]) *
          hypergeometricSeries([a, b], [a + b - c + 1], w);
      }
      let t2 = 0;
      if (!(isNonPositiveInteger(a) || isNonPositiveInteger(b))) {
        t2 =
          gammaRatioSigned([c, -d], [a, b]) *
          Math.pow(w, d) *
          hypergeometricSeries([c - a, c - b], [d + 1], w);
      }
      const result = t1 + t2;
      if (Number.isFinite(result)) return result;
    } else if (!(isNonPositiveInteger(a) || isNonPositiveInteger(b)) || d < 0) {
      const result = hyp2f1IntegerDifference(a, b, c, z);
      if (Number.isFinite(result)) return result;
    }
  }
  return hypergeometricSeries([a, b], [c], z);
}
