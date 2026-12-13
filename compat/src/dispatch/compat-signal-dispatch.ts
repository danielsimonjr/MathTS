import { isBigNumber, isFraction, mathTyped } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { createProjectedFactory } from '../factories/compat-factory-boundary.js';

type SignalCall = (...args: unknown[]) => unknown;
type SignalName = 'freqz' | 'zpk2tf';
type Registry = (name: SignalName, rows: Record<string, SignalCall>) => SignalCall;
type NativeFactories = ReturnType<typeof factory_compatBridge.compatFactoryExports>;

/** The MathJS rows share the native numerical kernel and retain their two- or three-argument arity. */
export function signalSignatures(name: SignalName, invoke: SignalCall): Record<string, SignalCall> {
  const two = (a: unknown, b: unknown) => invoke(a, b);
  const three = (a: unknown, b: unknown, c: unknown) => invoke(a, b, c);
  return name === 'freqz'
    ? {
        'Array, Array': two,
        'Array, Array, Array': three,
        'Array, Array, number': three,
        'Matrix, Matrix': two,
        'Matrix, Matrix, Matrix': three,
        'Matrix, Matrix, number': three,
      }
    : {
        'Array,Array,number': three,
        'Array,Array': two,
        'Matrix,Matrix,number': three,
        'Matrix,Matrix': two,
      };
}

/** Convert a whole BigNumber vector with the injected number function before polynomial expansion. */
export function compatZpkRoots(value: unknown, number: (value: unknown) => unknown): unknown {
  if (typeof value === 'bigint' || isFraction(value)) return NaN;
  if (Array.isArray(value)) {
    const roots = value.some(isBigNumber)
      ? value.map((entry) => number(entry))
      : value.map((entry) => compatZpkRoots(entry, number));
    return roots.some((entry, i) => !Object.is(entry, value[i])) ? roots : value;
  }
  if (value && typeof value === 'object' && 'isMatrix' in value && value.isMatrix === true) {
    const entries = value.valueOf();
    const roots = compatZpkRoots(entries, number);
    return roots === entries ? value : roots;
  }
  return value;
}

/** Construct a signal function from the caller's dependencies and the native coefficient kernel. */
export function compatSignalFactory<
  T extends NativeFactories['createFreqz'] | NativeFactories['createZpk2tf'],
>(name: SignalName, native: T): T {
  return createProjectedFactory(name, native.dependencies, (scope: Record<string, unknown>) => {
    const typed = scope.typed as Registry;
    const complex = scope.Complex as SignalCall;
    const number = scope.number as SignalCall;
    const matrix = scope.matrix as SignalCall;
    // The native kernel constructs Complex with new. MathJS accepts a callable dependency.
    const kernel = native({
      ...scope,
      typed: mathTyped,
      Complex: function (re: number, im: number) {
        return complex(re, im);
      },
    }) as SignalCall;

    function invoke(...args: unknown[]): unknown {
      if (name === 'zpk2tf') {
        return kernel(
          compatZpkRoots((args[0] as object).valueOf(), number),
          compatZpkRoots((args[1] as object).valueOf(), number),
          ...args.slice(2)
        );
      }
      if (Array.isArray(args[0])) return kernel(...args);
      const [b, a, w] = args.map((value) => (value as object).valueOf());
      const result = (args.length === 2 ? kernel(b, a) : kernel(b, a, w)) as {
        h: unknown;
        w: unknown;
      };
      if (args.length === 2) return { w: matrix(result.w), h: matrix(result.h) };
      return { h: matrix(result.h), w: matrix(typeof w === 'number' ? result.w : args[2]) };
    }
    return typed(name, signalSignatures(name, invoke));
  }) as T;
}
