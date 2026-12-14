import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

describe('exact Fraction-valued Unit roots (#1851)', () => {
  it.each(['named', 'instance'] as const)('matches MathJS through the %s API', (surface) => {
    const expected =
      surface === 'named' ? oracle : oracle.create(oracle.all, { number: 'Fraction' });
    const actual = surface === 'named' ? compat : compat.create(compat.all, { number: 'Fraction' });
    for (const [n, d] of [
      [0, 1],
      [1, 4],
      [2, 1],
      [-4, 1],
    ]) {
      const result = actual.sqrt(actual.unit(actual.fraction(n, d), 'm^2'));
      const reference = expected.sqrt(expected.unit(expected.fraction(n, d), 'm^2'));
      expect(actual.format(result)).toBe(expected.format(reference));
    }
    const scalar = actual.sqrt(actual.unit(actual.fraction(1, 4)));
    const expectedScalar = expected.sqrt(expected.unit(expected.fraction(1, 4)));
    expect(actual.typeOf(scalar)).toBe(expected.typeOf(expectedScalar));
    expect(actual.format(scalar)).toBe(expected.format(expectedScalar));
  });

  it('keeps the Fraction-mode standard deviation exact', () => {
    const expected = oracle.create(oracle.all, { number: 'Fraction' });
    const actual = compat.create(compat.all, { number: 'Fraction' });
    const inputs = ['5 mm', '10 mm', '15 mm'];
    expect(
      actual.format(Reflect.apply(actual.std, actual, [inputs.map((input) => actual.unit(input))]))
    ).toBe(
      expected.format(
        Reflect.apply(expected.std, expected, [inputs.map((input) => expected.unit(input))])
      )
    );
  });
});
