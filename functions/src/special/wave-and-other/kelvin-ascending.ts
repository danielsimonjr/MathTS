/**
 * Ascending series of the Kelvin functions `ber_ν`, `bei_ν`, `ker_ν`, `kei_ν` and their
 * derivatives for a small argument (DLMF 10.65).
 *
 * The functions are the real and the imaginary part of a rotated Bessel function. For a small `x`
 * one part can be far smaller than the other: `ber_2(x) ≈ x⁴/96` stands beside
 * `bei_2(x) ≈ −x²/8`, and `ker_2(x)` beside `kei_2(x) ≈ 2/x²`. A complex Bessel routine rounds
 * both parts against the larger one, so the small part keeps no digits. Here each term of the
 * series has the exact phase `cos(π t)`, `sin(π t)` of its own, so a phase of a quarter turn gives
 * an exact 0, and the derivative is taken term by term.
 *
 * @packageDocumentation
 */

import {
  lgammaScalar,
  RECIPROCAL_GAMMA_TAYLOR,
  rgammaScalar,
} from '@danielsimonjr/mathts-core/special';

/** 64-bit float (default for decimals) */
type f64 = number;

/** A pair of Kelvin functions: `re` is the `ber`/`ker` part and `im` is the `bei`/`kei` part. */
interface Pair {
  re: f64;
  im: f64;
}

/** Relative size at which a series stops. */
const SERIES_TOL = 1e-17;
/** Longest series; `x²/4` is at most 1 or at most the order, so 100 terms are ample. */
const SERIES_MAX_TERMS = 200;
/** Largest `x` of the series for a small order. */
const SERIES_MAX_X = 2;

/** Above this order the second sum of `kelvinKeSeries` is below 1e-40 of the first one. */
const SECOND_SUM_MAX_ORDER = 60;

/** True when the ascending series keeps full accuracy for the order `nu` at `x > 0`. */
export function usesKelvinSeries(nu: f64, x: f64): boolean {
  return x <= SERIES_MAX_X || x * x < 4 * Math.abs(nu);
}

/** `e^{iπ(whole + a + b)}` for exact doubles `a` and `b`: the nearest quarter turn is taken out. */
function phase(a: f64, b: f64): Pair {
  const quarters = Math.round(2 * (a + b));
  const rest = Math.PI * (a - quarters / 2 + b);
  const c = Math.cos(rest);
  const s = Math.sin(rest);
  switch (((quarters % 4) + 4) % 4) {
    case 0:
      return { re: c, im: s };
    case 1:
      return { re: -s, im: c };
    case 2:
      return { re: -c, im: -s };
    default:
      return { re: s, im: -c };
  }
}

/** `half^ν / Γ(ν+1)`, by logarithms when a factor is outside the range of the doubles. */
function powerOverGamma(nu: f64, half: f64): f64 {
  const direct = Math.pow(half, nu) * rgammaScalar(nu + 1);
  if (nu < 100 && direct !== 0 && Number.isFinite(direct)) return direct;
  return nu <= 0 ? direct : Math.exp(nu * Math.log(half) - lgammaScalar(nu + 1));
}

/**
 * `ber_ν(x) + i bei_ν(x)` or its derivative for `x > 0` (DLMF 10.65.1–10.65.2):
 *   Σ (x/2)^{ν+2k} e^{iπ(3ν/4 + k/2)} / (k! Γ(ν+k+1)).
 */
export function kelvinBeSeries(nu: f64, x: f64, derivative: boolean): Pair {
  const half = x / 2;
  const q = half * half;
  // A negative integer order has 1/Γ = 0 in its first terms, so the sum starts after them.
  let k = Number.isInteger(nu) && nu < 0 ? -nu : 0;
  // (x/2)^{ν+2k}/(k! Γ(ν+k+1)) at the first k; for a negative integer it is that of |ν|.
  let size = powerOverGamma(k > 0 ? -nu : nu, half);
  const turn = phase(nu / 2, nu / 4);
  const out: Pair = { re: 0, im: 0 };
  for (let n = 0; n < SERIES_MAX_TERMS; n++) {
    const term = derivative ? (size * (nu + 2 * k)) / x : size;
    // Multiply the phase of the order by i^k.
    const [re, im] = quarterTurn(turn, k);
    out.re += term * re;
    out.im += term * im;
    k++;
    size *= q / (k * (nu + k));
    if (n > 1 && Math.abs(size) * (2 * k + Math.abs(nu)) <= SERIES_TOL * smallerPart(out) * x) {
      break;
    }
    if (size === 0) break;
  }
  return out;
}

/** The size of the smaller part that is not 0; the series runs until that part has converged. */
function smallerPart(p: Pair): f64 {
  const a = Math.abs(p.re);
  const b = Math.abs(p.im);
  return a === 0 ? b : b === 0 ? a : Math.min(a, b);
}

/** `p · i^k`. */
function quarterTurn(p: Pair, k: f64): [f64, f64] {
  switch (((k % 4) + 4) % 4) {
    case 0:
      return [p.re, p.im];
    case 1:
      return [-p.im, p.re];
    case 2:
      return [-p.re, -p.im];
    default:
      return [p.im, -p.re];
  }
}

/** `(1/Γ(1+μ) − 1)/μ` for |μ| ≤ 1/2. */
function reciprocalGammaSlope(mu: f64): f64 {
  let sum = 0;
  for (let j = RECIPROCAL_GAMMA_TAYLOR.length - 1; j >= 1; j--) {
    sum = sum * mu + RECIPROCAL_GAMMA_TAYLOR[j];
  }
  return sum;
}

/** `sinh(z)/z` for a complex `z`. */
function sinhOverArgument(z: Pair): Pair {
  if (Math.hypot(z.re, z.im) < 0.1) {
    // Σ z^{2j}/(2j+1)!
    const re = z.re * z.re - z.im * z.im;
    const im = 2 * z.re * z.im;
    const sum: Pair = { re: 1, im: 0 };
    const term: Pair = { re: 1, im: 0 };
    for (let j = 1; j <= 7; j++) {
      const d = 2 * j * (2 * j + 1);
      const next = (term.re * re - term.im * im) / d;
      term.im = (term.re * im + term.im * re) / d;
      term.re = next;
      sum.re += term.re;
      sum.im += term.im;
    }
    return sum;
  }
  const re = Math.sinh(z.re) * Math.cos(z.im);
  const im = Math.cosh(z.re) * Math.sin(z.im);
  const d = z.re * z.re + z.im * z.im;
  return { re: (re * z.re + im * z.im) / d, im: (im * z.re - re * z.im) / d };
}

/** `½ Γ(a) (x/2)^{−a}`, by logarithms when a factor is outside the range of the doubles. */
function leadingSize(a: f64, half: f64): f64 {
  const direct = Math.pow(half, -a) / rgammaScalar(a);
  if (a < 100 && Number.isFinite(direct)) return direct / 2;
  return Math.exp(lgammaScalar(a) - a * Math.log(half)) / 2;
}

/**
 * The limit of `ker_ν(x) + i kei_ν(x)` or its derivative as `x` tends to 0+: each part has the
 * sign of its first term with a negative power of `x`. A leading term whose phase is a whole
 * quarter turn is missing in one part, so `ker_2(0) = 1/2` while `kei_2(0) = +∞`.
 */
export function kelvinKeAtZero(nu: f64, derivative: boolean): Pair {
  if (nu === 0) {
    return derivative ? { re: -Infinity, im: 0 } : { re: Infinity, im: -Math.PI / 4 };
  }
  const a = Math.abs(nu);
  const turn = phase(-nu / 2, -a / 4);
  const out: Pair = { re: 0, im: 0 };
  for (let k = 0; k < 2 && 2 * k <= a; k++) {
    const [re, im] = quarterTurn(turn, 3 * k);
    // The term is c · x^{2k−a} with c > 0 times the phase; for 2k = a it is the constant 1/a.
    const size = 2 * k < a ? (derivative ? -Infinity : Infinity) : derivative ? 0 : 1 / a;
    if (out.re === 0 && re !== 0) out.re = size * re;
    if (out.im === 0 && im !== 0) out.im = size * im;
  }
  return out;
}

/**
 * `ker_ν(x) + i kei_ν(x)` or its derivative for `x > 0`.
 *
 * With `a = |ν| = n + μ`, |μ| ≤ 1/2, and `z = x e^{iπ/4}`,
 *   K_a(z) = ½ Σ_{k<n} (−1)^k Γ(a−k)/k! (z/2)^{2k−a}
 *          + (−1)^n (πμ/sin πμ) Σ_k (z/2)^{n+2k} (U_k − V_k)/(2μ),
 *   U_k = (z/2)^{−μ}/((n+k)! Γ(k+1−μ)),   V_k = (z/2)^{μ}/(k! Γ(n+k+1+μ)).
 * The quotient is formed without the division of a small difference, so the limit μ = 0 is the
 * logarithmic series of an integer order (DLMF 10.65.3–10.65.4) and an order next to an integer
 * keeps its digits. The factor `e^{−iνπ/2}` goes into the phase of each term.
 */
export function kelvinKeSeries(nu: f64, x: f64, derivative: boolean): Pair {
  const a = Math.abs(nu);
  const n = Math.round(a);
  const mu = a - n;
  const half = x / 2;
  const q = half * half;
  const out: Pair = { re: 0, im: 0 };

  if (n > 0 && !(leadingSize(a, half) < Number.MAX_VALUE)) return kelvinKeAtZero(nu, derivative);
  if (n > 0) {
    let size = leadingSize(a, half);
    // The phase of (z/2)^{−a} e^{−iνπ/2} is −a/4 − ν/2 half turns.
    const turn = phase(-nu / 2, -a / 4);
    for (let k = 0; k < n; k++) {
      const term = derivative ? (size * (2 * k - a)) / x : size;
      // (−1)^k e^{iπk/2} = i^{3k}.
      const [re, im] = quarterTurn(turn, 3 * (k % 4));
      out.re += term * re;
      out.im += term * im;
      size *= q / ((k + 1) * (a - k - 1));
      // The first two terms can go to different parts, so both of them have to be in the sum.
      if (k > 0 && size < 1e-20 * smallerPart(out) * x) break;
    }
  }

  if (n > SECOND_SUM_MAX_ORDER) return out;

  // ln(z/2) = ln(x/2) + iπ/4.
  const log: Pair = { re: Math.log(half), im: Math.PI / 4 };
  const shift: Pair = { re: mu * log.re, im: mu * log.im };
  const grow = Math.exp(shift.re);
  const wave: Pair = { re: Math.cos(shift.im), im: Math.sin(shift.im) };
  const ratio = sinhOverArgument(shift);
  // (U − V)/(2μ) without the reciprocal gammas: −ln(z/2) sinh(s)/s, s = μ ln(z/2).
  const base: Pair = {
    re: -(log.re * ratio.re - log.im * ratio.im),
    im: -(log.re * ratio.im + log.im * ratio.re),
  };
  // k!/Γ(k+1−μ) = 1 + μ u and (n+k)!/Γ(n+k+1+μ) = 1 + μ v.
  let u = -reciprocalGammaSlope(-mu);
  let v = reciprocalGammaSlope(mu);
  for (let j = 1; j <= n; j++) v -= (1 + mu * v) / (j + mu);
  const sine = mu === 0 ? 1 : (Math.PI * mu) / Math.sin(Math.PI * mu);
  // (x/2)^n / n!
  let size = sine * (n % 2 === 0 ? 1 : -1);
  for (let j = 1; j <= n; j++) size *= half / j;
  // The phase of (z/2)^n e^{−iνπ/2}: n/4 − ν/2 half turns.
  const turn = phase(n / 4, -nu / 2);
  for (let k = 0; k < SERIES_MAX_TERMS && size !== 0; k++) {
    // d = base + ½(e^{−s} u − e^{s} v)
    const down = u / (2 * grow);
    const up = (v * grow) / 2;
    let re = base.re + (down - up) * wave.re;
    let im = base.im - (down + up) * wave.im;
    if (derivative) {
      // x·d′ = −½(e^{−s}(1 + μu) + e^{s}(1 + μv))
      const left = (1 + mu * u) / (2 * grow);
      const right = ((1 + mu * v) * grow) / 2;
      re = (re * (n + 2 * k) - (left + right) * wave.re) / x;
      im = (im * (n + 2 * k) + (left - right) * wave.im) / x;
    }
    const [c, s] = quarterTurn(turn, k);
    out.re += size * (re * c - im * s);
    out.im += size * (re * s + im * c);
    const j = k + 1;
    u += (1 + mu * u) / (j - mu);
    v -= (1 + mu * v) / (n + j + mu);
    size *= q / (j * (n + j));
    const bound = Math.abs(size) * (Math.hypot(re, im) + 1);
    if (k > 1 && bound <= SERIES_TOL * smallerPart(out)) break;
  }
  return out;
}
