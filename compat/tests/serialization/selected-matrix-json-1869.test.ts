import { expect, it, vi } from 'vitest';
import * as oracle from 'mathjs';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import * as compat from '../../src/index.js';

it('preserves selected matrix and index JSON across construction, cloning and revival', () => {
  const saved = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const selected = compat.create({
      sparseDependencies: compat.sparseDependencies,
      indexDependencies: compat.indexDependencies,
    });
    const data = [
      [0, 2],
      [3, 0],
    ];
    const sparse = selected.sparse(data, 'number');
    const immutable = new selected.ImmutableDenseMatrix([2, 3]);
    const index = selected.index([true, false, true]) as InstanceType<typeof selected.Index>;
    for (const [value, Constructor, expected] of [
      [sparse, selected.SparseMatrix, oracle.sparse(data, 'number')],
      [
        immutable,
        selected.ImmutableDenseMatrix,
        Reflect.construct(Reflect.get(oracle, 'ImmutableDenseMatrix'), [[2, 3]]),
      ],
      [index, selected.Index, oracle.index([true, false, true])],
    ] as const) {
      const json = JSON.parse(JSON.stringify(expected));
      expect(JSON.parse(JSON.stringify(value))).toEqual(json);
      expect(JSON.parse(JSON.stringify(value.clone()))).toEqual(json);
      const revived = Reflect.apply(Reflect.get(Constructor, 'fromJSON'), Constructor, [
        Reflect.apply(Reflect.get(value, 'toJSON'), value, []),
      ]);
      expect(JSON.parse(JSON.stringify(revived))).toEqual(json);
      expect(revived).toBeInstanceOf(Constructor);
    }
    const denseResult = Reflect.apply(Reflect.get(immutable, 'map'), immutable, [
      (x: unknown) => x,
    ]);
    expect(JSON.parse(JSON.stringify(denseResult))).toEqual(
      JSON.parse(JSON.stringify(oracle.matrix([2, 3])))
    );
    expect(Reflect.get(index.clone(), '_sourceSize')).toEqual([3]);
    expect(JSON.stringify(selected.Index.create([[0, 2]]))).toBe(
      JSON.stringify(oracle.index([0, 2]))
    );
  } finally {
    setJsonTypeKey(saved);
  }
});

it('keeps injected matrix dependencies and native class serializers intact', () => {
  const saved = getJsonTypeKey();
  setJsonTypeKey('mathts');
  try {
    const native = factory_compatBridge.constructors;
    const onConstruct = vi.fn();
    class InjectedDense extends native.DenseMatrix {
      constructor(...args: ConstructorParameters<typeof native.DenseMatrix>) {
        super(...args);
        onConstruct();
      }
    }
    const smaller = vi.fn((a: number, b: number) => a < b);
    const deps = { DenseMatrix: InjectedDense, smaller };
    const raw = factory_compatBridge.compatFactoryExports().createImmutableDenseMatrixClass(deps);
    const rawSerializer = raw.prototype.toJSON;
    const Immutable = compat.createImmutableDenseMatrixClass(deps);
    expect(onConstruct).not.toHaveBeenCalled();
    const value = new Immutable([3, 1]);
    expect(value).toBeInstanceOf(InjectedDense);
    expect(value.constructor).toBe(InjectedDense);
    expect(onConstruct).toHaveBeenCalledTimes(2);
    expect(value.min()).toBe(1);
    expect(smaller).toHaveBeenCalled();
    const getMatrixDataType = vi.fn(() => 'boolean');
    const indexDeps = { ImmutableDenseMatrix: Immutable, getMatrixDataType };
    const Index = compat.createIndexClass(indexDeps);
    const index = new Index([true, false, true]);
    expect(getMatrixDataType).toHaveBeenCalled();
    expect(index.dimension(0)).toBeInstanceOf(Immutable);
    expect(Reflect.get(index, '_sourceSize')).toEqual([3]);
    expect(raw.prototype.toJSON).toBe(rawSerializer);
    for (const [owned, original, name] of [
      [value, new raw([1]), 'ImmutableDenseMatrix'],
      [index, new native.Index(1), 'Index'],
    ] as const) {
      expect(JSON.parse(JSON.stringify(owned)).mathjs).toBe(name);
      expect(JSON.parse(JSON.stringify(original)).mathts).toBe(name);
      const descriptor = (v: object) =>
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(v), 'toJSON');
      expect(descriptor(owned)).toMatchObject({
        configurable: true,
        writable: true,
        enumerable: false,
      });
    }
    expect(JSON.parse(JSON.stringify(new native.SparseMatrix([[1]]))).mathts).toBe('SparseMatrix');
  } finally {
    setJsonTypeKey(saved);
  }
});

it('accepts the named DenseMatrix as an immutable factory dependency', () => {
  const inspect = (lib: object) => {
    const Dense = Reflect.get(lib, 'DenseMatrix');
    const Immutable = Reflect.get(
      lib,
      'createImmutableDenseMatrixClass'
    )({
      DenseMatrix: Dense,
      smaller: Reflect.get(lib, 'smaller'),
    });
    const value = new Immutable([[3, 1]]);
    const mutable = value.map((entry: number) => entry + 1);
    const densePrototype = Object.getPrototypeOf(new Dense());
    class Derived extends Immutable {}
    const derived = Reflect.construct(Derived, [[[3, 1]]]);
    return {
      boxedParent: Object.getPrototypeOf(Immutable.prototype) === densePrototype,
      constructorIsDense: value.constructor === Dense,
      instanceOfDense: value instanceof Dense,
      cloneOwner: Object.getPrototypeOf(value.clone()) === Immutable.prototype,
      revivedOwner:
        Object.getPrototypeOf(Immutable.fromJSON(value.toJSON())) === Immutable.prototype,
      derivedOwner: Object.getPrototypeOf(derived) === Derived.prototype,
      mutableOwner: Object.getPrototypeOf(mutable) === densePrototype,
      mutableConstructor: mutable.constructor === Dense,
      minimum: value.min(),
      mapped: mutable.toArray(),
      json: JSON.parse(JSON.stringify(value)),
    };
  };
  expect(inspect(compat)).toEqual(inspect(oracle));
});

it('matches MathJS immutable prototype ownership on direct and selected factories', () => {
  type ImmutableConstructor = {
    new (data: number[]): { clone(): object };
    prototype: object;
    fromJSON(json: unknown): object;
  };
  const inspect = (lib: object) => {
    const selected = Reflect.apply(Reflect.get(lib, 'create'), lib, [
      Reflect.get(lib, 'ImmutableDenseMatrixDependencies'),
    ]) as object;
    const Dense = Reflect.get(selected, 'DenseMatrix');
    const direct = Reflect.apply(Reflect.get(lib, 'createImmutableDenseMatrixClass'), lib, [
      { DenseMatrix: Dense, smaller: Reflect.get(selected, 'smaller') },
    ]);
    const constructors = [
      Reflect.get(selected, 'ImmutableDenseMatrix'),
      direct,
    ] as ImmutableConstructor[];
    return constructors.map((Immutable) => {
      class Derived extends Immutable {}
      const matrix = new Immutable([3, 1]);
      const derived = new Derived([3, 1]);
      const call = (name: string, ...args: unknown[]) =>
        Reflect.apply(Reflect.get(matrix, name), matrix, args);
      const json = call('toJSON');
      const revived = Immutable.fromJSON(json);
      const prototype = Immutable.prototype;
      return {
        denseParent: Object.getPrototypeOf(prototype) === Dense.prototype,
        ownsConstructor: Object.hasOwn(prototype, 'constructor'),
        inheritsDenseConstructor: Reflect.get(matrix, 'constructor') === Dense,
        emptyFields: ['_data', '_size', '_datatype'].map((field) =>
          Object.getOwnPropertyDescriptor(prototype, field)
        ),
        constructsInScope: Object.getPrototypeOf(matrix) === prototype,
        cloneInScope: Object.getPrototypeOf(call('clone')) === prototype,
        revivalInScope: Object.getPrototypeOf(revived) === prototype,
        mapIsMutable: Object.getPrototypeOf(call('map', (v: unknown) => v)) === Dense.prototype,
        derivedInScope: Object.getPrototypeOf(derived) === Derived.prototype,
        derivedConstructor: derived.constructor === Derived,
        derivedCloneInScope: Object.getPrototypeOf(derived.clone()) === prototype,
        minimum: call('min'),
        json,
      };
    });
  };
  expect(inspect(compat)).toEqual(inspect(oracle));
});

it('uses the receiving DenseMatrix prototype for full and default immutable matrices', () => {
  const inspect = (scope: object) => {
    const Dense = Reflect.get(scope, 'DenseMatrix');
    const Immutable = Reflect.get(scope, 'ImmutableDenseMatrix');
    const value = Reflect.construct(Immutable, [
      [
        [1, 2],
        [3, 4],
      ],
    ]) as object;
    const json = JSON.stringify(value);
    const revived = JSON.parse(json, Reflect.get(scope, 'reviver'));
    const index = Reflect.get(scope, 'index')([1, 3]);
    const clone = Reflect.get(value, 'clone').call(value);
    const mapped = Reflect.get(value, 'map').call(value, (x: unknown) => x);
    const parent = Object.getPrototypeOf(Immutable.prototype);
    const constructor = Object.getOwnPropertyDescriptor(parent, 'constructor');
    return {
      ownsConstructor: Object.hasOwn(Immutable.prototype, 'constructor'),
      parentIsDense: parent === Dense.prototype,
      constructorIsDense: Reflect.get(value, 'constructor') === Dense,
      inheritedConstructor: { ...constructor, value: constructor?.value === Dense },
      immutableOwners: [value, clone, revived, index.dimension(0)].map(
        (result) => Object.getPrototypeOf(result) === Immutable.prototype
      ),
      mapOwner: Object.getPrototypeOf(mapped) === Dense.prototype,
      data: Reflect.get(mapped, 'toArray').call(mapped),
      json,
    };
  };
  expect(inspect(compat.default)).toEqual(inspect(oracle));
  const configured = (lib: object) =>
    Reflect.apply(Reflect.get(lib, 'create'), lib, [
      Reflect.get(lib, 'all'),
      { number: 'BigNumber' },
    ]) as object;
  expect(inspect(configured(compat))).toEqual(inspect(configured(oracle)));
});
