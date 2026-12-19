import { type f64 } from './types.js';

/**
 * Throws a `TypeError` when the argument right after the declared parameters is an options object.
 * JavaScript drops such an argument, so `gammaDist(2, 2, { scale: 2 })` gave the rate distribution
 * with no error (#940). Only `args[max]` is read. A value that is not an object, `undefined`, `null`,
 * an Array or a typed array is not an option and does not throw: an iteration helper such as
 * `Array.prototype.map` passes `(value, index, array)`, and `[1, 2, 3].map(poissonDist)` is valid.
 *
 * @param name - The factory name for the message.
 * @param args - The `arguments` object of the factory.
 * @param max - The number of declared parameters.
 */
export function _noIgnoredOptions(name: string, args: IArguments, max: number): void {
  const extra: unknown = args[max];
  if (extra === null || typeof extra !== 'object') return;
  if (Array.isArray(extra) || ArrayBuffer.isView(extra)) return;
  throw new TypeError(
    `${name}: takes at most ${max} arguments; argument ${max + 1} would be ignored`
  );
}

/** A short name of the type of `v` for an error message. */
function _typeName(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

/**
 * Returns the number that a number parameter reads as, and throws a `TypeError` when the
 * parameter has no numeric reading: an options object, `'x'`. An array or a typed array throws
 * as well (`[2]` reads as 2). `undefined` is returned as it is (the factory has its default, or
 * its present result). A number (also NaN) is returned as it is. `null`, a numeric string, a
 * BigNumber and a Fraction are returned as `Number(v)`: the factories are in the expression
 * scope, where a parameter can be a BigNumber, and the factory stores the parameter, so a
 * value that is not converted shows in the result (`normalDist('2', 1).mean` was `'2'`, #1384).
 *
 * @param name - The factory name for the message.
 * @param param - The parameter name for the message.
 * @param v - The value of the parameter binding (after its default).
 * @returns The number that the factory uses in place of `v`.
 */
export function _numberArg(name: string, param: string, v: unknown): f64 {
  if (v === undefined || typeof v === 'number') return v as f64;
  // `Number([2])` is 2, so an array (and a typed array) would read as its only entry.
  if (!Array.isArray(v) && !ArrayBuffer.isView(v)) {
    const n = Number(v);
    if (!Number.isNaN(n)) return n;
  }
  throw new TypeError(`${name}: ${param} must be a number, got ${_typeName(v)}`);
}

/**
 * Throws a `TypeError` for each own key of `obj` that is not in `allowed`. An unknown key was
 * ignored (#940).
 *
 * @param name - The function name for the message.
 * @param obj - The options object.
 * @param allowed - The keys that the function reads.
 */
export function _onlyKeys(name: string, obj: object, allowed: readonly string[]): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new TypeError(
        `${name}: unknown option "${key}"; the options are ${allowed.join(', ')}`
      );
    }
  }
}
