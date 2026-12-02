/**
 * Signal factories built with mathjs complex.js multiply/add/divide (#1589, compat-only).
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { Complex, isBigNumber, mathTyped } from '@danielsimonjr/mathts-core';
import { createFreqz, createZpk2tf } from './all-factories.js';
import { withMathjsComplexBinary, wrapZpk2tfGainTypes } from './mathjs-complex.js';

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

/** `zpk2tf` factory wired with complex.js add/multiply; gain types match mathjs. */
export const compatZpk2tf = wrapZpk2tfGainTypes(
  createZpk2tf(
    signalScope as Parameters<typeof createZpk2tf>[0]
  ) as unknown as typeof mathFunctions.zpk2tf
) as unknown as typeof mathFunctions.zpk2tf;
