/**
 * Challenger failing test for #2484 Slice 2 (Refs #2484, Refs #1855).
 *
 * Pins three type-level gaps in the newly exported non-`*Ctor` public types
 * (`Simplify`, `ParseFunction`, `MathJsFactory`) against pinned `mathjs@15.3.0`.
 * The identical consumer assertions compile with 0 errors against `mathjs@15.3.0`.
 *
 * Fails `tsc -p compat/tsconfig.test.json --noEmit` until F1-F3 are fixed.
 */
import { describe, expect, it } from 'vitest';
import { create, factory, isNode, matrix, parse, simplify } from '../../src/index.js';
import type {
  MathExpression,
  MathJsFactory,
  MathNode,
  ParseFunction,
  Simplify,
  SimplifyContext,
  SimplifyOptions,
} from '../../src/index.js';

describe('Issue #2484 Slice 2 challenger findings (Refs #2484, Refs #1855)', () => {
  it('F1: Simplify overloads return MathNode (matching mathjs@15.3.0 and runtime isNode)', () => {
    const simplifyFn: Simplify = simplify;
    const ctx: SimplifyContext = {
      add: { trivial: true, total: true, commutative: true, associative: true },
    };
    const opts: SimplifyOptions = { exactFractions: true, context: ctx };

    // Each call returns a MathNode at runtime in both mathjs@15.3.0 and compat,
    // and is typed as returning MathNode in mathjs@15.3.0.
    // Currently fails tsc: Type 'unknown' is not assignable to type 'MathNode'.
    const n1: MathNode = simplifyFn('x + x');
    const n2: MathNode = simplifyFn('x + x', simplifyFn.rules, { x: 1 }, opts);
    const n3: MathNode = simplifyFn('x + x', { x: 1 }, opts);

    expect(isNode(n1)).toBe(true);
    expect(isNode(n2)).toBe(true);
    expect(isNode(n3)).toBe(true);
  });

  it('F2: ParseFunction accepts MathExpression and MathExpression[] (matching mathjs@15.3.0)', () => {
    const parseFn: ParseFunction = parse;
    const expr: MathExpression = '1 + 2';
    const exprs: MathExpression[] = ['1 + 2', '3 + 4'];

    // Both overloads compile cleanly against mathjs@15.3.0 ParseFunction.
    // Currently fails tsc: Argument of type 'MathExpression' / 'MathExpression[]' is not assignable.
    const node: MathNode = parseFn(expr);
    const nodes: MathNode[] = parseFn(exprs);

    expect(isNode(node)).toBe(true);
    expect(nodes.length).toBe(2);
    expect(String(parse(matrix(['1 + 1'])))).toBe('[1 + 1]');
  });

  it('F3: compat { create, factory } is assignable to MathJsFactory (matching mathjs@15.3.0)', () => {
    // In mathjs@15.3.0, `{ create: mathjs.create, factory: mathjs.factory }` is assignable
    // to `MathJsFactory`. In compat, `factory` takes mutable `string[]` dependencies while
    // `MathJsFactory['factory']` requires `readonly MathJsFunctionName[]`.
    const compatFactory: MathJsFactory = {
      create,
      factory,
    };

    expect(typeof compatFactory.create).toBe('function');
    expect(typeof compatFactory.factory).toBe('function');
  });
});
