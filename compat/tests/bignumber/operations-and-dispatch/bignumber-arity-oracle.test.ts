import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('validates bignumber argument count before converting an accepted input', () => {
  const instance = compat.create(compat.all);
  const oracle = mathjs.bignumber as (...args: unknown[]) => unknown;
  const calls = [compat.bignumber, instance.bignumber] as ((...args: unknown[]) => unknown)[];
  function rejection(run: () => unknown) {
    try {
      run();
    } catch (error) {
      if (error instanceof Error) {
        return { name: error.name, message: error.message, data: Reflect.get(error, 'data') };
      }
      throw error;
    }
    throw new Error('Expected bignumber to reject the arguments');
  }

  for (const input of ['bad decimal', '5 cm', [{}], 1, true]) {
    const expected = rejection(() => oracle(input, 0));
    for (const call of calls) expect(rejection(() => call(input, 0))).toEqual(expected);
  }
  for (const call of calls) {
    expect(String(call())).toBe(String(oracle()));
    for (const args of [[undefined], [{}], [Symbol('x')], [{}, {}]]) {
      expect(rejection(() => call(...args))).toEqual(rejection(() => oracle(...args)));
    }
  }
});
