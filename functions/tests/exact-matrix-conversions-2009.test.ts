import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../src/index.js';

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

const conversions = [
  'num',
  'den',
  'bigint',
  'bignumber',
  'fraction',
  'complex',
  'boolean',
  'string',
] as const;
describe.each(['dense', 'sparse'] as const)('%s concrete matrix conversions', (format) => {
  const rows = [
    [0, 0.5],
    [1.25, -1.5],
  ];
  const dense = DenseMatrix.fromArray(rows);
  const input = format === 'dense' ? dense : SparseMatrix.fromDense(dense);

  it.each(conversions)('%s keeps the scalar type and shape through both interfaces', (name) => {
    const reference = (mathjs[name] as Function)(mathjs.matrix(rows, format)) as MatrixResult;
    const expected = scalarSignature(reference.toArray());
    for (const result of [
      (math[name] as Function)(input),
      math.evaluate(name + '(x)', { x: input }),
    ] as MatrixResult[]) {
      expect(result.storage()).toBe(format);
      expect(result.size()).toEqual([2, 2]);
      expect(scalarSignature(result.toArray())).toEqual(expected);
    }
    expect(input.toArray()).toEqual(rows);
  });

  it('maps numeric counts in both argument positions and boxes decimal counts', () => {
    const values = [
      [0, 1],
      [2, 3],
    ];
    const d = DenseMatrix.fromArray(values);
    const x = format === 'dense' ? d : SparseMatrix.fromDense(d);
    for (const name of ['combinations', 'permutations'] as const) {
      const fn = math[name] as Function;
      for (const [expr, args, control] of [
        [name + '(x,0)', [x, 0], [values, 0]],
        [name + '(5,x)', [5, x], [5, values]],
        ...(name === 'permutations' ? [[name + '(x)', [x], [values]]] : []),
      ] as [string, unknown[], unknown[]][]) {
        for (const got of [fn(...args), math.evaluate(expr, { x })]) {
          expect(got).toBeInstanceOf(x.constructor);
          expect(got.toArray()).toEqual(fn(...control));
        }
      }
      const n = math.bignumber(5);
      for (const got of [fn(n, x), math.evaluate(name + '(n,x)', { n, x })] as MatrixResult[]) {
        expect(got.storage()).toBe(format);
        expect(scalarSignature(got.toArray())).toEqual(scalarSignature(fn(n, values)));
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
      math.evaluate('sparse(x)', { x }) as unknown as SparseMatrix,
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

it('sparse gives a flat vector one column and preserves an explicit row', () => {
  for (const values of [[], [0, 2], [[0, 2]]]) {
    const x = DenseMatrix.fromArray(values);
    const expected = mathjs.sparse(values);
    for (const result of [
      math.sparse(x),
      math.evaluate('sparse(x)', { x }) as unknown as SparseMatrix,
    ]) {
      expect([result.rows, result.cols]).toEqual(expected.size());
      expect(result.toArray()).toEqual(expected.toArray());
    }
  }
});
