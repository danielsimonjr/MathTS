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
      Object.getOwnPropertyDescriptor(Reflect.get(expected, name), 'length')
    );
  }
  expect(actual.sin(1)).toBe(expected.sin(1));
  expect(actual.sin).toBe(actual.sin);
});

it('keeps dispatched functions at MathJS arity when signatures are materialized', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of ['add', 'compare', 'fft', 'mean', 'num', 'quantileSeq', 'sqrt'] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(Reflect.get(expected, name), 'length');
    expect(Object.getOwnPropertyDescriptor(actual[name], 'length'), name).toEqual(descriptor);
    expect(Reflect.get(actual[name], 'signatures'), name).toBeDefined();
    expect(Object.getOwnPropertyDescriptor(actual[name], 'length'), name).toEqual(descriptor);
  }
  expect(actual.add(2, 3)).toBe(5);
  expect(actual.mean([2, 4])).toBe(3);
});

it('reports MathJS arity for variadic typed wrappers and conversion helpers', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of [
    'bignumber',
    'bin',
    'factory',
    'fraction',
    'hex',
    'numeric',
    'oct',
    'print',
    'size',
    'string',
  ] as const) {
    expect(Object.getOwnPropertyDescriptor(actual[name], 'length'), name).toEqual(
      Object.getOwnPropertyDescriptor(Reflect.get(expected, name), 'length')
    );
  }
  expect(actual.bignumber().toString()).toBe(expected.bignumber().toString());
  expect(actual.numeric('2', 'number')).toBe(expected.numeric('2', 'number'));
});

it('keeps expression entry points and compiled evaluators at MathJS arity', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of ['compile', 'evaluate', 'parse', 'parser'] as const) {
    expect(actual[name].length, name).toBe(expected[name].length);
  }
  const compiled = actual.compile('x + 2');
  expect(compiled.evaluate.length).toBe(expected.compile('x + 2').evaluate.length);
  expect(compiled.evaluate({ x: 3 })).toBe(5);
});
