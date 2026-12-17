/**
 * #1878: `zpk2tf` in the exact types. With bigint or Fraction zeros and poles (what a literal is
 * under `number: 'bigint'` / `'Fraction'`) the coefficients were NaN: the expansion read `.re` /
 * `.im` of every root. The expansion is now done in the type of the roots.
 *
 * Expected values: (x - 1)(x - 2) = x^2 - 3x + 2, (x + 1)(x + 2) = x^2 + 3x + 2, and
 * (x - 1/2)(x + 1/3) = x^2 - x/6 - 1/6, worked by hand.
 */
import { describe, it, expect } from 'vitest';
import {
  zpk2tf,
  fraction,
  bignumber,
  format,
  runWithConfig,
  evaluate,
} from '../../../src/index.js';
import { Fraction, BigNumber } from '@danielsimonjr/mathts-core';

const texts = (rows: readonly unknown[][]): string[][] => rows.map((r) => r.map((c) => format(c)));

describe('#1878 zpk2tf in the exact types', () => {
  it('bigint roots give bigint coefficients', () => {
    const [num, den] = zpk2tf([1n, 2n] as never, [-1n, -2n] as never, 1n as never) as unknown as [
      unknown[],
      unknown[],
    ];
    expect(num).toEqual([1n, -3n, 2n]);
    expect(den).toEqual([1n, 3n, 2n]);
    const [num2] = zpk2tf([1n, 2n] as never, [-1n, -2n] as never, 3 as never) as unknown as [
      unknown[],
    ];
    expect(num2).toEqual([3n, -9n, 6n]);
  });

  it('Fraction roots give exact Fraction coefficients', () => {
    const [num, den] = zpk2tf(
      [fraction(1, 2), fraction(-1, 3)] as never,
      [fraction(-1), fraction(-2)] as never
    ) as unknown as [Fraction[], Fraction[]];
    expect(num.every((c) => c instanceof Fraction)).toBe(true);
    expect(texts([num, den])).toEqual([
      ['1', '-1/6', '-1/6'],
      ['1', '3', '2'],
    ]);
    const [scaled] = zpk2tf(
      [fraction(1, 2)] as never,
      [fraction(1)] as never,
      fraction(2, 3) as never
    ) as unknown as [Fraction[]];
    expect(texts([scaled])).toEqual([['2/3', '-1/3']]);
  });

  it('BigNumber roots give BigNumber coefficients', () => {
    const [num, den] = zpk2tf(
      [bignumber('0.1'), bignumber('0.2')] as never,
      [bignumber(-1)] as never,
      bignumber(10) as never
    ) as unknown as [BigNumber[], BigNumber[]];
    expect(num.every((c) => c instanceof BigNumber)).toBe(true);
    // 10 (x - 0.1)(x - 0.2) = 10 x^2 - 3 x + 0.2, exactly in decimal
    expect(texts([num, den])).toEqual([
      ['10', '-3', '0.2'],
      ['1', '1'],
    ]);
  });

  it('the documented example under number: bigint and Fraction', () => {
    for (const number of ['bigint', 'Fraction'] as const) {
      const r = runWithConfig({ number }, () =>
        evaluate('zpk2tf([1, 2], [-1, -2], 1)')
      ) as unknown as unknown[][];
      expect(texts(r)).toEqual([
        ['1', '-3', '2'],
        ['1', '3', '2'],
      ]);
    }
  });

  it('number roots keep the Complex coefficients, complex roots stay Complex', () => {
    const [num, den] = zpk2tf([1, 2], [-1, -2], 1);
    expect(texts([num, den])).toEqual([
      ['1', '-3', '2'],
      ['1', '3', '2'],
    ]);
    const r = runWithConfig({ number: 'bigint' }, () =>
      evaluate('zpk2tf([1 - 3i, 2 + 2i], [-1, -2])')
    ) as unknown as unknown[][];
    // (x - (1 - 3i))(x - (2 + 2i)) = x^2 - (3 - i) x + (1 - 3i)(2 + 2i) = x^2 + (-3 + i) x + (8 - 4i)
    expect(texts(r)).toEqual([
      ['1', '-3 + i', '8 - 4i'],
      ['1', '3', '2'],
    ]);
  });
});
