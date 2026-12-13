import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import Decimal from 'decimal.js';
import { describe, expect, it, vi } from 'vitest';
import { nativeDecimalPow } from '@danielsimonjr/mathts-core/internal';

describe('native compatDecimalPow fallback removal (#2416)', () => {
  it('evaluates non-default exponent bounds natively across all rounding modes', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    let nativeCount = 0;

    const cases: readonly (readonly [number, number, string, string])[] = [
      [-5, 5, '2', '0.37'],
      [-5, 5, '0.3', '-1.2345'],
      [-2, 2, '10', '2.5'],
      [-2, 2, '10', '-2.5'],
      [-2, 2, '10', '3.5'],
      [-2, 2, '9.87654321e1', '1.5'],
      [-20, 10, '17.25', '0.01'],
      [-10, 20, '0.0001234', '-2.75'],
      [-100, 100, '3.14159', '42.123456'],
      [-100, 100, '3.14159', '-42.123456'],
    ];

    try {
      for (let rounding = 0; rounding <= 8; rounding++) {
        for (const precision of [1, 9, 20, 64]) {
          for (const [minE, maxE, base, exponent] of cases) {
            const settings = { precision, rounding, minE, maxE };
            const A = a.BigNumber.clone(settings);
            const B = Reflect.get(b, 'BigNumber').clone(settings);
            const expected = b.pow(new B(base), new B(exponent)).valueOf();
            spy.mockClear();
            const result = a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>;
            const label = `${base}^${exponent} @[${minE},${maxE}] p=${precision} r=${rounding}`;
            expect(result.valueOf(), label).toBe(expected);
            expect(result.constructor, label).toBe(A);
            expect(spy, label).not.toHaveBeenCalled();
            nativeCount++;
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
    expect(nativeCount).toBe(9 * 4 * cases.length);
  });

  it('evaluates large integer exponents with bases near 1 natively across all rounding modes', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    let nativeCount = 0;

    const cases: readonly (readonly [string, string])[] = [
      ['1.0000000000000001', '10000000000000000'],
      ['1.0000000000000001', '-10000000000000000'],
      ['0.9999999999999999', '10000000000000000'],
      ['-1.0000000000000001', '10000000000000001'],
      ['-1.0000000000000001', '10000000000000002'],
      ['-0.9999999999999999', '-10000000000000001'],
      ['1.00000000000000000001', '100000000000000000000'],
    ];

    try {
      for (let rounding = 0; rounding <= 8; rounding++) {
        for (const precision of [1, 9, 20, 64]) {
          const A = a.BigNumber.clone({ precision, rounding });
          const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
          for (const [base, exponent] of cases) {
            const expected = b.pow(new B(base), new B(exponent)).valueOf();
            spy.mockClear();
            const result = a.pow(new A(base), new A(exponent)) as InstanceType<typeof A>;
            const label = `${base}^${exponent} p=${precision} r=${rounding}`;
            expect(result.valueOf(), label).toBe(expected);
            expect(result.constructor, label).toBe(A);
            expect(spy, label).not.toHaveBeenCalled();
            nativeCount++;
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
    expect(nativeCount).toBe(9 * 4 * cases.length);
  });

  it('matches mathjs on a seeded random sweep of custom exponent bounds', () => {
    const a = compat.create(compat.all);
    const b = mathjs.create(mathjs.all);
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    let seed = 0x241604;
    const next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };

    let total = 0;
    let native = 0;
    try {
      for (let i = 0; i < 450; i++) {
        const rounding = i % 9;
        const precision = [5, 16, 34, 64][i % 4];
        const minE = -Math.floor(2 + next() * 50);
        const maxE = Math.floor(2 + next() * 50);
        const mantissa = (0.1 + next() * 9.8).toFixed(6);
        const expBase = Math.floor((next() - 0.5) * 10);
        const base = `${mantissa}e${expBase}`;
        const expVal = ((next() - 0.5) * 20).toFixed(4);
        if (Number(expVal) === 0 || Number.isInteger(Number(expVal))) continue;

        const settings = { precision, rounding, minE, maxE };
        const A = a.BigNumber.clone(settings);
        const B = Reflect.get(b, 'BigNumber').clone(settings);
        const expected = b.pow(new B(base), new B(expVal)).valueOf();
        spy.mockClear();
        const result = a.pow(new A(base), new A(expVal)) as InstanceType<typeof A>;
        expect(result.valueOf()).toBe(expected);
        expect(result.constructor).toBe(A);
        total++;
        const clampedBase = new A(base).toString();
        const clampedExp = new A(expVal).toString();
        if (nativeDecimalPow(clampedBase, clampedExp, precision, rounding) !== undefined) {
          expect(spy).not.toHaveBeenCalled();
          native++;
        }
      }
    } finally {
      spy.mockRestore();
    }
    expect(total).toBeGreaterThan(400);
    expect(native).toBeGreaterThan(350);
  });
});
