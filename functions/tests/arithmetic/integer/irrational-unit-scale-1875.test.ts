import { expect, it } from 'vitest';
import { BigNumber, isBigNumber, Unit } from '@danielsimonjr/mathts-core';
import { fraction, runWithConfig, evaluate } from '../../../dist/index.js';

it('normalizes bigint and Fraction angles without rationalizing binary64 pi', () => {
  const a = new Unit(fraction(45), 'deg');
  expect(isBigNumber(a.value)).toBe(true);
  expect(String(a.toNumeric('rad'))).toMatch(/^0\.78539816339744830961566084581987572/);
  runWithConfig({ number: 'bigint' }, () => expect(evaluate('clone(45 deg)')).toEqual(a.clone()));
  expect(new Unit(fraction(1, 3), 'm').toNumeric('cm')).toEqual(fraction(100, 3));
});

it('evaluates ln 2 and reciprocal angle scales in decimal arithmetic', () => {
  expect(String(new Unit(fraction(1), 'shannon').value)).toMatch(
    /^0\.6931471805599453094172321214581765/
  );
  const value = new Unit(fraction(1), 'rad').toNumeric('deg');
  expect(isBigNumber(value)).toBe(true);
  expect(String(value)).toMatch(/^57\.295779513082320876798154814105/);
  expect(String(new Unit(BigNumber.fromNumber(2), 'shannon').value)).toMatch(
    /^1\.386294361119890618834464242916/
  );
});
