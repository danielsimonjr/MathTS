import { describe, it, expect } from 'vitest';
import { Complex } from '../../src/types/complex/complex.js';
import { Fraction } from '../../src/types/fraction/fraction.js';
import { BigNumber } from '../../src/types/bignumber/bignumber.js';
import { registerNativeTypes as initTypeBridge } from '../../src/typed-function/type-bridge.js';

describe('Typed Bridge', () => {
  it('should initialize without error', () => {
    expect(() => initTypeBridge()).not.toThrow();
  });

  it('native Complex passes mathjs duck-type check after bridge init', () => {
    initTypeBridge();
    const z = new Complex(1, 2);
    expect(typeof z === 'object' && (z as { isComplex?: boolean }).isComplex === true).toBe(true);
  });

  it('native Fraction passes mathjs duck-type check', () => {
    initTypeBridge();
    const f = new Fraction(1, 3);
    expect(typeof f === 'object' && (f as { isFraction?: boolean }).isFraction === true).toBe(true);
  });

  it('native BigNumber passes mathjs duck-type check', () => {
    initTypeBridge();
    const b = BigNumber.fromNumber(42);
    expect(typeof b === 'object' && (b as { isBigNumber?: boolean }).isBigNumber === true).toBe(
      true
    );
  });
});
