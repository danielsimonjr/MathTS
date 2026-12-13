import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import Decimal from 'decimal.js';
import { describe, expect, it, vi } from 'vitest';
import { nativeDecimalPow } from '@danielsimonjr/mathts-core/internal';

// BigNumber powers whose exponent has a reduced denominator above 25 (0.37, -13.123457, ...) are
// evaluated natively as exp(y ln x) in fixed point, when the five rounding digits are clear of
// every boundary (#2416). Each case compares with pinned mathjs and checks that Decimal's power
// did not run.
const BASES = ['2', '0.3', '17.25', '6e-7', '98765e40', '123456789012345678901234567890e-12'];
const EXPONENTS = ['0.37', '-0.01', '1.2345', '-13.123457', '20.000001', '0.001', '7.77'];

describe('native BigNumber powers with decimal exponents (#2416)', () => {
  it('matches mathjs without the Decimal power for every rounding mode', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    let native = 0;
    try {
      for (let rounding = 0; rounding <= 8; rounding++) {
        for (const precision of [1, 9, 33, 64, 150]) {
          const A = a.BigNumber.clone({ precision, rounding });
          const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
          for (const base of BASES) {
            for (const exponent of EXPONENTS) {
              const label = `${base} ^ ${exponent} @ ${precision}/${rounding}`;
              const expected = b.pow(new B(base), new B(exponent)).valueOf();
              spy.mockClear();
              const result = a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>;
              expect(result.valueOf(), label).toBe(expected);
              expect(result.constructor, label).toBe(A);
              const text = nativeDecimalPow(new A(base).toString(), exponent, precision, rounding);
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
    expect(native).toBeGreaterThan(1500);
  });

  it('reaches precision 991 without the Decimal power', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const A = a.BigNumber.clone({ precision: 991 });
    const B = Reflect.get(b, 'BigNumber').clone({ precision: 991 });
    const expected = b.pow(new B('3.14159e300'), new B('-0.37')).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      const result = a.pow(new A('3.14159e300'), new A('-0.37')) as InstanceType<typeof A>;
      expect(result.valueOf()).toBe(expected);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('declines where Decimal must decide', () => {
    // Above the ln(10) table bound, Decimal throws or rounds itself.
    expect(nativeDecimalPow('2', '0.37', 992, 4)).toBeUndefined();
    // Exact result: 2^128 ^ (1/32) = 16, whose rounding digits are 00000.
    expect(nativeDecimalPow(String(2n ** 128n), '0.03125', 20, 4)).toBeUndefined();
    // Results beyond 1e15 decades are left to Decimal's overflow handling.
    expect(nativeDecimalPow('1e100', '1e14', 20, 4)).toBeUndefined();
    expect(nativeDecimalPow('1e100', '-12345678901234.5', 20, 4)).toBeUndefined();
    // Negative bases, integer exponents, unit bases and unsupported modes.
    expect(nativeDecimalPow('-2', '0.37', 20, 4)).toBeUndefined();
    expect(nativeDecimalPow('2', '3', 20, 4)).toBeUndefined();
    expect(nativeDecimalPow('1', '0.37', 20, 4)).toBeUndefined();
    expect(nativeDecimalPow('2', '0.37', 20, 9)).toBeUndefined();
  });

  it('agrees with mathjs on declined exact and overflowing cases', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    for (const [base, exponent, precision] of [
      [String(2n ** 128n), '0.03125', 20],
      ['1e100', '-12345678901234.5', 20],
      ['2', '0.37', 1000],
    ] as const) {
      const A = a.BigNumber.clone({ precision });
      const B = Reflect.get(b, 'BigNumber').clone({ precision });
      const run = (f: () => { toString(): string }) => {
        try {
          return f().toString();
        } catch (error) {
          return String(error);
        }
      };
      expect(run(() => a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>)).toBe(
        run(() => b.pow(new B(base), new B(exponent)) as { toString(): string })
      );
    }
  });
});
