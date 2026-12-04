import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function diagnostic(fn: (...args: never[]) => unknown, value: unknown) {
  try {
    Reflect.apply(fn, undefined, [value]);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return { message: error.message, data: Reflect.get(error, 'data') };
  }
  throw new Error('Expected an argument error');
}

it('reports the missing second argument from the compatible matrix signatures', () => {
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const name of ['atan2', 'row', 'column', 'matrixFromFunction'] as const) {
      for (const [value, reference] of [
        [[], []],
        [actual.matrix([[1]]), oracle.matrix([[1]])],
        [actual.sparse([[1]]), oracle.sparse([[1]])],
      ]) {
        expect(diagnostic(actual[name], value)).toEqual(diagnostic(oracle[name], reference));
      }
    }
  }
});

it('reports missing atan2 arguments before attempting Fraction conversion', () => {
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    expect(diagnostic(actual.atan2, Reflect.apply(actual.fraction, actual, [1, 3]))).toEqual(
      diagnostic(oracle.atan2, Reflect.apply(oracle.fraction, oracle, [1, 3]))
    );
  }
});

it('preserves the signal adapter collection order for missing second arguments', () => {
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const name of ['freqz', 'zpk2tf'] as const) {
      for (const [value, reference] of [
        [[], []],
        [actual.matrix([[1]]), oracle.matrix([[1]])],
        [actual.sparse([[1]]), oracle.sparse([[1]])],
      ]) {
        expect(diagnostic(actual[name], value)).toEqual(diagnostic(oracle[name], reference));
      }
    }
  }
});
