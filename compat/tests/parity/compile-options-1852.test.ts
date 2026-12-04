import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(compile: unknown, options: object): unknown {
  try {
    Reflect.apply(compile as (...args: unknown[]) => unknown, undefined, ['2 + 3', options]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected compile to reject a second argument');
}

it('matches MathJS compile arity and supports explicit policy through compileExpr', () => {
  for (const [candidate, reference] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    expect(candidate.compile('2 + 3').evaluate()).toBe(5);
    for (const options of [{ safe: true }, { unsafe: true }]) {
      expect(errorShape(candidate.compile, options)).toEqual(
        errorShape(reference.compile, options)
      );
      expect(candidate.compileExpr('2 + 3', options).evaluate()).toBe(5);
    }
  }
});

it('matches boolean inputs in compiled expressions and expression collections', () => {
  for (const [actual, expected] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    for (const input of [true, false]) {
      const compile = (api: typeof actual | typeof expected) =>
        Reflect.apply(api.compile, undefined, [input]).evaluate();
      expect(compile(actual)).toBe(compile(expected));
    }
    const values = [true, ['2 + 3', false]];
    const evaluate = (api: typeof actual | typeof expected, input: unknown) =>
      Reflect.apply(api.evaluate, undefined, [input]);
    const compile = (api: typeof actual | typeof expected, input: unknown) =>
      Reflect.apply(api.compile, undefined, [input]);
    const unwrap = (value: unknown): unknown =>
      Array.isArray(value) ? value.map(unwrap) : (value as { evaluate(): unknown }).evaluate();
    expect(evaluate(actual, values)).toEqual(evaluate(expected, values));
    expect(unwrap(compile(actual, values))).toEqual(unwrap(compile(expected, values)));
    const matrixEntries = [
      [true, '2 + 3'],
      [false, '7'],
    ];
    const matrix = (api: typeof actual | typeof expected) =>
      Reflect.apply(api.matrix, undefined, [matrixEntries]);
    expect(evaluate(actual, matrix(actual)).valueOf()).toEqual(
      evaluate(expected, matrix(expected)).valueOf()
    );
    expect(unwrap(compile(actual, matrix(actual)).valueOf())).toEqual(
      unwrap(compile(expected, matrix(expected)).valueOf())
    );
  }
});
