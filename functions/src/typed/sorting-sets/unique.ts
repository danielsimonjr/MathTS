/**
 * Unique value extraction matching NumPy 2.5.5 (`unique`, `unique_all`,
 * `unique_counts`, `unique_inverse`, `unique_values`) and MATLAB R2026b
 * (`unique` with `'stable'`/`'rows'`/`'first'`/`'last'`, `uniquetol`) (`#1610`).
 *
 * Leaves mathjs-compatible `setDistinct` and `setMultiplicity` untouched.
 */
import {
  assert2DArrayLike,
  assertAllNumericFlat,
  assertArrayLike,
  assertInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  assertTolerance,
  compareSubarrays,
  extractAxisSubarrays,
  flattenRowMajor,
  isOptionsRecord,
  maxFiniteAbs,
  normalizeSortAxis,
  reassembleAlongAxis,
  reshapeFromFlat,
  rowWithinTol,
  stableArgsortLane,
  subarrayHasNaN,
  subarraysEqual,
  unwrapCollectionOrScalar,
  valuesEqual,
  type NestedValues,
  type NumericTypedArray,
  type SortableOrScalarInput,
} from './helpers.js';

/** Ordering mode for {@link unique} (`'sorted'` or MATLAB `'stable'`). */
export type UniqueSetOrder = 'sorted' | 'stable';

/** Occurrence index selector for {@link unique} (`'first'` or MATLAB `'last'`). */
export type UniqueOccurrence = 'first' | 'last';

/** Options for {@link unique}. */
export interface UniqueOptions {
  /** Return 0-based indices in the input corresponding to each unique value. */
  readonly returnIndex?: boolean;
  /** Return 0-based indices to reconstruct the input from the unique values. */
  readonly returnInverse?: boolean;
  /** Return occurrence counts for each unique value. */
  readonly returnCounts?: boolean;
  /** Axis along which to find unique subarrays (`null` / omitted flattens). */
  readonly axis?: number | null;
  /** Collapse multiple `NaN` values into a single unique `NaN` (default `true`, matching NumPy 2.x). */
  readonly equalNan?: boolean;
  /** Output ordering: `'sorted'` (default) or `'stable'` (first-appearance order). */
  readonly setOrder?: UniqueSetOrder;
  /** MATLAB `'rows'` mode: find unique rows of a 2-D matrix (equivalent to `axis: 0`). */
  readonly rows?: boolean;
  /** Which occurrence index to report in `indices`: `'first'` (default) or `'last'`. */
  readonly occurrence?: UniqueOccurrence;
}

/** Structured result returned by {@link unique} when any `return*` option is `true`. */
export interface UniqueResult {
  /** Unique values (1-D array when flattened, or nested array along `axis`). */
  readonly values: unknown[];
  /** 0-based occurrence indices (included when `returnIndex: true`). */
  readonly indices?: number[];
  /** 0-based reconstruction indices (same shape as input when flattened; 1-D along `axis`). */
  readonly inverse?: NestedValues<number>;
  /** Frequency counts of each unique value (included when `returnCounts: true`). */
  readonly counts?: number[];
}

/** Result returned by {@link uniqueAll} (NumPy 2 `unique_all`). */
export interface UniqueAllResult {
  /** Sorted unique values (1-D). */
  readonly values: unknown[];
  /** 0-based first-occurrence indices in the flattened input. */
  readonly indices: number[];
  /** 0-based reconstruction indices with the same shape as the input. */
  readonly inverseIndices: NestedValues<number>;
  /** Occurrence counts for each unique value. */
  readonly counts: number[];
}

/** Result returned by {@link uniqueCounts} (NumPy 2 `unique_counts`). */
export interface UniqueCountsResult {
  /** Sorted unique values (1-D). */
  readonly values: unknown[];
  /** Occurrence counts for each unique value. */
  readonly counts: number[];
}

/** Result returned by {@link uniqueInverse} (NumPy 2 `unique_inverse`). */
export interface UniqueInverseResult {
  /** Sorted unique values (1-D). */
  readonly values: unknown[];
  /** 0-based reconstruction indices with the same shape as the input. */
  readonly inverseIndices: NestedValues<number>;
}

/** Options for {@link uniquetol}. */
export interface UniquetolOptions {
  /** Treat each row of a 2-D matrix as a single entity (`'ByRows'`). */
  readonly byRows?: boolean;
  /** Override the reference scale (`'DataScale'`), scalar or per-column array for `byRows`. */
  readonly dataScale?: number | readonly number[] | NumericTypedArray;
  /** When `true`, return `{ values, ia, ic }` with 0-based indices. */
  readonly returnIndices?: boolean;
  /** When `true` with `returnIndices`, `ia` contains arrays of all matching member indices per cluster. */
  readonly outputAllIndices?: boolean;
}

/** Structured result returned by {@link uniquetol} when `{ returnIndices: true }`. */
export interface UniquetolResult {
  /** Representative unique values (1-D `number[]`, or 2-D `number[][]` for `byRows`). */
  readonly values: number[] | number[][];
  /** 0-based representative index per cluster, or array of all cluster member indices when `outputAllIndices: true`. */
  readonly ia: number[] | number[][];
  /** 0-based cluster index for each input element (or row when `byRows: true`). */
  readonly ic: number[];
}

interface UniqueGroup<T> {
  readonly value: T;
  readonly firstIdx: number;
  readonly lastIdx: number;
  readonly members: number[];
}

interface UniqueFlatCoreResult {
  readonly values: unknown[];
  readonly indices: number[];
  readonly inverse: NestedValues<number>;
  readonly counts: number[];
}

function uniqueFlatCore(
  plain: unknown,
  shape: readonly number[],
  equalNan: boolean,
  setOrder: UniqueSetOrder,
  occurrence: UniqueOccurrence
): UniqueFlatCoreResult {
  const flat = flattenRowMajor(plain, shape);
  const n = flat.length;
  if (n === 0) {
    return {
      values: [],
      indices: [],
      inverse: reshapeFromFlat<number>([], shape),
      counts: [],
    };
  }

  const orderIdx = stableArgsortLane(flat, false, true);
  const groups: UniqueGroup<unknown>[] = [];

  for (let i = 0; i < n; i++) {
    const origIdx = orderIdx[i];
    const val = flat[origIdx];
    const lastGroup = groups.length > 0 ? groups[groups.length - 1] : undefined;
    if (lastGroup !== undefined && valuesEqual(lastGroup.value, val, equalNan)) {
      lastGroup.members.push(origIdx);
    } else {
      groups.push({
        value: val,
        firstIdx: origIdx,
        lastIdx: origIdx,
        members: [origIdx],
      });
    }
  }

  // Finalize first/last occurrence indices per group (members are already in ascending origIdx order due to stable sort)
  const finalized = groups.map((g) => ({
    value: flat[g.members[0]],
    firstIdx: g.members[0],
    lastIdx: g.members[g.members.length - 1],
    members: g.members,
  }));

  if (setOrder === 'stable') {
    finalized.sort((a, b) => a.firstIdx - b.firstIdx);
  }

  const gCount = finalized.length;
  const values = new Array<unknown>(gCount);
  const indices = new Array<number>(gCount);
  const counts = new Array<number>(gCount);
  const flatInv = new Array<number>(n);

  for (let g = 0; g < gCount; g++) {
    const grp = finalized[g];
    values[g] = grp.value;
    indices[g] = occurrence === 'last' ? grp.lastIdx : grp.firstIdx;
    counts[g] = grp.members.length;
    for (let m = 0; m < grp.members.length; m++) {
      flatInv[grp.members[m]] = g;
    }
  }

  return {
    values,
    indices,
    inverse: reshapeFromFlat(flatInv, shape),
    counts,
  };
}

function uniqueAxisCore(
  plain: unknown[],
  shape: readonly number[],
  axis: number,
  equalNan: boolean,
  setOrder: UniqueSetOrder,
  occurrence: UniqueOccurrence
): {
  readonly values: unknown[];
  readonly indices: number[];
  readonly inverse: number[];
  readonly counts: number[];
} {
  const axisLen = shape[axis];
  if (axisLen === 0) {
    return {
      values: reassembleAlongAxis([], shape, axis),
      indices: [],
      inverse: [],
      counts: [],
    };
  }

  const subs = extractAxisSubarrays(plain, shape, axis);
  const orderIdx = new Array<number>(axisLen);
  for (let i = 0; i < axisLen; i++) orderIdx[i] = i;
  orderIdx.sort((i, j) => compareSubarrays(subs[i], subs[j], true));

  const groups: { firstIdx: number; lastIdx: number; members: number[]; sub: unknown }[] = [];
  for (let i = 0; i < axisLen; i++) {
    const origIdx = orderIdx[i];
    const sub = subs[origIdx];
    const lastGroup = groups.length > 0 ? groups[groups.length - 1] : undefined;
    if (lastGroup !== undefined && subarraysEqual(lastGroup.sub, sub, equalNan)) {
      lastGroup.members.push(origIdx);
    } else {
      groups.push({
        sub,
        firstIdx: origIdx,
        lastIdx: origIdx,
        members: [origIdx],
      });
    }
  }

  const finalized = groups.map((g) => ({
    sub: subs[g.members[0]],
    firstIdx: g.members[0],
    lastIdx: g.members[g.members.length - 1],
    members: g.members,
  }));

  if (setOrder === 'stable') {
    finalized.sort((a, b) => a.firstIdx - b.firstIdx);
  }

  const gCount = finalized.length;
  const chosenSubs = new Array<unknown>(gCount);
  const indices = new Array<number>(gCount);
  const counts = new Array<number>(gCount);
  const inverse = new Array<number>(axisLen);

  for (let g = 0; g < gCount; g++) {
    const grp = finalized[g];
    chosenSubs[g] = grp.sub;
    indices[g] = occurrence === 'last' ? grp.lastIdx : grp.firstIdx;
    counts[g] = grp.members.length;
    for (let m = 0; m < grp.members.length; m++) {
      inverse[grp.members[m]] = g;
    }
  }

  return {
    values: reassembleAlongAxis(chosenSubs, shape, axis),
    indices,
    inverse,
    counts,
  };
}

function parseUniqueArgs(
  fn: string,
  arg2: unknown,
  arg3: unknown
): {
  readonly returnIndex: boolean;
  readonly returnInverse: boolean;
  readonly returnCounts: boolean;
  readonly axis: number | null;
  readonly equalNan: boolean;
  readonly setOrder: UniqueSetOrder;
  readonly rows: boolean;
  readonly occurrence: UniqueOccurrence;
} {
  let setOrder: UniqueSetOrder = 'sorted';
  let rows = false;
  let occurrence: UniqueOccurrence = 'first';
  let opts: Record<string, unknown> | undefined;

  const consumeFlag = (flag: string): void => {
    if (flag === 'sorted' || flag === 'stable') setOrder = flag;
    else if (flag === 'rows') rows = true;
    else if (flag === 'first' || flag === 'last') occurrence = flag;
    else {
      throw new RangeError(
        `${fn}: unrecognized flag "${flag}" (expected 'sorted', 'stable', 'rows', 'first', or 'last')`
      );
    }
  };

  if (arg2 !== undefined) {
    if (typeof arg2 === 'string') {
      consumeFlag(arg2);
      if (arg3 !== undefined) {
        if (typeof arg3 === 'string') consumeFlag(arg3);
        else opts = assertOptionalOptions(fn, arg3);
      }
    } else if (isOptionsRecord(arg2)) {
      if (arg3 !== undefined) {
        throw new TypeError(`${fn}: unexpected third argument when options object is provided`);
      }
      opts = arg2;
    } else {
      throw new TypeError(`${fn}: options must be a flag string or plain object`);
    }
  }

  const returnIndex = assertOptionalBoolean(fn, 'returnIndex', opts?.returnIndex, false);
  const returnInverse = assertOptionalBoolean(fn, 'returnInverse', opts?.returnInverse, false);
  const returnCounts = assertOptionalBoolean(fn, 'returnCounts', opts?.returnCounts, false);
  const equalNan = assertOptionalBoolean(fn, 'equalNan', opts?.equalNan, true);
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
  if (opts?.occurrence !== undefined) {
    if (typeof opts.occurrence !== 'string') {
      throw new TypeError(`${fn}: option occurrence must be a string`);
    }
    if (opts.occurrence !== 'first' && opts.occurrence !== 'last') {
      throw new RangeError(`${fn}: option occurrence must be 'first' or 'last'`);
    }
    occurrence = opts.occurrence;
  }

  let axis: number | null = null;
  if (opts?.axis !== undefined && opts.axis !== null) {
    axis = assertInt(fn, 'axis', opts.axis);
  }
  if (rows && axis !== null && axis !== 0) {
    throw new RangeError(`${fn}: cannot combine rows: true with non-zero axis (${axis})`);
  }

  return { returnIndex, returnInverse, returnCounts, axis, equalNan, setOrder, rows, occurrence };
}

/**
 * Find the unique elements (or unique slices along an axis / unique rows) of an array,
 * matching NumPy 2.5.5 `numpy.unique` and MATLAB R2026b `unique`.
 *
 * - Default behavior flattens input, returns sorted unique values, and collapses `NaN`
 *   (`equalNan: true`).
 * - Pass `{ returnIndex, returnInverse, returnCounts }` to receive a {@link UniqueResult}
 *   object with the requested auxiliary outputs (`inverse` matches the input shape when
 *   flattened, matching NumPy 2.x).
 * - Supports MATLAB `'stable'`, `'rows'`, `'first'`, and `'last'` flags/options.
 *
 * @param a - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @param optionsOrFlag - Optional {@link UniqueOptions} or flag string (`'sorted' | 'stable' | 'rows' | 'first' | 'last'`).
 * @param extraOptions - Optional second flag string or {@link UniqueOptions}.
 * @returns Plain array of unique values, or {@link UniqueResult} when any `return*` flag is `true`.
 * @throws TypeError if `a` or options have invalid types.
 * @throws RangeError if `a` is ragged, `axis` is out of bounds, or `rows: true` is given a non-2D input.
 */
export function unique(
  a: SortableOrScalarInput,
  optionsOrFlag?: UniqueSetOrder | UniqueOccurrence | 'rows' | UniqueOptions,
  extraOptions?: UniqueSetOrder | UniqueOccurrence | 'rows' | UniqueOptions
): unknown[] | UniqueResult {
  const cfg = parseUniqueArgs('unique', optionsOrFlag, extraOptions);
  const wantStruct = cfg.returnIndex || cfg.returnInverse || cfg.returnCounts;

  if (cfg.rows) {
    const { rows, nrows, ncols } = assert2DArrayLike('unique', 'a', a);
    if (nrows === 0) {
      const emptyVals = ncols === 0 ? [] : [];
      if (!wantStruct) return emptyVals;
      return {
        values: emptyVals,
        ...(cfg.returnIndex ? { indices: [] } : {}),
        ...(cfg.returnInverse ? { inverse: [] } : {}),
        ...(cfg.returnCounts ? { counts: [] } : {}),
      };
    }
    const res = uniqueAxisCore(rows, [nrows, ncols], 0, cfg.equalNan, cfg.setOrder, cfg.occurrence);
    if (!wantStruct) return res.values;
    return {
      values: res.values,
      ...(cfg.returnIndex ? { indices: res.indices } : {}),
      ...(cfg.returnInverse ? { inverse: res.inverse } : {}),
      ...(cfg.returnCounts ? { counts: res.counts } : {}),
    };
  }

  if (cfg.axis !== null) {
    const { plain, shape } = assertArrayLike('unique', 'a', a);
    const normAxis = normalizeSortAxis('unique', cfg.axis, shape.length);
    const res = uniqueAxisCore(plain, shape, normAxis, cfg.equalNan, cfg.setOrder, cfg.occurrence);
    if (!wantStruct) return res.values;
    return {
      values: res.values,
      ...(cfg.returnIndex ? { indices: res.indices } : {}),
      ...(cfg.returnInverse ? { inverse: res.inverse } : {}),
      ...(cfg.returnCounts ? { counts: res.counts } : {}),
    };
  }

  const { plain, shape } = unwrapCollectionOrScalar('unique', 'a', a);
  const res = uniqueFlatCore(plain, shape, cfg.equalNan, cfg.setOrder, cfg.occurrence);
  if (!wantStruct) return res.values;
  return {
    values: res.values,
    ...(cfg.returnIndex ? { indices: res.indices } : {}),
    ...(cfg.returnInverse ? { inverse: res.inverse } : {}),
    ...(cfg.returnCounts ? { counts: res.counts } : {}),
  };
}

/**
 * Find unique values together with first-occurrence indices, shaped inverse indices,
 * and counts, matching NumPy 2.5.5 `numpy.unique_all` (Array API semantics:
 * `equalNan = false`, so multiple `NaN` values remain distinct).
 *
 * @param a - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @returns A {@link UniqueAllResult} containing `{ values, indices, inverseIndices, counts }`.
 * @throws TypeError if `a` is invalid.
 * @throws RangeError if `a` is ragged.
 */
export function uniqueAll(a: SortableOrScalarInput): UniqueAllResult {
  const { plain, shape } = unwrapCollectionOrScalar('uniqueAll', 'a', a);
  const res = uniqueFlatCore(plain, shape, false, 'sorted', 'first');
  return {
    values: res.values,
    indices: res.indices,
    inverseIndices: res.inverse,
    counts: res.counts,
  };
}

/**
 * Find unique values and their frequency counts, matching NumPy 2.5.5 `numpy.unique_counts`
 * (Array API semantics: `equalNan = false`).
 *
 * @param a - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @returns A {@link UniqueCountsResult} containing `{ values, counts }`.
 * @throws TypeError if `a` is invalid.
 * @throws RangeError if `a` is ragged.
 */
export function uniqueCounts(a: SortableOrScalarInput): UniqueCountsResult {
  const { plain, shape } = unwrapCollectionOrScalar('uniqueCounts', 'a', a);
  const res = uniqueFlatCore(plain, shape, false, 'sorted', 'first');
  return {
    values: res.values,
    counts: res.counts,
  };
}

/**
 * Find unique values and shaped inverse indices to reconstruct the input,
 * matching NumPy 2.5.5 `numpy.unique_inverse` (Array API semantics: `equalNan = false`).
 *
 * @param a - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @returns A {@link UniqueInverseResult} containing `{ values, inverseIndices }`.
 * @throws TypeError if `a` is invalid.
 * @throws RangeError if `a` is ragged.
 */
export function uniqueInverse(a: SortableOrScalarInput): UniqueInverseResult {
  const { plain, shape } = unwrapCollectionOrScalar('uniqueInverse', 'a', a);
  const res = uniqueFlatCore(plain, shape, false, 'sorted', 'first');
  return {
    values: res.values,
    inverseIndices: res.inverse,
  };
}

/**
 * Return the sorted unique values of an array, matching NumPy 2.5.5 `numpy.unique_values`
 * (Array API semantics: `equalNan = false`).
 *
 * @param a - Input scalar, array, TypedArray, Matrix, or Tensor.
 * @returns 1-D plain array of sorted unique values.
 * @throws TypeError if `a` is invalid.
 * @throws RangeError if `a` is ragged.
 */
export function uniqueValues(a: SortableOrScalarInput): unknown[] {
  const { plain, shape } = unwrapCollectionOrScalar('uniqueValues', 'a', a);
  return uniqueFlatCore(plain, shape, false, 'sorted', 'first').values;
}

function parseDataScaleScalar(fn: string, ds: unknown, fallback: number): number {
  if (ds === undefined) return fallback;
  if (typeof ds !== 'number') {
    throw new TypeError(`${fn}: option dataScale must be a number`);
  }
  if (!Number.isFinite(ds) || ds < 0) {
    throw new RangeError(`${fn}: option dataScale must be a finite non-negative number`);
  }
  return ds;
}

function parseDataScaleRows(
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

/**
 * Find unique numeric values (or rows) within a relative tolerance, matching MATLAB R2026b `uniquetol`.
 *
 * Two finite values `u` and `v` are within tolerance when `|u - v| <= tol * dataScale`, where
 * `dataScale` defaults to `max(abs(finite elements of a))` (per-column when `byRows: true`).
 * `-Infinity` and `+Infinity` group separately; `NaN` values never match and remain distinct.
 *
 * @param a - Input numeric scalar, array, TypedArray, Matrix, or Tensor.
 * @param tolOrOptions - Relative tolerance (default `1e-12`) or {@link UniquetolOptions}.
 * @param options - Optional {@link UniquetolOptions} when tolerance is positional.
 * @returns Unique values (`number[]`, or `number[][]` for `byRows`), or {@link UniquetolResult} when `returnIndices: true`.
 * @throws TypeError if `a` contains non-numeric values or arguments have wrong types.
 * @throws RangeError if `tol` or `dataScale` is negative/non-finite, or `a` is not 2-D when `byRows: true`.
 */
export function uniquetol(
  a: SortableOrScalarInput,
  tolOrOptions?: number | UniquetolOptions,
  options?: UniquetolOptions
): number[] | number[][] | UniquetolResult {
  let tol = 1e-12;
  let opts: Record<string, unknown> | undefined;

  if (tolOrOptions !== undefined) {
    if (typeof tolOrOptions === 'number') {
      tol = assertTolerance('uniquetol', tolOrOptions, 1e-12);
      opts = assertOptionalOptions('uniquetol', options);
    } else if (isOptionsRecord(tolOrOptions)) {
      if (options !== undefined) {
        throw new TypeError('uniquetol: unexpected third argument when options object is provided');
      }
      opts = tolOrOptions;
    } else {
      throw new TypeError('uniquetol: tolerance must be a number or options object');
    }
  } else {
    opts = assertOptionalOptions('uniquetol', options);
  }

  const byRows = assertOptionalBoolean('uniquetol', 'byRows', opts?.byRows, false);
  const returnIndices = assertOptionalBoolean(
    'uniquetol',
    'returnIndices',
    opts?.returnIndices,
    false
  );
  const outputAllIndices = assertOptionalBoolean(
    'uniquetol',
    'outputAllIndices',
    opts?.outputAllIndices,
    false
  );

  if (byRows) {
    const { rows, nrows, ncols } = assert2DArrayLike('uniquetol', 'a', a);
    const numRows: number[][] = new Array<number[]>(nrows);
    const colMax = new Array<number>(ncols).fill(0);
    for (let i = 0; i < nrows; i++) {
      const r = assertAllNumericFlat('uniquetol', `a[${i}]`, rows[i]);
      numRows[i] = r;
      for (let j = 0; j < ncols; j++) {
        if (Number.isFinite(r[j])) {
          const av = Math.abs(r[j]);
          if (av > colMax[j]) colMax[j] = av;
        }
      }
    }
    const ds = parseDataScaleRows('uniquetol', opts?.dataScale, ncols, colMax);
    const absTols = ds.map((d) => tol * d);

    if (nrows === 0) {
      return returnIndices ? { values: [], ia: [], ic: [] } : [];
    }

    // Separate rows containing NaN (each distinct) from non-NaN rows (sorted lexicographically)
    const cleanIdx: number[] = [];
    const nanIdx: number[] = [];
    for (let i = 0; i < nrows; i++) {
      if (subarrayHasNaN(numRows[i])) nanIdx.push(i);
      else cleanIdx.push(i);
    }
    cleanIdx.sort((i, j) => compareSubarrays(numRows[i], numRows[j], true));

    const clusters: { rep: number[]; repIdx: number; members: number[] }[] = [];
    for (let p = 0; p < cleanIdx.length; p++) {
      const origIdx = cleanIdx[p];
      const r = numRows[origIdx];
      let matched = -1;
      for (let c = 0; c < clusters.length; c++) {
        if (rowWithinTol(r, clusters[c].rep, absTols)) {
          matched = c;
          break;
        }
      }
      if (matched >= 0) {
        clusters[matched].members.push(origIdx);
      } else {
        clusters.push({ rep: r, repIdx: origIdx, members: [origIdx] });
      }
    }
    for (let p = 0; p < nanIdx.length; p++) {
      const origIdx = nanIdx[p];
      clusters.push({ rep: numRows[origIdx], repIdx: origIdx, members: [origIdx] });
    }

    const values: number[][] = new Array<number[]>(clusters.length);
    const ic = new Array<number>(nrows);
    const iaSingle = new Array<number>(clusters.length);
    const iaAll = new Array<number[]>(clusters.length);

    for (let c = 0; c < clusters.length; c++) {
      const cl = clusters[c];
      values[c] = cl.rep.slice();
      cl.members.sort((x, y) => x - y);
      iaSingle[c] = cl.repIdx;
      iaAll[c] = cl.members;
      for (let m = 0; m < cl.members.length; m++) {
        ic[cl.members[m]] = c;
      }
    }

    if (!returnIndices) return values;
    return { values, ia: outputAllIndices ? iaAll : iaSingle, ic };
  }

  // Scalar / flattened mode
  const { plain, shape } = unwrapCollectionOrScalar('uniquetol', 'a', a);
  const flat = flattenRowMajor(plain, shape);
  const nums = assertAllNumericFlat('uniquetol', 'a', flat);
  const n = nums.length;
  const ds = parseDataScaleScalar('uniquetol', opts?.dataScale, maxFiniteAbs(nums));
  const absTol = tol * ds;

  if (n === 0) {
    return returnIndices ? { values: [], ia: [], ic: [] } : [];
  }

  const negInfIdx: number[] = [];
  const finiteIdx: number[] = [];
  const posInfIdx: number[] = [];
  const nanIdx: number[] = [];

  for (let i = 0; i < n; i++) {
    const v = nums[i];
    if (Number.isNaN(v)) nanIdx.push(i);
    else if (v === -Infinity) negInfIdx.push(i);
    else if (v === Infinity) posInfIdx.push(i);
    else finiteIdx.push(i);
  }

  finiteIdx.sort((i, j) => (nums[i] < nums[j] ? -1 : nums[i] > nums[j] ? 1 : i - j));

  const clusters: { repVal: number; repIdx: number; members: number[] }[] = [];

  if (negInfIdx.length > 0) {
    clusters.push({ repVal: -Infinity, repIdx: negInfIdx[0], members: negInfIdx });
  }

  let k = 0;
  while (k < finiteIdx.length) {
    const startIdx = finiteIdx[k];
    const repVal = nums[startIdx];
    const members = [startIdx];
    k++;
    while (k < finiteIdx.length && nums[finiteIdx[k]] - repVal <= absTol) {
      members.push(finiteIdx[k]);
      k++;
    }
    members.sort((x, y) => x - y);
    clusters.push({ repVal, repIdx: startIdx, members });
  }

  if (posInfIdx.length > 0) {
    clusters.push({ repVal: Infinity, repIdx: posInfIdx[0], members: posInfIdx });
  }

  for (let i = 0; i < nanIdx.length; i++) {
    clusters.push({ repVal: NaN, repIdx: nanIdx[i], members: [nanIdx[i]] });
  }

  const values = new Array<number>(clusters.length);
  const iaSingle = new Array<number>(clusters.length);
  const iaAll = new Array<number[]>(clusters.length);
  const ic = new Array<number>(n);

  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    values[c] = cl.repVal;
    iaSingle[c] = cl.repIdx;
    iaAll[c] = cl.members;
    for (let m = 0; m < cl.members.length; m++) {
      ic[cl.members[m]] = c;
    }
  }

  if (!returnIndices) return values;
  return { values, ia: outputAllIndices ? iaAll : iaSingle, ic };
}
