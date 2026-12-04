import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('clones named and instance decimal constructors with their own native working settings', () => {
  const math = compat.create(compat.all, { precision: 7 });
  const upstream = mathjs.create(mathjs.all, { precision: 7 });
  const selected = compat.create(
    { BigNumberDependencies: compat.BigNumberDependencies },
    { precision: 7 }
  );
  const selectedOracle = mathjs.create(
    { BigNumberDependencies: mathjs.BigNumberDependencies },
    { precision: 7 }
  );
  for (const [actual, expected] of [
    [compat.BigNumber, Reflect.get(mathjs, 'BigNumber')],
    [math.BigNumber, Reflect.get(upstream, 'BigNumber')],
    [selected.BigNumber, Reflect.get(selectedOracle, 'BigNumber')],
  ] as const) {
    for (const value of [
      actual(1),
      new actual(-0),
      actual(1).div(3),
      actual.fromJSON({ value: '1' }),
    ]) {
      expect(value.constructor).toBe(actual);
    }
    expect(actual(1).div(3).valueOf()).toBe(expected(1).div(3).valueOf());
    expect(JSON.stringify(actual(-0))).toBe(JSON.stringify(expected(-0)));
    const settings = { precision: 3, rounding: 1 } as const;
    const referenceSettings = { ...settings };
    const clone = actual.clone(settings);
    const reference = expected.clone(referenceSettings);
    expect(settings).toEqual(referenceSettings);
    expect(clone.name).toBe(reference.name);
    expect(clone.length).toBe(reference.length);
    expect(clone.prototype).toBe(clone.clone().prototype);
    expect(clone.prototype).toBe(actual.clone().prototype);
    expect(clone(1)).not.toBeInstanceOf(actual);
    expect(new actual(1)).toBeInstanceOf(clone);
    expect(clone(1).constructor).toBe(clone);
    expect(clone(1).div(3).constructor).toBe(clone);
    expect(clone(1).div(3).valueOf()).toBe(reference(1).div(3).valueOf());
    expect(JSON.stringify(clone(-0))).toBe(JSON.stringify(reference(-0)));
    expect(clone.clone({ defaults: true }).precision).toBe(
      reference.clone({ defaults: true }).precision
    );
    expect(clone.clone({ precision: undefined }).precision).toBe(
      reference.clone({ precision: undefined }).precision
    );
    expect(() => clone.clone({ rounding: 9 })).toThrow(
      '[DecimalError] Invalid argument: rounding: 9'
    );
    expect(actual.precision).toBe(expected.precision);
  }
});

it('keeps selected constructors independent and propagates each owner into the converter', () => {
  const factories = { bignumberDependencies: compat.bignumberDependencies };
  const first = compat.create(factories, { precision: 5 });
  const second = compat.create(factories, { precision: 9 });
  const expected = mathjs.create(mathjs.all, { precision: 5 });
  expect(first.BigNumber).not.toBe(second.BigNumber);
  expect(first.bignumber(1).constructor).toBe(first.BigNumber);
  expect(second.bignumber(1).constructor).toBe(second.BigNumber);
  expect(first.bignumber(1).div(7).valueOf()).toBe(expected.bignumber(1).div(7).valueOf());
  first.config({ precision: 13 });
  expected.config({ precision: 13 });
  expect(first.BigNumber(1).div(7).valueOf()).toBe(expected.bignumber(1).div(7).valueOf());
  expect(second.BigNumber.precision).toBe(9);
});
