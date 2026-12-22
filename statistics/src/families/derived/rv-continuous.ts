import { type Distribution, type SampleNOptions, type f64 } from '../types.js';
import { _contSample, _sampleNDispatch } from '../sampling.js';
import { buildDistribution, withLocScale } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { invertContinuousLogTail } from '../family-core/tail-math.js';

/**
 * Specification for a user-defined continuous probability distribution ({@link rvContinuous}).
 * Supply at least one of `pdf`, `logpdf`, or `cdf`. Missing functions are derived automatically
 * via Gauss-Kronrod quadrature, central finite differences, or bracketed monotone inversion.
 */
export interface RvContinuousSpec {
  /** Optional descriptive name. */
  name?: string;
  /** Support interval `[a, b]` (defaults to `[-Infinity, Infinity]`). */
  support?: readonly [f64, f64];
  /** Location shift applied on top of the base distribution (default `0`). */
  loc?: f64;
  /** Scale factor applied on top of the base distribution (default `1`). */
  scale?: f64;
  /** Probability density function on `support`. */
  pdf?: (x: f64) => f64;
  /** Log probability density function on `support`. */
  logpdf?: (x: f64) => f64;
  /** Cumulative distribution function. */
  cdf?: (x: f64) => f64;
  /** Survival function `1 - cdf(x)` (directly accurate in the upper tail). */
  sf?: (x: f64) => f64;
  /** Quantile (inverse CDF) function. */
  quantile?: (p: f64) => f64;
  /** Optional known mean (computed by quadrature if omitted). */
  mean?: f64;
  /** Optional known variance (computed by quadrature if omitted). */
  variance?: f64;
  /** Optional known skewness (computed by quadrature if omitted). */
  skewness?: f64;
  /** Optional known excess kurtosis (computed by quadrature if omitted). */
  kurtosis?: f64;
  /** Optional known mode (estimated numerically if omitted). */
  mode?: f64;
  /** Optional custom sampler. */
  sample?: () => f64;
}

/**
 * Create a custom continuous {@link Distribution} from user-supplied `pdf`, `logpdf`, and/or `cdf`
 * (analogous to `scipy.stats.rv_continuous`).
 *
 * @param spec - Continuous distribution specification
 * @returns Full {@link Distribution} object with `pdf`, `logpdf`, `cdf`, `sf`, `quantile`, `isf`, moments, entropy, and sampling
 */
export function rvContinuous(spec: RvContinuousSpec): Distribution {
  if (spec === null || typeof spec !== 'object') {
    throw new TypeError('rvContinuous: spec must be an object');
  }
  if (
    typeof spec.pdf !== 'function' &&
    typeof spec.logpdf !== 'function' &&
    typeof spec.cdf !== 'function'
  ) {
    throw new TypeError('rvContinuous: supply at least one of pdf, logpdf, or cdf');
  }

  const support: [f64, f64] = spec.support
    ? [spec.support[0], spec.support[1]]
    : [-Infinity, Infinity];
  const [a, b] = support;
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    Number.isNaN(a) ||
    Number.isNaN(b) ||
    !(a < b)
  ) {
    throw new RangeError('rvContinuous: support must satisfy a < b');
  }

  const loc = spec.loc ?? 0;
  const scale = spec.scale ?? 1;
  if (!Number.isFinite(loc)) throw new RangeError('rvContinuous: loc must be finite');
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError('rvContinuous: scale must be finite and positive');
  }

  const pdfFn: (x: f64) => f64 =
    spec.pdf !== undefined
      ? (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          if (x < a || x > b) return 0;
          return spec.pdf!(x);
        }
      : spec.logpdf !== undefined
        ? (x: f64) => {
            if (Number.isNaN(x)) return NaN;
            if (x < a || x > b) return 0;
            const lp = spec.logpdf!(x);
            return lp === -Infinity ? 0 : Math.exp(lp);
          }
        : (x: f64) => {
            if (Number.isNaN(x)) return NaN;
            if (x < a || x > b) return 0;
            const h = 1e-6 * Math.max(1, Math.abs(x));
            const lo = Math.max(a, x - h);
            const hi = Math.min(b, x + h);
            return Math.max(0, (spec.cdf!(hi) - spec.cdf!(lo)) / (hi - lo));
          };

  const logpdfFn: (x: f64) => f64 =
    spec.logpdf !== undefined
      ? (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          if (x < a || x > b) return -Infinity;
          return spec.logpdf!(x);
        }
      : (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          const d = pdfFn(x);
          return d <= 0 ? -Infinity : Math.log(d);
        };

  const centerHint =
    Number.isFinite(a) && Number.isFinite(b)
      ? 0.5 * (a + b)
      : Number.isFinite(a)
        ? a + 1
        : Number.isFinite(b)
          ? b - 1
          : 0;

  const cdfFn: (x: f64) => f64 =
    spec.cdf !== undefined
      ? (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          if (x <= a) return 0;
          if (x >= b) return 1;
          return Math.min(1, Math.max(0, spec.cdf!(x)));
        }
      : (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          if (x <= a) return 0;
          if (x >= b) return 1;
          return Math.min(
            1,
            Math.max(0, quadGK(pdfFn, a, x, { absTol: 1e-11, relTol: 1e-10 }, centerHint))
          );
        };

  const sfFn: (x: f64) => f64 =
    spec.sf !== undefined
      ? (x: f64) => {
          if (Number.isNaN(x)) return NaN;
          if (x <= a) return 1;
          if (x >= b) return 0;
          return Math.min(1, Math.max(0, spec.sf!(x)));
        }
      : spec.cdf !== undefined
        ? (x: f64) => {
            if (Number.isNaN(x)) return NaN;
            if (x <= a) return 1;
            if (x >= b) return 0;
            return Math.min(1, Math.max(0, 1 - spec.cdf!(x)));
          }
        : (x: f64) => {
            if (Number.isNaN(x)) return NaN;
            if (x <= a) return 1;
            if (x >= b) return 0;
            return Math.min(
              1,
              Math.max(0, quadGK(pdfFn, x, b, { absTol: 1e-11, relTol: 1e-10 }, centerHint))
            );
          };

  const mean =
    spec.mean !== undefined
      ? spec.mean
      : quadGK((x) => x * pdfFn(x), a, b, { absTol: 1e-11, relTol: 1e-10 }, centerHint);

  const momentCenter = Number.isFinite(mean) ? mean : centerHint;
  const variance =
    spec.variance !== undefined
      ? spec.variance
      : Number.isFinite(mean)
        ? quadGK(
            (x) => {
              const d = x - mean;
              return d * d * pdfFn(x);
            },
            a,
            b,
            { absTol: 1e-11, relTol: 1e-10 },
            momentCenter
          )
        : NaN;

  const std = variance >= 0 ? Math.sqrt(variance) : NaN;
  const skewness =
    spec.skewness !== undefined
      ? spec.skewness
      : Number.isFinite(mean) && std > 0 && Number.isFinite(std)
        ? quadGK(
            (x) => {
              const z = (x - mean) / std;
              return z * z * z * pdfFn(x);
            },
            a,
            b,
            { absTol: 1e-10, relTol: 1e-9 },
            momentCenter
          )
        : NaN;

  const kurtosis =
    spec.kurtosis !== undefined
      ? spec.kurtosis
      : Number.isFinite(mean) && std > 0 && Number.isFinite(std)
        ? quadGK(
            (x) => {
              const z = (x - mean) / std;
              return z * z * z * z * pdfFn(x);
            },
            a,
            b,
            { absTol: 1e-10, relTol: 1e-9 },
            momentCenter
          ) - 3
        : NaN;

  const initialLo = Number.isFinite(a)
    ? a
    : momentCenter - (Number.isFinite(std) && std > 0 ? std : 1);
  const initialHi = Number.isFinite(b)
    ? b
    : momentCenter + (Number.isFinite(std) && std > 0 ? std : 1);

  const quantileFn: (p: f64) => f64 =
    spec.quantile !== undefined
      ? (p: f64) => {
          if (Number.isNaN(p)) return NaN;
          if (p <= 0) return a;
          if (p >= 1) return b;
          return spec.quantile!(p);
        }
      : (p: f64) => {
          if (Number.isNaN(p)) return NaN;
          if (p <= 0) return a;
          if (p >= 1) return b;
          if (p > 0.5) {
            return invertContinuousLogTail(
              Math.log1p(-p),
              (x) => {
                const s = sfFn(x);
                return s <= 0 ? -Infinity : Math.log(s);
              },
              true,
              support,
              { lo: initialLo, hi: initialHi }
            );
          }
          return invertContinuousLogTail(
            Math.log(p),
            (x) => {
              const c = cdfFn(x);
              return c <= 0 ? -Infinity : Math.log(c);
            },
            false,
            support,
            { lo: initialLo, hi: initialHi }
          );
        };

  // Estimate mode via coarse grid + golden-section search if not supplied.
  let modeVal = spec.mode;
  if (modeVal === undefined) {
    const loM = Number.isFinite(a)
      ? a
      : momentCenter - 4 * (Number.isFinite(std) && std > 0 ? std : 1);
    const hiM = Number.isFinite(b)
      ? b
      : momentCenter + 4 * (Number.isFinite(std) && std > 0 ? std : 1);
    const gridN = 64;
    let bestX = 0.5 * (loM + hiM);
    let bestF = -Infinity;
    for (let i = 0; i <= gridN; i++) {
      const xi = loM + ((hiM - loM) * i) / gridN;
      const fi = pdfFn(xi);
      if (fi > bestF) {
        bestF = fi;
        bestX = xi;
      }
    }
    const step = (hiM - loM) / gridN;
    let gLo = Math.max(a, bestX - step);
    let gHi = Math.min(b, bestX + step);
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let iter = 0; iter < 50; iter++) {
      const x1 = gHi - phi * (gHi - gLo);
      const x2 = gLo + phi * (gHi - gLo);
      if (pdfFn(x1) < pdfFn(x2)) gLo = x1;
      else gHi = x2;
    }
    modeVal = 0.5 * (gLo + gHi);
  }

  const base = buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support,
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: cdfFn,
    sf: sfFn,
    quantile: quantileFn,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
    sample: spec.sample ?? (() => _contSample(quantileFn, Math.random)),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = _contSample(quantileFn, rng);
        return out;
      }),
  });

  return loc !== 0 || scale !== 1 ? withLocScale(base, loc, scale) : base;
}
