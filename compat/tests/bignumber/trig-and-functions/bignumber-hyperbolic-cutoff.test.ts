import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import { bignumber } from '../../../src/index.js';
import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { BigNumber } from '../../../src/bignumber/bignumber.js';
import {
  createCompatBigNumberTrigWrap,
  DECIMAL_HYPERBOLIC_LIMIT,
} from '../../../src/bignumber/compat-bignumber-trig.js';

describe('hyperbolic BigNumber cutoff', () => {
  const route = createCompatBigNumberTrigWrap(
    () => ({ precision: 16 }),
    () => BigNumber
  )(() => 'native', {
    owner: 'operand',
    nativeAbove: DECIMAL_HYPERBOLIC_LIMIT,
    run: (_x, Decimal) => new Decimal(0),
  });

  it.each([
    '-100000.0000000000000000000000001',
    '-100000',
    '-99999.999999999999999999999999',
    '99999.999999999999999999999999',
    '100000',
    '100000.0000000000000000000000001',
    '-0',
    'NaN',
    'Infinity',
    '-Infinity',
    '1e400',
    '-1e400',
    '1e-400',
    '1e9000000000000000',
    '1e9000000000000001',
  ])('compares %s at its full precision', (text) => {
    const reference = oracle.bignumber(text).abs();
    const above = reference.isFinite() && reference.gt(DECIMAL_HYPERBOLIC_LIMIT);
    expect(String(route(new BigNumber(text)))).toBe(above ? 'native' : '0');
    expect(String(route(oracle.bignumber(text)))).toBe(above ? 'native' : '0');
  });

  it('compares an already native magnitude without formatting the input', () => {
    const value = new NativeBigNumber('1e400');
    Object.defineProperty(value, 'toString', {
      value: () => {
        throw new Error('formatted');
      },
    });
    expect(route(value)).toBe('native');
  });

  it('compares the displayed magnitude of an edited decimal coefficient', () => {
    const value = bignumber(1);
    const reference = oracle.bignumber(1);
    Reflect.set(reference, 'e', 6);
    Reflect.set(value, 'e', 6);
    expect(value.toString()).toBe(reference.toString());
    expect(route(value)).toBe('native');
  });
});
