import { invokeRuntime, invokeMethod } from '../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { Parser, parser, reviver, replacer, evaluate } from '../../src/index.js';

/**
 * Audit work package 7 (tracker #1860): native `parser()` returns an instance of the native
 * `Parser` class with the mathjs capability set, and keeps the native security model: a parser
 * is sandboxed by default, the opt-out is per parser, and JSON never carries the opt-out.
 */
describe('native parser() is a Parser', () => {
  it('returns an instance of the exported Parser class', () => {
    const p = parser();
    expect(p).toBeInstanceOf(Parser);
    expect(p.isParser).toBe(true);
    expect(p.type).toBe('Parser');
    expect(new Parser()).toBeInstanceOf(Parser);
  });

  it('has every mathjs Parser member', () => {
    const p = invokeRuntime(parser) as Record<string, unknown>;
    const oracle = invokeMethod(mathjs, 'parser') as Record<string, unknown>;
    const members = new Set<string>();
    for (let o: object | null = Object.getPrototypeOf(oracle); o !== Object.prototype && o;) {
      for (const n of Object.getOwnPropertyNames(o)) if (n !== 'constructor') members.add(n);
      o = Object.getPrototypeOf(o) as object | null;
    }
    for (const n of members) expect(n in p, n).toBe(true);
    expect(typeof Parser.fromJSON).toBe('function');
  });

  it('get / set / getAll / getAllAsMap / remove / clear', () => {
    const p = parser();
    p.set('x', 3);
    p.set('y', 4);
    expect(p.get('x')).toBe(3);
    expect(p.get('missing')).toBeUndefined();
    expect(p.getAll()).toEqual({ x: 3, y: 4 });
    const map = p.getAllAsMap();
    expect(map).toBeInstanceOf(Map);
    expect([...map.entries()]).toEqual([
      ['x', 3],
      ['y', 4],
    ]);
    p.remove('x');
    expect(p.get('x')).toBeUndefined();
    p.clear();
    expect(p.getAll()).toEqual({});
  });

  it('evaluates a string and an array of strings against its scope', () => {
    const p = parser();
    p.set('x', 3);
    expect(p.evaluate('x^2 + 1')).toBe(10);
    expect(p.evaluate(['x + 1', 'x * 2'])).toEqual([4, 6]);
  });

  it('getAll copies the scope like mathjs: a reserved name is refused, not written', () => {
    const p = parser();
    p.set('__proto__', { polluted: true });
    expect(() => p.getAll()).toThrow(/No access to property "__proto__"/);
    expect(p.getAllAsMap().get('__proto__')).toEqual({ polluted: true });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('native parser policy: sandboxed by default, opt-out per parser', () => {
  it('a default parser refuses assignment and function definitions', () => {
    const p = parser();
    expect(() => p.evaluate('x = 3')).toThrow(/^Security: assignment/);
    expect(() => p.evaluate('f(x) = x^2')).toThrow(/^Security: function definitions/);
    expect(() => p.evaluate('parse("1")')).toThrow(/^Security: call to forbidden function/);
    expect(() => new Parser().evaluate('x = 3')).toThrow(/^Security:/);
  });

  it('parser({ unsafe: true }) allows them for every evaluate of that parser', () => {
    const p = parser({ unsafe: true });
    expect(p.evaluate('x = 3')).toBe(3);
    expect(p.evaluate('x + 1')).toBe(4);
    p.evaluate('f(x) = x^2');
    expect(p.evaluate('f(3)')).toBe(9);
    expect(p.get('x')).toBe(3);
  });

  it('the options are per parser: one unsafe parser does not open another', () => {
    const unsafe = parser({ unsafe: true });
    const safe = parser();
    unsafe.evaluate('a = 1');
    expect(() => safe.evaluate('a = 1')).toThrow(/^Security:/);
  });

  it('the options cannot be changed through the object or an expression', () => {
    const p = parser();
    expect(Object.keys(p)).toEqual([]);
    p.set('self', p);
    expect(() => p.evaluate('self.evaluate("x = 1")')).toThrow(/^Security:/);
    expect(() => p.evaluate('self.set("x", 1)')).toThrow(/No access to method "set"/);
    expect(() => p.evaluate('self.toJSON()')).toThrow(/No access to method "toJSON"/);
    expect(() => p.evaluate('self.scope')).toThrow(/No access/);
  });
});

describe('Parser JSON round trip (#1860)', () => {
  it('toJSON writes variables and function definitions; fromJSON restores them', () => {
    const p = parser({ unsafe: true });
    p.evaluate('y = 2');
    p.evaluate('f(x) = x^2 + y');
    const json = p.toJSON() as Record<string, unknown>;
    expect(json.variables).toEqual({ y: 2 });
    expect(json.functions).toEqual({ f: 'f(x) = x ^ 2 + y' });
    const back = Parser.fromJSON(JSON.parse(JSON.stringify(p), reviver));
    expect(back).toBeInstanceOf(Parser);
    expect(back.evaluate('f(3)')).toBe(11);
    // mathjs gives the same value for the same parser
    const m = mathjs.parser();
    m.evaluate('y = 2');
    m.evaluate('f(x) = x^2 + y');
    expect(m.evaluate('f(3)')).toBe(back.evaluate('f(3)'));
  });

  it('keeps exact values through replacer + reviver', () => {
    const p = parser();
    p.set('c', evaluate('2 + 3i'));
    const back = Parser.fromJSON(JSON.parse(JSON.stringify(p, replacer), reviver));
    expect(String(back.get('c'))).toBe('2 + 3i');
  });

  it('a revived parser has the default policy, even from an unsafe one', () => {
    const back = Parser.fromJSON(parser({ unsafe: true }).toJSON());
    expect(() => back.evaluate('x = 1')).toThrow(/^Security: assignment/);
    expect(JSON.stringify(parser({ unsafe: true }))).not.toContain('unsafe');
  });

  it('a serialized function must be one definition whose body passes the sandbox', () => {
    const revive = (fn: string) => Parser.fromJSON({ variables: {}, functions: { f: fn } });
    expect(() => revive('f(x) = x; z = 3')).toThrow(/^Security: a serialized parser function/);
    expect(() => revive('z = 3')).toThrow(/^Security: a serialized parser function/);
    expect(() => revive('2 + 3')).toThrow(/^Security: a serialized parser function/);
    expect(() => revive('f(x) = (z = 3)')).toThrow(/^Security: assignment/);
    expect(() => revive('f(x) = g(y) = y')).toThrow(/^Security: function definitions/);
    expect(() => revive('f(x) = parse("1")')).toThrow(/forbidden function "parse"/);
    expect(() => revive('f(x) = evaluate("1")')).toThrow(/forbidden function "evaluate"/);
    // A forbidden name read as a value resolves against the sandboxed namespace: absent.
    expect(() => revive('f(x) = map([1], parse)').evaluate('f(1)')).toThrow(
      /Undefined symbol parse/
    );
    expect(() =>
      Reflect.apply(Parser.fromJSON, Parser, [{ variables: {}, functions: { f: 3 } }])
    ).toThrow(TypeError);
  });

  it('names such as __proto__ and constructor in the JSON are plain Map keys', () => {
    const json = JSON.parse(
      '{"variables":{"__proto__":{"polluted":1},"constructor":2},"functions":{}}'
    ) as { variables: Record<string, unknown>; functions: Record<string, string> };
    const back = Parser.fromJSON(json);
    expect(back.getAllAsMap().get('__proto__')).toEqual({ polluted: 1 });
    expect(back.evaluate('constructor')).toBe(2);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(back)).toBe(Parser.prototype);
  });
});
