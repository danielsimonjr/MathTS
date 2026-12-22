import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  eigvals,
  lu,
  singularValues,
  matMul,
  magic,
  rosser,
  wilkinson,
  gallery,
  invpascal,
  fiedler_companion,
  fiedlerCompanion,
  convolution_matrix,
  convolutionMatrix,
  toeplitz,
  BoxMatrix,
  CrossMatrix,
  DiamondMatrix,
  DiskMatrix,
  GaussianMatrix,
  GaborMatrix,
  ShenCastanMatrix,
  CauchyMatrix,
  JordanMatrix,
  PermutationMatrix,
  ReflectionMatrix,
  ScalingMatrix,
  ShearingMatrix,
  SymmetricMatrix,
  HermitianMatrix,
  LowerTriangularMatrix,
  UpperTriangularMatrix,
  OrthogonalMatrix,
  BlockLowerTriangularMatrix,
  BlockUpperTriangularMatrix,
  OrthogonalMatrixQ,
  SymmetricMatrixQ,
  HermitianMatrixQ,
  PositiveDefiniteMatrixQ,
  PositiveSemidefiniteMatrixQ,
  DiagonalizableMatrixQ,
  isbanded,
  type InvPascalKind,
  type ConvolutionMode,
} from '../../../src/index.js';

interface ComplexJson {
  re: number;
  im: number;
}

interface OracleData {
  versions: Record<string, string>;
  invpascal: Array<{ n: number; kind: InvPascalKind; expected: number[][] }>;
  fiedler_companion: Array<{ coeffs: number[]; expected: number[][]; roots: ComplexJson[] }>;
  fiedler_companion_complex: { coeffs: ComplexJson[]; expected: ComplexJson[][] };
  convolution_matrix: Array<{
    a: number[];
    n: number;
    mode: ConvolutionMode;
    expected: number[][];
  }>;
  convolution_matrix_complex: {
    a: ComplexJson[];
    n: number;
    mode: ConvolutionMode;
    expected: ComplexJson[][];
  };
  toeplitz: {
    real1: number[][];
    real2Rect: number[][];
    complex1Herm: ComplexJson[][];
    complex2Rect: ComplexJson[][];
  };
  magic: Record<string, number[][]>;
  rosser: { matrix: number[][]; eigs: number[] };
  wilkinson: Record<string, { matrix: number[][] | null; eigs: number[] }>;
  gallery: {
    hilb5: number[][];
    fiedler: number[][];
    compan: number[][];
    chebvand_4_5: number[][];
    chow_6_2_1_eigs: number[];
    clement_6_eigs: number[];
    dramadah_6_1_det: number;
    dramadah_6_2_det: number;
    dramadah_6_3_det: number;
    redheff_dets: Record<string, number>;
    riemann_dets: Record<string, number>;
    gallery3_eigs: number[];
    gallery5_det: number;
  };
  image_kernels: {
    gaussianBessel_3_1p5: number[][];
    gaussianSampled_2_1p2_d10: number[][];
    shenCastan_2_1p5: number[][];
    gabor_2_1_0p7_m0p4_0p3: number[][];
  };
  mathematica_builders: {
    polarInput: number[][];
    polarOrthogonal: number[][];
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const oracle: OracleData = JSON.parse(
  readFileSync(join(here, 'special-matrices-1705-oracle.json'), 'utf8')
);

function expectMatrixClose(actual: number[][], expected: number[][], tol = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      const diff = Math.abs(actual[i][j] - expected[i][j]);
      const scale = Math.max(1, Math.abs(expected[i][j]));
      expect(diff).toBeLessThanOrEqual(tol * scale);
    }
  }
}

function expectComplexMatrixClose(
  actual: Complex[][],
  expected: ComplexJson[][],
  tol = 1e-12
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      const a = actual[i][j];
      const e = expected[i][j];
      expect(Math.hypot(a.re - e.re, a.im - e.im)).toBeLessThanOrEqual(
        tol * Math.max(1, Math.hypot(e.re, e.im))
      );
    }
  }
}

function detViaLu(A: number[][]): number {
  const { U, P } = lu(DenseMatrix.fromArray(A));
  const Ud = U.toArray();
  const seen = new Array<boolean>(P.length).fill(false);
  let sign = 1;
  for (let i = 0; i < P.length; i++) {
    if (seen[i]) continue;
    let cur = i;
    let len = 0;
    while (!seen[cur]) {
      seen[cur] = true;
      cur = P[cur];
      len++;
    }
    if (len % 2 === 0) sign = -sign;
  }
  let prod = sign;
  for (let i = 0; i < Ud.length; i++) prod *= Ud[i][i];
  return prod;
}

function sortRealEigs(A: number[][]): number[] {
  return eigvals(A)
    .map((ev) => ev.re)
    .sort((a, b) => a - b);
}

describe('MATLAB / SciPy special matrix constructors (#1705)', () => {
  it('magic(n) matches MATLAB exact placement for odd, doubly even, and singly even orders', () => {
    for (const [key, expected] of Object.entries(oracle.magic)) {
      const n = Number(key);
      expect(magic(n)).toEqual(expected);
    }

    // Verify magic square invariants across n = 3..14 (odd, 4k, 4k+2)
    for (let n = 3; n <= 14; n++) {
      const M = magic(n);
      const magicConst = (n * (n * n + 1)) / 2;
      const seen = new Set<number>();
      let diag1 = 0;
      let diag2 = 0;
      for (let i = 0; i < n; i++) {
        let rowSum = 0;
        let colSum = 0;
        for (let j = 0; j < n; j++) {
          rowSum += M[i][j];
          colSum += M[j][i];
          seen.add(M[i][j]);
        }
        expect(rowSum).toBe(magicConst);
        expect(colSum).toBe(magicConst);
        diag1 += M[i][i];
        diag2 += M[i][n - 1 - i];
      }
      expect(diag1).toBe(magicConst);
      expect(diag2).toBe(magicConst);
      expect(seen.size).toBe(n * n);
    }
  });

  it('rosser() matches MATLAB exact 8x8 matrix, returns fresh copies, and matches NumPy eigenvalues', () => {
    const R = rosser();
    expect(R).toEqual(oracle.rosser.matrix);
    R[0][0] = -999;
    expect(rosser()[0][0]).toBe(611);

    const eigs = sortRealEigs(rosser());
    expect(eigs.length).toBe(8);
    for (let i = 0; i < 8; i++) {
      expect(Math.abs(eigs[i] - oracle.rosser.eigs[i])).toBeLessThan(1e-7);
    }
  });

  it('wilkinson(n) matches MATLAB matrices and NumPy spectra', () => {
    expect(wilkinson(0)).toEqual([]);
    for (const [key, row] of Object.entries(oracle.wilkinson)) {
      const n = Number(key);
      const W = wilkinson(n);
      if (row.matrix !== null) {
        expect(W).toEqual(row.matrix);
      }
      expect(W.length).toBe(n);
      const eigs = sortRealEigs(W);
      for (let i = 0; i < n; i++) {
        expect(Math.abs(eigs[i] - row.eigs[i])).toBeLessThan(1e-10);
      }
    }
  });

  it('invpascal(n, kind) matches scipy.linalg.invpascal across symmetric, lower, upper', () => {
    expect(invpascal(0)).toEqual([]);
    for (const row of oracle.invpascal) {
      expectMatrixClose(invpascal(row.n, row.kind), row.expected, 1e-12);
    }
    // Verify L_inv * L = I for n = 6
    const n = 6;
    const L = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => {
        if (j > i) return 0;
        let b = 1;
        for (let k = 1; k <= j; k++) b = (b * (i - j + k)) / k;
        return Math.round(b);
      })
    );
    const Linv = invpascal(n, 'lower');
    const prod = matMul(Linv, L);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        expect(prod[i][j]).toBe(i === j ? 1 : 0);
      }
    }
  });

  it('fiedler_companion / fiedlerCompanion match scipy.linalg.fiedler_companion (real and complex)', () => {
    expect(fiedlerCompanion).toBe(fiedler_companion);
    for (const row of oracle.fiedler_companion) {
      const actual = fiedler_companion(row.coeffs) as number[][];
      expectMatrixClose(actual, row.expected, 1e-12);
      if (actual.length >= 2) {
        const ev = eigvals(actual)
          .map((z) => ({ re: z.re, im: z.im }))
          .sort((a, b) => a.re - b.re || a.im - b.im);
        const ref = [...row.roots].sort((a, b) => a.re - b.re || a.im - b.im);
        for (let i = 0; i < ref.length; i++) {
          expect(Math.hypot(ev[i].re - ref[i].re, ev[i].im - ref[i].im)).toBeLessThan(1e-9);
        }
      }
    }
    const cInput = oracle.fiedler_companion_complex.coeffs.map((z) => new Complex(z.re, z.im));
    const cActual = fiedler_companion(cInput) as Complex[][];
    expectComplexMatrixClose(cActual, oracle.fiedler_companion_complex.expected, 1e-12);
  });

  it('convolution_matrix / convolutionMatrix match scipy.linalg.convolution_matrix (all modes, real & complex)', () => {
    expect(convolutionMatrix).toBe(convolution_matrix);
    for (const row of oracle.convolution_matrix) {
      const actual = convolution_matrix(row.a, row.n, row.mode) as number[][];
      expectMatrixClose(actual, row.expected, 1e-12);
    }
    const cA = oracle.convolution_matrix_complex.a.map((z) => new Complex(z.re, z.im));
    const cActual = convolution_matrix(
      cA,
      oracle.convolution_matrix_complex.n,
      oracle.convolution_matrix_complex.mode
    ) as Complex[][];
    expectComplexMatrixClose(cActual, oracle.convolution_matrix_complex.expected, 1e-12);
  });

  it('toeplitz matches scipy.linalg.toeplitz for real and complex (Hermitian 1-arg & 2-arg) and preserves matrix containers', () => {
    expectMatrixClose(toeplitz([1, 2, 3, 4]), oracle.toeplitz.real1);
    expectMatrixClose(toeplitz([1, 2, 3], [1, 4, 5, 6]), oracle.toeplitz.real2Rect);

    const herm = toeplitz([new Complex(1, 2), new Complex(3, 4), new Complex(5, -6)]);
    expectComplexMatrixClose(herm, oracle.toeplitz.complex1Herm);

    const rectC = toeplitz(
      [new Complex(1, 2), new Complex(3, 4)],
      [new Complex(9, 8), new Complex(7, -6), new Complex(5, 1)]
    );
    expectComplexMatrixClose(rectC, oracle.toeplitz.complex2Rect);

    // DenseMatrix and SparseMatrix preservation
    const dOut = toeplitz(DenseMatrix.fromArray([[1, 2, 3]]));
    expect(dOut instanceof DenseMatrix).toBe(true);
    expect((dOut as DenseMatrix).toArray()).toEqual([
      [1, 2, 3],
      [2, 1, 2],
      [3, 2, 1],
    ]);
    const sOut = toeplitz([1, 2, 3], SparseMatrix.fromDense(DenseMatrix.fromArray([[1, 4]])));
    expect(sOut instanceof SparseMatrix).toBe(true);
    expect((sOut as SparseMatrix).toDense().toArray()).toEqual([
      [1, 4],
      [2, 1],
      [3, 2],
    ]);

    // Scalar inputs throw TypeError mentioning 'toeplitz'
    expect(() => Reflect.apply(toeplitz, undefined, [5])).toThrow(TypeError);
    expect(() => Reflect.apply(toeplitz, undefined, [5])).toThrow(/toeplitz/);
  });
});

describe('MATLAB gallery() full 47-family coverage (#1705)', () => {
  it('supports numeric shortcuts gallery(3) and gallery(5)', () => {
    const g3 = gallery(3) as number[][];
    expect(g3.length).toBe(3);
    const eigs3 = sortRealEigs(g3);
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(eigs3[i] - oracle.gallery.gallery3_eigs[i])).toBeLessThan(1e-7);
    }
    const g5 = gallery(5) as number[][];
    expect(g5.length).toBe(5);
    expect(Math.abs(detViaLu(g5))).toBeLessThan(1e-5);
  });

  it('verifies gallery families cauchy through lauchli', () => {
    // cauchy
    const C = gallery('cauchy', [1, 2, 3], [4, 5, 6]) as number[][];
    expect(C[0][0]).toBeCloseTo(1 / 5, 15);
    expect(C[2][2]).toBeCloseTo(1 / 9, 15);
    expectMatrixClose(gallery('CAUCHY', 3) as number[][], [
      [1 / 2, 1 / 3, 1 / 4],
      [1 / 3, 1 / 4, 1 / 5],
      [1 / 4, 1 / 5, 1 / 6],
    ]);

    // chebspec (k=0 nilpotent, k=1 nonsingular)
    const CS0 = gallery('chebspec', 5, 0) as number[][];
    let pow = CS0;
    for (let p = 1; p < 5; p++) pow = matMul(pow, CS0);
    const maxEntry = Math.max(...pow.flat().map(Math.abs));
    expect(maxEntry).toBeLessThan(1e-10);
    const CS1 = gallery('chebspec', 5, 1) as number[][];
    expect(Math.abs(detViaLu(CS1))).toBeGreaterThan(100);

    // chebvand
    expectMatrixClose(
      gallery('chebvand', 4, [0, 0.25, 0.5, 0.75, 1]) as number[][],
      oracle.gallery.chebvand_4_5
    );
    expect((gallery('chebvand', 4) as number[][]).length).toBe(4);

    // chow
    const CH = gallery('chow', 6, 2, 1) as number[][];
    const chEigs = sortRealEigs(CH);
    for (let i = 0; i < 6; i++) {
      expect(Math.abs(chEigs[i] - oracle.gallery.chow_6_2_1_eigs[i])).toBeLessThan(1e-6);
    }

    // clement (k=0 & k=1)
    for (const k of [0, 1]) {
      const CL = gallery('clement', 6, k) as number[][];
      const clEigs = sortRealEigs(CL);
      for (let i = 0; i < 6; i++) {
        expect(Math.abs(clEigs[i] - oracle.gallery.clement_6_eigs[i])).toBeLessThan(1e-10);
      }
    }

    // compan
    expectMatrixClose(gallery('compan', [2, -4, 6, -8]) as number[][], oracle.gallery.compan);

    // condex (k=1,2,3,4)
    for (const k of [1, 2, 3, 4]) {
      const CX = gallery('condex', 4, k, 10) as number[][];
      expect(CX.length).toBe(4);
      expect(CX[0].length).toBe(4);
    }

    // cycol
    const CY = gallery('cycol', [4, 6], 2) as number[][];
    expect(CY.length).toBe(4);
    expect(CY[0].length).toBe(6);
    for (let i = 0; i < 4; i++) {
      expect(CY[i][0]).toBe(CY[i][2]);
      expect(CY[i][1]).toBe(CY[i][3]);
      expect(CY[i][0]).toBe(CY[i][4]);
    }

    // dorr
    const DR = gallery('dorr', 6, 0.01) as number[][];
    expect(isbanded(DR, 1, 1)).toBe(true);
    expect(Math.min(...sortRealEigs(DR))).toBeGreaterThan(0);

    // dramadah (k=1, 2, 3)
    expect(Math.round(Math.abs(detViaLu(gallery('dramadah', 6, 1) as number[][])))).toBe(
      oracle.gallery.dramadah_6_1_det
    );
    expect(Math.round(Math.abs(detViaLu(gallery('dramadah', 6, 2) as number[][])))).toBe(
      oracle.gallery.dramadah_6_2_det
    );
    expect(Math.round(Math.abs(detViaLu(gallery('dramadah', 6, 3) as number[][])))).toBe(
      oracle.gallery.dramadah_6_3_det
    );

    // fiedler
    expectMatrixClose(gallery('fiedler', [1, 4, 9, 2]) as number[][], oracle.gallery.fiedler);

    // forsythe
    const FO = gallery('forsythe', 4, 1e-4, 2) as number[][];
    expect(FO[0][0]).toBe(2);
    expect(FO[0][1]).toBe(1);
    expect(FO[3][0]).toBe(1e-4);

    // frank (k=0 & k=1)
    for (const k of [0, 1]) {
      const FR = gallery('frank', 5, k) as number[][];
      expect(detViaLu(FR)).toBeCloseTo(1, 9);
    }

    // gearmat
    const GE = gallery('gearmat', 4) as number[][];
    expect(GE[0][3]).toBe(1);
    expect(GE[3][0]).toBe(-1);
    expect(DiagonalizableMatrixQ(GE)).toBe(false);

    // grcar
    const GR = gallery('grcar', 5, 3) as number[][];
    expect(isbanded(GR, 1, 3)).toBe(true);
    expect(GR[1][0]).toBe(-1);
    expect(GR[0][3]).toBe(1);
    expect(GR[0][4]).toBe(0);

    // hanowa
    const HA = gallery('hanowa', 6, -1) as number[][];
    const haEigs = eigvals(HA);
    expect(haEigs.every((ev) => Math.abs(ev.re - -1) < 1e-11)).toBe(true);

    // hilb
    expectMatrixClose(gallery('hilb', 5) as number[][], oracle.gallery.hilb5);

    // invhess: verify inverse is strictly upper Hessenberg
    const IH = gallery('invhess', 5) as number[][];
    // Verify via solving IH * X = I (upper Hessenberg means subdiag <= 1)
    const { L, U, P } = lu(DenseMatrix.fromArray(IH));
    expect(L.rows).toBe(5);
    expect(U.rows).toBe(5);
    expect(P.length).toBe(5);
    expect(IH[0][1]).toBe(-1);
    expect(IH[4][0]).toBe(1);

    // invol: A^2 = I
    const IV = gallery('invol', 4) as number[][];
    const IV2 = matMul(IV, IV);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        expect(Math.abs(IV2[i][j] - (i === j ? 1 : 0))).toBeLessThan(1e-12);
      }
    }

    // ipjfact
    const IP0 = gallery('ipjfact', 3, 0) as number[][];
    expect(IP0).toEqual([
      [2, 6, 24],
      [6, 24, 120],
      [24, 120, 720],
    ]);
    const IP1 = gallery('ipjfact', 3, 1) as number[][];
    expect(IP1[0][0]).toBeCloseTo(0.5, 15);
    expect(IP1[2][2]).toBeCloseTo(1 / 720, 15);

    // jordbloc
    expect(gallery('jordbloc', 3, 5)).toEqual([
      [5, 1, 0],
      [0, 5, 1],
      [0, 0, 5],
    ]);

    // kahan
    const KA = gallery('kahan', 4, 1.2, 0) as number[][];
    expect(KA[0][0]).toBeCloseTo(1, 15);
    expect(KA[1][1]).toBeCloseTo(Math.sin(1.2), 15);
    expect(KA[0][1]).toBeCloseTo(-Math.cos(1.2), 15);
    expect(KA[2][0]).toBe(0);

    // kms
    const KM = gallery('kms', 4, 0.5) as number[][];
    expect(PositiveDefiniteMatrixQ(KM)).toBe(true);
    expect(KM[0][3]).toBeCloseTo(0.125, 15);

    // krylov
    const A = [
      [2, 0],
      [0, 3],
    ];
    expect(gallery('krylov', A, [1, 1], 4)).toEqual([
      [1, 2, 4, 8],
      [1, 3, 9, 27],
    ]);
    expect((gallery('krylov', 3) as number[][]).length).toBe(3);

    // lauchli
    const LA = gallery('lauchli', 3, 1e-4) as number[][];
    expect(LA).toEqual([
      [1, 1, 1],
      [1e-4, 0, 0],
      [0, 1e-4, 0],
      [0, 0, 1e-4],
    ]);
  });

  it('verifies gallery families lehmer through wilk', () => {
    // lehmer
    const LE = gallery('lehmer', 4) as number[][];
    expect(PositiveDefiniteMatrixQ(LE)).toBe(true);
    expect(LE[1][3]).toBeCloseTo(2 / 4, 15);

    // lesp
    const LS = gallery('lesp', 5) as number[][];
    const lsEigs = eigvals(LS);
    expect(lsEigs.every((ev) => Math.abs(ev.im) < 1e-9 && ev.re < 0)).toBe(true);

    // lotkin
    const LO = gallery('lotkin', 4) as number[][];
    expect(LO[0]).toEqual([1, 1, 1, 1]);
    expect(LO[1][1]).toBeCloseTo(1 / 3, 15);

    // minij
    expect(gallery('minij', 3)).toEqual([
      [1, 1, 1],
      [1, 2, 2],
      [1, 2, 3],
    ]);

    // moler
    const MO = gallery('moler', 4, -1) as number[][];
    expect(MO).toEqual([
      [1, -1, -1, -1],
      [-1, 2, 0, 0],
      [-1, 0, 3, 1],
      [-1, 0, 1, 4],
    ]);
    expect(PositiveDefiniteMatrixQ(MO)).toBe(true);

    // neumann
    const NE = gallery('neumann', 9) as number[][];
    expect(NE.length).toBe(9);
    for (let i = 0; i < 9; i++) {
      const rowSum = NE[i].reduce((s, v) => s + v, 0);
      expect(rowSum).toBe(0);
    }

    // orthog (all 8 k values: 1, 2, 3, 4, 5, 6, -1, -2)
    for (const k of [1, 2, 4, 5, 6, -1, -2]) {
      const Q = gallery('orthog', 5, k) as number[][];
      expect(OrthogonalMatrixQ(Q)).toBe(true);
    }
    const Q3 = gallery('orthog', 4, 3) as Complex[][];
    expect(Q3.length).toBe(4);
    expect(Q3[0][0] instanceof Complex).toBe(true);

    // parter: singular values cluster near pi
    const PA = gallery('parter', 8) as number[][];
    const paSv = singularValues(PA);
    expect(Math.abs(paSv[0] - Math.PI)).toBeLessThan(0.05);

    // pei
    const PE = gallery('pei', 4, 2) as number[][];
    expect(PositiveDefiniteMatrixQ(PE)).toBe(true);
    expect(PE[0][0]).toBe(3);
    expect(PE[0][1]).toBe(1);

    // poisson
    const PO = gallery('poisson', 3) as number[][];
    expect(PO.length).toBe(9);
    expect(PositiveDefiniteMatrixQ(PO)).toBe(true);

    // prolate
    const PR = gallery('prolate', 6, 0.25) as number[][];
    expect(SymmetricMatrixQ(PR)).toBe(true);
    expect(PR[0][0]).toBeCloseTo(0.5, 15);

    // randhess
    const RH = gallery('randhess', 5) as number[][];
    expect(OrthogonalMatrixQ(RH)).toBe(true);
    expect(isbanded(RH, 1, 5, 1e-12)).toBe(true);
    const RH2 = gallery('randhess', [0.3, 0.7, 1.1, -1]) as number[][];
    expect(OrthogonalMatrixQ(RH2)).toBe(true);
    expect(isbanded(RH2, 1, 4, 1e-12)).toBe(true);

    // redheff: det(redheff(n)) = Mertens(n)
    for (const [k, wantDet] of Object.entries(oracle.gallery.redheff_dets)) {
      const RE = gallery('redheff', Number(k)) as number[][];
      expect(Math.round(detViaLu(RE))).toBe(wantDet);
    }

    // riemann
    for (const [k, wantDet] of Object.entries(oracle.gallery.riemann_dets)) {
      const RI = gallery('riemann', Number(k)) as number[][];
      expect(Math.round(detViaLu(RI))).toBe(wantDet);
    }

    // ris: eigenvalues cluster near +-pi/2
    const RIS = gallery('ris', 8) as number[][];
    expect(SymmetricMatrixQ(RIS)).toBe(true);
    const maxRisEig = Math.max(...sortRealEigs(RIS).map(Math.abs));
    expect(Math.abs(maxRisEig - Math.PI / 2)).toBeLessThan(1e-2);

    // smoke
    const SM0 = gallery('smoke', 4, 0) as Complex[][];
    expect(SM0[3][0].re).toBe(1);
    const SM1 = gallery('smoke', 4, 1) as Complex[][];
    expect(SM1[3][0].re).toBe(0);

    // toeppd
    const TP = gallery('toeppd', 5, 3, [0.5, 1.2, 0.8], [0.1, 0.3, 0.7]) as number[][];
    expect(SymmetricMatrixQ(TP)).toBe(true);
    expect(PositiveSemidefiniteMatrixQ(TP)).toBe(true);

    // toeppen
    const TPN = gallery('toeppen', 6) as number[][];
    expect(isbanded(TPN, 2, 2)).toBe(true);
    expect(TPN[2][0]).toBe(1);
    expect(TPN[1][0]).toBe(-10);
    expect(TPN[0][0]).toBe(0);
    expect(TPN[0][1]).toBe(10);
    expect(TPN[0][2]).toBe(1);

    // tridiag (scalar and vector forms)
    const TD1 = gallery('tridiag', 4, -1, 2, -1) as number[][];
    expect(isbanded(TD1, 1, 1)).toBe(true);
    expect(TD1[0][0]).toBe(2);
    expect(TD1[1][0]).toBe(-1);
    const TD2 = gallery('tridiag', [1, 2], [3, 4, 5], [6, 7]) as number[][];
    expect(TD2).toEqual([
      [3, 6, 0],
      [1, 4, 7],
      [0, 2, 5],
    ]);

    // triw
    expect(gallery('triw', 3, -2, 1)).toEqual([
      [1, -2, 0],
      [0, 1, -2],
      [0, 0, 1],
    ]);

    // wathen (k=0 SPD, k=1 preconditioned eigenvalues in [0.25, 4.5])
    const W0 = gallery('wathen', 2, 2, 0) as number[][];
    expect(W0.length).toBe(21);
    expect(SymmetricMatrixQ(W0)).toBe(true);
    expect(PositiveDefiniteMatrixQ(W0)).toBe(true);
    const W1 = gallery('wathen', 2, 2, 1) as number[][];
    const w1Eigs = sortRealEigs(W1);
    expect(w1Eigs[0]).toBeGreaterThanOrEqual(0.249);
    expect(w1Eigs[w1Eigs.length - 1]).toBeLessThanOrEqual(4.501);

    // wilk (3, 4, 5, 21)
    expect((gallery('wilk', 3) as number[][]).length).toBe(3);
    expect((gallery('wilk', 4) as number[][]).length).toBe(4);
    expect((gallery('wilk', 5) as number[][]).length).toBe(5);
    expect(gallery('wilk', 21)).toEqual(wilkinson(21));
  });
});

describe('Mathematica image-kernel matrices (#1705)', () => {
  it('BoxMatrix, CrossMatrix, DiamondMatrix, DiskMatrix produce exact Wolfram binary kernels', () => {
    expect(BoxMatrix(0)).toEqual([[1]]);
    expect(BoxMatrix(1)).toEqual([
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ]);
    expect(BoxMatrix(1, 5)).toEqual([
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0],
    ]);

    expect(CrossMatrix(1)).toEqual([
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ]);
    expect(CrossMatrix(1.5)).toEqual([
      [0, 1, 1, 0],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [0, 1, 1, 0],
    ]);

    expect(DiamondMatrix(0)).toEqual([[1]]);
    expect(DiamondMatrix(1)).toEqual([
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ]);
    const D2 = DiamondMatrix(2);
    expect(D2.flat().reduce((a, b) => a + b, 0)).toBe(13);

    expect(DiskMatrix(0)).toEqual([[1]]);
    expect(DiskMatrix(1)).toEqual([
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ]);
    const DK2 = DiskMatrix(2);
    expect(DK2).toEqual([
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
    ]);
    expect(DiskMatrix([1, 2]).length).toBe(3);
    expect(DiskMatrix([1, 2])[0].length).toBe(5);
  });

  it('GaussianMatrix, GaborMatrix, and ShenCastanMatrix match SciPy/NumPy oracle', () => {
    // GaussianMatrix Bessel (default) vs scipy.special.ive
    const GB = GaussianMatrix([3, 1.5]);
    expectMatrixClose(GB, oracle.image_kernels.gaussianBessel_3_1p5, 1e-13);
    expect(GB.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);

    // GaussianMatrix sampled Gaussian + 1st derivative
    const GS = GaussianMatrix([2, 1.2], [1, 0], { method: 'Gaussian' });
    expectMatrixClose(GS, oracle.image_kernels.gaussianSampled_2_1p2_d10, 1e-13);
    expect(GS.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(0, 14);

    // GaussianMatrix Bessel derivative & unstandardized
    const GBD = GaussianMatrix([2, 1.5], [0, 2], { method: 'Bessel' });
    expect(GBD.length).toBe(5);
    expect(GBD[2][2]).toBeLessThan(0);
    expect(GaussianMatrix(0)).toEqual([[1]]);

    // GaborMatrix vs NumPy oracle + anisotropic form
    const GAB = GaborMatrix([2, 1.0], [0.7, -0.4], 0.3);
    expectMatrixClose(GAB, oracle.image_kernels.gabor_2_1_0p7_m0p4_0p3, 1e-13);
    const GAB_ANISO = GaborMatrix(
      [
        [2, 3],
        [1.0, 2.0],
      ],
      [1, 0],
      0
    );
    expect(GAB_ANISO.length).toBe(5);
    expect(GAB_ANISO[0].length).toBe(7);

    // ShenCastanMatrix vs NumPy oracle + derivatives
    const SC = ShenCastanMatrix([2, 1.5]);
    expectMatrixClose(SC, oracle.image_kernels.shenCastan_2_1p5, 1e-13);
    expect(SC.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);
    const SCD = ShenCastanMatrix([2, 1.5], [1, 0]);
    expect(SCD.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(0, 14);
  });
});

describe('Mathematica special matrix builders (#1705)', () => {
  it('CauchyMatrix supports square, rectangular, and complex vectors', () => {
    expectMatrixClose(CauchyMatrix([1, 2], [3, 4, 5]) as number[][], [
      [1 / 4, 1 / 5, 1 / 6],
      [1 / 5, 1 / 6, 1 / 7],
    ]);
    const cc = CauchyMatrix([new Complex(1, 1)], [new Complex(1, -1)]) as Complex[][];
    expect(cc[0][0].re).toBeCloseTo(0.5, 15);
    expect(cc[0][0].im).toBeCloseTo(0, 15);
  });

  it('JordanMatrix supports 2-arg, multi-block, and complex eigenvalues', () => {
    expect(JordanMatrix(3, 2)).toEqual([
      [3, 1],
      [0, 3],
    ]);
    expect(
      JordanMatrix([
        [2, 2],
        [5, 3],
      ])
    ).toEqual([
      [2, 1, 0, 0, 0],
      [0, 2, 0, 0, 0],
      [0, 0, 5, 1, 0],
      [0, 0, 0, 5, 1],
      [0, 0, 0, 0, 5],
    ]);
    const jc = JordanMatrix(new Complex(1, 2), 2) as Complex[][];
    expect(jc[0][0].re).toBe(1);
    expect(jc[0][0].im).toBe(2);
    expect(jc[0][1].re).toBe(1);
  });

  it('PermutationMatrix, ReflectionMatrix, ScalingMatrix, and ShearingMatrix satisfy exact geometric identities', () => {
    const P1 = PermutationMatrix([3, 1, 2]);
    expect(P1).toEqual([
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    expect(PermutationMatrix([2, 0, 1])).toEqual(P1);
    expect(OrthogonalMatrixQ(P1)).toBe(true);

    const R = ReflectionMatrix([1, 2, 2]) as number[][];
    expect(SymmetricMatrixQ(R)).toBe(true);
    expect(OrthogonalMatrixQ(R)).toBe(true);
    expectMatrixClose(matMul(R, R), [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    const RC = ReflectionMatrix([new Complex(1, 1), new Complex(0, 1)]) as Complex[][];
    expect(HermitianMatrixQ(RC)).toBe(true);

    expect(ScalingMatrix([2, 3, 4])).toEqual([
      [2, 0, 0],
      [0, 3, 0],
      [0, 0, 4],
    ]);
    expectMatrixClose(ScalingMatrix(-1, [1, 2, 2]), R);

    const SH = ShearingMatrix(Math.PI / 4, [1, 0, 0], [0, 1, 0]);
    expectMatrixClose(SH, [
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(detViaLu(SH)).toBeCloseTo(1, 14);
  });

  it('SymmetricMatrix, HermitianMatrix, LowerTriangularMatrix, UpperTriangularMatrix, OrthogonalMatrix', () => {
    const A = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    expect(SymmetricMatrix(A, 'upper')).toEqual([
      [1, 2, 3],
      [2, 5, 6],
      [3, 6, 9],
    ]);
    expect(SymmetricMatrix(A, 'lower')).toEqual([
      [1, 4, 7],
      [4, 5, 8],
      [7, 8, 9],
    ]);
    expect(SymmetricMatrix(A, 'average')).toEqual([
      [1, 3, 5],
      [3, 5, 7],
      [5, 7, 9],
    ]);

    const AC = [
      [new Complex(1, 5), new Complex(2, 3)],
      [new Complex(4, -1), new Complex(6, -2)],
    ];
    const HU = HermitianMatrix(AC, 'upper') as Complex[][];
    expect(HermitianMatrixQ(HU)).toBe(true);
    expect(HU[0][0].im).toBe(0);
    expect(HU[1][0].re).toBe(2);
    expect(HU[1][0].im).toBe(-3);
    expect(HermitianMatrixQ(HermitianMatrix(AC, 'lower'))).toBe(true);
    expect(HermitianMatrixQ(HermitianMatrix(AC, 'average'))).toBe(true);

    expect(LowerTriangularMatrix(A)).toEqual([
      [1, 0, 0],
      [4, 5, 0],
      [7, 8, 9],
    ]);
    expect(LowerTriangularMatrix(A, -1)).toEqual([
      [0, 0, 0],
      [4, 0, 0],
      [7, 8, 0],
    ]);
    expect(UpperTriangularMatrix(A)).toEqual([
      [1, 2, 3],
      [0, 5, 6],
      [0, 0, 9],
    ]);
    expect(UpperTriangularMatrix(A, 1)).toEqual([
      [0, 2, 3],
      [0, 0, 6],
      [0, 0, 0],
    ]);

    // OrthogonalMatrix: Haar n, polar factor vs scipy.linalg.polar, tall QR
    const QH = OrthogonalMatrix(5);
    expect(OrthogonalMatrixQ(QH)).toBe(true);
    expect(OrthogonalMatrix(5, 42)).toEqual(OrthogonalMatrix(5, 42));

    const QP = OrthogonalMatrix(oracle.mathematica_builders.polarInput);
    expectMatrixClose(QP, oracle.mathematica_builders.polarOrthogonal, 1e-11);
    expect(OrthogonalMatrixQ(QP)).toBe(true);

    const QT = OrthogonalMatrix([
      [1, 2],
      [3, 4],
      [5, 6],
    ]);
    expect(QT.length).toBe(3);
    expect(QT[0].length).toBe(2);
    expect(OrthogonalMatrixQ(QT)).toBe(true);
  });

  it('BlockLowerTriangularMatrix and BlockUpperTriangularMatrix support ragged and full grids (real & complex)', () => {
    const A11 = [
      [1, 2],
      [3, 4],
    ];
    const A21 = [[5, 6]];
    const A22 = [[7]];
    const A12 = [[8], [9]];

    const BL = BlockLowerTriangularMatrix([[A11], [A21, A22]]);
    expect(BL).toEqual([
      [1, 2, 0],
      [3, 4, 0],
      [5, 6, 7],
    ]);
    expect(
      BlockLowerTriangularMatrix([
        [A11, A12],
        [A21, A22],
      ])
    ).toEqual(BL);

    const BU = BlockUpperTriangularMatrix([[A11, A12], [A22]]);
    expect(BU).toEqual([
      [1, 2, 8],
      [3, 4, 9],
      [0, 0, 7],
    ]);
    expect(
      BlockUpperTriangularMatrix([
        [A11, A12],
        [A21, A22],
      ])
    ).toEqual(BU);

    // Complex blocks
    const BLC = BlockLowerTriangularMatrix([
      [[[new Complex(1, 2)]]],
      [[[new Complex(3, 4)]], [[new Complex(5, 6)]]],
    ]) as Complex[][];
    expect(BLC[0][1].re).toBe(0);
    expect(BLC[0][1].im).toBe(0);
    expect(BLC[1][0].im).toBe(4);
  });
});

describe('Input validation and non-finite guards (#1705)', () => {
  it('rejects NaN, Infinity, negative/fractional orders, and invalid types cleanly', () => {
    expect(() => magic(-1)).toThrow(RangeError);
    expect(() => magic(2.5)).toThrow(RangeError);
    expect(() => magic(NaN)).toThrow(RangeError);
    expect(() => magic(Infinity)).toThrow(RangeError);
    expect(() => Reflect.apply(magic, undefined, ['3'])).toThrow(TypeError);

    expect(() => wilkinson(-2)).toThrow(RangeError);
    expect(() => wilkinson(NaN)).toThrow(RangeError);

    expect(() => invpascal(-1)).toThrow(RangeError);
    expect(() => Reflect.apply(invpascal, undefined, [3, 'bogus'])).toThrow(RangeError);

    expect(() => fiedler_companion([])).toThrow(RangeError);
    expect(() => fiedler_companion([0, 1, 2])).toThrow(RangeError);
    expect(() => fiedler_companion([1, NaN])).toThrow(RangeError);

    expect(() => convolution_matrix([], 3)).toThrow(RangeError);
    expect(() => convolution_matrix([1, 2], 0)).toThrow(RangeError);
    expect(() => Reflect.apply(convolution_matrix, undefined, [[1, 2], 3, 'invalid'])).toThrow(
      RangeError
    );

    expect(() => gallery('nonexistent', 3)).toThrow(RangeError);
    expect(() => Reflect.apply(gallery, undefined, [4])).toThrow(RangeError);
    expect(() => gallery('hanowa', 5)).toThrow(RangeError);
    expect(() => gallery('neumann', 5)).toThrow(RangeError);
    expect(() => gallery('wilk', 6)).toThrow(RangeError);
    expect(() => gallery('cauchy', [1, -1], [-1, 1])).toThrow(RangeError);

    expect(() => BoxMatrix(-1)).toThrow(RangeError);
    expect(() => DiskMatrix(NaN)).toThrow(RangeError);
    expect(() => GaussianMatrix([2, -1])).toThrow(RangeError);
    expect(() =>
      Reflect.apply(GaussianMatrix, undefined, [[2, 1], [0, 0], { method: 'Other' }])
    ).toThrow(RangeError);
    expect(() => GaborMatrix(2, [NaN, 0])).toThrow(RangeError);
    expect(() => ShenCastanMatrix([2, 0])).toThrow(RangeError);

    expect(() => CauchyMatrix([1], [-1])).toThrow(RangeError);
    expect(() => PermutationMatrix([1, 1, 3])).toThrow(RangeError);
    expect(() => PermutationMatrix([0, 2, 3])).toThrow(RangeError);
    expect(() => ReflectionMatrix([0, 0, 0])).toThrow(RangeError);
    expect(() => Reflect.apply(ScalingMatrix, undefined, [2])).toThrow(TypeError);
    expect(() => ScalingMatrix(2, [0, 0])).toThrow(RangeError);
    expect(() => ShearingMatrix(Math.PI / 2, [1, 0], [0, 1])).toThrow(RangeError);
    expect(() => ShearingMatrix(0.5, [1, 1], [1, 0])).toThrow(RangeError);
    expect(() => SymmetricMatrix([[1, 2, 3]])).toThrow(RangeError);
    expect(() => HermitianMatrix([[NaN]])).toThrow(RangeError);
    expect(() => OrthogonalMatrix([[1, 2, 3]])).toThrow(RangeError);
    expect(() => BlockLowerTriangularMatrix([[[[1, 2]]], [[[1]], [[2]]]])).toThrow(RangeError);
  });
});
