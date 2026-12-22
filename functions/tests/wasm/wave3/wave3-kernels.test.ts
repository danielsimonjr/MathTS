/**
 * Wave 3 (#1803) WASM pointer-ABI equivalence & policy-gating tests:
 *   - Wave 3.1: `kmeans_assign_ptr` (`kmeans`), `pairwise_sq_dist_ptr` (`dbscan`, `knnClassify`, `knnRegress`)
 *   - Wave 3.2: `csr_matvec_ptr` (`SparseMatrix.multiply`), `csr_pagerank_ptr` (`pageRank`),
 *               `csr_eigenvector_centrality_ptr` (`eigenvectorCentrality`)
 *   - Wave 3.3: `interpn_linear_ptr` (`interpn`)
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import {
  kmeansAssignWasm,
  overrideWasmPolicy,
  pairwiseSqDistSelfWasm,
  pairwiseSqDistWasm,
  wasmPolicyAllows,
} from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  csrEigenvectorCentralityWasm,
  csrMatvecWasm,
  csrPageRankWasm,
} from '@danielsimonjr/mathts-matrix/internal';
import { kmeans } from '@danielsimonjr/mathts-statistics';
import {
  dbscan,
  eigenvectorCentrality,
  interpn,
  knnClassify,
  knnRegress,
  loadWasm,
  pageRank,
} from '../../../src/index.js';
import { interpnLinearWasm } from '../../../src/wasm/interpolation/interpn-wasm.js';

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let restorePolicy: (() => void) | null = null;

beforeAll(async () => {
  await loadWasm();
});

afterEach(() => {
  if (restorePolicy) {
    restorePolicy();
    restorePolicy = null;
  }
  setDeterministic(false);
});

describe('Wave 3.1 — distance & k-means WASM kernels', () => {
  it('kmeans_assign_ptr matches JS kmeans bit-for-bit on labels and to 1e-12 on inertia', () => {
    const rng = makeRng(42);
    const n = 120;
    const d = 16;
    const k = 4;
    const points = Array.from({ length: n }, (_, i) => {
      const cluster = i % k;
      return Array.from({ length: d }, (_, j) => cluster * 10 + (j === 0 ? 0.5 : 0) + rng());
    });

    // JS reference (policy off)
    restorePolicy = overrideWasmPolicy({ kmeans_assign_ptr: null });
    const jsRes = kmeans(points, k, { maxIter: 25 });
    restorePolicy();
    restorePolicy = null;

    // Below default policy band: kmeansAssignWasm returns null
    expect(wasmPolicyAllows('kmeans_assign_ptr', n * k * d)).toBe(false);
    expect(kmeansAssignWasm(new Float64Array(n * d), new Float64Array(k * d), n, k, d)).toBeNull();

    // Force WASM on via policy override and verify agreement
    restorePolicy = overrideWasmPolicy({ kmeans_assign_ptr: { min: 1 } });
    const wasmRes = kmeans(points, k, { maxIter: 25 });
    expect(wasmRes.labels).toEqual(jsRes.labels);
    expect(wasmRes.iterations).toBe(jsRes.iterations);
    expect(wasmRes.converged).toBe(jsRes.converged);
    expect(wasmRes.inertia).toBeCloseTo(jsRes.inertia, 12);

    // Deterministic mode must fall back to JS (returns null from bridge)
    setDeterministic(true);
    expect(kmeansAssignWasm(new Float64Array(n * d), new Float64Array(k * d), n, k, d)).toBeNull();
  });

  it('pairwise_sq_dist_ptr matches JS on dbscan, knnClassify, and knnRegress', () => {
    const rng = makeRng(7);
    const d = 18; // odd/even > 16 tests SIMD + scalar tail
    const train = Array.from({ length: 48 }, (_, i) => {
      const grp = i % 3;
      return Array.from({ length: d }, () => grp * 5 + rng() * 0.2);
    });
    const labels = train.map((_, i) => (i % 3 === 0 ? 'A' : i % 3 === 1 ? 'B' : 'C'));
    const targets = train.map((_, i) => (i % 3) * 10 + 1);
    const query = Array.from({ length: 12 }, (_, i) => {
      const grp = i % 3;
      return Array.from({ length: d }, () => grp * 5 + 0.1 + rng() * 0.05);
    });

    restorePolicy = overrideWasmPolicy({ pairwise_sq_dist_ptr: null });
    const jsDb = dbscan(train, 1.5, 3);
    const jsCls = knnClassify(train, labels, query, 5);
    const jsReg = knnRegress(train, targets, query, 5);
    restorePolicy();
    restorePolicy = null;

    // Below policy band: bridge returns null
    expect(pairwiseSqDistSelfWasm(new Float64Array(48 * d), 48, d)).toBeNull();
    expect(
      pairwiseSqDistWasm(new Float64Array(12 * d), new Float64Array(48 * d), 12, 48, d)
    ).toBeNull();

    restorePolicy = overrideWasmPolicy({ pairwise_sq_dist_ptr: { min: 1 } });
    const wasmDb = dbscan(train, 1.5, 3);
    const wasmCls = knnClassify(train, labels, query, 5);
    const wasmReg = knnRegress(train, targets, query, 5);

    expect(wasmDb).toEqual(jsDb);
    expect(wasmCls).toEqual(jsCls);
    expect(wasmReg).toEqual(jsReg);

    // Direct bridge sanity check against exact formula
    const flatQ = Float64Array.from(query.flat());
    const flatT = Float64Array.from(train.flat());
    const direct = pairwiseSqDistWasm(flatQ, flatT, query.length, train.length, d);
    expect(direct).not.toBeNull();
    let expected00 = 0;
    for (let j = 0; j < d; j++) expected00 += (query[0][j] - train[0][j]) ** 2;
    expect(direct![0]).toBeCloseTo(expected00, 12);
  });
});

describe('Wave 3.2 — CSR SpMV, PageRank & eigenvectorCentrality WASM kernels', () => {
  it('csr_matvec_ptr matches SparseMatrix × DenseMatrix column vector bit-for-bit', () => {
    const n = 40;
    const entries: Array<{ row: number; col: number; value: number }> = [];
    for (let i = 0; i < n; i++) {
      entries.push({ row: i, col: i, value: 2.5 });
      entries.push({ row: i, col: (i + 1) % n, value: -0.75 });
      entries.push({ row: i, col: (i + 7) % n, value: 1.25 });
    }
    const sp = SparseMatrix.fromCOO(n, n, entries);
    const xData = Float64Array.from({ length: n }, (_, i) => (i + 1) * 0.5);
    const xCol = new DenseMatrix(n, 1, xData);

    restorePolicy = overrideWasmPolicy({ csr_matvec_ptr: null });
    const jsProd = sp.multiply(xCol).toDense().toFlatArray();
    restorePolicy();
    restorePolicy = null;

    const { values, colIndices, rowPointers } = sp.getCSR();
    expect(csrMatvecWasm(values, colIndices, rowPointers, xData, n)).toBeNull();

    restorePolicy = overrideWasmPolicy({ csr_matvec_ptr: { min: 1 } });
    const wasmProd = sp.multiply(xCol).toDense().toFlatArray();
    expect(wasmProd).toEqual(jsProd);

    const direct = csrMatvecWasm(values, colIndices, rowPointers, xData, n);
    expect(direct).not.toBeNull();
    for (let i = 0; i < n; i++) expect(direct![i]).toBeCloseTo(jsProd[i], 14);
  });

  it('csr_pagerank_ptr and csr_eigenvector_centrality_ptr match JS on SparseMatrix graphs', async () => {
    const n = 32;
    const entries: Array<{ row: number; col: number; value: number }> = [];
    for (let i = 0; i < n; i++) {
      if (i === n - 1) continue; // include a dangling node
      entries.push({ row: i, col: (i + 1) % n, value: 1 });
      entries.push({ row: i, col: (i * 3 + 2) % n, value: 0.5 });
    }
    const sp = SparseMatrix.fromCOO(n, n, entries);

    restorePolicy = overrideWasmPolicy({
      csr_pagerank_ptr: null,
      csr_eigenvector_centrality_ptr: null,
    });
    const jsPr = await pageRank(sp, { dampingFactor: 0.85, maxIter: 60, tol: 1e-10 });
    const jsEig = await eigenvectorCentrality(sp, { maxIter: 60, tol: 1e-10 });
    restorePolicy();
    restorePolicy = null;

    const { values, colIndices, rowPointers } = sp.getCSR();
    expect(
      csrPageRankWasm(
        values,
        colIndices,
        rowPointers,
        new Float64Array(n).fill(1),
        new Float64Array(n).fill(1 / n),
        n,
        0.85,
        60,
        1e-10
      )
    ).toBeNull();
    expect(
      csrEigenvectorCentralityWasm(
        values,
        colIndices,
        rowPointers,
        new Float64Array(n).fill(1),
        n,
        60,
        1e-10
      )
    ).toBeNull();

    restorePolicy = overrideWasmPolicy({
      csr_pagerank_ptr: { min: 1 },
      csr_eigenvector_centrality_ptr: { min: 1 },
    });
    const wasmPr = await pageRank(sp, { dampingFactor: 0.85, maxIter: 60, tol: 1e-10 });
    const wasmEig = await eigenvectorCentrality(sp, { maxIter: 60, tol: 1e-10 });

    for (let i = 0; i < n; i++) {
      expect(wasmPr.ranks[i]).toBeCloseTo(jsPr.ranks[i], 12);
      expect(wasmEig.centrality[i]).toBeCloseTo(jsEig.centrality[i], 12);
    }
  });
});

describe('Wave 3.3 — interpn_linear_ptr WASM kernel', () => {
  it('matches JS interpn to 1e-14 and preserves out-of-bounds error behavior', () => {
    const xs = [0, 1, 2, 4];
    const ys = [-1, 0, 2];
    const zs = [0, 0.5, 1, 2];
    const vals = xs.map((x) => ys.map((y) => zs.map((z) => 2 * x - 3 * y + 0.5 * z + 0.1 * x * y)));
    const rng = makeRng(314);
    const queries = Array.from({ length: 64 }, () => [rng() * 4, -1 + rng() * 3, rng() * 2]);

    restorePolicy = overrideWasmPolicy({ interpn_linear_ptr: null });
    const jsOut = interpn([xs, ys, zs], vals, queries);
    restorePolicy();
    restorePolicy = null;

    // Below policy band: bridge returns null
    expect(interpnLinearWasm([xs, ys, zs], [12, 4, 1], new Float64Array(48), queries)).toBeNull();

    restorePolicy = overrideWasmPolicy({ interpn_linear_ptr: { min: 1 } });
    const wasmOut = interpn([xs, ys, zs], vals, queries);
    expect(wasmOut.length).toBe(jsOut.length);
    for (let i = 0; i < jsOut.length; i++) {
      expect(wasmOut[i]).toBeCloseTo(jsOut[i], 14);
    }

    // Out-of-bounds query still falls through to JS and throws the canonical error
    expect(() => interpn([xs, ys, zs], vals, [[5, 0, 0]])).toThrow(/out of bounds/);
  });
});
