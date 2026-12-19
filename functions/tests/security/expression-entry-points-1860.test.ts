import { invokeMethod } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { evaluate, compile, parse, parser, reviver, isNode } from '../../src/index.js';

/**
 * Audit work package 7 (tracker #1860): new ways data or code enters native evaluation, and
 * the proof that each stays inside the sandbox.
 *
 * - `rawArgs` on a function the caller puts in the scope (the caller's own code).
 * - AST nodes revived from JSON.
 * - The block `ResultSet` of the node API.
 * (Revived parsers: `functions/tests/factories/parser-class-1860.test.ts`.)
 */

type RawFn = ((...args: unknown[]) => unknown) & { rawArgs?: boolean };

function rawFunction(
  body: (args: Array<{ toString(): string }>, math: unknown, scope: unknown) => unknown
): RawFn {
  const fn = body as RawFn;
  fn.rawArgs = true;
  return fn;
}

describe('rawArgs on a scope function', () => {
  it('receives the unevaluated argument nodes, like mathjs', () => {
    const raw = rawFunction((args) => args.map((a) => a.toString()).join('|'));
    expect(evaluate('raw(x + 1, 2y)', { raw })).toBe('x + 1|2 y');
    const m = mathjs.create(mathjs.all);
    m.import({ raw: rawFunction((args) => args.map((a) => a.toString()).join('|')) });
    expect(m.evaluate('raw(x + 1, 2y)')).toBe('x + 1|2 y');
    expect(compile('raw(a)').evaluate({ raw })).toBe('a');
    const p = parser();
    p.set('raw', raw);
    expect(p.evaluate('raw(q / 2)')).toBe('q / 2');
  });

  it('the nodes evaluate in the scope (a lazy argument)', () => {
    const lazyOr = rawFunction((args, _math, scope) => {
      const [a, b] = args;
      return invokeMethod(a, 'evaluate', scope) || invokeMethod(b, 'evaluate', scope);
    });
    expect(evaluate('lazyOr(x, undefinedName)', { lazyOr, x: 7 })).toBe(7);
  });

  it('sees the parameters of an enclosing expression function', () => {
    const show = rawFunction((args, _math, scope) => {
      const node = args[0];
      return invokeMethod(node, 'evaluate', scope);
    });
    const scope: Record<string, unknown> = { show };
    evaluate('g(x) = show(x + 1)', scope, { unsafe: true });
    expect(evaluate('g(4)', scope)).toBe(5);
  });

  it('gets the sandboxed namespace, never the unsafe one', () => {
    let seen: Record<string, unknown> = {};
    const peek = rawFunction((_args, math) => {
      seen = math as Record<string, unknown>;
      return 0;
    });
    evaluate('peek(1)', { peek });
    for (const name of [
      'evaluate',
      'parse',
      'compile',
      'simplify',
      'derivative',
      'import',
      'typed',
    ]) {
      expect(Object.hasOwn(seen, name), name).toBe(false);
    }
    expect(typeof seen.add).toBe('function');
  });

  it('an expression cannot mark its own function rawArgs', () => {
    const scope: Record<string, unknown> = {};
    expect(() => evaluate('f(x) = x; f.rawArgs = true', scope, { unsafe: true })).toThrow(
      /No access to property "rawArgs"/
    );
    expect((scope.f as RawFn | undefined)?.rawArgs).toBeUndefined();
    // Nor through an object it builds or an assignment target it names.
    expect(() =>
      evaluate('f(x) = x; o = {rawArgs: true}; f.rawArgs = o.rawArgs', {}, { unsafe: true })
    ).toThrow(/No access/);
  });

  it('a scope function without the flag gets evaluated arguments', () => {
    expect(evaluate('plain(x + 1)', { plain: (v: number) => v * 2, x: 1 })).toBe(4);
  });
});

describe('AST nodes revived from JSON', () => {
  it('every node type round-trips and evaluates like the parsed tree', () => {
    const texts: Array<[string, Record<string, unknown>]> = [
      ['2 + x * 3', { x: 4 }],
      ['sin(pi / 2)', {}],
      ['a > 1 ? 2 : 3', { a: 2 }],
      ['[1, 2; 3, 4][2, 1]', {}],
      ['{u: 1, v: 2}.v', {}],
      ['1 < x < 5', { x: 2 }],
      ['(x + 1)', { x: 1 }],
      ['1:3', {}],
      ['o.p', { o: { p: 9 } }],
    ];
    for (const [text, scope] of texts) {
      const node = parse(text);
      const back = JSON.parse(JSON.stringify(node), reviver) as ReturnType<typeof parse>;
      expect(isNode(back), text).toBe(true);
      expect(back.type).toBe(node.type);
      expect(back.toString()).toBe(node.toString());
      expect(back.constructor).toBe(node.constructor);
      expect(JSON.stringify(back.evaluate({ ...scope }))).toBe(
        JSON.stringify(node.evaluate({ ...scope }))
      );
    }
    for (const text of ['x = 2', 'f(x) = x^2', 'a = 1; b = 2']) {
      const node = parse(text);
      const back = JSON.parse(JSON.stringify(node), reviver) as ReturnType<typeof parse>;
      expect(back.type).toBe(node.type);
      expect(back.toString()).toBe(node.toString());
    }
  });

  it('a revived tree resolves against the sandboxed namespace and the default access rules', () => {
    const revive = (text: string) =>
      JSON.parse(JSON.stringify(parse(text)), reviver) as ReturnType<typeof parse>;
    expect(() => revive('parse("1 + 1")').evaluate()).toThrow(/Undefined function parse/);
    expect(() => revive('evaluate("1")').evaluate()).toThrow(/Undefined function evaluate/);
    expect(() => revive('"abc".toUpperCase()').evaluate()).toThrow(/No access to method/);
    expect(() => revive('a.constructor').evaluate({ a: {} })).toThrow(/No access to property/);
  });

  it('crafted JSON cannot reach host functions', () => {
    const tag = (type: string, fields: Record<string, unknown>) =>
      JSON.stringify({ mathts: type, ...fields });
    const op = JSON.parse(
      `{"mathts":"OperatorNode","op":"+","fn":"constructor","args":[${tag('ConstantNode', { value: 1 })},${tag('ConstantNode', { value: 2 })}],"implicit":false,"isPercentage":false}`,
      reviver
    ) as ReturnType<typeof parse>;
    expect(() => op.evaluate()).toThrow(/constructor/);
    const sym = JSON.parse(tag('SymbolNode', { name: 'evaluate' }), reviver) as ReturnType<
      typeof parse
    >;
    expect(() => sym.evaluate()).toThrow(/Undefined symbol evaluate/);
    // A tag that names no class stays plain data.
    for (const name of ['constructor', '__proto__', 'Node', 'Function']) {
      const value = JSON.parse(tag(name, { value: 1 }), reviver) as Record<string, unknown>;
      expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
    }
  });
});

describe('block results through the node API', () => {
  it('parse(block).compile().evaluate() returns a ResultSet of the visible statements', () => {
    const scope = {};
    const result = parse('a = 1; b = 2\n a + b').compile().evaluate(scope) as {
      isResultSet: boolean;
      entries: unknown[];
    };
    expect(result.isResultSet).toBe(true);
    expect(result.entries).toEqual([2, 3]);
    expect(mathjs.evaluate('a = 1; b = 2\n a + b').entries).toEqual(result.entries);
  });

  it('evaluate keeps its documented shape: one visible value, or an Array of several', () => {
    expect(evaluate('1; 2; 3')).toBe(3);
    expect(evaluate('1\n2\n1 + 2')).toEqual([1, 2, 3]);
    expect(evaluate('a = 3; b = 4; a + b', {}, { unsafe: true })).toBe(7);
    expect(() => evaluate('a = 1; b = 2')).toThrow(/^Security: assignment/);
  });
});
