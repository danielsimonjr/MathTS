/**
 * MATLAB row/sortedness operations (`issorted`, `issortedrows`, `sortrows`) and
 * PTC Mathcad Prime vector/matrix sorting utilities (`csort`, `rsort`, `order`,
 * `reverse`) (`#1610`).
 */
import {
  assert1DArrayLike,
  assert2DArrayLike,
  assertArrayLike,
  assertInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  compareValues,
  deepCopyPlain,
  flattenRowMajor,
  isNumericTypedArray,
  isOptionsRecord,
  isValueNaN,
  normalizeSortAxis,
  reshapeFromFlat,
  stableArgsortLane,
  transformAlongAxis,
  type NestedValues,
  type NumericTypedArray,
  type SortableInput,
} from './helpers.js';
import type { ArraySortDirection, MissingPlacement } from './sort.js';

/** Sort-check direction accepted by {@link issorted} and {@link issortedrows}. */
export type IssortedDirection =
  | 'ascend'
  | 'descend'
  | 'asc'
  | 'desc'
  | 'monotonic'
  | 'strictascend'
  | 'strictdescend'
  | 'strictmonotonic';

/** Options for {@link issorted}. */
export interface IssortedOptions {
  /** Axis along which to check sortedness (default `0`, matching MATLAB column-wise check). */
  readonly axis?: number;
  /** Required ordering direction (default `'ascend'`). */
  readonly direction?: IssortedDirection;
  /** Expected NaN placement (`'auto'` default: last for ascend, first for descend; or `'first'`/`'last'`). */
  readonly missingPlacement?: MissingPlacement;
}

/** Options for {@link sortrows}. */
export interface SortrowsOptions {
  /** Column indices to sort by (1-based signed MATLAB integers by default: negative = descend; or 0-based when `zeroBased: true`). */
  readonly columns?: number | readonly number[] | NumericTypedArray;
  /** Single direction or per-column directions (`'ascend'` | `'descend'`). */
  readonly direction?: ArraySortDirection | readonly ArraySortDirection[];
  /** NaN placement rule (`'auto'` default: last for ascend, first for descend; or `'first'`/`'last'`). */
  readonly missingPlacement?: MissingPlacement;
  /** When `true`, return `{ values, indices }` with 0-based original row indices. */
  readonly returnIndices?: boolean;
  /** When `true`, interpret `columns` as 0-based indices (`0..ncols-1`). Default `false` (MATLAB 1-based signed). */
  readonly zeroBased?: boolean;
}

/** Structured result returned by {@link sortrows} when `{ returnIndices: true }`. */
export interface SortrowsResult {
  /** Row-sorted 2-D plain array. */
  readonly values: unknown[][];
  /** 0-based original row indices mapping input rows to output rows. */
  readonly indices: number[];
}

/** Options for {@link issortedrows}. */
export interface IssortedrowsOptions {
  /** Column indices to check (1-based signed MATLAB integers by default, or 0-based when `zeroBased: true`). */
  readonly columns?: number | readonly number[] | NumericTypedArray;
  /** Single direction or per-column directions. */
  readonly direction?: IssortedDirection | readonly IssortedDirection[];
  /** NaN placement rule (`'auto'` default, `'first'`, or `'last'`). */
  readonly missingPlacement?: MissingPlacement;
  /** When `true`, interpret `columns` as 0-based indices. Default `false` (MATLAB 1-based signed). */
  readonly zeroBased?: boolean;
}

/** Origin convention option for Mathcad functions ({@link csort}, {@link rsort}, {@link order}). */
export interface MathcadIndexOptions {
  /** Index base (`0` default matching JS & Mathcad `ORIGIN=0`, or `1` for Mathcad `ORIGIN=1`). */
  readonly origin?: 0 | 1;
}

/** Options for {@link reverse}. */
export interface ReverseOptions {
  /** Axis along which to reverse (`0` default matching Mathcad vector/row reversal; `null` reverses all axes). */
  readonly axis?: number | null;
}

function normalizeIssortedDir(fn: string, dir: unknown): IssortedDirection {
  if (dir === undefined) return 'ascend';
  if (typeof dir !== 'string') {
    throw new TypeError(`${fn}: direction must be a string`);
  }
  if (dir === 'asc') return 'ascend';
  if (dir === 'desc') return 'descend';
  if (
    dir === 'ascend' ||
    dir === 'descend' ||
    dir === 'monotonic' ||
    dir === 'strictascend' ||
    dir === 'strictdescend' ||
    dir === 'strictmonotonic'
  ) {
    return dir;
  }
  throw new RangeError(
    `${fn}: direction must be 'ascend', 'descend', 'monotonic', 'strictascend', 'strictdescend', or 'strictmonotonic'`
  );
}

function normalizeMissingPlacement(fn: string, val: unknown): MissingPlacement {
  if (val === undefined) return 'auto';
  if (typeof val !== 'string') {
    throw new TypeError(`${fn}: missingPlacement must be a string`);
  }
  if (val === 'auto' || val === 'first' || val === 'last') return val;
  throw new RangeError(`${fn}: missingPlacement must be 'auto', 'first', or 'last'`);
}

function comparePairWithNaN(
  a: unknown,
  b: unknown,
  descending: boolean,
  placement: MissingPlacement
): number {
  const nanLast = placement === 'last' ? true : placement === 'first' ? false : !descending;
  const aNaN = isValueNaN(a);
  const bNaN = isValueNaN(b);
  if (aNaN || bNaN) {
    if (aNaN && bNaN) return 0;
    if (aNaN) return nanLast ? 1 : -1;
    return nanLast ? -1 : 1;
  }
  const c = compareValues(a, b, true);
  return descending ? -c : c;
}

function isLaneSortedFixed(
  lane: readonly unknown[],
  descending: boolean,
  strict: boolean,
  placement: MissingPlacement
): boolean {
  const n = lane.length;
  if (strict) {
    for (let i = 0; i < n; i++) {
      if (isValueNaN(lane[i])) return false;
    }
  }
  if (n <= 1) return true;

  for (let i = 0; i < n - 1; i++) {
    const c = comparePairWithNaN(lane[i], lane[i + 1], descending, placement);
    if (strict ? c >= 0 : c > 0) return false;
  }
  return true;
}

function isLaneSorted(
  lane: readonly unknown[],
  direction: IssortedDirection,
  placement: MissingPlacement
): boolean {
  if (direction === 'ascend') return isLaneSortedFixed(lane, false, false, placement);
  if (direction === 'descend') return isLaneSortedFixed(lane, true, false, placement);
  if (direction === 'strictascend') return isLaneSortedFixed(lane, false, true, placement);
  if (direction === 'strictdescend') return isLaneSortedFixed(lane, true, true, placement);
  if (direction === 'monotonic') {
    return (
      isLaneSortedFixed(lane, false, false, placement) ||
      isLaneSortedFixed(lane, true, false, placement)
    );
  }
  // strictmonotonic
  return (
    isLaneSortedFixed(lane, false, true, placement) ||
    isLaneSortedFixed(lane, true, true, placement)
  );
}

/**
 * Determine whether an array is sorted along an axis, matching MATLAB R2026b `issorted`.
 *
 * Supports `'ascend'` (default), `'descend'`, `'monotonic'`, `'strictascend'`,
 * `'strictdescend'`, and `'strictmonotonic'`, plus `missingPlacement: 'auto' | 'first' | 'last'`.
 * For multi-dimensional inputs, checks along `axis` (default `0`, matching MATLAB column-wise
 * semantics) and returns `true` iff every slice along that axis is sorted.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param directionOrAxis - Optional direction string, axis integer, or {@link IssortedOptions}.
 * @param directionOrOptions - Optional direction string or {@link IssortedOptions} when `axis` is positional.
 * @returns `true` if sorted according to the requested rule, `false` otherwise.
 * @throws TypeError if `a` is not array-like or options have invalid types.
 * @throws RangeError if `a` is ragged, `axis` is out of bounds, or options have invalid values.
 */
export function issorted(
  a: SortableInput,
  directionOrAxis?: IssortedDirection | number | IssortedOptions,
  directionOrOptions?: IssortedDirection | IssortedOptions
): boolean {
  const { plain, shape } = assertArrayLike('issorted', 'a', a);

  let axis = 0;
  let directionVal: unknown;
  let opts: Record<string, unknown> | undefined;

  if (directionOrAxis === undefined) {
    opts = assertOptionalOptions('issorted', directionOrOptions);
  } else if (typeof directionOrAxis === 'number') {
    axis = assertInt('issorted', 'axis', directionOrAxis);
    if (typeof directionOrOptions === 'string') directionVal = directionOrOptions;
    else opts = assertOptionalOptions('issorted', directionOrOptions);
  } else if (typeof directionOrAxis === 'string') {
    directionVal = directionOrAxis;
    opts = assertOptionalOptions('issorted', directionOrOptions);
  } else if (isOptionsRecord(directionOrAxis)) {
    if (directionOrOptions !== undefined) {
      throw new TypeError('issorted: unexpected third argument when options object is provided');
    }
    opts = directionOrAxis;
  } else {
    throw new TypeError(
      'issorted: second argument must be a direction string, axis integer, or options object'
    );
  }

  if (opts !== undefined) {
    if (opts.axis !== undefined) axis = assertInt('issorted', 'axis', opts.axis);
    if (opts.direction !== undefined) directionVal = opts.direction;
  }

  const direction = normalizeIssortedDir('issorted', directionVal);
  const placement = normalizeMissingPlacement('issorted', opts?.missingPlacement);
  const normAxis = normalizeSortAxis('issorted', axis, shape.length);

  if (shape.length === 1) {
    return isLaneSorted(plain, direction, placement);
  }

  const flat = flattenRowMajor(plain, shape);
  if (flat.length === 0) return true;

  let outer = 1;
  for (let d = 0; d < normAxis; d++) outer *= shape[d];
  const axisLen = shape[normAxis];
  let inner = 1;
  for (let d = normAxis + 1; d < shape.length; d++) inner *= shape[d];

  const lane = new Array<unknown>(axisLen);
  for (let o = 0; o < outer; o++) {
    const base = o * axisLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        lane[k] = flat[base + k * inner + i];
      }
      if (!isLaneSorted(lane, direction, placement)) return false;
    }
  }
  return true;
}

interface KeyColSpec {
  readonly col: number;
  readonly dir: IssortedDirection;
}

function parseColumnList(
  fn: string,
  rawCols: unknown,
  ncols: number,
  zeroBased: boolean
): { readonly col: number; readonly negSign: boolean }[] {
  let list: unknown[];
  if (typeof rawCols === 'number') {
    list = [rawCols];
  } else if (Array.isArray(rawCols)) {
    list = rawCols;
  } else if (isNumericTypedArray(rawCols)) {
    list = new Array<number>(rawCols.length);
    for (let i = 0; i < rawCols.length; i++) list[i] = rawCols[i];
  } else {
    throw new TypeError(`${fn}: columns must be an integer or array of integers`);
  }

  const out: { col: number; negSign: boolean }[] = [];
  for (let i = 0; i < list.length; i++) {
    const c = assertInt(fn, `columns[${i}]`, list[i]);
    if (zeroBased) {
      if (c < 0 || c >= ncols) {
        throw new RangeError(
          `${fn}: zero-based column index ${c} is out of bounds for ${ncols} columns`
        );
      }
      out.push({ col: c, negSign: false });
    } else {
      if (c === 0) {
        throw new RangeError(
          `${fn}: MATLAB column indices are 1-based non-zero integers (pass { zeroBased: true } for 0-based indices)`
        );
      }
      const absCol = Math.abs(c);
      if (absCol > ncols) {
        throw new RangeError(`${fn}: column index ${c} is out of bounds for ${ncols} columns`);
      }
      out.push({ col: absCol - 1, negSign: c < 0 });
    }
  }
  return out;
}

function buildRowKeySpecs(
  fn: string,
  ncols: number,
  rawCols: unknown,
  rawDir: unknown,
  zeroBased: boolean,
  allowExtendedDirs: boolean
): KeyColSpec[] {
  const cols =
    rawCols === undefined
      ? Array.from({ length: ncols }, (_, j) => ({ col: j, negSign: false }))
      : parseColumnList(fn, rawCols, ncols, zeroBased);

  const hasNeg = cols.some((c) => c.negSign);
  if (hasNeg && rawDir !== undefined) {
    throw new RangeError(
      `${fn}: cannot specify both negative column indices and an explicit direction`
    );
  }

  const validateOneDir = (d: unknown): IssortedDirection => {
    const norm = normalizeIssortedDir(fn, d);
    if (!allowExtendedDirs && norm !== 'ascend' && norm !== 'descend') {
      throw new RangeError(`${fn}: direction must be 'ascend' or 'descend'`);
    }
    return norm;
  };

  if (rawDir === undefined) {
    return cols.map((c) => ({ col: c.col, dir: c.negSign ? 'descend' : 'ascend' }));
  }

  if (typeof rawDir === 'string') {
    const d = validateOneDir(rawDir);
    return cols.map((c) => ({ col: c.col, dir: d }));
  }

  if (Array.isArray(rawDir)) {
    if (rawDir.length !== cols.length) {
      throw new RangeError(
        `${fn}: direction array length (${rawDir.length}) must match columns length (${cols.length})`
      );
    }
    return cols.map((c, i) => ({ col: c.col, dir: validateOneDir(rawDir[i]) }));
  }

  throw new TypeError(`${fn}: direction must be a string or array of strings`);
}

function parseRowCallArgs(
  fn: string,
  arg2: unknown,
  arg3: unknown,
  arg4: unknown
): {
  readonly rawCols: unknown;
  readonly rawDir: unknown;
  readonly opts: Record<string, unknown> | undefined;
} {
  let rawCols: unknown;
  let rawDir: unknown;
  let opts: Record<string, unknown> | undefined;

  const isDirectionArg = (v: unknown): boolean =>
    typeof v === 'string' || (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string');

  if (arg2 === undefined) {
    opts = assertOptionalOptions(fn, arg3);
  } else if (isOptionsRecord(arg2)) {
    if (arg3 !== undefined || arg4 !== undefined) {
      throw new TypeError(`${fn}: unexpected arguments after options object`);
    }
    opts = arg2;
  } else if (isDirectionArg(arg2)) {
    rawDir = arg2;
    if (arg4 !== undefined) {
      throw new TypeError(`${fn}: unexpected fourth argument when direction is second`);
    }
    opts = assertOptionalOptions(fn, arg3);
  } else {
    rawCols = arg2;
    if (arg3 !== undefined) {
      if (isOptionsRecord(arg3)) {
        if (arg4 !== undefined) {
          throw new TypeError(`${fn}: unexpected fourth argument after options object`);
        }
        opts = arg3;
      } else if (isDirectionArg(arg3)) {
        rawDir = arg3;
        opts = assertOptionalOptions(fn, arg4);
      } else {
        throw new TypeError(`${fn}: third argument must be a direction or options object`);
      }
    }
  }

  if (opts !== undefined) {
    if (opts.columns !== undefined) rawCols = opts.columns;
    if (opts.direction !== undefined) rawDir = opts.direction;
  }
  return { rawCols, rawDir, opts };
}

/**
 * Sort the rows of a 2-D matrix lexicographically by specified columns, matching
 * MATLAB R2026b `sortrows`.
 *
 * - Default sorts ascending by all columns `[1, 2, ..., ncols]`.
 * - Column indices follow MATLAB 1-based signed convention (`2` = col 2 ascend,
 *   `-1` = col 1 descend); pass `{ zeroBased: true }` to use 0-based column indices.
 * - Always stable on ties across key columns; non-mutating.
 * - Pass `{ returnIndices: true }` to receive `{ values, indices }` (0-based row indices).
 *
 * @param a - 2-D rectangular array, Matrix, or Tensor.
 * @param columnOrOptions - Optional column index/array, direction(s), or {@link SortrowsOptions}.
 * @param directionOrOptions - Optional direction(s) or {@link SortrowsOptions}.
 * @param options - Optional {@link SortrowsOptions}.
 * @returns Row-sorted 2-D array, or {@link SortrowsResult} when `returnIndices: true`.
 * @throws TypeError if `a` or options have invalid types.
 * @throws RangeError if `a` is not 2-D, column indices are out of bounds, or options conflict.
 */
export function sortrows(
  a: SortableInput,
  columnOrOptions?:
    | number
    | readonly number[]
    | NumericTypedArray
    | ArraySortDirection
    | readonly ArraySortDirection[]
    | SortrowsOptions,
  directionOrOptions?: ArraySortDirection | readonly ArraySortDirection[] | SortrowsOptions,
  options?: SortrowsOptions
): unknown[][] | SortrowsResult {
  const { rows, nrows, ncols } = assert2DArrayLike('sortrows', 'a', a);
  const { rawCols, rawDir, opts } = parseRowCallArgs(
    'sortrows',
    columnOrOptions,
    directionOrOptions,
    options
  );

  const zeroBased = assertOptionalBoolean('sortrows', 'zeroBased', opts?.zeroBased, false);
  const returnIndices = assertOptionalBoolean(
    'sortrows',
    'returnIndices',
    opts?.returnIndices,
    false
  );
  const placement = normalizeMissingPlacement('sortrows', opts?.missingPlacement);
  const specs = buildRowKeySpecs('sortrows', ncols, rawCols, rawDir, zeroBased, false);

  const indices = new Array<number>(nrows);
  for (let i = 0; i < nrows; i++) indices[i] = i;

  if (nrows > 1 && specs.length > 0) {
    indices.sort((i, j) => {
      const rowA = rows[i];
      const rowB = rows[j];
      for (let s = 0; s < specs.length; s++) {
        const spec = specs[s];
        const c = comparePairWithNaN(
          rowA[spec.col],
          rowB[spec.col],
          spec.dir === 'descend',
          placement
        );
        if (c !== 0) return c;
      }
      return 0;
    });
  }

  const values = new Array<unknown[]>(nrows);
  for (let i = 0; i < nrows; i++) {
    values[i] = rows[indices[i]].slice();
  }
  return returnIndices ? { values, indices } : values;
}

function checkRowsWithFixedSpecs(
  rows: readonly unknown[][],
  specs: readonly {
    readonly col: number;
    readonly descending: boolean;
    readonly strict: boolean;
  }[],
  placement: MissingPlacement
): boolean {
  const nrows = rows.length;
  for (let s = 0; s < specs.length; s++) {
    if (specs[s].strict) {
      const col = specs[s].col;
      for (let i = 0; i < nrows; i++) {
        if (isValueNaN(rows[i][col])) return false;
      }
    }
  }
  if (nrows <= 1 || specs.length === 0) return true;

  for (let i = 0; i < nrows - 1; i++) {
    const rowA = rows[i];
    const rowB = rows[i + 1];
    let decided = false;
    for (let s = 0; s < specs.length; s++) {
      const spec = specs[s];
      const c = comparePairWithNaN(rowA[spec.col], rowB[spec.col], spec.descending, placement);
      if (c > 0) return false;
      if (c < 0) {
        decided = true;
        break;
      }
    }
    if (!decided && specs[specs.length - 1].strict) {
      return false;
    }
  }
  return true;
}

/**
 * Determine whether the rows of a 2-D matrix are sorted lexicographically by the
 * specified columns and directions, matching MATLAB R2026b `issortedrows`.
 *
 * @param a - 2-D rectangular array, Matrix, or Tensor.
 * @param columnOrOptions - Optional column index/array, direction(s), or {@link IssortedrowsOptions}.
 * @param directionOrOptions - Optional direction(s) or {@link IssortedrowsOptions}.
 * @param options - Optional {@link IssortedrowsOptions}.
 * @returns `true` if rows are sorted according to the specification, `false` otherwise.
 * @throws TypeError if `a` or options have invalid types.
 * @throws RangeError if `a` is not 2-D or column/direction specifications are invalid.
 */
export function issortedrows(
  a: SortableInput,
  columnOrOptions?:
    | number
    | readonly number[]
    | NumericTypedArray
    | IssortedDirection
    | readonly IssortedDirection[]
    | IssortedrowsOptions,
  directionOrOptions?: IssortedDirection | readonly IssortedDirection[] | IssortedrowsOptions,
  options?: IssortedrowsOptions
): boolean {
  const { rows, nrows, ncols } = assert2DArrayLike('issortedrows', 'a', a);
  const { rawCols, rawDir, opts } = parseRowCallArgs(
    'issortedrows',
    columnOrOptions,
    directionOrOptions,
    options
  );

  const zeroBased = assertOptionalBoolean('issortedrows', 'zeroBased', opts?.zeroBased, false);
  const placement = normalizeMissingPlacement('issortedrows', opts?.missingPlacement);
  const specs = buildRowKeySpecs('issortedrows', ncols, rawCols, rawDir, zeroBased, true);

  if (specs.length === 0) return true;

  // Fast global monotonic/strictmonotonic check (all columns share same monotonic mode)
  if (specs.every((s) => s.dir === 'monotonic')) {
    return (
      checkRowsWithFixedSpecs(
        rows,
        specs.map((s) => ({ col: s.col, descending: false, strict: false })),
        placement
      ) ||
      checkRowsWithFixedSpecs(
        rows,
        specs.map((s) => ({ col: s.col, descending: true, strict: false })),
        placement
      )
    );
  }
  if (specs.every((s) => s.dir === 'strictmonotonic')) {
    return (
      checkRowsWithFixedSpecs(
        rows,
        specs.map((s) => ({ col: s.col, descending: false, strict: true })),
        placement
      ) ||
      checkRowsWithFixedSpecs(
        rows,
        specs.map((s) => ({ col: s.col, descending: true, strict: true })),
        placement
      )
    );
  }

  // General case: resolve any per-column monotonic/strictmonotonic direction on first non-tie
  const locked = new Array<boolean | null>(specs.length).fill(null);
  const isStrict = specs.map(
    (s) => s.dir === 'strictascend' || s.dir === 'strictdescend' || s.dir === 'strictmonotonic'
  );
  for (let s = 0; s < specs.length; s++) {
    const d = specs[s].dir;
    if (d === 'ascend' || d === 'strictascend') locked[s] = false;
    else if (d === 'descend' || d === 'strictdescend') locked[s] = true;
  }

  for (let s = 0; s < specs.length; s++) {
    if (isStrict[s]) {
      const col = specs[s].col;
      for (let i = 0; i < nrows; i++) {
        if (isValueNaN(rows[i][col])) return false;
      }
    }
  }
  if (nrows <= 1) return true;

  for (let i = 0; i < nrows - 1; i++) {
    const rowA = rows[i];
    const rowB = rows[i + 1];
    let decided = false;
    for (let s = 0; s < specs.length; s++) {
      const col = specs[s].col;
      const dir = locked[s];
      if (dir !== null) {
        const c = comparePairWithNaN(rowA[col], rowB[col], dir, placement);
        if (c > 0) return false;
        if (c < 0) {
          decided = true;
          break;
        }
      } else {
        // Monotonic column: infer direction from first strict difference
        const cAsc = comparePairWithNaN(rowA[col], rowB[col], false, placement);
        if (cAsc < 0) {
          locked[s] = false;
          decided = true;
          break;
        }
        if (cAsc > 0) {
          locked[s] = true;
          decided = true;
          break;
        }
      }
    }
    if (!decided && isStrict[specs.length - 1]) return false;
  }
  return true;
}

function parseOrigin(fn: string, options: unknown): 0 | 1 {
  const opts = assertOptionalOptions(fn, options);
  if (opts?.origin === undefined) return 0;
  const origin = assertInt(fn, 'origin', opts.origin);
  if (origin !== 0 && origin !== 1) {
    throw new RangeError(`${fn}: option origin must be 0 or 1`);
  }
  return origin;
}

/**
 * Sort the rows of a 2-D matrix `a` in ascending order of column `n`, matching
 * PTC Mathcad Prime 12 `csort(A, n)`.
 *
 * Uses 0-based column index `n` by default (`origin: 0`, matching Mathcad default
 * `ORIGIN = 0` and JavaScript indexing); pass `{ origin: 1 }` for 1-based indices.
 * Stable on ties; `NaN` values sort last; non-mutating.
 *
 * @param a - 2-D rectangular array, Matrix, or Tensor.
 * @param n - Column index to sort rows by.
 * @param options - Optional {@link MathcadIndexOptions} (`{ origin: 0 | 1 }`).
 * @returns New 2-D array with rows sorted by column `n`.
 * @throws TypeError if `a` is not array-like or `n` is not a number.
 * @throws RangeError if `a` is not 2-D or `n` is out of bounds.
 */
export function csort(a: SortableInput, n: number, options?: MathcadIndexOptions): unknown[][] {
  const { rows, nrows, ncols } = assert2DArrayLike('csort', 'a', a);
  const origin = parseOrigin('csort', options);
  const rawCol = assertInt('csort', 'n', n);
  const col = rawCol - origin;
  if (col < 0 || col >= ncols) {
    throw new RangeError(
      `csort: column index ${rawCol} is out of bounds for ${ncols} columns (origin=${origin})`
    );
  }

  const colVals = new Array<unknown>(nrows);
  for (let i = 0; i < nrows; i++) colVals[i] = rows[i][col];
  const perm = stableArgsortLane(colVals, false, true);

  const out = new Array<unknown[]>(nrows);
  for (let i = 0; i < nrows; i++) out[i] = rows[perm[i]].slice();
  return out;
}

/**
 * Sort the columns of a 2-D matrix `a` in ascending order of row `n`, matching
 * PTC Mathcad Prime 12 `rsort(A, n)`.
 *
 * Uses 0-based row index `n` by default (`origin: 0`); pass `{ origin: 1 }` for 1-based indices.
 * Stable on ties; `NaN` values sort last; non-mutating.
 *
 * @param a - 2-D rectangular array, Matrix, or Tensor.
 * @param n - Row index to sort columns by.
 * @param options - Optional {@link MathcadIndexOptions} (`{ origin: 0 | 1 }`).
 * @returns New 2-D array with columns sorted by row `n`.
 * @throws TypeError if `a` is not array-like or `n` is not a number.
 * @throws RangeError if `a` is not 2-D or `n` is out of bounds.
 */
export function rsort(a: SortableInput, n: number, options?: MathcadIndexOptions): unknown[][] {
  const { rows, nrows, ncols } = assert2DArrayLike('rsort', 'a', a);
  const origin = parseOrigin('rsort', options);
  const rawRow = assertInt('rsort', 'n', n);
  const rowIdx = rawRow - origin;
  if (rowIdx < 0 || rowIdx >= nrows) {
    throw new RangeError(
      `rsort: row index ${rawRow} is out of bounds for ${nrows} rows (origin=${origin})`
    );
  }

  const perm = stableArgsortLane(rows[rowIdx], false, true);
  const out = new Array<unknown[]>(nrows);
  for (let i = 0; i < nrows; i++) {
    const src = rows[i];
    const dst = new Array<unknown>(ncols);
    for (let j = 0; j < ncols; j++) dst[j] = src[perm[j]];
    out[i] = dst;
  }
  return out;
}

/**
 * Return the sort permutation indices of a 1-D vector in ascending order, matching
 * PTC Mathcad Prime 12 `order(v)`.
 *
 * Returns 0-based indices `0..n-1` by default (`origin: 0`, matching Mathcad default
 * `ORIGIN = 0`); pass `{ origin: 1 }` for 1-based indices `1..n`.
 * Uses `argsortF64Dispatch` as the numeric fast path; stable on ties; `NaN` sorts last.
 *
 * @param v - 1-D array, TypedArray, Matrix, or Tensor.
 * @param options - Optional {@link MathcadIndexOptions} (`{ origin: 0 | 1 }`).
 * @returns Array of integer sort permutation indices.
 * @throws TypeError if `v` is not array-like or options have invalid types.
 * @throws RangeError if `v` is not 1-D or `origin` is not `0` or `1`.
 */
export function order(v: SortableInput, options?: MathcadIndexOptions): number[] {
  const vec = assert1DArrayLike('order', 'v', v);
  const origin = parseOrigin('order', options);
  const perm = stableArgsortLane(vec, false, true);
  if (origin === 0) return perm;
  return perm.map((idx) => idx + 1);
}

/**
 * Reverse the order of elements in a vector or the order of rows in a matrix,
 * matching PTC Mathcad Prime 12 `reverse(A)`.
 *
 * Defaults to `axis = 0` (reverses elements of a 1-D vector, reverses rows of a 2-D
 * matrix, reverses along axis 0 of an N-D array). Pass `axis` (or `{ axis: null }`
 * to reverse along all axes) for general N-D flipping. Non-mutating.
 *
 * @param a - Input array, TypedArray, Matrix, or Tensor.
 * @param axisOrOptions - Optional axis (`number | null`, default `0`) or {@link ReverseOptions}.
 * @returns Fresh plain array with elements reversed along the requested axis(es).
 * @throws TypeError if `a` is not array-like or `axis` has wrong type.
 * @throws RangeError if `a` is ragged or `axis` is out of bounds.
 */
export function reverse(
  a: SortableInput,
  axisOrOptions?: number | null | ReverseOptions
): NestedValues<unknown> {
  const { plain, shape } = assertArrayLike('reverse', 'a', a);

  let axis: number | null = 0;
  if (axisOrOptions !== undefined) {
    if (axisOrOptions === null) {
      axis = null;
    } else if (typeof axisOrOptions === 'number') {
      axis = assertInt('reverse', 'axis', axisOrOptions);
    } else if (isOptionsRecord(axisOrOptions)) {
      if (axisOrOptions.axis !== undefined) {
        axis =
          axisOrOptions.axis === null ? null : assertInt('reverse', 'axis', axisOrOptions.axis);
      }
    } else {
      throw new TypeError('reverse: axis must be an integer, null, or options object');
    }
  }

  if (axis === null) {
    const flat = flattenRowMajor(plain, shape);
    flat.reverse();
    const copied = flat.map((v) => deepCopyPlain(v));
    return reshapeFromFlat(copied, shape);
  }

  const normAxis = normalizeSortAxis('reverse', axis, shape.length);
  if (normAxis === 0) {
    const out = new Array<unknown>(plain.length);
    for (let i = 0, j = plain.length - 1; j >= 0; i++, j--) {
      out[i] = deepCopyPlain(plain[j]);
    }
    return out;
  }

  return transformAlongAxis(plain, shape, normAxis, (lane) => {
    const out = new Array<unknown>(lane.length);
    for (let i = 0, j = lane.length - 1; j >= 0; i++, j--) {
      out[i] = deepCopyPlain(lane[j]);
    }
    return out;
  });
}
