import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])('matches Decimal static arithmetic at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision }).BigNumber;
  const reference = Reflect.get(oracle.create(oracle.all, { precision }), 'BigNumber');
  const values = [
    '-0',
    '0',
    '-0.5',
    '0.5',
    '-2',
    '2',
    '8.125',
    '1e20',
    '1e-20',
    'Infinity',
    '-Infinity',
    'NaN',
  ];
  for (const name of ['add', 'sub', 'mul', 'div']) {
    const method = Reflect.get(actual, name) as (x: string, y: string) => object;
    const expected = Reflect.get(reference, name) as (x: string, y: string) => object;
    for (const x of values) {
      for (const y of values) {
        const result = method.call(actual, x, y);
        expect(result.valueOf(), `${name}(${x}, ${y})`).toBe(
          expected.call(reference, x, y).valueOf()
        );
        expect(result).toBeInstanceOf(actual);
      }
    }
    expect(() => method.call(actual, 'invalid', '1')).toThrow(
      '[DecimalError] Invalid argument: invalid'
    );
  }
});
