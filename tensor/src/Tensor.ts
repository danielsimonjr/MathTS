/**
 * Tensor — rank-N, row-major dense tensor supporting 14 NumPy-aligned dtypes
 * (`'float64'` default, `'float32'`, `'float16'`, `'int8'`..`'int64'`,
 * `'uint8'`..`'uint64'`, `'bool'`, `'complex64'`, `'complex128'`).
 *
 * The compute primitive behind `@danielsimonjr/mathts-tensor`. Construction,
 * elementwise, einsum, matMul, transpose, reshape, and dtype conversion live
 * here. The `'float64'` path preserves zero-copy `Float64Array` storage and
 * zero-overhead fast paths for existing `Tensor` and `autograd` consumers.
 *
 * Heavy ops delegate to the standard packages rather than reinventing them:
 * `matMul` uses matrix's backend-selected multiply (SIMD-WASM for large
 * inputs), and the decompositions (in `operations/`) route through matrix's
 * `svd`/`eig`/`lu`/`qr`/`cholesky`.
 */

import { Complex, isComplex, rowMajorStrides } from '@danielsimonjr/mathts-core';
import { DenseMatrix, backendManager } from '@danielsimonjr/mathts-matrix';
import { assertTensorAllocSize } from './alloc-limit.js';
import {
  arraySize,
  validate,
  type NestedArray as CoreNestedArray,
} from '@danielsimonjr/mathts-core/internal';
import { Index } from './named-index.js';
import { resolveReshapeShape } from './reshape-shape.js';
import { slice as sliceTensor, type SliceRange } from './operations/slice.js';
import { broadcastShape, broadcastOp } from './broadcasting.js';
import { reduceAxes } from './reductions.js';
import {
  einsumPathKernel,
  einsumSpecKernel,
  einsumStringKernel,
  type EinsumOptions,
  type EinsumPathOptions,
  type EinsumPathResult,
  type EinsumSpec,
} from './einsum.js';
import {
  allKernel,
  anyKernel,
  argmaxKernel,
  argminKernel,
  cumprodKernel,
  cumsumKernel,
  stdKernel,
  varKernel,
  type AxisReductionOptions,
  type CumulativeOptions,
  type VarianceOptions,
} from './operations/ndarray/reductions.js';
import {
  argpartitionKernel,
  argsortKernel,
  nonzeroKernel,
  partitionKernel,
  searchsortedKernel,
  sortKernel,
  type SearchSortedSide,
} from './operations/ndarray/order.js';
import {
  chooseKernel,
  clipKernel,
  compressKernel,
  conjKernel,
  putKernel,
  ravelKernel,
  repeatKernel,
  resizeKernel,
  roundKernel,
  squeezeKernel,
  swapaxesKernel,
  takeKernel,
  type IndexModeOptions,
} from './operations/ndarray/elementwise-indexing.js';
import type { IndexMode, SortOptions } from './operations/ndarray/helpers.js';
import {
  allocTypedArray,
  convertContiguousTypedArray,
  copyStridedToContiguous,
  expectedTypedArrayName,
  extractFloat64Data,
  inferTypedArrayDtype,
  isBigIntDtype,
  isComplexDtype,
  isFloatDtype,
  isMatchingTypedArray,
  itemsizeOf,
  normalizeDtype,
  promoteTwoDtypes,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  slotsPerElement,
  trueDivideDtype,
  writeLogicalElement,
  type NestedTensorValue,
  type TensorDtype,
  type TensorDtypeInput,
  type TensorScalarInput,
  type TensorScalarValue,
  type TensorTypedArray,
} from './dtype-core.js';
import {
  absTensorKernel,
  realUnaryTensorKernel,
  resolveMathWasmOp,
  secScalar,
  tryWasmUnaryFloat64,
} from './elementwise-wasm.js';

export type {
  EinsumOptimizeMode,
  EinsumOptions,
  EinsumPathOptions,
  EinsumPathResult,
  EinsumPathStep,
  EinsumSpec,
} from './einsum.js';
export type {
  AxisReductionOptions,
  CumulativeOptions,
  VarianceOptions,
} from './operations/ndarray/reductions.js';
export type { SearchSortedSide } from './operations/ndarray/order.js';
export type { IndexModeOptions } from './operations/ndarray/elementwise-indexing.js';
export type { IndexMode, SortKind, SortOptions } from './operations/ndarray/helpers.js';
export type {
  TensorDtype,
  TensorDtypeAlias,
  TensorDtypeInput,
  TensorTypedArray,
  TensorScalarValue,
  TensorScalarInput,
  NestedTensorValue,
} from './dtype-core.js';

/** Optional row-major view and dtype metadata (default: offset 0, C-contiguous strides, `'float64'`). */
export interface TensorStorage {
  readonly offset?: number;
  readonly strides?: ReadonlyArray<number>;
  /** Explicit dtype tag when supplying a native typed array other than `Float64Array`. */
  readonly dtype?: TensorDtypeInput;
}

/** Options accepted by {@link Tensor.fromArray}. */
export interface TensorFromArrayOptions {
  /** Target shape (inferred from nested arrays or typed-array length when omitted). */
  readonly shape?: ReadonlyArray<number>;
  /** Target dtype (inferred from input elements or typed-array class when omitted). */
  readonly dtype?: TensorDtypeInput;
  /** Optional per-axis named-index labels. */
  readonly axisLabels?: ReadonlyArray<Index>;
}

/**
 * Consolidated onto `@danielsimonjr/mathts-core`'s generic `NestedArray<T>`,
 * specialised to `number` — see `docs/Architecture/duplicate-symbols.json`.
 */
export type NestedArray = CoreNestedArray<number>;

const TAPED_OPS: ReadonlySet<string> = new Set([
  'add',
  'sub',
  'mul',
  'matmul',
  'contract',
  'tensordot',
]);
const DUAL_OPS: ReadonlySet<string> = new Set(['add', 'sub', 'mul']);

function autogradHint(kind: 'TapedTensor' | 'DualTensor', op: string, ops: ReadonlySet<string>) {
  const name = op.replace(/_$/, '');
  const factory =
    kind === 'TapedTensor'
      ? 'TapedTensor.fromTensorAsInput(tensor, tape)'
      : 'DualTensor.fromTensor(tensor)';
  return ops.has(name)
    ? `Wrap this Tensor with ${factory} and call ${kind}.${name}.`
    : `${kind} has no ${name} op; compose it from ${[...ops].join(', ')}.`;
}

/**
 * Checks a binary-op operand. A `Tensor` passes through. An autograd value
 * (`TapedTensor`, `DualTensor`) throws a `TypeError`: a plain `Tensor` op would
 * return a tensor with no gradient or tangent and drop the derivative silently.
 */
function asTensorOperand(op: string, other: unknown): Tensor {
  if (other instanceof Tensor) return other;
  if (typeof other === 'object' && other !== null) {
    if ('tape' in other) {
      throw new TypeError(
        `Tensor.${op}: operand is a TapedTensor, so a plain Tensor op would drop its gradient. ` +
          autogradHint('TapedTensor', op, TAPED_OPS)
      );
    }
    if ('tangent' in other) {
      throw new TypeError(
        `Tensor.${op}: operand is a DualTensor, so a plain Tensor op would drop its tangent. ` +
          autogradHint('DualTensor', op, DUAL_OPS)
      );
    }
  }
  throw new TypeError(`Tensor.${op}: operand must be a Tensor`);
}

function isDtypeOptionObject(value: unknown): value is { readonly dtype?: TensorDtypeInput } {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && 'dtype' in value;
}

function parseFactoryShapeAndDtype(
  name: string,
  args: ReadonlyArray<
    | number
    | ReadonlyArray<number>
    | TensorDtypeInput
    | { readonly dtype?: TensorDtypeInput }
    | undefined
  >
): { shape: number[]; dtype: TensorDtype } {
  if (args.length === 0) {
    throw new TypeError(`Tensor.${name}: requires at least one dimension`);
  }
  const first = args[0];
  if (Array.isArray(first)) {
    const shape = [...first];
    for (const d of shape) {
      if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
        throw new RangeError(`Tensor.${name}: shape dimensions must be non-negative integers`);
      }
    }
    const second = args[1];
    const dtype =
      second === undefined
        ? 'float64'
        : isDtypeOptionObject(second) && !('bits' in second)
          ? second.dtype !== undefined
            ? normalizeDtype(second.dtype)
            : 'float64'
          : normalizeDtype(second);
    return { shape, dtype };
  }

  let end = args.length;
  let dtype: TensorDtype = 'float64';
  const last = args[args.length - 1];
  if (typeof last !== 'number') {
    if (isDtypeOptionObject(last) && !('bits' in last)) {
      dtype = last.dtype !== undefined ? normalizeDtype(last.dtype) : 'float64';
    } else {
      dtype = normalizeDtype(last);
    }
    end = args.length - 1;
  }
  if (end === 0) {
    throw new TypeError(`Tensor.${name}: requires at least one dimension`);
  }
  const shape: number[] = [];
  for (let i = 0; i < end; i++) {
    const d = args[i];
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
      throw new RangeError(`Tensor.${name}: shape dimensions must be non-negative integers`);
    }
    shape.push(d);
  }
  return { shape, dtype };
}

function inferNestedShapeAndDtype(
  data: unknown,
  opName: string
): { shape: number[]; leaves: TensorScalarInput[]; inferredDtype: TensorDtype } {
  const leaves: TensorScalarInput[] = [];
  let hasComplex = false;
  let hasBigInt = false;
  let hasNumber = false;
  let hasBool = false;

  const isScalarLeaf = (v: unknown): v is TensorScalarInput =>
    typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || isComplex(v);

  if (isScalarLeaf(data)) {
    leaves.push(data);
    const inferredDtype: TensorDtype = isComplex(data)
      ? 'complex128'
      : typeof data === 'bigint'
        ? 'int64'
        : typeof data === 'boolean'
          ? 'bool'
          : 'float64';
    return { shape: [], leaves, inferredDtype };
  }

  if (!Array.isArray(data)) {
    throw new TypeError(`${opName}: expected a scalar, array, TypedArray, or Tensor`);
  }

  const shape: number[] = [];
  let probe: unknown = data;
  while (Array.isArray(probe)) {
    shape.push(probe.length);
    if (probe.length === 0) break;
    probe = probe[0];
  }

  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (!isScalarLeaf(node)) {
        throw new TypeError(`${opName}: jagged array or non-scalar element at depth ${depth}`);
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
    for (let i = 0; i < node.length; i++) {
      walk(node[i], depth + 1);
    }
  };
  walk(data, 0);

  let inferredDtype: TensorDtype = 'float64';
  if (hasComplex) inferredDtype = 'complex128';
  else if (hasNumber) inferredDtype = 'float64';
  else if (hasBigInt) inferredDtype = 'int64';
  else if (hasBool) inferredDtype = 'bool';
  return { shape, leaves, inferredDtype };
}

type BinaryOpKind = 'add' | 'sub' | 'mul' | 'div';

/** Smith's overflow-safe complex division `(ar + ai*i) / (br + bi*i)`. */
function complexDiv(ar: number, ai: number, br: number, bi: number): [number, number] {
  if (Math.abs(br) >= Math.abs(bi)) {
    if (br === 0 && bi === 0) return [ar / 0, ai / 0];
    const r = bi / br;
    const denom = br + bi * r;
    return [(ar + ai * r) / denom, (ai - ar * r) / denom];
  }
  const r = br / bi;
  const denom = bi + br * r;
  return [(ar * r + ai) / denom, (ai * r - ar) / denom];
}

function scalarResultDtype(lhs: TensorDtype, scalar: number, op: BinaryOpKind): TensorDtype {
  if (op === 'div') {
    return isFloatDtype(lhs) ? lhs : 'float64';
  }
  if (isFloatDtype(lhs)) return lhs;
  if (lhs === 'bool') {
    return Number.isInteger(scalar) ? 'int64' : 'float64';
  }
  return Number.isInteger(scalar) ? lhs : 'float64';
}

function evalScalarPair(
  op: BinaryOpKind,
  outDtype: TensorDtype,
  aVal: TensorScalarValue,
  bVal: TensorScalarValue
): TensorScalarValue {
  if (outDtype === 'bool') {
    const ba = scalarToBool(aVal);
    const bb = scalarToBool(bVal);
    if (op === 'add') return ba || bb;
    if (op === 'mul') return ba && bb;
    throw new TypeError(`Tensor.${op}: operation '${op}' is not supported for bool dtype`);
  }
  if (isComplexDtype(outDtype)) {
    const ar = isComplex(aVal) ? aVal.re : scalarToNumber(aVal);
    const ai = isComplex(aVal) ? aVal.im : 0;
    const br = isComplex(bVal) ? bVal.re : scalarToNumber(bVal);
    const bi = isComplex(bVal) ? bVal.im : 0;
    if (op === 'add') return new Complex(ar + br, ai + bi);
    if (op === 'sub') return new Complex(ar - br, ai - bi);
    if (op === 'mul') return new Complex(ar * br - ai * bi, ar * bi + ai * br);
    const [qr, qi] = complexDiv(ar, ai, br, bi);
    return new Complex(qr, qi);
  }
  if (isBigIntDtype(outDtype)) {
    const ba = typeof aVal === 'bigint' ? aVal : BigInt(Math.trunc(scalarToNumber(aVal)));
    const bb = typeof bVal === 'bigint' ? bVal : BigInt(Math.trunc(scalarToNumber(bVal)));
    if (op === 'add') return ba + bb;
    if (op === 'sub') return ba - bb;
    if (op === 'mul') return ba * bb;
  }
  const na = scalarToNumber(aVal);
  const nb = scalarToNumber(bVal);
  if (op === 'add') return na + nb;
  if (op === 'sub') return na - nb;
  if (op === 'mul') return na * nb;
  return na / nb;
}

/**
 * Dense N-dimensional array in row-major (C) order supporting 14 numeric,
 * boolean, and complex dtypes (default `'float64'`).
 *
 * When constructed without an explicit `storage.dtype`:
 * - A `Float64Array` is stored by reference (zero copy).
 * - A `Float32Array` is copied and widened into a `Float64Array` (#941).
 * - Any other typed array or array-like throws `TypeError: data must be a Float64Array`.
 *
 * When `storage.dtype` is specified (or via `Tensor.fromArray`, `Tensor.zeros`,
 * `int32(...)`, `float32(...)`, `tensor.astype(...)`, etc.), the tensor stores
 * its elements directly in the matching native TypedArray (`rawBuffer`).
 *
 * A view (`slice` with a step, an offset or a negative step, or `transpose`)
 * shares `rawBuffer` with its parent.
 */
export class Tensor {
  readonly shape: ReadonlyArray<number>;
  /** Element offset from the start of `rawBuffer` for the logical index [0,…,0]. */
  readonly offset: number;
  /** Per-axis strides in logical elements (defaults to row-major when omitted). */
  readonly strides: number[];
  /** Optional per-axis Index labels. When set, enables `contract`, `replaceIndex`, `axisOf`. */
  readonly axisLabels?: ReadonlyArray<Index>;
  private readonly _dtype: TensorDtype;
  private readonly _rawBuffer: TensorTypedArray;
  private readonly contiguousFlag: boolean;

  constructor(
    shape: ReadonlyArray<number>,
    data: TensorTypedArray,
    axisLabels?: ReadonlyArray<Index>,
    storage?: TensorStorage
  ) {
    let resolvedDtype: TensorDtype = 'float64';
    let rawData: TensorTypedArray;
    if (storage?.dtype === undefined) {
      if (data instanceof Float32Array) {
        rawData = new Float64Array(data);
      } else if (data instanceof Float64Array) {
        rawData = data;
      } else {
        throw new TypeError('Tensor: data must be a Float64Array');
      }
    } else {
      resolvedDtype = normalizeDtype(storage.dtype);
      if (!isMatchingTypedArray(resolvedDtype, data)) {
        throw new TypeError(
          `Tensor: data for dtype '${resolvedDtype}' must be a ${expectedTypedArrayName(resolvedDtype)}`
        );
      }
      rawData = data;
    }

    const size = Tensor.sizeOf(shape);
    const slots = slotsPerElement(resolvedDtype);
    if (slots === 2 && rawData.length % 2 !== 0) {
      throw new Error(
        `Tensor: complex dtype '${resolvedDtype}' requires an even backing length, got ${rawData.length}`
      );
    }
    const logicalCapacity = rawData.length / slots;
    const offset = storage?.offset ?? 0;
    const strides =
      storage?.strides !== undefined ? [...storage.strides] : Tensor.rowMajorStrides(shape);
    if (strides.length !== shape.length) {
      throw new Error(
        `Tensor: strides length ${strides.length} does not match rank ${shape.length}`
      );
    }
    if (storage?.strides === undefined && offset === 0) {
      if (logicalCapacity !== size) {
        throw new Error(
          `Tensor: data length ${rawData.length} does not match shape [${shape}] (size ${size})`
        );
      }
    } else {
      Tensor.validateStorageBounds(shape, logicalCapacity, offset, strides);
    }
    if (axisLabels !== undefined && axisLabels.length !== shape.length) {
      throw new Error(
        `Tensor: axisLabels length ${axisLabels.length} does not match rank ${shape.length}`
      );
    }
    this.shape = shape;
    this._dtype = resolvedDtype;
    this._rawBuffer = rawData;
    this.offset = offset;
    this.strides = strides;
    const want = Tensor.rowMajorStrides(shape);
    this.contiguousFlag =
      offset === 0 &&
      strides.length === want.length &&
      strides.every((st, i) => st === want[i]) &&
      logicalCapacity === size;
    if (axisLabels !== undefined) {
      this.axisLabels = [...axisLabels];
    }
  }

  /** Canonical storage dtype of this tensor (defaults to `'float64'`). */
  get dtype(): TensorDtype {
    return this._dtype;
  }

  /** Number of tensor dimensions / axes (`this.shape.length`, NumPy `ndarray.ndim`). */
  get ndim(): number {
    return this.shape.length;
  }

  /** Total number of logical elements (`Tensor.sizeOf(this.shape)`, NumPy `ndarray.size`). */
  get size(): number {
    return Tensor.sizeOf(this.shape);
  }

  /** Size of one logical element in bytes (NumPy `ndarray.itemsize`). */
  get itemsize(): number {
    return itemsizeOf(this._dtype);
  }

  /** Total bytes consumed by logical elements (`this.size * this.itemsize`, NumPy `ndarray.nbytes`). */
  get nbytes(): number {
    return Tensor.sizeOf(this.shape) * itemsizeOf(this._dtype);
  }

  /**
   * View of this tensor with all axes reversed (NumPy `ndarray.T`).
   * Equivalent to `this.transpose()`.
   */
  get T(): Tensor {
    return this.transpose();
  }

  /**
   * Matrix transpose view swapping the last two axes (NumPy 2.x `ndarray.mT`).
   * Throws `RangeError` if `this.ndim < 2`.
   */
  get mT(): Tensor {
    const rank = this.shape.length;
    if (rank < 2) {
      throw new RangeError(`Tensor.mT: matrix transpose with ndim=${rank} < 2 is undefined`);
    }
    return swapaxesKernel(Tensor, this, rank - 2, rank - 1);
  }

  /**
   * Raw native backing TypedArray, shared with the parent tensor for views.
   * For complex dtypes this is an interleaved `[re0, im0, re1, im1, ...]` array.
   * For `'float16'` this is a `Uint16Array` of IEEE-754 binary16 bit patterns.
   */
  get rawBuffer(): TensorTypedArray {
    return this._rawBuffer;
  }

  /**
   * Contiguous native TypedArray of logical elements. Returns `rawBuffer`
   * directly when C-contiguous, or materializes a contiguous copy for views.
   */
  get rawData(): TensorTypedArray {
    return this.isContiguous() ? this._rawBuffer : this.contiguous()._rawBuffer;
  }

  /**
   * Backing `Float64Array` storage. For `'float64'` tensors this is the raw
   * backing buffer itself (zero copy, shared by views). For other real/integer/
   * boolean dtypes this returns a converted `Float64Array` view of the raw
   * buffer. Throws `TypeError` for complex dtypes.
   */
  get buffer(): Float64Array {
    if (this._dtype === 'float64') {
      return this._rawBuffer as Float64Array;
    }
    if (isComplexDtype(this._dtype)) {
      throw new TypeError(
        `Tensor.buffer: complex dtype '${this._dtype}' cannot be viewed as a real Float64Array; ` +
          `use rawBuffer, toArray(), real(), or imag() instead`
      );
    }
    return convertContiguousTypedArray(this._dtype, this._rawBuffer, 'float64') as Float64Array;
  }

  private static validateStorageBounds(
    shape: ReadonlyArray<number>,
    dataLength: number,
    offset: number,
    strides: ReadonlyArray<number>
  ): void {
    if (Tensor.sizeOf(shape) === 0) return;
    if (shape.length === 0) return;
    let maxIndex = offset;
    for (let k = 0; k < shape.length; k++) {
      maxIndex += (shape[k]! - 1) * strides[k]!;
    }
    if (maxIndex < 0 || maxIndex >= dataLength) {
      throw new Error(
        `Tensor: storage view extends past data buffer (max index ${maxIndex}, length ${dataLength})`
      );
    }
  }

  static sizeOf(shape: ReadonlyArray<number>): number {
    return shape.reduce((a, b) => a * b, 1);
  }

  /** Row-major stride vector; forwards to `rowMajorStrides` in `@danielsimonjr/mathts-core`. */
  static rowMajorStrides(shape: ReadonlyArray<number>): number[] {
    return rowMajorStrides(shape);
  }

  /**
   * Construct a {@link Tensor} from a nested JS array, TypedArray, scalar, or
   * existing `Tensor`, with optional target `dtype`, `shape`, and `axisLabels`.
   *
   * When `dtype` is omitted, infers the dtype from a TypedArray/Tensor input,
   * from leaf values (`Complex` → `'complex128'`, `bigint` → `'int64'`, all
   * `boolean` → `'bool'`, otherwise `'float64'`), defaulting empty arrays to `'float64'`.
   */
  static fromArray(
    input: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue,
    options?: TensorDtypeInput | TensorFromArrayOptions
  ): Tensor {
    let targetDtypeInput: TensorDtypeInput | undefined;
    let explicitShape: ReadonlyArray<number> | undefined;
    let axisLabels: ReadonlyArray<Index> | undefined;

    if (options !== undefined) {
      if (
        typeof options === 'string' ||
        typeof options === 'function' ||
        ('bits' in options && 'dtype' in options)
      ) {
        targetDtypeInput = options;
      } else {
        targetDtypeInput = options.dtype;
        explicitShape = options.shape;
        axisLabels = options.axisLabels;
      }
    }

    if (input instanceof Tensor) {
      const targetDtype =
        targetDtypeInput !== undefined ? normalizeDtype(targetDtypeInput) : input.dtype;
      const converted = input.astype(targetDtype);
      const finalShape = explicitShape !== undefined ? [...explicitShape] : [...converted.shape];
      if (Tensor.sizeOf(finalShape) !== converted.size) {
        throw new Error(
          `Tensor.fromArray: target shape [${finalShape}] does not match element count ${converted.size}`
        );
      }
      return new Tensor(finalShape, converted._rawBuffer, axisLabels ?? converted.axisLabels, {
        dtype: targetDtype,
      });
    }

    const typedDtype = inferTypedArrayDtype(input);
    if (typedDtype !== null) {
      const targetDtype =
        targetDtypeInput !== undefined ? normalizeDtype(targetDtypeInput) : typedDtype;
      const src =
        input instanceof Uint8ClampedArray ? new Uint8Array(input) : (input as TensorTypedArray);
      const finalShape = explicitShape !== undefined ? [...explicitShape] : [src.length];
      if (Tensor.sizeOf(finalShape) !== src.length) {
        throw new Error(
          `Tensor.fromArray: shape [${finalShape}] does not match typed array length ${src.length}`
        );
      }
      const out = convertContiguousTypedArray(typedDtype, src, targetDtype);
      return new Tensor(finalShape, out, axisLabels, { dtype: targetDtype });
    }

    const {
      shape: inferredShape,
      leaves,
      inferredDtype,
    } = inferNestedShapeAndDtype(input, 'Tensor.fromArray');
    const targetDtype =
      targetDtypeInput !== undefined ? normalizeDtype(targetDtypeInput) : inferredDtype;
    const finalShape = explicitShape !== undefined ? [...explicitShape] : inferredShape;
    const expectedSize = Tensor.sizeOf(finalShape);
    if (leaves.length !== expectedSize) {
      throw new Error(
        `Tensor.fromArray: shape [${finalShape}] (size ${expectedSize}) does not match ${leaves.length} input element(s)`
      );
    }
    const out = allocTypedArray(targetDtype, expectedSize);
    for (let i = 0; i < expectedSize; i++) {
      writeLogicalElement(targetDtype, out, i, leaves[i]!);
    }
    return new Tensor(finalShape, out, axisLabels, { dtype: targetDtype });
  }

  static fromNested(data: NestedArray): Tensor;
  static fromNested(data: NestedArray, shape: ReadonlyArray<number>): Tensor;
  static fromNested(
    data: NestedArray,
    shape: ReadonlyArray<number> | undefined,
    dtype: TensorDtypeInput
  ): Tensor;
  static fromNested(
    data: NestedArray,
    shape?: ReadonlyArray<number>,
    dtype?: TensorDtypeInput
  ): Tensor {
    const resolvedShape: number[] =
      shape !== undefined
        ? [...shape]
        : typeof data === 'number'
          ? []
          : (() => {
              const inferred = arraySize(data);
              try {
                validate(data, inferred);
              } catch (err) {
                const detail = err instanceof Error ? err.message : 'jagged nested array';
                throw new TypeError(`Tensor.fromNested: ${detail}`);
              }
              return inferred;
            })();

    const size = Tensor.sizeOf(resolvedShape);
    const targetDtype = dtype !== undefined ? normalizeDtype(dtype) : 'float64';
    const out = allocTypedArray(targetDtype, size);
    let cursor = 0;
    const walk = (node: NestedArray, depth: number): void => {
      if (depth === resolvedShape.length) {
        if (typeof node !== 'number') {
          throw new Error(`Tensor.fromNested: expected a number at depth ${depth}`);
        }
        if (targetDtype === 'float64') {
          (out as Float64Array)[cursor++] = node;
        } else {
          writeLogicalElement(targetDtype, out, cursor++, node);
        }
        return;
      }
      if (!Array.isArray(node) || node.length !== resolvedShape[depth]) {
        throw new Error(`Tensor.fromNested: shape mismatch at depth ${depth}`);
      }
      for (const child of node) walk(child, depth + 1);
    };
    walk(data, 0);
    if (cursor !== size) throw new Error(`Tensor.fromNested: filled ${cursor} of ${size}`);
    return new Tensor(resolvedShape, out, undefined, { dtype: targetDtype });
  }

  /** Construct an `n × n` identity tensor (defaults to `'float64'`). */
  static identity(n: number, dtype?: TensorDtypeInput): Tensor {
    return Tensor.eye(n, n, 0, dtype);
  }

  /**
   * Construct an `n × m` 2-D tensor with ones on the `k`-th diagonal and zeros
   * elsewhere (NumPy `eye`). Defaults to `m = n`, `k = 0`, `dtype = 'float64'`.
   */
  static eye(n: number, m?: number, k = 0, dtype?: TensorDtypeInput): Tensor {
    const cols = m ?? n;
    if (!Number.isInteger(n) || n < 0 || !Number.isInteger(cols) || cols < 0) {
      throw new RangeError(
        `Tensor.eye: dimensions must be non-negative integers, got [${n}, ${cols}]`
      );
    }
    if (!Number.isInteger(k)) {
      throw new RangeError(`Tensor.eye: diagonal offset k must be an integer, got ${k}`);
    }
    const targetDtype = dtype !== undefined ? normalizeDtype(dtype) : 'float64';
    assertTensorAllocSize('Tensor.eye', [n, cols]);
    const out = allocTypedArray(targetDtype, n * cols);
    for (let i = 0; i < n; i++) {
      const j = i + k;
      if (j >= 0 && j < cols) {
        if (targetDtype === 'float64') {
          (out as Float64Array)[i * cols + j] = 1;
        } else {
          writeLogicalElement(targetDtype, out, i * cols + j, 1);
        }
      }
    }
    return new Tensor([n, cols], out, undefined, { dtype: targetDtype });
  }

  /** Construct a zero-filled tensor (defaults to `'float64'`). */
  static zeros(shape: ReadonlyArray<number>, dtype?: TensorDtypeInput): Tensor;
  static zeros(...shape: number[]): Tensor;
  static zeros(...args: [...number[], { readonly dtype?: TensorDtypeInput }]): Tensor;
  static zeros(
    ...args: ReadonlyArray<
      | number
      | ReadonlyArray<number>
      | TensorDtypeInput
      | { readonly dtype?: TensorDtypeInput }
      | undefined
    >
  ): Tensor {
    const { shape, dtype } = parseFactoryShapeAndDtype('zeros', args);
    assertTensorAllocSize('Tensor.zeros', shape);
    const size = Tensor.sizeOf(shape);
    return new Tensor(shape, allocTypedArray(dtype, size), undefined, { dtype });
  }

  /** Construct a ones-filled tensor (defaults to `'float64'`). */
  static ones(shape: ReadonlyArray<number>, dtype?: TensorDtypeInput): Tensor;
  static ones(...shape: number[]): Tensor;
  static ones(...args: [...number[], { readonly dtype?: TensorDtypeInput }]): Tensor;
  static ones(
    ...args: ReadonlyArray<
      | number
      | ReadonlyArray<number>
      | TensorDtypeInput
      | { readonly dtype?: TensorDtypeInput }
      | undefined
    >
  ): Tensor {
    const { shape, dtype } = parseFactoryShapeAndDtype('ones', args);
    assertTensorAllocSize('Tensor.ones', shape);
    const size = Tensor.sizeOf(shape);
    const out = allocTypedArray(dtype, size);
    if (dtype === 'float64') {
      (out as Float64Array).fill(1);
    } else {
      for (let i = 0; i < size; i++) writeLogicalElement(dtype, out, i, 1);
    }
    return new Tensor(shape, out, undefined, { dtype });
  }

  /** Construct a tensor filled with `value` (defaults to `'float64'`). */
  static full(
    shape: ReadonlyArray<number>,
    value: TensorScalarInput,
    dtype?: TensorDtypeInput
  ): Tensor {
    const targetDtype = dtype !== undefined ? normalizeDtype(dtype) : 'float64';
    assertTensorAllocSize('Tensor.full', shape);
    const size = Tensor.sizeOf(shape);
    const out = allocTypedArray(targetDtype, size);
    if (targetDtype === 'float64' && typeof value === 'number') {
      (out as Float64Array).fill(value);
    } else {
      for (let i = 0; i < size; i++) writeLogicalElement(targetDtype, out, i, value);
    }
    return new Tensor([...shape], out, undefined, { dtype: targetDtype });
  }

  /** Uninitialized buffer (zero-filled in JS; supports all dtypes, defaults to `'float64'`). */
  static empty(shape: ReadonlyArray<number>, dtype?: TensorDtypeInput): Tensor;
  static empty(...shape: number[]): Tensor;
  static empty(...args: [...number[], { readonly dtype?: TensorDtypeInput }]): Tensor;
  static empty(
    ...args: ReadonlyArray<
      | number
      | ReadonlyArray<number>
      | TensorDtypeInput
      | { readonly dtype?: TensorDtypeInput }
      | undefined
    >
  ): Tensor {
    const { shape, dtype } = parseFactoryShapeAndDtype('empty', args);
    assertTensorAllocSize('Tensor.empty', shape);
    const size = Tensor.sizeOf(shape);
    return new Tensor(shape, allocTypedArray(dtype, size), undefined, { dtype });
  }

  /**
   * Half-open range, length `ceil((stop - start) / step)` like NumPy, then
   * clamped at 0. A zero step throws. A step whose sign does not point from
   * start toward stop is an empty tensor, not an error.
   */
  static arange(stop: number, options?: { readonly dtype?: TensorDtypeInput }): Tensor;
  static arange(start: number, stop: number, step?: number, dtype?: TensorDtypeInput): Tensor;
  static arange(
    start: number,
    stopOrOpts?: number | { readonly dtype?: TensorDtypeInput },
    step = 1,
    dtype?: TensorDtypeInput
  ): Tensor {
    let s = start;
    let e: number;
    let resolvedDtype: TensorDtype = 'float64';
    if (stopOrOpts === undefined) {
      e = start;
      s = 0;
    } else if (typeof stopOrOpts === 'object') {
      e = start;
      s = 0;
      if (stopOrOpts.dtype !== undefined) resolvedDtype = normalizeDtype(stopOrOpts.dtype);
    } else {
      e = stopOrOpts;
      if (dtype !== undefined) resolvedDtype = normalizeDtype(dtype);
    }
    if (!Number.isFinite(s) || !Number.isFinite(e) || !Number.isFinite(step)) {
      throw new RangeError('Tensor.arange: start, stop, and step must be finite');
    }
    if (step === 0) throw new RangeError('Tensor.arange: step must be non-zero');
    const quot = (e - s) / step;
    const len = quot > 0 ? Math.ceil(quot) : 0;
    assertTensorAllocSize('Tensor.arange', [len]);
    const out = allocTypedArray(resolvedDtype, len);
    if (resolvedDtype === 'float64') {
      const f64 = out as Float64Array;
      for (let i = 0; i < len; i++) {
        f64[i] = s + i * step;
      }
    } else {
      for (let i = 0; i < len; i++) {
        writeLogicalElement(resolvedDtype, out, i, s + i * step);
      }
    }
    return new Tensor([len], out, undefined, { dtype: resolvedDtype });
  }

  /**
   * Return `num` evenly spaced values over the closed interval `[start, stop]`
   * (NumPy `linspace`). Defaults to `num = 50`, `dtype = 'float64'`.
   */
  static linspace(start: number, stop: number, num = 50, dtype?: TensorDtypeInput): Tensor {
    if (!Number.isFinite(start) || !Number.isFinite(stop)) {
      throw new RangeError('Tensor.linspace: start and stop must be finite');
    }
    if (!Number.isInteger(num) || num < 0) {
      throw new RangeError(`Tensor.linspace: num must be a non-negative integer, got ${num}`);
    }
    assertTensorAllocSize('Tensor.linspace', [num]);
    const targetDtype = dtype !== undefined ? normalizeDtype(dtype) : 'float64';
    const out = allocTypedArray(targetDtype, num);
    if (num === 0) {
      return new Tensor([0], out, undefined, { dtype: targetDtype });
    }
    if (num === 1) {
      writeLogicalElement(targetDtype, out, 0, start);
      return new Tensor([1], out, undefined, { dtype: targetDtype });
    }
    const span = stop - start;
    const denom = num - 1;
    if (targetDtype === 'float64') {
      const f64 = out as Float64Array;
      f64[0] = start;
      for (let i = 1; i < denom; i++) {
        f64[i] = start + (span * i) / denom;
      }
      f64[denom] = stop;
    } else {
      writeLogicalElement(targetDtype, out, 0, start);
      for (let i = 1; i < denom; i++) {
        writeLogicalElement(targetDtype, out, i, start + (span * i) / denom);
      }
      writeLogicalElement(targetDtype, out, denom, stop);
    }
    return new Tensor([num], out, undefined, { dtype: targetDtype });
  }

  /**
   * Logical element values in row-major order as a `Float64Array`.
   * For a C-contiguous `'float64'` tensor this is the backing `buffer` itself
   * (writes show through). For a view or non-`'float64'` real/integer/bool
   * tensor it is a new dense `Float64Array` copy. Throws `TypeError` for
   * complex dtypes — use `rawData`, `toArray()`, `real()`, or `imag()`.
   */
  get data(): Float64Array {
    if (this._dtype === 'float64') {
      return this.isContiguous()
        ? (this._rawBuffer as Float64Array)
        : (this.contiguous()._rawBuffer as Float64Array);
    }
    return extractFloat64Data(
      this._dtype,
      this._rawBuffer,
      this.shape,
      this.offset,
      this.strides,
      this.isContiguous()
    );
  }

  /** True when storage is a dense C-contiguous slab (no parent-buffer view aliasing). */
  isContiguous(): boolean {
    return this.contiguousFlag;
  }

  /** Return a row-major C-contiguous copy when this tensor is a non-contiguous view. */
  contiguous(): Tensor {
    if (this.isContiguous()) return this;
    const out = copyStridedToContiguous(
      this._dtype,
      this._rawBuffer,
      this.shape,
      this.offset,
      this.strides
    );
    return new Tensor([...this.shape], out, this.axisLabels, { dtype: this._dtype });
  }

  /**
   * Return a new copy of this tensor cast to `dtype` (NumPy `ndarray.astype`).
   *
   * Integer conversions truncate floats toward zero and wrap modulo `2^bits`,
   * matching NumPy 2.5.5. Casting complex to real discards the imaginary part.
   */
  astype(dtype: TensorDtypeInput): Tensor {
    const target = normalizeDtype(dtype);
    const srcBuf = this.rawData;
    const outBuf = convertContiguousTypedArray(this._dtype, srcBuf, target);
    return new Tensor([...this.shape], outBuf, this.axisLabels, { dtype: target });
  }

  /**
   * Return a fresh C-contiguous native TypedArray copy holding this tensor's
   * logical elements in its native `dtype` representation.
   */
  toTypedArray(): TensorTypedArray {
    if (this.isContiguous()) {
      return this._rawBuffer.slice();
    }
    return copyStridedToContiguous(
      this._dtype,
      this._rawBuffer,
      this.shape,
      this.offset,
      this.strides
    );
  }

  /**
   * Convert this tensor to nested JavaScript arrays (or a scalar for rank-0)
   * preserving native element types (`boolean` for `'bool'`, `bigint` for
   * `'int64'`/`'uint64'`, `Complex` for `'complex64'`/`'complex128'`, `number`
   * for all other dtypes).
   */
  toArray(): NestedTensorValue {
    const raw = this.rawData;
    const rank = this.shape.length;
    if (rank === 0) {
      return readLogicalElement(this._dtype, raw, 0);
    }
    const strides = Tensor.rowMajorStrides(this.shape);
    const build = (depth: number, offset: number): NestedTensorValue => {
      const dim = this.shape[depth]!;
      if (depth === rank - 1) {
        const row: TensorScalarValue[] = [];
        for (let i = 0; i < dim; i++) {
          row.push(readLogicalElement(this._dtype, raw, offset + i));
        }
        return row;
      }
      const out: NestedTensorValue[] = [];
      for (let i = 0; i < dim; i++) {
        out.push(build(depth + 1, offset + i * strides[depth]!));
      }
      return out;
    };
    return build(0, 0);
  }

  private resolveFlatIndex(op: string, indices: ReadonlyArray<number>): number {
    const rank = this.shape.length;
    if (indices.length !== rank) {
      throw new RangeError(
        `Tensor.${op}: expected ${rank} index argument(s) for shape [${this.shape}], got ${indices.length}`
      );
    }
    let flat = this.offset;
    for (let k = 0; k < rank; k++) {
      const rawIdx = indices[k]!;
      const dim = this.shape[k]!;
      if (!Number.isInteger(rawIdx)) {
        throw new RangeError(`Tensor.${op}: index at axis ${k} must be an integer, got ${rawIdx}`);
      }
      const norm = rawIdx < 0 ? rawIdx + dim : rawIdx;
      if (norm < 0 || norm >= dim) {
        throw new RangeError(
          `Tensor.${op}: index ${rawIdx} out of bounds for axis ${k} with size ${dim}`
        );
      }
      flat += norm * this.strides[k]!;
    }
    return flat;
  }

  /**
   * Read the logical element at `indices` (supports negative indexing).
   * Returns `boolean` for `'bool'`, `bigint` for 64-bit integer dtypes,
   * `Complex` for complex dtypes, and `number` for all other dtypes.
   */
  get(...indices: number[]): TensorScalarValue {
    const flat = this.resolveFlatIndex('get', indices);
    return readLogicalElement(this._dtype, this._rawBuffer, flat);
  }

  /**
   * Mutate the logical element at `indices` (supports negative indexing),
   * coercing `value` into this tensor's `dtype`.
   */
  set(indices: ReadonlyArray<number>, value: TensorScalarInput): void {
    const flat = this.resolveFlatIndex('set', indices);
    writeLogicalElement(this._dtype, this._rawBuffer, flat, value);
  }

  /**
   * Extract the single scalar value from a size-1 tensor (NumPy `ndarray.item`).
   * Throws an `Error` if `this.size !== 1`.
   */
  item(): TensorScalarValue {
    if (this.size !== 1) {
      throw new Error(
        `Tensor.item: can only convert a tensor of size 1 to a scalar (got size ${this.size})`
      );
    }
    return readLogicalElement(this._dtype, this._rawBuffer, this.offset);
  }

  /**
   * Return the real part of this tensor. For `'complex64'` returns `'float32'`,
   * for `'complex128'` returns `'float64'`, and for real dtypes returns a clone.
   */
  real(): Tensor {
    if (!isComplexDtype(this._dtype)) {
      return this.clone();
    }
    const realDtype = this._dtype === 'complex64' ? 'float32' : 'float64';
    const src = this.rawData as Float32Array | Float64Array;
    const size = this.size;
    const out = realDtype === 'float32' ? new Float32Array(size) : new Float64Array(size);
    for (let i = 0; i < size; i++) out[i] = src[i * 2]!;
    return new Tensor([...this.shape], out, this.axisLabels, { dtype: realDtype });
  }

  /**
   * Return the imaginary part of this tensor. For `'complex64'` returns
   * `'float32'`, for `'complex128'` returns `'float64'`, and for real dtypes
   * returns a zero-filled tensor of the same shape and dtype.
   */
  imag(): Tensor {
    if (!isComplexDtype(this._dtype)) {
      return new Tensor([...this.shape], allocTypedArray(this._dtype, this.size), this.axisLabels, {
        dtype: this._dtype,
      });
    }
    const realDtype = this._dtype === 'complex64' ? 'float32' : 'float64';
    const src = this.rawData as Float32Array | Float64Array;
    const size = this.size;
    const out = realDtype === 'float32' ? new Float32Array(size) : new Float64Array(size);
    for (let i = 0; i < size; i++) out[i] = src[i * 2 + 1]!;
    return new Tensor([...this.shape], out, this.axisLabels, { dtype: realDtype });
  }

  toNested(): NestedArray {
    const values = this.data;
    if (this.shape.length === 0) return values[0];
    const strides = Tensor.rowMajorStrides(this.shape);
    const build = (depth: number, offset: number): NestedArray => {
      if (depth === this.shape.length - 1) {
        const row: number[] = [];
        for (let i = 0; i < this.shape[depth]; i++) row.push(values[offset + i]);
        return row;
      }
      const out: NestedArray[] = [];
      for (let i = 0; i < this.shape[depth]; i++) {
        out.push(build(depth + 1, offset + i * strides[depth]));
      }
      return out;
    };
    return build(0, 0);
  }

  /**
   * Build a rank-2 Tensor from a native DenseMatrix. Bridges the tensor and
   * matrix packages so matrix data can flow into rank-N / autodiff code.
   */
  static fromDenseMatrix(m: DenseMatrix): Tensor {
    return new Tensor([m.rows, m.cols], m.toFloat64Array());
  }

  /**
   * Convert a rank-2 Tensor to a native DenseMatrix. Throws for any other rank.
   */
  toDenseMatrix(): DenseMatrix {
    if (this.shape.length !== 2) {
      throw new Error(
        `Tensor.toDenseMatrix: expected a rank-2 tensor, got rank ${this.shape.length}`
      );
    }
    return new DenseMatrix(this.shape[0], this.shape[1], this.data.slice());
  }

  private sameShape(other: Tensor): boolean {
    return (
      this.shape.length === other.shape.length && this.shape.every((v, i) => v === other.shape[i])
    );
  }

  private typedBinaryOp(op: BinaryOpKind, operand: Tensor | number): Tensor {
    if (typeof operand === 'number') {
      const outDtype = scalarResultDtype(this._dtype, operand, op);
      const src = this.rawData;
      const size = this.size;
      const out = allocTypedArray(outDtype, size);
      for (let i = 0; i < size; i++) {
        const aVal = readLogicalElement(this._dtype, src, i);
        writeLogicalElement(outDtype, out, i, evalScalarPair(op, outDtype, aVal, operand));
      }
      return new Tensor([...this.shape], out, this.axisLabels, { dtype: outDtype });
    }

    const other = asTensorOperand(op, operand);
    const outDtype =
      op === 'div'
        ? trueDivideDtype(this._dtype, other._dtype)
        : promoteTwoDtypes(this._dtype, other._dtype);
    if (outDtype === 'bool' && op === 'sub') {
      throw new TypeError("Tensor.sub: subtraction is not supported for 'bool' dtype");
    }
    const aRaw = this.rawData;
    const bRaw = other.rawData;

    if (this.sameShape(other)) {
      const size = this.size;
      const out = allocTypedArray(outDtype, size);
      for (let i = 0; i < size; i++) {
        const aVal = readLogicalElement(this._dtype, aRaw, i);
        const bVal = readLogicalElement(other._dtype, bRaw, i);
        writeLogicalElement(outDtype, out, i, evalScalarPair(op, outDtype, aVal, bVal));
      }
      return new Tensor([...this.shape], out, this.axisLabels, { dtype: outDtype });
    }

    const outShape = Tensor.broadcastShape(this.shape, other.shape);
    const rank = outShape.length;
    const outSize = Tensor.sizeOf(outShape);
    const aStrides = Tensor.rowMajorStrides(this.shape);
    const bStrides = Tensor.rowMajorStrides(other.shape);
    const aRankOffset = rank - this.shape.length;
    const bRankOffset = rank - other.shape.length;
    const aEff = new Array<number>(rank).fill(0);
    const bEff = new Array<number>(rank).fill(0);
    for (let i = 0; i < rank; i++) {
      const ai = i - aRankOffset;
      if (ai >= 0 && this.shape[ai] !== 1) aEff[i] = aStrides[ai]!;
      const bi = i - bRankOffset;
      if (bi >= 0 && other.shape[bi] !== 1) bEff[i] = bStrides[bi]!;
    }
    const out = allocTypedArray(outDtype, outSize);
    const coords = new Array<number>(rank).fill(0);
    for (let n = 0; n < outSize; n++) {
      let aFlat = 0;
      let bFlat = 0;
      for (let k = 0; k < rank; k++) {
        aFlat += coords[k]! * aEff[k]!;
        bFlat += coords[k]! * bEff[k]!;
      }
      const aVal = readLogicalElement(this._dtype, aRaw, aFlat);
      const bVal = readLogicalElement(other._dtype, bRaw, bFlat);
      writeLogicalElement(outDtype, out, n, evalScalarPair(op, outDtype, aVal, bVal));
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < outShape[k]!) break;
        coords[k] = 0;
      }
    }
    return new Tensor(outShape, out, undefined, { dtype: outDtype });
  }

  add(operand: Tensor | number): Tensor {
    if (this._dtype !== 'float64' || (operand instanceof Tensor && operand._dtype !== 'float64')) {
      return this.typedBinaryOp('add', operand);
    }
    const a = this.data;
    if (typeof operand === 'number') {
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] + operand;
      return new Tensor(this.shape, out, this.axisLabels);
    }
    const other = asTensorOperand('add', operand);
    if (other._dtype !== 'float64') {
      return this.typedBinaryOp('add', other);
    }
    if (this.sameShape(other)) {
      const b = other.data;
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] + b[i];
      return new Tensor(this.shape, out, this.axisLabels);
    }
    return Tensor.broadcastOp(this, other, 'add', (x, y) => x + y);
  }
  sub(operand: Tensor | number): Tensor {
    if (this._dtype !== 'float64' || (operand instanceof Tensor && operand._dtype !== 'float64')) {
      return this.typedBinaryOp('sub', operand);
    }
    const a = this.data;
    if (typeof operand === 'number') {
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] - operand;
      return new Tensor(this.shape, out, this.axisLabels);
    }
    const other = asTensorOperand('sub', operand);
    if (other._dtype !== 'float64') {
      return this.typedBinaryOp('sub', other);
    }
    if (this.sameShape(other)) {
      const b = other.data;
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
      return new Tensor(this.shape, out, this.axisLabels);
    }
    return Tensor.broadcastOp(this, other, 'sub', (x, y) => x - y);
  }
  mul(operand: Tensor | number): Tensor {
    if (typeof operand === 'number') {
      return this.scale(operand);
    }
    const other = asTensorOperand('mul', operand);
    if (this._dtype !== 'float64' || other._dtype !== 'float64') {
      return this.typedBinaryOp('mul', other);
    }
    const a = this.data;
    if (this.sameShape(other)) {
      const b = other.data;
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] * b[i];
      return new Tensor(this.shape, out, this.axisLabels);
    }
    return Tensor.broadcastOp(this, other, 'mul', (x, y) => x * y);
  }
  /** Element-wise division; broadcasts like `mul`. Division by zero follows IEEE-754. */
  div(operand: Tensor | number): Tensor {
    if (this._dtype !== 'float64' || (operand instanceof Tensor && operand._dtype !== 'float64')) {
      return this.typedBinaryOp('div', operand);
    }
    const a = this.data;
    if (typeof operand === 'number') {
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] / operand;
      return new Tensor(this.shape, out, this.axisLabels);
    }
    const other = asTensorOperand('div', operand);
    if (other._dtype !== 'float64') {
      return this.typedBinaryOp('div', other);
    }
    if (this.sameShape(other)) {
      const b = other.data;
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = a[i] / b[i];
      return new Tensor(this.shape, out, this.axisLabels);
    }
    return Tensor.broadcastOp(this, other, 'div', (x, y) => x / y);
  }

  /** Element-wise negation. */
  neg(): Tensor {
    if (this._dtype === 'float64') {
      const a = this.data;
      const out = new Float64Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = -a[i];
      return new Tensor(this.shape, out, this.axisLabels);
    }
    if (this._dtype === 'bool') {
      throw new TypeError("Tensor.neg: unary negation is not supported for 'bool' dtype");
    }
    const src = this.rawData;
    const size = this.size;
    const out = allocTypedArray(this._dtype, size);
    for (let i = 0; i < size; i++) {
      const v = readLogicalElement(this._dtype, src, i);
      if (isComplex(v)) {
        writeLogicalElement(this._dtype, out, i, new Complex(-v.re, -v.im));
      } else if (typeof v === 'bigint') {
        writeLogicalElement(this._dtype, out, i, -v);
      } else {
        writeLogicalElement(this._dtype, out, i, -scalarToNumber(v));
      }
    }
    return new Tensor([...this.shape], out, this.axisLabels, { dtype: this._dtype });
  }

  /**
   * Element-wise absolute value. Routes contiguous `'float64'` tensors through
   * the loaded WASM `array_abs_ptr` kernel inside its policy band (`n >= 1024`).
   */
  abs(): Tensor {
    return absTensorKernel(Tensor, this);
  }

  /**
   * Element-wise sine. Routes contiguous `'float64'` tensors through the loaded
   * WASM `array_sin_ptr` kernel inside its policy band (`16384 <= n < 65536`).
   */
  sin(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'sin', Math.sin);
  }

  /**
   * Element-wise cosine. Routes contiguous `'float64'` tensors through the loaded
   * WASM `array_cos_ptr` kernel inside its policy band (`n >= 16384`).
   */
  cos(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'cos', Math.cos);
  }

  /**
   * Element-wise natural logarithm. Routes contiguous `'float64'` tensors through
   * the loaded WASM `array_log_ptr` kernel inside its policy band (`n >= 16384`).
   */
  log(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'log', Math.log);
  }

  /**
   * Element-wise base-10 logarithm. Routes contiguous `'float64'` tensors through
   * the loaded WASM `array_log10_ptr` kernel inside its policy band (`n >= 1024`).
   */
  log10(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'log10', Math.log10);
  }

  /**
   * Element-wise `log(1 + x)`. Routes contiguous `'float64'` tensors through
   * the loaded WASM `array_log1p_ptr` kernel inside its policy band (`1024 <= n < 16384`).
   */
  log1p(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'log1p', Math.log1p);
  }

  /**
   * Element-wise inverse hyperbolic tangent. Routes contiguous `'float64'` tensors
   * through the loaded WASM `array_atanh_ptr` kernel inside its policy band (`n >= 16384`).
   */
  atanh(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'atanh', Math.atanh);
  }

  /**
   * Element-wise secant (`1 / cos(x)`). Routes contiguous `'float64'` tensors
   * through the loaded WASM `array_sec_ptr` kernel inside its policy band (`16384 <= n < 1048576`).
   */
  sec(): Tensor {
    return realUnaryTensorKernel(Tensor, this, 'sec', secScalar);
  }

  /** Apply `f` to every element, returning a new tensor of the same shape (labels preserved). */
  map(f: (x: number, index: number) => number): Tensor {
    if (this._dtype === 'float64' && this.isContiguous()) {
      const wasmOp = resolveMathWasmOp(f);
      if (wasmOp !== undefined) {
        const wasmOut = tryWasmUnaryFloat64(wasmOp, this._rawBuffer as Float64Array);
        if (wasmOut !== null) {
          return new Tensor([...this.shape], wasmOut, this.axisLabels);
        }
      }
    }
    const a = this.data;
    const out = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = f(a[i], i);
    return new Tensor(this.shape, out, this.axisLabels);
  }

  /** Deep copy: independent data buffer; shape, dtype, and axisLabels are carried over. */
  clone(): Tensor {
    const c = this.contiguous();
    return new Tensor([...this.shape], c._rawBuffer.slice(), this.axisLabels, {
      dtype: this._dtype,
    });
  }

  /** Visit each logical element and write `fn(current)` back through strides. */
  private writeEach(fn: (current: number) => number): void {
    const size = Tensor.sizeOf(this.shape);
    const rank = this.shape.length;
    if (size === 0) return;
    if (this._dtype === 'float64') {
      const buf = this._rawBuffer as Float64Array;
      if (this.isContiguous()) {
        for (let i = 0; i < size; i++) buf[i] = fn(buf[i]!);
        return;
      }
      const coords = new Array<number>(rank).fill(0);
      for (let flat = 0; flat < size; flat++) {
        let idx = this.offset;
        for (let k = 0; k < rank; k++) idx += coords[k]! * this.strides[k]!;
        buf[idx] = fn(buf[idx]!);
        for (let k = rank - 1; k >= 0; k--) {
          if (++coords[k]! < this.shape[k]!) break;
          coords[k] = 0;
        }
      }
      return;
    }
    if (this.isContiguous()) {
      for (let i = 0; i < size; i++) {
        const cur = scalarToNumber(readLogicalElement(this._dtype, this._rawBuffer, i));
        writeLogicalElement(this._dtype, this._rawBuffer, i, fn(cur));
      }
      return;
    }
    const coords = new Array<number>(rank).fill(0);
    for (let flat = 0; flat < size; flat++) {
      let idx = this.offset;
      for (let k = 0; k < rank; k++) idx += coords[k]! * this.strides[k]!;
      const cur = scalarToNumber(readLogicalElement(this._dtype, this._rawBuffer, idx));
      writeLogicalElement(this._dtype, this._rawBuffer, idx, fn(cur));
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < this.shape[k]!) break;
        coords[k] = 0;
      }
    }
  }

  /**
   * In-place binary op. `other` broadcasts into `this` (NumPy). A result shape
   * other than `this.shape` throws; `this` is never expanded.
   */
  private inplaceBinary(
    op: 'add_' | 'mul_',
    operand: Tensor | number,
    combine: (current: number, rhs: number) => number
  ): this {
    if (typeof operand === 'number') {
      this.writeEach((v) => combine(v, operand));
      return this;
    }
    const other = asTensorOperand(op, operand);
    let outShape: number[];
    try {
      outShape = Tensor.broadcastShape(this.shape, other.shape);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      throw new Error(`Tensor.${op}: ${detail}`);
    }
    if (outShape.length !== this.shape.length || outShape.some((dim, i) => dim !== this.shape[i])) {
      throw new Error(
        `Tensor.${op}: cannot broadcast [${other.shape}] into [${this.shape}] in place`
      );
    }
    if (
      this._dtype === 'float64' &&
      other._dtype === 'float64' &&
      this.sameShape(other) &&
      this.isContiguous() &&
      other.isContiguous()
    ) {
      const b = other._rawBuffer as Float64Array;
      const buf = this._rawBuffer as Float64Array;
      for (let i = 0; i < buf.length; i++) buf[i] = combine(buf[i]!, b[i]!);
      return this;
    }
    const rank = this.shape.length;
    const otherRank = other.shape.length;
    const coords = new Array<number>(rank).fill(0);
    const size = Tensor.sizeOf(this.shape);
    for (let flat = 0; flat < size; flat++) {
      let selfIdx = this.offset;
      let otherIdx = other.offset;
      for (let k = 0; k < rank; k++) {
        selfIdx += coords[k]! * this.strides[k]!;
        const otherAxis = k - (rank - otherRank);
        if (otherAxis >= 0 && other.shape[otherAxis] !== 1) {
          otherIdx += coords[k]! * other.strides[otherAxis]!;
        }
      }
      if (this._dtype === 'float64' && other._dtype === 'float64') {
        const selfBuf = this._rawBuffer as Float64Array;
        const otherBuf = other._rawBuffer as Float64Array;
        selfBuf[selfIdx] = combine(selfBuf[selfIdx]!, otherBuf[otherIdx]!);
      } else {
        const cur = scalarToNumber(readLogicalElement(this._dtype, this._rawBuffer, selfIdx));
        const rhs = scalarToNumber(readLogicalElement(other._dtype, other._rawBuffer, otherIdx));
        writeLogicalElement(this._dtype, this._rawBuffer, selfIdx, combine(cur, rhs));
      }
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < this.shape[k]!) break;
        coords[k] = 0;
      }
    }
    return this;
  }

  fill_(value: TensorScalarInput): this {
    const size = Tensor.sizeOf(this.shape);
    if (size === 0) return this;
    if (this._dtype === 'float64' && typeof value === 'number') {
      this.writeEach(() => value);
      return this;
    }
    const rank = this.shape.length;
    if (this.isContiguous()) {
      for (let i = 0; i < size; i++) writeLogicalElement(this._dtype, this._rawBuffer, i, value);
      return this;
    }
    const coords = new Array<number>(rank).fill(0);
    for (let flat = 0; flat < size; flat++) {
      let idx = this.offset;
      for (let k = 0; k < rank; k++) idx += coords[k]! * this.strides[k]!;
      writeLogicalElement(this._dtype, this._rawBuffer, idx, value);
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < this.shape[k]!) break;
        coords[k] = 0;
      }
    }
    return this;
  }

  add_(other: Tensor | number, alpha = 1): this {
    return this.inplaceBinary('add_', other, (v, rhs) => v + alpha * rhs);
  }

  mul_(other: Tensor | number): this {
    return this.inplaceBinary('mul_', other, (v, rhs) => v * rhs);
  }

  /** Inner product of two rank-1 tensors (PyTorch `dot`). */
  dot(operand: Tensor): number {
    const other = asTensorOperand('dot', operand);
    if (this.shape.length !== 1 || other.shape.length !== 1) {
      throw new Error('Tensor.dot: both operands must be rank-1');
    }
    if (this.shape[0] !== other.shape[0]) {
      throw new Error(`Tensor.dot: length mismatch ${this.shape[0]} vs ${other.shape[0]}`);
    }
    const a = this.contiguous().data;
    const b = other.data;
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i]! * b[i]!;
    return sum;
  }

  /** 3-vector cross product (PyTorch `cross` for length-3 vectors). */
  cross(operand: Tensor): Tensor {
    const other = asTensorOperand('cross', operand);
    if (this.shape.length !== 1 || other.shape.length !== 1 || this.shape[0] !== 3) {
      throw new Error('Tensor.cross: both operands must be rank-1 vectors of length 3');
    }
    if (other.shape[0] !== 3) {
      throw new Error('Tensor.cross: both operands must be rank-1 vectors of length 3');
    }
    const a = this.contiguous().data;
    const b = other.data;
    const out = new Float64Array([
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ]);
    return new Tensor([3], out);
  }

  /**
   * Extract a sub-tensor by per-axis slice ranges (NumPy-style); see {@link sliceTensor}.
   */
  slice(ranges: (SliceRange | null)[]): Tensor {
    return sliceTensor(this, ranges);
  }

  scale(k: number): Tensor {
    if (this._dtype !== 'float64') {
      return this.typedBinaryOp('mul', k);
    }
    const a = this.data;
    const out = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] * k;
    return new Tensor(this.shape, out, this.axisLabels);
  }

  normInf(): number {
    let max = 0;
    const values = this.data;
    for (let i = 0; i < values.length; i++) {
      const a = Math.abs(values[i]);
      if (a > max) max = a;
    }
    return max;
  }

  // -------------------------------------------------------------------------
  // Broadcasting support
  // -------------------------------------------------------------------------

  /**
   * Compute the broadcast output shape of two shapes following NumPy rules:
   * right-align the two shapes; a dimension of 1 broadcasts against any size;
   * missing leading axes are treated as length-1.
   * Throws with message including both shape arrays on incompatibility.
   */
  static broadcastShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number[] {
    return broadcastShape(a, b);
  }

  /**
   * Apply a binary elementwise op with NumPy-style broadcasting.
   * Both tensors are read via virtual broadcast indices — no data is copied
   * until the output is written.
   */
  private static broadcastOp(
    a: Tensor,
    b: Tensor,
    _opName: string,
    f: (x: number, y: number) => number
  ): Tensor {
    return broadcastOp(Tensor, a, b, _opName, f);
  }

  // -------------------------------------------------------------------------
  // Reduction helpers
  // -------------------------------------------------------------------------

  /**
   * Generic strided reduction over a set of axes.
   *
   * `init` is the neutral element; `combine` folds one new value into the
   * accumulator; `finalise` (optional) post-processes the accumulator once
   * all elements have been visited.
   */
  private reduceAxes(
    axes: number[],
    keepDims: boolean,
    init: number,
    combine: (acc: number, val: number) => number,
    finalise?: (acc: number, count: number) => number
  ): Tensor {
    return reduceAxes(Tensor, this, axes, keepDims, init, combine, finalise);
  }

  // -------------------------------------------------------------------------
  // Public reductions
  // -------------------------------------------------------------------------

  /**
   * Sum elements along the given axis/axes (or all axes if omitted).
   * `keepDims: true` preserves reduced axes as length-1.
   */
  sum(axis?: number | ReadonlyArray<number>, opts?: { keepDims?: boolean }): Tensor {
    const axes = this.resolveAxes(axis);
    const keepDims = opts?.keepDims ?? false;
    return this.reduceAxes(axes, keepDims, 0, (acc, v) => acc + v);
  }

  /**
   * Arithmetic mean along the given axis/axes (or all axes if omitted).
   */
  mean(axis?: number | ReadonlyArray<number>, opts?: { keepDims?: boolean }): Tensor {
    const axes = this.resolveAxes(axis);
    const keepDims = opts?.keepDims ?? false;
    return this.reduceAxes(
      axes,
      keepDims,
      0,
      (acc, v) => acc + v,
      (acc, count) => acc / count
    );
  }

  /**
   * Element-wise maximum along the given axis/axes (or all axes if omitted).
   * NaN propagates (matches NumPy default behaviour).
   */
  max(axis?: number | ReadonlyArray<number>, opts?: { keepDims?: boolean }): Tensor {
    return this.extremum(axis, opts, -Infinity, Math.max);
  }

  /**
   * Element-wise minimum along the given axis/axes (or all axes if omitted).
   * NaN propagates (matches NumPy default behaviour).
   */
  min(axis?: number | ReadonlyArray<number>, opts?: { keepDims?: boolean }): Tensor {
    return this.extremum(axis, opts, Infinity, Math.min);
  }

  /**
   * Shared max/min reduction: NaN in the window wins; NaN accumulator is kept.
   * `pick` is monomorphic within one call (`Math.max` or `Math.min`).
   */
  private extremum(
    axis: number | ReadonlyArray<number> | undefined,
    opts: { keepDims?: boolean } | undefined,
    init: number,
    pick: (a: number, b: number) => number
  ): Tensor {
    const axes = this.resolveAxes(axis);
    const keepDims = opts?.keepDims ?? false;
    return this.reduceAxes(axes, keepDims, init, (acc, v) =>
      isNaN(v) ? v : isNaN(acc) ? acc : pick(acc, v)
    );
  }

  /**
   * Product of elements along the given axis/axes (or all axes if omitted).
   */
  prod(axis?: number | ReadonlyArray<number>, opts?: { keepDims?: boolean }): Tensor {
    const axes = this.resolveAxes(axis);
    const keepDims = opts?.keepDims ?? false;
    return this.reduceAxes(axes, keepDims, 1, (acc, v) => acc * v);
  }

  /**
   * p-norm of the tensor.
   *
   * - `p = 2` (default): Euclidean / Frobenius norm — `sqrt(sum x_i^2)`.
   * - `p = 'fro'`: alias for p=2 (Frobenius).
   * - `p = 'inf'`: max of absolute values.
   * - `p = '-inf'`: min of absolute values.
   * - numeric p: `(sum |x_i|^p)^(1/p)`.
   *
   * When `axis` is given, the norm is computed along that single axis and the
   * result has rank reduced by 1 (or stays the same with `keepDims`).
   * When `axis` is omitted, the norm is computed over all elements.
   */
  norm(opts?: { p?: number | 'inf' | '-inf' | 'fro'; axis?: number; keepDims?: boolean }): Tensor {
    const p = opts?.p ?? 2;
    const keepDims = opts?.keepDims ?? false;
    const axes = opts?.axis !== undefined ? [opts.axis] : this.resolveAxes(undefined);

    if (p === 'fro' || p === 2) {
      const sqSum = this.reduceAxes(axes, keepDims, 0, (acc, v) => acc + v * v);
      const sqrtData = new Float64Array(sqSum.data.length);
      for (let i = 0; i < sqSum.data.length; i++) sqrtData[i] = Math.sqrt(sqSum.data[i]);
      return new Tensor(sqSum.shape, sqrtData, sqSum.axisLabels);
    }
    if (p === 'inf') {
      return this.reduceAxes(axes, keepDims, 0, (acc, v) => Math.max(acc, Math.abs(v)));
    }
    if (p === '-inf') {
      return this.reduceAxes(axes, keepDims, Infinity, (acc, v) => Math.min(acc, Math.abs(v)));
    }
    // General numeric p: (sum |x|^p)^(1/p)
    const pNum = p as number;
    const powSum = this.reduceAxes(
      axes,
      keepDims,
      0,
      (acc, v) => acc + Math.pow(Math.abs(v), pNum)
    );
    const invP = 1 / pNum;
    const result = new Float64Array(powSum.data.length);
    for (let i = 0; i < powSum.data.length; i++) result[i] = Math.pow(powSum.data[i], invP);
    return new Tensor(powSum.shape, result, powSum.axisLabels);
  }

  /**
   * Generalised dot product (NumPy `tensordot`) over explicitly specified axis pairs.
   *
   * `axes[i] = [a, b]` contracts axis `a` of `this` with axis `b` of `other`.
   * The result shape is `this`'s non-contracted axes followed by `other`'s
   * non-contracted axes (NumPy convention).
   *
   * Delegates to `Tensor.einsum` under the hood.
   */
  tensordot(operand: Tensor, axes: ReadonlyArray<readonly [number, number]>): Tensor {
    const other = asTensorOperand('tensordot', operand);
    const selfRank = this.shape.length;
    const otherRank = other.shape.length;

    // Validate axes
    const selfContracted = new Set<number>();
    const otherContracted = new Set<number>();
    for (const [a, b] of axes) {
      if (!Number.isInteger(a) || a < 0 || a >= selfRank) {
        throw new Error(`Tensor.tensordot: axis ${a} of 'this' (rank ${selfRank}) is out of range`);
      }
      if (!Number.isInteger(b) || b < 0 || b >= otherRank) {
        throw new Error(
          `Tensor.tensordot: axis ${b} of 'other' (rank ${otherRank}) is out of range`
        );
      }
      if (selfContracted.has(a)) {
        throw new Error(`Tensor.tensordot: duplicate axis ${a} in self contraction list`);
      }
      if (otherContracted.has(b)) {
        throw new Error(`Tensor.tensordot: duplicate axis ${b} in other contraction list`);
      }
      if (this.shape[a] !== other.shape[b]) {
        throw new Error(
          `Tensor.tensordot: dimension mismatch on contracted axes: ` +
            `this.shape[${a}]=${this.shape[a]} vs other.shape[${b}]=${other.shape[b]}`
        );
      }
      selfContracted.add(a);
      otherContracted.add(b);
    }

    // Build EinsumSpec
    // contracted axes: pair [0, selfAxis] with [1, otherAxis]
    const contractions: EinsumSpec['contractions'][number][] = axes.map(([a, b]) => ({
      pair: [
        [0, a],
        [1, b],
      ] as const,
    }));

    // free axes: non-contracted self axes first, then non-contracted other axes
    const free: EinsumSpec['free'][number][] = [];
    for (let si = 0; si < selfRank; si++) {
      if (!selfContracted.has(si)) {
        free.push({ operand: 0, axis: si });
      }
    }
    for (let oi = 0; oi < otherRank; oi++) {
      if (!otherContracted.has(oi)) {
        free.push({ operand: 1, axis: oi });
      }
    }

    const spec: EinsumSpec = { contractions, free };
    const result = Tensor.einsum(spec, this, other);

    // Propagate axisLabels: surviving self axes then surviving other axes
    let resultLabels: Index[] | undefined;
    if (this.axisLabels !== undefined || other.axisLabels !== undefined) {
      if (this.axisLabels !== undefined && other.axisLabels !== undefined) {
        resultLabels = [];
        for (let si = 0; si < selfRank; si++) {
          if (!selfContracted.has(si)) {
            resultLabels.push(this.axisLabels[si]);
          }
        }
        for (let oi = 0; oi < otherRank; oi++) {
          if (!otherContracted.has(oi)) {
            resultLabels.push(other.axisLabels[oi]);
          }
        }
      }
    }

    return new Tensor([...result.shape], result.data, resultLabels);
  }

  /**
   * Normalise an `axis` argument into a sorted list of axis indices.
   * `undefined` ⇒ all axes (reduce everything to a rank-0 scalar).
   */
  private resolveAxes(axis: number | ReadonlyArray<number> | undefined): number[] {
    if (axis === undefined) {
      return Array.from({ length: this.shape.length }, (_, i) => i);
    }
    if (typeof axis === 'number') {
      return [axis];
    }
    return [...axis];
  }

  reshape(shape: ReadonlyArray<number>): Tensor {
    const resolved = resolveReshapeShape(this.shape, shape);
    if (!this.isContiguous()) {
      return this.contiguous().reshape(resolved);
    }
    return new Tensor(resolved, this._rawBuffer, this.axisLabels, { dtype: this._dtype });
  }

  /**
   * Permute the axes (default: reverse the axis order). Returns a zero-copy strided
   * view that shares `rawBuffer` with this tensor, as `slice` does; `axisLabels`,
   * when present, are permuted with the axes. Use `contiguous()` or `clone()` for
   * independent row-major storage.
   */
  transpose(perm?: ReadonlyArray<number>): Tensor {
    const rank = this.shape.length;
    const p = perm ?? Array.from({ length: rank }, (_, i) => rank - 1 - i);
    if (p.length !== rank)
      throw new Error(`Tensor.transpose: perm length ${p.length} != rank ${rank}`);
    const seen = new Array<boolean>(rank).fill(false);
    for (const axis of p) {
      if (!Number.isInteger(axis) || axis < 0 || axis >= rank) {
        throw new Error(`Tensor.transpose: perm axis ${axis} out of range for rank-${rank} tensor`);
      }
      if (seen[axis]) {
        throw new Error(
          `Tensor.transpose: perm [${p}] is not a permutation (repeated axis ${axis})`
        );
      }
      seen[axis] = true;
    }
    const outShape = p.map((axis) => this.shape[axis]);
    // A zero-copy strided view, as in NumPy: output axis k reads input axis p[k],
    // so it takes that axis's stride. The view shares `rawBuffer` with this tensor,
    // including for a non-contiguous or negatively strided source (#2677).
    const outStrides = p.map((axis) => this.strides[axis]!);
    const outLabels =
      this.axisLabels === undefined ? undefined : p.map((axis) => this.axisLabels![axis]!);
    return new Tensor(outShape, this._rawBuffer, outLabels, {
      offset: this.offset,
      strides: outStrides,
      dtype: this._dtype,
    });
  }

  /**
   * Matrix product with the NumPy `matmul` rules (`matMul` is an alias, #753).
   *
   * - Two rank-2 operands give the matrix product.
   * - A rank-1 left operand gets a leading axis, a rank-1 right operand gets a trailing axis,
   *   and each added axis is removed from the result (`[k] @ [k]` is a rank-0 tensor).
   * - The leading (batch) axes are right-aligned and broadcast with {@link Tensor.broadcastShape}:
   *   an axis of size 1, or a missing axis, repeats against the other operand (#992).
   *
   * @param operand - The right operand.
   * @returns The product, of shape `[...broadcast batch, m, n]` less the added axes.
   * @throws Error when an operand has rank 0, the inner dimensions differ or the batch axes
   *   cannot broadcast.
   */
  matmul(operand: Tensor): Tensor {
    const other = asTensorOperand('matmul', operand);
    const rankA = this.shape.length;
    const rankB = other.shape.length;
    if (rankA < 1 || rankB < 1) {
      throw new Error(
        `Tensor.matmul: both operands must have rank ≥ 1 (got ${rankA} and ${rankB})`
      );
    }
    const aShape = rankA === 1 ? [1, this.shape[0]!] : [...this.shape];
    const bShape = rankB === 1 ? [other.shape[0]!, 1] : [...other.shape];
    const m = aShape[aShape.length - 2]!;
    const k = aShape[aShape.length - 1]!;
    const k2 = bShape[bShape.length - 2]!;
    const n = bShape[bShape.length - 1]!;
    if (k !== k2) {
      throw new Error(`Tensor.matmul: inner dimension mismatch ${k} != ${k2}`);
    }

    const batchA = aShape.slice(0, -2);
    const batchB = bShape.slice(0, -2);
    const batchShape = Tensor.broadcastShape(batchA, batchB);
    const batchRank = batchShape.length;
    const batchSize = Tensor.sizeOf(batchShape);
    // Stride of each batch axis in whole slabs. A size-1 or a missing axis has stride 0, so it
    // reads slab 0 at every coordinate.
    const slabStrides = (own: number[]): number[] => {
      const rowMajor = Tensor.rowMajorStrides(own);
      return batchShape.map((_, axis) => {
        const at = axis - (batchRank - own.length);
        return at >= 0 && own[at] !== 1 ? rowMajor[at]! : 0;
      });
    };
    const aStrides = slabStrides(batchA);
    const bStrides = slabStrides(batchB);

    const aData = this.contiguous().data;
    const bData = other.contiguous().data;
    const yData = new Float64Array(batchSize * m * n);
    const mk = m * k;
    const kn = k * n;
    const mn = m * n;
    const coords = new Array<number>(batchRank).fill(0);
    for (let batch = 0; batch < batchSize; batch++) {
      let aSlab = 0;
      let bSlab = 0;
      for (let axis = 0; axis < batchRank; axis++) {
        aSlab += coords[axis]! * aStrides[axis]!;
        bSlab += coords[axis]! * bStrides[axis]!;
      }
      const aSlabData =
        batchSize === 1 ? aData : new Float64Array(aData.subarray(aSlab * mk, aSlab * mk + mk));
      const bSlabData =
        batchSize === 1 ? bData : new Float64Array(bData.subarray(bSlab * kn, bSlab * kn + kn));
      const c = backendManager.multiply(
        new DenseMatrix(m, k, aSlabData),
        new DenseMatrix(k, n, bSlabData)
      );
      yData.set(c.toFloat64Array(), batch * mn);
      for (let axis = batchRank - 1; axis >= 0; axis--) {
        if (++coords[axis]! < batchShape[axis]!) break;
        coords[axis] = 0;
      }
    }
    const outShape = [...batchShape];
    if (rankA > 1) outShape.push(m);
    if (rankB > 1) outShape.push(n);
    return new Tensor(outShape, yData);
  }

  matMul(other: Tensor): Tensor {
    return this.matmul(other);
  }

  // -------------------------------------------------------------------------
  // NumPy ndarray-style reductions, ordering, elementwise & indexing (#1708)
  // -------------------------------------------------------------------------

  /** Element-wise complex conjugate (NumPy `ndarray.conj`). Returns a clone for real dtypes. */
  conj(): Tensor {
    return conjKernel(Tensor, this);
  }

  /** Alias of {@link conj} (NumPy `ndarray.conjugate`). */
  conjugate(): Tensor {
    return conjKernel(Tensor, this);
  }

  /**
   * Test whether all elements along `axis` (or all axes) evaluate to truthy
   * (NumPy `ndarray.all`). Returns a `'bool'` Tensor.
   */
  all(axis?: number | ReadonlyArray<number>, opts?: AxisReductionOptions): Tensor {
    return allKernel(Tensor, this, axis, opts);
  }

  /**
   * Test whether any element along `axis` (or all axes) evaluates to truthy
   * (NumPy `ndarray.any`). Returns a `'bool'` Tensor.
   */
  any(axis?: number | ReadonlyArray<number>, opts?: AxisReductionOptions): Tensor {
    return anyKernel(Tensor, this, axis, opts);
  }

  /**
   * Indices of the maximum values along `axis` (or flattened when omitted),
   * returning an `'int32'` Tensor (NumPy `ndarray.argmax`; first `NaN` wins).
   */
  argmax(axis?: number, opts?: AxisReductionOptions): Tensor {
    return argmaxKernel(Tensor, this, axis, opts);
  }

  /**
   * Indices of the minimum values along `axis` (or flattened when omitted),
   * returning an `'int32'` Tensor (NumPy `ndarray.argmin`; first `NaN` wins).
   */
  argmin(axis?: number, opts?: AxisReductionOptions): Tensor {
    return argminKernel(Tensor, this, axis, opts);
  }

  /**
   * Variance along `axis` (or all axes) with `ddof` (default `0`) and `keepDims`
   * (NumPy `ndarray.var`). Complex inputs return real variance.
   */
  var(axis?: number | ReadonlyArray<number>, opts?: VarianceOptions): Tensor {
    return varKernel(Tensor, this, axis, opts);
  }

  /**
   * Standard deviation along `axis` (or all axes) with `ddof` (default `0`)
   * and `keepDims` (NumPy `ndarray.std`).
   */
  std(axis?: number | ReadonlyArray<number>, opts?: VarianceOptions): Tensor {
    return stdKernel(Tensor, this, axis, opts);
  }

  /**
   * Cumulative sum along `axis` (or flattened 1-D when omitted, NumPy `ndarray.cumsum`).
   */
  cumsum(axis?: number, opts?: CumulativeOptions): Tensor {
    return cumsumKernel(Tensor, this, axis, opts);
  }

  /**
   * Cumulative product along `axis` (or flattened 1-D when omitted, NumPy `ndarray.cumprod`).
   */
  cumprod(axis?: number, opts?: CumulativeOptions): Tensor {
    return cumprodKernel(Tensor, this, axis, opts);
  }

  /**
   * Indices that would sort this tensor along `axis` (default `-1`; `null`
   * flattens), using stable merge sort with `NaN` last (NumPy `ndarray.argsort`).
   */
  argsort(axis: number | null = -1, opts?: SortOptions): Tensor {
    return argsortKernel(Tensor, this, axis, opts);
  }

  /**
   * Return a sorted copy of this tensor along `axis` (default `-1`; `null`
   * flattens), placing `NaN` last (NumPy `sort`).
   */
  sort(axis: number | null = -1, opts?: SortOptions): Tensor {
    return sortKernel(Tensor, this, axis, opts);
  }

  /**
   * Indirect partition along `axis` (default `-1`; `null` flattens) by
   * quickselect, returning `'int32'` indices (NumPy `ndarray.argpartition`).
   */
  argpartition(kth: number | ReadonlyArray<number>, axis: number | null = -1): Tensor {
    return argpartitionKernel(Tensor, this, kth, axis);
  }

  /**
   * Return a partitioned copy along `axis` (default `-1`; `null` flattens) so
   * elements at `kth` occupy their final sorted positions (NumPy `partition`).
   */
  partition(kth: number | ReadonlyArray<number>, axis: number | null = -1): Tensor {
    return partitionKernel(Tensor, this, kth, axis);
  }

  /**
   * Find insertion indices into this sorted 1-D tensor (NumPy `ndarray.searchsorted`).
   * Returns an `'int32'` Tensor matching the shape of `v`.
   */
  searchsorted(
    v: Tensor | NestedTensorValue,
    side: SearchSortedSide = 'left',
    sorter?: ReadonlyArray<number> | Tensor
  ): Tensor {
    return searchsortedKernel(Tensor, this, v, side, sorter);
  }

  /**
   * Return one 1-D `'int32'` Tensor per axis holding the row-major coordinates
   * of all non-zero elements (NumPy `ndarray.nonzero`). Throws on 0-D tensors.
   */
  nonzero(): Tensor[] {
    return nonzeroKernel(Tensor, this);
  }

  /**
   * Clamp element values into `[min, max]` with NumPy broadcasting and `NaN`
   * propagation (NumPy `ndarray.clip`).
   */
  clip(min?: Tensor | TensorScalarInput | null, max?: Tensor | TensorScalarInput | null): Tensor {
    return clipKernel(Tensor, this, min, max);
  }

  /**
   * Round elements to `decimals` decimal places using IEEE-754 half-to-even
   * rounding (NumPy `ndarray.round`). Supports negative `decimals`.
   */
  round(decimals = 0): Tensor {
    return roundKernel(Tensor, this, decimals);
  }

  /**
   * Construct a tensor by selecting from `choices` using this tensor as an
   * index array with NumPy broadcasting (NumPy `ndarray.choose`).
   */
  choose(
    choices: Tensor | ReadonlyArray<Tensor | NestedTensorValue>,
    opts?: IndexModeOptions
  ): Tensor {
    return chooseKernel(Tensor, this, choices, opts);
  }

  /**
   * Return selected slices where `condition` is truthy along `axis` (or
   * flattened when omitted, NumPy `ndarray.compress`).
   */
  compress(condition: ReadonlyArray<boolean | number> | Tensor, axis?: number): Tensor {
    return compressKernel(Tensor, this, condition, axis);
  }

  /**
   * Mutate elements in place at flat C-order `indices` with cycling `values`
   * (NumPy `ndarray.put`). Returns `this` for chaining.
   */
  put(
    indices: number | Tensor | NestedTensorValue,
    values: Tensor | NestedTensorValue,
    mode: IndexMode = 'raise'
  ): this {
    putKernel(Tensor, this, indices, values, mode);
    return this;
  }

  /**
   * Return a contiguous 1-D tensor (zero-copy view when contiguous or 1-D/0-D,
   * contiguous copy otherwise; NumPy `ndarray.ravel`).
   */
  ravel(): Tensor {
    return ravelKernel(Tensor, this);
  }

  /**
   * Repeat elements along `axis` (or flattened 1-D when omitted; NumPy `ndarray.repeat`).
   */
  repeat(repeats: number | ReadonlyArray<number> | Tensor, axis?: number): Tensor {
    return repeatKernel(Tensor, this, repeats, axis);
  }

  /**
   * Return a new tensor with `newShape`, repeating elements cyclically if larger
   * (or zero-filling if empty; NumPy `np.resize` semantics).
   */
  resize(newShape: ReadonlyArray<number>): Tensor {
    return resizeKernel(Tensor, this, newShape);
  }

  /**
   * Remove length-1 axes as a zero-copy strided view (NumPy `ndarray.squeeze`).
   */
  squeeze(axis?: number | ReadonlyArray<number>): Tensor {
    return squeezeKernel(Tensor, this, axis);
  }

  /**
   * Interchange two axes as a zero-copy strided view (NumPy `ndarray.swapaxes`).
   */
  swapaxes(axis1: number, axis2: number): Tensor {
    return swapaxesKernel(Tensor, this, axis1, axis2);
  }

  /**
   * Take elements at `indices` along `axis` (or flattened when omitted),
   * supporting arbitrary-rank indices and `mode` (NumPy `ndarray.take`).
   */
  take(
    indices: number | Tensor | NestedTensorValue,
    axis?: number,
    opts?: IndexModeOptions
  ): Tensor {
    return takeKernel(Tensor, this, indices, axis, opts);
  }

  /**
   * Evaluate an Einstein summation given either a structured {@link EinsumSpec}
   * or a NumPy 2.5.5 subscript string (e.g. `'ij,jk->ik'`, `'...ij,...jk->...ik'`,
   * `'ii->i'`, `'ii'`).
   */
  static einsum(spec: EinsumSpec, ...operands: Tensor[]): Tensor;
  static einsum(subscripts: string, ...operands: Tensor[]): Tensor;
  static einsum(subscripts: string, operands: ReadonlyArray<Tensor>, opts?: EinsumOptions): Tensor;
  static einsum(
    spec: string | EinsumSpec,
    ...rest: ReadonlyArray<Tensor | ReadonlyArray<Tensor> | EinsumOptions | undefined>
  ): Tensor {
    if (typeof spec === 'string') {
      if (rest.length >= 1 && Array.isArray(rest[0])) {
        const rawOps = rest[0] as ReadonlyArray<unknown>;
        const ops = rawOps.map((o) => asTensorOperand('einsum', o));
        const opts = rest[1] as EinsumOptions | undefined;
        return einsumStringKernel(Tensor, spec, ops, opts);
      }
      const ops = rest.map((o) => asTensorOperand('einsum', o));
      return einsumStringKernel(Tensor, spec, ops);
    }
    if (typeof spec === 'object' && spec !== null && 'contractions' in spec && 'free' in spec) {
      const ops = rest.map((o) => asTensorOperand('einsum', o));
      return einsumSpecKernel(Tensor, spec, ops);
    }
    throw new TypeError('Tensor.einsum: first argument must be a subscript string or EinsumSpec');
  }

  /**
   * Plan an optimal or greedy pairwise contraction schedule for an einsum
   * subscript string (NumPy 2.5.5 `einsum_path`).
   */
  static einsumPath(
    subscripts: string,
    operands: ReadonlyArray<Tensor | ReadonlyArray<number>>,
    opts?: EinsumPathOptions
  ): EinsumPathResult {
    const shapes = operands.map((op) => {
      if (op instanceof Tensor) return op.shape;
      if (Array.isArray(op)) {
        for (const d of op) {
          if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
            throw new RangeError(
              `Tensor.einsumPath: shape dimensions must be non-negative integers, got ${String(d)}`
            );
          }
        }
        return op;
      }
      throw new TypeError('Tensor.einsumPath: operands must be Tensor instances or shape arrays');
    });
    return einsumPathKernel(subscripts, shapes, opts);
  }

  // -------------------------------------------------------------------------
  // Named-index API (opt-in via axisLabels)
  // -------------------------------------------------------------------------

  /**
   * Return the axis position (0-based) of a labelled index.
   * Throws if the index is not found in `axisLabels`.
   */
  axisOf(index: Index): number {
    return this.axisPosition(index, 'axisOf');
  }

  /**
   * Return a new Tensor with the same data and shape but with `oldIndex`
   * swapped for `newIndex` in `axisLabels`.
   * Throws if `oldIndex` is not found.
   */
  replaceIndex(oldIndex: Index, newIndex: Index): Tensor {
    const pos = this.axisPosition(oldIndex, 'replaceIndex');
    const newLabels = [...this.axisLabels!];
    newLabels[pos] = newIndex;
    return new Tensor([...this.shape], this.contiguous()._rawBuffer.slice(), newLabels, {
      dtype: this._dtype,
    });
  }

  /**
   * Resolve a labelled index to its axis position; error prefix matches the caller.
   */
  private axisPosition(index: Index, op: 'axisOf' | 'replaceIndex'): number {
    if (this.axisLabels === undefined) {
      throw new Error(`Tensor.${op}: this tensor has no axisLabels`);
    }
    const pos = this.axisLabels.findIndex((lbl) => lbl.matches(index));
    if (pos === -1) {
      throw new Error(`Tensor.${op}: index ${index.toString()} not found in axisLabels`);
    }
    return pos;
  }

  /**
   * Contract this tensor with `other` over every shared index (matched by
   * `Index.matches`). Both operands must carry `axisLabels`.
   *
   * The result tensor carries the non-shared axes from `this` followed by
   * the non-shared axes from `other` as its `axisLabels`.
   *
   * Throws:
   * - If either operand lacks `axisLabels`.
   * - If there are no shared indices (use `einsum` or an explicit outer product).
   * - If a shared index has mismatched dimensions on the two operands.
   */
  contract(operand: Tensor): Tensor {
    const other = asTensorOperand('contract', operand);
    if (this.axisLabels === undefined || other.axisLabels === undefined) {
      throw new Error('Tensor.contract requires axisLabels on both operands');
    }

    // Identify shared indices (matched by id + primeLevel).
    const sharedPairs: Array<{ selfAxis: number; otherAxis: number }> = [];
    for (let si = 0; si < this.axisLabels.length; si++) {
      for (let oi = 0; oi < other.axisLabels.length; oi++) {
        if (this.axisLabels[si].matches(other.axisLabels[oi])) {
          sharedPairs.push({ selfAxis: si, otherAxis: oi });
          break; // each self-axis can match at most one other-axis
        }
      }
    }

    if (sharedPairs.length === 0) {
      throw new Error(
        'Tensor.contract: no shared indices to contract; use einsum or an explicit outer product'
      );
    }

    // Validate dimension agreement on shared axes.
    for (const { selfAxis, otherAxis } of sharedPairs) {
      const dSelf = this.shape[selfAxis];
      const dOther = other.shape[otherAxis];
      if (dSelf !== dOther) {
        throw new Error(
          `Tensor.contract: shared index ${this.axisLabels[selfAxis].toString()} ` +
            `has dimension ${dSelf} on 'this' but ${dOther} on 'other'`
        );
      }
    }

    // Build an EinsumSpec by assigning a letter to every distinct axis across
    // both operands.  We use a simple running counter mapped to lower-case
    // letters (a-z then aa-az etc. — in practice tensors rarely exceed 26 axes).
    const sharedSelfAxes = new Set(sharedPairs.map((p) => p.selfAxis));
    const sharedOtherAxes = new Set(sharedPairs.map((p) => p.otherAxis));

    // Map (operand index, axis) → integer letter index.
    let letterCount = 0;
    const selfLetters = new Array<number>(this.shape.length).fill(-1);
    const otherLetters = new Array<number>(other.shape.length).fill(-1);

    // Assign letters to shared axes first so both sides share the same letter.
    for (const { selfAxis, otherAxis } of sharedPairs) {
      const letter = letterCount++;
      selfLetters[selfAxis] = letter;
      otherLetters[otherAxis] = letter;
    }

    // Assign letters to free axes.
    for (let si = 0; si < this.shape.length; si++) {
      if (!sharedSelfAxes.has(si)) {
        selfLetters[si] = letterCount++;
      }
    }
    for (let oi = 0; oi < other.shape.length; oi++) {
      if (!sharedOtherAxes.has(oi)) {
        otherLetters[oi] = letterCount++;
      }
    }

    // Build the EinsumSpec.
    const contractions: EinsumSpec['contractions'][number][] = sharedPairs.map(
      ({ selfAxis, otherAxis }) => ({
        pair: [
          [0, selfAxis],
          [1, otherAxis],
        ] as const,
      })
    );

    const free: EinsumSpec['free'][number][] = [];
    for (let si = 0; si < this.shape.length; si++) {
      if (!sharedSelfAxes.has(si)) {
        free.push({ operand: 0, axis: si });
      }
    }
    for (let oi = 0; oi < other.shape.length; oi++) {
      if (!sharedOtherAxes.has(oi)) {
        free.push({ operand: 1, axis: oi });
      }
    }

    const spec: EinsumSpec = { contractions, free };
    const result = Tensor.einsum(spec, this, other);

    // Build axisLabels for the result: non-shared from this, then from other.
    const resultLabels: Index[] = [];
    for (let si = 0; si < this.axisLabels.length; si++) {
      if (!sharedSelfAxes.has(si)) {
        resultLabels.push(this.axisLabels[si]);
      }
    }
    for (let oi = 0; oi < other.axisLabels.length; oi++) {
      if (!sharedOtherAxes.has(oi)) {
        resultLabels.push(other.axisLabels[oi]);
      }
    }

    return new Tensor([...result.shape], result.data, resultLabels);
  }
}
