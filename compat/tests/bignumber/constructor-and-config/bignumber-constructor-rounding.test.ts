import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { expect, it } from 'vitest';

it('uses each MathJS Decimal constructor rounding mode for native instance operations', () => {
  const a = compat.create(compat.all, { precision: 5 });
  const b = oracle.create(oracle.all, { precision: 5 });
  const independent = compat.create(compat.all, { precision: 5 });
  const Decimal = Reflect.get(a, 'BigNumber');
  const OracleDecimal = Reflect.get(b, 'BigNumber');
  const baseline = NativeBigNumber.config();
  expect(Decimal.rounding).toBe(OracleDecimal.rounding);
  for (let mode = 0; mode <= 8; mode++) {
    Reflect.set(Decimal, 'rounding', mode);
    Reflect.set(OracleDecimal, 'rounding', mode);
    for (const text of ['-1.25', '1.25', '2']) {
      const x = a.bignumber(text);
      const y = b.bignumber(text);
      for (const [method, arg] of [
        ['toDecimalPlaces', 1],
        ['toExponential', 1],
        ['toFixed', 1],
        ['toPrecision', 2],
        ['toHexadecimal', 1],
        ['toNearest', 0.1],
        ['div', 3],
      ] as const) {
        const invoke = (value: object, args: unknown[]) =>
          Reflect.apply(Reflect.get(value, method), value, args) as { valueOf(): unknown };
        expect(invoke(x, [arg]).valueOf(), `${text}.${method}(${arg}), mode ${mode}`).toBe(
          invoke(y, [arg]).valueOf()
        );
      }
    }
    expect(independent.bignumber(2).div(3).toString()).toBe('0.66667');
    expect(NativeBigNumber.config()).toEqual(baseline);
  }
  expect(() => a.bignumber(1).toFixed(-1)).toThrow();
  expect(NativeBigNumber.config()).toEqual(baseline);
});

it('uses the left Decimal constructor rounding mode for typed multiply and divide', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = oracle.create(oracle.all, { precision: 3 });
  const independent = compat.create(compat.all, { precision: 3 });
  const independentOracle = oracle.create(oracle.all, { precision: 3 });
  const baseline = NativeBigNumber.config();

  for (let mode = 0; mode <= 8; mode++) {
    Reflect.set(Reflect.get(a, 'BigNumber'), 'rounding', mode);
    Reflect.set(Reflect.get(b, 'BigNumber'), 'rounding', mode);
    for (const left of ['1.23', '-1.23']) {
      expect(independent.multiply(a.bignumber(left), independent.bignumber('1.5')).valueOf()).toBe(
        independentOracle.multiply(b.bignumber(left), independentOracle.bignumber('1.5')).valueOf()
      );
      const quotient = independent.divide(a.bignumber(left), independent.bignumber('7'));
      expect(quotient).toBeInstanceOf(NativeBigNumber);
      expect((quotient as NativeBigNumber).valueOf()).toBe(
        independentOracle.divide(b.bignumber(left), independentOracle.bignumber('7')).valueOf()
      );
    }
    expect(NativeBigNumber.config()).toEqual(baseline);
  }
});

it('uses each left Decimal constructor for element-wise multiplication and division', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = oracle.create(oracle.all, { precision: 3 });
  const independent = compat.create(compat.all, { precision: 5 });
  const independentOracle = oracle.create(oracle.all, { precision: 5 });
  const baseline = NativeBigNumber.config();

  for (let mode = 0; mode <= 8; mode++) {
    Reflect.set(Reflect.get(a, 'BigNumber'), 'rounding', mode);
    Reflect.set(Reflect.get(b, 'BigNumber'), 'rounding', mode);
    for (const [operation, divisor] of [
      ['dotMultiply', '1.5'],
      ['dotDivide', '7'],
    ] as const) {
      const args = [a.bignumber('-1.23'), independent.bignumber(divisor)] as const;
      const reference = [b.bignumber('-1.23'), independentOracle.bignumber(divisor)] as const;
      const expected = String(independentOracle[operation](...reference));

      expect(String(independent[operation](...args))).toBe(expected);
      const array = independent[operation]([args[0]], [args[1]]);
      expect(array).toEqual([expect.any(NativeBigNumber)]);
      expect(String(array)).toBe(expected);
      const matrix = independent[operation](independent.matrix([args[0]]), args[1]);
      expect(independent.isMatrix(matrix)).toBe(true);
      expect(String((matrix as { get(index: number[]): unknown }).get([0]))).toBe(expected);
      expect(String(independent[operation](...reference))).toBe(expected);
    }
    expect(NativeBigNumber.config()).toEqual(baseline);
  }
});
