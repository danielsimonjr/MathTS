/**
 * Guards for typed `add` / `multiply`: reject operands that must not be coerced
 * (nullish, nonnumeric strings, plain objects, dates, …). Typed-function conversions (e.g. string→number)
 * run before signature tests, so explicit `string, any` signatures do not fire; these
 * checks run before dispatch instead.
 *
 * Two numbers skip the scan. That is the hot path (`add(1, 2)`); the checks exist
 * for values typed-function would convert or report as a missing argument.
 */
import {
  BigNumber,
  Complex,
  Fraction,
  isBigNumber,
  isComplex,
  isDual,
  isFraction,
  mathTyped,
} from '@danielsimonjr/mathts-core';
import { safeNumberType, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { factoryScope } from '../factory-scope/scope.js';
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

function isValidBinaryOperand(v: unknown): boolean {
  if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean') return true;
  return typeof v === 'object' && v !== null && isAllowedObject(v);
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
    if (isValidBinaryOperand(v)) continue;
    unexpectedArgumentType(fn, v, i);
  }
}

const isQuantity = (x: unknown): boolean =>
  (x as { constructor?: { prototype?: { isUnit?: boolean } } }).constructor?.prototype?.isUnit ===
  true;
const isPlainScalar = (x: unknown): boolean =>
  typeof x !== 'object' || isBigNumber(x) || isFraction(x) || isComplex(x);

const isFastNonUnitScalar = (x: unknown): boolean =>
  typeof x === 'number' ||
  typeof x === 'bigint' ||
  x instanceof Complex ||
  x instanceof Fraction ||
  x instanceof BigNumber;

/** Convert numeric text through the registered scalar conversions before arithmetic dispatch. */
export function numericOperand(text: string, other?: unknown): unknown {
  if (text.trim() === '' || Number.isNaN(Number(text))) {
    throw new TypeError(`Cannot convert "${text}" to a number`);
  }
  const config = factoryScope.config as ConfigOptions;
  const type = isBigNumber(other)
    ? 'BigNumber'
    : isFraction(other)
      ? 'Fraction'
      : safeNumberType(text, config);
  return mathTyped.convert(text, type);
}

/**
 * Run invalid-scalar checks before typed-function dispatch (incl. conversions).
 * Binary scalar hot paths skip rest-array allocation, denseMatrix probing, and redundant guards.
 */
export function withBinaryScalarGuards<T extends (...args: never[]) => unknown>(
  name: string,
  typedFn: T,
  denseBinary: (a: unknown, b: unknown) => unknown
): T {
  const isAdd = name === 'add';
  const invoke: Function = typedFn;
  const guarded = function (this: unknown): unknown {
    const argc = arguments.length;
    if (argc === 2) {
      const a: unknown = arguments[0];
      const b: unknown = arguments[1];
      if (typeof a === 'number' && typeof b === 'number') {
        return invoke.call(this, a, b);
      }
      if (isFastNonUnitScalar(a) && isFastNonUnitScalar(b)) {
        return invoke.call(this, a, b);
      }
      const result = denseBinary(a, b);
      if (result !== undefined) return result;
      const op0 = typeof a === 'string' ? numericOperand(a, b) : a;
      const op1 = typeof b === 'string' ? numericOperand(b, a) : b;
      if (!isValidBinaryOperand(op0)) unexpectedArgumentType(name, op0, 0);
      if (!isValidBinaryOperand(op1)) unexpectedArgumentType(name, op1, 1);
      if (
        isAdd &&
        ((isQuantity(op0) && isPlainScalar(op1)) || (isPlainScalar(op0) && isQuantity(op1)))
      ) {
        throw new TypeError(
          `add: cannot add ${String(op0)} and ${String(op1)}: one of them has no unit`
        );
      }
      return invoke.call(this, op0, op1);
    }
    const operands: unknown[] = new Array(argc);
    for (let i = 0; i < argc; i++) operands[i] = arguments[i];
    // A fallback chosen for the first string must not override the second string's type.
    const first = operands[0];
    if (argc >= 1 && typeof first === 'string') {
      operands[0] = numericOperand(first, operands[1]);
    }
    if (argc >= 2 && typeof operands[1] === 'string') {
      operands[1] = numericOperand(operands[1], first);
    }
    rejectInvalidBinaryScalars(name, operands);
    return invoke.apply(this, operands);
  };
  Object.defineProperty(guarded, 'name', { value: name });
  return Object.assign(guarded, typedFn) as T;
}
