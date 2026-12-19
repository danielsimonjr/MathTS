import { requireMembers } from '../helpers/runtime-surface.js';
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

it('matches chain arity and typed signatures on named and full-instance calls', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const [candidate, reference] of [
    [compat.chain, mathjs.chain],
    [actual.chain, expected.chain],
  ] as const) {
    const signatures = Reflect.get(candidate, 'signatures');
    const oracle = Reflect.get(reference, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(oracle));
    expect(signatures['']().done()).toBe(oracle['']().done());
    expect(signatures.any(5).add(2).done()).toBe(oracle.any(5).add(2).done());
    const value = candidate(5);
    const expectedValue = reference(5);
    expect(Object.getOwnPropertyDescriptors(value)).toEqual(
      Object.getOwnPropertyDescriptors(expectedValue)
    );
    expect(value.constructor).toBe(Object.getPrototypeOf(value).constructor);
    for (const property of ['type', 'isChain']) {
      expect(Object.getOwnPropertyDescriptor(Object.getPrototypeOf(value), property)).toEqual(
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(expectedValue), property)
      );
    }
    expect(errorShape(candidate, [1, 2])).toEqual(errorShape(reference, [1, 2]));
  }
});

it('matches unary collection diagnostics on named and full-instance calls', () => {
  const names = [
    'acos',
    'acosh',
    'acot',
    'acoth',
    'acsc',
    'acsch',
    'asec',
    'asech',
    'asin',
    'asinh',
    'atan',
    'atanh',
    'bernoulli',
    'bin',
    'cos',
    'cosh',
    'cot',
    'coth',
    'csc',
    'csch',
    'hex',
    'oct',
    'range',
    'sec',
    'sech',
    'sin',
    'sinh',
    'solveODE',
    'splitUnit',
    'tan',
    'tanh',
    'toBest',
    'zeta',
  ] as const;
  for (const [actual, oracle] of [
    [compat, mathjs],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    for (const name of names) {
      for (const [input, reference] of [
        [[], []],
        [actual.matrix([[1]]), oracle.matrix([[1]])],
        [actual.sparse([[1]]), oracle.sparse([[1]])],
      ]) {
        expect(errorShape(actual[name], [input]), name).toEqual(
          errorShape(Reflect.get(oracle, name), [reference])
        );
      }
    }
    expect(actual.cos(0)).toBe(oracle.cos(0));
    expect(errorShape(actual.cos, [null])).toEqual(errorShape(oracle.cos, [null]));
  }
});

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
  const oracle = requireMembers<Pick<typeof compat, 'bin' | 'oct' | 'hex'>>(
    mathjs,
    'bin',
    'oct',
    'hex'
  );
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

it.each(['bin', 'oct', 'hex'] as const)('exposes the %s BigNumber word-size signatures', (name) => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const [candidate, reference, left, right] of [
    [compat[name], Reflect.get(mathjs, name), compat, mathjs],
    [actual[name], Reflect.get(expected, name), actual, expected],
  ] as const) {
    const signatures = Reflect.get(candidate, 'signatures');
    const oracle = Reflect.get(reference, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(oracle));
    for (const size of [0, 8]) {
      expect(signatures['number,BigNumber'](-3, left.bignumber(size))).toBe(
        oracle['number,BigNumber'](-3, right.bignumber(size))
      );
      expect(signatures['BigNumber,BigNumber'](left.bignumber(-3), left.bignumber(size))).toBe(
        oracle['BigNumber,BigNumber'](right.bignumber(-3), right.bignumber(size))
      );
    }
    expect(signatures['number,BigNumber'](Infinity, left.bignumber(8))).toBe(
      oracle['number,BigNumber'](Infinity, right.bignumber(8))
    );
    expect(() => signatures['number,BigNumber'](3, left.bignumber(-1))).toThrow(
      'size must be in greater than 0'
    );
  }
});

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
  const full = compat.create(compat.all);
  const expectedSignatures = Object.keys(Reflect.get(mathjs.quantileSeq, 'signatures'));
  for (const quantileSeq of [compat.quantileSeq, compat.default.quantileSeq, full.quantileSeq]) {
    expect(Object.keys(Reflect.get(quantileSeq, 'signatures'))).toEqual(expectedSignatures);
    for (const input of [new Float64Array([1, 2]), new Float32Array([1, 2])]) {
      expect(Reflect.apply(quantileSeq, undefined, [input, 0.5])).toBe(1.5);
      expect(Array.from(input)).toEqual([1, 2]);
    }
  }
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
