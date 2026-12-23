/**
 * BigNumber combinations keeps the mathjs per-step rounding, and a large coefficient
 * finishes in the time of that loop rather than rebuilding compatibility fields on every step.
 */
import { create, all, combinations, bignumber } from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';

const math = create(all);
const oracleMath = oracle.create(oracle.all);

function text(value: unknown): string {
  return String(value);
}

describe('BigNumber combinations', () => {
  it('matches mathjs for ordinary and large coefficients', () => {
    for (const [n, k] of [
      [10, 3],
      [200, 100],
      [5000, 2500],
      [200000, 100000],
    ] as const) {
      const actual = combinations(bignumber(n), bignumber(k));
      const expected = oracleMath.combinations(oracleMath.bignumber(n), oracleMath.bignumber(k));
      expect(text(actual), `C(${n}, ${k})`).toBe(text(expected));
      expect(text(math.combinations(math.bignumber(n), math.bignumber(k)))).toBe(text(expected));
    }
  });

  it('returns a large coefficient in the time of the decimal loop', () => {
    const started = performance.now();
    const actual = combinations(bignumber(2_000_000), bignumber(1_000_000));
    const elapsed = performance.now() - started;
    const expected = oracleMath.combinations(
      oracleMath.bignumber(2_000_000),
      oracleMath.bignumber(1_000_000)
    );
    expect(text(actual)).toBe(text(expected));
    // Rebuilding compatibility fields on every step took about 50 s on the audit host.
    // The native decimal loop took about 3 s. 30 s leaves room for a loaded CI runner.
    expect(elapsed).toBeLessThan(30_000);
  }, 60_000);
});
