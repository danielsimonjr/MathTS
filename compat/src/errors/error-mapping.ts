/**
 * The one place where compat turns an error of the MathTS error framework
 * (#1799) into the error that mathjs 15.3.0 throws for the same failure.
 *
 * The native packages throw the canonical classes of
 * `@danielsimonjr/mathts-core`: a `ParseError` for a syntax error, a
 * `NumericError` for a singular matrix or an iteration that does not converge,
 * a `DomainError` for an argument outside the domain, a `UnitParseError` for a
 * bad unit string. mathjs 15.3.0 throws a plain `SyntaxError` or `Error` with
 * the same message and, for a syntax error of the expression parser, the
 * `char` property. {@link toMathjsError} makes that translation, keyed by the
 * error `code`; {@link withMathjsErrors} applies it to a function, and
 * {@link applyMathjsErrorBoundaries} to the functions of a surface that can
 * reach a native throw site of one of those classes.
 *
 * The message is never rewritten here: the native text already equals the
 * mathjs text. The adapters of `mathjs-parity-errors.ts` and
 * `mathjs-parity-g02.ts` are a different thing: they depend on the arguments of
 * one function and rewrite a message.
 */
import { toMathjsTypedError } from './mathjs-typed-errors.js';
import { withTypedSurface } from '../function-metadata.js';
import { mathjsNames } from '../parity/parity-names.generated.js';
import {
  AmbiguousUnitError,
  DimensionMismatchError,
  UnitParseError,
} from '@danielsimonjr/mathts-core';
import {
  ArgumentsError,
  DimensionError,
  IndexError,
  DomainError,
  MathError,
  NumericError,
  ParseError,
  isMathError,
  type ErrorCode,
} from '@danielsimonjr/mathts-core/internal';

import { projectArgumentsError } from './compat-arguments-error.js';
import { projectDimensionError } from './compat-dimension-error.js';
import { projectIndexError } from './compat-index-error.js';

/** What mathjs 15.3.0 throws for an error of a given code. */
type MathjsShape =
  /** A plain `SyntaxError`, with `char` when the native error has it. */
  | 'SyntaxError'
  /** A plain `Error`. */
  | 'Error'
  /** The native class is the mathjs class; the error passes unchanged. */
  | 'same';

/**
 * The mathjs shape of every catalog code. A new code does not compile until it
 * has an entry here.
 */
const MATHJS_SHAPE_BY_CODE: Readonly<Record<ErrorCode, MathjsShape>> = {
  MATH_ERROR: 'Error',
  FACTORY_MISSING_DEPENDENCIES: 'Error',
  ARGUMENTS_COUNT: 'same',
  DIMENSION_MISMATCH: 'same',
  INDEX_OUT_OF_RANGE: 'same',
  DOMAIN_ERROR: 'Error',
  NUMERIC_ERROR: 'Error',
  SINGULAR_MATRIX: 'Error',
  NO_CONVERGENCE: 'Error',
  NUMERIC_OVERFLOW: 'Error',
  PRECISION_LOSS: 'Error',
  PARSE_ERROR: 'SyntaxError',
  UNIT_PARSE: 'SyntaxError',
  // mathjs has no error class for an ambiguous unit or a unit dimension
  // mismatch of its own: the first is a parse failure, the second a plain
  // Error (`Units do not match ('kg' != '5 cm')`, #1786).
  UNIT_AMBIGUOUS: 'SyntaxError',
  UNIT_DIMENSION_MISMATCH: 'Error',
};

/**
 * The canonical classes that are translated. A subclass that a native package
 * defines for a function mathjs does not have (`GL4ConvergenceError`) is not
 * in the set and passes unchanged.
 */
const TRANSLATED_PROTOTYPES: ReadonlySet<object> = new Set<object>([
  MathError.prototype,
  DomainError.prototype,
  NumericError.prototype,
  ParseError.prototype,
  UnitParseError.prototype,
  AmbiguousUnitError.prototype,
  DimensionMismatchError.prototype,
]);

/**
 * The own fields that the framework classes add to an error. They do not exist
 * on a mathjs error, so the translation drops them; any other own enumerable
 * property (the `values` and `vectors` of the eigs convergence error) is data
 * of the failure and is copied.
 */
const FRAMEWORK_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'code',
  'details',
  'isMathError',
  'cause',
  'reason',
  'fn',
  'iterations',
  'value',
  'domain',
  'offset',
  'char',
  'line',
  'column',
  'expression',
  'token',
  'readings',
  'hint',
]);

/** `Error.captureStackTrace` of V8, absent on other engines. */
const captureStackTrace = (
  Error as unknown as {
    captureStackTrace?: (target: object, constructorOpt?: object) => void;
  }
).captureStackTrace;

/**
 * Translate an error of the MathTS error framework into the error that mathjs
 * 15.3.0 throws: the same message in a plain `SyntaxError` or `Error`, with the
 * `char` of a syntax error and without the framework fields. Other values pass
 * through unchanged.
 *
 * @param error - The value that was thrown.
 * @returns The value to throw from compat.
 */
export function toMathjsError(error: unknown): unknown {
  if (
    error instanceof ArgumentsError &&
    Object.getPrototypeOf(error) === ArgumentsError.prototype
  ) {
    return projectArgumentsError(error);
  }
  if (
    error instanceof DimensionError &&
    Object.getPrototypeOf(error) === DimensionError.prototype
  ) {
    return projectDimensionError(error);
  }
  if (error instanceof IndexError && Object.getPrototypeOf(error) === IndexError.prototype) {
    return projectIndexError(error);
  }
  if (!isMathError(error)) return error;
  if (!TRANSLATED_PROTOTYPES.has(Object.getPrototypeOf(error) as object)) return error;
  const shape = MATHJS_SHAPE_BY_CODE[error.code];
  if (shape === 'same') return error;

  const translated =
    shape === 'SyntaxError' ? new SyntaxError(error.message) : new Error(error.message);
  const data: Record<string, unknown> = {};
  if (error instanceof ParseError && error.char !== undefined) data.char = error.char;
  for (const [key, value] of Object.entries(error)) {
    if (!FRAMEWORK_FIELDS.has(key)) data[key] = value;
  }
  Object.assign(translated, data);
  if (captureStackTrace) captureStackTrace(translated, toMathjsError);
  return translated;
}

/**
 * Run a function and translate what it throws with {@link toMathjsError}.
 *
 * @param run - The function to run.
 * @returns The result of `run`.
 */
export function runWithMathjsErrors<T>(run: () => T): T {
  try {
    return run();
  } catch (error) {
    throw toMathjsError(error);
  }
}

/** The functions that {@link withMathjsErrors} has made, so that none is wrapped twice. */
const wrappedFunctions = new WeakSet<object>();

/**
 * Wrap a function so that the errors it throws are the mathjs errors. The
 * wrapper keeps the `this` value and every own property of the function (its
 * name, its length, the signatures of a typed function, statics such as
 * `simplify.rules`), so it can replace the function on a surface.
 *
 * @param fn - The function to wrap.
 * @returns The wrapper, or `fn` itself when it already is one.
 */
export function withMathjsErrors<F extends (...args: never[]) => unknown>(fn: F): F {
  if (wrappedFunctions.has(fn)) return fn;
  const inner = fn as unknown as (this: unknown, ...args: unknown[]) => unknown;
  // A method has no `prototype` property, as an arrow function, and has `this`.
  const { wrapped } = {
    wrapped(this: unknown, ...args: unknown[]): unknown {
      try {
        return inner.apply(this, args);
      } catch (error) {
        throw toMathjsError(error);
      }
    },
  };
  withTypedSurface(wrapped, fn);
  wrappedFunctions.add(wrapped);
  return wrapped as unknown as F;
}

/**
 * The functions of the mathjs surface whose native implementation can reach a
 * throw site of a translated class: they parse an expression string
 * (`ParseError`), solve or invert a matrix (`NumericError`), or have a
 * restricted domain (`DomainError`). `evaluate`, `compile`, `parse` and
 * `parser` are not in the list: `instance-api.ts` binds them per instance and
 * translates there.
 */
export const MATHJS_ERROR_BOUNDARY_NAMES: readonly string[] = [
  // Expression strings.
  'derivative',
  'leafCount',
  'rationalize',
  'resolve',
  'simplify',
  'simplifyConstant',
  'simplifyCore',
  'symbolicEqual',
  // Singular matrices and iterations that do not converge.
  'divide',
  'eigs',
  'expm',
  'inv',
  'lsolve',
  'lsolveAll',
  'lusolve',
  'lup',
  'lyap',
  'pinv',
  'pow',
  'schur',
  'slu',
  'sqrtm',
  'sylvester',
  'usolve',
  'usolveAll',
  // Collection shape and index checks.
  'column',
  'concat',
  'reshape',
  'resize',
  'row',
  'subset',
  // Restricted domains.
  'combinations',
  'factorial',
  'gamma',
  'lgamma',
  'multinomial',
  'permutations',
];

/**
 * Replace each boundary function of a surface by its {@link withMathjsErrors}
 * wrapper.
 *
 * @param surface - The surface to change in place.
 * @returns The names that were wrapped.
 */
export function applyMathjsErrorBoundaries(surface: Record<string, unknown>): string[] {
  const applied: string[] = [];
  for (const name of MATHJS_ERROR_BOUNDARY_NAMES) {
    const value = surface[name];
    if (typeof value !== 'function') continue;
    surface[name] = withMathjsErrors(value as (...args: never[]) => unknown);
    applied.push(name);
  }
  return applied;
}

/** The expression entry points: they parse a string, and what they return evaluates. */
const EXPRESSION_ENTRY_NAMES: readonly string[] = ['compile', 'evaluate', 'parse', 'parser'];

/**
 * Wrap the `evaluate` and `compile` methods of what an expression entry point
 * returned (a compiled expression, a parser, a node, or an array of them), so
 * that a later evaluation throws the mathjs error too. An own method keeps its
 * property attributes; an inherited one gets a non-enumerable own wrapper, so
 * the keys of the object do not change.
 *
 * @param value - The returned value.
 * @returns The same value.
 */
function wrapExpressionResult<T>(value: T): T {
  if (Array.isArray(value)) {
    for (const entry of value) wrapExpressionResult(entry as unknown);
    return value;
  }
  if (value === null || typeof value !== 'object') return value;
  const target = value as Record<string, unknown>;
  for (const method of ['evaluate', 'compile'] as const) {
    const current = target[method];
    if (typeof current !== 'function' || wrappedFunctions.has(current)) continue;
    const inner = current as (this: unknown, ...args: unknown[]) => unknown;
    const wrapped = withMathjsErrors(
      method === 'compile'
        ? function (this: unknown, ...args: unknown[]): unknown {
            return wrapExpressionResult(inner.apply(this, args));
          }
        : inner
    );
    const own = Object.getOwnPropertyDescriptor(target, method);
    if (own && !own.configurable) continue;
    Object.defineProperty(target, method, {
      value: wrapped,
      writable: true,
      configurable: true,
      enumerable: own?.enumerable ?? false,
    });
  }
  return value;
}

function projectSelectedEntry(key: string, value: unknown, expression: boolean): unknown {
  if (typeof value !== 'function' || wrappedFunctions.has(value)) return value;
  const inner = value as (this: unknown, ...args: unknown[]) => unknown;
  if (key === 'simplify') {
    return new Proxy(inner, {
      apply: (fn, receiver, args) => runWithMathjsErrors(() => fn.apply(receiver, args)),
    });
  }
  if (!expression) return withMathjsErrors(inner);
  const wrapped = withMathjsErrors(function (this: unknown, ...args: unknown[]): unknown {
    return wrapExpressionResult(inner.apply(this, args));
  });
  for (const key of Reflect.ownKeys(inner)) {
    if (key === 'prototype') continue;
    const descriptor = Object.getOwnPropertyDescriptor(inner, key);
    if (descriptor) Object.defineProperty(wrapped, key, descriptor);
  }
  return wrapped;
}

/** Project selected-factory errors without materializing the lazy entries. */
export function applySelectedBundleErrorBoundaries(
  surface: Record<string, unknown>,
  projectReadError: (error: unknown) => unknown = (error) => error,
  callerFactoryFor?: (key: string) => (() => boolean) | undefined
): void {
  for (const key of Object.keys(surface)) {
    const descriptor = Object.getOwnPropertyDescriptor(surface, key);
    if (!descriptor?.configurable) continue;
    const expression = EXPRESSION_ENTRY_NAMES.includes(key);
    const { get: read } = descriptor;
    // Selected factories install lazy getters. Project public MathJS functions at that
    // boundary, while preserving data properties and the identity of class exports.
    const factoryFunction = read !== undefined && /^[a-z]/.test(key) && mathjsNames.has(key);
    // These solvers shape their own failures at the throw site. Catching around
    // a product would also translate exceptions thrown by a caller's dependency.
    const solver = key === 'inv' || key === 'lsolve' || key === 'sqrtm';
    const boundary =
      !solver && (expression || factoryFunction || MATHJS_ERROR_BOUNDARY_NAMES.includes(key));
    if (read) {
      const callerFactory = factoryFunction && !expression ? callerFactoryFor?.(key) : undefined;
      let previous: unknown;
      let projected: unknown;
      Object.defineProperty(surface, key, {
        ...descriptor,
        get(this: unknown): unknown {
          try {
            const value: unknown = read.call(this);
            if (!boundary || callerFactory?.()) return value;
            if (value !== previous) {
              projected = projectSelectedEntry(key, value, expression);
              previous = value;
            }
            return projected;
          } catch (error) {
            throw projectReadError(toMathjsError(error));
          }
        },
      });
    } else if (boundary) {
      Object.defineProperty(surface, key, {
        ...descriptor,
        value: projectSelectedEntry(key, descriptor.value, expression),
      });
    }
  }
}

/** mathjs factory function plus `isFactory`, `fn`, and `dependencies` metadata. */
export type CompatFactory = ((scope: Record<string, unknown>) => unknown) & {
  isFactory: true;
  fn: string;
  dependencies: string[];
};

/** Wrap the public factory helper without catching errors raised by the user's builder. */
export function wrapFactoryCreator<T extends (...args: never[]) => CompatFactory>(create: T): T {
  return new Proxy(create, {
    /** Track callback exceptions independently of dependency validation. */
    apply(target, receiver, args) {
      const callbackError = Symbol();
      const builder = args[2];
      if (typeof builder === 'function') {
        args[2] = (scope: unknown) => {
          try {
            return builder(scope);
          } catch (error) {
            throw [callbackError, error];
          }
        };
      }

      const factory = Reflect.apply(target, receiver, args);
      const invoke = (run: () => unknown) => {
        try {
          return run();
        } catch (error) {
          if (Array.isArray(error) && error[0] === callbackError) throw error[1];
          if (
            error instanceof MathError &&
            Object.getPrototypeOf(error) === MathError.prototype &&
            error.code === 'FACTORY_MISSING_DEPENDENCIES'
          ) {
            throw new Error(error.message);
          }
          throw error;
        }
      };

      const projected = new Proxy(factory, {
        /** Preserve errors for ordinary factory calls. */
        apply: (target, receiver, args) => invoke(() => Reflect.apply(target, receiver, args)),
        /** Preserve errors when a callable factory is used with new. */
        construct: (target, args, newTarget) =>
          invoke(() => Reflect.construct(target, args, newTarget)) as object,
      });
      factory.prototype.constructor = projected;
      return projected;
    },
  });
}

/** Project the dispatch diagnostics of a native function at the named export. */
export function withNamedTypedErrors<T extends (...args: never[]) => unknown>(
  fn: T,
  mathjsTable?: (name: string) => unknown
): T {
  return new Proxy(fn, {
    apply(target, receiver, args) {
      try {
        return Reflect.apply(target, receiver, args);
      } catch (error) {
        throw toMathjsTypedError(error, target, args, () => undefined, { mathjsTable });
      }
    },
  });
}
