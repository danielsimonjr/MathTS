import { deepForEach } from '@danielsimonjr/mathts-core/internal';
import { factoryTypeOf } from '@danielsimonjr/mathts-core/factory-substrate';
/** Shared input validation and axis traversal for typed vector and matrix reductions. */
/** A `Float32Array` or `Float64Array` numeric column. */
export type FloatTyped = Float32Array | Float64Array;

/** Plain array or typed-array input accepted by typed reductions. */
export type NumericVectorInput = number[] | FloatTyped;

/** mathjs variance/std normalization strings. */
export type VarianceNorm = 'unbiased' | 'uncorrected' | 'biased';

/** MATLAB-style NaN handling flag for reductions. */
export type NanFlag = 'omitnan' | 'includenan';

/** Options for NumPy/MATLAB-style statistics (`ddof`, `skipNaN` / `skipna`, `nanFlag`, `weights`, `all`, `vecdim`, `returnIndex`). */
export type StatReduceOptions = {
  /**
   * NumPy/pandas delta degrees of freedom. The divisor is `n - ddof`.
   * `0` is population (`'uncorrected'`), `1` is sample (`'unbiased'`).
   * Any non-negative integer is accepted; `ddof >= n` yields `NaN`.
   */
  ddof?: number;
  /** Omit NaN values, as `numpy.nanmean`. `±Infinity` is kept. */
  skipNaN?: boolean;
  /** Pandas spelling of {@link skipNaN}. */
  skipna?: boolean;
  /** MATLAB NaN flag: `'omitnan'` or `'includenan'`. */
  nanFlag?: NanFlag;
  /** mathjs normalization. Conflicts with `ddof` when they name different divisors. */
  normalization?: VarianceNorm;
  /** Non-negative observation weights (MATLAB `'Weights'` / weighted reduction). */
  weights?: readonly number[] | Float64Array;
  /** Reduce over all elements (MATLAB `'all'`). */
  all?: boolean;
  /** Vector of zero-based axes to reduce over simultaneously (MATLAB `vecdim`). */
  vecdim?: readonly number[];
  /** For `min`/`max`: return `{ value, index }` instead of the value alone. */
  returnIndex?: boolean;
};

/** Type guard for {@link FloatTyped} buffers. */
export function isFloatTyped(x: unknown): x is FloatTyped {
  return x instanceof Float32Array || x instanceof Float64Array;
}

/** Copy `ArrayLike<number>` into a mutable `number[]` without `Array.from`. */
export function copyToNumberArray(a: ArrayLike<number>): number[] {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i];
  return out;
}

/** Optionally drop NaN entries before a reduction. `±Infinity` is kept (NumPy `nanmean`). */
export function finiteNumbers(x: ArrayLike<number>, skipNaN: boolean): number[] {
  if (!skipNaN) {
    if (Array.isArray(x)) return x as number[];
    return copyToNumberArray(x);
  }
  const out: number[] = [];
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (!Number.isNaN(v)) out.push(v);
  }
  return out;
}

const VARIANCE_NORMS: ReadonlySet<string> = new Set(['unbiased', 'uncorrected', 'biased']);
const KNOWN_STAT_OPTION_KEYS: ReadonlySet<string> = new Set([
  'ddof',
  'skipNaN',
  'skipna',
  'nanFlag',
  'normalization',
  'weights',
  'all',
  'vecdim',
  'returnIndex',
]);

/** True when `value` is one of the mathjs variance normalization strings. */
export function isVarianceNorm(value: unknown): value is VarianceNorm {
  return typeof value === 'string' && VARIANCE_NORMS.has(value);
}

/**
 * Parse a MATLAB reduction flag string (`'omitnan'`, `'includenan'`, `'all'`).
 * Throws a `TypeError` for any other string.
 */
export function parseReductionFlag(flag: string): { skipNaN: boolean; all: boolean } {
  if (flag === 'omitnan') return { skipNaN: true, all: false };
  if (flag === 'includenan') return { skipNaN: false, all: false };
  if (flag === 'all') return { skipNaN: false, all: true };
  throw new TypeError(
    `Unknown reduction flag "${flag}". Expected "omitnan", "includenan", or "all".`
  );
}

/**
 * Read the NaN-skip option of `o`. `skipNaN`, `skipna`, and `nanFlag` are aliases.
 *
 * @returns The skip value, or `undefined` when none is set.
 * @throws TypeError if a value is invalid or two spellings disagree.
 */
export function readSkip(o: StatReduceOptions): boolean | undefined {
  const a = o.skipNaN;
  const b = o.skipna;
  const nf = o.nanFlag;
  if (a !== undefined && typeof a !== 'boolean') {
    throw new TypeError('skipNaN must be a boolean');
  }
  if (b !== undefined && typeof b !== 'boolean') {
    throw new TypeError('skipna must be a boolean');
  }
  if (nf !== undefined && nf !== 'omitnan' && nf !== 'includenan') {
    throw new TypeError(`nanFlag must be "omitnan" or "includenan" (got ${JSON.stringify(nf)})`);
  }
  if (a !== undefined && b !== undefined && a !== b) {
    throw new TypeError('skipNaN and skipna disagree');
  }
  const fromFlag = nf === undefined ? undefined : nf === 'omitnan';
  const fromBool = a ?? b;
  if (fromBool !== undefined && fromFlag !== undefined && fromBool !== fromFlag) {
    throw new TypeError('skipNaN/skipna and nanFlag disagree');
  }
  return fromBool ?? fromFlag;
}

/** Parse and validate the second-argument options object for typed stats. */
export function parseStatOptions(arg: unknown): StatReduceOptions {
  if (arg === null || arg === undefined || typeof arg !== 'object' || Array.isArray(arg)) {
    throw new TypeError(
      'Expected an options object with optional ddof (non-negative integer), normalization ' +
        "('unbiased' | 'uncorrected' | 'biased'), skipNaN/skipna (boolean), nanFlag, weights, all, vecdim, or returnIndex"
    );
  }
  const o = arg as StatReduceOptions;
  for (const key of Object.keys(o)) {
    if (!KNOWN_STAT_OPTION_KEYS.has(key)) {
      throw new TypeError(`Unknown statistical reduction option "${key}"`);
    }
  }
  const out: StatReduceOptions = {};
  if (o.ddof !== undefined) {
    if (typeof o.ddof !== 'number' || !Number.isInteger(o.ddof) || o.ddof < 0) {
      throw new TypeError('ddof must be a non-negative integer');
    }
    out.ddof = o.ddof;
  }
  if (o.normalization !== undefined) {
    if (!isVarianceNorm(o.normalization)) {
      throw new TypeError(
        `Unknown normalization "${String(o.normalization)}". ` +
          'Choose "unbiased" (default), "uncorrected", or "biased".'
      );
    }
    out.normalization = o.normalization;
  }
  const skip = readSkip(o);
  if (skip !== undefined) out.skipNaN = skip;
  if (o.weights !== undefined) {
    if (!Array.isArray(o.weights) && !(o.weights instanceof Float64Array)) {
      throw new TypeError('weights must be an array or Float64Array of non-negative numbers');
    }
    out.weights = o.weights;
  }
  if (o.all !== undefined) {
    if (typeof o.all !== 'boolean') throw new TypeError('all must be a boolean');
    out.all = o.all;
  }
  if (o.vecdim !== undefined) {
    if (!Array.isArray(o.vecdim) || o.vecdim.length === 0) {
      throw new TypeError('vecdim must be a non-empty array of non-negative integers');
    }
    for (const d of o.vecdim) {
      if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
        throw new TypeError('vecdim entries must be non-negative integers');
      }
    }
    out.vecdim = o.vecdim;
  }
  if (o.returnIndex !== undefined) {
    if (typeof o.returnIndex !== 'boolean') throw new TypeError('returnIndex must be a boolean');
    out.returnIndex = o.returnIndex;
  }
  if (
    out.ddof === undefined &&
    out.skipNaN === undefined &&
    out.normalization === undefined &&
    out.weights === undefined &&
    out.all === undefined &&
    out.vecdim === undefined &&
    out.returnIndex === undefined
  ) {
    throw new TypeError(
      'Expected an options object with optional ddof (non-negative integer), normalization ' +
        "('unbiased' | 'uncorrected' | 'biased'), and skipNaN/skipna (boolean)"
    );
  }
  if (out.ddof !== undefined && out.normalization !== undefined) {
    const expected = out.ddof === 0 ? 'uncorrected' : out.ddof === 1 ? 'unbiased' : undefined;
    if (expected !== out.normalization) {
      throw new TypeError(
        `Conflicting variance options: { ddof: ${out.ddof} } and normalization ` +
          `'${out.normalization}'. Pass one divisor, not both.`
      );
    }
  }
  return out;
}

/** How to scale a sum of squared deviations. `ddof` follows NumPy (`NaN` when `n <= ddof`). */
export type VarianceRequest = { kind: 'norm'; norm: VarianceNorm } | { kind: 'ddof'; ddof: number };

/**
 * Map `{ ddof }`, a normalization or MATLAB NaN flag string, or both to a variance request + options.
 * A string alone keeps the mathjs divisor (`'unbiased'` on one value is 0).
 * An explicit `ddof` uses NumPy: divide by `n - ddof`, and return `NaN` when that is not positive.
 */
export function normalizationFromSecondArg(
  arg: string | StatReduceOptions | undefined,
  defaultNorm: VarianceNorm = 'unbiased'
): {
  request: VarianceRequest;
  skipNaN: boolean;
  weights?: readonly number[] | Float64Array;
  all?: boolean;
  vecdim?: readonly number[];
  returnIndex?: boolean;
} {
  if (arg === undefined) return { request: { kind: 'norm', norm: defaultNorm }, skipNaN: false };
  if (typeof arg === 'string') {
    if (arg === 'omitnan') {
      return { request: { kind: 'norm', norm: defaultNorm }, skipNaN: true };
    }
    if (arg === 'includenan') {
      return { request: { kind: 'norm', norm: defaultNorm }, skipNaN: false };
    }
    if (arg === 'all') {
      return { request: { kind: 'norm', norm: defaultNorm }, skipNaN: false, all: true };
    }
    if (!isVarianceNorm(arg)) {
      throw new TypeError(
        `Unknown normalization "${arg}". Choose "unbiased" (default), "uncorrected", or "biased".`
      );
    }
    return { request: { kind: 'norm', norm: arg }, skipNaN: false };
  }
  const opts = parseStatOptions(arg);
  const base = {
    skipNaN: opts.skipNaN === true,
    weights: opts.weights,
    all: opts.all,
    vecdim: opts.vecdim,
    returnIndex: opts.returnIndex,
  };
  if (opts.ddof !== undefined) {
    return { request: { kind: 'ddof', ddof: opts.ddof }, ...base };
  }
  return {
    request: { kind: 'norm', norm: opts.normalization ?? defaultNorm },
    ...base,
  };
}

/**
 * Merge a positional mathjs normalization string with an options object.
 * Disagreeing `ddof` and normalization throw.
 */
export function normalizationFromStringAndOptions(
  norm: string,
  opts: StatReduceOptions | undefined,
  defaultNorm: VarianceNorm = 'unbiased'
): {
  request: VarianceRequest;
  skipNaN: boolean;
  weights?: readonly number[] | Float64Array;
  all?: boolean;
  vecdim?: readonly number[];
  returnIndex?: boolean;
} {
  if (norm === 'omitnan' || norm === 'includenan' || norm === 'all') {
    const merged: StatReduceOptions = { ...opts };
    if (norm === 'omitnan') merged.nanFlag = 'omitnan';
    else if (norm === 'includenan') merged.nanFlag = 'includenan';
    else merged.all = true;
    return normalizationFromSecondArg(merged, defaultNorm);
  }
  if (opts?.normalization !== undefined && opts.normalization !== norm) {
    throw new TypeError(
      `Conflicting variance options: normalization '${norm}' and '${opts.normalization}'. ` +
        'Pass one divisor, not both.'
    );
  }
  return normalizationFromSecondArg({ ...opts, normalization: norm as VarianceNorm }, defaultNorm);
}

function unwrapStatsInput(input: unknown): unknown {
  if (Array.isArray(input) || isFloatTyped(input) || input == null) return input;
  if (typeof input === 'object') {
    const o = input as { toArray?: () => unknown; valueOf?: () => unknown };
    if (typeof o.toArray === 'function') return o.toArray();
    if (typeof o.valueOf === 'function') {
      const v = o.valueOf();
      if (v !== input) return v;
    }
  }
  return input;
}

/**
 * A rectangular numeric matrix as rows, or `null` when `input` is not one
 * (1-d data, BigNumber cells, ragged rows).
 */
export function numberGrid(input: unknown): number[][] | null {
  const raw = unwrapStatsInput(input);
  if (!Array.isArray(raw) || raw.length === 0 || !Array.isArray(raw[0])) return null;
  const rows = raw as unknown[][];
  const cols = rows[0].length;
  const out: number[][] = new Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row) || row.length !== cols) return null;
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      if (typeof row[c] !== 'number') return null;
      copy[c] = row[c] as number;
    }
    out[r] = copy;
  }
  return out;
}

/** Flatten a numeric vector or rectangular matrix. NaNs are kept unless `skipNaN`. */
export function flattenNumeric(input: unknown, skipNaN: boolean): number[] {
  const grid = numberGrid(input);
  if (grid) {
    const out: number[] = [];
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const v = row[c];
        if (!skipNaN || !Number.isNaN(v)) out.push(v);
      }
    }
    return out;
  }
  const raw = unwrapStatsInput(input);
  if (Array.isArray(raw) || isFloatTyped(raw)) {
    if (Array.isArray(raw)) {
      for (let i = 0; i < raw.length; i++) {
        if (typeof raw[i] !== 'number') {
          throw new TypeError('expected numeric values');
        }
      }
    }
    return finiteNumbers(raw as ArrayLike<number>, skipNaN);
  }
  throw new TypeError('expected a numeric vector or matrix');
}

/**
 * Reduce a numeric vector (`dim` 0) or a 2-d matrix along axis `dim` (0 = columns, 1 = rows).
 */
export function reduceNumericMatrix(
  input: unknown,
  dim: number | { valueOf(): number },
  skipNaN: boolean,
  reduce: (xs: ArrayLike<number>) => number
): number | number[] {
  const dimValue = typeof dim === 'number' ? dim : dim.valueOf();
  if (!Number.isInteger(dimValue) || dimValue < 0) {
    throw new RangeError(`dim must be a non-negative integer (got ${String(dimValue)})`);
  }
  const grid = numberGrid(input);
  if (grid) {
    if (dimValue > 1) {
      throw new RangeError(`dim ${dimValue} out of range for a 2-d matrix`);
    }
    if (dimValue === 1) {
      return grid.map((row) => reduce(skipNaN ? finiteNumbers(row, true) : row));
    }
    const cols = grid[0].length;
    const out = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const col = new Array<number>(grid.length);
      for (let r = 0; r < grid.length; r++) col[r] = grid[r][c];
      out[c] = reduce(skipNaN ? finiteNumbers(col, true) : col);
    }
    return out;
  }
  const raw = unwrapStatsInput(input);
  if (Array.isArray(raw) || isFloatTyped(raw)) {
    if (dimValue !== 0) {
      throw new RangeError(`dim ${dimValue} out of range for a 1-d vector`);
    }
    return reduce(flattenNumeric(raw, skipNaN));
  }
  throw new TypeError('expected a numeric vector or matrix');
}

/** Describe a scalar dispatch failure in terms of the outer collection operation. */
export function reductionError(err: unknown, name: string, value?: unknown): Error {
  const error = err as Error & { data?: { actual: string } };
  const unexpected = String(error).includes('Unexpected type');
  if (!unexpected && !String(error).includes('complex numbers')) return error;
  const details =
    value !== undefined
      ? ` (type: ${factoryTypeOf(value)}, value: ${JSON.stringify(value)})`
      : unexpected
        ? ` (type: ${error.data?.actual ?? 'unknown'})`
        : '';
  const reason = unexpected
    ? 'unexpected type of argument'
    : 'no ordering relation is defined for complex numbers';
  return new TypeError(`Cannot calculate ${name}, ${reason}${details}`);
}

/** Accumulate mixed scalar leaves without coercing the first value to a number. */
export function accumulateScalars(
  input: Parameters<typeof deepForEach>[0],
  name: string,
  add: (a: unknown, b: unknown) => unknown,
  parseNumber: (x: string) => unknown
) {
  let sum: unknown;
  let num = 0;
  deepForEach(input, (value: unknown) => {
    try {
      const x = typeof value === 'string' ? parseNumber(value) : value;
      sum = sum === undefined ? x : add(sum, x);
      num++;
    } catch (err) {
      throw reductionError(err, name, value);
    }
  });
  return { sum, num };
}

/** Check whether every array element is a primitive number. */
export function isFlatNumberArray(arr: unknown[]): arr is number[] {
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') {
      return false;
    }
  }
  return true;
}

/**
 * Reduce a numeric vector or 2-D matrix over a vector of zero-based axes (`vecdim`).
 * Reducing over all axes produces a scalar; reducing over one axis matches `reduceNumericMatrix`.
 */
export function reduceVecdimNumeric(
  input: unknown,
  vecdim: readonly number[],
  skipNaN: boolean,
  reduce: (xs: ArrayLike<number>) => number
): number | number[] {
  const unique = [...new Set(vecdim)].sort((a, b) => a - b);
  const grid = numberGrid(input);
  if (grid) {
    for (const d of unique) {
      if (d > 1) throw new RangeError(`vecdim ${d} out of range for a 2-d matrix`);
    }
    if (unique.length === 2) {
      return reduce(flattenNumeric(grid, skipNaN));
    }
    return reduceNumericMatrix(grid, unique[0], skipNaN, reduce);
  }
  const raw = unwrapStatsInput(input);
  if (Array.isArray(raw) || isFloatTyped(raw)) {
    for (const d of unique) {
      if (d !== 0) throw new RangeError(`vecdim ${d} out of range for a 1-d vector`);
    }
    return reduce(flattenNumeric(raw, skipNaN));
  }
  throw new TypeError('expected a numeric vector or matrix');
}

/**
 * Weighted arithmetic mean: `sum(w_i * x_i) / sum(w_i)`.
 * Honors `skipNaN` by omitting observations where `x_i` or `w_i` is `NaN`.
 */
export function weightedMeanNumeric(
  xs: ArrayLike<number>,
  ws: ArrayLike<number>,
  skipNaN: boolean
): number {
  if (xs.length !== ws.length) {
    throw new RangeError(`weights length (${ws.length}) must match data length (${xs.length})`);
  }
  let sw = 0;
  let swx = 0;
  let seen = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const w = ws[i];
    if (typeof w !== 'number') throw new TypeError('weights must contain numbers');
    if (w < 0) throw new RangeError('weights must be non-negative');
    if (Number.isNaN(x) || Number.isNaN(w)) {
      if (skipNaN) continue;
      return NaN;
    }
    sw += w;
    swx += w * x;
    seen++;
  }
  if (seen === 0 || sw === 0) return NaN;
  return swx / sw;
}

/**
 * Weighted variance supporting `ddof` / `normalization` and `skipNaN`.
 *
 * - Population / `ddof: 0` / `'uncorrected'`: `sum(w_i * (x_i - m)^2) / sum(w_i)` (matches MATLAB `var(x, w)`).
 * - Sample / `ddof: 1` / `'unbiased'`: reliability-weights form `sum(w_i * (x_i - m)^2) / (sum(w) - sum(w^2)/sum(w))`.
 * - `'biased'`: `sum(w_i * (x_i - m)^2) / (sum(w) + 1)`.
 */
export function weightedVarianceNumeric(
  xs: ArrayLike<number>,
  ws: ArrayLike<number>,
  request: VarianceRequest,
  skipNaN: boolean
): number {
  const m = weightedMeanNumeric(xs, ws, skipNaN);
  if (Number.isNaN(m)) return NaN;
  let sw = 0;
  let sw2 = 0;
  let ss = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const w = ws[i];
    if (Number.isNaN(x) || Number.isNaN(w)) {
      if (skipNaN) continue;
      return NaN;
    }
    const d = x - m;
    sw += w;
    sw2 += w * w;
    ss += w * d * d;
  }
  if (sw === 0) return NaN;
  if (request.kind === 'ddof') {
    if (request.ddof === 0) return ss / sw;
    const denom = sw - (request.ddof * sw2) / sw;
    return denom <= 0 ? NaN : ss / denom;
  }
  if (request.norm === 'uncorrected') return ss / sw;
  if (request.norm === 'biased') return ss / (sw + 1);
  const denom = sw - sw2 / sw;
  return denom <= 0 ? NaN : ss / denom;
}

/** Result of an index-returning extremum (`min` / `max` with `{ returnIndex: true }`). */
export interface ExtremumIndexResult {
  value: number | number[];
  index: number | number[];
}

function extremum1DWithIndex(
  xs: ArrayLike<number>,
  isMax: boolean,
  skipNaN: boolean
): { value: number; index: number } {
  let bestVal = NaN;
  let bestIdx = -1;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (Number.isNaN(v)) {
      if (skipNaN) continue;
      return { value: NaN, index: i };
    }
    if (bestIdx === -1 || (isMax ? v > bestVal : v < bestVal)) {
      bestVal = v;
      bestIdx = i;
    }
  }
  return { value: bestVal, index: bestIdx };
}

/**
 * Compute minimum or maximum value together with its 0-based index (MATLAB `[M, I] = max/min(...)`).
 */
export function extremumWithIndexNumeric(
  input: unknown,
  isMax: boolean,
  dim: number | undefined,
  skipNaN: boolean
): ExtremumIndexResult {
  const grid = numberGrid(input);
  if (grid && dim !== undefined) {
    if (!Number.isInteger(dim) || dim < 0 || dim > 1) {
      throw new RangeError(`dim ${String(dim)} out of range for a 2-d matrix`);
    }
    if (dim === 1) {
      const vals = new Array<number>(grid.length);
      const idxs = new Array<number>(grid.length);
      for (let r = 0; r < grid.length; r++) {
        const res = extremum1DWithIndex(grid[r], isMax, skipNaN);
        vals[r] = res.value;
        idxs[r] = res.index;
      }
      return { value: vals, index: idxs };
    }
    const cols = grid[0].length;
    const vals = new Array<number>(cols);
    const idxs = new Array<number>(cols);
    const col = new Array<number>(grid.length);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < grid.length; r++) col[r] = grid[r][c];
      const res = extremum1DWithIndex(col, isMax, skipNaN);
      vals[c] = res.value;
      idxs[c] = res.index;
    }
    return { value: vals, index: idxs };
  }
  const flat = flattenNumeric(input, false);
  if (dim !== undefined && dim !== 0) {
    throw new RangeError(`dim ${String(dim)} out of range for a 1-d vector`);
  }
  return extremum1DWithIndex(flat, isMax, skipNaN);
}
