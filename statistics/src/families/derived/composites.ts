import { Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type SampleNOptions, type f64 } from '../types.js';
import { _sampleNDispatch } from '../sampling.js';
import { buildDistribution } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import {
  invertContinuousLogTail,
  invertDiscreteIsf,
  invertDiscreteQuantile,
  logSumExpArray,
} from '../family-core/tail-math.js';

/** Specification for a smooth monotone transformation `Y = forward(X)` ({@link transformedDist}). */
export interface TransformedDistSpec {
  /** Forward monotone bijection `y = g(x)`. */
  forward: (x: f64) => f64;
  /** Inverse function `x = g^{-1}(y)`. */
  inverse: (y: f64) => f64;
  /** Derivative `(g^{-1})'(y)` (optional; estimated by central difference if omitted). */
  inverseDerivative?: (y: f64) => f64;
  /** Monotonicity direction (default `'increasing'`). */
  monotonic?: 'increasing' | 'decreasing';
  /** Optional explicit support `[a, b]` of `Y` (computed from `forward` of base support if omitted). */
  support?: readonly [f64, f64];
}

/**
 * Create a finite mixture distribution `sum_i weights[i] * components[i]`.
 *
 * Weights must be non-negative and sum to a positive total (automatically normalized if not
 * already unit-sum). Supports both continuous and discrete mixtures.
 *
 * @param components - Non-empty array of {@link Distribution} components
 * @param weights - Non-negative mixing weights (same length as `components`)
 * @returns Mixture {@link Distribution} object
 */
export function mixtureDist(
  components: readonly Distribution[],
  weights: readonly f64[]
): Distribution {
  if (!Array.isArray(components) || components.length === 0) {
    throw new RangeError('mixtureDist: components must be a non-empty array');
  }
  if (!Array.isArray(weights) || weights.length !== components.length) {
    throw new RangeError('mixtureDist: weights must have the same length as components');
  }

  let totalW = 0;
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i];
    if (typeof w !== 'number' || Number.isNaN(w) || w < 0) {
      throw new RangeError(`mixtureDist: weights[${i}] must be non-negative`);
    }
    totalW += w;
  }
  if (!(totalW > 0)) {
    throw new RangeError('mixtureDist: weights must have a positive sum');
  }

  const m = components.length;
  const ws = new Float64Array(m);
  const logWs = new Float64Array(m);
  const cumW = new Float64Array(m);
  let acc = 0;
  for (let i = 0; i < m; i++) {
    ws[i] = weights[i] / totalW;
    logWs[i] = ws[i] > 0 ? Math.log(ws[i]) : -Infinity;
    acc += ws[i];
    cumW[i] = i === m - 1 ? 1 : acc;
  }

  const allDiscrete = components.every((d) => d.kind === 'discrete');
  const kind = allDiscrete ? 'discrete' : 'continuous';

  let supLo = Infinity;
  let supHi = -Infinity;
  let mean = 0;
  for (let i = 0; i < m; i++) {
    if (ws[i] === 0) continue;
    const [a, b] = components[i].support();
    if (a < supLo) supLo = a;
    if (b > supHi) supHi = b;
    mean += ws[i] * components[i].mean;
  }
  const support: [f64, f64] = [supLo, supHi];

  // Law of total variance: Var(Y) = sum w_i (Var_i + (mu_i - mu)^2)
  let variance = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < m; i++) {
    if (ws[i] === 0) continue;
    const d = components[i];
    const delta = d.mean - mean;
    const v = d.variance;
    variance += ws[i] * (v + delta * delta);
    const c3 = d.moment(3, { kind: 'central' });
    const c4 = d.moment(4, { kind: 'central' });
    m3 += ws[i] * (c3 + 3 * delta * v + delta * delta * delta);
    m4 += ws[i] * (c4 + 4 * delta * c3 + 6 * delta * delta * v + delta ** 4);
  }
  const std = variance >= 0 ? Math.sqrt(variance) : NaN;
  const skewness = std > 0 && Number.isFinite(std) ? m3 / (std * std * std) : NaN;
  const kurtosis = variance > 0 && Number.isFinite(variance) ? m4 / (variance * variance) - 3 : NaN;

  const pdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let sum = 0;
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) sum += ws[i] * components[i].pdf(x);
    }
    return sum;
  };
  const logpdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const terms: f64[] = [];
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) terms.push(logWs[i] + components[i].logpdf(x));
    }
    return logSumExpArray(terms);
  };
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let sum = 0;
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) sum += ws[i] * components[i].cdf(x);
    }
    return Math.min(1, Math.max(0, sum));
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let sum = 0;
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) sum += ws[i] * components[i].sf(x);
    }
    return Math.min(1, Math.max(0, sum));
  };
  const logcdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const terms: f64[] = [];
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) terms.push(logWs[i] + components[i].logcdf(x));
    }
    return Math.min(0, logSumExpArray(terms));
  };
  const logsfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const terms: f64[] = [];
    for (let i = 0; i < m; i++) {
      if (ws[i] > 0) terms.push(logWs[i] + components[i].logsf(x));
    }
    return Math.min(0, logSumExpArray(terms));
  };

  // Mode estimate: highest pdf among component modes.
  let modeVal = components[0].mode;
  let modePdf = -1;
  for (let i = 0; i < m; i++) {
    if (ws[i] === 0) continue;
    const cand = components[i].mode;
    if (Number.isFinite(cand)) {
      const f = pdfFn(cand);
      if (f > modePdf) {
        modePdf = f;
        modeVal = cand;
      }
    }
  }

  const initLo = Number.isFinite(supLo)
    ? supLo
    : mean - (Number.isFinite(std) && std > 0 ? std : 1);
  const initHi = Number.isFinite(supHi)
    ? supHi
    : mean + (Number.isFinite(std) && std > 0 ? std : 1);

  const integerInversion = allDiscrete && Number.isFinite(supLo);
  const start = Number.isFinite(mean) ? mean : modeVal;
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return supLo;
    if (p >= 1) return supHi;
    if (integerInversion) return invertDiscreteQuantile(p, cdfFn, supLo, supHi, start);
    if (p > 0.5) {
      return invertContinuousLogTail(Math.log1p(-p), logsfFn, true, support, {
        lo: initLo,
        hi: initHi,
      });
    }
    return invertContinuousLogTail(Math.log(p), logcdfFn, false, support, {
      lo: initLo,
      hi: initHi,
    });
  };

  const pickComponent = (u: f64): number => {
    for (let i = 0; i < m; i++) {
      if (u <= cumW[i]) return i;
    }
    return m - 1;
  };

  // A draw picks a component first: the quantile of the mixture itself needs a root search.
  const drawBatch = (count: number, rng: () => number): Float64Array => {
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      const idx = pickComponent(rng());
      out[i] = components[idx].quantile(rng());
    }
    return out;
  };

  return buildDistribution({
    kind,
    loc: 0,
    scale: 1,
    support,
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: cdfFn,
    logcdf: logcdfFn,
    sf: sfFn,
    logsf: logsfFn,
    quantile: quantileFn,
    isf: integerInversion
      ? (q: f64) => {
          if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
          return invertDiscreteIsf(q, sfFn, supLo, supHi, start);
        }
      : undefined,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
    rawMoment: (n: number) => {
      let sum = 0;
      for (let i = 0; i < m; i++) {
        if (ws[i] > 0) sum += ws[i] * components[i].moment(n, { kind: 'raw' });
      }
      return sum;
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      let re = 0;
      let im = 0;
      for (let i = 0; i < m; i++) {
        if (ws[i] === 0) continue;
        const c = components[i].characteristicFunction(t);
        re += ws[i] * c.re;
        im += ws[i] * c.im;
      }
      return new Complex(re, im);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      let sum = 0;
      for (let i = 0; i < m; i++) {
        if (ws[i] > 0) sum += ws[i] * components[i].mgf(t);
      }
      return sum;
    },
    cgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const logs = components.map((c, i) => (ws[i] > 0 ? Math.log(ws[i]) + c.cgf(t) : -Infinity));
      const top = Math.max(...logs);
      if (!Number.isFinite(top)) return top;
      return top + Math.log(logs.reduce((sum, v) => sum + Math.exp(v - top), 0));
    },
    sample: () => components[pickComponent(Math.random())].sample(),
    drawBatch,
    sampleN: async (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, drawBatch),
  });
}

/**
 * Create a smoothly transformed continuous distribution `Y = forward(X)` via the change-of-variables
 * formula `f_Y(y) = f_X(g^{-1}(y)) * |(g^{-1})'(y)|`.
 *
 * @param dist - Base continuous distribution `X`
 * @param spec - Transformation specification (`forward`, `inverse`, optional `inverseDerivative`, `monotonic`, `support`)
 * @returns Transformed {@link Distribution} object
 */
export function transformedDist(dist: Distribution, spec: TransformedDistSpec): Distribution {
  if (dist === null || typeof dist !== 'object' || typeof dist.cdf !== 'function') {
    throw new TypeError('transformedDist: first argument must be a Distribution');
  }
  if (
    spec === null ||
    typeof spec !== 'object' ||
    typeof spec.forward !== 'function' ||
    typeof spec.inverse !== 'function'
  ) {
    throw new TypeError('transformedDist: spec must provide forward and inverse functions');
  }

  const decreasing = spec.monotonic === 'decreasing';
  const [baseA, baseB] = dist.support();
  let support: [f64, f64];
  if (spec.support) {
    support = [spec.support[0], spec.support[1]];
  } else {
    const fa = spec.forward(baseA);
    const fb = spec.forward(baseB);
    support = decreasing ? [fb, fa] : [fa, fb];
  }
  const [a, b] = support;
  if (!(a < b)) {
    throw new RangeError('transformedDist: support lower bound must be less than upper bound');
  }

  const invDeriv: (y: f64) => f64 =
    spec.inverseDerivative ??
    ((y: f64) => {
      const h = 1e-6 * Math.max(1, Math.abs(y));
      return (spec.inverse(y + h) - spec.inverse(y - h)) / (2 * h);
    });

  const pdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y < a || y > b) return 0;
    const x = spec.inverse(y);
    const jac = Math.abs(invDeriv(y));
    return dist.pdf(x) * jac;
  };
  const logpdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y < a || y > b) return -Infinity;
    const x = spec.inverse(y);
    const jac = Math.abs(invDeriv(y));
    if (jac <= 0) return -Infinity;
    return dist.logpdf(x) + Math.log(jac);
  };
  const cdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y <= a) return 0;
    if (y >= b) return 1;
    const x = spec.inverse(y);
    return decreasing ? dist.sf(x) : dist.cdf(x);
  };
  const sfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y <= a) return 1;
    if (y >= b) return 0;
    const x = spec.inverse(y);
    return decreasing ? dist.cdf(x) : dist.sf(x);
  };
  const logcdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y <= a) return -Infinity;
    if (y >= b) return 0;
    const x = spec.inverse(y);
    return decreasing ? dist.logsf(x) : dist.logcdf(x);
  };
  const logsfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y <= a) return 0;
    if (y >= b) return -Infinity;
    const x = spec.inverse(y);
    return decreasing ? dist.logcdf(x) : dist.logsf(x);
  };

  const mean = dist.expect((x) => spec.forward(x));
  const variance = Number.isFinite(mean)
    ? dist.expect((x) => {
        const d = spec.forward(x) - mean;
        return d * d;
      })
    : NaN;
  const std = variance >= 0 ? Math.sqrt(variance) : NaN;
  const skewness =
    Number.isFinite(mean) && std > 0 && Number.isFinite(std)
      ? dist.expect((x) => {
          const z = (spec.forward(x) - mean) / std;
          return z * z * z;
        })
      : NaN;
  const kurtosis =
    Number.isFinite(mean) && std > 0 && Number.isFinite(std)
      ? dist.expect((x) => {
          const z = (spec.forward(x) - mean) / std;
          return z * z * z * z;
        }) - 3
      : NaN;

  return buildDistribution({
    kind: dist.kind,
    loc: 0,
    scale: 1,
    support,
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: cdfFn,
    logcdf: logcdfFn,
    sf: sfFn,
    logsf: logsfFn,
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return a;
      if (p >= 1) return b;
      return decreasing ? spec.forward(dist.isf(p)) : spec.forward(dist.quantile(p));
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return b;
      if (q === 1) return a;
      return decreasing ? spec.forward(dist.quantile(q)) : spec.forward(dist.isf(q));
    },
    ilogcdf: (logp: f64) => {
      if (Number.isNaN(logp) || logp > 0) return NaN;
      if (logp === 0) return b;
      if (logp === -Infinity) return a;
      return decreasing ? spec.forward(dist.ilogccdf(logp)) : spec.forward(dist.ilogcdf(logp));
    },
    ilogccdf: (logq: f64) => {
      if (Number.isNaN(logq) || logq > 0) return NaN;
      if (logq === 0) return a;
      if (logq === -Infinity) return b;
      return decreasing ? spec.forward(dist.ilogcdf(logq)) : spec.forward(dist.ilogccdf(logq));
    },
    mean,
    variance,
    skewness,
    kurtosis,
    mode: spec.forward(dist.mode),
    median: () => spec.forward(dist.median()),
    sample: () => spec.forward(dist.sample()),
    sampleN: async (n: number, opts?: SampleNOptions) => {
      const arr = await dist.sampleN(n, opts);
      for (let i = 0; i < arr.length; i++) arr[i] = spec.forward(arr[i]);
      return arr;
    },
  });
}

/**
 * Truncate a distribution `X` to the interval `[low, high]`, conditioning on `low <= X <= high`.
 *
 * @param dist - Base distribution
 * @param low - Lower truncation bound (may be `-Infinity`)
 * @param high - Upper truncation bound (may be `Infinity`)
 * @returns Truncated {@link Distribution} object
 */
export function truncatedDist(dist: Distribution, low: f64, high: f64): Distribution {
  if (dist === null || typeof dist !== 'object' || typeof dist.cdf !== 'function') {
    throw new TypeError('truncatedDist: first argument must be a Distribution');
  }
  if (
    typeof low !== 'number' ||
    typeof high !== 'number' ||
    Number.isNaN(low) ||
    Number.isNaN(high) ||
    !(low < high)
  ) {
    throw new RangeError('truncatedDist: require low < high');
  }
  const [baseA, baseB] = dist.support();
  const a = Math.max(baseA, low);
  const b = Math.min(baseB, high);

  const fLow =
    dist.kind === 'discrete' && Number.isFinite(a) ? dist.cdf(Math.ceil(a) - 1) : dist.cdf(a);
  const fHigh = dist.cdf(b);
  const sLow =
    dist.kind === 'discrete' && Number.isFinite(a) ? dist.sf(Math.ceil(a) - 1) : dist.sf(a);
  const sHigh = dist.sf(b);
  const mass = fLow > 0.5 && fHigh > 0.5 ? sLow - sHigh : fHigh - fLow;
  if (!(mass > 0)) {
    throw new RangeError('truncatedDist: truncation interval has zero probability mass');
  }
  const logMass = Math.log(mass);

  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < a || (dist.kind === 'continuous' && x === a)) return 0;
    if (x >= b) return 1;
    const num = fLow > 0.5 ? sLow - dist.sf(x) : dist.cdf(x) - fLow;
    return Math.min(1, Math.max(0, num / mass));
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x < a || (dist.kind === 'continuous' && x === a)) return 1;
    if (x >= b) return 0;
    // Above the median of the base law, 1 - cdf cancels and the tail difference does not.
    const upper = dist.sf(x);
    const num = upper < 0.5 ? upper - sHigh : fHigh - dist.cdf(x);
    return Math.min(1, Math.max(0, num / mass));
  };
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return a;
    if (p >= 1) return b;
    const raw = fLow > 0.5 ? dist.isf(sLow - p * mass) : dist.quantile(fLow + p * mass);
    return Math.min(b, Math.max(a, raw));
  };
  const isfFn = (q: f64): f64 => {
    if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
    if (q === 0) return b;
    if (q === 1) return a;
    const upper = sHigh + q * mass;
    const raw = upper < 0.5 ? dist.isf(upper) : dist.quantile(fHigh - q * mass);
    return Math.min(b, Math.max(a, raw));
  };

  const mean = dist.expect((x) => x, { lb: a, ub: b, conditional: true });
  const variance = dist.expect((x) => (x - mean) * (x - mean), { lb: a, ub: b, conditional: true });
  const std = variance >= 0 ? Math.sqrt(variance) : NaN;
  const skewness =
    std > 0 && Number.isFinite(std)
      ? dist.expect((x) => Math.pow((x - mean) / std, 3), { lb: a, ub: b, conditional: true })
      : NaN;
  const kurtosis =
    std > 0 && Number.isFinite(std)
      ? dist.expect((x) => Math.pow((x - mean) / std, 4), { lb: a, ub: b, conditional: true }) - 3
      : NaN;
  const modeVal = Math.min(b, Math.max(a, dist.mode));

  return buildDistribution({
    kind: dist.kind,
    loc: 0,
    scale: 1,
    support: [a, b],
    pdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < a || x > b) return 0;
      return dist.pdf(x) / mass;
    },
    logpdf: (x: f64) => {
      if (Number.isNaN(x)) return NaN;
      if (x < a || x > b) return -Infinity;
      return dist.logpdf(x) - logMass;
    },
    cdf: cdfFn,
    sf: sfFn,
    quantile: quantileFn,
    isf: isfFn,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
    sample: () => quantileFn(Math.random()),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = quantileFn(rng());
        return out;
      }),
  });
}

/**
 * Create a censored (clamped) distribution `Y = min(max(X, low), high)` (Wolfram `CensoredDistribution`).
 *
 * Probability mass below `low` concentrates at `low`, and mass above `high` concentrates at `high`.
 *
 * @param dist - Base distribution `X`
 * @param low - Left censoring threshold (may be `-Infinity`)
 * @param high - Right censoring threshold (may be `Infinity`)
 * @returns Censored {@link Distribution} object
 */
export function censoredDist(dist: Distribution, low: f64, high: f64): Distribution {
  if (dist === null || typeof dist !== 'object' || typeof dist.cdf !== 'function') {
    throw new TypeError('censoredDist: first argument must be a Distribution');
  }
  if (
    typeof low !== 'number' ||
    typeof high !== 'number' ||
    Number.isNaN(low) ||
    Number.isNaN(high) ||
    !(low < high)
  ) {
    throw new RangeError('censoredDist: require low < high');
  }
  const [baseA, baseB] = dist.support();
  const a = Math.max(baseA, low);
  const b = Math.min(baseB, high);
  const pLow = Number.isFinite(low) ? dist.cdf(low) : 0;
  const pHigh = Number.isFinite(high) ? dist.sf(high) : 0;

  // Exact expectation E[g(Y)] = g(low)*P(X <= low) + int_{low}^{high} g(x) f(x) dx + g(high)*P(X > high)
  const censoredExpect = (fn: (y: f64) => f64): f64 => {
    let total = 0;
    if (pLow > 0) total += fn(low) * pLow;
    if (pHigh > 0) total += fn(high) * pHigh;
    if (dist.kind === 'discrete') {
      const start = Number.isFinite(low) ? Math.floor(low) + 1 : baseA;
      const end = Number.isFinite(high) ? Math.ceil(high) - 1 : baseB;
      if (start <= end) {
        total += dist.expect(fn, { lb: start, ub: end });
      }
    } else {
      total += quadGK((x) => fn(x) * dist.pdf(x), a, b, { absTol: 1e-11, relTol: 1e-10 });
    }
    return total;
  };

  const mean = censoredExpect((y) => y);
  const variance = censoredExpect((y) => (y - mean) * (y - mean));
  const std = variance >= 0 ? Math.sqrt(variance) : NaN;
  const skewness = std > 0 ? censoredExpect((y) => Math.pow((y - mean) / std, 3)) : NaN;
  const kurtosis = std > 0 ? censoredExpect((y) => Math.pow((y - mean) / std, 4)) - 3 : NaN;

  const pdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y < a || y > b) return 0;
    if (Number.isFinite(low) && y === low) return pLow;
    if (Number.isFinite(high) && y === high) return pHigh;
    return dist.pdf(y);
  };
  const cdfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y < a) return 0;
    if (y >= b) return 1;
    return dist.cdf(y);
  };
  const sfFn = (y: f64): f64 => {
    if (Number.isNaN(y)) return NaN;
    if (y < a) return 1;
    if (y >= b) return 0;
    return dist.sf(y);
  };

  return buildDistribution({
    kind: dist.kind,
    loc: 0,
    scale: 1,
    support: [a, b],
    pdf: pdfFn,
    logpdf: (y: f64) => {
      if (Number.isNaN(y)) return NaN;
      const d = pdfFn(y);
      return d <= 0 ? -Infinity : Math.log(d);
    },
    cdf: cdfFn,
    sf: sfFn,
    quantile: (p: f64) => {
      if (Number.isNaN(p)) return NaN;
      if (p <= 0) return a;
      if (p >= 1) return b;
      return Math.min(b, Math.max(a, dist.quantile(p)));
    },
    isf: (q: f64) => {
      if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
      if (q === 0) return b;
      if (q === 1) return a;
      return Math.min(b, Math.max(a, dist.isf(q)));
    },
    mean,
    variance,
    skewness,
    kurtosis,
    mode: Math.min(b, Math.max(a, dist.mode)),
    expect: (fn = (y) => y, opts) => {
      if (!opts || (opts.lb === undefined && opts.ub === undefined && !opts.conditional)) {
        return censoredExpect(fn);
      }
      const lb = opts.lb ?? a;
      const ub = opts.ub ?? b;
      let val = 0;
      if (pLow > 0 && low >= lb && low <= ub) val += fn(low) * pLow;
      if (pHigh > 0 && high >= lb && high <= ub) val += fn(high) * pHigh;
      const intLo = Math.max(a, lb);
      const intHi = Math.min(b, ub);
      if (intLo < intHi) {
        val += quadGK((x) => fn(x) * dist.pdf(x), intLo, intHi, {
          absTol: opts.tol ?? 1e-10,
          relTol: opts.tol ?? 1e-10,
        });
      }
      if (opts.conditional) {
        const mass = cdfFn(ub) - (lb > a ? cdfFn(lb) : 0);
        return mass > 0 ? val / mass : NaN;
      }
      return val;
    },
    sample: () => Math.min(b, Math.max(a, dist.sample())),
    sampleN: async (n: number, opts?: SampleNOptions) => {
      const arr = await dist.sampleN(n, opts);
      for (let i = 0; i < arr.length; i++) arr[i] = Math.min(b, Math.max(a, arr[i]));
      return arr;
    },
  });
}
