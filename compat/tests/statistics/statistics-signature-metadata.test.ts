import { expect, it } from 'vitest';
import * as compat from '../../src/index.js';
import * as mathjs from 'mathjs';

const statistics = ['min', 'max', 'mean', 'median', 'prod', 'sum', 'std', 'variance'] as const;
type SignatureTable = Record<string, (...args: unknown[]) => unknown>;

function signatures(fn: unknown): SignatureTable {
  return Reflect.get(fn as object, 'signatures') as SignatureTable;
}

it('matches named statistics signature order and direct rest calls', () => {
  for (const name of statistics) {
    const actual = signatures(compat[name]);
    const expected = signatures(mathjs[name]);
    expect(Object.keys(actual)).toEqual(Object.keys(expected));
    expect(actual['...any']([6, 3, 2, 7])).toBe(expected['...any']([6, 3, 2, 7]));
  }
});

it('uses the scoped statistics signature tables for decimals and matrices', () => {
  const config = { number: 'BigNumber', precision: 48 } as const;
  const actual = compat.create(compat.all, config);
  const expected = mathjs.create(mathjs.all, config);
  const decimals = [2, 4, 6].map((n) => actual.bignumber(n));
  const expectedDecimals = [2, 4, 6].map((n) => expected.bignumber(n));
  const matrix = actual.matrix([decimals]);
  const expectedMatrix = expected.matrix([expectedDecimals]);

  for (const name of statistics) {
    const table = signatures(actual[name]);
    const reference = signatures(expected[name]);
    expect(Object.keys(table)).toEqual(Object.keys(reference));
    expect(String(table['...any'](decimals))).toBe(String(reference['...any'](expectedDecimals)));
    const matrixResult = table.Matrix(matrix);
    const expectedResult = reference.Matrix(expectedMatrix);
    expect(actual.typeOf(matrixResult)).toBe(expected.typeOf(expectedResult));
    expect(String(matrixResult)).toBe(String(expectedResult));
  }

  const quantile = signatures(actual.quantileSeq);
  const oracleQuantile = signatures(expected.quantileSeq);
  expect(Object.keys(quantile)).toEqual(Object.keys(oracleQuantile));
  expect(String(quantile['Matrix,BigNumber'](matrix, actual.bignumber('0.5')))).toBe(
    String(oracleQuantile['Matrix,BigNumber'](expectedMatrix, expected.bignumber('0.5')))
  );

  const across = quantile['Matrix,BigNumber,number'](matrix, actual.bignumber('0.5'), 1);
  const expectedAcross = oracleQuantile['Matrix,BigNumber,number'](
    expectedMatrix,
    expected.bignumber('0.5'),
    1
  );
  expect(actual.typeOf(across)).toBe(expected.typeOf(expectedAcross));
  expect(String(across)).toBe(String(expectedAcross));
});
