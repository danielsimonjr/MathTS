import { describe, it, expect } from 'vitest';
import { DenseMatrix } from '../../../src/types/DenseMatrix.js';
import { SparseMatrix } from '../../../src/types/SparseMatrix.js';
import { WASMBackend } from '../../../src/backends/wasm/WASMBackend.js';
import {
  csrEigenvectorCentralityWasm,
  csrMatvecWasm,
  csrPageRankWasm,
} from '../../../src/backends/wasm/spmv-wasm.js';
import {
  overrideWasmPolicy,
  registerWasmModuleProvider,
} from '@danielsimonjr/mathts-core/internal';

describe('WASMBackend dimension checks and scratch isolation', () => {
  it('multiply rejects incompatible matrix dimensions above the WASM flop threshold', async () => {
    const wb = new WASMBackend();
    await wb.initialize();

    const a = new DenseMatrix(100, 100, new Float64Array(10000).fill(1));
    const b = new DenseMatrix(2, 100, new Float64Array(200).fill(0));
    expect(() => wb.multiply(a, b)).toThrow(/Cannot multiply 100×100 matrix with 2×100 matrix/);
  });

  it('SparseMatrix.multiply scratch writes stay disjoint from WASMBackend pooled headers', async () => {
    const wb = new WASMBackend();
    await wb.initialize();

    const nnz = 20000;
    const vals = new Float64Array(nnz).fill(1.0);
    const cols = new Int32Array(nnz).fill(0);
    const rowPtr = new Int32Array(nnz + 1);
    for (let i = 0; i <= nnz; i++) rowPtr[i] = i;

    const sm1 = new SparseMatrix(nnz, 1, vals, cols, rowPtr);
    const vec = new DenseMatrix(1, 1, new Float64Array([1.0]));
    expect(sm1.multiply(vec).get(0, 0)).toBe(1.0);

    const a = new DenseMatrix(2, 2, new Float64Array([4, 3, 6, 3]));
    const bigA = new DenseMatrix(100, 100, new Float64Array(10000).fill(1));
    const bigB = new DenseMatrix(100, 100, new Float64Array(10000).fill(1));
    wb.multiply(bigA, bigB);
    const luBefore = await wb.luDecomposition(a);
    expect(luBefore.singular).toBe(false);

    const poisonVals = new Float64Array(nnz).fill(1.23456789e-300);
    const sm2 = new SparseMatrix(nnz, 1, poisonVals, cols, rowPtr);
    sm2.multiply(vec);

    const luAfter = await wb.luDecomposition(a);
    expect(luAfter.singular).toBe(false);
    expect(Array.from(luAfter.lu.toFloat64Array())).toEqual(
      Array.from(luBefore.lu.toFloat64Array())
    );
  });
});

describe('CSR WASM bridge index validation', () => {
  it('returns null on out-of-range colIndices, non-monotonic rowPointers, or length mismatches', async () => {
    const wb = new WASMBackend();
    await wb.initialize();
    const unreg = registerWasmModuleProvider(
      () => Reflect.get(wb, 'wasmModule') as Record<string, unknown> | null
    );
    const restore = overrideWasmPolicy({
      csr_matvec_ptr: { min: 1 },
      csr_pagerank_ptr: { min: 1 },
      csr_eigenvector_centrality_ptr: { min: 1 },
    });
    try {
      // Negative column index
      expect(
        csrMatvecWasm(
          new Float64Array([99.5, 1.0]),
          new Int32Array([0, -2]),
          new Int32Array([0, 1, 2]),
          new Float64Array([1.0]),
          2
        )
      ).toBeNull();

      // Column index >= x.length
      expect(
        csrMatvecWasm(
          new Float64Array([1.0]),
          new Int32Array([5]),
          new Int32Array([0, 1]),
          new Float64Array([1.0]),
          1
        )
      ).toBeNull();

      // Row pointer exceeding nnz or non-monotonic
      expect(
        csrMatvecWasm(
          new Float64Array([1.0]),
          new Int32Array([0]),
          new Int32Array([0, 99]),
          new Float64Array([1.0]),
          1
        )
      ).toBeNull();
      expect(
        csrMatvecWasm(
          new Float64Array([1.0, 2.0]),
          new Int32Array([0, 0]),
          new Int32Array([0, 2, 1]),
          new Float64Array([1.0]),
          2
        )
      ).toBeNull();

      // PageRank negative col index & mismatched outDegree
      expect(
        csrPageRankWasm(
          new Float64Array([1.0]),
          new Int32Array([-1]),
          new Int32Array([0, 1, 1]),
          new Float64Array([1.0, 0.0]),
          new Float64Array([0.5, 0.5]),
          2,
          0.85,
          2,
          1e-12
        )
      ).toBeNull();
      expect(
        csrPageRankWasm(
          new Float64Array([1.0]),
          new Int32Array([0]),
          new Int32Array([0, 1, 1]),
          new Float64Array([1.0]),
          new Float64Array([0.5, 0.5]),
          2,
          0.85,
          2,
          1e-12
        )
      ).toBeNull();

      // Eigenvector centrality out-of-range col index & negative maxIter
      expect(
        csrEigenvectorCentralityWasm(
          new Float64Array([1.0]),
          new Int32Array([2]),
          new Int32Array([0, 1, 1]),
          new Float64Array([0.5, 0.5]),
          2,
          10,
          1e-6
        )
      ).toBeNull();
      expect(
        csrEigenvectorCentralityWasm(
          new Float64Array([1.0]),
          new Int32Array([0]),
          new Int32Array([0, 1, 1]),
          new Float64Array([0.5, 0.5]),
          2,
          -1,
          1e-6
        )
      ).toBeNull();
    } finally {
      restore();
      unreg();
    }
  });
});
