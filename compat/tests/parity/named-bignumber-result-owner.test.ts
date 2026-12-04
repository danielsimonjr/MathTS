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

it('evaluates exp and sqrt at the precision and rounding of the operand constructor', () => {
  function snapshot(api: object) {
    const Named = Reflect.get(api, 'BigNumber');
    const { precision, rounding } = Named;
    try {
      Named.set({ precision: 8, rounding: 2 });
      const configured = Reflect.get(api, 'create')(Reflect.get(api, 'all'), { precision: 5 });
      const foreign = Named.clone({ precision: 12, rounding: 1 });
      const values = [];
      for (const [surface, Owner] of [
        [api, Named],
        [api, foreign],
        [api, configured.BigNumber],
        [configured, configured.BigNumber],
        [configured, foreign],
      ]) {
        const operand = new Owner(2);
        for (const name of ['exp', 'sqrt']) {
          const result = Reflect.get(surface, name)(operand);
          expect(result.constructor).toBe(Owner);
          expect(result.valueOf()).toBe(operand[name]().valueOf());
          values.push(result.valueOf());
        }
      }
      expect(Named.precision).toBe(8);
      expect(configured.BigNumber.precision).toBe(5);
      return values;
    } finally {
      Named.set({ precision, rounding });
    }
  }
  expect(snapshot(compat)).toEqual(snapshot(mathjs));
});
