import { describe, expect, it } from 'vitest';
import * as cas from '@danielsimonjr/mathts-cas';
import * as functions from '@danielsimonjr/mathts-functions';

describe('CAS and Functions package entries', () => {
  it('shares the implementations and constructors across both public roots', () => {
    const mismatched = Object.entries(cas)
      .filter(([name, value]) => !Object.is(value, Reflect.get(functions, name)))
      .map(([name]) => name);
    expect(mismatched).toEqual([]);
    expect(cas.sym('x')).toBeInstanceOf(functions.SymExpr);
    expect(functions.symMatrix([['x']])).toBeInstanceOf(cas.SymbolicMatrix);
  });

  it('retains both symbolic and numeric hessian overloads', () => {
    expect(cas.hessian).toBe(functions.hessian);
    expect(cas.hessian('x^2*y', ['x', 'y'])).toEqual([
      ['2 * y', '2 * x'],
      ['2 * x', '0'],
    ]);
    const numeric = cas.hessian(([x, y]) => x * x * y, [1, 2]);
    expect(numeric[0][0]).toBeCloseTo(4, 6);
    expect(numeric[0][1]).toBeCloseTo(2, 6);
    expect(numeric[1][0]).toBeCloseTo(2, 6);
    expect(numeric[1][1]).toBeCloseTo(0, 6);
  });

  it('reflects assumptions, bounds and their removal in existing expressions', () => {
    const name = 'casPackageEnergy';
    const energy = functions.sym(name);
    try {
      cas.assume(name, 'positive');
      expect(energy.assumptions.has('positive')).toBe(true);
      expect(functions.getAssumptionBounds(name)?.min).toBe(0);
      functions.clearAssumptions(name);
      expect(cas.getAssumptions(name).size).toBe(0);
      expect(cas.getAssumptionBounds(name)).toBeUndefined();
    } finally {
      cas.clearAssumptions(name);
    }
  });

  it('uses the same display preferences and reset without changing exact values', () => {
    const previous = cas.sympref();
    try {
      const half = cas.sym('1/2');
      functions.sympref('FloatingPointOutput', true);
      expect(half.toString()).toContain('0.5');
      expect(half.expr).toBe('1/2');
      cas.sympref('default');
      expect(functions.sympref('FloatingPointOutput')).toBe(false);
      expect(half.toString()).toBe('1/2');
    } finally {
      cas.sympref(previous);
    }
  });
});
