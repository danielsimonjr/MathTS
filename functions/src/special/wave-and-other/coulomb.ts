/**
 * Coulomb wave functions `F_L(η, ρ)` and `G_L(η, ρ)` with their derivatives (DLMF chapter 33).
 *
 * Three methods share the half line `ρ > 0`:
 * - **Steed's method** at and above the turning point `ρ_tp = η + √(η² + L(L+1))` (Barnett 1982):
 *   the continued fractions CF1 for `F′/F` and CF2 for `(G′ + iF′)/(G + iF)`, joined by the
 *   Wronskian `F′G − FG′ = 1`.
 * - **Taylor steps inward** below it. There CF2 loses the part that belongs to `F`, because `F` is
 *   far smaller than `G`. `G` is the solution that grows toward the origin, so an integration from
 *   the turning point down to `ρ` is stable. Then `F = 1/(u G − G′)` with `u = F′/F` from CF1.
 * - **The asymptotic expansion** (DLMF 33.11) for a `ρ` that is large against `η²` and `L²`.
 *
 * @packageDocumentation
 */

import { cxLgamma } from '@danielsimonjr/mathts-core/special';
import { complexDivideParts, complexInverseParts } from '@danielsimonjr/mathts-core/internal';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma } from '../../wasm/special/scalars.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** A complex value as an explicit real/imaginary pair. */
interface Cx {
  re: f64;
  im: f64;
}

/** The four Coulomb radial functions at a point: F, F′, G, G′. */
export interface CoulombFG {
  /** Regular function F_L(η, ρ). */
  F: f64;
  /** Derivative F′_L(η, ρ) = dF/dρ. */
  Fp: f64;
  /** Irregular function G_L(η, ρ). */
  G: f64;
  /** Derivative G′_L(η, ρ) = dG/dρ. */
  Gp: f64;
}

/** A value of `F` or `G` and its derivative in ρ. */
interface Slope {
  value: f64;
  derivative: f64;
}

const NOT_A_VALUE: CoulombFG = { F: NaN, Fp: NaN, G: NaN, Gp: NaN };

/** Relative size at which a series stops. */
const SERIES_TOL = 1e-17;
/** Longest power series of F; a series that needs more terms has lost its digits already. */
const SERIES_MAX_TERMS = 2000;
/**
 * The power series of F is used while its largest term is at most this many times the sum: beyond
 * it, the cancellation costs more digits than the other methods lose.
 */
const SERIES_CANCELLATION = 4;
/** Relative convergence tolerance for the Lentz continued fractions. */
const CF_TOL = 1e-15;
/** Modified-Lentz floor (Numerical Recipes' FPMIN). */
const CF_TINY = 1e-30;
/**
 * Longest continued fraction. CF1 takes about ρ steps and the asymptotic expansion takes over from
 * CF1 at 3(η² + L(L+1)), so only an η or L above 1000 comes near it. The result is then NaN.
 */
const CF_MAX_ITERS = 5_000_000;
/** CF2 needs a number of steps that grows like 1/ρ, so Steed's method starts here at the lowest. */
const STEED_MIN_RHO = 2;
/** Lowest ρ of the asymptotic expansion: its smallest term is about exp(-2ρ). */
const ASYMPTOTIC_MIN_RHO = 60;

/** The logarithm of `C_L(η) ρ^{L+1}` with `C_L = 2^L e^{−πη/2} |Γ(L+1+iη)| / Γ(2L+2)`. */
function logSeriesPrefix(L: f64, eta: f64, rho: f64): f64 {
  const gamma = cxLgamma({ re: L + 1, im: eta }).re;
  return L * Math.LN2 - (Math.PI * eta) / 2 + gamma - _lgamma(2 * L + 2) + (L + 1) * Math.log(rho);
}

/**
 * `C_L(η) ρ^{L+1}` for the power series of F. An integer L takes the product
 * `C_0 ∏ √(l² + η²)/(l(2l+1))` with `C_0² = 2πη/(e^{2πη} − 1)` (DLMF 33.2.6), which has no
 * rounding error of a logarithm.
 */
function seriesPrefix(L: f64, eta: f64, rho: f64): f64 {
  if (!Number.isInteger(L) || L > 500) return Math.exp(logSeriesPrefix(L, eta, rho));
  const x = 2 * Math.PI * eta;
  // For a large x, e^{-x/2} can still be a double when e^x is not.
  const c0 = x === 0 ? 1 : x > 700 ? Math.sqrt(x) * Math.exp(-x / 2) : Math.sqrt(x / Math.expm1(x));
  let out = c0 * rho;
  for (let l = 1; l <= L; l++) out *= (rho * Math.hypot(l, eta)) / (l * (2 * l + 1));
  return out;
}

/**
 * F and F′ by the ascending series (DLMF 33.6.1–33.6.2), or `null` when the terms cancel:
 *   F = C_L ρ^{L+1} Σ A_k ρ^k, A_0 = 1, k(k + 2L + 1) A_k = 2η A_{k−1} − A_{k−2}.
 */
function ascendingSeries(L: f64, eta: f64, rho: f64): Slope | null {
  let before = 0;
  let term = 1;
  let sum = 1;
  let slope = L + 1;
  let largest = 1;
  let small = 0;
  for (let k = 1; k <= SERIES_MAX_TERMS; k++) {
    const next = (rho * (2 * eta * term - rho * before)) / (k * (k + 2 * L + 1));
    before = term;
    term = next;
    sum += term;
    slope += (L + 1 + k) * term;
    const size = Math.abs(term);
    if (size > largest) largest = size;
    // Every other term is 0 for η = 0, so two terms in a row have to be small.
    small = size * (L + 1 + k) <= SERIES_TOL * Math.abs(sum) ? small + 1 : 0;
    if (small === 2) {
      if (largest > SERIES_CANCELLATION * Math.abs(sum)) return null;
      const prefix = seriesPrefix(L, eta, rho);
      return { value: prefix * sum, derivative: (prefix * slope) / rho };
    }
  }
  return null;
}

/**
 * CF1 (DLMF 33.8.1): `u = F′_L/F_L` and the sign of F, or `null` when it did not converge.
 *   u = S_{L+1} − R²_{L+1}/(T_{L+1} − R²_{L+2}/(T_{L+2} − ⋯)),
 * with S_ℓ = ℓ/ρ + η/ℓ, R²_ℓ = 1 + η²/ℓ², T_ℓ = S_ℓ + S_{ℓ+1} (DLMF 33.4). Modified Lentz
 * algorithm. Each denominator has the sign of `F_{l+1}/F_l`, and F is positive for a large order,
 * so the product of the signs is the sign of `F_L`.
 */
function logDerivativeOfF(L: f64, eta: f64, rho: f64): { u: f64; sign: 1 | -1 } | null {
  const S = (l: f64): f64 => l / rho + eta / l;
  let f = S(L + 1) || CF_TINY;
  let C = f;
  let D = 0;
  let sign: 1 | -1 = 1;
  for (let n = 1; n <= CF_MAX_ITERS; n++) {
    const l = L + n;
    const ratio = eta / l;
    const an = -(1 + ratio * ratio);
    const bn = S(l) + S(l + 1);
    D = bn + an * D;
    if (Math.abs(D) < CF_TINY) D = CF_TINY;
    C = bn + an / C;
    if (Math.abs(C) < CF_TINY) C = CF_TINY;
    D = 1 / D;
    if (D < 0) sign = sign === 1 ? -1 : 1;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < CF_TOL) return { u: f, sign };
  }
  return null;
}

/**
 * CF2 (DLMF 33.8.2–33.8.3): the logarithmic derivative of `H⁺ = G + iF`, or `null` when it did
 * not converge,
 *   p + iq = (H⁺)′/H⁺ = c + (i/ρ) · ab/(d₁ + (a+1)(b+1)/(d₂ + ⋯)),
 * with a = 1 + L + iη, b = −L + iη, c = i(1 − η/ρ), dₖ = 2(ρ − η + k·i).
 */
function logDerivativeOfH(L: f64, eta: f64, rho: f64): Cx | null {
  const quotient: Cx = { re: 0, im: 0 };
  let fRe = CF_TINY;
  let fIm = 0;
  let cRe = CF_TINY;
  let cIm = 0;
  let dRe = 0;
  let dIm = 0;
  const bRe = 2 * (rho - eta);
  for (let n = 1; n <= CF_MAX_ITERS; n++) {
    const a = L + n;
    const b = n - 1 - L;
    const aRe = a * b - eta * eta;
    const aIm = eta * (a + b);
    const bIm = 2 * n;
    // D = 1/(b + a·D)
    let re = bRe + (aRe * dRe - aIm * dIm);
    let im = bIm + (aRe * dIm + aIm * dRe);
    if (Math.hypot(re, im) < CF_TINY) {
      re = CF_TINY;
      im = 0;
    }
    complexInverseParts(re, im, quotient);
    dRe = quotient.re;
    dIm = quotient.im;
    // C = b + a/C
    complexDivideParts(aRe, aIm, cRe, cIm, quotient);
    cRe = bRe + quotient.re;
    cIm = bIm + quotient.im;
    if (Math.hypot(cRe, cIm) < CF_TINY) {
      cRe = CF_TINY;
      cIm = 0;
    }
    const stepRe = cRe * dRe - cIm * dIm;
    const stepIm = cRe * dIm + cIm * dRe;
    re = fRe * stepRe - fIm * stepIm;
    fIm = fRe * stepIm + fIm * stepRe;
    fRe = re;
    if (Math.hypot(stepRe - 1, stepIm) < CF_TOL) {
      return { re: -fIm / rho, im: 1 - eta / rho + fRe / rho };
    }
  }
  return null;
}

/**
 * Steed's method for ρ at or above the turning point (DLMF 33.8.4–33.8.5):
 *   F  = ± ((u−p)²/q + q)^{−1/2},   F′ = u·F,
 *   G  = (u−p)·F/q,                 G′ = (u·p − p² − q²)·F/q.
 */
function steed(L: f64, eta: f64, rho: f64): CoulombFG {
  const cf1 = logDerivativeOfF(L, eta, rho);
  const cf2 = logDerivativeOfH(L, eta, rho);
  if (cf1 === null || cf2 === null) return NOT_A_VALUE;
  const { u, sign } = cf1;
  const { re: p, im: q } = cf2;
  const gamma = (u - p) / q;
  const F = sign / Math.sqrt(q * (gamma * gamma + 1));
  return { F, Fp: u * F, G: gamma * F, Gp: (p * gamma - q) * F };
}

/** Longest Taylor series of one inward step. */
const STEP_MAX_TERMS = 200;
/** G is carried inward times this factor, so that G stays exact when only G′ is above the doubles. */
const INWARD_SCALE = 1e-100;

/**
 * Carry `G` and `G′` from `start` inward to `rho` by Taylor steps of
 *   ρ² G″ = (2ηρ + L(L+1) − ρ²) G.
 * With ρ = r(1 + s) and G = Σ a_k s^k, the coefficients follow from
 *   (k+2)(k+1) a_{k+2} = A a_k + B a_{k−1} − r² a_{k−2} − 2(k+1)k a_{k+1} − k(k−1) a_k,
 * where A = 2ηr + L(L+1) − r² and B = 2ηr − 2r². The singular point is at s = −1.
 */
function irregularInward(L: f64, eta: f64, start: f64, from: Slope, rho: f64): Slope {
  const centrifugal = L * (L + 1);
  let r = start;
  let value = from.value * INWARD_SCALE;
  let derivative = from.derivative * INWARD_SCALE;
  while (r > rho && Number.isFinite(value) && Number.isFinite(derivative)) {
    const r2 = r * r;
    const A = 2 * eta * r + centrifugal - r2;
    const B = 2 * eta * r - 2 * r2;
    // At most a half of the radius, and about 3 e-folds or radians of the solution.
    const scale = Math.max(Math.sqrt(Math.abs(A)), Math.pow(r, 2 / 3));
    const width = Math.min(0.5, 3 / (1 + scale), (r - rho) / r);
    let a0 = 0;
    let a1 = 0;
    let a2 = value;
    let a3 = r * derivative;
    let sum = a2 - a3 * width;
    let slope = a3;
    let power = -width;
    for (let k = 0; k < STEP_MAX_TERMS; k++) {
      const next =
        ((A - k * (k - 1)) * a2 + B * a1 - r2 * a0 - 2 * (k + 1) * k * a3) / ((k + 2) * (k + 1));
      const slopeTerm = (k + 2) * next * power;
      power *= -width;
      const term = next * power;
      sum += term;
      slope += slopeTerm;
      a0 = a1;
      a1 = a2;
      a2 = a3;
      a3 = next;
      if (
        k > 3 &&
        Math.abs(slopeTerm) <= SERIES_TOL * Math.abs(slope) &&
        Math.abs(term) <= SERIES_TOL * Math.abs(sum)
      ) {
        break;
      }
    }
    value = sum;
    derivative = slope / r;
    // The last step ends on `rho` itself, not on a rounded product.
    const next = r * (1 - width);
    r = next <= rho || width === (r - rho) / r ? rho : next;
  }
  if (r > rho) return { value: Infinity, derivative: -Infinity };
  return { value: value / INWARD_SCALE, derivative: derivative / INWARD_SCALE };
}

/** The four functions below the turning point: G inward from `start`, then F from CF1. */
function belowTurningPoint(L: f64, eta: f64, start: f64, rho: f64): CoulombFG {
  const edge = steed(L, eta, start);
  const cf1 = logDerivativeOfF(L, eta, rho);
  if (cf1 === null || Number.isNaN(edge.G)) return NOT_A_VALUE;
  const { value: G, derivative: Gp } = irregularInward(
    L,
    eta,
    start,
    { value: edge.G, derivative: edge.Gp },
    rho
  );
  if (!Number.isFinite(G) || !Number.isFinite(Gp)) {
    // G or its derivative is above the largest double. F is about 1/G there: the series can still
    // give it as a subnormal number, and its terms have one sign so far inside the barrier.
    const series = ascendingSeries(L, eta, rho);
    return { F: series?.value ?? 0, Fp: series?.derivative ?? 0, G, Gp: -Infinity };
  }
  const F = 1 / (cf1.u * G - Gp);
  return { F, Fp: cf1.u * F, G, Gp };
}

/**
 * The asymptotic expansion for a large ρ (DLMF 33.11.2–33.11.7) with the phase
 *   θ = ρ − η ln(2ρ) − Lπ/2 + arg Γ(L+1+iη).
 * The sums end at the smallest term.
 */
function asymptotic(L: f64, eta: f64, rho: f64): CoulombFG {
  const theta =
    rho - eta * Math.log(2 * rho) - ((L % 4) * Math.PI) / 2 + cxLgamma({ re: L + 1, im: eta }).im;
  let f = 1;
  let g = 0;
  let fHat = 0;
  let gHat = 1 - eta / rho;
  let [sumF, sumG, sumFHat, sumGHat] = [f, g, fHat, gHat];
  const a = L * (L + 1) + eta * eta;
  let size = Infinity;
  for (let k = 0; k < 400; k++) {
    const down = (2 * k + 2) * rho;
    const lambda = ((2 * k + 1) * eta) / down;
    const mu = (a - k * (k + 1)) / down;
    const nextF = lambda * f - mu * g;
    const nextG = lambda * g + mu * f;
    const nextFHat = lambda * fHat - mu * gHat - nextF / rho;
    const nextGHat = lambda * gHat + mu * fHat - nextG / rho;
    [f, g, fHat, gHat] = [nextF, nextG, nextFHat, nextGHat];
    const next = Math.hypot(f, g);
    if (k > Math.abs(eta) + L && next > size) break;
    size = next;
    sumF += f;
    sumG += g;
    sumFHat += fHat;
    sumGHat += gHat;
    if (Math.hypot(f, g, fHat, gHat) < SERIES_TOL) break;
  }
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  return {
    F: sumG * c + sumF * s,
    Fp: sumGHat * c + sumFHat * s,
    G: sumF * c - sumG * s,
    Gp: sumFHat * c - sumGHat * s,
  };
}

/** The four functions for finite arguments with ρ > 0 and L ≥ 0. */
function coulombAll(L: f64, eta: f64, rho: f64): CoulombFG {
  if (Number.isNaN(L) || Number.isNaN(eta) || Number.isNaN(rho)) return NOT_A_VALUE;
  if (!Number.isFinite(L) || !Number.isFinite(eta) || !Number.isFinite(rho)) return NOT_A_VALUE;
  const centrifugal = L * (L + 1);
  if (rho >= Math.max(ASYMPTOTIC_MIN_RHO, 3 * (eta * eta + centrifugal))) {
    return asymptotic(L, eta, rho);
  }
  const root = Math.hypot(eta, Math.sqrt(centrifugal));
  const turning = eta >= 0 ? eta + root : centrifugal / (root - eta);
  const start = Math.max(turning, STEED_MIN_RHO);
  return rho >= start ? steed(L, eta, rho) : belowTurningPoint(L, eta, start, rho);
}

function requireNumbers(L: f64, eta: f64, rho: f64): void {
  if (typeof L !== 'number' || typeof eta !== 'number' || typeof rho !== 'number') {
    throw new TypeError('Coulomb wave functions: expected three numeric scalars');
  }
}

function coulombChecked(L: f64, eta: f64, rho: f64): CoulombFG {
  requireNumbers(L, eta, rho);
  if (rho <= 0) {
    throw prefixedDomainError('coulombG', 'rho must be > 0 (G is singular at the origin)');
  }
  if (L < 0) {
    throw prefixedDomainError('coulombG', 'L must be >= 0');
  }
  return coulombAll(L, eta, rho);
}

/**
 * Regular Coulomb wave function F_L(η, ρ): the solution of
 *   w″ + (1 − 2η/ρ − L(L+1)/ρ²) w = 0
 * that is 0 at the origin, with the normalization of DLMF 33.2.3.
 *
 * The ascending series (DLMF 33.6.1) gives the value while its terms do not cancel; every other
 * point takes the methods of {@link coulombFG}. The relative error against `mpmath.coulombf` is
 * below 1e-12 for L ≤ 20, |η| ≤ 20 and ρ ≤ 100, except next to a zero of F, where the error is
 * below 1e-12 of √(F² + G²).
 *
 * Special case: F_0(0, ρ) = sin ρ.
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho >= 0`)
 * @returns F_L(η, ρ)
 * @throws DomainError if `rho < 0` or `L < 0`
 *
 * @example
 * coulombF(0, 0, 1)   // ~0.8414709848 (= sin 1)
 * coulombF(3, 5, 0.5) // ~2.4254e-8, far below the turning point
 */
export function coulombF(L: f64, eta: f64, rho: f64): f64 {
  requireNumbers(L, eta, rho);
  if (rho < 0) {
    throw prefixedDomainError('coulombF', 'rho must be >= 0');
  }
  if (L < 0) {
    throw prefixedDomainError('coulombF', 'L must be >= 0');
  }
  if (Number.isNaN(L) || Number.isNaN(eta) || Number.isNaN(rho)) return NaN;
  if (rho === 0) return 0;
  if (rho < ASYMPTOTIC_MIN_RHO) {
    const series = ascendingSeries(L, eta, rho);
    if (series !== null && Number.isFinite(series.value)) return series.value;
  }
  return coulombAll(L, eta, rho).F;
}

/**
 * Irregular Coulomb wave function G_L(η, ρ), the second solution of the Coulomb radial equation,
 * with the Wronskian F′G − FG′ = 1 (DLMF 33.2.13). See {@link coulombFG} for the method and the
 * accuracy.
 *
 * Special case: G_0(0, ρ) = cos ρ.
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho > 0`)
 * @returns G_L(η, ρ); `Infinity` when the value is above the largest double
 * @throws DomainError if `rho <= 0` or `L < 0`
 *
 * @example
 * coulombG(0, 0, 1) // ~0.5403023059 (= cos 1)
 */
export function coulombG(L: f64, eta: f64, rho: f64): f64 {
  return coulombChecked(L, eta, rho).G;
}

/**
 * Both Coulomb wave functions and their derivatives at a point, returned together:
 * `{ F, Fp, G, Gp }` = {F_L, F′_L, G_L, G′_L}(η, ρ).
 *
 * At and above the turning point ρ_tp = η + √(η² + L(L+1)), Steed's continued fractions give the
 * four values (Barnett 1982, DLMF 33.8). Below it, G is integrated inward from the turning point
 * and F follows from the continued fraction for F′/F and the Wronskian F′G − FG′ = 1, so the
 * values keep their digits far inside the barrier: `coulombFG(3, 5, 0.5).F` is 2.4254e-8. A ρ that
 * is large against η² and L² takes the asymptotic expansion (DLMF 33.11).
 *
 * The relative error against mpmath is below 1e-12 for L ≤ 20, |η| ≤ 20 and 1e-6 ≤ ρ ≤ 100, except
 * next to a zero, where it is below 1e-12 of √(F² + G²).
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho > 0`)
 * @returns `{ F, Fp, G, Gp }`
 * @throws DomainError if `rho <= 0` or `L < 0`
 *
 * @example
 * coulombFG(0, 0, 1) // { F: sin 1, Fp: cos 1, G: cos 1, Gp: -sin 1 }
 */
export function coulombFG(L: f64, eta: f64, rho: f64): CoulombFG {
  return coulombChecked(L, eta, rho);
}
