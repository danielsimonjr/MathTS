/**
 * NumPy-style axis reductions over rectangular data of any rank: `axis`, `keepdims`, `where`,
 * `initial`, `dtype` and `out`, plus the cumulative counterparts.
 *
 * The engine only groups elements. The value of each group comes from the one-dimensional
 * function that the caller passes in, so an exact scalar type (BigNumber, Fraction, Complex,
 * bigint, Unit) reduces with the same code as a plain call on a vector.
 */
import { assertAllocSize } from './allocation.js';
import { parseStatOptions, readSkip, type StatReduceOptions } from './reduction-input.js';

/** Element types that a reduction can cast to and accumulate in. */
export type ReductionDtype =
  | 'float64'
  | 'float32'
  | 'int8'
  | 'int16'
  | 'int32'
  | 'int64'
  | 'uint8'
  | 'uint16'
  | 'uint32'
  | 'uint64';

/** MATLAB `outtype` of `sum`: `'default'`, `'double'` or `'native'`. */
export type ReductionOutType = 'default' | 'double' | 'native';

/** Options of an axis-aware reduction: the statistics options plus the NumPy keywords. */
export interface AxisReduceOptions extends StatReduceOptions {
  /** Axis, or axes, to reduce. Negative values count from the last axis. `null` reduces all. */
  axis?: number | readonly number[] | null;
  /** Keep each reduced axis with length 1. */
  keepdims?: boolean;
  /** Mask that broadcasts to the shape of the data. A falsy entry leaves the element out. */
  where?: unknown;
  /** Start value of the reduction. It also defines the result of an empty slice. */
  initial?: unknown;
  /** Type to cast the elements to, and to accumulate in. */
  dtype?: ReductionDtype;
  /** MATLAB output type (`sum` only). Conflicts with `dtype`. */
  outtype?: ReductionOutType;
  /** Destination. A typed array is filled in row-major order; a nested array keeps its shape. */
  out?: unknown;
}

/** Options of an axis-aware cumulative function. */
export interface AxisCumulateOptions {
  /** Axis to accumulate along. Negative values count from the last axis. `null` flattens. */
  axis?: number | null;
  /** Type to cast the elements to, and to accumulate in. */
  dtype?: ReductionDtype;
  /** Start each line with the identity (0 or 1), so that the axis is one element longer. */
  includeInitial?: boolean;
  /** Treat NaN as the identity. */
  skipNaN?: boolean;
  /** Destination. A typed array is filled in row-major order; a nested array keeps its shape. */
  out?: unknown;
}

/** Rectangular data in row-major order. A scalar has the empty shape. */
export interface AxisData {
  /** Length of each axis. */
  readonly shape: readonly number[];
  /** The elements in row-major order. */
  readonly data: readonly unknown[];
}

const AXIS_KEYS = ['axis', 'keepdims', 'where', 'initial', 'dtype', 'outtype', 'out'] as const;

/** True when `opts` holds an option that only the axis engine understands. */
export function hasAxisOptions(opts: object): boolean {
  return AXIS_KEYS.some((key) => Object.hasOwn(opts, key));
}

/** The elements of one level of nested data, or `undefined` for a scalar. */
function levelOf(value: unknown): ArrayLike<unknown> | undefined {
  if (Array.isArray(value)) return value;
  if (value === null || typeof value !== 'object') return undefined;
  if (ArrayBuffer.isView(value)) {
    return 'length' in value ? (value as ArrayLike<unknown> & ArrayBufferView) : undefined;
  }
  if ('toArray' in value && typeof value.toArray === 'function') {
    return levelOf((value as { toArray(): unknown }).toArray());
  }
  if ('toNested' in value && typeof value.toNested === 'function') {
    return levelOf((value as { toNested(): unknown }).toNested());
  }
  return undefined;
}

/**
 * Read a scalar, nested array, typed array, matrix or tensor as rectangular row-major data.
 *
 * @throws TypeError for `null` or `undefined`.
 * @throws RangeError when the rows have different lengths or depths.
 */
export function axisData(fn: string, input: unknown): AxisData {
  if (input === null || input === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  const shape: number[] = [];
  let level = levelOf(input);
  while (level !== undefined) {
    shape.push(level.length);
    level = level.length > 0 ? levelOf(level[0]) : undefined;
  }
  const data: unknown[] = [];
  const walk = (value: unknown, depth: number): void => {
    const items = levelOf(value);
    if (depth === shape.length ? items !== undefined : items?.length !== shape[depth]) {
      throw new RangeError(`${fn}: input array must be rectangular (non-ragged)`);
    }
    if (items === undefined) {
      data.push(value);
      return;
    }
    for (let i = 0; i < items.length; i++) walk(items[i], depth + 1);
  };
  walk(input, 0);
  return { shape, data };
}

const sizeOf = (shape: readonly number[]): number => shape.reduce((n, d) => n * d, 1);

/** Nest row-major `flat` data to `shape`. The empty shape gives the single element. */
export function nestAxisData(shape: readonly number[], flat: readonly unknown[]): unknown {
  let cursor = 0;
  const build = (depth: number): unknown =>
    depth === shape.length
      ? flat[cursor++]
      : Array.from({ length: shape[depth] }, () => build(depth + 1));
  return build(0);
}

/**
 * Resolve an axis option to sorted, non-negative axes. `undefined` and `null` give every axis.
 *
 * @throws TypeError when an axis is not an integer.
 * @throws RangeError when an axis is out of range or repeated.
 */
export function resolveAxes(fn: string, ndim: number, axis: unknown): number[] {
  if (axis === undefined || axis === null) return Array.from({ length: ndim }, (_, i) => i);
  const seen = new Set<number>();
  for (const a of Array.isArray(axis) ? (axis as unknown[]) : [axis]) {
    if (typeof a !== 'number' || !Number.isInteger(a)) {
      throw new TypeError(`${fn}: axis must be an integer, an array of integers, or null`);
    }
    const d = a < 0 ? a + ndim : a;
    if (d < 0 || d >= ndim) {
      throw new RangeError(`${fn}: axis ${a} is out of bounds for array of dimension ${ndim}`);
    }
    if (seen.has(d)) throw new RangeError(`${fn}: duplicate value in axis`);
    seen.add(d);
  }
  return [...seen].sort((a, b) => a - b);
}

/** The groups of a reduction: the flat indices of each slice, and the shape of the result. */
export interface AxisSlices {
  /** Shape of the result. */
  readonly shape: number[];
  /** For each result element, the row-major indices of its slice, in row-major order. */
  readonly slices: number[][];
}

/** Group the flat indices of data with `shape` by the axes that `axes` does not name. */
export function axisSlices(
  fn: string,
  shape: readonly number[],
  axes: readonly number[],
  keepdims: boolean
): AxisSlices {
  const reduced = shape.map((_, d) => axes.includes(d));
  const outShape = shape.flatMap((n, d) => (reduced[d] ? (keepdims ? [1] : []) : [n]));
  assertAllocSize(fn, outShape);
  const strides = new Array<number>(shape.length).fill(0);
  let step = 1;
  for (let d = shape.length - 1; d >= 0; d--) {
    if (reduced[d]) continue;
    strides[d] = step;
    step *= shape[d];
  }
  const slices: number[][] = Array.from({ length: sizeOf(outShape) }, () => []);
  const total = sizeOf(shape);
  const at = new Array<number>(shape.length).fill(0);
  let slot = 0;
  for (let i = 0; i < total; i++) {
    slices[slot].push(i);
    for (let d = shape.length - 1; d >= 0; d--) {
      slot += strides[d];
      if (++at[d] < shape[d]) break;
      slot -= strides[d] * shape[d];
      at[d] = 0;
    }
  }
  return { shape: outShape, slices };
}

/** Truth value of a mask entry. */
function isTrue(value: unknown): boolean {
  if (value !== null && typeof value === 'object' && 'valueOf' in value) {
    return Boolean(value.valueOf());
  }
  return Boolean(value);
}

/** Broadcast a mask to `shape` and return one boolean per element. */
function broadcastMask(fn: string, where: unknown, shape: readonly number[]): boolean[] {
  const mask = axisData(`${fn}: where`, where);
  const lead = shape.length - mask.shape.length;
  if (lead < 0 || mask.shape.some((n, d) => n !== 1 && n !== shape[lead + d])) {
    throw new RangeError(
      `${fn}: where with shape (${mask.shape.join(',')}) does not broadcast to (${shape.join(',')})`
    );
  }
  const out = new Array<boolean>(sizeOf(shape));
  const at = new Array<number>(shape.length).fill(0);
  for (let i = 0; i < out.length; i++) {
    let j = 0;
    for (let d = 0; d < mask.shape.length; d++) {
      j = j * mask.shape[d] + (mask.shape[d] === 1 ? 0 : at[lead + d]);
    }
    out[i] = isTrue(mask.data[j]);
    for (let d = shape.length - 1; d >= 0 && ++at[d] === shape[d]; d--) at[d] = 0;
  }
  return out;
}

/** True for a NaN number, a NaN BigNumber, or a Complex with a NaN part. */
export function isNaNElement(value: unknown): boolean {
  if (typeof value === 'number') return Number.isNaN(value);
  if (value === null || typeof value !== 'object') return false;
  if ('isNaN' in value && typeof value.isNaN === 'function') {
    return (value as { isNaN(): boolean }).isNaN();
  }
  return 're' in value && 'im' in value && (Number.isNaN(value.re) || Number.isNaN(value.im));
}

const INTEGER_BITS: Readonly<Record<string, readonly [bits: number, signed: boolean]>> = {
  int8: [8, true],
  int16: [16, true],
  int32: [32, true],
  int64: [64, true],
  uint8: [8, false],
  uint16: [16, false],
  uint32: [32, false],
  uint64: [64, false],
};

/** Read a real element as a number. */
function realNumber(fn: string, value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean' || typeof value === 'bigint') return Number(value);
  if (value !== null && typeof value === 'object') {
    if ('toNumber' in value && typeof value.toNumber === 'function') {
      return (value as { toNumber(): number }).toNumber();
    }
    const v: unknown = value.valueOf();
    if (typeof v === 'number') return v;
  }
  throw new TypeError(`${fn}: dtype needs real numbers, got ${typeof value}`);
}

function assertDtype(fn: string, dtype: unknown): asserts dtype is ReductionDtype {
  if (dtype !== 'float64' && dtype !== 'float32' && !Object.hasOwn(INTEGER_BITS, String(dtype))) {
    throw new TypeError(
      `${fn}: unknown dtype "${String(dtype)}". Expected float64, float32, or a signed or ` +
        'unsigned integer type of 8, 16, 32 or 64 bits.'
    );
  }
}

/** Arithmetic in one element type: how to cast an element, combine two, and give the result. */
interface DtypeKernel {
  fold(values: readonly unknown[]): unknown;
  scan(values: readonly unknown[]): unknown[];
}

/**
 * Sum or product in an integer type. `wrap` keeps the low bits, as NumPy does. Otherwise the
 * accumulator saturates at the limits of the type after every step, as MATLAB `'native'` does.
 */
function integerKernel(
  fn: string,
  dtype: ReductionDtype,
  op: 'sum' | 'prod',
  overflow: 'wrap' | 'saturate'
): DtypeKernel {
  const [bits, signed] = INTEGER_BITS[dtype];
  const lo = signed ? -(1n << BigInt(bits - 1)) : 0n;
  const hi = signed ? (1n << BigInt(bits - 1)) - 1n : (1n << BigInt(bits)) - 1n;
  const fit = (x: bigint): bigint => {
    if (overflow === 'saturate') return x < lo ? lo : x > hi ? hi : x;
    return signed ? BigInt.asIntN(bits, x) : BigInt.asUintN(bits, x);
  };
  const cast = (value: unknown): bigint => {
    if (typeof value === 'bigint') return fit(value);
    const x = realNumber(fn, value);
    if (!Number.isFinite(x)) throw new RangeError(`${fn}: cannot cast ${x} to ${dtype}`);
    return fit(BigInt(Math.trunc(x)));
  };
  const give = (x: bigint): unknown => (bits === 64 ? x : Number(x));
  const step = (acc: bigint, value: unknown): bigint =>
    fit(op === 'sum' ? acc + cast(value) : acc * cast(value));
  const start = op === 'sum' ? 0n : 1n;
  return {
    fold: (values) => give(values.reduce<bigint>(step, start)),
    scan: (values) => {
      let acc = start;
      return values.map((value) => give((acc = step(acc, value))));
    },
  };
}

/** Sum or product with float32 rounding after every step, as a NumPy float32 accumulate. */
function float32Scan(fn: string, op: 'sum' | 'prod', values: readonly unknown[]): number[] {
  let acc = op === 'sum' ? 0 : 1;
  return values.map((value) => {
    const x = Math.fround(realNumber(fn, value));
    return (acc = Math.fround(op === 'sum' ? acc + x : acc * x));
  });
}

/** Store a result in `out` when the caller gave one, else return it as nested arrays. */
function deliver(
  fn: string,
  out: unknown,
  shape: readonly number[],
  flat: readonly unknown[]
): unknown {
  if (out === undefined) return nestAxisData(shape, flat);
  const misfit = (): RangeError =>
    new RangeError(`${fn}: out does not have the shape (${shape.join(',')}) of the result`);
  if (ArrayBuffer.isView(out) && !(out instanceof DataView)) {
    const target = out as ArrayBufferView & { length: number; [index: number]: unknown };
    if (target.length !== flat.length) throw misfit();
    for (let i = 0; i < flat.length; i++) target[i] = flat[i];
    return out;
  }
  if (!Array.isArray(out)) throw new TypeError(`${fn}: out must be an array or a typed array`);
  if (shape.length === 0) throw misfit();
  const found = axisData(`${fn}: out`, out).shape;
  if (found.length !== shape.length || found.some((n, d) => n !== shape[d])) throw misfit();
  let cursor = 0;
  const fill = (level: unknown[], depth: number): void => {
    for (let i = 0; i < level.length; i++) {
      if (depth === shape.length - 1) level[i] = flat[cursor++];
      else fill(level[i] as unknown[], depth + 1);
    }
  };
  fill(out, 0);
  return out;
}

/** How a reduction handles one slice, and which options it accepts. */
export interface AxisReductionSpec {
  /**
   * Reduce the elements of one slice. `stat` holds `ddof` and `normalization` when
   * {@link AxisReductionSpec.normalization} is set and the caller passed one of them.
   */
  reduce(leaves: unknown[], stat?: StatReduceOptions): unknown;
  /** Result of an empty slice. Leave it out to reject an empty slice that has no `initial`. */
  readonly empty?: unknown;
  /** Accept `initial`. The value joins each slice as its first element. */
  readonly initial?: boolean;
  /** Accept `dtype`: any type for a sum or product, only the float types for a mean. */
  readonly dtype?: 'sum' | 'prod' | 'float';
  /** Accept `outtype`. */
  readonly outtype?: boolean;
  /** Accept `ddof` and `normalization`. */
  readonly normalization?: boolean;
  /** Reduce one slice with its weights. Leave it out to reject `weights`. */
  weighted?(leaves: number[], weights: number[], stat?: StatReduceOptions): unknown;
}

/** The one-to-one positions of `weights` in each slice, checked against the reduced axes. */
export function axisWeights(
  fn: string,
  weights: unknown,
  shape: readonly number[],
  axes: readonly number[]
): (flatIndex: number, position: number) => number {
  const w = axisData(`${fn}: weights`, weights);
  const values = w.data.map((x) => {
    if (typeof x !== 'number') throw new TypeError(`${fn}: weights must contain numbers`);
    return x;
  });
  const same = (a: readonly number[], b: readonly number[]): boolean =>
    a.length === b.length && a.every((n, i) => n === b[i]);
  if (same(w.shape, shape)) return (flatIndex) => values[flatIndex];
  if (
    same(
      w.shape,
      axes.map((d) => shape[d])
    )
  ) {
    return (_, position) => values[position];
  }
  throw new RangeError(
    `${fn}: weights with shape (${w.shape.join(',')}) match neither the data nor the reduced axes`
  );
}

const NATIVE_DTYPES: ReadonlyMap<string, ReductionDtype> = new Map([
  ['Int8Array', 'int8'],
  ['Int16Array', 'int16'],
  ['Int32Array', 'int32'],
  ['BigInt64Array', 'int64'],
  ['Uint8Array', 'uint8'],
  ['Uint8ClampedArray', 'uint8'],
  ['Uint16Array', 'uint16'],
  ['Uint32Array', 'uint32'],
  ['BigUint64Array', 'uint64'],
  ['Float32Array', 'float32'],
]);

/** The element type that MATLAB `outtype` selects for `input`. */
function outtypeDtype(fn: string, outtype: unknown, input: unknown): ReductionDtype {
  const native = ArrayBuffer.isView(input)
    ? (NATIVE_DTYPES.get(input.constructor.name) ?? 'float64')
    : 'float64';
  if (outtype === 'double') return 'float64';
  if (outtype === 'native') return native;
  if (outtype === 'default') return native === 'float32' ? 'float32' : 'float64';
  throw new TypeError(`${fn}: outtype must be "default", "double", or "native"`);
}

function optionalBoolean(fn: string, name: string, value: unknown): boolean {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new TypeError(`${fn}: ${name} must be a boolean`);
  }
  return value === true;
}

/** The axis request of a call: exactly one of the dimension argument, `axis`, `vecdim`, `all`. */
function requestedAxis(fn: string, dim: unknown, opts: AxisReduceOptions): unknown {
  const given = [dim, opts.axis, opts.vecdim, opts.all === true ? null : undefined].filter(
    (a) => a !== undefined
  );
  if (given.length > 1) {
    throw new TypeError(`${fn}: give the axis once, as an argument or as one option`);
  }
  const axis = given[0];
  return axis !== null && typeof axis === 'object' && !Array.isArray(axis) ? axis.valueOf() : axis;
}

/**
 * Reduce `input` for a call with an options object.
 *
 * @param fn - Function name for error messages.
 * @param input - Scalar, nested array, typed array, matrix or tensor.
 * @param dim - The positional dimension of the call, or `undefined`.
 * @param opts - The options object of the call.
 * @param spec - The slice kernel and the options that it accepts.
 * @returns A scalar when every axis is reduced without `keepdims`, else nested arrays, or `out`.
 * @throws TypeError for an unknown or unsupported option, or a value of the wrong type.
 * @throws RangeError for an axis out of range, ragged data, or an empty slice with no identity.
 */
export function reduceWithAxisOptions(
  fn: string,
  input: unknown,
  dim: unknown,
  opts: AxisReduceOptions,
  spec: AxisReductionSpec
): unknown {
  const reject = (key: string): TypeError =>
    new TypeError(`${fn}: option "${key}" is not supported`);
  const { axis: _axis, keepdims, where, initial, dtype, outtype, out, ...stat } = opts;
  if (Object.keys(stat).length > 0) parseStatOptions(stat);
  if (stat.returnIndex) throw new TypeError(`${fn}: returnIndex excludes the axis options`);
  if (stat.weights !== undefined && !spec.weighted) throw reject('weights');
  for (const key of ['ddof', 'normalization'] as const) {
    if (stat[key] !== undefined && !spec.normalization) throw reject(key);
  }
  if (initial !== undefined && !spec.initial) throw reject('initial');
  if (dtype !== undefined && !spec.dtype) throw reject('dtype');
  if (outtype !== undefined && !spec.outtype) throw reject('outtype');
  if (dtype !== undefined && outtype !== undefined) {
    throw new TypeError(`${fn}: give dtype or outtype, not both`);
  }

  const { shape, data } = axisData(fn, input);
  const axes = resolveAxes(fn, shape.length, requestedAxis(fn, dim, opts));
  const mask = where === undefined ? undefined : broadcastMask(fn, where, shape);
  const skipNaN = readSkip(stat) === true;
  const norm: StatReduceOptions = {};
  if (stat.ddof !== undefined) norm.ddof = stat.ddof;
  if (stat.normalization !== undefined) norm.normalization = stat.normalization;
  const request = Object.keys(norm).length > 0 ? norm : undefined;

  const type = outtype === undefined ? dtype : outtypeDtype(fn, outtype, input);
  let reduce = (leaves: unknown[]): unknown => spec.reduce(leaves, request);
  let cast: ((x: unknown) => unknown) | undefined;
  if (type !== undefined) {
    assertDtype(fn, type);
    if (type === 'float64' || type === 'float32') {
      const round = type === 'float32' ? Math.fround : (x: number): number => x;
      cast = (x) => round(realNumber(fn, x));
      reduce = (leaves) => round(realNumber(fn, spec.reduce(leaves, request)));
    } else if (spec.dtype === 'sum' || spec.dtype === 'prod') {
      const overflow = outtype === undefined ? 'wrap' : 'saturate';
      reduce = integerKernel(fn, type, spec.dtype, overflow).fold;
    } else {
      throw new TypeError(`${fn}: dtype must be "float64" or "float32"`);
    }
  }

  const weightOf =
    stat.weights === undefined ? undefined : axisWeights(fn, stat.weights, shape, axes);
  const groups = axisSlices(fn, shape, axes, optionalBoolean(fn, 'keepdims', keepdims));
  const flat = groups.slices.map((slice) => {
    const leaves: unknown[] = initial === undefined ? [] : [cast ? cast(initial) : initial];
    const weights: number[] = [];
    let used = 0;
    for (let k = 0; k < slice.length; k++) {
      const i = slice[k];
      if (mask !== undefined && !mask[i]) continue;
      used++;
      const x = data[i];
      const w = weightOf?.(i, k);
      if (skipNaN && (isNaNElement(x) || (w !== undefined && Number.isNaN(w)))) continue;
      leaves.push(cast ? cast(x) : x);
      if (w !== undefined) weights.push(w);
    }
    if (leaves.length === 0) {
      if ('empty' in spec) return spec.empty;
      if (used > 0) return NaN; // every element was a NaN that `skipNaN` dropped
      throw new RangeError(`${fn}: an empty slice has no result; pass the option initial`);
    }
    if (weightOf === undefined || !spec.weighted) return reduce(leaves);
    return spec.weighted(
      leaves.map((x) => realNumber(fn, x)),
      weights,
      request
    );
  });
  return deliver(fn, out, groups.shape, flat);
}

/** How a cumulative function handles one line. */
export interface AxisCumulationSpec {
  /** Prefix results of one line, of the same length. */
  scan(line: unknown[]): readonly unknown[];
  /** The operation, for `dtype` and for the identity (0 or 1). */
  readonly op: 'sum' | 'prod';
}

const CUMULATE_KEYS: ReadonlySet<string> = new Set([
  'axis',
  'dtype',
  'includeInitial',
  'skipNaN',
  'out',
]);

/**
 * Accumulate `input` along an axis.
 *
 * @param fn - Function name for error messages.
 * @param input - Scalar, nested array, typed array, matrix or tensor. A scalar is one element.
 * @param dim - The positional dimension of the call, or `undefined`.
 * @param opts - The options object of the call.
 * @param defaultAxis - Axis when the call gives none. `null` flattens the data.
 * @param spec - The line kernel and the operation.
 * @returns Nested arrays with the shape of the data (one longer with `includeInitial`), or `out`.
 */
export function cumulateWithAxisOptions(
  fn: string,
  input: unknown,
  dim: unknown,
  opts: AxisCumulateOptions,
  defaultAxis: number | null,
  spec: AxisCumulationSpec
): unknown {
  for (const key of Object.keys(opts)) {
    if (!CUMULATE_KEYS.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  const asked = requestedAxis(fn, dim, { axis: opts.axis });
  if (Array.isArray(asked)) throw new TypeError(`${fn}: axis must be an integer or null`);
  const source = axisData(fn, input);
  const axis = asked === undefined ? defaultAxis : asked;
  const flatten = axis === null || source.shape.length === 0;
  const shape = flatten ? [source.data.length] : source.shape;
  const [d] = resolveAxes(fn, shape.length, flatten ? 0 : axis);
  const includeInitial = optionalBoolean(fn, 'includeInitial', opts.includeInitial);
  const skipNaN = optionalBoolean(fn, 'skipNaN', opts.skipNaN);

  const { dtype } = opts;
  let identity: unknown = spec.op === 'sum' ? 0 : 1;
  let scan = spec.scan;
  if (dtype !== undefined) {
    assertDtype(fn, dtype);
    if (dtype === 'float32') scan = (line) => float32Scan(fn, spec.op, line);
    else if (dtype === 'float64') scan = (line) => spec.scan(line.map((x) => realNumber(fn, x)));
    else {
      scan = integerKernel(fn, dtype, spec.op, 'wrap').scan;
      if (INTEGER_BITS[dtype][0] === 64) identity = spec.op === 'sum' ? 0n : 1n;
    }
  }

  const length = shape[d];
  const outLength = length + (includeInitial ? 1 : 0);
  const outer = sizeOf(shape.slice(0, d));
  const inner = sizeOf(shape.slice(d + 1));
  const outShape = shape.map((n, i) => (i === d ? outLength : n));
  assertAllocSize(fn, outShape);
  const flat = new Array<unknown>(outer * outLength * inner);
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      const line = Array.from({ length }, (_, k) => {
        const x = source.data[(o * length + k) * inner + i];
        return skipNaN && isNaNElement(x) ? identity : x;
      });
      const prefix = scan(line);
      if (includeInitial) flat[o * outLength * inner + i] = identity;
      const shift = outLength - length;
      for (let k = 0; k < length; k++) {
        flat[(o * outLength + k + shift) * inner + i] = prefix[k];
      }
    }
  }
  return deliver(fn, opts.out, outShape, flat);
}
