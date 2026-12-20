import { invokeRuntime } from '../../../helpers/runtime-call.js';
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, matrix, mean, median, parse, std, variance } from '../../../../src/index.js';

// NumPy 2.3.5: axis 0 and 1 values, with ddof=0 and ddof=1.
const values = [
  [1, 2, 3],
  [4, 5, 6],
];
const nativeDense = DenseMatrix.fromArray(values);
const inputs = [
  values,
  matrix(values),
  matrix(values, 'sparse'),
  nativeDense,
  SparseMatrix.fromDense(nativeDense),
];

function unwrap(value: unknown): unknown[] {
  const data = Array.isArray(value) ? value : (value as { toArray(): unknown[] }).toArray();
  return data.flat(Infinity);
}

describe('native matrix dimension reductions', () => {
  it.each(inputs)('matches NumPy values on both direct and expression axes', (input) => {
    expect(mean(input, 0)).toEqual([2.5, 3.5, 4.5]);
    expect(mean(input, 1)).toEqual([2, 5]);
    expect(median(input, 0)).toEqual([2.5, 3.5, 4.5]);
    expect(median(input, 1)).toEqual([2, 5]);
    expect(unwrap(evaluate('mean(a, 1)', { a: input }))).toEqual([2.5, 3.5, 4.5]);
    expect(unwrap(evaluate('mean(a, 2)', { a: input }))).toEqual([2, 5]);
    expect(unwrap(evaluate('median(a, 0)', { a: input }))).toEqual([2.5, 3.5, 4.5]);
    expect(unwrap(evaluate('median(a, 1)', { a: input }))).toEqual([2, 5]);
  });

  it.each(inputs)('accepts NumPy ddof through direct and expression entry points', (input) => {
    for (const [name, fn, first, second] of [
      ['variance', variance, [2.25, 2.25, 2.25], [4.5, 4.5, 4.5]],
      ['std', std, [1.5, 1.5, 1.5], [Math.sqrt(4.5), Math.sqrt(4.5), Math.sqrt(4.5)]],
    ] as const) {
      expect(fn(input, 0, { ddof: 0 })).toEqual(first);
      expect(fn(input, 0, { ddof: 1 })).toEqual(second);
      expect(unwrap(evaluate(`${name}(a, 1, opts)`, { a: input, opts: { ddof: 0 } }))).toEqual(
        first
      );
      expect(unwrap(evaluate(`${name}(a, 1, {ddof: 1})`, { a: input }))).toEqual(second);
    }
  });

  it('keeps existing sparse expression representation without options', () => {
    const input = matrix(values, 'sparse');
    const result = invokeRuntime(evaluate, 'mean(a, 1)', { a: input }) as {
      size(): number[];
      toArray(): unknown[];
    };
    expect(result.size()).toEqual([3, 1]);
    expect(result.toArray()).toEqual([[2.5], [3.5], [4.5]]);
  });

  it('supports native skipNaN options in mean expressions', () => {
    const input = [
      [1, NaN],
      [3, 5],
    ];
    expect(unwrap(evaluate('mean(a, 1, {skipNaN: true})', { a: input }))).toEqual([2, 5]);
    expect(evaluate('mean([1, NaN, 3], {skipNaN: true})')).toBe(2);
  });

  it('supports options in compiled nodes and native inline callbacks', () => {
    const compiled = parse('variance([1, 2, 3], {ddof: 0})').compile();
    expect(compiled.evaluate()).toBeCloseTo(2 / 3);
    const result = evaluate(
      'map([1, 2], f(x) = variance([x, x + 1], {ddof: 0}))',
      {},
      { unsafe: true }
    ) as unknown;
    expect(unwrap(result)).toEqual([0.25, 0.25]);
  });

  it('retains callable transform metadata', () => {
    for (const name of ['mean', 'variance', 'std']) {
      const fn = invokeRuntime(evaluate, name) as {
        name: string;
        signatures: Record<string, unknown>;
      };
      expect(fn.name).toBe(name);
      expect(Object.keys(fn.signatures).length).toBeGreaterThan(0);
    }
  });

  it('supports option objects with typed arrays and explicit normalization', () => {
    const a = new Float64Array([1, 2, 3]);
    expect(evaluate('variance(a, opts)', { a, opts: { ddof: 0 } })).toBeCloseTo(2 / 3);
    expect(evaluate('std(a, opts)', { a, opts: { ddof: 0 } })).toBeCloseTo(Math.sqrt(2 / 3));
    expect(
      evaluate('variance(a, "uncorrected", opts)', { a, opts: { skipNaN: true } })
    ).toBeCloseTo(2 / 3);
  });

  it('preserves factory overloads and validates native options', () => {
    expect(evaluate('variance([1, 2, 3], "uncorrected")')).toBeCloseTo(2 / 3);
    expect(evaluate('variance([1, 2, 3], {ddof: 0})')).toBeCloseTo(2 / 3);
    expect(() => evaluate('variance([1, 2, 3], {ddof: -1})')).toThrow(/ddof/);
    expect(() => evaluate('std([1, 2, 3], {ddof: -1})')).toThrow(/ddof/);
  });
});
