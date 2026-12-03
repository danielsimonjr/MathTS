import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sparse as nativeSparse } from '@danielsimonjr/mathts-functions';
import { expect, it } from 'vitest';

type Matrix = { toArray(): unknown[][]; density(): number };
type SparseApi = {
  SparseMatrix: new (data: number[][], datatype?: string) => Matrix;
  sparse(data: number[][], datatype?: string): Matrix;
  matrix(data: number[][], format: string, datatype?: string): Matrix;
};

function sparseSnapshots(api: SparseApi, data: number[][]) {
  return [
    new api.SparseMatrix(data),
    new api.SparseMatrix(data, 'number'),
    api.sparse(data),
    api.sparse(data, 'number'),
    api.matrix(data, 'sparse'),
    api.matrix(data, 'sparse', 'number'),
  ].map((matrix) => [matrix.density(), matrix.toArray()]);
}

it('uses the MathJS instance tolerance only for explicit sparse construction', () => {
  const data = [[6e-17, 1e-12, -0.05, 0.2]];
  const strict = { absTol: 0 };
  const loose = { absTol: 0.1 };
  const shim = compat.create(compat.all, loose);
  const oracle = mathjs.create(mathjs.all, loose);
  expect(sparseSnapshots(compat as unknown as SparseApi, data)).toEqual(
    sparseSnapshots(mathjs as unknown as SparseApi, data)
  );
  expect(sparseSnapshots(shim as unknown as SparseApi, data)).toEqual(
    sparseSnapshots(oracle as unknown as SparseApi, data)
  );
  shim.config(strict);
  oracle.config(strict);
  expect(sparseSnapshots(shim as unknown as SparseApi, data)).toEqual(
    sparseSnapshots(oracle as unknown as SparseApi, data)
  );
  expect(shim.matrix(data, 'dense').toArray()).toEqual(data);
  expect(nativeSparse(data).toArray()).toEqual(data);
});

it('retains native CSR construction and static factories on the named export', () => {
  const native = new compat.SparseMatrix(1, 2, [4], [1], [0, 1]);
  const factory = compat.SparseMatrix.zeros(2, 1);
  const bridge = new compat.SparseMatrix([[0, 4]]);
  expect(native.toArray()).toEqual([[0, 4]]);
  expect(factory.toArray()).toEqual([[0], [0]]);
  expect(bridge.toArray()).toEqual([[0, 4]]);
  for (const matrix of [native, factory, bridge])
    expect(matrix).toBeInstanceOf(compat.SparseMatrix);
});
