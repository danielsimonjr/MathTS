/**
 * Sprint 2R clone-merge batch 7: independent oracles for graph restart scheduler,
 * matrix slice/CSC/FFT helpers, CAS renderCoeffTimes, and rankNearest k semantics.
 *
 * Expected values are literals / hand-computed arrays / exact strings. Errors are
 * compared by class + message string (vitest `toThrow(new Error(...))` also
 * compares IndexError extra fields and is the wrong matcher here).
 */
import { describe, it, expect } from 'vitest';
import { IndexError } from '@danielsimonjr/mathts-core/internal';
import {
  pageRank,
  betweennessCentrality,
  eigenvectorCentrality,
  CENTRALITY_WORKER_THRESHOLD,
} from '../../../src/typed/graph.js';
import {
  CENTRALITY_WORKER_THRESHOLD as HELPER_THRESHOLD,
  runCentralityRestarts,
} from '../../../src/typed/fast-paths/centrality-restarts.js';
import { column, row, matrixFromColumns, matrixFromRows } from '../../../src/factories/index.js';
import { BridgeSparseMatrix, createMatrixBridge } from '@danielsimonjr/mathts-matrix/internal';
import { fft, ifft } from '../../../src/index.js';
import { kdTreeKNN } from '@danielsimonjr/mathts-geometry';
import { knnClassify, rankNearest } from '../../../src/ml/dbscan-knn.js';
import { renderCoeffTimes } from '../../../../cas/src/domain/symbolic-core/render-coeff-times.js';
import { complexToInterleaved } from '../../../src/matrix-functions/spectral/complex-to-interleaved.js';
function splitSeed(baseSeed: number, k: number): number {
  return ((baseSeed ^ (((k * 0x9e3779b9) | 0) >>> 0)) >>> 0) | 0;
}

function expectError(
  fn: () => unknown,
  ctor: typeof Error | typeof IndexError,
  message: string
): void {
  let thrown: unknown;
  try {
    fn();
  } catch (e) {
    thrown = e;
  }
  expect(thrown).toBeInstanceOf(ctor);
  expect(Object.getPrototypeOf(thrown)).toBe(ctor.prototype);
  expect((thrown as Error).message).toBe(message);
}

describe('clone batch7 pin — restart scheduler (runCentralityRestarts)', () => {
  it('CENTRALITY_WORKER_THRESHOLD is 4 on the helper and the graph re-export', () => {
    expect(HELPER_THRESHOLD).toBe(4);
    expect(CENTRALITY_WORKER_THRESHOLD).toBe(4);
  });

  it('sequential path (restarts=3 < 4) applies splitSeed then seed===0 ? 1 : seed', async () => {
    const seen: number[] = [];
    const out = await runCentralityRestarts(
      3,
      0,
      splitSeed,
      (s) => {
        seen.push(s);
        return new Float64Array([s]);
      },
      (vectors) => vectors.map((v) => v[0]),
      'mean'
    );
    // k=0: splitSeed(0,0)=0 → coerced to 1; k=1,2: non-zero Fibonacci-hash literals
    expect(seen).toEqual([1, -1640531527, 1013904242]);
    expect(out).toEqual([1, -1640531527, 1013904242]);
  });

  it('fan-out path (restarts=4) records the same coerced seeds in k order', async () => {
    const seen: number[] = [];
    await runCentralityRestarts(
      4,
      99,
      splitSeed,
      (s) => {
        seen.push(s);
        return new Float64Array([s]);
      },
      (vectors) => vectors,
      'mean'
    );
    expect(seen).toEqual([99, -1640531494, 1013904145, -626627256]);
  });

  it('restarts===1 stays in wrappers with seed 0; return keys stay {ranks} vs {centrality}', async () => {
    const adj = [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0],
    ];
    const pr = await pageRank(adj, { restarts: 1, restartSeed: 999, aggregation: 'all' });
    expect(Object.keys(pr)).toEqual(['ranks']);
    expect(pr).not.toHaveProperty('ranksPerRestart');
    expect(pr.ranks.length).toBe(3);

    const bc = await betweennessCentrality(adj, { restarts: 1, aggregation: 'all' });
    expect(Object.keys(bc)).toEqual(['centrality']);
    expect(bc).not.toHaveProperty('centralityPerRestart');

    const ev = await eigenvectorCentrality(adj, { restarts: 1, aggregation: 'all' });
    expect(Object.keys(ev)).toEqual(['centrality']);
  });

  it('multi-restart pageRank returns {ranks}; betweenness/eigenvector return {centrality}', async () => {
    const adj = [
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
    ];
    const pr = await pageRank(adj, { restarts: 2, restartSeed: 7 });
    expect(Object.keys(pr).sort()).toEqual(['ranks']);
    const bc = await betweennessCentrality(adj, { restarts: 2, restartSeed: 7 });
    expect(Object.keys(bc).sort()).toEqual(['centrality']);
    const ev = await eigenvectorCentrality(adj, { restarts: 2, restartSeed: 7 });
    expect(Object.keys(ev).sort()).toEqual(['centrality']);
    expect(bc.centrality.every((v) => Number.isFinite(v))).toBe(true);
    expect(ev.centrality.every((v) => Number.isFinite(v))).toBe(true);
  });
});

describe('clone batch7 pin — column/row slice (slice2d)', () => {
  const m = [
    [1, 2],
    [3, 4],
  ];

  it('column index 1 extracts the second column [2, 4] (0-based factory)', () => {
    expect(column(m, 1)).toEqual([[2], [4]]);
  });

  it('row index 0 extracts the first row [1, 2] (0-based factory)', () => {
    expect(row(m, 0)).toEqual([[1, 2]]);
  });

  it('out-of-range column/row throw IndexError by class + message (not toThrow(new Error))', () => {
    expectError(() => column(m, 2), IndexError, 'Index out of range (2 > 1)');
    expectError(() => row(m, 2), IndexError, 'Index out of range (2 > 1)');
    expectError(() => column(m, -1), IndexError, 'Index out of range (-1 < 0)');
  });
});

describe('clone batch7 pin — CSC tail (buildSparseCscFromEntries)', () => {
  const matrixBridge = createMatrixBridge();

  it('sparse matrixFromColumns CSC matches hand-built ptr/index/values', () => {
    const c0 = matrixBridge([[1], [0], [3]], 'sparse');
    const c1 = matrixBridge([[0], [2], [0]], 'sparse');
    const result = matrixFromColumns(c0, c1) as BridgeSparseMatrix;
    expect(result.storage()).toBe('sparse');
    expect(result.size()).toEqual([3, 2]);
    expect(result._ptr).toEqual([0, 2, 3]);
    expect(result._index).toEqual([0, 2, 1]);
    expect(result._values).toEqual([1, 3, 2]);
  });

  it('sparse matrixFromRows builds the swapped [N,M] CSC pattern', () => {
    const r0 = matrixBridge([[1, 0, 3]], 'sparse');
    const r1 = matrixBridge([[0, 2, 0]], 'sparse');
    const result = matrixFromRows(r0, r1) as BridgeSparseMatrix;
    expect(result.size()).toEqual([2, 3]);
    expect(result._ptr).toEqual([0, 1, 2, 3]);
    expect(result._index).toEqual([0, 1, 0]);
    expect(result._values).toEqual([1, 2, 3]);
  });
});

describe('clone batch7 pin — complexToInterleaved oracle', () => {
  it('number → imag 0; {re,im} pair; anything else null', () => {
    expect(complexToInterleaved([1, { re: 2, im: -1 }], () => null)).toEqual(
      new Float64Array([1, 0, 2, -1])
    );
    expect(complexToInterleaved([3, 4], () => null)).toEqual(new Float64Array([3, 0, 4, 0]));
    expect(complexToInterleaved([{ re: 1, im: 2 }], () => null)).toEqual(new Float64Array([1, 2]));
    expect(complexToInterleaved([], () => null)).toEqual(new Float64Array(0));
    expect(complexToInterleaved([1, 'x'], () => null)).toBeNull();
    expect(complexToInterleaved([{ re: 1 }], () => null)).toBeNull();
    expect(complexToInterleaved([null], () => null)).toBeNull();
  });

  it('factory fft/ifft accept mixed number and {re,im} on the fast path (n=64)', () => {
    const x = Array.from({ length: 64 }, (_, i) =>
      i % 3 === 0 ? { re: Math.sin(i * 0.1), im: 0.01 * i } : Math.cos(i * 0.07)
    );
    expect(complexToInterleaved(x, () => null)).not.toBeNull();
    const spec = fft(x) as unknown[];
    const back = ifft(spec) as unknown[];
    for (let i = 0; i < 64; i++) {
      const wantRe = typeof x[i] === 'number' ? (x[i] as number) : (x[i] as { re: number }).re;
      const gotRe =
        typeof back[i] === 'number' ? (back[i] as number) : (back[i] as { re: number }).re;
      expect(gotRe).toBeCloseTo(wantRe, 8);
    }
  });
});

describe('clone batch7 pin — renderCoeffTimes string oracle', () => {
  const cases: { num: bigint; den: bigint; rest: string; want: string }[] = [
    { num: 1n, den: 1n, rest: 'log(x)', want: 'log(x)' },
    { num: -1n, den: 1n, rest: 'log(x)', want: '-log(x)' },
    { num: 2n, den: 3n, rest: '(x-1)^(2)', want: '2/3*(x-1)^(2)' },
    { num: -4n, den: 2n, rest: 'atan(y)', want: '-4/2*atan(y)' },
    { num: 3n, den: 1n, rest: 'x', want: '3*x' },
    { num: 0n, den: 1n, rest: 'x', want: '0*x' },
    { num: 5n, den: 5n, rest: 'x', want: 'x' },
  ];

  for (const { num, den, rest, want } of cases) {
    it(`renders ${num}/${den} * ${rest} as ${want}`, () => {
      expect(renderCoeffTimes({ num, den }, rest)).toBe(want);
    });
  }
});

describe('clone batch7 pin — rankNearest k semantics (kdTreeKNN vs kNearestIndices)', () => {
  const pts = [
    [0, 0],
    [1, 0],
    [2, 0],
    [10, 10],
  ];
  const dist = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

  it('k=-1: kNearestIndices slices from the end; kdTreeKNN clamps with Math.max(0,k)', () => {
    expect(rankNearest(pts, [0, 0], -1, dist)).toEqual([0, 1, 2]);
    expect(rankNearest(pts, [0, 0], 0, dist)).toEqual([]);
    expect(kdTreeKNN(pts, [0, 0], -1)).toEqual([]);
    expect(kdTreeKNN(pts, [0, 0], 0)).toEqual([]);
  });

  it('knnClassify k=-1 majority is first-3 labels, distinct from k=1 and k=4', () => {
    const labels = ['A', 'B', 'B', 'A'];
    expect(knnClassify(pts, labels, [[0, 0]], -1)[0]).toBe('B');
    expect(knnClassify(pts, labels, [[0, 0]], 1)[0]).toBe('A');
    expect(knnClassify(pts, labels, [[0, 0]], 4)[0]).toBe('A');
  });

  it('k=2: nearest-first indices; equal distances keep insertion order', () => {
    expect(kdTreeKNN(pts, [0, 0], 2)).toEqual([0, 1]);
    const ties = [
      [0, 1],
      [0, -1],
      [10, 0],
    ];
    expect(rankNearest(ties, [0, 0], 2, dist)).toEqual([0, 1]);
  });
});
