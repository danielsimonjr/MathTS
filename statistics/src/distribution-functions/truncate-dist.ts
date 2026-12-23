/**
 * Truncated probability distribution transform (`scipy.stats.truncate`,
 * `#1685` / STAT-4-p3).
 *
 * Wraps any MathTS {@link Distribution} object onto an interval `[lb, ub]` with
 * normalized density `f(x) / (F(ub) − F(lb))`, exact CDF/quantile transforms,
 * inverse-CDF sampling, and quantile-guided adaptive Gauss–Legendre moments.
 *
 * @packageDocumentation
 */
import type { Distribution, SampleNOptions } from '../families/types.js';
import { buildDistribution } from '../families/family-core/distribution-builder.js';

const MAX_SAMPLE_LEN = 2 ** 26;

/** 8-point Gauss–Legendre nodes on `[-1, 1]` (symmetric pairs). */
const GL8_X: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];

/** 8-point Gauss–Legendre weights on `[-1, 1]`. */
const GL8_W: readonly number[] = [
  0.10122853629037626, 0.22238103445337448, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.22238103445337448, 0.10122853629037626,
];

/** 16-point Gauss–Legendre nodes on `[-1, 1]`. */
const GL16_X: readonly number[] = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.45801677765722737, -0.2816035507792589, -0.09501250983763744,
  0.09501250983763744, 0.2816035507792589, 0.45801677765722737, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];

/** 16-point Gauss–Legendre weights on `[-1, 1]`. */
const GL16_W: readonly number[] = [
  0.027152459411754096, 0.062253523938647894, 0.09515851168249279, 0.12462897125553388,
  0.14959598881657674, 0.16915651939500254, 0.18260341504492358, 0.1894506104550685,
  0.1894506104550685, 0.18260341504492358, 0.16915651939500254, 0.14959598881657674,
  0.12462897125553388, 0.09515851168249279, 0.062253523938647894, 0.027152459411754096,
];

/**
 * Truncated distribution returned by {@link truncate}.
 *
 * Implements the full {@link Distribution} contract along with survival,
 * log-density, and truncation metadata (`lb`, `ub`, `normalization`, `base`).
 */
export interface TruncatedDistribution extends Distribution {
  /** Lower truncation bound (`-Infinity` if unbounded below). */
  readonly lb: number;
  /** Upper truncation bound (`+Infinity` if unbounded above). */
  readonly ub: number;
  /** Total probability mass `F(ub) − F(lb)` of the base distribution on `[lb, ub]`. */
  readonly normalization: number;
  /** Underlying untruncated distribution. */
  readonly base: Distribution;
  /** Survival function `1 − cdf(x)`. */
  sf: (x: number) => number;
  /** Natural log of the truncated density `log(pdf(x))`. */
  logpdf: (x: number) => number;
}

function isDistribution(x: unknown): x is Distribution {
  if (typeof x !== 'object' || x === null) return false;
  return (
    'pdf' in x &&
    typeof x.pdf === 'function' &&
    'cdf' in x &&
    typeof x.cdf === 'function' &&
    'quantile' in x &&
    typeof x.quantile === 'function' &&
    'mean' in x &&
    typeof x.mean === 'number' &&
    'variance' in x &&
    typeof x.variance === 'number'
  );
}

function glIntegrate(
  f: (x: number) => number,
  a: number,
  b: number,
  nodes: readonly number[],
  weights: readonly number[]
): number {
  const mid = 0.5 * (a + b);
  const half = 0.5 * (b - a);
  let sum = 0;
  for (let i = 0; i < nodes.length; i++) {
    const val = f(mid + half * nodes[i]);
    if (Number.isFinite(val)) sum += weights[i] * val;
  }
  return sum * half;
}

function adaptiveGL(
  f: (x: number) => number,
  a: number,
  b: number,
  tol = 1e-13,
  depth = 0
): number {
  if (a === b) return 0;
  const i8 = glIntegrate(f, a, b, GL8_X, GL8_W);
  const i16 = glIntegrate(f, a, b, GL16_X, GL16_W);
  const err = Math.abs(i16 - i8);
  if (err <= tol * Math.max(1, Math.abs(i16)) || depth >= 12) {
    return i16;
  }
  const mid = 0.5 * (a + b);
  return adaptiveGL(f, a, mid, tol, depth + 1) + adaptiveGL(f, mid, b, tol, depth + 1);
}

function integrateSemiInfUpper(f: (x: number) => number, a: number): number {
  // Change of variable x = a + t / (1 - t), t in [0, 1).
  const transformed = (t: number): number => {
    const om = 1 - t;
    if (om <= 1e-15) return 0;
    const x = a + t / om;
    const val = f(x);
    if (!Number.isFinite(val) || val === 0) return 0;
    return val / (om * om);
  };
  return adaptiveGL(transformed, 0, 1, 1e-13, 0);
}

function integrateSemiInfLower(f: (x: number) => number, b: number): number {
  // Change of variable x = b - t / (1 - t), t in [0, 1).
  const transformed = (t: number): number => {
    const om = 1 - t;
    if (om <= 1e-15) return 0;
    const x = b - t / om;
    const val = f(x);
    if (!Number.isFinite(val) || val === 0) return 0;
    return val / (om * om);
  };
  return adaptiveGL(transformed, 0, 1, 1e-13, 0);
}

function integrateOverSupport(
  f: (x: number) => number,
  lb: number,
  ub: number,
  landmarks: readonly number[]
): number {
  const pts: number[] = [];
  if (Number.isFinite(lb)) pts.push(lb);
  for (let i = 0; i < landmarks.length; i++) {
    const p = landmarks[i];
    if (Number.isFinite(p) && p > lb && p < ub) {
      if (pts.length === 0 || p > pts[pts.length - 1] + 1e-14 * Math.max(1, Math.abs(p))) {
        pts.push(p);
      }
    }
  }
  if (Number.isFinite(ub)) {
    if (pts.length === 0 || ub > pts[pts.length - 1]) pts.push(ub);
  }

  let total = 0;
  if (!Number.isFinite(lb) && pts.length > 0) {
    total += integrateSemiInfLower(f, pts[0]);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    total += adaptiveGL(f, pts[i], pts[i + 1], 1e-13, 0);
  }
  if (!Number.isFinite(ub) && pts.length > 0) {
    total += integrateSemiInfUpper(f, pts[pts.length - 1]);
  }
  return total;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function checkSampleCount(n: number): void {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > MAX_SAMPLE_LEN) {
    throw new RangeError(`truncate.sample: n must be an integer in [0, ${MAX_SAMPLE_LEN}]`);
  }
}

function checkSampleNOptions(opts: SampleNOptions | undefined): void {
  if (opts === undefined) return;
  if (opts === null || typeof opts !== 'object') {
    throw new TypeError('truncate.sampleN: opts must be an object');
  }
  for (const key of Object.keys(opts)) {
    if (key !== 'seed' && key !== 'workerCount') {
      throw new RangeError(`truncate.sampleN: unknown option "${key}"`);
    }
  }
}

/**
 * Truncate a probability distribution to the interval `[lb, ub]`
 * (`scipy.stats.truncate`).
 *
 * Returns a {@link TruncatedDistribution} whose support is restricted to
 * `[lb, ub]` with normalized PDF `dist.pdf(x) / Z`, CDF `(dist.cdf(x) − F(lb)) / Z`,
 * inverse CDF `dist.quantile(F(lb) + p * Z)`, exact numerical moments `mean` and
 * `variance`, and inverse-CDF random sampling.
 *
 * @param dist - Base {@link Distribution} object (e.g. `normalDist(0, 1)`).
 * @param lb - Lower truncation bound (default `-Infinity`).
 * @param ub - Upper truncation bound (default `+Infinity`).
 */
export function truncate(dist: Distribution, lb = -Infinity, ub = Infinity): TruncatedDistribution {
  if (!isDistribution(dist)) {
    throw new TypeError('truncate: first argument must be a Distribution object');
  }
  if (typeof lb !== 'number' || typeof ub !== 'number' || Number.isNaN(lb) || Number.isNaN(ub)) {
    throw new RangeError('truncate: lb and ub must be non-NaN numbers');
  }
  if (!(lb < ub)) {
    throw new RangeError(`truncate: lb (${lb}) must be strictly less than ub (${ub})`);
  }

  const fa = lb === -Infinity ? 0 : dist.cdf(lb);
  const fb = ub === Infinity ? 1 : dist.cdf(ub);
  const norm = fb - fa;
  if (!Number.isFinite(norm) || !(norm > 0)) {
    throw new RangeError('truncate: base distribution has zero probability mass on [lb, ub]');
  }

  const pdf = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    if (x < lb || x > ub) return 0;
    return dist.pdf(x) / norm;
  };

  const cdf = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    if (x <= lb) return 0;
    if (x >= ub) return 1;
    const raw = (dist.cdf(x) - fa) / norm;
    return raw < 0 ? 0 : raw > 1 ? 1 : raw;
  };

  const sf = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    if (x <= lb) return 1;
    if (x >= ub) return 0;
    const raw = (fb - dist.cdf(x)) / norm;
    return raw < 0 ? 0 : raw > 1 ? 1 : raw;
  };

  const logpdf = (x: number): number => {
    const p = pdf(x);
    if (Number.isNaN(p)) return NaN;
    return p > 0 ? Math.log(p) : -Infinity;
  };

  const quantile = (p: number): number => {
    if (typeof p !== 'number' || Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return lb;
    if (p === 1) return ub;
    const u = fa + p * norm;
    const q = dist.quantile(u);
    if (q < lb) return lb;
    if (q > ub) return ub;
    return q;
  };

  // Compute truncated mean and variance.
  let meanVal: number;
  let varianceVal: number;
  if (lb === -Infinity && ub === Infinity) {
    meanVal = dist.mean;
    varianceVal = dist.variance;
  } else {
    const qLevels = [0.02, 0.1, 0.25, 0.5, 0.75, 0.9, 0.98];
    const landmarks: number[] = [];
    for (let i = 0; i < qLevels.length; i++) {
      const q = quantile(qLevels[i]);
      if (Number.isFinite(q) && q > lb && q < ub) landmarks.push(q);
    }
    landmarks.sort((a, b) => a - b);

    const massCheck = integrateOverSupport(pdf, lb, ub, landmarks);
    if (massCheck > 0.5) {
      // Continuous distribution path: quantile-guided adaptive Gauss–Legendre.
      const m1 = integrateOverSupport((x) => x * pdf(x), lb, ub, landmarks);
      const m2 = integrateOverSupport(
        (x) => {
          const d = x - m1;
          return d * d * pdf(x);
        },
        lb,
        ub,
        landmarks
      );
      meanVal = m1;
      varianceVal = Math.max(0, m2);
    } else {
      // Discrete distribution fallback: sum over integer atoms inside (lb, ub].
      const loInt = Number.isFinite(lb) ? Math.floor(lb) + 1 : Math.floor(quantile(1e-12));
      const hiInt = Number.isFinite(ub) ? Math.floor(ub) : Math.ceil(quantile(1 - 1e-12));
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      const limit = Math.min(hiInt, loInt + 100_000);
      for (let k = loInt; k <= limit; k++) {
        const pk = pdf(k);
        if (pk > 0) {
          s0 += pk;
          s1 += k * pk;
        }
      }
      meanVal = s0 > 0 ? s1 / s0 : NaN;
      for (let k = loInt; k <= limit; k++) {
        const pk = pdf(k);
        if (pk > 0) {
          const d = k - meanVal;
          s2 += d * d * pk;
        }
      }
      varianceVal = s0 > 0 ? Math.max(0, s2 / s0) : NaN;
    }
  }

  const sampleN = async (n: number, opts?: SampleNOptions): Promise<Float64Array> => {
    checkSampleCount(n);
    checkSampleNOptions(opts);
    const rng = opts?.seed !== undefined ? mulberry32(opts.seed) : Math.random;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = quantile(rng());
    }
    return out;
  };

  const truncated = buildDistribution({
    kind: 'continuous',
    support: [lb, ub],
    pdf,
    logpdf,
    cdf,
    sf,
    quantile,
    mean: meanVal,
    variance: varianceVal,
    skewness: NaN,
    kurtosis: NaN,
    mode: NaN,
    sample: () => quantile(Math.random()),
    drawBatch: (count: number, rng: () => number) => {
      const out = new Float64Array(count);
      for (let i = 0; i < count; i++) out[i] = quantile(rng());
      return out;
    },
    sampleN,
  });

  return {
    ...truncated,
    lb,
    ub,
    normalization: norm,
    base: dist,
  };
}
