/**
 * Argument checks and flat-vector broadcasting for the real special functions of #1632.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import type { Cx } from '@danielsimonjr/mathts-core/special';

/** One number, or a flat vector of numbers. */
export type BroadcastArg = number | readonly number[] | Float64Array;

/** The argument tuple `P` with each element type replaced by `T` (optional elements stay optional). */
type Retyped<P extends number[], T> = { [I in keyof P]: T };

/**
 * A real function that also maps over flat vectors, like a SciPy ufunc.
 *
 * Numbers only give a number. A `Float64Array` argument (and no plain array) gives a
 * `Float64Array`; a plain array argument gives a `number[]`. All vectors of one call must have the
 * same length, and a number is used for every element.
 */
export interface BroadcastFunction<P extends number[]> {
  (...args: P): number;
  (...args: Retyped<P, number | Float64Array>): Float64Array;
  (...args: Retyped<P, BroadcastArg>): number[];
}

/** The type of a value, for an error message. */
export function kindOf(value: unknown): string {
  return value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
}

/**
 * Wrap a real scalar kernel with argument checks and flat-vector broadcasting.
 *
 * @param name - Function name used in the error messages
 * @param kernel - Scalar kernel; `kernel.length` arguments are required
 * @param maxArgs - Largest accepted number of arguments (default `kernel.length`)
 * @throws TypeError (when called) for a wrong number of arguments or a non-numeric argument
 * @throws RangeError (when called) if two vector arguments differ in length
 */
export function broadcastKernel<P extends number[]>(
  name: string,
  kernel: (...args: P) => number,
  maxArgs: number = kernel.length
): BroadcastFunction<P> {
  const wrapped = (...args: readonly unknown[]): number | number[] | Float64Array => {
    if (args.length < kernel.length || args.length > maxArgs) {
      throw new TypeError(
        `${name}: expected ${kernel.length === maxArgs ? '' : `${kernel.length} to `}${maxArgs} arguments, got ${args.length}`
      );
    }
    let size = -1;
    let hasPlainArray = false;
    for (const [i, arg] of args.entries()) {
      if (typeof arg === 'number') continue;
      if (!Array.isArray(arg) && !(arg instanceof Float64Array)) {
        throw new TypeError(
          `${name}: argument ${i + 1} must be a number, number[] or Float64Array, got ${kindOf(arg)}`
        );
      }
      if (size >= 0 && arg.length !== size) {
        throw new RangeError(`${name}: vector arguments differ in length (${size}, ${arg.length})`);
      }
      size = arg.length;
      hasPlainArray ||= Array.isArray(arg);
    }
    const evaluate = (index: number): number => {
      const row = args.map((arg) => {
        const value: unknown = typeof arg === 'number' ? arg : (arg as ArrayLike<unknown>)[index];
        if (typeof value !== 'number') {
          throw new TypeError(`${name}: element ${index} must be a number, got ${kindOf(value)}`);
        }
        return value;
      });
      return kernel(...(row as P));
    };
    if (size < 0) return evaluate(0);
    const out = hasPlainArray ? new Array<number>(size) : new Float64Array(size);
    for (let i = 0; i < size; i++) out[i] = evaluate(i);
    return out;
  };
  Object.defineProperty(wrapped, 'name', { value: name });
  return wrapped as BroadcastFunction<P>;
}

/** Throw a TypeError unless `value` is a `number`; return it. */
export function realArgument(name: string, label: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: ${label} must be a number, got ${kindOf(value)}`);
  }
  return value;
}

/** Throw unless `value` is an integer (TypeError for a non-number, RangeError otherwise); return it. */
export function integerArgument(
  name: string,
  label: string,
  value: unknown,
  min = -Infinity
): number {
  const v = realArgument(name, label, value);
  if (!Number.isInteger(v) || v < min) {
    throw new RangeError(
      `${name}: ${label} must be an integer${min === -Infinity ? '' : ` >= ${min}`}, got ${v}`
    );
  }
  return v;
}

/** Read a `number` or `Complex` argument as a real/imaginary pair; TypeError for another type. */
export function complexArgument(name: string, label: string, value: unknown): Cx {
  if (typeof value === 'number') return { re: value, im: 0 };
  if (isComplex(value)) return { re: value.re, im: value.im };
  throw new TypeError(`${name}: ${label} must be a number or Complex, got ${kindOf(value)}`);
}

/** Box a real/imaginary pair as a `Complex`. */
export function boxComplex(z: Cx): Complex {
  return new Complex(z.re, z.im);
}
