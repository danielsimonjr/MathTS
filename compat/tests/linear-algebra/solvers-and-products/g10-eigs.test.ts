import { describe, expect, it } from 'vitest';
import { withFixedRandom } from '../../parity/oracle-harness/sweep-1788.js';
import { expectSame } from '../../parity/oracle-harness/differential.js';
import { pair } from '../../parity/oracle-harness/oracle.js';

/**
 * G10 — `eigs` precision and vector scale (#1561).
 *
 * The three issue rows, each compared with the mathjs 15.3.0 oracle through the
 * differential harness (`typeOf` plus `format(value, { precision: 14 })`):
 *
 * 1. `eigs([[1, 2], [3, 4]], 2).values` is `[0, 5]` — a loose `precision` takes
 *    effect (the compat public export ignored it through the native bypass).
 * 2. `eigs([[4, 1], [2, 3]]).eigenvectors[1].vector` is about
 *    `[1.7888543819998, 1.7888543819998]` — mathjs does not unit-normalize the
 *    eigenvectors; the compat native path did.
 * 3. `eigs([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { precision: 1e-6,
 *    eigenvectors: false }).values` matches the oracle, including the
 *    `2.02e-10` entry that a loose precision leaves in the spectrum.
 */

type Eigs = (
  m: unknown,
  opts?: unknown
) => {
  values: unknown;
  eigenvectors?: { value: unknown; vector: unknown }[];
};

const valuesOf = (L: Record<string, unknown>, m: number[][], opts?: unknown): unknown =>
  ((L.eigs as Eigs)(m, opts) as { values: unknown }).values;

const vectorAt = (L: Record<string, unknown>, m: number[][], i: number): unknown => {
  const r = (L.eigs as Eigs)(m);
  const vectors = r.eigenvectors;
  if (!Array.isArray(vectors) || vectors.length <= i) {
    throw new Error(`no eigenvector at index ${i}`);
  }
  return vectors[i].vector;
};

describe('G10 eigs precision and vector scale (#1561)', () => {
  it('matches the complete eigensystem at precision 0.5 for several inverse-iteration starts', () => {
    for (const seed of [17, 42, 818]) {
      expectSame('eigs at precision 0.5, seed ' + seed, {}, (L) =>
        withFixedRandom(
          () =>
            (L.eigs as Eigs)(
              [
                [1, 2],
                [3, 4],
              ],
              0.5
            ),
          seed
        )
      );
    }
  });

  it('eigs([[1,2],[3,4]], 2) has the oracle values [0, 5]', () => {
    expectSame('eigs values at precision 2', {}, (L) =>
      valuesOf(
        L,
        [
          [1, 2],
          [3, 4],
        ],
        2
      )
    );
  });

  it('removed known-gaps precision 1/2.5/3 match the oracle (B6)', () => {
    for (const p of [1, 2.5, 3]) {
      expectSame(`eigs values at precision ${p}`, {}, (L) =>
        valuesOf(
          L,
          [
            [1, 2],
            [3, 4],
          ],
          p
        )
      );
    }
  });

  it('eigs([[4,1],[2,3]]) has the oracle eigenvector scale', () => {
    expectSame('eigs eigenvector at index 1', {}, (L) =>
      vectorAt(
        L,
        [
          [4, 1],
          [2, 3],
        ],
        1
      )
    );
    expectSame('eigs eigenvector at index 0', {}, (L) =>
      vectorAt(
        L,
        [
          [4, 1],
          [2, 3],
        ],
        0
      )
    );
  });

  it('eigs([[1,2,3],[4,5,6],[7,8,9]], {precision: 1e-6, eigenvectors: false}) has the oracle values', () => {
    expectSame('eigs values at precision 1e-6 without eigenvectors', {}, (L) =>
      valuesOf(
        L,
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
        { precision: 1e-6, eigenvectors: false }
      )
    );
  });
});

describe('BigNumber eigs public values (#1855)', () => {
  it('matches the full-precision spectrum and diagonalization for the pinned oracle fixture', () => {
    const input = [
      [-4.78, -1, -2.59, -3.26, 4.24, 4.14],
      [-1, -2.45, -0.92, -2.33, -4.68, 4.27],
      [-2.59, -0.92, -2.45, 4.17, -3.33, 3.05],
      [-3.26, -2.33, 4.17, 2.51, 1.67, 2.24],
      [4.24, -4.68, -3.33, 1.67, 2.8, 2.73],
      [4.14, 4.27, 3.05, 2.24, 2.73, -4.47],
    ];
    const run = (library: ReturnType<typeof pair>['compat']) => {
      const bignumber = library.bignumber as (value: number[][]) => unknown;
      const eigs = library.eigs as (
        matrix: unknown,
        options?: { eigenvectors: boolean }
      ) => { values: unknown[]; eigenvectors?: { vector: unknown[] }[] };
      const matrixFromColumns = library.matrixFromColumns as (
        ...columns: unknown[][]
      ) => unknown[][];
      const transpose = library.transpose as (matrix: unknown[][]) => unknown[][];
      const multiply = library.multiply as (...matrices: unknown[]) => unknown[][];
      const matrix = bignumber(input);
      const eigen = eigs(matrix);
      const valuesOnly = eigs(matrix, { eigenvectors: false });
      expect(valuesOnly).not.toHaveProperty('eigenvectors');
      const vectors = eigen.eigenvectors?.map(({ vector }) => vector) ?? [];
      expect(vectors).toHaveLength(input.length);
      const basis = matrixFromColumns(...vectors);
      const values = eigen.values.map(String);
      expect(valuesOnly.values.map(String)).toEqual(values);
      return {
        values,
        vectors: vectors.map((vector) => vector.map(String)),
        diagonalized: multiply(transpose(basis), matrix, basis).map((row) => row.map(String)),
      };
    };
    const { compat, mathjs } = pair({ precision: 64 });
    expect(run(compat)).toEqual(run(mathjs));
  });
});
