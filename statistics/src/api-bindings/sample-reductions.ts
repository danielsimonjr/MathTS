import { mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import { isMatrix } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isNativeMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as kernels from '../descriptive-measures/cumulative-and-log-domain.js';
import {
  attachIntegralUnit,
  extractNumericOrUnitVector,
  isUnitValue,
  normalizeScalarUnit,
  numberVector,
  packUnitVectorResult,
  vectorCoordinates,
  type AxisCumulateOptions,
  type NumericOrUnit,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  matrixVector,
  vectorResult,
  type VectorSignatures,
} from '@danielsimonjr/mathts-geometry/internal';

type Samples = readonly number[] | Float64Array;
type SampleInput = Samples | VectorMatrix;
type UnitSamples = readonly UnitInstance[] | readonly NumericOrUnit[];
type UnitSampleInput = SampleInput | UnitSamples;

/** Recursive numeric array type for ND `softmax` and `log_softmax`. */
export type SampleNestedNumberArray = number | readonly SampleNestedNumberArray[];

type Softmax1DInput = readonly number[] | Float64Array | VectorMatrix;
type SoftmaxInput = Softmax1DInput | readonly SampleNestedNumberArray[];

function scan(name: string, kernel: (samples: Samples) => number[]) {
  function run(x: Samples): number[];
  function run(x: VectorMatrix): ReturnType<typeof vectorResult>;
  function run(x: SampleInput) {
    return matrixVector(x) ? vectorResult(x, kernel(vectorCoordinates(name, x))) : kernel(x);
  }
  return mathTyped<VectorSignatures>(name, { any: run }) as typeof run;
}

const vectorProduct = /* @__PURE__ */ scan('cumprod', kernels.cumprod);

/** `cumprod` of a vector or a matrix vector, plus the axis forms that give nested arrays. */
interface CumulativeProduct {
  (x: object, axis: number, options?: AxisCumulateOptions): unknown;
  (x: object, options: AxisCumulateOptions): unknown;
  (x: VectorMatrix): ReturnType<typeof vectorResult>;
  (x: Samples): number[];
}

const cumulativeProduct: CumulativeProduct = /* @__PURE__ */ mathTyped<VectorSignatures>(
  'cumprod',
  {
    any: vectorProduct,
    'any, number | Object': kernels.cumprod,
    'any, number, Object': kernels.cumprod,
  }
) as CumulativeProduct;
const cumulativeMax = scan('cummax', kernels.cummax);
const cumulativeMin = scan('cummin', kernels.cummin);
const baseSoftmax = scan('softmax', kernels.softmax);

/** Return true if `x` is a native or mathjs matrix object. */
function isAnyMatrix(x: unknown): x is VectorMatrix {
  return isNativeMatrix(x) || isSparseMatrix(x) || isMatrix(x);
}

/** Return true if `x` is a nested array (contains at least one sub-array). */
function isNestedArray(x: unknown): x is readonly SampleNestedNumberArray[] {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

/** Human-readable type tag for `#1042` error messages. */
function describeValue(v: unknown): string {
  if (v === null) return 'null';
  if (typeof v === 'object') {
    const ctor = (v as { constructor?: { name?: string } }).constructor?.name;
    return ctor ?? 'Object';
  }
  return typeof v;
}

/** Inspect and flatten a rectangular ND nested number array. */
function inspectAndFlattenND(
  name: string,
  arr: readonly unknown[]
): { shape: number[]; flat: number[] } {
  const shape: number[] = [];
  let cur: unknown = arr;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur.length > 0 ? cur[0] : undefined;
  }

  const flat: number[] = [];
  const visit = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(
          `${name}: expects number data, got a ${describeValue(node)} at index ${flat.length}`
        );
      }
      flat.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new RangeError(`${name}: input array must be rectangular`);
    }
    for (let i = 0; i < node.length; i++) {
      visit(node[i], depth + 1);
    }
  };
  visit(arr, 0);
  return { shape, flat };
}

/** Reshape a flat numeric buffer into a nested JS array of the given `shape`. */
function reshapeNested(
  flat: readonly number[],
  shape: readonly number[]
): SampleNestedNumberArray[] {
  let offset = 0;
  const build = (depth: number): SampleNestedNumberArray[] => {
    const len = shape[depth];
    if (depth === shape.length - 1) {
      const slice = flat.slice(offset, offset + len);
      offset += len;
      return slice;
    }
    const out: SampleNestedNumberArray[] = new Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Normalize and validate an `axis` index for an array of dimensionality `ndim`. */
function normalizeAxis(name: string, axis: number, ndim: number): number {
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError(`${name}: axis must be an integer`);
  }
  const norm = axis < 0 ? ndim + axis : axis;
  if (norm < 0 || norm >= ndim) {
    throw new RangeError(`${name}: axis ${axis} is out of bounds for array of dimension ${ndim}`);
  }
  return norm;
}

/** Numerically stable 1D `softmax` kernel on plain `number[]`. */
function softmax1DKernel(a: readonly number[]): number[] {
  const n = a.length;
  if (n === 0) return [];
  let m = -Infinity;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(a[i])) return new Array<number>(n).fill(NaN);
    if (a[i] > m) m = a[i];
  }
  if (!Number.isFinite(m)) {
    // Match SciPy/IEEE behavior: all -Inf -> NaN; any +Inf -> NaN
    return new Array<number>(n).fill(NaN);
  }
  const out = new Array<number>(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const e = Math.exp(a[i] - m);
    out[i] = e;
    sum += e;
  }
  for (let i = 0; i < n; i++) out[i] /= sum;
  return out;
}

/** Numerically stable 1D `log_softmax` kernel on plain `number[]`. */
function logSoftmax1DKernel(a: readonly number[]): number[] {
  const n = a.length;
  if (n === 0) return [];
  let m = -Infinity;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(a[i])) return new Array<number>(n).fill(NaN);
    if (a[i] > m) m = a[i];
  }
  if (!Number.isFinite(m)) {
    // If m === +Inf: (+Inf - +Inf) = NaN, finite - +Inf = -Inf
    // If m === -Inf: all elements are -Inf -> (-Inf - -Inf) = NaN
    return a.map((v) => v - m);
  }
  let sumExp = 0;
  for (let i = 0; i < n; i++) {
    sumExp += Math.exp(a[i] - m);
  }
  const lse = m + Math.log(sumExp);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = a[i] - lse;
  return out;
}

/** Apply a 1D slice kernel across an arbitrary axis of a flattened ND array. */
function applyAlongAxis(
  flat: readonly number[],
  shape: readonly number[],
  axis: number,
  kernel: (slice: readonly number[]) => number[]
): number[] {
  const total = flat.length;
  if (total === 0) return [];
  const axisLen = shape[axis];
  let innerStride = 1;
  for (let d = axis + 1; d < shape.length; d++) innerStride *= shape[d];
  let outerCount = 1;
  for (let d = 0; d < axis; d++) outerCount *= shape[d];

  const out = new Array<number>(total);
  const slice = new Array<number>(axisLen);
  for (let outer = 0; outer < outerCount; outer++) {
    const outerBase = outer * axisLen * innerStride;
    for (let inner = 0; inner < innerStride; inner++) {
      for (let k = 0; k < axisLen; k++) {
        slice[k] = flat[outerBase + k * innerStride + inner];
      }
      const res = kernel(slice);
      for (let k = 0; k < axisLen; k++) {
        out[outerBase + k * innerStride + inner] = res[k];
      }
    }
  }
  return out;
}

/** Shared ND + 1D + Matrix dispatcher for `softmax` and `log_softmax`. */
function runNormalizedExp(
  name: string,
  x: SoftmaxInput,
  axis: number | null | undefined,
  kernel: (slice: readonly number[]) => number[],
  delegate1D?: (input: Softmax1DInput) => unknown
): unknown {
  const hasAxis = axis !== undefined && axis !== null;

  // Matrix inputs
  if (isAnyMatrix(x)) {
    if (!hasAxis && delegate1D !== undefined) {
      return delegate1D(x);
    }
    const raw = (x as { toArray(): unknown[] }).toArray();
    const { shape, flat } = inspectAndFlattenND(name, raw);
    const outFlat = hasAxis
      ? applyAlongAxis(flat, shape, normalizeAxis(name, axis, shape.length), kernel)
      : kernel(flat);
    const nested = reshapeNested(outFlat, shape);
    if (isNativeMatrix(x) && shape.length === 2) {
      return DenseMatrix.fromArray(nested as number[][]);
    }
    return nested;
  }

  // Float64Array (always 1D)
  if (x instanceof Float64Array) {
    if (hasAxis) normalizeAxis(name, axis, 1);
    if (!hasAxis && delegate1D !== undefined) return delegate1D(x);
    return kernel(Array.from(x));
  }

  if (!Array.isArray(x)) {
    // Let numberVector emit the standard #1042 TypeError message
    numberVector(name, x as readonly number[]);
    throw new TypeError(`${name}: expects number array or matrix`);
  }

  // Nested ND array
  if (isNestedArray(x)) {
    const { shape, flat } = inspectAndFlattenND(name, x);
    const outFlat = hasAxis
      ? applyAlongAxis(flat, shape, normalizeAxis(name, axis, shape.length), kernel)
      : kernel(flat);
    return reshapeNested(outFlat, shape);
  }

  // 1D JS array
  if (hasAxis) normalizeAxis(name, axis, 1);
  if (delegate1D !== undefined) {
    return delegate1D(x as readonly number[]);
  }
  const vec = numberVector(name, x as readonly number[]);
  return kernel(vec);
}

/**
 * Softmax function `exp(x_i - max) / sum(exp(x - max))` with optional `axis` and ND array support
 * (`scipy.special.softmax`).
 *
 * - For 1D arrays, `Float64Array`, and matrices without `axis`, preserves exact MathTS behavior
 *   (including matrix representation and orientation).
 * - For nested ND arrays with `axis === undefined` (or `null`), normalizes across all elements globally.
 * - With an integer `axis` (supporting negative indexing), normalizes along that axis.
 *
 * @param x - 1D/ND numeric array, `Float64Array`, or Matrix
 * @param axis - Optional integer axis along which to compute softmax
 * @returns Probability array or matrix of the same shape as `x`
 * @throws TypeError if data contains non-numeric values or `axis` is not an integer
 * @throws RangeError if `axis` is out of bounds or nested input is ragged
 */
const normalizedExponential = mathTyped('softmax', {
  any: (x: SoftmaxInput) =>
    runNormalizedExp('softmax', x, undefined, softmax1DKernel, (input) =>
      baseSoftmax(input as readonly number[])
    ),
  'any, number': (x: SoftmaxInput, axis: number) =>
    runNormalizedExp('softmax', x, axis, softmax1DKernel, (input) =>
      baseSoftmax(input as readonly number[])
    ),
  'any, null': (x: SoftmaxInput, _axis: null) =>
    runNormalizedExp('softmax', x, null, softmax1DKernel, (input) =>
      baseSoftmax(input as readonly number[])
    ),
  'any, undefined': (x: SoftmaxInput, _axis: undefined) =>
    runNormalizedExp('softmax', x, undefined, softmax1DKernel, (input) =>
      baseSoftmax(input as readonly number[])
    ),
}) as {
  (x: readonly number[] | Float64Array, axis?: number | null): number[];
  (x: VectorMatrix, axis?: number | null): ReturnType<typeof baseSoftmax>;
  (x: readonly SampleNestedNumberArray[], axis?: number | null): SampleNestedNumberArray[];
};

/**
 * Log-softmax function `x_i - logsumexp(x)` on plain 1D/ND arrays and matrices with optional `axis`
 * (`scipy.special.log_softmax`).
 *
 * Numerically stable via max-shifted `logsumexp`.
 *
 * @param x - 1D/ND numeric array, `Float64Array`, or Matrix
 * @param axis - Optional integer axis along which to compute log-softmax
 * @returns Log-probability array of the same shape as `x`
 * @throws TypeError if data contains non-numeric values or `axis` is not an integer
 * @throws RangeError if `axis` is out of bounds or nested input is ragged
 */
const logNormalizedExponential = mathTyped('log_softmax', {
  any: (x: SoftmaxInput) => runNormalizedExp('log_softmax', x, undefined, logSoftmax1DKernel),
  'any, number': (x: SoftmaxInput, axis: number) =>
    runNormalizedExp('log_softmax', x, axis, logSoftmax1DKernel),
  'any, null': (x: SoftmaxInput, _axis: null) =>
    runNormalizedExp('log_softmax', x, null, logSoftmax1DKernel),
  'any, undefined': (x: SoftmaxInput, _axis: undefined) =>
    runNormalizedExp('log_softmax', x, undefined, logSoftmax1DKernel),
}) as {
  (x: readonly number[] | Float64Array, axis?: number | null): number[];
  (
    x: readonly SampleNestedNumberArray[] | VectorMatrix,
    axis?: number | null
  ): SampleNestedNumberArray[];
};

/**
 * CamelCase alias for {@link logNormalizedExponential} (`x_i - logsumexp(x)`).
 */
const logSoftmax = logNormalizedExponential;

function integrate(y: Samples, grid?: SampleInput | number): number[];
function integrate(
  y: VectorMatrix,
  grid?: UnitSampleInput | NumericOrUnit
): ReturnType<typeof vectorResult>;
function integrate(y: UnitSamples, grid?: UnitSampleInput | NumericOrUnit): NumericOrUnit[];
function integrate(y: Samples, grid: UnitSamples | UnitInstance): NumericOrUnit[];
function integrate(
  y: UnitSampleInput,
  grid?: UnitSampleInput | NumericOrUnit
): NumericOrUnit[] | ReturnType<typeof vectorResult>;
function integrate(
  y: UnitSampleInput,
  grid?: UnitSampleInput | NumericOrUnit
): NumericOrUnit[] | ReturnType<typeof vectorResult> {
  const { values: yVals, unit: yUnit } = extractNumericOrUnitVector('cumtrapz', y, 'y');
  let xArg: number[] | number | undefined;
  let xUnit: UnitInstance | null = null;
  if (grid === undefined) {
    xArg = undefined;
  } else if (typeof grid === 'number') {
    xArg = grid;
  } else if (isUnitValue(grid)) {
    const scalar = normalizeScalarUnit('cumtrapz', grid, 'x');
    xArg = scalar.value;
    xUnit = scalar.unit;
  } else {
    const extracted = extractNumericOrUnitVector('cumtrapz', grid, 'x');
    xArg = extracted.values;
    xUnit = extracted.unit;
  }
  const raw = kernels.cumtrapz(yVals, xArg);
  if (yUnit === null && xUnit === null) {
    return matrixVector(y) ? vectorResult(y, raw) : raw;
  }
  const wrapped = raw.map((v) => attachIntegralUnit(v, yUnit, xUnit));
  return matrixVector(y) ? packUnitVectorResult(y, wrapped) : wrapped;
}
const cumulativeIntegral = mathTyped<VectorSignatures<NumericOrUnit[]>>('cumtrapz', {
  any: integrate,
  'any, any': integrate,
}) as typeof integrate;

type LogSumExpFn = {
  (x: SampleInput): number;
  (
    x: SampleInput | readonly unknown[],
    options: kernels.LogSumExpOptions & { returnSign: true }
  ): [kernels.NDArray, kernels.NDArray];
  (x: SampleInput | readonly unknown[], options?: kernels.LogSumExpOptions): kernels.NDArray;
};
function runLogSumExpAny(
  x: SampleInput | readonly unknown[],
  options?: kernels.LogSumExpOptions
): kernels.NDArray | [kernels.NDArray, kernels.NDArray] {
  const input =
    matrixVector(x) && options === undefined
      ? vectorCoordinates('logsumexp', x)
      : x !== null && typeof x === 'object' && 'toArray' in x && typeof x.toArray === 'function'
        ? x.toArray()
        : x;
  return kernels.logsumexpUnknown(input, options);
}

const logSumExp = mathTyped('logsumexp', {
  any: (x: SampleInput | readonly unknown[]) => runLogSumExpAny(x),
  'any, any': (x: SampleInput | readonly unknown[], options: kernels.LogSumExpOptions) =>
    runLogSumExpAny(x, options),
}) as LogSumExpFn;

export {
  cumulativeProduct as cumprod,
  cumulativeMax as cummax,
  cumulativeMin as cummin,
  normalizedExponential as softmax,
  logNormalizedExponential as log_softmax,
  logSoftmax,
  cumulativeIntegral as cumtrapz,
  logSumExp as logsumexp,
};
