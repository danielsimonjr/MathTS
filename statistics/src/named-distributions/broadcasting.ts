/**
 * Array broadcasting for the MATLAB-style distribution functions.
 *
 * An argument is a number, a nested array, a typed array or an object with `toArray()` (a matrix).
 * Shapes combine by the NumPy rule: they align at the last dimension, and a dimension of 1
 * stretches. MATLAB scalar expansion is the case in which all but one argument is a scalar.
 *
 * @packageDocumentation
 */
import { type NestedArray } from '@danielsimonjr/mathts-core/internal';
import { parseMatlabCallArgs } from '../random-generators/matlab-rng.js';
import { type Generator } from '../random-generators/generator.js';

/** A numeric argument that broadcasts. */
export type NumericArg =
  number | NestedArray<number> | ArrayLike<number> | { toArray: () => unknown };

/** The value of a function of broadcast arguments: a number, or a nested array of the shape. */
export type NumericResult = NestedArray<number>;

/** A flat (row-major) copy of an argument, with its shape (`[]` for a scalar). */
export interface FlatArray {
  shape: number[];
  data: number[];
}

/** Flatten one argument; a `TypeError` names the function and the argument when it is not numeric. */
export function flattenArg(fn: string, name: string, value: unknown): FlatArray {
  if (typeof value === 'number') return { shape: [], data: [value] };
  let source: unknown = value;
  if (typeof source === 'object' && source !== null && 'toArray' in source) {
    const { toArray } = source;
    if (typeof toArray === 'function') source = toArray.call(source);
  }
  if (ArrayBuffer.isView(source) && 'length' in source) source = Array.from(source as Float64Array);
  if (!Array.isArray(source)) {
    throw new TypeError(`${fn}: ${name} must be a number or an array of numbers`);
  }
  const shape: number[] = [];
  for (let level: unknown = source; Array.isArray(level); level = level[0]) {
    shape.push(level.length);
    if (level.length === 0) break;
  }
  const data: number[] = [];
  const visit = (level: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof level !== 'number') {
        throw new TypeError(`${fn}: ${name} must hold numbers only`);
      }
      data.push(level);
      return;
    }
    const row = ArrayBuffer.isView(level) ? Array.from(level as Float64Array) : level;
    if (!Array.isArray(row) || row.length !== shape[depth]) {
      throw new RangeError(`${fn}: ${name} must be a rectangular array`);
    }
    for (const item of row) visit(item, depth + 1);
  };
  visit(source, 0);
  return { shape, data };
}

/** The common shape of several shapes; throws a `RangeError` when they do not broadcast. */
export function broadcastArgShape(fn: string, shapes: readonly (readonly number[])[]): number[] {
  const rank = Math.max(0, ...shapes.map((s) => s.length));
  const out = new Array<number>(rank).fill(1);
  for (const shape of shapes) {
    const offset = rank - shape.length;
    shape.forEach((n, i) => {
      if (n === 1) return;
      if (out[offset + i] !== 1 && out[offset + i] !== n) {
        throw new RangeError(
          `${fn}: argument sizes ${shapes.map((s) => `[${s.join(', ')}]`).join(' and ')} do not match`
        );
      }
      out[offset + i] = n;
    });
  }
  return out;
}

/** Give a row-major list the nested shape. */
export function nestRowMajor(shape: readonly number[], data: readonly number[]): NumericResult {
  if (shape.length === 0) return data[0];
  const build = (depth: number, start: number, size: number): NumericResult => {
    if (depth === shape.length) return data[start];
    const step = shape[depth] === 0 ? 0 : size / shape[depth];
    return Array.from({ length: shape[depth] }, (_, i) => build(depth + 1, start + i * step, step));
  };
  return build(0, 0, data.length);
}

/** A reader of the values of all arguments at one (row-major) position of the common shape. */
function alignedReader(
  shape: readonly number[],
  args: readonly FlatArray[]
): (position: number) => number[] {
  const strides = args.map(({ shape: own }) => {
    const out = new Array<number>(shape.length).fill(0);
    let stride = 1;
    for (let i = own.length - 1; i >= 0; i--) {
      if (own[i] !== 1) out[shape.length - own.length + i] = stride;
      stride *= own[i];
    }
    return out;
  });
  return (position) => {
    const index = new Array<number>(shape.length);
    for (let d = shape.length - 1; d >= 0; d--) {
      index[d] = position % shape[d];
      position = Math.floor(position / shape[d]);
    }
    return args.map(({ data }, a) => {
      let at = 0;
      for (let d = 0; d < shape.length; d++) at += index[d] * strides[a][d];
      return data[at];
    });
  };
}

const sizeOf = (shape: readonly number[]): number => shape.reduce((a, b) => a * b, 1);

/**
 * Apply `f` to every position of the broadcast arguments.
 *
 * @param fn - Name for the error messages
 * @param names - Argument names for the error messages
 * @param args - The arguments
 * @param f - Function of one value of each argument
 */
export function mapBroadcast(
  fn: string,
  names: readonly string[],
  args: readonly unknown[],
  f: (...values: number[]) => number
): NumericResult {
  if (args.every((a) => typeof a === 'number')) return f(...(args as number[]));
  const flat = args.map((a, i) => flattenArg(fn, names[i], a));
  const shape = broadcastArgShape(
    fn,
    flat.map((a) => a.shape)
  );
  const read = alignedReader(shape, flat);
  const data = Array.from({ length: sizeOf(shape) }, (_, i) => f(...read(i)));
  return nestRowMajor(shape, data);
}

/**
 * Draw one variate for every position of the broadcast parameters, or of the requested size.
 *
 * The conventions are those of `rand`: `n` alone is an `n x n` array, `[m, n]` or `m, n` give the
 * shape, and the array is filled column by column from the global MATLAB stream (`rng`), or from
 * the `{ stream }` or `{ seed }` option. Without a size the shape is that of the parameters. With a
 * size, the parameters must broadcast to it.
 *
 * @param fn - Name for the error messages
 * @param names - Parameter names for the error messages
 * @param params - Parameters: numbers or arrays
 * @param size - Trailing size arguments and options
 * @param draw - One variate from the values of the parameters
 */
export function randomBroadcast(
  fn: string,
  names: readonly string[],
  params: readonly unknown[],
  size: readonly unknown[],
  draw: (generator: Generator, values: readonly number[]) => number
): NumericResult {
  const flat = params.map((a, i) => flattenArg(fn, names[i], a));
  const own = broadcastArgShape(
    fn,
    flat.map((a) => a.shape)
  );
  const { gen, dims, singlePrecision } = parseMatlabCallArgs(fn, size);
  const shape = dims ?? own;
  if (dims) {
    const fits =
      own.length <= dims.length &&
      own.every((n, i) => n === 1 || n === dims[dims.length - own.length + i]);
    if (!fits) {
      throw new RangeError(
        `${fn}: parameters of size [${own.join(', ')}] do not fit the size [${dims.join(', ')}]`
      );
    }
  }
  const read = alignedReader(shape, flat);
  const total = sizeOf(shape);
  const data = new Array<number>(total);
  // Visit the positions in column-major order, as MATLAB fills an array.
  const index = new Array<number>(shape.length).fill(0);
  const strides = shape.map((_, d) => sizeOf(shape.slice(d + 1)));
  for (let i = 0; i < total; i++) {
    let at = 0;
    for (let d = 0; d < shape.length; d++) at += index[d] * strides[d];
    const value = draw(gen, read(at));
    data[at] = singlePrecision ? Math.fround(value) : value;
    for (let d = 0; d < shape.length && ++index[d] === shape[d]; d++) index[d] = 0;
  }
  return nestRowMajor(shape, data);
}
