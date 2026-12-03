import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return JSON.stringify(Reflect.apply(fn, undefined, args));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    // JavaScript engines can add a period to their stack-overflow diagnostic.
    const message =
      error instanceof RangeError && /^Maximum call stack size exceeded\.?$/.test(error.message)
        ? 'Maximum call stack size exceeded'
        : error.message;
    return { name: error.name, message, data: Reflect.get(error, 'data') };
  }
}

describe('Fourier compatibility boundaries', () => {
  const shim = compat.create(compat.all);
  const oracle = mathjs.create(mathjs.all);
  it.each(['fft', 'ifft'] as const)('matches public %s calls against MathJS', (name) => {
    for (const [actual, reference] of [
      [compat[name], mathjs[name]],
      [shim[name], oracle[name]],
    ]) {
      expect(Object.keys(Reflect.get(actual, 'signatures'))).toEqual(
        Object.keys(Reflect.get(reference, 'signatures'))
      );
      for (const args of [
        [],
        [undefined],
        [null],
        [[1], 1],
        [[]],
        [[[]]],
        [new Float64Array([1])],
        [[1]],
        [[1, 2]],
        [[[1]]],
        [['x']],
      ]) {
        expect(outcome(actual, args)).toEqual(outcome(reference, args));
      }
    }
  });
});
