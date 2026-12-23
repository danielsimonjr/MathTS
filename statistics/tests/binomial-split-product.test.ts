/**
 * The exact binomial uses the split range product. The value must match the stepwise
 * loop, and a large coefficient must finish well inside the time that loop needs.
 */
import { describe, expect, it } from 'vitest';
import { combinations, multinomial } from '../src/index.js';
import { binomialBigInt } from '../src/counting/bigint-binomial.js';

/** The previous stepwise loop: each partial result is a binomial coefficient. */
function binomialLinear(n: bigint, k: bigint): bigint {
  if (k < 0n || k > n) return 0n;
  const steps = k < n - k ? k : n - k;
  let c = 1n;
  for (let i = 1n; i <= steps; i++) {
    c = (c * (n - steps + i)) / i;
  }
  return c;
}

describe('exact binomial split product', () => {
  it('matches the stepwise loop for small and medium coefficients', () => {
    for (let n = 0n; n <= 60n; n++) {
      for (let k = -1n; k <= n + 1n; k++) {
        expect(binomialBigInt(n, k), `C(${n}, ${k})`).toBe(binomialLinear(n, k));
      }
    }
    for (const [n, k] of [
      [1000n, 1n],
      [1000n, 499n],
      [8000n, 3000n],
      [100000n, 7n],
    ] as const) {
      expect(binomialBigInt(n, k), `C(${n}, ${k})`).toBe(binomialLinear(n, k));
    }
  });

  it('satisfies Pascal at a large index and matches the public counting functions', () => {
    const n = 2_000_000n;
    const k = 1_000_000n;
    const started = performance.now();
    const value = binomialBigInt(n, k);
    const elapsed = performance.now() - started;
    expect(value).toBe(binomialBigInt(n - 1n, k) + binomialBigInt(n - 1n, k - 1n));
    expect(combinations(n, k)).toBe(value);
    expect(multinomial([k, k])).toBe(value);
    // The stepwise loop took about four minutes for this coefficient on the audit host.
    // The split product took about two seconds. 30 s leaves room for a loaded CI runner.
    expect(elapsed).toBeLessThan(30_000);
  }, 60_000);
});
