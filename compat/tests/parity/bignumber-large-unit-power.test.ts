import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import Decimal from 'decimal.js';
import { expect, it, vi } from 'vitest';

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

it('saturates exact powers of ten with integer exponents beyond the safe range', () => {
  for (const [actual, expected] of [
    [compat, oracle],
    [compat.create(compat.all), oracle.create(oracle.all)],
  ]) {
    function observe(math: object, precision: number, maxE: number, toExpPos: number) {
      const Owner = Reflect.get(math, 'BigNumber').clone({ precision, maxE, toExpPos });
      const out = [];
      for (const [base, exponent] of [
        ['-10', '9007199254740993'],
        ['-10', '-9007199254740993'],
        ['0.01', '9007199254740992'],
        ['-0.001', '-9007199254740993'],
        ['-1e-8', '-1e1000000'],
        ['1e6', '1e1000000'],
      ]) {
        const y = Reflect.get(math, 'bignumber')(exponent);
        const z = Reflect.get(math, 'pow')(new Owner(base), y);
        out.push([z.valueOf(), z.constructor === Owner]);
      }
      return out;
    }
    for (const precision of [1, 1050])
      for (const maxE of [10, 20])
        for (const toExpPos of [0, 21]) {
          expect(observe(actual, precision, maxE, toExpPos)).toEqual(
            observe(expected, precision, maxE, toExpPos)
          );
        }
  }
  // The smallest possible absolute product already exceeds both Decimal exponent bounds.
  expect(2n ** 53n).toBeGreaterThan(9_000_000_000_000_000n);
});

it('uses native saturation only for the verified power-of-ten coefficients', () => {
  const n = compat.bignumber('9007199254740993');
  const power = vi.spyOn(Decimal.prototype, 'pow');
  try {
    expect((compat.pow(compat.bignumber('-0.001'), n) as typeof n).valueOf()).toBe('0');
    expect(power).not.toHaveBeenCalled();
    const nearOne = '1.0000000000000001';
    const expected = oracle.pow(oracle.bignumber(nearOne), oracle.bignumber(n.toString()));
    power.mockClear();
    expect((compat.pow(compat.bignumber(nearOne), n) as typeof n).valueOf()).toBe(
      expected.valueOf()
    );
    expect(power).not.toHaveBeenCalled();
  } finally {
    power.mockRestore();
  }
});
