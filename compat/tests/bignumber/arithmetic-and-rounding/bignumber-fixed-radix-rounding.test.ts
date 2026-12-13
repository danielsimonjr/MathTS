import { BigNumber, type RoundingMode } from '@danielsimonjr/mathts-core';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

class FixedRadixBigNumber extends BigNumber {
  render(radix: 2 | 8 | 16, prefix: string, precision: number, rounding: RoundingMode): string {
    return this.toFixedRadix(radix, prefix, precision, rounding);
  }
}

it('matches MathJS fixed radix formatting across rounding modes and exponent boundaries', () => {
  const modes: RoundingMode[] = [
    'up',
    'down',
    'ceil',
    'floor',
    'halfUp',
    'halfDown',
    'halfEven',
    'halfCeil',
    'halfFloor',
  ];
  const formats = [
    [2, '0b', 'toBinary'],
    [8, '0o', 'toOctal'],
    [16, '0x', 'toHexadecimal'],
  ] as const;
  for (const precision of [1, 2, 8]) {
    const math = oracle.create(oracle.all, { precision });
    const Decimal = Reflect.get(math, 'BigNumber');
    for (const [code, rounding] of modes.entries()) {
      Reflect.set(Decimal, 'rounding', code);
      for (const text of [
        '0',
        '1.000001',
        '1.4999999',
        '1.5',
        '2.5',
        '15.999999',
        '-1.000001',
        '-1.5',
        '0.00001',
        '-0.00001',
        '1e100',
        'NaN',
        '-Infinity',
      ]) {
        const value = new FixedRadixBigNumber(text);
        const expected = math.bignumber(text);
        for (const [radix, prefix, method] of formats) {
          expect(
            value.render(radix, prefix, precision, rounding),
            `${text} ${radix} ${precision} ${rounding}`
          ).toBe(Reflect.apply(Reflect.get(expected, method), expected, []));
        }
      }
    }
  }
});
