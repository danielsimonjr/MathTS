import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('uses exact integer parity for powers of positive and negative one', () => {
  const math = compat.create(compat.all);
  const reference = oracle.create(oracle.all);
  for (const base of ['1', '-1']) {
    for (const exponent of [
      '9007199254740992',
      '9007199254740993',
      '-9007199254740993',
      '123456789012345678901234567891',
      '-123456789012345678901234567890',
      '1e+1000000',
    ]) {
      const expected = Reflect.apply(reference.pow, reference, [
        reference.bignumber(base),
        reference.bignumber(exponent),
      ]).valueOf();
      const result = math.pow(math.bignumber(base), math.bignumber(exponent)) as {
        valueOf(): string;
      };
      expect(result).toBeInstanceOf(math.BigNumber);
      expect(result.valueOf()).toBe(expected);
    }
  }
});

it('applies the base constructor bounds before reducing a large integer exponent', () => {
  for (const maxE of [10, 20]) {
    const observe = (math: object) => {
      const Ctor = Reflect.get(math, 'BigNumber').clone({ maxE, toExpPos: 0 });
      const exponent = Reflect.get(math, 'bignumber')('9007199254740993');
      return [-1, 1].map((base) => {
        const result = Reflect.get(math, 'pow')(new Ctor(base), exponent);
        return [result.valueOf(), result.constructor === Ctor];
      });
    };
    expect(observe(compat.create(compat.all))).toEqual(observe(oracle.create(oracle.all)));
  }
});
