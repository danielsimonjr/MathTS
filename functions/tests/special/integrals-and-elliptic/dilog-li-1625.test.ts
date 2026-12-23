/**
 * Issue #1625, rows 54 and 72: `dilog` and `Li`, and `logIntegral` at 0 and 1. The values come from
 * mpmath 1.3.0 (`dilog-li-1625-ref.py` writes `dilog-li-1625-ref.json`); SciPy's `spence` confirms the
 * convention `dilog(x) = Li2(1 - x)`.
 */
import { isComplex } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import { dilog, Li } from '../../../src/special/index.js';
import { logIntegral } from '../../../src/typed/special/lambert-integrals-airy.js';
import { wrongType } from '../../cas/exact-text.js';
import ref from './dilog-li-1625-ref.json' with { type: 'json' };

const expectClose = (got: number, want: number, tolerance: number): void => {
  expect(Math.abs(got - want)).toBeLessThanOrEqual(tolerance * Math.max(Math.abs(want), 1e-300));
};

describe('dilog', () => {
  it.each(ref.dilog)('at $x', (r) => {
    expectClose(dilog(r.x) as number, r.value, 1e-14);
  });
  it.each(ref.cut)('below 0, at $x', (r) => {
    const v = dilog(r.x);
    expect(isComplex(v)).toBe(true);
    if (!isComplex(v)) return;
    expectClose(v.re, r.re, 1e-14);
    expectClose(v.im, r.im, 1e-14);
  });
  it('at NaN and infinity, and for a wrong type', () => {
    expect(dilog(NaN)).toBeNaN();
    expect(dilog(Infinity)).toBe(-Infinity);
    expect(() => dilog(wrongType<number>('1'))).toThrow(TypeError);
  });
});

describe('Li', () => {
  it.each(ref.Li)('at $x', (r) => {
    expectClose(Li(r.x), r.value, r.x === 2 ? 0 : 2e-14);
  });
  it('at the pole, outside the domain and for a wrong type', () => {
    expect(Li(1)).toBe(-Infinity);
    expect(Li(-1)).toBeNaN();
    expect(Li(NaN)).toBeNaN();
    expect(Li(Infinity)).toBe(Infinity);
    expect(() => Li(wrongType<number>('1'))).toThrow(TypeError);
  });
  it('logIntegral has its limits at 0 and 1', () => {
    // mpmath: li(0) = 0 and li(1) = -inf. Both were NaN before.
    expect(logIntegral(0)).toBe(0);
    expect(logIntegral(1)).toBe(-Infinity);
  });
});
