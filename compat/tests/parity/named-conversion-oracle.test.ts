import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const cases = {
  count: [[true], [false], [true, 0], [[1, 2]]],
  number: [[true], ['12'], [null, 0], [true, 0], ['12', 0]],
  numeric: [['abc'], ['5 cm'], ['12'], ['12', 'BigNumber'], [null]],
};

function outcome(call: () => unknown, api: typeof mathjs | typeof compat) {
  try {
    const value = call();
    return { type: api.typeOf(value), value: (api.format as (arg: unknown) => string)(value) };
  } catch (error) {
    if (error instanceof Error) return { name: error.name, message: error.message };
    throw error;
  }
}

it.each(['count', 'number', 'numeric'] as const)('matches the named %s dispatch', (name) => {
  const invoke = (api: { [K in typeof name]: unknown }, args: unknown[]) =>
    (api[name] as (...values: unknown[]) => unknown)(...args);
  const instance = compat.create(compat.all);
  for (const args of cases[name]) {
    const expected = outcome(() => invoke(mathjs, args), mathjs);
    expect(outcome(() => invoke(compat, args), compat)).toEqual(expected);
    expect(outcome(() => invoke(instance, args), compat)).toEqual(expected);
  }
});
