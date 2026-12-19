import { invokeRuntime } from '../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, fftshift, ifftshift, matrix, sparse } from '../../src/index.js';

it('round-trips native and boxed matrix spectra along both axes', () => {
  const a = [
    [1, 2, 3],
    [4, 5, 6],
  ];
  const dense = DenseMatrix.fromArray(a);
  for (const x of [dense, SparseMatrix.fromDense(dense), matrix(a), sparse(a)]) {
    const y = fftshift(x);
    expect(y.constructor).toBe(x.constructor);
    expect(y.toArray()).toEqual(fftshift(a));
    expect(ifftshift(y).toArray()).toEqual(a);
    const expr = invokeRuntime(evaluate, 'ifftshift(fftshift(x))', { x }) as DenseMatrix;
    expect(expr.constructor).toBe(x.constructor);
    expect(expr.toArray()).toEqual(a);
  }
});
it('reconstructs odd and even real signals through scoped expressions', () => {
  for (const x of [
    [1, 2, 3],
    [1, 2, 3, 4],
  ]) {
    const result = invokeRuntime(evaluate, 'irfft(rfft(x), n)', {
      x: matrix(x),
      n: x.length,
    }) as number[];
    expect(result).toHaveLength(x.length);
    x.forEach((v, i) => expect(result[i]).toBeCloseTo(v, 10));
  }
});
