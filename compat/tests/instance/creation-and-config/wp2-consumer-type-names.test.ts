/**
 * Consumer-style type uses of the 23 WP2 aliases, matching mathjs 15.3.0
 * `types/index.d.ts` and `test/typescript-tests/testTypes.ts`.
 *
 * These assignments are the challenge: they must type-check the way a mathjs
 * 15.3.0 consumer writes them. No `any`, no `@ts-ignore`, no `@ts-expect-error`.
 */
import { describe, expect, it } from 'vitest';
import { chain, Node, Unit, Matrix, parse, simplify } from '../../../src/index.js';
import type {
  BaseUnit,
  CreateUnitOptions,
  Distribution,
  FactoryDependencies,
  FactoryFunction,
  FactoryFunctionMap,
  FormatOptions,
  FractionDefinition,
  ImportObject,
  ImportOptions,
  MathExpression,
  MathJSON,
  MathJsChain,
  MathJsFactory,
  MathJsStatic,
  MatrixCtor,
  NoLiteralType,
  NodeCtor,
  ObjectWrappingMap,
  ParseFunction,
  ParseOptions,
  PartitionedMap,
  Simplify,
  SimplifyContext,
  SimplifyOptions,
  UnitComponent,
  UnitCtor,
  UnitDefinition,
  UnitStatic,
  UnitSystemName,
} from '../../../src/index.js';

describe('WP2 consumer-style type names (Refs #2484)', () => {
  it('accepts mathjs FormatOptions object literals', () => {
    const o: FormatOptions = { notation: 'fixed', precision: 3 };
    const withFraction: FormatOptions = {
      notation: 'auto',
      precision: 3,
      fraction: 'ratio',
    };
    expect(o.notation).toBe('fixed');
    expect(withFraction.fraction).toBe('ratio');
  });

  it('types MathJsChain method chaining the way mathjs testTypes.ts does', () => {
    const chained: MathJsChain = chain(1);
    const summed: MathJsChain = chained.add(2);
    const done: unknown = summed.done();
    expect(done).toBe(3);
  });

  it('carries the held value type through MathJsChain<T> like mathjs testTypes.ts', () => {
    const held: MathJsChain<number> = chain(12);
    const value: number = held.done();
    expect(value).toBe(12);
    // A chain of one value type is not assignable to a chain of another.
    const distinct: MathJsChain<number> extends MathJsChain<string> ? false : true = true;
    const open: MathJsChain<unknown> extends MathJsChain ? true : false = true;
    expect([distinct, open]).toEqual([true, true]);
  });

  it('accepts ImportOptions and ImportObject the way mathjs import() is typed', () => {
    const options: ImportOptions = { override: true, silent: false, wrap: false };
    const object: ImportObject = {
      hello: (x: number) => x + 1,
    };
    expect(options.override).toBe(true);
    expect(typeof object.hello).toBe('function');
  });

  it('accepts SimplifyOptions including operator context', () => {
    const options: SimplifyOptions = {
      exactFractions: true,
      fractionsLimit: 10000,
      consoleDebug: false,
      context: {
        add: {
          trivial: true,
          total: true,
          commutative: true,
          associative: true,
        },
      },
    };
    expect(options.exactFractions).toBe(true);
  });

  it('accepts UnitDefinition and CreateUnitOptions object literals from mathjs', () => {
    const definition: UnitDefinition = {
      definition: '1000 g',
      prefixes: 'short',
      offset: 0,
      aliases: ['Mg'],
      baseName: 'MASS',
    };
    const createOpts: CreateUnitOptions = {
      prefixes: 'short',
      aliases: ['k'],
      offset: 0,
      override: true,
    };
    expect(definition.aliases).toEqual(['Mg']);
    expect(createOpts.override).toBe(true);
  });

  it('accepts mathjs FractionDefinition { a, b }', () => {
    const def: FractionDefinition = { a: 1, b: 2 };
    expect(def.a / def.b).toBe(0.5);
  });

  it('accepts mathjs Distribution (random / randomInt / pickRandom)', () => {
    const dist: Distribution = {
      random(_size: unknown, _min?: unknown, _max?: unknown) {
        return 0;
      },
      randomInt(_min: unknown, _max?: unknown) {
        return 0;
      },
      pickRandom(array: unknown) {
        return array;
      },
    };
    expect(dist.random(1)).toBe(0);
  });

  it('accepts mathjs MathJSON unit serialization', () => {
    const json: MathJSON = { mathjs: 'Unit', value: 5.2, unit: 'inch', fixPrefix: false };
    const unitName: string = json.unit;
    expect(unitName).toBe('inch');
  });

  it('accepts a mathjs FactoryFunction as (scope) => T', () => {
    const createHello: FactoryFunction<(x: number) => number> = (
      _scope: Record<string, unknown>
    ) => {
      return (x: number) => x + 1;
    };
    const map: FactoryFunctionMap = { hello: createHello };
    expect(typeof createHello).toBe('function');
    expect(map.hello).toBe(createHello);
  });

  it('types UnitComponent.prefix as a string (mathjs UnitComponent)', () => {
    const component: UnitComponent = {
      power: 1,
      prefix: 'k',
      unit: {
        name: 'm',
        base: { dimensions: [0, 1, 0, 0, 0, 0, 0, 0, 0], key: 'LENGTH' },
        prefixes: {},
        value: 1,
        offset: 0,
        dimensions: [0, 1, 0, 0, 0, 0, 0, 0, 0],
      },
    };
    const prefixName: string = component.prefix;
    expect(prefixName).toBe('k');
  });

  it('accepts BaseUnit, UnitSystemName, ParseOptions, MathExpression, NoLiteralType', () => {
    const base: BaseUnit = { dimensions: [0, 0, 1, 0, 0, 0, 0, 0, 0], key: 'TIME' };
    const systems: UnitSystemName[] = ['si', 'cgs', 'us', 'auto'];
    const parseOpts: ParseOptions = { nodes: {} };
    const expr: MathExpression = '1 + 2';
    const widened: NoLiteralType<2> = 2;
    expect(base.key).toBe('TIME');
    expect(systems).toHaveLength(4);
    expect(parseOpts.nodes).toEqual({});
    expect(expr).toBe('1 + 2');
    expect(widened).toBe(2);
  });

  it('binds NodeCtor, MatrixCtor, UnitCtor, and UnitStatic to the native constructors', () => {
    const nodeCtor: NodeCtor = Node;
    const matrixCtor: MatrixCtor = Matrix;
    const unitCtor: UnitCtor = Unit;
    const unitStatic: UnitStatic = Unit;
    expect(typeof nodeCtor).toBe('function');
    expect(typeof matrixCtor).toBe('function');
    expect(typeof unitCtor).toBe('function');
    expect(typeof unitStatic.parse).toBe('function');
  });

  it('keeps MathJsStatic as the instance type (mathjs deprecated alias)', () => {
    type Same = MathJsStatic extends import('../../../src/instance/instance-core.js').MathJsInstance
      ? true
      : false;
    const same: Same = true;
    expect(same).toBe(true);
  });

  it('accepts Slice 2 non-Ctor public types (FactoryDependencies, MathJsFactory, ObjectWrappingMap, PartitionedMap, ParseFunction, Simplify, SimplifyContext)', () => {
    const deps: FactoryDependencies = undefined;
    const wrappingMap: ObjectWrappingMap<string, number> = { wrappedObject: { x: 1 } };
    const partitioned: PartitionedMap<string, number> = {
      a: new Map([['x', 1]]),
      b: new Map([['y', 2]]),
    };
    const parseFn: ParseFunction = parse;
    const simplifyFn: Simplify = simplify;
    const ctx: SimplifyContext = {
      add: { trivial: true, total: true, commutative: true, associative: true },
    };
    type FactoryHasCreate = MathJsFactory['create'] extends (
      factories: FactoryFunctionMap
    ) => MathJsStatic
      ? true
      : false;
    const hasCreate: FactoryHasCreate = true;

    expect(deps).toBeUndefined();
    expect(wrappingMap.wrappedObject.x).toBe(1);
    expect(partitioned.a.get('x')).toBe(1);
    expect(parseFn('1 + 2').evaluate()).toBe(3);
    expect(String(simplifyFn('x + x'))).toBe('2 * x');
    expect(ctx.add?.commutative).toBe(true);
    expect(hasCreate).toBe(true);
  });
});
