/**
 * Piecewise conditions and expand term splits stay linear on long text.
 */
import { describe, expect, it } from 'vitest';
import { piecewiseExpand } from '../../src/combinatorics/boolean-algebra.js';
import { expand } from '../../src/typed/algebra/expressions.js';

const BUDGET_MS = 750;

describe('relation and expand text stays bounded', () => {
  it('keeps a piecewise assumption', () => {
    const pruned = piecewiseExpand({ op: 'abs', args: ['x'] }, { assumptions: ['x >= 0'] });
    expect(pruned.pieces.length).toBeGreaterThan(0);
  });

  it('reads a long piecewise condition quickly', () => {
    const condition = 'x' + ' '.repeat(100_000) + 'y';
    const t0 = performance.now();
    expect(() => piecewiseExpand({ op: 'abs', args: ['x'] }, { assumptions: [condition] })).toThrow(
      SyntaxError
    );
    expect(performance.now() - t0).toBeLessThan(BUDGET_MS);
  });

  it('expands a product whose terms contain a long space run quickly', () => {
    const expr = '(a+' + ' '.repeat(100_000) + 'b)*(c+d)';
    const t0 = performance.now();
    try {
      expand(expr);
    } catch {
      // A rejected expression is fine; the call must still return promptly.
    }
    expect(performance.now() - t0).toBeLessThan(BUDGET_MS);
  });
});
