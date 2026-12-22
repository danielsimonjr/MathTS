/**
 * Multi-dtype ndarray elementwise and indexing/shape kernels:
 * `clip`, `round`, `conj`, `choose`, `compress`, `put`, `ravel`, `repeat`,
 * `resize`, `squeeze`, `swapaxes`, `take`.
 *
 * Cycle-free: receives the `Tensor` constructor via {@link TypedKernelConstructor}.
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  allocTypedArray,
  copyStridedToContiguous,
  isBigIntDtype,
  isComplexDtype,
  isIntegerDtype,
  promoteManyDtypes,
  promoteTwoDtypes,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  writeLogicalElement,
  type NestedTensorValue,
  type TensorDtype,
  type TensorScalarInput,
  type TensorScalarValue,
} from '../../dtype-core.js';
import type { Index } from '../../named-index.js';
import type { TypedKernelConstructor, TypedOperand } from '../../kernel-types.js';
import {
  compareScalars,
  copyElementSameDtype,
  isScalarNaN,
  normalizeAxes,
  normalizeAxis,
  resolveIndex,
  roundBigIntDecimals,
  roundNumberDecimals,
  validateIndexMode,
  type IndexMode,
} from './helpers.js';

/** Options for indexing operations supporting out-of-bounds modes (`take`, `choose`). */
export interface IndexModeOptions {
  /** Out-of-bounds index handling: `'raise'` (default), `'wrap'`, or `'clip'`. */
  readonly mode?: IndexMode;
}

function isTypedOperandLike(v: unknown): v is TypedOperand {
  return (
    typeof v === 'object' &&
    v !== null &&
    'shape' in v &&
    'dtype' in v &&
    'rawData' in v &&
    'size' in v
  );
}

function isScalarLeaf(v: unknown): v is TensorScalarInput {
  return typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || isComplex(v);
}

function parseNestedArray(
  input: NestedTensorValue,
  opName: string
): { shape: number[]; leaves: TensorScalarValue[]; inferredDtype: TensorDtype } {
  if (isScalarLeaf(input)) {
    const dt: TensorDtype = isComplex(input)
      ? 'complex128'
      : typeof input === 'bigint'
        ? 'int64'
        : typeof input === 'boolean'
          ? 'bool'
          : 'float64';
    return { shape: [], leaves: [input], inferredDtype: dt };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${opName}: expected a scalar, nested array, or Tensor`);
  }
  const shape: number[] = [];
  let probe: unknown = input;
  while (Array.isArray(probe)) {
    shape.push(probe.length);
    if (probe.length === 0) break;
    probe = probe[0];
  }
  const leaves: TensorScalarValue[] = [];
  let hasComplex = false;
  let hasNumber = false;
  let hasBigInt = false;
  let hasBool = false;
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (!isScalarLeaf(node)) {
        throw new TypeError(`${opName}: jagged array or invalid element at depth ${depth}`);
      }
      if (isComplex(node)) hasComplex = true;
      else if (typeof node === 'bigint') hasBigInt = true;
      else if (typeof node === 'boolean') hasBool = true;
      else hasNumber = true;
      leaves.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError(`${opName}: jagged nested array at depth ${depth}`);
    }
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
  };
  walk(input, 0);
  const inferredDtype: TensorDtype = hasComplex
    ? 'complex128'
    : hasNumber
      ? 'float64'
      : hasBigInt
        ? 'int64'
        : hasBool
          ? 'bool'
          : 'float64';
  return { shape, leaves, inferredDtype };
}

function materializeBound<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  bound: TypedOperand | TensorScalarInput | null | undefined,
  baseDtype: TensorDtype
): { operand: TypedOperand; dtype: TensorDtype } | null {
  if (bound === null || bound === undefined) return null;
  if (isTypedOperandLike(bound)) {
    return { operand: bound, dtype: bound.dtype };
  }
  if (!isScalarLeaf(bound)) {
    throw new TypeError('clip: min/max bounds must be a scalar, Tensor, null, or undefined');
  }
  let targetDtype: TensorDtype = baseDtype;
  if (isComplex(bound)) {
    targetDtype = promoteTwoDtypes(baseDtype, 'complex128');
  } else if (
    typeof bound === 'number' &&
    !Number.isInteger(bound) &&
    (isIntegerDtype(baseDtype) || baseDtype === 'bool')
  ) {
    targetDtype = 'float64';
  } else if (baseDtype === 'bool' && typeof bound !== 'boolean') {
    targetDtype =
      typeof bound === 'bigint' ? 'int64' : Number.isInteger(bound) ? 'int64' : 'float64';
  }
  const buf = allocTypedArray(targetDtype, 1);
  writeLogicalElement(targetDtype, buf, 0, bound);
  const scalarTensor = new TensorCtor([], buf, undefined, { dtype: targetDtype });
  return { operand: scalarTensor, dtype: targetDtype };
}

function computeBroadcastEffStrides<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  srcShape: ReadonlyArray<number>,
  outRank: number
): number[] {
  const strides = TensorCtor.rowMajorStrides(srcShape);
  const offset = outRank - srcShape.length;
  const eff = new Array<number>(outRank).fill(0);
  for (let i = 0; i < outRank; i++) {
    const si = i - offset;
    if (si >= 0 && srcShape[si] !== 1) eff[i] = strides[si]!;
  }
  return eff;
}

/**
 * Clamp elements of `input` into `[min, max]` with NumPy broadcasting and
 * `NaN` propagation (`clip(x, min, max)` = `minimum(maximum(x, min), max)`).
 */
export function clipKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  min?: TypedOperand | TensorScalarInput | null,
  max?: TypedOperand | TensorScalarInput | null
): T {
  const lo = materializeBound(TensorCtor, min, input.dtype);
  const hi = materializeBound(TensorCtor, max, input.dtype);

  if (lo === null && hi === null) {
    const outBuf = copyStridedToContiguous(
      input.dtype,
      input.rawBuffer,
      input.shape,
      input.offset,
      input.strides
    );
    return new TensorCtor([...input.shape], outBuf, input.axisLabels, { dtype: input.dtype });
  }

  let outShape = [...input.shape];
  const dtypes: TensorDtype[] = [input.dtype];
  if (lo !== null) {
    outShape = TensorCtor.broadcastShape(outShape, lo.operand.shape);
    dtypes.push(lo.dtype);
  }
  if (hi !== null) {
    outShape = TensorCtor.broadcastShape(outShape, hi.operand.shape);
    dtypes.push(hi.dtype);
  }
  const outDtype = promoteManyDtypes(dtypes);
  const outRank = outShape.length;
  const outSize = TensorCtor.sizeOf(outShape);
  const outBuf = allocTypedArray(outDtype, outSize);

  const aRaw = input.rawData;
  const aEff = computeBroadcastEffStrides(TensorCtor, input.shape, outRank);
  const loRaw = lo !== null ? lo.operand.rawData : null;
  const loEff =
    lo !== null ? computeBroadcastEffStrides(TensorCtor, lo.operand.shape, outRank) : null;
  const hiRaw = hi !== null ? hi.operand.rawData : null;
  const hiEff =
    hi !== null ? computeBroadcastEffStrides(TensorCtor, hi.operand.shape, outRank) : null;

  const coords = new Array<number>(outRank).fill(0);
  for (let n = 0; n < outSize; n++) {
    let aFlat = 0;
    let loFlat = 0;
    let hiFlat = 0;
    for (let k = 0; k < outRank; k++) {
      const c = coords[k]!;
      aFlat += c * aEff[k]!;
      if (loEff !== null) loFlat += c * loEff[k]!;
      if (hiEff !== null) hiFlat += c * hiEff[k]!;
    }
    let cur = readLogicalElement(input.dtype, aRaw, aFlat);
    if (lo !== null && loRaw !== null && !isScalarNaN(cur)) {
      const lv = readLogicalElement(lo.operand.dtype, loRaw, loFlat);
      if (isScalarNaN(lv) || compareScalars(cur, lv) < 0) cur = lv;
    }
    if (hi !== null && hiRaw !== null && !isScalarNaN(cur)) {
      const hv = readLogicalElement(hi.operand.dtype, hiRaw, hiFlat);
      if (isScalarNaN(hv) || compareScalars(cur, hv) > 0) cur = hv;
    }
    writeLogicalElement(outDtype, outBuf, n, cur);
    for (let k = outRank - 1; k >= 0; k--) {
      if (++coords[k]! < outShape[k]!) break;
      coords[k] = 0;
    }
  }

  const keepLabels =
    outShape.length === input.shape.length && outShape.every((d, i) => d === input.shape[i])
      ? input.axisLabels
      : undefined;
  return new TensorCtor(outShape, outBuf, keepLabels, { dtype: outDtype });
}

/**
 * Element-wise rounding to `decimals` decimal places using IEEE-754
 * round-half-to-even (NumPy 2.5.5 `ndarray.round`).
 */
export function roundKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  decimals = 0
): T {
  if (typeof decimals !== 'number' || !Number.isInteger(decimals)) {
    throw new TypeError(`round: decimals must be an integer, got ${String(decimals)}`);
  }
  const srcDtype = input.dtype;
  const outDtype: TensorDtype = srcDtype === 'bool' ? 'float16' : srcDtype;
  const size = input.size;
  const srcRaw = input.rawData;
  const outBuf = allocTypedArray(outDtype, size);

  if (srcDtype === 'bool') {
    for (let i = 0; i < size; i++) {
      const v = scalarToBool(readLogicalElement('bool', srcRaw, i)) ? 1 : 0;
      writeLogicalElement('float16', outBuf, i, roundNumberDecimals(v, decimals));
    }
  } else if (isComplexDtype(srcDtype)) {
    for (let i = 0; i < size; i++) {
      const v = readLogicalElement(srcDtype, srcRaw, i);
      const re = isComplex(v) ? v.re : scalarToNumber(v);
      const im = isComplex(v) ? v.im : 0;
      writeLogicalElement(
        outDtype,
        outBuf,
        i,
        new Complex(roundNumberDecimals(re, decimals), roundNumberDecimals(im, decimals))
      );
    }
  } else if (isBigIntDtype(srcDtype)) {
    for (let i = 0; i < size; i++) {
      const v = readLogicalElement(srcDtype, srcRaw, i);
      const bi = typeof v === 'bigint' ? v : BigInt(Math.trunc(scalarToNumber(v)));
      writeLogicalElement(outDtype, outBuf, i, roundBigIntDecimals(bi, decimals));
    }
  } else if (isIntegerDtype(srcDtype)) {
    for (let i = 0; i < size; i++) {
      const v = scalarToNumber(readLogicalElement(srcDtype, srcRaw, i));
      const r = decimals >= 0 ? v : roundNumberDecimals(v, decimals);
      writeLogicalElement(outDtype, outBuf, i, r);
    }
  } else {
    for (let i = 0; i < size; i++) {
      const v = scalarToNumber(readLogicalElement(srcDtype, srcRaw, i));
      writeLogicalElement(outDtype, outBuf, i, roundNumberDecimals(v, decimals));
    }
  }

  return new TensorCtor([...input.shape], outBuf, input.axisLabels, { dtype: outDtype });
}

/**
 * Element-wise complex conjugate (NumPy `ndarray.conj` / `conjugate`).
 * Returns a clone for real, integer, and boolean dtypes.
 */
export function conjKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand
): T {
  const dtype = input.dtype;
  const size = input.size;
  if (!isComplexDtype(dtype)) {
    const copy = copyStridedToContiguous(
      dtype,
      input.rawBuffer,
      input.shape,
      input.offset,
      input.strides
    );
    return new TensorCtor([...input.shape], copy, input.axisLabels, { dtype });
  }
  const src = input.rawData as Float32Array | Float64Array;
  const out = dtype === 'complex64' ? new Float32Array(size * 2) : new Float64Array(size * 2);
  for (let i = 0; i < size; i++) {
    out[i * 2] = src[i * 2]!;
    out[i * 2 + 1] = -src[i * 2 + 1]!;
  }
  return new TensorCtor([...input.shape], out, input.axisLabels, { dtype });
}

/**
 * Construct a tensor from an index tensor `input` and a sequence of `choices`
 * (or a tensor whose leading axis indexes the choices), with NumPy broadcasting.
 */
export function chooseKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  choices: TypedOperand | ReadonlyArray<TypedOperand | NestedTensorValue>,
  opts?: IndexModeOptions
): T {
  const mode = validateIndexMode(opts?.mode ?? 'raise', 'choose');
  const choiceList: TypedOperand[] = [];
  if (isTypedOperandLike(choices)) {
    if (choices.shape.length === 0) {
      throw new RangeError('choose: choices tensor must have rank >= 1');
    }
    const nChoices = choices.shape[0]!;
    const subShape = choices.shape.slice(1);
    const subSize = TensorCtor.sizeOf(subShape);
    const srcRaw = choices.rawData;
    for (let c = 0; c < nChoices; c++) {
      const subBuf = allocTypedArray(choices.dtype, subSize);
      for (let i = 0; i < subSize; i++) {
        copyElementSameDtype(choices.dtype, srcRaw, c * subSize + i, subBuf, i);
      }
      choiceList.push(new TensorCtor(subShape, subBuf, undefined, { dtype: choices.dtype }));
    }
  } else if (Array.isArray(choices)) {
    for (const item of choices) {
      if (isTypedOperandLike(item)) {
        choiceList.push(item);
      } else {
        const parsed = parseNestedArray(item, 'choose');
        const buf = allocTypedArray(parsed.inferredDtype, parsed.leaves.length);
        for (let i = 0; i < parsed.leaves.length; i++) {
          writeLogicalElement(parsed.inferredDtype, buf, i, parsed.leaves[i]!);
        }
        choiceList.push(
          new TensorCtor(parsed.shape, buf, undefined, { dtype: parsed.inferredDtype })
        );
      }
    }
  } else {
    throw new TypeError('choose: choices must be an array of Tensors/arrays or a Tensor');
  }

  if (choiceList.length === 0) {
    throw new RangeError('choose: choices list cannot be empty');
  }

  let outShape = [...input.shape];
  for (const ch of choiceList) {
    outShape = TensorCtor.broadcastShape(outShape, ch.shape);
  }
  const outDtype = promoteManyDtypes(choiceList.map((c) => c.dtype));
  const outRank = outShape.length;
  const outSize = TensorCtor.sizeOf(outShape);
  const outBuf = allocTypedArray(outDtype, outSize);

  const idxRaw = input.rawData;
  const idxEff = computeBroadcastEffStrides(TensorCtor, input.shape, outRank);
  const chRaws = choiceList.map((c) => c.rawData);
  const chEffs = choiceList.map((c) => computeBroadcastEffStrides(TensorCtor, c.shape, outRank));
  const nChoices = choiceList.length;

  const coords = new Array<number>(outRank).fill(0);
  for (let n = 0; n < outSize; n++) {
    let idxFlat = 0;
    for (let k = 0; k < outRank; k++) idxFlat += coords[k]! * idxEff[k]!;
    const rawChoiceVal = readLogicalElement(input.dtype, idxRaw, idxFlat);
    const rawChoice =
      typeof rawChoiceVal === 'bigint' ? Number(rawChoiceVal) : scalarToNumber(rawChoiceVal);
    const chosen = resolveIndex(rawChoice, nChoices, mode, false, 'choose');
    let chFlat = 0;
    const eff = chEffs[chosen]!;
    for (let k = 0; k < outRank; k++) chFlat += coords[k]! * eff[k]!;
    const val = readLogicalElement(choiceList[chosen]!.dtype, chRaws[chosen]!, chFlat);
    writeLogicalElement(outDtype, outBuf, n, val);

    for (let k = outRank - 1; k >= 0; k--) {
      if (++coords[k]! < outShape[k]!) break;
      coords[k] = 0;
    }
  }

  return new TensorCtor(outShape, outBuf, undefined, { dtype: outDtype });
}

function parseCondition(condition: ReadonlyArray<boolean | number> | TypedOperand): boolean[] {
  if (isTypedOperandLike(condition)) {
    if (condition.shape.length !== 1) {
      throw new RangeError(`compress: condition must be 1-D, got shape [${condition.shape}]`);
    }
    const raw = condition.rawData;
    const out = new Array<boolean>(condition.size);
    for (let i = 0; i < condition.size; i++) {
      out[i] = scalarToBool(readLogicalElement(condition.dtype, raw, i));
    }
    return out;
  }
  if (!Array.isArray(condition)) {
    throw new TypeError('compress: condition must be a 1-D array or Tensor');
  }
  return condition.map((v) => {
    if (typeof v !== 'boolean' && typeof v !== 'number') {
      throw new TypeError(
        `compress: condition elements must be boolean or number, got ${typeof v}`
      );
    }
    return Boolean(v);
  });
}

/**
 * Return selected slices of `input` where `condition` is truthy along `axis`
 * (or flattened when `axis` is omitted), matching NumPy `ndarray.compress`.
 */
export function compressKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  condition: ReadonlyArray<boolean | number> | TypedOperand,
  axis?: number
): T {
  const cond = parseCondition(condition);
  const dtype = input.dtype;
  const srcRaw = input.rawData;

  if (axis === undefined) {
    const selected: number[] = [];
    for (let i = 0; i < cond.length; i++) {
      if (cond[i]) {
        if (i >= input.size) {
          throw new RangeError(
            `compress: index ${i} is out of bounds for flattened size ${input.size}`
          );
        }
        selected.push(i);
      }
    }
    const outBuf = allocTypedArray(dtype, selected.length);
    for (let i = 0; i < selected.length; i++) {
      copyElementSameDtype(dtype, srcRaw, selected[i]!, outBuf, i);
    }
    return new TensorCtor([selected.length], outBuf, undefined, { dtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'compress');
  const axisLen = input.shape[ax]!;
  const selected: number[] = [];
  for (let i = 0; i < cond.length; i++) {
    if (cond[i]) {
      if (i >= axisLen) {
        throw new RangeError(
          `compress: index ${i} is out of bounds for axis ${ax} with size ${axisLen}`
        );
      }
      selected.push(i);
    }
  }

  const outShape = [...input.shape];
  outShape[ax] = selected.length;
  const outSize = TensorCtor.sizeOf(outShape);
  const outBuf = allocTypedArray(dtype, outSize);

  if (outSize > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const inOuterStride = axisLen * innerSize;
    const outOuterStride = selected.length * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const inBase = o * inOuterStride;
      const outBase = o * outOuterStride;
      for (let si = 0; si < selected.length; si++) {
        const srcPos = inBase + selected[si]! * innerSize;
        const dstPos = outBase + si * innerSize;
        for (let inn = 0; inn < innerSize; inn++) {
          copyElementSameDtype(dtype, srcRaw, srcPos + inn, outBuf, dstPos + inn);
        }
      }
    }
  }

  return new TensorCtor(outShape, outBuf, undefined, { dtype });
}

function flattenIntegerIndices(
  indices: number | TypedOperand | NestedTensorValue,
  opName: string
): { shape: number[]; flat: number[] } {
  if (typeof indices === 'number') {
    if (!Number.isInteger(indices)) {
      throw new TypeError(`${opName}: index must be an integer, got ${indices}`);
    }
    return { shape: [], flat: [indices] };
  }
  if (isTypedOperandLike(indices)) {
    const raw = indices.rawData;
    const flat = new Array<number>(indices.size);
    for (let i = 0; i < indices.size; i++) {
      const v = readLogicalElement(indices.dtype, raw, i);
      const n = typeof v === 'bigint' ? Number(v) : scalarToNumber(v);
      if (!Number.isInteger(n)) {
        throw new TypeError(`${opName}: indices must be integers, got ${String(v)}`);
      }
      flat[i] = n;
    }
    return { shape: [...indices.shape], flat };
  }
  const parsed = parseNestedArray(indices, opName);
  const flat = parsed.leaves.map((v) => {
    const n = typeof v === 'bigint' ? Number(v) : scalarToNumber(v);
    if (!Number.isInteger(n)) {
      throw new TypeError(`${opName}: indices must be integers, got ${String(v)}`);
    }
    return n;
  });
  return { shape: parsed.shape, flat };
}

function flattenValues(
  values: TypedOperand | NestedTensorValue,
  opName: string
): TensorScalarValue[] {
  if (isTypedOperandLike(values)) {
    const raw = values.rawData;
    const out = new Array<TensorScalarValue>(values.size);
    for (let i = 0; i < values.size; i++) {
      out[i] = readLogicalElement(values.dtype, raw, i);
    }
    return out;
  }
  return parseNestedArray(values, opName).leaves;
}

/**
 * Mutate elements of `input` at flat C-order `indices` with `values` (cycling
 * `values` if shorter than `indices`), supporting strided views and `mode`.
 */
export function putKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: T,
  indices: number | TypedOperand | NestedTensorValue,
  values: TypedOperand | NestedTensorValue,
  mode: IndexMode = 'raise'
): T {
  const validMode = validateIndexMode(mode, 'put');
  const { flat: rawIndices } = flattenIntegerIndices(indices, 'put');
  if (rawIndices.length === 0) return input;
  const flatVals = flattenValues(values, 'put');
  if (flatVals.length === 0) {
    throw new RangeError('put: values cannot be empty when indices is non-empty');
  }

  const size = input.size;
  const resolved = rawIndices.map((idx) => resolveIndex(idx, size, validMode, true, 'put'));
  const dtype = input.dtype;
  const rawBuf = input.rawBuffer;

  if (input.isContiguous()) {
    for (let i = 0; i < resolved.length; i++) {
      writeLogicalElement(dtype, rawBuf, resolved[i]!, flatVals[i % flatVals.length]!);
    }
    return input;
  }

  const rank = input.shape.length;
  const rowStrides = TensorCtor.rowMajorStrides(input.shape);
  for (let i = 0; i < resolved.length; i++) {
    let rem = resolved[i]!;
    let bufOffset = input.offset;
    for (let k = 0; k < rank; k++) {
      const s = rowStrides[k]!;
      const c = Math.floor(rem / s);
      rem -= c * s;
      bufOffset += c * input.strides[k]!;
    }
    writeLogicalElement(dtype, rawBuf, bufOffset, flatVals[i % flatVals.length]!);
  }
  return input;
}

/**
 * Return a contiguous 1-D view when possible (zero-copy for contiguous tensors,
 * 0-D scalars, and 1-D views), or a C-contiguous copy for non-contiguous views.
 */
export function ravelKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand
): T {
  const dtype = input.dtype;
  if (input.isContiguous()) {
    return new TensorCtor([input.size], input.rawBuffer, undefined, { dtype });
  }
  if (input.shape.length === 0) {
    return new TensorCtor([1], input.rawBuffer, undefined, {
      offset: input.offset,
      strides: [1],
      dtype,
    });
  }
  if (input.shape.length === 1) {
    return new TensorCtor([input.shape[0]!], input.rawBuffer, undefined, {
      offset: input.offset,
      strides: [input.strides[0]!],
      dtype,
    });
  }
  const copied = copyStridedToContiguous(
    dtype,
    input.rawBuffer,
    input.shape,
    input.offset,
    input.strides
  );
  return new TensorCtor([input.size], copied, undefined, { dtype });
}

function normalizeRepeats(
  repeats: number | ReadonlyArray<number> | TypedOperand,
  targetLen: number
): number[] {
  let raw: number[];
  if (typeof repeats === 'number') {
    if (!Number.isInteger(repeats) || repeats < 0) {
      throw new RangeError(`repeat: repeats must be a non-negative integer, got ${repeats}`);
    }
    return new Array<number>(targetLen).fill(repeats);
  }
  if (isTypedOperandLike(repeats)) {
    if (repeats.shape.length > 1) {
      throw new RangeError(`repeat: repeats must be 0-D or 1-D, got shape [${repeats.shape}]`);
    }
    const buf = repeats.rawData;
    raw = new Array<number>(repeats.size);
    for (let i = 0; i < repeats.size; i++) {
      const v = readLogicalElement(repeats.dtype, buf, i);
      raw[i] = typeof v === 'bigint' ? Number(v) : scalarToNumber(v);
    }
  } else if (Array.isArray(repeats)) {
    raw = [...repeats];
  } else {
    throw new TypeError('repeat: repeats must be a non-negative integer, array, or 1-D Tensor');
  }
  for (const r of raw) {
    if (typeof r !== 'number' || !Number.isInteger(r) || r < 0) {
      throw new RangeError(`repeat: repeats must be non-negative integers, got ${String(r)}`);
    }
  }
  if (raw.length === 1) {
    return new Array<number>(targetLen).fill(raw[0]!);
  }
  if (raw.length !== targetLen) {
    throw new RangeError(
      `repeat: repeats length ${raw.length} does not match axis length ${targetLen}`
    );
  }
  return raw;
}

/**
 * Repeat elements of `input` along `axis` (or flattened 1-D when `axis` is
 * omitted), matching NumPy `ndarray.repeat`.
 */
export function repeatKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  repeats: number | ReadonlyArray<number> | TypedOperand,
  axis?: number
): T {
  const dtype = input.dtype;
  const srcRaw = input.rawData;

  if (axis === undefined) {
    const reps = normalizeRepeats(repeats, input.size);
    let total = 0;
    for (const r of reps) total += r;
    const outBuf = allocTypedArray(dtype, total);
    let dst = 0;
    for (let i = 0; i < input.size; i++) {
      const count = reps[i]!;
      for (let r = 0; r < count; r++) {
        copyElementSameDtype(dtype, srcRaw, i, outBuf, dst++);
      }
    }
    return new TensorCtor([total], outBuf, undefined, { dtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'repeat');
  const axisLen = input.shape[ax]!;
  const reps = normalizeRepeats(repeats, axisLen);
  let newAxisLen = 0;
  for (const r of reps) newAxisLen += r;

  const outShape = [...input.shape];
  outShape[ax] = newAxisLen;
  const outSize = TensorCtor.sizeOf(outShape);
  const outBuf = allocTypedArray(dtype, outSize);

  if (outSize > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const inOuterStride = axisLen * innerSize;
    const outOuterStride = newAxisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const inBase = o * inOuterStride;
      let dstPos = o * outOuterStride;
      for (let i = 0; i < axisLen; i++) {
        const srcPos = inBase + i * innerSize;
        const count = reps[i]!;
        for (let r = 0; r < count; r++) {
          for (let inn = 0; inn < innerSize; inn++) {
            copyElementSameDtype(dtype, srcRaw, srcPos + inn, outBuf, dstPos + inn);
          }
          dstPos += innerSize;
        }
      }
    }
  }

  return new TensorCtor(outShape, outBuf, undefined, { dtype });
}

/**
 * Return a new tensor with `newShape`, repeating elements cyclically if larger
 * than `input.size` (or filling zeros if `input.size === 0`), matching `np.resize`.
 */
export function resizeKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  newShape: ReadonlyArray<number>
): T {
  if (!Array.isArray(newShape)) {
    throw new TypeError('resize: newShape must be an array of non-negative integers');
  }
  const shapeCopy: number[] = [];
  for (const d of newShape) {
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
      throw new RangeError(
        `resize: shape dimensions must be non-negative integers, got ${String(d)}`
      );
    }
    shapeCopy.push(d);
  }
  const dtype = input.dtype;
  const outSize = TensorCtor.sizeOf(shapeCopy);
  const outBuf = allocTypedArray(dtype, outSize);
  const inSize = input.size;
  if (outSize > 0 && inSize > 0) {
    const srcRaw = input.rawData;
    for (let i = 0; i < outSize; i++) {
      copyElementSameDtype(dtype, srcRaw, i % inSize, outBuf, i);
    }
  }
  return new TensorCtor(shapeCopy, outBuf, undefined, { dtype });
}

/**
 * Remove length-1 axes from `input` (zero-copy strided view).
 * When `axis` is given, throws `RangeError` if any selected axis has length `!== 1`.
 */
export function squeezeKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number | ReadonlyArray<number>
): T {
  const rank = input.shape.length;
  const dropSet = new Set<number>();

  if (axis === undefined) {
    for (let k = 0; k < rank; k++) {
      if (input.shape[k] === 1) dropSet.add(k);
    }
  } else {
    const axes = normalizeAxes(axis, rank, 'squeeze');
    for (const ax of axes) {
      if (input.shape[ax] !== 1) {
        throw new RangeError(
          `squeeze: cannot select an axis to squeeze out which has size ${input.shape[ax]} (not equal to 1)`
        );
      }
      dropSet.add(ax);
    }
  }

  const outShape: number[] = [];
  const outStrides: number[] = [];
  const outLabels: Index[] = [];
  for (let k = 0; k < rank; k++) {
    if (!dropSet.has(k)) {
      outShape.push(input.shape[k]!);
      outStrides.push(input.strides[k]!);
      if (input.axisLabels !== undefined) outLabels.push(input.axisLabels[k]!);
    }
  }

  return new TensorCtor(
    outShape,
    input.rawBuffer,
    input.axisLabels !== undefined ? outLabels : undefined,
    {
      offset: input.offset,
      strides: outStrides,
      dtype: input.dtype,
    }
  );
}

/**
 * Interchange two axes of `input` as a zero-copy strided view (NumPy `swapaxes`).
 */
export function swapaxesKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis1: number,
  axis2: number
): T {
  const rank = input.shape.length;
  const a1 = normalizeAxis(axis1, rank, 'swapaxes');
  const a2 = normalizeAxis(axis2, rank, 'swapaxes');
  const outShape = [...input.shape];
  const outStrides = [...input.strides];
  const tmpDim = outShape[a1]!;
  outShape[a1] = outShape[a2]!;
  outShape[a2] = tmpDim;
  const tmpStride = outStrides[a1]!;
  outStrides[a1] = outStrides[a2]!;
  outStrides[a2] = tmpStride;

  let outLabels: Index[] | undefined;
  if (input.axisLabels !== undefined) {
    outLabels = [...input.axisLabels];
    const tmpLbl = outLabels[a1]!;
    outLabels[a1] = outLabels[a2]!;
    outLabels[a2] = tmpLbl;
  }

  return new TensorCtor(outShape, input.rawBuffer, outLabels, {
    offset: input.offset,
    strides: outStrides,
    dtype: input.dtype,
  });
}

/**
 * Take elements from `input` along `axis` (or flattened when `axis` is omitted),
 * supporting arbitrary-rank `indices` and NumPy `mode` (`'raise' | 'wrap' | 'clip'`).
 */
export function takeKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  indices: number | TypedOperand | NestedTensorValue,
  axis?: number,
  opts?: IndexModeOptions
): T {
  const mode = validateIndexMode(opts?.mode ?? 'raise', 'take');
  const { shape: idxShape, flat: rawFlat } = flattenIntegerIndices(indices, 'take');
  const dtype = input.dtype;
  const srcRaw = input.rawData;

  if (axis === undefined) {
    const dim = input.size;
    const outBuf = allocTypedArray(dtype, rawFlat.length);
    for (let i = 0; i < rawFlat.length; i++) {
      const norm = resolveIndex(rawFlat[i]!, dim, mode, true, 'take');
      copyElementSameDtype(dtype, srcRaw, norm, outBuf, i);
    }
    return new TensorCtor(idxShape, outBuf, undefined, { dtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, 'take');
  const axisLen = input.shape[ax]!;
  const resolved = rawFlat.map((idx) => resolveIndex(idx, axisLen, mode, true, 'take'));

  const outShape = [...input.shape.slice(0, ax), ...idxShape, ...input.shape.slice(ax + 1)];
  const outSize = TensorCtor.sizeOf(outShape);
  const outBuf = allocTypedArray(dtype, outSize);

  if (outSize > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const inOuterStride = axisLen * innerSize;
    const outOuterStride = resolved.length * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const inBase = o * inOuterStride;
      const outBase = o * outOuterStride;
      for (let ri = 0; ri < resolved.length; ri++) {
        const srcPos = inBase + resolved[ri]! * innerSize;
        const dstPos = outBase + ri * innerSize;
        for (let inn = 0; inn < innerSize; inn++) {
          copyElementSameDtype(dtype, srcRaw, srcPos + inn, outBuf, dstPos + inn);
        }
      }
    }
  }

  return new TensorCtor(outShape, outBuf, undefined, { dtype });
}
