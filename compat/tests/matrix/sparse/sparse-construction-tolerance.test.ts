import { requireMembers } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { sparse as nativeSparse } from '@danielsimonjr/mathts-functions';
import { SparseMatrix as NativeSparseMatrix } from '@danielsimonjr/mathts-matrix';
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
  expect(
    sparseSnapshots(requireMembers<SparseApi>(compat, 'SparseMatrix', 'sparse', 'matrix'), data)
  ).toEqual(
    sparseSnapshots(requireMembers<SparseApi>(mathjs, 'SparseMatrix', 'sparse', 'matrix'), data)
  );
  expect(
    sparseSnapshots(requireMembers<SparseApi>(shim, 'SparseMatrix', 'sparse', 'matrix'), data)
  ).toEqual(
    sparseSnapshots(requireMembers<SparseApi>(oracle, 'SparseMatrix', 'sparse', 'matrix'), data)
  );
  shim.config(strict);
  oracle.config(strict);
  expect(
    sparseSnapshots(requireMembers<SparseApi>(shim, 'SparseMatrix', 'sparse', 'matrix'), data)
  ).toEqual(
    sparseSnapshots(requireMembers<SparseApi>(oracle, 'SparseMatrix', 'sparse', 'matrix'), data)
  );
  expect(shim.matrix(data, 'dense').toArray()).toEqual(data);
  expect(nativeSparse(data).toArray()).toEqual(data);
});

it('keeps native CSR construction and leaves factory statics on the native class', () => {
  const native = new compat.SparseMatrix(1, 2, [4], [1], [0, 1]);
  const factory = NativeSparseMatrix.zeros(2, 1);
  const bridge = new compat.SparseMatrix([[0, 4]]);
  expect(native.toArray()).toEqual([[0, 4]]);
  expect(factory.toArray()).toEqual([[0], [0]]);
  expect(bridge.toArray()).toEqual([[0, 4]]);
  expect(native).toBeInstanceOf(compat.SparseMatrix);
  expect(bridge).toBeInstanceOf(compat.SparseMatrix);
  expect(Reflect.get(compat.SparseMatrix, 'zeros')).toBeUndefined();
  expect(Reflect.get(Reflect.get(mathjs, 'SparseMatrix'), 'zeros')).toBeUndefined();
});

it('accepts named SparseMatrix inputs for empty, dense, sparse and CSC construction', () => {
  const data = [
    [0, 2],
    [3, 0],
  ];
  const csc = { values: [3, 2], index: [1, 0], ptr: [0, 1, 2], size: [2, 2], datatype: 'number' };
  const oracle = requireMembers<{
    SparseMatrix: new (
      value?: unknown,
      datatype?: string
    ) => {
      size(): number[];
      datatype(): string | undefined;
      toArray(): unknown[];
    };
    DenseMatrix: new (data: number[][]) => unknown;
  }>(mathjs, 'SparseMatrix', 'DenseMatrix');
  const pairs = [
    [new compat.SparseMatrix(), new oracle.SparseMatrix()],
    [new compat.SparseMatrix(null, 'number'), new oracle.SparseMatrix(null, 'number')],
    [new compat.SparseMatrix(false), new oracle.SparseMatrix(false)],
    [
      new compat.SparseMatrix(new compat.DenseMatrix(data)),
      new oracle.SparseMatrix(new oracle.DenseMatrix(data)),
    ],
    [
      new compat.SparseMatrix(new compat.SparseMatrix(data)),
      new oracle.SparseMatrix(new oracle.SparseMatrix(data)),
    ],
    [new compat.SparseMatrix(csc), new oracle.SparseMatrix(csc)],
  ] as const;
  for (const [actual, expected] of pairs) {
    expect(actual).toBeInstanceOf(compat.SparseMatrix);
    expect(actual.size()).toEqual(expected.size());
    expect(actual.datatype()).toBe(expected.datatype());
    expect(actual.toArray()).toEqual(expected.toArray());
  }
});
