import { describe, it, expect } from 'vitest';
import { create, all } from '../../src/index.js';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  createCompatNumeric,
  createCompatRandomInstance,
  withMatrixMapHintOnUnary,
} from '../../src/errors/mathjs-parity-errors.js';

describe('mathjs-parity-errors adapters', () => {
  it('withMatrixMapHintOnUnary suggests map() for matrix callbacks', () => {
    const fn = withMatrixMapHintOnUnary('square', () => 0);
    const instance = create(all);
    expect(() => fn(instance.matrix([1, 2]))).toThrow(/map\(/);
    expect(fn(2)).toBe(0);
  });

  it('numeric and random instance helpers forward to mathjs factories', () => {
    const instance = create(all);
    const num = createCompatNumeric((value: unknown, outputType?: unknown) => {
      if (outputType === 'Fraction') return new Fraction(1, 2);
      if (value === 'not-a-number') return NaN;
      return Number(value);
    });
    expect(num('1/2', 'Fraction')).toBeDefined();
    expect(() => num('not-a-number')).toThrow();
    const rnd = createCompatRandomInstance(instance.random.bind(instance));
    expect(typeof rnd()).toBe('number');
    expect(() => rnd(1, 2)).not.toThrow();
  });
});
