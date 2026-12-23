import {
  _lgamma,
  cxLgamma,
  cxLog,
  cxSqrt,
  wofzCx,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { gammaDist } from '../gamma.js';
import { normalDist } from '../normal.js';
import { buildDistribution, withLocScale } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { invertContinuousLogTail } from '../family-core/tail-math.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  numericMode,
  openUniform,
  requireFinite,
  requirePositive,
  samplersFromDraw,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { reflectedLaw } from '../closed-form-families/reflected-law.js';
import { tailedFamily, tailsFromLogDensity } from '../shape-families/family-shell.js';
import { stableDist } from '../shape-families/stable.js';
import { tabulatedSampler } from './tabulated-sampler.js';

/**
 * Meixner distribution with the density proportional to
 * `exp(b (x - m) / a) |Gamma(d + i (x - m) / a)|^2`.
 * Wolfram: `MeixnerDistribution[a, b, m, d]`.
 *
 * @param a - Scale > 0
 * @param b - Asymmetry in `(-pi, pi)`
 * @param m - Location
 * @param d - Shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * meixnerDist(1, 0, 0, 0.5).pdf(0); // 1 / (2 cosh 0)... = 1, the hyperbolic secant law
 * ```
 */
export function meixnerDist(a: number, b: number, m: number, d: number): Distribution {
  const fn = 'meixnerDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  m = _numberArg(fn, 'm', m);
  d = _numberArg(fn, 'd', d);
  requirePositive(fn, 'a', a);
  requireFinite(fn, 'b', b);
  if (!(Math.abs(b) < Math.PI)) throw new RangeError(`${fn}: b must be in (-pi, pi)`);
  requireFinite(fn, 'm', m);
  requirePositive(fn, 'd', d);
  const half = Math.cos(b / 2);
  const logNorm = 2 * d * Math.log(2 * half) - Math.log(2 * Math.PI) - _lgamma(2 * d);
  const logpdf = (z: f64): f64 => logNorm + b * z + 2 * cxLgamma({ re: d, im: z }).re;
  const mean = d * Math.tan(b / 2);
  const variance = d / (2 * half * half);
  const std = Math.sqrt(variance);
  const mode = b === 0 ? 0 : numericMode(logpdf, Math.min(0, mean) - std, Math.max(0, mean) + std);
  const support = [-Infinity, Infinity] as const;
  // The peak has the width of about min(d, sqrt(d)), which is far below std for a small d.
  const law: Distribution = tailedFamily({
    support,
    logpdf,
    ...tailsFromLogDensity(logpdf, support, mode, Math.min(d, std) / 2),
    mean,
    variance,
    skewness: Math.sin(b / 2) * Math.sqrt(2 / d),
    kurtosis: (2 - Math.cos(b)) / d,
    mode,
    mgf: (t) =>
      Math.abs(b + t) < Math.PI
        ? Math.exp(2 * d * Math.log(half / Math.cos((b + t) / 2)))
        : Infinity,
    draw: (rng) => sampler(rng),
  });
  const sampler = tabulatedSampler({
    cdf: law.cdf,
    pdf: law.pdf,
    quantile: law.quantile,
    isf: law.isf,
    range: () => [law.quantile(1e-5), law.isf(1e-5)],
  });
  return withLocScale(law, m, a);
}

/**
 * Voigt distribution: the law of `X + Y` for a Cauchy variable `X` of the scale `delta` and an
 * independent normal variable `Y` of the standard deviation `sigma`. Wolfram:
 * `VoigtDistribution[delta, sigma]`; SciPy has the density as `special.voigt_profile`.
 *
 * No moment exists.
 *
 * @param delta - Scale > 0 of the Cauchy part
 * @param sigma - Standard deviation > 0 of the normal part
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * voigtDist(1, 1).pdf(0); // 0.20870...
 * ```
 */
export function voigtDist(delta: number, sigma: number): Distribution {
  const fn = 'voigtDist';
  _noIgnoredOptions(fn, arguments, 2);
  delta = _numberArg(fn, 'delta', delta);
  sigma = _numberArg(fn, 'sigma', sigma);
  requirePositive(fn, 'delta', delta);
  requirePositive(fn, 'sigma', sigma);
  const g = delta / sigma;
  const pdf = (x: f64): f64 =>
    wofzCx({ re: x / Math.SQRT2, im: g / Math.SQRT2 }).re / Math.sqrt(2 * Math.PI);
  /** Upper tail: the Cauchy tail averaged over the normal part. */
  const upper = (x: f64): f64 => {
    const f = (u: f64): f64 => Math.exp(-0.5 * u * u) * Math.atan2(g, x - u);
    const opts = { absTol: 0, relTol: 1e-13, maxSubdivisions: 200 };
    // The Cauchy tail has a step of the width g at u = x.
    const cuts = [-39, 39];
    for (const c of [x - 8 * g, x - g, x, x + g, x + 8 * g, -4, 0, 4]) {
      if (c > -39 && c < 39) cuts.push(c);
    }
    cuts.sort((p, q) => p - q);
    let total = 0;
    for (let i = 0; i + 1 < cuts.length; i++) total += quadGK(f, cuts[i], cuts[i + 1], opts);
    return total / (Math.PI * Math.sqrt(2 * Math.PI));
  };
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      pdf,
      logpdf: (x) => Math.log(pdf(x)),
      cdf: (x) => (x <= 0 ? upper(-x) : 1 - upper(x)),
      sf: (x) => (x >= 0 ? upper(x) : 1 - upper(-x)),
      mean: NaN,
      variance: NaN,
      skewness: NaN,
      kurtosis: NaN,
      mode: 0,
      rawMoment: () => NaN,
      draw: (rng) => g * Math.tan(Math.PI * (openUniform(rng) - 0.5)) + normalSampleRng(rng),
    },
    0,
    sigma
  );
}

/** `atan(w)` for complex `w`, or `atan(w) - w` with `withoutFirst`. */
function atanCx(w: Cx, withoutFirst: boolean): Cx {
  const size = Math.hypot(w.re, w.im);
  if (size < 0.4) {
    // w - w^3/3 + w^5/5 - ...
    const sq = { re: w.re * w.re - w.im * w.im, im: 2 * w.re * w.im };
    let power = w;
    const sum = withoutFirst ? { re: 0, im: 0 } : { re: w.re, im: w.im };
    for (let k = 3; k < 90; k += 2) {
      power = {
        re: -(power.re * sq.re - power.im * sq.im),
        im: -(power.re * sq.im + power.im * sq.re),
      };
      sum.re += power.re / k;
      sum.im += power.im / k;
      if (Math.hypot(power.re, power.im) < 1e-18 * size ** 3) break;
    }
    return sum;
  }
  // (i / 2) (ln(1 - i w) - ln(1 + i w))
  const p = cxLog({ re: 1 + w.im, im: -w.re });
  const q = cxLog({ re: 1 - w.im, im: w.re });
  const value = { re: -0.5 * (p.im - q.im), im: 0.5 * (p.re - q.re) };
  return withoutFirst ? { re: value.re - w.re, im: value.im - w.im } : value;
}

/**
 * Relativistic Breit-Wigner distribution of the energy of a resonance: the density is proportional
 * to `1 / ((x^2 - rho^2)^2 + rho^2)` on `[0, Infinity)`. SciPy: `rel_breitwigner(rho, loc, scale)`;
 * for a resonance of the mass `M` and the width `G` use `rho = M / G` and `scale = G`.
 *
 * @param rho - Shape > 0, the ratio of the mass to the width
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * relativisticBreitWignerDist(36.545).mode; // 36.545
 * ```
 */
export function relativisticBreitWignerDist(
  rho: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'relativisticBreitWignerDist';
  _noIgnoredOptions(fn, arguments, 3);
  rho = _numberArg(fn, 'rho', rho);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'rho', rho);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const square = rho * Math.hypot(1, rho); // sqrt(rho^4 + rho^2), the mean square
  const norm = (2 * Math.SQRT2 * rho * square) / (Math.PI * Math.sqrt(rho * rho + square));
  // F(x) = 2 C Im[u atan(x / s)] with u = sqrt(-1 + i / rho), s = sqrt(-rho (rho + i)).
  const constant = (2 * Math.sqrt(2 / (1 + Math.hypot(1, 1 / rho)))) / Math.PI;
  const u = cxSqrt({ re: -1, im: 1 / rho });
  const s = cxSqrt({ re: -rho * rho, im: -rho });
  const sNorm = s.re * s.re + s.im * s.im;
  const part = (w: Cx, tail: boolean): f64 => {
    const t = atanCx(w, tail);
    return constant * (u.re * t.im + u.im * t.re);
  };
  const cdfRaw = (x: f64): f64 => part({ re: (x * s.re) / sNorm, im: (-x * s.im) / sNorm }, false);
  // atan(x/s) = +-pi/2 - atan(s/x), and u s is real, so the first term of atan(s/x) drops out.
  const sfRaw = (x: f64): f64 => part({ re: s.re / x, im: s.im / x }, true);
  const sign = cdfRaw(rho) < 0 ? -1 : 1;
  const tailSign = sfRaw(4 * rho + 4) < 0 ? -1 : 1;
  const split = rho;
  const cdf = (x: f64): f64 => (x <= split ? sign * cdfRaw(x) : 1 - tailSign * sfRaw(x));
  const sf = (x: f64): f64 => (x > split ? tailSign * sfRaw(x) : 1 - sign * cdfRaw(x));
  const mean = (norm * (Math.PI / 2 + Math.atan(rho))) / (2 * rho);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => Math.log(norm) - Math.log(((x - rho) * (x + rho)) ** 2 + rho * rho),
      cdf,
      sf,
      bracket: [0, 2 * rho],
      mean,
      variance: square - mean * mean,
      skewness: NaN,
      kurtosis: NaN,
      mode: rho,
      rawMoment: (n) => (n === 2 ? square : Infinity),
    },
    loc,
    scale
  );
}

/** Skewness below which the Pearson type III law is replaced by the normal law, as SciPy does. */
const PEARSON3_NORMAL = 1e-5;

/**
 * Pearson type III distribution: a gamma law moved and scaled to the mean `loc`, the standard
 * deviation `scale` and the skewness `skew`. SciPy: `pearson3(skew, loc, scale)`.
 *
 * For `|skew| < 1e-5` the normal law is used; the relative error of the density is then below 2e-6
 * near the center.
 *
 * @param skew - Skewness
 * @param loc - Mean (default 0)
 * @param scale - Standard deviation > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * pearson3Dist(2).cdf(0); // 1 - e^-1
 * ```
 */
export function pearson3Dist(skew: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'pearson3Dist';
  _noIgnoredOptions(fn, arguments, 3);
  skew = _numberArg(fn, 'skew', skew);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requireFinite(fn, 'skew', skew);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  if (Math.abs(skew) < PEARSON3_NORMAL) return normalDist(loc, scale);
  const s = Math.abs(skew);
  const base = withLocScale(gammaDist(4 / (s * s), { scale: s / 2 }), -2 / s, 1);
  return withLocScale(skew > 0 ? base : reflectedLaw(base), loc, scale);
}

/**
 * Landau distribution: the stable law with `alpha = 1` and `beta = 1` in the S1 parameterization.
 *
 * Wolfram: `LandauDistribution[mu, sigma]`. SciPy `landau(loc, scale)` moves and scales the law with
 * `mu = 0`, `sigma = 1`, so it is `landauDist().withLocScale(loc, scale)`, equal to
 * `landauDist(loc - (2 / pi) scale ln(scale), scale)`. The mean and the variance do not exist.
 *
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * landauDist().pdf(0); // 0.26224...
 * ```
 */
export function landauDist(mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'landauDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  return stableDist(1, 1, sigma, mu, 'S1');
}

/**
 * Noncentral beta distribution: a beta law with the random first shape `alpha + J` for a Poisson
 * `J` with the mean `delta / 2`. Wolfram: `NoncentralBetaDistribution[alpha, beta, delta]`.
 *
 * @param alpha - First shape > 0
 * @param beta - Second shape > 0
 * @param delta - Noncentrality >= 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * noncentralBetaDist(2, 3, 0).mean; // 0.4
 * ```
 */
export function noncentralBetaDist(alpha: number, beta: number, delta: number): Distribution {
  const fn = 'noncentralBetaDist';
  _noIgnoredOptions(fn, arguments, 3);
  alpha = _numberArg(fn, 'alpha', alpha);
  beta = _numberArg(fn, 'beta', beta);
  delta = _numberArg(fn, 'delta', delta);
  requirePositive(fn, 'alpha', alpha);
  requirePositive(fn, 'beta', beta);
  requireFinite(fn, 'delta', delta);
  if (!(delta >= 0)) throw new RangeError(`${fn}: delta must not be negative`);
  if (delta === 0) return betaDist(alpha, beta);
  const rate = delta / 2;
  const logWeight = (j: number): f64 => j * Math.log(rate) - rate - _lgamma(j + 1);
  const cache = new Map<number, Distribution>();
  const component = (j: number): Distribution => {
    let law = cache.get(j);
    if (!law) cache.set(j, (law = betaDist(alpha + j, beta)));
    return law;
  };
  /** `sum_j w_j exp(value(j))` for terms with one peak: outward from the largest one. */
  const mix = (value: (j: number) => f64): f64 => {
    const term = (j: number): f64 => logWeight(j) + value(j);
    let peak = 0;
    let best = term(0);
    for (let j = 1; j < 1e7; j++) {
      const t = term(j);
      if (t > best) {
        best = t;
        peak = j;
      } else if (j > rate) break;
    }
    if (best === -Infinity || best === Infinity) return Math.exp(best);
    let total = 1;
    for (const step of [1, -1]) {
      for (let j = peak + step; j >= 0 && j < peak + 1e6; j += step) {
        const t = Math.exp(term(j) - best);
        total += t;
        if (t <= 1e-18 * total) break;
      }
    }
    return total * Math.exp(best);
  };
  const raw = (n: number): f64 =>
    mix(
      (j) =>
        _lgamma(alpha + j + n) -
        _lgamma(alpha + j) +
        _lgamma(alpha + beta + j) -
        _lgamma(alpha + beta + j + n)
    );
  const pdf = (x: f64): f64 => mix((j) => component(j).logpdf(x));
  const logpdf = (x: f64): f64 => Math.log(pdf(x));
  return defineContinuousFamily({
    support: [0, 1],
    pdf,
    logpdf,
    cdf: (x) => mix((j) => component(j).logcdf(x)),
    sf: (x) => mix((j) => component(j).logsf(x)),
    ...shapeFromRawMoments(raw),
    mode: beta < 1 ? 1 : alpha < 1 ? 0 : numericMode(logpdf, 0, 1, 64),
    rawMoment: raw,
    draw: (rng) => {
      let j = 0;
      // Poisson count by unit-rate arrivals; for a large rate, by halves of the rate.
      for (let rest = rate; rest > 0;) {
        const block = Math.min(rest, 500);
        rest -= block;
        const limit = Math.exp(-block);
        for (let p = openUniform(rng); p > limit; p *= openUniform(rng)) j++;
      }
      const g = gammaSampleRng(alpha + j, rng);
      return g / (g + gammaSampleRng(beta, rng));
    },
  });
}

/**
 * Marchenko-Pastur distribution: the limit of the eigenvalue law of the sample covariance matrix
 * `X X' / n` of `p` variables with the standard deviation `sigma`, for `p / n -> lambda`.
 * Wolfram: `MarchenkoPasturDistribution[lambda, sigma]`.
 *
 * The density is `sqrt((x - a)(b - x)) / (2 pi lambda sigma^2 x)` between
 * `a, b = sigma^2 (1 -+ sqrt(lambda))^2`. For `lambda > 1` the law also has the mass
 * `1 - 1 / lambda` at 0: `cdf(0)` is that mass, and `pdf` gives the continuous part.
 *
 * @param lambda - Ratio > 0
 * @param sigma - Standard deviation > 0 of the matrix entries (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * marchenkoPasturDist(4).cdf(0); // 0.75
 * ```
 */
export function marchenkoPasturDist(lambda: number, sigma: number = 1): Distribution {
  const fn = 'marchenkoPasturDist';
  _noIgnoredOptions(fn, arguments, 2);
  lambda = _numberArg(fn, 'lambda', lambda);
  sigma = _numberArg(fn, 'sigma', sigma);
  requirePositive(fn, 'lambda', lambda);
  requirePositive(fn, 'sigma', sigma);
  const root = Math.sqrt(lambda);
  const lo = (1 - root) ** 2;
  const hi = (1 + root) ** 2;
  const atom = lambda > 1 ? 1 - 1 / lambda : 0;
  // x = 1 + lambda - 2 sqrt(lambda) cos(t) turns the mass into (2/pi) sin^2(t) / x dt.
  const angle = (x: f64): f64 => 2 * Math.asin(Math.min(1, Math.sqrt((x - lo) / (hi - lo))));
  const mass = (from: f64, to: f64): f64 =>
    (2 / Math.PI) *
    quadGK(
      (t) => {
        const s = Math.sin(t / 2);
        return Math.sin(t) ** 2 / (lo + 4 * root * s * s);
      },
      from,
      to,
      { absTol: 0, relTol: 1e-14, maxSubdivisions: 200 }
    );
  const logpdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (!(x >= lo && x <= hi)) return -Infinity;
    if (x === 0) return Infinity;
    return 0.5 * Math.log((x - lo) * (hi - x)) - Math.log(2 * Math.PI * lambda * x);
  };
  const cdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < 0) return 0;
    if (x >= hi) return 1;
    return x <= lo ? atom : atom + mass(0, angle(x));
  };
  const sf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < 0) return 1;
    if (x >= hi) return 0;
    return x <= lo ? 1 - atom : mass(angle(x), Math.PI);
  };
  const support: [f64, f64] = [atom > 0 ? 0 : lo, hi];
  const quantile = (p: f64): f64 => {
    if (!(p >= 0 && p <= 1)) return NaN;
    if (p <= atom) return support[0];
    if (p === 1) return hi;
    return p > 0.5 + atom / 2
      ? invertContinuousLogTail(Math.log1p(-p), (x) => Math.log(sf(x)), true, [lo, hi], { lo, hi })
      : invertContinuousLogTail(
          Math.log(p - atom),
          (x) => Math.log(mass(0, angle(x))),
          false,
          [lo, hi],
          { lo, hi }
        );
  };
  const isf = (q: f64): f64 => {
    if (!(q >= 0 && q <= 1)) return NaN;
    if (q === 0) return hi;
    if (q >= 1 - atom) return support[0];
    return q < 0.5
      ? invertContinuousLogTail(Math.log(q), (x) => Math.log(sf(x)), true, [lo, hi], { lo, hi })
      : quantile(1 - q);
  };
  /** Narayana polynomial: the raw moment of the order `n`. */
  const raw = (n: number): f64 => {
    let total = 0;
    let term = 1;
    for (let k = 1; k <= n; k++) {
      total += term;
      term *= (lambda * (n - k) * (n - k + 1)) / (k * (k + 1));
    }
    return total;
  };
  const law = buildDistribution({
    kind: 'continuous',
    support,
    pdf: (x) => Math.exp(logpdf(x)),
    logpdf,
    cdf,
    sf,
    quantile,
    isf,
    mean: 1,
    variance: lambda,
    skewness: root,
    kurtosis: lambda - 1,
    mode: lambda === 1 ? 0 : (lo * hi) / (1 + lambda),
    rawMoment: raw,
    centralMoment: (n) => {
      let total = 0;
      let choose = 1;
      for (let k = 0; k <= n; k++) {
        total += (k % 2 === 0 ? 1 : -1) * choose * (n - k === 0 ? 1 : raw(n - k));
        choose = (choose * (n - k)) / (k + 1);
      }
      return total;
    },
    ...samplersFromDraw((rng) => {
      if (atom > 0 && rng() < atom) return 0;
      // The angle t has a density proportional to sin^2(t) / x(t), at most cos^2(t/2) / sqrt(lambda)
      // and at most sin^2(t) / lo. The better bound accepts at least 38% of the proposals.
      const flat = lo > root;
      for (;;) {
        const c = Math.sqrt(openUniform(rng)) * Math.cos(2 * Math.PI * rng());
        const s2 = flat ? (1 - c) / 2 : c * c;
        const x = lo + 4 * root * s2;
        if (rng() * x < (flat ? lo : 4 * root * s2)) return x;
      }
    }),
  });
  return withLocScale(law, 0, sigma * sigma);
}
