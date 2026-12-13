import { describe, it, expect } from 'vitest';
import { Decimal } from '../src/factory-substrate/bignumber/decimal.js';

describe('Decimal used by dependency factories', () => {
  it('retains significant digits across input forms and copies', () => {
    const large = new Decimal(9007199254740993n);
    expect(large.toString()).toBe('9007199254740993');
    const copy = large.clone();
    expect(copy.d).not.toBe(large.d);
    expect(copy.eq(large)).toBe(true);
    expect(new Decimal('-1.25E+3').toNumber()).toBe(-1250);
    expect(new Decimal('2e-4').toString()).toBe('0.0002');
    expect(new Decimal({ n: -3n, d: 8n }).valueOf()).toBe(-0.375);
    expect(new Decimal({ n: 0n, d: 8n }).isZero()).toBe(true);
    expect(() => new Decimal({ n: 1n, d: 0n })).toThrow('Division by zero');
    expect(Decimal.isDecimal(new (Decimal.clone())(1))).toBe(true);
    expect(Decimal.isDecimal(1)).toBe(false);
  });
  it('orders signed values, including unequal scales', () => {
    const x = new Decimal('-0.75');
    expect(x.isNeg()).toBe(true);
    expect(x.neg().isPositive()).toBe(true);
    expect(x.abs().equals('0.75')).toBe(true);
    expect(x.lt(0)).toBe(true);
    expect(x.lte('-0.75')).toBe(true);
    expect(x.gte(-1)).toBe(true);
    expect(x.gt('-0.8')).toBe(true);
    expect(x.compareTo('0.75')).toBe(-1);
    expect(Decimal.min(10, x, '-2').toNumber()).toBe(-2);
    expect(Decimal.max(10, x, '-2').toNumber()).toBe(10);
    expect(Decimal.min().isNaN()).toBe(true);
  });
  it('preserves exceptional values through formatting', () => {
    for (const x of [NaN, Infinity, -Infinity]) {
      const d = new Decimal(x);
      expect(d.isFinite()).toBe(false);
      expect(d.isInteger()).toBe(false);
      expect(d.isNaN()).toBe(Number.isNaN(x));
      expect(d.clone().toNumber()).toBe(x);
      expect(d.toString()).toBe(String(x));
      expect(d.toFixed(3)).toBe(String(x));
      expect(d.toExponential()).toBe(String(x));
      expect(d.toPrecision(2)).toBe(String(x));
    }
  });
  it('aligns exponents before adding and subtracting', () => {
    for (const x of [-4, -1.25, 0, 0.5, 8]) {
      const d = new Decimal(x);
      for (const y of [-2, 0, 1, 2.5]) {
        expect(d.plus(y).toNumber()).toBe(x + y);
        expect(d.minus(y).toNumber()).toBe(x - y);
        expect(d.mul(y).toNumber()).toBe(x * y || 0);
      }
      expect(d.div(2).toNumber()).toBe(x / 2);
    }
    expect(new Decimal(17).mod(5).toNumber()).toBe(2);
    expect(() => new Decimal(1).div(0)).toThrow('Division by zero');
  });
  it('takes powers and roots, with real domain checks', () => {
    expect(new Decimal(2).pow(10).toNumber()).toBe(1024);
    expect(new Decimal(2).pow(-3).toNumber()).toBe(0.125);
    expect(new Decimal(0).pow(2).isZero()).toBe(true);
    expect(new Decimal(3).pow(0).toNumber()).toBe(1);
    expect(() => new Decimal(0).pow(-1)).toThrow('Zero to negative power');
    expect(new Decimal(9).sqrt().toNumber()).toBe(3);
    expect(new Decimal(-8).cbrt().toNumber()).toBe(-2);
    expect(() => new Decimal(-1).sqrt()).toThrow('negative');
    expect(() => new Decimal(0).ln()).toThrow('non-positive');
    expect(new Decimal(1000).log().toNumber()).toBe(3);
    expect(new Decimal(2).log(2).toNumber()).toBe(1);
  });
  it('evaluates real transcendental functions using the platform operations', () => {
    for (const op of [
      'exp',
      'sin',
      'cos',
      'tan',
      'asin',
      'acos',
      'atan',
      'sinh',
      'cosh',
      'tanh',
      'asinh',
      'atanh',
    ] as const) {
      expect(new Decimal(0.5)[op]().toNumber()).toBe(Math[op](0.5));
    }
    expect(new Decimal(2).acosh().toNumber()).toBe(Math.acosh(2));
    expect(Decimal.atan2(1, -1).toNumber()).toBe(Math.atan2(1, -1));
    expect(Decimal.acos(0).toNumber()).toBe(Math.PI / 2);
  });
  it('applies the selected tie rule, then pads for display', () => {
    const x = new Decimal('1.25');
    for (const [mode, want] of [1.3, 1.2, 1.3, 1.2, 1.3, 1.2, 1.2, 1.3, 1.2].entries()) {
      expect(x.toDecimalPlaces(1, mode).toNumber()).toBe(want);
    }
    expect(new Decimal('1.35').toDecimalPlaces(1, Decimal.ROUND_HALF_EVEN).toNumber()).toBe(1.4);
    expect(x.floor().toNumber()).toBe(1);
    expect(x.ceil().toNumber()).toBe(2);
    expect(x.round().toNumber()).toBe(1);
    expect(x.toFixed(4)).toBe('1.2500');
    expect(new Decimal(8).toFixed(2)).toBe('8.00');
    expect(x.toExponential(3)).toBe('1.250e+0');
    expect(new Decimal('-0.125').toExponential()).toBe('-1.25e-1');
    expect(new Decimal('12.34').toPrecision(3)).toBe('12.3');
    expect(x.toPrecision()).toBe('1.25');
  });
});
