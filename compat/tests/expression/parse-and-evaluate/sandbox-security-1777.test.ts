import { requireMembers } from '../../helpers/runtime-surface.js';
import { describe, it, expect } from 'vitest';
import { create, all } from '../../../src/index.js';
import * as mathjs from 'mathjs';
import {
  asMathjsExpressionScopeValue,
  unwrapMathjsExpressionScopeValue,
} from '../../../src/expression/factory-expression.js';
import { remapMathjsSandboxEvaluateError } from '../../../src/errors/sandbox-errors.js';

const math = create(all);

describe('#1777 compat sandbox error messages (mathjs 15.3.0 oracle)', () => {
  it('bare constructor/toString use property-access errors, not undefined symbol', () => {
    expect(() => math.evaluate('constructor', {})).toThrow(/No access to property "constructor"/);
    expect(() => math.evaluate('toString', {})).toThrow(
      /Cannot access method "toString" as a property/
    );
  });

  it('member constructor access matches mathjs', () => {
    expect(() => math.evaluate('sin.constructor')).toThrow(/No access to property "constructor"/);
    expect(() => math.evaluate('({a:1})["constructor"]')).toThrow(
      /No access to property "constructor"/
    );
    expect(() => math.evaluate('obj.constructor', { obj: { a: 42 } })).toThrow(
      /No access to property "constructor"/
    );
  });

  it('rejects object literals with forbidden keys that parse would strip', () => {
    expect(() => math.evaluate('{constructor: 2}')).toThrow(/No access to property "constructor"/);
    expect(() => math.evaluate('{hasOwnProperty: 2}')).toThrow(
      /No access to property "hasOwnProperty"/
    );
  });

  it('valueless unit symbol chain resolves like mathjs', () => {
    expect(math.evaluate('chain')).toEqual(math.unit('chain'));
  });

  it('mathWithTransform functions are plain for the security namespace scan', () => {
    function isPlainFunction(fn: unknown): boolean {
      return (
        typeof fn === 'function' &&
        (fn as { prototype?: { constructor?: unknown } }).prototype?.constructor === fn
      );
    }
    for (const [name, value] of Object.entries(math.expression.mathWithTransform)) {
      if (typeof value === 'function') {
        expect(isPlainFunction(value), `plain function expected for ${name}`).toBe(true);
      }
    }
  });

  it('asMathjsExpressionScopeValue wraps arrow functions without mutating them', () => {
    const arrow = (x: number) => x + 1;
    expect((arrow as { prototype?: unknown }).prototype).toBeUndefined();
    const wrapped = asMathjsExpressionScopeValue(arrow) as ((x: number) => number) & {
      prototype?: { constructor?: unknown };
    };
    expect(wrapped).not.toBe(arrow);
    expect(wrapped.prototype?.constructor).toBe(wrapped);
    expect(wrapped(41)).toBe(42);
    expect((arrow as { prototype?: unknown }).prototype).toBeUndefined();
    expect(asMathjsExpressionScopeValue(arrow)).toBe(wrapped);
    expect(unwrapMathjsExpressionScopeValue(wrapped)).toBe(arrow);
    expect(unwrapMathjsExpressionScopeValue(123)).toBe(123);
  });

  /** The error of one evaluate call, as `Constructor: message`, or the value. */
  function outcome(lib: { evaluate: (expr: string) => unknown }, expr: string): string {
    try {
      return 'value ' + JSON.stringify(lib.evaluate(expr));
    } catch (error) {
      return `${(error as Error).constructor.name}: ${(error as Error).message}`;
    }
  }
  const oracle = requireMembers<{ evaluate: (expr: string) => unknown }>(
    mathjs.create(mathjs.all),
    'evaluate'
  );
  const subject = requireMembers<{ evaluate: (expr: string) => unknown }>(math, 'evaluate');

  // #1786: the index wrapper (`wrapCompatSandboxIndex`) is gone; an Index is a
  // receiver under the mathjs member-access rules, so its methods need no proxy.
  it('an Index answers its methods inside an expression, as in mathjs', () => {
    for (const expr of [
      'index(1, 2).dimension(0)',
      'index(1, 2).size()',
      'index(1, 2).isScalar()',
      'index(1, 2).constructor',
      'index(1, 2).toString()',
    ]) {
      expect(outcome(subject, expr), expr).toBe(outcome(oracle, expr));
    }
    expect(outcome(subject, 'index(1, 2).constructor')).toMatch(
      /No access to property "constructor"/
    );
  });

  // #1786: the source-text guards (`guardMathjsObjectLiteralKeys`,
  // `guardMathjsForbiddenArrayMemberAssignment`) are gone; the member-access helpers of
  // the node classes throw the same errors, for every spelling of the key.
  it('forbidden object-literal keys and array member assignments throw as in mathjs', () => {
    expect(() => math.evaluate('a = [1, 2]; a.map = 1')).toThrow(/No access to property "map"/);
    expect(() => math.evaluate('{"\\u0063onstructor": 1}')).toThrow(
      /No access to property "constructor"/
    );
    expect(() => math.evaluate('x = { toString: 1 }')).toThrow(/No access to property "toString"/);
    for (const expr of [
      'a = [1, 2]; a.map = 1',
      'a = [1, 2]; a.filter = 1',
      'a = [1, 2]; a.foo = 1',
      'a = [1, 2]; a.length = 0',
      '{"\\u0063onstructor": 1}',
      'x = { toString: 1 }',
      '{valueOf: 1}',
      '{isPrototypeOf: 1}',
      '{__proto__: 1}',
      '{"__proto__": 1}.a',
      '{hasOwnProperty: 2}',
      '{constructor: 2}.constructor',
      'o = {a: 1}; o.constructor = 2',
      'o = {a: 1}; o.__proto__ = 2',
      'o = {a: 1}; o["__proto__"]',
    ]) {
      expect(outcome(subject, expr), expr).toBe(outcome(oracle, expr));
    }
  });

  it('remapMathjsSandboxEvaluateError maps index and subset errors and rethrows others', () => {
    expect(() =>
      remapMathjsSandboxEvaluateError(
        new Error('Index must be an integer (value: [object Object])')
      )
    ).toThrow('Array expected for index');
    expect(() =>
      remapMathjsSandboxEvaluateError(
        new TypeError(
          'Unexpected type of argument in function subset (expected: Index, actual: any)'
        )
      )
    ).toThrow(/actual: Object/);
    expect(() => remapMathjsSandboxEvaluateError(new Error('other'))).toThrow('other');
    expect(() => remapMathjsSandboxEvaluateError('non-error')).toThrow('non-error');
  });

  it('compile supports both mathjs policy and safe policy', () => {
    expect(math.compile('2 + 3').evaluate()).toBe(5);
    const compileWithOpts = math.compileExpr as (
      expr: string,
      opts?: { safe?: boolean }
    ) => { evaluate: () => unknown };
    const evalWithOpts = math.evaluateWithOptions as (
      expr: string,
      scope?: Record<string, unknown>,
      opts?: { safe?: boolean }
    ) => unknown;
    expect(compileWithOpts('2 + 3', { safe: true }).evaluate()).toBe(5);
    // The `{ safe: true }` opt-in (#1549) needs a scope argument: an `undefined` scope is
    // refused with the mathjs typed-function error, as in mathjs 15.3.0 (#1786).
    expect(evalWithOpts('2 + 3', {}, { safe: true })).toBe(5);
    const undefinedScope = (lib: { evaluate: (...args: unknown[]) => unknown }): string => {
      try {
        return 'value ' + String(lib.evaluate('2 + 3', undefined));
      } catch (error) {
        return `${(error as Error).constructor.name}: ${(error as Error).message}`;
      }
    };
    expect(
      undefinedScope(
        requireMembers<{ evaluate: (...args: unknown[]) => unknown }>(math, 'evaluate')
      )
    ).toBe(
      undefinedScope(
        requireMembers<{ evaluate: (...args: unknown[]) => unknown }>(oracle, 'evaluate')
      )
    );
    expect(() => evalWithOpts('2 + 3', undefined, { safe: true })).toThrow(TypeError);
  });
});
