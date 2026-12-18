import { describe, it, expect } from 'vitest';
import { compile } from '../../src/compiler/compile.js';
import { createEvaluate } from '../../src/evaluator/evaluate.js';
import type { MathNode } from '../../src/node/Node.js';
import { createNode } from '../../src/node/Node.js';
import { createConstantNode } from '../../src/node/ConstantNode.js';
import { createSymbolNode } from '../../src/node/SymbolNode.js';
import { createIndexNode } from '../../src/node/IndexNode.js';
import { createAccessorNode } from '../../src/node/AccessorNode.js';
import { createFunctionNode } from '../../src/node/FunctionNode.js';

/**
 * Security regression tests — these validate the sandbox restored to the
 * tree-walking compiler. Each MUST throw (or refuse) for malicious AST
 * shapes the parser can produce, while still permitting legitimate access
 * to whitelisted properties and methods.
 *
 * Cross-references:
 *   - expression/src/sandbox/customs.ts  (getSafeProperty/setSafeProperty/getSafeMethod)
 *   - expression/src/compiler/compile.ts (the call sites being protected)
 */

// -- Mock node helpers --
function constantNode(value: unknown) {
  return { type: 'ConstantNode', isConstantNode: true, value };
}
function symbolNode(name: string) {
  return { type: 'SymbolNode', isSymbolNode: true, name };
}
function objectNode(properties: Record<string, unknown>) {
  return { type: 'ObjectNode', isObjectNode: true, properties };
}
function functionNode(fnName: string, args: unknown[]) {
  return {
    type: 'FunctionNode',
    isFunctionNode: true,
    fn: symbolNode(fnName),
    args,
    get name() {
      return fnName;
    },
  };
}
function functionAssignmentNode(name: string, params: string[], expr: unknown) {
  return {
    type: 'FunctionAssignmentNode',
    isFunctionAssignmentNode: true,
    name,
    params,
    expr,
  };
}
function assignmentNode(name: string, value: unknown) {
  return {
    type: 'AssignmentNode',
    isAssignmentNode: true,
    object: symbolNode(name),
    value,
    name,
  };
}
function propertyAccessor(object: unknown, prop: string) {
  return {
    type: 'AccessorNode',
    isAccessorNode: true,
    object,
    index: {
      isObjectProperty: () => true,
      getObjectProperty: () => prop,
    },
  };
}
function propertyAssignment(targetObj: unknown, prop: string, value: unknown) {
  return {
    type: 'AssignmentNode',
    isAssignmentNode: true,
    object: {
      type: 'AccessorNode',
      isAccessorNode: true,
      object: targetObj,
      index: {
        isObjectProperty: () => true,
        getObjectProperty: () => prop,
      },
    },
    value,
  };
}

const mathScope: Record<string, unknown> = {
  add: (a: number, b: number) => a + b,
  multiply: (a: number, b: number) => a * b,
};

// ---- Sandbox unit tests against compile() directly ----
describe('security: sandbox via tree-walking compiler', () => {
  it('blocks .constructor access on arrays (RCE vector)', () => {
    // arr.constructor — should throw because constructor is on Object.prototype
    const arrSym = symbolNode('arr');
    const node = propertyAccessor(arrSym, 'constructor');
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(() => compiled.evaluate({ arr: [1, 2, 3] })).toThrow(/No access to property/);
  });

  it('blocks .constructor.constructor("return 1")() chain', () => {
    // (arr.constructor).constructor("return 1")() — the very first hop must fail
    const node = propertyAccessor(
      propertyAccessor(symbolNode('arr'), 'constructor'),
      'constructor'
    );
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(() => compiled.evaluate({ arr: [1, 2, 3] })).toThrow();
  });

  it('blocks __proto__ assignment (prototype pollution)', () => {
    // obj.__proto__ = something — must throw, must NOT mutate Object.prototype
    const node = propertyAssignment(symbolNode('obj'), '__proto__', constantNode({ polluted: 1 }));
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(() => compiled.evaluate({ obj: {} })).toThrow(/No access to property/);
    // confirm prototype is untouched
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
  });

  it('skips unsafe ObjectNode literal keys', () => {
    const props: Record<string, unknown> = {};
    Object.defineProperty(props, '__proto__', {
      value: constantNode({ polluted: 1 }),
      enumerable: true,
      configurable: true,
      writable: true,
    });
    const node = objectNode({
      ...(props as Record<string, unknown>),
      ok: constantNode(1),
    });
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(compiled.evaluate()).toEqual({ ok: 1 });
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
  });

  it('blocks .call / .apply method access on function values', () => {
    // fn.call — should throw, "call" lives on Function.prototype
    const node = propertyAccessor(symbolNode('fn'), 'call');
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(() =>
      compiled.evaluate({
        fn: function () {
          return 1;
        },
      })
    ).toThrow(/No access to property/);
  });

  it('allows whitelisted .length on arrays', () => {
    const node = propertyAccessor(symbolNode('arr'), 'length');
    const compiled = compile(node as unknown as MathNode, mathScope);
    expect(compiled.evaluate({ arr: [1, 2, 3] })).toBe(3);
  });

  it('allows safe ObjectNode property writes', () => {
    const node = objectNode({
      sum: constantNode(3),
      label: constantNode('ok'),
    });
    expect(compile(node as unknown as MathNode, mathScope).evaluate()).toEqual({
      sum: 3,
      label: 'ok',
    });
  });
});

// ---- Pre-compile AST validator (forbidden function & assignment block) ----
describe('security: pre-compile AST validator (default-safe)', () => {
  // The validator lives in evaluate.ts and runs by default. It must reject
  // assignment / function-assignment / forbidden-function nodes unless the
  // caller explicitly sets `unsafe: true`.
  function mockParseFromNode(node: unknown): (expr: string) => MathNode {
    return () => node as unknown as MathNode;
  }

  it('rejects FunctionAssignmentNode by default (f(x) = x.constructor)', () => {
    // f(x) = x.constructor
    const expr = functionAssignmentNode(
      'f',
      ['x'],
      propertyAccessor(symbolNode('x'), 'constructor')
    );
    const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
    expect(() => evaluate('any')).toThrow(/disabled|unsafe|FunctionAssignment/i);
  });

  it('rejects AssignmentNode by default', () => {
    const expr = assignmentNode('x', constantNode(5));
    const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
    expect(() => evaluate('x = 5')).toThrow(/disabled|unsafe|Assignment/i);
  });

  it('rejects forbidden function calls (import)', () => {
    const expr = functionNode('import', [constantNode('anything')]);
    const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
    expect(() => evaluate('import(...)')).toThrow(/forbidden|disabled|unsafe/i);
  });

  it('rejects forbidden function calls (createUnit, evaluate, parse, compile, simplify, derivative, help, chain)', () => {
    const forbidden = [
      'createUnit',
      'evaluate',
      'parse',
      'compile',
      'typed',
      'simplify',
      'derivative',
      'help',
      'chain',
    ];
    for (const fnName of forbidden) {
      const expr = functionNode(fnName, [constantNode(1)]);
      const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
      expect(() => evaluate(fnName)).toThrow();
    }
  });

  it('allows assignments / function-assignments under unsafe: true', () => {
    const expr = assignmentNode('x', constantNode(5));
    const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
    expect(() => evaluate('x = 5', undefined, { unsafe: true })).not.toThrow();
  });

  it('still permits ordinary arithmetic (sanity)', () => {
    const expr = {
      type: 'OperatorNode',
      isOperatorNode: true,
      op: '+',
      fn: 'add',
      args: [constantNode(2), constantNode(3)],
    };
    const evaluate = createEvaluate(mockParseFromNode(expr), mathScope);
    expect(evaluate('2+3')).toBe(5);
  });
});

describe('security: optional-chained method calls (obj?.m())', () => {
  const mathNs: Record<string, unknown> = {};
  const Node = createNode({ mathWithTransform: mathNs });
  const ConstantNode = createConstantNode({ Node, isBounded: () => true });
  const SymbolNode = createSymbolNode({ math: mathNs, Node });
  const IndexNode = createIndexNode({ Node, size: () => [] });
  const AccessorNode = createAccessorNode({ subset: () => undefined, Node });
  const FunctionNode = createFunctionNode({ math: mathNs, Node, SymbolNode });

  function optionalCall(prop: string) {
    const accessor = new AccessorNode(
      new SymbolNode('obj'),
      new IndexNode([new ConstantNode(prop)], true),
      true
    );
    return new FunctionNode(accessor, [], true);
  }
  const run = (prop: string, obj: unknown) =>
    optionalCall(prop)._compile(mathNs, {})(new Map([['obj', obj]]), {}, null);

  it('still calls an ordinary method through ?.', () => {
    expect(run('method', { method: () => 42 })).toBe(42);
  });

  it('short-circuits to undefined for a missing method or nullish base', () => {
    expect(run('missing', { method: () => 42 })).toBeUndefined();
    expect(run('method', null)).toBeUndefined();
  });

  it('rejects ?.__proto__() and ?.constructor() instead of probing them', () => {
    expect(() => run('__proto__', {})).toThrow(/No access to method/);
    expect(() => run('constructor', {})).toThrow(/No access to method/);
  });
});

// #1874 / #1879: the default policy, tightened.
describe('sandbox: underscore methods, mutators and parameter calls (#1874, #1879)', () => {
  const realEvaluate = createEvaluate();
  const U = { unsafe: true } as const;

  it('refuses a method whose name starts with "_" on every receiver', () => {
    class Box {
      _secret(): string {
        return 'internal';
      }
    }
    const scope = {
      o: { _f: () => 'own' },
      a: Object.assign([1, 2], { _g: () => 'own' }),
      b: new Box(),
    };
    expect(() => realEvaluate('o._f()', scope)).toThrow(/No access to method "_f"/);
    expect(() => realEvaluate('a._g()', scope)).toThrow(/No access to method "_g"/);
    expect(() => realEvaluate('b._secret()', scope)).toThrow(/No access to method "_secret"/);
    expect(() => realEvaluate('o._f()', scope, U)).toThrow(/No access to method "_f"/);
  });

  it('refuses an Array mutator call by default and allows it with the opt-out', () => {
    const scope = { a: [3, 1, 2] };
    expect(() => realEvaluate('a.push(9)', scope)).toThrow(/Security: the method "push"/);
    expect(() => realEvaluate('a["sort"]()', scope)).toThrow(/Security: the method "sort"/);
    expect(scope.a).toEqual([3, 1, 2]);
    realEvaluate('a.push(9)', scope, U);
    expect(scope.a).toEqual([3, 1, 2, 9]);
  });

  it('refuses a host function, a class or a denylisted function held by a parameter', () => {
    const scope = new Map<string, unknown>();
    const call = realEvaluate('call(g, x) = g(x)', scope, U) as (g: unknown, x: unknown) => unknown;
    expect(() => call(Function, 'return process')).toThrow(/Security: parameter "g"/);
    expect(() => call(class {}, 1)).toThrow(/Security: parameter "g"/);
    expect(() =>
      call(
        Object.defineProperty(() => 1, 'name', { value: 'evaluate' }),
        1
      )
    ).toThrow(/Security: parameter "g"/);
    expect(call((x: number) => x + 1, 1)).toBe(2);
  });
});
