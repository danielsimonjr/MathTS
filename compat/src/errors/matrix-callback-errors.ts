import { mathTyped } from '@danielsimonjr/mathts-core';
import { typeOf } from '@danielsimonjr/mathts-functions';

/** The typed-function statics that the callback handling needs. */
export const callbackTyped = mathTyped as unknown as {
  isTypedFunction(value: unknown): boolean;
  resolve(fn: unknown, args: unknown[]): unknown;
};

/**
 * The error that mathjs 15.3.0 throws when a typed-function callback of `map` or `forEach`
 * fails (`_createCallbackError` of its `optimizeCallback`): a `TypeError` that names the
 * callback. A wrong argument type lists the types of the arguments that were passed; any
 * other failure keeps the message of the original error.
 */
function typedCallbackError(err: unknown, callbackName: string, args: unknown[]): TypeError {
  const wrongType =
    err instanceof TypeError &&
    (err as TypeError & { data?: { category?: string } }).data?.category === 'wrongType';
  if (!wrongType) {
    const message = err instanceof Error ? err.message : String(err);
    return new TypeError(
      `Function map cannot apply callback arguments to function ${callbackName}: ${message}`
    );
  }
  const describe = (value: unknown): string => String(typeOf(value));
  const parts = [`value: ${describe(args[0])}`];
  if (args.length >= 2) parts.push(`index: ${describe(args[1])}`);
  if (args.length >= 3) parts.push(`array: ${describe(args[2])}`);
  return new TypeError(
    `Function map cannot apply callback arguments ${callbackName}(${parts.join(', ')}) at index ${JSON.stringify(args[1])}`
  );
}

/**
 * The callback that mathjs 15.3.0 runs for a typed-function `callback` (its
 * `optimizeCallback`): the arity is the widest of `(value, index, matrix)`, `(value, index)`
 * and `(value)` that the typed function resolves for the first element (1 when `isUnary`),
 * every call passes that many arguments, and a failure is the {@link typedCallbackError}.
 * As in mathjs, a first element of `undefined` leaves the callback as it is.
 */
export function typedElementCallback(
  callback: (...args: unknown[]) => unknown,
  isUnary: unknown
): (value: unknown, index: unknown, matrix: unknown) => unknown {
  let arity: number | undefined;
  let raw = false;
  let first = true;
  return (value: unknown, index: unknown, matrix: unknown): unknown => {
    const all = [value, index, matrix];
    if (first) {
      first = false;
      if (isUnary) {
        arity = 1;
      } else if (value === undefined) {
        raw = true;
      } else {
        arity = [3, 2, 1].find((n) => callbackTyped.resolve(callback, all.slice(0, n)) !== null);
      }
    }
    if (raw) return callback(value, index, matrix);
    const args = arity === undefined ? all : all.slice(0, arity);
    try {
      return callback(...args);
    } catch (err) {
      throw typedCallbackError(err, callback.name, args);
    }
  };
}
