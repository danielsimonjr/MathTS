import { expect, it } from 'vitest';
import { bignumber, compare, evaluate, fraction, log, runWithConfig } from '../../../dist/index.js';

it('returns configured signs for exact comparisons without losing scalar precision', () => {
  expect(
    runWithConfig({ number: 'bigint' }, () => compare(9007199254740993n, 9007199254740992n))
  ).toBe(1n);
  expect(
    runWithConfig({ number: 'Fraction' }, () => compare(fraction(2, 3), fraction(3, 4)))
  ).toEqual(fraction(-1));
  expect(
    runWithConfig({ number: 'BigNumber' }, () => compare(bignumber('1e400'), bignumber('1e400')))
  ).toEqual(bignumber(0));
  expect(compare(4n, 5n)).toBe(-1);
});

it('uses configured comparison signs for measured units', () => {
  expect(runWithConfig({ number: 'Fraction' }, () => evaluate('compare(5 cm, 40 mm)'))).toEqual(
    fraction(1)
  );
  expect(runWithConfig({ number: 'BigNumber' }, () => evaluate('compare(5 cm, 40 mm)'))).toEqual(
    bignumber(1)
  );
  expect(runWithConfig({ number: 'bigint' }, () => evaluate('compare(5 cm, 40 mm)'))).toBe(1);
});

it('uses the supplied numeric constant with an exact integer logarithm operand', () => {
  const x = runWithConfig({ number: 'bigint' }, () => evaluate('log(e, 10)'));
  expect(Number(x)).toBeCloseTo(Math.LOG10E, 15);
  expect(Number(log(10n, Math.E))).toBeCloseTo(Math.LN10, 14);
});
