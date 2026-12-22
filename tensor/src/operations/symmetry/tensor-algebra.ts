/**
 * Wolfram Language-aligned tensor algebra operations for `@danielsimonjr/mathts-tensor` (#1708):
 *
 * - Concrete tensor algebra: `leviCivitaTensor`, `hodgeDual`, `arrayReduce`,
 *   `arrayDepth`, `inner`, `tensorDimensions`, `tensorRank`, `tensorTranspose`,
 *   `tensorContract`.
 * - Symbolic tensor expression algebra: `tensorSymbol`, `tensorAdd`,
 *   `tensorScale`, `tensorProduct`, `tensorExpand`, `tensorReduce`,
 *   `evaluateTensorExpr`.
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { Tensor, type NestedTensorValue } from '../../Tensor.js';
import {
  allocTypedArray,
  inferTypedArrayDtype,
  isBigIntDtype,
  isComplexDtype,
  isRealFloatDtype,
  normalizeDtype,
  promoteManyDtypes,
  promoteTwoDtypes,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  writeLogicalElement,
  type TensorDtype,
  type TensorDtypeInput,
  type TensorScalarInput,
  type TensorScalarValue,
} from '../../dtype-core.js';
import { normalizeAxes } from '../ndarray/helpers.js';
import { compileSymmetryGenerators, type TensorSymmetrySpec } from './symmetry-spec.js';

// ---------------------------------------------------------------------------
// Levi-Civita & Hodge dual (Wolfram LeviCivitaTensor, HodgeDual)
// ---------------------------------------------------------------------------

/** Options for {@link leviCivitaTensor}. */
export interface LeviCivitaOptions {
  /** Storage dtype (default `'float64'`). */
  readonly dtype?: TensorDtypeInput;
}

const MAX_LEVI_CIVITA_DIM = 8;

function forEachPermutation(
  d: number,
  visit: (perm: ReadonlyArray<number>, sign: 1 | -1) => void
): void {
  const perm = Array.from({ length: d }, (_, i) => i);
  const c = new Int32Array(d);
  let sign: 1 | -1 = 1;
  visit(perm, sign);
  let i = 0;
  while (i < d) {
    if (c[i]! < i) {
      const swapIdx = (i & 1) === 0 ? 0 : c[i]!;
      const tmp = perm[swapIdx]!;
      perm[swapIdx] = perm[i]!;
      perm[i] = tmp;
      sign = (sign === 1 ? -1 : 1) as 1 | -1;
      visit(perm, sign);
      c[i] = c[i]! + 1;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
}

/**
 * Construct the rank-`d` totally antisymmetric Levi-Civita tensor of shape
 * `[d, d, ..., d]` (Wolfram `LeviCivitaTensor[d]`).
 *
 * Entry `(i_0, ..., i_{d-1})` is `+1` for an even permutation of `0..d-1`,
 * `-1` for an odd permutation, and `0` whenever any two indices repeat.
 */
export function leviCivitaTensor(d: number, opts?: LeviCivitaOptions): Tensor {
  if (typeof d !== 'number' || !Number.isInteger(d)) {
    throw new TypeError(`leviCivitaTensor: dimension d must be an integer, got ${String(d)}`);
  }
  if (d < 1 || d > MAX_LEVI_CIVITA_DIM) {
    throw new RangeError(
      `leviCivitaTensor: dimension d must be in [1, ${MAX_LEVI_CIVITA_DIM}], got ${d}`
    );
  }
  const dtype = opts?.dtype !== undefined ? normalizeDtype(opts.dtype) : 'float64';
  const shape = new Array<number>(d).fill(d);
  const size = Tensor.sizeOf(shape);
  const strides = Tensor.rowMajorStrides(shape);
  const buf = allocTypedArray(dtype, size);

  forEachPermutation(d, (perm, sign) => {
    let flat = 0;
    for (let k = 0; k < d; k++) flat += perm[k]! * strides[k]!;
    writeLogicalElement(dtype, buf, flat, sign);
  });

  return new Tensor(shape, buf, undefined, { dtype });
}

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

/**
 * Compute the Euclidean Hodge dual of a rank-`r` hypercubic tensor of side `d`
 * (Wolfram `HodgeDual[tensor]` / `HodgeDual[tensor, d]`):
 *
 * `(⋆T)_{j_1..j_{d-r}} = (1 / r!) Σ T_{i_1..i_r} ε_{i_1..i_r j_1..j_{d-r}}`.
 *
 * Satisfies `hodgeDual(hodgeDual(T)) = (-1)^(r*(d-r)) * T` for every antisymmetric
 * rank-`r` tensor `T`.
 */
export function hodgeDual(tensor: Tensor, d?: number): Tensor {
  if (!(tensor instanceof Tensor)) {
    throw new TypeError('hodgeDual: expected a Tensor');
  }
  const rank = tensor.shape.length;
  let dim: number;
  if (rank === 0) {
    if (d === undefined) {
      throw new RangeError(
        'hodgeDual: explicit dimension d is required for a rank-0 scalar tensor'
      );
    }
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || d > MAX_LEVI_CIVITA_DIM) {
      throw new RangeError(
        `hodgeDual: dimension d must be an integer in [1, ${MAX_LEVI_CIVITA_DIM}], got ${String(d)}`
      );
    }
    dim = d;
  } else {
    dim = tensor.shape[0]!;
    if (d !== undefined) {
      if (typeof d !== 'number' || !Number.isInteger(d)) {
        throw new TypeError(`hodgeDual: dimension d must be an integer, got ${String(d)}`);
      }
      if (d !== dim) {
        throw new RangeError(
          `hodgeDual: explicit dimension d=${d} does not match tensor axis length ${dim}`
        );
      }
    }
    for (let k = 1; k < rank; k++) {
      if (tensor.shape[k] !== dim) {
        throw new RangeError(
          `hodgeDual: tensor must be hypercubic (all axes equal), got shape [${tensor.shape}]`
        );
      }
    }
    if (dim < 1 || dim > MAX_LEVI_CIVITA_DIM) {
      throw new RangeError(
        `hodgeDual: dimension must be in [1, ${MAX_LEVI_CIVITA_DIM}], got ${dim}`
      );
    }
    if (rank > dim) {
      throw new RangeError(`hodgeDual: tensor rank ${rank} cannot exceed ambient dimension ${dim}`);
    }
  }

  const outRank = dim - rank;
  const outShape = new Array<number>(outRank).fill(dim);
  const outSize = Tensor.sizeOf(outShape);
  const outDtype: TensorDtype =
    isComplexDtype(tensor.dtype) || isRealFloatDtype(tensor.dtype) ? tensor.dtype : 'float64';

  const inRaw = tensor.rawData;
  const inStrides = Tensor.rowMajorStrides(tensor.shape);
  const outStrides = Tensor.rowMajorStrides(outShape);
  const invFact = 1 / factorial(rank);

  if (isComplexDtype(outDtype)) {
    const accRe = new Float64Array(outSize);
    const accIm = new Float64Array(outSize);
    forEachPermutation(dim, (perm, sign) => {
      let inFlat = 0;
      for (let k = 0; k < rank; k++) inFlat += perm[k]! * inStrides[k]!;
      let outFlat = 0;
      for (let k = 0; k < outRank; k++) outFlat += perm[rank + k]! * outStrides[k]!;
      const v = readLogicalElement(tensor.dtype, inRaw, inFlat);
      const re = isComplex(v) ? v.re : scalarToNumber(v);
      const im = isComplex(v) ? v.im : 0;
      accRe[outFlat] = accRe[outFlat]! + sign * re;
      accIm[outFlat] = accIm[outFlat]! + sign * im;
    });
    const outBuf = allocTypedArray(outDtype, outSize);
    for (let i = 0; i < outSize; i++) {
      writeLogicalElement(
        outDtype,
        outBuf,
        i,
        new Complex(accRe[i]! * invFact, accIm[i]! * invFact)
      );
    }
    return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
  }

  const acc = new Float64Array(outSize);
  forEachPermutation(dim, (perm, sign) => {
    let inFlat = 0;
    for (let k = 0; k < rank; k++) inFlat += perm[k]! * inStrides[k]!;
    let outFlat = 0;
    for (let k = 0; k < outRank; k++) outFlat += perm[rank + k]! * outStrides[k]!;
    const v = scalarToNumber(readLogicalElement(tensor.dtype, inRaw, inFlat));
    acc[outFlat] = acc[outFlat]! + sign * v;
  });

  const outBuf = allocTypedArray(outDtype, outSize);
  for (let i = 0; i < outSize; i++) {
    writeLogicalElement(outDtype, outBuf, i, acc[i]! * invFact);
  }
  return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
}

// ---------------------------------------------------------------------------
// ArrayReduce, ArrayDepth, Inner (Wolfram ArrayReduce, ArrayDepth, Inner)
// ---------------------------------------------------------------------------

/** Reducer function or built-in reduction name accepted by {@link arrayReduce}. */
export type ArrayReducer =
  | ((slice: Tensor) => TensorScalarInput | Tensor)
  | 'sum'
  | 'mean'
  | 'prod'
  | 'max'
  | 'min'
  | 'all'
  | 'any'
  | 'var'
  | 'std';

/** Options for {@link arrayReduce}. */
export interface ArrayReduceOptions {
  /** Preserve reduced axes as length-1 dimensions (default `false`). */
  readonly keepDims?: boolean;
}

function isBuiltInReducer(fn: ArrayReducer): fn is Exclude<ArrayReducer, (s: Tensor) => unknown> {
  return typeof fn === 'string';
}

/**
 * Reduce a `Tensor` (or nested array) along one or more axes using a built-in
 * reducer name or custom function applied to each sub-tensor slice
 * (Wolfram `ArrayReduce[f, array, axes]`).
 */
export function arrayReduce(
  fn: ArrayReducer,
  input: Tensor | NestedTensorValue,
  axes: number | ReadonlyArray<number>,
  opts?: ArrayReduceOptions
): Tensor {
  const t = input instanceof Tensor ? input : Tensor.fromArray(input);
  const rank = t.shape.length;
  const keepDims = opts?.keepDims ?? false;
  const normAxes = normalizeAxes(axes, rank, 'arrayReduce');

  if (isBuiltInReducer(fn)) {
    switch (fn) {
      case 'sum':
        return t.sum(normAxes, { keepDims });
      case 'mean':
        return t.mean(normAxes, { keepDims });
      case 'prod':
        return t.prod(normAxes, { keepDims });
      case 'max':
        return t.max(normAxes, { keepDims });
      case 'min':
        return t.min(normAxes, { keepDims });
      case 'all':
        return t.all(normAxes, { keepDims });
      case 'any':
        return t.any(normAxes, { keepDims });
      case 'var':
        return t.var(normAxes, { keepDims });
      case 'std':
        return t.std(normAxes, { keepDims });
      default:
        throw new TypeError(`arrayReduce: unknown reducer ${JSON.stringify(fn)}`);
    }
  }

  if (typeof fn !== 'function') {
    throw new TypeError('arrayReduce: reducer must be a function or built-in reducer name');
  }

  const reducedSet = new Set<number>(normAxes);
  const survivingAxes: number[] = [];
  for (let k = 0; k < rank; k++) {
    if (!reducedSet.has(k)) survivingAxes.push(k);
  }
  const survivingDims = survivingAxes.map((ax) => t.shape[ax]!);
  const sliceDims = normAxes.map((ax) => t.shape[ax]!);
  const survivingCount = Tensor.sizeOf(survivingDims);
  const sliceSize = Tensor.sizeOf(sliceDims);

  // Permute so surviving axes come first and reduced axes come last.
  const perm = [...survivingAxes, ...normAxes];
  const contig = t.transpose(perm).contiguous();
  const srcRaw = contig.rawBuffer;

  const baseOutShape: number[] = [];
  for (let k = 0; k < rank; k++) {
    if (reducedSet.has(k)) {
      if (keepDims) baseOutShape.push(1);
    } else {
      baseOutShape.push(t.shape[k]!);
    }
  }

  if (survivingCount === 0) {
    return new Tensor(baseOutShape, allocTypedArray(t.dtype, 0), undefined, { dtype: t.dtype });
  }

  const results: Array<{ shape: number[]; dtype: TensorDtype; values: TensorScalarValue[] }> = [];
  for (let s = 0; s < survivingCount; s++) {
    const sliceBuf = allocTypedArray(t.dtype, sliceSize);
    const start = s * sliceSize;
    for (let i = 0; i < sliceSize; i++) {
      writeLogicalElement(t.dtype, sliceBuf, i, readLogicalElement(t.dtype, srcRaw, start + i));
    }
    const sub = new Tensor(sliceDims, sliceBuf, undefined, { dtype: t.dtype });
    const reduced = fn(sub);
    if (reduced instanceof Tensor) {
      const rRaw = reduced.rawData;
      const vals = new Array<TensorScalarValue>(reduced.size);
      for (let i = 0; i < reduced.size; i++) vals[i] = readLogicalElement(reduced.dtype, rRaw, i);
      results.push({ shape: [...reduced.shape], dtype: reduced.dtype, values: vals });
    } else if (
      typeof reduced === 'number' ||
      typeof reduced === 'bigint' ||
      typeof reduced === 'boolean' ||
      isComplex(reduced)
    ) {
      const dt: TensorDtype = isComplex(reduced)
        ? 'complex128'
        : typeof reduced === 'bigint'
          ? 'int64'
          : typeof reduced === 'boolean'
            ? 'bool'
            : 'float64';
      results.push({ shape: [], dtype: dt, values: [reduced] });
    } else {
      throw new TypeError('arrayReduce: reducer function must return a scalar or Tensor');
    }
  }

  const firstSubShape = results[0]!.shape;
  for (let i = 1; i < results.length; i++) {
    const sh = results[i]!.shape;
    if (sh.length !== firstSubShape.length || sh.some((d, k) => d !== firstSubShape[k])) {
      throw new Error(
        `arrayReduce: inconsistent reducer output shapes [${firstSubShape}] vs [${sh}]`
      );
    }
  }

  const outDtype = promoteManyDtypes(results.map((r) => r.dtype));
  const outShape = [...baseOutShape, ...firstSubShape];
  const outSize = Tensor.sizeOf(outShape);
  const outBuf = allocTypedArray(outDtype, outSize);
  let cursor = 0;
  for (const r of results) {
    for (const v of r.values) {
      writeLogicalElement(outDtype, outBuf, cursor++, v);
    }
  }
  return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
}

function nestedArrayDepth(arr: unknown[]): number {
  if (arr.length === 0) return 1;
  if (!arr.every((el) => Array.isArray(el))) return 1;
  const firstLen = (arr[0] as unknown[]).length;
  if (!arr.every((el) => (el as unknown[]).length === firstLen)) return 1;
  if (firstLen === 0) return 2;
  let minSub = Infinity;
  for (const el of arr) {
    const d = nestedArrayDepth(el as unknown[]);
    if (d < minSub) minSub = d;
  }
  return 1 + minSub;
}

/**
 * Return the depth to which `input` is a full rectangular array
 * (Wolfram `ArrayDepth[expr]`). Unlike `tensorDimensions`, jagged arrays do
 * not throw; they report the maximum uniform depth.
 */
export function arrayDepth(input: unknown): number {
  if (input === null || input === undefined) {
    throw new TypeError('arrayDepth: expected a Tensor, array, TypedArray, DenseMatrix, or scalar');
  }
  if (input instanceof Tensor) return input.shape.length;
  if (input instanceof DenseMatrix) return 2;
  if (inferTypedArrayDtype(input) !== null) return 1;
  if (
    typeof input === 'number' ||
    typeof input === 'bigint' ||
    typeof input === 'boolean' ||
    isComplex(input)
  ) {
    return 0;
  }
  if (Array.isArray(input)) {
    return nestedArrayDepth(input);
  }
  if (isTensorExpr(input)) {
    return tensorDimensions(input).length;
  }
  throw new TypeError(`arrayDepth: unsupported input of type ${typeof input}`);
}

/**
 * Generalized inner product contracting the last axis of `a` with the first
 * axis of `b` (Wolfram `Inner[f, a, b, g]`).
 *
 * With 2 arguments, uses standard multiplication and addition across all 14 dtypes.
 * With 4 arguments, applies custom element combiner `f(x, y)` and reduction `g(values)`.
 */
export function inner(a: Tensor, b: Tensor): Tensor;
export function inner(
  a: Tensor,
  b: Tensor,
  f: (x: TensorScalarValue, y: TensorScalarValue) => TensorScalarInput,
  g: (values: ReadonlyArray<TensorScalarValue>) => TensorScalarInput
): Tensor;
export function inner(
  a: Tensor,
  b: Tensor,
  f?: (x: TensorScalarValue, y: TensorScalarValue) => TensorScalarInput,
  g?: (values: ReadonlyArray<TensorScalarValue>) => TensorScalarInput
): Tensor {
  if (!(a instanceof Tensor) || !(b instanceof Tensor)) {
    throw new TypeError('inner: first two arguments must be Tensor instances');
  }
  if (a.shape.length < 1 || b.shape.length < 1) {
    throw new RangeError(
      `inner: both operands must have rank >= 1, got ranks ${a.shape.length} and ${b.shape.length}`
    );
  }
  const k = a.shape[a.shape.length - 1]!;
  if (k !== b.shape[0]!) {
    throw new RangeError(
      `inner: last axis of a (${k}) does not match first axis of b (${b.shape[0]})`
    );
  }

  const outLeft = a.shape.slice(0, -1);
  const outRight = b.shape.slice(1);
  const outShape = [...outLeft, ...outRight];
  const leftSize = Tensor.sizeOf(outLeft);
  const rightSize = Tensor.sizeOf(outRight);
  const outSize = leftSize * rightSize;
  const aRaw = a.rawData;
  const bRaw = b.rawData;

  if (f === undefined && g === undefined) {
    const outDtype = promoteTwoDtypes(a.dtype, b.dtype);
    const outBuf = allocTypedArray(outDtype, outSize);
    if (outSize === 0 || k === 0) {
      return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
    }
    if (outDtype === 'float64' && a.dtype === 'float64' && b.dtype === 'float64') {
      const af = aRaw as Float64Array;
      const bf = bRaw as Float64Array;
      const of = outBuf as Float64Array;
      for (let i = 0; i < leftSize; i++) {
        const aBase = i * k;
        const oBase = i * rightSize;
        for (let j = 0; j < rightSize; j++) {
          let acc = 0;
          for (let m = 0; m < k; m++) {
            acc += af[aBase + m]! * bf[m * rightSize + j]!;
          }
          of[oBase + j] = acc;
        }
      }
      return new Tensor(outShape, outBuf, undefined, { dtype: 'float64' });
    }

    for (let i = 0; i < leftSize; i++) {
      const aBase = i * k;
      const oBase = i * rightSize;
      for (let j = 0; j < rightSize; j++) {
        if (isComplexDtype(outDtype)) {
          let accRe = 0;
          let accIm = 0;
          for (let m = 0; m < k; m++) {
            const av = readLogicalElement(a.dtype, aRaw, aBase + m);
            const bv = readLogicalElement(b.dtype, bRaw, m * rightSize + j);
            const ar = isComplex(av) ? av.re : scalarToNumber(av);
            const ai = isComplex(av) ? av.im : 0;
            const br = isComplex(bv) ? bv.re : scalarToNumber(bv);
            const bi = isComplex(bv) ? bv.im : 0;
            accRe += ar * br - ai * bi;
            accIm += ar * bi + ai * br;
          }
          writeLogicalElement(outDtype, outBuf, oBase + j, new Complex(accRe, accIm));
        } else if (isBigIntDtype(outDtype)) {
          let acc = 0n;
          for (let m = 0; m < k; m++) {
            const av = readLogicalElement(a.dtype, aRaw, aBase + m);
            const bv = readLogicalElement(b.dtype, bRaw, m * rightSize + j);
            const ba = typeof av === 'bigint' ? av : BigInt(Math.trunc(scalarToNumber(av)));
            const bb = typeof bv === 'bigint' ? bv : BigInt(Math.trunc(scalarToNumber(bv)));
            acc += ba * bb;
          }
          writeLogicalElement(outDtype, outBuf, oBase + j, acc);
        } else if (outDtype === 'bool') {
          let acc = false;
          for (let m = 0; m < k; m++) {
            const ba = scalarToBool(readLogicalElement(a.dtype, aRaw, aBase + m));
            const bb = scalarToBool(readLogicalElement(b.dtype, bRaw, m * rightSize + j));
            if (ba && bb) {
              acc = true;
              break;
            }
          }
          writeLogicalElement(outDtype, outBuf, oBase + j, acc);
        } else {
          let acc = 0;
          for (let m = 0; m < k; m++) {
            const av = scalarToNumber(readLogicalElement(a.dtype, aRaw, aBase + m));
            const bv = scalarToNumber(readLogicalElement(b.dtype, bRaw, m * rightSize + j));
            acc += av * bv;
          }
          writeLogicalElement(outDtype, outBuf, oBase + j, acc);
        }
      }
    }
    return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
  }

  if (typeof f !== 'function' || typeof g !== 'function') {
    throw new TypeError('inner: both custom combiners f and g must be functions');
  }

  const results: TensorScalarInput[] = [];
  const dtypes: TensorDtype[] = [];
  for (let i = 0; i < leftSize; i++) {
    const aBase = i * k;
    for (let j = 0; j < rightSize; j++) {
      const paired: TensorScalarValue[] = new Array<TensorScalarValue>(k);
      for (let m = 0; m < k; m++) {
        const av = readLogicalElement(a.dtype, aRaw, aBase + m);
        const bv = readLogicalElement(b.dtype, bRaw, m * rightSize + j);
        paired[m] = f(av, bv);
      }
      const res = g(paired);
      results.push(res);
      dtypes.push(
        isComplex(res)
          ? 'complex128'
          : typeof res === 'bigint'
            ? 'int64'
            : typeof res === 'boolean'
              ? 'bool'
              : 'float64'
      );
    }
  }
  const outDtype: TensorDtype = dtypes.length > 0 ? promoteManyDtypes(dtypes) : 'float64';
  const outBuf = allocTypedArray(outDtype, outSize);
  for (let i = 0; i < outSize; i++) {
    writeLogicalElement(outDtype, outBuf, i, results[i]!);
  }
  return new Tensor(outShape, outBuf, undefined, { dtype: outDtype });
}

// ---------------------------------------------------------------------------
// Symbolic Tensor Expressions (TensorExpand, TensorReduce, TensorDimensions,
// TensorRank, TensorTranspose, TensorContract)
// ---------------------------------------------------------------------------

/** Symbolic tensor atom with declared shape and optional slot symmetry. */
export interface TensorSymbolExpr {
  readonly kind: 'symbol';
  readonly name: string;
  readonly dims: ReadonlyArray<number>;
  readonly symmetry?: TensorSymmetrySpec;
}

/** Symbolic zero tensor of a given shape. */
export interface TensorZeroExpr {
  readonly kind: 'zero';
  readonly dims: ReadonlyArray<number>;
}

/** Scalar multiple of a symbolic tensor expression. */
export interface TensorScaleExpr {
  readonly kind: 'scale';
  readonly factor: number;
  readonly expr: TensorExpr;
}

/** Sum of symbolic tensor expressions of identical dimensions. */
export interface TensorAddExpr {
  readonly kind: 'add';
  readonly terms: ReadonlyArray<TensorExpr>;
}

/** Tensor (outer) product of symbolic tensor expressions. */
export interface TensorProductExpr {
  readonly kind: 'product';
  readonly factors: ReadonlyArray<TensorExpr>;
}

/** Axis transposition of a symbolic tensor expression (0-based pull permutation). */
export interface TensorTransposeExpr {
  readonly kind: 'transpose';
  readonly expr: TensorExpr;
  readonly perm: ReadonlyArray<number>;
}

/** Pairwise slot contraction of a symbolic tensor expression (0-based slot pairs). */
export interface TensorContractExpr {
  readonly kind: 'contract';
  readonly expr: TensorExpr;
  readonly pairs: ReadonlyArray<readonly [number, number]>;
}

/** Discriminated union of symbolic tensor algebra expressions. */
export type TensorExpr =
  | TensorSymbolExpr
  | TensorZeroExpr
  | TensorScaleExpr
  | TensorAddExpr
  | TensorProductExpr
  | TensorTransposeExpr
  | TensorContractExpr;

/** Options for {@link tensorTranspose}. */
export interface TensorTransposeOptions {
  /**
   * Permutation convention:
   * - `'numpy'` (default): output axis `k` reads input axis `perm[k]` (matches `Tensor.transpose`).
   * - `'wolfram'`: input axis `k` moves to output axis `perm[k]` (Wolfram `TensorTranspose`).
   */
  readonly convention?: 'numpy' | 'wolfram';
}

function isTensorExpr(v: unknown): v is TensorExpr {
  if (typeof v !== 'object' || v === null || !('kind' in v)) return false;
  const k = (v as { kind: unknown }).kind;
  return (
    k === 'symbol' ||
    k === 'zero' ||
    k === 'scale' ||
    k === 'add' ||
    k === 'product' ||
    k === 'transpose' ||
    k === 'contract'
  );
}

/** Construct a symbolic tensor atom with declared `dims` and optional `symmetry`. */
export function tensorSymbol(
  name: string,
  dims: ReadonlyArray<number>,
  symmetry?: TensorSymmetrySpec
): TensorSymbolExpr {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('tensorSymbol: name must be a non-empty string');
  }
  if (!Array.isArray(dims)) {
    throw new TypeError('tensorSymbol: dims must be an array of non-negative integers');
  }
  for (const d of dims) {
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
      throw new RangeError(
        `tensorSymbol: dimensions must be non-negative integers, got ${String(d)}`
      );
    }
  }
  if (symmetry !== undefined) {
    compileSymmetryGenerators(symmetry, dims.length, dims, 'tensorSymbol');
  }
  return symmetry !== undefined
    ? { kind: 'symbol', name, dims: [...dims], symmetry }
    : { kind: 'symbol', name, dims: [...dims] };
}

/** Construct a symbolic sum of tensor expressions (validating matching dimensions). */
export function tensorAdd(...terms: ReadonlyArray<TensorExpr>): TensorAddExpr {
  if (terms.length === 0) {
    throw new RangeError('tensorAdd: requires at least one tensor expression');
  }
  const refDims = tensorDimensions(terms[0]!);
  for (let i = 1; i < terms.length; i++) {
    const d = tensorDimensions(terms[i]!);
    if (d.length !== refDims.length || d.some((v, k) => v !== refDims[k])) {
      throw new RangeError(`tensorAdd: incompatible term dimensions [${refDims}] vs [${d}]`);
    }
  }
  return { kind: 'add', terms: [...terms] };
}

/** Construct a scalar multiple of a symbolic tensor expression. */
export function tensorScale(factor: number, expr: TensorExpr): TensorScaleExpr {
  if (typeof factor !== 'number' || Number.isNaN(factor)) {
    throw new TypeError('tensorScale: factor must be a non-NaN number');
  }
  if (!isTensorExpr(expr)) {
    throw new TypeError('tensorScale: expr must be a TensorExpr');
  }
  return { kind: 'scale', factor, expr };
}

/** Construct the symbolic tensor (outer) product of one or more tensor expressions. */
export function tensorProduct(...factors: ReadonlyArray<TensorExpr>): TensorProductExpr {
  if (factors.length === 0) {
    throw new RangeError('tensorProduct: requires at least one factor');
  }
  for (const f of factors) {
    if (!isTensorExpr(f)) {
      throw new TypeError('tensorProduct: all factors must be TensorExpr objects');
    }
  }
  return { kind: 'product', factors: [...factors] };
}

function validateContractPairs(
  dims: ReadonlyArray<number>,
  pairs: ReadonlyArray<readonly [number, number]>,
  opName: string
): Array<[number, number]> {
  const rank = dims.length;
  const used = new Set<number>();
  const normalized: Array<[number, number]> = [];
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new TypeError(`${opName}: each contraction pair must be a 2-tuple [axisA, axisB]`);
    }
    const [aRaw, bRaw] = pair;
    if (!Number.isInteger(aRaw) || !Number.isInteger(bRaw)) {
      throw new TypeError(`${opName}: contraction axes must be integers`);
    }
    const a = aRaw < 0 ? aRaw + rank : aRaw;
    const b = bRaw < 0 ? bRaw + rank : bRaw;
    if (a < 0 || a >= rank || b < 0 || b >= rank) {
      throw new RangeError(
        `${opName}: contraction pair [${aRaw}, ${bRaw}] out of bounds for rank ${rank}`
      );
    }
    if (a === b) {
      throw new RangeError(`${opName}: cannot contract axis ${a} with itself`);
    }
    if (used.has(a) || used.has(b)) {
      throw new RangeError(`${opName}: axis appears in multiple contraction pairs`);
    }
    if (dims[a] !== dims[b]) {
      throw new RangeError(
        `${opName}: contracted axes ${a} (dim ${dims[a]}) and ${b} (dim ${dims[b]}) have mismatched sizes`
      );
    }
    used.add(a);
    used.add(b);
    normalized.push(a < b ? [a, b] : [b, a]);
  }
  return normalized;
}

/**
 * Contract axis pairs of either a concrete {@link Tensor} or a symbolic
 * {@link TensorExpr} (Wolfram `TensorContract[tensor, pairs]`).
 */
export function tensorContract(
  input: Tensor,
  pairs: ReadonlyArray<readonly [number, number]>
): Tensor;
export function tensorContract(
  input: TensorExpr,
  pairs: ReadonlyArray<readonly [number, number]>
): TensorContractExpr;
export function tensorContract(
  input: Tensor | TensorExpr,
  pairs: ReadonlyArray<readonly [number, number]>
): Tensor | TensorContractExpr {
  if (input instanceof Tensor) {
    const norm = validateContractPairs(input.shape, pairs, 'tensorContract');
    if (norm.length === 0) return input.clone();
    const rank = input.shape.length;
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (rank > letters.length) {
      throw new RangeError(`tensorContract: rank ${rank} exceeds max ${letters.length}`);
    }
    const labelFor = new Array<string>(rank);
    let nextChar = 0;
    const contractedSet = new Set<number>();
    for (const [a, b] of norm) {
      const ch = letters[nextChar++]!;
      labelFor[a] = ch;
      labelFor[b] = ch;
      contractedSet.add(a);
      contractedSet.add(b);
    }
    let outSub = '';
    for (let k = 0; k < rank; k++) {
      if (!contractedSet.has(k)) {
        const ch = letters[nextChar++]!;
        labelFor[k] = ch;
        outSub += ch;
      }
    }
    const sub = `${labelFor.join('')}->${outSub}`;
    return Tensor.einsum(sub, input);
  }
  if (isTensorExpr(input)) {
    const dims = tensorDimensions(input);
    const norm = validateContractPairs(dims, pairs, 'tensorContract');
    return { kind: 'contract', expr: input, pairs: norm };
  }
  throw new TypeError('tensorContract: expected a Tensor or TensorExpr');
}

/**
 * Return the dimensions list of a `Tensor`, `TensorExpr`, `DenseMatrix`,
 * `TypedArray`, rectangular nested array, or scalar (`[]`)
 * (Wolfram `TensorDimensions[tensor]`). Throws `TypeError` on jagged arrays.
 */
export function tensorDimensions(input: unknown): number[] {
  if (input === null || input === undefined) {
    throw new TypeError(
      'tensorDimensions: expected a Tensor, TensorExpr, array, matrix, or scalar'
    );
  }
  if (input instanceof Tensor) return [...input.shape];
  if (input instanceof DenseMatrix) return [input.rows, input.cols];
  if (inferTypedArrayDtype(input) !== null) {
    return [(input as { readonly length: number }).length];
  }
  if (
    typeof input === 'number' ||
    typeof input === 'bigint' ||
    typeof input === 'boolean' ||
    isComplex(input)
  ) {
    return [];
  }
  if (Array.isArray(input)) {
    const t = Tensor.fromArray(input as NestedTensorValue);
    return [...t.shape];
  }
  if (isTensorExpr(input)) {
    switch (input.kind) {
      case 'symbol':
      case 'zero':
        return [...input.dims];
      case 'scale':
        return tensorDimensions(input.expr);
      case 'add':
        return input.terms.length > 0 ? tensorDimensions(input.terms[0]!) : [];
      case 'product': {
        const dims: number[] = [];
        for (const f of input.factors) dims.push(...tensorDimensions(f));
        return dims;
      }
      case 'transpose': {
        const innerDims = tensorDimensions(input.expr);
        return input.perm.map((ax) => innerDims[ax]!);
      }
      case 'contract': {
        const innerDims = tensorDimensions(input.expr);
        const contracted = new Set<number>();
        for (const [a, b] of input.pairs) {
          contracted.add(a);
          contracted.add(b);
        }
        return innerDims.filter((_, k) => !contracted.has(k));
      }
    }
  }
  throw new TypeError(`tensorDimensions: unsupported input of type ${typeof input}`);
}

/**
 * Return the tensor rank (number of axes) of a `Tensor`, `TensorExpr`,
 * `DenseMatrix`, `TypedArray`, rectangular array, or scalar (`0`)
 * (Wolfram `TensorRank[tensor]`).
 */
export function tensorRank(input: unknown): number {
  return tensorDimensions(input).length;
}

function resolvePermWithConvention(
  rank: number,
  perm: ReadonlyArray<number> | undefined,
  convention: 'numpy' | 'wolfram',
  opName: string
): number[] {
  if (perm === undefined) {
    return Array.from({ length: rank }, (_, i) => rank - 1 - i);
  }
  if (!Array.isArray(perm) || perm.length !== rank) {
    throw new RangeError(
      `${opName}: perm length ${Array.isArray(perm) ? perm.length : 'invalid'} != rank ${rank}`
    );
  }
  const seen = new Array<boolean>(rank).fill(false);
  for (const ax of perm) {
    if (typeof ax !== 'number' || !Number.isInteger(ax) || ax < 0 || ax >= rank) {
      throw new RangeError(`${opName}: axis ${String(ax)} out of bounds for rank ${rank}`);
    }
    if (seen[ax]) {
      throw new RangeError(`${opName}: [${perm}] is not a permutation (duplicate axis ${ax})`);
    }
    seen[ax] = true;
  }
  if (convention === 'wolfram') {
    const inv = new Array<number>(rank);
    for (let k = 0; k < rank; k++) inv[perm[k]!] = k;
    return inv;
  }
  return [...perm];
}

/**
 * Transpose a concrete {@link Tensor} (zero-copy view) or build a transposed
 * symbolic {@link TensorExpr} (Wolfram `TensorTranspose[tensor, perm]`).
 *
 * Defaults to NumPy/MathTS pull convention (`outAxis k <- inAxis perm[k]`);
 * pass `{ convention: 'wolfram' }` for Wolfram push convention (`inAxis k -> outAxis perm[k]`).
 */
export function tensorTranspose(
  input: Tensor,
  perm?: ReadonlyArray<number>,
  opts?: TensorTransposeOptions
): Tensor;
export function tensorTranspose(
  input: TensorExpr,
  perm?: ReadonlyArray<number>,
  opts?: TensorTransposeOptions
): TensorTransposeExpr;
export function tensorTranspose(
  input: Tensor | TensorExpr,
  perm?: ReadonlyArray<number>,
  opts?: TensorTransposeOptions
): Tensor | TensorTransposeExpr {
  const conv = opts?.convention ?? 'numpy';
  if (conv !== 'numpy' && conv !== 'wolfram') {
    throw new TypeError(
      `tensorTranspose: convention must be 'numpy' or 'wolfram', got ${JSON.stringify(conv)}`
    );
  }
  if (input instanceof Tensor) {
    const resolved = resolvePermWithConvention(input.shape.length, perm, conv, 'tensorTranspose');
    return input.transpose(resolved);
  }
  if (isTensorExpr(input)) {
    const rank = tensorRank(input);
    const resolved = resolvePermWithConvention(rank, perm, conv, 'tensorTranspose');
    return { kind: 'transpose', expr: input, perm: resolved };
  }
  throw new TypeError('tensorTranspose: expected a Tensor or TensorExpr');
}

// ---------------------------------------------------------------------------
// Monomial representation & expansion / symmetry reduction engine
// ---------------------------------------------------------------------------

interface TensorMonomial {
  readonly coeff: number;
  readonly factors: TensorSymbolExpr[];
  /** Contracted slot pairs `[a, b]` (`a < b`) in the concatenated slot space `0..totalRank-1`. */
  readonly pairs: Array<[number, number]>;
  /** Surviving free slots in output order. */
  readonly freeOrder: number[];
}

function expandToMonomials(expr: TensorExpr): TensorMonomial[] {
  switch (expr.kind) {
    case 'zero':
      return [];
    case 'symbol': {
      if (expr.symmetry !== undefined) {
        const compiled = compileSymmetryGenerators(
          expr.symmetry,
          expr.dims.length,
          expr.dims,
          'tensorExpand'
        );
        if (compiled.isZero) return [];
      }
      return [
        {
          coeff: 1,
          factors: [expr],
          pairs: [],
          freeOrder: Array.from({ length: expr.dims.length }, (_, i) => i),
        },
      ];
    }
    case 'scale': {
      if (expr.factor === 0) return [];
      return expandToMonomials(expr.expr).map((m) => ({
        coeff: m.coeff * expr.factor,
        factors: m.factors,
        pairs: m.pairs,
        freeOrder: m.freeOrder,
      }));
    }
    case 'add': {
      const out: TensorMonomial[] = [];
      for (const t of expr.terms) out.push(...expandToMonomials(t));
      return out;
    }
    case 'product': {
      let acc: TensorMonomial[] = [{ coeff: 1, factors: [], pairs: [], freeOrder: [] }];
      for (const factor of expr.factors) {
        const rightTerms = expandToMonomials(factor);
        if (rightTerms.length === 0) return [];
        const next: TensorMonomial[] = [];
        for (const l of acc) {
          let leftTotalSlots = 0;
          for (const f of l.factors) leftTotalSlots += f.dims.length;
          for (const r of rightTerms) {
            const shiftedPairs: Array<[number, number]> = r.pairs.map(([a, b]) => [
              a + leftTotalSlots,
              b + leftTotalSlots,
            ]);
            const shiftedFree = r.freeOrder.map((s) => s + leftTotalSlots);
            next.push({
              coeff: l.coeff * r.coeff,
              factors: [...l.factors, ...r.factors],
              pairs: [...l.pairs, ...shiftedPairs],
              freeOrder: [...l.freeOrder, ...shiftedFree],
            });
          }
        }
        acc = next;
      }
      return acc;
    }
    case 'transpose': {
      const terms = expandToMonomials(expr.expr);
      return terms.map((m) => ({
        coeff: m.coeff,
        factors: m.factors,
        pairs: m.pairs,
        freeOrder: expr.perm.map((ax) => m.freeOrder[ax]!),
      }));
    }
    case 'contract': {
      const terms = expandToMonomials(expr.expr);
      return terms.map((m) => {
        const addedPairs: Array<[number, number]> = expr.pairs.map(([a, b]) => {
          const sa = m.freeOrder[a]!;
          const sb = m.freeOrder[b]!;
          return sa < sb ? [sa, sb] : [sb, sa];
        });
        const contractedOutAxes = new Set<number>();
        for (const [a, b] of expr.pairs) {
          contractedOutAxes.add(a);
          contractedOutAxes.add(b);
        }
        const nextFree = m.freeOrder.filter((_, idx) => !contractedOutAxes.has(idx));
        return {
          coeff: m.coeff,
          factors: m.factors,
          pairs: [...m.pairs, ...addedPairs],
          freeOrder: nextFree,
        };
      });
    }
  }
}

function monomialToExpr(m: TensorMonomial): TensorExpr {
  let core: TensorExpr =
    m.factors.length === 1 ? m.factors[0]! : { kind: 'product', factors: [...m.factors] };

  const totalRank = m.factors.reduce((sum, f) => sum + f.dims.length, 0);
  const contractedSlots = new Set<number>();
  for (const [a, b] of m.pairs) {
    contractedSlots.add(a);
    contractedSlots.add(b);
  }
  const naturalFree: number[] = [];
  for (let s = 0; s < totalRank; s++) {
    if (!contractedSlots.has(s)) naturalFree.push(s);
  }

  if (m.pairs.length > 0) {
    const sortedPairs = [...m.pairs].sort((p1, p2) =>
      p1[0] !== p2[0] ? p1[0] - p2[0] : p1[1] - p2[1]
    );
    core = { kind: 'contract', expr: core, pairs: sortedPairs };
  }

  // Permute naturalFree into m.freeOrder if non-identity.
  const posInNatural = new Map<number, number>();
  naturalFree.forEach((slot, idx) => posInNatural.set(slot, idx));
  const perm = m.freeOrder.map((slot) => posInNatural.get(slot)!);
  const isIdentity = perm.every((v, i) => v === i);
  if (!isIdentity && perm.length > 0) {
    core = { kind: 'transpose', expr: core, perm };
  }

  if (m.coeff === 1) return core;
  return { kind: 'scale', factor: m.coeff, expr: core };
}

function monomialsToExpr(
  monomials: ReadonlyArray<TensorMonomial>,
  dims: ReadonlyArray<number>
): TensorExpr {
  if (monomials.length === 0) return { kind: 'zero', dims: [...dims] };
  if (monomials.length === 1) return monomialToExpr(monomials[0]!);
  return { kind: 'add', terms: monomials.map(monomialToExpr) };
}

/**
 * Expand products, contractions, transposes, and scalar multiples over sums
 * in a symbolic tensor expression (Wolfram `TensorExpand[expr]`).
 *
 * When passed a concrete {@link Tensor}, returns a clone.
 */
export function tensorExpand(expr: Tensor): Tensor;
export function tensorExpand(expr: TensorExpr): TensorExpr;
export function tensorExpand(expr: Tensor | TensorExpr): Tensor | TensorExpr {
  if (expr instanceof Tensor) return expr.clone();
  if (!isTensorExpr(expr)) {
    throw new TypeError('tensorExpand: expected a TensorExpr or Tensor');
  }
  const dims = tensorDimensions(expr);
  const monomials = expandToMonomials(expr);
  return monomialsToExpr(monomials, dims);
}

interface SignedPerm {
  readonly perm: number[];
  readonly sign: 1 | -1;
}

const MAX_GROUP_SIZE = 720;

function generateNonConjugatingGroup(
  sym: TensorSymmetrySpec | undefined,
  rank: number
): SignedPerm[] {
  const id = Array.from({ length: rank }, (_, i) => i);
  if (sym === undefined || rank < 2) return [{ perm: id, sign: 1 }];
  const compiled = compileSymmetryGenerators(sym, rank, undefined, 'tensorReduce');
  if (compiled.isZero) return [];
  const realGens = compiled.generators.filter((g) => !g.conjugate);
  if (realGens.length === 0) return [{ perm: id, sign: 1 }];

  const visited = new Map<string, SignedPerm>();
  visited.set(id.join(','), { perm: id, sign: 1 });
  const queue: SignedPerm[] = [{ perm: id, sign: 1 }];

  for (let head = 0; head < queue.length && visited.size < MAX_GROUP_SIZE; head++) {
    const cur = queue[head]!;
    for (const g of realGens) {
      const nextPerm = new Array<number>(rank);
      for (let k = 0; k < rank; k++) nextPerm[k] = cur.perm[g.perm[k]!]!;
      const nextSign: 1 | -1 = (cur.sign * g.sign) as 1 | -1;
      const key = nextPerm.join(',');
      if (!visited.has(key)) {
        const rec: SignedPerm = { perm: nextPerm, sign: nextSign };
        visited.set(key, rec);
        queue.push(rec);
        if (visited.size >= MAX_GROUP_SIZE) break;
      }
    }
  }
  return [...visited.values()];
}

function canonicalizeMonomial(m: TensorMonomial): {
  key: string;
  sign: 1 | -1;
  canonical: TensorMonomial;
} | null {
  const nFactors = m.factors.length;
  const origOffsets: number[] = [];
  let acc = 0;
  for (const f of m.factors) {
    origOffsets.push(acc);
    acc += f.dims.length;
  }

  // Group factor indices by canonical key `(name, dims)` and sort groups deterministically.
  const sortedIndices = Array.from({ length: nFactors }, (_, i) => i).sort((a, b) => {
    const fa = m.factors[a]!;
    const fb = m.factors[b]!;
    if (fa.name !== fb.name) return fa.name < fb.name ? -1 : 1;
    const da = fa.dims.join(',');
    const db = fb.dims.join(',');
    return da < db ? -1 : da > db ? 1 : a - b;
  });

  // Collect permutations of identical factor groups (capped to prevent explosion).
  const factorOrders: number[][] = [[]];
  let idx = 0;
  while (idx < nFactors) {
    let end = idx + 1;
    const ref = m.factors[sortedIndices[idx]!]!;
    while (
      end < nFactors &&
      m.factors[sortedIndices[end]!]!.name === ref.name &&
      m.factors[sortedIndices[end]!]!.dims.join(',') === ref.dims.join(',')
    ) {
      end++;
    }
    const group = sortedIndices.slice(idx, end);
    const groupPerms: number[][] = [];
    if (group.length <= 4) {
      forEachPermutation(group.length, (p) => {
        groupPerms.push(p.map((pi) => group[pi]!));
      });
    } else {
      groupPerms.push(group);
    }
    const nextOrders: number[][] = [];
    for (const prefix of factorOrders) {
      for (const gp of groupPerms) {
        nextOrders.push([...prefix, ...gp]);
        if (nextOrders.length >= 64) break;
      }
      if (nextOrders.length >= 64) break;
    }
    factorOrders.length = 0;
    factorOrders.push(...nextOrders);
    idx = end;
  }

  // Build per-factor local symmetry groups.
  const localGroups = m.factors.map((f) => generateNonConjugatingGroup(f.symmetry, f.dims.length));
  for (const lg of localGroups) {
    if (lg.length === 0) return null; // ZeroSymmetric factor
  }

  // Enumerate symmetry orbit (factor reorderings × local factor symmetries), capped for safety.
  const seenSignatures = new Map<string, 1 | -1>();
  let bestKey: string | null = null;
  let bestSign: 1 | -1 = 1;
  let bestMonomial: TensorMonomial | null = null;
  let statesVisited = 0;
  const MAX_STATES = 4096;

  for (const order of factorOrders) {
    const newFactors = order.map((origI) => m.factors[origI]!);
    const newOffsets: number[] = [];
    let newAcc = 0;
    for (const f of newFactors) {
      newOffsets.push(newAcc);
      newAcc += f.dims.length;
    }
    const origFactorToNewPos = new Array<number>(nFactors);
    order.forEach((origI, newPos) => {
      origFactorToNewPos[origI] = newPos;
    });

    const chosenLocal = new Array<SignedPerm>(nFactors);
    const searchLocal = (fi: number, runningSign: 1 | -1): boolean => {
      if (statesVisited >= MAX_STATES) return false;
      if (fi === nFactors) {
        statesVisited++;
        // Build slot map: old global slot -> new global slot
        const slotMap = new Array<number>(acc);
        for (let origF = 0; origF < nFactors; origF++) {
          const rankF = m.factors[origF]!.dims.length;
          const oldBase = origOffsets[origF]!;
          const newPos = origFactorToNewPos[origF]!;
          const newBase = newOffsets[newPos]!;
          const lp = chosenLocal[origF]!.perm;
          for (let localAx = 0; localAx < rankF; localAx++) {
            slotMap[oldBase + localAx] = newBase + lp[localAx]!;
          }
        }
        const mappedPairs: Array<[number, number]> = m.pairs.map(([a, b]) => {
          const na = slotMap[a]!;
          const nb = slotMap[b]!;
          return na < nb ? [na, nb] : [nb, na];
        });
        mappedPairs.sort((p1, p2) => (p1[0] !== p2[0] ? p1[0] - p2[0] : p1[1] - p2[1]));
        const mappedFree = m.freeOrder.map((s) => slotMap[s]!);

        const factorSig = newFactors.map((f) => `${f.name}[${f.dims.join(',')}]`).join('*');
        const pairSig = mappedPairs.map(([a, b]) => `${a}:${b}`).join(',');
        const freeSig = mappedFree.join(',');
        const sig = `${factorSig}|${pairSig}|${freeSig}`;

        const prevSign = seenSignatures.get(sig);
        if (prevSign !== undefined && prevSign !== runningSign) {
          // Equivalent representation with opposite sign => identically zero!
          return true;
        }
        seenSignatures.set(sig, runningSign);

        if (bestKey === null || sig < bestKey) {
          bestKey = sig;
          bestSign = runningSign;
          bestMonomial = {
            coeff: 1,
            factors: newFactors,
            pairs: mappedPairs,
            freeOrder: mappedFree,
          };
        }
        return false;
      }

      for (const sp of localGroups[fi]!) {
        chosenLocal[fi] = sp;
        const nextSign: 1 | -1 = (runningSign * sp.sign) as 1 | -1;
        if (searchLocal(fi + 1, nextSign)) return true;
        if (statesVisited >= MAX_STATES) return false;
      }
      return false;
    };

    if (searchLocal(0, 1)) {
      return null; // Vanishes identically by symmetry
    }
  }

  if (bestKey === null || bestMonomial === null) return null;
  return { key: bestKey, sign: bestSign, canonical: bestMonomial };
}

/**
 * Simplify a symbolic tensor expression using algebraic expansion, index
 * canonicalization, and declared tensor symmetries (Wolfram `TensorReduce[expr]`).
 *
 * Automatically proves identities such as `A + A^T = 0` for antisymmetric `A`,
 * `Tr(A) = 0` for antisymmetric `A`, `Tr(A^T) = Tr(A)`, `Tr(AB) = Tr(BA)`,
 * `(AB)^T = B^T A^T`, and vanishing double contractions of symmetric with
 * antisymmetric tensors.
 */
export function tensorReduce(expr: Tensor): Tensor;
export function tensorReduce(expr: TensorExpr): TensorExpr;
export function tensorReduce(expr: Tensor | TensorExpr): Tensor | TensorExpr {
  if (expr instanceof Tensor) return expr.clone();
  if (!isTensorExpr(expr)) {
    throw new TypeError('tensorReduce: expected a TensorExpr or Tensor');
  }
  const dims = tensorDimensions(expr);
  const expanded = expandToMonomials(expr);
  const combined = new Map<string, { coeff: number; monomial: TensorMonomial }>();

  for (const m of expanded) {
    const canon = canonicalizeMonomial(m);
    if (canon === null) continue;
    const signedCoeff = m.coeff * canon.sign;
    const existing = combined.get(canon.key);
    if (existing === undefined) {
      combined.set(canon.key, { coeff: signedCoeff, monomial: canon.canonical });
    } else {
      existing.coeff += signedCoeff;
    }
  }

  const surviving: TensorMonomial[] = [];
  for (const [, entry] of [...combined.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (Math.abs(entry.coeff) > 1e-15) {
      surviving.push({ ...entry.monomial, coeff: entry.coeff });
    }
  }

  return monomialsToExpr(surviving, dims);
}

/**
 * Numerically evaluate a symbolic {@link TensorExpr} by substituting concrete
 * {@link Tensor} values from `bindings`.
 */
export function evaluateTensorExpr(
  expr: TensorExpr,
  bindings: Readonly<Record<string, Tensor>>
): Tensor {
  if (!isTensorExpr(expr)) {
    throw new TypeError('evaluateTensorExpr: expected a TensorExpr');
  }
  switch (expr.kind) {
    case 'zero':
      return Tensor.zeros(expr.dims);
    case 'symbol': {
      const bound = bindings[expr.name];
      if (!(bound instanceof Tensor)) {
        throw new Error(`evaluateTensorExpr: missing Tensor binding for symbol '${expr.name}'`);
      }
      if (
        bound.shape.length !== expr.dims.length ||
        bound.shape.some((d, i) => d !== expr.dims[i])
      ) {
        throw new RangeError(
          `evaluateTensorExpr: binding '${expr.name}' has shape [${bound.shape}], expected [${expr.dims}]`
        );
      }
      return bound;
    }
    case 'scale':
      return evaluateTensorExpr(expr.expr, bindings).scale(expr.factor);
    case 'add': {
      let acc = evaluateTensorExpr(expr.terms[0]!, bindings);
      for (let i = 1; i < expr.terms.length; i++) {
        acc = acc.add(evaluateTensorExpr(expr.terms[i]!, bindings));
      }
      return acc;
    }
    case 'product': {
      const evals = expr.factors.map((f) => evaluateTensorExpr(f, bindings));
      if (evals.length === 1) return evals[0]!;
      const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let cursor = 0;
      const inSubs: string[] = [];
      let outSub = '';
      for (const t of evals) {
        let s = '';
        for (let k = 0; k < t.shape.length; k++) {
          const ch = letters[cursor++]!;
          s += ch;
          outSub += ch;
        }
        inSubs.push(s);
      }
      return Tensor.einsum(`${inSubs.join(',')}->${outSub}`, evals);
    }
    case 'transpose':
      return evaluateTensorExpr(expr.expr, bindings).transpose(expr.perm);
    case 'contract': {
      const innerT = evaluateTensorExpr(expr.expr, bindings);
      return tensorContract(innerT, expr.pairs);
    }
  }
}
