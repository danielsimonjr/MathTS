import { expect, it } from 'vitest';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { bignumber, fraction, multiply, schur, transpose } from '../../../dist/index.js';

type Rows = BigNumber[][];
function verify(input: unknown[][], reference: Rows) {
  const { U, T } = schur(input) as { U: Rows; T: Rows };
  const rebuilt = multiply(multiply(U, T), transpose(U)) as Rows;
  const identity = multiply(transpose(U), U) as Rows;
  const scale = reference.flat().reduce((v, x) => (x.abs().gt(v) ? x.abs() : v), bignumber(1));
  for (let i = 0; i < U.length; i++)
    for (let j = 0; j < U.length; j++) {
      expect(rebuilt[i][j].minus(reference[i][j]).abs().div(scale).lt('1e-42')).toBe(true);
      expect(
        identity[i][j]
          .minus(Number(i === j))
          .abs()
          .lt('1e-42')
      ).toBe(true);
      if (j < i - 1) expect(T[i][j].isZero()).toBe(true);
    }
  return T;
}

it('retains the eigenvalues of a lower triangular integer matrix beyond 2^53', () => {
  const h = 9007199254740993n;
  const a = [
    [h, 0n],
    [-4n, h + 1n],
  ];
  const result = verify(
    a,
    a.map((r) => r.map((v) => bignumber(String(v))))
  );
  expect(result[1][0].isZero()).toBe(true);
  expect(result.map((r, i) => String(r[i])).sort()).toEqual([String(h), String(h + 1n)]);
});

it('reduces a decimal matrix at a scale beyond binary64', () => {
  const a = [
    [3, 1, 0],
    [1, 3, 1],
    [0, 1, 3],
  ].map((r) => r.map((v) => bignumber(v).times('1e400')));
  const t = verify(a, a);
  expect(t[1][0].isZero() && t[2][1].isZero()).toBe(true);
  const vals = t.map((r, i) => r[i].div('1e400')).sort((x, y) => x.compare(y));
  const root = bignumber(2).sqrt();
  for (const [i, expected] of [
    bignumber(3).minus(root),
    bignumber(3),
    bignumber(3).plus(root),
  ].entries())
    expect(vals[i].minus(expected).abs().lt('1e-42')).toBe(true);
});

it('retains the real two-by-two block of a complex conjugate pair', () => {
  const a = [
    [0, -1],
    [1, 0],
  ];
  const t = verify(
    a.map((r) => r.map((x) => fraction(x, 3))),
    a.map((r) => r.map((x) => bignumber(x).div(3)))
  );
  expect(t[0][1].times(t[1][0]).lt(0)).toBe(true);
});

it('breaks zero-shift stagnation in a cyclic permutation', () => {
  const a = [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ].map((row) => row.map((x) => bignumber(x)));
  const t = verify(a, a);
  expect(t[1][0].isZero() || t[2][1].isZero()).toBe(true);
});
