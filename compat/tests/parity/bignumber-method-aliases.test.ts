import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches Decimal method aliases on named and configured BigNumbers', () => {
  const config = { precision: 8 };
  const actualValues = [
    compat.bignumber('2.25'),
    compat.create(compat.all, config).bignumber('2.25'),
  ];
  const expectedValues = [
    oracle.bignumber('2.25'),
    oracle.create(oracle.all, config).bignumber('2.25'),
  ];
  const aliases = [
    ['absoluteValue', 'abs', []],
    ['comparedTo', 'cmp', [3]],
    ['dp', 'decimalPlaces', []],
    ['greaterThanOrEqualTo', 'gte', [2]],
    ['lessThanOrEqualTo', 'lte', [2]],
    ['negated', 'neg', []],
    ['squareRoot', 'sqrt', []],
    ['toPower', 'pow', [11]],
    ['truncated', 'trunc', []],
  ] as const;
  for (const [i, actual] of actualValues.entries()) {
    const expected = expectedValues[i];
    for (const [alias, canonical, args] of aliases) {
      const candidateMethod = Reflect.get(actual, alias);
      const referenceMethod = Reflect.get(expected, alias);
      expect(candidateMethod, alias).toBe(Reflect.get(actual, canonical));
      expect(referenceMethod, alias).toBe(Reflect.get(expected, canonical));
      expect(String(Reflect.apply(candidateMethod, actual, args)), alias).toBe(
        String(Reflect.apply(referenceMethod, expected, args))
      );
    }
  }
});

it.each([8, 32, 64])(
  'matches Decimal transcendental and rounding aliases at precision %d',
  (precision) => {
    const actual = compat.create(compat.all, { precision });
    const expected = oracle.create(oracle.all, { precision });
    const aliases = [
      ['cosine', 'cos', []],
      ['cubeRoot', 'cbrt', []],
      ['hyperbolicCosine', 'cosh', []],
      ['hyperbolicSine', 'sinh', []],
      ['hyperbolicTangent', 'tanh', []],
      ['inverseCosine', 'acos', []],
      ['inverseHyperbolicCosine', 'acosh', []],
      ['inverseHyperbolicSine', 'asinh', []],
      ['inverseHyperbolicTangent', 'atanh', []],
      ['inverseSine', 'asin', []],
      ['inverseTangent', 'atan', []],
      ['logarithm', 'log', []],
      ['naturalExponential', 'exp', []],
      ['naturalLogarithm', 'ln', []],
      ['sine', 'sin', []],
      ['tangent', 'tan', []],
      ['toDP', 'toDecimalPlaces', [2]],
      ['toSD', 'toSignificantDigits', [2]],
    ] as const;
    for (const input of ['-0', '0.125', '0.5', '1', '2', '3.75', 'Infinity', 'NaN']) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      for (const [alias, canonical, args] of aliases) {
        const candidateMethod = Reflect.get(candidate, alias);
        expect(candidateMethod, alias).toBe(Reflect.get(candidate, canonical));
        expect(String(Reflect.apply(candidateMethod, candidate, args)), alias).toBe(
          String(Reflect.apply(Reflect.get(reference, alias), reference, args))
        );
      }
    }
  }
);
