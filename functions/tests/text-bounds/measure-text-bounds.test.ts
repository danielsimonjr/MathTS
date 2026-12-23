/**
 * Feet-inches, rewrite, reduce, membership, and related text readers stay linear.
 */
import { describe, expect, it } from 'vitest';
import { parseFeetInches } from '../../src/support/measure-text.js';
import { rewrite } from '../../src/typed/algebra/rewrite.js';
import {
  reduce,
  normalForm,
  symbolicPartialDerivative,
} from '../../src/typed/algebra/utilities.js';
import { parseAssumptionStatement } from '../../src/typed/algebra/assumptions-store.js';
import { primesToDiff } from '../../src/cas/calculus-kernel/ex-text.js';
import { RSolveValue } from '../../src/cas/recurrences/difference-root-reduce.js';
import { factor } from '../../src/typed/algebra/polynomial-cas.js';

const BUDGET_MS = 750;

function elapsed(fn: () => void): number {
  const t0 = performance.now();
  try {
    fn();
  } catch {
    // A rejected input is an acceptable outcome; the call must still return promptly.
  }
  return performance.now() - t0;
}

describe('measure and rewrite text stays bounded', () => {
  it('keeps the documented feet-inches forms', () => {
    expect(parseFeetInches(`6' 4-1/2"`).toNumeric('in')).toBeCloseTo(76.5, 12);
    expect(parseFeetInches('4.5"').toNumeric('in')).toBeCloseTo(4.5, 12);
    expect(parseFeetInches(`6'`).toNumeric('in')).toBeCloseTo(72, 12);
    expect(() => parseFeetInches(' '.repeat(20) + 'x')).toThrow(RangeError);
  });

  it('keeps rewrite and membership results', () => {
    expect(rewrite('x^(1/2)', 'sqrt')).toBe('sqrt(x)');
    expect(rewrite('x^0.5', 'sqrt')).toBe('sqrt(x)');
    expect(parseAssumptionStatement('x in Reals')).toEqual([['x', 'Reals']]);
    expect(reduce('x^2 < 4')).toBe('-2 < x && x < 2');
  });

  it('rejects long measure and rewrite strings quickly', () => {
    const spaces = ' '.repeat(100_000);
    const letters = 'a'.repeat(100_000);
    const runs: Array<() => void> = [
      () => {
        parseFeetInches(spaces + 'x');
      },
      () => {
        parseFeetInches('1'.repeat(100_000) + 'x');
      },
      () => {
        rewrite(letters, 'sqrt');
      },
      () => {
        primesToDiff(letters, 'x');
      },
      () => {
        reduce('x' + spaces + 'y');
      },
      () => {
        parseAssumptionStatement('x' + spaces + 'y');
      },
      () => {
        normalForm(spaces);
      },
      () => {
        symbolicPartialDerivative(spaces, 'x');
      },
      () => {
        factor('x' + spaces + '- 1');
      },
      () => {
        RSolveValue(['a(n+1)==a(n)'], letters);
      },
    ];
    for (const run of runs) {
      expect(elapsed(run)).toBeLessThan(BUDGET_MS);
    }
  });
});
