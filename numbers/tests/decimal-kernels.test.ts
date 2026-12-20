import { describe, it, expect } from 'vitest';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { decimalPower, decimalTrig, nativeRationalPower } from '../src/internal.js';

describe('native decimal kernels', () => {
  it('rounds exact and inexact roots and resolves ambiguous guards', () => {
    expect(nativeRationalPower('2', '0.5', 5, 4)).toBe('14142e-4');
    expect(decimalPower('15625', '0.5', 2, 6)).toBe('120');
    expect(decimalPower('1.000000000000000000000000000002', '0.5', 16, 0)).toBe('1');
    expect(decimalPower('-2', '9007199254740993', 64, 4, -100, 100)).toBe('-Infinity');
  });
  it('preserves the intermediate digits at a pole', () => {
    expect(decimalTrig('tan', '1.5707963267948966', 64, 4)).toBe(
      '51998506188720270.66019474166122686847581071336191744277820051921'
    );
  });
  it('retains signed zero, NaN and directed rounding at tiny arguments', () => {
    expect(decimalTrig('sin', '-0', 20, 4)).toBe('-0');
    expect(decimalTrig('acos', '2', 20, 4)).toBe('NaN');
    expect(BigNumber.from(decimalTrig('asinh', '-1e-20', 1, 0)).eq('-2e-20')).toBe(true);
    expect(BigNumber.from(decimalTrig('tanh', '1e-50', 20, 1)).eq('1e-50')).toBe(true);
    expect(decimalTrig('cos', '1e-50', 1, 1)).toBe('0.9');
  });
  it('restores the caller context across results and precision errors', () => {
    const before = BigNumber.config();
    decimalTrig('atan', '-1', 10, 3);
    expect(() => decimalTrig('sin', '1e-600', 1020, 4)).toThrow('Precision limit exceeded');
    expect(() => decimalTrig('atanh', '0.5', 1010, 4)).toThrow('Precision limit exceeded');
    expect(() => decimalPower('2', '0.5', 1013, 4)).toThrow('Precision limit exceeded');
    expect(decimalPower('1.0001', '1e1000000', 64, 4)).toBe('Infinity');
    expect(BigNumber.config()).toEqual(before);
  });
});
