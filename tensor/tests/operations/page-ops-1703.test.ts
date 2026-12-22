import { describe, it, expect } from 'vitest';
import {
  Tensor,
  pagetranspose,
  pagectranspose,
  pageinv,
  pagemldivide,
  pagemrdivide,
  pagenorm,
  pageeig,
  pagesvd,
  detBatched,
  invBatched,
  solveBatched,
  choleskyBatched,
  eigBatched,
  svdBatched,
  crossBatched,
  matmulBatched,
  ArrayFilter,
  ArrayRules,
  ArrayDot,
  ArrayResample,
  Arrays,
  ArraySymbol,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
} from '../../src/index.js';

describe('@danielsimonjr/mathts-tensor page & batched linalg ops (#1703)', () => {
  const A = Tensor.fromArray([
    [
      [4, 1],
      [1, 3],
    ],
    [
      [6, 2],
      [2, 5],
    ],
  ]);
  const B = Tensor.fromArray([
    [
      [1, 2],
      [3, 4],
    ],
    [
      [2, -1],
      [0, 3],
    ],
  ]);

  it('pagetranspose and pagectranspose return Tensor for real and complex128 Tensors', () => {
    const At = pagetranspose(B) as Tensor;
    expect(At).toBeInstanceOf(Tensor);
    expect(At.shape).toEqual([2, 2, 2]);
    expect(At.toArray()).toEqual([
      [
        [1, 3],
        [2, 4],
      ],
      [
        [2, 0],
        [-1, 3],
      ],
    ]);

    // Real pagectranspose equals pagetranspose
    const ActReal = pagectranspose(B) as Tensor;
    expect(ActReal).toBeInstanceOf(Tensor);
    expect(ActReal.toArray()).toEqual(At.toArray());

    // Complex128 Tensor conjugate transpose: shape [2, 2, 2], interleaved re/im
    const cData = new Float64Array([
      // page 0: [[1+2i, 3-4i], [5+6i, 7-8i]]
      1, 2, 3, -4, 5, 6, 7, -8,
      // page 1: [[2+1i, 0-3i], [-1+2i, 4+0i]]
      2, 1, 0, -3, -1, 2, 4, 0,
    ]);
    const C = new Tensor([2, 2, 2], cData, undefined, { dtype: 'complex128' });
    const CH = pagectranspose(C) as Tensor;
    expect(CH).toBeInstanceOf(Tensor);
    expect(CH.dtype).toBe('complex128');
    expect(CH.shape).toEqual([2, 2, 2]);
    // Entry (0, 0, 1) of CH is conj(C[0, 1, 0]) = conj(5 + 6i) = 5 - 6i
    const raw = CH.rawData as Float64Array;
    expect(raw[0]).toBe(1);
    expect(raw[1]).toBe(-2);
    expect(raw[2]).toBe(5);
    expect(raw[3]).toBe(-6);
    expect(raw[4]).toBe(3);
    expect(raw[5]).toBe(4);
    expect(raw[6]).toBe(7);
    expect(raw[7]).toBe(8);
  });

  it('pageinv, pagemldivide, pagemrdivide, pagenorm work on Tensor inputs', () => {
    const invA = pageinv(A) as Tensor;
    expect(invA).toBeInstanceOf(Tensor);
    expect(invA.shape).toEqual([2, 2, 2]);
    const prod = matmulBatched(A, invA) as Tensor;
    expect(prod).toBeInstanceOf(Tensor);
    const prodArr = prod.toArray() as number[][][];
    for (let p = 0; p < 2; p++) {
      expect(prodArr[p][0][0]).toBeCloseTo(1, 11);
      expect(prodArr[p][0][1]).toBeCloseTo(0, 11);
      expect(prodArr[p][1][0]).toBeCloseTo(0, 11);
      expect(prodArr[p][1][1]).toBeCloseTo(1, 11);
    }

    const Xleft = pagemldivide(A, B) as Tensor;
    expect(Xleft).toBeInstanceOf(Tensor);
    const reconLeft = (matmulBatched(A, Xleft) as Tensor).toArray() as number[][][];
    const bArr = B.toArray() as number[][][];
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) expect(reconLeft[p][i][j]).toBeCloseTo(bArr[p][i][j], 11);
      }
    }

    const Xright = pagemrdivide(B, A) as Tensor;
    expect(Xright).toBeInstanceOf(Tensor);
    const reconRight = (matmulBatched(Xright, A) as Tensor).toArray() as number[][][];
    for (let p = 0; p < 2; p++) {
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) expect(reconRight[p][i][j]).toBeCloseTo(bArr[p][i][j], 11);
      }
    }

    const norms = pagenorm(A, 'fro') as Tensor;
    expect(norms).toBeInstanceOf(Tensor);
    expect(norms.shape).toEqual([2]);
    const nArr = norms.toArray() as number[];
    expect(nArr[0]).toBeCloseTo(Math.hypot(4, 1, 1, 3), 12);
    expect(nArr[1]).toBeCloseTo(Math.hypot(6, 2, 2, 5), 12);
  });

  it('pageeig, pagesvd, detBatched, invBatched, solveBatched, choleskyBatched, eigBatched, svdBatched, crossBatched return Tensors', () => {
    const dets = detBatched(A) as Tensor;
    expect(dets).toBeInstanceOf(Tensor);
    expect((dets.toArray() as number[])[0]).toBeCloseTo(11, 12);
    expect((dets.toArray() as number[])[1]).toBeCloseTo(26, 12);

    const invB = invBatched(A) as Tensor;
    expect(invB).toBeInstanceOf(Tensor);

    const bVec = Tensor.fromArray([
      [5, 4],
      [8, 7],
    ]);
    const sol = solveBatched(A, bVec) as Tensor;
    expect(sol).toBeInstanceOf(Tensor);
    expect(sol.shape).toEqual([2, 2]);
    const sArr = sol.toArray() as number[][];
    expect(sArr[0][0]).toBeCloseTo(1, 12);
    expect(sArr[0][1]).toBeCloseTo(1, 12);

    const chol = choleskyBatched(A) as Tensor;
    expect(chol).toBeInstanceOf(Tensor);
    expect((chol.toArray() as number[][][])[0][0][0]).toBeCloseTo(2, 12);

    const peig = pageeig(A);
    expect(Array.isArray(peig.values)).toBe(true);
    expect(peig.vectors).toBeInstanceOf(Tensor);

    const eb = eigBatched(A);
    expect(Array.isArray(eb.values)).toBe(true);
    expect(eb.vectors).toBeInstanceOf(Tensor);

    const psvd = pagesvd(A);
    expect(psvd.U).toBeInstanceOf(Tensor);
    expect(psvd.S).toBeInstanceOf(Tensor);
    expect(psvd.V).toBeInstanceOf(Tensor);

    const sb = svdBatched(A, { computeUv: false }) as Tensor;
    expect(sb).toBeInstanceOf(Tensor);
    expect(sb.shape).toEqual([2, 2]);

    const u = Tensor.fromArray([
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const v = Tensor.fromArray([
      [0, 1, 0],
      [0, 0, 1],
    ]);
    const cr = crossBatched(u, v) as Tensor;
    expect(cr).toBeInstanceOf(Tensor);
    expect(cr.toArray()).toEqual([
      [0, 0, 1],
      [1, 0, 0],
    ]);
  });

  it('re-exports Wolfram Array* helpers and handles Tensor inputs', () => {
    const vec = Tensor.fromArray([1, 2, 3, 4]);
    const filtered = ArrayFilter((w) => (w as number[]).reduce((a, b) => a + b, 0), vec, 1);
    expect(filtered).toEqual([4, 6, 9, 11]);

    const resampled = ArrayResample(vec, 7);
    expect(resampled).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4]);

    const rules = ArrayRules([
      [1, 0],
      [0, 2],
    ]);
    expect(rules.rules).toEqual([
      { index: [0, 0], value: 1 },
      { index: [1, 1], value: 2 },
    ]);

    const dot = ArrayDot(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 8],
      ]
    );
    expect(dot).toEqual([
      [19, 22],
      [43, 50],
    ]);

    const dom = Arrays([2, 2], 'Reals', 'Symmetric');
    expect(
      dom.contains([
        [1, 2],
        [2, 3],
      ])
    ).toBe(true);
    const symA = ArraySymbol('A', dom.dims, dom.domain, dom.symmetry);
    const symB = ArraySymbol('B', dom.dims, dom.domain, dom.symmetry);
    const expanded = ArrayExpand({
      kind: 'ArrayDot',
      left: symA,
      right: { kind: 'ArrayAdd', terms: [symA, symB] },
    });
    expect(expanded.kind).toBe('ArrayAdd');
    const simp = ArraySimplify({ kind: 'ArrayScale', scalar: 1, expr: symA });
    expect(simp).toEqual(symA);
    const compSym = ComponentExpand(symA);
    expect(compSym).toEqual([
      ['A[0,0]', 'A[0,1]'],
      ['A[1,0]', 'A[1,1]'],
    ]);
    const comp = ComponentExpand(
      { kind: 'ArrayAdd', terms: [symA, symB] },
      {
        A: [
          [1, 2],
          [2, 3],
        ],
        B: [
          [4, 5],
          [5, 6],
        ],
      }
    );
    expect(comp).toEqual([
      [5, 7],
      [7, 9],
    ]);
  });
});
