import { deepMap, isString as isStr, isArray as isArr } from '@danielsimonjr/mathts-core/internal';
import { toCompatTypedError } from '../errors/typed-errors.js';
import { FRACTION_TO_BIGNUMBER_ERROR } from '../fraction/fraction-conversion-diagnostic.js';
/**
 * G02 — mathjs-parity adapters over the mathjs-shaped factories (#1550, #1583,
 * #1587, #1588).
 *
 * Every wrapper here lives in compat on purpose: the critical libraries keep
 * their native behavior, and these adapters reproduce only what mathjs 15.3.0
 * does differently at the compat surface (arity rejections, the deliberate
 * Fraction→BigNumber conversion guard, the untyped variadic statistics
 * dispatch, the `mad` result behavior, and the `expm` Matrix return).
 */

import { setFunctionShape, withLazyTypedSurface } from '../function-metadata.js';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { compatDecimalAtan2Boundary } from '../bignumber/compat-bignumber-trig.js';
import {
  BigNumber as CompatBigNumber,
  compatDecimalResult,
  compatDecimalText,
  promoteBooleanScalarsForBigNumber,
} from '../bignumber/bignumber.js';
import { isBigNumber, isComplex, isFraction } from '@danielsimonjr/mathts-core';
import { isBigNumberLike } from '../bignumber/foreign-decimal.js';
import type { Fraction } from '@danielsimonjr/mathts-core';
import type { CompatFractionValue } from '../fraction/fraction-class.js';
type CompatFractionType = Fraction | CompatFractionValue;
import type { CompatBigNumberInstance as CompatBigNumberType } from '../bignumber/bignumber.js';

type UnaryLike = (...args: never[]) => unknown;

/** The compat BigNumber constructor. */
type BigNumberCtor = new (v?: number | string | bigint) => CompatBigNumberType;

/**
 * Call a concretely-typed function through the `never[]` top type for its
 * parameters (the repo's typed-dispatch convention). One cast, here only.
 */
function apply(fn: UnaryLike, args: unknown[]): unknown {
  return (fn as (...args: unknown[]) => unknown)(...args);
}

/**
 * Copy the `name` and `length` of the wrapped function onto the wrapper, so
 * instance wrappers keep the typed-function surface the isolation tests pin.
 */
export function keepSurface<T extends (...args: unknown[]) => unknown>(from: UnaryLike, to: T): T {
  try {
    setFunctionShape(to, from.name, from.length);
  } catch {
    // exotic functions may refuse a name/length redefine
  }
  for (const key of Reflect.ownKeys(from)) {
    if (key === 'prototype' || Object.hasOwn(to, key)) continue;
    const desc = Object.getOwnPropertyDescriptor(from, key);
    if (!desc) continue;
    try {
      Object.defineProperty(to, key, desc);
    } catch {
      // skip non-configurable exotic keys
    }
  }
  return to;
}

// =============================================================================
// mathjs error messages
// =============================================================================

export { FRACTION_TO_BIGNUMBER_ERROR };

/** mathjs typed-function "too few arguments" error (`mad()` uses index 0). */
export function tooFewArgumentsError(name: string, index = 1): TypeError {
  return new TypeError(`Too few arguments in function ${name} (expected: any, index: ${index})`);
}

/** mathjs `SyntaxError` for a non-numeric string argument. */
export function invalidNumericStringError(value: string): SyntaxError {
  return new SyntaxError(`String "${value}" is not a valid number`);
}

/** mathjs typed-function "too many arguments" error. */
export function tooManyArgumentsError(name: string, expected: number, actual: number): TypeError {
  return new TypeError(
    `Too many arguments in function ${name} (expected: ${expected}, actual: ${actual})`
  );
}

// =============================================================================
// Duck-typed predicates for oracle (mathjs-package) values
// =============================================================================

/**
 * A fraction.js-style Fraction: the compat `isFraction` plus the foreign
 * fraction.js shape (numeric `s`, `n`, `d` fields). A foreign instance reaches
 * compat through the differential harness, which passes oracle values in.
 */
export function isFractionLike(x: unknown): boolean {
  if (isFraction(x)) return true;
  if (typeof x !== 'object' || x === null) return false;
  const f = x as { s?: unknown; n?: unknown; d?: unknown };
  const numeric = (v: unknown): boolean => typeof v === 'number' || typeof v === 'bigint';
  return numeric(f.s) && numeric(f.n) && numeric(f.d) && f.d !== 0 && f.d !== 0n;
}

export { isBigNumberLike };

/** Recognize a shim-owned BigNumber even when its public constructor name is Decimal. */
export function isOwnBigNumber(x: unknown): boolean {
  if (isBigNumber(x)) return true;
  if (typeof x !== 'object' || x === null) return false;
  const b = x as { isBigNumber?: boolean; constructor?: { name?: string; prototype?: unknown } };
  return (
    b.isBigNumber === true &&
    (isBigNumber(b.constructor?.prototype) || b.constructor?.name !== 'Decimal')
  );
}

/** A complex-like value: numeric `re`/`im` fields (compat Complex or foreign). */
export function isComplexLike(x: unknown): boolean {
  if (typeof x !== 'object' || x === null) return false;
  const c = x as { re?: unknown; im?: unknown };
  return typeof c.re === 'number' && typeof c.im === 'number';
}

/** A matrix-like value: an Array or a matrix with the `prototype.isMatrix` flag. */
export function isMatrixLikeValue(x: unknown): boolean {
  if (Array.isArray(x)) return true;
  if (typeof x !== 'object' || x === null) return false;
  const proto = Object.getPrototypeOf(x) as { isMatrix?: boolean } | null;
  return proto?.isMatrix === true;
}

/** Convert a foreign fraction.js Fraction to the compat Fraction. */
function toCompatFraction(
  x: unknown,
  FractionClass: new (n: bigint, d: bigint) => CompatFractionType
): CompatFractionType {
  const f = x as { s: number; n: number; d: number };
  const sign = f.s < 0 ? -1n : 1n;
  return new FractionClass(sign * BigInt(f.n), BigInt(f.d));
}

// =============================================================================
// #1587 — arity rejections
// =============================================================================

/**
 * Reject every arity but one with the mathjs typed-function error
 * (`size(2, 3)` → "Too many arguments in function size (expected: 1, actual: 2)").
 */
export function withFixedArity(
  name: string,
  expected: number,
  fn: UnaryLike
): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    if (args.length < expected) {
      throw tooFewArgumentsError(name, args.length);
    }
    if (args.length > expected) {
      throw tooManyArgumentsError(name, expected, args.length);
    }
    return apply(fn, args);
  });
}

/** Reject calls with more than `max` positional arguments (mathjs overload families). */
export function withMaxArity(
  name: string,
  max: number,
  fn: UnaryLike
): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    if (args.length > max) {
      throw tooManyArgumentsError(name, max, args.length);
    }
    return apply(fn, args);
  });
}

// =============================================================================
// #1587 — Fraction rejection on the trigonometric / log / exp surface
// =============================================================================

/**
 * mathjs rejects a Fraction argument on these functions through its
 * Fraction→BigNumber conversion guard; the compat conversion table instead
 * converts the Fraction silently. Reject the Fraction up front with the
 * mathjs error and delegate everything else.
 */
export function withFractionRejection(
  fn: UnaryLike,
  arity?: number
): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    if ((arity === undefined || args.length === arity) && args.some(isFractionLike)) {
      throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
    }
    return apply(fn, args);
  });
}

// =============================================================================
// #1587 — count of a boolean is the string length
// =============================================================================

/**
 * mathjs's typed conversion `boolean -> string` makes `count(true)` the length
 * of `'true'`. The compat typed table has no boolean→string conversion, so the
 * compat `count` applies it here, at the one function the conversion reaches.
 */
export function withCountBoolean(fn: UnaryLike): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    if (args.length > 1) {
      // mathjs count takes one argument: its typed dispatch reports the
      // one-argument signature's own error first (a type error for a bad
      // value, the too-many error for a valid one), so evaluate args[0] with
      // the boolean conversion the one-argument form applies.
      const first = typeof args[0] === 'boolean' ? String(args[0]) : args[0];
      let firstOk = false;
      let firstError: unknown;
      try {
        apply(fn, [first]);
        firstOk = true;
      } catch (err) {
        firstError = err;
      }
      if (!firstOk) throw firstError;
      throw tooManyArgumentsError('count', 1, args.length);
    }
    if (args.length === 1 && typeof args[0] === 'boolean') return apply(fn, [String(args[0])]);
    return apply(fn, args);
  });
}

// =============================================================================
// #1550 — arg of a BigNumber
// =============================================================================

/** Preserve the argument of a decimal using its owning constructor and the native atan2 kernel. */
export function createCompatArg(
  BigNumberClass: typeof CompatBigNumber,
  readTyped = factory_compatBridge.createCompatTyped
): (...args: unknown[]) => unknown {
  function decimalArgument(value: { valueOf(): unknown; toString(): string }): CompatBigNumberType {
    const Owner = value.constructor as typeof CompatBigNumber;
    const Constructor = Owner?.isDecimal?.(value) ? Owner : BigNumberClass;
    const text = isBigNumber(value) ? compatDecimalText(value) : String(value.valueOf());
    return new Constructor(compatDecimalAtan2Boundary(0, text, Constructor, Constructor.precision));
  }

  let dispatch: ((...args: unknown[]) => unknown) | undefined;
  const resolveDispatch = () => {
    if (dispatch) return dispatch;
    const typed = new Proxy(readTyped(), {
      apply(target, receiver, [name, signatures]: [unknown, Record<string, unknown>]) {
        return Reflect.apply(target, receiver, [
          name,
          {
            ...signatures,
            BigNumber: decimalArgument,
            // Route collection elements through the same conversion guard as scalar calls.
            'Array | Matrix': (input: unknown) => deepMap(input, (entry: unknown) => arg(entry)),
          },
        ]);
      },
    });
    return (dispatch = withNamedTypedErrors(
      factory_compatBridge.compatFactoryExports().createArg({ typed })
    ) as (...args: unknown[]) => unknown);
  };
  function arg(value: unknown, _options?: unknown): unknown {
    // Fraction fails conversion before dispatch. It is not an arg overload.
    if (arguments.length === 1 && isFractionLike(value)) {
      throw new TypeError(FRACTION_TO_BIGNUMBER_ERROR);
    }
    return Reflect.apply(resolveDispatch(), undefined, arguments);
  }
  return withLazyTypedSurface(arg, resolveDispatch);
}

/** Wrap a function so every argument (and Array element) is converted first. */
export function withConvertedScalars(
  convert: (v: unknown) => unknown,
  fn: UnaryLike
): (...args: unknown[]) => unknown {
  return keepSurface(fn, (...args: unknown[]): unknown => {
    const converted = args.map(convert);
    const promoted = promoteBooleanScalarsForBigNumber(converted, CompatBigNumber);
    return compatDecimalResult(apply(fn, promoted));
  });
}

// =============================================================================
// #1550 — foreign oracle scalars reach compat arithmetic
// =============================================================================

/** The classes the converter builds compat instances with. */
export interface ForeignScalarClasses {
  FractionClass: new (n: bigint, d: bigint) => CompatFractionType;
  BigNumberClass: BigNumberCtor;
  ComplexClass: new (re: number, im: number) => unknown;
  /** Build a compat (bridge) DenseMatrix from nested data. */
  denseFrom: (nested: unknown) => unknown;
  /** Build a compat (bridge) SparseMatrix from nested data. */
  sparseFrom: (nested: unknown) => unknown;
  /** Recognize a compat bridge matrix (its prototype comes from the functions factories). */
  isOwnMatrix: (x: unknown) => boolean;
}

/**
 * The differential harness passes oracle (mathjs-package) values into compat.
 * The compat typed functions brand-check their scalars, so a foreign decimal,
 * fraction or complex is rejected where mathjs accepts its own. Convert the
 * foreign scalars (and the scalars of an Array argument) to compat instances
 * at the compat boundary.
 */
export function createForeignScalarConverter(
  classes: ForeignScalarClasses
): (v: unknown) => unknown {
  const convert = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(convert);
    if (typeof v !== 'object' || v === null) return v;
    if (!isOwnBigNumber(v) && isBigNumberLike(v)) {
      return new classes.BigNumberClass((v as { toString(): string }).toString());
    }
    if (!isFraction(v) && isFractionLike(v)) return toCompatFraction(v, classes.FractionClass);
    const c = v as { isComplex?: boolean; re?: unknown; im?: unknown };
    if (
      c.isComplex === true &&
      !isComplex(v) &&
      typeof c.re === 'number' &&
      typeof c.im === 'number'
    ) {
      return new classes.ComplexClass(c.re, c.im);
    }
    // A foreign mathjs matrix becomes the compat bridge matrix of the same kind,
    // so the compat typed functions accept it. Number-valued matrices only: the
    // round trip through `toArray` keeps the values, not the datatype string.
    if (isMatrixLikeValue(v) && !classes.isOwnMatrix(v)) {
      const m = v as { isSparseMatrix?: boolean; toArray(): unknown };
      const nested = m.toArray();
      return m.isSparseMatrix === true ? classes.sparseFrom(nested) : classes.denseFrom(nested);
    }
    return v;
  };
  return convert;
}

// =============================================================================
// #1550 — identity validates positive-integer sizes, round rejects negative
// =============================================================================

/**
 * mathjs `identity` requires positive-integer sizes (`identity(0)` throws);
 * the compat factory follows the native zeros/ones validation and allows 0, so
 * the compat surface applies the mathjs validation here.
 */
export function withIdentityValidation(fn: UnaryLike): (...args: unknown[]) => unknown {
  const isNum = (x: unknown): boolean =>
    typeof x === 'number' ||
    typeof x === 'boolean' ||
    typeof x === 'bigint' ||
    isBigNumberLike(x) ||
    isOwnBigNumber(x) ||
    (typeof x === 'string' && x.trim() !== '' && !Number.isNaN(Number(x)));
  const isMat = (x: unknown): boolean => isMatrixLikeValue(x) && !Array.isArray(x);
  /** The size value of a matched signature, as mathjs converts it. */
  const sizeValue = (v: unknown): number => {
    if (typeof v === 'boolean' || typeof v === 'bigint' || typeof v === 'string') return Number(v);
    if (isBigNumberLike(v) || isOwnBigNumber(v)) {
      return Number((v as { toNumber(): number }).toNumber());
    }
    return v as number;
  };
  const check = (v: unknown): boolean => {
    const n = sizeValue(v);
    return Number.isInteger(n) && n > 0;
  };
  return (...args: unknown[]): unknown => {
    // Only the size-taking signature shapes validate; every other shape keeps
    // the native typed rejection, which is the mathjs one.
    const matchesShape =
      args.length === 0 ||
      (args.length === 1 &&
        (isNum(args[0]) || isStr(args[0]) || isArr(args[0]) || isMat(args[0]))) ||
      (args.length === 2 && isNum(args[0]) && (isStr(args[1]) || isNum(args[1]))) ||
      (args.length === 2 && (isArr(args[0]) || isMat(args[0])) && isStr(args[1])) ||
      (args.length === 3 && isNum(args[0]) && isNum(args[1]) && isStr(args[2]));
    if (
      !matchesShape &&
      args.length === 3 &&
      isNum(args[0]) &&
      isNum(args[1]) &&
      typeof args[2] !== 'string'
    ) {
      // mathjs reports the third parameter against its 'string or boolean'
      // union before the arity problem surfaces.
      throw new TypeError(
        `Unexpected type of argument in function identity (expected: string or boolean, ` +
          `actual: ${args[2] === null ? 'null' : typeof args[2]}, index: 2)`
      );
    }
    if (matchesShape) {
      const sizes: unknown[] = [];
      if (args.length > 0 && isArr(args[0])) {
        sizes.push(...args[0]);
      } else if (args.length > 0 && isNum(args[0])) {
        sizes.push(args[0]);
        if (args.length >= 2 && isNum(args[1])) sizes.push(args[1]);
      }
      if (sizes.some((x) => !check(x))) {
        throw new Error('Parameters in function identity must be positive integers');
      }
    }
    return apply(fn, args);
  };
}

// =============================================================================
// #1587 — erf under the BigNumber config
// =============================================================================

/**
 * mathjs scope and instance `erf` reject BigNumber, Fraction, and Complex (#1587, #1627).
 * The typed metadata (`signatures`) comes from the mathjs-shaped erf of the compat
 * bridge, so the wrapper reports the `number` and `Array | Matrix` signatures of
 * mathjs rather than the native Fraction, BigNumber, and Complex extensions (#1709).
 */
export function createCompatErfExpression(native: UnaryLike): (...args: unknown[]) => unknown {
  return keepSurface(factory_compatBridge.erf, (...args: unknown[]): unknown => {
    try {
      const value = args[0];
      const rejectedType = isFractionLike(value)
        ? 'Fraction'
        : isBigNumberLike(value) || isOwnBigNumber(value)
          ? 'BigNumber'
          : isComplexLike(value)
            ? 'Complex'
            : undefined;
      if (rejectedType) {
        // MathJS exposes erf with the dispatcher name 'name'.
        throw new TypeError(
          'Unexpected type of argument in function name ' +
            '(expected: number or Array or Matrix or bigint or string or boolean, ' +
            `actual: ${rejectedType}, index: 0)`
        );
      }
      return apply(native, args);
    } catch (error) {
      throw toCompatTypedError(error, native, args, () => undefined, { name: 'erf' });
    }
  });
}
