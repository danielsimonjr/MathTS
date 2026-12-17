/** Collection contracts whose public declarations accept unconstrained values (#1873). */
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import * as math from '../../src/index.js';

const representations = [
  ['Array', (rows: number[][]) => rows],
  ['boxed dense', (rows: number[][]) => math.matrix(rows)],
  ['boxed sparse', (rows: number[][]) => math.sparse(rows)],
  ['native dense', (rows: number[][]) => DenseMatrix.fromArray(rows)],
  ['native sparse', (rows: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(rows))],
] as const;

function collectionValues(result: unknown): unknown {
  return Array.isArray(result) ? result : (result as { toArray(): unknown }).toArray();
}

describe.each(representations)('%s unconstrained collection operands (#1873)', (_name, make) => {
  it('compares complete collections and returns scalar results', () => {
    const x = make([
      [1, 2],
      [0, 4],
    ]);
    const copy = make([
      [1, 2],
      [0, 4],
    ]);
    const y = make([
      [1, 2],
      [0, 5],
    ]);
    expect(math.compareNatural(x, y)).toBe(-1);
    expect(math.compareNatural(y, x)).toBe(1);
    expect(math.compareNatural(x, copy)).toBe(0);
    expect(
      collectionValues(
        math.evaluate('[compareNatural(x,y), compareNatural(y,x), compareNatural(x,c)]', {
          x,
          y,
          c: copy,
        })
      )
    ).toEqual([-1, 1, 0]);

    // equalScalar compares whole values for this same-representation fallback.
    expect(math.equalScalar(x, copy)).toBe(true);
    expect(math.equalScalar(x, y)).toBe(false);
    expect(math.evaluate('equalScalar(x,c)', { x, c: copy })).toBe(true);
    expect(math.evaluate('equalScalar(x,y)', { x, y })).toBe(false);
  });

  it('multiplies a collection in the third operand position', () => {
    const x = make([
      [1, 2],
      [0, 4],
    ]);
    const expected = [
      [6, 12],
      [0, 24],
    ];
    const direct = math.multiply(2, 3, x);
    const expression = math.evaluate('multiply(2,3,x)', { x });
    for (const result of [direct, expression]) {
      expect(result).toBeInstanceOf(x.constructor);
      expect(collectionValues(result)).toEqual(expected);
    }
  });

  it('accepts collection replacement data for an indexed assignment', () => {
    const x = make([
      [1, 2],
      [3, 4],
    ]);
    const replacement = make([[8, 0]]);
    const direct = math.subset(x, math.index([0], [0, 1]), replacement);
    const expression = math.evaluate('subset(x,index([1],[1,2]),replacement)', { x, replacement });
    for (const result of [direct, expression]) {
      expect(result).toBeInstanceOf(x.constructor);
      expect(collectionValues(result)).toEqual([
        [8, 0],
        [3, 4],
      ]);
    }
    expect(collectionValues(x)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
});
