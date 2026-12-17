import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import * as native from '../../../../src/index.js';
import { coreCollectionCalls } from '../../../fixtures/core-collection-calls.js';

describe('native numerical operations on tables', () => {
  for (const [name, operands] of Object.entries(coreCollectionCalls)) {
    it(name, () => {
      const method = (mathjs as unknown as Record<string, (...args: unknown[]) => unknown>)[name];
      // Several mathjs scalar functions require explicit mapping over a collection.
      const expected =
        operands.length === 1
          ? operands[0].map((row) => row.map((value) => method(value)))
          : method(...operands);
      const actual = (native as unknown as Record<string, (...args: unknown[]) => unknown>)[name](
        ...operands
      );
      expect(Array.isArray(expected)).toBe(true);
      expect(Array.isArray(actual)).toBe(true);
      const table = actual as number[][];
      const reference = expected as number[][];
      expect(table.length).toBe(reference.length);
      reference.forEach((row, i) => {
        expect(table[i].length).toBe(row.length);
        row.forEach((value, j) => expect(table[i][j]).toBeCloseTo(value, 11));
      });
    });
  }
});

describe('matrix-package operands through public and expression calls', () => {
  const left = [
    [0, 3],
    [4, 5],
  ];
  const right = [
    [3, 2],
    [3, 7],
  ];
  for (const format of ['dense', 'sparse']) {
    const make = (rows: number[][]) => {
      const dense = DenseMatrix.fromArray(rows);
      return format === 'dense' ? dense : SparseMatrix.fromDense(dense);
    };
    const a = make(left);
    const b = make(right);
    for (const [name, expected] of [
      [
        'bitNot',
        [
          [-1, -4],
          [-5, -6],
        ],
      ],
      [
        'bitAnd',
        [
          [0, 2],
          [0, 5],
        ],
      ],
      [
        'bitOr',
        [
          [3, 3],
          [7, 7],
        ],
      ],
      [
        'subtract',
        [
          [-3, 1],
          [1, -2],
        ],
      ],
      [
        'mod',
        [
          [0, 1],
          [1, 5],
        ],
      ],
      [
        'factorial',
        [
          [1, 6],
          [24, 120],
        ],
      ],
    ] as const) {
      it(`${name} preserves ${format} storage and values`, () => {
        const unary = name === 'bitNot' || name === 'factorial';
        const args = unary ? [a] : [a, b];
        const call = native[name] as unknown as (...xs: unknown[]) => unknown;
        for (const result of [
          call(...args),
          native.evaluate(unary ? `${name}(a)` : `${name}(a,b)`, { a, b }),
        ]) {
          expect(result).toBeInstanceOf(a.constructor);
          expect((result as unknown as DenseMatrix).toArray()).toEqual(expected);
        }
      });
    }
  }
});

it('agrees with mathjs on boolean entries and implicit zeros in boxed sparse predicates', () => {
  const entries = [
    [0, 0.5],
    [1, 2],
  ];
  const input = native.sparse(entries);
  const reference = mathjs.sparse(entries);
  for (const name of ['isInteger', 'isZero', 'not'] as const) {
    const observed = (native[name] as unknown as (v: unknown) => { toArray(): unknown })(input);
    const expected = (mathjs[name] as unknown as (v: unknown) => { toArray(): unknown })(reference);
    expect(observed.toArray()).toEqual(expected.toArray());
  }
});
