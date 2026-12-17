import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { compareText, equalText, evaluate, matrix } from '../../src/index.js';

const dense = DenseMatrix.fromArray([1, 2, 3]);
const sparse = SparseMatrix.fromDense(dense);

describe('native compareText result families (#2005)', () => {
  it.each([
    ['DenseMatrix', dense, DenseMatrix],
    ['SparseMatrix', sparse, SparseMatrix],
  ] as const)('keeps %s storage for direct numeric results', (_name, input, Result) => {
    const result = compareText(input, '2');
    expect(result).toBeInstanceOf(Result);
    expect((result as unknown as { toArray(): unknown }).toArray()).toEqual([[-1, 0, 1]]);
  });

  it('keeps boxed storage for mixed native/boxed direct calls', () => {
    const result = compareText(dense, matrix([2, 2, 2]));
    expect(result).toMatchObject({ size: expect.any(Function) });
    expect((result as { toArray(): unknown }).toArray()).toEqual([[-1, 0, 1]]);
  });

  it.each([
    ['DenseMatrix', dense, DenseMatrix],
    ['SparseMatrix', sparse, SparseMatrix],
  ] as const)('keeps %s storage through evaluate', (_name, input, Result) => {
    const result = evaluate('compareText(A, "2")', { A: input });
    expect(result).toBeInstanceOf(Result);
    expect((result as unknown as { toArray(): unknown }).toArray()).toEqual([[-1, 0, 1]]);
  });

  it('uses the first native matrix and keeps empty dimensions', () => {
    expect(compareText(dense, sparse)).toBeInstanceOf(DenseMatrix);
    expect(compareText(sparse, dense)).toBeInstanceOf(SparseMatrix);
    const result = compareText(DenseMatrix.zeros(0, 3), '2') as DenseMatrix;
    expect(result.shape).toEqual([0, 3]);
  });

  it('documents equalText as a boxed boolean exception', () => {
    const result = equalText(dense, '2') as { toArray(): unknown };
    expect(result).toMatchObject({ size: expect.any(Function) });
    expect(result.toArray()).toEqual([[false, true, false]]);
  });
});
