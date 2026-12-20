/**
 * Unit symbols inside `evaluate`. `1 km` is an implicit product of 1 and the
 * valueless unit `km`, matching `unit(1, 'km')`.
 */

import { invokeRuntime } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import { evaluate } from '../../src/support/evaluate.js';
import { unit } from '../../src/index.js';

interface UnitValue {
  value: number | null;
  toString(): string;
  toNumber(unitName: string): number;
  toSI(): { toNumber(unitName: string): number };
}

describe('evaluate unit symbols', () => {
  it('evaluates 1 km as unit(1, "km")', () => {
    const got = invokeRuntime(evaluate, '1 km') as UnitValue;
    const expected = unit(1, 'km') as UnitValue;
    expect(got.toNumber('m')).toBe(expected.toNumber('m'));
    expect(got.toNumber('m')).toBe(1000);
    expect(got.toSI().toNumber('m')).toBe(expected.toSI().toNumber('m'));
  });

  it('evaluates a bare unit symbol as a valueless unit', () => {
    const got = invokeRuntime(evaluate, 'km') as UnitValue;
    const expected = unit('km') as UnitValue;
    expect(got.value).toBeNull();
    expect(got.toString()).toBe(expected.toString());
  });

  it('lets a scope binding override the unit symbol', () => {
    expect(evaluate('1 km', { km: 4 })).toBe(4);
  });

  it('still throws for an unknown symbol', () => {
    expect(() => evaluate('notAUnit')).toThrow(/Undefined symbol "notAUnit"/);
  });

  it('leaves ordinary expressions unchanged', () => {
    expect(evaluate('sin(pi / 2)')).toBeCloseTo(1, 12);
    expect(evaluate('2 + 3')).toBe(5);
  });

  it('keeps min as the function, not the minute unit', () => {
    expect(typeof evaluate('min')).toBe('function');
  });

  it('converts with the to operator (5 km to m)', () => {
    const got = invokeRuntime(evaluate, '5 km to m') as UnitValue;
    expect(got.toNumber('m')).toBe(5000);
    expect(got.toString()).toMatch(/5000\s*m/);
  });

  it('computes norm of a Unit vector (issue #1603)', () => {
    const got = invokeRuntime(evaluate, 'norm([3 m, 4 m])') as UnitValue;
    expect(got.toNumber('m')).toBeCloseTo(5, 12);
    expect(got.toString()).toBe('5 m');
  });

  it('throws clear DimensionError on sin(2 m) and log(5 m) (issue #1603)', () => {
    expect(() => evaluate('sin(2 m)')).toThrow(/Unit in function sin is no angle/);
    expect(() => evaluate('log(5 m)')).toThrow(/Unit in function log must be dimensionless/);
  });

  it('evaluates log on dimensionless Unit expressions', () => {
    expect(evaluate('log(5 m / m)')).toBeCloseTo(Math.log(5), 12);
  });
});
