import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('exposes MathJS arity on config-scoped typed wrappers and unary number fast paths', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of [
    'acos',
    'bellNumbers',
    'cos',
    'derivative',
    'erf',
    'factorial',
    'sin',
    'tan',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(actual[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(expected[name], 'length')
    );
  }
  expect(actual.sin(1)).toBe(expected.sin(1));
  expect(actual.sin).toBe(actual.sin);
});
