/**
 * Issue #1619 rows 27 and 28: `vpaintegral` and `vpasum`.
 *
 * Oracle: mpmath values of closed forms with 70 digits (`../calculus/calculus-1619-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import { vpaintegral, vpasum } from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';

/** The same digits up to one unit of the last place. */
function sameDigits(actual: string, expected: string, digits: number): void {
  const scaled = (t: string): bigint => {
    const [, sign, whole, frac = ''] = /^(-?)(\d+)(?:\.(\d+))?$/.exec(t) ?? [];
    return BigInt(sign + whole + frac.padEnd(digits + 5, '0').slice(0, digits + 5));
  };
  const lead = expected.replace(/^-?0?\.?0*/, '').replace('.', '').length;
  expect(lead).toBeLessThanOrEqual(digits);
  const point = /^-?(0?)(\d*)\.?(0*)/.exec(expected) ?? [];
  const decimals = digits - (point[1] ? -point[3].length : point[2].length);
  const gap = scaled(actual) - scaled(expected);
  const unit = 10n ** BigInt(digits + 5 - decimals);
  expect((gap < 0n ? -gap : gap) <= unit, `${actual} against ${expected}`).toBe(true);
}

describe('vpaintegral against mpmath', () => {
  it.each(ref.vpaintegral)('$f with $digits digits', ({ f, a, b, digits, value }) => {
    sameDigits(vpaintegral(f, 'x', a, b, { digits }), value, digits);
  });
  it('has 32 digits by default and a tolerance', () => {
    expect(vpaintegral('exp(-x^2)', 'x', '-Infinity', 'Infinity')).toBe(
      '1.7724538509055160272981674833411'
    );
    expect(vpaintegral('x', 'x', 0, 0)).toBe('0');
  });
  it('rejects wrong input', () => {
    expect(() => vpaintegral('a*x', 'x', 0, 1)).toThrow(RangeError);
    expect(() => vpaintegral('x', 'x', 0, 1, { digits: 0 })).toThrow(RangeError);
    expect(() => vpaintegral('x', 'x', 0, NaN)).toThrow(TypeError);
  });
});

describe('vpasum against mpmath', () => {
  it.each(ref.vpasum)('$f with $digits digits', ({ f, a, b, digits, value }) => {
    sameDigits(vpasum(f, 'k', a, b, { digits }), value, digits);
  });
  it('an empty sum is 0; a divergent sum and a fractional bound are rejected', () => {
    expect(vpasum('k', 'k', 3, 2)).toBe('0');
    expect(() => vpasum('1/k', 'k', 1, 'Infinity')).toThrow(RangeError);
    expect(() => vpasum('k', 'k', 0.5, 3)).toThrow(RangeError);
  });
});
