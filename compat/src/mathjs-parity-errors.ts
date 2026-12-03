/**
 * Remap MathTS typed / factory errors to mathjs 15.3.0 message and class shapes (#1773).
 */

import { setFunctionMetadata } from './function-metadata.js';
import { BigNumber as CompatBigNumber, compatDecimalResult } from './bignumber.js';

function ctorOf(a: unknown, b?: unknown): typeof CompatBigNumber {
  if (a instanceof CompatBigNumber && typeof a.constructor === 'function') {
    return a.constructor as typeof CompatBigNumber;
  }
  if (b instanceof CompatBigNumber && typeof b.constructor === 'function') {
    return b.constructor as typeof CompatBigNumber;
  }
  return CompatBigNumber;
}

import {
  invalidNumericStringError,
  isBigNumberLike,
  isMatrixLikeValue,
  isOwnBigNumber,
  keepSurface,
  tooManyArgumentsError,
} from './mathjs-parity-g02.js';
import { isBigNumber } from '@danielsimonjr/mathts-core';

function isRangeLike(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value) as { isRange?: boolean } | null;
  return proto?.isRange === true;
}

function isMapCallbackInvocation(args: unknown[]): boolean {
  if (args.length !== 3) return false;
  const indexPath = args[1];
  const container = args[2];
  if (!(Array.isArray(container) || isMatrixLikeValue(container))) return false;
  // MathTS `deepMap` passes `(value, indexPath, source)`; mathjs passes `(value, i, array)`.
  if (typeof indexPath === 'number' && Number.isInteger(indexPath)) return true;
  return (
    Array.isArray(indexPath) &&
    indexPath.length > 0 &&
    indexPath.every((x) => typeof x === 'number')
  );
}

function matrixMapHintError(name: string): TypeError {
  return new TypeError(
    `Function '${name}' doesn't apply to matrices. To call it ` +
      `elementwise on a matrix 'M', try 'map(M, ${name})'.`
  );
}

/** Turn a unary typed "matrix not supported" error into mathjs's map(M, fn) hint. */
export function withMatrixMapHintOnUnary(
  name: string,
  fn: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    const callArgs = isMapCallbackInvocation(args) ? [args[0]] : args;
    if (callArgs.length === 1) {
      const x = callArgs[0];
      if (Array.isArray(x) || isMatrixLikeValue(x) || isRangeLike(x)) {
        throw matrixMapHintError(name);
      }
    }
    try {
      return fn(...callArgs);
    } catch (err) {
      if (!(err instanceof TypeError) || callArgs.length !== 1) throw err;
      const msg = err.message;
      if (
        msg.includes('Unexpected type of argument') &&
        (msg.includes('Matrix') || msg.includes('Array'))
      ) {
        throw matrixMapHintError(name);
      }
      throw err;
    }
  });
}

/** Reject invalid numeric strings that would become NaN under mathjs `numeric()`. */
export function createCompatNumeric(
  native: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return {
    numeric(value: unknown): unknown {
      const outputType = arguments.length < 2 ? 'number' : arguments[1];
      const out = Reflect.apply(native, undefined, arguments);
      if (
        typeof value === 'string' &&
        (outputType === 'number' || outputType === undefined) &&
        typeof out === 'number' &&
        Number.isNaN(out) &&
        (value.trim() === '' || Number.isNaN(Number(value)))
      ) {
        throw invalidNumericStringError(value);
      }
      return compatDecimalResult(out, ctorOf(value));
    },
  }.numeric;
}

/**
 * Instance `random` from `instanceSymbols` is a typed-function; arity/BigNumber guards
 * must live on a plain forwarder (no copied signatures), or dispatch skips them (#1773).
 */
export function createCompatRandomInstance(
  typedRandom: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  function random(this: unknown, ...args: unknown[]): unknown {
    const maxArgs = Array.isArray(args[0]) || isMatrixLikeValue(args[0]) ? 3 : 2;
    if (args.length > maxArgs) {
      throw tooManyArgumentsError('random', maxArgs, args.length);
    }
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (isBigNumber(arg) || isOwnBigNumber(arg) || isBigNumberLike(arg)) {
        throw new TypeError(
          `Unexpected type of argument in function random (expected: number or Array or Matrix or bigint or string or boolean, actual: BigNumber, index: ${i})`
        );
      }
    }
    return typedRandom.apply(this, args);
  }
  try {
    setFunctionMetadata(random, 'name', 'random');
  } catch {
    // ignore
  }
  return setFunctionMetadata(random, 'length', 2);
}
