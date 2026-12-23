import { Complex } from '@danielsimonjr/mathts-core';
import {
  type Distribution,
  type DistributionKind,
  type DistributionStats,
  type ExpectOptions,
  type MomentOptions,
  type SampleNOptions,
  type f64,
} from '../types.js';
import { _withSampleCount } from '../sampling.js';
import { discreteSumExpect, quadGK } from './quadrature.js';
import {
  chooseInt,
  continuousLMoment,
  discreteLMoment,
  rawToCentralMoments,
  rawToCumulants,
} from './moments-engine.js';
import { invertContinuousLogTail, invertDiscreteIsf, invertDiscreteLogTail } from './tail-math.js';

/**
 * Specification passed by each distribution family to {@link buildDistribution}.
 * Families provide exact closed forms wherever they exist; remaining methods are derived
 * consistently from those primitives without `1 - cdf` tail cancellation.
 */
export interface DistributionSpec {
  /** Whether the distribution is continuous or discrete. */
  kind: DistributionKind;
  /** Location shift (default `0`). */
  loc?: f64;
  /** Positive scale factor (default `1`). */
  scale?: f64;
  /** Support bounds `[a, b]`. */
  support: readonly [f64, f64];
  /** Density (continuous) or mass (discrete) function. */
  pdf: (x: f64) => f64;
  /** Log density (continuous) or log mass (discrete) function. */
  logpdf: (x: f64) => f64;
  /** Cumulative distribution function `P(X <= x)`. */
  cdf: (x: f64) => f64;
  /** Log CDF `ln P(X <= x)` (optional override; derived stably if omitted). */
  logcdf?: (x: f64) => f64;
  /** Survival function `P(X > x)` (directly accurate in the upper tail). */
  sf: (x: f64) => f64;
  /** Log survival function `ln P(X > x)` (optional override; derived stably if omitted). */
  logsf?: (x: f64) => f64;
  /** Quantile (inverse CDF) `F^{-1}(p)`. */
  quantile: (p: f64) => f64;
  /** Inverse survival function `S^{-1}(q)` (optional override; derived directly from `sf` if omitted). */
  isf?: (q: f64) => f64;
  /** Inverse log-CDF (optional override; derived by log-tail inversion if omitted). */
  ilogcdf?: (logp: f64) => f64;
  /** Inverse log-CCDF / log-SF (optional override; derived by log-tail inversion if omitted). */
  ilogccdf?: (logq: f64) => f64;
  /** Optional custom hazard function `h(x) = f(x) / S(x)`. */
  hazard?: (x: f64) => f64;
  /** Distribution mean `E[X]`. */
  mean: f64;
  /** Distribution variance `Var(X)`. */
  variance: f64;
  /** Distribution skewness. */
  skewness: f64;
  /** Distribution excess (Fisher) kurtosis. */
  kurtosis: f64;
  /** Distribution mode. */
  mode: f64;
  /** Optional closed-form median (defaults to `quantile(0.5)`). */
  median?: () => f64;
  /** Optional closed-form entropy in nats (defaults to numerical quadrature/sum). */
  entropy?: () => f64;
  /** Optional closed-form `n`-th raw moment `E[X^n]` for `n >= 1`. */
  rawMoment?: (order: number) => f64;
  /** Optional closed-form `n`-th central moment `E[(X - mu)^n]` for `n >= 1`. */
  centralMoment?: (order: number) => f64;
  /** Optional custom L-moment evaluator for `order >= 1`. */
  lmoment?: (order: number) => f64;
  /** Optional closed-form characteristic function `E[exp(i * t * X)]`. */
  characteristicFunction?: (t: f64) => Complex;
  /** Optional closed-form moment generating function `E[exp(t * X)]`. */
  mgf?: (t: f64) => f64;
  /** Optional closed-form central MGF `E[exp(t * (X - mu))]`. */
  cmgf?: (t: f64) => f64;
  /** Optional closed-form cumulant generating function `log E[exp(t * X)]`. */
  cgf?: (t: f64) => f64;
  /** Optional closed-form factorial MGF `E[t^X]`. */
  fmgf?: (t: f64) => f64;
  /** Optional closed-form `n`-th cumulant `kappa_n` for `n >= 1`. */
  cumulant?: (order: number) => f64;
  /** Optional custom expectation evaluator. */
  expect?: (fn?: (x: f64) => f64, opts?: ExpectOptions) => f64;
  /** Single random draw. */
  sample: () => f64;
  /** Optional synchronous batch random sampler used by `sampleWith`. */
  drawBatch?: (count: number, rng: () => number) => Float64Array;
  /** Async batch random sampler. */
  sampleN: (n: number, opts?: SampleNOptions) => Promise<Float64Array>;
}

/** Validate a non-negative integer moment order. */
function assertMomentOrder(name: string, order: number, minOrder: number): void {
  if (typeof order !== 'number') {
    throw new TypeError(`${name}: order must be a number, got ${typeof order}`);
  }
  if (!Number.isInteger(order) || order < minOrder) {
    throw new RangeError(`${name}: order must be an integer >= ${minOrder} (got ${order})`);
  }
}

/** Validate a numeric array-like data argument for likelihood methods. */
function validateSampleData(name: string, data: ArrayLike<f64>): void {
  if (data === null || data === undefined || (!Array.isArray(data) && !ArrayBuffer.isView(data))) {
    throw new TypeError(`${name}: data must be an array or typed array`);
  }
}

/** Default initial bracket for log-tail inversion derived from finite support / mean / std. */
function initialBracket(
  bounds: readonly [f64, f64],
  mean: f64,
  std: f64,
  medianFn: () => f64
): { lo: f64; hi: f64 } {
  const [a, b] = bounds;
  if (Number.isFinite(a) && Number.isFinite(b)) {
    return { lo: a, hi: b };
  }
  const c = Number.isFinite(mean) ? mean : Number.isFinite(medianFn()) ? medianFn() : 0;
  const s = Number.isFinite(std) && std > 0 ? std : 1;
  if (Number.isFinite(a)) {
    const start = Math.max(a + 1e-6, c);
    return { lo: a, hi: start + s };
  }
  if (Number.isFinite(b)) {
    const start = Math.min(b - 1e-6, c);
    return { lo: start - s, hi: b };
  }
  return { lo: c - s, hi: c + s };
}

/**
 * Construct a complete {@link Distribution} object from a {@link DistributionSpec}.
 */
export function buildDistribution(spec: DistributionSpec): Distribution {
  const kind = spec.kind;
  const loc = spec.loc ?? 0;
  const scale = spec.scale ?? 1;
  const bounds: [f64, f64] = [spec.support[0], spec.support[1]];
  const pdf = spec.pdf;
  const logpdf = spec.logpdf;
  const pmf: (k: f64) => f64 = kind === 'discrete' ? pdf : (k: f64) => (Number.isNaN(k) ? NaN : 0);
  const logpmf: (k: f64) => f64 =
    kind === 'discrete' ? logpdf : (k: f64) => (Number.isNaN(k) ? NaN : -Infinity);
  const cdf = spec.cdf;
  const sf = spec.sf;
  const quantile = spec.quantile;

  const logcdf: (x: f64) => f64 =
    spec.logcdf ??
    ((x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      const p = cdf(x);
      if (p <= 0) return -Infinity;
      if (p >= 1) return 0;
      if (p > 0.5) return Math.log1p(-sf(x));
      return Math.log(p);
    });

  const logsf: (x: f64) => f64 =
    spec.logsf ??
    ((x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      const q = sf(x);
      if (q <= 0) return -Infinity;
      if (q >= 1) return 0;
      if (q > 0.5) return Math.log1p(-cdf(x));
      return Math.log(q);
    });

  const std = spec.variance >= 0 ? Math.sqrt(spec.variance) : NaN;
  const median = spec.median ?? (() => quantile(0.5));

  const isf: (q: f64) => f64 =
    spec.isf ??
    ((q: f64): f64 => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return bounds[1];
      if (q === 1) return bounds[0];
      if (kind === 'discrete') {
        return invertDiscreteIsf(q, sf, bounds[0], bounds[1], spec.mean);
      }
      if (q > 0.5) return quantile(1 - q);
      return invertContinuousLogTail(
        Math.log(q),
        logsf,
        true,
        bounds,
        initialBracket(bounds, spec.mean, std, median)
      );
    });

  const ilogcdf: (logp: f64) => f64 =
    spec.ilogcdf ??
    ((logp: f64): f64 => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return bounds[1];
      if (logp === -Infinity) return bounds[0];
      if (kind === 'discrete') {
        return invertDiscreteLogTail(logp, logcdf, false, bounds[0], bounds[1], spec.mean);
      }
      return invertContinuousLogTail(
        logp,
        logcdf,
        false,
        bounds,
        initialBracket(bounds, spec.mean, std, median)
      );
    });

  const ilogccdf: (logq: f64) => f64 =
    spec.ilogccdf ??
    ((logq: f64): f64 => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return bounds[0];
      if (logq === -Infinity) return bounds[1];
      if (kind === 'discrete') {
        return invertDiscreteLogTail(logq, logsf, true, bounds[0], bounds[1], spec.mean);
      }
      return invertContinuousLogTail(
        logq,
        logsf,
        true,
        bounds,
        initialBracket(bounds, spec.mean, std, median)
      );
    });

  const hazard: (x: f64) => f64 =
    spec.hazard ??
    ((x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      const lp = logpdf(x);
      if (lp === -Infinity) return 0;
      const ls = logsf(x);
      if (ls === -Infinity) return Infinity;
      return Math.exp(lp - ls);
    });

  const support = (): [f64, f64] => [bounds[0], bounds[1]];

  const expect: (fn?: (x: f64) => f64, opts?: ExpectOptions) => f64 =
    spec.expect ??
    ((fn: (x: f64) => f64 = (x) => x, opts: ExpectOptions = {}): f64 => {
      if (typeof fn !== 'function') {
        throw new TypeError(`expect: fn must be a function, got ${typeof fn}`);
      }
      const lb = opts.lb !== undefined ? Math.max(bounds[0], opts.lb) : bounds[0];
      const ub = opts.ub !== undefined ? Math.min(bounds[1], opts.ub) : bounds[1];
      const tol = opts.tol ?? 1e-10;
      if (Number.isNaN(lb) || Number.isNaN(ub)) return NaN;
      if (lb > ub) return 0;

      let value: f64;
      const center = Number.isFinite(spec.mean)
        ? spec.mean
        : Number.isFinite(spec.mode)
          ? spec.mode
          : 0;
      if (kind === 'discrete') {
        value = discreteSumExpect(fn, pdf, lb, ub, center, tol);
      } else {
        value = quadGK(
          (x) => {
            const d = pdf(x);
            if (d === 0) return 0;
            return fn(x) * d;
          },
          lb,
          ub,
          { absTol: tol, relTol: tol, maxSubdivisions: 256 },
          center
        );
      }

      if (opts.conditional) {
        let mass: f64;
        if (kind === 'discrete') {
          const lbMass = Number.isFinite(lb) ? cdf(Math.ceil(lb) - 1) : 0;
          const ubMass = Number.isFinite(ub) ? cdf(Math.floor(ub)) : 1;
          mass = ubMass - lbMass;
        } else {
          const fLb = cdf(lb);
          const fUb = cdf(ub);
          mass = fLb > 0.5 && fUb > 0.5 ? sf(lb) - sf(ub) : fUb - fLb;
        }
        return mass > 0 ? value / mass : NaN;
      }
      return value;
    });

  const entropy: () => f64 =
    spec.entropy ??
    (() => {
      const center = Number.isFinite(spec.mean)
        ? spec.mean
        : Number.isFinite(spec.mode)
          ? spec.mode
          : 0;
      if (kind === 'discrete') {
        return discreteSumExpect(
          (k) => {
            const lp = logpdf(k);
            return Number.isFinite(lp) ? -lp : 0;
          },
          pdf,
          bounds[0],
          bounds[1],
          center,
          1e-14
        );
      }
      return quadGK(
        (x) => {
          const d = pdf(x);
          if (d <= 0) return 0;
          const lp = logpdf(x);
          return Number.isFinite(lp) ? -d * lp : 0;
        },
        bounds[0],
        bounds[1],
        { absTol: 1e-11, relTol: 1e-10, maxSubdivisions: 256 },
        center
      );
    });

  const logentropy = (): Complex => {
    const h = entropy();
    if (Number.isNaN(h)) return new Complex(NaN, NaN);
    if (h > 0) return new Complex(Math.log(h), 0);
    if (h === 0) return new Complex(-Infinity, 0);
    return new Complex(Math.log(-h), Math.PI);
  };

  const rawMomentAt = (n: number): f64 => {
    if (n === 0) return 1;
    if (n === 1) return spec.mean;
    if (spec.rawMoment) return spec.rawMoment(n);
    if (n === 2) {
      if (!Number.isFinite(spec.mean)) return spec.variance;
      return spec.variance + spec.mean * spec.mean;
    }
    if (spec.centralMoment && Number.isFinite(spec.mean)) {
      let sum = 0;
      for (let k = 0; k <= n; k++) {
        const ck = k === 0 ? 1 : k === 1 ? 0 : spec.centralMoment(k);
        sum += chooseInt(n, k) * Math.pow(spec.mean, n - k) * ck;
      }
      return sum;
    }
    return expect((x) => Math.pow(x, n));
  };

  const centralMomentAt = (n: number): f64 => {
    if (n === 0) return 1;
    if (!Number.isFinite(spec.mean)) return NaN;
    if (n === 1) return 0;
    if (n === 2) return spec.variance;
    if (spec.centralMoment) return spec.centralMoment(n);
    if (n === 3 && Number.isFinite(spec.skewness) && Number.isFinite(std)) {
      return spec.skewness * std * std * std;
    }
    if (n === 4 && Number.isFinite(spec.kurtosis) && Number.isFinite(spec.variance)) {
      return (spec.kurtosis + 3) * spec.variance * spec.variance;
    }
    if (spec.rawMoment) {
      const raws = Array.from({ length: n }, (_, i) => rawMomentAt(i + 1));
      if (raws.every(Number.isFinite)) {
        return rawToCentralMoments(raws)[n - 1];
      }
    }
    const mu = spec.mean;
    return expect((x) => Math.pow(x - mu, n));
  };

  const moment = (order: number, opts: MomentOptions = {}): f64 => {
    assertMomentOrder('moment', order, 0);
    const momentKind = opts.kind ?? 'raw';
    if (momentKind !== 'raw' && momentKind !== 'central' && momentKind !== 'standardized') {
      throw new TypeError(
        `moment: kind must be 'raw', 'central', or 'standardized' (got "${String(momentKind)}")`
      );
    }
    if (order === 0) return 1;
    if (momentKind === 'raw') return rawMomentAt(order);
    if (momentKind === 'central') return centralMomentAt(order);
    // Standardized moment: centralMoment(order) / std^order
    if (!Number.isFinite(spec.mean) || !(std > 0) || !Number.isFinite(std)) return NaN;
    if (order === 1) return 0;
    if (order === 2) return 1;
    if (order === 3) return spec.skewness;
    if (order === 4) return spec.kurtosis + 3;
    return centralMomentAt(order) / Math.pow(std, order);
  };

  const lmoment: (order: number) => f64 =
    spec.lmoment ??
    ((order: number): f64 => {
      assertMomentOrder('lmoment', order, 1);
      if (order === 1) return spec.mean;
      if (!Number.isFinite(spec.mean)) return NaN;
      if (kind === 'discrete') {
        const center = Number.isFinite(spec.mean) ? spec.mean : 0;
        return discreteLMoment(pdf, cdf, bounds[0], bounds[1], center, order);
      }
      return continuousLMoment(ilogcdf, ilogccdf, order);
    });

  const interval = (confidence: f64): [f64, f64] => {
    if (typeof confidence !== 'number') {
      throw new TypeError(`interval: confidence must be a number, got ${typeof confidence}`);
    }
    if (Number.isNaN(confidence) || confidence < 0 || confidence > 1) return [NaN, NaN];
    if (confidence === 0) {
      const m = median();
      return [m, m];
    }
    if (confidence === 1) return [bounds[0], bounds[1]];
    const alpha = 0.5 * (1 - confidence);
    return [quantile(alpha), isf(alpha)];
  };

  const stats = (moments = 'mv'): DistributionStats => {
    if (typeof moments !== 'string') {
      throw new TypeError(`stats: moments must be a string, got ${typeof moments}`);
    }
    const out: DistributionStats = {};
    for (let i = 0; i < moments.length; i++) {
      const ch = moments[i];
      if (ch === 'm') out.mean = spec.mean;
      else if (ch === 'v') out.variance = spec.variance;
      else if (ch === 's') out.skewness = spec.skewness;
      else if (ch === 'k') out.kurtosis = spec.kurtosis;
      else {
        throw new RangeError(
          `stats: unknown moment flag "${ch}" in "${moments}" (expected characters from "mvsk")`
        );
      }
    }
    return out;
  };

  const logLikelihood = (data: ArrayLike<f64>): f64 => {
    validateSampleData('logLikelihood', data);
    let total = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (typeof v !== 'number') {
        throw new TypeError(`logLikelihood: data[${i}] must be a number`);
      }
      total += logpdf(v);
    }
    return total;
  };

  const nnlf = (data: ArrayLike<f64>): f64 => {
    validateSampleData('nnlf', data);
    return -logLikelihood(data);
  };

  const likelihood = (data: ArrayLike<f64>): f64 => {
    validateSampleData('likelihood', data);
    const ll = logLikelihood(data);
    return Number.isNaN(ll) ? NaN : Math.exp(ll);
  };

  const characteristicFunction: (t: f64) => Complex =
    spec.characteristicFunction ??
    ((t: f64): Complex => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      if (t === 0) return new Complex(1, 0);
      const re = expect((x) => Math.cos(t * x));
      const im = expect((x) => Math.sin(t * x));
      return new Complex(re, im);
    });

  const mgf: (t: f64) => f64 =
    spec.mgf ??
    ((t: f64): f64 => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      return expect((x) => Math.exp(t * x));
    });

  const cgf: (t: f64) => f64 = spec.cgf ?? ((t: f64): f64 => Math.log(mgf(t)));

  const cmgf: (t: f64) => f64 =
    spec.cmgf ??
    ((t: f64): f64 => {
      if (Number.isNaN(t) || !Number.isFinite(spec.mean)) return NaN;
      if (t === 0) return 1;
      const m = mgf(t);
      if (!Number.isFinite(m)) return m;
      return Math.exp(-t * spec.mean) * m;
    });

  const fmgf: (t: f64) => f64 =
    spec.fmgf ??
    ((t: f64): f64 => {
      if (Number.isNaN(t)) return NaN;
      if (t === 1) return 1;
      if (t > 0) return mgf(Math.log(t));
      if (kind === 'discrete') {
        return expect((k) => Math.pow(t, k));
      }
      return NaN;
    });

  const cumulant: (order: number) => f64 =
    spec.cumulant ??
    ((order: number): f64 => {
      assertMomentOrder('cumulant', order, 1);
      if (order === 1) return spec.mean;
      if (order === 2) return spec.variance;
      if (order === 3) return centralMomentAt(3);
      if (order === 4) {
        return Number.isFinite(spec.kurtosis) && Number.isFinite(spec.variance)
          ? spec.kurtosis * spec.variance * spec.variance
          : NaN;
      }
      const raws = Array.from({ length: order }, (_, i) => rawMomentAt(i + 1));
      if (!raws.every(Number.isFinite)) return NaN;
      return rawToCumulants(raws)[order - 1];
    });

  let built!: Distribution;
  const withLocScaleMethod = (shift: f64 = 0, factor: f64 = 1): Distribution =>
    withLocScale(built, shift, factor);

  built = _withSampleCount(
    {
      kind,
      loc,
      scale,
      pdf,
      pmf,
      logpdf,
      logpmf,
      cdf,
      logcdf,
      sf,
      ccdf: sf,
      logsf,
      logccdf: logsf,
      quantile,
      isf,
      iccdf: isf,
      ilogcdf,
      ilogccdf,
      hazard,
      mean: spec.mean,
      variance: spec.variance,
      std,
      standardDeviation: std,
      skewness: spec.skewness,
      kurtosis: spec.kurtosis,
      mode: spec.mode,
      median,
      entropy,
      logentropy,
      support,
      moment,
      lmoment,
      interval,
      expect,
      stats,
      nnlf,
      logLikelihood,
      likelihood,
      characteristicFunction,
      mgf,
      cmgf,
      cgf,
      fmgf,
      cumulant,
      withLocScale: withLocScaleMethod,
      sample: spec.sample,
      sampleN: spec.sampleN,
    },
    spec.drawBatch
  );

  return built;
}

/**
 * Wrap any {@link Distribution} `X` into the location-scale transformed distribution
 * `Y = loc + scale * X` (`scale > 0`, finite `loc` and `scale`).
 *
 * Preserves tail accuracy in `sf`, `logsf`, `isf`, `ilogcdf`, `ilogccdf` and transforms all
 * moments, cumulants, L-moments, entropy, support, generating functions, and samplers analytically.
 *
 * @param dist - Base distribution `X`
 * @param loc - Location shift (default `0`)
 * @param scale - Positive scale factor (default `1`)
 * @returns Transformed distribution `Y = loc + scale * X`
 */
export function withLocScale(dist: Distribution, loc: f64 = 0, scale: f64 = 1): Distribution {
  if (dist === null || typeof dist !== 'object' || typeof dist.cdf !== 'function') {
    throw new TypeError('withLocScale: first argument must be a Distribution object');
  }
  if (typeof loc !== 'number' || !Number.isFinite(loc)) {
    throw new RangeError(`withLocScale: loc must be a finite number (got ${String(loc)})`);
  }
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(
      `withLocScale: scale must be a finite positive number (got ${String(scale)})`
    );
  }
  if (loc === 0 && scale === 1) return dist;

  const isCont = dist.kind === 'continuous';
  const logScale = Math.log(scale);
  const [a, b] = dist.support();
  const newSupport: [f64, f64] = [loc + scale * a, loc + scale * b];

  return buildDistribution({
    kind: dist.kind,
    loc: dist.loc * scale + loc,
    scale: dist.scale * scale,
    support: newSupport,
    pdf: (y: f64) => {
      if (Number.isNaN(y)) return NaN;
      const x = (y - loc) / scale;
      return isCont ? dist.pdf(x) / scale : dist.pdf(x);
    },
    logpdf: (y: f64) => {
      if (Number.isNaN(y)) return NaN;
      const x = (y - loc) / scale;
      return isCont ? dist.logpdf(x) - logScale : dist.logpdf(x);
    },
    cdf: (y: f64) => (Number.isNaN(y) ? NaN : dist.cdf((y - loc) / scale)),
    logcdf: (y: f64) => (Number.isNaN(y) ? NaN : dist.logcdf((y - loc) / scale)),
    sf: (y: f64) => (Number.isNaN(y) ? NaN : dist.sf((y - loc) / scale)),
    logsf: (y: f64) => (Number.isNaN(y) ? NaN : dist.logsf((y - loc) / scale)),
    quantile: (p: f64) => {
      const q = dist.quantile(p);
      return Number.isNaN(q) ? NaN : loc + scale * q;
    },
    isf: (q: f64) => {
      const x = dist.isf(q);
      return Number.isNaN(x) ? NaN : loc + scale * x;
    },
    ilogcdf: (logp: f64) => {
      const x = dist.ilogcdf(logp);
      return Number.isNaN(x) ? NaN : loc + scale * x;
    },
    ilogccdf: (logq: f64) => {
      const x = dist.ilogccdf(logq);
      return Number.isNaN(x) ? NaN : loc + scale * x;
    },
    hazard: (y: f64) => {
      if (Number.isNaN(y)) return NaN;
      const x = (y - loc) / scale;
      return isCont ? dist.hazard(x) / scale : dist.hazard(x);
    },
    mean: loc + scale * dist.mean,
    variance: scale * scale * dist.variance,
    skewness: dist.skewness,
    kurtosis: dist.kurtosis,
    mode: loc + scale * dist.mode,
    median: () => loc + scale * dist.median(),
    entropy: () => (isCont ? dist.entropy() + logScale : dist.entropy()),
    rawMoment: (n: number) => {
      if (loc === 0) return Math.pow(scale, n) * dist.moment(n, { kind: 'raw' });
      let sum = 0;
      for (let k = 0; k <= n; k++) {
        sum +=
          chooseInt(n, k) *
          Math.pow(loc, n - k) *
          Math.pow(scale, k) *
          dist.moment(k, { kind: 'raw' });
      }
      return sum;
    },
    centralMoment: (n: number) => Math.pow(scale, n) * dist.moment(n, { kind: 'central' }),
    lmoment: (order: number) => {
      assertMomentOrder('lmoment', order, 1);
      return order === 1 ? loc + scale * dist.lmoment(1) : scale * dist.lmoment(order);
    },
    expect: (fn = (y) => y, opts: ExpectOptions = {}) => {
      const transformedOpts: ExpectOptions = {
        lb: opts.lb !== undefined ? (opts.lb - loc) / scale : undefined,
        ub: opts.ub !== undefined ? (opts.ub - loc) / scale : undefined,
        conditional: opts.conditional,
        tol: opts.tol,
      };
      return dist.expect((x) => fn(loc + scale * x), transformedOpts);
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      const base = dist.characteristicFunction(scale * t);
      const phase = new Complex(Math.cos(loc * t), Math.sin(loc * t));
      return phase.mul(base);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      return Math.exp(loc * t) * dist.mgf(scale * t);
    },
    cmgf: (t: f64) => dist.cmgf(scale * t),
    cgf: (t: f64) => (t === 0 ? 0 : loc * t + dist.cgf(scale * t)),
    fmgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 1) return 1;
      if (t > 0) return Math.pow(t, loc) * dist.fmgf(Math.pow(t, scale));
      if (dist.kind === 'discrete' && scale === 1 && Number.isInteger(loc)) {
        return Math.pow(t, loc) * dist.fmgf(t);
      }
      return NaN;
    },
    cumulant: (order: number) => {
      assertMomentOrder('cumulant', order, 1);
      return order === 1
        ? loc + scale * dist.cumulant(1)
        : Math.pow(scale, order) * dist.cumulant(order);
    },
    sample: () => loc + scale * dist.sample(),
    drawBatch: (count: number, rng: () => number): Float64Array => {
      const base = dist.sampleWith
        ? dist.sampleWith(rng, count)
        : Float64Array.from({ length: count }, () => dist.quantile(rng()));
      const out = new Float64Array(count);
      for (let i = 0; i < count; i++) {
        out[i] = loc + scale * base[i];
      }
      return out;
    },
    sampleN: async (n: number, opts?: SampleNOptions) => {
      const arr = await dist.sampleN(n, opts);
      for (let i = 0; i < arr.length; i++) {
        arr[i] = loc + scale * arr[i];
      }
      return arr;
    },
  });
}
