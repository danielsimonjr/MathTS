/**
 * Multi-dtype ndarray reduction and cumulative kernels:
 * `all`, `any`, `argmax`, `argmin`, `var`, `std`, `cumsum`, `cumprod`.
 *
 * Cycle-free: receives the `Tensor` constructor via {@link TypedKernelConstructor}.
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  allocTypedArray,
  isBigIntDtype,
  isComplexDtype,
  isRealFloatDtype,
  normalizeDtype,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  writeLogicalElement,
  type TensorDtype,
  type TensorDtypeInput,
  type TensorScalarValue,
} from '../../dtype-core.js';
import type { Index } from '../../named-index.js';
import type { TypedKernelConstructor, TypedOperand } from '../../kernel-types.js';
import { compareScalars, isScalarNaN, normalizeAxes, normalizeAxis } from './helpers.js';

/** Options for boolean & index reductions (`all`, `any`, `argmax`, `argmin`). */
export interface AxisReductionOptions {
  /** Preserve reduced axes as length-1 dimensions (NumPy `keepdims`). */
  readonly keepDims?: boolean;
}

/** Options for statistical dispersion reductions (`Tensor.var`, `Tensor.std`). */
export interface VarianceOptions {
  /** Delta degrees of freedom; divisor is `N - ddof` (default `0`, matching NumPy). */
  readonly ddof?: number;
  /** Preserve reduced axes as length-1 dimensions (NumPy `keepdims`). */
  readonly keepDims?: boolean;
}

/** Options for cumulative operations (`Tensor.cumsum`, `Tensor.cumprod`). */
export interface CumulativeOptions {
  /** Override output dtype (defaults to NumPy accumulation dtype). */
  readonly dtype?: TensorDtypeInput;
}

function buildReducedShapeAndLabels(
  input: TypedOperand,
  axes: ReadonlyArray<number>,
  keepDims: boolean
): { outShape: number[]; axisSet: Set<number>; outLabels: ReadonlyArray<Index> | undefined } {
  const rank = input.shape.length;
  const axisSet = new Set(axes);
  const outShape: number[] = [];
  for (let k = 0; k < rank; k++) {
    if (axisSet.has(k)) {
      if (keepDims) outShape.push(1);
    } else {
      outShape.push(input.shape[k]!);
    }
  }
  let outLabels: ReadonlyArray<Index> | undefined;
  if (!keepDims && input.axisLabels !== undefined) {
    const surviving: Index[] = [];
    for (let k = 0; k < rank; k++) {
      if (!axisSet.has(k)) surviving.push(input.axisLabels[k]!);
    }
    if (surviving.length === outShape.length) {
      outLabels = surviving;
    }
  }
  return { outShape, axisSet, outLabels };
}

function buildOutputContrib<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  rank: number,
  axisSet: Set<number>,
  outShape: ReadonlyArray<number>,
  keepDims: boolean
): number[] {
  const outStrides = TensorCtor.rowMajorStrides(outShape.length > 0 ? outShape : [1]);
  const contrib = new Array<number>(rank).fill(0);
  let outDim = 0;
  for (let k = 0; k < rank; k++) {
    if (axisSet.has(k)) {
      if (keepDims) outDim++;
    } else {
      contrib[k] = outStrides[outDim]!;
      outDim++;
    }
  }
  return contrib;
}

function boolReduceKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis: number | ReadonlyArray<number> | undefined,
  opts: AxisReductionOptions | undefined,
  isAll: boolean
): T {
  const opName = isAll ? 'all' : 'any';
  const rank = input.shape.length;
  const axes = normalizeAxes(axis, rank, opName);
  const keepDims = opts?.keepDims ?? false;
  const { outShape, axisSet, outLabels } = buildReducedShapeAndLabels(input, axes, keepDims);
  const outSize = TensorCtor.sizeOf(outShape);
  const out = new Uint8Array(outSize);
  if (isAll) out.fill(1);

  const inSize = input.size;
  if (inSize > 0 && outSize > 0) {
    const raw = input.rawData;
    const dtype = input.dtype;
    const contrib = buildOutputContrib(TensorCtor, rank, axisSet, outShape, keepDims);
    const coords = new Array<number>(rank).fill(0);
    let outFlat = 0;
    for (let n = 0; n < inSize; n++) {
      const truthy = scalarToBool(readLogicalElement(dtype, raw, n));
      if (isAll) {
        if (!truthy) out[outFlat] = 0;
      } else if (truthy) {
        out[outFlat] = 1;
      }
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < input.shape[k]!) {
          outFlat += contrib[k]!;
          break;
        }
        outFlat -= contrib[k]! * (input.shape[k]! - 1);
        coords[k] = 0;
      }
    }
  }

  return new TensorCtor(outShape, out, outLabels, { dtype: 'bool' });
}

/** Test whether all elements along `axis` (or all axes) evaluate to truthy (`'bool'` Tensor). */
export function allKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number | ReadonlyArray<number>,
  opts?: AxisReductionOptions
): T {
  return boolReduceKernel(TensorCtor, input, axis, opts, true);
}

/** Test whether any element along `axis` (or all axes) evaluates to truthy (`'bool'` Tensor). */
export function anyKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number | ReadonlyArray<number>,
  opts?: AxisReductionOptions
): T {
  return boolReduceKernel(TensorCtor, input, axis, opts, false);
}

function argExtremumKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis: number | undefined,
  opts: AxisReductionOptions | undefined,
  isMax: boolean
): T {
  const opName = isMax ? 'argmax' : 'argmin';
  const keepDims = opts?.keepDims ?? false;
  const rank = input.shape.length;
  const dtype = input.dtype;
  const raw = input.rawData;

  if (axis === undefined) {
    const size = input.size;
    if (size === 0) {
      throw new RangeError(`${opName}: attempt to get ${opName} of an empty sequence`);
    }
    let bestIdx = 0;
    let bestVal = readLogicalElement(dtype, raw, 0);
    if (!isScalarNaN(bestVal)) {
      for (let i = 1; i < size; i++) {
        const v = readLogicalElement(dtype, raw, i);
        if (isScalarNaN(v)) {
          bestIdx = i;
          break;
        }
        const cmp = compareScalars(v, bestVal);
        if (isMax ? cmp > 0 : cmp < 0) {
          bestIdx = i;
          bestVal = v;
        }
      }
    }
    const outShape = keepDims ? new Array<number>(rank).fill(1) : [];
    const out = new Int32Array([bestIdx]);
    return new TensorCtor(outShape, out, undefined, { dtype: 'int32' });
  }

  const ax = normalizeAxis(axis, rank, opName);
  const axisLen = input.shape[ax]!;
  if (axisLen === 0) {
    throw new RangeError(`${opName}: attempt to get ${opName} of an empty sequence`);
  }

  const { outShape, outLabels } = buildReducedShapeAndLabels(input, [ax], keepDims);
  const outSize = TensorCtor.sizeOf(outShape);
  const out = new Int32Array(outSize);

  if (outSize > 0) {
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;

    const outerStride = axisLen * innerSize;
    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      const outBase = o * innerSize;
      for (let inn = 0; inn < innerSize; inn++) {
        let bestIdx = 0;
        let bestVal = readLogicalElement(dtype, raw, oBase + inn);
        if (!isScalarNaN(bestVal)) {
          for (let i = 1; i < axisLen; i++) {
            const v = readLogicalElement(dtype, raw, oBase + i * innerSize + inn);
            if (isScalarNaN(v)) {
              bestIdx = i;
              break;
            }
            const cmp = compareScalars(v, bestVal);
            if (isMax ? cmp > 0 : cmp < 0) {
              bestIdx = i;
              bestVal = v;
            }
          }
        }
        out[outBase + inn] = bestIdx;
      }
    }
  }

  return new TensorCtor(outShape, out, outLabels, { dtype: 'int32' });
}

/** Return indices of maximum values along `axis` (or flattened) as an `'int32'` Tensor. */
export function argmaxKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number,
  opts?: AxisReductionOptions
): T {
  return argExtremumKernel(TensorCtor, input, axis, opts, true);
}

/** Return indices of minimum values along `axis` (or flattened) as an `'int32'` Tensor. */
export function argminKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number,
  opts?: AxisReductionOptions
): T {
  return argExtremumKernel(TensorCtor, input, axis, opts, false);
}

function varianceOutputDtype(dtype: TensorDtype): 'float16' | 'float32' | 'float64' {
  if (dtype === 'float16' || dtype === 'float32' || dtype === 'float64') return dtype;
  if (dtype === 'complex64') return 'float32';
  return 'float64';
}

/**
 * Two-pass variance along `axis` (or all axes) with `ddof` (default 0) and `keepDims`.
 * Complex tensors return real variance `mean(|x - mean(x)|^2)` in matching real precision.
 */
export function varKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number | ReadonlyArray<number>,
  opts?: VarianceOptions
): T {
  const ddof = opts?.ddof ?? 0;
  if (typeof ddof !== 'number' || !Number.isFinite(ddof) || ddof < 0) {
    throw new RangeError(`var: ddof must be a finite non-negative number, got ${String(ddof)}`);
  }
  const rank = input.shape.length;
  const axes = normalizeAxes(axis, rank, 'var');
  const keepDims = opts?.keepDims ?? false;
  const { outShape, axisSet, outLabels } = buildReducedShapeAndLabels(input, axes, keepDims);
  const outSize = TensorCtor.sizeOf(outShape);
  const reduceCount = axes.reduce((p, ax) => p * input.shape[ax]!, 1);
  const outDtype = varianceOutputDtype(input.dtype);
  const outBuf = allocTypedArray(outDtype, outSize);

  if (outSize === 0) {
    return new TensorCtor(outShape, outBuf, outLabels, { dtype: outDtype });
  }
  const denom = reduceCount - ddof;
  if (reduceCount === 0 || denom <= 0) {
    for (let i = 0; i < outSize; i++) writeLogicalElement(outDtype, outBuf, i, NaN);
    return new TensorCtor(outShape, outBuf, outLabels, { dtype: outDtype });
  }

  const contrib = buildOutputContrib(TensorCtor, rank, axisSet, outShape, keepDims);
  const raw = input.rawData;
  const inSize = input.size;
  const dtype = input.dtype;

  if (isComplexDtype(dtype)) {
    const sumRe = new Float64Array(outSize);
    const sumIm = new Float64Array(outSize);
    const coords = new Array<number>(rank).fill(0);
    let outFlat = 0;
    for (let n = 0; n < inSize; n++) {
      const v = readLogicalElement(dtype, raw, n);
      const re = isComplex(v) ? v.re : scalarToNumber(v);
      const im = isComplex(v) ? v.im : 0;
      sumRe[outFlat] = sumRe[outFlat]! + re;
      sumIm[outFlat] = sumIm[outFlat]! + im;
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < input.shape[k]!) {
          outFlat += contrib[k]!;
          break;
        }
        outFlat -= contrib[k]! * (input.shape[k]! - 1);
        coords[k] = 0;
      }
    }
    const meanRe = new Float64Array(outSize);
    const meanIm = new Float64Array(outSize);
    for (let i = 0; i < outSize; i++) {
      meanRe[i] = sumRe[i]! / reduceCount;
      meanIm[i] = sumIm[i]! / reduceCount;
    }

    const sqDiff = new Float64Array(outSize);
    coords.fill(0);
    outFlat = 0;
    for (let n = 0; n < inSize; n++) {
      const v = readLogicalElement(dtype, raw, n);
      const dr = (isComplex(v) ? v.re : scalarToNumber(v)) - meanRe[outFlat]!;
      const di = (isComplex(v) ? v.im : 0) - meanIm[outFlat]!;
      sqDiff[outFlat] = sqDiff[outFlat]! + dr * dr + di * di;
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < input.shape[k]!) {
          outFlat += contrib[k]!;
          break;
        }
        outFlat -= contrib[k]! * (input.shape[k]! - 1);
        coords[k] = 0;
      }
    }
    for (let i = 0; i < outSize; i++) {
      writeLogicalElement(outDtype, outBuf, i, sqDiff[i]! / denom);
    }
    return new TensorCtor(outShape, outBuf, outLabels, { dtype: outDtype });
  }

  const sums = new Float64Array(outSize);
  const coords = new Array<number>(rank).fill(0);
  let outFlat = 0;
  for (let n = 0; n < inSize; n++) {
    sums[outFlat] = sums[outFlat]! + scalarToNumber(readLogicalElement(dtype, raw, n));
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < input.shape[k]!) {
        outFlat += contrib[k]!;
        break;
      }
      outFlat -= contrib[k]! * (input.shape[k]! - 1);
      coords[k] = 0;
    }
  }
  const means = new Float64Array(outSize);
  for (let i = 0; i < outSize; i++) {
    means[i] = sums[i]! / reduceCount;
  }

  const sqDiff = new Float64Array(outSize);
  coords.fill(0);
  outFlat = 0;
  for (let n = 0; n < inSize; n++) {
    const d = scalarToNumber(readLogicalElement(dtype, raw, n)) - means[outFlat]!;
    sqDiff[outFlat] = sqDiff[outFlat]! + d * d;
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < input.shape[k]!) {
        outFlat += contrib[k]!;
        break;
      }
      outFlat -= contrib[k]! * (input.shape[k]! - 1);
      coords[k] = 0;
    }
  }
  for (let i = 0; i < outSize; i++) {
    writeLogicalElement(outDtype, outBuf, i, sqDiff[i]! / denom);
  }
  return new TensorCtor(outShape, outBuf, outLabels, { dtype: outDtype });
}

/** Standard deviation along `axis` (square root of {@link varKernel}). */
export function stdKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number | ReadonlyArray<number>,
  opts?: VarianceOptions
): T {
  const v = varKernel(TensorCtor, input, axis, opts);
  const outDtype = v.dtype;
  const size = v.size;
  const src = v.rawData;
  const outBuf = allocTypedArray(outDtype, size);
  for (let i = 0; i < size; i++) {
    const x = scalarToNumber(readLogicalElement(outDtype, src, i));
    writeLogicalElement(outDtype, outBuf, i, Math.sqrt(x));
  }
  return new TensorCtor([...v.shape], outBuf, v.axisLabels, { dtype: outDtype });
}

function defaultCumulativeDtype(dtype: TensorDtype): TensorDtype {
  if (isRealFloatDtype(dtype) || isComplexDtype(dtype)) return dtype;
  if (dtype === 'uint8' || dtype === 'uint16' || dtype === 'uint32' || dtype === 'uint64') {
    return 'uint64';
  }
  return 'int64';
}

function combineCumulative(
  dtype: TensorDtype,
  acc: TensorScalarValue,
  v: TensorScalarValue,
  isProd: boolean
): TensorScalarValue {
  if (isComplexDtype(dtype)) {
    const ar = isComplex(acc) ? acc.re : scalarToNumber(acc);
    const ai = isComplex(acc) ? acc.im : 0;
    const br = isComplex(v) ? v.re : scalarToNumber(v);
    const bi = isComplex(v) ? v.im : 0;
    return isProd
      ? new Complex(ar * br - ai * bi, ar * bi + ai * br)
      : new Complex(ar + br, ai + bi);
  }
  if (isBigIntDtype(dtype)) {
    const ba = typeof acc === 'bigint' ? acc : BigInt(Math.trunc(scalarToNumber(acc)));
    const bb = typeof v === 'bigint' ? v : BigInt(Math.trunc(scalarToNumber(v)));
    const res = isProd ? ba * bb : ba + bb;
    return dtype === 'int64' ? BigInt.asIntN(64, res) : BigInt.asUintN(64, res);
  }
  if (dtype === 'bool') {
    const ba = scalarToBool(acc);
    const bb = scalarToBool(v);
    return isProd ? ba && bb : ba || bb;
  }
  const na = scalarToNumber(acc);
  const nb = scalarToNumber(v);
  return isProd ? na * nb : na + nb;
}

function coerceInitialCumulative(dtype: TensorDtype, v: TensorScalarValue): TensorScalarValue {
  if (isComplexDtype(dtype)) {
    return isComplex(v) ? v : new Complex(scalarToNumber(v), 0);
  }
  if (isBigIntDtype(dtype)) {
    const b = typeof v === 'bigint' ? v : BigInt(Math.trunc(scalarToNumber(v)));
    return dtype === 'int64' ? BigInt.asIntN(64, b) : BigInt.asUintN(64, b);
  }
  if (dtype === 'bool') {
    return scalarToBool(v);
  }
  return scalarToNumber(v);
}

function cumulativeKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis: number | undefined,
  opts: CumulativeOptions | undefined,
  isProd: boolean
): T {
  const opName = isProd ? 'cumprod' : 'cumsum';
  const outDtype =
    opts?.dtype !== undefined ? normalizeDtype(opts.dtype) : defaultCumulativeDtype(input.dtype);
  const srcRaw = input.rawData;
  const srcDtype = input.dtype;

  if (axis === undefined) {
    const size = input.size;
    const outBuf = allocTypedArray(outDtype, size);
    if (size > 0) {
      let acc = coerceInitialCumulative(outDtype, readLogicalElement(srcDtype, srcRaw, 0));
      writeLogicalElement(outDtype, outBuf, 0, acc);
      for (let i = 1; i < size; i++) {
        acc = combineCumulative(outDtype, acc, readLogicalElement(srcDtype, srcRaw, i), isProd);
        writeLogicalElement(outDtype, outBuf, i, acc);
      }
    }
    return new TensorCtor([size], outBuf, undefined, { dtype: outDtype });
  }

  const rank = input.shape.length;
  const ax = normalizeAxis(axis, rank, opName);
  const outShape = [...input.shape];
  const size = input.size;
  const outBuf = allocTypedArray(outDtype, size);

  if (size > 0) {
    const axisLen = input.shape[ax]!;
    let outerSize = 1;
    for (let k = 0; k < ax; k++) outerSize *= input.shape[k]!;
    let innerSize = 1;
    for (let k = ax + 1; k < rank; k++) innerSize *= input.shape[k]!;
    const outerStride = axisLen * innerSize;

    for (let o = 0; o < outerSize; o++) {
      const oBase = o * outerStride;
      for (let inn = 0; inn < innerSize; inn++) {
        let acc = coerceInitialCumulative(
          outDtype,
          readLogicalElement(srcDtype, srcRaw, oBase + inn)
        );
        writeLogicalElement(outDtype, outBuf, oBase + inn, acc);
        for (let i = 1; i < axisLen; i++) {
          const idx = oBase + i * innerSize + inn;
          acc = combineCumulative(outDtype, acc, readLogicalElement(srcDtype, srcRaw, idx), isProd);
          writeLogicalElement(outDtype, outBuf, idx, acc);
        }
      }
    }
  }

  return new TensorCtor(outShape, outBuf, input.axisLabels, { dtype: outDtype });
}

/** Cumulative sum along `axis` (or flattened 1-D when `axis` is omitted). */
export function cumsumKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number,
  opts?: CumulativeOptions
): T {
  return cumulativeKernel(TensorCtor, input, axis, opts, false);
}

/** Cumulative product along `axis` (or flattened 1-D when `axis` is omitted). */
export function cumprodKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  input: TypedOperand,
  axis?: number,
  opts?: CumulativeOptions
): T {
  return cumulativeKernel(TensorCtor, input, axis, opts, true);
}
