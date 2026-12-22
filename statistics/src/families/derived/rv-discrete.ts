import { Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type ExpectOptions, type SampleNOptions, type f64 } from '../types.js';
import { _sampleNDispatch } from '../sampling.js';
import { buildDistribution, withLocScale } from '../family-core/distribution-builder.js';
import { shiftedLegendre } from '../family-core/moments-engine.js';
import {
  invertDiscreteIsf,
  invertDiscreteQuantile,
  logSumExpArray,
} from '../family-core/tail-math.js';

/**
 * Specification for a user-defined discrete probability distribution ({@link rvDiscrete}).
 * Either supply finite `(values, probs)` (like `scipy.stats.rv_discrete(values=(xk, pk))`)
 * or a `pmf` / `logpmf` function over an integer `support: [lo, hi]`.
 */
export interface RvDiscreteSpec {
  /** Optional descriptive name. */
  name?: string;
  /** Finite support values `x_k` (paired with `probs`). */
  values?: readonly f64[];
  /** Non-negative probabilities `p_k` summing to 1 (paired with `values`). */
  probs?: readonly f64[];
  /** Probability mass function over integer support. */
  pmf?: (k: f64) => f64;
  /** Log probability mass function over integer support. */
  logpmf?: (k: f64) => f64;
  /** Integer support `[lo, hi]` (required when using `pmf`/`logpmf` without `values`). */
  support?: readonly [number, number];
  /** Optional location shift (default `0`). */
  loc?: f64;
}

/** Exact antiderivative of shifted Legendre polynomial `P_n^*(u)` on `[0, 1]`. */
function legendreAntideriv(n: number, u: f64): f64 {
  if (n === 0) return u;
  return (shiftedLegendre(n + 1, u) - shiftedLegendre(n - 1, u)) / (2 * (2 * n + 1));
}

/** Build a finite-support discrete distribution from validated `(xk, pk)` pairs. */
function buildFiniteDiscrete(
  values: readonly f64[],
  probs: readonly f64[],
  loc: f64
): Distribution {
  if (values.length === 0) {
    throw new RangeError('rvDiscrete: values must be non-empty');
  }
  if (values.length !== probs.length) {
    throw new RangeError('rvDiscrete: values and probs must have the same length');
  }
  // Aggregate duplicate values and sort ascending.
  const map = new Map<f64, f64>();
  let totalP = 0;
  for (let i = 0; i < values.length; i++) {
    const x = values[i];
    const p = probs[i];
    if (typeof x !== 'number' || !Number.isFinite(x)) {
      throw new TypeError(`rvDiscrete: values[${i}] must be a finite number`);
    }
    if (typeof p !== 'number' || Number.isNaN(p) || p < 0) {
      throw new RangeError(`rvDiscrete: probs[${i}] must be non-negative`);
    }
    totalP += p;
    map.set(x, (map.get(x) ?? 0) + p);
  }
  if (Math.abs(totalP - 1) > 1e-6) {
    throw new RangeError(`rvDiscrete: probabilities must sum to 1 (got ${totalP})`);
  }

  const pairs = Array.from(map.entries())
    .filter(([, p]) => p > 0)
    .sort((a, b) => a[0] - b[0]);
  const m = pairs.length;
  const xs = new Float64Array(m);
  const ps = new Float64Array(m);
  const logPs = new Float64Array(m);
  const cumCdf = new Float64Array(m);
  const cumSf = new Float64Array(m);
  const lookup = new Map<f64, number>();

  let running = 0;
  for (let i = 0; i < m; i++) {
    xs[i] = pairs[i][0];
    ps[i] = pairs[i][1] / totalP;
    logPs[i] = Math.log(ps[i]);
    running += ps[i];
    cumCdf[i] = i === m - 1 ? 1 : running;
    lookup.set(xs[i], i);
  }
  // Compute upper tail from the right so sf never loses precision via 1 - cdf.
  let rightRunning = 0;
  for (let i = m - 1; i >= 0; i--) {
    cumSf[i] = rightRunning;
    rightRunning += ps[i];
  }

  let mean = 0;
  let modeVal = xs[0];
  let modeP = ps[0];
  for (let i = 0; i < m; i++) {
    mean += xs[i] * ps[i];
    if (ps[i] > modeP) {
      modeP = ps[i];
      modeVal = xs[i];
    }
  }
  let variance = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < m; i++) {
    const d = xs[i] - mean;
    const d2 = d * d;
    variance += d2 * ps[i];
    m3 += d2 * d * ps[i];
    m4 += d2 * d2 * ps[i];
  }
  const std = Math.sqrt(variance);
  const skewness = std > 0 ? m3 / (std * std * std) : NaN;
  const kurtosis = variance > 0 ? m4 / (variance * variance) - 3 : NaN;

  // Binary search for largest index with xs[idx] <= x (-1 if x < xs[0]).
  const floorIndex = (x: f64): number => {
    if (x < xs[0]) return -1;
    if (x >= xs[m - 1]) return m - 1;
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };

  const pmfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = lookup.get(x);
    return idx === undefined ? 0 : ps[idx];
  };
  const logpmfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = lookup.get(x);
    return idx === undefined ? -Infinity : logPs[idx];
  };
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = floorIndex(x);
    return idx < 0 ? 0 : cumCdf[idx];
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = floorIndex(x);
    return idx < 0 ? 1 : cumSf[idx];
  };
  const logcdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = floorIndex(x);
    if (idx < 0) return -Infinity;
    if (idx === m - 1) return 0;
    const logs: f64[] = [];
    for (let i = 0; i <= idx; i++) logs.push(logPs[i]);
    return Math.min(0, logSumExpArray(logs));
  };
  const logsfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = floorIndex(x);
    if (idx < 0) return 0;
    if (idx === m - 1) return -Infinity;
    const logs: f64[] = [];
    for (let i = idx + 1; i < m; i++) logs.push(logPs[i]);
    return Math.min(0, logSumExpArray(logs));
  };
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return xs[0];
    if (p >= 1) return xs[m - 1];
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumCdf[mid] >= p) hi = mid;
      else lo = mid + 1;
    }
    return xs[lo];
  };
  const isfFn = (q: f64): f64 => {
    if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
    if (q === 0) return xs[m - 1];
    if (q === 1) return xs[0];
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumSf[mid] <= q) hi = mid;
      else lo = mid + 1;
    }
    return xs[lo];
  };

  const sampleWithRng = (rng: () => number): f64 => {
    const u = rng();
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumCdf[mid] >= u) hi = mid;
      else lo = mid + 1;
    }
    return xs[lo];
  };

  const base = buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support: [xs[0], xs[m - 1]],
    pdf: pmfFn,
    logpdf: logpmfFn,
    cdf: cdfFn,
    logcdf: logcdfFn,
    sf: sfFn,
    logsf: logsfFn,
    quantile: quantileFn,
    isf: isfFn,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
    entropy: () => {
      let h = 0;
      for (let i = 0; i < m; i++) h -= ps[i] * logPs[i];
      return h;
    },
    rawMoment: (n: number) => {
      let sum = 0;
      for (let i = 0; i < m; i++) sum += Math.pow(xs[i], n) * ps[i];
      return sum;
    },
    centralMoment: (n: number) => {
      let sum = 0;
      for (let i = 0; i < m; i++) sum += Math.pow(xs[i] - mean, n) * ps[i];
      return sum;
    },
    lmoment: (order: number) => {
      if (!Number.isInteger(order) || order < 1) {
        throw new RangeError(`lmoment: order must be a positive integer (got ${order})`);
      }
      const deg = order - 1;
      let sum = 0;
      let fPrev = 0;
      for (let i = 0; i < m; i++) {
        const fCurr = cumCdf[i];
        sum += xs[i] * (legendreAntideriv(deg, fCurr) - legendreAntideriv(deg, fPrev));
        fPrev = fCurr;
      }
      return sum;
    },
    expect: (fn = (x) => x, opts: ExpectOptions = {}) => {
      const lb = opts.lb ?? -Infinity;
      const ub = opts.ub ?? Infinity;
      let sum = 0;
      let mass = 0;
      for (let i = 0; i < m; i++) {
        if (xs[i] >= lb && xs[i] <= ub) {
          sum += fn(xs[i]) * ps[i];
          mass += ps[i];
        }
      }
      return opts.conditional ? (mass > 0 ? sum / mass : NaN) : sum;
    },
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      let re = 0;
      let im = 0;
      for (let i = 0; i < m; i++) {
        re += ps[i] * Math.cos(t * xs[i]);
        im += ps[i] * Math.sin(t * xs[i]);
      }
      return new Complex(re, im);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      let sum = 0;
      for (let i = 0; i < m; i++) sum += ps[i] * Math.exp(t * xs[i]);
      return sum;
    },
    fmgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      let sum = 0;
      for (let i = 0; i < m; i++) sum += ps[i] * Math.pow(t, xs[i]);
      return sum;
    },
    sample: () => sampleWithRng(Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = sampleWithRng(rng);
        return out;
      }),
  });

  return loc !== 0 ? withLocScale(base, loc, 1) : base;
}

/**
 * Create a custom discrete {@link Distribution} from finite `(values, probs)` pairs or a custom
 * integer-supported `pmf`/`logpmf` function (analogous to `scipy.stats.rv_discrete`).
 *
 * @param spec - Discrete distribution specification
 * @returns Full {@link Distribution} object
 */
export function rvDiscrete(spec: RvDiscreteSpec): Distribution {
  if (spec === null || typeof spec !== 'object') {
    throw new TypeError('rvDiscrete: spec must be an object');
  }
  const loc = spec.loc ?? 0;
  if (!Number.isFinite(loc)) throw new RangeError('rvDiscrete: loc must be finite');

  if (spec.values !== undefined || spec.probs !== undefined) {
    if (!spec.values || !spec.probs) {
      throw new TypeError('rvDiscrete: values and probs must both be provided');
    }
    return buildFiniteDiscrete(spec.values, spec.probs, loc);
  }

  if (typeof spec.pmf !== 'function' && typeof spec.logpmf !== 'function') {
    throw new TypeError('rvDiscrete: provide either (values, probs) or pmf/logpmf');
  }

  const support: [number, number] = spec.support
    ? [spec.support[0], spec.support[1]]
    : [0, Infinity];
  const [lo, hi] = support;
  if (Number.isNaN(lo) || Number.isNaN(hi) || lo > hi) {
    throw new RangeError('rvDiscrete: support must satisfy lo <= hi');
  }

  const pmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < lo || k > hi) return 0;
    return spec.pmf ? spec.pmf(k) : Math.exp(spec.logpmf!(k));
  };
  const logpmfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (!Number.isInteger(k) || k < lo || k > hi) return -Infinity;
    if (spec.logpmf) return spec.logpmf(k);
    const p = spec.pmf!(k);
    return p <= 0 ? -Infinity : Math.log(p);
  };

  // Finite integer range: delegate to exact finite table if <= 10,000 states for speed and exact tails.
  if (Number.isFinite(lo) && Number.isFinite(hi) && hi - lo <= 10_000) {
    const vals: number[] = [];
    const ps: number[] = [];
    for (let k = Math.ceil(lo); k <= Math.floor(hi); k++) {
      vals.push(k);
      ps.push(pmfFn(k));
    }
    return buildFiniteDiscrete(vals, ps, loc);
  }

  const startLo = Number.isFinite(lo) ? Math.ceil(lo) : 0;
  const cdfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < lo) return 0;
    if (k >= hi) return 1;
    const kk = Math.floor(k);
    let sum = 0;
    for (let j = startLo; j <= kk; j++) sum += pmfFn(j);
    return Math.min(1, sum);
  };
  const sfFn = (k: f64): f64 => {
    if (Number.isNaN(k)) return NaN;
    if (k < lo) return 1;
    if (k >= hi) return 0;
    const kk = Math.floor(k);
    let sum = 0;
    let tiny = 0;
    for (let j = kk + 1; j <= hi && j - kk <= 200_000; j++) {
      const p = pmfFn(j);
      sum += p;
      if (p <= 1e-300 || p <= 1e-16 * sum) {
        tiny++;
        if (tiny >= 50) break;
      } else {
        tiny = 0;
      }
    }
    return Math.min(1, sum);
  };

  // Compute moments by summation up to tail convergence.
  let mean = 0;
  let m2 = 0;
  let modeVal = startLo;
  let modeP = -1;
  let tiny = 0;
  for (let k = startLo; k <= hi && k - startLo < 100_000; k++) {
    const p = pmfFn(k);
    if (p > modeP) {
      modeP = p;
      modeVal = k;
    }
    mean += k * p;
    m2 += k * k * p;
    if (k > startLo + 20 && p <= 1e-16) {
      tiny++;
      if (tiny >= 50) break;
    } else {
      tiny = 0;
    }
  }
  const variance = Math.max(0, m2 - mean * mean);
  const std = Math.sqrt(variance);
  let m3 = 0;
  let m4 = 0;
  tiny = 0;
  for (let k = startLo; k <= hi && k - startLo < 100_000; k++) {
    const p = pmfFn(k);
    const d = k - mean;
    const d2 = d * d;
    m3 += d2 * d * p;
    m4 += d2 * d2 * p;
    if (k > startLo + 20 && p <= 1e-16) {
      tiny++;
      if (tiny >= 50) break;
    } else {
      tiny = 0;
    }
  }

  const quantileFn = (p: f64): f64 => invertDiscreteQuantile(p, cdfFn, lo, hi, mean);
  const isfFn = (q: f64): f64 => invertDiscreteIsf(q, sfFn, lo, hi, mean);

  const base = buildDistribution({
    kind: 'discrete',
    loc: 0,
    scale: 1,
    support,
    pdf: pmfFn,
    logpdf: logpmfFn,
    cdf: cdfFn,
    sf: sfFn,
    quantile: quantileFn,
    isf: isfFn,
    mean,
    variance,
    skewness: std > 0 ? m3 / (std * std * std) : NaN,
    kurtosis: variance > 0 ? m4 / (variance * variance) - 3 : NaN,
    mode: modeVal,
    sample: () => quantileFn(Math.random()),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = quantileFn(rng());
        return out;
      }),
  });

  return loc !== 0 ? withLocScale(base, loc, 1) : base;
}
