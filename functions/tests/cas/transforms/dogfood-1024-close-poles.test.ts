/**
 * #1024 (fixer finding F6): two real poles closer than the numeric multiplicity test can separate
 * are never read as one double pole (`t`). The exact partial fractions of #1622 separate them.
 */
import { describe, it, expect } from 'vitest';
import { evaluate } from '../../../src/support/evaluate.js';
import { inverseLaplace } from '../../../../cas/src/domain/symbolic-core/symbolic.js';

describe('#1024 inverseLaplace: close distinct poles', () => {
  it.each(['1/((s-1e-7)*(s+1e-7))', '1/(s^2-1e-14)'])('%s has two exponentials', (expr) => {
    const text = inverseLaplace(expr, 's', 't');
    expect(text).toContain('exp(');
    // sinh(1e-7*t)/1e-7, far enough out that it differs from the double pole `t`.
    for (const t of [1e7, 3e7]) {
      expect((evaluate(text, { t }) as number) / (1e7 * Math.sinh(1e-7 * t))).toBeCloseTo(1, 12);
    }
  });

  it('true double poles keep their transform', () => {
    expect(inverseLaplace('1/(s+1)^2', 's', 't')).toBe('t*exp(-1*t)');
    expect(inverseLaplace('1/((s+1)^2*(s+2)^2)', 's', 't')).toBe(
      '2*exp(-2*t) + t*exp(-2*t) - 2*exp(-1*t) + t*exp(-1*t)'
    );
  });

  it('separated poles give two exponentials', () => {
    expect(inverseLaplace('1/(s^2-1)', 's', 't')).toBe('-0.5*exp(-1*t) + 0.5*exp(1*t)');
  });
});
