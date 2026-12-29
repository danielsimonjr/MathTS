import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import {
  add,
  multiply,
  matrix,
  bignumber,
  fraction,
  unaryPlus,
  runWithConfig,
} from '../../../../src/index.js';

type BinaryFn = (left: unknown, right: unknown) => unknown;
const operations: Record<'add' | 'multiply', BinaryFn> = { add, multiply };
const oracle = mathjs as Record<'add' | 'multiply', BinaryFn>;
type MatrixResult = { toArray(): unknown[] };
const oracleMatrix = mathjs.matrix as (input: unknown[][]) => mathjs.Matrix;

describe('numeric strings inside collections', () => {
  it.each(['add', 'multiply'] as const)('matches mathjs for %s on arrays', (name) => {
    const f = operations[name];
    const want = oracle[name];
    expect(f(['1', '2'], [3, 4])).toEqual(want(['1', '2'], [3, 4]));
    expect(f([3, 4], ['1', '2'])).toEqual(want([3, 4], ['1', '2']));
    expect(f(['1', '2'], 2)).toEqual(want(['1', '2'], 2));
    expect(f(2, ['1', '2'])).toEqual(want(2, ['1', '2']));
    expect(() => f(['no-number'], [1])).toThrow(/Cannot convert "no-number" to a number/);
    expect(f('2', 3)).toBe(want('2', 3));
  });

  it.each(['add', 'multiply'] as const)('matches mathjs for %s on boxed matrices', (name) => {
    const a = [
      ['1', '2'],
      ['3', '4'],
    ];
    const b = [
      [3, 4],
      [5, 6],
    ];
    const actual = operations[name](matrix(a), matrix(b)) as MatrixResult;
    const expected = oracle[name](oracleMatrix(a), oracleMatrix(b)) as MatrixResult;
    expect(actual.toArray()).toEqual(expected.toArray());
  });

  it('uses precision-preserving scalar conversions for BigNumber matrix entries', () => {
    const value = '1.1234567890123456789';
    const actualBig = bignumber('2.3');
    const expectedBig = mathjs.bignumber('2.3');
    for (const name of ['add', 'multiply'] as const) {
      const left = [[value]];
      const actual = operations[name](left, [[actualBig]]) as unknown[][];
      const expected = oracle[name](left, [[expectedBig]]) as unknown[][];
      expect(String(actual[0][0])).toBe(String(expected[0][0]));
    }
  });
});

it('converts decimal arithmetic strings under the active number configuration', () => {
  expect(add('2.3', '4')).toBe(6.3);
  expect(runWithConfig({ number: 'bigint' }, () => add('2', '4'))).toBe(6n);
  expect(runWithConfig({ number: 'bigint' }, () => add('2.3', '4'))).toBe(6.3);
  for (const type of ['BigNumber', 'Fraction'] as const) {
    const result = runWithConfig({ number: type }, () => multiply('1.00000000000000000001', '3'));
    expect(String(result)).toBe('3.00000000000000000003');
  }
  expect(() => add('', 1)).toThrow();
  expect(() => multiply('i', 2)).toThrow();
});

it('converts both numeric strings independently in variadic arithmetic', () => {
  runWithConfig({ number: 'bigint', numberFallback: 'BigNumber' }, () => {
    expect(add('0.4', '0x2', 1)).toEqual(bignumber('3.4'));
    expect(multiply('0.4', '0b10', 1)).toEqual(bignumber('0.8'));
  });
});

it('uses configured scalar types for unary plus of text and booleans', () => {
  const exact = '9007199254740993';
  expect(runWithConfig({ number: 'bigint' }, () => unaryPlus(exact))).toBe(9007199254740993n);
  expect(runWithConfig({ number: 'bigint' }, () => unaryPlus('2.25'))).toBe(2.25);
  expect(runWithConfig({ number: 'BigNumber' }, () => unaryPlus(exact))).toEqual(bignumber(exact));
  expect(runWithConfig({ number: 'Fraction' }, () => unaryPlus(true))).toEqual(fraction(1));
  expect(() => unaryPlus('bad')).toThrow();
});

it('uses the same configured text conversion inside vectors and matrix products', () => {
  const s = '1.00000000000000000001';
  for (const number of ['BigNumber', 'Fraction'] as const) {
    runWithConfig({ number }, () => {
      const sum = add([s], ['2']) as unknown[];
      expect(String(sum[0])).toBe('3.00000000000000000001');
      expect(String(multiply([s], ['2']))).toBe('2.00000000000000000002');
      const product = multiply(matrix([[s]]), matrix([['2']])) as { toArray(): unknown[][] };
      expect(String(product.toArray()[0][0])).toBe('2.00000000000000000002');
    });
  }
  expect(runWithConfig({ number: 'bigint' }, () => add(['9007199254740993'], ['1']))).toEqual([
    9007199254740994n,
  ]);
});
