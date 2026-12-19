/**
 * A Unit formats a value of a second copy of core as it formats a value of its own copy (#1033).
 *
 * A second copy loads when a package manager fails to dedupe. `instanceof` fails across copies,
 * so a formatter that tests with `instanceof` prints a Fraction value as a decimal.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { isFraction } from '../../../src/types/fraction/fraction.js';
import { Fraction, Unit } from '../../../src/index.js';

type Core = typeof import('../../../dist/index.js');
let core2: Core;

beforeAll(async () => {
  // The built bundle has its own classes, so `dist` is a second copy of the `src` classes under
  // both bun test and vitest. The `test` task of turbo builds core first.
  core2 = await import('../../../dist/index.js');
});

describe('Unit format with a value of a second copy of core', () => {
  it('is a real second copy', () => {
    expect(core2.Fraction).not.toBe(Fraction);
  });

  it('prints a Fraction value as the ratio', () => {
    const own = new Unit(new Fraction(1, 8), 'S').toString();
    const value: unknown = new core2.Fraction(1, 8);
    if (!isFraction(value)) throw new TypeError('Expected a cross-copy Fraction');
    const foreign = new Unit(value, 'S').toString();
    expect(own).toBe('1/8 S');
    expect(foreign).toBe(own);
  });
});
