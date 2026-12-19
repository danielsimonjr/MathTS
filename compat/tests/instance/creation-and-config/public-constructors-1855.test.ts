import { runtimeFunction } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';

type Surface =
  | typeof compat
  | typeof mathjs
  | ReturnType<typeof compat.create>
  | ReturnType<typeof mathjs.create>;
const surfaces: [Surface, Surface][] = [
  [compat, mathjs],
  [compat.default, mathjs.create(mathjs.all)],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
];
const matrixArgs = () => [
  [
    [1, 0],
    [0, 2],
  ],
  'number',
];
const argumentsFor = {
  DenseMatrix: matrixArgs,
  SparseMatrix: matrixArgs,
  ImmutableDenseMatrix: matrixArgs,
  FibonacciHeap: () => [],
  Help: () => [{ name: 'sample', category: 'Test', description: 'Example' }],
  Node: () => [],
  AccessorNode: (s: Surface) => [s.parse('x'), Reflect.construct(s.IndexNode, [[s.parse('1')]])],
  ArrayNode: (s: Surface) => [[s.parse('2'), s.parse('x')]],
  AssignmentNode: (s: Surface) => [s.parse('x'), s.parse('2')],
  BlockNode: (s: Surface) => [[{ node: s.parse('x'), visible: false }]],
  ConditionalNode: (s: Surface) => [s.parse('true'), s.parse('1'), s.parse('2')],
  ConstantNode: () => [2],
  FunctionAssignmentNode: (s: Surface) => ['f', ['x'], s.parse('x')],
  FunctionNode: (s: Surface) => ['sin', [s.parse('1')]],
  IndexNode: (s: Surface) => [[s.parse('1')]],
  ObjectNode: (s: Surface) => [{ x: s.parse('1') }],
  OperatorNode: (s: Surface) => ['+', 'add', [s.parse('x'), s.parse('1')]],
  ParenthesisNode: (s: Surface) => [s.parse('x')],
  RangeNode: (s: Surface) => [s.parse('1'), s.parse('3'), s.parse('2')],
  RelationalNode: (s: Surface) => [['smaller'], [s.parse('x'), s.parse('2')]],
  SymbolNode: () => ['x'],
};

function observe(run: () => unknown) {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { error: error.name, message: error.message };
  }
}

it.each(Object.entries(argumentsFor))(
  '%s exposes the MathJS name, arity, and ordinary-call behavior',
  (name, args) => {
    for (const [actual, expected] of surfaces) {
      const metadata = (s: Surface) => {
        const ctor = Reflect.get(s, name);
        return [ctor.name, ctor.length];
      };
      const call = (s: Surface) => Reflect.apply(Reflect.get(s, name), undefined, args(s));
      expect(metadata(actual)).toEqual(metadata(expected));
      expect(observe(() => call(actual))).toEqual(observe(() => call(expected)));
    }
  }
);

it.each(
  Object.entries(argumentsFor).filter(([name]) => name !== 'FibonacciHeap' && name !== 'Help')
)('%s constructs the MathJS result with new', (name, args) => {
  for (const [actual, expected] of surfaces) {
    const construct = (s: Surface) => {
      const ctor = Reflect.get(s, name);
      const value = Reflect.construct(ctor, args(s));
      return {
        instance: value instanceof ctor,
        type: s.typeOf(value),
        json: JSON.parse(JSON.stringify(value)),
      };
    };
    expect(observe(() => construct(actual))).toEqual(observe(() => construct(expected)));
  }
});

it.each(Object.entries(argumentsFor).filter(([name]) => name.endsWith('Node')))(
  '%s keeps its owning constructor and prototype',
  (name, args) => {
    for (const [actual, expected] of surfaces) {
      const reflection = (s: Surface) => {
        const ctor = Reflect.get(s, name);
        const node = Reflect.construct(ctor, args(s)) as object;
        const prototype = Object.getPrototypeOf(node);
        const { value, ...descriptor } = Object.getOwnPropertyDescriptor(prototype, 'constructor')!;
        return {
          owner: value === ctor && node.constructor === ctor,
          prototype: prototype === ctor.prototype,
          descriptor,
        };
      };
      expect(reflection(actual)).toEqual(reflection(expected));
    }
  }
);

it('preserves constructor ownership through parsed nodes, clones, revival, and subclasses', () => {
  for (const [actual, expected] of surfaces) {
    const exercise = (s: Surface) => {
      const constant = runtimeFunction<typeof compat.ConstantNode>(s.ConstantNode);
      const value = new constant(2);
      const parsed = s.parse('x + 2');
      const parsedSymbol = Reflect.get(parsed, 'args')[0];
      const revived = JSON.parse(JSON.stringify(parsed), s.reviver);
      const operator = s.OperatorNode;
      class Derived extends constant {}
      const derived = new Derived(3);
      return {
        owner: value.clone().constructor === constant,
        fromJSON: constant.fromJSON(value.toJSON()).constructor === constant,
        parsedOwner: parsed.constructor === operator,
        symbolOwner: parsedSymbol.constructor === s.SymbolNode,
        revivedOwner: revived.constructor === operator,
        expression: revived.evaluate({ x: 4 }),
        subclass: derived.constructor === Derived && derived instanceof constant,
        subclassValue: derived.evaluate(),
      };
    };
    expect(exercise(actual)).toEqual(exercise(expected));
  }

  for (const s of [compat, mathjs]) {
    const factory = Reflect.get(s, 'createConstantNode');
    const constructor = Reflect.apply(factory, undefined, [
      { Node: s.Node, isBounded: s.isBounded },
    ]) as typeof compat.ConstantNode;
    const node = new constructor(2);
    expect(constructor).not.toBe(s.ConstantNode);
    expect(Object.getPrototypeOf(constructor)).toBe(s.Node);
    expect(node.constructor).toBe(constructor);
    expect(node.evaluate()).toBe(2);
  }

  const native = factory_compatBridge.constructors.ConstantNode;
  expect(new native(2).constructor).toBe(native);
  const isolated = compat.create(compat.all);
  expect(isolated.ConstantNode).not.toBe(compat.ConstantNode);
  expect(isolated.ConstantNode.prototype).not.toBe(compat.ConstantNode.prototype);
});

it.each(Object.keys(argumentsFor).filter((name) => name.endsWith('Node')))(
  '%s has the MathJS static superclass and own descriptors',
  (name) => {
    const inspect = (surface: typeof compat | typeof mathjs) => {
      const ctor = Reflect.get(surface, name);
      const descriptors = Object.getOwnPropertyDescriptors(ctor);
      return {
        superclass:
          Object.getPrototypeOf(ctor) === (name === 'Node' ? Function.prototype : surface.Node),
        descriptors: Reflect.ownKeys(descriptors).map((key) => {
          const descriptor = Reflect.get(descriptors, key) as PropertyDescriptor;
          const { value, ...flags } = descriptor;
          const comparable = typeof value === 'function' ? value.length : value;
          return [key, key === 'prototype' ? typeof value : comparable, flags];
        }),
      };
    };
    expect(inspect(compat)).toEqual(inspect(mathjs));
  }
);

it('keeps named AST superclass and static reflection after preventing extensions', () => {
  const lock = [
    ['ConstantNode', Reflect.preventExtensions],
    ['SymbolNode', Object.seal],
    ['ParenthesisNode', Object.freeze],
  ] as const;
  for (const [name, apply] of lock) {
    const inspect = (surface: typeof compat | typeof mathjs) => {
      const Base = Reflect.get(surface, name) as typeof compat.ConstantNode;
      class Derived extends Base {}
      const args = argumentsFor[name](surface);
      Reflect.apply(apply, undefined, [Base]);
      const node = Reflect.construct(Base, args);
      const derived = Reflect.construct(Derived, args);
      const encoded = JSON.stringify(node);
      const revived = JSON.parse(encoded, surface.reviver) as object;
      return {
        superclass: Object.getPrototypeOf(Base) === surface.Node,
        extensible: Reflect.isExtensible(Base),
        ownKeys: Reflect.ownKeys(Base),
        staticReviver: typeof Base.fromJSON,
        instanceofBase: derived instanceof Base && derived instanceof surface.Node,
        instanceofDerived: derived instanceof Derived,
        revivedOwner: revived.constructor === Base,
        evaluation: node.evaluate({ x: 3 }),
      };
    };
    expect(inspect(compat)).toEqual(inspect(mathjs));
  }
});

it('keeps the abstract Matrix interface constructor on its own prototype', () => {
  for (const api of [compat, compat.default, compat.create(compat.all), mathjs]) {
    const Matrix = Reflect.get(api, 'Matrix') as typeof mathjs.Matrix;
    const value = new Matrix();
    expect(Object.getPrototypeOf(value) === Matrix.prototype).toBe(true);
    expect(value.constructor === Matrix).toBe(true);
    expect(Object.getOwnPropertyDescriptor(Matrix.prototype, 'constructor')).toEqual({
      value: Matrix,
      configurable: true,
      enumerable: false,
      writable: true,
    });
  }
});
