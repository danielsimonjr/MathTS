import { describe, expect, it } from 'vitest';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { decimalPower, decimalTrig, nativeRationalPower } from '../src/internal.js';

const HALF_PI = '1.5707963267948966192313216916397514420985846996875529104874722961';

describe('native decimal power branches', () => {
  it('takes roots of negative rational exponents', () => {
    expect(decimalPower('2', '-0.5', 20, 4)).toBe('70710678118654752440e-20');
    expect(nativeRationalPower('2', '-0.5', 20, 4)).toBe('70710678118654752440e-20');
    expect(decimalPower('10', '-0.5', 20, 4)).toBe('31622776601683793320e-20');
    expect(decimalPower('2', '-1.5', 30, 1)).toBe('353553390593273762200422181052e-30');
  });

  it('keeps the sign of a negative base raised to an odd integer', () => {
    expect(decimalPower('-2', '3', 20, 4)).toBe('-8');
    expect(decimalPower('-2', '4', 20, 4)).toBe('16');
    expect(decimalPower('-3', '-3', 20, 2)).toBe('-37037037037037037037e-21');
    expect(decimalPower('-3', '-3', 20, 3)).toBe('-37037037037037037038e-21');
    expect(decimalPower('-2', '9007199254740993', 20, 4)).toBe(
      '-5.9672778185247259449e+2711437152599295'
    );
  });

  it('returns terminal values for powers beyond the exponent range', () => {
    expect(decimalPower('1e300', '10000000000', 20, 4)).toBe('1e+3000000000000');
    expect(decimalPower('1e-300', '10000000000', 20, 4)).toBe('1e-3000000000000');
  });

  it('rounds non-integer powers of bases away from one', () => {
    expect(decimalPower('3', '1.7', 20, 4)).toBe('64730078399237792987e-19');
    expect(decimalPower('7', '2.3', 40, 4)).toBe('8784670816352886418754140443240281878777e-38');
    expect(decimalPower('0.3', '3.3', 30, 4)).toBe('188148231522706211138376456937e-31');
  });
});

describe('native decimal trig branches', () => {
  it('negates asin at -1 and rejects precision beyond the constant digits', () => {
    expect(decimalTrig('asin', '-1', 20, 4)).toBe('-1.5707963267948966192');
    expect(() => decimalTrig('asin', '-1', 1022, 4)).toThrow('Precision limit exceeded');
  });

  it('evaluates acosh through the logarithm form at high precision', () => {
    expect(decimalTrig('acosh', '1.0000001', 1020, 4).startsWith('0.00044721359177317806063')).toBe(
      true
    );
    expect(() => decimalTrig('acosh', '3', 1020, 4)).toThrow('Precision limit exceeded');
  });

  it('rounds sine at its extrema outward or inward by rounding mode', () => {
    expect(decimalTrig('sin', HALF_PI, 20, 0)).toBe('1.0000000000000000001');
    expect(decimalTrig('sin', HALF_PI, 20, 1)).toBe('1');
    expect(decimalTrig('sin', '4.71238898038469', 30, 4)).toBe(
      '-1000000000000000000000000000000e-30'
    );
    expect(decimalTrig('sin', '7.853981633974483', 30, 4)).toBe(
      '1000000000000000000000000000000e-30'
    );
    expect(decimalTrig('sin', '-1.5707963267948966', 30, 4)).toBe(
      '-1000000000000000000000000000000e-30'
    );
  });
});

describe('native decimal kernels at tiny arguments and terminal powers', () => {
  it('returns the argument, corrected below one unit in the last place, for tiny inputs', () => {
    for (const method of ['tan', 'sinh', 'asin', 'atan', 'asinh'] as const) {
      expect(decimalTrig(method, '1e-40', 20, 4)).toBe(
        '0.0000000000000000000000000000000000000001'
      );
    }
    expect(decimalTrig('cosh', '1e-40', 20, 4)).toBe('1');
    for (const method of ['asinh', 'sinh', 'tan'] as const) {
      expect(BigNumber.from(decimalTrig(method, '-1e-1500', 20, 4)).eq('-1e-1500')).toBe(true);
    }
  });

  it('evaluates sine away from its extrema', () => {
    expect(decimalTrig('sin', '1', 30, 4)).toBe('841470984807896506652502321630e-30');
    expect(decimalTrig('sin', '2', 30, 4)).toBe('909297426825681695396019865912e-30');
    expect(decimalTrig('sin', '0.5', 30, 4)).toBe('479425538604203000273287935216e-30');
  });

  it('overflows or underflows powers with huge exponents', () => {
    expect(decimalPower('10', '1e20', 20, 4)).toBe('Infinity');
    expect(decimalPower('2', '100000000000000000000', 20, 4)).toBe('Infinity');
    expect(decimalPower('0.5', '-1e20', 20, 4)).toBe('Infinity');
    expect(decimalPower('10', '-1e20', 20, 4)).toBe('0');
  });
});

describe('native decimal kernels beyond the exponent range and near sine extrema', () => {
  it('returns terminal values when the binary64 power overflows or underflows past the exponent limits', () => {
    expect(decimalPower('1e300', '10000000000.5', 20, 4, 100, 100)).toBe('Infinity');
    expect(decimalPower('1e-300', '-10000000000.5', 20, 4, 100, 100)).toBe('Infinity');
    expect(decimalPower('1e-300', '10000000000.5', 20, 4, 100, 100)).toBe('0');
    expect(decimalPower('1e300', '-10000000000.5', 20, 4, 100, 100)).toBe('0');
  });

  it('keeps the computed sine when the argument is close to, but not at, an extremum', () => {
    expect(decimalTrig('sin', '1.5707963267948966', 70, 1)).toBe(
      '9999999999999999999999999999999998150781329963331844740163165506644391e-70'
    );
    expect(decimalTrig('sin', '4.71238898038469', 70, 1)).toBe(
      '-9999999999999999999999999999999898744962119508495255252976687685287345e-70'
    );
  });
});

describe('native decimal sine near its zeros', () => {
  it('evaluates sine near multiples of pi through the series path', () => {
    expect(decimalTrig('sin', '3.141592653589793', 20, 4)).toBe(
      '0.00000000000000023846264338327950288'
    );
    expect(decimalTrig('sin', '6.283185307179586', 40, 4)).toBe(
      '-0.0000000000000004769252867665590057683943387987321315848'
    );
    expect(decimalTrig('sin', '1', 1000, 4).startsWith('0.84147098480789650665')).toBe(true);
  });
});

describe('native decimal power guard digits near the ln(10) table limit', () => {
  it('rejects a power whose rounding digits sit on a half-way boundary', () => {
    // 1.7 ** (23/11) at 1006 digits has rounding digits 50000, and the working precision
    // plus the ln(10) table digits passes 1015 but not 1025: only the guard check can reject it.
    expect(() => decimalPower('1.7', '2.090909090909', 1006, 4)).toThrow(
      'Precision limit exceeded'
    );
    expect(() => decimalPower('1.7', '2.090909090909', 1006, 1)).toThrow(
      'Precision limit exceeded'
    );
    // The same power one digit lower and a few digits higher rounds unambiguously.
    expect(decimalPower('1.7', '2.090909090909', 1005, 4).length).toBeGreaterThan(1000);
    expect(decimalPower('1.7', '2.090909090909', 1010, 4).length).toBeGreaterThan(1000);
  });
});
