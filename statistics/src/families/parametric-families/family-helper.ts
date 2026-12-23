/**
 * Factory helper for new distribution families (#1677-#1681).
 *
 * A family gives the formulas of its *standard* form (location 0, scale 1) on the interior of the
 * support. {@link defineContinuousFamily} and {@link defineDiscreteFamily} add what every family
 * needs around them: `NaN` propagation, the values outside the support, the inverse functions, the
 * moments (from closed forms, or from quadrature when a family has none), the samplers and the
 * location and scale. The result is a complete {@link Distribution}.
 *
 * @packageDocumentation
 */
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type SampleNOptions, type f64 } from '../types.js';
import { _sampleNDispatch } from '../sampling.js';
import {
  buildDistribution,
  withLocScale,
  type DistributionSpec,
} from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import {
  invertContinuousLogTail,
  invertDiscreteIsf,
  invertDiscreteQuantile,
} from '../family-core/tail-math.js';

/** The optional closed forms that both helpers pass through to `buildDistribution` unchanged. */
type SharedClosedForms = Pick<
  DistributionSpec,
  | 'median'
  | 'entropy'
  | 'rawMoment'
  | 'centralMoment'
  | 'characteristicFunction'
  | 'mgf'
  | 'cmgf'
  | 'fmgf'
  | 'cumulant'
  | 'hazard'
>;

/** Standard-form description of a continuous family for {@link defineContinuousFamily}. */
export interface ContinuousFamilySpec extends SharedClosedForms {
  /** Support `[a, b]` of the standard form. */
  support: readonly [f64, f64];
  /** Log density on the support. `pdf` is `exp(logpdf)` unless given. */
  logpdf: (z: f64) => f64;
  /** Density on the support (give it when `exp(logpdf)` loses accuracy). */
  pdf?: (z: f64) => f64;
  /** Distribution function on the interior of the support. */
  cdf: (z: f64) => f64;
  /** Survival function on the interior, computed without `1 - cdf`. */
  sf: (z: f64) => f64;
  /** Log distribution function on the interior. */
  logcdf?: (z: f64) => f64;
  /** Log survival function on the interior. */
  logsf?: (z: f64) => f64;
  /** Quantile for `p` in `(0, 1)`. When absent, the log tails are inverted numerically. */
  quantile?: (p: f64) => f64;
  /** Inverse survival function for `q` in `(0, 1)`. */
  isf?: (q: f64) => f64;
  /** Bracket or scale hint for the numeric inversion (default `[a, a + 1]` or `[-1, 1]`). */
  bracket?: readonly [f64, f64];
  /** Mean of the standard form; computed by quadrature when absent. */
  mean?: f64;
  /** Variance of the standard form; computed by quadrature when absent. */
  variance?: f64;
  /** Skewness; computed by quadrature when absent. */
  skewness?: f64;
  /** Excess kurtosis; computed by quadrature when absent. */
  kurtosis?: f64;
  /** Mode of the standard form. */
  mode: f64;
  /** One draw of the standard form from a uniform source (default: inverse transform). */
  draw?: (rng: () => number) => f64;
}

/** Standard-form description of an integer-supported family for {@link defineDiscreteFamily}. */
export interface DiscreteFamilySpec extends SharedClosedForms {
  /** Integer support `[lo, hi]`; either end can be infinite. */
  support: readonly [number, number];
  /** Log mass at an integer of the support. */
  logpmf: (k: number) => f64;
  /** Mass at an integer of the support (default `exp(logpmf)`). */
  pmf?: (k: number) => f64;
  /** `P(X <= k)` at an integer `lo <= k < hi`. */
  cdf: (k: number) => f64;
  /** `P(X > k)` at an integer `lo <= k < hi`. */
  sf: (k: number) => f64;
  /** Log of `cdf`, when it is known directly. */
  logcdf?: (k: number) => f64;
  /** Log of `sf`, when it is known directly. */
  logsf?: (k: number) => f64;
  /** Mean. */
  mean: f64;
  /** Variance. */
  variance: f64;
  /** Skewness. */
  skewness: f64;
  /** Excess kurtosis. */
  kurtosis: f64;
  /** Mode. */
  mode: number;
  /** One draw from a uniform source (default: inverse transform). */
  draw?: (rng: () => number) => number;
}

/** The samplers of a family, all derived from one `draw(rng)` function. */
export function samplersFromDraw(
  draw: (rng: () => number) => f64
): Pick<DistributionSpec, 'sample' | 'drawBatch' | 'sampleN'> {
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) out[i] = draw(rng);
    return out;
  };
  return {
    sample: () => draw(Math.random),
    drawBatch,
    sampleN: (n: number, opts?: SampleNOptions) => _sampleNDispatch(null, [], n, opts, drawBatch),
  };
}

/** Uniform draw in the open interval `(0, 1)`: an inverse transform never sees the end points. */
export function openUniform(rng: () => number): f64 {
  let u = rng();
  while (!(u > 0 && u < 1)) u = rng();
  return u;
}

/**
 * `E[g(X)]` by adaptive quadrature over panels that quantiles of `X` bound, so that a narrow peak
 * or a far tail always has its own panel.
 */
export function quadratureExpectation(
  g: (x: f64) => f64,
  pdf: (x: f64) => f64,
  quantile: (p: f64) => f64,
  isf: (q: f64) => f64,
  support: readonly [f64, f64]
): f64 {
  const cuts = [support[0]];
  const add = (x: f64): void => {
    if (Number.isFinite(x) && x > cuts[cuts.length - 1] && x < support[1]) cuts.push(x);
  };
  for (const p of [1e-14, 1e-9, 1e-5, 1e-2, 0.2, 0.5]) add(quantile(p));
  for (const q of [0.2, 1e-2, 1e-5, 1e-9, 1e-14]) add(isf(q));
  cuts.push(support[1]);
  const integrand = (x: f64): f64 => {
    const d = pdf(x);
    return d === 0 ? 0 : g(x) * d;
  };
  let total = 0;
  for (let i = 0; i + 1 < cuts.length; i++) {
    total += quadGK(integrand, cuts[i], cuts[i + 1], {
      absTol: 1e-15,
      relTol: 1e-13,
      maxSubdivisions: 200,
    });
  }
  return total;
}

/**
 * Build a continuous {@link Distribution} from the formulas of its standard form.
 *
 * @param spec - Formulas on the interior of the support (see {@link ContinuousFamilySpec})
 * @param loc - Location shift (default 0)
 * @param scale - Positive scale factor (default 1)
 */
export function defineContinuousFamily(
  spec: ContinuousFamilySpec,
  loc: f64 = 0,
  scale: f64 = 1
): Distribution {
  const [a, b] = spec.support;
  const interior =
    (fn: (z: f64) => f64, left: f64, right: f64) =>
    (z: f64): f64 => {
      if (Number.isNaN(z)) return NaN;
      if (z <= a) return left;
      if (z >= b) return right;
      return fn(z);
    };
  const density =
    (fn: (z: f64) => f64, outside: f64) =>
    (z: f64): f64 => {
      if (Number.isNaN(z)) return NaN;
      if (z < a || z > b || z === Infinity || z === -Infinity) return outside;
      return fn(z);
    };

  const logpdf = density(spec.logpdf, -Infinity);
  const pdf = density(spec.pdf ?? ((z) => Math.exp(spec.logpdf(z))), 0);
  const cdf = interior(spec.cdf, 0, 1);
  const sf = interior(spec.sf, 1, 0);
  const logcdf = interior(
    spec.logcdf ??
      ((z) => {
        const p = spec.cdf(z);
        return p > 0.5 ? Math.log1p(-spec.sf(z)) : Math.log(p);
      }),
    -Infinity,
    0
  );
  const logsf = interior(
    spec.logsf ??
      ((z) => {
        const q = spec.sf(z);
        return q > 0.5 ? Math.log1p(-spec.cdf(z)) : Math.log(q);
      }),
    0,
    -Infinity
  );

  const [lo, hi] = spec.bracket ?? [
    Number.isFinite(a) ? a : Number.isFinite(b) ? b - 1 : -1,
    Number.isFinite(b) ? b : Number.isFinite(a) ? a + 1 : 1,
  ];
  const lower = (logp: f64): f64 =>
    invertContinuousLogTail(logp, logcdf, false, [a, b], { lo, hi });
  const upper = (logq: f64): f64 => invertContinuousLogTail(logq, logsf, true, [a, b], { lo, hi });
  const quantileIn =
    spec.quantile ?? ((p: f64) => (p > 0.5 ? upper(Math.log1p(-p)) : lower(Math.log(p))));
  const isfIn = spec.isf ?? ((q: f64) => (q > 0.5 ? lower(Math.log1p(-q)) : upper(Math.log(q))));
  const quantile = (p: f64): f64 => {
    if (!(p >= 0 && p <= 1)) return NaN;
    return p === 0 ? a : p === 1 ? b : quantileIn(p);
  };
  const isf = (q: f64): f64 => {
    if (!(q >= 0 && q <= 1)) return NaN;
    return q === 0 ? b : q === 1 ? a : isfIn(q);
  };

  const expectIn = (g: (z: f64) => f64): f64 =>
    quadratureExpectation(g, pdf, quantile, isf, [a, b]);
  const mean = spec.mean ?? expectIn((z) => z);
  const variance = spec.variance ?? expectIn((z) => (z - mean) ** 2);
  const std = Math.sqrt(variance);
  const regular = Number.isFinite(mean) && Number.isFinite(std) && std > 0;
  const skewness = spec.skewness ?? (regular ? expectIn((z) => ((z - mean) / std) ** 3) : NaN);
  const kurtosis = spec.kurtosis ?? (regular ? expectIn((z) => ((z - mean) / std) ** 4) - 3 : NaN);

  const standard = buildDistribution({
    ...closedForms(spec),
    kind: 'continuous',
    support: [a, b],
    pdf,
    logpdf,
    cdf,
    sf,
    logcdf,
    logsf,
    quantile,
    isf,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: spec.mode,
    ...samplersFromDraw(spec.draw ?? ((rng) => quantileIn(openUniform(rng)))),
  });
  return withLocScale(standard, loc, scale);
}

/** Copy the optional closed forms that a spec really has. */
function closedForms(spec: SharedClosedForms): SharedClosedForms {
  return {
    median: spec.median,
    entropy: spec.entropy,
    rawMoment: spec.rawMoment,
    centralMoment: spec.centralMoment,
    characteristicFunction: spec.characteristicFunction,
    mgf: spec.mgf,
    cmgf: spec.cmgf,
    fmgf: spec.fmgf,
    cumulant: spec.cumulant,
    hazard: spec.hazard,
  };
}

/**
 * Build an integer-supported {@link Distribution} from the mass function and the two tails.
 *
 * @param spec - Formulas at the integers of the support (see {@link DiscreteFamilySpec})
 * @param loc - Integer location shift (default 0)
 */
export function defineDiscreteFamily(spec: DiscreteFamilySpec, loc: number = 0): Distribution {
  const [lo, hi] = spec.support;
  const mass =
    (fn: (k: number) => f64, outside: f64) =>
    (k: f64): f64 => {
      if (Number.isNaN(k)) return NaN;
      if (!Number.isInteger(k) || k < lo || k > hi) return outside;
      return fn(k);
    };
  const tail =
    (fn: (k: number) => f64, left: f64, right: f64) =>
    (x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      if (x < lo || x === -Infinity) return left;
      if (x >= hi) return right;
      return fn(Math.floor(x));
    };
  const cdf = tail(spec.cdf, 0, 1);
  const sf = tail(spec.sf, 1, 0);
  const quantile = (p: f64): f64 => invertDiscreteQuantile(p, cdf, lo, hi, spec.mean);
  return withLocScale(
    buildDistribution({
      ...closedForms(spec),
      kind: 'discrete',
      support: [lo, hi],
      pdf: mass(spec.pmf ?? ((k) => Math.exp(spec.logpmf(k))), 0),
      logpdf: mass(spec.logpmf, -Infinity),
      cdf,
      sf,
      logcdf: spec.logcdf && tail(spec.logcdf, -Infinity, 0),
      logsf: spec.logsf && tail(spec.logsf, 0, -Infinity),
      quantile,
      isf: (q: f64) => invertDiscreteIsf(q, sf, lo, hi, spec.mean),
      mean: spec.mean,
      variance: spec.variance,
      skewness: spec.skewness,
      kurtosis: spec.kurtosis,
      mode: spec.mode,
      ...samplersFromDraw(spec.draw ?? ((rng) => quantile(openUniform(rng)))),
    }),
    loc
  );
}

/** Mean, variance, skewness and excess kurtosis from the first four raw moments. */
export function shapeFromRawMoments(
  raw: (n: number) => f64
): Pick<DistributionSpec, 'mean' | 'variance' | 'skewness' | 'kurtosis'> {
  const [m1, m2, m3, m4] = [raw(1), raw(2), raw(3), raw(4)];
  const variance = Number.isFinite(m1) ? m2 - m1 * m1 : NaN;
  const third = m3 - 3 * m1 * m2 + 2 * m1 ** 3;
  const fourth = m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4;
  return {
    mean: m1,
    variance,
    skewness: Number.isFinite(third) ? third / variance ** 1.5 : NaN,
    kurtosis: Number.isFinite(fourth) ? fourth / variance ** 2 - 3 : NaN,
  };
}

/**
 * Maximizer of a log density on `[lo, hi]`: a grid scan that finds the best panel, then a golden
 * section search in it. The accuracy is that of a maximum, about `sqrt(eps)` of the panel width.
 */
export function numericMode(logpdf: (x: f64) => f64, lo: f64, hi: f64, panels = 256): f64 {
  let best = 0;
  let bestValue = -Infinity;
  const at = (i: number): f64 => lo + ((hi - lo) * i) / panels;
  for (let i = 0; i <= panels; i++) {
    const v = logpdf(at(i));
    if (v > bestValue) {
      bestValue = v;
      best = i;
    }
  }
  let a = at(Math.max(0, best - 1));
  let b = at(Math.min(panels, best + 1));
  const ratio = (Math.sqrt(5) - 1) / 2;
  let c = b - ratio * (b - a);
  let d = a + ratio * (b - a);
  let fc = logpdf(c);
  let fd = logpdf(d);
  for (let i = 0; i < 80 && b - a > 1e-14 * (Math.abs(a) + Math.abs(b)); i++) {
    if (fc >= fd) {
      [b, d, fd] = [d, c, fc];
      c = b - ratio * (b - a);
      fc = logpdf(c);
    } else {
      [a, c, fc] = [c, d, fd];
      d = a + ratio * (b - a);
      fd = logpdf(d);
    }
  }
  const x = (a + b) / 2;
  return logpdf(x) >= bestValue ? x : at(best);
}

/** Throw a `DomainError` unless `value` is a finite, strictly positive number. */
export function requirePositive(fn: string, name: string, value: f64): void {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!(value > 0) || value === Infinity) {
    throw prefixedDomainError(fn, `${name} must be positive and finite`);
  }
}

/** Throw a `DomainError` unless `value` is a finite number. */
export function requireFinite(fn: string, name: string, value: f64): void {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isFinite(value)) throw prefixedDomainError(fn, `${name} must be finite`);
}
