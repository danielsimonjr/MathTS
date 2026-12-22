/**
 * Membership testing and set operations matching NumPy 2.5.5 (`isin`, `intersect1d`,
 * `union1d`) and MATLAB R2026b (`ismember`, `ismembertol`, `intersect` -> `intersectSet`,
 * `union`, `setdiff`, `setxor`) (`#1610`).
 *
 * Leaves mathjs-compatible `intersect` (geometry) and `set*` multiset functions untouched.
 */
import {
  assert2DArrayLike,
  assertAllNumericFlat,
  assertArrayLike,
  assertOptionalBoolean,
  assertOptionalOptions,
  assertTolerance,
  compareSubarrays,
  compareValues,
  flattenRowMajor,
  isOptionsRecord,
  isValueNaN,
  maxFiniteAbs,
  reshapeFromFlat,
  rowWithinTol,
  subarrayHasNaN,
  subarraysEqual,
  unwrapCollectionOrScalar,
  valuesEqual,
  type NestedValues,
  type NumericTypedArray,
  type SortableOrScalarInput,
} from './helpers.js';
import { unique, type UniqueSetOrder } from './unique.js';

/** Options for {@link isin} (NumPy `numpy.isin`). */
export interface IsinOptions {
  /** Hint that inputs are already unique (validated boolean; accepted for NumPy parity). */
  readonly assumeUnique?: boolean;
  /** When `true`, invert the output boolean mask (values NOT in `testElements`). */
  readonly invert?: boolean;
}

/** Options for {@link ismember} (MATLAB `ismember`). */
export interface IsmemberOptions {
  /** When `true`, treat each row of 2-D matrices `a` and `b` as a single entity (`'rows'`). */
  readonly rows?: boolean;
  /** When `true`, return `{ mask, locb }` with 0-based first-match indices (`-1` when absent). */
  readonly returnIndices?: boolean;
}

/** Structured result returned by {@link ismember} when `{ returnIndices: true }`. */
export interface IsmemberResult {
  /** Boolean membership mask (same shape as `a`, or `boolean[]` for `rows: true`). */
  readonly mask: NestedValues<boolean>;
  /** 0-based lowest matching index in `b` (`-1` when not found), matching `mask` shape. */
  readonly locb: NestedValues<number>;
}

/** Options for {@link ismembertol} (MATLAB `ismembertol`). */
export interface IsmembertolOptions {
  /** Treat each row of 2-D numeric matrices `a` and `b` as a single entity (`'ByRows'`). */
  readonly byRows?: boolean;
  /** Override the reference scale (`'DataScale'`), scalar or per-column array for `byRows`. */
  readonly dataScale?: number | readonly number[] | NumericTypedArray;
  /** When `true`, return `{ mask, locb }` with 0-based matching indices. */
  readonly returnIndices?: boolean;
  /** When `true` with `returnIndices`, `locb` holds arrays of all matching indices in `b`. */
  readonly outputAllIndices?: boolean;
}

/** Structured result returned by {@link ismembertol} when `{ returnIndices: true }`. */
export interface IsmembertolResult {
  /** Boolean membership mask (same shape as `a`, or `boolean[]` for `byRows: true`). */
  readonly mask: NestedValues<boolean>;
  /** 0-based lowest matching index (`-1` if absent) or arrays of all matching indices (`[]` if absent). */
  readonly locb: NestedValues<number> | NestedValues<number[]>;
}

/** Options for {@link intersect1d} (NumPy `numpy.intersect1d`). */
export interface Intersect1dOptions {
  /** Hint that inputs are already unique (validated boolean; accepted for NumPy parity). */
  readonly assumeUnique?: boolean;
  /** When `true`, return `{ values, indices1, indices2 }` with 0-based first-occurrence indices. */
  readonly returnIndices?: boolean;
}

/** Structured result returned by {@link intersect1d} when `{ returnIndices: true }`. */
export interface Intersect1dResult {
  /** Sorted 1-D array of common unique values. */
  readonly values: unknown[];
  /** 0-based indices of first occurrences in flattened `ar1`. */
  readonly indices1: number[];
  /** 0-based indices of first occurrences in flattened `ar2`. */
  readonly indices2: number[];
}

/** Options for MATLAB set operations ({@link intersectSet}, {@link union}, {@link setdiff}, {@link setxor}). */
export interface MatlabSetOptions {
  /** Ordering of output values: `'sorted'` (default) or `'stable'` (first-appearance order). */
  readonly setOrder?: UniqueSetOrder;
  /** When `true`, treat each row of 2-D matrices `a` and `b` as a single set entity (`'rows'`). */
  readonly rows?: boolean;
  /** When `true`, return a structured object including 0-based index arrays `ia` (and `ib`). */
  readonly returnIndices?: boolean;
}

/** Structured result returned by {@link setdiff} when `{ returnIndices: true }`. */
export interface MatlabSetDiffResult {
  /** Resulting set values (1-D array, or 2-D array of rows when `rows: true`). */
  readonly values: unknown[];
  /** 0-based indices in `a` corresponding to `values`. */
  readonly ia: number[];
}

/** Structured result returned by {@link intersectSet}, {@link union}, and {@link setxor} when `{ returnIndices: true }`. */
export interface MatlabSetBinaryResult {
  /** Resulting set values (1-D array, or 2-D array of rows when `rows: true`). */
  readonly values: unknown[];
  /** 0-based indices in `a`. */
  readonly ia: number[];
  /** 0-based indices in `b`. */
  readonly ib: number[];
}

/** Type-tagged fast lookup table for exact non-NaN element membership & first-index lookup. */
class ElementIndexMap {
  private readonly nums = new Map<number, number>();
  private readonly strs = new Map<string, number>();
  private readonly bools = new Map<boolean, number>();
  private readonly bigs = new Map<bigint, number>();
  private readonly others: { readonly val: unknown; readonly idx: number }[] = [];

  addFirst(val: unknown, idx: number): boolean {
    if (isValueNaN(val)) return false;
    if (typeof val === 'number') {
      if (this.nums.has(val)) return false;
      this.nums.set(val, idx);
      return true;
    }
    if (typeof val === 'string') {
      if (this.strs.has(val)) return false;
      this.strs.set(val, idx);
      return true;
    }
    if (typeof val === 'boolean') {
      if (this.bools.has(val)) return false;
      this.bools.set(val, idx);
      return true;
    }
    if (typeof val === 'bigint') {
      if (this.bigs.has(val)) return false;
      this.bigs.set(val, idx);
      return true;
    }
    for (let i = 0; i < this.others.length; i++) {
      if (valuesEqual(this.others[i].val, val, false)) return false;
    }
    this.others.push({ val, idx });
    return true;
  }

  find(val: unknown): number {
    if (isValueNaN(val)) return -1;
    if (typeof val === 'number') return this.nums.get(val) ?? -1;
    if (typeof val === 'string') return this.strs.get(val) ?? -1;
    if (typeof val === 'boolean') return this.bools.get(val) ?? -1;
    if (typeof val === 'bigint') return this.bigs.get(val) ?? -1;
    for (let i = 0; i < this.others.length; i++) {
      if (valuesEqual(this.others[i].val, val, false)) return this.others[i].idx;
    }
    return -1;
  }
}

/** Encode a row of primitives (without NaN) into a collision-free string key, or `null` if non-primitive. */
function primitiveRowKey(row: readonly unknown[]): string | null {
  const parts = new Array<string>(row.length);
  for (let j = 0; j < row.length; j++) {
    const v = row[j];
    if (typeof v === 'number') {
      if (Number.isNaN(v)) return null;
      parts[j] = `n:${v === 0 ? 0 : v}`;
    } else if (typeof v === 'string') {
      parts[j] = `s:${JSON.stringify(v)}`;
    } else if (typeof v === 'boolean') {
      parts[j] = v ? 'b:1' : 'b:0';
    } else if (typeof v === 'bigint') {
      parts[j] = `i:${v.toString()}`;
    } else {
      return null;
    }
  }
  return parts.join('\u0000');
}

/** Fast lookup table for exact non-NaN 2-D rows. */
class RowIndexMap {
  private readonly primRows = new Map<string, number>();
  private readonly otherRows: { readonly row: unknown[]; readonly idx: number }[] = [];

  addFirst(row: unknown[], idx: number): boolean {
    if (subarrayHasNaN(row)) return false;
    const key = primitiveRowKey(row);
    if (key !== null) {
      if (this.primRows.has(key)) return false;
      this.primRows.set(key, idx);
      return true;
    }
    for (let i = 0; i < this.otherRows.length; i++) {
      if (subarraysEqual(this.otherRows[i].row, row, false)) return false;
    }
    this.otherRows.push({ row, idx });
    return true;
  }

  find(row: unknown[]): number {
    if (subarrayHasNaN(row)) return -1;
    const key = primitiveRowKey(row);
    if (key !== null) {
      return this.primRows.get(key) ?? -1;
    }
    for (let i = 0; i < this.otherRows.length; i++) {
      if (subarraysEqual(this.otherRows[i].row, row, false)) return this.otherRows[i].idx;
    }
    return -1;
  }
}

/**
 * Test element-wise whether each element of `element` is also present in `testElements`,
 * matching NumPy 2.5.5 `numpy.isin`.
 *
 * Preserves the exact shape of `element` (`boolean` for a scalar, nested `boolean` arrays
 * for N-D inputs). `NaN` values never compare equal to `NaN` (matching IEEE 754 / NumPy).
 *
 * @param element - Scalar or array-like elements to test.
 * @param testElements - Scalar or array-like set of reference values (flattened).
 * @param options - Optional {@link IsinOptions} (`{ assumeUnique, invert }`).
 * @returns Boolean mask with the same shape as `element`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged.
 */
export function isin(
  element: SortableOrScalarInput,
  testElements: SortableOrScalarInput,
  options?: IsinOptions
): NestedValues<boolean> {
  const opts = assertOptionalOptions('isin', options);
  assertOptionalBoolean('isin', 'assumeUnique', opts?.assumeUnique, false);
  const invert = assertOptionalBoolean('isin', 'invert', opts?.invert, false);

  const elem = unwrapCollectionOrScalar('isin', 'element', element);
  const test = unwrapCollectionOrScalar('isin', 'testElements', testElements);

  const testFlat = flattenRowMajor(test.plain, test.shape);
  const lookup = new ElementIndexMap();
  for (let i = 0; i < testFlat.length; i++) {
    lookup.addFirst(testFlat[i], i);
  }

  const elemFlat = flattenRowMajor(elem.plain, elem.shape);
  const outFlat = new Array<boolean>(elemFlat.length);
  for (let i = 0; i < elemFlat.length; i++) {
    const found = lookup.find(elemFlat[i]) >= 0;
    outFlat[i] = invert ? !found : found;
  }
  return reshapeFromFlat(outFlat, elem.shape);
}

/**
 * Test membership of elements (or rows) of `a` in `b`, optionally returning 0-based
 * lowest matching indices in `b` (`-1` when absent), matching MATLAB R2026b `ismember`.
 *
 * @param a - Query scalar or array-like (2-D matrix when `rows: true`).
 * @param b - Reference scalar or array-like (2-D matrix when `rows: true`).
 * @param flagOrOptions - Optional `'rows'` flag or {@link IsmemberOptions}.
 * @returns Boolean mask (preserving `a`'s shape, or `boolean[]` for `rows`), or {@link IsmemberResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged or column counts differ under `rows: true`.
 */
export function ismember(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  flagOrOptions?: 'rows' | IsmemberOptions
): NestedValues<boolean> | IsmemberResult {
  let rows = false;
  let returnIndices = false;

  if (flagOrOptions !== undefined) {
    if (typeof flagOrOptions === 'string') {
      if (flagOrOptions !== 'rows') {
        throw new RangeError(`ismember: unrecognized flag "${flagOrOptions}" (expected 'rows')`);
      }
      rows = true;
    } else if (isOptionsRecord(flagOrOptions)) {
      rows = assertOptionalBoolean('ismember', 'rows', flagOrOptions.rows, false);
      returnIndices = assertOptionalBoolean(
        'ismember',
        'returnIndices',
        flagOrOptions.returnIndices,
        false
      );
    } else {
      throw new TypeError('ismember: third argument must be "rows" or an options object');
    }
  }

  if (rows) {
    const matA = assert2DArrayLike('ismember', 'a', a);
    const matB = assert2DArrayLike('ismember', 'b', b);
    if (matA.nrows > 0 && matB.nrows > 0 && matA.ncols !== matB.ncols) {
      throw new RangeError(
        `ismember: a and b must have the same number of columns (${matA.ncols} vs ${matB.ncols})`
      );
    }
    const mapB = new RowIndexMap();
    for (let j = 0; j < matB.nrows; j++) {
      mapB.addFirst(matB.rows[j], j);
    }
    const mask = new Array<boolean>(matA.nrows);
    const locb = new Array<number>(matA.nrows);
    for (let i = 0; i < matA.nrows; i++) {
      const idx = mapB.find(matA.rows[i]);
      mask[i] = idx >= 0;
      locb[i] = idx;
    }
    return returnIndices ? { mask, locb } : mask;
  }

  const colA = unwrapCollectionOrScalar('ismember', 'a', a);
  const colB = unwrapCollectionOrScalar('ismember', 'b', b);
  const flatA = flattenRowMajor(colA.plain, colA.shape);
  const flatB = flattenRowMajor(colB.plain, colB.shape);

  const mapB = new ElementIndexMap();
  for (let j = 0; j < flatB.length; j++) {
    mapB.addFirst(flatB[j], j);
  }

  const maskFlat = new Array<boolean>(flatA.length);
  const locbFlat = new Array<number>(flatA.length);
  for (let i = 0; i < flatA.length; i++) {
    const idx = mapB.find(flatA[i]);
    maskFlat[i] = idx >= 0;
    locbFlat[i] = idx;
  }

  const mask = reshapeFromFlat(maskFlat, colA.shape);
  if (!returnIndices) return mask;
  return { mask, locb: reshapeFromFlat(locbFlat, colA.shape) };
}

function parseTolDataScaleScalar(fn: string, ds: unknown, fallback: number): number {
  if (ds === undefined) return fallback;
  if (typeof ds !== 'number') {
    throw new TypeError(`${fn}: option dataScale must be a number`);
  }
  if (!Number.isFinite(ds) || ds < 0) {
    throw new RangeError(`${fn}: option dataScale must be a finite non-negative number`);
  }
  return ds;
}

function parseTolDataScaleRows(
  fn: string,
  ds: unknown,
  ncols: number,
  colDefaults: readonly number[]
): number[] {
  if (ds === undefined) return [...colDefaults];
  if (typeof ds === 'number') {
    if (!Number.isFinite(ds) || ds < 0) {
      throw new RangeError(`${fn}: option dataScale must be a finite non-negative number`);
    }
    return new Array<number>(ncols).fill(ds);
  }
  const arr = assertArrayLike(fn, 'dataScale', ds);
  if (arr.shape.length !== 1 || arr.shape[0] !== ncols) {
    throw new RangeError(`${fn}: option dataScale length must equal column count (${ncols})`);
  }
  const out = new Array<number>(ncols);
  for (let j = 0; j < ncols; j++) {
    const v = arr.plain[j];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: dataScale entries must be numbers`);
    }
    if (!Number.isFinite(v) || v < 0) {
      throw new RangeError(`${fn}: dataScale entries must be finite non-negative numbers`);
    }
    out[j] = v;
  }
  return out;
}

function lowerBoundByVal(pairs: readonly { val: number; idx: number }[], target: number): number {
  let lo = 0;
  let hi = pairs.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (pairs[mid].val < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBoundByVal(pairs: readonly { val: number; idx: number }[], target: number): number {
  let lo = 0;
  let hi = pairs.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (pairs[mid].val <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Test membership of numeric elements (or rows) of `a` in `b` within a relative tolerance,
 * matching MATLAB R2026b `ismembertol`.
 *
 * Two finite numbers match when `|u - v| <= tol * dataScale`, where `dataScale` defaults to
 * `max(max(|finite a|), max(|finite b|))` (per-column when `byRows: true`). `+Infinity`
 * matches `+Infinity`, `-Infinity` matches `-Infinity`, and `NaN` never matches.
 *
 * @param a - Numeric scalar or array-like query input (2-D matrix when `byRows: true`).
 * @param b - Numeric scalar or array-like reference input (2-D matrix when `byRows: true`).
 * @param tolOrOptions - Relative tolerance (default `1e-12`) or {@link IsmembertolOptions}.
 * @param options - Optional {@link IsmembertolOptions} when tolerance is positional.
 * @returns Boolean mask, or {@link IsmembertolResult} when `returnIndices: true`.
 * @throws TypeError if inputs contain non-numeric values or arguments have wrong types.
 * @throws RangeError if `tol`/`dataScale` is invalid or `byRows` column counts differ.
 */
export function ismembertol(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  tolOrOptions?: number | IsmembertolOptions,
  options?: IsmembertolOptions
): NestedValues<boolean> | IsmembertolResult {
  let tol = 1e-12;
  let opts: Record<string, unknown> | undefined;

  if (tolOrOptions !== undefined) {
    if (typeof tolOrOptions === 'number') {
      tol = assertTolerance('ismembertol', tolOrOptions, 1e-12);
      opts = assertOptionalOptions('ismembertol', options);
    } else if (isOptionsRecord(tolOrOptions)) {
      if (options !== undefined) {
        throw new TypeError(
          'ismembertol: unexpected fourth argument when options object is provided'
        );
      }
      opts = tolOrOptions;
    } else {
      throw new TypeError('ismembertol: tolerance must be a number or options object');
    }
  } else {
    opts = assertOptionalOptions('ismembertol', options);
  }

  const byRows = assertOptionalBoolean('ismembertol', 'byRows', opts?.byRows, false);
  const returnIndices = assertOptionalBoolean(
    'ismembertol',
    'returnIndices',
    opts?.returnIndices,
    false
  );
  const outputAllIndices = assertOptionalBoolean(
    'ismembertol',
    'outputAllIndices',
    opts?.outputAllIndices,
    false
  );

  if (byRows) {
    const matA = assert2DArrayLike('ismembertol', 'a', a);
    const matB = assert2DArrayLike('ismembertol', 'b', b);
    if (matA.nrows > 0 && matB.nrows > 0 && matA.ncols !== matB.ncols) {
      throw new RangeError(
        `ismembertol: a and b must have the same number of columns (${matA.ncols} vs ${matB.ncols})`
      );
    }
    const ncols = matA.nrows > 0 ? matA.ncols : matB.ncols;
    const rowsA: number[][] = new Array<number[]>(matA.nrows);
    const rowsB: number[][] = new Array<number[]>(matB.nrows);
    const colMax = new Array<number>(ncols).fill(0);

    for (let i = 0; i < matA.nrows; i++) {
      const r = assertAllNumericFlat('ismembertol', `a[${i}]`, matA.rows[i]);
      rowsA[i] = r;
      for (let j = 0; j < ncols; j++) {
        if (Number.isFinite(r[j])) {
          const av = Math.abs(r[j]);
          if (av > colMax[j]) colMax[j] = av;
        }
      }
    }
    for (let i = 0; i < matB.nrows; i++) {
      const r = assertAllNumericFlat('ismembertol', `b[${i}]`, matB.rows[i]);
      rowsB[i] = r;
      for (let j = 0; j < ncols; j++) {
        if (Number.isFinite(r[j])) {
          const av = Math.abs(r[j]);
          if (av > colMax[j]) colMax[j] = av;
        }
      }
    }

    const ds = parseTolDataScaleRows('ismembertol', opts?.dataScale, ncols, colMax);
    const absTols = ds.map((d) => tol * d);

    const mask = new Array<boolean>(matA.nrows);
    const locbSingle = new Array<number>(matA.nrows);
    const locbAll = new Array<number[]>(matA.nrows);

    for (let i = 0; i < matA.nrows; i++) {
      const rA = rowsA[i];
      if (outputAllIndices) {
        const hits: number[] = [];
        for (let j = 0; j < matB.nrows; j++) {
          if (rowWithinTol(rA, rowsB[j], absTols)) hits.push(j);
        }
        mask[i] = hits.length > 0;
        locbAll[i] = hits;
      } else {
        let first = -1;
        for (let j = 0; j < matB.nrows; j++) {
          if (rowWithinTol(rA, rowsB[j], absTols)) {
            first = j;
            break;
          }
        }
        mask[i] = first >= 0;
        locbSingle[i] = first;
      }
    }

    if (!returnIndices) return mask;
    return { mask, locb: outputAllIndices ? locbAll : locbSingle };
  }

  // Scalar / flattened mode
  const colA = unwrapCollectionOrScalar('ismembertol', 'a', a);
  const colB = unwrapCollectionOrScalar('ismembertol', 'b', b);
  const numsA = assertAllNumericFlat('ismembertol', 'a', flattenRowMajor(colA.plain, colA.shape));
  const numsB = assertAllNumericFlat('ismembertol', 'b', flattenRowMajor(colB.plain, colB.shape));

  const ds = parseTolDataScaleScalar('ismembertol', opts?.dataScale, maxFiniteAbs(numsA, numsB));
  const absTol = tol * ds;

  const negInfIdx: number[] = [];
  const posInfIdx: number[] = [];
  const finiteB: { val: number; idx: number }[] = [];

  for (let j = 0; j < numsB.length; j++) {
    const v = numsB[j];
    if (Number.isNaN(v)) continue;
    if (v === -Infinity) negInfIdx.push(j);
    else if (v === Infinity) posInfIdx.push(j);
    else finiteB.push({ val: v, idx: j });
  }
  finiteB.sort((x, y) => (x.val < y.val ? -1 : x.val > y.val ? 1 : x.idx - y.idx));

  const maskFlat = new Array<boolean>(numsA.length);
  const locbSingleFlat = new Array<number>(numsA.length);
  const locbAllFlat = new Array<number[]>(numsA.length);

  for (let i = 0; i < numsA.length; i++) {
    const u = numsA[i];
    if (Number.isNaN(u)) {
      maskFlat[i] = false;
      locbSingleFlat[i] = -1;
      locbAllFlat[i] = [];
    } else if (u === -Infinity) {
      maskFlat[i] = negInfIdx.length > 0;
      locbSingleFlat[i] = negInfIdx.length > 0 ? negInfIdx[0] : -1;
      locbAllFlat[i] = negInfIdx.slice();
    } else if (u === Infinity) {
      maskFlat[i] = posInfIdx.length > 0;
      locbSingleFlat[i] = posInfIdx.length > 0 ? posInfIdx[0] : -1;
      locbAllFlat[i] = posInfIdx.slice();
    } else {
      const lo = lowerBoundByVal(finiteB, u - absTol);
      const hi = upperBoundByVal(finiteB, u + absTol);
      if (lo >= hi) {
        maskFlat[i] = false;
        locbSingleFlat[i] = -1;
        locbAllFlat[i] = [];
      } else if (outputAllIndices) {
        const hits = new Array<number>(hi - lo);
        for (let p = lo; p < hi; p++) hits[p - lo] = finiteB[p].idx;
        hits.sort((x, y) => x - y);
        maskFlat[i] = true;
        locbAllFlat[i] = hits;
      } else {
        let minIdx = finiteB[lo].idx;
        for (let p = lo + 1; p < hi; p++) {
          if (finiteB[p].idx < minIdx) minIdx = finiteB[p].idx;
        }
        maskFlat[i] = true;
        locbSingleFlat[i] = minIdx;
      }
    }
  }

  const mask = reshapeFromFlat(maskFlat, colA.shape);
  if (!returnIndices) return mask;
  return {
    mask,
    locb: outputAllIndices
      ? reshapeFromFlat(locbAllFlat, colA.shape)
      : reshapeFromFlat(locbSingleFlat, colA.shape),
  };
}

/**
 * Find the sorted, unique common values of two flattened arrays, matching NumPy 2.5.5
 * `numpy.intersect1d`.
 *
 * `NaN` values never match (matching NumPy 2.5.5). Pass `{ returnIndices: true }` to
 * also obtain `{ indices1, indices2 }` giving the 0-based first occurrence indices in
 * flattened `ar1` and `ar2`.
 *
 * @param ar1 - First input scalar or array-like.
 * @param ar2 - Second input scalar or array-like.
 * @param options - Optional {@link Intersect1dOptions} (`{ assumeUnique, returnIndices }`).
 * @returns Sorted 1-D array of common unique values, or {@link Intersect1dResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged.
 */
export function intersect1d(
  ar1: SortableOrScalarInput,
  ar2: SortableOrScalarInput,
  options?: Intersect1dOptions
): unknown[] | Intersect1dResult {
  const opts = assertOptionalOptions('intersect1d', options);
  assertOptionalBoolean('intersect1d', 'assumeUnique', opts?.assumeUnique, false);
  const returnIndices = assertOptionalBoolean(
    'intersect1d',
    'returnIndices',
    opts?.returnIndices,
    false
  );

  const c1 = unwrapCollectionOrScalar('intersect1d', 'ar1', ar1);
  const c2 = unwrapCollectionOrScalar('intersect1d', 'ar2', ar2);
  const f1 = flattenRowMajor(c1.plain, c1.shape);
  const f2 = flattenRowMajor(c2.plain, c2.shape);

  const map2 = new ElementIndexMap();
  for (let j = 0; j < f2.length; j++) {
    map2.addFirst(f2[j], j);
  }

  const seen1 = new ElementIndexMap();
  const hits: { val: unknown; i1: number; i2: number }[] = [];
  for (let i = 0; i < f1.length; i++) {
    const v = f1[i];
    if (!seen1.addFirst(v, i)) continue;
    const j = map2.find(v);
    if (j >= 0) {
      hits.push({ val: v, i1: i, i2: j });
    }
  }

  hits.sort((x, y) => compareValues(x.val, y.val, true));
  const values = hits.map((h) => h.val);
  if (!returnIndices) return values;
  return {
    values,
    indices1: hits.map((h) => h.i1),
    indices2: hits.map((h) => h.i2),
  };
}

/**
 * Find the sorted, unique union of two flattened arrays, matching NumPy 2.5.5 `numpy.union1d`.
 *
 * Multiple `NaN` values collapse to a single trailing `NaN` (matching `np.unique`).
 * Leaves mathjs multiset `setUnion` untouched.
 *
 * @param ar1 - First input scalar or array-like.
 * @param ar2 - Second input scalar or array-like.
 * @returns Sorted 1-D array of unique elements from either input.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if inputs are ragged.
 */
export function union1d(ar1: SortableOrScalarInput, ar2: SortableOrScalarInput): unknown[] {
  const c1 = unwrapCollectionOrScalar('union1d', 'ar1', ar1);
  const c2 = unwrapCollectionOrScalar('union1d', 'ar2', ar2);
  const combined = [...flattenRowMajor(c1.plain, c1.shape), ...flattenRowMajor(c2.plain, c2.shape)];
  const res = unique(combined, { equalNan: true, setOrder: 'sorted' });
  return Array.isArray(res) ? res : res.values;
}

function parseMatlabSetArgs(
  fn: string,
  arg3: unknown,
  arg4: unknown
): {
  readonly setOrder: UniqueSetOrder;
  readonly rows: boolean;
  readonly returnIndices: boolean;
} {
  let setOrder: UniqueSetOrder = 'sorted';
  let rows = false;
  let opts: Record<string, unknown> | undefined;

  const consumeFlag = (flag: string): void => {
    if (flag === 'sorted' || flag === 'stable') setOrder = flag;
    else if (flag === 'rows') rows = true;
    else {
      throw new RangeError(
        `${fn}: unrecognized flag "${flag}" (expected 'sorted', 'stable', or 'rows')`
      );
    }
  };

  if (arg3 !== undefined) {
    if (typeof arg3 === 'string') {
      consumeFlag(arg3);
      if (arg4 !== undefined) {
        if (typeof arg4 === 'string') consumeFlag(arg4);
        else opts = assertOptionalOptions(fn, arg4);
      }
    } else if (isOptionsRecord(arg3)) {
      if (arg4 !== undefined) {
        throw new TypeError(`${fn}: unexpected fourth argument when options object is provided`);
      }
      opts = arg3;
    } else {
      throw new TypeError(`${fn}: options must be a flag string or plain object`);
    }
  }

  if (opts?.rows !== undefined) {
    rows = assertOptionalBoolean(fn, 'rows', opts.rows, rows);
  }
  if (opts?.setOrder !== undefined) {
    if (typeof opts.setOrder !== 'string') {
      throw new TypeError(`${fn}: option setOrder must be a string`);
    }
    if (opts.setOrder !== 'sorted' && opts.setOrder !== 'stable') {
      throw new RangeError(`${fn}: option setOrder must be 'sorted' or 'stable'`);
    }
    setOrder = opts.setOrder;
  }
  const returnIndices = assertOptionalBoolean(fn, 'returnIndices', opts?.returnIndices, false);
  return { setOrder, rows, returnIndices };
}

function extractSetItems(
  fn: string,
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  rows: boolean
): {
  readonly itemsA: unknown[];
  readonly itemsB: unknown[];
  readonly isRows: boolean;
} {
  if (rows) {
    const matA = assert2DArrayLike(fn, 'a', a);
    const matB = assert2DArrayLike(fn, 'b', b);
    if (matA.nrows > 0 && matB.nrows > 0 && matA.ncols !== matB.ncols) {
      throw new RangeError(
        `${fn}: a and b must have the same number of columns (${matA.ncols} vs ${matB.ncols})`
      );
    }
    return { itemsA: matA.rows, itemsB: matB.rows, isRows: true };
  }
  const colA = unwrapCollectionOrScalar(fn, 'a', a);
  const colB = unwrapCollectionOrScalar(fn, 'b', b);
  return {
    itemsA: flattenRowMajor(colA.plain, colA.shape),
    itemsB: flattenRowMajor(colB.plain, colB.shape),
    isRows: false,
  };
}

function copyItem(item: unknown, isRows: boolean): unknown {
  return isRows && Array.isArray(item) ? item.slice() : item;
}

function cmpItem(a: unknown, b: unknown, isRows: boolean): number {
  return isRows ? compareSubarrays(a, b, true) : compareValues(a, b, true);
}

/**
 * Set intersection of two arrays (or 2-D row sets) with MATLAB R2026b semantics
 * (`'sorted'` / `'stable'`, `'rows'`, and optional 0-based `{ values, ia, ib }` indices).
 *
 * Named `intersectSet` so mathjs geometry `intersect` (line/plane intersection) and
 * multiset `setIntersect` remain unchanged. `NaN` values never match.
 *
 * @param a - First input scalar or array-like (2-D matrix when `rows: true`).
 * @param b - Second input scalar or array-like (2-D matrix when `rows: true`).
 * @param flagOrOptions - Optional `'sorted' | 'stable' | 'rows'` flag or {@link MatlabSetOptions}.
 * @param extraOptions - Optional second flag or {@link MatlabSetOptions}.
 * @returns Common unique elements/rows, or {@link MatlabSetBinaryResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged or column counts differ under `rows: true`.
 */
export function intersectSet(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions,
  extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions
): unknown[] | MatlabSetBinaryResult {
  const { setOrder, rows, returnIndices } = parseMatlabSetArgs(
    'intersectSet',
    flagOrOptions,
    extraOptions
  );
  const { itemsA, itemsB, isRows } = extractSetItems('intersectSet', a, b, rows);

  const hits: { item: unknown; ia: number; ib: number }[] = [];

  if (isRows) {
    const mapB = new RowIndexMap();
    for (let j = 0; j < itemsB.length; j++) {
      const r = itemsB[j];
      if (Array.isArray(r)) mapB.addFirst(r, j);
    }
    const seenA = new RowIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const r = itemsA[i];
      if (!Array.isArray(r) || !seenA.addFirst(r, i)) continue;
      const j = mapB.find(r);
      if (j >= 0) hits.push({ item: copyItem(r, true), ia: i, ib: j });
    }
  } else {
    const mapB = new ElementIndexMap();
    for (let j = 0; j < itemsB.length; j++) mapB.addFirst(itemsB[j], j);
    const seenA = new ElementIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const v = itemsA[i];
      if (!seenA.addFirst(v, i)) continue;
      const j = mapB.find(v);
      if (j >= 0) hits.push({ item: v, ia: i, ib: j });
    }
  }

  if (setOrder === 'sorted') {
    hits.sort((x, y) => cmpItem(x.item, y.item, isRows));
  }

  const values = hits.map((h) => h.item);
  if (!returnIndices) return values;
  return { values, ia: hits.map((h) => h.ia), ib: hits.map((h) => h.ib) };
}

/**
 * Set union of two arrays (or 2-D row sets) matching MATLAB R2026b `union`.
 *
 * Supports `'sorted'` (default) and `'stable'` ordering, `'rows'` mode, and
 * `{ returnIndices: true }` returning `{ values, ia, ib }` where elements present in
 * both inputs contribute their index to `ia`. `NaN` values are treated as distinct per
 * MATLAB convention. Leaves mathjs multiset `setUnion` untouched.
 *
 * @param a - First input scalar or array-like (2-D matrix when `rows: true`).
 * @param b - Second input scalar or array-like (2-D matrix when `rows: true`).
 * @param flagOrOptions - Optional `'sorted' | 'stable' | 'rows'` flag or {@link MatlabSetOptions}.
 * @param extraOptions - Optional second flag or {@link MatlabSetOptions}.
 * @returns Unique union elements/rows, or {@link MatlabSetBinaryResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged or column counts differ under `rows: true`.
 */
export function union(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions,
  extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions
): unknown[] | MatlabSetBinaryResult {
  const { setOrder, rows, returnIndices } = parseMatlabSetArgs(
    'union',
    flagOrOptions,
    extraOptions
  );
  const { itemsA, itemsB, isRows } = extractSetItems('union', a, b, rows);

  const combined: { item: unknown; src: 'a' | 'b'; idx: number }[] = [];

  if (isRows) {
    const seen = new RowIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const r = itemsA[i];
      if (!Array.isArray(r)) continue;
      if (subarrayHasNaN(r) || seen.addFirst(r, i)) {
        combined.push({ item: copyItem(r, true), src: 'a', idx: i });
      }
    }
    for (let j = 0; j < itemsB.length; j++) {
      const r = itemsB[j];
      if (!Array.isArray(r)) continue;
      if (subarrayHasNaN(r) || seen.addFirst(r, j)) {
        combined.push({ item: copyItem(r, true), src: 'b', idx: j });
      }
    }
  } else {
    const seen = new ElementIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const v = itemsA[i];
      if (isValueNaN(v) || seen.addFirst(v, i)) {
        combined.push({ item: v, src: 'a', idx: i });
      }
    }
    for (let j = 0; j < itemsB.length; j++) {
      const v = itemsB[j];
      if (isValueNaN(v) || seen.addFirst(v, j)) {
        combined.push({ item: v, src: 'b', idx: j });
      }
    }
  }

  if (setOrder === 'sorted') {
    combined.sort((x, y) => cmpItem(x.item, y.item, isRows));
  }

  const values = combined.map((c) => c.item);
  if (!returnIndices) return values;
  const ia: number[] = [];
  const ib: number[] = [];
  for (let i = 0; i < combined.length; i++) {
    if (combined[i].src === 'a') ia.push(combined[i].idx);
    else ib.push(combined[i].idx);
  }
  return { values, ia, ib };
}

/**
 * Set difference of two arrays (or 2-D row sets): unique elements in `a` that are not
 * in `b`, matching MATLAB R2026b `setdiff`.
 *
 * Supports `'sorted'` (default) and `'stable'` ordering, `'rows'` mode, and
 * `{ returnIndices: true }` returning `{ values, ia }`. `NaN` values are distinct
 * (a `NaN` in `a` is not removed by a `NaN` in `b`). Leaves mathjs `setDifference` untouched.
 *
 * @param a - First input scalar or array-like (2-D matrix when `rows: true`).
 * @param b - Second input scalar or array-like (2-D matrix when `rows: true`).
 * @param flagOrOptions - Optional `'sorted' | 'stable' | 'rows'` flag or {@link MatlabSetOptions}.
 * @param extraOptions - Optional second flag or {@link MatlabSetOptions}.
 * @returns Unique elements/rows in `a` not in `b`, or {@link MatlabSetDiffResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged or column counts differ under `rows: true`.
 */
export function setdiff(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions,
  extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions
): unknown[] | MatlabSetDiffResult {
  const { setOrder, rows, returnIndices } = parseMatlabSetArgs(
    'setdiff',
    flagOrOptions,
    extraOptions
  );
  const { itemsA, itemsB, isRows } = extractSetItems('setdiff', a, b, rows);

  const kept: { item: unknown; ia: number }[] = [];

  if (isRows) {
    const mapB = new RowIndexMap();
    for (let j = 0; j < itemsB.length; j++) {
      const r = itemsB[j];
      if (Array.isArray(r)) mapB.addFirst(r, j);
    }
    const seenA = new RowIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const r = itemsA[i];
      if (!Array.isArray(r)) continue;
      if (subarrayHasNaN(r)) {
        kept.push({ item: copyItem(r, true), ia: i });
      } else if (seenA.addFirst(r, i) && mapB.find(r) < 0) {
        kept.push({ item: copyItem(r, true), ia: i });
      }
    }
  } else {
    const mapB = new ElementIndexMap();
    for (let j = 0; j < itemsB.length; j++) mapB.addFirst(itemsB[j], j);
    const seenA = new ElementIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const v = itemsA[i];
      if (isValueNaN(v)) {
        kept.push({ item: v, ia: i });
      } else if (seenA.addFirst(v, i) && mapB.find(v) < 0) {
        kept.push({ item: v, ia: i });
      }
    }
  }

  if (setOrder === 'sorted') {
    kept.sort((x, y) => cmpItem(x.item, y.item, isRows));
  }

  const values = kept.map((k) => k.item);
  if (!returnIndices) return values;
  return { values, ia: kept.map((k) => k.ia) };
}

/**
 * Symmetric set difference (exclusive OR) of two arrays (or 2-D row sets): unique elements
 * in `a` or `b`, but not in both, matching MATLAB R2026b `setxor`.
 *
 * Supports `'sorted'` (default) and `'stable'` ordering, `'rows'` mode, and
 * `{ returnIndices: true }` returning `{ values, ia, ib }`. `NaN` values are distinct.
 * Leaves mathjs `setSymDifference` untouched.
 *
 * @param a - First input scalar or array-like (2-D matrix when `rows: true`).
 * @param b - Second input scalar or array-like (2-D matrix when `rows: true`).
 * @param flagOrOptions - Optional `'sorted' | 'stable' | 'rows'` flag or {@link MatlabSetOptions}.
 * @param extraOptions - Optional second flag or {@link MatlabSetOptions}.
 * @returns Unique elements/rows in exactly one input, or {@link MatlabSetBinaryResult} when `returnIndices: true`.
 * @throws TypeError if inputs or options have invalid types.
 * @throws RangeError if inputs are ragged or column counts differ under `rows: true`.
 */
export function setxor(
  a: SortableOrScalarInput,
  b: SortableOrScalarInput,
  flagOrOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions,
  extraOptions?: UniqueSetOrder | 'rows' | MatlabSetOptions
): unknown[] | MatlabSetBinaryResult {
  const { setOrder, rows, returnIndices } = parseMatlabSetArgs(
    'setxor',
    flagOrOptions,
    extraOptions
  );
  const { itemsA, itemsB, isRows } = extractSetItems('setxor', a, b, rows);

  const combined: { item: unknown; src: 'a' | 'b'; idx: number }[] = [];

  if (isRows) {
    const mapA = new RowIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const r = itemsA[i];
      if (Array.isArray(r)) mapA.addFirst(r, i);
    }
    const mapB = new RowIndexMap();
    for (let j = 0; j < itemsB.length; j++) {
      const r = itemsB[j];
      if (Array.isArray(r)) mapB.addFirst(r, j);
    }

    const seenA = new RowIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const r = itemsA[i];
      if (!Array.isArray(r)) continue;
      if (subarrayHasNaN(r) || (seenA.addFirst(r, i) && mapB.find(r) < 0)) {
        combined.push({ item: copyItem(r, true), src: 'a', idx: i });
      }
    }
    const seenB = new RowIndexMap();
    for (let j = 0; j < itemsB.length; j++) {
      const r = itemsB[j];
      if (!Array.isArray(r)) continue;
      if (subarrayHasNaN(r) || (seenB.addFirst(r, j) && mapA.find(r) < 0)) {
        combined.push({ item: copyItem(r, true), src: 'b', idx: j });
      }
    }
  } else {
    const mapA = new ElementIndexMap();
    for (let i = 0; i < itemsA.length; i++) mapA.addFirst(itemsA[i], i);
    const mapB = new ElementIndexMap();
    for (let j = 0; j < itemsB.length; j++) mapB.addFirst(itemsB[j], j);

    const seenA = new ElementIndexMap();
    for (let i = 0; i < itemsA.length; i++) {
      const v = itemsA[i];
      if (isValueNaN(v) || (seenA.addFirst(v, i) && mapB.find(v) < 0)) {
        combined.push({ item: v, src: 'a', idx: i });
      }
    }
    const seenB = new ElementIndexMap();
    for (let j = 0; j < itemsB.length; j++) {
      const v = itemsB[j];
      if (isValueNaN(v) || (seenB.addFirst(v, j) && mapA.find(v) < 0)) {
        combined.push({ item: v, src: 'b', idx: j });
      }
    }
  }

  if (setOrder === 'sorted') {
    combined.sort((x, y) => cmpItem(x.item, y.item, isRows));
  }

  const values = combined.map((c) => c.item);
  if (!returnIndices) return values;
  const ia: number[] = [];
  const ib: number[] = [];
  for (let i = 0; i < combined.length; i++) {
    if (combined[i].src === 'a') ia.push(combined[i].idx);
    else ib.push(combined[i].idx);
  }
  return { values, ia, ib };
}
