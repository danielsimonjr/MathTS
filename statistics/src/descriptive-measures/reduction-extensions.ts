/**
 * MATLAB / SciPy option extensions for core reductions (`mode`, `mad`, `corr`).
 *
 * Kept in a dedicated module so the core factory files stay concise while
 * supporting full option validation and MATLAB/SciPy parity (#1683).
 */
import { betaincScalar, erfcSelfContained } from '@danielsimonjr/mathts-core/special';
import {
  hasNaN,
  numberGrid,
  numberVector,
  readSkip,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { rankdata, type StatsNanPolicy } from './moments.js';
import { _kendallTauCore } from './descriptive-stats.js';
import { kendallPExact, kendallShouldUseExact } from './kendall-exact.js';

/** Standard normal 75th percentile Φ⁻¹(0.75) for `scale: 'normal'` MAD scaling. */
export const NORMAL_MAD_SCALE = 0.6744897501960817;

/** Options for native {@link mode} MATLAB extensions. */
export interface ModeOptions {
  /** If `true`, return MATLAB `{ value, frequency, ties }` with smallest mode. */
  matlab?: boolean;
  /** If `true`, return only the single smallest mode value instead of an array of all modes. */
  single?: boolean;
  /** If `true`, return `{ value, frequency, ties }`. */
  returnFrequency?: boolean;
  /** If `true`, return `{ value, frequency, ties }`. */
  returnTies?: boolean;
  /** Axis along which to compute mode (`0` = columns, `1` = rows, `'all'` = flattened). */
  dim?: number | 'all';
  /** Omit NaN values (MATLAB default for `mode`). */
  skipNaN?: boolean;
  /** Pandas alias of `skipNaN`. */
  skipna?: boolean;
  /** MATLAB NaN flag (`'omitnan'` | `'includenan'`). */
  nanFlag?: 'omitnan' | 'includenan';
}

/** Result of `mode(x, { matlab: true })` (MATLAB `[M, F, C] = mode(A)`). */
export interface ModeInfoResult<T = unknown> {
  /** Smallest modal value (NaN if empty or all NaN). */
  value: T;
  /** Frequency of the modal value (0 if empty or all NaN). */
  frequency: number;
  /** Sorted array of all tied modal values. */
  ties: T[];
}

const MODE_OPTION_KEYS: ReadonlySet<string> = new Set([
  'matlab',
  'single',
  'returnFrequency',
  'returnTies',
  'dim',
  'skipNaN',
  'skipna',
  'nanFlag',
]);

function compareModeValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

function computeMode1D(values: readonly unknown[], skipNaN: boolean): ModeInfoResult<unknown> {
  const counts = new Map<unknown, number>();
  let maxFreq = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (typeof v === 'number' && Number.isNaN(v)) {
      if (skipNaN) continue;
      return { value: NaN, frequency: 0, ties: [NaN] };
    }
    const c = (counts.get(v) ?? 0) + 1;
    counts.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  if (maxFreq === 0) {
    return { value: NaN, frequency: 0, ties: [] };
  }
  const ties: unknown[] = [];
  for (const [k, c] of counts) {
    if (c === maxFreq) ties.push(k);
  }
  ties.sort(compareModeValues);
  return { value: ties[0], frequency: maxFreq, ties };
}

/**
 * Evaluate `mode` with MATLAB options (`matlab`, `single`, `returnFrequency`, `returnTies`, `dim`, `nanFlag`).
 */
export function modeWithOptions(input: unknown, opts: ModeOptions): unknown {
  if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new TypeError('mode: options must be a plain object');
  }
  for (const key of Object.keys(opts)) {
    if (!MODE_OPTION_KEYS.has(key)) throw new TypeError(`mode: unknown option "${key}"`);
  }
  const skip = readSkip(opts);
  const skipNaN =
    skip ?? (opts.matlab || opts.single || opts.returnFrequency || opts.returnTies ? true : false);
  const wantInfo = Boolean(opts.matlab || opts.returnFrequency || opts.returnTies);
  const wantSingle = Boolean(opts.single);

  const formatOne = (slice: readonly unknown[]): unknown => {
    const info = computeMode1D(slice, skipNaN);
    if (wantInfo) return info;
    if (wantSingle) return info.value;
    return info.ties.length === 0 ? NaN : info.ties;
  };

  if (opts.dim !== undefined && opts.dim !== 'all') {
    if (
      typeof opts.dim !== 'number' ||
      !Number.isInteger(opts.dim) ||
      opts.dim < 0 ||
      opts.dim > 1
    ) {
      throw new RangeError(`mode: dim must be 0, 1, or 'all' (got ${String(opts.dim)})`);
    }
    const grid = numberGrid(input);
    if (grid) {
      if (opts.dim === 1) {
        if (wantInfo) {
          const infos = grid.map((row) => computeMode1D(row, skipNaN));
          return {
            value: infos.map((r) => r.value),
            frequency: infos.map((r) => r.frequency),
            ties: infos.map((r) => r.ties),
          };
        }
        return grid.map((row) => formatOne(row));
      }
      const cols = grid[0].length;
      const colSlices: number[][] = Array.from({ length: cols }, (_, c) =>
        grid.map((row) => row[c])
      );
      if (wantInfo) {
        const infos = colSlices.map((col) => computeMode1D(col, skipNaN));
        return {
          value: infos.map((r) => r.value),
          frequency: infos.map((r) => r.frequency),
          ties: infos.map((r) => r.ties),
        };
      }
      return colSlices.map((col) => formatOne(col));
    }
    if (opts.dim !== 0) throw new RangeError(`mode: dim ${opts.dim} out of range for 1-d vector`);
  }

  const raw =
    input !== null && typeof input === 'object' && 'valueOf' in input
      ? (input as { valueOf(): unknown }).valueOf()
      : input;
  const flat: unknown[] = [];
  const collect = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) collect(el);
    } else if (node instanceof Float64Array || node instanceof Float32Array) {
      for (let i = 0; i < node.length; i++) flat.push(node[i]);
    } else {
      flat.push(node);
    }
  };
  collect(raw);
  return formatOne(flat);
}

/** Options for native {@link mad} and {@link median_abs_deviation}. */
export interface MadOptions {
  /** Center statistic: `'median'` (default, median AD), `'mean'` (MATLAB `mad(x, 0)` mean AD), or custom callback. */
  center?: 'median' | 'mean' | ((values: number[]) => number);
  /** Scale divisor: `'raw'` / `1` (default), `'normal'` (`Φ⁻¹(0.75) ≈ 0.67449`), or positive finite number. */
  scale?: number | 'raw' | 'normal';
  /** NaN handling policy (`'propagate' | 'omit' | 'raise'`, default `'propagate'`). */
  nanPolicy?: StatsNanPolicy;
  /** SciPy snake_case alias of `nanPolicy`. */
  nan_policy?: StatsNanPolicy;
  /** Omit NaN values (alias for `nanPolicy: 'omit'`). */
  skipNaN?: boolean;
  /** Pandas alias of `skipNaN`. */
  skipna?: boolean;
}

const MAD_OPTION_KEYS: ReadonlySet<string> = new Set([
  'center',
  'scale',
  'nanPolicy',
  'nan_policy',
  'skipNaN',
  'skipna',
]);

function medianOfSortedNumeric(sorted: readonly number[]): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  const mid = n >>> 1;
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Compute median or mean absolute deviation with SciPy `scale` and `nanPolicy` options.
 */
export function madWithOptions(
  input: readonly number[] | Float64Array | VectorMatrix,
  opts: MadOptions
): number {
  if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new TypeError('mad: options must be a plain object');
  }
  for (const key of Object.keys(opts)) {
    if (!MAD_OPTION_KEYS.has(key)) throw new TypeError(`mad: unknown option "${key}"`);
  }
  const centerOpt = opts.center ?? 'median';
  if (centerOpt !== 'median' && centerOpt !== 'mean' && typeof centerOpt !== 'function') {
    throw new TypeError(
      `mad: center must be 'median', 'mean', or a function (got ${String(centerOpt)})`
    );
  }
  let divisor = 1;
  if (opts.scale !== undefined && opts.scale !== 'raw') {
    if (opts.scale === 'normal') {
      divisor = NORMAL_MAD_SCALE;
    } else if (typeof opts.scale === 'number' && Number.isFinite(opts.scale) && opts.scale > 0) {
      divisor = opts.scale;
    } else {
      throw new TypeError(`mad: scale must be 'raw', 'normal', or a positive finite number`);
    }
  }
  const np = opts.nanPolicy ?? opts.nan_policy;
  if (np !== undefined && np !== 'propagate' && np !== 'omit' && np !== 'raise') {
    throw new TypeError(`mad: invalid nanPolicy "${String(np)}"`);
  }
  const skip = readSkip(opts);
  const policy: StatsNanPolicy = np ?? (skip ? 'omit' : 'propagate');

  let vals = numberVector('mad', input);
  if (vals.length === 0) return NaN;
  if (hasNaN(vals)) {
    if (policy === 'raise') throw new RangeError('mad: input contains NaN');
    if (policy === 'propagate') return NaN;
    vals = vals.filter((v) => !Number.isNaN(v));
    if (vals.length === 0) return NaN;
  }

  let centerVal: number;
  if (centerOpt === 'mean') {
    let sum = 0;
    for (const v of vals) sum += v;
    centerVal = sum / vals.length;
    let absSum = 0;
    for (const v of vals) absSum += Math.abs(v - centerVal);
    return absSum / vals.length / divisor;
  }
  if (typeof centerOpt === 'function') {
    centerVal = centerOpt(vals.slice());
  } else {
    const sorted = vals.slice().sort((a, b) => a - b);
    centerVal = medianOfSortedNumeric(sorted);
  }
  const absDevs = vals.map((v) => Math.abs(v - centerVal)).sort((a, b) => a - b);
  return medianOfSortedNumeric(absDevs) / divisor;
}

/** Supported correlation types for MATLAB-style {@link corr}. */
export type CorrType = 'Pearson' | 'Spearman' | 'Kendall' | 'pearson' | 'spearman' | 'kendall';

/** Row handling for NaN values in MATLAB-style {@link corr}. */
export type CorrRows = 'all' | 'complete' | 'pairwise';

/** Tail option for hypothesis p-values in MATLAB-style {@link corr}. */
export type CorrTail = 'both' | 'right' | 'left';

/** Options for MATLAB-style `corr(X, opts)` and `corr(X, Y, opts)`. */
export interface CorrOptions {
  /** Correlation coefficient family (`'Pearson'` default, `'Spearman'`, `'Kendall'`). */
  type?: CorrType;
  /** MATLAB capitalized alias of {@link type}. */
  Type?: CorrType;
  /** Missing-value handling (`'all'` default, `'complete'`, `'pairwise'`). */
  rows?: CorrRows;
  /** MATLAB capitalized alias of {@link rows}. */
  Rows?: CorrRows;
  /** Alternative hypothesis tail for p-values (`'both'` default, `'right'`, `'left'`). */
  tail?: CorrTail;
  /** MATLAB capitalized alias of {@link tail}. */
  Tail?: CorrTail;
  /** If `true`, return `{ rho, pval }` instead of the correlation value/matrix alone. */
  returnPValues?: boolean;
  /** Alias of {@link returnPValues}. */
  pValues?: boolean;
}

/** Result of `corr(..., { returnPValues: true })` (MATLAB `[RHO, PVAL] = corr(...)`). */
export interface CorrWithPValuesResult {
  rho: number | number[][];
  pval: number | number[][];
}

const CORR_OPTION_KEYS: ReadonlySet<string> = new Set([
  'type',
  'Type',
  'rows',
  'Rows',
  'tail',
  'Tail',
  'returnPValues',
  'pValues',
]);

function studentTCDFInternal(t: number, df: number): number {
  if (Number.isNaN(t) || df <= 0) return NaN;
  if (t === 0) return 0.5;
  const x = df / (df + t * t);
  const ib = betaincScalar(df / 2, 0.5, x);
  return t > 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

function normalCDFInternal(z: number): number {
  return 0.5 * erfcSelfContained(-z / Math.SQRT2);
}

function pearsonPair(x: number[], y: number[]): { r: number; pval: number } {
  const n = x.length;
  if (n < 2) return { r: NaN, pval: NaN };
  if (hasNaN(x) || hasNaN(y)) return { r: NaN, pval: NaN };
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += x[i];
    my += y[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return { r: NaN, pval: NaN };
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  if (n < 3) return { r, pval: NaN };
  const df = n - 2;
  if (Math.abs(r) >= 1) return { r, pval: 0 };
  const t = r * Math.sqrt(df / (1 - r * r));
  return { r, pval: t };
}

function pairCorrAndP(
  x: number[],
  y: number[],
  kind: 'pearson' | 'spearman' | 'kendall',
  tail: CorrTail
): { r: number; pval: number } {
  const n = x.length;
  if (n < 2 || hasNaN(x) || hasNaN(y)) return { r: NaN, pval: NaN };

  if (kind === 'pearson') {
    const { r, pval: tOrZero } = pearsonPair(x, y);
    if (Number.isNaN(r)) return { r: NaN, pval: NaN };
    if (n < 3) return { r, pval: NaN };
    if (Math.abs(r) >= 1) {
      const pval = tail === 'both' ? 0 : tail === 'right' ? (r > 0 ? 0 : 1) : r < 0 ? 0 : 1;
      return { r, pval };
    }
    const df = n - 2;
    const cdf = studentTCDFInternal(tOrZero, df);
    const pval = tail === 'both' ? 2 * Math.min(cdf, 1 - cdf) : tail === 'right' ? 1 - cdf : cdf;
    return { r, pval };
  }

  if (kind === 'spearman') {
    const rx = rankdata(x);
    const ry = rankdata(y);
    const { r, pval: tOrZero } = pearsonPair(rx, ry);
    if (Number.isNaN(r)) return { r: NaN, pval: NaN };
    if (n < 3) return { r, pval: NaN };
    if (Math.abs(r) >= 1) {
      const pval = tail === 'both' ? 0 : tail === 'right' ? (r > 0 ? 0 : 1) : r < 0 ? 0 : 1;
      return { r, pval };
    }
    const df = n - 2;
    const cdf = studentTCDFInternal(tOrZero, df);
    const pval = tail === 'both' ? 2 * Math.min(cdf, 1 - cdf) : tail === 'right' ? 1 - cdf : cdf;
    return { r, pval };
  }

  // Kendall tau-b
  const core = _kendallTauCore(x, y);
  if (Number.isNaN(core.tau)) return { r: NaN, pval: NaN };
  if (n < 3) return { r: core.tau, pval: NaN };
  if (!core.hasTies && kendallShouldUseExact(n, core.Q)) {
    const n0 = (n * (n - 1)) / 2;
    const twoSided = kendallPExact(n, Math.min(core.Q, n0 - core.Q));
    if (tail === 'both') return { r: core.tau, pval: twoSided };
    const oneTail = twoSided / 2;
    const pval =
      tail === 'right'
        ? core.tau >= 0
          ? oneTail
          : 1 - oneTail
        : core.tau <= 0
          ? oneTail
          : 1 - oneTail;
    return { r: core.tau, pval: Math.max(0, Math.min(1, pval)) };
  }
  const z = (3 * core.tau * Math.sqrt(n * (n - 1))) / Math.sqrt(2 * (2 * n + 5));
  const cdf = normalCDFInternal(z);
  const pval = tail === 'both' ? 2 * Math.min(cdf, 1 - cdf) : tail === 'right' ? 1 - cdf : cdf;
  return { r: core.tau, pval };
}

function toColumns(input: unknown, fn: string): { cols: number[][]; isVector: boolean } {
  const raw =
    input !== null && typeof input === 'object' && 'toArray' in input
      ? (input as { toArray(): unknown }).toArray()
      : input;
  if (
    Array.isArray(raw) &&
    raw.length > 0 &&
    (Array.isArray(raw[0]) || ArrayBuffer.isView(raw[0]))
  ) {
    const rows = (raw as unknown[]).map((r, i) => numberVector(`${fn} row ${i}`, r as number[]));
    const nCols = rows[0].length;
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].length !== nCols) {
        throw new RangeError(`${fn}: matrix rows must have equal length`);
      }
    }
    const cols = Array.from({ length: nCols }, (_, j) => rows.map((r) => r[j]));
    return { cols, isVector: false };
  }
  const vec = numberVector(fn, raw as number[]);
  return { cols: [vec], isVector: true };
}

/**
 * MATLAB-compatible `corr(X, opts?)` and `corr(X, Y, opts)` supporting
 * `Type` (`'Pearson' | 'Spearman' | 'Kendall'`), `Rows` (`'all' | 'complete' | 'pairwise'`),
 * `Tail` (`'both' | 'right' | 'left'`), and optional p-value matrix output.
 */
export function corrExtended(
  xInput: unknown,
  yInput?: unknown,
  opts: CorrOptions = {}
): number | number[][] | CorrWithPValuesResult {
  if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new TypeError('corr: options must be a plain object');
  }
  for (const key of Object.keys(opts)) {
    if (!CORR_OPTION_KEYS.has(key)) throw new TypeError(`corr: unknown option "${key}"`);
  }
  const rawType = opts.type ?? opts.Type ?? 'Pearson';
  const kindLower = String(rawType).toLowerCase();
  if (kindLower !== 'pearson' && kindLower !== 'spearman' && kindLower !== 'kendall') {
    throw new TypeError(
      `corr: unknown Type "${String(rawType)}"; expected Pearson, Spearman, or Kendall`
    );
  }
  const kind = kindLower as 'pearson' | 'spearman' | 'kendall';

  const rowsOpt = opts.rows ?? opts.Rows ?? 'all';
  if (rowsOpt !== 'all' && rowsOpt !== 'complete' && rowsOpt !== 'pairwise') {
    throw new TypeError(
      `corr: unknown Rows "${String(rowsOpt)}"; expected all, complete, or pairwise`
    );
  }
  const tailOpt = opts.tail ?? opts.Tail ?? 'both';
  if (tailOpt !== 'both' && tailOpt !== 'right' && tailOpt !== 'left') {
    throw new TypeError(`corr: unknown Tail "${String(tailOpt)}"; expected both, right, or left`);
  }
  const returnP = Boolean(opts.returnPValues || opts.pValues);

  const left = toColumns(xInput, 'corr');
  const right = yInput !== undefined ? toColumns(yInput, 'corr') : left;
  const nObs = left.cols.length > 0 ? left.cols[0].length : 0;
  const nObsR = right.cols.length > 0 ? right.cols[0].length : 0;
  if (nObs !== nObsR) {
    throw new RangeError(`corr: row count mismatch (${nObs} vs ${nObsR})`);
  }

  let lCols = left.cols;
  let rCols = right.cols;
  if (rowsOpt === 'complete') {
    const keep: number[] = [];
    for (let i = 0; i < nObs; i++) {
      const okL = lCols.every((c) => !Number.isNaN(c[i]));
      const okR = rCols.every((c) => !Number.isNaN(c[i]));
      if (okL && okR) keep.push(i);
    }
    lCols = lCols.map((c) => keep.map((i) => c[i]));
    rCols = rCols.map((c) => keep.map((i) => c[i]));
  }

  const computePair = (cx: number[], cy: number[]): { r: number; pval: number } => {
    if (rowsOpt === 'pairwise') {
      const px: number[] = [];
      const py: number[] = [];
      for (let i = 0; i < cx.length; i++) {
        if (!Number.isNaN(cx[i]) && !Number.isNaN(cy[i])) {
          px.push(cx[i]);
          py.push(cy[i]);
        }
      }
      return pairCorrAndP(px, py, kind, tailOpt);
    }
    return pairCorrAndP(cx, cy, kind, tailOpt);
  };

  // Two 1-D vectors → scalar result
  if (yInput !== undefined && left.isVector && right.isVector) {
    const { r, pval } = computePair(lCols[0], rCols[0]);
    return returnP ? { rho: r, pval } : r;
  }

  const p = lCols.length;
  const q = rCols.length;
  const same = yInput === undefined;
  const rho: number[][] = Array.from({ length: p }, () => new Array<number>(q).fill(NaN));
  const pval: number[][] = Array.from({ length: p }, () => new Array<number>(q).fill(NaN));

  for (let i = 0; i < p; i++) {
    const startJ = same ? i : 0;
    for (let j = startJ; j < q; j++) {
      const res = computePair(lCols[i], rCols[j]);
      if (same && i === j) {
        const hasVal = !Number.isNaN(res.r);
        rho[i][i] = hasVal ? 1 : NaN;
        pval[i][i] = hasVal ? 1 : NaN;
      } else {
        rho[i][j] = res.r;
        pval[i][j] = res.pval;
        if (same) {
          rho[j][i] = res.r;
          pval[j][i] = res.pval;
        }
      }
    }
  }
  return returnP ? { rho, pval } : rho;
}
