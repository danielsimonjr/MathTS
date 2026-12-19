import { copyFunctionSurface } from '../function-metadata.js';
import { toMathjsTypedError, type TypedErrorBoundaryOptions } from '../errors/typed-errors.js';
import {
  BigNumber as CompatBigNumberCtor,
  compatDecimalResult,
  keepsUnaryBigNumberOwner,
  promoteBooleanScalarsForBigNumber,
  type CompatDecimalBigNumberCtor,
} from '../bignumber/bignumber.js';
import { mathjsNames } from '../parity/parity-names.generated.js';
import type { UnaryNumberFastPath } from '../dispatch/number-fast-path.js';
import { isBigNumber, mathTyped } from '@danielsimonjr/mathts-core';
import { toMathjsError, withMathjsErrors } from '../errors/error-mapping.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { MATHJS_KERNEL_FUNCTION_NAMES } from '../dispatch/kernel.js';
import type { MathJSConfig } from '../types/config-types.js';

/** Per-instance forwarder (unique identity, no config wrapper overhead). */
export function bindShim<T extends (...args: unknown[]) => unknown>(
  fn: T,
  BigNumberCtor: typeof CompatBigNumberCtor = CompatBigNumberCtor,
  options?: { promoteTrailingBoolean?: boolean }
): T {
  const bound = function (this: unknown, a: unknown, b: unknown) {
    if (arguments.length === 2 && typeof a === 'number' && typeof b === 'number') {
      const raw = fn(a, b);
      return typeof raw === 'number' ? raw : compatDecimalResult(raw, BigNumberCtor);
    }
    if (arguments.length === 1 && typeof a === 'number') {
      const raw = fn(a);
      return typeof raw === 'number' || typeof raw === 'boolean'
        ? raw
        : compatDecimalResult(raw, BigNumberCtor);
    }
    const args: unknown[] = new Array(arguments.length);
    for (let i = 0; i < arguments.length; i++) args[i] = arguments[i];
    return compatDecimalResult(
      fn(...promoteBooleanScalarsForBigNumber(args, BigNumberCtor, options)),
      BigNumberCtor
    );
  } as unknown as T;
  copyFunctionSurface(fn, bound);
  return bound;
}

// The native relational factories use the compatibility registry for signature ordering.
export const RELATIONAL_TYPED_FACTORIES = new Set(['compare', 'equal', 'equalScalar']);

/** Already applies `runWithConfig` / parity logic — skip the generic wrapper (#1780). */
export const SELF_SCOPED_FUNCTION_KEYS = new Set<string>([
  'bignumber',
  'Fraction',
  'Index',
  'Range',
  'Spa',
  // #1788: the kernel functions run in the instance scope themselves.
  ...MATHJS_KERNEL_FUNCTION_NAMES.filter((name) => !RELATIONAL_TYPED_FACTORIES.has(name)),
]);

/**
 * Front for a unary scalar shim (#889): a lone number in the real domain takes the Math
 * fast path (the table in shims.ts) and skips the config wrapper. Config only reaches the
 * other argument types (BigNumber precision, Complex, Unit, matrices).
 */
export function withNumberFront(
  raw: (...args: unknown[]) => unknown,
  fp: UnaryNumberFastPath,
  configured: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  const front = function (this: unknown, x?: unknown) {
    if (arguments.length === 1 && typeof x === 'number' && fp.inReal(x)) {
      return fp.fastNumber(x);
    }
    return configured.apply(this, arguments as unknown as unknown[]);
  };
  copyFunctionSurface(raw, front, raw.name, configured.length);
  return front;
}

function coerceBigNumberResultForNumberMode(
  config: MathJSConfig,
  args: readonly unknown[],
  result: unknown
): unknown {
  if (config.number === 'BigNumber') return result;
  if (args.length === 1 && typeof args[0] === 'bigint' && isBigNumber(result)) {
    return (result as InstanceType<typeof CompatBigNumberCtor>).toNumber();
  }
  return result;
}

/** Promote Boolean arguments before applying the instance configuration. */
export function withCompatInstanceSurface<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean
): T {
  const inner = ((...args: unknown[]) =>
    fn(...promoteBooleanScalarsForBigNumber(args, CompatBigNumberCtor))) as T;
  copyFunctionSurface(fn, inner);
  return wrapWithInstanceConfig(inner, currentConfig, usesOverlay);
}

/** A function of the functions namespace, for the nested function that a typed error names. */
function nativeFunctionByName(name: string): unknown {
  return Reflect.get(mathFunctions, name);
}

/** Translate solver errors while preserving the exact value thrown by a residual callback. */
export function withResidualErrors(fn: (...args: unknown[]) => unknown, derivativeOptions = false) {
  const { wrapped } = {
    wrapped(this: unknown, ...args: unknown[]): unknown {
      let callbackError: unknown = {};
      const guardCallback = (callback: unknown) => {
        if (typeof callback !== 'function') return callback;
        return function (this: unknown, ...values: unknown[]) {
          try {
            return Reflect.apply(callback, this, values);
          } catch (error) {
            callbackError = error;
            throw error;
          }
        };
      };
      if (typeof args[0] === 'function') args[0] = guardCallback(args[0]);
      const options = args[2];
      if (derivativeOptions && options !== null && typeof options === 'object') {
        args[2] = new Proxy(
          {},
          {
            get(_target, key) {
              const value = Reflect.get(options, key);
              return key === 'fprime' || key === 'fprime2' ? guardCallback(value) : value;
            },
          }
        );
      }
      try {
        return Reflect.apply(fn, this, args);
      } catch (error) {
        throw Object.is(error, callbackError) ? error : toMathjsError(error);
      }
    },
  };
  copyFunctionSurface(fn, wrapped);
  return wrapped;
}

// These native-only extensions do not take user callbacks. Their public instance
// wrappers already catch errors on both the numeric fast path and the general path.
const extensionErrorNames = new Set([
  'linsolve',
  'ldl',
  'ols',
  'matrixPower',
  'lfilterZi',
  'katzCentrality',
  'mahalanobis',
  'hotellingT2',
  'lerchPhi',
  'coulombF',
  'coulombG',
  'noncentralChi2CDF',
  'noncentralFCDF',
  'noncentralTCDF',
  'vonMisesPDF',
  'normalDist',
  'betaDist',
  'binomialDist',
  'weibullDist',
  'chiSquaredDist',
  'exponentialDist',
  'fDist',
  'logNormalDist',
  'poissonDist',
  'tDist',
  'negativeBinomialDist',
  'paretoDist',
  'rayleighDist',
  'gumbelDist',
  'invGaussDist',
  'jacobiSN',
  'jacobiCN',
  'jacobiDN',
]);

/** Run a function with the instance configuration and translate errors at the API boundary. */
export function wrapWithInstanceConfig<T extends (...args: unknown[]) => unknown>(
  fn: T,
  currentConfig: MathJSConfig,
  usesOverlay: () => boolean,
  BigNumberCtor: CompatDecimalBigNumberCtor = CompatBigNumberCtor,
  boundary: TypedErrorBoundaryOptions = {}
): T {
  const name = boundary.name;
  const projectExtension = name !== undefined && extensionErrorNames.has(name);
  const publicFunction = name !== undefined && mathjsNames.has(name) && /^[a-z]/.test(name);
  const projectErrors = projectExtension || (name !== undefined && mathjsNames.has(name));
  const wrapped = function (this: unknown, a: unknown, b: unknown) {
    const construct = new.target;
    // The typed-error boundary of the wrapped native functions (#1787) covers the number
    // fast paths too (`column(NaN)` reports `number | identifier`, as in mathjs).
    try {
      if (!construct && !usesOverlay()) {
        if (arguments.length === 2 && typeof a === 'number' && typeof b === 'number') {
          const raw = fn.call(this, a, b);
          if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
          return compatDecimalResult(
            coerceBigNumberResultForNumberMode(currentConfig, [a, b], raw),
            BigNumberCtor
          );
        }
        if (arguments.length === 1 && typeof a === 'number') {
          const raw = fn.call(this, a);
          if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
          return compatDecimalResult(
            coerceBigNumberResultForNumberMode(currentConfig, [a], raw),
            BigNumberCtor
          );
        }
      }
    } catch (error) {
      throw toMathjsTypedError(
        projectErrors ? toMathjsError(error) : error,
        fn,
        arguments,
        nativeFunctionByName,
        boundary
      );
    }
    const args: unknown[] = new Array(arguments.length);
    for (let i = 0; i < arguments.length; i++) args[i] = arguments[i];
    // Collection-only signatures must diagnose the original scalar type.
    const callArgs =
      name === 'dot' || name === 'cross' || name === 'kron'
        ? args
        : promoteBooleanScalarsForBigNumber(args, BigNumberCtor as typeof CompatBigNumberCtor);
    const invoke = (): unknown => {
      if (construct) {
        return Reflect.construct(fn, callArgs, construct === wrapped ? fn : construct);
      }
      return fn.apply(this, callArgs);
    };
    const finish = (raw: unknown): unknown => {
      const coerced = coerceBigNumberResultForNumberMode(currentConfig, callArgs, raw);
      return keepsUnaryBigNumberOwner(callArgs, coerced)
        ? coerced
        : compatDecimalResult(coerced, BigNumberCtor);
    };
    try {
      if (!usesOverlay()) {
        return finish(invoke());
      }
      return finish(mathFunctions.runWithConfig(currentConfig, invoke));
    } catch (error) {
      throw toMathjsTypedError(
        projectErrors ? toMathjsError(error) : error,
        fn,
        args,
        nativeFunctionByName,
        boundary
      );
    }
  };
  // These wrappers expose the public API name. Alias functions and constructors
  // retain the MathJS name already supplied by their adapter.

  let length = fn.length;
  // MathJS typed functions expose two parameters, including variadic adapters.
  if (publicFunction && (length === 0 || name === 'matrix' || 'signatures' in fn)) {
    length = name === 'resize' ? 3 : 2;
  }
  copyFunctionSurface(
    fn,
    wrapped,
    publicFunction && name !== 'apply' && name !== 'erf' ? name : undefined,
    length
  );
  if (projectExtension && 'signatures' in fn) {
    const implementations = fn.signatures as Record<string, (...args: never[]) => unknown>;
    const typed = mathTyped(
      name,
      Object.fromEntries(
        Object.entries(implementations).map(([signature, implementation]) => [
          signature,
          withMathjsErrors(implementation),
        ])
      )
    );
    for (const key of ['signatures', '_typedFunctionData']) {
      Object.defineProperty(wrapped, key, Object.getOwnPropertyDescriptor(typed, key)!);
    }
  }
  return wrapped as T;
}
