/**
 * Differential & contract tests for GitHub issue #1708 (TENSOR-2):
 * NumPy 2.5.5 einsum subscript string notation and einsumPath optimization.
 *
 * Oracle fixture: `tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.json`
 * Regenerate with: `python3 tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.py`
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  Tensor,
  bool,
  complex128,
  einsum,
  einsumPath,
  int32,
  int64,
  type NestedTensorValue,
} from '../../src/index';

interface EncodedComplex {
  readonly re: number | string;
  readonly im: number | string;
}

type EncodedValue = number | boolean | string | EncodedComplex | ReadonlyArray<EncodedValue>;

interface OracleFixture {
  readonly einsum: Record<string, EncodedValue>;
}

const here = dirname(fileURLToPath(import.meta.url));
const REF: OracleFixture = JSON.parse(
  readFileSync(join(here, 'tensor-algebra-1708-ref.json'), 'utf8')
);

function decodeNum(v: number | string): number {
  if (v === 'NaN') return NaN;
  if (v === 'Infinity') return Infinity;
  if (v === '-Infinity') return -Infinity;
  if (v === '-0') return -0;
  return v as number;
}

function expectMatchesOracle(
  actual: NestedTensorValue,
  expected: EncodedValue,
  relTol = 1e-12
): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const actArr = actual as NestedTensorValue[];
    expect(actArr.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      expectMatchesOracle(actArr[i]!, expected[i]!, relTol);
    }
    return;
  }
  if (typeof expected === 'object' && expected !== null && 're' in expected && 'im' in expected) {
    expect(isComplex(actual)).toBe(true);
    const c = actual as Complex;
    const er = decodeNum(expected.re);
    const ei = decodeNum(expected.im);
    expect(Math.abs(c.re - er)).toBeLessThanOrEqual(Math.max(relTol * Math.abs(er), 1e-12));
    expect(Math.abs(c.im - ei)).toBeLessThanOrEqual(Math.max(relTol * Math.abs(ei), 1e-12));
    return;
  }
  const expNum = decodeNum(expected as number | string);
  const actNum = typeof actual === 'bigint' ? Number(actual) : (actual as number);
  expect(Math.abs(actNum - expNum)).toBeLessThanOrEqual(Math.max(relTol * Math.abs(expNum), 1e-12));
}

const A23 = Tensor.fromArray([
  [1, 2, 3],
  [4, 5, 6],
]);
const B34 = Tensor.fromArray([
  [1, -1, 2, 0.5],
  [0, 3, -2, 1.5],
  [2.5, 1, 0, -1],
]);
const C42 = Tensor.fromArray([
  [2, -1],
  [0.5, 3],
  [-2, 1],
  [4, 0.25],
]);
const D23 = Tensor.fromArray([
  [1.5, -0.5, 2],
  [3, 1, -1.5],
]);
const S33 = Tensor.fromArray([
  [2, -1, 4],
  [0.5, 3, -2],
  [1, 2.5, 5],
]);
const T333 = Tensor.arange(1, 28).reshape([3, 3, 3]);
const batchA = Tensor.arange(1, 25).reshape([2, 1, 3, 4]);
const batchB = Tensor.arange(1, 25).scale(0.5).reshape([1, 3, 4, 2]);
const cA = complex128([
  [new Complex(1, 2), new Complex(3, -1)],
  [new Complex(0, 4), new Complex(-2, 1)],
]);
const cB = complex128([
  [new Complex(2, -1), new Complex(1, 0)],
  [new Complex(-1, 3), new Complex(4, -2)],
]);

describe('Tensor.einsum & einsum subscript string notation (#1708)', () => {
  it('repro: Tensor.einsum("ij,jk->ik", A, B) equals A.matmul(B)', () => {
    const res = Tensor.einsum('ij,jk->ik', A23, B34);
    const ref = A23.matmul(B34);
    expect(res.shape).toEqual(ref.shape);
    expectMatchesOracle(res.toArray(), REF.einsum.matmul_explicit!);
    expectMatchesOracle(einsum('ij,jk', A23, B34).toArray(), REF.einsum.matmul_implicit!);
    // Whitespace tolerance
    expectMatchesOracle(
      einsum(' i j , j k -> i k ', A23, B34).toArray(),
      REF.einsum.matmul_explicit!
    );
  });

  it('handles diagonals, traces, transposes, marginal sums, Hadamard, outer, and hyperedges', () => {
    expectMatchesOracle(Tensor.einsum('ii->', S33).toArray(), REF.einsum.trace_explicit!);
    expectMatchesOracle(Tensor.einsum('ii', S33).toArray(), REF.einsum.trace_implicit!);
    expectMatchesOracle(Tensor.einsum('ii->i', S33).toArray(), REF.einsum.diag_2d!);
    expectMatchesOracle(Tensor.einsum('iii->i', T333).toArray(), REF.einsum.diag_3d!);
    expectMatchesOracle(Tensor.einsum('iij->ij', T333).toArray(), REF.einsum.partial_diag!);
    expectMatchesOracle(Tensor.einsum('ji', A23).toArray(), REF.einsum.transpose_implicit!);
    expectMatchesOracle(Tensor.einsum('ij->i', A23).toArray(), REF.einsum.marginal_sum!);
    expectMatchesOracle(Tensor.einsum('ij->', A23).toArray(), REF.einsum.total_sum!);
    expectMatchesOracle(Tensor.einsum('ij,ij->ij', A23, D23).toArray(), REF.einsum.hadamard!);
    expectMatchesOracle(
      Tensor.einsum('i,j->ij', Tensor.fromArray([1, 2, 3]), Tensor.fromArray([4, 5])).toArray(),
      REF.einsum.outer!
    );
    const v1 = Tensor.fromArray([1, 2, 3]);
    const v2 = Tensor.fromArray([4, 5, 6]);
    const v3 = Tensor.fromArray([0.5, 1, 2]);
    expectMatchesOracle(Tensor.einsum('i,i,i->', v1, v2, v3).toArray(), REF.einsum.hyperedge_sum!);
    expectMatchesOracle(
      Tensor.einsum('i,i,i->i', v1, v2, v3).toArray(),
      REF.einsum.hyperedge_keep!
    );
  });

  it('handles ellipsis broadcasting, size-1 label broadcasting, scalars, and empty axes', () => {
    expectMatchesOracle(
      Tensor.einsum('...ij,...jk->...ik', batchA, batchB).toArray(),
      REF.einsum.ellipsis_batch_explicit!
    );
    expectMatchesOracle(
      Tensor.einsum('...ij,...jk', batchA, batchB).toArray(),
      REF.einsum.ellipsis_batch_implicit!
    );
    expectMatchesOracle(Tensor.einsum('...ii->...', T333).toArray(), REF.einsum.ellipsis_trace!);
    // Size-1 label broadcasting
    expectMatchesOracle(
      Tensor.einsum('i,i->i', Tensor.fromArray([2.5]), Tensor.fromArray([1, 2, 3])).toArray(),
      REF.einsum.size1_broadcast!
    );
    // Scalar operand
    const scaled = Tensor.einsum(',ij->ij', Tensor.fromArray(3), A23);
    expect(scaled.toArray()).toEqual(A23.scale(3).toArray());
    // Zero-size ellipsis without '...' in explicit output succeeds (NumPy)
    expectMatchesOracle(
      Tensor.einsum('...ij,...jk->ik', A23, B34).toArray(),
      REF.einsum.matmul_explicit!
    );
    // Zero-size contracted axis -> zeros of output shape
    const z = Tensor.einsum('ij,jk->ik', Tensor.zeros([2, 0]), Tensor.zeros([0, 3]));
    expect(z.shape).toEqual([2, 3]);
    expect(z.toArray()).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
    // Zero-size free axis
    const zFree = Tensor.einsum('ij,jk->ik', Tensor.zeros([0, 3]), Tensor.zeros([3, 4]));
    expect(zFree.shape).toEqual([0, 4]);
  });

  it('supports multi-operand chains, optimize options, and multi-dtype (complex, int64, int32, bool)', () => {
    expectMatchesOracle(Tensor.einsum('ij,jk,kl->il', A23, B34, C42).toArray(), REF.einsum.chain3!);
    expectMatchesOracle(
      einsum('ij,jk,kl,lm->im', [A23, B34, C42, D23], { optimize: 'optimal' }).toArray(),
      REF.einsum.chain4!
    );
    expectMatchesOracle(
      einsum('ij,jk,kl,lm->im', [A23, B34, C42, D23], { optimize: 'greedy' }).toArray(),
      REF.einsum.chain4!
    );
    expectMatchesOracle(
      einsum('ij,jk,kl,lm->im', [A23, B34, C42, D23], { optimize: false }).toArray(),
      REF.einsum.chain4!
    );

    // Precomputed einsumPath passed into einsum
    const plan = einsumPath('ij,jk,kl,lm->im', [A23, B34, C42, D23], { optimize: 'optimal' });
    expectMatchesOracle(
      Tensor.einsum('ij,jk,kl,lm->im', [A23, B34, C42, D23], { optimize: plan }).toArray(),
      REF.einsum.chain4!
    );

    // Complex128, int64, int32, bool
    expectMatchesOracle(Tensor.einsum('ij,jk->ik', cA, cB).toArray(), REF.einsum.complex_matmul!);
    expectMatchesOracle(Tensor.einsum('ii->', cA).toArray(), REF.einsum.complex_trace!);
    expect(Tensor.einsum('i,i->', int64([2n, 3n]), int64([4n, 5n])).item()).toBe(23n);
    expect(Tensor.einsum('i,i->', int32([2, 3]), int32([4, 5])).item()).toBe(23);
    expect(Tensor.einsum('i,i->', bool([true, false]), bool([true, true])).item()).toBe(true);
  });

  it('preserves structured EinsumSpec backward compatibility and throws clear errors on invalid subscripts', () => {
    const structured = einsum(
      {
        contractions: [
          {
            pair: [
              [0, 1],
              [1, 0],
            ],
          },
        ],
        free: [
          { operand: 0, axis: 0 },
          { operand: 1, axis: 1 },
        ],
      },
      A23,
      B34
    );
    expectMatchesOracle(structured.toArray(), REF.einsum.matmul_explicit!);

    expect(() => Tensor.einsum('ij->jk->ik', A23)).toThrow(/at most one '->'/);
    expect(() => Tensor.einsum('ij,jk->ik', A23)).toThrow(/number of operands/);
    expect(() => Tensor.einsum('ijk->i', A23)).toThrow(/rank/);
    expect(() => Tensor.einsum('i.j->ij', A23)).toThrow(/invalid ellipsis/);
    expect(() => Tensor.einsum('......->i', A23)).toThrow(/multiple ellipses/);
    expect(() => Tensor.einsum('i$->i', A23)).toThrow(/invalid subscript character/);
    expect(() => Tensor.einsum('ij->ii', A23)).toThrow(/repeated label/);
    expect(() => Tensor.einsum('ij->ik', A23)).toThrow(/does not appear in any input/);
    expect(() => Tensor.einsum('...ij,...jk->ik', batchA, batchB)).toThrow(/lacks '\.\.\.'/);
    expect(() => Tensor.einsum('ij,jk->ik', A23, Tensor.zeros([5, 2]))).toThrow(
      /dimension mismatch/
    );
    expect(() => Reflect.apply(Tensor.einsum, Tensor, [123, A23])).toThrow(TypeError);
  });
});

describe('einsumPath contraction planning (#1708)', () => {
  it('finds optimal contraction order reducing FLOPs over naive evaluation', () => {
    // Classic matrix chain: (10x20) @ (20x5) @ (5x30) -> optimal contracts (0,1) first:
    // (10*20*5)*2 + (10*5*30)*2 = 2000 + 3000 = 5000 vs naive 10*20*5*30*3 = 90000
    const opt = einsumPath(
      'ij,jk,kl->il',
      [
        [10, 20],
        [20, 5],
        [5, 30],
      ],
      { optimize: 'optimal' }
    );
    expect(opt.naiveCost).toBe(90000);
    expect(opt.optCost).toBe(5000);
    expect(opt.speedup).toBeCloseTo(18, 12);
    expect(opt.outputShape).toEqual([10, 30]);
    expect(opt.largestIntermediate).toBe(300);
    expect(opt.steps.length).toBe(2);
    expect(opt.toString()).toContain('Complete contraction:');
    expect(opt.toString()).toContain('ij,jk,kl->il');

    // Greedy, auto, true, false modes
    const greedy = Tensor.einsumPath(
      'ij,jk,kl->il',
      [
        [10, 20],
        [20, 5],
        [5, 30],
      ],
      {
        optimize: 'greedy',
      }
    );
    expect(greedy.optCost).toBeLessThanOrEqual(greedy.naiveCost);
    const auto = einsumPath('ij,jk,kl->il', [A23, B34, C42], { optimize: 'auto' });
    expect(auto.outputShape).toEqual([2, 2]);
    const naive = einsumPath('ij,jk,kl->il', [A23, B34, C42], { optimize: false });
    expect(naive.path).toEqual([[0, 1, 2]]);
    expect(naive.optCost).toBe(naive.naiveCost);
    expect(einsumPath('ij,jk->ik', [A23, B34], { optimize: true }).path).toEqual([[0, 1]]);
  });

  it('supports single-operand trace, outer product, ellipsis, and rejects invalid arguments', () => {
    const tr = einsumPath('ii->', [[4, 4]], { optimize: 'optimal' });
    expect(tr.naiveCost).toBe(4);
    expect(tr.outputShape).toEqual([]);

    const out = einsumPath('i,j->ij', [[3], [4]], { optimize: 'greedy' });
    expect(out.naiveCost).toBe(12);
    expect(out.outputShape).toEqual([3, 4]);

    const ell = einsumPath('...ij,...jk->...ik', [batchA, batchB]);
    expect(ell.outputShape).toEqual([2, 3, 3, 2]);

    expect(() => einsumPath('ij->ij', [[-1, 2]])).toThrow(RangeError);
    expect(() => Reflect.apply(einsumPath, null, ['ij->ij', ['bad']])).toThrow(TypeError);
    expect(() =>
      Reflect.apply(einsumPath, null, ['ij->ij', [[2, 2]], { optimize: 'invalid' }])
    ).toThrow(TypeError);
  });
});
