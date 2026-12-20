/**
 * Tests for the typed `to` and `toBest` dispatch wrappers around the core
 * Unit value type.
 *
 * @module @danielsimonjr/mathts-functions/tests/typed-unit
 */

import { invokeRuntime } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import { Unit, DimensionMismatchError } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import { to, toBest } from '../../src/typed/unit';
import { evaluate, log, norm } from '../../src/index.js';

describe('typed to(value, target)', () => {
  it('converts Unit → Unit (m → ft) preserving canonical value', () => {
    const m = new Unit(1, 'm');
    const ft = to(m, 'ft') as UnitInstance;
    expect(ft).toBeInstanceOf(Unit);
    expect(ft.value).toBeCloseTo(1, 12); // canonical metres unchanged
    expect(ft.formatUnits()).toBe('ft');
  });

  it('converts km → m', () => {
    const km = new Unit(5, 'km');
    const m = to(km, 'm') as UnitInstance;
    expect(m.value).toBe(5000);
    const displayed = parseFloat(m.toString().split(' ')[0]);
    expect(displayed).toBeCloseTo(5000, 6);
  });

  it('converts 1 hour → seconds', () => {
    const h = new Unit(1, 'h');
    const s = to(h, 's') as UnitInstance;
    const displayed = parseFloat(s.toString().split(' ')[0]);
    expect(displayed).toBeCloseTo(3600, 6);
  });

  it('handles compound conversion (km/h → m/s)', () => {
    const speed = new Unit(36, 'km/h');
    const result = to(speed, 'm/s') as UnitInstance;
    const displayed = parseFloat(result.toString().split(' ')[0]);
    expect(displayed).toBeCloseTo(10, 9);
  });

  it('throws DimensionMismatchError on incompatible target', () => {
    const m = new Unit(1, 'm');
    expect(() => to(m, 's')).toThrow(DimensionMismatchError);
  });

  it('constructs from (number, string) form: to(5, "m") yields 5 m', () => {
    const u = to(5, 'm') as UnitInstance;
    expect(u).toBeInstanceOf(Unit);
    expect(u.value).toBe(5);
    expect(u.formatUnits()).toBe('m');
  });

  it('constructs with SI prefix: to(2, "km") yields canonical 2000 m', () => {
    const u = to(2, 'km') as UnitInstance;
    expect(u.value).toBe(2000);
    expect(u.formatUnits()).toBe('km');
  });

  it('constructs temperature: to(20, "°C") converts to 293.15 K', () => {
    const u = to(20, '°C') as UnitInstance;
    expect(u.equalBase(new Unit(0, 'K'))).toBe(true);
    expect(parseFloat(u.to('K').toString().split(' ')[0])).toBeCloseTo(293.15, 9);
  });

  it('dispatch error on bad argument types (string, number)', () => {
    // mathTyped should refuse a signature it doesn't have.
    expect(() => invokeRuntime(to, '5', 1)).toThrow();
  });

  it('result of converted Unit is itself convertible', () => {
    const m = new Unit(1, 'm');
    const ft = to(m, 'ft') as UnitInstance;
    const back = to(ft, 'm') as UnitInstance;
    expect(back.value).toBeCloseTo(1, 12);
  });
});

describe('typed toBest(value)', () => {
  it('0.0001 m → mm', () => {
    const u = toBest(new Unit(0.0001, 'm')) as UnitInstance;
    expect(u.formatUnits()).toBe('mm');
  });

  it('1000 g → kg', () => {
    const u = toBest(new Unit(1000, 'g')) as UnitInstance;
    expect(u.formatUnits()).toBe('kg');
  });

  it('preserves canonical magnitude (round-trip via .to)', () => {
    const orig = new Unit(1500, 'N');
    const best = toBest(orig) as UnitInstance;
    expect(best.value).toBeCloseTo(1500, 9); // canonical newton-equivalent
  });

  it('1000000 Pa → MPa', () => {
    const u = toBest(new Unit(1e6, 'Pa')) as UnitInstance;
    // Best should pick a prefix that minimises |log10(displayed)|. MPa → 1.
    expect(u.formatUnits()).toBe('MPa');
  });

  it('refuses non-Unit arguments via typed-function dispatch', () => {
    expect(() => invokeRuntime(toBest, 5)).toThrow();
  });

  it('1500 m → 1.5 km (reference doc example)', () => {
    const u = toBest(new Unit(1500, 'm')) as UnitInstance;
    expect(u.toString()).toBe('1.5 km');
  });
});

describe('Unit dimension checks in native norm and log (issue #1603)', () => {
  it('norm([3 m, 4 m]) returns 5 m', () => {
    const res = norm([new Unit(3, 'm'), new Unit(4, 'm')]) as UnitInstance;
    expect(res).toBeInstanceOf(Unit);
    expect(res.toNumeric('m')).toBeCloseTo(5, 12);
  });

  it('log(5 m) throws DimensionError naming log', () => {
    expect(() => log(new Unit(5, 'm'))).toThrow(DimensionError);
    expect(() => log(new Unit(5, 'm'))).toThrow(/Unit in function log must be dimensionless/);
    expect(() => evaluate('log(5 m)')).toThrow(DimensionError);
  });
});
