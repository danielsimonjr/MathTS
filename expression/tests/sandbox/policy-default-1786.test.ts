/**
 * #1786: the mathjs policy of the node classes and of the tokenizer is opt-in
 * (`compatSyntax: true`, which only the compat package passes). These tests pin both
 * sides of the switch:
 *
 * - the DEFAULT is unchanged: the hardened member-access helpers, the overflow and
 *   exponent errors of the tokenizer, the `//` and block comments, the dropped unsafe
 *   object keys and the LaTeX operator spacing;
 * - under the policy the helpers are the rules of mathjs 15.3.0, which still refuse
 *   `constructor`, `__proto__` and every name of `Object.prototype` and
 *   `Function.prototype`, and a ghosted method.
 */
import { describe, expect, it } from 'vitest';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { createParse } from '../../src/parsing/parse.js';
import { createNode } from '../../src/node/Node.js';
import { createAccessorNode } from '../../src/node/AccessorNode.js';
import { createArrayNode } from '../../src/node/ArrayNode.js';
import { createAssignmentNode } from '../../src/node/AssignmentNode.js';
import { createBlockNode } from '../../src/node/BlockNode.js';
import { createConditionalNode } from '../../src/node/ConditionalNode.js';
import { createConstantNode } from '../../src/node/ConstantNode.js';
import { createFunctionAssignmentNode } from '../../src/node/FunctionAssignmentNode.js';
import { createFunctionNode } from '../../src/node/FunctionNode.js';
import { createIndexNode } from '../../src/node/IndexNode.js';
import { createObjectNode } from '../../src/node/ObjectNode.js';
import { createOperatorNode } from '../../src/node/OperatorNode.js';
import { createParenthesisNode } from '../../src/node/ParenthesisNode.js';
import { createRangeNode } from '../../src/node/RangeNode.js';
import { createRelationalNode } from '../../src/node/RelationalNode.js';
import { createSymbolNode } from '../../src/node/SymbolNode.js';
import {
  compatCustoms,
  customsFor,
  isMathjsPolicyNode,
  getSafeMethod,
  getSafeProperty,
  isSafeMethod,
  isSafeProperty,
  setSafeProperty,
  strictCustoms,
} from '../../src/sandbox/customs.js';
// Registers the `Node` type on the shared typed instance.
import '../helpers/wired-parse.js';

class ResultSet {
  constructor(readonly entries: unknown[]) {}
}

interface Evaluable {
  toTex(options?: object): string;
  toString(): string;
  compile(): { evaluate(scope?: Record<string, unknown>): unknown };
}

/** A parser wired by hand, with or without the mathjs policy on every factory. */
function wire(policy: boolean): (expr: string) => Evaluable {
  const flag = policy ? { compatSyntax: true } : {};
  const math: Record<string, unknown> = {
    add: (a: number, b: number) => a + b,
    unequal: (a: unknown, b: unknown) => a !== b,
    smaller: (a: number, b: number) => a < b,
    multiply: (a: number, b: number) => a * b,
    divide: (a: number, b: number) => a / b,
  };
  const Node = createNode({ mathWithTransform: math, ...flag });
  const SymbolNode = createSymbolNode({ math, Node, ...flag });
  const parse = createParse({
    typed: mathTyped,
    numeric: (value: string) => Number(value),
    config: { number: 'number', numberFallback: 'number' },
    AccessorNode: createAccessorNode({ subset: (object: unknown) => object, Node, ...flag }),
    ArrayNode: createArrayNode({ Node, ...flag }),
    AssignmentNode: createAssignmentNode({
      subset: (_object: unknown, _index: unknown, value: unknown) => value,
      Node,
      ...flag,
    }),
    BlockNode: createBlockNode({ ResultSet, Node, ...flag }),
    ConditionalNode: createConditionalNode({ Node, ...flag }),
    ConstantNode: createConstantNode({ Node, isBounded: Number.isFinite, ...flag }),
    FunctionAssignmentNode: createFunctionAssignmentNode({ typed: mathTyped, Node, ...flag }),
    FunctionNode: createFunctionNode({ math, Node, SymbolNode, ...flag }),
    IndexNode: createIndexNode({ Node, size: () => [], ...flag }),
    ObjectNode: createObjectNode({ Node, ...flag }),
    OperatorNode: createOperatorNode({ Node, ...flag }),
    ParenthesisNode: createParenthesisNode({ Node, ...flag }),
    RangeNode: createRangeNode({ Node, ...flag }),
    RelationalNode: createRelationalNode({ Node, ...flag }),
    SymbolNode,
    ...flag,
  } as Parameters<typeof createParse>[0]);
  return (expr: string) => parse(expr) as unknown as Evaluable;
}

const native = wire(false);
const policy = wire(true);
const run = (parse: (expr: string) => Evaluable, expr: string, scope: Record<string, unknown>) =>
  parse(expr).compile().evaluate(scope);

describe('member-access helpers: the default set is the hardened one', () => {
  it('customsFor returns the strict helpers unless compatSyntax is exactly true', () => {
    expect(customsFor()).toBe(strictCustoms);
    expect(customsFor({})).toBe(strictCustoms);
    expect(customsFor({ compatSyntax: false })).toBe(strictCustoms);
    expect(customsFor({ compatSyntax: 'true' })).toBe(strictCustoms);
    expect(customsFor({ compatSyntax: 1 })).toBe(strictCustoms);
    expect(customsFor({ compatSyntax: true })).toBe(compatCustoms);
  });

  it('the strict set is the module-level helpers, unchanged', () => {
    expect(strictCustoms.getSafeProperty).toBe(getSafeProperty);
    expect(strictCustoms.setSafeProperty).toBe(setSafeProperty);
    expect(strictCustoms.getSafeMethod).toBe(getSafeMethod);
    expect(strictCustoms.isSafeMethod).toBe(isSafeMethod);
    expect(strictCustoms.isSafeProperty).toBe(isSafeProperty);
  });

  it('the strict helpers refuse what the mathjs rules allow', () => {
    // a method of a primitive, and of a host object
    expect(isSafeMethod('abc', 'toUpperCase')).toBe(false);
    expect(() => getSafeMethod('abc', 'toUpperCase')).toThrow('No access to method "toUpperCase"');
    expect(isSafeMethod(3, 'toFixed')).toBe(false);
    expect(isSafeMethod(process, 'cwd')).toBe(false);
    expect(isSafeMethod(new Date(0), 'getTime')).toBe(false);
    // a Function.prototype name as a property of a plain object
    expect(isSafeProperty({ call: 1 }, 'call')).toBe(false);
    expect(() => getSafeProperty({ call: 1 }, 'call')).toThrow('No access to property "call"');
    expect(() => setSafeProperty({}, 'bind', 1)).toThrow('No access to property "bind"');
    // the policy set allows exactly those
    expect(compatCustoms.isSafeMethod('abc', 'toUpperCase')).toBe(true);
    expect(compatCustoms.isSafeMethod(3, 'toFixed')).toBe(true);
    expect(compatCustoms.getSafeProperty({ call: 1 }, 'call')).toBe(1);
  });

  it('both sets refuse constructor, __proto__, Object and Function prototype names', () => {
    const objects: unknown[] = [{}, { a: 1 }, [], [1], 'abc', 3, () => 1, new Map(), new Date(0)];
    const names = [
      'constructor',
      '__proto__',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      '__defineGetter__',
      '__defineSetter__',
      '__lookupGetter__',
      '__lookupSetter__',
    ];
    for (const customs of [strictCustoms, compatCustoms]) {
      for (const object of objects) {
        for (const name of names) {
          expect(customs.isSafeProperty(object, name), `property ${name}`).toBe(false);
          expect(customs.isSafeMethod(object, name), `method ${name}`).toBe(false);
          expect(() => customs.getSafeProperty(object, name)).toThrow();
          expect(() => customs.getSafeMethod(object, name)).toThrow(
            `No access to method "${name}"`
          );
          expect(() => customs.setSafeProperty(object, name, 1)).toThrow(
            `No access to property "${name}"`
          );
        }
      }
      // Function.prototype methods of a function
      for (const name of ['call', 'apply', 'bind']) {
        expect(customs.isSafeMethod(() => 1, name)).toBe(false);
        expect(() => customs.getSafeMethod(() => 1, name)).toThrow(`No access to method "${name}"`);
      }
      // `obj?.name()`: an unsafe name that exists is present, so getSafeMethod refuses it
      for (const name of ['constructor', '__proto__', 'hasOwnProperty']) {
        expect(customs.isMissingMember({}, name), `optional ${name}`).toBe(false);
        expect(
          customs.isMissingMember(() => 1, name),
          `optional ${name}`
        ).toBe(false);
      }
      expect(customs.isMissingMember({}, 'absent')).toBe(true);
      expect(customs.isMissingMember({ k: undefined }, 'k')).toBe(true);
      // a ghosted method: an own member over an inherited one
      const ghost = { toString: () => 'evil' };
      expect(customs.isSafeMethod(ghost, 'toString')).toBe(false);
      expect(() => customs.getSafeMethod(ghost, 'toString')).toThrow('No access to method');
      // a prototype is never written (mathjs 15.3.0 would write both root prototypes)
      expect(() => customs.setSafeProperty(Object.prototype, 'polluted', 1)).toThrow();
      expect(() => customs.setSafeProperty(Array.prototype, '0', 1)).toThrow();
      expect(() => customs.setSafeProperty(Array.prototype, 'length', 1)).toThrow();
      expect(() => customs.getSafeProperty(Array.prototype, 'length')).toThrow();
      // an own named property of an Array instance: the default allows it (unchanged), the
      // policy refuses it as mathjs does; neither reaches a prototype
      const own: unknown[] = [];
      if (customs === strictCustoms) {
        expect(customs.setSafeProperty(own, 'polluted', 1)).toBe(1);
      } else {
        expect(() => customs.setSafeProperty(own, 'polluted', 1)).toThrow(
          'No access to property "polluted"'
        );
      }
      expect(() => customs.setSafeProperty(() => 1, 'polluted', 1)).toThrow();
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(([] as unknown[])[0]).toBeUndefined();
  });

  it('the policy set gives the mathjs errors for null, arrays and methods read as properties', () => {
    expect(() => compatCustoms.getSafeProperty(null, 'k')).toThrow(
      new TypeError('Cannot access property "k": object is null')
    );
    expect(() => compatCustoms.getSafeProperty(undefined, 'k')).toThrow(
      new TypeError('Cannot access property "k": object is undefined')
    );
    expect(() => compatCustoms.getSafeProperty('abc', 'toUpperCase')).toThrow(
      'Cannot access method "toUpperCase" as a property'
    );
    expect(compatCustoms.getSafeProperty([7, 8], 'length')).toBe(2);
    expect(compatCustoms.getSafeProperty([7, 8], '1')).toBe(8);
    expect(() => compatCustoms.getSafeProperty([7, 8], 'foo')).toThrow(
      'No access to property "foo"'
    );
    expect(() => compatCustoms.setSafeProperty([7, 8], 'map', 1)).toThrow(
      'No access to property "map"'
    );
  });
});

describe('native default: tokenizer, nodes and LaTeX are unchanged', () => {
  it('a literal that overflows is a ParseError; the policy reads Infinity', () => {
    expect(() => native('1e999999')).toThrow(/Numeric overflow/);
    expect(() => native('1e309')).toThrow(/Numeric overflow/);
    expect(run(policy, '1e999999', {})).toBe(Infinity);
  });

  it('a number followed by a bare e is an error; the policy reads implicit multiplication', () => {
    expect(() => native('2e')).toThrow(/Digit expected/);
    expect(policy('2e').toString()).toBe('2 e');
  });

  it('// and block comments are comments; the policy reads them as operators', () => {
    expect(native('1 // comment').toString()).toBe('1');
    expect(native('/* c */ 1').toString()).toBe('1');
    expect(() => policy('1 // comment')).toThrow(/Value expected/);
    expect(() => policy('/* c */ 1')).toThrow(/Value expected/);
  });

  it('an unsafe object key is dropped; the policy keeps it and refuses to compile it', () => {
    expect(run(native, '{constructor: 1, a: 2}', {})).toEqual({ a: 2 });
    expect(run(native, '{__proto__: 1, a: 2}', {})).toEqual({ a: 2 });
    expect(() => run(policy, '{constructor: 1, a: 2}', {})).toThrow(
      'No access to property "constructor"'
    );
    const viaProto = run(policy, '{__proto__: 1, a: 2}', {}) as Record<string, unknown>;
    expect(viaProto).toEqual({ a: 2 });
    expect(Object.getPrototypeOf(viaProto)).toBe(Object.prototype);
  });

  it('a method of a string or number is refused; the policy calls it as mathjs does', () => {
    expect(() => run(native, 's.toUpperCase()', { s: 'abc' })).toThrow(
      'No access to method "toUpperCase"'
    );
    expect(() => run(native, 'n.toFixed(1)', { n: 3 })).toThrow('No access to method "toFixed"');
    expect(run(policy, 's.toUpperCase()', { s: 'abc' })).toBe('ABC');
    expect(run(policy, 'n.toFixed(1)', { n: 3 })).toBe('3.0');
  });

  it('constructor and __proto__ are refused in both modes, by every access path', () => {
    const scope = (): Record<string, unknown> => ({
      obj: { k: 1 },
      arr: [1, 2],
      s: 'abc',
      fn: (v: number) => v,
    });
    for (const parse of [native, policy]) {
      for (const expr of [
        'obj.constructor',
        'obj["constructor"]',
        'obj.__proto__',
        'obj["__proto__"]',
        'obj.constructor = 1',
        'obj.__proto__ = 1',
        'obj["__proto__"] = 1',
        'obj.constructor("return 1")',
        'obj.hasOwnProperty("k")',
        'arr.constructor',
        'arr.constructor("return 1")',
        'arr.__proto__',
        's.constructor',
        's.constructor("return 1")',
        'fn.constructor',
        'fn.constructor("return 1")',
        'fn.call(1, 2)',
        'fn.apply(1, [2])',
        'fn.bind(1)',
        'obj?.constructor("return 1")',
        'obj?.__proto__',
        'fn?.constructor("return 1")',
        's?.constructor("return 1")',
        'constructor',
        '__proto__',
      ]) {
        expect(() => run(parse, expr, scope()), expr).toThrow();
      }
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('LaTeX keeps the space after an operator command; the policy drops it as mathjs does', () => {
    expect(native('2 != true').toTex()).toBe('2\\neq true');
    expect(policy('2 != true').toTex()).toBe('2\\neqtrue');
    expect(native('1 < 2 < 3').toTex({ parenthesis: 'all' })).toBe(
      '\\left(1\\right)<\\left(2\\right)<\\left(3\\right)'
    );
    // mathjs 15.3.0 writes '\right)' in a plain string: a carriage return, then `ight)`.
    expect(policy('1 < 2 < 3').toTex({ parenthesis: 'all' })).toBe(
      '\\left(1\right)<\\left(2\right)<\\left(3\right)'
    );
  });
});

describe('the default parse never builds trees of mathjs-policy node classes', () => {
  /** A scope that carries node classes built under the mathjs policy, as a compat instance. */
  function policyScope(): Record<string, unknown> {
    const math: Record<string, unknown> = { add: (a: number, b: number) => a + b };
    const flag = { compatSyntax: true };
    const Node = createNode({ mathWithTransform: math, ...flag });
    const SymbolNode = createSymbolNode({ math, Node, ...flag });
    return {
      ...math,
      typed: mathTyped,
      numeric: (value: string) => Number(value),
      config: { number: 'number', numberFallback: 'number' },
      Node,
      SymbolNode,
      ConstantNode: createConstantNode({ Node, isBounded: Number.isFinite, ...flag }),
      FunctionNode: createFunctionNode({ math, Node, SymbolNode, ...flag }),
      AccessorNode: createAccessorNode({ subset: (object: unknown) => object, Node, ...flag }),
      OperatorNode: createOperatorNode({ Node, ...flag }),
      ObjectNode: createObjectNode({ Node, ...flag }),
      subset: (object: unknown) => object,
      matrix: (data: unknown[]) => data,
      size: () => [],
    };
  }

  it('marks a Node class of the policy and every class built on it', () => {
    const scope = policyScope();
    expect(isMathjsPolicyNode(scope.Node)).toBe(true);
    expect(isMathjsPolicyNode(scope.FunctionNode)).toBe(true);
    expect(isMathjsPolicyNode(createNode({ mathWithTransform: {} }))).toBe(false);
    expect(isMathjsPolicyNode(undefined)).toBe(false);
  });

  it('a default parse given such a scope refuses what only the policy allows', () => {
    const scope = policyScope();
    const parse = createParse(scope as Parameters<typeof createParse>[0]);
    const tree = parse('s.toUpperCase()') as unknown as Evaluable;
    expect(isMathjsPolicyNode((tree as unknown as object).constructor)).toBe(false);
    expect(() => tree.compile().evaluate({ s: 'abc' })).toThrow(
      'No access to method "toUpperCase"'
    );
    expect(() =>
      (parse('{constructor: 1}') as unknown as Evaluable).compile().evaluate({})
    ).not.toThrow();
    // with the policy flag the same scope keeps its classes
    const policyParse = createParse({ ...scope, compatSyntax: true } as Parameters<
      typeof createParse
    >[0]);
    const policyTree = policyParse('s.toUpperCase()') as unknown as Evaluable;
    expect(isMathjsPolicyNode((policyTree as unknown as object).constructor)).toBe(true);
    expect(policyTree.compile().evaluate({ s: 'abc' })).toBe('ABC');
  });
});
