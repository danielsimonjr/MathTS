/** Targeted operand-position evidence for the #1873 crosswalk. */
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as native from '../src/index.js';

const sparse = (data: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(data));
const plain = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object' && 'toArray' in value) {
    return plain((value as { toArray(): unknown }).toArray());
  }
  return value;
};
const evaluate = (name: string, args: unknown[]): unknown => {
  const scope = Object.fromEntries(args.map((value, i) => [`v${i}`, value]));
  return native.evaluate(`${name}(${args.map((_, i) => `v${i}`).join(',')})`, scope);
};

describe('collection gap crosswalk operand positions (#1873)', () => {
  it('covers gcd collection operands two and three with matrix-package sparse values', () => {
    const input = sparse([
      [6, 12],
      [15, 0],
    ]);
    const secondExpected = [
      [6, 6],
      [3, 18],
    ];
    const thirdExpected = [
      [6, 6],
      [3, 6],
    ];
    expect(plain(native.gcd(18, input))).toEqual(secondExpected);
    expect(plain(evaluate('gcd', [18, input]))).toEqual(secondExpected);
    expect(plain(native.gcd(18, 12, input))).toEqual(thirdExpected);
    expect(plain(evaluate('gcd', [18, 12, input]))).toEqual(thirdExpected);
  });

  it('covers matrix-package sparse values in mixed corr and kron positions', () => {
    const column = sparse([[1], [2], [3]]);
    expect(native.corr([1, 2, 3], column)).toBeCloseTo(1, 14);
    expect(evaluate('corr', [[1, 2, 3], column])).toBeCloseTo(1, 14);

    const right = sparse([[3], [4]]);
    const expected = [
      [3, 6],
      [4, 8],
    ];
    // The runtime accepts this overload, which the factory declaration omits.
    expect(plain(Reflect.apply(native.kron, undefined, [[[1, 2]], right]))).toEqual(expected);
    expect(plain(evaluate('kron', [[[1, 2]], right]))).toEqual(expected);
  });
});
