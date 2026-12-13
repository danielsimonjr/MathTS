import { describe, it, expect } from 'vitest';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { create, all } from '../../../src/index.js';

/**
 * mathjs 15.3.0 `BigNumber.precision` on a per-instance class:
 * the setter updates that class's Decimal precision (getter becomes the new
 * value) without writing `config().precision`, and it does not retarget the
 * sibling instance or the module-level native BigNumber config.
 *
 * Repro (mathjs 15.3.0):
 *   const A = math.create({ number: 'BigNumber', precision: 20 });
 *   A.BigNumber.precision = 8;
 *   A.BigNumber.precision === 8
 *   A.config().precision === 20
 *   A.cos(A.bignumber('1.234567890123456789')).toString() === '0.32992907'
 */
describe('challenge #1830: instance BigNumber.precision setter vs mathjs 15.3.0', () => {
  it('setter updates the getter and rounding without mutating config().precision', () => {
    const A = create(all, { number: 'BigNumber', precision: 20 });
    const Ctor = A.BigNumber as { precision: number };
    expect(Ctor.precision).toBe(20);
    Ctor.precision = 8;
    expect(Ctor.precision).toBe(8);
    expect(A.config().precision).toBe(20);
    const cosVal = A.cos(A.bignumber('1.234567890123456789'));
    expect(String(cosVal)).toBe('0.32992907');
  });

  it('setter does not leak into a sibling instance or NativeBigNumber.config', () => {
    const saved = NativeBigNumber.config();
    try {
      NativeBigNumber.config({ precision: 64 });
      const A = create(all, { number: 'BigNumber', precision: 20 });
      const B = create(all, { number: 'BigNumber', precision: 64 });
      (A.BigNumber as { precision: number }).precision = 8;
      expect((B.BigNumber as { precision: number }).precision).toBe(64);
      expect(B.config().precision).toBe(64);
      expect(NativeBigNumber.config().precision).toBe(64);
      const third = new NativeBigNumber(1).div(3);
      expect(third.toString()).toBe(
        '0.3333333333333333333333333333333333333333333333333333333333333333'
      );
    } finally {
      NativeBigNumber.config(saved);
    }
  });

  it('config() precision change updates the class precision after a setter override', () => {
    const A = create(all, { number: 'BigNumber', precision: 20 });
    const Ctor = A.BigNumber as { precision: number };
    Ctor.precision = 8;
    A.config({ precision: 12 });
    expect(Ctor.precision).toBe(12);
    expect(A.config().precision).toBe(12);
  });
});
