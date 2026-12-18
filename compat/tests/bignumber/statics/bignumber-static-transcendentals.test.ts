import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])(
  'matches Decimal static transcendental methods at precision %d',
  (precision) => {
    const actual = compat.create(compat.all, { precision }).BigNumber;
    const expected = Reflect.get(oracle.create(oracle.all, { precision }), 'BigNumber');
    const names = [
      'sqrt',
      'cbrt',
      'exp',
      'ln',
      'log10',
      'log2',
      'log',
      'acos',
      'acosh',
      'asin',
      'asinh',
      'atan',
      'atanh',
      'cos',
      'cosh',
      'sin',
      'sinh',
      'tan',
      'tanh',
    ];
    const values = [
      '-Infinity',
      '-2',
      '-1',
      '-0.5',
      '-0',
      '0',
      '0.125',
      '0.5',
      '1',
      '2',
      '3.75',
      '8',
      'Infinity',
      'NaN',
    ];
    for (const name of names) {
      const compute = Reflect.get(actual, name) as (value: string) => object;
      const reference = Reflect.get(expected, name) as (value: string) => object;
      for (const value of values) {
        const result = compute.call(actual, value);
        expect(result.valueOf(), `${name}(${value})`).toBe(
          reference.call(expected, value).valueOf()
        );
        expect(result).toBeInstanceOf(actual);
      }
    }

    const log = Reflect.get(actual, 'log') as (value: string, base: string | null) => object;
    const oracleLog = Reflect.get(expected, 'log') as (
      value: string,
      base: string | null
    ) => object;
    for (const value of ['-Infinity', '-1', '-0', '0.5', '1', '2', 'Infinity', 'NaN']) {
      for (const base of [null, '-2', '0', '1', '0.5', '2', 'Infinity', 'NaN']) {
        expect(log.call(actual, value, base).valueOf(), `log(${value}, ${base})`).toBe(
          oracleLog.call(expected, value, base).valueOf()
        );
      }
    }
    expect(() => log.call(actual, '2', 'invalid')).toThrow(
      '[DecimalError] Invalid argument: invalid'
    );
  }
);
