import { expect, it, vi } from 'vitest';
import * as oracle from 'mathjs';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import * as compat from '../src/index.js';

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
    class InjectedDense extends native.DenseMatrix {}
    const smaller = vi.fn((a: number, b: number) => a < b);
    const deps = { DenseMatrix: InjectedDense, smaller };
    const raw = factory_compatBridge.compatFactoryExports().createImmutableDenseMatrixClass(deps);
    const rawSerializer = raw.prototype.toJSON;
    const Immutable = compat.createImmutableDenseMatrixClass(deps);
    const value = new Immutable([3, 1]);
    expect(value).toBeInstanceOf(InjectedDense);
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
