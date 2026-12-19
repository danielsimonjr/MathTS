import { invoke } from '../../../arithmetic/runtime-dispatch.js';
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, flatten, fraction, sparse } from '../../../../src/index.js';

describe('flatten sparse matrices', () => {
  it('returns a dense rank-one matrix in row-major order including implicit zeros', () => {
    // NumPy flatten and SciPy CSR toarray().ravel() agree on this reference.
    const expected = [0, 2, 0, 3, 0, 4];
    const boxed = sparse([
      [0, 2, 0],
      [3, 0, 4],
    ]);
    const native = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [0, 2, 0],
        [3, 0, 4],
      ])
    );
    for (const input of [boxed, native]) {
      const result = flatten(input) as { toArray(): unknown; size(): number[]; storage(): string };
      expect(result.storage()).toBe('dense');
      expect(result.size()).toEqual([6]);
      expect(result.toArray()).toEqual(expected);
      expect((invoke(evaluate, 'flatten(x)', { x: input }) as typeof result).toArray()).toEqual(
        expected
      );
      expect(input.toArray()).toEqual([
        [0, 2, 0],
        [3, 0, 4],
      ]);
    }
  });

  it('returns an empty rank-one matrix for an empty sparse matrix', () => {
    const result = flatten(sparse([])) as { toArray(): unknown; size(): number[] };
    expect(result.toArray()).toEqual([]);
    expect(result.size()).toEqual([0]);
  });

  it('keeps exact Fraction values and the declared datatype', () => {
    const input = sparse([[fraction(0), fraction(2, 3)]], 'Fraction');
    const result = flatten(input) as {
      toArray(): unknown[];
      datatype(): string;
    };
    expect(result.datatype()).toBe('Fraction');
    expect(result.toArray().map(String)).toEqual(['0', '0.(6)']);
  });
});
