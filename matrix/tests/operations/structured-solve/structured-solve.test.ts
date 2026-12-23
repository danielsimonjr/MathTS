/**
 * Banded, circulant and Toeplitz solvers, orthogonal factors and matrix functions (#1704).
 *
 * `structured-solve-ref.py` writes the expected values with SciPy 1.18.1 to
 * `structured-solve-ref.json`; no Python runs at test time.
 */

import { readFileSync } from 'node:fs';
import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  coshm,
  cossin,
  diagsvd,
  eigBanded,
  eighTridiagonal,
  eigvalsBanded,
  eigvalshTridiagonal,
  expmCond,
  expmFrechet,
  matmulToeplitz,
  matrixBalance,
  orthogonalProcrustes,
  pinvh,
  qrMultiply,
  sinhm,
  solveCirculant,
  solvehBanded,
  tanhm,
  tanm,
} from '../../../src/index.js';

type Nested = number | Nested[];
type Encoded = Nested | { re: Nested; im: Nested };
type Rows = number[][];

interface Fixtures {
  meta: { scipy: string };
  tridiagonal: {
    d: number[];
    e: number[];
    values: number[];
    vectors: Rows;
    index?: number[];
    value?: number[];
  }[];
  banded: { lower: Encoded; upper: Encoded; values: number[]; index: number[] }[];
  pinvh: { A: Encoded; B: Encoded; rank: number }[];
  circulant: { c: Encoded; b: Encoded; x: Encoded; options?: object }[];
  toeplitz: { c: Encoded; r: Encoded; x: Encoded; y: Encoded }[];
  toeplitzHermitian: { c: Encoded; x: number[]; y: Encoded };
  solveh: { ab: Encoded; b: Encoded; x: Encoded }[];
  cossin: { X: Rows; p: number; q: number; CS: Rows; CSswap: Rows; theta: number[] }[];
  diagsvd: { s: number[]; M: number; N: number; S: Rows }[];
  procrustes: { A: Encoded; B: Encoded; R: Encoded; scale: number }[];
  qrMultiply: {
    A: Rows;
    c: Rows;
    d: Rows;
    right: Rows;
    left: Rows;
    R: Rows;
    Rpivot: Rows;
    P: number[];
    vector: number[];
  }[];
  balance: {
    A: Rows;
    permute: boolean;
    scale: boolean;
    B: Rows;
    scaling: number[];
    perm: number[];
    T: Rows;
  }[];
  frechet: { A: Rows; E: Rows; expm: Rows; L: Rows; cond: number }[];
  functions: { A: Encoded; coshm: Encoded; sinhm: Encoded; tanhm: Encoded; tanm: Encoded }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./structured-solve-ref.json', import.meta.url), 'utf8')
) as Fixtures;

/** The fixture as nested arrays, with `Complex` entries for a complex fixture. */
function dec<T>(x: Encoded): T {
  const zip = (re: Nested, im: Nested): unknown =>
    Array.isArray(re)
      ? re.map((v, i) => zip(v, (im as Nested[])[i]))
      : new Complex(re, im as number);
  return (typeof x === 'object' && 're' in x ? zip(x.re, x.im) : x) as T;
}

function flat(x: unknown): [number, number][] {
  if (Array.isArray(x)) return x.flatMap(flat);
  return x instanceof Complex ? [[x.re, x.im]] : [[x as number, 0]];
}

/** Every entry of `actual` is within `tol` times the largest expected entry. */
function near(actual: unknown, expected: unknown, tol = 1e-12): void {
  const a = flat(actual);
  const b = flat(expected);
  expect(a.length).toBe(b.length);
  const size = Math.max(1, ...b.map(([re, im]) => Math.hypot(re, im)));
  const error = Math.max(0, ...a.map(([re, im], i) => Math.hypot(re - b[i][0], im - b[i][1])));
  expect(error / size).toBeLessThan(tol);
}

const mul = (A: Rows, B: Rows): Rows =>
  A.map((row) => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)));
const tr = (A: Rows): Rows => A[0].map((_, j) => A.map((row) => row[j]));
const eye = (n: number): Rows =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

describe('eigenvalues of banded matrices (#1704)', () => {
  it('names the engine of the fixtures', () => {
    expect(ref.meta.scipy).toBe('1.18.1');
  });

  it('eighTridiagonal and eigvalshTridiagonal match eigh_tridiagonal', () => {
    for (const { d, e, values, vectors, index, value } of ref.tridiagonal) {
      const result = eighTridiagonal(d, e);
      near(result.values, values);
      near(eigvalshTridiagonal(d, e), values);
      expect(eighTridiagonal(d, e, { eigvalsOnly: true })).toEqual(eigvalshTridiagonal(d, e));
      // The columns agree up to a sign.
      result.values.forEach((_, j) => {
        const u = result.vectors.map((row) => row[j]);
        const v = vectors.map((row) => row[j]);
        const dot = u.reduce((s, x, i) => s + x * v[i], 0);
        near(
          u.map((x) => x * Math.sign(dot)),
          v,
          1e-11
        );
      });
      if (index && value) {
        near(eigvalshTridiagonal(d, e, { select: 'i', selectRange: [2, 5] }), index);
        near(eigvalshTridiagonal(d, e, { select: 'v', selectRange: [-1, 0.5] }), value);
      }
    }
  });

  it('eigBanded and eigvalsBanded match eig_banded in both storage forms', () => {
    for (const { lower, upper, values, index } of ref.banded) {
      const low = dec<Rows>(lower);
      const up = dec<Rows>(upper);
      near(eigvalsBanded(low, { lower: true }), values);
      near(eigvalsBanded(up), values);
      near(eigvalsBanded(low, { lower: true, select: 'i', selectRange: [1, 2] }), index);
      const result = eigBanded(low, { lower: true });
      const n = values.length;
      const V = result.vectors as (number | Complex)[][];
      const c = (x: number | Complex): Complex => (typeof x === 'number' ? new Complex(x, 0) : x);
      const entry = (i: number, j: number): Complex => {
        if (i < j) return entry(j, i).conjugate();
        return i - j < low.length ? c(low[i - j][j]) : new Complex(0, 0);
      };
      const sum = (f: (k: number) => Complex): Complex => {
        let s = new Complex(0, 0);
        for (let k = 0; k < n; k++) s = s.add(f(k));
        return s;
      };
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const residual = sum((k) => entry(i, k).multiply(c(V[k][j]))).subtract(
            c(V[i][j]).multiply(new Complex(result.values[j], 0))
          );
          expect(residual.abs()).toBeLessThan(1e-12 * 10);
          const dot = sum((k) => c(V[k][i]).conjugate().multiply(c(V[k][j])));
          expect(Math.hypot(dot.re - (i === j ? 1 : 0), dot.im)).toBeLessThan(1e-12);
        }
      }
    }
  });

  it('keeps an orthonormal basis for repeated eigenvalues of a complex matrix', () => {
    const { values, vectors } = eigBanded([
      [new Complex(2, 0), new Complex(2, 0), new Complex(3, 0)],
    ]);
    expect(values).toEqual([2, 2, 3]);
    const V = vectors as Complex[][];
    const dot = V.reduce((s, row) => s.add(row[0].conjugate().multiply(row[1])), new Complex(0, 0));
    expect(dot.abs()).toBeLessThan(1e-15);
  });

  it('pinvh matches pinvh of SciPy for real and complex matrices', () => {
    for (const { A, B, rank } of ref.pinvh) {
      near(pinvh(dec<Rows>(A)), dec(B), 1e-11);
      expect(pinvh(dec<Rows>(A), { returnRank: true }).rank).toBe(rank);
    }
    expect(
      pinvh(
        [
          [2, 0],
          [0, 1e-3],
        ],
        { atol: 0.01 }
      )
    ).toEqual([
      [0.5, 0],
      [0, 0],
    ]);
  });

  it('refuses invalid input', () => {
    expect(() => eighTridiagonal([1, 2], [1, 2])).toThrow(RangeError);
    expect(() => eighTridiagonal([1, NaN], [1])).toThrow(RangeError);
    expect(() => Reflect.apply(eigvalshTridiagonal, undefined, ['x', []])).toThrow(TypeError);
    expect(() =>
      eigBanded([
        [1, 2],
        [Infinity, 0],
      ])
    ).toThrow(RangeError);
    expect(() => eigvalshTridiagonal([1, 2], [1], { select: 'i', selectRange: [1, 5] })).toThrow(
      RangeError
    );
    expect(() => pinvh([[1, 2, 3]])).toThrow(RangeError);
    expect(() => eighTridiagonal([], [])).toThrow(RangeError);
  });
});

describe('circulant, Toeplitz and banded solvers (#1704)', () => {
  it('solveCirculant matches solve_circulant', () => {
    for (const { c, b, x, options } of ref.circulant) {
      near(solveCirculant(dec<number[]>(c), dec<number[]>(b), options), dec(x));
    }
    expect(() => solveCirculant([1, 1, 0, 0], [1, 2, 3, 4])).toThrow(NumericError);
    expect(() => solveCirculant([1, 2], [1, 2, 3])).toThrow(RangeError);
  });

  it('matmulToeplitz matches matmul_toeplitz', () => {
    for (const { c, r, x, y } of ref.toeplitz) {
      near(matmulToeplitz([dec<number[]>(c), dec<number[]>(r)], dec<number[]>(x)), dec(y));
    }
    const { c, x, y } = ref.toeplitzHermitian;
    near(matmulToeplitz(dec<number[]>(c), x), dec(y));
    expect(() => matmulToeplitz([1, 2, 3], [1, 2])).toThrow(RangeError);
  });

  it('matmulToeplitz gives the same product through the Fourier transform', () => {
    // 1100 x 1100 is above the limit of the direct sum.
    const n = 1100;
    const c = Array.from({ length: n }, (_, i) => Math.cos(i * i));
    const r = Array.from({ length: n }, (_, i) => Math.sin(3 * i + 1));
    const x = Array.from({ length: n }, (_, i) => Math.sin(i));
    const expected = c.map((_, i) =>
      x.reduce((s, v, j) => s + (i >= j ? c[i - j] : r[j - i]) * v, 0)
    );
    near(matmulToeplitz([c, r], x), expected);
  });

  it('solvehBanded matches solveh_banded', () => {
    for (const { ab, b, x } of ref.solveh) {
      near(solvehBanded(dec<Rows>(ab), dec<number[]>(b), { lower: true }), dec(x));
    }
    expect(() => solvehBanded([[1, -1]], [1, 1])).toThrow(NumericError);
    expect(() => solvehBanded([[1, 1]], [1, 1, 1])).toThrow(RangeError);
  });
});

describe('orthogonal factors (#1704)', () => {
  it('cossin matches the cosine-sine factor of SciPy and reproduces the matrix', () => {
    for (const { X, p, q, CS, CSswap, theta } of ref.cossin) {
      for (const swapSign of [false, true]) {
        const r = cossin(X, { p, q, swapSign });
        near(r.CS, swapSign ? CSswap : CS, 1e-11);
        near(mul(mul(r.U, r.CS), r.Vh), X);
        near(mul(tr(r.U), r.U), eye(X.length));
        near(mul(tr(r.Vh), r.Vh), eye(X.length));
      }
      near(cossin(X, { p, q, separate: true }).theta, theta, 1e-11);
    }
  });

  it('cossin keeps full precision for angles near 0 and π/2', () => {
    const angle = 1e-9;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const X = [
      [c, 0, -s, 0],
      [0, s, 0, -c],
      [s, 0, c, 0],
      [0, c, 0, s],
    ];
    const { U, CS, Vh } = cossin(X, { p: 2, q: 2 });
    near(mul(mul(U, CS), Vh), X, 1e-15);
    const { theta } = cossin(X, { p: 2, q: 2, separate: true });
    expect(Math.abs(theta[0] - angle)).toBeLessThan(1e-22);
    // Input given as four blocks.
    const blocks = [X.slice(0, 2), X.slice(2)].flatMap((rows) => [
      rows.map((row) => row.slice(0, 2)),
      rows.map((row) => row.slice(2)),
    ]) as [Rows, Rows, Rows, Rows];
    expect(cossin(blocks).CS).toEqual(CS);
  });

  it('cossin refuses a matrix that is not orthogonal and a bad partition', () => {
    expect(() =>
      cossin(
        [
          [1, 2],
          [3, 4],
        ],
        { p: 1, q: 1 }
      )
    ).toThrow(RangeError);
    expect(() => cossin(eye(3), { p: 0, q: 1 })).toThrow(RangeError);
    expect(() => cossin(eye(3), { p: 1, q: 3 })).toThrow(RangeError);
  });

  it('diagsvd matches diagsvd of SciPy', () => {
    for (const { s, M, N, S } of ref.diagsvd) expect(diagsvd(s, M, N)).toEqual(S);
    expect(() => diagsvd([1, 2, 3], 2, 2)).toThrow(RangeError);
  });

  it('orthogonalProcrustes matches orthogonal_procrustes', () => {
    for (const { A, B, R, scale } of ref.procrustes) {
      const result = orthogonalProcrustes(dec<Rows>(A), dec<Rows>(B));
      near(result.R, dec(R));
      expect(result.scale / scale).toBeCloseTo(1, 12);
    }
    expect(() => orthogonalProcrustes([[1, 2]], [[1], [2]])).toThrow(RangeError);
    expect(() => orthogonalProcrustes([[NaN]], [[1]])).toThrow(RangeError);
  });

  it('qrMultiply matches qr_multiply up to the signs of the columns of Q', () => {
    for (const { A, c, d, right, left, R, Rpivot, P, vector } of ref.qrMultiply) {
      const ours = qrMultiply(A, c);
      near(mul(ours.CQ, ours.R), mul(right, R), 1e-11);
      near(
        ours.R.map((row) => row.map(Math.abs)),
        R.map((row) => row.map(Math.abs)),
        1e-11
      );
      const signs = ours.R.map((row, i) => Math.sign(row[i]) * Math.sign(R[i][i]));
      const signed = d.map((row, i) => row.map((x) => x * signs[i]));
      near(qrMultiply(A, signed, { mode: 'left' }).CQ, left, 1e-11);
      const pivoted = qrMultiply(A, c[0], { pivoting: true });
      expect(pivoted.P).toEqual(P);
      near(mul([pivoted.CQ], pivoted.R), mul([vector], Rpivot), 1e-11);
    }
    expect(() =>
      qrMultiply(
        [
          [1, 2],
          [3, 4],
        ],
        [1, 2, 3]
      )
    ).toThrow(RangeError);
  });

  it('matrixBalance equals matrix_balance on 180 cases, with and without permutation', () => {
    for (const { A, permute, scale, B, scaling, perm, T } of ref.balance) {
      const r = matrixBalance(A, { permute, scale, separate: true });
      expect(r.scaling).toEqual(scaling);
      expect(r.perm).toEqual(perm);
      expect(r.B).toEqual(B);
      expect(matrixBalance(A, { permute, scale }).T).toEqual(T);
    }
    expect(() => matrixBalance([[1, 2]])).toThrow(RangeError);
    expect(() => matrixBalance([[NaN]])).toThrow(RangeError);
  });
});

describe('matrix functions (#1704)', () => {
  it('expmFrechet matches expm_frechet with both methods, and expmCond matches expm_cond', () => {
    for (const { A, E, expm, L, cond } of ref.frechet) {
      const r = expmFrechet(A, E);
      near(r.expm, expm);
      near(r.frechet, L);
      near(expmFrechet(A, E, { method: 'blockEnlarge' }).frechet, L, 1e-11);
      expect(Math.abs(expmCond(A) / cond - 1)).toBeLessThan(1e-11);
    }
    expect(() =>
      expmFrechet(
        [[1]],
        [
          [1, 0],
          [0, 1],
        ]
      )
    ).toThrow(RangeError);
    expect(() => expmCond([[Infinity]])).toThrow(RangeError);
  });

  it('coshm, sinhm, tanhm and tanm match SciPy for real and complex matrices', () => {
    for (const f of ref.functions) {
      const A = dec<Rows>(f.A);
      near(coshm(A), dec(f.coshm));
      near(sinhm(A), dec(f.sinhm));
      near(tanhm(A), dec(f.tanhm));
      near(tanm(A), dec(f.tanm), 1e-11);
    }
    expect(coshm([])).toEqual([]);
    expect(() => tanm([[1, 2]])).toThrow(RangeError);
    expect(() => sinhm([[NaN]])).toThrow(RangeError);
    expect(() => Reflect.apply(coshm, undefined, ['x'])).toThrow(TypeError);
  });
});
