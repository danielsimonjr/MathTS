import { describe, it, expect } from 'vitest';
import {
  exactReductions,
  registerExactReductions,
} from '../../src/arith-dispatch/exact-reductions.js';
import { exactReductions as activated } from '@danielsimonjr/mathts-arithmetic/internal';

describe('exactReductions', () => {
  it('names the caller before registration and returns the registered factories afterwards', () => {
    expect(() => exactReductions('sum')).toThrow(
      /^sum: the exact reductions are not registered; .*factories/
    );
    const reductions = activated('sum');
    registerExactReductions(reductions);
    expect(exactReductions('sum')).toBe(reductions);
  });
});
