import { describe, expect, it } from 'vitest';
import { _chiSquaredPValue, _fPValue, _normalCDF } from '../../src/tests-of-significance/shared.js';

// Reference values: mpmath 1.3 with 30 digits. `1 - P` gives 0 for each of them.
describe('far tails of the test p-values', () => {
  it.each([
    ['chi-squared, 3 df, x = 200', _chiSquaredPValue(200, 3), 4.2185411071920426e-43],
    ['chi-squared, 300 df, x = 1500', _chiSquaredPValue(1500, 300), 1.5082491209815544e-158],
    ['F(4, 80) at 60', _fPValue(60, 4, 80), 2.5642598989143858e-23],
    ['F(2, 30) at 900', _fPValue(900, 2, 30), 1.6597874437556903e-27],
    ['normal at -10', _normalCDF(-10), 7.619853024160525e-24],
  ])('%s', (_name, actual, expected) => {
    expect(Math.abs(actual / expected - 1)).toBeLessThan(1e-12);
  });
});
