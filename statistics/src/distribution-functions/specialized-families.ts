/**
 * Closed-form and quadrature-backed distribution functions (gap-analysis
 * 2026-11-04, Batch A): Owen's T, skew-normal, truncated normal, inverse gamma,
 * GEV, Skellam, Zipf, Nakagami and Rice.
 */
import { normalPDF as _normalPDF, normalCDF as _normalCDF } from '../api-bindings/densities.js';
import { quadNumeric } from '@danielsimonjr/mathts-geometry/internal';
import { erfNumber, gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { quadGK } from '../families/family-core/quadrature.js';
import { logNakagamiDensity } from '../families/shape-families/nakagami.js';
import {
  logNoncentralChi2Density,
  probabilityOf,
} from '../families/shape-families/noncentral-kernels.js';
import { logPoissonMass } from '../families/shape-families/saddle-point.js';
import { besselIScaled } from '../families/shape-families/scaled-bessel.js';
import { skewNormalParts } from '../families/shape-families/skew-normal.js';
import { erfcx } from '../probability-laws/erfinv-erfcx-dawson.js';

/** Largest `n` that `harmonicGeneral` sums term by term, so these results do not change. */
const ZIPF_DIRECT = 100_000_000;

/** Head length of the Euler-Maclaurin form for a larger `n`. */
const ZIPF_HEAD = 1_000_000;

/**
 * Generalized harmonic number H_{n,s} = sum_{i=1}^{n} i^-s.
 *
 * Up to {@link ZIPF_DIRECT} terms the sum is direct. Above, a compensated sum of the first
 * {@link ZIPF_HEAD} terms plus an Euler-Maclaurin tail gives about 1e-13 relative accuracy.
 */
function harmonicGeneral(n: number, s: number): number {
  if (n <= ZIPF_DIRECT) {
    let direct = 0;
    for (let i = 1; i <= n; i++) direct += Math.pow(i, -s);
    return direct;
  }
  const N = ZIPF_HEAD;
  // Neumaier compensated sum of the head.
  let h = 0;
  let comp = 0;
  for (let i = 1; i <= N; i++) {
    const v = Math.pow(i, -s);
    const t = h + v;
    comp += Math.abs(h) >= Math.abs(v) ? h - t + v : v - t + h;
    h = t;
  }
  h += comp;
  // sum_{i=N+1}^{n} f(i), f(t) = t^-s:
  //   integral_N^n f + (f(n) - f(N)) / 2 + (f'(n) - f'(N)) / 12 - (f'''(n) - f'''(N)) / 720
  const fN = Math.pow(N, -s);
  const fn = Math.pow(n, -s);
  const L = Math.log(n / N);
  // integral = N^(1-s) * (e^((1-s) L) - 1) / (1 - s); the limit at s = 1 is L.
  const a = (1 - s) * L;
  const integral = N * fN * (Math.abs(a) < 1e-8 ? L * (1 + a / 2) : Math.expm1(a) / (1 - s));
  const d1 = (t: number, ft: number): number => (-s * ft) / t; // f'
  const d3 = (t: number, ft: number): number => (-s * (s + 1) * (s + 2) * ft) / (t * t * t); // f'''
  return (
    h + integral + (fn - fN) / 2 + (d1(n, fn) - d1(N, fN)) / 12 - (d3(n, fn) - d3(N, fN)) / 720
  );
}

const normalPDF = (z: number): number => _normalPDF(z) as number;

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Standard normal CDF with ±Infinity handled explicitly. */
function Phi(z: number): number {
  if (z === Infinity) return 1;
  if (z === -Infinity) return 0;
  return _normalCDF(z) as number;
}

/** Standard normal PDF with the infinite limits handled explicitly. */
function phi(z: number): number {
  return Number.isFinite(z) ? normalPDF(z) : 0;
}

/**
 * Owen's T function T(h, a) = (1/2π)∫₀ᵃ exp(−h²(1+x²)/2)/(1+x²) dx.
 *
 * T is even in h and odd in a. For a > 1 the integrand has a peak of width 1/h near 0 that
 * a quadrature over [0, a] can miss, so the value comes from the identity of Owen (1956):
 * T(h, a) = (Φ(h) Φ(−ah) + Φ(ah) Φ(−h)) / 2 − T(ah, 1/a) for h ≥ 0 and a > 0.
 */
export function owensT(h: number, a: number): number {
  if (typeof h !== 'number' || typeof a !== 'number') {
    throw new TypeError('owensT requires two numbers (h, a)');
  }
  if (h !== h || a !== a) return NaN;
  if (a === 0) return 0;
  // Closed form at an infinite a: T(h, +-Infinity) = +-(1 - Phi(|h|)) / 2. T is odd in a.
  if (a === Infinity || a === -Infinity) return (Math.sign(a) * (1 - Phi(Math.abs(h)))) / 2;
  if (a < 0) return -owensT(h, -a);
  h = Math.abs(h);
  if (a > 1) {
    const ah = a * h;
    return (Phi(h) * Phi(-ah) + Phi(ah) * Phi(-h)) / 2 - owensT(ah, 1 / a);
  }
  // exp(-h^2 / 2) is taken out of the integral (#1294). Inside it, the integrand is near
  // 1e-196 at h = 30 and every panel meets the absolute floor of quad, so digits are lost.
  const integral = quadNumeric((x: number) => Math.exp((-h * h * x * x) / 2) / (1 + x * x), 0, a, {
    tol: 1e-12,
  });
  return (Math.exp((-h * h) / 2) * integral.value) / (2 * Math.PI);
}

/** Skew-normal PDF: 2φ(z)Φ(αz)/scale with z = (x − loc)/scale. */
export function skewNormalPDF(x: number, alpha: number, loc = 0, scale = 1): number {
  if (!(scale > 0)) return NaN;
  const z = (x - loc) / scale;
  return (2 * phi(z) * Phi(alpha * z)) / scale;
}

/**
 * Skew-normal CDF: Φ(z) − 2T(z, α) with Owen's T. That difference cancels in the tail opposite to
 * the skew, so the value is the integral of the density on the side of `x` with less mass.
 */
export function skewNormalCDF(x: number, alpha: number, loc = 0, scale = 1): number {
  const z = (x - loc) / scale;
  if (!(scale > 0) || Number.isNaN(z) || Number.isNaN(alpha)) return NaN;
  if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
  // An infinite shape is the half-normal law on the side of its sign.
  if (alpha === Infinity) return z <= 0 ? 0 : erfNumber(z / Math.SQRT2);
  if (alpha === -Infinity) return z >= 0 ? 1 : 2 * Phi(z);
  const { logcdf, logsf } = skewNormalParts(alpha);
  return probabilityOf(
    () => logcdf(z),
    () => logsf(z)
  );
}

/** exp((lo² − u²)/2)·erfcx(u/√2), with the u = +Infinity limit equal to 0. */
function scaledQ(lo: number, u: number): number {
  if (u === Infinity) return 0;
  return Math.exp((lo * lo - u * u) / 2) * erfcx(u / Math.SQRT2);
}

/**
 * The normal law restricted to `[a, b]`, in standard units. An interval below the mean is
 * mirrored, so `lo` is the end nearest to the mean, or the mean is inside. Every mass is scaled by
 * `exp(ref² / 2)`, where `ref` is the point of the interval nearest to the mean, so a far interval
 * does not underflow.
 */
function truncSetup(a: number, b: number, mu: number, sigma: number) {
  if (!(a < b)) throw new RangeError('truncated normal requires a < b');
  const flip = b < mu;
  const lo = flip ? (mu - b) / sigma : (a - mu) / sigma;
  const hi = flip ? (mu - a) / sigma : (b - mu) / sigma;
  const width = (b - a) / sigma;
  const ref = Math.max(lo, 0);
  /** Scaled density without the factor 1/√(2π). */
  const weight = (u: number): number =>
    Math.abs(u) === Infinity ? 0 : Math.exp(-((u - ref) * (u + ref)) / 2);
  /** Scaled mass of `[u, u + w]`; `v` is `u + w`, and `w` comes from the unscaled ends. */
  const mass = (u: number, v: number, w: number): number => {
    if (w < 0.5 / (1 + Math.min(Math.abs(u), Math.abs(v)))) {
      // A difference of two CDF values would cancel; the density is almost constant here.
      return INV_SQRT_2PI * quadGK((t) => weight(u + t), 0, w, { relTol: 1e-13 });
    }
    return lo > 0 ? 0.5 * (scaledQ(lo, u) - scaledQ(lo, v)) : Phi(v) - Phi(u);
  };
  return { flip, lo, hi, width, weight, mass, total: mass(lo, hi, width) };
}

/** Truncated normal PDF on [a, b]. */
export function truncatedNormalPDF(x: number, a: number, b: number, mu = 0, sigma = 1): number {
  const t = truncSetup(a, b, mu, sigma);
  if (!(sigma > 0)) return NaN;
  if (x < a || x > b) return 0;
  return (INV_SQRT_2PI * t.weight(Math.abs(x - mu) / sigma)) / (t.total * sigma);
}

/** Truncated normal CDF on [a, b]. */
export function truncatedNormalCDF(x: number, a: number, b: number, mu = 0, sigma = 1): number {
  const t = truncSetup(a, b, mu, sigma);
  if (!(sigma > 0)) return NaN;
  if (x <= a) return 0;
  if (x >= b) return 1;
  const w = (x - a) / sigma;
  // Mirrored: P(X <= x) is the mass of [-xi, hi].
  const part = t.flip ? t.mass((mu - x) / sigma, t.hi, w) : t.mass(t.lo, (x - mu) / sigma, w);
  return part / t.total;
}

/** Mean of the truncated normal on [a, b]: μ + σ(φ(α) − φ(β))/(Φ(β) − Φ(α)), tail-stable. */
export function truncatedNormalMean(a: number, b: number, mu = 0, sigma = 1): number {
  const { flip, lo, hi, width, weight, total } = truncSetup(a, b, mu, sigma);
  if (!(sigma > 0)) return NaN;
  if (width < 0.5 / (1 + Math.min(Math.abs(lo), Math.abs(hi)))) {
    // Offset from the end `lo`: the difference of densities would cancel.
    const first = quadGK((t) => t * weight(lo + t), 0, width, { relTol: 1e-13 });
    const offset = (sigma * INV_SQRT_2PI * first) / total;
    return flip ? b - offset : a + offset;
  }
  const m = (sigma * INV_SQRT_2PI * (weight(lo) - weight(hi))) / total;
  return flip ? mu - m : mu + m;
}

/** Inverse gamma PDF: β^α x^(−α−1) e^(−β/x) / Γ(α). */
export function inverseGammaPDF(x: number, alpha: number, beta: number): number {
  if (Number.isNaN(x) || !(alpha > 0) || !(beta > 0)) return NaN;
  const y = beta / x;
  if (x <= 0 || y === 0 || y === Infinity) return 0;
  // The Poisson weight in saddle-point form does not cancel for a large alpha.
  return (alpha / x) * Math.exp(logPoissonMass(y, alpha));
}

/** Inverse gamma CDF: Q(α, β/x), the regularized upper incomplete gamma function. */
export function inverseGammaCDF(x: number, alpha: number, beta: number): number {
  if (Number.isNaN(x) || !(alpha > 0) || !(beta > 0)) return NaN;
  if (x <= 0) return 0;
  return gammaincpScalar(alpha, beta / x);
}

/** ln t of the GEV law, t = (1 + ξz)^(−1/ξ); `undefined` outside the support. */
function logGevT(z: number, xi: number): number | undefined {
  if (xi === 0) return -z;
  const s = xi * z;
  return s <= -1 ? undefined : -Math.log1p(s) / xi;
}

/** GEV CDF exp(−t), t = (1 + ξz)^(−1/ξ) (ξ = 0: t = e^(−z)). Outside support: 0 or 1. */
export function gevCDF(x: number, xi: number, mu = 0, sigma = 1): number {
  if (!(sigma > 0)) return NaN;
  const logT = logGevT((x - mu) / sigma, xi);
  if (logT === undefined) return xi > 0 ? 0 : 1;
  return Math.exp(-Math.exp(logT));
}

/** GEV PDF t^(ξ+1) e^(−t) / σ, with t as in {@link gevCDF}. Zero outside support. */
export function gevPDF(x: number, xi: number, mu = 0, sigma = 1): number {
  if (!(sigma > 0)) return NaN;
  const logT = logGevT((x - mu) / sigma, xi);
  // exp(-t) wins over every power of t when t is infinite.
  if (logT === undefined || logT > 709) return 0;
  return Math.exp((xi + 1) * logT - Math.exp(logT)) / sigma;
}

/**
 * Skellam PMF: e^(−(μ₁+μ₂)) (μ₁/μ₂)^(k/2) I_|k|(2√(μ₁μ₂)). Requires μ₁, μ₂ > 0.
 *
 * For k ≥ 0 it is twice the density at 2μ₁ of the noncentral chi-squared law with 2(k + 1) degrees
 * of freedom and noncentrality 2μ₂ (Johnson 1959), which does not overflow for large means.
 */
export function skellamPMF(k: number, mu1: number, mu2: number): number {
  if (Number.isNaN(k) || Number.isNaN(mu1) || Number.isNaN(mu2)) return NaN;
  if (!(mu1 > 0 && mu2 > 0)) throw new RangeError('skellamPMF requires mu1, mu2 > 0');
  if (!Number.isInteger(k)) return 0;
  if (!Number.isFinite(mu1) || !Number.isFinite(mu2)) return NaN;
  const [m, other] = k >= 0 ? [mu1, mu2] : [mu2, mu1];
  return 2 * Math.exp(logNoncentralChi2Density(2 * m, 2 * (Math.abs(k) + 1), 2 * other));
}

/** Zipf PMF on {1..n}: k^(−s) / H_{n,s}. Zero for non-integer or out-of-range k. */
export function zipfPMF(k: number, s: number, n: number): number {
  if (Number.isNaN(k) || Number.isNaN(s) || Number.isNaN(n)) return NaN;
  // The normalising sum runs from 1 to n. An infinite n makes the sum run forever.
  if (n === Infinity) throw new RangeError('zipfPMF: n must be finite');
  if (!Number.isInteger(k) || k < 1 || k > n) return 0;
  return Math.pow(k, -s) / harmonicGeneral(n, s);
}

/** Nakagami PDF: 2 m^m x^(2m−1) e^(−m x²/ω) / (Γ(m) ω^m), x > 0. */
export function nakagamiPDF(x: number, m: number, omega: number): number {
  if (Number.isNaN(x) || !(m > 0 && m < Infinity) || !(omega > 0 && omega < Infinity)) return NaN;
  if (x <= 0) return 0;
  const scale = Math.sqrt(omega);
  return Math.exp(logNakagamiDensity(x / scale, m)) / scale;
}

/**
 * Rice PDF: (x/σ²) e^(−(x²+ν²)/(2σ²)) I₀(xν/σ²), x ≥ 0. Evaluated with the scaled
 * I₀ so that exp(−(x−ν)²/(2σ²)) · I₀e does not overflow for large xν/σ².
 */
export function ricePDF(x: number, nu: number, sigma: number): number {
  if (Number.isNaN(x) || !(nu >= 0) || !(sigma > 0)) return NaN;
  if (x < 0 || x === Infinity) return 0;
  const [z, b] = [x / sigma, nu / sigma];
  return (z / sigma) * Math.exp(-((z - b) * (z - b)) / 2) * besselIScaled(0, z * b);
}
