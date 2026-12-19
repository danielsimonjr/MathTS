import { runtimeFunctions } from '../runtime-dispatch.js';
/**
 * #1872 item 4: a Fraction argument of a real transcendental function takes the number row (the
 * value of exp, log, sin, … at a rational is irrational in general). Before, typed dispatch chose
 * the Fraction→Complex conversion: `exp(fraction(0))` was the Complex 1.
 */
import { describe, expect, it } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import * as F from '../../../src/index.js';

const fns = runtimeFunctions(F);
const NAMES = [
  'exp',
  'expm1',
  'log',
  'log10',
  'log1p',
  'log2',
  'sinh',
  'cosh',
  'tanh',
  'cbrt',
  'sin',
  'cos',
  'tan',
  'cot',
  'csc',
  'sec',
  'asin',
  'acos',
  'atan',
  'acot',
  'asec',
  'acsc',
  'asinh',
  'acosh',
  'atanh',
];

describe('a Fraction takes the number row', () => {
  it('exp(fraction(0)) is the number 1', () => {
    expect(F.exp(new Fraction(0n))).toBe(1);
  });

  it.each(NAMES)('%s(f) equals %s of the number of f', (name) => {
    for (const f of [
      new Fraction(1n, 3n),
      new Fraction(5n),
      new Fraction(-2n),
      new Fraction(7n, 4n),
    ]) {
      const got = fns[name](f);
      const want = fns[name](f.valueOf());
      // The number row decides, including its Complex result outside the real domain
      // (log(-2), asin(5)).
      expect(got).toEqual(want);
    }
  });
});
