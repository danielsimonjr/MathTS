import { describe, expect, it } from 'bun:test';
import { DenseMatrix } from '../../../src/types/DenseMatrix.js';
import { SparseMatrix } from '../../../src/types/SparseMatrix.js';
import { lu, luSolve } from '../../../src/operations/triangular/lu.js';
import { spsolve } from '../../../src/operations/sparse-linalg/sparse-direct.js';
import {
  parseMatrixMarketHeader,
  readMatrixMarket,
  readMatrixMarketStream,
  writeMatrixMarket,
  writeMatrixMarketStream,
  type ComplexMatrixMarketData,
} from '../../../src/operations/sparse-linalg/matrix-market.js';

function expectClose(actual: number, expected: number, tol = 1e-12): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);
}

function denseValues(m: SparseMatrix | DenseMatrix): number[][] {
  return m instanceof DenseMatrix ? m.toArray() : m.toDense().toArray();
}

function expectMatrixClose(
  actual: SparseMatrix | DenseMatrix,
  expected: number[][],
  tol = 1e-12
): void {
  expect(actual.rows).toBe(expected.length);
  const cols = expected.length === 0 ? 0 : expected[0]!.length;
  expect(actual.cols).toBe(cols);
  const arr = denseValues(actual);
  for (let i = 0; i < expected.length; i++) {
    for (let j = 0; j < cols; j++) {
      expectClose(arr[i]![j]!, expected[i]![j]!, tol);
    }
  }
}

async function* chunkString(text: string, chunkSize: number): AsyncGenerator<string> {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
  }
}

async function* chunkBytes(text: string, chunkSize: number): AsyncGenerator<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  for (let i = 0; i < bytes.length; i += chunkSize) {
    yield bytes.slice(i, i + chunkSize);
  }
}

function readableStreamFromString(text: string, chunkSize: number): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.slice(offset, offset + chunkSize));
      offset += chunkSize;
    },
  });
}

describe('Matrix Market I/O', () => {
  describe('parseMatrixMarketHeader', () => {
    it('parses valid headers case-insensitively', () => {
      const h = parseMatrixMarketHeader('%%MatrixMarket MATRIX Coordinate Real Symmetric');
      expect(h).toEqual({
        object: 'matrix',
        format: 'coordinate',
        field: 'real',
        symmetry: 'symmetric',
      });
    });

    it('rejects malformed headers and invalid combinations', () => {
      expect(() => parseMatrixMarketHeader('not a header')).toThrow();
      expect(() =>
        parseMatrixMarketHeader('%%MatrixMarket matrix array pattern general')
      ).toThrow();
      expect(() =>
        parseMatrixMarketHeader('%%MatrixMarket matrix coordinate real hermitian')
      ).toThrow();
      expect(() =>
        parseMatrixMarketHeader('%%MatrixMarket matrix coordinate pattern skew-symmetric')
      ).toThrow();
    });
  });

  describe('coordinate format', () => {
    it('reads and writes real general sparse matrix with comments and blank lines', () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate real general',
        '% sample comment line',
        '',
        '3 3 4',
        '1 1 1.5',
        '1 3 -2.25e1',
        '2 2 4.0',
        '3 1 0.5',
      ].join('\n');

      const res = readMatrixMarket(mtx);
      expect(res.header.format).toBe('coordinate');
      expect(res.header.field).toBe('real');
      expect(res.header.symmetry).toBe('general');
      expect(res.comments).toEqual(['sample comment line']);
      expect(res.matrix).toBeInstanceOf(SparseMatrix);
      expectMatrixClose(res.matrix as SparseMatrix, [
        [1.5, 0, -22.5],
        [0, 4, 0],
        [0.5, 0, 0],
      ]);

      const written = writeMatrixMarket(res.matrix as SparseMatrix, {
        format: 'coordinate',
        field: 'real',
        symmetry: 'general',
        comments: ['round-trip'],
      });
      const res2 = readMatrixMarket(written);
      expect(res2.comments).toEqual(['round-trip']);
      expectMatrixClose(res2.matrix as SparseMatrix, [
        [1.5, 0, -22.5],
        [0, 4, 0],
        [0.5, 0, 0],
      ]);
    });

    it('sums duplicate coordinate entries', () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate real general',
        '2 2 3',
        '1 2 1.25',
        '1 2 2.75',
        '2 1 5.0',
      ].join('\n');
      const res = readMatrixMarket(mtx);
      expectMatrixClose(res.matrix as SparseMatrix, [
        [0, 4],
        [5, 0],
      ]);
    });

    it('reads and writes integer, pattern, symmetric, skew-symmetric', () => {
      const intMtx = [
        '%%MatrixMarket matrix coordinate integer symmetric',
        '3 3 4',
        '1 1 2',
        '2 1 3',
        '2 2 5',
        '3 2 -1',
      ].join('\n');
      const intRes = readMatrixMarket(intMtx);
      expectMatrixClose(intRes.matrix as SparseMatrix, [
        [2, 3, 0],
        [3, 5, -1],
        [0, -1, 0],
      ]);
      const intWritten = writeMatrixMarket(intRes.matrix as SparseMatrix, {
        format: 'coordinate',
        field: 'integer',
        symmetry: 'symmetric',
      });
      expectMatrixClose(readMatrixMarket(intWritten).matrix as SparseMatrix, [
        [2, 3, 0],
        [3, 5, -1],
        [0, -1, 0],
      ]);

      const patMtx = [
        '%%MatrixMarket matrix coordinate pattern general',
        '2 2 2',
        '1 2',
        '2 1',
      ].join('\n');
      expectMatrixClose(readMatrixMarket(patMtx).matrix as SparseMatrix, [
        [0, 1],
        [1, 0],
      ]);

      const skewMtx = [
        '%%MatrixMarket matrix coordinate real skew-symmetric',
        '3 3 2',
        '2 1 3.0',
        '3 1 -2.0',
      ].join('\n');
      const skewExpected = [
        [0, -3, 2],
        [3, 0, 0],
        [-2, 0, 0],
      ];
      const skewRes = readMatrixMarket(skewMtx);
      expectMatrixClose(skewRes.matrix as SparseMatrix, skewExpected);
      const skewWritten = writeMatrixMarket(skewRes.matrix as SparseMatrix, {
        format: 'coordinate',
        field: 'real',
        symmetry: 'skew-symmetric',
      });
      expectMatrixClose(readMatrixMarket(skewWritten).matrix as SparseMatrix, skewExpected);
    });

    it('reads and writes complex hermitian coordinate matrix', () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate complex hermitian',
        '2 2 3',
        '1 1 2.0 0.0',
        '2 1 1.0 3.0',
        '2 2 4.0 0.0',
      ].join('\n');
      const res = readMatrixMarket(mtx);
      const c = res.matrix as ComplexMatrixMarketData;
      expect(c.real).toBeInstanceOf(SparseMatrix);
      expect(c.imag).toBeInstanceOf(SparseMatrix);
      expectMatrixClose(c.real, [
        [2, 1],
        [1, 4],
      ]);
      expectMatrixClose(c.imag, [
        [0, -3],
        [3, 0],
      ]);

      const written = writeMatrixMarket(c, {
        format: 'coordinate',
        field: 'complex',
        symmetry: 'hermitian',
      });
      const res2 = readMatrixMarket(written);
      const c2 = res2.matrix as ComplexMatrixMarketData;
      expectMatrixClose(c2.real, [
        [2, 1],
        [1, 4],
      ]);
      expectMatrixClose(c2.imag, [
        [0, -3],
        [3, 0],
      ]);
    });

    it('respects expandSymmetry: false', () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate real symmetric',
        '2 2 2',
        '1 1 1.0',
        '2 1 2.0',
      ].join('\n');
      const res = readMatrixMarket(mtx, { expandSymmetry: false });
      expectMatrixClose(res.matrix as SparseMatrix, [
        [1, 0],
        [2, 0],
      ]);
    });
  });

  describe('array format', () => {
    it('reads and writes real general column-major array matrix', () => {
      const mtx = [
        '%%MatrixMarket matrix array real general',
        '2 3',
        '1',
        '4',
        '2',
        '5',
        '3',
        '6',
      ].join('\n');
      const expected = [
        [1, 2, 3],
        [4, 5, 6],
      ];
      const res = readMatrixMarket(mtx);
      expect(res.matrix).toBeInstanceOf(DenseMatrix);
      expectMatrixClose(res.matrix as DenseMatrix, expected);

      const written = writeMatrixMarket(res.matrix as DenseMatrix, {
        format: 'array',
        field: 'real',
        symmetry: 'general',
      });
      expectMatrixClose(readMatrixMarket(written).matrix as DenseMatrix, expected);
    });

    it('reads and writes complex symmetric array matrix', () => {
      const mtx = [
        '%%MatrixMarket matrix array complex symmetric',
        '2 2',
        '1 2',
        '3 4',
        '5 6',
      ].join('\n');
      const res = readMatrixMarket(mtx);
      const c = res.matrix as ComplexMatrixMarketData;
      expect(c.real).toBeInstanceOf(DenseMatrix);
      expectMatrixClose(c.real, [
        [1, 3],
        [3, 5],
      ]);
      expectMatrixClose(c.imag, [
        [2, 4],
        [4, 6],
      ]);

      const written = writeMatrixMarket(c, {
        format: 'array',
        field: 'complex',
        symmetry: 'symmetric',
      });
      const c2 = readMatrixMarket(written).matrix as ComplexMatrixMarketData;
      expectMatrixClose(c2.real, [
        [1, 3],
        [3, 5],
      ]);
      expectMatrixClose(c2.imag, [
        [2, 4],
        [4, 6],
      ]);
    });
  });

  describe('edge cases and errors', () => {
    it('handles empty 0x0 and 1x1 matrices', () => {
      const empty = '%%MatrixMarket matrix coordinate real general\n0 0 0\n';
      const emptyRes = readMatrixMarket(empty);
      expect(emptyRes.matrix.rows).toBe(0);
      expect(emptyRes.matrix.cols).toBe(0);

      const one = '%%MatrixMarket matrix coordinate real general\n1 1 1\n1 1 7.5\n';
      const oneRes = readMatrixMarket(one);
      expectMatrixClose(oneRes.matrix as SparseMatrix, [[7.5]]);
    });

    it('rejects out-of-bounds indices and wrong entry counts', () => {
      expect(() =>
        readMatrixMarket('%%MatrixMarket matrix coordinate real general\n2 2 1\n3 1 1.0\n')
      ).toThrow();
      expect(() =>
        readMatrixMarket('%%MatrixMarket matrix coordinate real general\n2 2 2\n1 1 1.0\n')
      ).toThrow();
    });
  });

  describe('streaming', () => {
    it('reads from chunked AsyncIterable<string>, AsyncIterable<Uint8Array>, and ReadableStream', async () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate real general',
        '% streamed',
        '3 3 3',
        '1 1 10.0',
        '2 3 -4.5',
        '3 2 2.25',
      ].join('\n');
      const expected = [
        [10, 0, 0],
        [0, 0, -4.5],
        [0, 2.25, 0],
      ];

      const r1 = await readMatrixMarketStream(chunkString(mtx, 7));
      expectMatrixClose(r1.matrix as SparseMatrix, expected);

      const r2 = await readMatrixMarketStream(chunkBytes(mtx, 5));
      expectMatrixClose(r2.matrix as SparseMatrix, expected);

      const r3 = await readMatrixMarketStream(readableStreamFromString(mtx, 6));
      expectMatrixClose(r3.matrix as SparseMatrix, expected);
    });

    it('round-trips writeMatrixMarketStream into readMatrixMarketStream', async () => {
      const a = DenseMatrix.fromArray([
        [4, -1, 0],
        [-1, 4, -1],
        [0, -1, 4],
      ]);
      const stream = writeMatrixMarketStream(a, {
        format: 'coordinate',
        field: 'real',
        symmetry: 'symmetric',
        comments: ['tridiagonal'],
      });
      const res = await readMatrixMarketStream(stream);
      expect(res.comments).toEqual(['tridiagonal']);
      expectMatrixClose(res.matrix as SparseMatrix, a.toArray());
    });
  });

  describe('solver integration', () => {
    it('solves a Matrix Market linear system with spsolve matching dense luSolve', () => {
      const mtx = [
        '%%MatrixMarket matrix coordinate real symmetric',
        '3 3 5',
        '1 1 4.0',
        '2 1 -1.0',
        '2 2 4.0',
        '3 2 -1.0',
        '3 3 4.0',
      ].join('\n');
      const a = readMatrixMarket(mtx).matrix as SparseMatrix;
      const b = [1, 2, 3];
      const xSparse = spsolve(a, b);
      const xDense = luSolve(lu(a.toDense()), b);
      for (let i = 0; i < b.length; i++) {
        expectClose(xSparse[i]!, xDense[i]!, 1e-12);
      }
    });
  });
});
