import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    const typedError = error as TypeError & { data?: unknown };
    return { message: typedError.message, data: typedError.data };
  }
  throw new Error('Expected the set operation to reject these arguments');
}

it.each([
  'setCartesian',
  'setDifference',
  'setDistinct',
  'setIntersect',
  'setIsSubset',
  'setMultiplicity',
  'setPowerset',
  'setSize',
  'setSymDifference',
  'setUnion',
] as const)('matches named %s diagnostics', (name) => {
  for (const args of [[], [null], [undefined], [{}], [Symbol('invalid')], [null, null]]) {
    const expected = diagnostic(Reflect.get(mathjs, name), args);
    expect(diagnostic(compat[name], args)).toEqual(expected);
    expect(diagnostic(compat.default[name], args)).toEqual(expected);
  }
});
