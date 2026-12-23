/**
 * The compatibility Complex constructor reads a long digit string in linear time.
 */
import { describe, expect, it } from 'vitest';
import { Complex, all, create } from '../../src/index.js';

describe('compat Complex digit text', () => {
  it('reads ordinary complex strings', () => {
    const z = Complex('1+2i') as { re: number; im: number };
    expect([z.re, z.im]).toEqual([1, 2]);
    expect(() => Complex('1e')).toThrow(SyntaxError);
  });

  it('reads a long digit string quickly', () => {
    const text = '1'.repeat(100_000);
    const t0 = performance.now();
    const z = Complex(text) as { re: number; im: number };
    const ms = performance.now() - t0;
    expect(z.im).toBe(0);
    expect(ms).toBeLessThan(750);
  });

  it('reads the same string through the instance constructor', () => {
    const math = create(all);
    const text = '1'.repeat(50_000) + 'i';
    const t0 = performance.now();
    const z = math.Complex(text) as { re: number; im: number };
    const ms = performance.now() - t0;
    expect(z.re).toBe(0);
    expect(ms).toBeLessThan(750);
  });
});
