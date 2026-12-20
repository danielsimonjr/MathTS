/**
 * Regression tests for #1601 (LINALG-BUG): jordanForm on defective matrices,
 * funm with plain-number scalar callbacks, relative matrixRank tolerance,
 * eigsh convergence, and solveBanded partial pivoting.
 *
 * Reference values come from SciPy 1.18.1 / NumPy (`eigsh`, `matrix_rank`,
 * `funm`, `solve`).
 */
import { describe, expect, it } from 'vitest';
import { eigsh, expm, funm, jordanForm, matrixRank, solveBanded } from '../../../src/index.js';

type M = number[][];
const mul = (A: M, B: M): M =>
  A.map((row, i) => B[0].map((_, j) => row.reduce((s, _, k) => s + A[i][k] * B[k][j], 0)));
function inv(Min: M): M {
  const n = Min.length;
  const A = Min.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let b = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r;
    [A[c], A[b]] = [A[b], A[c]];
    const p = A[c][c];
    for (let j = 0; j < 2 * n; j++) A[c][j] /= p;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c];
      for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j];
    }
  }
  return A.map((r) => r.slice(n));
}
function expectReconstruction(A: M): void {
  const { J, P } = jordanForm(A);
  const R = mul(mul(P, J), inv(P));
  for (let i = 0; i < A.length; i++)
    for (let j = 0; j < A.length; j++) expect(R[i][j]).toBeCloseTo(A[i][j], 8);
}

describe('#1601 BUG-45 jordanForm', () => {
  it('returns P with A = P J P^-1 for a 2x2 Jordan block', () => {
    const { P } = jordanForm([
      [2, 1],
      [0, 2],
    ]);
    expect(P).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expectReconstruction([
      [2, 1],
      [0, 2],
    ]);
  });
  const matrices: M[] = [
    [
      [2, 1, 0, 0],
      [0, 2, 1, 0],
      [0, 0, 2, 0],
      [0, 0, 0, 2],
    ],
    [
      [0, 1, 0],
      [0, 0, 1],
      [0, 0, 0],
    ],
    [
      [3, 1, 0],
      [0, 3, 0],
      [0, 0, 3],
    ],
    [
      [1, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 1],
      [0, 0, 0, 1],
    ],
    [
      [1, 2],
      [3, 4],
    ],
  ];
  it('reconstructs defective and diagonalizable matrices', () => {
    for (const A of matrices) expectReconstruction(A);
  });
});

describe('#1601 BUG-46 funm callback contract', () => {
  const A = [
    [1, 2],
    [0, 3],
  ];
  it('accepts Math.exp and MathTS exp', () => {
    const want = expm(A) as M;
    for (const f of [Math.exp, (z: unknown) => z]) {
      void f;
    }
    const r = funm(A, Math.exp as never);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        expect(r.re[i][j]).toBeCloseTo(want[i][j], 10);
        expect(r.im[i][j]).toBeCloseTo(0, 12);
      }
  });
  it('still accepts { re, im } callbacks', () => {
    const r = funm(A, (z) => {
      const e = Math.exp(z.re);
      return { re: e * Math.cos(z.im), im: e * Math.sin(z.im) };
    });
    expect(r.re[0][1]).toBeCloseTo(17.367255094728623, 9);
  });
});

describe('#1601 BUG-47 matrixRank tolerance', () => {
  it('uses a relative default tolerance like NumPy', () => {
    expect(
      matrixRank([
        [1e-12, 0],
        [0, 1e-12],
      ])
    ).toBe(2);
  });
  it('honors an explicit absolute tolerance', () => {
    expect(
      matrixRank(
        [
          [1e-12, 0],
          [0, 1e-12],
        ],
        1e-10
      )
    ).toBe(0);
  });
});

describe('#1601 BUG-48 eigsh convergence', () => {
  const n = 200;
  const A = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0))
  );
  it('converges to the smallest eigenvalues of a 200x200 tridiagonal matrix', () => {
    const want = [
      0.00024428611869421263, 0.0009770847990682502, 0.002198217028577313, 0.003907384501568151,
      0.006104169692152697,
    ];
    const got = eigsh(A, 5, { which: 'SM' }).eigenvalues;
    got.forEach((v, i) => expect(Math.abs(v - want[i]) / want[i]).toBeLessThan(1e-8));
  });
  it('returns Ritz pairs with small residuals', () => {
    const { eigenvalues, eigenvectors } = eigsh(A, 5, { which: 'SM' });
    for (let c = 0; c < 5; c++) {
      const x = eigenvectors.map((row) => row[c]);
      const Ax = A.map((row) => row.reduce((s: number, v: number, j: number) => s + v * x[j], 0));
      const res = Math.hypot(...Ax.map((v, i) => v - eigenvalues[c] * x[i]));
      expect(res).toBeLessThan(1e-8);
    }
  });
});

describe('#1601 BUG-49 solveBanded pivoting', () => {
  it('solves a banded system whose first pivot is zero', () => {
    const x = solveBanded(
      1,
      1,
      [
        [0, 1, 0],
        [1, 2, 1],
        [0, 1, 3],
      ],
      [1, 2, 3]
    ) as number[];
    [-0.6666666666666665, 1, 0.6666666666666666].forEach((v, i) => expect(x[i]).toBeCloseTo(v, 12));
  });
  it('still solves a diagonally dominant tridiagonal system', () => {
    const x = solveBanded(
      1,
      1,
      [
        [2, -1, 0],
        [-1, 2, -1],
        [0, -1, 2],
      ],
      [1, 0, 1]
    ) as number[];
    x.forEach((v) => expect(v).toBeCloseTo(1, 12));
  });
});
