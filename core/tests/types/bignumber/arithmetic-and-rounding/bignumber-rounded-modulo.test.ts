import { expect, it } from 'vitest';
import { BigNumber, type RoundingMode } from '../../../../src/types/bignumber/bignumber.js';

it('uses rounded quotient parity for both signs at exact half-even ties', () => {
  const divisor = new BigNumber(3);
  for (const [dividend, expected] of [
    ['4.5', '-1.5'],
    ['7.5', '1.5'],
    ['-4.5', '1.5'],
    ['-7.5', '-1.5'],
  ]) {
    const value = new BigNumber(dividend);
    expect(value.remainderWithQuotientRounding(divisor, 'halfEven').toString()).toBe(expected);
    expect(value.remainderWithQuotientRounding(divisor.negate(), 'halfEven').toString()).toBe(
      expected
    );
  }
});

it('keeps divisor sign in directed rounding and avoids expanding huge quotients', () => {
  const value = new BigNumber('1e1000000');
  const divisor = new BigNumber('-6');
  for (const [mode, expected] of [
    ['up', '-2'],
    ['down', '4'],
    ['ceil', '4'],
    ['floor', '-2'],
    ['halfEven', '-2'],
  ] as [RoundingMode, string][]) {
    expect(value.remainderWithQuotientRounding(divisor, mode).toString()).toBe(expected);
  }
  expect(value.mod(divisor).toString()).toBe('4');
  expect(value.euclideanMod(divisor).toString()).toBe('4');
});

it('preserves native remainder behavior for zero, infinity, and NaN', () => {
  const value = new BigNumber('2.5');
  expect(value.remainderWithQuotientRounding(new BigNumber(0), 'ceil').isNaN()).toBe(true);
  expect(value.remainderWithQuotientRounding(new BigNumber(NaN), 'ceil').isNaN()).toBe(true);
  expect(value.remainderWithQuotientRounding(new BigNumber(-Infinity), 'ceil').toString()).toBe(
    '2.5'
  );
  expect(new BigNumber(0).remainderWithQuotientRounding(value, 'up').isZero()).toBe(true);
});
