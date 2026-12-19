import { invoke } from '../../arithmetic/runtime-dispatch.js';
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../src/index.js';

type MatrixResult = { toArray(): unknown[]; size(): number[]; storage(): string };

function scalarSignature(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(scalarSignature);
  if (value && typeof value === 'object') {
    for (const type of ['BigNumber', 'Fraction', 'Complex']) {
      if (Reflect.get(value, 'is' + type)) return [type, String(value)];
    }
  }
  return [typeof value, String(value)];
}

// SymPy Rational.as_numer_denom() gives exact parts for these binary fractions.
// NumPy bool and complex casts preserve the corresponding truth and real values.
// bigint rounding and string formatting follow the established MathTS scalar contracts.
const decimals = ['0', '0.5', '1.25', '-1.5'];
const conversions = [
  ['num', 'bigint', ['0', '1', '5', '-3']],
  ['den', 'bigint', ['1', '2', '4', '2']],
  ['bigint', 'bigint', ['0', '1', '1', '-2']],
  ['bignumber', 'BigNumber', decimals],
  ['fraction', 'Fraction', decimals],
  ['complex', 'Complex', decimals],
  ['boolean', 'boolean', ['false', 'true', 'true', 'true']],
  ['string', 'string', decimals],
] as const;
describe.each(['dense', 'sparse'] as const)('%s concrete matrix conversions', (format) => {
  const rows = [
    [0, 0.5],
    [1.25, -1.5],
  ];
  const dense = DenseMatrix.fromArray(rows);
  const input = format === 'dense' ? dense : SparseMatrix.fromDense(dense);

  it.each(conversions)(
    '%s keeps the scalar type and shape through both interfaces',
    (name, type, entries) => {
      const expected = entries.map((entry, i) =>
        format === 'sparse' && i === 0 && name !== 'den' ? ['number', '0'] : [type, entry]
      );
      for (const result of [
        (math[name] as Function)(input),
        math.evaluate(name + '(x)', { x: input }),
      ] as MatrixResult[]) {
        expect(result.storage()).toBe(format);
        expect(result.size()).toEqual([2, 2]);
        expect(scalarSignature(result.toArray())).toEqual([
          expected.slice(0, 2),
          expected.slice(2),
        ]);
      }
      expect(input.toArray()).toEqual(rows);
    }
  );

  it('maps numeric counts in both argument positions and boxes decimal counts', () => {
    const values = [
      [0, 1],
      [2, 3],
    ];
    const d = DenseMatrix.fromArray(values);
    const x = format === 'dense' ? d : SparseMatrix.fromDense(d);
    for (const name of ['combinations', 'permutations'] as const) {
      const fn = math[name] as Function;
      // scipy.special.comb and perm with exact=True, for n=5 and k=0 through 3.
      const counts =
        name === 'combinations'
          ? [
              [1, 5],
              [10, 10],
            ]
          : [
              [1, 5],
              [20, 60],
            ];
      for (const [expr, args, expected] of [
        [
          name + '(x,0)',
          [x, 0],
          [
            [1, 1],
            [1, 1],
          ],
        ],
        [name + '(5,x)', [5, x], counts],
        ...(name === 'permutations'
          ? [
              [
                name + '(x)',
                [x],
                [
                  [1, 1],
                  [2, 6],
                ],
              ],
            ]
          : []),
      ] as [string, unknown[], unknown[]][]) {
        for (const got of [fn(...args), math.evaluate(expr, { x })]) {
          expect(got).toBeInstanceOf(x.constructor);
          expect(got.toArray()).toEqual(expected);
        }
      }
      const n = math.bignumber(5);
      for (const got of [fn(n, x), math.evaluate(name + '(n,x)', { n, x })] as MatrixResult[]) {
        expect(got.storage()).toBe(format);
        expect(scalarSignature(got.toArray())).toEqual(
          counts.map((row) => row.map((v) => ['BigNumber', String(v)]))
        );
      }
    }
  });

  it('returns an independent sparse matrix and retains nonfinite entries', () => {
    const d = DenseMatrix.fromArray([
      [0, NaN],
      [Infinity, -Infinity],
    ]);
    const x = format === 'dense' ? d : SparseMatrix.fromDense(d);
    for (const result of [
      math.sparse(x),
      invoke(math.evaluate, 'sparse(x)', { x }) as SparseMatrix,
    ]) {
      expect(result).toBeInstanceOf(SparseMatrix);
      expect(result).not.toBe(x);
      expect(result.toArray()).toEqual(d.toArray());
    }
  });
});

it('keeps the logical size of vectors and rectangular empty dense matrices', () => {
  for (const x of [DenseMatrix.fromArray([0, 2]), new DenseMatrix(0, 3), new DenseMatrix(2, 0)]) {
    const output = math.bigint(x) as MatrixResult;
    expect(output.size()).toEqual(x.shape);
    expect(output.toArray()).toEqual(x.shape.length === 1 ? [0n, 2n] : x.toArray());
  }
});

it('sparse preserves the concrete row orientation of flat and nested vectors', () => {
  for (const values of [[], [0, 2], [[0, 2]]]) {
    const x = DenseMatrix.fromArray(values);
    // scipy.sparse.csr_matrix treats a flat vector as a row, including the empty vector.
    for (const result of [
      math.sparse(x),
      invoke(math.evaluate, 'sparse(x)', { x }) as SparseMatrix,
    ]) {
      expect([result.rows, result.cols]).toEqual([1, x.cols]);
      expect(result.toArray()).toEqual(x.toArray());
    }
  }
});
