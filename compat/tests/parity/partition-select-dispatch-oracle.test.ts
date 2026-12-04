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

it('matches MathJS partition mutation, equal-entry identity and callback order', () => {
  const full = compat.create(compat.all);
  const selected = compat.create({
    partitionSelectDependencies: compat.partitionSelectDependencies,
  });
  const routes = [compat, full, selected];

  function trace(
    api: Pick<typeof mathjs, 'matrix'> | Pick<typeof compat, 'matrix'>,
    select: unknown,
    matrix: boolean
  ) {
    const entries = ['a', 'b', 'c', 'd', 'e'];
    const input = matrix ? api.matrix(entries) : entries;
    const pairs: unknown[][] = [];
    let draws = 0;
    const originalRandom = Math.random;
    Math.random = () => {
      draws++;
      return 0.5;
    };
    try {
      const value = Reflect.apply(select as (...args: unknown[]) => unknown, undefined, [
        input,
        2,
        (left: unknown, right: unknown) => {
          pairs.push([left, right]);
          return 0;
        },
      ]);
      return { value, partition: [...(input.valueOf() as string[])], pairs, draws };
    } finally {
      Math.random = originalRandom;
    }
  }

  for (const matrix of [false, true]) {
    const expected = trace(mathjs, mathjs.partitionSelect, matrix);
    expect(expected.value).toBe('a');
    expect(expected.partition).toEqual(['b', 'd', 'a', 'c', 'e']);
    expect(expected.draws).toBe(3);
    for (const route of routes) {
      expect(trace(compat, route.partitionSelect, matrix)).toEqual(expected);
    }
  }
});
