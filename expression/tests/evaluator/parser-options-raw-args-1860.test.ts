import { describe, it, expect } from 'vitest';
import { Parser, createParserClass } from '../../src/parsing/Parser.js';
import { createEvaluate, reviveFunctionDefinition } from '../../src/evaluator/evaluate.js';
import { getDefaultParse } from '../../src/evaluator/evaluate.js';
import { getDefaultMathScope } from '../../src/evaluator/default-math-scope.js';

/**
 * Audit work package 7 (#1860), expression package: the per-parser policy, the sandboxed
 * function reviver of `Parser.fromJSON`, and `rawArgs` on a scope function in the standalone
 * compiler that `evaluate` uses.
 */
describe('Parser options are per parser', () => {
  it('a default Parser is sandboxed; new Parser({ unsafe: true }) is not', () => {
    expect(() => new Parser().evaluate('x = 1')).toThrow(/^Security: assignment/);
    const open = new Parser({ unsafe: true });
    expect(open.evaluate('x = 1')).toBe(1);
    expect(open.evaluate('f(t) = t + x')).toBeTypeOf('function');
    expect(open.evaluate('f(2)')).toBe(3);
  });

  it('toJSON carries no options and fromJSON gives the default policy', () => {
    const open = new Parser({ unsafe: true });
    open.evaluate('f(t) = 2 t');
    const json = open.toJSON();
    expect(JSON.stringify(json)).not.toContain('unsafe');
    const back = Parser.fromJSON(json);
    expect(back.evaluate('f(4)')).toBe(8);
    expect(() => back.evaluate('y = 1')).toThrow(/^Security: assignment/);
  });

  it('a host evaluate gets the parser options as its third argument', () => {
    const seen: unknown[] = [];
    const Host = createParserClass({
      evaluate: (_e: unknown, _s: unknown, o?: unknown) => {
        seen.push(o);
        return 0;
      },
      parse: getDefaultParse(),
    } as unknown as Parameters<typeof createParserClass>[0]);
    new Host().evaluate('1');
    new Host({ physics: true }).evaluate('1');
    expect(seen).toEqual([undefined, { physics: true }]);
  });

  it('a host without reviveFunction evaluates the function text with its own evaluate', () => {
    const calls: string[] = [];
    const Host = createParserClass({
      evaluate: (e: unknown) => {
        calls.push(String(e));
        return undefined;
      },
      parse: getDefaultParse(),
    } as unknown as Parameters<typeof createParserClass>[0]);
    Host.fromJSON({ variables: {}, functions: { f: 'f(x) = x' } });
    expect(calls).toEqual(['f(x) = x']);
  });
});

describe('reviveFunctionDefinition', () => {
  const define = (source: string) =>
    reviveFunctionDefinition(getDefaultParse(), getDefaultMathScope(), source, new Map());

  it('defines one function whose body passes the validator', () => {
    const scope = new Map<string, unknown>();
    reviveFunctionDefinition(getDefaultParse(), getDefaultMathScope(), 'g(a, b) = a * b', scope);
    expect((scope.get('g') as (a: number, b: number) => number)(3, 4)).toBe(12);
  });

  it('refuses anything else', () => {
    expect(() => define('x = 1')).toThrow(/^Security: a serialized parser function/);
    expect(() => define('f(x) = x; y = 2')).toThrow(/^Security: a serialized parser function/);
    expect(() => define('f(x) = (y = 2)')).toThrow(/^Security: assignment/);
    expect(() => define('f(x) = evaluate("1")')).toThrow(/forbidden function "evaluate"/);
  });
});

describe('rawArgs on a scope function (standalone compiler)', () => {
  const evaluate = createEvaluate();

  it('passes the nodes, the namespace and the scope', () => {
    let math: unknown;
    const raw = Object.assign(
      (args: unknown[], m: unknown) => {
        math = m;
        return args.map(String).join(',');
      },
      { rawArgs: true }
    );
    expect(evaluate('raw(a + b, c)', { raw })).toBe('a + b,c');
    expect(math).toBe(getDefaultMathScope());
  });

  it('a raw scope function shadows a raw namespace function', () => {
    const map = Object.assign((args: unknown[]) => `mine:${args.length}`, { rawArgs: true });
    expect(evaluate('map([1, 2], x > 1)', { map })).toBe('mine:2');
  });

  it('expression-defined functions never carry the flag', () => {
    // The default scope has no `subset`, so the property assignment does not even compile;
    // with one (the functions package) it throws `No access to property "rawArgs"`.
    const scope: Record<string, unknown> = {};
    expect(() => evaluate('f(x) = x; f.rawArgs = true', scope, { unsafe: true })).toThrow();
    evaluate('f(x) = x', scope, { unsafe: true });
    expect((scope.f as { rawArgs?: unknown }).rawArgs).toBeUndefined();
  });
});
