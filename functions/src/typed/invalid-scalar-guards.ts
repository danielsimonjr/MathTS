/**
 * Guards for typed `add` / `multiply`: reject operands that must not be coerced
 * (nullish, strings, plain objects, dates, …). Typed-function conversions (e.g. string→number)
 * run before signature tests, so explicit `string, any` signatures do not fire; these
 * checks run before dispatch instead.
 *
 * Two numbers skip the scan. That is the hot path (`add(1, 2)`); the checks exist
 * for values typed-function would convert or report as a missing argument.
 */
import { isBigNumber, isComplex, isDual, isFraction } from '@danielsimonjr/mathts-core';
import { isNativeMatrix } from '@danielsimonjr/mathts-matrix';

/** Human-readable label for a rejected operand in a `TypeError` message. */
export function formatUnexpectedArgumentType(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'object') return Object.prototype.toString.call(value);
  return typeof value;
}

/** Throw a typed-function-style operand `TypeError` for function `fn` at argument `index`. */
export function unexpectedArgumentType(fn: string, value: unknown, index: number): never {
  throw new TypeError(
    `${fn}: unexpected type ${formatUnexpectedArgumentType(value)} at index ${index}`
  );
}

function isAllowedObject(value: object): boolean {
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return true;
  // The matrix brand test comes first. The matrix brand test and the type tests of core also
  // accept a value of a second copy of the matrix package or of core (#1041, #1033).
  if (
    isNativeMatrix(value) ||
    isComplex(value) ||
    isFraction(value) ||
    isBigNumber(value) ||
    isDual(value)
  ) {
    return true;
  }
  const proto = (
    value as { constructor?: { prototype?: { isUnit?: boolean; isMatrix?: boolean } } }
  ).constructor?.prototype;
  return proto?.isUnit === true || proto?.isMatrix === true;
}

/**
 * Reject binary operands that typed-function would convert or mis-dispatch.
 * Numbers, bigints, and booleans pass. Objects must be an array, a typed array,
 * or a Complex, Fraction, BigNumber, Dual, Unit, or matrix.
 */
export function rejectInvalidBinaryScalars(fn: string, args: unknown[]): void {
  const n = Math.min(args.length, 2);
  for (let i = 0; i < n; i++) {
    const v = args[i];
    if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean') continue;
    if (typeof v === 'object' && v !== null && isAllowedObject(v)) continue;
    unexpectedArgumentType(fn, v, i);
  }
}

/**
 * Run invalid-scalar checks before typed-function dispatch (incl. conversions).
 * Two numbers skip the scan and call `typedFn` directly.
 */
export function withBinaryScalarGuards<T extends (...args: never[]) => unknown>(
  name: string,
  typedFn: T,
  denseBinary: (a: unknown, b: unknown) => unknown
): T {
  const guarded = function (this: unknown, ...args: Parameters<T>) {
    const a = args[0];
    const b = args[1];
    if (typeof a === 'number' && typeof b === 'number') {
      return typedFn.apply(this, args);
    }
    if (args.length === 2) {
      const result = denseBinary(a, b);
      if (result !== undefined) return result;
    }
    rejectInvalidBinaryScalars(name, args as unknown[]);
    return typedFn.apply(this, args);
  };
  Object.defineProperty(guarded, 'name', { value: name });
  return Object.assign(guarded, typedFn) as T;
}
