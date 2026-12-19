import { members } from './runtime.js';
import * as mathjs from 'mathjs';
import * as compat from '@danielsimonjr/mathts-compat';
import { describe, it, expect } from 'vitest';

type Constructor = new (...args: unknown[]) => object;
function cases(a: Record<string, Constructor>) {
  const x = new a.SymbolNode('x'),
    n = new a.ConstantNode(2),
    i = new a.IndexNode([n]);
  return {
    Complex: [2, 3],
    Fraction: [2, 3],
    BigNumber: ['2.5'],
    Unit: [2, 'm'],
    DenseMatrix: [
      [
        [1, 0],
        [0, 2],
      ],
    ],
    SparseMatrix: [
      [
        [1, 0],
        [0, 2],
      ],
    ],
    Index: [1, 2],
    Range: [1, 5, 2],
    ResultSet: [[1, 2]],
    Help: [
      {
        name: 'foo',
        category: 'Test',
        description: 'Test',
        syntax: ['foo()'],
        examples: [],
        seeAlso: [],
      },
    ],
    Chain: [2],
    Parser: [],
    ConstantNode: [2],
    SymbolNode: ['x'],
    OperatorNode: ['+', 'add', [x, n]],
    FunctionNode: [x, [n]],
    ParenthesisNode: [n],
    AccessorNode: [x, i],
    ArrayNode: [[x, n]],
    ObjectNode: [{ x: n }],
    AssignmentNode: [x, n],
    BlockNode: [[{ node: n, visible: true }]],
    ConditionalNode: [x, n, x],
    FunctionAssignmentNode: ['f', ['x'], x],
    IndexNode: [[n]],
    RangeNode: [n, x],
    RelationalNode: [
      ['smaller', 'smaller'],
      [n, x, n],
    ],
    Node: [],
  };
}

type Api = Record<string, unknown>;
function flags(value: object) {
  const result: Record<string, boolean> = {};
  for (let p: object | null = value; p; p = Object.getPrototypeOf(p)) {
    for (const key of Object.getOwnPropertyNames(p)) {
      if (/^is[A-Z]/.test(key) && typeof Reflect.get(value, key) === 'boolean')
        result[key] = Reflect.get(value, key);
    }
  }
  return result;
}
function observe(api: Api, name: string, args: unknown[]) {
  const Ctor = api[name] as Constructor;
  const value = new Ctor(...args);
  function snapshot(v: object) {
    return {
      type: Reflect.get(v, 'type'),
      flags: flags(v),
      instance: v instanceof Ctor,
      node: v instanceof (api.Node as Constructor),
      text: String(v),
    };
  }
  // The base Node deliberately has no printable or serializable representation.
  if (name === 'Node') {
    return {
      type: Reflect.get(value, 'type'),
      flags: flags(value),
      instance: value instanceof Ctor,
      text: failure(() => String(value)),
      json: failure(() => JSON.stringify(value)),
    };
  }
  const json = Reflect.get(value, 'toJSON');
  const payload =
    typeof json === 'function' ? JSON.parse(JSON.stringify(json.call(value))) : undefined;
  const revived = JSON.parse(JSON.stringify(value), api.reviver as typeof mathjs.reviver);
  return { original: snapshot(value), payload, revived: snapshot(revived) };
}
function failure(run: () => unknown) {
  try {
    return run();
  } catch (error) {
    if (error instanceof Error) return [error.name, error.message];
    throw error;
  }
}

it('uses the mathjs 15.3.0 baseline', () => expect(mathjs.version).toBe('15.3.0'));
for (const [label, reference, actual] of [
  ['named', mathjs, compat],
  ['create(all)', mathjs.create(mathjs.all), compat.create(compat.all)],
] as const) {
  describe(label, () => {
    const oracle = reference as Api;
    const subject = actual as Api;
    it('exposes each upstream key with its runtime type', () => {
      // Compat also exports MathTS helpers. The named export key walk checks those separately.
      for (const key of Object.keys(oracle)) {
        expect(Object.hasOwn(subject, key), key).toBe(true);
        expect(typeof subject[key], key).toBe(typeof oracle[key]);
      }
    });
    const expected = cases(oracle as Record<string, Constructor>);
    const inputs = cases(subject as Record<string, Constructor>);
    for (const name of Object.keys(expected) as (keyof typeof expected)[]) {
      it('constructs and revives ' + name, () => {
        expect(observe(subject, name, inputs[name])).toStrictEqual(
          observe(oracle, name, expected[name])
        );
      });
    }
  });
}

type Factory = ((deps: Api) => unknown) & { fn: string; dependencies: string[] };
function dependencies(api: typeof mathjs) {
  const math = api.create(api.all);
  return { ...math, math, mathWithTransform: math, classes: math };
}
describe('public factories', () => {
  const reference = dependencies(mathjs);
  const actual = dependencies(members(compat, 'create') as typeof mathjs);
  it('rejects implicit Fraction conversion in createArg for scalars and collections', () => {
    function conversions(api: typeof mathjs, deps: Api) {
      const arg = Reflect.get(api, 'createArg')(deps);
      const x = api.fraction(1, 3);
      return [x, [x], api.matrix([x])].map((input) => failure(() => arg(input)));
    }
    expect(conversions(members(compat, 'create') as typeof mathjs, actual)).toEqual(
      conversions(mathjs, reference)
    );
  });
  for (const [name, value] of Object.entries(mathjs)) {
    // create and createUnit are public operations. createUnitDependencies is a bundle.
    if (
      !name.startsWith('create') ||
      name === 'create' ||
      name === 'createUnit' ||
      name === 'createUnitDependencies'
    )
      continue;
    it(name, () => {
      const factory = Reflect.get(compat, name) as Factory;
      const upstream = value as Factory;
      expect(factory.fn).toBe(upstream.fn);
      expect(factory.dependencies).toStrictEqual(upstream.dependencies);
      expect(Array.isArray(factory.dependencies)).toBe(true);
      for (const dep of factory.dependencies) expect(typeof dep).toBe('string');
      // createParse registers a conversion once per typed dispatcher.
      function invoke(f: Factory, deps: Api, api: object) {
        return f(
          name === 'createParse' ? { ...deps, typed: Reflect.get(api, 'createTyped')(deps) } : deps
        );
      }
      const expected = invoke(upstream, reference, mathjs);
      const result = invoke(factory, actual, compat);
      expect(typeof result).toBe(typeof expected);
      if (typeof result === 'function' && typeof expected === 'function') {
        expect(Object.keys(Reflect.get(result, 'signatures') ?? {})).toEqual(
          Object.keys(Reflect.get(expected, 'signatures') ?? {})
        );
      }
      if (typeof expected !== 'function' && typeof expected !== 'object')
        expect(result).toBe(expected);
    });
  }
  it('resolves createAdd with the selected dependency graph', () => {
    const a = compat.create({ ...compat.addDependencies, createAdd: compat.createAdd });
    const b = mathjs.create({
      ...mathjs.addDependencies,
      createAdd: Reflect.get(mathjs, 'createAdd'),
    });
    expect(a.add(2, 3)).toBe(b.add(2, 3));
  });
});
