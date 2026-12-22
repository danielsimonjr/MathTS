/**
 * Differential & contract tests for GitHub issue #1708 (TENSOR-2):
 * Wolfram Language tensor symmetry descriptors, symmetrized components,
 * LeviCivitaTensor, HodgeDual, ArrayReduce, ArrayDepth, Inner,
 * TensorDimensions, TensorRank, TensorTranspose, TensorExpand, TensorReduce.
 *
 * Oracle fixture: `tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.json`
 * Regenerate with: `python3 tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.py`
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  Antihermitian,
  Antisymmetric,
  Hermitian,
  Symmetric,
  Tensor,
  ZeroSymmetric,
  antihermitian,
  antisymmetric,
  arrayDepth,
  arrayReduce,
  bool,
  complex128,
  evaluateTensorExpr,
  hermitian,
  hodgeDual,
  inner,
  int32,
  int64,
  leviCivitaTensor,
  symmetric,
  symmetrizedArrayRules,
  symmetrizedDependentComponents,
  symmetrizedIndependentComponents,
  symmetrizedReplacePart,
  tensorAdd,
  tensorContract,
  tensorDimensions,
  tensorExpand,
  tensorProduct,
  tensorRank,
  tensorReduce,
  tensorScale,
  tensorSymbol,
  tensorSymmetry,
  tensorTranspose,
  zeroSymmetric,
  type NestedTensorValue,
  type TensorSymmetryGenerator,
} from '../../src/index';

type EncodedValue = number | boolean | string | ReadonlyArray<EncodedValue>;

interface OracleFixture {
  readonly wolfram: Record<string, EncodedValue>;
}

const here = dirname(fileURLToPath(import.meta.url));
const REF: OracleFixture = JSON.parse(
  readFileSync(join(here, 'tensor-algebra-1708-ref.json'), 'utf8')
);

function expectCloseNested(actual: NestedTensorValue, expected: EncodedValue, tol = 1e-12): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const a = actual as NestedTensorValue[];
    expect(a.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      expectCloseNested(a[i]!, expected[i]!, tol);
    }
    return;
  }
  const expNum = expected as number;
  const actNum = typeof actual === 'bigint' ? Number(actual) : (actual as number);
  expect(Math.abs(actNum - expNum)).toBeLessThanOrEqual(Math.max(tol * Math.abs(expNum), tol));
}

describe('LeviCivitaTensor & HodgeDual (SymPy 1.14 / Wolfram oracles, #1708)', () => {
  it('leviCivitaTensor matches SymPy LeviCivita for d = 1, 2, 3, 4', () => {
    expectCloseNested(leviCivitaTensor(1).toArray(), REF.wolfram.leviCivita1!);
    expectCloseNested(leviCivitaTensor(2).toArray(), REF.wolfram.leviCivita2!);
    expectCloseNested(leviCivitaTensor(3).toArray(), REF.wolfram.leviCivita3!);
    expectCloseNested(leviCivitaTensor(4).toArray(), REF.wolfram.leviCivita4!);
    const lcInt = leviCivitaTensor(3, { dtype: 'int32' });
    expect(lcInt.dtype).toBe('int32');
    expect(lcInt.get(0, 1, 2)).toBe(1);
    expect(lcInt.get(0, 2, 1)).toBe(-1);
    expect(lcInt.get(1, 1, 2)).toBe(0);
    expect(() => leviCivitaTensor(0)).toThrow(RangeError);
    expect(() => leviCivitaTensor(9)).toThrow(RangeError);
    expect(() => leviCivitaTensor(2.5)).toThrow(TypeError);
  });

  it('hodgeDual matches Wolfram / SymPy oracles and involution ⋆⋆T = (-1)^(r(d-r)) T', () => {
    const v2 = Tensor.fromArray([3, -4]);
    const dv2 = hodgeDual(v2);
    expectCloseNested(dv2.toArray(), REF.wolfram.hodge_d2_r1!);
    expectCloseNested(hodgeDual(dv2).toArray(), REF.wolfram.hodge_d2_r1_double!);

    // d=3, r=0, 1, 2, 3
    expectCloseNested(hodgeDual(Tensor.fromArray(3.5), 3).toArray(), REF.wolfram.hodge_d3_r0!);
    const v3 = Tensor.fromArray([2, -5, 7]);
    const dv3 = hodgeDual(v3);
    expectCloseNested(dv3.toArray(), REF.wolfram.hodge_d3_r1!);
    expectCloseNested(hodgeDual(dv3).toArray(), v3.toArray() as EncodedValue);

    const a3 = Tensor.fromArray([
      [0, 7, 5],
      [-7, 0, 2],
      [-5, -2, 0],
    ]);
    expectCloseNested(hodgeDual(a3).toArray(), REF.wolfram.hodge_d3_r2!);
    expectCloseNested(hodgeDual(leviCivitaTensor(3)).toArray(), REF.wolfram.hodge_d3_r3!);

    // Wedge product identity: ⋆(u ∧ v) = u × v (here u⊗v - v⊗u has factor 2 * 1/2! = 1)
    const u3 = Tensor.fromArray([1, 3, -2]);
    const wedge = Tensor.einsum('i,j->ij', u3, v3).sub(Tensor.einsum('i,j->ij', v3, u3));
    expectCloseNested(hodgeDual(wedge).toArray(), REF.wolfram.hodge_d3_wedge_cross!);
    expectCloseNested(hodgeDual(wedge).toArray(), REF.wolfram.hodge_d3_cross_ref!);

    // d=4, r=2 electromagnetic 2-form involution ⋆⋆F = +F
    const f4 = Tensor.fromArray([
      [0, 1.5, -2, 3],
      [-1.5, 0, 0.5, -4],
      [2, -0.5, 0, 2.5],
      [-3, 4, -2.5, 0],
    ]);
    const df4 = hodgeDual(f4);
    expectCloseNested(df4.toArray(), REF.wolfram.hodge_d4_r2!);
    expectCloseNested(hodgeDual(df4).toArray(), REF.wolfram.hodge_d4_r2_double!);

    // Complex Hodge dual
    const cv2 = complex128([new Complex(1, 2), new Complex(3, -1)]);
    const dcv2 = hodgeDual(cv2);
    expect(dcv2.dtype).toBe('complex128');
    expect(dcv2.get(0)).toEqual(new Complex(-3, 1));
    expect(dcv2.get(1)).toEqual(new Complex(1, 2));

    // Error handling
    expect(() => hodgeDual(Tensor.fromArray(1))).toThrow(RangeError);
    expect(() => hodgeDual(Tensor.zeros([2, 3]))).toThrow(RangeError);
    expect(() => hodgeDual(v2, 3)).toThrow(RangeError);
    expect(() => hodgeDual(Tensor.zeros([2, 2, 2]))).toThrow(RangeError);
    expect(() => Reflect.apply(hodgeDual, null, [[1, 2]])).toThrow(TypeError);
  });
});

describe('ArrayReduce, ArrayDepth, Inner, TensorDimensions, TensorRank, TensorTranspose (#1708)', () => {
  const t234 = Tensor.arange(1, 25).reshape([2, 3, 4]);
  const c42 = Tensor.fromArray([
    [2, -1],
    [0.5, 3],
    [-2, 1],
    [4, 0.25],
  ]);

  it('arrayReduce supports built-in reducers, custom scalar/tensor callbacks, multi-axis, and keepDims', () => {
    expect(arrayReduce('sum', t234, 1).toArray()).toEqual(t234.sum(1).toArray());
    expect(arrayReduce('mean', t234, -1, { keepDims: true }).toArray()).toEqual(
      t234.mean(2, { keepDims: true }).toArray()
    );
    expect(
      arrayReduce(
        'prod',
        [
          [1, 2],
          [3, 4],
        ],
        1
      ).toArray()
    ).toEqual([2, 12]);
    expect(
      arrayReduce(
        'max',
        [
          [1, 5],
          [3, 2],
        ],
        0
      ).toArray()
    ).toEqual([3, 5]);
    expect(
      arrayReduce(
        'min',
        [
          [1, 5],
          [3, 2],
        ],
        1
      ).toArray()
    ).toEqual([1, 2]);
    expect(
      arrayReduce(
        'all',
        [
          [1, 0],
          [1, 1],
        ],
        1
      ).toArray()
    ).toEqual([false, true]);
    expect(
      arrayReduce(
        'any',
        [
          [0, 0],
          [0, 1],
        ],
        1
      ).toArray()
    ).toEqual([false, true]);
    expect(
      arrayReduce(
        'var',
        [
          [1, 3],
          [2, 4],
        ],
        1
      ).toArray()
    ).toEqual([1, 1]);
    expect(
      arrayReduce(
        'std',
        [
          [1, 3],
          [2, 4],
        ],
        1
      ).toArray()
    ).toEqual([1, 1]);

    // Custom scalar reducer: range (max - min) along axes [0, 2]
    const customRange = arrayReduce(
      (s) => (s.max().item() as number) - (s.min().item() as number),
      t234,
      [0, 2]
    );
    expect(customRange.shape).toEqual([3]);
    expect(customRange.toArray()).toEqual([15, 15, 15]);

    // Custom Tensor-returning reducer: [min, max] along axis 1
    const minMax = arrayReduce(
      (s) => Tensor.fromArray([s.min().item() as number, s.max().item() as number]),
      [
        [3, 1, 4],
        [9, 2, 6],
      ],
      1
    );
    expect(minMax.shape).toEqual([2, 2]);
    expect(minMax.toArray()).toEqual([
      [1, 4],
      [2, 9],
    ]);

    expect(() => Reflect.apply(arrayReduce, null, ['unknown', t234, 0])).toThrow(TypeError);
    expect(() => Reflect.apply(arrayReduce, null, [123, t234, 0])).toThrow(TypeError);
  });

  it('arrayDepth matches Wolfram ArrayDepth including jagged arrays, tensors, matrices, scalars', () => {
    expect(arrayDepth(5)).toBe(0);
    expect(arrayDepth(new Complex(1, 2))).toBe(0);
    expect(arrayDepth([])).toBe(1);
    expect(arrayDepth([1, 2, 3])).toBe(1);
    expect(
      arrayDepth([
        [1, 2],
        [3, 4],
      ])
    ).toBe(2);
    expect(arrayDepth([[1, 2], [3]])).toBe(1); // jagged at depth 2 -> depth 1
    expect(arrayDepth([[], []])).toBe(2);
    expect(
      arrayDepth([
        [[1], [2]],
        [[3], [4]],
      ])
    ).toBe(3);
    expect(arrayDepth(t234)).toBe(3);
    expect(arrayDepth(new DenseMatrix(2, 3))).toBe(2);
    expect(arrayDepth(new Float32Array(4))).toBe(1);
    expect(arrayDepth(tensorSymbol('A', [2, 3]))).toBe(2);
    expect(() => arrayDepth(null)).toThrow(TypeError);
  });

  it('inner matches Wolfram Inner for default multiplication/addition and custom combiners', () => {
    const prod = inner(t234, c42);
    expect(prod.shape).toEqual([2, 3, 2]);
    expectCloseNested(prod.toArray(), REF.wolfram.inner_3d_2d!);

    // Vector inner product -> rank-0 scalar
    expect(inner(Tensor.fromArray([1, 2, 3]), Tensor.fromArray([4, 5, 6])).item()).toBe(32);

    // Multi-dtype default inner (complex, bigint, bool, int32)
    const ca = complex128([new Complex(1, 1), new Complex(2, -1)]);
    const cb = complex128([new Complex(0, 1), new Complex(1, 2)]);
    expect(inner(ca, cb).item()).toEqual(new Complex(3, 4));
    expect(inner(int64([2n, 3n]), int64([4n, 5n])).item()).toBe(23n);
    expect(inner(bool([true, false]), bool([true, true])).item()).toBe(true);
    expect(inner(int32([2, 3]), int32([4, 5])).item()).toBe(23);

    // Custom Wolfram Inner[Plus, a, b, Min] (tropical min-plus matrix product)
    const A = Tensor.fromArray([
      [1, 5],
      [3, 2],
    ]);
    const B = Tensor.fromArray([
      [4, 2],
      [1, 6],
    ]);
    const trop = inner(
      A,
      B,
      (x, y) => (x as number) + (y as number),
      (vals) => Math.min(...(vals as number[]))
    );
    expect(trop.toArray()).toEqual([
      [5, 3],
      [3, 5],
    ]);

    expect(() => inner(Tensor.fromArray(1), Tensor.fromArray([1, 2]))).toThrow(RangeError);
    expect(() => inner(Tensor.zeros([2, 3]), Tensor.zeros([4, 2]))).toThrow(RangeError);
    expect(() => Reflect.apply(inner, null, [[1], [2]])).toThrow(TypeError);
  });

  it('tensorDimensions, tensorRank, and tensorTranspose (numpy & wolfram conventions) match oracles', () => {
    expect(tensorDimensions(t234)).toEqual([2, 3, 4]);
    expect(tensorRank(t234)).toBe(3);
    expect(tensorDimensions(new DenseMatrix(3, 5))).toEqual([3, 5]);
    expect(tensorDimensions(new Float64Array(7))).toEqual([7]);
    expect(tensorDimensions(42)).toEqual([]);
    expect(tensorRank(42)).toBe(0);
    expect(
      tensorDimensions([
        [1, 2],
        [3, 4],
      ])
    ).toEqual([2, 2]);
    expect(() => tensorDimensions([[1, 2], [3]])).toThrow(TypeError);

    expectCloseNested(
      tensorTranspose(t234, [1, 2, 0]).toArray(),
      REF.wolfram.tensor_transpose_numpy_3cycle!
    );
    expectCloseNested(
      tensorTranspose(t234, [1, 2, 0], { convention: 'wolfram' }).toArray(),
      REF.wolfram.tensor_transpose_wolfram_3cycle!
    );
    expect(tensorTranspose(t234).shape).toEqual([4, 3, 2]);
    expect(() =>
      Reflect.apply(tensorTranspose, null, [t234, [0, 1, 2], { convention: 'bad' }])
    ).toThrow(TypeError);
  });
});

describe('Wolfram tensor symmetries & Symmetrized* operations (#1708)', () => {
  it('constructs and compares all 5 symmetry descriptors (classes + factories)', () => {
    const s = symmetric([1, 0]);
    expect(s).toBeInstanceOf(Symmetric);
    expect(s.slots).toEqual([0, 1]);
    expect(s.equals(new Symmetric([0, 1]))).toBe(true);
    expect(s.toString()).toBe('Symmetric([0, 1])');

    const a = antisymmetric([2, 0, 1]);
    expect(a).toBeInstanceOf(Antisymmetric);
    expect(a.slots).toEqual([0, 1, 2]);
    expect(a.equals(new Antisymmetric([0, 1, 2]))).toBe(true);

    const h = hermitian([0, 1]);
    expect(h).toBeInstanceOf(Hermitian);
    expect(h.equals(new Hermitian([0, 1]))).toBe(true);

    const ah = antihermitian([0, 1]);
    expect(ah).toBeInstanceOf(Antihermitian);
    expect(ah.equals(new Antihermitian([0, 1]))).toBe(true);

    const z = zeroSymmetric();
    expect(z).toBeInstanceOf(ZeroSymmetric);
    expect(z.equals(new ZeroSymmetric())).toBe(true);

    expect(() => symmetric([])).toThrow(RangeError);
    expect(() => antisymmetric([0, 0])).toThrow(RangeError);
    expect(() => hermitian([-1, 0])).toThrow(RangeError);
  });

  it('symmetrizedIndependentComponents & symmetrizedDependentComponents match exact combinatorics', () => {
    // Symmetric 3x3 -> 6 independent components
    const symInd = symmetrizedIndependentComponents([3, 3], symmetric([0, 1]));
    expect(symInd).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 2],
    ]);
    // Symmetric 3x3x3 -> C(3+3-1, 3) = 10
    expect(symmetrizedIndependentComponents([3, 3, 3], symmetric([0, 1, 2])).length).toBe(10);

    // Antisymmetric 3x3 -> 3; 4x4x4 -> C(4, 3) = 4
    expect(symmetrizedIndependentComponents([3, 3], antisymmetric([0, 1]))).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
    expect(symmetrizedIndependentComponents([4, 4, 4], antisymmetric([0, 1, 2]))).toEqual([
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3],
    ]);

    // Hermitian & Antihermitian 3x3 -> 6 independent components (diagonals real / purely imaginary)
    expect(symmetrizedIndependentComponents([3, 3], hermitian([0, 1])).length).toBe(6);
    expect(symmetrizedIndependentComponents([3, 3], antihermitian([0, 1])).length).toBe(6);
    // ZeroSymmetric -> 0
    expect(symmetrizedIndependentComponents([3, 3], zeroSymmetric())).toEqual([]);

    // Riemann-like composite symmetry: [Antisymmetric([0,1]), Antisymmetric([2,3]), pair-swap [2,3,0,1]]
    const riemannPair: TensorSymmetryGenerator = { perm: [2, 3, 0, 1], sign: 1 };
    const riemannSym = [antisymmetric([0, 1]), antisymmetric([2, 3]), riemannPair];
    expect(symmetrizedIndependentComponents([3, 3, 3, 3], riemannSym).length).toBe(6);
    expect(symmetrizedIndependentComponents([4, 4, 4, 4], riemannSym).length).toBe(21);

    // Dependent components
    expect(symmetrizedDependentComponents([0, 1], antisymmetric([0, 1]))).toEqual([
      { index: [0, 1], sign: 1, conjugate: false },
      { index: [1, 0], sign: -1, conjugate: false },
    ]);
    expect(symmetrizedDependentComponents([0, 0], antisymmetric([0, 1]))).toEqual([]);
    expect(symmetrizedDependentComponents([0, 1], hermitian([0, 1]))).toEqual([
      { index: [0, 1], sign: 1, conjugate: false },
      { index: [1, 0], sign: 1, conjugate: true },
    ]);
    expect(symmetrizedDependentComponents([0, 1], antihermitian([0, 1]))).toEqual([
      { index: [0, 1], sign: 1, conjugate: false },
      { index: [1, 0], sign: -1, conjugate: true },
    ]);
    expect(symmetrizedDependentComponents([0, 1, 2], antisymmetric([0, 1, 2])).length).toBe(6);
  });

  it('tensorSymmetry detects ZeroSymmetric, Symmetric, Antisymmetric, Hermitian, Antihermitian, and composite symmetries', () => {
    expect(tensorSymmetry(Tensor.zeros([3, 3]))).toBeInstanceOf(ZeroSymmetric);
    const symM = Tensor.fromArray([
      [1, 2, 3],
      [2, 4, 5],
      [3, 5, 6],
    ]);
    expect((tensorSymmetry(symM) as Symmetric).equals(symmetric([0, 1]))).toBe(true);

    const antiM = Tensor.fromArray([
      [0, 2, -3],
      [-2, 0, 5],
      [3, -5, 0],
    ]);
    expect((tensorSymmetry(antiM) as Antisymmetric).equals(antisymmetric([0, 1]))).toBe(true);

    // Levi-Civita 3D -> Antisymmetric([0, 1, 2])
    expect(
      (tensorSymmetry(leviCivitaTensor(3)) as Antisymmetric).equals(antisymmetric([0, 1, 2]))
    ).toBe(true);

    // Hermitian complex matrix
    const hermM = complex128([
      [new Complex(2, 0), new Complex(1, 3)],
      [new Complex(1, -3), new Complex(5, 0)],
    ]);
    expect((tensorSymmetry(hermM) as Hermitian).equals(hermitian([0, 1]))).toBe(true);

    // Antihermitian complex matrix
    const antiHermM = complex128([
      [new Complex(0, 2), new Complex(1, 3)],
      [new Complex(-1, 3), new Complex(0, -4)],
    ]);
    expect((tensorSymmetry(antiHermM) as Antihermitian).equals(antihermitian([0, 1]))).toBe(true);

    // Non-symmetric matrix -> []
    expect(
      tensorSymmetry(
        Tensor.fromArray([
          [1, 2],
          [3, 4],
        ])
      )
    ).toEqual([]);

    // Composite rank-4 tensor: Antisymmetric([0, 1]) x Antisymmetric([2, 3]) + pair exchange
    const riemann = Tensor.einsum('ij,kl->ijkl', antiM, antiM);
    const rSym = tensorSymmetry(riemann);
    expect(Array.isArray(rSym)).toBe(true);
    expect((rSym as ReadonlyArray<unknown>).length).toBe(3);
  });

  it('symmetrizedArrayRules & symmetrizedReplacePart round-trip and propagate symmetry cleanly', () => {
    const lc3 = leviCivitaTensor(3);
    const rules = symmetrizedArrayRules(lc3);
    expect(rules).toEqual([{ index: [0, 1, 2], value: 1 }]);

    // Build antisymmetric 3x3 from zeros using symmetrizedReplacePart
    const built = symmetrizedReplacePart(
      Tensor.zeros([3, 3]),
      [
        { index: [0, 1], value: 4 },
        { index: [2, 0], value: -7 }, // non-canonical position propagates to [0, 2] = +7
      ],
      antisymmetric([0, 1])
    );
    expect(built.toArray()).toEqual([
      [0, 4, 7],
      [-4, 0, 0],
      [-7, 0, 0],
    ]);
    expect(symmetrizedArrayRules(built)).toEqual([
      { index: [0, 1], value: 4 },
      { index: [0, 2], value: 7 },
    ]);

    // Hermitian replace propagates conjugate
    const h0 = Tensor.zeros([2, 2], 'complex128');
    const h1 = symmetrizedReplacePart(
      h0,
      [
        { index: [0, 0], value: new Complex(3, 0) },
        { index: [0, 1], value: new Complex(1, -2) },
      ],
      hermitian([0, 1])
    );
    expect(h1.get(1, 0)).toEqual(new Complex(1, 2));

    // Rejects symmetry violations
    expect(() =>
      symmetrizedReplacePart(
        Tensor.zeros([3, 3]),
        { index: [1, 1], value: 5 },
        antisymmetric([0, 1])
      )
    ).toThrow(RangeError);
    expect(() =>
      symmetrizedReplacePart(h0, { index: [0, 0], value: new Complex(1, 2) }, hermitian([0, 1]))
    ).toThrow(RangeError);
    expect(() =>
      symmetrizedReplacePart(h0, { index: [0, 0], value: new Complex(1, 0) }, antihermitian([0, 1]))
    ).toThrow(RangeError);
    expect(() =>
      symmetrizedReplacePart(Tensor.zeros([2, 2]), { index: [0, 0], value: 1 }, zeroSymmetric())
    ).toThrow(RangeError);
  });
});

describe('Symbolic TensorExpand & TensorReduce (exact + numeric sample verification, #1708)', () => {
  const S = tensorSymbol('S', [3, 3], symmetric([0, 1]));
  const A = tensorSymbol('A', [3, 3], antisymmetric([0, 1]));
  const M = tensorSymbol('M', [3, 3]);
  const N = tensorSymbol('N', [3, 3]);
  const E = tensorSymbol('E', [3, 3, 3], antisymmetric([0, 1, 2]));
  const u = tensorSymbol('u', [3]);
  const v = tensorSymbol('v', [3]);

  // Concrete numerical bindings satisfying each declared symmetry
  const bindings = {
    S: Tensor.fromArray([
      [2, -1, 4],
      [-1, 3, 0.5],
      [4, 0.5, -2],
    ]),
    A: Tensor.fromArray([
      [0, 1.5, -3],
      [-1.5, 0, 2.5],
      [3, -2.5, 0],
    ]),
    M: Tensor.fromArray([
      [1, 2, -1],
      [0.5, -3, 4],
      [2, 1.5, -0.5],
    ]),
    N: Tensor.fromArray([
      [-2, 1, 3],
      [4, 0.5, -1],
      [1.5, -2, 2],
    ]),
    E: leviCivitaTensor(3),
    u: Tensor.fromArray([1.5, -2, 3]),
    v: Tensor.fromArray([-0.5, 4, 1]),
  };

  function expectSymbolicMatchesNumeric(expr: ReturnType<typeof tensorReduce>): void {
    const reduced = tensorReduce(expr);
    const valOrig = evaluateTensorExpr(expr, bindings);
    const valRed = evaluateTensorExpr(reduced, bindings);
    expect(valRed.shape).toEqual(valOrig.shape);
    expectCloseNested(valRed.toArray(), valOrig.toArray() as EncodedValue, 1e-11);
  }

  it('tensorExpand distributes products, transposes, and contractions over sums and pulls out scalars', () => {
    // (2*M + N) ⊗ u -> 2*(M⊗u) + N⊗u
    const expr = tensorProduct(tensorAdd(tensorScale(2, M), N), u);
    const exp = tensorExpand(expr);
    expect(exp.kind).toBe('add');
    if (exp.kind === 'add') expect(exp.terms.length).toBe(2);
    expect(tensorDimensions(exp)).toEqual([3, 3, 3]);
    expect(tensorRank(exp)).toBe(3);

    // Numeric check
    const v1 = evaluateTensorExpr(expr, bindings);
    const v2 = evaluateTensorExpr(exp, bindings);
    expectCloseNested(v2.toArray(), v1.toArray() as EncodedValue, 1e-12);

    // Concrete Tensor pass-through
    const concrete = bindings.M;
    expect(tensorExpand(concrete).toArray()).toEqual(concrete.toArray());
  });

  it('tensorReduce proves fundamental symmetry and trace identities symbolically and numerically', () => {
    // 1. S^T = S => S + S^T = 2*S
    const symSum = tensorAdd(S, tensorTranspose(S, [1, 0]));
    const symRed = tensorReduce(symSum);
    expect(symRed).toEqual({ kind: 'scale', factor: 2, expr: S });
    expectSymbolicMatchesNumeric(symSum);

    // 2. A^T = -A => A + A^T = 0
    const antiSum = tensorAdd(A, tensorTranspose(A, [1, 0]));
    expect(tensorReduce(antiSum)).toEqual({ kind: 'zero', dims: [3, 3] });
    expectSymbolicMatchesNumeric(antiSum);

    // 3. Even / odd permutations of rank-3 antisymmetric tensor E
    expect(tensorReduce(tensorTranspose(E, [1, 2, 0]))).toEqual(E);
    expect(tensorReduce(tensorTranspose(E, [0, 2, 1]))).toEqual({
      kind: 'scale',
      factor: -1,
      expr: E,
    });
    expectSymbolicMatchesNumeric(tensorTranspose(E, [1, 2, 0]));
    expectSymbolicMatchesNumeric(tensorTranspose(E, [0, 2, 1]));

    // 4. Trace of antisymmetric matrix vanishes: Tr(A) = 0
    const trA = tensorContract(A, [[0, 1]]);
    expect(tensorReduce(trA)).toEqual({ kind: 'zero', dims: [] });
    expectSymbolicMatchesNumeric(trA);

    // 5. Double contraction of symmetric and antisymmetric vanishes: S_{ij} A_{ij} = 0
    const sa = tensorContract(tensorProduct(S, A), [
      [0, 2],
      [1, 3],
    ]);
    expect(tensorReduce(sa)).toEqual({ kind: 'zero', dims: [] });
    expectSymbolicMatchesNumeric(sa);

    // 6. Tr(M^T) - Tr(M) = 0 for arbitrary non-symmetric M
    const trDiff = tensorAdd(
      tensorContract(tensorTranspose(M, [1, 0]), [[0, 1]]),
      tensorScale(-1, tensorContract(M, [[0, 1]]))
    );
    expect(tensorReduce(trDiff)).toEqual({ kind: 'zero', dims: [] });
    expectSymbolicMatchesNumeric(trDiff);

    // 7. Tr(MN) - Tr(NM) = 0 for arbitrary M, N
    const trMN = tensorContract(tensorProduct(M, N), [
      [1, 2],
      [0, 3],
    ]);
    const trNM = tensorContract(tensorProduct(N, M), [
      [1, 2],
      [0, 3],
    ]);
    const trComm = tensorAdd(trMN, tensorScale(-1, trNM));
    expect(tensorReduce(trComm)).toEqual({ kind: 'zero', dims: [] });
    expectSymbolicMatchesNumeric(trComm);

    // 8. (M N)^T - N^T M^T = 0
    const mnT = tensorTranspose(tensorContract(tensorProduct(M, N), [[1, 2]]), [1, 0]);
    const nTmT = tensorContract(
      tensorProduct(tensorTranspose(N, [1, 0]), tensorTranspose(M, [1, 0])),
      [[1, 2]]
    );
    const transProd = tensorAdd(mnT, tensorScale(-1, nTmT));
    expect(tensorReduce(transProd)).toEqual({ kind: 'zero', dims: [3, 3] });
    expectSymbolicMatchesNumeric(transProd);

    // 9. Transpose(u ⊗ v, [1, 0]) - (v ⊗ u) = 0
    const uvDiff = tensorAdd(
      tensorTranspose(tensorProduct(u, v), [1, 0]),
      tensorScale(-1, tensorProduct(v, u))
    );
    expect(tensorReduce(uvDiff)).toEqual({ kind: 'zero', dims: [3, 3] });
    expectSymbolicMatchesNumeric(uvDiff);

    // 10. ZeroSymmetric factor eliminates whole product
    const Z = tensorSymbol('Z', [3, 3], zeroSymmetric());
    expect(tensorReduce(tensorProduct(Z, M))).toEqual({ kind: 'zero', dims: [3, 3, 3, 3] });
    expect(tensorSymmetry(S)).toEqual(symmetric([0, 1]));
  });

  it('validates concrete tensorContract and symbolic error paths', () => {
    expect(tensorContract(bindings.M, [[0, 1]]).item()).toBeCloseTo(1 - 3 - 0.5, 12);
    expect(tensorContract(bindings.M, []).toArray()).toEqual(bindings.M.toArray());
    expect(() => tensorContract(bindings.M, [[0, 0]])).toThrow(RangeError);
    expect(() => tensorAdd(S, u)).toThrow(RangeError);
    expect(() => evaluateTensorExpr(S, {})).toThrow(/missing Tensor binding/);
    expect(() => evaluateTensorExpr(S, { S: Tensor.zeros([2, 2]) })).toThrow(RangeError);
  });
});
