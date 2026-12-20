import { describe, it, expect } from 'vitest';
import { evaluate, kolmogorovSmirnov2Test, matrix, partitionSelect } from '../../../src/index.js';
import { invokeMethod, invokeRuntime } from '../../helpers/runtime-call.js';

/**
 * #1879 item 4: a function called from an expression must not change its argument (`partitionSelect`
 * reordered the caller's Array in place, and the storage of a matrix). #1874: `kolmogorovSmirnov2Test` of a nested array never returned.
 */

describe('functions leave their arguments unchanged (#1879)', () => {
  // `sort` still reorders its Array argument in place, as mathjs does: compat re-exports the
  // native function and its #1786 sweep pins the mathjs side effect on a scope variable. The
  // copy is held for the compat refactor (#1868).

  it('partitionSelect selects in a copy of an Array or a matrix', () => {
    const a = Object.freeze([5, 2, 1, 4, 3]) as number[];
    expect(partitionSelect(a, 0)).toBe(1);
    expect(partitionSelect(a, 4)).toBe(5);
    expect(partitionSelect(a, 1, 'desc')).toBe(4);
    expect(a).toEqual([5, 2, 1, 4, 3]);
    const m = matrix([5, 2, 1, 4, 3]);
    expect(partitionSelect(m, 2)).toBe(3);
    expect((m as { toArray(): unknown }).toArray()).toEqual([5, 2, 1, 4, 3]);
  });

  it('an expression does not reorder the scope variable', () => {
    const scope = { a: [3, 1, 2], m: matrix([3, 1, 2]) };
    expect(evaluate('partitionSelect(a, 0)', scope)).toBe(1);
    expect(evaluate('partitionSelect(m, 0)', scope)).toBe(1);
    expect(scope.a).toEqual([3, 1, 2]);
    expect((scope.m as { toArray(): unknown }).toArray()).toEqual([3, 1, 2]);
  });

  it('M.map(sqrt) on a matrix in an expression passes the value to sqrt', () => {
    const scope: Record<string, unknown> = {};
    evaluate('M = [4, 9, 25]', scope, { unsafe: true });
    expect(invokeMethod(evaluate('M.map(sqrt)', scope), 'toArray')).toEqual([2, 3, 5]);
  });
});

describe('kolmogorovSmirnov2Test terminates (#1874)', () => {
  it('rejects a nested array instead of looping', { timeout: 2000 }, () => {
    expect(() =>
      invokeRuntime(
        kolmogorovSmirnov2Test,
        [
          [4, 1],
          [1, 3],
        ],
        [1, 2]
      )
    ).toThrow(/kolmogorovSmirnov2Test: expects number data/);
    expect(() => invokeRuntime(kolmogorovSmirnov2Test, [1, 2], ['a', 'b'])).toThrow(
      /expects number data/
    );
  });

  it('terminates on empty, NaN, infinite and all-equal samples', { timeout: 2000 }, () => {
    expect(() => kolmogorovSmirnov2Test([], [1])).toThrow(/non-empty/);
    const nan = kolmogorovSmirnov2Test([NaN, 1], [1, 2]);
    expect(Number.isNaN(nan.statistic)).toBe(true);
    // -inf and +inf are ordered: F1 jumps to 1/2 at -inf, F2 at 1; D = 1/2
    expect(kolmogorovSmirnov2Test([-Infinity, Infinity], [1, 2]).statistic).toBe(0.5);
    const same = kolmogorovSmirnov2Test([2, 2, 2], [2, 2]);
    expect(same.statistic).toBe(0);
    expect(same.pValue).toBe(1);
  });

  it('uses a row and sparse column as two independent samples', () => {
    const a = [1, 2, 3],
      b = [2, 3, 4];
    expect(
      evaluate('kolmogorovSmirnov2Test(a,b)', {
        a: matrix([a]),
        b: matrix(
          b.map((x) => [x]),
          'sparse'
        ),
      })
    ).toEqual(kolmogorovSmirnov2Test(a, b));
  });

  it('from an expression, a nested literal is an argument error', { timeout: 2000 }, () => {
    expect(() => evaluate('kolmogorovSmirnov2Test([[4, 1], [1, 3]], [1, 2])')).toThrow(
      /expected a vector/
    );
  });
});
