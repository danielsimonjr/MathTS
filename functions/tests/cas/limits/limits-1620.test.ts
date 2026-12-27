/**
 * Issue #1620: exact limits (rows 4, 11, 12, 40, 41, 42) against SymPy 1.14.0
 * (`../series/series-1620-ref.py`). The limit points of the oscillating sequences are known in
 * closed form.
 */
import { describe, expect, it } from 'vitest';
import {
  DiscreteLimit,
  DiscreteMaxLimit,
  DiscreteMinLimit,
  Limit,
  limit,
} from '../../../../cas/src/domain/index.js';
import { expectPair, pairOf } from '../exact-text.js';
import ref from '../series/series-1620-ref.json' with { type: 'json' };

const check = (text: string, want: number | string): void => {
  if (typeof want === 'string') expect(text).toBe(want);
  else expectPair(pairOf(text, { a: ref.a }), [want, 0], 1e-14, text);
};

describe('Limit and limit', () => {
  it.each(ref.limits)('$f at $at ($side)', ({ f, at, side, value }) => {
    const direction = side as 'both' | 'left' | 'right';
    const point = at.endsWith('Infinity') ? Number(at) : at;
    check(Limit(f, 'x', point, at.endsWith('Infinity') ? {} : { direction }), value);
    if (!f.includes('a/x')) {
      const p = pairOf(at === '-Infinity' ? '-1/0' : at === 'Infinity' ? '1/0' : at)[0];
      const got =
        side === 'both' || !Number.isFinite(p)
          ? limit(f, 'x', p)
          : limit(f, 'x', p, direction as 'left' | 'right');
      if (typeof value === 'string') {
        // The double pi/2 is not the pole of tan: the limit there is the finite value of tan.
        if (at !== 'pi/2') expect(got).toBe(Number(value));
      } else expect(Math.abs(got - value)).toBeLessThan(1e-12);
    }
  });

  it('no limit, and parameters', () => {
    expect(Limit('1/x', 'x', 0)).toBe('Indeterminate');
    expect(Limit('sin(1/x)', 'x', 0)).toBe('Indeterminate');
    expect(Limit('a*x', 'x', Infinity, { assumptions: 'a < 0' })).toBe('-Infinity');
    expect(Limit('a*x', 'x', Infinity, { assumptions: { a: 'positive' } })).toBe('Infinity');
    expect(() => Limit('a*x', 'x', Infinity)).toThrow(RangeError);
    expect(() => Limit('x', 'x', NaN)).toThrow();
    expect(() => Limit('x', '', 0)).toThrow(TypeError);
  });
});

describe('DiscreteLimit, DiscreteMaxLimit and DiscreteMinLimit', () => {
  it.each(ref.sequences)('$f', ({ f, value }) => {
    check(DiscreteLimit(f, 'n'), value);
    check(DiscreteMaxLimit(f, 'n'), value);
    check(DiscreteMinLimit(f, 'n'), value);
  });

  it.each([
    // sequence, upper and lower limit
    ['(-1)^n*(1 + 1/n)', 1, -1],
    ['sin(n) + 1/n', 1, -1],
    ['cos(pi*n/3)', 1, -1],
    ['cos(2*pi*n/3)', 1, -0.5],
    ['(-1)^n*n/(2*n + 1)', 0.5, -0.5],
    ['(-1)^n*n', 'Infinity', '-Infinity'],
    ['2 + (-1)^n/n', 2, 2],
  ] as const)('%s has the limit points %s and %s', (f, high, low) => {
    check(DiscreteMaxLimit(f, 'n'), high);
    check(DiscreteMinLimit(f, 'n'), low);
    check(DiscreteLimit(f, 'n'), high === low ? high : 'Indeterminate');
  });

  it('the index is an integer', () => {
    expect(DiscreteLimit('sin(pi*n)', 'n')).toBe('0');
    expect(DiscreteLimit('(-1)^(2*n)', 'n')).toBe('1');
    expect(() => DiscreteLimit('n', '')).toThrow(TypeError);
  });
});
