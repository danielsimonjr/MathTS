/**
 * Signal factories built with mathjs complex.js multiply/add/divide (#1589, compat-only).
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import * as internalFactories from '@danielsimonjr/mathts-functions/internal/factories';
import { Complex, isBigNumber, mathTyped, type BigNumber } from '@danielsimonjr/mathts-core';
import { signalSignatures, compatZpkRoots } from './compat-signal-dispatch.js';

import { createDefaultCompatRegistry } from './compat-dispatch-registry.js';
import { compatMatrixConstructors } from '../instance/instance-symbols.js';
import { withMathjsComplexBinary } from '../complex/mathjs-complex.js';
import { withCompatComplexResults } from '../complex/complex-results.js';
import { setFunctionShape, withLazyTypedSurface } from '../function-metadata.js';
import { keepSurface } from '../parity/mathjs-parity-g02.js';

const { createFreqz, createZpk2tf } = internalFactories.factory_compatBridge.compatFactoryExports();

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
  // Each quotient becomes one Complex value in the frequency response.
  divide: withCompatComplexResults(compatDivide),
};

/** `freqz` factory wired with complex.js add/multiply/divide. */
const nativeCompatFreqz = createFreqz(
  signalScope as Parameters<typeof createFreqz>[0]
) as typeof mathFunctions.freqz;

type SignalCall = (...args: unknown[]) => unknown;

/** Build MathJS dispatch on first use, with the native functions as implementations. */
function lazySignalDispatch(name: 'freqz' | 'zpk2tf', invoke: SignalCall): () => SignalCall {
  let typed: SignalCall | undefined;
  return () =>
    (typed ??= (
      createDefaultCompatRegistry(undefined, compatMatrixConstructors.DenseMatrix) as (
        name: string,
        signatures: Record<string, SignalCall>
      ) => SignalCall
    )(name, signalSignatures(name, invoke)) as SignalCall);
}

function withSignalSurface<T extends object>(name: string, fn: T, resolve: () => SignalCall): T {
  setFunctionShape(fn, name, 2);
  return withLazyTypedSurface(fn, resolve);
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
    return impl.apply(this, [
      compatZpkRoots(args[0], mathFunctions.number),
      compatZpkRoots(args[1], mathFunctions.number),
      ...args.slice(2),
    ]);
  });
  return wrapped as unknown as T;
}
