import { describe, expect, it } from 'vitest';
import { simplify } from '../../../../src/factories/index.js';
import { runWithConfig } from '../../../../src/support/config-api.js';

const simplifyExpr = simplify as (...args: unknown[]) => { toString(): string };

describe('simplify of distinct linear sums (#1314)', () => {
  it('preserves each distinct symbol and its order in a long sum', () => {
    const input = Array.from({ length: 200 }, (_, i) => `x${i}`).join(' + ');
    expect(simplifyExpr(input).toString()).toBe(input);
  });

  it('preserves the built-in grouping and resolves the scope', () => {
    expect(simplifyExpr('x + (y + z)').toString()).toBe('x + y + z');
    expect(simplifyExpr('x + y + z', { y: 0 }).toString()).toBe('x + z');
    expect(simplifyExpr('x + x + y').toString()).toBe('2 * x + y');
  });

  it('applies explicitly supplied rules to distinct symbols', () => {
    expect(simplifyExpr('x + y', ['n1 + n2 -> n1']).toString()).toBe('x');
  });
});

describe('simplify rule reuse', () => {
  it('parses replacement literals under the active numeric configuration', () => {
    const rules = ['f(n) -> 2'];
    const run = () => simplifyExpr('f(x)', rules);
    expect(run()).toMatchObject({ value: 2 });
    expect(runWithConfig({ number: 'bigint' }, run)).toMatchObject({ value: 2n });
    expect(run()).toMatchObject({ value: 2 });
  });

  it('keeps a later compatible match when a string contains a structural delimiter', () => {
    const expr = 'f(g(h("1,S:y") + h("1", y)), h("1", y))';
    expect(simplifyExpr(expr, ['f(g(n1 + n2), n1) -> n2']).toString()).toBe('h("1,S:y")');
  });

  it('rebuilds expanded patterns after the caller changes commutativity in place', () => {
    const rules = ['n * n -> n ^ 2'];
    const context = { multiply: { commutative: true } };
    const run = () => simplifyExpr('a * b * b', rules, new Map(), { context }).toString();
    expect(run()).toBe('b ^ 2 * a');
    context.multiply.commutative = false;
    expect(run()).toBe('a * b ^ 2');
  });
});
