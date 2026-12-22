import { describe, it, expect } from 'vitest';
import {
  DenseMatrix,
  SparseMatrix,
  isSparseMatrix,
  CsrMatrix,
  CscMatrix,
  CooMatrix,
  DokMatrix,
  LilMatrix,
  DiaMatrix,
  BsrMatrix,
  tocsr,
  tocsc,
  tocoo,
  todok,
  tolil,
  todia,
  tobsr,
  issparse,
  isspmatrix,
} from '../../../src/index.js';
import ref from '../../operations/sparse-linalg/sparse-1706-scipy-ref.json';

function expectMatrixClose(actual: number[][], expected: number[][], tol = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      expect(Math.abs(actual[i][j] - expected[i][j])).toBeLessThanOrEqual(tol);
    }
  }
}

function expectVecClose(actual: number[], expected: number[], tol = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(Math.abs(actual[i] - expected[i])).toBeLessThanOrEqual(tol);
  }
}

describe('Sparse storage formats & conversions (#1706 / MATRIX-1)', () => {
  const { formats } = ref;

  it('matches SciPy 1.18.1 CSR and CSC internal arrays, matvec, and rmatvec', () => {
    const csr = CsrMatrix.fromArray(formats.A_rect);
    expect(csr.format).toBe('csr');
    expect(csr.shape).toEqual([3, 4]);
    expect(csr.nnz).toBe(6);
    expect(isSparseMatrix(csr)).toBe(true);
    expect(csr instanceof SparseMatrix).toBe(true);
    expect(Array.from(csr.data)).toEqual(formats.csr_data);
    expect(Array.from(csr.indices)).toEqual(formats.csr_indices);
    expect(Array.from(csr.indptr)).toEqual(formats.csr_indptr);
    expectVecClose(csr.matvec(formats.x4), formats.matvec);
    expectVecClose(csr.rmatvec(formats.y3), formats.rmatvec);

    const csc = csr.tocsc();
    expect(csc instanceof CscMatrix).toBe(true);
    expect(csc.format).toBe('csc');
    expect(csc.shape).toEqual([3, 4]);
    expect(Array.from(csc.data)).toEqual(formats.csc_data);
    expect(Array.from(csc.indices)).toEqual(formats.csc_indices);
    expect(Array.from(csc.indptr)).toEqual(formats.csc_indptr);
    expectVecClose(csc.matvec(formats.x4), formats.matvec);
    expectVecClose(csc.rmatvec(formats.y3), formats.rmatvec);
    expect(csc.get(1, 3)).toBe(4);
    expect(csc.get(0, 0)).toBe(0);
  });

  it('round-trips losslessly across all 7 sparse formats and SparseMatrix conversion methods', () => {
    const base = SparseMatrix.fromDense(DenseMatrix.fromArray(formats.A_rect));
    // Non-breaking SparseMatrix instance methods
    expect(base.toCSC().format).toBe('csc');
    expect(base.toCOO().format).toBe('coo');
    expect(base.toDOK().format).toBe('dok');
    expect(base.toLIL().format).toBe('lil');
    expect(base.toDIA().format).toBe('dia');
    expect(base.toBSR().format).toBe('bsr');
    // JSON layout unchanged (mathjs CSC compat)
    const json = base.toJSON();
    expect(json.size).toEqual([3, 4]);
    expect(SparseMatrix.fromJSON(json).toArray()).toEqual(formats.A_rect);

    const all = [
      tocsr(base),
      tocsc(base),
      tocoo(base),
      todok(base),
      tolil(base),
      todia(base),
      tobsr(base),
    ];

    for (const m of all) {
      expect(issparse(m)).toBe(true);
      expect(isspmatrix(m)).toBe(true);
      expectMatrixClose(m.toarray(), formats.A_rect);
      expectVecClose(m.matvec(formats.x4), formats.matvec);
      expectVecClose(m.rmatvec(formats.y3), formats.rmatvec);
      expectMatrixClose(m.tocsr().toArray(), formats.A_rect);
      expectMatrixClose(m.tocsc().toArray(), formats.A_rect);
      expectMatrixClose(m.tocoo().toArray(), formats.A_rect);
      expectMatrixClose(m.todok().toArray(), formats.A_rect);
      expectMatrixClose(m.tolil().toArray(), formats.A_rect);
      expectMatrixClose(m.todia().toArray(), formats.A_rect);
      expectMatrixClose(m.tobsr().toArray(), formats.A_rect);
      expectMatrixClose(m.transpose().toArray(), base.transpose().toArray());
    }
  });

  it('CooMatrix preserves duplicate triplets until sumDuplicates or CSR/CSC conversion', () => {
    const coo = new CooMatrix(3, 3, [0, 0, 0, 2], [1, 1, 1, 0], [1.5, 2.0, -0.5, 3.0]);
    expect(coo.nnz).toBe(4);
    expect(coo.get(0, 1)).toBe(3.0);
    expectMatrixClose(coo.toArray(), formats.coo_dup_dense);
    expectMatrixClose(coo.tocsr().toArray(), formats.coo_dup_dense);
    const summed = coo.sumDuplicates();
    expect(summed.nnz).toBe(2);
    expectMatrixClose(summed.toArray(), formats.coo_dup_dense);

    const withZero = new CooMatrix(2, 2, [0, 1], [0, 1], [0, 5]);
    expect(withZero.eliminateZeros().nnz).toBe(1);
  });

  it('DokMatrix and LilMatrix support O(1)/row incremental mutations and zero deletion', () => {
    const dok = new DokMatrix(3, 4);
    dok.set(0, 1, 2.5).set(1, 3, 4.0).set(2, 2, 5.0);
    expect(dok.nnz).toBe(3);
    expect(dok.has(0, 1)).toBe(true);
    expect(dok.get(0, 1)).toBe(2.5);
    dok.set(0, 1, 0);
    expect(dok.has(0, 1)).toBe(false);
    expect(dok.nnz).toBe(2);
    expect(dok.delete(1, 3)).toBe(true);
    expect(dok.delete(1, 3)).toBe(false);
    expect(dok.nnz).toBe(1);

    const lil = new LilMatrix(3, 4);
    lil.set(1, 3, 4).set(1, 0, 3).set(0, 1, 2.5);
    expect(lil.rowCols[1]).toEqual([0, 3]);
    expect(lil.rowData[1]).toEqual([3, 4]);
    expect(lil.getRowView(1).toArray()).toEqual([[3, 0, 0, 4]]);
    lil.set(1, 0, 0);
    expect(lil.rowCols[1]).toEqual([3]);
    expect(lil.nnz).toBe(2);
  });

  it('DiaMatrix matches SciPy 1.18.1 column-aligned convention for tall and wide shapes', () => {
    const data = [
      [1, 2, 3, 4, 5],
      [10, 20, 30, 40, 50],
    ];
    const tall = new DiaMatrix(5, 3, data, [0, -1]);
    expectMatrixClose(tall.toArray(), formats.dia_tall);
    expect(tall.get(1, 0)).toBe(10);
    expect(tall.get(4, 2)).toBe(0);

    const wide = new DiaMatrix(3, 5, data, [0, 2]);
    expectMatrixClose(wide.toArray(), formats.dia_wide);
    expect(wide.get(0, 2)).toBe(30);
    expect(wide.get(2, 4)).toBe(50);
  });

  it('BsrMatrix matches SciPy 1.18.1 2x2 block structure, matvec, rmatvec, and re-blocking', () => {
    const bsr = tobsr(formats.bsr_dense, [2, 2]);
    expect(bsr.blocksize).toEqual([2, 2]);
    expect(Array.from(bsr.indptr)).toEqual(formats.bsr_indptr);
    expect(Array.from(bsr.indices)).toEqual(formats.bsr_indices);
    expect(bsr.numBlocks).toBe(2);
    expect(bsr.blocks).toEqual([
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 8],
      ],
    ]);
    expectMatrixClose(bsr.toArray(), formats.bsr_dense);
    expectVecClose(bsr.matvec(formats.x4), formats.bsr_matvec);
    expectVecClose(bsr.rmatvec(formats.x4), formats.bsr_rmatvec);

    // Construct directly from 3D block array
    const fromBlocks = new BsrMatrix(4, 4, [2, 2], bsr.blocks, [0, 1], [0, 1, 2]);
    expectMatrixClose(fromBlocks.toArray(), formats.bsr_dense);
  });

  it('handles edge cases: empty shapes, zero nnz, NaN/Inf, issparse negatives, and invalid inputs', () => {
    expect(issparse(DenseMatrix.zeros(2, 2))).toBe(false);
    expect(issparse([[1, 2]])).toBe(false);
    expect(issparse(null)).toBe(false);
    expect(issparse(42)).toBe(false);
    expect(isspmatrix({})).toBe(false);

    const empty = SparseMatrix.zeros(0, 0);
    expect(tocsr(empty).shape).toEqual([0, 0]);
    expect(tocsc(empty).shape).toEqual([0, 0]);
    expect(tocoo(empty).shape).toEqual([0, 0]);
    expect(todok(empty).shape).toEqual([0, 0]);
    expect(tolil(empty).shape).toEqual([0, 0]);
    expect(todia(empty).shape).toEqual([0, 0]);
    expect(tobsr(empty).shape).toEqual([0, 0]);

    const nanInf = CsrMatrix.fromArray([
      [NaN, Infinity],
      [-Infinity, 0],
    ]);
    expect(Number.isNaN(nanInf.tocsc().get(0, 0))).toBe(true);
    expect(nanInf.tocoo().get(0, 1)).toBe(Infinity);
    expect(nanInf.todok().get(1, 0)).toBe(-Infinity);

    // Invalid types and bounds throw clear TypeError / RangeError
    expect(() => Reflect.apply(tocsr, undefined, ['not-a-matrix'])).toThrow(TypeError);
    expect(() => new CooMatrix(2, 2, [0], [3], [1])).toThrow(RangeError);
    expect(
      () =>
        new DiaMatrix(
          3,
          3,
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
          [0, 0]
        )
    ).toThrow(RangeError);
    expect(() => tobsr(formats.A_rect, [2, 2])).toThrow(RangeError);
  });
});
