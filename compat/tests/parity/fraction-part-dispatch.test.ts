import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../src/index.js';

function outcome(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    return Reflect.apply(fn, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message, data: Reflect.get(error, 'data') };
  }
}

describe('fraction-part dispatch', () => {
  const shim = compat.create(compat.all);
  const oracle = mathjs.create(mathjs.all);

  it.each(['num', 'den'] as const)('matches named and instance %s calls', (name) => {
    for (const [actual, reference] of [
      [compat[name], mathjs[name]],
      [shim[name], oracle[name]],
    ]) {
      expect(Object.keys(Reflect.get(actual, 'signatures'))).toEqual(
        Object.keys(Reflect.get(reference, 'signatures'))
      );
      for (const args of [
        [],
        [null],
        [undefined],
        ['1/3'],
        [true],
        [1.25],
        [1n],
        [[true, '0.5', 2]],
      ]) {
        expect(outcome(actual, args)).toEqual(outcome(reference, args));
      }
    }
  });
});
