import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS signed zero for BigNumber unary methods and predicates', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  for (const input of ['-0', '0', '-0.125', '0.125', 'NaN', '-Infinity', 'Infinity']) {
    const x = a.bignumber(input);
    const y = b.bignumber(input);
    for (const method of ['abs', 'absoluteValue', 'neg', 'negated'] as const) {
      const actual = Reflect.apply(Reflect.get(x, method), x, []) as typeof x;
      const expected = Reflect.apply(y[method], y, []);
      expect(actual.valueOf(), `${input}.${method}()`).toBe(expected.valueOf());
      expect(actual).not.toBe(x);
      expect(actual.constructor).toBe(x.constructor);
    }
    for (const method of ['isPositive', 'isPos', 'isNegative', 'isNeg'] as const) {
      expect(Reflect.apply(Reflect.get(x, method), x, []), `${input}.${method}()`).toBe(
        y[method]()
      );
    }
    expect(a.isPositive(x)).toBe(b.isPositive(y));
  }
});
