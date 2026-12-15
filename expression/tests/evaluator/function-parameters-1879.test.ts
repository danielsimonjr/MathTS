import { describe, it, expect } from 'vitest';
import {
  createEvaluate,
  reviveFunctionDefinition,
  getDefaultParse,
} from '../../src/evaluator/evaluate.js';
import { createParse } from '../../src/parsing/parse.js';

/**
 * #1879: a parameter of an expression function that holds a function is callable, and it
 * shadows a scope function and a namespace function of the same name (mathjs syntax.md,
 * "higher-order functions"). Calling it goes through the sandbox check of
 * `assertParameterCallable` (expression/src/sandbox/customs.ts).
 */

const math: Record<string, unknown> = {
  add: (a: number, b: number) => a + b,
  subtract: (a: number, b: number) => a - b,
  multiply: (a: number, b: number) => a * b,
  divide: (a: number, b: number) => a / b,
  pow: (a: number, b: number) => a ** b,
  unaryMinus: (a: number) => -a,
  sqrt: Math.sqrt,
  // a namespace function that is native code: callable through a parameter like by name
  abs: Math.abs,
};
const evaluate = createEvaluate(getDefaultParse(), math);
const U = { unsafe: true } as const;

describe('function-valued parameters (#1879)', () => {
  it('twice(func, x) = func(func(x)): twice(square, 2) is 16', () => {
    const scope = new Map<string, unknown>();
    evaluate('square(x) = x ^ 2', scope, U);
    evaluate('twice(func, x) = func(func(x))', scope, U);
    expect(evaluate('twice(square, 2)', scope, U)).toBe(16);
    evaluate('f(x) = 3 * x', scope, U);
    expect(evaluate('twice(f, 2)', scope, U)).toBe(18);
  });

  it('a parameter shadows a scope function of the same name', () => {
    const scope = new Map<string, unknown>();
    evaluate('square(x) = x ^ 2', scope, U);
    evaluate('f(x) = 3 * x', scope, U);
    evaluate('eps = 1e-6', scope, U);
    evaluate('nd(f, x) = (f(x + eps) - f(x - eps)) / (2 * eps)', scope, U);
    // the derivative of x^2 at 2 is 4 (the scope f = 3x would give 3)
    expect(evaluate('nd(square, 2)', scope, U) as number).toBeCloseTo(4, 6);
    expect(evaluate('nd(f, 2)', scope, U) as number).toBeCloseTo(3, 6);
  });

  it('a parameter shadows a namespace function of the same name', () => {
    const scope = new Map<string, unknown>();
    evaluate('neg(x) = -x', scope, U);
    evaluate('ap(sqrt, x) = sqrt(x)', scope, U);
    expect(evaluate('ap(neg, 9)', scope, U)).toBe(-9);
  });

  it('nested definitions: the innermost parameter wins', () => {
    const scope = new Map<string, unknown>([
      ['app', (f: (a: unknown, b: unknown) => unknown, a: unknown, b: unknown) => f(a, b)],
    ]);
    evaluate('inc(x) = x + 1', scope, U);
    evaluate('dbl(x) = 2 * x', scope, U);
    evaluate('outer(g, x) = app(inner(g, y) = g(y), dbl, x) + g(x)', scope, U);
    // inner's g is dbl: 2x; outer's g is inc: x + 1. At x = 5: 10 + 6.
    expect(evaluate('outer(inc, 5)', scope, U)).toBe(16);
  });

  it('a parameter that holds no function is a TypeError naming it', () => {
    const scope = new Map<string, unknown>();
    evaluate('call(g, x) = g(x)', scope, U);
    expect(() => evaluate('call(3, 4)', scope, U)).toThrow(/Argument 'g' was not a function/);
  });

  it('namespace functions, also native-code ones, stay callable through a parameter', () => {
    const scope = new Map<string, unknown>();
    evaluate('call(g, x) = g(x)', scope, U);
    expect(evaluate('call(sqrt, 16)', scope, U)).toBe(4);
    expect(evaluate('call(abs, -3)', scope, U)).toBe(3);
  });

  it('a rawArgs function the caller placed in the scope gets the nodes through a parameter', () => {
    const raw = Object.assign(
      (args: Array<{ toString(): string }>) => args.map((a) => a.toString()).join('|'),
      { rawArgs: true }
    );
    const scope = new Map<string, unknown>([['raw', raw]]);
    evaluate('call(g, x) = g(x + 1)', scope, U);
    expect(evaluate('call(raw, 2)', scope, U)).toBe('x + 1');
  });
});

describe('function-valued parameters: sandbox (#1879)', () => {
  /** An expression function `call(g, x) = g(x)` that host code calls with its own values. */
  function hostCall(): (g: unknown, x: unknown) => unknown {
    const scope = new Map<string, unknown>();
    return evaluate('call(g, x) = g(x)', scope, U) as (g: unknown, x: unknown) => unknown;
  }

  it('refuses a host function (Function, eval, a native method, a bound host method)', () => {
    const call = hostCall();
    expect(() => call(Function, 'return 1')).toThrow(
      /Security: parameter "g" holds a host function/
    );
    expect(() => call(Reflect.get(globalThis, 'eval'), '1')).toThrow(/host function/);
    expect(() => call(console.log, 'x')).toThrow(/host function/);
    expect(() => call([].push.bind([]), 1)).toThrow(/host function/);
    expect(() => call(Object.getOwnPropertyNames, {})).toThrow(/host function/);
  });

  it('refuses a class constructor', () => {
    const call = hostCall();
    class Thing {
      constructor(readonly v: unknown) {}
    }
    expect(() => call(Thing, 1)).toThrow(/Security: parameter "g" holds a class constructor/);
  });

  it('refuses a function named in the expression denylist (evaluate, parse, import, ...)', () => {
    const call = hostCall();
    const named = (name: string) =>
      Object.defineProperty(() => 'reached', 'name', { value: name }) as () => string;
    for (const name of ['evaluate', 'parse', 'import', 'compile', 'createUnit', 'simplify']) {
      expect(() => call(named(name), 1)).toThrow(
        new RegExp(`Security: parameter "g" holds the expression function "${name}"`)
      );
    }
    // the real parse function of this package
    expect(() => call(createParse(), '1 + 1')).toThrow(/Security: parameter "g"/);
  });

  it('a denylisted name is not resolvable as an argument inside an expression', () => {
    const scope = new Map<string, unknown>();
    evaluate('call(g, x) = g(x)', scope, U);
    for (const name of ['evaluate', 'parse', 'import', 'compile', 'Function', 'constructor']) {
      expect(() => evaluate(`call(${name}, "1")`, scope, U)).toThrow(/Undefined symbol/);
    }
  });

  it('a plain host-code function stays callable, as a scope function is', () => {
    const call = hostCall();
    expect(call((x: number) => x * 10, 4)).toBe(40);
  });

  it('the default policy refuses function definitions; a revived definition is sandboxed', () => {
    expect(() => evaluate('twice(g, x) = g(g(x))')).toThrow(/Security: function definitions/);
    // Parser.fromJSON restores a definition under the default policy with this helper.
    const scope = new Map<string, unknown>();
    reviveFunctionDefinition(getDefaultParse(), math, 'twice(g, x) = g(g(x))', scope);
    evaluate('square(x) = x ^ 2', scope, U);
    expect(evaluate('twice(square, 3)', scope)).toBe(81);
    expect(evaluate('twice(sqrt, 16)', scope)).toBe(2);
    const twice = scope.get('twice') as (g: unknown, x: unknown) => unknown;
    expect(() => twice(Function, 'return 1')).toThrow(/Security: parameter "g"/);
  });

  it('the node API (parse(...).compile()) applies the same rules', () => {
    const parse = createParse();
    const scope: Record<string, unknown> = {};
    parse('square(x) = x ^ 2').compile().evaluate(scope);
    parse('twice(func, x) = func(func(x))').compile().evaluate(scope);
    expect(parse('twice(square, 2)').compile().evaluate(scope)).toBe(16);
    const twice = scope.twice as (g: unknown, x: unknown) => unknown;
    expect(() => twice(Function, 'return 1')).toThrow(/Security: parameter "func"/);
  });
});
