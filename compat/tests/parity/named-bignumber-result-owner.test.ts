import * as compat from '@danielsimonjr/mathts-compat';
import { isBigNumber } from '@danielsimonjr/mathts-core';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('returns the named BigNumber from arithmetic forwarded through the named runtime', () => {
  function snapshot(api: object, factories = api) {
    const Decimal = Reflect.get(api, 'BigNumber');
    const convert = Reflect.get(api, 'bignumber');
    const factory = Reflect.get(factories, 'createBignumber')(api);
    return [new Decimal(2), convert(2), factory(2)].map((x) =>
      ['exp', 'bernoulli', 'abs', 'sqrt', 'sin', 'log', 'unaryMinus'].map((name) => {
        const result = Reflect.get(api, name)(x);
        return [
          result.constructor === Decimal,
          String(result),
          Reflect.get(api, 'isBigNumber')(result),
        ];
      })
    );
  }
  expect(snapshot(compat)).toEqual(snapshot(mathjs));
  const small = compat.create(compat.all, { precision: 6 });
  const reference = mathjs.create(mathjs.all, { precision: 6 });
  expect(snapshot(small, compat)).toEqual(snapshot(reference, mathjs));
  expect(small.BigNumber).not.toBe(compat.BigNumber);
  expect(compat.default.BigNumber).not.toBe(compat.BigNumber);
  expect(isBigNumber(compat.exp(compat.bignumber(2)))).toBe(true);
});
