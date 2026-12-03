/**
 * Signal factories built with mathjs complex.js multiply/add/divide (#1589, compat-only).
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { Complex, isBigNumber, mathTyped, type BigNumber } from '@danielsimonjr/mathts-core';
import { createFreqz, createZpk2tf } from './all-factories.js';
import { withMathjsComplexBinary, wrapZpk2tfGainTypes } from './mathjs-complex.js';
import { withCompatComplexResults } from './complex-results.js';
import { setFunctionMetadata } from './function-metadata.js';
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

/**
 * mathjs's `freqz` has no BigNumber overload for the optional point count.  Under
 * `{ number: 'BigNumber' }`, an expression literal such as `512` is a BigNumber,
 * so the oracle rejects it before entering the native kernel.  Keep the native
 * implementation and reproduce that boundary dispatch decision in compat.
 */
export const compatFreqz = ((...args: unknown[]) => {
  if (
    args.length === 3 &&
    (isBigNumber(args[2]) ||
      (typeof args[2] === 'number' && mathFunctions.config().number === 'BigNumber'))
  ) {
    throw new TypeError(
      'Unexpected type of argument in function freqz (expected: number or Matrix or bigint or string or boolean or Array, actual: BigNumber, index: 2)'
    );
  }
  return nativeCompatFreqz(...(args as Parameters<typeof nativeCompatFreqz>));
}) as typeof mathFunctions.freqz;

type CompatZpk2tf = ((
  zeros: (number | BigNumber)[],
  poles: (number | BigNumber)[],
  gain?: number
) => [Complex[], Complex[]]) &
  typeof mathFunctions.zpk2tf;

/** `zpk2tf` delegates the polynomial expansion to MathTS with MathJS gain and root handling. */
export const compatZpk2tf: CompatZpk2tf = setFunctionMetadata(
  withCompatComplexResults(
    wrapZpk2tfGainTypes(
      wrapZpk2tfBigNumberRoots(
        createZpk2tf(
          signalScope as Parameters<typeof createZpk2tf>[0]
        ) as unknown as typeof mathFunctions.zpk2tf
      )
    )
  ),
  'length',
  2
) as unknown as CompatZpk2tf;

/**
 * mathjs expands BigNumber roots through its Complex polynomial path. Native
 * zpk2tf deliberately keeps that type exact, so adapt only the compat route
 * (and leave the native function's exact-result contract untouched).
 */
function wrapZpk2tfBigNumberRoots<T>(zpk2tf: T): T {
  const impl = zpk2tf as (...a: unknown[]) => unknown;
  const wrapped = keepSurface(impl, function (this: unknown, ...args: unknown[]): unknown {
    if (args.length < 2) return impl.apply(this, args);
    return impl.apply(this, [compatZpkRoots(args[0]), compatZpkRoots(args[1]), ...args.slice(2)]);
  });
  return wrapped as unknown as T;
}

function compatZpkRoots(value: unknown): unknown {
  if (isBigNumber(value)) return mathFunctions.number(value);
  if (Array.isArray(value)) {
    const roots = value.map(compatZpkRoots);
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
