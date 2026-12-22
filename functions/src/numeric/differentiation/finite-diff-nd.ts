/**
 * N-dimensional discrete differences (`differencesND`, wired into `differences`) and
 * flattened consecutive differences (`ediff1d`), matching `numpy.diff` and `numpy.ediff1d`.
 *
 * @packageDocumentation
 */

import {
  assertAllowedKeys,
  axisStrides,
  fromFlatND,
  isNDArrayLike,
  isPlainRecord,
  mapAlongAxis,
  normalizeAxis,
  toFlatND,
  type FlatNDArray,
  type NDNumericArray,
  type NDNumericInput,
} from './nd-array-utils.js';

/** Options for N-D {@link differences} mirroring `numpy.diff(a, n=1, axis=-1, prepend=, append=)`. */
export interface DifferencesOptions {
  /** Number of times values are differenced (non-negative integer, default `1`). */
  n?: number;
  /** Axis along which differences are taken (supports negative indexing; default `-1`). */
  axis?: number;
  /** Scalar or array prepended along `axis` prior to taking differences. */
  prepend?: number | NDNumericInput;
  /** Scalar or array appended along `axis` prior to taking differences. */
  append?: number | NDNumericInput;
}

/** Options for {@link ediff1d} mirroring `numpy.ediff1d(ary, to_end=None, to_begin=None)`. */
export interface Ediff1dOptions {
  /** Scalar or array appended to the returned differences. */
  toEnd?: number | NDNumericInput;
  /** Scalar or array prepended to the returned differences. */
  toBegin?: number | NDNumericInput;
}

const DIFFERENCES_KEYS: ReadonlySet<string> = new Set(['n', 'axis', 'prepend', 'append']);
const EDIFF1D_KEYS: ReadonlySet<string> = new Set(['toEnd', 'toBegin']);

/** Convert a scalar or matching-shape pad argument into a FlatNDArray aligned with `targetShape` along `axis`. */
function coercePadAlongAxis(
  fnName: string,
  label: string,
  pad: number | NDNumericInput,
  targetShape: readonly number[],
  axis: number
): FlatNDArray {
  if (typeof pad === 'number') {
    const padShape = targetShape.slice();
    padShape[axis] = 1;
    let total = 1;
    for (let d = 0; d < padShape.length; d++) total *= padShape[d];
    const data = new Float64Array(total);
    data.fill(pad);
    return { data, shape: padShape };
  }
  if (!isNDArrayLike(pad)) {
    throw new TypeError(`${fnName}: ${label} must be a number or numeric array`);
  }
  const flat = toFlatND(fnName, pad);
  if (flat.shape.length !== targetShape.length) {
    throw new RangeError(
      `${fnName}: ${label} must have the same number of dimensions (${targetShape.length}) as input`
    );
  }
  for (let d = 0; d < targetShape.length; d++) {
    if (d !== axis && flat.shape[d] !== targetShape[d]) {
      throw new RangeError(
        `${fnName}: ${label} shape mismatch along dimension ${d} (expected ${targetShape[d]}, got ${flat.shape[d]})`
      );
    }
  }
  return flat;
}

/** Concatenate `[pre?, main, post?]` along `axis`. */
function concatAlongAxis(parts: readonly FlatNDArray[], axis: number): FlatNDArray {
  if (parts.length === 1) return parts[0];
  const baseShape = parts[0].shape;
  const outShape = baseShape.slice();
  let totalAxisLen = 0;
  for (const p of parts) totalAxisLen += p.shape[axis];
  outShape[axis] = totalAxisLen;

  const { outer, inner } = axisStrides(baseShape, axis);
  const outData = new Float64Array(outer * totalAxisLen * inner);
  for (let o = 0; o < outer; o++) {
    let axisOffset = 0;
    for (const p of parts) {
      const pLen = p.shape[axis];
      const srcBase = o * pLen * inner;
      const dstBase = (o * totalAxisLen + axisOffset) * inner;
      const blockLen = pLen * inner;
      for (let i = 0; i < blockLen; i++) {
        outData[dstBase + i] = p.data[srcBase + i];
      }
      axisOffset += pLen;
    }
  }
  return { data: outData, shape: outShape };
}

/**
 * Compute N-D discrete differences along `axis` with optional `n`, `prepend`, and `append`.
 *
 * @param input - Input 1-D or N-D numeric array, TypedArray, or Matrix
 * @param orderOrOpts - Difference order `n` (default `1`) or {@link DifferencesOptions}
 * @param axisArg - Optional axis when `n` is passed positionally
 * @returns N-D array of discrete differences
 */
export function differencesND(
  input: NDNumericInput,
  orderOrOpts?: number | DifferencesOptions,
  axisArg?: number
): NDNumericArray {
  const flat = toFlatND('differences', input);
  let n = 1;
  let rawAxis = -1;
  let prepend: number | NDNumericInput | undefined;
  let append: number | NDNumericInput | undefined;

  if (orderOrOpts !== undefined) {
    if (typeof orderOrOpts === 'number') {
      n = orderOrOpts;
    } else if (isPlainRecord(orderOrOpts)) {
      assertAllowedKeys('differences', orderOrOpts, DIFFERENCES_KEYS);
      if (orderOrOpts.n !== undefined) {
        if (typeof orderOrOpts.n !== 'number') {
          throw new TypeError('differences: n must be a non-negative integer');
        }
        n = orderOrOpts.n;
      }
      if (orderOrOpts.axis !== undefined) {
        if (typeof orderOrOpts.axis !== 'number') {
          throw new TypeError('differences: axis must be an integer');
        }
        rawAxis = orderOrOpts.axis;
      }
      if (orderOrOpts.prepend !== undefined) {
        if (typeof orderOrOpts.prepend !== 'number' && !isNDArrayLike(orderOrOpts.prepend)) {
          throw new TypeError('differences: prepend must be a number or numeric array');
        }
        prepend = orderOrOpts.prepend;
      }
      if (orderOrOpts.append !== undefined) {
        if (typeof orderOrOpts.append !== 'number' && !isNDArrayLike(orderOrOpts.append)) {
          throw new TypeError('differences: append must be a number or numeric array');
        }
        append = orderOrOpts.append;
      }
    } else {
      throw new TypeError('differences: second argument must be an order number or options object');
    }
  }

  if (axisArg !== undefined) {
    if (typeof axisArg !== 'number') {
      throw new TypeError('differences: axis must be an integer');
    }
    rawAxis = axisArg;
  }

  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('Difference order must be a non-negative integer');
  }
  const axis = normalizeAxis('differences', rawAxis, flat.shape.length);

  // Matches NumPy: n === 0 returns a copy of the input without applying prepend/append.
  if (n === 0) {
    return fromFlatND(flat.data, flat.shape);
  }

  const parts: FlatNDArray[] = [];
  if (prepend !== undefined) {
    parts.push(coercePadAlongAxis('differences', 'prepend', prepend, flat.shape, axis));
  }
  parts.push(flat);
  if (append !== undefined) {
    parts.push(coercePadAlongAxis('differences', 'append', append, flat.shape, axis));
  }

  let current = concatAlongAxis(parts, axis);
  const startLen = current.shape[axis];
  const finalLen = Math.max(0, startLen - n);

  if (finalLen === 0) {
    const emptyShape = current.shape.slice();
    emptyShape[axis] = 0;
    return fromFlatND(new Float64Array(0), emptyShape);
  }

  const mapped = mapAlongAxis(current.data, current.shape, axis, finalLen, (lane, out) => {
    let work = lane;
    let curLen = lane.length;
    for (let k = 0; k < n; k++) {
      const nextLen = curLen - 1;
      const next = k === n - 1 ? out : new Float64Array(nextLen);
      for (let i = 0; i < nextLen; i++) {
        next[i] = work[i + 1] - work[i];
      }
      work = next;
      curLen = nextLen;
    }
  });
  return fromFlatND(mapped.data, mapped.shape);
}

/** Flatten a scalar or N-D numeric input into a 1-D number array. */
function flattenPad1D(fnName: string, label: string, v: number | NDNumericInput): number[] {
  if (typeof v === 'number') return [v];
  if (isNDArrayLike(v)) {
    const flat = toFlatND(fnName, v);
    return Array.from(flat.data);
  }
  throw new TypeError(`${fnName}: ${label} must be a number or numeric array`);
}

/**
 * Differences between consecutive elements of a flattened 1-D array, optionally prepending
 * `toBegin` and appending `toEnd`, mirroring `numpy.ediff1d(ary, to_end=None, to_begin=None)`.
 *
 * Accepts either NumPy's positional form `ediff1d(ary, toEnd?, toBegin?)` or an options
 * object `ediff1d(ary, { toEnd?, toBegin? })`.
 *
 * @param ary - Input 1-D or N-D numeric array, TypedArray, or Matrix (flattened row-major)
 * @param toEndOrOpts - Optional `toEnd` scalar/array, or `{ toEnd?, toBegin? }` options object
 * @param toBeginArg - Optional `toBegin` scalar/array when `toEnd` is passed positionally
 * @returns 1-D array of consecutive differences with optional prefix and suffix
 * @throws TypeError on invalid argument types or unknown option keys
 *
 * @example
 * ediff1d([1, 2, 4, 7, 0])                                  // => [1, 2, 3, -7]
 * ediff1d([[1, 2], [4, 7]], { toBegin: -9, toEnd: [99] })   // => [-9, 1, 2, 3, 99]
 */
export function ediff1d(
  ary: NDNumericInput,
  toEndOrOpts?: number | NDNumericInput | Ediff1dOptions | null,
  toBeginArg?: number | NDNumericInput | null
): number[] {
  const flat = toFlatND('ediff1d', ary);
  let toEnd: number | NDNumericInput | undefined;
  let toBegin: number | NDNumericInput | undefined;

  if (toEndOrOpts !== undefined && toEndOrOpts !== null) {
    if (isPlainRecord(toEndOrOpts)) {
      assertAllowedKeys('ediff1d', toEndOrOpts, EDIFF1D_KEYS);
      if (toEndOrOpts.toEnd !== undefined && toEndOrOpts.toEnd !== null) {
        toEnd = toEndOrOpts.toEnd as number | NDNumericInput;
      }
      if (toEndOrOpts.toBegin !== undefined && toEndOrOpts.toBegin !== null) {
        toBegin = toEndOrOpts.toBegin as number | NDNumericInput;
      }
    } else if (typeof toEndOrOpts === 'number' || isNDArrayLike(toEndOrOpts)) {
      toEnd = toEndOrOpts;
    } else {
      throw new TypeError('ediff1d: second argument must be a number, array, or options object');
    }
  }

  if (toBeginArg !== undefined && toBeginArg !== null) {
    if (typeof toBeginArg === 'number' || isNDArrayLike(toBeginArg)) {
      toBegin = toBeginArg;
    } else {
      throw new TypeError('ediff1d: toBegin must be a number or numeric array');
    }
  }

  const beginVals = toBegin !== undefined ? flattenPad1D('ediff1d', 'toBegin', toBegin) : [];
  const endVals = toEnd !== undefined ? flattenPad1D('ediff1d', 'toEnd', toEnd) : [];
  const n = flat.data.length;
  const diffLen = Math.max(0, n - 1);
  const out = new Array<number>(beginVals.length + diffLen + endVals.length);

  let pos = 0;
  for (let i = 0; i < beginVals.length; i++) out[pos++] = beginVals[i];
  for (let i = 0; i < diffLen; i++) out[pos++] = flat.data[i + 1] - flat.data[i];
  for (let i = 0; i < endVals.length; i++) out[pos++] = endVals[i];
  return out;
}
