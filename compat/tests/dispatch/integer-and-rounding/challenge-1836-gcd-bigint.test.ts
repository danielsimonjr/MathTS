/**
 * Challenge #1836: `create(all).gcd` must match mathjs 15.3.0 on bigint pairs.
 * mathjs `gcd(12n, 8n)` is the number `4` (bigint coerced onto the number row).
 * This branch returns a Fraction `4/1`.
 */
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';

const math = create(all);

describe('challenge #1836 instance gcd bigint vs mathjs 15.3.0', () => {
  it('gcd(12n, 8n) is the number 4', () => {
    const result = math.gcd(12n, 8n);
    expect(typeof result).toBe('number');
    expect(result).toBe(4);
  });

  it('gcd(25n, 15n, -10n, 30n) is the number 5', () => {
    const result = math.gcd(25n, 15n, -10n, 30n);
    expect(typeof result).toBe('number');
    expect(result).toBe(5);
  });
});
