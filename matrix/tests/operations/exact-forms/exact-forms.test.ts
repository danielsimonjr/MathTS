/**
 * Exact canonical forms, rank forms and spectral forms (#1704).
 *
 * `exact-forms-ref.py` writes the expected values with SymPy 1.14 and SciPy 1.18.1 to
 * `exact-forms-ref.json`; no Python runs at test time. These functions have Wolfram names, and no
 * Wolfram kernel was available. So each result is checked against SymPy where SymPy has the same
 * form, and against the conditions that define a unique form otherwise: `U · A = H`, `U`
 * unimodular and `H` in Hermite or Popov shape determine `H`.
 */

import { readFileSync } from 'node:fs';
import { Complex, Fraction, NumericError } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  DrazinInverse,
  EigenvalueDecomposition,
  FrobeniusDecomposition,
  FrobeniusReduce,
  HermiteDecomposition,
  HermiteReduce,
  JordanReduce,
  LDLDecomposition,
  OrderedSchurDecomposition,
  PfaffianDet,
  PolynomialHermiteDecomposition,
  PolynomialHermiteReduce,
  PolynomialSmithDecomposition,
  PolynomialSmithReduce,
  PopovDecomposition,
  RangeSpace,
  RankDecomposition,
  SmithDecomposition,
  SmithReduce,
} from '../../../src/index.js';

type Text = string[][];
type Poly = Fraction[];

const ref = JSON.parse(
  readFileSync(new URL('./exact-forms-ref.json', import.meta.url), 'utf8')
) as {
  meta: { sympy: string };
  integer: { A: Text; factors: string[] }[];
  polynomial: { A: string[][][]; factors: string[][] }[];
  rank: { A: Text; C: Text; F: Text }[];
  ldl: { A: Text; L: Text; D: Text }[];
  pfaffian: { A: Text; pf: string }[];
  drazin: { A: Text; D: Text }[];
  jordan: { A: Text; J: Text }[];
  frobenius: { A: Text; F: Text }[];
  spectral: { A: number[][]; B: number[][]; values: number[][]; pencil: number[][] }[];
};

const frac = (x: unknown): Fraction => new Fraction(x as string);
const exact = (A: readonly (readonly unknown[])[]): Fraction[][] => A.map((row) => row.map(frac));
const numeric = (A: Text): number[][] => exact(A).map((row) => row.map((x) => x.toNumber()));
/** `n/d` text of every entry, for exact comparisons. */
const text = (A: readonly (readonly unknown[])[]): string[][] =>
  exact(A).map((row) => row.map((x) => `${x.numerator}/${x.denominator}`));

/** The operations of a ring, so one product and one determinant serve all the tests. */
interface Ring<T> {
  zero: T;
  one: T;
  add(a: T, b: T): T;
  mul(a: T, b: T): T;
}
const Q: Ring<Fraction> = {
  zero: new Fraction(0),
  one: new Fraction(1),
  add: (a, b) => a.add(b),
  mul: (a, b) => a.multiply(b),
};
const trim = (p: Poly): Poly => {
  let n = p.length;
  while (n > 0 && p[n - 1].numerator === 0n) n--;
  return p.slice(0, n);
};
const QX: Ring<Poly> = {
  zero: [],
  one: [Q.one],
  add: (a, b) =>
    trim(
      Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
        (a[i] ?? Q.zero).add(b[i] ?? Q.zero)
      )
    ),
  mul: (a, b) => {
    const out = Array.from({ length: a.length + b.length }, () => Q.zero);
    a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = out[i + j].add(x.multiply(y)))));
    return trim(out);
  },
};
function times<T>(R: Ring<T>, A: T[][], B: T[][]): T[][] {
  return A.map((row) =>
    (B[0] ?? []).map((_, j) => row.reduce((s, x, k) => R.add(s, R.mul(x, B[k][j])), R.zero))
  );
}
/** Laplace expansion: slow, but it needs no division. */
function det<T>(R: Ring<T>, A: T[][], negate: (x: T) => T): T {
  if (A.length === 0) return R.one;
  return A[0].reduce((s, x, j) => {
    const minor = A.slice(1).map((row) => row.filter((_, k) => k !== j));
    const term = R.mul(x, det(R, minor, negate));
    return R.add(s, j % 2 === 0 ? term : negate(term));
  }, R.zero);
}
const detQ = (A: Fraction[][]): Fraction => det(Q, A, (x) => x.negate());
const detPoly = (A: Poly[][]): Poly => det(QX, A, (p) => p.map((x) => x.negate()));
const polyText = (A: Poly[][]): string[][] =>
  A.map((row) => row.map((p) => text([p])[0].join(' ')));

/** A leading column index of each row, or -1 for a zero row. */
const leading = <T>(A: T[][], isZero: (x: T) => boolean): number[] =>
  A.map((row) => row.findIndex((x) => !isZero(x)));

/** True when the pivots move right and the zero rows are last. */
function isEchelon(pivots: number[]): boolean {
  const live = pivots.filter((p) => p >= 0);
  return (
    pivots.slice(live.length).every((p) => p < 0) &&
    live.every((p, i) => i === 0 || p > live[i - 1])
  );
}

const num = (A: number[][], B: number[][]): number[][] =>
  A.map((row) => B[0].map((_, j) => row.reduce((s, x, k) => s + x * B[k][j], 0)));
const transpose = (A: number[][]): number[][] => A[0].map((_, j) => A.map((row) => row[j]));
const distance = (A: number[][], B: number[][]): number =>
  Math.max(0, ...A.flatMap((row, i) => row.map((x, j) => Math.abs(x - B[i][j]))));

describe('integer forms (#1704)', () => {
  it('SmithReduce holds the ratios of the determinantal divisors', () => {
    expect(ref.meta.sympy).toMatch(/^1\.14/);
    for (const { A, factors } of ref.integer) {
      const a = numeric(A);
      const { U, S, V } = SmithDecomposition(a);
      expect(S).toEqual(SmithReduce(a));
      S.forEach((row, i) =>
        row.forEach((x, j) => expect(x).toBe(i === j ? BigInt(factors[i].replace('-', '')) : 0n))
      );
      expect(text(times(Q, times(Q, exact(U), exact(A)), exact(V)))).toEqual(text(S));
      expect(Math.abs(detQ(exact(U)).toNumber())).toBe(1);
      expect(Math.abs(detQ(exact(V)).toNumber())).toBe(1);
    }
  });

  it('HermiteReduce satisfies the conditions that make the form unique', () => {
    for (const { A } of ref.integer) {
      const { U, R } = HermiteDecomposition(numeric(A));
      expect(HermiteReduce(numeric(A))).toEqual(R);
      expect(text(times(Q, exact(U), exact(A)))).toEqual(text(R));
      expect(Math.abs(detQ(exact(U)).toNumber())).toBe(1);
      const pivots = leading(R, (x) => x === 0n);
      expect(isEchelon(pivots)).toBe(true);
      pivots.forEach((p, i) => {
        if (p < 0) return;
        expect(R[i][p] > 0n).toBe(true);
        for (let k = 0; k < i; k++) expect(R[k][p] >= 0n && R[k][p] < R[i][p]).toBe(true);
      });
    }
  });

  it('handles empty, zero and large input, and refuses other entries', () => {
    expect(SmithReduce([])).toEqual([]);
    expect(HermiteReduce([[0, 0]])).toEqual([[0n, 0n]]);
    expect(
      SmithReduce([
        [10n ** 30n, 0n],
        [0n, 10n ** 29n],
      ])
    ).toEqual([
      [10n ** 29n, 0n],
      [0n, 10n ** 30n],
    ]);
    expect(() => SmithReduce([[1.5]])).toThrow(RangeError);
    expect(() => HermiteReduce([[NaN]])).toThrow(RangeError);
    expect(() => Reflect.apply(HermiteReduce, undefined, [[['1']]])).toThrow(TypeError);
    expect(() => HermiteReduce([[1, 2], [3]])).toThrow(RangeError);
  });
});

describe('polynomial matrix forms (#1704)', () => {
  const output = 'coefficients' as const;
  const cases = ref.polynomial.map(({ A, factors }) => ({
    A: A.map((row) => row.map((p) => p.map(frac))),
    factors: factors.map((p) => p.map(frac)),
  }));

  it('PolynomialSmithReduce holds the monic ratios of the determinantal divisors', () => {
    for (const { A, factors } of cases) {
      const { U, S, V } = PolynomialSmithDecomposition(A, { output });
      expect(polyText(PolynomialSmithReduce(A, { output }).map((r) => r.map(trim)))).toEqual(
        polyText(S.map((r) => r.map(trim)))
      );
      const expected = A.map((row, i) => row.map((_, j) => (i === j ? factors[i] : [])));
      expect(polyText(S.map((r) => r.map(trim)))).toEqual(polyText(expected));
      expect(polyText(times(QX, times(QX, U, A), V))).toEqual(polyText(expected));
      expect(detPoly(U)).toHaveLength(1);
      expect(detPoly(V)).toHaveLength(1);
    }
  });

  it('PolynomialHermiteReduce satisfies the conditions that make the form unique', () => {
    for (const { A } of cases) {
      const { U, H } = PolynomialHermiteDecomposition(A, { output });
      expect(PolynomialHermiteReduce(A, { output })).toEqual(H);
      const h = H.map((row) => row.map(trim));
      expect(polyText(times(QX, U, A))).toEqual(polyText(h));
      expect(detPoly(U)).toHaveLength(1);
      const pivots = leading(h, (p) => p.length === 0);
      expect(isEchelon(pivots)).toBe(true);
      pivots.forEach((p, i) => {
        if (p < 0) return;
        expect(h[i][p].at(-1)?.toNumber()).toBe(1);
        for (let k = 0; k < i; k++) expect(h[k][p].length).toBeLessThan(h[i][p].length);
      });
    }
  });

  it('PopovDecomposition satisfies the conditions of a Popov form', () => {
    for (const { A } of cases) {
      const { U, P } = PopovDecomposition(A, { output });
      const p = P.map((row) => row.map(trim));
      expect(polyText(times(QX, U, A))).toEqual(polyText(p));
      expect(detPoly(U)).toHaveLength(1);
      const pivots = p.map((row) => {
        const length = Math.max(...row.map((x) => x.length));
        return length === 0 ? -1 : row.map((x) => x.length).lastIndexOf(length);
      });
      const live = pivots.filter((c) => c >= 0);
      expect(new Set(live).size).toBe(live.length);
      expect(pivots.slice(live.length).every((c) => c < 0)).toBe(true);
      live.forEach((c, i) => {
        expect(p[i][c].at(-1)?.toNumber()).toBe(1);
        p.forEach((row, k) => {
          if (k !== i) expect(row[c].length).toBeLessThan(p[i][c].length);
        });
      });
    }
  });

  it('reads and writes text in one variable', () => {
    expect(
      PolynomialSmithReduce([
        ['x', '0'],
        ['0', 'x + 1'],
      ])
    ).toEqual([
      ['1', '0'],
      ['0', 'x^2 + x'],
    ]);
    expect(
      PolynomialHermiteDecomposition([
        ['x', '1'],
        ['x^2', '0'],
      ]).H
    ).toEqual([
      ['x', '1'],
      ['0', 'x'],
    ]);
    expect(PolynomialSmithReduce([['2*s^2 - 1/2']])).toEqual([['s^2 - 1/4']]);
    expect(() => PolynomialSmithReduce([['x*y']])).toThrow();
    expect(() => PolynomialSmithReduce([['sin(x)']])).toThrow();
    expect(() => PolynomialHermiteReduce([['x'], ['x', '1']])).toThrow(RangeError);
  });
});

describe('rank forms (#1704)', () => {
  it('RankDecomposition and RangeSpace match rank_decomposition of SymPy', () => {
    for (const { A, C, F } of ref.rank) {
      const r = RankDecomposition(exact(A));
      expect(text(r.C)).toEqual(text(C));
      expect(text(r.F)).toEqual(text(F));
      expect(r.rank).toBe(F.length);
      expect(text(transposeText(RangeSpace(exact(A))))).toEqual(text(C));
      // Integer numbers are exact too, and they give numbers.
      expect(RankDecomposition(numeric(A)).F).toEqual(numeric(F));
    }
  });

  it('a floating-point matrix gives an orthonormal range basis, and Tolerance sets the rank', () => {
    const A = [
      [0.1, 0.2, 0.3],
      [0.2, 0.4, 0.6],
      [0.5, 0.1, 0.7],
    ];
    const { C, F, rank } = RankDecomposition(A);
    expect(rank).toBe(2);
    expect(distance(num(C, F), A)).toBeLessThan(1e-15);
    const basis = RangeSpace(A);
    expect(basis).toHaveLength(2);
    const projector = num(transpose(basis), basis);
    expect(distance(num(projector, A), A)).toBeLessThan(1e-15);
    const small = [
      [1.5, 0],
      [0, 1e-6],
    ];
    expect(RankDecomposition(small).rank).toBe(2);
    expect(RankDecomposition(small, { tolerance: 1e-5 }).rank).toBe(1);
    expect(RangeSpace(small, { tolerance: 1e-5 })).toHaveLength(1);
    expect(DrazinInverse(small, { tolerance: 1e-5 })[1][1]).toBe(0);
    expect(DrazinInverse(small)[1][1] / 1e6).toBeCloseTo(1, 12);
    expect(() => RankDecomposition(small, { tolerance: -1 })).toThrow(RangeError);
    expect(() => RankDecomposition([[NaN, 1]])).toThrow(RangeError);
    expect(RankDecomposition([])).toEqual({ C: [], F: [], rank: 0 });
  });

  it('DrazinInverse equals A^n (A^(2n+1))^+ A^n', () => {
    for (const { A, D } of ref.drazin) {
      expect(text(DrazinInverse(exact(A)))).toEqual(text(D));
      expect(distance(DrazinInverse(numeric(A)), numeric(D))).toBeLessThan(1e-12);
    }
    const z = DrazinInverse([
      [new Complex(0, 2), 0],
      [0, 0],
    ]) as (Complex | number)[][];
    expect(z[0][0]).toEqual(new Complex(0, -0.5));
    expect(() => DrazinInverse([[1, 2]])).toThrow(RangeError);
  });
});

function transposeText(A: readonly (readonly unknown[])[]): unknown[][] {
  return (A[0] ?? []).map((_, j) => A.map((row) => row[j]));
}

describe('symmetric and antisymmetric forms (#1704)', () => {
  it('LDLDecomposition matches LDLdecomposition of SymPy', () => {
    for (const { A, L, D } of ref.ldl) {
      const r = LDLDecomposition(exact(A));
      expect(text(r.L)).toEqual(text(L));
      expect(text(r.D)).toEqual(text(D));
      expect(distance(LDLDecomposition(numeric(A)).L, numeric(L))).toBeLessThan(1e-14);
    }
    // Hermitian: d2 = 3 - |i|^2 / 2.
    const { L, D } = LDLDecomposition([
      [2, new Complex(0, 1)],
      [new Complex(0, -1), 3],
    ]) as { L: Complex[][]; D: Complex[][] };
    expect(L[1][0]).toEqual(new Complex(0, -0.5));
    expect(D[1][1]).toEqual(new Complex(2.5, 0));
    expect(() =>
      LDLDecomposition([
        [0, 1],
        [1, 0],
      ])
    ).toThrow(NumericError);
    expect(() =>
      LDLDecomposition([
        [1, 2],
        [3, 4],
      ])
    ).toThrow(RangeError);
  });

  it('PfaffianDet equals its recursive expansion', () => {
    for (const { A, pf } of ref.pfaffian) {
      expect(PfaffianDet(numeric(A))).toBe(Number(pf));
      expect(text([[PfaffianDet(exact(A))]])).toEqual(text([[pf]]));
    }
    const half = [
      [0, 0.5, 0.25, 1.5],
      [-0.5, 0, 2.5, 0.75],
      [-0.25, -2.5, 0, 0.1],
      [-1.5, -0.75, -0.1, 0],
    ];
    // a12 a34 - a13 a24 + a14 a23
    expect(PfaffianDet(half)).toBeCloseTo(0.5 * 0.1 - 0.25 * 0.75 + 1.5 * 2.5, 14);
    expect(PfaffianDet([])).toBe(1);
    expect(() =>
      PfaffianDet([
        [0, 1],
        [1, 0],
      ])
    ).toThrow(RangeError);
  });
});

describe('similarity forms (#1704)', () => {
  it('JordanReduce finds the blocks of a known form', () => {
    for (const { A, J } of ref.jordan) {
      expect(JordanReduce(exact(A))).toEqual(numeric(J));
    }
    expect(
      JordanReduce([
        [5, 4],
        [-1, 1],
      ])
    ).toEqual([
      [3, 1],
      [0, 3],
    ]);
    const rotation = JordanReduce([
      [0, -1],
      [1, 0],
    ]) as Complex[][];
    expect([rotation[0][0].im, rotation[1][1].im]).toEqual([-1, 1]);
    expect(
      (
        JordanReduce([
          [0, 2],
          [1, 0],
        ]) as number[][]
      )[1][1]
    ).toBeCloseTo(Math.SQRT2, 15);
    expect(() => JordanReduce([[1, 2]])).toThrow(RangeError);
  });

  it('FrobeniusReduce finds the companion blocks of a known form', () => {
    for (const { A, F } of ref.frobenius) {
      expect(text(FrobeniusReduce(exact(A)))).toEqual(text(F));
      const r = FrobeniusDecomposition(exact(A));
      expect(text(r.F)).toEqual(text(F));
      const S = exact(r.S);
      expect(text(times(Q, exact(A), S))).toEqual(text(times(Q, S, exact(F))));
      expect(detQ(S).numerator).not.toBe(0n);
    }
    expect(FrobeniusReduce([])).toEqual([]);
    expect(() => FrobeniusReduce([[Infinity]])).toThrow(RangeError);
  });
});

describe('spectral forms (#1704)', () => {
  it('EigenvalueDecomposition matches the eigenvalues of SciPy and reproduces A · S = S · D', () => {
    for (const { A, values } of ref.spectral) {
      const { S, D } = EigenvalueDecomposition(A);
      const z = (x: number | Complex): Complex => (typeof x === 'number' ? new Complex(x, 0) : x);
      const n = A.length;
      const size = values.map(([re, im]) => Math.hypot(re, im));
      for (let j = 0; j < n; j++) {
        const d = z(D[j][j]);
        const best = Math.min(...values.map(([re, im]) => Math.hypot(d.re - re, d.im - im)));
        expect(best).toBeLessThan(1e-12);
        expect(d.abs()).toBeCloseTo(size[j], 11);
        let norm = 0;
        for (let i = 0; i < n; i++) {
          let s = new Complex(0, 0);
          for (let k = 0; k < n; k++) s = s.add(z(S[k][j]).multiply(new Complex(A[i][k], 0)));
          expect(s.subtract(z(S[i][j]).multiply(d)).abs()).toBeLessThan(1e-12);
          norm += z(S[i][j]).abs() ** 2;
          if (i !== j) expect(z(D[i][j]).abs()).toBe(0);
        }
        expect(norm).toBeCloseTo(1, 13);
      }
    }
    expect(() =>
      EigenvalueDecomposition([
        [1, 1],
        [0, 1],
      ])
    ).toThrow(NumericError);
    expect(() => EigenvalueDecomposition([[1, 2]])).toThrow(RangeError);
    expect(EigenvalueDecomposition([])).toEqual({ S: [], D: [] });
  });

  /** Eigenvalue sizes of a quasi triangular matrix (over a triangular one), in diagonal order. */
  function blockSizes(T: number[][], B?: number[][]): number[] {
    const out: number[] = [];
    const b = (i: number): number => (B ? B[i][i] : 1);
    for (let i = 0; i < T.length; i++) {
      if (i + 1 < T.length && T[i + 1][i] !== 0) {
        const d = T[i][i] * T[i + 1][i + 1] - T[i][i + 1] * T[i + 1][i];
        const size = Math.sqrt(Math.abs(d / (b(i) * b(i + 1))));
        out.push(size, size);
        i++;
      } else out.push(Math.abs(T[i][i] / b(i)));
    }
    return out;
  }

  it('OrderedSchurDecomposition orders the eigenvalues of a matrix and of a pencil', () => {
    for (const { A, B, values, pencil } of ref.spectral) {
      const n = A.length;
      const eye = A.map((_, i) => A.map((_, j) => (i === j ? 1 : 0)));
      const { Q: q, T } = OrderedSchurDecomposition(A);
      expect(distance(num(num(q, T), transpose(q)), A)).toBeLessThan(1e-13);
      expect(distance(num(q, transpose(q)), eye)).toBeLessThan(1e-13);
      blockSizes(T).forEach((s, i) =>
        expect(Math.abs(s / Math.hypot(values[i][0], values[i][1]) - 1)).toBeLessThan(1e-10)
      );
      const up = blockSizes(OrderedSchurDecomposition(A, 'IncreasingAbs').T);
      up.forEach((s, i) =>
        expect(
          Math.abs(s / Math.hypot(values[n - 1 - i][0], values[n - 1 - i][1]) - 1)
        ).toBeLessThan(1e-10)
      );
      const g = OrderedSchurDecomposition([A, B]);
      expect(distance(num(num(g.Q, g.S), transpose(g.P)), A)).toBeLessThan(1e-12);
      expect(distance(num(num(g.Q, g.T), transpose(g.P)), B)).toBeLessThan(1e-12);
      expect(distance(num(g.Q, transpose(g.Q)), eye)).toBeLessThan(1e-13);
      expect(distance(num(g.P, transpose(g.P)), eye)).toBeLessThan(1e-13);
      blockSizes(g.S, g.T).forEach((s, i) =>
        expect(Math.abs(s / Math.hypot(pencil[i][0], pencil[i][1]) - 1)).toBeLessThan(1e-9)
      );
    }
  });

  it('OrderedSchurDecomposition takes a real-part order and a test', () => {
    const A = [
      [1, 5, 2],
      [0, -4, 1],
      [0, 0, 3],
    ];
    const diagonalOf = (T: number[][]): number[] =>
      T.map((row, i) => Math.round(row[i] * 1e12) / 1e12);
    expect(diagonalOf(OrderedSchurDecomposition(A, 'DecreasingRe').T)).toEqual([3, 1, -4]);
    expect(diagonalOf(OrderedSchurDecomposition(A, 'IncreasingRe').T)).toEqual([-4, 1, 3]);
    expect(diagonalOf(OrderedSchurDecomposition(A, (z) => z.re < 0).T)[0]).toBe(-4);
    expect(() => OrderedSchurDecomposition(A, 'Up' as 'DecreasingRe')).toThrow(RangeError);
    expect(() => OrderedSchurDecomposition([[1, 2]])).toThrow(RangeError);
    expect(OrderedSchurDecomposition([])).toEqual({ Q: [], T: [] });
  });
});
