import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function errorShape(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    const { message, data } = error as Error & { data?: unknown };
    return { constructor: (error as Error).constructor, message, data };
  }
  throw new Error('Expected the function to throw');
}

it.each(['bernoulli', 'composition'] as const)('matches %s typed errors', (name) => {
  const cases = [
    [],
    [undefined],
    [null],
    [{}],
    [Symbol('invalid')],
    ['bad'],
    [1, undefined],
    [1, null],
    [1, 2, 3],
  ];
  for (const args of cases) {
    const expected = errorShape(mathjs[name], args);
    expect(errorShape(compat[name], args)).toEqual(expected);
    expect(errorShape(compat.default[name], args)).toEqual(expected);
  }
});

it.each([
  'arg',
  'conj',
  're',
  'im',
  'freqz',
  'isPrime',
  'isNaN',
  'isInteger',
  'isNegative',
  'isPositive',
  'isZero',
] as const)('matches %s public diagnostics', (name) => {
  const cases = [[], [undefined], [null], [{}], [Symbol('invalid')], ['bad'], [null, null]];
  for (const args of cases) {
    const expected = errorShape(mathjs[name], args);
    expect(errorShape(compat[name], args)).toEqual(expected);
    expect(errorShape(compat.default[name], args)).toEqual(expected);
  }
});

it('matches count type diagnostics and boolean conversion', () => {
  for (const args of [[], [3], [null], [undefined], [{}], [Symbol('invalid')]]) {
    const expected = errorShape(mathjs.count, args);
    expect(errorShape(compat.count, args)).toEqual(expected);
    expect(errorShape(compat.default.count, args)).toEqual(expected);
  }
  for (const value of [true, false]) {
    const expected = Reflect.apply(mathjs.count, undefined, [value]);
    expect(Reflect.apply(compat.count, undefined, [value])).toBe(expected);
    expect(Reflect.apply(compat.default.count, undefined, [value])).toBe(expected);
  }
});

it.each(['bin', 'oct', 'hex'] as const)('matches %s radix diagnostics', (name) => {
  const oracle = mathjs as unknown as Pick<typeof compat, 'bin' | 'oct' | 'hex'>;
  const cases = [[], [null], [undefined], [{}], [Symbol('invalid')], ['bad'], [1, {}]];
  for (const args of cases) {
    const expected = errorShape(oracle[name], args);
    expect(errorShape(compat[name], args)).toEqual(expected);
    expect(errorShape(compat.default[name], args)).toEqual(expected);
  }
});

it.each(['apply', 'getMatrixDataType', 'kldivergence', 'splitUnit'] as const)(
  'matches %s collection diagnostics',
  (name) => {
    const cases = [[], [null], [undefined], [{}], [Symbol('invalid')], [null, null]];
    for (const args of cases) {
      const expected = errorShape(mathjs[name], args);
      expect(errorShape(compat[name], args)).toEqual(expected);
      expect(errorShape(compat.default[name], args)).toEqual(expected);
    }
  }
);

it.each(['column', 'row', 'combinations', 'combinationsWithRep'] as const)(
  'matches %s matrix and combinatorics diagnostics',
  (name) => {
    const cases = [[], [null], [undefined], [{}], [Symbol('invalid')], [null, null]];
    for (const args of cases) {
      const expected = errorShape(Reflect.get(mathjs, name), args);
      expect(errorShape(compat[name], args)).toEqual(expected);
      expect(errorShape(compat.default[name], args)).toEqual(expected);
    }
  }
);

it.each(['flatten', 'solveODE', 'lgamma', 'toBest', 'zeta', 'zpk2tf'] as const)(
  'matches %s solver and utility diagnostics',
  (name) => {
    const cases = [[], [null], [undefined], [{}], [Symbol('invalid')], [null, null]];
    for (const args of cases) {
      const expected = errorShape(Reflect.get(mathjs, name), args);
      expect(errorShape(compat[name], args)).toEqual(expected);
      expect(errorShape(compat.default[name], args)).toEqual(expected);
    }
  }
);

it('matches named quantileSeq diagnostics with the compatibility signatures', () => {
  const cases = [
    [],
    [null],
    [undefined],
    [{}],
    [Symbol('invalid')],
    [[]],
    [[], null],
    [[1, 2], 0.5, null],
  ];
  for (const args of cases) {
    const expected = errorShape(mathjs.quantileSeq, args);
    expect(errorShape(compat.quantileSeq, args)).toEqual(expected);
    expect(errorShape(compat.default.quantileSeq, args)).toEqual(expected);
  }
  expect(Reflect.apply(compat.quantileSeq, undefined, [new Float64Array([1, 2]), 0.5])).toBe(1.5);
});

it('exposes the MathJS isPrime signatures for scalar and collection calls', () => {
  type PrimeSignatures = {
    BigNumber(value: unknown): boolean;
    Matrix(value: unknown): { toJSON(): unknown };
  };
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const [candidate, reference, left, right] of [
    [compat.isPrime, mathjs.isPrime, compat, mathjs],
    [actual.isPrime, expected.isPrime, actual, expected],
  ] as const) {
    const signatures = Reflect.get(candidate, 'signatures') as PrimeSignatures;
    const oracleSignatures = Reflect.get(reference, 'signatures') as PrimeSignatures;
    expect(Object.keys(signatures)).toEqual(Object.keys(oracleSignatures));
    expect(signatures.BigNumber(left.bignumber(97))).toBe(
      oracleSignatures.BigNumber(right.bignumber(97))
    );
    expect(
      signatures
        .Matrix(
          left.matrix([
            [2, 4],
            [7, 9],
          ])
        )
        .toJSON()
    ).toEqual(
      oracleSignatures
        .Matrix(
          right.matrix([
            [2, 4],
            [7, 9],
          ])
        )
        .toJSON()
    );
    expect(errorShape(candidate, [left.fraction(3, 2)])).toEqual(
      errorShape(reference, [right.fraction(3, 2)])
    );
  }
});
