import { Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type SampleNOptions, type f64 } from '../types.js';
import { _contSample, _sampleNDispatch } from '../sampling.js';
import { buildDistribution } from '../family-core/distribution-builder.js';

/** Input histogram format for {@link rvHistogram} (tuple `[counts, edges]` or `{ counts, edges }`). */
export type HistogramInput =
  | readonly [readonly f64[], readonly f64[]]
  | { readonly counts: readonly f64[]; readonly edges: readonly f64[] };

/** Options for {@link rvHistogram}. */
export interface RvHistogramOptions {
  /**
   * When `false` (default), `counts` are bin counts/masses so bin probability is `counts[i] / sum(counts)`.
   * When `true`, `counts` are bin densities/heights so bin probability is `counts[i] * width[i] / sum(counts[j] * width[j])`
   * (matching `scipy.stats.rv_histogram(..., density=True)`).
   */
  density?: boolean;
}

/**
 * Create a continuous piecewise-constant histogram {@link Distribution} from bin counts and edges
 * (matching `scipy.stats.rv_histogram`).
 *
 * Accepts either `[counts, edges]` or `{ counts, edges }` (the return shape of {@link histogram}).
 *
 * @param hist - Histogram counts/densities and `counts.length + 1` strictly increasing bin edges
 * @param opts - Optional `{ density?: boolean }`
 * @returns Full {@link Distribution} object with exact piecewise PDF, CDF, SF, quantile, ISF, moments, and entropy
 */
export function rvHistogram(hist: HistogramInput, opts: RvHistogramOptions = {}): Distribution {
  let rawCounts: readonly f64[];
  let rawEdges: readonly f64[];
  if (Array.isArray(hist)) {
    if (hist.length !== 2) {
      throw new TypeError('rvHistogram: tuple input must be [counts, edges]');
    }
    rawCounts = hist[0];
    rawEdges = hist[1];
  } else if (hist !== null && typeof hist === 'object' && 'counts' in hist && 'edges' in hist) {
    rawCounts = hist.counts;
    rawEdges = hist.edges;
  } else {
    throw new TypeError('rvHistogram: expected [counts, edges] or { counts, edges }');
  }

  const m = rawCounts.length;
  if (m === 0) throw new RangeError('rvHistogram: counts must be non-empty');
  if (rawEdges.length !== m + 1) {
    throw new RangeError('rvHistogram: edges must have length counts.length + 1');
  }

  const edges = new Float64Array(m + 1);
  for (let i = 0; i <= m; i++) {
    const e = rawEdges[i];
    if (typeof e !== 'number' || !Number.isFinite(e)) {
      throw new TypeError(`rvHistogram: edges[${i}] must be a finite number`);
    }
    if (i > 0 && !(e > edges[i - 1])) {
      throw new RangeError('rvHistogram: edges must be strictly increasing');
    }
    edges[i] = e;
  }

  const widths = new Float64Array(m);
  const masses = new Float64Array(m);
  const densityMode = opts.density ?? false;
  let totalMass = 0;
  for (let i = 0; i < m; i++) {
    const c = rawCounts[i];
    if (typeof c !== 'number' || Number.isNaN(c) || c < 0) {
      throw new RangeError(`rvHistogram: counts[${i}] must be a non-negative number`);
    }
    widths[i] = edges[i + 1] - edges[i];
    const mass = densityMode ? c * widths[i] : c;
    masses[i] = mass;
    totalMass += mass;
  }
  if (!(totalMass > 0)) {
    throw new RangeError('rvHistogram: total histogram weight must be positive');
  }

  const probs = new Float64Array(m);
  const pdfVals = new Float64Array(m);
  const cumCdf = new Float64Array(m + 1);
  const cumSf = new Float64Array(m + 1);
  cumCdf[0] = 0;
  for (let i = 0; i < m; i++) {
    probs[i] = masses[i] / totalMass;
    pdfVals[i] = probs[i] / widths[i];
    cumCdf[i + 1] = i === m - 1 ? 1 : cumCdf[i] + probs[i];
  }
  cumSf[m] = 0;
  for (let i = m - 1; i >= 0; i--) {
    cumSf[i] = i === 0 ? 1 : cumSf[i + 1] + probs[i];
  }

  const a = edges[0];
  const b = edges[m];

  // Exact raw moments: sum_i (pdfVals[i] / (n + 1)) * (b_i^(n+1) - a_i^(n+1)).
  const rawMomentFn = (n: number): f64 => {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      if (probs[i] === 0) continue;
      const lo = edges[i];
      const hi = edges[i + 1];
      sum += (pdfVals[i] * (Math.pow(hi, n + 1) - Math.pow(lo, n + 1))) / (n + 1);
    }
    return sum;
  };

  let mean = 0;
  let bestDensity = -1;
  let modeVal = 0.5 * (a + b);
  for (let i = 0; i < m; i++) {
    mean += probs[i] * 0.5 * (edges[i] + edges[i + 1]);
    if (pdfVals[i] > bestDensity) {
      bestDensity = pdfVals[i];
      modeVal = 0.5 * (edges[i] + edges[i + 1]);
    }
  }

  const centralMomentFn = (n: number): f64 => {
    let sum = 0;
    for (let i = 0; i < m; i++) {
      if (probs[i] === 0) continue;
      const lo = edges[i] - mean;
      const hi = edges[i + 1] - mean;
      sum += (pdfVals[i] * (Math.pow(hi, n + 1) - Math.pow(lo, n + 1))) / (n + 1);
    }
    return sum;
  };

  const variance = centralMomentFn(2);
  const std = Math.sqrt(variance);
  const skewness = std > 0 ? centralMomentFn(3) / (std * std * std) : NaN;
  const kurtosis = variance > 0 ? centralMomentFn(4) / (variance * variance) - 3 : NaN;

  // Binary search bin index i such that edges[i] <= x < edges[i + 1] (or m-1 at x === b).
  const binOf = (x: f64): number => {
    if (x < a || x > b) return -1;
    if (x === b) return m - 1;
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (edges[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };

  const pdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const idx = binOf(x);
    return idx < 0 ? 0 : pdfVals[idx];
  };
  const logpdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const d = pdfFn(x);
    return d <= 0 ? -Infinity : Math.log(d);
  };
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= a) return 0;
    if (x >= b) return 1;
    const idx = binOf(x);
    return Math.min(1, cumCdf[idx] + pdfVals[idx] * (x - edges[idx]));
  };
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= a) return 1;
    if (x >= b) return 0;
    const idx = binOf(x);
    return Math.min(1, cumSf[idx + 1] + pdfVals[idx] * (edges[idx + 1] - x));
  };
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return a;
    if (p >= 1) return b;
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumCdf[mid + 1] >= p) hi = mid;
      else lo = mid + 1;
    }
    const idx = lo;
    if (pdfVals[idx] === 0) return edges[idx];
    return edges[idx] + (p - cumCdf[idx]) / pdfVals[idx];
  };
  const isfFn = (q: f64): f64 => {
    if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
    if (q === 0) return b;
    if (q === 1) return a;
    let lo = 0;
    let hi = m - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumSf[mid] >= q) lo = mid;
      else hi = mid - 1;
    }
    const idx = lo;
    if (pdfVals[idx] === 0) return edges[idx + 1];
    return edges[idx + 1] - (q - cumSf[idx + 1]) / pdfVals[idx];
  };

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support: [a, b],
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: cdfFn,
    sf: sfFn,
    quantile: quantileFn,
    isf: isfFn,
    mean,
    variance,
    skewness,
    kurtosis,
    mode: modeVal,
    entropy: () => {
      let h = 0;
      for (let i = 0; i < m; i++) {
        if (pdfVals[i] > 0) h -= probs[i] * Math.log(pdfVals[i]);
      }
      return h;
    },
    rawMoment: rawMomentFn,
    centralMoment: centralMomentFn,
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      if (t === 0) return new Complex(1, 0);
      let re = 0;
      let im = 0;
      for (let i = 0; i < m; i++) {
        if (probs[i] === 0) continue;
        const mid = 0.5 * (edges[i] + edges[i + 1]);
        const u = 0.5 * t * widths[i];
        const sinc = Math.abs(u) < 1e-8 ? 1 - (u * u) / 6 : Math.sin(u) / u;
        re += probs[i] * sinc * Math.cos(t * mid);
        im += probs[i] * sinc * Math.sin(t * mid);
      }
      return new Complex(re, im);
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      if (t === 0) return 1;
      let sum = 0;
      for (let i = 0; i < m; i++) {
        if (probs[i] === 0) continue;
        const mid = 0.5 * (edges[i] + edges[i + 1]);
        const u = 0.5 * t * widths[i];
        const sinhc = Math.abs(u) < 1e-8 ? 1 + (u * u) / 6 : Math.sinh(u) / u;
        sum += probs[i] * Math.exp(t * mid) * sinhc;
      }
      return sum;
    },
    sample: () => _contSample(quantileFn, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = _contSample(quantileFn, rng);
        return out;
      }),
  });
}
