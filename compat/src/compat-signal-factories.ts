/**
 * Signal factories built with mathjs complex.js multiply/add/divide (#1589, compat-only).
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import {
  Complex,
  isBigNumber,
  isFraction,
  mathTyped,
  type BigNumber,
} from '@danielsimonjr/mathts-core';
import { createFreqz, createZpk2tf } from './all-factories.js';
import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';
import { compatMatrixConstructors } from './instance-symbols.js';
import { withMathjsComplexBinary } from './mathjs-complex.js';
import { withCompatComplexResults } from './complex-results.js';
import { defineLazyTypedSurface, setFunctionShape } from './function-metadata.js';
import { keepSurface } from './mathjs-parity-g02.js';

const compatAdd = withMathjsComplexBinary(
  mathFunctions.add as (a: unknown, b: unknown) => unknown,
  'add'
);
const compatMultiply = withMathjsComplexBinary(
  mathFunctions.multiply as (a: unknown, b: unknown) => unknown,
  'mul'
);
const compatDivide = withMathjsComplexBinary(
  mathFunctions.divide as (a: unknown, b: unknown) => unknown,
  'div'
);

const signalScope = {
  typed: mathTyped,
  Complex,
  number: mathFunctions.number,
  matrix: mathFunctions.matrix,
  add: compatAdd,
  multiply: compatMultiply,
  divide: compatDivide,
};

/** `freqz` factory wired with complex.js add/multiply/divide. */
const nativeCompatFreqz = createFreqz(
  signalScope as Parameters<typeof createFreqz>[0]
) as typeof mathFunctions.freqz;

type SignalCall = (...args: unknown[]) => unknown;

/** Build MathJS dispatch on first use, with the native functions as implementations. */
function lazySignalDispatch(name: 'freqz' | 'zpk2tf', invoke: SignalCall): () => SignalCall {
  const two = (a: unknown, b: unknown) => invoke(a, b);
  const three = (a: unknown, b: unknown, c: unknown) => invoke(a, b, c);
  let typed: SignalCall | undefined;
  return () =>
    (typed ??= (
      createDefaultCompatRegistry(undefined, compatMatrixConstructors.DenseMatrix) as (
        name: string,
        signatures: Record<string, SignalCall>
      ) => SignalCall
    )(
      name,
      name === 'freqz'
        ? {
            'Array,Array': two,
            'Array,Array,Array': three,
            'Array,Array,number': three,
            'Matrix,Matrix': two,
            'Matrix,Matrix,Matrix': three,
            'Matrix,Matrix,number': three,
          }
        : {
            'Array,Array,number': three,
            'Array,Array': two,
            'Matrix,Matrix,number': three,
            'Matrix,Matrix': two,
          }
    ) as SignalCall);
}

function withSignalSurface<T>(name: string, fn: T, resolve: () => SignalCall): T {
  setFunctionShape(fn as object, name, 2);
  defineLazyTypedSurface(fn as object, resolve);
  return fn;
}

const freqzDispatch = lazySignalDispatch('freqz', nativeCompatFreqz as SignalCall);

/**
 * mathjs's `freqz` has no BigNumber overload for the optional point count.  Under
 * `{ number: 'BigNumber' }`, an expression literal such as `512` is a BigNumber,
 * so the oracle rejects it before entering the native kernel.  Keep the native
 * implementation and reproduce that boundary dispatch decision in compat.
 */
export const compatFreqz = withSignalSurface(
  'freqz',
  ((...args: unknown[]) => {
    if (
      args.length === 3 &&
      (isBigNumber(args[2]) ||
        (typeof args[2] === 'number' && mathFunctions.config().number === 'BigNumber'))
    ) {
      throw new TypeError(
        'Unexpected type of argument in function freqz (expected: number or Matrix or bigint or string or boolean or Array, actual: BigNumber, index: 2)'
      );
    }
    return freqzDispatch()(...args);
  }) as typeof mathFunctions.freqz,
  freqzDispatch
);

type CompatZpk2tf = ((
  zeros: (number | BigNumber)[],
  poles: (number | BigNumber)[],
  gain?: number
) => [Complex[], Complex[]]) &
  typeof mathFunctions.zpk2tf;

const zpk2tfDispatch = lazySignalDispatch(
  'zpk2tf',
  withCompatComplexResults(
    wrapZpk2tfRoots(createZpk2tf(signalScope as Parameters<typeof createZpk2tf>[0]) as SignalCall)
  )
);

/** `zpk2tf` delegates polynomial expansion to MathTS with MathJS gain and root handling. */
export const compatZpk2tf = withSignalSurface(
  'zpk2tf',
  ((...args: unknown[]) => zpk2tfDispatch()(...args)) as CompatZpk2tf,
  zpk2tfDispatch
);

/**
 * MathJS converts a vector containing BigNumber to numbers before complex expansion.
 * A bigint or Fraction in the complex path has undefined components, which become NaN.
 */
function wrapZpk2tfRoots<T>(zpk2tf: T): T {
  const impl = zpk2tf as (...a: unknown[]) => unknown;
  const wrapped = keepSurface(impl, function (this: unknown, ...args: unknown[]): unknown {
    if (args.length < 2) return impl.apply(this, args);
    return impl.apply(this, [compatZpkRoots(args[0]), compatZpkRoots(args[1]), ...args.slice(2)]);
  });
  return wrapped as unknown as T;
}

function compatZpkRoots(value: unknown): unknown {
  if (typeof value === 'bigint' || isFraction(value)) return NaN;
  if (Array.isArray(value)) {
    const roots = value.some(isBigNumber)
      ? value.map((root) => mathFunctions.number(root))
      : value.map(compatZpkRoots);
    return roots.some((root, index) => !Object.is(root, value[index])) ? roots : value;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    Reflect.get(value, 'isMatrix') === true &&
    typeof Reflect.get(value, 'valueOf') === 'function'
  ) {
    const entries = Reflect.apply(Reflect.get(value, 'valueOf') as () => unknown, value, []);
    const roots = compatZpkRoots(entries);
    return roots === entries ? value : roots;
  }
  return value;
}
