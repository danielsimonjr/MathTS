/**
 * Padding, trimming, zero-trimming, and NumPy/MATLAB resizing utilities matching
 * NumPy (`pad`, `resize`, `trim_zeros`) and MATLAB (`paddata`, `trimdata`,
 * `resize`) (`#1611`).
 *
 * MathJS-compatible `resize` remains untouched; {@link resizeArray} provides
 * NumPy's cyclic-repeat `np.resize` by default and MATLAB's `Pattern`/`Side`
 * padding/trimming when options are supplied.
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  assertNumber,
  assertOptionalOptions,
  isNumericTypedArray,
} from '../array-creation/helpers.js';
import {
  firstNonSingletonAxis,
  fromFlatTensor,
  normalizeArrayAxis,
  normalizeArrayAxisList,
  parseShapeArg,
  shapeSize,
  sliceAxisFlat,
  toFlatTensor,
  type ArrayManipulationInput,
  type ArrayManipulationOutput,
  type FlatTensor,
  type NumericTypedArray,
} from './helpers.js';

/** Supported padding modes for {@link pad}, matching NumPy 2.5.5 `numpy.pad`. */
export type ArrayPadMode =
  | 'constant'
  | 'edge'
  | 'linear_ramp'
  | 'maximum'
  | 'mean'
  | 'median'
  | 'minimum'
  | 'reflect'
  | 'symmetric'
  | 'wrap'
  | 'empty';

/** Reflection symmetry type for `'reflect'` and `'symmetric'` modes in {@link pad}. */
export type ArrayPadReflectType = 'even' | 'odd';

/** Custom 1-D vector padding callback accepted by {@link pad} (matching NumPy callable mode). */
export type ArrayPadFunc = (
  vector: unknown[],
  iaxisPadWidth: readonly [number, number],
  iaxis: number,
  kwargs?: Record<string, unknown>
) => void;

/** Options configuring {@link pad}. */
export interface ArrayPadOptions {
  /** Padding mode or custom vector padding callback (default `'constant'`). */
  readonly mode?: ArrayPadMode | ArrayPadFunc;
  /** Fill value(s) for `'constant'` mode (scalar, `[before, after]`, or per-axis pairs; default `0`). */
  readonly constantValues?: unknown;
  /** Target endpoint value(s) for `'linear_ramp'` mode (scalar, `[before, after]`, or per-axis pairs; default `0`). */
  readonly endValues?: number | readonly number[] | readonly (readonly [number, number])[];
  /** Number of edge elements used for `'maximum'`/`'minimum'`/`'mean'`/`'median'` modes (default full axis). */
  readonly statLength?: number | readonly number[] | readonly (readonly [number, number])[] | null;
  /** Reflection type `'even'` (default) or `'odd'` for `'reflect'` and `'symmetric'` modes. */
  readonly reflectType?: ArrayPadReflectType;
  /** Additional keyword arguments forwarded to a custom {@link ArrayPadFunc}. */
  readonly kwargs?: Record<string, unknown>;
}

/** MATLAB padding pattern names accepted by {@link paddata} and {@link resizeArray}. */
export type PaddataPattern = 'constant' | 'edge' | 'circular' | 'flip' | 'reflect';

/** Side placement accepted by {@link paddata}, {@link trimdata}, and {@link resizeArray}. */
export type PaddataSide = 'trailing' | 'leading' | 'both';

/** Options configuring MATLAB-style {@link paddata}. */
export interface PaddataOptions {
  /** Fill value used when `pattern === 'constant'` (default `0`). */
  readonly fillValue?: unknown;
  /** Padding pattern: `'constant'` (default), `'edge'`, `'circular'`, `'flip'`, or `'reflect'`. */
  readonly pattern?: PaddataPattern;
  /** Where padding is added: `'trailing'` (default), `'leading'`, or `'both'`. */
  readonly side?: PaddataSide;
  /** 0-based dimension along which to pad when target `m` is scalar. */
  readonly dimension?: number;
}

/** Options configuring MATLAB-style {@link trimdata}. */
export interface TrimdataOptions {
  /** Where elements are trimmed: `'trailing'` (default), `'leading'`, or `'both'`. */
  readonly side?: PaddataSide;
  /** 0-based dimension along which to trim when target `m` is scalar. */
  readonly dimension?: number;
}

/** Options configuring MATLAB-style resize mode in {@link resizeArray}. */
export interface ResizeArrayOptions {
  /** Fill value when growing with `pattern === 'constant'` (default `0`). */
  readonly fillValue?: unknown;
  /** Padding pattern when growing: `'constant'` (default), `'edge'`, `'circular'`, `'flip'`, or `'reflect'`. */
  readonly pattern?: PaddataPattern;
  /** Side for padding/trimming: `'trailing'` (default), `'leading'`, or `'both'`. */
  readonly side?: PaddataSide;
  /** 0-based dimension when resizing a single scalar extent. */
  readonly dimension?: number;
}

/** Trim selector for {@link trimZeros}: `'f'` (front), `'b'` (back), `'fb'`, or `'bf'`. */
export type TrimZerosMode = 'f' | 'b' | 'fb' | 'bf' | 'F' | 'B' | 'FB' | 'BF';

const VALID_PAD_MODES: ReadonlySet<string> = new Set<ArrayPadMode>([
  'constant',
  'edge',
  'linear_ramp',
  'maximum',
  'mean',
  'median',
  'minimum',
  'reflect',
  'symmetric',
  'wrap',
  'empty',
]);

/** Broadcast a scalar, `[before, after]`, or per-axis `[[b, a], ...]` spec to `ndim` pairs. */
function broadcastPairs<T>(
  fn: string,
  paramName: string,
  raw: unknown,
  ndim: number,
  validateElem: (v: unknown, label: string) => T
): [T, T][] {
  if (!Array.isArray(raw) && !isNumericTypedArray(raw)) {
    const val = validateElem(raw, paramName);
    return Array.from({ length: ndim }, () => [val, val]);
  }

  const arr: unknown[] = isNumericTypedArray(raw) ? Array.from(raw) : raw;
  if (ndim === 0) {
    if (arr.length === 0) return [];
    if (arr.length <= 2 && !arr.some((x) => Array.isArray(x) || isNumericTypedArray(x))) {
      for (let i = 0; i < arr.length; i++) validateElem(arr[i], `${paramName}[${i}]`);
      return [];
    }
    throw new RangeError(`${fn}: ${paramName} cannot be broadcast to 0-D array`);
  }

  const hasNested = arr.some((x) => Array.isArray(x) || isNumericTypedArray(x));
  if (!hasNested) {
    if (arr.length === 1) {
      const val = validateElem(arr[0], `${paramName}[0]`);
      return Array.from({ length: ndim }, () => [val, val]);
    }
    if (arr.length === 2) {
      const b = validateElem(arr[0], `${paramName}[0]`);
      const a = validateElem(arr[1], `${paramName}[1]`);
      return Array.from({ length: ndim }, () => [b, a]);
    }
    throw new RangeError(
      `${fn}: ${paramName} of length ${arr.length} cannot be broadcast to (${ndim}, 2)`
    );
  }

  const parsePair = (entry: unknown, idx: number): [T, T] => {
    if (!Array.isArray(entry) && !isNumericTypedArray(entry)) {
      const val = validateElem(entry, `${paramName}[${idx}]`);
      return [val, val];
    }
    const sub: unknown[] = isNumericTypedArray(entry) ? Array.from(entry) : entry;
    if (sub.length === 1) {
      const val = validateElem(sub[0], `${paramName}[${idx}][0]`);
      return [val, val];
    }
    if (sub.length === 2) {
      return [
        validateElem(sub[0], `${paramName}[${idx}][0]`),
        validateElem(sub[1], `${paramName}[${idx}][1]`),
      ];
    }
    throw new RangeError(`${fn}: ${paramName}[${idx}] must have length 1 or 2 (got ${sub.length})`);
  };

  if (arr.length === 1) {
    const pair = parsePair(arr[0], 0);
    return Array.from({ length: ndim }, () => [pair[0], pair[1]]);
  }
  if (arr.length !== ndim) {
    throw new RangeError(
      `${fn}: ${paramName} length (${arr.length}) must match array rank (${ndim})`
    );
  }
  const out = new Array<[T, T]>(ndim);
  for (let d = 0; d < ndim; d++) {
    out[d] = parsePair(arr[d], d);
  }
  return out;
}

/** Validate a numeric element in a 1-D vector during numeric pad modes. */
function requirePadNumber(fn: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: numeric array elements required for this padding mode`);
  }
  return value;
}

/** Compute `'maximum'`, `'minimum'`, `'mean'`, or `'median'` over a numeric slice `[start, end)`. */
function computeStatValue(
  fn: string,
  mode: 'maximum' | 'minimum' | 'mean' | 'median',
  vec: readonly unknown[],
  start: number,
  end: number
): number {
  const len = end - start;
  const nums = new Array<number>(len);
  for (let i = 0; i < len; i++) {
    const v = requirePadNumber(fn, vec[start + i]);
    if (Number.isNaN(v)) return Number.NaN;
    nums[i] = v;
  }
  if (mode === 'maximum') {
    let best = nums[0];
    for (let i = 1; i < len; i++) {
      if (nums[i] > best) best = nums[i];
    }
    return best;
  }
  if (mode === 'minimum') {
    let best = nums[0];
    for (let i = 1; i < len; i++) {
      if (nums[i] < best) best = nums[i];
    }
    return best;
  }
  if (mode === 'mean') {
    let acc = 0;
    for (let i = 0; i < len; i++) acc += nums[i];
    return acc / len;
  }
  // median
  nums.sort((a, b) => a - b);
  const mid = Math.floor(len / 2);
  return len % 2 === 1 ? nums[mid] : 0.5 * (nums[mid - 1] + nums[mid]);
}

/** Apply iterative NumPy `'reflect'` or `'symmetric'` (`'even'`/`'odd'`) padding to `out` in place. */
function fillReflected1D(
  fn: string,
  out: unknown[],
  before: number,
  after: number,
  curLen: number,
  includeEdge: boolean,
  reflectType: ArrayPadReflectType
): void {
  const newLen = curLen + before + after;
  if (curLen === 1) {
    const only = out[before];
    if (reflectType === 'odd') requirePadNumber(fn, only);
    for (let i = 0; i < before; i++) out[i] = only;
    for (let i = before + 1; i < newLen; i++) out[i] = only;
    return;
  }

  // Left side: expand `curStart` downward from `before` to `0`.
  const origEnd = before + curLen;
  let curStart = before;
  while (curStart > 0) {
    const segLen = origEnd - curStart;
    const maxChunk = includeEdge ? segLen : segLen - 1;
    const chunk = Math.min(curStart, maxChunk);
    const edgeVal = reflectType === 'odd' ? requirePadNumber(fn, out[curStart]) : 0;
    const srcOffset = includeEdge ? 0 : 1;
    for (let k = 0; k < chunk; k++) {
      const srcVal = out[curStart + srcOffset + k];
      out[curStart - 1 - k] =
        reflectType === 'odd' ? 2 * edgeVal - requirePadNumber(fn, srcVal) : srcVal;
    }
    curStart -= chunk;
  }

  // Right side: expand `curEnd` upward from `before + curLen` to `newLen`.
  let curEnd = origEnd;
  while (curEnd < newLen) {
    const segLen = curEnd - before;
    const maxChunk = includeEdge ? segLen : segLen - 1;
    const chunk = Math.min(newLen - curEnd, maxChunk);
    const edgeVal = reflectType === 'odd' ? requirePadNumber(fn, out[curEnd - 1]) : 0;
    const srcOffset = includeEdge ? 0 : 1;
    for (let k = 0; k < chunk; k++) {
      const srcVal = out[curEnd - 1 - srcOffset - k];
      out[curEnd + k] = reflectType === 'odd' ? 2 * edgeVal - requirePadNumber(fn, srcVal) : srcVal;
    }
    curEnd += chunk;
  }
}

/** Pad a single 1-D vector along `axis` according to the selected mode. */
function padVector1D(
  fn: string,
  vec: readonly unknown[],
  before: number,
  after: number,
  axis: number,
  mode: ArrayPadMode | ArrayPadFunc,
  constPair: readonly [unknown, unknown],
  endPair: readonly [number, number],
  statPair: readonly [number | undefined, number | undefined],
  reflectType: ArrayPadReflectType,
  kwargs: Record<string, unknown> | undefined
): unknown[] {
  const curLen = vec.length;
  const newLen = curLen + before + after;
  const out = new Array<unknown>(newLen);
  for (let i = 0; i < curLen; i++) {
    out[before + i] = vec[i];
  }

  if (typeof mode === 'function') {
    for (let i = 0; i < before; i++) out[i] = 0;
    for (let i = before + curLen; i < newLen; i++) out[i] = 0;
    mode(out, [before, after], axis, kwargs);
    return out;
  }

  if (mode === 'constant') {
    for (let i = 0; i < before; i++) out[i] = constPair[0];
    for (let i = before + curLen; i < newLen; i++) out[i] = constPair[1];
    return out;
  }

  if (mode === 'empty') {
    for (let i = 0; i < before; i++) out[i] = 0;
    for (let i = before + curLen; i < newLen; i++) out[i] = 0;
    return out;
  }

  if (mode === 'edge') {
    const left = vec[0];
    const right = vec[curLen - 1];
    for (let i = 0; i < before; i++) out[i] = left;
    for (let i = before + curLen; i < newLen; i++) out[i] = right;
    return out;
  }

  if (mode === 'wrap') {
    for (let i = 0; i < before; i++) {
      const idx = (((i - before) % curLen) + curLen) % curLen;
      out[i] = vec[idx];
    }
    for (let i = 0; i < after; i++) {
      out[before + curLen + i] = vec[i % curLen];
    }
    return out;
  }

  if (mode === 'linear_ramp') {
    if (before > 0) {
      const edgeLeft = requirePadNumber(fn, vec[0]);
      const endLeft = endPair[0];
      for (let i = 0; i < before; i++) {
        out[i] = endLeft + (i / before) * (edgeLeft - endLeft);
      }
    }
    if (after > 0) {
      const edgeRight = requirePadNumber(fn, vec[curLen - 1]);
      const endRight = endPair[1];
      for (let k = 1; k <= after; k++) {
        out[before + curLen + k - 1] = edgeRight + (k / after) * (endRight - edgeRight);
      }
    }
    return out;
  }

  if (mode === 'maximum' || mode === 'minimum' || mode === 'mean' || mode === 'median') {
    if (before > 0) {
      const winLen = Math.min(curLen, statPair[0] ?? curLen);
      const val = computeStatValue(fn, mode, vec, 0, winLen);
      for (let i = 0; i < before; i++) out[i] = val;
    }
    if (after > 0) {
      const winLen = Math.min(curLen, statPair[1] ?? curLen);
      const val = computeStatValue(fn, mode, vec, curLen - winLen, curLen);
      for (let i = before + curLen; i < newLen; i++) out[i] = val;
    }
    return out;
  }

  // 'reflect' or 'symmetric'
  fillReflected1D(fn, out, before, after, curLen, mode === 'symmetric', reflectType);
  return out;
}

/** Pad a {@link FlatTensor} along every axis sequentially (exact NumPy 2.5.5 axis-by-axis algorithm). */
function padFlat(
  fn: string,
  tensor: FlatTensor,
  widths: readonly [number, number][],
  mode: ArrayPadMode | ArrayPadFunc,
  constPairs: readonly [unknown, unknown][],
  endPairs: readonly [number, number][],
  statPairs: readonly [number | undefined, number | undefined][],
  reflectType: ArrayPadReflectType,
  kwargs: Record<string, unknown> | undefined
): FlatTensor {
  const ndim = tensor.shape.length;
  const finalShape = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    const [b, a] = widths[d];
    if (
      tensor.shape[d] === 0 &&
      (b > 0 || a > 0) &&
      mode !== 'constant' &&
      mode !== 'empty' &&
      typeof mode !== 'function'
    ) {
      throw new RangeError(
        `${fn}: cannot extend empty axis ${d} using mode '${mode}'; only 'constant', 'empty', or a custom function supports zero-size axes`
      );
    }
    finalShape[d] = tensor.shape[d] + b + a;
  }
  assertAllocSize(fn, finalShape);

  let cur: FlatTensor = { data: tensor.data.slice(), shape: tensor.shape.slice() };
  for (let axis = 0; axis < ndim; axis++) {
    const [before, after] = widths[axis];
    if (before === 0 && after === 0 && typeof mode !== 'function') {
      continue;
    }
    const curLen = cur.shape[axis];
    const newLen = curLen + before + after;
    const nextShape = cur.shape.slice();
    nextShape[axis] = newLen;
    const nextTotal = shapeSize(nextShape);

    if (nextTotal === 0) {
      cur = { data: [], shape: nextShape };
      continue;
    }

    let outerSize = 1;
    for (let d = 0; d < axis; d++) outerSize *= cur.shape[d];
    let innerSize = 1;
    for (let d = axis + 1; d < ndim; d++) innerSize *= cur.shape[d];

    const nextData = new Array<unknown>(nextTotal);
    const vec = new Array<unknown>(curLen);
    const curAxisSpan = curLen * innerSize;
    const nextAxisSpan = newLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const srcOuterBase = o * curAxisSpan;
      const dstOuterBase = o * nextAxisSpan;
      for (let j = 0; j < innerSize; j++) {
        for (let i = 0; i < curLen; i++) {
          vec[i] = cur.data[srcOuterBase + i * innerSize + j];
        }
        const padded = padVector1D(
          fn,
          vec,
          before,
          after,
          axis,
          mode,
          constPairs[axis],
          endPairs[axis],
          statPairs[axis],
          reflectType,
          kwargs
        );
        for (let i = 0; i < newLen; i++) {
          nextData[dstOuterBase + i * innerSize + j] = padded[i];
        }
      }
    }
    cur = { data: nextData, shape: nextShape };
  }
  return cur;
}

/**
 * Pad an array along each axis, matching `numpy.pad` 2.5.5 across all modes:
 * `'constant'`, `'edge'`, `'linear_ramp'`, `'maximum'`, `'mean'`, `'median'`,
 * `'minimum'`, `'reflect'` (`'even'`/`'odd'`), `'symmetric'` (`'even'`/`'odd'`),
 * `'wrap'`, `'empty'`, and custom vector padding callbacks.
 *
 * Unknown mode strings always throw `RangeError` (never silently falling back).
 * Accepts either `pad(arr, padWidth, mode, options)` or `pad(arr, padWidth, options)`.
 *
 * @param array - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param padWidth - Non-negative integer, `[before, after]`, or per-axis `[[before, after], ...]`.
 * @param modeOrOptions - Optional mode string, custom {@link ArrayPadFunc}, or {@link ArrayPadOptions}.
 * @param extraOptions - Optional {@link ArrayPadOptions} when `modeOrOptions` is a mode string or function.
 * @returns Padded nested array (or 0-D scalar unchanged).
 * @throws TypeError if arguments have invalid types or numeric pad modes receive non-number leaves.
 * @throws RangeError if `array` is ragged, `padWidth` is negative/mismatched, `mode` is unknown, or output exceeds allocation limits.
 */
export function pad(
  array: ArrayManipulationInput,
  padWidth:
    | number
    | readonly number[]
    | readonly (readonly [number, number])[]
    | readonly (readonly number[])[]
    | NumericTypedArray,
  modeOrOptions?: ArrayPadMode | ArrayPadFunc | ArrayPadOptions,
  extraOptions?: ArrayPadOptions
): ArrayManipulationOutput {
  const tensor = toFlatTensor('pad', array);
  const ndim = tensor.shape.length;

  let mode: ArrayPadMode | ArrayPadFunc = 'constant';
  let opts: Record<string, unknown> | undefined;

  if (typeof modeOrOptions === 'string' || typeof modeOrOptions === 'function') {
    mode = modeOrOptions;
    opts = assertOptionalOptions('pad', extraOptions);
  } else if (modeOrOptions !== undefined) {
    opts = assertOptionalOptions('pad', modeOrOptions);
    if (opts && opts.mode !== undefined) {
      if (typeof opts.mode === 'string' || typeof opts.mode === 'function') {
        mode = opts.mode as ArrayPadMode | ArrayPadFunc;
      } else {
        throw new TypeError('pad: option mode must be a mode string or padding function');
      }
    }
  }

  if (typeof mode === 'string' && !VALID_PAD_MODES.has(mode)) {
    throw new RangeError(`pad: unknown mode '${mode}'`);
  }

  let reflectType: ArrayPadReflectType = 'even';
  if (opts?.reflectType !== undefined) {
    if (opts.reflectType !== 'even' && opts.reflectType !== 'odd') {
      throw new RangeError(
        `pad: invalid reflectType '${String(opts.reflectType)}'; expected 'even' or 'odd'`
      );
    }
    reflectType = opts.reflectType;
  }

  const widths = broadcastPairs('pad', 'padWidth', padWidth, ndim, (v, label) =>
    assertNonNegInt('pad', label, v)
  );

  if (ndim === 0) {
    return fromFlatTensor(tensor.data, []);
  }

  const rawConst = opts && 'constantValues' in opts ? opts.constantValues : 0;
  const constPairs = broadcastPairs('pad', 'constantValues', rawConst, ndim, (v) => v);

  const rawEnd = opts && opts.endValues !== undefined ? opts.endValues : 0;
  const endPairs = broadcastPairs('pad', 'endValues', rawEnd, ndim, (v, label) =>
    assertNumber('pad', label, v)
  );

  const rawStat = opts?.statLength;
  const statPairs: [number | undefined, number | undefined][] =
    rawStat === undefined || rawStat === null
      ? Array.from({ length: ndim }, () => [undefined, undefined])
      : broadcastPairs('pad', 'statLength', rawStat, ndim, (v, label) => {
          if (v === undefined || v === null) return undefined;
          const n = assertNonNegInt('pad', label, v);
          if (n < 1) {
            throw new RangeError(`pad: ${label} must be a positive integer (got ${n})`);
          }
          return n;
        });

  let kwargs: Record<string, unknown> | undefined;
  if (opts?.kwargs !== undefined) {
    kwargs = assertOptionalOptions('pad', opts.kwargs);
  }

  const out = padFlat(
    'pad',
    tensor,
    widths,
    mode,
    constPairs,
    endPairs,
    statPairs,
    reflectType,
    kwargs
  );
  return fromFlatTensor(out.data, out.shape);
}

/** Validate MATLAB side option (`'trailing'` | `'leading'` | `'both'`). */
function parseSide(fn: string, raw: unknown): PaddataSide {
  if (raw === undefined) return 'trailing';
  if (typeof raw !== 'string') {
    throw new TypeError(`${fn}: option side must be 'trailing', 'leading', or 'both'`);
  }
  if (raw !== 'trailing' && raw !== 'leading' && raw !== 'both') {
    throw new RangeError(`${fn}: invalid side '${raw}'; expected 'trailing', 'leading', or 'both'`);
  }
  return raw;
}

/** Map MATLAB `paddata`/`resize` pattern string to the corresponding NumPy {@link ArrayPadMode}. */
function mapMatlabPattern(fn: string, raw: unknown): ArrayPadMode {
  if (raw === undefined) return 'constant';
  if (typeof raw !== 'string') {
    throw new TypeError(
      `${fn}: option pattern must be 'constant', 'edge', 'circular', 'flip', or 'reflect'`
    );
  }
  switch (raw) {
    case 'constant':
      return 'constant';
    case 'edge':
      return 'edge';
    case 'circular':
      return 'wrap';
    case 'flip':
      return 'symmetric';
    case 'reflect':
      return 'reflect';
    default:
      throw new RangeError(
        `${fn}: invalid pattern '${raw}'; expected 'constant', 'edge', 'circular', 'flip', or 'reflect'`
      );
  }
}

/** Resolve target dimension extents for MATLAB `paddata`/`trimdata`/`resizeArray`. */
function resolveMatlabTargets(
  fn: string,
  shape: readonly number[],
  m: number | readonly number[] | NumericTypedArray,
  dimension: unknown
): { paddedShape: number[]; targets: number[] } {
  if (typeof m === 'number') {
    const targetLen = assertNonNegInt(fn, 'm', m);
    const baseShape = shape.length === 0 ? [1] : shape.slice();
    const dim =
      dimension === undefined
        ? firstNonSingletonAxis(baseShape)
        : normalizeArrayAxis(fn, dimension, baseShape.length, 'dimension');
    const targets = baseShape.slice();
    targets[dim] = targetLen;
    return { paddedShape: baseShape, targets };
  }

  if (dimension !== undefined) {
    throw new RangeError(
      `${fn}: dimension option can only be used when target length m is a scalar`
    );
  }
  const mList = parseShapeArg(fn, m, 'm');
  if (mList.length === 0) {
    throw new RangeError(`${fn}: target length array m must not be empty`);
  }
  const ndim = Math.max(shape.length, mList.length);
  const paddedShape = shape.slice();
  while (paddedShape.length < ndim) paddedShape.push(1);
  const targets = paddedShape.slice();
  for (let d = 0; d < mList.length; d++) {
    targets[d] = mList[d];
  }
  return { paddedShape, targets };
}

/**
 * Pad an array up to target dimension length(s) `m`, matching MATLAB's
 * `paddata(A, m, ...)`.
 *
 * Dimensions already of length `>= m` are left unchanged. Uses 0-based
 * `dimension` when `m` is scalar (defaulting to the first non-singleton axis).
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param m - Target extent (non-negative integer) or array of per-dimension target extents.
 * @param options - Optional `{ fillValue, pattern, side, dimension }`.
 * @returns Padded nested array.
 * @throws TypeError if `a` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `a` is ragged, `m` is negative/empty, options are invalid, or output exceeds allocation limits.
 */
export function paddata(
  a: ArrayManipulationInput,
  m: number | readonly number[] | NumericTypedArray,
  options?: PaddataOptions
): ArrayManipulationOutput {
  const tensor = toFlatTensor('paddata', a);
  const opts = assertOptionalOptions('paddata', options);
  const side = parseSide('paddata', opts?.side);
  const mode = mapMatlabPattern('paddata', opts?.pattern);
  const fillValue = opts && 'fillValue' in opts ? opts.fillValue : 0;

  const { paddedShape, targets } = resolveMatlabTargets(
    'paddata',
    tensor.shape,
    m,
    opts?.dimension
  );
  const ndim = paddedShape.length;
  const widths = new Array<[number, number]>(ndim);
  for (let d = 0; d < ndim; d++) {
    const delta = Math.max(0, targets[d] - paddedShape[d]);
    if (side === 'trailing') {
      widths[d] = [0, delta];
    } else if (side === 'leading') {
      widths[d] = [delta, 0];
    } else {
      const before = Math.floor(delta / 2);
      widths[d] = [before, delta - before];
    }
  }

  const constPairs: [unknown, unknown][] = Array.from({ length: ndim }, () => [
    fillValue,
    fillValue,
  ]);
  const endPairs: [number, number][] = Array.from({ length: ndim }, () => [0, 0]);
  const statPairs: [number | undefined, number | undefined][] = Array.from({ length: ndim }, () => [
    undefined,
    undefined,
  ]);

  const out = padFlat(
    'paddata',
    { data: tensor.data, shape: paddedShape },
    widths,
    mode,
    constPairs,
    endPairs,
    statPairs,
    'even',
    undefined
  );
  return fromFlatTensor(out.data, out.shape);
}

/**
 * Trim an array down to target dimension length(s) `m`, matching MATLAB's
 * `trimdata(A, m, ...)`.
 *
 * Dimensions already of length `<= m` are left unchanged. Uses 0-based
 * `dimension` when `m` is scalar (defaulting to the first non-singleton axis).
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param m - Target extent (non-negative integer) or array of per-dimension target extents.
 * @param options - Optional `{ side, dimension }`.
 * @returns Trimmed nested array.
 * @throws TypeError if `a` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `a` is ragged, `m` is negative/empty, or options are invalid.
 */
export function trimdata(
  a: ArrayManipulationInput,
  m: number | readonly number[] | NumericTypedArray,
  options?: TrimdataOptions
): ArrayManipulationOutput {
  const tensor = toFlatTensor('trimdata', a);
  const opts = assertOptionalOptions('trimdata', options);
  const side = parseSide('trimdata', opts?.side);

  const { paddedShape, targets } = resolveMatlabTargets(
    'trimdata',
    tensor.shape,
    m,
    opts?.dimension
  );
  let cur: FlatTensor = { data: tensor.data, shape: paddedShape };
  for (let d = 0; d < paddedShape.length; d++) {
    const curLen = cur.shape[d];
    const targetLen = targets[d];
    if (curLen <= targetLen) continue;
    const excess = curLen - targetLen;
    let start: number;
    if (side === 'trailing') {
      start = 0;
    } else if (side === 'leading') {
      start = excess;
    } else {
      start = Math.floor(excess / 2);
    }
    cur = sliceAxisFlat(cur, d, start, start + targetLen);
  }
  return fromFlatTensor(cur.data, cur.shape);
}

/**
 * Resize an array using NumPy's cyclic-repeat `numpy.resize(a, new_shape)` by
 * default, or MATLAB's `Pattern`/`Side` padding and trimming when `options` are
 * provided.
 *
 * Leaves MathJS-compatible `resize` untouched.
 *
 * - Default (no `options`): flattens `a` in row-major order and cyclically
 *   repeats its elements to fill `newShape` (filling empty non-zero target
 *   shapes with `0`, matching `numpy.resize`).
 * - With `options` (`{ fillValue, pattern, side, dimension }`): grows axes via
 *   {@link paddata} and shrinks axes via {@link trimdata}.
 *
 * @param a - Input scalar, nested array, TypedArray, matrix, or tensor.
 * @param newShape - Non-negative integer or array of non-negative integers.
 * @param options - Optional MATLAB-style `{ fillValue, pattern, side, dimension }`.
 * @returns Resized nested array (or 0-D scalar when `newShape` is `[]` in NumPy mode).
 * @throws TypeError if `a` is `null`/`undefined` or arguments have invalid types.
 * @throws RangeError if `a` is ragged, `newShape` is invalid, options are invalid, or output exceeds allocation limits.
 */
export function resizeArray(
  a: ArrayManipulationInput,
  newShape: number | readonly number[] | NumericTypedArray,
  options?: ResizeArrayOptions
): ArrayManipulationOutput {
  if (options !== undefined) {
    const opts = assertOptionalOptions('resizeArray', options);
    const padded = paddata(a, newShape, {
      fillValue: opts && 'fillValue' in opts ? opts.fillValue : 0,
      pattern: opts?.pattern as PaddataPattern | undefined,
      side: opts?.side as PaddataSide | undefined,
      dimension: opts?.dimension as number | undefined,
    });
    return trimdata(padded, newShape, {
      side: opts?.side as PaddataSide | undefined,
      dimension: opts?.dimension as number | undefined,
    });
  }

  const tensor = toFlatTensor('resizeArray', a);
  const shape = parseShapeArg('resizeArray', newShape, 'newShape');
  assertAllocSize('resizeArray', shape);

  const total = shapeSize(shape);
  if (total === 0) {
    return fromFlatTensor([], shape);
  }
  const srcLen = tensor.data.length;
  const outData = new Array<unknown>(total);
  if (srcLen === 0) {
    outData.fill(0);
  } else {
    for (let i = 0; i < total; i++) {
      outData[i] = tensor.data[i % srcLen];
    }
  }
  return fromFlatTensor(outData, shape);
}

/** Return true if a leaf element is considered zero by `trimZeros` (`0`, `-0`, `false`, `0n`). */
function isZeroElement(value: unknown): boolean {
  return value === 0 || value === false || value === 0n;
}

/**
 * Trim leading and/or trailing all-zero entries/slices along the specified axis
 * or axes, matching `numpy.trim_zeros` 2.5.5 (1-D and N-D).
 *
 * `NaN` and non-zero values are preserved (never treated as zero).
 *
 * @param filt - Input 1-D or N-D array, TypedArray, matrix, or tensor.
 * @param trim - `'f'` (front), `'b'` (back), `'fb'` or `'bf'` (both, default `'fb'`, case-insensitive).
 * @param axis - Optional 0-based axis or array of distinct axes (`null`/`undefined` trims all axes).
 * @returns Trimmed nested array.
 * @throws TypeError if `filt` is `null`/`undefined` or `trim`/`axis` have invalid types.
 * @throws RangeError if `filt` is 0-D/ragged, `trim` is invalid, or `axis` is out of bounds/duplicated.
 */
export function trimZeros(
  filt: ArrayManipulationInput,
  trim: TrimZerosMode = 'fb',
  axis?: number | readonly number[] | NumericTypedArray | null
): ArrayManipulationOutput {
  if (typeof trim !== 'string') {
    throw new TypeError("trimZeros: trim must be one of 'f', 'b', 'fb', 'bf'");
  }
  const lower = trim.toLowerCase();
  if (lower !== 'f' && lower !== 'b' && lower !== 'fb' && lower !== 'bf') {
    throw new RangeError(`trimZeros: invalid trim '${trim}'; expected 'f', 'b', 'fb', or 'bf'`);
  }
  const trimFront = lower.includes('f');
  const trimBack = lower.includes('b');

  const tensor = toFlatTensor('trimZeros', filt);
  const ndim = tensor.shape.length;
  if (ndim === 0) {
    throw new RangeError('trimZeros: input must be at least 1-D');
  }

  let axes: number[];
  if (axis === undefined || axis === null) {
    axes = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) axes[d] = d;
  } else {
    axes = normalizeArrayAxisList('trimZeros', axis, ndim, false, 'axis');
  }

  // Find bounding box of non-zero elements across the target axes simultaneously
  // (matches NumPy 2.5.5 N-D trim_zeros).
  const total = tensor.data.length;
  const starts = new Array<number>(ndim).fill(0);
  const ends = tensor.shape.slice();

  if (total === 0) {
    for (let i = 0; i < axes.length; i++) {
      const ax = axes[i];
      starts[ax] = 0;
      ends[ax] = 0;
    }
  } else {
    const minCoord = new Array<number>(ndim).fill(Number.POSITIVE_INFINITY);
    const maxCoord = new Array<number>(ndim).fill(-1);
    let anyNonZero = false;
    const coords = new Array<number>(ndim).fill(0);

    for (let i = 0; i < total; i++) {
      if (!isZeroElement(tensor.data[i])) {
        anyNonZero = true;
        for (let d = 0; d < ndim; d++) {
          if (coords[d] < minCoord[d]) minCoord[d] = coords[d];
          if (coords[d] > maxCoord[d]) maxCoord[d] = coords[d];
        }
      }
      for (let d = ndim - 1; d >= 0; d--) {
        coords[d]++;
        if (coords[d] < tensor.shape[d]) break;
        coords[d] = 0;
      }
    }

    for (let i = 0; i < axes.length; i++) {
      const ax = axes[i];
      if (!anyNonZero) {
        starts[ax] = 0;
        ends[ax] = 0;
      } else {
        if (trimFront) starts[ax] = minCoord[ax];
        if (trimBack) ends[ax] = maxCoord[ax] + 1;
      }
    }
  }

  let cur: FlatTensor = tensor;
  for (let d = 0; d < ndim; d++) {
    if (starts[d] !== 0 || ends[d] !== cur.shape[d]) {
      cur = sliceAxisFlat(cur, d, starts[d], ends[d]);
    }
  }
  return fromFlatTensor(cur.data, cur.shape);
}
