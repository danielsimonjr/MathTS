/**
 * Array broadcasting for real scalar kernels (the ufunc contract of `scipy.special`).
 *
 * @packageDocumentation
 */

/** An argument of a {@link RealUfunc}: one number or a flat vector of numbers. */
export type RealUfuncArg = number | readonly number[] | Float64Array;

/** The argument list `P` with every element replaced by `T`; optional elements stay optional. */
type ArgumentsOf<P extends number[], T> = { [I in keyof P]: T };

/**
 * A real scalar kernel that also maps over flat vectors.
 *
 * - All arguments are numbers: the result is a number.
 * - Some arguments are `Float64Array`s and none is a plain array: a `Float64Array`.
 * - Some argument is a plain array: a `number[]`.
 *
 * All vectors of one call must have the same length; a number is used for every element.
 */
export interface RealUfunc<P extends number[]> {
  (...args: P): number;
  (...args: ArgumentsOf<P, number | Float64Array>): Float64Array;
  (...args: ArgumentsOf<P, RealUfuncArg>): number[];
}

function describe(value: unknown): string {
  return value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
}

/**
 * Wrap a real scalar kernel with argument checks and vector broadcasting.
 *
 * @param name - Function name used in error messages
 * @param kernel - Scalar kernel; `kernel.length` is the number of required arguments
 * @param maxArgs - Largest number of accepted arguments (default: the required ones)
 * @returns The broadcasting function
 */
export function realUfunc<P extends number[]>(
  name: string,
  kernel: (...args: P) => number,
  maxArgs: number = kernel.length
): RealUfunc<P> {
  const minArgs = kernel.length;
  const apply = (...args: readonly unknown[]): number | number[] | Float64Array => {
    if (args.length < minArgs || args.length > maxArgs) {
      const want = minArgs === maxArgs ? `${minArgs}` : `${minArgs} to ${maxArgs}`;
      throw new TypeError(`${name}: expected ${want} arguments, got ${args.length}`);
    }
    let length = -1;
    let plain = false;
    const columns: (number | ArrayLike<unknown>)[] = [];
    for (const [i, arg] of args.entries()) {
      if (typeof arg === 'number') {
        columns.push(arg);
        continue;
      }
      if (!Array.isArray(arg) && !(arg instanceof Float64Array)) {
        throw new TypeError(
          `${name}: argument ${i + 1} must be a number, number[] or Float64Array, got ${describe(arg)}`
        );
      }
      if (length !== -1 && arg.length !== length) {
        throw new RangeError(
          `${name}: vector arguments must have the same length (${length} and ${arg.length})`
        );
      }
      length = arg.length;
      plain ||= Array.isArray(arg);
      columns.push(arg);
    }
    const at = (column: number | ArrayLike<unknown>, i: number): number => {
      if (typeof column === 'number') return column;
      const value = column[i];
      if (typeof value !== 'number') {
        throw new TypeError(`${name}: element ${i} must be a number, got ${describe(value)}`);
      }
      return value;
    };
    const call = (i: number): number => kernel(...(columns.map((c) => at(c, i)) as P));
    if (length === -1) return call(0);
    const out = plain ? new Array<number>(length) : new Float64Array(length);
    for (let i = 0; i < length; i++) out[i] = call(i);
    return out;
  };
  Object.defineProperty(apply, 'name', { value: name });
  return apply as RealUfunc<P>;
}
