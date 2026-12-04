import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([2, 6, 16, 64])(
  'rounds finite atan2 quadrants with the instance policy at precision %d',
  (precision) => {
    const actual = compat.create(compat.all);
    const reference = oracle.create(oracle.all);
    const referenceCtor = Reflect.get(reference, 'BigNumber');
    Reflect.set(actual.BigNumber, 'precision', precision);
    Reflect.set(referenceCtor, 'precision', precision);
    for (let rounding = 0; rounding < 9; rounding++) {
      Reflect.set(actual.BigNumber, 'rounding', rounding);
      Reflect.set(referenceCtor, 'rounding', rounding);
      for (const [y, x] of [
        ['1', '3'],
        ['3', '1'],
        ['-3', '1'],
        ['-1', '3'],
        ['1', '-3'],
        ['3', '-1'],
        ['-3', '-1'],
        ['-1', '-3'],
        ['1', '1'],
      ]) {
        const actualValue = actual.atan2(actual.bignumber(y), actual.bignumber(x)) as {
          valueOf(): string;
          constructor: unknown;
        };
        const expected = Reflect.apply(reference.atan2, reference, [
          reference.bignumber(y),
          reference.bignumber(x),
        ]);
        expect(actualValue.constructor).toBe(actual.BigNumber);
        expect(actualValue.valueOf(), `rounding ${rounding}, ${y}, ${x}`).toBe(expected.valueOf());
      }
    }
  }
);
