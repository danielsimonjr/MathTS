/**
 * Central moments, the standardized moments built on them (`skewness`, `kurtosis`) and
 * `rankdata` (#2682). They read only `typed/` primitives, so they are native; the descriptive
 * composites and the hypothesis tests both import them from here.
 */
import { divideByScale, mathTyped, scaleForVariance } from '@danielsimonjr/mathts-core';
import {
  hasNaN,
  numberVector,
  readSkip,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';

type Vec = readonly number[] | Float64Array;

/** Supported tie-breaking methods for {@link rankdata} (`scipy.stats.rankdata`). */
export type RankDataMethod = 'average' | 'min' | 'max' | 'dense' | 'ordinal';

/** NaN handling policy matching SciPy's `nan_policy`. */
export type StatsNanPolicy = 'propagate' | 'omit' | 'raise';

/** Options for {@link rankdata}. */
export interface RankDataOptions {
  /** Tie-breaking method (default `'average'`). */
  method?: RankDataMethod;
  /** NaN handling policy (default `'propagate'`). */
  nanPolicy?: StatsNanPolicy;
  /** SciPy snake_case alias of {@link nanPolicy}. */
  nan_policy?: StatsNanPolicy;
}

/** Options for {@link skewness}. */
export interface SkewnessOptions {
  /** If `false`, apply the adjusted Fisher-Pearson G₁ bias correction (default `true`). */
  bias?: boolean;
  /** NaN handling policy (`'propagate' | 'omit' | 'raise'`, default `'propagate'`). */
  nanPolicy?: StatsNanPolicy;
  /** Omit NaN values (alias for `nanPolicy: 'omit'`). */
  skipNaN?: boolean;
  /** Pandas alias of {@link skipNaN}. */
  skipna?: boolean;
}

/** Options for {@link kurtosis}. */
export interface KurtosisOptions {
  /** If `true` (default), return excess kurtosis (Fisher, normal = 0); if `false`, Pearson (normal = 3). */
  fisher?: boolean;
  /** If `false`, apply the sample bias correction (default `true`). */
  bias?: boolean;
  /** NaN handling policy (`'propagate' | 'omit' | 'raise'`, default `'propagate'`). */
  nanPolicy?: StatsNanPolicy;
  /** Omit NaN values (alias for `nanPolicy: 'omit'`). */
  skipNaN?: boolean;
  /** Pandas alias of {@link skipNaN}. */
  skipna?: boolean;
}

const RANK_METHODS: ReadonlySet<string> = new Set(['average', 'min', 'max', 'dense', 'ordinal']);
const NAN_POLICIES: ReadonlySet<string> = new Set(['propagate', 'omit', 'raise']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function assertAllowedKeys(
  fn: string,
  opts: Record<string, unknown>,
  allowed: ReadonlySet<string>
): void {
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) {
      throw new TypeError(`${fn}: unknown option "${key}"`);
    }
  }
}

function resolveNanPolicy(
  fn: string,
  opts: {
    nanPolicy?: StatsNanPolicy;
    nan_policy?: StatsNanPolicy;
    skipNaN?: boolean;
    skipna?: boolean;
  }
): StatsNanPolicy {
  const np = opts.nanPolicy ?? opts.nan_policy;
  if (
    opts.nanPolicy !== undefined &&
    opts.nan_policy !== undefined &&
    opts.nanPolicy !== opts.nan_policy
  ) {
    throw new TypeError(`${fn}: nanPolicy and nan_policy disagree`);
  }
  if (np !== undefined && !NAN_POLICIES.has(np)) {
    throw new TypeError(
      `${fn}: invalid nanPolicy "${String(np)}"; expected 'propagate', 'omit', or 'raise'`
    );
  }
  const skip = readSkip(opts);
  if (skip !== undefined && np !== undefined && (skip ? np !== 'omit' : np === 'omit')) {
    throw new TypeError(`${fn}: skipNaN and nanPolicy disagree`);
  }
  return np ?? (skip ? 'omit' : 'propagate');
}

function applyNanPolicy(fn: string, raw: number[], policy: StatsNanPolicy): number[] | null {
  if (!hasNaN(raw)) return raw;
  if (policy === 'raise') throw new RangeError(`${fn}: input contains NaN`);
  if (policy === 'propagate') return null;
  return raw.filter((v) => !Number.isNaN(v));
}

function mean(x: number[]): number {
  const m = _mean(x);
  return typeof m === 'number' ? m : NaN;
}

/**
 * `a` with its population variance `m2`, or a copy of `a` divided by an exact power of 2 and the
 * variance of that copy, when `m2` is outside `[2^-400, 2^400]` (#1280).
 */
function momentInput(a: number[], m2: number): { data: number[]; m2: number } {
  const scale = scaleForVariance(m2, a);
  if (scale === 1) return { data: a, m2 };
  const data = divideByScale(a, scale);
  return { data, m2: centralMoment(data, 2) };
}

/** k-th central moment `E[(x − mean)^k]` (population, ÷n) — the shared core. */
export function centralMoment(x: number[], k: number): number {
  if (x.length === 0) return NaN;
  const m = mean(x);
  let acc = 0;
  if (k === 2) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      acc += d * d;
    }
  } else if (k === 3) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      acc += d * d * d;
    }
  } else if (k === 4) {
    for (let i = 0; i < x.length; i++) {
      const d = x[i] - m;
      const d2 = d * d;
      acc += d2 * d2;
    }
  } else {
    for (let i = 0; i < x.length; i++) acc += Math.pow(x[i] - m, k);
  }
  return acc / x.length;
}

const RANK_OPTION_KEYS: ReadonlySet<string> = new Set(['method', 'nanPolicy', 'nan_policy']);

function rankFinite(a: number[], method: RankDataMethod): number[] {
  const n = a.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j] || i - j);
  const ranks = new Array<number>(n);
  if (method === 'ordinal') {
    for (let i = 0; i < n; i++) ranks[order[i]] = i + 1;
    return ranks;
  }
  let denseRank = 0;
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && a[order[j]] === a[order[i]]) j++;
    denseRank++;
    const r =
      method === 'average'
        ? (i + 1 + j) / 2
        : method === 'min'
          ? i + 1
          : method === 'max'
            ? j
            : denseRank;
    for (let k = i; k < j; k++) ranks[order[k]] = r;
    i = j;
  }
  return ranks;
}

function rankdataImpl(
  x: Vec | VectorMatrix,
  methodOrOpts?: RankDataMethod | RankDataOptions
): number[] | OutputMatrix {
  let method: RankDataMethod = 'average';
  let policy: StatsNanPolicy = 'propagate';
  if (methodOrOpts !== undefined) {
    if (typeof methodOrOpts === 'string') {
      if (!RANK_METHODS.has(methodOrOpts)) {
        throw new TypeError(
          `rankdata: unknown method "${methodOrOpts}"; expected average, min, max, dense, or ordinal`
        );
      }
      method = methodOrOpts;
    } else if (isPlainObject(methodOrOpts)) {
      assertAllowedKeys('rankdata', methodOrOpts, RANK_OPTION_KEYS);
      const opts = methodOrOpts as RankDataOptions;
      if (opts.method !== undefined) {
        if (typeof opts.method !== 'string' || !RANK_METHODS.has(opts.method)) {
          throw new TypeError(`rankdata: unknown method "${String(opts.method)}"`);
        }
        method = opts.method;
      }
      policy = resolveNanPolicy('rankdata', opts);
    } else {
      throw new TypeError('rankdata: second argument must be a method string or options object');
    }
  }
  const a = numberVector('rankdata', x);
  const n = a.length;
  let ranks: number[];
  if (hasNaN(a)) {
    if (policy === 'raise') throw new RangeError('rankdata: input contains NaN');
    if (policy === 'propagate') {
      ranks = new Array<number>(n).fill(NaN);
    } else {
      const validIdx: number[] = [];
      const validVals: number[] = [];
      for (let i = 0; i < n; i++) {
        if (!Number.isNaN(a[i])) {
          validIdx.push(i);
          validVals.push(a[i]);
        }
      }
      const subRanks = rankFinite(validVals, method);
      ranks = new Array<number>(n).fill(NaN);
      for (let i = 0; i < validIdx.length; i++) ranks[validIdx[i]] = subRanks[i];
    }
  } else {
    ranks = rankFinite(a, method);
  }
  return matrixVector(x) ? vectorResult(x, ranks) : ranks;
}

/**
 * Ranks of the data with tie handling (`scipy.stats.rankdata`).
 * Supports `method`: `'average'` (default), `'min'`, `'max'`, `'dense'`, `'ordinal'`
 * and `nanPolicy` / `nan_policy`: `'propagate'` (default), `'omit'`, `'raise'`.
 */
export const rankdata = /* @__PURE__ */ mathTyped('rankdata', {
  any: (x: Vec | VectorMatrix) => rankdataImpl(x),
  'any, any': (x: Vec | VectorMatrix, opts: RankDataMethod | RankDataOptions | undefined) =>
    rankdataImpl(x, opts),
}) as ((x: Vec, methodOrOpts?: RankDataMethod | RankDataOptions) => number[]) &
  ((x: VectorMatrix, methodOrOpts?: RankDataMethod | RankDataOptions) => OutputMatrix);

/** Raw or central k-th moment. `central` (default true) subtracts the mean first. */
export function moment(x: Vec | VectorMatrix, k: number, central = true): number {
  const a = numberVector('moment', x);
  if (!central) {
    if (a.length === 0) return NaN;
    return mean(a.map((v) => Math.pow(v, k)));
  }
  return centralMoment(a, k);
}

const SKEWNESS_OPTION_KEYS: ReadonlySet<string> = new Set([
  'bias',
  'nanPolicy',
  'skipNaN',
  'skipna',
]);
const KURTOSIS_OPTION_KEYS: ReadonlySet<string> = new Set([
  'fisher',
  'bias',
  'nanPolicy',
  'skipNaN',
  'skipna',
]);

/**
 * Skewness (third standardized moment). Population estimator by default
 * (SciPy `bias=true`); pass `{ bias: false }` for the sample-corrected G₁.
 */
export function skewness(x: Vec | VectorMatrix, opts?: SkewnessOptions): number {
  let bias = true;
  let policy: StatsNanPolicy = 'propagate';
  if (opts !== undefined) {
    if (!isPlainObject(opts)) {
      throw new TypeError('skewness: options must be a plain object');
    }
    assertAllowedKeys('skewness', opts, SKEWNESS_OPTION_KEYS);
    if (opts.bias !== undefined) {
      if (typeof opts.bias !== 'boolean') throw new TypeError('skewness: bias must be a boolean');
      bias = opts.bias;
    }
    policy = resolveNanPolicy('skewness', opts);
  }
  const filtered = applyNanPolicy('skewness', numberVector('skewness', x), policy);
  if (filtered === null) return NaN;
  const n = filtered.length;
  const { data: a, m2 } = momentInput(filtered, centralMoment(filtered, 2));
  if (m2 === 0) throw new Error('skewness: variance is zero (constant input); skewness undefined');
  const m3 = centralMoment(a, 3);
  const g1 = m3 / Math.pow(m2, 1.5);
  if (!bias) {
    if (n <= 2) return NaN;
    return (Math.sqrt(n * (n - 1)) / (n - 2)) * g1;
  }
  return g1;
}

/**
 * Kurtosis. Excess kurtosis by default (SciPy `fisher=true`, subtracts 3);
 * pass `{ fisher: false }` for Pearson's kurtosis. Population estimator by
 * default; `{ bias: false }` applies the sample correction.
 */
export function kurtosis(x: Vec | VectorMatrix, opts?: KurtosisOptions): number {
  let fisher = true;
  let bias = true;
  let policy: StatsNanPolicy = 'propagate';
  if (opts !== undefined) {
    if (!isPlainObject(opts)) {
      throw new TypeError('kurtosis: options must be a plain object');
    }
    assertAllowedKeys('kurtosis', opts, KURTOSIS_OPTION_KEYS);
    if (opts.fisher !== undefined) {
      if (typeof opts.fisher !== 'boolean')
        throw new TypeError('kurtosis: fisher must be a boolean');
      fisher = opts.fisher;
    }
    if (opts.bias !== undefined) {
      if (typeof opts.bias !== 'boolean') throw new TypeError('kurtosis: bias must be a boolean');
      bias = opts.bias;
    }
    policy = resolveNanPolicy('kurtosis', opts);
  }
  const filtered = applyNanPolicy('kurtosis', numberVector('kurtosis', x), policy);
  if (filtered === null) return NaN;
  const n = filtered.length;
  const { data: a, m2 } = momentInput(filtered, centralMoment(filtered, 2));
  if (m2 === 0) throw new Error('kurtosis: variance is zero (constant input); kurtosis undefined');
  const m4 = centralMoment(a, 4);
  let g2 = m4 / (m2 * m2);
  if (!bias) {
    if (n <= 3) return NaN;
    g2 = ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * g2 - 3 * (n - 1)) + 3;
  }
  return fisher ? g2 - 3 : g2;
}
