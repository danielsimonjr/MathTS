import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';

it('matches partitionSelect errors for BigNumber indices across entry points', () => {
  const shim = compat.create(compat.all, { number: 'BigNumber' });
  const oracle = mathjs.create(mathjs.all, { number: 'BigNumber' });
  const expr = 'partitionSelect([5, 10, 1], 2)';
  function errorOf(call: () => unknown) {
    try {
      call();
    } catch (error) {
      if (error instanceof Error) return [error.name, error.message, Reflect.get(error, 'data')];
      throw error;
    }
    throw new Error('Expected a typed error');
  }
  const expected = errorOf(() => oracle.evaluate(expr));
  expect(errorOf(() => shim.evaluate(expr))).toEqual(expected);
  expect(
    errorOf(() => compat.partitionSelect([5, 10, 1], compat.bignumber(2) as unknown as number))
  ).toEqual(expected);
});
