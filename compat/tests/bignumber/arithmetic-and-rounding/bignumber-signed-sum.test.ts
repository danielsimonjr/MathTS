import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches BigNumber addition and subtraction signs for zero operands', () => {
  const a = compat.create(compat.all, { precision: 8 });
  const b = oracle.create(oracle.all, { precision: 8 });
  const values = ['-0', '0', '-2', '2', 'NaN', '-Infinity', 'Infinity'];
  for (const left of values) {
    const x = a.bignumber(left);
    const y = b.bignumber(left);
    for (const right of values) {
      for (const method of ['add', 'plus', 'sub', 'minus'] as const) {
        for (const [actualValue, expectedValue] of [
          [a.bignumber(right), b.bignumber(right)],
          [right, right],
          [Number(right), Number(right)],
        ]) {
          const actual = Reflect.apply(Reflect.get(x, method), x, [actualValue]) as typeof x;
          const expected = Reflect.apply(Reflect.get(y, method), y, [expectedValue]) as typeof y;
          expect(actual.valueOf(), `${left}.${method}(${right})`).toBe(expected.valueOf());
          expect(actual).not.toBe(x);
          expect(actual.constructor).toBe(x.constructor);
        }
      }
    }
  }
});
