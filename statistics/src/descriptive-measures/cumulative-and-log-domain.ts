import type { VectorSignatures } from '@danielsimonjr/mathts-geometry/internal';
/**
 * Elementwise / cumulative / log-domain primitives (Wave A of the gap analysis).
 *
 * Compositions over existing reductions (`max`, `sum`) where one exists; the
 * cumulative scans (`cumprod`/`cummax`/`cummin`) and `cumtrapz` have no prior
 * equivalent (only `cumsum` existed) and are written as plain O(n) scans.
 * See `docs/roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md` (C1, Wave A).
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
  type DenseMatrix,
  type SparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  type BridgeDenseMatrix,
  type BridgeSparseMatrix,
  assertNumberScalar,
  cumulateWithAxisOptions,
  numberVector,
  type AxisCumulateOptions,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { isMatrix } from '@danielsimonjr/mathts-core/internal';
import { sum as _sum } from '@danielsimonjr/mathts-arithmetic/internal';

type Vec = readonly number[] | Float64Array;

/**
 * Spread-free maximum. `Math.max(...arr)` throws `RangeError: Maximum call stack
 * size exceeded` once the array exceeds the engine's argument limit (~1e5–1e6),
 * so `logsumexp`/`softmax` — precisely the primitives applied to large
 * log-probability vectors — must compute the max with an O(n) loop.
 */
const maxOf = (a: readonly number[]): number => {
  let m = -Infinity;
  for (let i = 0; i < a.length; i++) {
    if (Number.isNaN(a[i])) return NaN;
    if (a[i] > m) m = a[i];
  }
  return m;
};

type NumericMatrix = DenseMatrix | SparseMatrix | BridgeDenseMatrix | BridgeSparseMatrix;
type NumericTree = number | readonly NumericTree[];
type MappedNumbers<T> = T extends readonly (infer Entry)[] ? MappedNumbers<Entry>[] : number;

function mapNumbers(
  name: string,
  input: NumericTree | VectorMatrix,
  fn: (value: number) => number
): unknown {
  const scalar = (value: unknown) => {
    assertNumberScalar(name, value);
    return fn(value);
  };
  if (isNativeSparse(input) && fn(0) === 0) return input.mapNonZeros(scalar);
  if (isNativeMatrix(input)) return input.map(scalar);
  if (isMatrix(input))
    return (input as BridgeDenseMatrix | BridgeSparseMatrix).map(scalar, fn(0) === 0);
  const visit = (value: NumericTree): unknown =>
    Array.isArray(value) ? value.map(visit) : scalar(value);
  return visit(input as NumericTree);
}

function clampValues(x: number, lo: number, hi: number): number;
function clampValues<T extends readonly NumericTree[]>(
  x: T,
  lo: number,
  hi: number
): MappedNumbers<T>;
function clampValues(x: VectorMatrix, lo: number, hi: number): NumericMatrix;
function clampValues(x: NumericTree | VectorMatrix, lo: number, hi: number): unknown {
  assertNumberScalar('clamp', lo);
  assertNumberScalar('clamp', hi);
  const limit =
    Number.isNaN(lo) || Number.isNaN(hi)
      ? () => NaN
      : (v: number) => (v < lo ? lo : v > hi ? hi : v);
  return mapNumbers('clamp', x, limit);
}

/** Clamp each entry to the given interval and preserve the collection's shape and storage. */
export const clamp = mathTyped<VectorSignatures<NumericTree>>('clamp', {
  'any, any, any': clampValues,
}) as typeof clampValues;

function sigmoidValues(x: number): number;
function sigmoidValues<T extends readonly NumericTree[]>(x: T): MappedNumbers<T>;
function sigmoidValues(x: VectorMatrix): NumericMatrix;
function sigmoidValues(x: NumericTree | VectorMatrix): unknown {
  return mapNumbers('sigmoid', x, (v) =>
    v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v))
  );
}

/** Apply the stable logistic sigmoid to a scalar or collection. */
export const sigmoid = mathTyped<VectorSignatures<NumericTree>>('sigmoid', {
  any: sigmoidValues,
}) as typeof sigmoidValues;

/**
 * Options for {@link logsumexp}, matching `scipy.special.logsumexp`.
 */
export interface LogSumExpOptions {
  /** Axis or axes along which to reduce. Omit or `null` to reduce over all elements. */
  axis?: number | readonly number[] | null;
  /** Scaling weight(s) `b` for `exp(x)`: scalar or array broadcastable/matching `x`. */
  b?: number | NumericTree | Float64Array;
  /** Keep reduced axes with length 1 in the output shape. */
  keepdims?: boolean;
  /** When `true`, return `[log(|sum b_i exp(x_i)|), sign]` supporting negative weights `b`. */
  returnSign?: boolean;
}

/** Recursive N-dimensional numeric array or scalar. */
export type NDArray = number | NDArray[];

/** Infer rectangular shape and flatten a nested numeric array or Float64Array into row-major order. */
function flattenND(name: string, input: unknown): { shape: number[]; data: number[] } {
  if (input instanceof Float64Array) {
    return { shape: [input.length], data: Array.from(input) };
  }
  if (typeof input === 'number') {
    return { shape: [], data: [input] };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${name}: expected number, numeric array, or Float64Array`);
  }
  const shape: number[] = [];
  let probe: unknown = input;
  while (Array.isArray(probe)) {
    shape.push(probe.length);
    probe = probe.length > 0 ? probe[0] : undefined;
  }
  const data: number[] = [];
  const visit = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${name}: expected numeric elements, got ${typeof node}`);
      }
      data.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new RangeError(`${name}: ragged array shape at axis ${depth}`);
    }
    for (let i = 0; i < node.length; i++) {
      visit(node[i], depth + 1);
    }
  };
  visit(input, 0);
  return { shape, data };
}

/** Compute row-major strides for `shape`. */
function stridesOf(shape: readonly number[]): number[] {
  const strides = new Array<number>(shape.length);
  let s = 1;
  for (let i = shape.length - 1; i >= 0; i--) {
    strides[i] = s;
    s *= shape[i];
  }
  return strides;
}

/** Build a nested JS array from a flat buffer and `shape`. */
function reshapeND(data: readonly number[], shape: readonly number[]): NDArray {
  if (shape.length === 0) return data[0];
  let idx = 0;
  const build = (depth: number): NDArray => {
    const len = shape[depth];
    const out: NDArray[] = new Array<NDArray>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) out[i] = data[idx++];
      return out;
    }
    for (let i = 0; i < len; i++) out[i] = build(depth + 1);
    return out;
  };
  return build(0);
}

/** Broadcast weight array `b` with `bShape` to target `xShape`. */
function broadcastWeights(
  xShape: readonly number[],
  bShape: readonly number[],
  bData: readonly number[]
): number[] {
  const ndim = xShape.length;
  if (bShape.length > ndim) {
    throw new RangeError('logsumexp: weights b have more dimensions than input x');
  }
  const pad = ndim - bShape.length;
  const bStrides = stridesOf(bShape);
  const effStrides = new Array<number>(ndim).fill(0);
  for (let d = 0; d < bShape.length; d++) {
    const bd = bShape[d];
    const xd = xShape[pad + d];
    if (bd === xd) {
      effStrides[pad + d] = bStrides[d];
    } else if (bd === 1) {
      effStrides[pad + d] = 0;
    } else {
      throw new RangeError(
        `logsumexp: weights shape [${bShape.join(',')}] cannot broadcast to [${xShape.join(',')}]`
      );
    }
  }
  let total = 1;
  for (const d of xShape) total *= d;
  const out = new Array<number>(total);
  const coords = new Array<number>(ndim).fill(0);
  for (let flat = 0; flat < total; flat++) {
    let bIdx = 0;
    for (let d = 0; d < ndim; d++) bIdx += coords[d] * effStrides[d];
    out[flat] = bData[bIdx];
    for (let d = ndim - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < xShape[d]) break;
      coords[d] = 0;
    }
  }
  return out;
}

/** Numerically stable 1D weighted log-sum-exp returning `{ value, sign }`. */
function lseReduce1D(
  xs: readonly number[],
  bs: readonly number[] | null
): { value: number; sign: number } {
  if (xs.length === 0) return { value: -Infinity, sign: 0 };
  for (let i = 0; i < xs.length; i++) {
    if (Number.isNaN(xs[i])) return { value: NaN, sign: NaN };
    if (bs !== null && Number.isNaN(bs[i])) return { value: NaN, sign: NaN };
  }
  if (bs === null) {
    const m = maxOf(xs);
    if (!Number.isFinite(m)) return { value: m, sign: m === -Infinity ? 0 : 1 };
    let acc = 0;
    for (let i = 0; i < xs.length; i++) acc += Math.exp(xs[i] - m);
    return { value: m + Math.log(acc), sign: 1 };
  }
  let m = -Infinity;
  let anyNonZero = false;
  for (let i = 0; i < xs.length; i++) {
    if (bs[i] !== 0) {
      anyNonZero = true;
      if (xs[i] > m) m = xs[i];
    }
  }
  if (!anyNonZero || m === -Infinity) return { value: -Infinity, sign: 0 };
  if (m === Infinity) {
    let pos = false;
    let neg = false;
    for (let i = 0; i < xs.length; i++) {
      if (xs[i] === Infinity && bs[i] !== 0) {
        if (bs[i] > 0) pos = true;
        else neg = true;
      }
    }
    if (pos && neg) return { value: NaN, sign: NaN };
    return { value: Infinity, sign: pos ? 1 : -1 };
  }
  let acc = 0;
  for (let i = 0; i < xs.length; i++) {
    if (bs[i] !== 0) acc += bs[i] * Math.exp(xs[i] - m);
  }
  if (acc === 0) return { value: -Infinity, sign: 0 };
  return { value: m + Math.log(Math.abs(acc)), sign: acc > 0 ? 1 : -1 };
}

/**
 * Log-sum-exp: `log(Σ bᵢ exp(xᵢ))`, shifted by the max for numerical stability.
 *
 * Supports 1D and N-D nested numeric arrays or `Float64Array`, optional reduction `axis`,
 * optional scaling weights `b` (including negative weights), `keepdims`, and `returnSign`
 * (matching `scipy.special.logsumexp`).
 */
export function logsumexp(x: Vec): number;
export function logsumexp(
  x: Vec | NumericTree,
  options: LogSumExpOptions & { returnSign: true }
): [NDArray, NDArray];
export function logsumexp(x: Vec | NumericTree, options?: LogSumExpOptions): NDArray;
export function logsumexp(x: unknown, options?: LogSumExpOptions): NDArray | [NDArray, NDArray] {
  // Fast path for the classic 1D unweighted call logsumexp(vec)
  if (options === undefined && x instanceof Float64Array) {
    const a = numberVector('logsumexp', x);
    if (a.length === 0) return -Infinity;
    const m = maxOf(a);
    if (!Number.isFinite(m)) return m;
    let acc = 0;
    for (let i = 0; i < a.length; i++) acc += Math.exp(a[i] - m);
    return m + Math.log(acc);
  }
  if (
    options === undefined &&
    Array.isArray(x) &&
    x.every((v): v is number => typeof v === 'number')
  ) {
    if (x.length === 0) return -Infinity;
    const m = maxOf(x);
    if (!Number.isFinite(m)) return m;
    let acc = 0;
    for (let i = 0; i < x.length; i++) acc += Math.exp(x[i] - m);
    return m + Math.log(acc);
  }

  const { shape, data } = flattenND('logsumexp', x);
  const ndim = shape.length;
  const keepdims = Boolean(options?.keepdims);
  const returnSign = Boolean(options?.returnSign);

  let bFlat: number[] | null = null;
  if (options?.b !== undefined) {
    const bInfo = flattenND('logsumexp', options.b);
    bFlat = broadcastWeights(shape, bInfo.shape, bInfo.data);
  }

  // Resolve reduced axes
  let reducedSet: Set<number>;
  if (options?.axis === undefined || options.axis === null) {
    reducedSet = new Set<number>(Array.from({ length: ndim }, (_, i) => i));
  } else {
    const rawAxes = Array.isArray(options.axis) ? options.axis : [options.axis];
    reducedSet = new Set<number>();
    for (const raw of rawAxes) {
      if (!Number.isInteger(raw))
        throw new RangeError(`logsumexp: axis must be an integer, got ${raw}`);
      const norm = raw < 0 ? raw + ndim : raw;
      if (norm < 0 || norm >= ndim) {
        throw new RangeError(`logsumexp: axis ${raw} out of bounds for array of dimension ${ndim}`);
      }
      if (reducedSet.has(norm)) throw new RangeError(`logsumexp: duplicate axis ${raw}`);
      reducedSet.add(norm);
    }
  }

  const outShape: number[] = [];
  const keptAxes: number[] = [];
  const redAxes: number[] = [];
  for (let d = 0; d < ndim; d++) {
    if (reducedSet.has(d)) {
      redAxes.push(d);
      if (keepdims) outShape.push(1);
    } else {
      keptAxes.push(d);
      outShape.push(shape[d]);
    }
  }

  const inStrides = stridesOf(shape);
  let outSize = 1;
  for (const d of outShape) outSize *= d;
  let redSize = 1;
  for (const d of redAxes) redSize *= shape[d];

  const valOut = new Array<number>(outSize);
  const signOut = new Array<number>(outSize);

  const keptShape = keptAxes.map((d) => shape[d]);
  const keptCoords = new Array<number>(keptAxes.length).fill(0);
  const redCoords = new Array<number>(redAxes.length).fill(0);
  const sliceX = new Array<number>(redSize);
  const sliceB = bFlat === null ? null : new Array<number>(redSize);

  for (let o = 0; o < outSize; o++) {
    let baseOffset = 0;
    for (let k = 0; k < keptAxes.length; k++) {
      baseOffset += keptCoords[k] * inStrides[keptAxes[k]];
    }
    redCoords.fill(0);
    for (let r = 0; r < redSize; r++) {
      let off = baseOffset;
      for (let j = 0; j < redAxes.length; j++) {
        off += redCoords[j] * inStrides[redAxes[j]];
      }
      sliceX[r] = data[off];
      if (sliceB !== null && bFlat !== null) sliceB[r] = bFlat[off];
      for (let j = redAxes.length - 1; j >= 0; j--) {
        redCoords[j]++;
        if (redCoords[j] < shape[redAxes[j]]) break;
        redCoords[j] = 0;
      }
    }
    const { value, sign } = lseReduce1D(sliceX, sliceB);
    valOut[o] = !returnSign && sign < 0 ? NaN : value;
    signOut[o] = sign;

    for (let k = keptAxes.length - 1; k >= 0; k--) {
      keptCoords[k]++;
      if (keptCoords[k] < keptShape[k]) break;
      keptCoords[k] = 0;
    }
  }

  const valRes = reshapeND(valOut, outShape);
  if (returnSign) {
    return [valRes, reshapeND(signOut, outShape)];
  }
  return valRes;
}

/** Untyped entry point used by the `mathTyped` wrapper after unwrapping Matrix instances. */
export function logsumexpUnknown(
  x: unknown,
  options?: LogSumExpOptions
): NDArray | [NDArray, NDArray] {
  if (x instanceof Float64Array) {
    return options === undefined ? logsumexp(x) : logsumexp(x, options);
  }
  return logsumexp(toNumericTree(x), options);
}

function toNumericTree(x: unknown): NumericTree {
  if (typeof x === 'number') return x;
  if (x instanceof Float64Array) return Array.from(x);
  if (Array.isArray(x)) {
    return x.map(toNumericTree);
  }
  throw new TypeError(
    `logsumexp: expected number, numeric array, or Float64Array, got ${typeof x}`
  );
}

/** Softmax: `exp(xᵢ − max) / Σ exp(x − max)`. Returns a probability vector. */
export function softmax(x: Vec): number[] {
  const a = numberVector('softmax', x);
  if (a.length === 0) return [];
  const m = maxOf(a);
  const e = a.map((v) => Math.exp(v - m));
  const z = _sum(e) as number;
  return e.map((v) => v / z);
}

/**
 * Cumulative product (running ∏). Output has the same shape as the input.
 *
 * A vector needs no axis. For an array of more dimensions, pass an axis or the options
 * `{ axis, dtype, includeInitial, skipNaN, out }`; the axis defaults to 0, as in `cumsum`, and
 * `axis: null` flattens (the NumPy default).
 *
 * @example cumprod([[1, 2], [3, 4]], 1) // [[1, 2], [3, 12]]
 */
export function cumprod(x: object, axis: number, options?: AxisCumulateOptions): unknown;
export function cumprod(x: object, options: AxisCumulateOptions): unknown;
export function cumprod(x: Vec): number[];
export function cumprod(
  x: Vec | object,
  axisOrOptions?: number | AxisCumulateOptions,
  options?: AxisCumulateOptions
): unknown {
  if (axisOrOptions === undefined && options === undefined) return cumprodVector(x as Vec);
  const byOptions = axisOrOptions !== null && typeof axisOrOptions === 'object';
  if (byOptions && options !== undefined) {
    throw new TypeError('cumprod: options object cannot be supplied twice');
  }
  return cumulateWithAxisOptions(
    'cumprod',
    x,
    byOptions ? undefined : axisOrOptions,
    (byOptions ? axisOrOptions : options) ?? {},
    0,
    { scan: (line) => cumprodVector(line as number[]), op: 'prod' }
  );
}

function cumprodVector(x: Vec): number[] {
  const a = numberVector('cumprod', x);
  const out = new Array<number>(a.length);
  let p = 1;
  for (let i = 0; i < a.length; i++) {
    p *= a[i];
    out[i] = p;
  }
  return out;
}

/**
 * Prefix extreme. `replace(value, extreme)` is true when `value` should
 * become the running extreme. `cummax` uses `>` and seed `-Infinity`;
 * `cummin` uses `<` and seed `Infinity`. A NaN becomes the extreme and stays it, as in NumPy
 * (`maximum.accumulate`): the relational operators are false for NaN, so no later value
 * replaces a NaN extreme.
 */
function cumulativeExtreme(
  name: string,
  x: Vec,
  seed: number,
  replace: (value: number, extreme: number) => boolean
): number[] {
  const a = numberVector(name, x);
  const out = new Array<number>(a.length);
  let extreme = seed;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== a[i] || replace(a[i], extreme)) extreme = a[i];
    out[i] = extreme;
  }
  return out;
}

/** Cumulative maximum (running max). */
export function cummax(x: Vec): number[] {
  return cumulativeExtreme('cummax', x, -Infinity, (value, extreme) => value > extreme);
}

/** Cumulative minimum (running min). */
export function cummin(x: Vec): number[] {
  return cumulativeExtreme('cummin', x, Infinity, (value, extreme) => value < extreme);
}

/**
 * Cumulative trapezoidal integral of samples `y` (optionally over abscissae
 * `x`, else unit spacing or a scalar `dx`). Output has the same length as `y`
 * with a leading 0 (the MATLAB `cumtrapz` convention).
 */
export function cumtrapz(y: Vec, x?: Vec | number): number[] {
  const a = numberVector('cumtrapz', y);
  const out = new Array<number>(a.length).fill(0);
  let dxAt: (i: number) => number;
  if (typeof x === 'number') {
    dxAt = () => x;
  } else if (x !== undefined) {
    const xs = numberVector('cumtrapz', x);
    if (xs.length < a.length)
      throw new Error(
        `cumtrapz: abscissa x (length ${xs.length}) is shorter than y (length ${a.length})`
      );
    dxAt = (i: number) => xs[i + 1] - xs[i];
  } else {
    dxAt = () => 1;
  }
  let acc = 0;
  for (let i = 1; i < a.length; i++) {
    acc += ((a[i] + a[i - 1]) / 2) * dxAt(i - 1);
    out[i] = acc;
  }
  return out;
}
