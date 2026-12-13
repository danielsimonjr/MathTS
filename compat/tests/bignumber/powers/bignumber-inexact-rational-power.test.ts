import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import Decimal from 'decimal.js';
import { describe, expect, it, vi } from 'vitest';
import { nativeRationalPower } from '../../../src/bignumber/compat-bignumber-trig.js';

// Inexact BigNumber powers with exponent ±0.5 round the exact integer root natively when its
// five rounding digits are clear of a rounding boundary (#2416). Each case compares with the
// pinned mathjs result and checks that Decimal's exp/ln power did not run.
const ROUNDINGS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

describe('native inexact BigNumber rational powers (#2416)', () => {
  it('matches mathjs without the Decimal power for every rounding mode', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      for (const rounding of ROUNDINGS) {
        for (const precision of [1, 7, 20, 64, 200]) {
          const A = a.BigNumber.clone({ precision, rounding });
          const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
          for (const base of ['2', '5', '0.02', '9', '123456789e-40', '3e123457', '7.25e-99999']) {
            for (const exponent of ['0.5', '-0.5']) {
              const expected = b.pow(new B(base), new B(exponent)).valueOf();
              const native = nativeRationalPower(
                new A(base).toString(),
                exponent,
                precision,
                rounding
              );
              if (native === undefined) continue;
              spy.mockClear();
              const result = a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>;
              const label = `${base} ^ ${exponent} @ ${precision}/${rounding}`;
              expect(result.valueOf(), label).toBe(expected);
              expect(result.constructor, label).toBe(A);
              expect(spy, label).not.toHaveBeenCalled();
            }
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
  });

  it('reaches the precision limit below the ln(10) table bound', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const A = a.BigNumber.clone({ precision: 991 });
    const B = Reflect.get(b, 'BigNumber').clone({ precision: 991 });
    const expected = b.pow(new B('2e1001'), new B('-0.5')).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      const result = a.pow(new A('2e1001'), new A('-0.5')) as InstanceType<typeof A>;
      expect(result.valueOf()).toBe(expected);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('matches mathjs for other terminating-decimal exponents', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    let native = 0;
    try {
      for (const rounding of [0, 3, 4, 6, 8] as const) {
        for (const precision of [1, 9, 32, 120]) {
          const A = a.BigNumber.clone({ precision, rounding });
          const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
          for (const base of ['2', '0.3', '17.25', '6e-7', '98765e40']) {
            for (const exponent of ['0.25', '-0.75', '1.5', '-2.5', '0.2', '3.125', '-0.04']) {
              const label = `${base} ^ ${exponent} @ ${precision}/${rounding}`;
              const expected = b.pow(new B(base), new B(exponent)).valueOf();
              const text = nativeRationalPower(
                new A(base).toString(),
                exponent,
                precision,
                rounding
              );
              spy.mockClear();
              const result = a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>;
              expect(result.valueOf(), label).toBe(expected);
              expect(result.constructor, label).toBe(A);
              if (text !== undefined) {
                native++;
                expect(spy, label).not.toHaveBeenCalled();
              }
            }
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
    expect(native).toBeGreaterThan(600);
  });

  it('rounds the root of 2 correctly in each mode', () => {
    // sqrt(2) = 1.41421356237309504880...
    expect(nativeRationalPower('2', '0.5', 5, 4)).toBe('14142e-4');
    expect(nativeRationalPower('2', '0.5', 5, 0)).toBe('14143e-4');
    expect(nativeRationalPower('2', '0.5', 5, 3)).toBe('14142e-4');
    // 1/sqrt(2) = 0.70710678118654752440...
    expect(nativeRationalPower('2', '-0.5', 4, 4)).toBe('7071e-4');
    expect(nativeRationalPower('2', '-0.5', 4, 2)).toBe('7072e-4');
    // 2^0.25 = 1.18920711500272106671..., 10^1.5 = 31.6227766016837933199...
    expect(nativeRationalPower('2', '0.25', 6, 4)).toBe('118921e-5');
    expect(nativeRationalPower('10', '1.5', 5, 1)).toBe('31622e-3');
    // 8^-0.2 = 0.65975395538644712...
    expect(nativeRationalPower('8', '-0.2', 3, 0)).toBe('660e-3');
  });

  it('declines exact roots, guard digits near a boundary and unsupported inputs', () => {
    // Exact roots stay with the existing exact branch or Decimal.
    expect(nativeRationalPower('4', '0.5', 5, 4)).toBeUndefined();
    expect(nativeRationalPower('0.0016', '-0.5', 5, 4)).toBeUndefined();
    // sqrt(1 + 2e-30) = 1.000000000000000000000000000001 - ...: at precision 10 the guard digits
    // are 00000, which Decimal resolves for a directed mode only by a retry.
    expect(nativeRationalPower('1.000000000000000000000000000002', '0.5', 10, 0)).toBeUndefined();
    expect(nativeRationalPower('1.000000000000000000000000000002', '0.5', 10, 4)).toBe(
      '1000000000e-9'
    );
    // sqrt(1.0000000001) = 1.0000000000499999999875...: guard digits 49999 at precision 11.
    expect(nativeRationalPower('1.0000000001', '0.5', 11, 4)).toBeUndefined();
    expect(nativeRationalPower('2', '3', 5, 4)).toBeUndefined();
    expect(nativeRationalPower('2', '0.001', 5, 4)).toBeUndefined();
    expect(nativeRationalPower('2', '0.01', 5, 4)).toBeUndefined();
    // 2^0.04 = 1.02811382665...
    expect(nativeRationalPower('2', '0.04', 5, 4)).toBe('10281e-4');
    expect(nativeRationalPower('2', '0.5', 992, 4)).toBeUndefined();
    expect(nativeRationalPower('2', '0.5', 5, 9)).toBeUndefined();
  });
});
